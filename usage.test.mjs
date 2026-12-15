import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  createHubIndex,
  discoverDaemonClients,
  displayModel,
  fmtTok,
  modelKeyOf,
  pageLiveUsage,
  parseTranscript,
  price,
  recordMetadata,
  scan,
  splitOutput,
  usage
} from './usage.mjs'
import { accents, addRemote, configure, disableBridge, initBridge, preferences, startBridge, themes, windowTheme } from './server.mjs'
import { localizeDesktop } from './zh-cn.mjs'
import { installMeter } from './widgets.mjs'
import {
  appDataDir,
  checkHealth,
  desktopAppearance,
  diagnoseDesktop,
  discoverLocalHubPorts,
  fetchRemoteUsage,
  installTheme,
  parseLoopbackOrigin,
  readDevToolsPort,
  verifyHub
} from './desktop.mjs'

test('normalizes -tiered models and prices them with standard rates', () => {
  assert.equal(modelKeyOf('gemini-4-hydrogen-tiered-high'), 'gemini-4-hydrogen')
  assert.equal(modelKeyOf('gemini-4-hydrogen-tiered'), 'gemini-4-hydrogen')
  assert.equal(displayModel('gemini-4-hydrogen-tiered-high'), 'Gemini 4 Hydrogen (High)')

  const priced = price({ modelKey: 'gemini-4-hydrogen-tiered', input: 10000, cache: 20000, output: 1000 })
  assert.equal(priced.source, 'estimate')
  assert.ok(Math.abs(priced.cost - (10000 * 1.5 + 20000 * 0.075 + 1000 * 7.5) / 1e6) < 1e-12)
})

test('CHECKPOINT inherits previous session model for pricing while keeping model label empty', () => {
  const lines = [
    JSON.stringify({ type: 'CHECKPOINT', step_index: 1, created_at: '2026-12-14T01:00:00Z', input_tokens: 1000, cache_read_tokens: 0, output_tokens: 100 }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', step_index: 2, created_at: '2026-12-14T01:01:00Z', model: 'gemini-4-neon-xhigh', input_tokens: 2000, cache_read_tokens: 10000, output_tokens: 500 }),
    JSON.stringify({ type: 'CHECKPOINT', step_index: 3, created_at: '2026-12-14T01:02:00Z', input_tokens: 2500, cache_read_tokens: 12000, output_tokens: 400 }),
    JSON.stringify({ type: 'CHECKPOINT', step_index: 4, created_at: '2026-12-14T01:03:00Z', input_tokens: 1000, cache_read_tokens: 0, output_tokens: 200 })
  ].join('\n')

  const { rows } = parseTranscript(lines, 'test-checkpoint-session')
  const priced = rows.map(price)

  assert.equal(priced[0].cost, undefined)
  assert.equal(priced[2].model, '')
  assert.equal(priced[2].modelKey, 'gemini-4-neon')
  assert.equal(priced[2].source, 'estimate')
  assert.ok(Math.abs(priced[2].cost - (2500 * 3 + 12000 * 0.15 + 400 * 15) / 1e6) < 1e-12)
  assert.equal(priced[3].modelKey, 'gemini-4-neon')
  assert.equal(priced[3].source, 'estimate')
})

test('recordMetadata infers proto3 omitted zero thinking/response tokens', () => {
  const id = 'test-proto3-session'
  recordMetadata(id, [
    { stepIndices: [10], chatModel: { timeToFirstToken: '1.5s', streamingDuration: '2.5s', usage: { outputTokens: '500', thinkingOutputTokens: '500' } } },
    { stepIndices: [11], chatModel: { timeToFirstToken: '0.5s', streamingDuration: '0.5s', usage: { outputTokens: '300', responseOutputTokens: '300' } } },
    { stepIndices: [12], chatModel: { usage: { outputTokens: '0' } } },
    { stepIndices: [13], chatModel: { usage: { outputTokens: '400' } } }
  ])

  assert.deepEqual(splitOutput({ session: id, step: 10, output: 500 }), { thinking: 500, response: 0 })
  assert.deepEqual(splitOutput({ session: id, step: 11, output: 300 }), { thinking: 0, response: 300 })
  assert.deepEqual(splitOutput({ session: id, step: 12, output: 0 }), { thinking: 0, response: 0 })
  assert.deepEqual(splitOutput({ session: id, step: 13, output: 400 }), { thinking: undefined, response: 400 })
})

test('fmtTok formats k/M rounding boundaries consistently', () => {
  assert.equal(fmtTok(null), '—')
  assert.equal(fmtTok(0), '0')
  assert.equal(fmtTok(999), '999')
  assert.equal(fmtTok(1000), '1.0k')
  assert.equal(fmtTok(999949), '999.9k')
  assert.equal(fmtTok(999950), '1.00M')
  assert.equal(fmtTok(999999), '1.00M')
  assert.equal(fmtTok(9994999), '9.99M')
  assert.equal(fmtTok(9995000), '10.0M')
})

test('usage sort=duration ranks hydrated timings alongside ledger durations', () => {
  const id = 'test-sort-duration'
  recordMetadata(id, [
    { stepIndices: [1], chatModel: { timeToFirstToken: '10s', streamingDuration: '110s', usage: { outputTokens: '200' } } },
    { stepIndices: [2], chatModel: { timeToFirstToken: '2s', streamingDuration: '3s', usage: { outputTokens: '50' } } }
  ])
  const scanned = {
    hasSource: true,
    partial: false,
    rows: [
      { session: id, step: 1, at: Date.now() - 3000, model: 'Gemini 4 Neon (XHigh)', input: 100, cache: 0, output: 200, cost: 0.01, source: 'estimate' },
      { session: id, step: 2, at: Date.now() - 2000, model: 'Gemini 4 Neon (XHigh)', input: 100, cache: 0, output: 50, cost: 0.01, source: 'estimate' },
      { session: id, step: 3, at: Date.now() - 1000, model: 'Gemini 4 Neon (XHigh)', input: 100, cache: 0, output: 50, duration: 45, cost: 0.01, source: 'ledger' }
    ]
  }

  const out = usage({ days: 1, sort: 'duration' }, scanned)
  assert.deepEqual(out.entries.map(e => e.step), [1, 3, 2])
  assert.equal(out.entries[0].duration, 120)
})

test('dashboard preview veils, theme colors, and version stay synced', () => {
  const srv = readFileSync(new URL('server.mjs', import.meta.url), 'utf8')
  const html = readFileSync(new URL('dashboard.html', import.meta.url), 'utf8')
  const manifest = JSON.parse(readFileSync(new URL('plugin.json', import.meta.url), 'utf8'))

  const extract = text => [...text.matchAll(/`([^`]*\$\{veil\([^`]+)`/g)]
    .map(m => m[1].replace(/\s+/g, ' ').trim())
    .sort()
  const srvVeils = extract(srv)
  const htmlVeils = extract(html)
  assert.equal(srvVeils.length, 4)
  assert.deepEqual(htmlVeils, srvVeils)

  const palettesSrc = html.match(/const palettes = (\{[\s\S]*?\n\})/)[1]
  const palettes = new Function('return ' + palettesSrc)()
  for (const key of Object.keys(themes)) {
    const p = palettes[key]
    assert.equal(p.base, themes[key].background)
    assert.equal(p.ink, themes[key].foregroundOverride)
    assert.equal(p.accent, themes[key].primary)
    assert.equal(p.onAccent, themes[key].primaryForegroundOverride)
    assert.equal(p.gold, accents[key].gold)
    assert.equal(p.surface, accents[key].surface)
    assert.equal(p.sidebar, accents[key].sidebar)
  }

  const appVersion = html.match(/appInfo:\{\s*name:'Zhiyun',\s*version:'([^']+)'/)?.[1]
  assert.equal(appVersion, manifest.version)
  assert.equal(manifest.displayName, 'Zhiyun')
  assert.equal(html.includes('Antigravity (知韫)\''), false)
})

function tempPaths() {
  const dir = mkdtempSync(join(tmpdir(), 'agy-tools-test-'))
  const dataDir = join(dir, 'data')
  const configDir = join(dir, 'config')
  const configPath = join(configDir, 'config.json')
  return {
    dir,
    configDir,
    paths: {
      configPath,
      dataDir,
      prefsPath: join(dataDir, 'preferences.json'),
      customPath: join(dataDir, 'wallpaper.webp')
    },
    cleanup() {
      try { chmodSync(configDir, 0o700) } catch {}
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

test('preferences recovers from corrupt JSON and unknown theme names', () => {
  const { paths, cleanup } = tempPaths()
  try {
    assert.deepEqual(preferences(paths), { theme: 'jade', lang: 'zh' })
    configure({ action: 'language', value: 'en' }, paths)
    writeFileSync(paths.prefsPath, '{corrupt json')
    assert.deepEqual(preferences(paths), { theme: 'jade', lang: 'zh' })

    writeFileSync(paths.prefsPath, JSON.stringify({ theme: 'deleted-theme', lang: 'fr', opacity: 999, previous: { themeMode: null } }))
    const normalized = preferences(paths)
    assert.equal(normalized.theme, 'jade')
    assert.equal(normalized.lang, 'zh')
    assert.equal(normalized.opacity, undefined)
    assert.ok(windowTheme(normalized, paths).includes('--gl-accent: ' + themes.jade.primary))
  } finally {
    cleanup()
  }
})

test('configure applies light/dark themes, validates WebP, and restores original config cleanly', () => {
  const { configDir, paths, cleanup } = tempPaths()
  try {
    mkdirSync(configDir, { recursive: true })
    const original = {
      otherSetting: true,
      userSettings: {
        themeMode: 'THEME_MODE_LIGHT',
        customThemeSeedsLight: { primary: '#111111' },
        pluginThemeLight: 'builtin-light',
        unrelated: 42
      }
    }
    writeFileSync(paths.configPath, JSON.stringify(original, null, 2))

    // Apply Light (jade) then Dark (ink)
    const s1 = configure({ action: 'apply', value: 'jade', background: 'preset', opacity: 80 }, paths)
    assert.equal(s1.theme, 'jade')
    assert.equal(s1.canRestore, true)
    const s2 = configure({ action: 'apply', value: 'ink', background: 'none', opacity: 90 }, paths)
    assert.equal(s2.theme, 'ink')

    const mid = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.equal(mid.userSettings.themeMode, 'THEME_MODE_DARK')
    assert.deepEqual(mid.userSettings.customThemeSeedsDark, themes.ink)
    assert.equal(mid.userSettings.unrelated, 42)

    // Reject invalid WebP
    const badImg = 'data:image/webp;base64,' + Buffer.from('not-a-webp-file').toString('base64')
    assert.throws(() => configure({ action: 'apply', value: 'ink', background: 'custom', opacity: 80, image: badImg }, paths), /Invalid WebP/)

    // Accept valid WebP header and preview it
    const goodWebp = 'data:image/webp;base64,' + Buffer.from('RIFF\x10\x00\x00\x00WEBPxxxx').toString('base64')
    configure({ action: 'apply', value: 'amber', background: 'custom', opacity: 70, image: goodWebp }, paths)
    assert.equal(configure({ action: 'preview' }, paths).image, goodWebp)

    // Restore original Antigravity settings
    const s3 = configure({ action: 'restore' }, paths)
    assert.equal(s3.canRestore, false)
    const restored = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.deepEqual(restored, original)
  } finally {
    cleanup()
  }
})

test('configure rolls back preferences.json if writing config.json fails', () => {
  const { configDir, paths, cleanup } = tempPaths()
  try {
    mkdirSync(configDir, { recursive: true })
    mkdirSync(paths.dataDir, { recursive: true })
    writeFileSync(paths.configPath, JSON.stringify({ userSettings: { themeMode: 'THEME_MODE_LIGHT' } }))
    const prior = JSON.stringify({ theme: 'jade', lang: 'en' }, null, 2) + '\n'
    writeFileSync(paths.prefsPath, prior)
    // Block config.json's atomic temp write cross-platform (Windows, POSIX, and root) with a directory at the temp path.
    mkdirSync(paths.configPath + '.' + process.pid + '.tmp')
    assert.throws(() => configure({ action: 'apply', value: 'ink', background: 'preset', opacity: 95 }, paths))
    assert.equal(readFileSync(paths.prefsPath, 'utf8'), prior)

    // Also test rollback when preferences.json did not exist beforehand
    rmSync(paths.prefsPath)
    assert.throws(() => configure({ action: 'apply', value: 'ink', background: 'preset', opacity: 95 }, paths))
    assert.equal(statSync(paths.prefsPath, { throwIfNoEntry: false }), undefined)
  } finally {
    cleanup()
  }
})

test('single-session scan matches full scan and desktop modules export cleanly', () => {
  const full = scan(0)
  if (full.rows.length) {
    const sid = full.rows[full.rows.length - 1].session
    const single = scan(0, sid)
    assert.deepEqual(single.rows, full.rows.filter(r => r.session === sid))
  }
  assert.equal(typeof localizeDesktop, 'function')
  assert.equal(typeof installMeter, 'function')
  assert.equal(typeof desktopAppearance, 'function')
})

test('zh-cn.mjs dictionary has zero duplicate keys', () => {
  const src = readFileSync(new URL('zh-cn.mjs', import.meta.url), 'utf8')
  const normalize = t => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‑‐–]/g, '-').replace(/[\u200b\u2060]/g, '').replace(/\s+/g, ' ').trim()
  const stripTail = t => t.replace(/(?:…|\.{3}|:|\.)$/, '').trim()
  const seen = new Map()
  const dupes = []
  for (const m of src.matchAll(/add\(`([\s\S]*?)`\)/g)) {
    for (const line of m[1].split('\n')) {
      const idx = line.indexOf('|')
      if (idx < 0) continue
      const k = stripTail(normalize(line.slice(0, idx).trim()).toLowerCase())
      const v = line.slice(idx + 1).trim()
      if (seen.has(k)) dupes.push(`${k}: ${seen.get(k)} vs ${v}`)
      seen.set(k, v)
    }
  }
  assert.deepEqual(dupes, [])
  assert.ok(seen.size >= 3000)
})

test('localizeDesktop translates phrases, templates, shortcuts, compound labels, and split text runs with full restore', () => {
  class FakeNode {
    constructor(type) { this.nodeType = type; this.parentElement = null; this.childNodes = []; this.isConnected = true }
    get previousSibling() {
      const list = this.parentElement?.childNodes
      if (!list) return null
      const i = list.indexOf(this)
      return i > 0 ? list[i - 1] : null
    }
    get nextSibling() {
      const list = this.parentElement?.childNodes
      if (!list) return null
      const i = list.indexOf(this)
      return i >= 0 && i < list.length - 1 ? list[i + 1] : null
    }
  }
  class FakeText extends FakeNode {
    constructor(data) { super(3); this.data = data }
  }
  class FakeElement extends FakeNode {
    constructor(tag, attrs = {}) {
      super(1)
      this.tagName = tag.toUpperCase()
      this.attrs = new Map(Object.entries(attrs))
    }
    append(...nodes) {
      for (const n of nodes) {
        n.parentElement = this
        this.childNodes.push(n)
      }
      return this
    }
    hasAttribute(k) { return this.attrs.has(k) }
    getAttribute(k) { return this.attrs.get(k) ?? null }
    setAttribute(k, v) { this.attrs.set(k, String(v)) }
    matches(sel) {
      return sel.split(',').some(raw => {
        const s = raw.trim()
        if (!s) return false
        if (s === 'a[href^="/c/"]') return this.tagName === 'A' && (this.getAttribute('href') || '').startsWith('/c/')
        if (s === '[data-sidebar-row-id] .truncate') return false
        if (s === '[data-testid="plugin-sidebar-sortable-item"] a') {
          return this.tagName === 'A' && !!this.parentElement?.closest?.('[data-testid="plugin-sidebar-sortable-item"]')
        }
        if (s === 'svg[aria-label]') return this.tagName === 'SVG' && this.hasAttribute('aria-label')
        if (s.startsWith('[contenteditable]')) return this.hasAttribute('contenteditable') && this.getAttribute('contenteditable') !== 'false'
        const eq = s.match(/^\[([a-z-]+)="([^"]+)"\]$/)
        if (eq) return this.getAttribute(eq[1]) === eq[2]
        const has = s.match(/^\[([a-z-]+)\]$/)
        if (has) return this.hasAttribute(has[1])
        if (s.startsWith('.')) return (this.getAttribute('class') || '').split(/\s+/).includes(s.slice(1))
        return this.tagName === s.toUpperCase()
      })
    }
    closest(sel) {
      for (let cur = this; cur; cur = cur.parentElement) if (cur.nodeType === 1 && cur.matches(sel)) return cur
      return null
    }
    querySelectorAll(sel) {
      const out = []
      const visit = el => {
        for (const c of el.childNodes) {
          if (c.nodeType !== 1) continue
          if (c.matches(sel)) out.push(c)
          visit(c)
        }
      }
      visit(this)
      return out
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null }
  }

  let observerCb
  class FakeMutationObserver {
    constructor(cb) { observerCb = cb }
    observe() {}
    disconnect() {}
  }

  const body = new FakeElement('body')
  // 1. Adjacent split text nodes (React JSX interpolation: <span>{n} minutes ago</span>)
  const splitSpan = new FakeElement('span')
  const tNum = new FakeText('5')
  const tUnit = new FakeText(' minutes ago')
  splitSpan.append(tNum, tUnit)

  // 2. Sidebar conversation row: title must stay intact, relative time translates
  const rowLink = new FakeElement('a', { href: '/c/12345678-1234-1234-1234-1234567890ab' })
  const rowTitle = new FakeElement('span').append(new FakeText('Settings'))
  const rowTime = new FakeElement('time').append(new FakeText('3m ago'))
  rowLink.append(rowTitle, rowTime)

  // 3. Agent message bubble: markdown prose untouched, action button text translates
  const bubble = new FakeElement('div', { 'data-testid': 'agent-message-bubble' })
  const md = new FakeElement('div', { 'data-markdown-root': '' }).append(new FakeText('Settings'))
  const proceedBtn = new FakeElement('button', { 'aria-label': 'Approve all' }).append(new FakeText('Proceed'))
  bubble.append(md, proceedBtn)

  // 4. Plugin sidebar & titlebar: only Zhiyun translates to 知韫 (and restores to Zhiyun on stop); other plugins untouched
  const zhiyunSidebar = new FakeElement('div', { 'data-testid': 'plugin-sidebar-sortable-item' })
  const zhiyunLink = new FakeElement('a', { href: '/plugins/agy-tools', 'aria-label': 'Zhiyun' })
    .append(new FakeElement('span').append(new FakeText('Zhiyun')))
  zhiyunSidebar.append(zhiyunLink)
  const otherSidebar = new FakeElement('div', { 'data-testid': 'plugin-sidebar-sortable-item' })
  const otherLink = new FakeElement('a', { href: '/plugins/other' })
    .append(new FakeElement('span').append(new FakeText('Settings')))
  otherSidebar.append(otherLink)
  const viewTitle = new FakeElement('div', { 'data-testid': 'plugin-view-title-bar-title' }).append(new FakeText('Zhiyun'))

  body.append(splitSpan, rowLink, bubble, zhiyunSidebar, otherSidebar, viewTitle)

  const doc = {
    documentElement: { lang: 'en' },
    body,
    addEventListener() {},
    removeEventListener() {},
    createTreeWalker(root) {
      const all = []
      const push = n => { for (const c of n.childNodes || []) { all.push(c); push(c) } }
      push(root === doc ? body : root)
      let i = -1
      return {
        get currentNode() { return all[i] },
        nextNode() { return ++i < all.length }
      }
    }
  }

  const saved = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    NodeFilter: globalThis.NodeFilter,
    MutationObserver: globalThis.MutationObserver
  }
  const win = { get top() { return win } }
  Object.assign(globalThis, {
    window: win,
    document: doc,
    Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
    NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4 },
    MutationObserver: FakeMutationObserver
  })

  try {
    assert.equal(localizeDesktop(true), true)
    const { translate, model } = win.guanlanChinese

    // Core phrases, trailing period handling, shortcuts, badges, compound labels, templates
    assert.equal(translate('Choose where terminal sessions appear', ''), '选择终端的显示位置')
    assert.equal(translate('Choose where terminal sessions appear.', ''), '选择终端的显示位置。')
    assert.equal(translate('New conversation (⌘N)', ''), '新建对话 (⌘N)')
    assert.equal(translate('Plan mode (Shift+Tab)', ''), '计划模式 (Shift+Tab)')
    assert.equal(translate('Worktrees (Beta)', ''), '工作树（测试版）')
    assert.equal(translate('Gemini 4 Pro (Recommended)', ''), 'Gemini 4 Pro（推荐）')
    assert.equal(translate('Modified · 2m ago', ''), '已修改 · 2分钟前')
    assert.equal(translate('Connected · 12 tools', ''), '已连接 · 12 个工具')
    assert.equal(translate('Swarm · 3 workers · Working', ''), '智能体蜂群 · 3 个执行成员 · 处理中')
    assert.equal(translate('Updated 5m ago', ''), '5分钟前更新')
    assert.equal(translate('Last run 3 hours ago', ''), '上次运行于 3 小时前')
    assert.equal(translate('Read 3 files', ''), '已读取 3 个文件')
    assert.equal(translate('12 matches in 4 files', ''), '在 4 个文件中找到 12 处匹配')
    assert.equal(translate('No items available', ''), '暂无可用项目')
    assert.equal(translate('Switch to Plan mode', ''), '切换到计划模式')
    assert.equal(translate('Open in VS Code', ''), '在 VS Code 中打开')
    assert.equal(translate('Reading server.mjs', ''), '正在读取 server.mjs')
    assert.equal(translate('Read our privacy policy', ''), undefined)
    assert.equal(translate('1M', ''), undefined)
    assert.equal(model('Claude Sonnet 4.6 · High'), 'Claude Sonnet 4.6 · 高')
    assert.equal(model('Gemini 4 Neon (XHigh)'), 'Gemini 4 Neon · 极高')

    // DOM walk results
    assert.equal(tNum.data, '5 分钟前')
    assert.equal(tUnit.data, '')
    assert.equal(rowTitle.childNodes[0].data, 'Settings') // conversation title protected!
    assert.equal(rowTime.childNodes[0].data, '3分钟前')
    assert.equal(md.childNodes[0].data, 'Settings') // markdown body protected!
    assert.equal(proceedBtn.childNodes[0].data, '继续执行')
    assert.equal(proceedBtn.getAttribute('aria-label'), '全部批准')
    assert.equal(zhiyunLink.childNodes[0].childNodes[0].data, '知韫')
    assert.equal(zhiyunLink.getAttribute('aria-label'), '知韫')
    assert.equal(otherLink.childNodes[0].childNodes[0].data, 'Settings') // other plugin names protected!
    assert.equal(viewTitle.childNodes[0].data, '知韫')

    // React updates split text node from "5" to "6"
    tNum.data = '6'
    observerCb([{ type: 'characterData', target: tNum }])
    assert.equal(tNum.data, '6 分钟前')
    assert.equal(tUnit.data, '')

    // Stop restores all original English text cleanly
    win.guanlanChinese.stop()
    assert.equal(doc.documentElement.lang, 'en')
    assert.equal(tNum.data, '6')
    assert.equal(tUnit.data, ' minutes ago')
    assert.equal(rowTime.childNodes[0].data, '3m ago')
    assert.equal(proceedBtn.childNodes[0].data, 'Proceed')
    assert.equal(proceedBtn.getAttribute('aria-label'), 'Approve all')
    assert.equal(zhiyunLink.childNodes[0].childNodes[0].data, 'Zhiyun')
    assert.equal(zhiyunLink.getAttribute('aria-label'), 'Zhiyun')
    assert.equal(viewTitle.childNodes[0].data, 'Zhiyun')
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  }
})

test('desktop SSH discovery parses loopback origins, verifies Hub DOM read-only, and installs theme standalone', () => {
  assert.deepEqual(parseLoopbackOrigin('http://127.0.0.1:45123/c/abc'), { origin: 'http://127.0.0.1:45123', port: '45123' })
  assert.deepEqual(parseLoopbackOrigin('http://localhost:5387/'), { origin: 'http://localhost:5387', port: '5387' })
  assert.deepEqual(parseLoopbackOrigin('https://[::1]:8443/app'), { origin: 'https://[::1]:8443', port: '8443' })
  assert.equal(parseLoopbackOrigin('https://example.com:443/'), null)
  assert.equal(parseLoopbackOrigin('http://127.0.0.1.evil.com:8080/'), null)
  assert.equal(parseLoopbackOrigin('http://127.0.0.1/no-port'), null)
  assert.equal(parseLoopbackOrigin('devtools://devtools/bundled/inspector.html'), null)

  assert.equal(appDataDir('darwin', {}, '/Users/u'), '/Users/u/Library/Application Support/Antigravity')
  assert.equal(appDataDir('win32', { APPDATA: 'C:\\win\\roaming' }, 'C:\\u'), 'C:\\win\\roaming\\Antigravity')
  assert.equal(appDataDir('linux', { XDG_CONFIG_HOME: '/cfg' }, '/u'), '/cfg/Antigravity')

  function makeEnv({ hasAgyAttr = false, hasShell = false, top = true } = {}) {
    const attrs = new Map(hasAgyAttr ? [['data-agy-theme', 'dark']] : [])
    let styleEl = null
    const body = {
      hasAttribute: k => attrs.has(k),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      removeAttribute: k => attrs.delete(k)
    }
    const head = {
      append(el) { styleEl = el; el.sheet = {} }
    }
    const doc = {
      head,
      body,
      getElementById: id => (styleEl?.id === id ? styleEl : null),
      createElement: () => ({ id: '', textContent: '', sheet: null, remove() { styleEl = null } }),
      querySelector: sel => (hasShell && sel.includes('.agy-shell') ? {} : null)
    }
    const win = {}
    win.top = top ? win : {}
    return { ctx: { window: win, document: doc }, attrs, getStyle: () => styleEl }
  }

  // Ordinary localhost web page must be rejected without touching DOM
  const plain = makeEnv()
  assert.equal(runInNewContext(verifyHub, plain.ctx), false)
  assert.equal(plain.attrs.size, 0)
  assert.equal(plain.getStyle(), null)

  // Iframe must be rejected even if it looks like Hub DOM
  const framed = makeEnv({ hasAgyAttr: true, hasShell: true, top: false })
  assert.equal(runInNewContext(verifyHub, framed.ctx), false)

  // Remote SSH Antigravity Hub matches via either data-agy-theme or .agy-shell
  const sshA = makeEnv({ hasAgyAttr: true })
  const sshB = makeEnv({ hasShell: true })
  assert.equal(runInNewContext(verifyHub, sshA.ctx), true)
  assert.equal(runInNewContext(verifyHub, sshB.ctx), true)

  // Standalone installTheme.toString() sets and cleans up data-zhiyun-theme + <style>
  const themeCall = '(' + installTheme.toString() + ')'
  assert.equal(runInNewContext(themeCall + '("body{}")', sshB.ctx), true)
  assert.equal(sshB.attrs.has('data-zhiyun-theme'), true)
  assert.equal(sshB.getStyle()?.textContent, 'body{}')
  assert.equal(runInNewContext(themeCall + '("")', sshB.ctx), true)
  assert.equal(sshB.attrs.has('data-zhiyun-theme'), false)
  assert.equal(sshB.getStyle(), null)
})

test('configure initializes missing config.json on fresh remote hosts and restores cleanly', () => {
  const { paths, cleanup } = tempPaths()
  try {
    // configDir and config.json do not exist yet (e.g., brand-new remote SSH Linux host)
    assert.equal(statSync(paths.configPath, { throwIfNoEntry: false }), undefined)
    const applied = configure({ action: 'apply', value: 'ink', background: 'preset', opacity: 90 }, paths)
    assert.equal(applied.theme, 'ink')
    assert.equal(applied.canRestore, true)
    const written = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.equal(written.userSettings.themeMode, 'THEME_MODE_DARK')
    assert.deepEqual(written.userSettings.customThemeSeedsDark, themes.ink)
    assert.ok(windowTheme(preferences(paths), paths).includes('body:is([data-agy-theme],[data-zhiyun-theme])'))

    const restored = configure({ action: 'restore' }, paths)
    assert.equal(restored.canRestore, false)
    const afterRestore = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.deepEqual(afterRestore, { userSettings: {} })
  } finally {
    cleanup()
  }
})

test('remote SSH loopback bridge enforces auth, origin/host guards, pagination, and CLI preference helpers', async () => {
  const { paths, cleanup } = tempPaths()
  const token = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f60001'
  const session = '12345678-1234-1234-1234-1234567890ab'
  const otherSession = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
  const entries = Array.from({ length: 10 }, (_, i) => ({
    at: 1700000000000 + i * 1000, step: 10 - i, turn: 1, model: 'Gemini 4 Neon (XHigh)',
    input: 1000, cache: 9000, output: 300, thinking: 100, response: 200,
    ttft: 0.8, duration: 2.1, speed: 95.2, cost: 0.012, source: 'estimate', session: session.slice(0, 8), events: []
  }))
  const server = startBridge({ port: 0, token }, async id => id === session ? {
    title: 'Remote SSH Build',
    busy: false,
    started: 1700000000000,
    capacity: { used: 42000, limit: 1000000, groups: [{ label: ['消息', 'Messages'], tokens: 42000 }] },
    entries
  } : null)
  assert.ok(server)
  await new Promise(resolve => server.once('listening', resolve))
  const port = server.address().port

  try {
    // Missing or wrong Bearer token -> 401
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/${session}`)).status, 401)
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/${session}`, {
      headers: { Authorization: 'Bearer ' + '0'.repeat(64) }
    })).status, 401)

    // Cross-origin browser request rejected -> 403
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/${session}`, {
      headers: { Authorization: 'Bearer ' + token, Origin: 'https://evil.example' }
    })).status, 403)

    // Non-GET rejected -> 405, invalid UUID -> 400, unknown session -> 404
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/${session}`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token }
    })).status, 405)
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/not-a-uuid`, {
      headers: { Authorization: 'Bearer ' + token }
    })).status, 400)
    assert.equal((await fetch(`http://127.0.0.1:${port}/conversation/${otherSession}`, {
      headers: { Authorization: 'Bearer ' + token }
    })).status, 404)

    // Valid fetchRemoteUsage returns paged telemetry + capacity ring data
    const page0 = await fetchRemoteUsage(session, 0, [{ port, token }])
    assert.equal(page0.title, 'Remote SSH Build')
    assert.equal(page0.count, 10)
    assert.equal(page0.pages, 2)
    assert.equal(page0.entries.length, 8)
    assert.equal(page0.capacity.used, 42000)

    const page1 = await fetchRemoteUsage(session, 1, [{ port, token }])
    assert.equal(page1.page, 1)
    assert.equal(page1.entries.length, 2)

    // Preference helpers persist & normalize cleanly without breaking theme prefs
    const cfg = initBridge(19372, paths)
    assert.equal(cfg.port, 19372)
    assert.match(cfg.token, /^[a-f0-9]{64}$/)
    const remotes = addRemote(19372, cfg.token, paths)
    assert.deepEqual(remotes, [{ port: 19372, token: cfg.token }])
    assert.deepEqual(preferences(paths).bridge, cfg)
    assert.deepEqual(preferences(paths).remotes, [{ port: 19372, token: cfg.token }])

    disableBridge(paths)
    assert.equal(preferences(paths).bridge, undefined)
    assert.equal(preferences(paths).remotes, undefined)
  } finally {
    await new Promise(resolve => server.close(resolve))
    cleanup()
  }
})

test('discoverDaemonClients resolves env vars and remote daemon JSON variants on loopback only', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-daemon-test-'))
  try {
    const d1 = join(dir, 'daemon')
    const d2 = join(dir, 'hub-server')
    mkdirSync(d1, { recursive: true })
    mkdirSync(d2, { recursive: true })

    writeFileSync(join(d1, 'hub_5001.json'), JSON.stringify({ httpPort: 5001, csrfToken: 'tok-local' }))
    writeFileSync(join(d2, 'server.json'), JSON.stringify({ http_port: 6002, csrf_token: 'tok-snake' }))
    writeFileSync(join(d2, 'addr.json'), JSON.stringify({ address: 'localhost:6003', csrfToken: 'tok-addr' }))
    writeFileSync(join(d2, 'remote-evil.json'), JSON.stringify({ address: '192.168.1.9:6004', csrfToken: 'tok-evil' }))

    const clients = discoverDaemonClients({
      ANTIGRAVITY_LS_ADDRESS: '127.0.0.1:5387',
      ANTIGRAVITY_CSRF_TOKEN: 'tok-env'
    }, [d1, d2])

    assert.deepEqual(clients.map(c => `${c.host}:${c.port}:${c.csrfToken}`), [
      '127.0.0.1:5387:tok-env',
      ...clients.slice(1).map(c => `${c.host}:${c.port}:${c.csrfToken}`)
    ])
    const byEndpoint = new Map(clients.map(c => [`${c.host}:${c.port}`, c.csrfToken]))
    assert.equal(byEndpoint.get('127.0.0.1:5387'), 'tok-env')
    assert.equal(byEndpoint.get('127.0.0.1:5001'), 'tok-local')
    assert.equal(byEndpoint.get('127.0.0.1:6002'), 'tok-snake')
    assert.equal(byEndpoint.get('localhost:6003'), 'tok-addr')
    assert.equal(byEndpoint.has('192.168.1.9:6004'), false)

    // Non-loopback ANTIGRAVITY_LS_ADDRESS must be ignored
    const rejected = discoverDaemonClients({
      ANTIGRAVITY_LS_ADDRESS: 'evil.example:5387',
      ANTIGRAVITY_CSRF_TOKEN: 'tok-env'
    }, [])
    assert.deepEqual(rejected, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('usage view=tree groups by session -> turn -> step with accurate rollups, sorting, filtering, and on-demand expand', () => {
  const now = Date.now()
  const sA = 'aaaaaaaa-1111-1111-1111-111111111111'
  const sB = 'bbbbbbbb-2222-2222-2222-222222222222'
  const scanned = {
    hasSource: true,
    partial: false,
    rows: [
      // Session A, Turn 1 (2 steps, 1 error)
      {
        session: sA, turn: 1, step: 2, at: now - 50000, model: 'Gemini 4 Neon (High)',
        input: 1000, cache: 9000, output: 300, thinking: 100, response: 200,
        duration: 4, cost: 0.02, source: 'ledger',
        events: [{ tool: 'read_file', service: '', status: 'DONE', action: 'read', paths: ['/a.js'] }]
      },
      {
        session: sA, turn: 1, step: 5, at: now - 40000, model: 'Gemini 4 Neon (High)',
        input: 2000, cache: 8000, output: 500, thinking: 200, response: 300,
        duration: 6, cost: 0.05, source: 'estimate',
        events: [{ tool: 'fast_batch_search', service: 'agy-fast', status: 'ERROR', action: '', paths: [] }]
      },
      // Session A, Turn 2 (1 step, higher cost)
      {
        session: sA, turn: 2, step: 9, at: now - 20000, model: 'Gemini 4 Carbon (High)',
        input: 4000, cache: 16000, output: 800, thinking: 300, response: 500,
        duration: 15, cost: 0.12, source: 'estimate',
        events: [{ tool: 'edit_file', service: '', status: 'DONE', action: 'edit', paths: ['/b.js'] }]
      },
      // Session B, Turn 0 (subagent initial) + ungrouped ledger row (turn undefined)
      {
        session: sB, turn: 0, step: 2, at: now - 10000, model: 'Gemini 4 Hydrogen (High)',
        input: 500, cache: 4500, output: 150,
        duration: 2, cost: 0.01, source: 'ledger',
        events: []
      },
      {
        session: sB, step: 6, at: now - 5000, model: 'Gemini 4 Hydrogen (High)',
        input: 500, cache: 500, output: 100,
        duration: 3, cost: 0.005, source: 'ledger'
      }
    ]
  }

  // Default latest sort: Session B (newest) -> Session A
  const tree = usage({ days: 1, view: 'tree', sort: 'latest' }, scanned)
  assert.equal(tree.view, 'tree')
  assert.equal(tree.sessionCount, 2)
  assert.equal(tree.turnCount, 4)
  assert.equal(tree.matches, 5)
  assert.deepEqual(tree.sessions.map(s => s.id), ['bbbbbbbb', 'aaaaaaaa'])

  // Session B separates turn=0 and turn=null ('none')
  const sessB = tree.sessions[0]
  assert.equal(sessB.turnCount, 2)
  assert.deepEqual(sessB.turns.map(t => ({ key: t.key, turn: t.turn })), [
    { key: 'none', turn: null },
    { key: '0', turn: 0 }
  ])
  assert.equal(sessB.thinking, null)
  assert.equal(sessB.thinkingCount, 0)

  // Session A rollups across turns and steps
  const sessA = tree.sessions[1]
  assert.equal(sessA.turnCount, 2)
  assert.equal(sessA.count, 3)
  assert.equal(sessA.input, 7000)
  assert.equal(sessA.cache, 33000)
  assert.equal(sessA.thinking, 600)
  assert.equal(sessA.response, 1000)
  assert.equal(sessA.duration, 25)
  assert.equal(sessA.tools, 3)
  assert.equal(sessA.mcp, 1)
  assert.equal(sessA.errors, 1)
  assert.ok(Math.abs(sessA.cost - 0.19) < 1e-12)
  assert.equal(sessA.estimated, 2)
  assert.deepEqual(sessA.models, ['Gemini 4 Neon (High)', 'Gemini 4 Carbon (High)'])
  assert.deepEqual(sessA.turns.map(t => t.turn), [2, 1])
  assert.deepEqual(sessA.turns[1].steps.map(st => st.step), [5, 2])

  // Cost sort orders sessions, turns, and steps by aggregated cost descending
  const byCost = usage({ days: 1, view: 'tree', sort: 'cost' }, scanned)
  assert.deepEqual(byCost.sessions.map(s => s.id), ['aaaaaaaa', 'bbbbbbbb'])
  assert.deepEqual(byCost.sessions[0].turns.map(t => t.turn), [2, 1])
  assert.deepEqual(byCost.sessions[0].turns[1].steps.map(st => st.step), [5, 2])

  // Oldest sort orders ascending at every tier
  const byOldest = usage({ days: 1, view: 'tree', sort: 'oldest' }, scanned)
  assert.deepEqual(byOldest.sessions.map(s => s.id), ['aaaaaaaa', 'bbbbbbbb'])
  assert.deepEqual(byOldest.sessions[0].turns.map(t => t.turn), [1, 2])
  assert.deepEqual(byOldest.sessions[0].turns[0].steps.map(st => st.step), [2, 5])

  // Scope filter keeps only matching sessions/turns/steps and rolls up matched counts
  const errOnly = usage({ days: 1, view: 'tree', scope: 'errors' }, scanned)
  assert.equal(errOnly.sessionCount, 1)
  assert.equal(errOnly.turnCount, 1)
  assert.equal(errOnly.matches, 1)
  assert.equal(errOnly.sessions[0].id, 'aaaaaaaa')
  assert.equal(errOnly.sessions[0].turns[0].turn, 1)
  assert.deepEqual(errOnly.sessions[0].turns[0].steps.map(st => st.step), [5])

  // Large page (>120 steps) only inlines first turn unless explicitly requested via expand
  const bigRows = []
  for (let s = 0; s < 12; s++) {
    const sid = String(s + 1).padStart(8, '0') + '-0000-0000-0000-000000000000'
    for (let t = 1; t <= 2; t++) {
      for (let k = 0; k < 10; k++) {
        bigRows.push({
          session: sid, turn: t, step: t * 100 + k, at: now - (12 - s) * 100000 + t * 1000 + k,
          model: 'Gemini 4 Neon (High)', input: 100, cache: 900, output: 50, cost: 0.001, source: 'estimate', events: []
        })
      }
    }
  }
  const bigPage0 = usage({ days: 1, view: 'tree', page: 0 }, { hasSource: true, partial: false, rows: bigRows })
  assert.equal(bigPage0.sessionCount, 12)
  assert.equal(bigPage0.pages, 2)
  assert.equal(bigPage0.sessions.length, 10)
  assert.equal(Array.isArray(bigPage0.sessions[0].turns[0].steps), true)
  assert.equal(bigPage0.sessions[0].turns[1].steps, null)
  assert.equal(bigPage0.sessions[1].turns[0].steps, null)

  const targetKey = bigPage0.sessions[1].id + ':' + bigPage0.sessions[1].turns[0].key
  const bigExpanded = usage({ days: 1, view: 'tree', page: 0, expand: [targetKey] }, { hasSource: true, partial: false, rows: bigRows })
  assert.equal(bigExpanded.sessions[1].turns[0].steps.length, 10)

  const bigPage1 = usage({ days: 1, view: 'tree', page: 1 }, { hasSource: true, partial: false, rows: bigRows })
  assert.equal(bigPage1.sessions.length, 2)
})

test('dashboard.html inline script parses cleanly', () => {
  const html = readFileSync(new URL('dashboard.html', import.meta.url), 'utf8')
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(match)
  new Function(match[1])
})

test('pageLiveUsage computes full-session summary and per-turn totals across pages', () => {
  const entries = [
    // Turn 2 (2 steps on page 0)
    { at: 1700000010000, step: 10, turn: 2, input: 1000, cache: 9000, output: 300, thinking: 100, response: 200, duration: 5, cost: 0.04, source: 'estimate', events: [{ tool: 'edit_file', service: '', status: 'DONE', files: ['a.js'] }] },
    { at: 1700000009000, step: 9, turn: 2, input: 1000, cache: 4000, output: 200, thinking: 50, response: 150, duration: 3, cost: 0.02, source: 'ledger', events: [{ tool: 'fast_batch_search', service: 'agy-fast', status: 'ERROR', files: [] }] },
    // Turn 1 (3 steps: 1 on page 0, 2 on page 1 when size=3)
    { at: 1700000008000, step: 8, turn: 1, input: 500, cache: 4500, output: 100, thinking: 20, response: 80, duration: 2, cost: 0.01, source: 'ledger', events: [] },
    { at: 1700000007000, step: 7, turn: 1, input: 500, cache: 4500, output: 100, thinking: 30, response: 70, duration: 4, cost: 0.01, source: 'ledger', events: [{ tool: 'read_file', service: '', status: 'DONE', files: ['b.js'] }] },
    { at: 1700000006000, step: 6, turn: 1, input: 1000, cache: 0, output: 100, duration: 1, cost: 0.02, source: 'estimate', events: [] }
  ]
  const page0 = pageLiveUsage({ title: 'Demo', busy: true, started: 1700000010000, capacity: null, entries }, 0, 3)
  assert.equal(page0.count, 5)
  assert.equal(page0.pages, 2)
  assert.equal(page0.entries.length, 3)
  assert.equal(page0.summary.turns, 2)
  assert.equal(page0.summary.input, 4000)
  assert.equal(page0.summary.cache, 22000)
  assert.equal(page0.summary.thinking, 200)
  assert.equal(page0.summary.thinkingCount, 4)
  assert.equal(page0.summary.response, 600)
  assert.equal(page0.summary.duration, 15)
  assert.equal(page0.summary.tools, 3)
  assert.equal(page0.summary.mcp, 1)
  assert.equal(page0.summary.errors, 1)
  assert.ok(Math.abs(page0.summary.cost - 0.10) < 1e-12)
  assert.equal(page0.summary.estimated, 2)
  // Turn 1 spans pages, but turnTotals['1'] reflects all 3 steps of Turn 1
  assert.equal(page0.turnTotals['2'].count, 2)
  assert.equal(page0.turnTotals['1'].count, 3)
  assert.ok(Math.abs(page0.turnTotals['1'].cost - 0.04) < 1e-12)
  assert.equal(page0.turnTotals['1'].duration, 7)

  const page1 = pageLiveUsage({ title: 'Demo', busy: false, started: 1700000010000, capacity: null, entries }, 1, 3)
  assert.deepEqual(Object.keys(page1.turnTotals), ['1'])
  assert.equal(page1.turnTotals['1'].count, 3)
})

test('checkHealth, discoverLocalHubPorts, readDevToolsPort, and diagnoseDesktop verify desktop readiness', async () => {
  // 1. checkHealth detects missing style, theme attribute, zh-CN alive(), or meter
  const makePage = ({ style = true, sheet = true, themeAttr = true, zh = true, zhAlive = true, meter = true } = {}) => {
    const styleEl = style ? { id: 'guanlan-window-theme', sheet: sheet ? {} : null } : null
    const doc = {
      head: {},
      body: { hasAttribute: k => k === 'data-zhiyun-theme' && themeAttr },
      getElementById: id => (id === 'guanlan-window-theme' ? styleEl : null)
    }
    const win = {
      guanlanChinese: zh ? { alive: () => zhAlive } : undefined,
      zhiyunMeter: meter ? {} : undefined
    }
    return { window: win, document: doc }
  }
  const runCheck = (expected, opts) => runInNewContext(
    '(' + checkHealth.toString() + ')(' + JSON.stringify(expected) + ')',
    makePage(opts)
  )
  const fullReq = { needTheme: true, needLang: true, needMeter: true }
  assert.equal(runCheck(fullReq), true)
  assert.equal(runCheck(fullReq, { style: false }), false)
  assert.equal(runCheck(fullReq, { sheet: false }), false)
  assert.equal(runCheck(fullReq, { themeAttr: false }), false)
  assert.equal(runCheck(fullReq, { zh: false }), false)
  assert.equal(runCheck(fullReq, { zhAlive: false }), false)
  assert.equal(runCheck(fullReq, { meter: false }), false)
  assert.equal(runCheck({ needTheme: false, needLang: false, needMeter: false }, { style: false, zh: false, meter: false }), true)

  // 2. discoverLocalHubPorts merges daemon clients and legacy hub_<port>.json
  const dir = mkdtempSync(join(tmpdir(), 'agy-desktop-diag-'))
  try {
    writeFileSync(join(dir, 'hub_5501.json'), '{}')
    const ports = discoverLocalHubPorts([{ port: '5387' }, { port: '6002' }], dir)
    assert.deepEqual([...ports].sort(), ['5387', '5501', '6002'])

    // 3. readDevToolsPort parses missing, invalid, and valid files
    assert.deepEqual(readDevToolsPort(dir), { status: 'missing', port: null })
    writeFileSync(join(dir, 'DevToolsActivePort'), 'not-a-port\n')
    assert.deepEqual(readDevToolsPort(dir), { status: 'invalid', port: null })
    writeFileSync(join(dir, 'DevToolsActivePort'), '9222\n/devtools/browser/abc\n')
    assert.deepEqual(readDevToolsPort(dir), { status: 'ok', port: '9222' })

    // 4. diagnoseDesktop reports missing port, unreachable CDP, no hub window, and ok targets
    const dMissing = await diagnoseDesktop({
      readPort: () => ({ status: 'missing', port: null }),
      discoverPorts: () => new Set(['5387'])
    })
    assert.equal(dMissing.hint, 'devtools_port_missing')
    assert.equal(dMissing.cdpReachable, false)

    const dUnreach = await diagnoseDesktop({
      readPort: () => ({ status: 'ok', port: '9222' }),
      discoverPorts: () => new Set(['5387']),
      fetchFn: async () => { throw new Error('ECONNREFUSED') }
    })
    assert.equal(dUnreach.hint, 'cdp_unreachable')
    assert.equal(dUnreach.devToolsPort, '9222')

    const dOk = await diagnoseDesktop({
      readPort: () => ({ status: 'ok', port: '9222' }),
      discoverPorts: () => new Set(['5387']),
      fetchFn: async () => ({
        ok: true,
        json: async () => [
          { type: 'page', id: 'aaa1', url: 'http://127.0.0.1:5387/c/123' },
          { type: 'page', id: 'bbb2', url: 'http://127.0.0.1:41234/' },
          { type: 'page', id: 'ccc3', url: 'https://example.com/' },
          { type: 'background_page', id: 'ddd4', url: 'http://127.0.0.1:5387/' }
        ]
      })
    })
    assert.equal(dOk.hint, 'ok')
    assert.equal(dOk.cdpReachable, true)
    assert.equal(dOk.pageTargets, 3)
    assert.equal(dOk.loopbackTargets, 2)
    assert.equal(dOk.localHubTargets, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

async function waitFor(predicate, timeoutMs = 1500) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return true
    await new Promise(r => setTimeout(r, 15))
  }
  return predicate()
}

test('desktopAppearance recovers from handshake timeout, port change, vanished targets, and CDP context loss', async () => {
  let currentPort = '9222'
  let targets = [{ type: 'page', id: 'aa01', url: 'http://127.0.0.1:5387/c/1' }]
  let hangFirstConnect = true
  let failNextHealthWithError = false
  const sockets = []

  class FakeWebSocket {
    static OPEN = 1
    static CLOSED = 3
    constructor(url) {
      this.url = url
      this.readyState = 0
      this.closed = false
      sockets.push(this)
      if (hangFirstConnect) {
        hangFirstConnect = false
        return // Simulate hanging WS handshake that never fires onopen
      }
      queueMicrotask(() => {
        if (this.closed) return
        this.readyState = FakeWebSocket.OPEN
        this.onopen?.()
      })
    }
    send(raw) {
      const msg = JSON.parse(raw)
      queueMicrotask(() => {
        if (this.closed) return
        if (msg.method === 'Page.getFrameTree') {
          const target = targets.find(t => this.url.endsWith('/' + t.id))
          this.onmessage?.({ data: JSON.stringify({ id: msg.id, result: { frameTree: { frame: { id: 'f1', url: target?.url || 'http://127.0.0.1:5387/' } } } }) })
        } else if (msg.method === 'Page.createIsolatedWorld') {
          this.onmessage?.({ data: JSON.stringify({ id: msg.id, result: { executionContextId: 42 } }) })
        } else if (msg.method === 'Runtime.evaluate') {
          const expr = msg.params.expression
          if (expr.includes('window.zhiyunMeter?.state()')) {
            this.onmessage?.({ data: JSON.stringify({ id: msg.id, result: { result: { value: ['', 0] } } }) })
          } else if (expr.includes('needTheme')) {
            if (failNextHealthWithError) {
              failNextHealthWithError = false
              this.onmessage?.({ data: JSON.stringify({ id: msg.id, error: { code: -32000, message: 'Cannot find context' } }) })
            } else {
              this.onmessage?.({ data: JSON.stringify({ id: msg.id, result: { result: { value: true } } }) })
            }
          } else {
            this.onmessage?.({ data: JSON.stringify({ id: msg.id, result: { result: { value: true } } }) })
          }
        }
      })
    }
    close() {
      if (this.closed) return
      this.closed = true
      this.readyState = FakeWebSocket.CLOSED
      queueMicrotask(() => this.onclose?.())
    }
  }

  const ctl = desktopAppearance({ lang: 'zh', css: 'body{}', remotes: [] }, {
    readPort: () => ({ status: 'ok', port: currentPort }),
    discoverPorts: () => new Set(['5387']),
    fetchFn: async () => ({ ok: true, json: async () => targets }),
    WebSocketCtor: FakeWebSocket,
    discoverIntervalMs: 30,
    pollIntervalMs: 500,
    connectTimeoutMs: 45,
    requestTimeoutMs: 80,
    healCooldownMs: 0
  })

  try {
    // 1. First WS hangs -> times out and reconnects on second WS
    assert.equal(await waitFor(() => ctl.connected && sockets.length >= 2), true)
    assert.equal(sockets[0].closed, true)
    assert.ok(ctl.diagnostics.reconnects >= 1)
    assert.equal(ctl.diagnostics.port, '9222')

    // 2. CDP context error on healthCheck triggers drop & automatic reconnect
    const beforeErrorCount = sockets.length
    failNextHealthWithError = true
    assert.equal(await waitFor(() => sockets.length > beforeErrorCount && ctl.connected), true)

    // 3. DevToolsActivePort changes (Antigravity upgrade/restart) -> drops old sockets & connects on new port
    const prevSocket = sockets[sockets.length - 1]
    currentPort = '9333'
    targets = [{ type: 'page', id: 'bb02', url: 'http://127.0.0.1:5387/c/2' }]
    assert.equal(await waitFor(() => ctl.diagnostics.port === '9333' && ctl.connected), true)
    assert.equal(prevSocket.closed, true)
    assert.ok(sockets[sockets.length - 1].url.startsWith('ws://127.0.0.1:9333/devtools/page/bb02'))

    // 4. Target vanishes from /json/list without firing onclose -> pruned cleanly
    targets = []
    assert.equal(await waitFor(() => !ctl.connected && ctl.diagnostics.attached === 0), true)
    assert.equal(ctl.diagnostics.state, 'no_hub_window')
  } finally {
    ctl.close()
  }
})

test('desktopAppearance avoids permanent probe blacklist, reconciles concurrent set(), promotes localHub, and self-heals DOM', async () => {
  let localPorts = new Set()
  let verifyAttempts = 0
  let verifyPasses = false
  let healthy = true
  let delayFirstApply = true
  const appliedExprs = []
  const targets = [{ type: 'page', id: 'cc03', url: 'http://127.0.0.1:45123/' }]

  class FakeWebSocket {
    static OPEN = 1
    static CLOSED = 3
    constructor(url) {
      this.url = url
      this.readyState = 0
      this.closed = false
      queueMicrotask(() => {
        if (this.closed) return
        this.readyState = FakeWebSocket.OPEN
        this.onopen?.()
      })
    }
    send(raw) {
      const msg = JSON.parse(raw)
      const respond = payload => {
        if (this.closed) return
        this.onmessage?.({ data: JSON.stringify({ id: msg.id, ...payload }) })
      }
      if (msg.method === 'Page.getFrameTree') {
        queueMicrotask(() => respond({ result: { frameTree: { frame: { id: 'f1', url: targets[0].url } } } }))
      } else if (msg.method === 'Page.createIsolatedWorld') {
        queueMicrotask(() => respond({ result: { executionContextId: 77 } }))
      } else if (msg.method === 'Runtime.evaluate') {
        const expr = msg.params.expression
        if (expr === verifyHub) {
          verifyAttempts++
          if (verifyAttempts >= 4) verifyPasses = true // Exceeds 2-entry backoffMs to prove no permanent blacklist
          queueMicrotask(() => respond({ result: { result: { value: verifyPasses } } }))
        } else if (expr.includes('needTheme')) {
          const ok = healthy
          healthy = true
          queueMicrotask(() => respond({ result: { result: { value: ok } } }))
        } else if (expr.includes('window.zhiyunMeter?.state()')) {
          queueMicrotask(() => respond({ result: { result: { value: ['', 0] } } }))
        } else {
          appliedExprs.push(expr)
          if (delayFirstApply) {
            delayFirstApply = false
            setTimeout(() => respond({ result: { result: { value: true } } }), 45)
          } else {
            queueMicrotask(() => respond({ result: { result: { value: true } } }))
          }
        }
      }
    }
    close() {
      if (this.closed) return
      this.closed = true
      this.readyState = FakeWebSocket.CLOSED
      queueMicrotask(() => this.onclose?.())
    }
  }

  const ctl = desktopAppearance({ lang: 'zh', css: 'body{color:red}', remotes: [] }, {
    readPort: () => ({ status: 'ok', port: '9222' }),
    discoverPorts: () => localPorts,
    fetchFn: async () => ({ ok: true, json: async () => targets }),
    WebSocketCtor: FakeWebSocket,
    discoverIntervalMs: 25,
    pollIntervalMs: 500,
    connectTimeoutMs: 200,
    requestTimeoutMs: 200,
    healCooldownMs: 0,
    backoffMs: [15, 20]
  })

  try {
    // 1. Fails verifyHub 3 times (> backoffMs.length === 2), still retries and starts first apply on 4th try
    assert.equal(await waitFor(() => appliedExprs.length === 1), true)
    assert.equal(verifyAttempts, 4)

    // 2. Concurrent set() while initial apply is in-flight must NOT be dropped
    ctl.set({ lang: 'en', css: 'body{color:blue}' })
    assert.equal(await waitFor(() => ctl.connected && appliedExprs.length >= 2), true)
    assert.ok(appliedExprs[1].includes('guanlanChinese?.stop()'))
    assert.ok(appliedExprs[1].includes('body{color:blue}'))
    assert.equal(ctl.diagnostics.remoteReady, 1)
    assert.equal(ctl.diagnostics.localReady, 0)

    // 3. Hub daemon JSON appears late -> window is promoted to localHub and installs meter in-place
    const beforePromote = appliedExprs.length
    localPorts = new Set(['45123'])
    assert.equal(await waitFor(() => ctl.diagnostics.localReady === 1 && appliedExprs.length > beforePromote), true)
    assert.ok(appliedExprs[appliedExprs.length - 1].includes('zhiyun-capacity'))

    // 4. DOM wiped (checkHealth returns false) -> automatic in-place self-heal increments heals
    const beforeHeal = appliedExprs.length
    healthy = false
    assert.equal(await waitFor(() => ctl.diagnostics.heals >= 1 && appliedExprs.length > beforeHeal), true)
    assert.equal(ctl.connected, true)
  } finally {
    ctl.close()
  }
})

test('desktopAppearance heals missing meter during poll and drops on repeated poll timeouts', async () => {
  let meterGone = false
  let stallPoll = false
  let applyCount = 0
  let socketCount = 0
  const targets = [{ type: 'page', id: 'dd04', url: 'http://127.0.0.1:5387/c/1' }]

  class FakeWebSocket {
    static OPEN = 1
    static CLOSED = 3
    constructor(url) {
      this.url = url
      this.readyState = 0
      this.closed = false
      socketCount++
      queueMicrotask(() => {
        if (this.closed) return
        this.readyState = FakeWebSocket.OPEN
        this.onopen?.()
      })
    }
    send(raw) {
      const msg = JSON.parse(raw)
      const respond = payload => {
        if (this.closed) return
        this.onmessage?.({ data: JSON.stringify({ id: msg.id, ...payload }) })
      }
      if (msg.method === 'Page.getFrameTree') {
        queueMicrotask(() => respond({ result: { frameTree: { frame: { id: 'f1', url: targets[0].url } } } }))
      } else if (msg.method === 'Page.createIsolatedWorld') {
        queueMicrotask(() => respond({ result: { executionContextId: 88 } }))
      } else if (msg.method === 'Runtime.evaluate') {
        const expr = msg.params.expression
        if (expr.includes('window.zhiyunMeter?.state()')) {
          if (stallPoll) return // Intentionally never reply to trigger requestTimeoutMs
          const val = meterGone ? undefined : ['', 0]
          if (meterGone) meterGone = false
          queueMicrotask(() => respond({ result: { result: { value: val } } }))
        } else if (expr.includes('needTheme')) {
          queueMicrotask(() => respond({ result: { result: { value: true } } }))
        } else {
          applyCount++
          // Confirm compound expression checks all steps together
          assert.ok(expr.startsWith('(() => Boolean('))
          queueMicrotask(() => respond({ result: { result: { value: true } } }))
        }
      }
    }
    close() {
      if (this.closed) return
      this.closed = true
      this.readyState = FakeWebSocket.CLOSED
      queueMicrotask(() => this.onclose?.())
    }
  }

  const ctl = desktopAppearance({ lang: 'zh', css: 'body{}', remotes: [] }, {
    readPort: () => ({ status: 'ok', port: '9222' }),
    discoverPorts: () => new Set(['5387']),
    fetchFn: async () => ({ ok: true, json: async () => targets }),
    WebSocketCtor: FakeWebSocket,
    discoverIntervalMs: 40,
    pollIntervalMs: 25,
    connectTimeoutMs: 100,
    requestTimeoutMs: 40,
    healCooldownMs: 0
  })

  try {
    assert.equal(await waitFor(() => ctl.connected && applyCount >= 1), true)

    // 1. poll() sees window.zhiyunMeter?.state() === undefined -> self-heals in-place
    const prevApplies = applyCount
    meterGone = true
    assert.equal(await waitFor(() => ctl.diagnostics.heals >= 1 && applyCount > prevApplies), true)

    // 2. Repeated poll timeouts drop the stuck socket and reconnect cleanly
    const prevSockets = socketCount
    stallPoll = true
    assert.equal(await waitFor(() => ctl.diagnostics.reconnects >= 1 && socketCount > prevSockets, 2000), true)
    stallPoll = false
    assert.equal(await waitFor(() => ctl.connected), true)
  } finally {
    ctl.close()
  }
})

test('createHubIndex skips dead ports during cooldown, probes new tokens immediately, and recovers after backoff', async () => {
  let clock = 10_000
  let clients = [
    { host: '127.0.0.1', port: '40001', csrfToken: 'tok-live' },
    { host: '127.0.0.1', port: '40002', csrfToken: 'tok-dead-1' },
    { host: '127.0.0.1', port: '40003', csrfToken: 'tok-dead-2' }
  ]
  const alive = new Set(['40001:tok-live'])
  const probeCounts = new Map()

  const index = createHubIndex({
    discoverFn: () => clients,
    callFactory: client => async () => {
      const k = client.port + ':' + client.csrfToken
      probeCounts.set(k, (probeCounts.get(k) || 0) + 1)
      if (!alive.has(k)) throw new Error('ECONNREFUSED')
      return { trajectorySummaries: { 's-1': { stepCount: 3, lastModifiedTime: '2026-12-15T10:00:00Z' } } }
    },
    cacheTtlMs: 1000,
    backoffMs: [5000, 15000],
    now: () => clock
  })

  // Initial probe hits all 3 clients; dead ports enter cooldown
  const r1 = await index()
  assert.equal(r1.liveClients.length, 1)
  assert.equal(index.deadCount, 2)
  assert.equal(probeCounts.get('40002:tok-dead-1'), 1)
  assert.equal(probeCounts.get('40003:tok-dead-2'), 1)

  // After cache TTL (2s) but inside 5s cooldown, ONLY live port is probed
  clock += 2000
  const r2 = await index()
  assert.equal(r2.liveClients.length, 1)
  assert.equal(probeCounts.get('40001:tok-live'), 2)
  assert.equal(probeCounts.get('40002:tok-dead-1'), 1)
  assert.equal(probeCounts.get('40003:tok-dead-2'), 1)

  // Reused port with a fresh csrfToken bypasses old dead entry immediately
  clients = [
    { host: '127.0.0.1', port: '40001', csrfToken: 'tok-live' },
    { host: '127.0.0.1', port: '40002', csrfToken: 'tok-fresh' },
    { host: '127.0.0.1', port: '40003', csrfToken: 'tok-dead-2' }
  ]
  alive.add('40002:tok-fresh')
  clock += 1500
  const r3 = await index()
  assert.equal(r3.liveClients.length, 2)
  assert.equal(probeCounts.get('40002:tok-fresh'), 1)
  assert.equal(probeCounts.get('40003:tok-dead-2'), 1)

  // After 5s cooldown expires on 40003 and it comes back alive, it recovers cleanly
  alive.add('40003:tok-dead-2')
  clock += 4000
  const r4 = await index()
  assert.equal(r4.liveClients.length, 3)
  assert.equal(index.deadCount, 0)
})

test('scan prunes inactive transcripts outside time window and enforces bounded LRU cache', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-scan-prune-'))
  try {
    const brainDir = join(dir, 'brain')
    const ledgerPath = join(dir, 'pricing_ledger_v1.json')
    const now = Date.now()
    const writeSession = (id, atMs, mtimeMs) => {
      const logs = join(brainDir, id, '.system_generated', 'logs')
      mkdirSync(logs, { recursive: true })
      const file = join(logs, 'transcript_full.jsonl')
      const line = JSON.stringify({
        type: 'PLANNER_RESPONSE', step_index: 1, created_at: new Date(atMs).toISOString(),
        model: 'gemini-4-neon-high', input_tokens: 100, cache_read_tokens: 900, output_tokens: 50
      })
      writeFileSync(file, line + '\n')
      const sec = mtimeMs / 1000
      utimesSync(file, sec, sec)
      return file
    }

    const oldFile = writeSession('old-session-0001', now - 10 * 86_400_000, now - 10 * 86_400_000)
    const ledgerRefOldFile = writeSession('ledger-ref-0002', now - 5 * 86_400_000, now - 5 * 86_400_000)
    const freshA = writeSession('fresh-sess-0003', now - 60_000, now - 60_000)
    const freshB = writeSession('fresh-sess-0004', now - 30_000, now - 30_000)
    const freshC = writeSession('fresh-sess-0005', now - 10_000, now - 10_000)

    // Ledger references ledger-ref-0002 provisionally today so it must NOT be skipped
    writeFileSync(ledgerPath, JSON.stringify({
      calls: {
        c1: {
          status: 'final', cascadeId: 'ledger-ref-0002', stepIndex: 1, timestamp: now - 5000,
          model: 'gemini-4-neon-high', inputTokens: 100, cacheReadTokens: 900, outputTokens: 50,
          dateIsProvisional: true, isPriced: true, costUSD: 0.002
        }
      }
    }))

    const readFiles = []
    const cache = new Map()
    const spyRead = (p, enc) => { readFiles.push(p); return readFileSync(p, enc) }
    const since = now - 86_400_000

    const res = scan(since, '', { ledgerPath, brainDir, fileCache: cache, maxCachedFiles: 3, readFile: spyRead })
    assert.equal(res.hasSource, true)
    // old-session-0001 was completely skipped from disk read!
    assert.equal(readFiles.includes(oldFile), false)
    // ledger-ref-0002 WAS read because ledger had a provisional call inside the window
    assert.equal(readFiles.includes(ledgerRefOldFile), true)
    assert.equal(readFiles.includes(freshA), true)
    assert.equal(readFiles.includes(freshB), true)
    assert.equal(readFiles.includes(freshC), true)
    // Only the 3 fresh rows match >= since (ledger-ref merged native timestamp 5d ago)
    assert.deepEqual(res.rows.map(r => r.session).sort(), ['fresh-sess-0003', 'fresh-sess-0004', 'fresh-sess-0005'])
    // Bounded LRU cache kept size <= 3 and preserved ledgerPath
    assert.ok(cache.size <= 3)
    assert.equal(cache.has(ledgerPath), true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
