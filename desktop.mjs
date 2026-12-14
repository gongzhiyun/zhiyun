import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { conversationUsage, pageLiveUsage } from './usage.mjs'
import { installMeter } from './widgets.mjs'
import { localizeDesktop } from './zh-cn.mjs'

// An MCP app runs in its own frame. Only style top-level windows hosted
// by Antigravity (local hubs or SSH-forwarded remote hubs), never embedded browsers or plugin frames.
export function appDataDir(platform = process.platform, env = process.env, home = homedir()) {
  if (platform === 'darwin') return join(home, 'Library/Application Support/Antigravity')
  if (platform === 'win32') return join(env.APPDATA || join(home, 'AppData/Roaming'), 'Antigravity')
  return join(env.XDG_CONFIG_HOME || join(home, '.config'), 'Antigravity')
}
const appData = appDataDir()
const daemon = join(homedir(), '.gemini/antigravity/daemon')
const worldName = 'guanlan.zh-cn'
const chinese = '(' + localizeDesktop.toString() + ')(true)'
const english = 'window.guanlanChinese?.stop(); true'
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]'])
const probeBackoffMs = [3000, 6000, 12000, 30000, 60000]

export function parseLoopbackOrigin(url) {
  const parsed = URL.parse(url)
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) return null
  if (!loopbackHosts.has(parsed.hostname) || !/^\d{1,5}$/.test(parsed.port)) return null
  return { origin: parsed.origin, port: parsed.port }
}

export const verifyHub = `(() => {
  if (window !== window.top || !document.body) return false
  if (document.body.hasAttribute('data-agy-theme')) return true
  return !!document.querySelector('.agy-shell, .agy-inset-shell, .agy-home, [data-testid="conversation-view"], [data-testid="home-greeting"]')
})()`

export function installTheme(css) {
  const id = 'guanlan-window-theme'
  const current = document.getElementById(id)
  if (!css) {
    current?.remove()
    document.body?.removeAttribute('data-zhiyun-theme')
  } else {
    if (!document.head || !document.body) return false
    const style = current || document.createElement('style')
    style.id = id
    style.textContent = css
    if (!current) document.head.append(style)
    if (!style.sheet) return false
    document.body.setAttribute('data-zhiyun-theme', '')
  }
  return true
}

const remoteSessionMap = new Map()

async function queryRemoteBridge(remote, session, page) {
  try {
    const res = await fetch(`http://127.0.0.1:${remote.port}/conversation/${session}?page=${page}`, {
      signal: AbortSignal.timeout(1200),
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + remote.token }
    })
    if (!res.ok) return null
    const data = await res.json()
    return data && Array.isArray(data.entries) ? data : null
  } catch {
    return null
  }
}

export async function fetchRemoteUsage(session, page, remotes = []) {
  if (!Array.isArray(remotes) || !remotes.length || !/^[a-f0-9-]{36}$/i.test(session)) return null
  const preferredPort = remoteSessionMap.get(session)
  if (preferredPort != null) {
    const preferred = remotes.find(r => r.port === preferredPort)
    if (preferred) {
      const hit = await queryRemoteBridge(preferred, session, page)
      if (hit) return hit
      remoteSessionMap.delete(session)
    }
  }
  const candidates = remotes.filter(r => r.port !== preferredPort)
  const results = await Promise.all(candidates.map(async remote => ({
    remote,
    data: await queryRemoteBridge(remote, session, page)
  })))
  const matched = results.find(item => item.data)
  if (!matched) return null
  if (remoteSessionMap.size >= 64) remoteSessionMap.delete(remoteSessionMap.keys().next().value)
  remoteSessionMap.set(session, matched.remote.port)
  return matched.data
}

function attachWindow(port, id, origin, hub, localHub, appearance, { onClosed, onVerified, onRejected }) {
  const socket = new WebSocket('ws://127.0.0.1:' + port + '/devtools/page/' + id)
  const pending = new Map()
  let sequence = 0
  let contextId
  let verified = localHub
  let meterReady = false
  let active = false
  let polling = false
  let current
  let interval = null
  const wantsMeter = app => localHub || (Array.isArray(app.remotes) && app.remotes.length > 0)
  function ensurePolling() {
    if (!interval) interval = setInterval(poll, 1000).unref()
  }
  function stopPolling() {
    if (interval) { clearInterval(interval); interval = null }
  }
  function poll() {
    if (!meterReady || !active || polling || socket.readyState !== WebSocket.OPEN) return
    polling = true
    const context = contextId
    send('Runtime.evaluate', {
      contextId, expression: 'window.zhiyunMeter?.state()', returnByValue: true
    }, async result => {
      try {
        if (contextId !== context || result?.exceptionDetails || !Array.isArray(result?.result?.value)) return
        const [session, page] = result.result.value
        if (current && current !== session) {
          send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.clear()' })
        }
        current = session
        if (!session) return
        const data = localHub
          ? pageLiveUsage(await conversationUsage(session, hub), page)
          : await fetchRemoteUsage(session, page, appearance.remotes)
        if (current !== session || contextId !== context) return
        const args = JSON.stringify([session, data, appearance.lang])
        send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.update(...' + args + ')' })
      } finally {
        polling = false
      }
    })
  }
  function send(method, params, receive) {
    if (socket.readyState !== WebSocket.OPEN) return
    const id = ++sequence
    if (receive) pending.set(id, receive)
    socket.send(JSON.stringify({ id, method, params }))
  }
  function apply(next, fresh = false) {
    const previous = appearance
    appearance = next
    if (!contextId || !verified) return
    const needMeter = wantsMeter(next)
    const scripts = []
    if (needMeter && (fresh || !meterReady)) scripts.push('(' + installMeter.toString() + ')()')
    else if (!needMeter && meterReady) scripts.push('window.zhiyunMeter?.dispose(); true')
    if (fresh || previous.lang !== next.lang) scripts.push(next.lang === 'zh' ? chinese : english)
    if (fresh || previous.css !== next.css) {
      scripts.push('(' + installTheme.toString() + ')(' + JSON.stringify(next.css) + ')')
    }
    if (!scripts.length) {
      if (meterReady && active) poll()
      return
    }
    const context = contextId
    send('Runtime.evaluate', {
      contextId, expression: scripts.join(';\n'), returnByValue: true
    }, result => {
      if (contextId !== context || appearance !== next) return
      active = result?.result?.value === true
      if (!active) return socket.close()
      meterReady = needMeter
      if (meterReady) {
        ensurePolling()
        poll()
      } else {
        stopPolling()
      }
    })
  }
  function navigate(frame) {
    if (frame.parentId) return
    active = false
    meterReady = false
    polling = false
    stopPolling()
    current = undefined
    contextId = undefined
    verified = localHub
    if (URL.parse(frame.url)?.origin !== origin) return socket.close()
    send('Page.createIsolatedWorld', { frameId: frame.id, worldName }, result => {
      if (!result) return socket.close()
      contextId = result.executionContextId
      if (localHub) return apply(appearance, true)
      const context = contextId
      send('Runtime.evaluate', { contextId, expression: verifyHub, returnByValue: true }, check => {
        if (contextId !== context) return
        if (check?.result?.value !== true) {
          onRejected?.()
          return socket.close()
        }
        verified = true
        onVerified?.()
        apply(appearance, true)
      })
    })
  }
  socket.onopen = () => {
    send('Page.enable', {})
    send('Page.getFrameTree', {}, result => {
      if (!result) return socket.close()
      navigate(result.frameTree.frame)
    })
  }
  socket.onmessage = event => {
    const msg = JSON.parse(event.data)
    if (msg.method === 'Page.frameNavigated') navigate(msg.params.frame)
    if (meterReady && msg.method === 'Page.navigatedWithinDocument') poll()
    const callback = pending.get(msg.id)
    if (callback) {
      pending.delete(msg.id)
      callback(msg.result)
    }
  }
  socket.onerror = () => socket.close()
  socket.onclose = () => { stopPolling(); polling = false; onClosed() }
  return {
    apply,
    get ready() { return active },
    close() {
      stopPolling()
      if (contextId && meterReady) send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.dispose()' })
      if (verified) apply({ lang: 'en', css: '', remotes: [] })
      socket.close()
    }
  }
}

export function desktopAppearance(appearance, { onTick } = {}) {
  const windows = new Map()
  const probes = new Map()
  let timer
  let stopped = false
  async function discover() {
    try {
      onTick?.()
      const file = join(appData, 'DevToolsActivePort')
      const port = readFileSync(file, 'utf8').split(/\r?\n/)[0].trim()
      if (!/^\d{1,5}$/.test(port)) return
      const localHubPorts = new Set()
      try {
        for (const entry of readdirSync(daemon)) {
          const hub = entry.match(/^hub_(\d+)\.json$/)
          if (hub) localHubPorts.add(hub[1])
        }
      } catch {}
      const response = await fetch('http://127.0.0.1:' + port + '/json/list', {
        signal: AbortSignal.timeout(2000), redirect: 'error'
      })
      if (!response.ok) return
      const targets = await response.json()
      if (stopped) return
      const liveIds = new Set()
      const now = Date.now()
      for (const { type, id, url } of targets) {
        if (type !== 'page' || !/^[a-f0-9]+$/i.test(id)) continue
        liveIds.add(id)
        if (windows.has(id)) continue
        const target = parseLoopbackOrigin(url)
        if (!target) continue
        const localHub = localHubPorts.has(target.port)
        if (!localHub) {
          const state = probes.get(id)
          if (state && state.origin === target.origin) {
            if (state.tries >= probeBackoffMs.length || now < state.until) continue
          } else if (state) {
            probes.delete(id)
          }
        }
        windows.set(id, attachWindow(port, id, target.origin, target.port, localHub, appearance, {
          onClosed: () => windows.delete(id),
          onVerified: () => probes.delete(id),
          onRejected: () => {
            const prev = probes.get(id)
            const tries = prev && prev.origin === target.origin ? prev.tries + 1 : 1
            const delay = probeBackoffMs[Math.min(tries - 1, probeBackoffMs.length - 1)]
            probes.set(id, { origin: target.origin, tries, until: Date.now() + delay })
          }
        }))
      }
      for (const id of probes.keys()) {
        if (!liveIds.has(id)) probes.delete(id)
      }
    } catch {
      // During startup, headless remote hosts, or without the launcher, only the plugin panel is available.
    } finally {
      if (!stopped) timer = setTimeout(discover, 4000).unref()
    }
  }
  discover()
  return {
    get connected() { return [...windows.values()].some(view => view.ready) },
    set(update) {
      appearance = { ...appearance, ...update }
      for (const view of windows.values()) view.apply(appearance)
    },
    close() {
      stopped = true
      clearTimeout(timer)
      for (const view of windows.values()) view.close()
    }
  }
}
