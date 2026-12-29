// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import { randomBytes } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, posix, win32 } from 'node:path'
import { conversationUsage, discoverDaemonClients, pageLiveUsage, quotaUsage } from './usage.mjs'
import { installMeter } from './widgets.mjs'

// An MCP app runs in its own frame. Only style top-level windows hosted
// by Antigravity (local hubs or SSH-forwarded remote hubs), never embedded browsers or plugin frames.
export function appDataDir(platform = process.platform, env = process.env, home = homedir()) {
  if (platform === 'darwin') return posix.join(home, 'Library/Application Support/Antigravity')
  if (platform === 'win32') return win32.join(env.APPDATA || win32.join(home, 'AppData/Roaming'), 'Antigravity')
  return posix.join(env.XDG_CONFIG_HOME || posix.join(home, '.config'), 'Antigravity')
}
const appData = appDataDir()
const daemon = join(homedir(), '.gemini/antigravity/daemon')
const worldName = 'zhiyun.desktop'
const disposeMeter = '(window.zhiyunMeter?.dispose(), true)'
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]'])
const probeBackoffMs = [2000, 4000, 8000, 15000, 30000, 60000]

export function parseLoopbackOrigin(url) {
  const parsed = URL.parse(url)
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) return null
  if (!loopbackHosts.has(parsed.hostname) || !/^\d{1,5}$/.test(parsed.port)) return null
  return { origin: parsed.origin, port: parsed.port }
}

export function readDevToolsPort(dir = appData) {
  try {
    const raw = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8')
    const port = raw.split(/\r?\n/)[0].trim()
    return /^\d{1,5}$/.test(port) ? { status: 'ok', port } : { status: 'invalid', port: null }
  } catch (error) {
    if (error?.code === 'ENOENT') return { status: 'missing', port: null }
    return { status: 'unreadable', port: null }
  }
}

export function discoverLocalHubPorts(clients = discoverDaemonClients(), daemonDir = daemon) {
  const ports = new Set()
  for (const client of clients || []) {
    if (client?.port && /^\d{1,5}$/.test(String(client.port))) ports.add(String(client.port))
  }
  try {
    for (const entry of readdirSync(daemonDir)) {
      const hub = entry.match(/^hub_(\d{1,5})\.json$/)
      if (hub) ports.add(hub[1])
    }
  } catch {}
  return ports
}

export const verifyHub = `(() => {
  if (window !== window.top || !document.body) return false
  if (document.body.hasAttribute('data-agy-theme')) return true
  return !!document.querySelector('.agy-shell, .agy-inset-shell, .agy-home, [data-testid="conversation-view"], [data-testid="home-greeting"]')
})()`

export function installTheme(css) {
  const id = 'zhiyun-window-theme'
  const current = document.getElementById(id)
  let scene
  const disposeGlass = () => {
    if (typeof window !== 'undefined' && window.__zyGlassSpecular) {
      try { window.__zyGlassSpecular.dispose() } catch {}
      delete window.__zyGlassSpecular
    }
    document.body?.removeAttribute?.('data-zhiyun-material')
  }
  if (!css) {
    current?.remove()
    document.body?.removeAttribute('data-zhiyun-theme')
    document.body?.removeAttribute?.('data-zhiyun-scene')
    disposeGlass()
  } else {
    if (!document.head || !document.body) return false
    const style = current || document.createElement('style')
    style.id = id
    style.textContent = css
    if (!current) document.head.append(style)
    if (!style.sheet) return false
    document.body.setAttribute('data-zhiyun-theme', '')
    scene = css.match(/--zy-scene:\s*([a-z0-9_-]+)/i)?.[1]
    if (scene) document.body.setAttribute?.('data-zhiyun-scene', scene)
    else document.body.removeAttribute?.('data-zhiyun-scene')
    const isGlass = css.includes('--zy-glass: 1')
    if (isGlass) {
      document.body.setAttribute?.('data-zhiyun-material', 'glass')
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window.__zyGlassSpecular) {
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!reduced) {
          const sel = '.surface-composer, .agy-sidebar-row, [data-testid^="suggested-action-row-"]'
          let activeEl = null, raf = 0, lastX = 0, lastY = 0, lastTarget = null
          const clearActive = () => {
            if (activeEl?.style) {
              activeEl.style.removeProperty('--zy-mo')
              activeEl = null
            }
          }
          const flush = () => {
            raf = 0
            const el = lastTarget && typeof lastTarget.closest === 'function' ? lastTarget.closest(sel) : null
            if (el !== activeEl) clearActive()
            if (el && el.style && typeof el.getBoundingClientRect === 'function') {
              const r = el.getBoundingClientRect()
              if (r.width > 0 && r.height > 0) {
                el.style.setProperty('--zy-mx', Math.round(lastX - r.left) + 'px')
                el.style.setProperty('--zy-my', Math.round(lastY - r.top) + 'px')
                el.style.setProperty('--zy-mo', '1')
                activeEl = el
              }
            }
          }
          const onMove = event => {
            lastX = event.clientX
            lastY = event.clientY
            lastTarget = event.target
            if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(flush)
          }
          const onLeave = () => {
            lastTarget = null
            if (raf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(raf); raf = 0 }
            clearActive()
          }
          window.addEventListener('pointermove', onMove, { passive: true })
          window.addEventListener('pointerleave', onLeave, { passive: true })
          window.addEventListener('blur', onLeave, { passive: true })
          window.__zyGlassSpecular = {
            dispose() {
              window.removeEventListener('pointermove', onMove)
              window.removeEventListener('pointerleave', onLeave)
              window.removeEventListener('blur', onLeave)
              onLeave()
            }
          }
        }
      }
    } else {
      disposeGlass()
    }
  }
  if (scene !== 'qingming') {
    window.__zyStopQingming?.()
  } else if (!window.__zyStopQingming) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer = 0, elapsed = 0
    let layers = []
    const pause = () => {
      clearInterval(timer)
      timer = 0
      layers = []
    }
    const sync = () => {
      if (motion.matches || document.hidden || !document.hasFocus()) return pause()
      layers = document.getAnimations().filter(a => a.animationName?.startsWith('zyQm'))
      if (!layers.length) return pause()
      if (timer) return
      const start = performance.now() - elapsed
      // Advance the paused CSS layers together without forcing a style flush each frame.
      timer = setInterval(() => {
        if (layers.some(a => !a.effect.target.isConnected)) return sync()
        elapsed = performance.now() - start
        for (const animation of layers) animation.currentTime = elapsed
      }, 1000 / 8)
    }
    const onViewChange = event => {
      if (event.animationName.startsWith('zyQmScroll')) sync()
    }
    const events = new AbortController()
    const { signal } = events
    window.addEventListener('focus', sync, { signal })
    window.addEventListener('blur', pause, { signal })
    document.addEventListener('visibilitychange', sync, { signal })
    document.addEventListener('animationstart', onViewChange, { signal, capture: true })
    document.addEventListener('animationcancel', onViewChange, { signal, capture: true })
    motion.addEventListener('change', sync, { signal })
    window.__zyStopQingming = () => {
      pause()
      events.abort()
      delete window.__zyStopQingming
    }
    sync()
  }
  return true
}

export function checkHealth({ needTheme, needMeter }) {
  if (!document.body || !document.head) return false
  if (needTheme) {
    const style = document.getElementById('zhiyun-window-theme')
    if (!style || !style.sheet || !document.body.hasAttribute('data-zhiyun-theme')) return false
  }
  if (needMeter && !window.zhiyunMeter) return false
  return true
}

const remoteSessionMap = new Map()

async function queryRemoteBridge(remote, session, page) {
  try {
    const res = await fetch(`http://127.0.0.1:${remote.port}/conversation/${session}?page=${page}`, {
      signal: AbortSignal.timeout(3500),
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

export async function fetchRemoteQuota(remotes = [], force = false) {
  if (!Array.isArray(remotes) || !remotes.length) return null
  const query = force ? '?force=1' : ''
  const results = await Promise.all(remotes.map(async remote => {
    try {
      const res = await fetch(`http://127.0.0.1:${remote.port}/quota${query}`, {
        signal: AbortSignal.timeout(3500),
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + remote.token }
      })
      if (!res.ok) return null
      const data = await res.json()
      return data && typeof data === 'object' && data.summary ? data : null
    } catch {
      return null
    }
  }))
  return results.find(Boolean) || null
}

function attachWindow(port, id, origin, hub, isLocalHub, initialAppearance, {
  onClosed, onVerified, onRejected, onHealed, onDropped,
  WebSocketCtor = WebSocket,
  conversationUsageFn = conversationUsage,
  fetchRemoteUsageFn = fetchRemoteUsage,
  quotaUsageFn = quotaUsage,
  fetchRemoteQuotaFn = fetchRemoteQuota,
  pollIntervalMs = 1000,
  quotaPollIntervalMs = 30000,
  quotaPartialRetryMs = 6000,
  connectTimeoutMs = 5000,
  requestTimeoutMs = 5000,
  healCooldownMs = 10000,
  now = () => Date.now()
}) {
  const WS_OPEN = WebSocketCtor.OPEN ?? 1
  let socket
  try {
    socket = new WebSocketCtor('ws://127.0.0.1:' + port + '/devtools/page/' + id)
  } catch {
    queueMicrotask(() => onClosed?.())
    return {
      origin,
      get localHub() { return isLocalHub },
      get ready() { return false },
      apply() {},
      promoteLocalHub() {},
      healthCheck() {},
      drop() {},
      close() {}
    }
  }

  const pending = new Map()
  const attachedAt = now()
  let sequence = 0
  let contextId
  let localHub = isLocalHub
  let verified = isLocalHub
  let desired = initialAppearance
  let applied = null
  let meterReady = false
  let active = false
  let applying = false
  let reconcileNeeded = false
  let pendingFresh = false
  let polling = false
  let checking = false
  let pollFailures = 0
  let lastHealAt = -Infinity
  let lastQuotaAt = 0
  let lastQuotaSeq = 0
  let lastQuotaLang = ''
  let lastQuotaData = null
  let quotaPartialStreak = 0
  let lastStepStamp = ''
  let current
  let interval = null
  let closed = false
  let notifiedClose = false
  let connectTimer = connectTimeoutMs > 0 ? setTimeout(() => {
    if (!closed && socket.readyState !== WS_OPEN) drop('connect_timeout')
  }, connectTimeoutMs) : null
  connectTimer?.unref?.()

  const wantsMeter = app => localHub || (Array.isArray(app.remotes) && app.remotes.length > 0)

  function clearConnectTimer() {
    if (connectTimer) { clearTimeout(connectTimer); connectTimer = null }
  }
  function clearPending() {
    for (const entry of pending.values()) {
      if (entry.timer) clearTimeout(entry.timer)
    }
    pending.clear()
  }
  function ensurePolling() {
    if (!interval && !closed) interval = setInterval(poll, pollIntervalMs).unref()
  }
  function stopPolling() {
    if (interval) { clearInterval(interval); interval = null }
  }
  function notifyClosed() {
    if (notifiedClose) return
    notifiedClose = true
    onClosed?.()
  }
  function drop(reason) {
    if (closed) return
    closed = true
    clearConnectTimer()
    stopPolling()
    clearPending()
    active = false
    meterReady = false
    applying = false
    polling = false
    checking = false
    if (reason) onDropped?.(reason)
    try { socket.close() } catch {}
    notifyClosed()
  }
  function send(method, params, receive, timeoutMs = requestTimeoutMs) {
    if (closed || socket.readyState !== WS_OPEN) {
      if (receive) queueMicrotask(() => receive(null, { message: 'socket_closed' }, false))
      return false
    }
    const reqId = ++sequence
    if (receive) {
      const timer = timeoutMs > 0 ? setTimeout(() => {
        const entry = pending.get(reqId)
        if (!entry) return
        pending.delete(reqId)
        entry.receive(null, { message: 'timeout' }, true)
      }, timeoutMs) : null
      timer?.unref?.()
      pending.set(reqId, { receive, timer })
    }
    try {
      socket.send(JSON.stringify({ id: reqId, method, params }))
      return true
    } catch {
      const entry = pending.get(reqId)
      if (entry) {
        if (entry.timer) clearTimeout(entry.timer)
        pending.delete(reqId)
        queueMicrotask(() => entry.receive(null, { message: 'send_failed' }, false))
      }
      return false
    }
  }
  function triggerHeal() {
    if (closed || !contextId || !verified || applying) return
    const ts = now()
    if (ts - lastHealAt < healCooldownMs) return
    lastHealAt = ts
    onHealed?.()
    reconcile(true)
  }
  function reconcile(forceFresh = false) {
    if (closed || !contextId || !verified || socket.readyState !== WS_OPEN) return
    if (applying) {
      reconcileNeeded = true
      if (forceFresh) pendingFresh = true
      return
    }
    const target = desired
    const needMeter = wantsMeter(target)
    const checks = []
    if (needMeter && (!applied?.meter || forceFresh)) checks.push('(' + installMeter.toString() + ')(' + JSON.stringify(target.lang) + ')')
    else if (!needMeter && applied?.meter) checks.push(disposeMeter)
    else if (needMeter && applied?.lang !== target.lang) checks.push('(window.zhiyunMeter?.setLang?.(' + JSON.stringify(target.lang) + '), true)')
    if (!applied || forceFresh || applied.css !== target.css) {
      checks.push('(' + installTheme.toString() + ')(' + JSON.stringify(target.css) + ')')
    }
    if (!checks.length) {
      meterReady = needMeter
      if (meterReady && active) {
        ensurePolling()
        poll()
      } else {
        stopPolling()
      }
      return
    }
    applying = true
    reconcileNeeded = false
    pendingFresh = false
    const context = contextId
    const expression = '(() => Boolean(' + checks.map(s => '(' + s + ')').join(' && ') + '))()'
    send('Runtime.evaluate', {
      contextId, expression, returnByValue: true
    }, (result, error) => {
      if (closed || contextId !== context) return
      applying = false
      const ok = !error && !result?.exceptionDetails && result?.result?.value === true
      if (!ok) {
        active = false
        applied = null
        meterReady = false
        return drop(error ? 'apply_error' : 'apply_failed')
      }
      applied = { lang: target.lang, css: target.css, meter: needMeter }
      active = true
      meterReady = needMeter
      if (reconcileNeeded || desired !== target) {
        const nextFresh = pendingFresh
        reconcileNeeded = false
        pendingFresh = false
        return reconcile(nextFresh)
      }
      if (meterReady) {
        ensurePolling()
        poll()
      } else {
        stopPolling()
      }
    })
  }
  function poll() {
    if (closed || !meterReady || !active || applying || polling || socket.readyState !== WS_OPEN) return
    polling = true
    const context = contextId
    send('Runtime.evaluate', {
      contextId, expression: 'window.zhiyunMeter?.state()', returnByValue: true
    }, async (result, error, timedOut) => {
      try {
        if (closed || contextId !== context) return
        if (error) {
          pollFailures++
          if (!timedOut || pollFailures >= 2) drop(timedOut ? 'poll_timeout' : 'poll_error')
          return
        }
        pollFailures = 0
        if (result?.exceptionDetails) return
        const value = result?.result?.value
        if (value === undefined) {
          triggerHeal()
          return
        }
        if (!Array.isArray(value)) return
        const [session, page, rawQuotaSeq] = value
        const quotaSeq = Number.isInteger(rawQuotaSeq) ? rawQuotaSeq : 0
        if (current && current !== session) {
          send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.clear()' })
        }
        current = session
        let stepChanged = false
        if (session) {
          let data = null
          try {
            data = localHub
              ? pageLiveUsage(await conversationUsageFn(session, hub), page)
              : await fetchRemoteUsageFn(session, page, desired.remotes)
          } catch {
            data = null
          }
          if (closed || current !== session || contextId !== context) return
          if (data?.latest?.step != null) {
            const stepStamp = session + '#' + data.latest.step
            if (lastStepStamp && lastStepStamp !== stepStamp) stepChanged = true
            lastStepStamp = stepStamp
          }
          const args = JSON.stringify([session, data, desired.lang])
          send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.update(...' + args + ')' })
        }
        const ts = now()
        const manualRefresh = quotaSeq > lastQuotaSeq
        const quotaInterval = quotaPartialStreak > 0
          ? Math.min(quotaPollIntervalMs, quotaPartialRetryMs * quotaPartialStreak)
          : quotaPollIntervalMs
        const due = manualRefresh || lastQuotaAt === 0 || (ts - lastQuotaAt >= quotaInterval) || (stepChanged && ts - lastQuotaAt >= 5000)
        const langChanged = lastQuotaData != null && lastQuotaLang !== desired.lang
        if (due) {
          const forceQuota = manualRefresh || stepChanged || quotaPartialStreak > 0
          lastQuotaSeq = quotaSeq
          lastQuotaAt = ts
          let nextQuota = null
          try {
            nextQuota = localHub
              ? await quotaUsageFn(hub, { force: forceQuota })
              : await fetchRemoteQuotaFn(desired.remotes, forceQuota)
          } catch {
            nextQuota = null
          }
          if (closed || contextId !== context) return
          if (nextQuota) {
            lastQuotaData = nextQuota
            lastQuotaLang = desired.lang
            quotaPartialStreak = nextQuota.partial ? Math.min(5, quotaPartialStreak + 1) : 0
            const qArgs = JSON.stringify([nextQuota, desired.lang, { refreshed: manualRefresh }])
            send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.updateQuota(...' + qArgs + ')' })
          } else {
            if (quotaPartialStreak > 0) quotaPartialStreak = Math.min(5, quotaPartialStreak + 1)
            if (manualRefresh) {
              lastQuotaLang = desired.lang
              const qArgs = JSON.stringify([lastQuotaData, desired.lang, { refreshed: true, failed: true }])
              send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.updateQuota(...' + qArgs + ')' })
            }
          }
        } else if (langChanged) {
          lastQuotaLang = desired.lang
          const qArgs = JSON.stringify([lastQuotaData, desired.lang, { refreshed: false }])
          send('Runtime.evaluate', { contextId, expression: 'window.zhiyunMeter?.updateQuota(...' + qArgs + ')' })
        }
      } finally {
        if (contextId === context) polling = false
      }
    })
  }
  function healthCheck() {
    if (closed || checking || applying) return
    if (socket.readyState !== WS_OPEN) {
      if (connectTimeoutMs > 0 && now() - attachedAt > connectTimeoutMs) drop('connect_stale')
      return
    }
    if (!active || !contextId || !applied) {
      if (pending.size === 0 && connectTimeoutMs > 0 && now() - attachedAt > connectTimeoutMs) {
        drop('init_stalled')
      }
      return
    }
    checking = true
    const context = contextId
    const expected = {
      needTheme: Boolean(applied.css),
      needMeter: Boolean(applied.meter)
    }
    const expression = '(' + checkHealth.toString() + ')(' + JSON.stringify(expected) + ')'
    send('Runtime.evaluate', {
      contextId, expression, returnByValue: true
    }, (result, error, timedOut) => {
      if (closed || contextId !== context) return
      checking = false
      if (error) return drop(timedOut ? 'health_timeout' : 'health_error')
      if (result?.exceptionDetails || result?.result?.value !== true) {
        triggerHeal()
      }
    })
  }
  function apply(next, fresh = false) {
    desired = next
    reconcile(fresh)
  }
  function promoteLocalHub() {
    if (closed || localHub) return
    localHub = true
    verified = true
    onVerified?.()
    reconcile(false)
  }
  function navigate(frame) {
    if (closed || frame.parentId) return
    clearPending()
    active = false
    applied = null
    meterReady = false
    applying = false
    reconcileNeeded = false
    pendingFresh = false
    polling = false
    checking = false
    pollFailures = 0
    lastQuotaAt = 0
    lastQuotaSeq = 0
    lastQuotaLang = ''
    lastQuotaData = null
    quotaPartialStreak = 0
    lastStepStamp = ''
    stopPolling()
    current = undefined
    contextId = undefined
    verified = localHub
    if (URL.parse(frame.url)?.origin !== origin) return drop('origin_changed')
    send('Page.createIsolatedWorld', { frameId: frame.id, worldName }, (result, error) => {
      if (closed) return
      if (error || !result?.executionContextId) return drop('world_failed')
      contextId = result.executionContextId
      if (localHub) return reconcile(true)
      const context = contextId
      send('Runtime.evaluate', { contextId, expression: verifyHub, returnByValue: true }, (check, verifyErr) => {
        if (closed || contextId !== context) return
        if (verifyErr) return drop('verify_error')
        if (check?.result?.value !== true) {
          onRejected?.()
          return drop()
        }
        verified = true
        onVerified?.()
        reconcile(true)
      })
    })
  }
  socket.onopen = () => {
    clearConnectTimer()
    if (closed) return
    send('Page.enable', {})
    send('Page.getFrameTree', {}, (result, error) => {
      if (closed) return
      if (error || !result?.frameTree?.frame) return drop('frame_tree_failed')
      navigate(result.frameTree.frame)
    })
  }
  socket.onmessage = event => {
    if (closed) return
    let msg
    try { msg = JSON.parse(event.data) } catch { return }
    if (msg.method === 'Page.frameNavigated' && msg.params?.frame) navigate(msg.params.frame)
    if (meterReady && msg.method === 'Page.navigatedWithinDocument') poll()
    if (msg.id == null) return
    const entry = pending.get(msg.id)
    if (entry) {
      pending.delete(msg.id)
      if (entry.timer) clearTimeout(entry.timer)
      entry.receive(msg.result, msg.error || null, false)
    }
  }
  socket.onerror = () => drop('socket_error')
  socket.onclose = () => {
    closed = true
    clearConnectTimer()
    stopPolling()
    clearPending()
    active = false
    meterReady = false
    applying = false
    polling = false
    checking = false
    notifyClosed()
  }
  return {
    origin,
    get localHub() { return localHub },
    get ready() { return active },
    apply,
    promoteLocalHub,
    healthCheck,
    drop,
    close() {
      if (closed) return
      closed = true
      clearConnectTimer()
      stopPolling()
      clearPending()
      if (contextId && socket.readyState === WS_OPEN) {
        const cleanup = []
        if (applied?.meter || meterReady) cleanup.push(disposeMeter)
        if (verified && (applied?.css || desired.css)) {
          cleanup.push('(' + installTheme.toString() + ')("")')
        }
        if (cleanup.length) {
          try {
            socket.send(JSON.stringify({
              id: ++sequence,
              method: 'Runtime.evaluate',
              params: { contextId, expression: cleanup.join(';\n') }
            }))
          } catch {}
        }
      }
      active = false
      meterReady = false
      try { socket.close() } catch {}
      notifyClosed()
    }
  }
}

export async function diagnoseDesktop({
  readPort = readDevToolsPort,
  discoverPorts = discoverLocalHubPorts,
  fetchFn = fetch
} = {}) {
  const localHubPorts = [...discoverPorts()]
  const portInfo = readPort()
  if (portInfo.status !== 'ok') {
    return {
      devToolsPortStatus: portInfo.status,
      devToolsPort: null,
      localHubPorts,
      cdpReachable: false,
      pageTargets: 0,
      loopbackTargets: 0,
      localHubTargets: 0,
      hint: portInfo.status === 'missing' ? 'devtools_port_missing' : 'devtools_port_invalid'
    }
  }
  try {
    const response = await fetchFn('http://127.0.0.1:' + portInfo.port + '/json/list', {
      signal: AbortSignal.timeout(2000), redirect: 'error'
    })
    if (!response.ok) {
      return {
        devToolsPortStatus: 'ok',
        devToolsPort: portInfo.port,
        localHubPorts,
        cdpReachable: false,
        httpStatus: response.status,
        pageTargets: 0,
        loopbackTargets: 0,
        localHubTargets: 0,
        hint: 'cdp_http_error'
      }
    }
    const targets = await response.json()
    const localSet = new Set(localHubPorts)
    let pageTargets = 0, loopbackTargets = 0, localHubTargets = 0
    for (const { type, id, url } of Array.isArray(targets) ? targets : []) {
      if (type !== 'page' || !/^[a-f0-9]+$/i.test(id)) continue
      pageTargets++
      const parsed = parseLoopbackOrigin(url)
      if (!parsed) continue
      loopbackTargets++
      if (localSet.has(parsed.port)) localHubTargets++
    }
    return {
      devToolsPortStatus: 'ok',
      devToolsPort: portInfo.port,
      localHubPorts,
      cdpReachable: true,
      pageTargets,
      loopbackTargets,
      localHubTargets,
      hint: loopbackTargets > 0 ? 'ok' : 'no_hub_window'
    }
  } catch {
    return {
      devToolsPortStatus: 'ok',
      devToolsPort: portInfo.port,
      localHubPorts,
      cdpReachable: false,
      pageTargets: 0,
      loopbackTargets: 0,
      localHubTargets: 0,
      hint: 'cdp_unreachable'
    }
  }
}

function defaultIsPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err?.code === 'EPERM'
  }
}

export function desktopAppearance(appearance, {
  onTick,
  readPort = readDevToolsPort,
  discoverPorts = discoverLocalHubPorts,
  fetchFn = fetch,
  WebSocketCtor = WebSocket,
  conversationUsageFn = conversationUsage,
  fetchRemoteUsageFn = fetchRemoteUsage,
  quotaUsageFn = quotaUsage,
  fetchRemoteQuotaFn = fetchRemoteQuota,
  lockPath = null,
  ownerPid = process.pid,
  isPidAlive = defaultIsPidAlive,
  lockStaleMs = 5000,
  discoverIntervalMs = 4000,
  pollIntervalMs = 1000,
  quotaPollIntervalMs = 30000,
  quotaPartialRetryMs = 6000,
  connectTimeoutMs = 5000,
  requestTimeoutMs = 5000,
  healCooldownMs = 10000,
  backoffMs = probeBackoffMs,
  now = () => Date.now()
} = {}) {
  const windows = new Map()
  const probes = new Map()
  const lockToken = lockPath ? randomBytes(12).toString('hex') : ''
  let ownsLock = !lockPath
  let timer
  let stopped = false
  let activePort = null
  let lastLocalHubPorts = new Set()
  let lastDiscoverAt = null
  let lastError = null
  let heals = 0
  let reconnects = 0

  function readLock() {
    try {
      const parsed = JSON.parse(readFileSync(lockPath, 'utf8'))
      if (parsed && typeof parsed === 'object' && Number.isInteger(parsed.pid) && parsed.pid > 0 && typeof parsed.token === 'string' && parsed.token) {
        return { state: 'valid', pid: parsed.pid, token: parsed.token }
      }
      return { state: 'corrupt' }
    } catch (err) {
      return err?.code === 'ENOENT' ? { state: 'missing' } : { state: 'corrupt' }
    }
  }

  function writeExclusiveLock() {
    try {
      mkdirSync(dirname(lockPath), { recursive: true })
      const payload = JSON.stringify({ pid: ownerPid, token: lockToken, createdAt: now() }) + '\n'
      writeFileSync(lockPath, payload, { flag: 'wx', mode: 0o600 })
      return true
    } catch {
      return false
    }
  }

  function ensureLock() {
    if (!lockPath) return true
    if (ownsLock) {
      const cur = readLock()
      if (cur.state === 'valid' && cur.token === lockToken) return true
      ownsLock = false
      if (cur.state === 'valid' && (cur.pid === ownerPid || isPidAlive(cur.pid))) return false
    }
    if (writeExclusiveLock()) {
      ownsLock = true
      return true
    }
    const existing = readLock()
    if (existing.state === 'valid') {
      if (existing.token === lockToken) {
        ownsLock = true
        return true
      }
      if (existing.pid === ownerPid || isPidAlive(existing.pid)) return false
    } else if (existing.state === 'corrupt') {
      const st = statSync(lockPath, { throwIfNoEntry: false })
      if (st && Date.now() - st.mtimeMs < lockStaleMs) return false
    }
    try { rmSync(lockPath, { force: true }) } catch {}
    if (writeExclusiveLock()) {
      ownsLock = true
      return true
    }
    return false
  }

  function releaseLock() {
    if (!lockPath || !ownsLock) return false
    let stillMine = false
    try {
      const cur = readLock()
      if (cur.state === 'valid' && cur.token === lockToken) {
        stillMine = true
        rmSync(lockPath, { force: true })
      }
    } catch {}
    ownsLock = false
    return stillMine
  }

  function dropAllWindows(reason) {
    for (const [id, view] of [...windows.entries()]) {
      windows.delete(id)
      view.drop(reason)
    }
  }

  async function discover() {
    try {
      onTick?.()
      lastDiscoverAt = now()
      lastLocalHubPorts = discoverPorts()
      const portInfo = readPort()
      if (portInfo.status !== 'ok') {
        lastError = portInfo.status === 'missing' ? 'devtools_port_missing' : 'devtools_port_invalid'
        return
      }
      if (!ensureLock()) {
        lastError = 'locked_by_other'
        if (windows.size) dropAllWindows('lock_lost')
        probes.clear()
        return
      }
      const port = portInfo.port
      if (activePort && activePort !== port) {
        dropAllWindows('port_changed')
        probes.clear()
      }
      activePort = port

      let response
      try {
        response = await fetchFn('http://127.0.0.1:' + port + '/json/list', {
          signal: AbortSignal.timeout(2000), redirect: 'error'
        })
      } catch {
        lastError = 'cdp_unreachable'
        return
      }
      if (!response.ok) {
        lastError = 'cdp_http_error'
        return
      }
      const targets = await response.json()
      if (stopped) return
      lastError = null

      const liveIds = new Set()
      const liveOrigins = new Map()
      const ts = now()
      for (const { type, id, url } of Array.isArray(targets) ? targets : []) {
        if (type !== 'page' || !/^[a-f0-9]+$/i.test(id)) continue
        liveIds.add(id)
        const target = parseLoopbackOrigin(url)
        liveOrigins.set(id, target?.origin || null)
        if (!target) continue
        const localHub = lastLocalHubPorts.has(target.port)
        const existing = windows.get(id)
        if (existing) {
          if (existing.origin !== target.origin) {
            windows.delete(id)
            existing.drop('target_origin_changed')
          } else {
            if (localHub && !existing.localHub) existing.promoteLocalHub()
            continue
          }
        }
        if (localHub) {
          probes.delete(id)
        } else {
          const state = probes.get(id)
          if (state && state.origin === target.origin && state.url === url) {
            if (ts < state.until) continue
          } else if (state) {
            probes.delete(id)
          }
        }
        let view
        view = attachWindow(port, id, target.origin, target.port, localHub, appearance, {
          onClosed: () => { if (windows.get(id) === view) windows.delete(id) },
          onVerified: () => probes.delete(id),
          onHealed: () => { heals++ },
          onDropped: () => { reconnects++ },
          onRejected: () => {
            const prev = probes.get(id)
            const tries = prev && prev.origin === target.origin && prev.url === url ? prev.tries + 1 : 1
            const delay = backoffMs[Math.min(tries - 1, backoffMs.length - 1)]
            probes.set(id, { origin: target.origin, url, tries, until: now() + delay })
          },
          WebSocketCtor,
          conversationUsageFn,
          fetchRemoteUsageFn,
          quotaUsageFn,
          fetchRemoteQuotaFn,
          pollIntervalMs,
          quotaPollIntervalMs,
          quotaPartialRetryMs,
          connectTimeoutMs,
          requestTimeoutMs,
          healCooldownMs,
          now
        })
        windows.set(id, view)
      }

      // Prune windows that disappeared from /json/list or navigated away from loopback,
      // and run lightweight DOM/context health checks on remaining windows.
      for (const [id, view] of [...windows.entries()]) {
        if (!liveIds.has(id) || liveOrigins.get(id) !== view.origin) {
          windows.delete(id)
          view.drop('target_vanished')
        } else {
          view.healthCheck()
        }
      }
      for (const id of probes.keys()) {
        if (!liveIds.has(id)) probes.delete(id)
      }
    } catch {
      // During startup, headless remote hosts, or without the launcher, only the plugin panel is available.
    } finally {
      if (!stopped) timer = setTimeout(discover, discoverIntervalMs).unref()
    }
  }
  discover()

  function getDiagnostics() {
    let ready = 0, localReady = 0, remoteReady = 0
    for (const view of windows.values()) {
      if (!view.ready) continue
      ready++
      if (view.localHub) localReady++
      else remoteReady++
    }
    const freshProbe = [...probes.values()].some(state => state.tries <= 1)
    let state
    if (ready > 0) state = 'connected'
    else if (windows.size > 0 || freshProbe) state = 'connecting'
    else if (lastError === 'locked_by_other') state = 'standby'
    else if (lastError === 'devtools_port_missing' || lastError === 'devtools_port_invalid') state = 'no_devtools_port'
    else if (lastError === 'cdp_unreachable' || lastError === 'cdp_http_error') state = 'cdp_unreachable'
    else state = 'no_hub_window'
    return {
      connected: ready > 0,
      state,
      port: activePort,
      localHubPorts: [...lastLocalHubPorts],
      attached: windows.size,
      ready,
      localReady,
      remoteReady,
      probing: probes.size,
      heals,
      reconnects,
      lastDiscoverAt,
      lastError
    }
  }

  return {
    get connected() { return [...windows.values()].some(view => view.ready) },
    get diagnostics() { return getDiagnostics() },
    set(update) {
      appearance = { ...appearance, ...update }
      for (const view of windows.values()) view.apply(appearance)
    },
    close() {
      stopped = true
      clearTimeout(timer)
      const shouldCleanDom = !lockPath || releaseLock()
      for (const [id, view] of [...windows.entries()]) {
        windows.delete(id)
        if (shouldCleanDom) view.close()
        else view.drop('lock_lost')
      }
    }
  }
}
