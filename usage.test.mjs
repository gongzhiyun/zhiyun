import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { runInNewContext } from 'node:vm'
import {
  buildTrend,
  createHubIndex,
  detectCacheBreaks,
  discoverDaemonClients,
  displayModel,
  fmtTok,
  modelKeyOf,
  normalizeQuotaSummary,
  pageLiveUsage,
  parseTranscript,
  price,
  quotaUsage,
  recordMetadata,
  scan,
  splitOutput,
  usage
} from './usage.mjs'
import { accents, addRemote, configure, createSupervisor, disableBridge, findAntigravityApp, fonts, initBridge, installMacLauncher, preferences, relaunchDesktop, startBridge, themes, windowTheme } from './server.mjs'
import { applyUpdate, checkForUpdate, compareSemver } from './updater.mjs'
import { bumpVersion, checkVersion, isRuntimeCodeFile, nextSemver } from './scripts/version.mjs'
import { localizeDesktop } from './zh-cn.mjs'
import { installMeter } from './widgets.mjs'
import {
  appDataDir,
  checkHealth,
  desktopAppearance,
  diagnoseDesktop,
  discoverLocalHubPorts,
  fetchRemoteQuota,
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

test('supports Gemini Helium, Claude Sonnet 5.5, and dotted/dashed model versions for pricing and display', () => {
  assert.equal(modelKeyOf('gemini-helium-xhigh'), 'gemini-helium')
  assert.equal(modelKeyOf('gemini-helium-extra'), 'gemini-helium')
  assert.equal(modelKeyOf('gemini-helium-tiered-high'), 'gemini-helium')
  assert.equal(modelKeyOf('claude-sonnet-5-5-thinking-high'), 'claude-sonnet-5-5')
  assert.equal(modelKeyOf('gemini-3.1-pro-preview-high'), 'gemini-3.1-pro')

  assert.equal(displayModel('gemini-helium-xhigh'), 'Gemini Helium (XHigh)')
  assert.equal(displayModel('gemini-helium-extra'), 'Gemini Helium (Extra)')
  assert.equal(displayModel('claude-opus-5-5-high'), 'Claude Opus 5.5 (High)')
  assert.equal(displayModel('claude-sonnet-5-5-high'), 'Claude Sonnet 5.5 (High)')
  assert.equal(displayModel('gemini-3-8-flash-high'), 'Gemini 3.8 Flash (High)')
  assert.equal(displayModel('gemini-3.8-flash-high'), 'Gemini 3.8 Flash (High)')
  assert.equal(displayModel('gemini-3-1-pro-preview-high'), 'Gemini 3.1 Pro Preview (High)')
  assert.equal(displayModel('gpt-5-2-high'), 'GPT 5.2 (High)')
  assert.equal(displayModel('custom-model-2026-12-18'), 'Custom Model 2026 12 18')

  const helium = price({ modelKey: 'gemini-helium', input: 10000, cache: 20000, output: 1000 })
  assert.equal(helium.source, 'estimate')
  assert.ok(Math.abs(helium.cost - (10000 * 1.5 + 20000 * 0.075 + 1000 * 7.5) / 1e6) < 1e-12)

  const helium4 = price({ modelKey: 'gemini-4-helium-xhigh', input: 10000, cache: 0, output: 1000 })
  assert.equal(helium4.source, 'estimate')
  assert.ok(Math.abs(helium4.cost - (10000 * 1.5 + 1000 * 7.5) / 1e6) < 1e-12)

  const sonnet = price({ modelKey: 'claude-sonnet-5-5', input: 10000, cache: 50000, output: 2000 })
  assert.equal(sonnet.source, 'estimate')
  assert.ok(Math.abs(sonnet.cost - (10000 * 2 + 50000 * 0.10 + 2000 * 10) / 1e6) < 1e-12)

  const sonnetDot = price({ modelKey: 'claude-sonnet-5.5-thinking', input: 10000, cache: 0, output: 1000 })
  assert.equal(sonnetDot.source, 'estimate')
  assert.ok(Math.abs(sonnetDot.cost - (10000 * 2 + 1000 * 10) / 1e6) < 1e-12)

  const flash38 = price({ modelKey: 'gemini-3.8-flash-high', input: 20000, cache: 40000, output: 4000 })
  assert.equal(flash38.source, 'estimate')
  assert.ok(Math.abs(flash38.cost - (20000 * 0.75 + 40000 * 0.075 + 4000 * 3.75) / 1e6) < 1e-12)

  const pro31 = price({ modelKey: 'gemini-3-1-pro-preview', input: 10000, cache: 20000, output: 1000 })
  assert.equal(pro31.source, 'estimate')
  assert.ok(Math.abs(pro31.cost - (10000 * 2 + 20000 * 0.20 + 1000 * 12) / 1e6) < 1e-12)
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

test('recordMetadata and ledger treat unsplit Anthropic/Claude thinking as unreported instead of 0', () => {
  const id = 'test-anthropic-thinking'
  recordMetadata(id, [
    { stepIndices: [1], chatModel: { responseModel: 'claude-opus-5-5-high', usage: { apiProvider: 'API_PROVIDER_ANTHROPIC_VERTEX', outputTokens: '5140', responseOutputTokens: '5140' } } },
    { stepIndices: [2], chatModel: { responseModel: 'claude-opus-5-5-high', usage: { apiProvider: 'API_PROVIDER_ANTHROPIC_VERTEX', outputTokens: '600', thinkingOutputTokens: '200', responseOutputTokens: '400' } } },
    { stepIndices: [3], chatModel: { responseModel: 'claude-opus-5-5-high', usage: { apiProvider: 'API_PROVIDER_ANTHROPIC_VERTEX', outputTokens: '0', responseOutputTokens: '0' } } }
  ])
  assert.deepEqual(splitOutput({ session: id, step: 1, output: 5140 }), { thinking: undefined, response: 5140 })
  assert.deepEqual(splitOutput({ session: id, step: 2, output: 600 }), { thinking: 200, response: 400 })
  assert.deepEqual(splitOutput({ session: id, step: 3, output: 0 }), { thinking: 0, response: 0 })

  const dir = mkdtempSync(join(tmpdir(), 'zhiyun-ledger-think-'))
  try {
    const ledgerPath = join(dir, 'pricing_ledger_v1.json')
    const now = Date.now()
    writeFileSync(ledgerPath, JSON.stringify({
      calls: {
        opusNoResp: { status: 'final', cascadeId: '11111111-1111-1111-1111-111111111111', stepIndex: 1, timestamp: now, modelKey: 'claude-opus-5-5', inputTokens: 100, cacheReadTokens: 1000, outputTokens: 500, thinkingTokens: 0 },
        opusWithResp: { status: 'final', cascadeId: '11111111-1111-1111-1111-111111111111', stepIndex: 2, timestamp: now, modelKey: 'claude-opus-5-5', inputTokens: 100, cacheReadTokens: 1000, outputTokens: 500, thinkingTokens: 0, responseTokens: 500 },
        geminiScan: { status: 'final', cascadeId: '11111111-1111-1111-1111-111111111111', stepIndex: 3, timestamp: now, modelKey: 'gemini-4-neon', inputTokens: 100, cacheReadTokens: 1000, outputTokens: 500, thinkingTokens: 0 },
        geminiZeroThink: { status: 'final', cascadeId: '11111111-1111-1111-1111-111111111111', stepIndex: 4, timestamp: now, modelKey: 'gemini-4-neon', inputTokens: 100, cacheReadTokens: 1000, outputTokens: 500, thinkingTokens: 0, responseTokens: 500 }
      }
    }))
    const { rows } = scan(0, '', { ledgerPath, brainDir: join(dir, 'none'), fileCache: new Map() })
    const byStep = new Map(rows.map(r => [r.step, r]))
    assert.equal(byStep.get(1).thinking, undefined)
    assert.equal(byStep.get(2).thinking, undefined)
    assert.equal(byStep.get(3).thinking, undefined)
    assert.equal(byStep.get(4).thinking, 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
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
  assert.equal(srvVeils.length, 6)
  assert.deepEqual(htmlVeils, srvVeils)

  const palettesSrc = html.match(/const palettes = (\{[\s\S]*?\n\})/)[1]
  const palettes = new Function('return ' + palettesSrc)()
  assert.deepEqual(Object.keys(themes), ['ruyao', 'sunbeam', 'inkwash', 'tenmoku', 'kintsugi', 'dusk'])
  for (const key of Object.keys(themes)) {
    const p = palettes[key]
    assert.equal(p.base, themes[key].background)
    assert.equal(p.ink, themes[key].foregroundOverride)
    assert.equal(p.accent, themes[key].primary)
    assert.equal(p.onAccent, themes[key].primaryForegroundOverride)
    assert.equal(p.gold, accents[key].gold)
    assert.equal(p.surface, accents[key].surface)
    assert.equal(p.sidebar, accents[key].sidebar)
    assert.equal(p.composer, accents[key].composer)
    assert.equal(p.position, accents[key].position)
    assert.equal(p.homeLight, accents[key].homeLight)
    assert.equal(p.chatLight, accents[key].chatLight)
    assert.equal(p.textVeil, accents[key].textVeil)
    assert.equal(Boolean(p.dark), Boolean(accents[key].dark))
    if (accents[key].dark) assert.deepEqual(p.veil, accents[key].veil)
    // Every theme ships a wallpaper, a gallery card, a panel skin, and labels.
    assert.ok(statSync(new URL('assets/' + key + '.webp', import.meta.url)).size > 10_000)
    assert.ok(html.includes('data-theme-id="' + key + '"'))
    assert.ok(html.includes('data-skin-choice="' + key + '"'))
    assert.ok(new RegExp('\\b' + key + ":\\['").test(html))
    // Seal stone palette stays synced between server.mjs windowTheme and dashboard.html skins.
    const [s1, s2, s3, sInk, sShadow] = accents[key].seal
    assert.ok(html.includes(`--seal-1:${s1}; --seal-2:${s2}; --seal-3:${s3};`))
    assert.ok(html.includes(`--seal-ink:${sInk}; --seal-shadow:${sShadow};`))
    const css = windowTheme({ theme: key, background: 'none', previous: { themeMode: null } })
    assert.ok(css.includes('--zy-seal-2: ' + s2))
    assert.ok(css.includes('--zy-theme: ' + key))
    assert.ok(css.includes('--zy-scheme: ' + (p.dark ? 'dark' : 'light')))
    assert.ok(css.includes('--zy-hud-bg: ' + p.surface))
    assert.doesNotMatch(css, /data:image\/webp|backdrop-filter: blur|radial-gradient\(/)
    if (p.composer) assert.ok(css.includes(p.composer))
    assert.ok(css.includes('img[data-zhiyun-seal-icon]'))
    assert.ok(css.includes('background: url("data:image/svg+xml,'))
    const encoded = css.match(/background: url\("data:image\/svg\+xml,([^"]+)"\)/)?.[1]
    assert.ok(encoded)
    const decoded = decodeURIComponent(encoded)
    assert.ok(decoded.includes(`stop-color="${s2}"`))
    assert.ok(decoded.includes(`stroke="${sInk}"`))
    assert.ok(decoded.includes(`stroke="${sShadow}"`))

    // The slider controls the strongest part of both scenes, including in chat.
    const prefs = { theme: key, previous: { themeMode: null } }
    const custom = windowTheme({ ...prefs, background: 'custom' }, { customPath: new URL('assets/' + key + '.webp', import.meta.url) })
    assert.ok(custom.includes('background-position: center;'))
    if (p.dark) assert.ok(custom.includes(p.veil[0]))
    for (const opacity of [0, 97, 100]) {
      const preset = windowTheme({ ...prefs, opacity })
      assert.ok(preset.includes('background-position: center, ' + p.position + ';'))
      assert.ok(preset.includes('background-position: center, center, ' + p.position + ';'))
      const stops = [...preset.matchAll(/radial-gradient\(ellipse ([^,]+), color-mix\(in srgb, \S+ (\d+)%/g)]
      assert.deepEqual(stops.map(m => m[1]), [p.homeLight, p.chatLight])
      assert.deepEqual(stops.map(m => 100 - Number(m[2])), [opacity, opacity])
    }
  }
  assert.equal(windowTheme({ theme: 'ruyao', background: 'none' }), '')
  assert.ok(windowTheme({ theme: 'ruyao', background: 'preset', previous: { themeMode: null } }).includes('data:image/webp;base64,'))

  // Typography presets stay synced between server.mjs, dashboard.html, and main-window CSS.
  assert.deepEqual(Object.keys(fonts), ['sans', 'song', 'kai', 'fangsong'])
  for (const fontKey of Object.keys(fonts)) {
    assert.ok(html.includes('data-font-choice="' + fontKey + '"'))
  }
  const kaiOnlyCss = windowTheme({ theme: 'ruyao', font: 'kai' })
  assert.ok(kaiOnlyCss.includes('LXGW WenKai'))
  assert.ok(kaiOnlyCss.includes('Kaiti SC'))
  assert.ok(kaiOnlyCss.includes('.monaco-editor'))
  assert.ok(kaiOnlyCss.includes('.xterm'))
  assert.ok(kaiOnlyCss.includes('!important'))
  const combinedCss = windowTheme({ theme: 'kintsugi', font: 'fangsong', background: 'none', previous: { themeMode: null } })
  assert.ok(combinedCss.includes('STFangsong'))
  assert.ok(combinedCss.includes('--zy-hud-bg: ' + accents.kintsugi.surface))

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

test('preferences recovers from corrupt JSON, unknown theme names, and migrates legacy v1 themes', () => {
  const { paths, cleanup } = tempPaths()
  try {
    assert.deepEqual(preferences(paths), { theme: 'ruyao', lang: 'zh' })
    configure({ action: 'language', value: 'en' }, paths)
    writeFileSync(paths.prefsPath, '{corrupt json')
    assert.deepEqual(preferences(paths), { theme: 'ruyao', lang: 'zh' })

    writeFileSync(paths.prefsPath, JSON.stringify({ theme: 'deleted-theme', lang: 'fr', opacity: 999, previous: { themeMode: null } }))
    const normalized = preferences(paths)
    assert.equal(normalized.theme, 'ruyao')
    assert.equal(normalized.lang, 'zh')
    assert.equal(normalized.opacity, undefined)
    assert.ok(windowTheme(normalized, paths).includes('--zy-accent: ' + themes.ruyao.primary))

    // Legacy v1 scenic themes seamlessly migrate to their v2 abstract materiality equivalents.
    for (const [oldKey, newKey] of [['jade', 'ruyao'], ['amber', 'sunbeam'], ['snow', 'inkwash'], ['apricot', 'sunbeam'], ['ink', 'tenmoku']]) {
      writeFileSync(paths.prefsPath, JSON.stringify({ theme: oldKey, panel: oldKey, lang: 'zh' }))
      const migrated = preferences(paths)
      assert.equal(migrated.theme, newKey)
      assert.equal(migrated.panel, newKey)
    }

    // Font preset persists cleanly, strips invalid names, and keeps default preferences clean.
    writeFileSync(paths.prefsPath, JSON.stringify({ theme: 'ruyao', font: 'invalid-font', lang: 'zh' }))
    assert.equal(preferences(paths).font, undefined)
    const songView = configure({ action: 'font', value: 'song' }, paths)
    assert.equal(songView.font, 'song')
    assert.equal(preferences(paths).font, 'song')
    const sansView = configure({ action: 'font', value: 'sans' }, paths)
    assert.equal(sansView.font, 'sans')
    assert.equal(preferences(paths).font, undefined)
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

    // Apply Light (ruyao) then multiple Dark themes (tenmoku, kintsugi)
    const s1 = configure({ action: 'apply', value: 'ruyao', background: 'preset', opacity: 80 }, paths)
    assert.equal(s1.theme, 'ruyao')
    assert.equal(s1.canRestore, true)
    const s2 = configure({ action: 'apply', value: 'tenmoku', background: 'none', opacity: 90 }, paths)
    assert.equal(s2.theme, 'tenmoku')

    const mid = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.equal(mid.userSettings.themeMode, 'THEME_MODE_DARK')
    assert.deepEqual(mid.userSettings.customThemeSeedsDark, themes.tenmoku)
    assert.equal(mid.userSettings.unrelated, 42)

    const s2b = configure({ action: 'apply', value: 'kintsugi', background: 'none', opacity: 85 }, paths)
    assert.equal(s2b.theme, 'kintsugi')
    const mid2 = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.equal(mid2.userSettings.themeMode, 'THEME_MODE_DARK')
    assert.deepEqual(mid2.userSettings.customThemeSeedsDark, themes.kintsugi)

    // Reject invalid WebP
    const badImg = 'data:image/webp;base64,' + Buffer.from('not-a-webp-file').toString('base64')
    assert.throws(() => configure({ action: 'apply', value: 'dusk', background: 'custom', opacity: 80, image: badImg }, paths), /Invalid WebP/)

    // Accept valid WebP header and preview it
    const goodWebp = 'data:image/webp;base64,' + Buffer.from('RIFF\x10\x00\x00\x00WEBPxxxx').toString('base64')
    configure({ action: 'apply', value: 'sunbeam', background: 'custom', opacity: 70, image: goodWebp }, paths)
    const custom = windowTheme(preferences(paths), paths)
    assert.ok(custom.includes('background-position: center;'))
    assert.doesNotMatch(custom, /at 99% 1%/)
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
    const prior = JSON.stringify({ theme: 'ruyao', lang: 'en' }, null, 2) + '\n'
    writeFileSync(paths.prefsPath, prior)
    // Block config.json's atomic temp write cross-platform (Windows, POSIX, and root) with a directory at the temp path.
    mkdirSync(paths.configPath + '.' + process.pid + '.tmp')
    assert.throws(() => configure({ action: 'apply', value: 'tenmoku', background: 'preset', opacity: 95 }, paths))
    assert.equal(readFileSync(paths.prefsPath, 'utf8'), prior)

    // Also test rollback when preferences.json did not exist beforehand
    rmSync(paths.prefsPath)
    assert.throws(() => configure({ action: 'apply', value: 'tenmoku', background: 'preset', opacity: 95 }, paths))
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
        const sub = s.match(/^\[([a-z-]+)\*="([^"]+)"\]$/)
        if (sub) return (this.getAttribute(sub[1]) || '').includes(sub[2])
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

  // 5. Queued messages panel: header translates, queued slash commands & user text stay untouched, row button aria-labels translate, sibling composer still translates
  const composerArea = new FakeElement('div')
  const queuedCard = new FakeElement('div')
  const queuedHeader = new FakeElement('div')
  const qLabel = new FakeElement('span').append(new FakeText('Queued messages'))
  const qCount = new FakeElement('span').append(new FakeText('1'))
  const qSub = new FakeElement('span').append(new FakeText('Sends after agent finishes working'))
  const qToggle = new FakeElement('button', { 'aria-label': 'Collapse queued messages' })
  queuedHeader.append(qLabel, qCount, qSub, qToggle)
  const queuedList = new FakeElement('div')
  const qRow = new FakeElement('div')
  const qCmd = new FakeElement('span').append(new FakeText('Compact'))
  const qText = new FakeElement('span').append(new FakeText('Continue'))
  const qSendBtn = new FakeElement('button', { 'aria-label': 'Send now' })
  qRow.append(qCmd, qText, qSendBtn)
  queuedList.append(qRow)
  queuedCard.append(queuedHeader, queuedList)
  const composerBox = new FakeElement('div', { class: 'surface-composer' })
  const fastMode = new FakeElement('span').append(new FakeText('Fast'))
  composerBox.append(fastMode)
  composerArea.append(queuedCard, composerBox)

  // 6. Settings Conversation steps: Compact translates to 紧凑 even when ordered before Verbose, while standalone Compact outside Settings stays untouched
  const stepsSetting = new FakeElement('div')
  const stepsLabel = new FakeElement('span').append(new FakeText('Conversation steps'))
  const stepsGroup = new FakeElement('div', { role: 'radiogroup' })
  const compactBtn = new FakeElement('button').append(new FakeText('Compact'))
  const verboseBtn = new FakeElement('button').append(new FakeText('Verbose'))
  stepsGroup.append(compactBtn, verboseBtn)
  stepsSetting.append(stepsLabel, stepsGroup)
  const slashMenuCompact = new FakeElement('div', { role: 'menuitem' }).append(new FakeText('Compact'))

  // 7. Collapsed queued card (header only, no count) right above composer must not block composer translation
  const collapsedArea = new FakeElement('div')
  const collapsedCard = new FakeElement('div')
  const collapsedHeader = new FakeElement('button', { 'aria-label': 'Expand queued messages' })
    .append(new FakeElement('span').append(new FakeText('Queued messages')))
  collapsedCard.append(collapsedHeader)
  const collapsedComposer = new FakeElement('div', { class: 'surface-composer' })
  const planMode = new FakeElement('span').append(new FakeText('Plan'))
  collapsedComposer.append(planMode)
  collapsedArea.append(collapsedCard, collapsedComposer)

  // 8. Typeahead / mention suggestions popup protects slash commands and user names
  const typeahead = new FakeElement('div', { 'aria-label': 'Typeahead menu', role: 'listbox' })
  const slashPlan = new FakeElement('div', { role: 'option' }).append(new FakeText('Plan'))
  const mentionFile = new FakeElement('div', { role: 'option' }).append(new FakeText('Settings'))
  typeahead.append(slashPlan, mentionFile)

  // 9. Context-aware polysemous terms: Tabs, From, Free, Memory, Background, on the
  const tabHeader = new FakeElement('div').append(new FakeText('Tabs'))
  const indentRow = new FakeElement('div')
  const indentSpaces = new FakeElement('button').append(new FakeText('Spaces'))
  const indentTabs = new FakeElement('button').append(new FakeText('Tabs'))
  indentRow.append(indentSpaces, indentTabs)

  const mailCard = new FakeElement('div')
  const mailFrom = new FakeElement('span').append(new FakeText('From:'))
  const mailReply = new FakeElement('button').append(new FakeText('Reply'))
  mailCard.append(mailFrom, mailReply)
  const genericFrom = new FakeElement('span').append(new FakeText('From'))

  const capPanel = new FakeElement('div', { 'data-testid': 'context-usage-panel' })
  const capFree = new FakeElement('span').append(new FakeText('Free'))
  capPanel.append(capFree)
  const planCard = new FakeElement('div')
  const planSub = new FakeElement('span').append(new FakeText('Subscription'))
  const planFree = new FakeElement('span').append(new FakeText('Free'))
  planCard.append(planSub, planFree)

  const sysCard = new FakeElement('div')
  const sysDisk = new FakeElement('span').append(new FakeText('Disk'))
  const sysMem = new FakeElement('span').append(new FakeText('Memory'))
  sysCard.append(sysDisk, sysMem)
  const agentMemCard = new FakeElement('div')
  const agentMemLabel = new FakeElement('span').append(new FakeText('Agent'))
  const agentMem = new FakeElement('span').append(new FakeText('Memory'))
  agentMemCard.append(agentMemLabel, agentMem)

  const bgTaskCard = new FakeElement('div')
  const bgTaskLabel = new FakeElement('span').append(new FakeText('Tasks'))
  const bgTask = new FakeElement('span').append(new FakeText('Background'))
  bgTaskCard.append(bgTaskLabel, bgTask)
  const bgThemeCard = new FakeElement('div')
  const bgThemeLabel = new FakeElement('span').append(new FakeText('Theme'))
  const bgTheme = new FakeElement('span').append(new FakeText('Background'))
  bgThemeCard.append(bgThemeLabel, bgTheme)

  const repeatRow = new FakeElement('div')
  const repeatLbl = new FakeElement('span').append(new FakeText('Repeat every'))
  const repeatOn = new FakeElement('span').append(new FakeText('on the'))
  repeatRow.append(repeatLbl, repeatOn)
  const looseOnThe = new FakeElement('span').append(new FakeText('on the'))

  // 10. MCP / permission approval card: heading, numbered options, split parenthesized hint, and dynamic always-allow target
  const permCard = new FakeElement('div')
  const permTitle = new FakeElement('div').append(new FakeText('Allow using this MCP tool?'))
  const permOpt1 = new FakeElement('span').append(new FakeText('Yes, allow this time'))
  const permOpt2 = new FakeElement('span').append(new FakeText('Yes, and always allow in this conversation'))
  const permOpt3 = new FakeElement('span').append(new FakeText('Yes, and always allow'))
  const permOpt4No = new FakeElement('span').append(new FakeText('No'))
  const permOpt4Hint = new FakeElement('span').append(new FakeText('(tell the agent what to do instead)'))
  const permDyn = new FakeElement('span').append(new FakeText('Yes, and always allow agy-fast_fast in this conversation'))
  permCard.append(permTitle, permOpt1, permOpt2, permOpt3, permOpt4No, permOpt4Hint, permDyn)

  // 11. Settings -> Models & usage quota cards (group headings, limit labels, split countdown text, restore)
  const quotaCard = new FakeElement('div')
  const qGeminiHead = new FakeElement('h3').append(new FakeText('Gemini Models'))
  const qWeeklyTitle = new FakeElement('div').append(new FakeText('Weekly Limit Remaining'))
  const qWeeklyDesc = new FakeElement('div')
  const qWeeklyPre = new FakeText('You have used some of your weekly limit, it will fully refresh in ')
  const qWeeklyTime = new FakeText('1 hour, 27 minutes')
  const qWeeklyDot = new FakeText('.')
  qWeeklyDesc.append(qWeeklyPre, qWeeklyTime, qWeeklyDot)
  const q5hTitle = new FakeElement('div').append(new FakeText('Five Hour Limit Remaining'))
  const q5hDesc = new FakeElement('div').append(new FakeText('You have used some of your 5-hour limit, it will fully refresh in 4 hours, 22 minutes.'))
  const q3pHead = new FakeElement('h3').append(new FakeText('Claude and GPT models'))
  const q3pWeeklyDesc = new FakeElement('div').append(new FakeText('You have used some of your weekly limit, it will fully refresh in 5 days, 6 hours.'))
  quotaCard.append(qGeminiHead, qWeeklyTitle, qWeeklyDesc, q5hTitle, q5hDesc, q3pHead, q3pWeeklyDesc)

  body.append(
    splitSpan, rowLink, bubble, zhiyunSidebar, otherSidebar, viewTitle,
    composerArea, stepsSetting, slashMenuCompact, collapsedArea, typeahead,
    tabHeader, indentRow, mailCard, genericFrom, capPanel, planCard,
    sysCard, agentMemCard, bgTaskCard, bgThemeCard, repeatRow, looseOnThe, permCard, quotaCard
  )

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
    const { translate, model } = win.zhiyunChinese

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
    // Regression checks: relTime, Label: Value, stepVerb, Open in, attrActionRe
    assert.equal(translate('Active plugins', ''), undefined)
    assert.equal(translate('Pinned tabs', ''), undefined)
    assert.equal(translate('Available in beta', ''), undefined)
    assert.equal(translate('Starts in terminal', ''), undefined)
    assert.equal(translate('Expires in 5m', ''), '5分钟后过期')
    assert.equal(translate('AuthService (Proxy)', ''), undefined)
    assert.equal(translate('MyProject (Files)', ''), undefined)
    assert.equal(translate('Ran tests', ''), '已运行测试')
    assert.equal(translate('Folder: Downloads', ''), '文件夹：Downloads')
    assert.equal(translate('Project: Test', ''), '项目：Test')
    assert.equal(translate('Server: Proxy', ''), '服务器：Proxy')
    assert.equal(translate('Status: Running', ''), '状态：运行中')
    assert.equal(translate('Running out of', ''), undefined)
    assert.equal(translate('Waiting for you', ''), undefined)
    assert.equal(translate('Testing your setup', ''), undefined)
    assert.equal(translate('Open in a new window', ''), '在新窗口打开')
    assert.equal(translate('Open in the current tab', ''), undefined)
    assert.equal(translate('Add to Queue', ''), '加入队列')
    assert.equal(translate('Run this command to inspect logs', 'title'), undefined)
    assert.equal(translate('Allow the agent to run terminal commands without asking', 'aria-label'), undefined)
    assert.equal(translate('Open foo.ts', 'aria-label'), '打开「foo.ts」')
    assert.equal(model('Claude Sonnet 4.6 · High'), 'Claude Sonnet 4.6 · 高')
    assert.equal(model('Gemini 4 Neon (XHigh)'), 'Gemini 4 Neon · 极高')
    assert.equal(model('Gemini Helium (Extra)'), 'Gemini Helium · 极高')
    assert.equal(model('Claude Sonnet 5.5 (High)'), 'Claude Sonnet 5.5 · 高')
    assert.equal(model('Orchestrator (Neon)'), '编排器（Neon）')
    assert.equal(model('Orchestrator (Carbon)'), '编排器（Carbon）')
    assert.equal(model('Orchestrator (Recommended)'), '编排器（推荐）')
    assert.equal(model('Orchestrator (Gemini Neon High)'), '编排器（Gemini Neon · 高）')
    assert.equal(translate('Extra', ''), '极高')
    assert.equal(translate('Gemini Helium (Extra)', ''), 'Gemini Helium · 极高')
    assert.equal(translate('Claude Sonnet 5.5 (High)', ''), 'Claude Sonnet 5.5 · 高')
    assert.equal(translate('Orchestrator (Neon)', ''), '编排器（Neon）')
    assert.equal(translate('Orchestrator (Carbon)', ''), '编排器（Carbon）')
    assert.equal(translate('Orchestrator (Recommended)', ''), '编排器（推荐）')
    assert.equal(translate('Select model, current: Orchestrator (Neon)', 'aria-label'), '选择模型，当前为编排器（Neon）')

    // Settings quota card phrases, compound durations, and refresh templates
    assert.equal(translate('Gemini Models', ''), 'Gemini 模型')
    assert.equal(translate('Claude and GPT models', ''), 'Claude 与 GPT 模型')
    assert.equal(translate('Weekly Limit Remaining', ''), '每周剩余限额')
    assert.equal(translate('Five Hour Limit Remaining', ''), '5 小时剩余限额')
    assert.equal(
      translate('You have used some of your weekly limit, it will fully refresh in 1 hour, 27 minutes.', ''),
      '你已使用部分每周限额，将在 1 小时 27 分钟后完全刷新。'
    )
    assert.equal(
      translate('You have used some of your 5-hour limit, it will fully refresh in 4 hours, 22 minutes.', ''),
      '你已使用部分 5 小时限额，将在 4 小时 22 分钟后完全刷新。'
    )
    assert.equal(
      translate('You have used some of your weekly limit, it will fully refresh in 5 days, 6 hours.', ''),
      '你已使用部分每周限额，将在 5 天 6 小时后完全刷新。'
    )
    assert.equal(
      translate('You have used all of your 5-hour limit, it will fully refresh in less than a minute.', ''),
      '你已用完 5 小时限额，将在不到 1 分钟后完全刷新。'
    )
    assert.equal(
      translate('You have reached your weekly limit. It will reset in 2 days, 3 hours.', ''),
      '你已达到每周限额，将在 2 天 3 小时后重置。'
    )
    assert.equal(
      translate('Your 5-hour limit will fully refresh soon.', ''),
      '你的 5 小时限额即将完全刷新。'
    )
    assert.equal(translate('Refreshes in 1 hour, 27 minutes', ''), '1 小时 27 分钟后刷新')
    assert.equal(translate('Models: Gemini 4 Pro, Gemini 4 Flash', ''), '模型：Gemini 4 Pro, Gemini 4 Flash')
    assert.equal(translate('Reset on error', ''), undefined)
    assert.equal(translate('Refresh on save', ''), undefined)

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

    // Queued messages protection & header translation
    assert.equal(qLabel.childNodes[0].data, '待发送消息')
    assert.equal(qSub.childNodes[0].data, '智能体完成后发送')
    assert.equal(qToggle.getAttribute('aria-label'), '收起待发送消息')
    assert.equal(qCmd.childNodes[0].data, 'Compact')
    assert.equal(qText.childNodes[0].data, 'Continue')
    assert.equal(qSendBtn.getAttribute('aria-label'), '立即发送')
    assert.equal(fastMode.childNodes[0].data, '快速')

    // Context-aware Compact: translates in Settings Conversation steps, stays Compact in slash menu
    assert.equal(verboseBtn.childNodes[0].data, '详细')
    assert.equal(compactBtn.childNodes[0].data, '紧凑')
    assert.equal(slashMenuCompact.childNodes[0].data, 'Compact')
    assert.equal(collapsedHeader.childNodes[0].childNodes[0].data, '待发送消息')
    assert.equal(planMode.childNodes[0].data, '计划')

    // Typeahead menu protects slash command and mention item names
    assert.equal(slashPlan.childNodes[0].data, 'Plan')
    assert.equal(mentionFile.childNodes[0].data, 'Settings')

    // Context-aware polysemous terms
    assert.equal(tabHeader.childNodes[0].data, '标签页')
    assert.equal(indentSpaces.childNodes[0].data, '空格')
    assert.equal(indentTabs.childNodes[0].data, '制表符')
    assert.equal(mailFrom.childNodes[0].data, '发件人：')
    assert.equal(genericFrom.childNodes[0].data, 'From')
    assert.equal(capFree.childNodes[0].data, '可用')
    assert.equal(planFree.childNodes[0].data, '免费版')
    assert.equal(sysMem.childNodes[0].data, '内存')
    assert.equal(agentMem.childNodes[0].data, '记忆')
    assert.equal(bgTask.childNodes[0].data, '后台')
    assert.equal(bgTheme.childNodes[0].data, '背景')
    assert.equal(repeatOn.childNodes[0].data, '在每月')
    assert.equal(looseOnThe.childNodes[0].data, 'on the')
    assert.equal(permTitle.childNodes[0].data, '是否允许使用此 MCP 工具？')
    assert.equal(permOpt1.childNodes[0].data, '是，本次允许')
    assert.equal(permOpt2.childNodes[0].data, '是，且在本次对话中始终允许')
    assert.equal(permOpt3.childNodes[0].data, '是，且始终允许')
    assert.equal(permOpt4No.childNodes[0].data, '否')
    assert.equal(permOpt4Hint.childNodes[0].data, '（告诉智能体改做什么）')
    assert.equal(permDyn.childNodes[0].data, '是，且在本次对话中始终允许 agy-fast_fast')

    // Settings -> Models & usage quota card DOM walk + dynamic countdown mutation
    assert.equal(qGeminiHead.childNodes[0].data, 'Gemini 模型')
    assert.equal(qWeeklyTitle.childNodes[0].data, '每周剩余限额')
    assert.equal(qWeeklyPre.data, '你已使用部分每周限额，将在 1 小时 27 分钟后完全刷新。')
    assert.equal(qWeeklyTime.data, '')
    assert.equal(qWeeklyDot.data, '')
    assert.equal(q5hTitle.childNodes[0].data, '5 小时剩余限额')
    assert.equal(q5hDesc.childNodes[0].data, '你已使用部分 5 小时限额，将在 4 小时 22 分钟后完全刷新。')
    assert.equal(q3pHead.childNodes[0].data, 'Claude 与 GPT 模型')
    assert.equal(q3pWeeklyDesc.childNodes[0].data, '你已使用部分每周限额，将在 5 天 6 小时后完全刷新。')

    qWeeklyTime.data = '1 hour, 26 minutes'
    observerCb([{ type: 'characterData', target: qWeeklyTime }])
    assert.equal(qWeeklyPre.data, '你已使用部分每周限额，将在 1 小时 26 分钟后完全刷新。')
    assert.equal(qWeeklyTime.data, '')

    // Dynamically appended queued item stays protected via MutationObserver
    const qRow2 = new FakeElement('div')
    const qPlan = new FakeElement('span').append(new FakeText('Plan'))
    const qDelBtn = new FakeElement('button', { 'aria-label': 'Delete' })
    qRow2.append(qPlan, qDelBtn)
    queuedList.append(qRow2)
    observerCb([{ type: 'childList', target: queuedList, addedNodes: [qRow2], removedNodes: [] }])
    assert.equal(qPlan.childNodes[0].data, 'Plan')
    assert.equal(qDelBtn.getAttribute('aria-label'), '删除')

    // React updates split text node from "5" to "6"
    tNum.data = '6'
    observerCb([{ type: 'characterData', target: tNum }])
    assert.equal(tNum.data, '6 分钟前')
    assert.equal(tUnit.data, '')

    // Stop restores all original English text cleanly
    win.zhiyunChinese.stop()
    assert.equal(doc.documentElement.lang, 'en')
    assert.equal(tNum.data, '6')
    assert.equal(tUnit.data, ' minutes ago')
    assert.equal(rowTime.childNodes[0].data, '3m ago')
    assert.equal(proceedBtn.childNodes[0].data, 'Proceed')
    assert.equal(proceedBtn.getAttribute('aria-label'), 'Approve all')
    assert.equal(zhiyunLink.childNodes[0].childNodes[0].data, 'Zhiyun')
    assert.equal(zhiyunLink.getAttribute('aria-label'), 'Zhiyun')
    assert.equal(viewTitle.childNodes[0].data, 'Zhiyun')
    assert.equal(qLabel.childNodes[0].data, 'Queued messages')
    assert.equal(qSub.childNodes[0].data, 'Sends after agent finishes working')
    assert.equal(qToggle.getAttribute('aria-label'), 'Collapse queued messages')
    assert.equal(qSendBtn.getAttribute('aria-label'), 'Send now')
    assert.equal(compactBtn.childNodes[0].data, 'Compact')
    assert.equal(indentTabs.childNodes[0].data, 'Tabs')
    assert.equal(mailFrom.childNodes[0].data, 'From:')
    assert.equal(capFree.childNodes[0].data, 'Free')
    assert.equal(planFree.childNodes[0].data, 'Free')
    assert.equal(sysMem.childNodes[0].data, 'Memory')
    assert.equal(agentMem.childNodes[0].data, 'Memory')
    assert.equal(bgTask.childNodes[0].data, 'Background')
    assert.equal(bgTheme.childNodes[0].data, 'Background')
    assert.equal(repeatOn.childNodes[0].data, 'on the')
    assert.equal(qGeminiHead.childNodes[0].data, 'Gemini Models')
    assert.equal(qWeeklyTitle.childNodes[0].data, 'Weekly Limit Remaining')
    assert.equal(qWeeklyPre.data, 'You have used some of your weekly limit, it will fully refresh in ')
    assert.equal(qWeeklyTime.data, '1 hour, 26 minutes')
    assert.equal(qWeeklyDot.data, '.')
    assert.equal(q5hTitle.childNodes[0].data, 'Five Hour Limit Remaining')
    assert.equal(q3pHead.childNodes[0].data, 'Claude and GPT models')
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
    const applied = configure({ action: 'apply', value: 'tenmoku', background: 'preset', opacity: 90 }, paths)
    assert.equal(applied.theme, 'tenmoku')
    assert.equal(applied.canRestore, true)
    const written = JSON.parse(readFileSync(paths.configPath, 'utf8'))
    assert.equal(written.userSettings.themeMode, 'THEME_MODE_DARK')
    assert.deepEqual(written.userSettings.customThemeSeedsDark, themes.tenmoku)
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
  // Ink-wash skeleton shows before the first reading and is cleared on render, offline, or error.
  assert.equal((html.match(/ data-sk /g) || []).length, 2)
  assert.match(match[1], /function render\(data\) \{\s+clearSkeleton\(\)/)
  assert.equal((match[1].match(/(?<!function )clearSkeleton\(\)/g) || []).length, 3)
  // Call history, trend, and diagnostics live as three parallel ARIA tabs in the top header bar.
  assert.match(html, /class="nav-tabs" role="tablist"/)
  assert.match(html, /id="tab-calls" role="tab"[^>]*aria-controls="panel-calls"/)
  assert.match(html, /id="tab-trend" role="tab"[^>]*aria-controls="panel-trend"/)
  assert.match(html, /id="tab-insights" role="tab"[^>]*aria-controls="panel-insights"/)
  assert.match(html, /id="panel-calls" role="tabpanel"/)
  assert.match(html, /id="panel-trend" role="tabpanel"/)
  assert.match(html, /id="panel-insights" role="tabpanel"/)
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
    const styleEl = style ? { id: 'zhiyun-window-theme', sheet: sheet ? {} : null } : null
    const doc = {
      head: {},
      body: { hasAttribute: k => k === 'data-zhiyun-theme' && themeAttr },
      getElementById: id => (id === 'zhiyun-window-theme' ? styleEl : null)
    }
    const win = {
      zhiyunChinese: zh ? { alive: () => zhAlive } : undefined,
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
    quotaUsageFn: async () => null,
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
    quotaUsageFn: async () => null,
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
    assert.ok(appliedExprs[1].includes('zhiyunChinese?.stop()'))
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
    quotaUsageFn: async () => null,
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

test('detectCacheBreaks and usage insights attribute cache drops, cold starts, tool errors, and hot files without leaking paths', () => {
  const now = Date.now()
  const sA = 'aaaa1111-0000-0000-0000-000000000001'
  const sB = 'bbbb2222-0000-0000-0000-000000000002'
  const rows = [
    // Session A: Step 1 healthy baseline (90% hit)
    {
      session: sA, turn: 1, step: 1, at: now - 700_000, model: 'Gemini 4 Neon (High)',
      input: 2000, cache: 18000, output: 300, cost: 0.02, source: 'estimate',
      events: [{ tool: 'read_file', service: '', status: 'DONE', action: 'read', paths: ['/secret/repo/src/app.mjs'] }]
    },
    // Session A: Step 2 model switch drops hit rate 90% -> 10% (18k uncached)
    {
      session: sA, turn: 1, step: 2, at: now - 680_000, model: 'Gemini 4 Carbon (High)',
      input: 18000, cache: 2000, output: 400, cost: 0.08, source: 'estimate',
      events: [
        { tool: 'fast_batch_search', service: 'agy-fast', status: 'ERROR', action: '', paths: [] },
        { tool: 'edit_file', service: '', status: 'DONE', action: 'edit', paths: ['/secret/repo/src/app.mjs'] }
      ]
    },
    // Session A: Step 3 recovers to 92% hit
    {
      session: sA, turn: 2, step: 3, at: now - 660_000, model: 'Gemini 4 Carbon (High)',
      input: 2000, cache: 23000, output: 200, cost: 0.015, source: 'estimate',
      events: [{ tool: 'fast_batch_search', service: 'agy-fast', status: 'DONE', action: '', paths: [] }]
    },
    // Session A: Step 4 after 6+ min idle gap -> TTL drop (92% -> 5%, 24k uncached)
    {
      session: sA, turn: 2, step: 4, at: now - 200_000, model: 'Gemini 4 Carbon (High)',
      input: 24000, cache: 1200, output: 300, cost: 0.11, source: 'estimate',
      events: [{ tool: 'fast_apply_edits', service: 'agy-fast', status: 'ERROR', action: 'edit', paths: ['/secret/repo/src/app.mjs'] }]
    },
    // Session A: Step 5 checkpoint compact rebuild
    {
      session: sA, turn: 2, step: 5, at: now - 180_000, model: '', checkpoint: true,
      input: 30000, cache: 0, output: 500, cost: 0.13, source: 'estimate', events: []
    },
    // Session B: Cold start with 25k uncached & 0% cache hit
    {
      session: sB, turn: 1, step: 1, at: now - 100_000, model: 'Gemini 4 Neon (High)',
      input: 25000, cache: 0, output: 250, cost: 0.08, source: 'estimate',
      events: [{ tool: 'read_file', service: '', status: 'DONE', action: 'read', paths: ['/secret/other/src/app.mjs'] }]
    }
  ]

  const breaks = detectCacheBreaks(rows)
  assert.equal(breaks.size, 4)
  assert.equal(breaks.get(sA + '#2').kind, 'drop')
  assert.equal(breaks.get(sA + '#2').reason, 'model_switch')
  assert.equal(breaks.get(sA + '#4').kind, 'drop')
  assert.equal(breaks.get(sA + '#4').reason, 'ttl')
  assert.ok(breaks.get(sA + '#4').gapSec >= 300)
  assert.equal(breaks.get(sA + '#5').reason, 'compact')
  assert.equal(breaks.get(sB + '#1').kind, 'cold')
  assert.equal(breaks.get(sB + '#1').reason, 'cold_start')

  // Full tree usage includes insights and rolls up cacheBreaks across sessions & turns
  const full = usage({ days: 1, view: 'tree' }, { hasSource: true, partial: false, rows })
  assert.equal(full.insights.cacheBreaks, 4)
  assert.equal(full.insights.cacheBreakUncached, 18000 + 24000 + 30000 + 25000)
  assert.ok(Math.abs(full.insights.cacheBreakCost - 0.40) < 1e-12)
  assert.equal(full.insights.errorSteps, 2)
  assert.ok(Math.abs(full.insights.errorStepCost - 0.19) < 1e-12)
  // Failing tools bubble to the top of topTools
  assert.equal(full.insights.topTools[0].errors, 1)
  assert.equal(full.insights.topServices[0].service, 'agy-fast')
  assert.equal(full.insights.topServices[0].calls, 3)
  assert.equal(full.insights.topServices[0].errors, 2)
  // Hot files use short disambiguated basenames only (never absolute /secret paths!)
  assert.ok(full.insights.hotFiles.length >= 1)
  assert.equal(full.insights.hotFiles.some(f => f.file.includes('/secret')), false)

  // Filtering by scope='cache_breaks' returns only breakpoint steps and keeps tree rollups accurate
  const onlyBreaks = usage({ days: 1, view: 'tree', scope: 'cache_breaks' }, { hasSource: true, partial: false, rows })
  assert.equal(onlyBreaks.matches, 4)
  const sessA = onlyBreaks.sessions.find(s => s.id === 'aaaa1111')
  assert.equal(sessA.cacheBreaks, 3)
  assert.equal(sessA.count, 3)

  // Model filter still preserves cross-model switch diagnosis computed on chronological stream
  const carbonOnly = usage({ days: 1, view: 'flat', model: 'Gemini 4 Carbon (High)', scope: 'cache_breaks' }, { hasSource: true, partial: false, rows })
  const step2 = carbonOnly.entries.find(e => e.step === 2)
  assert.equal(step2.cacheBreak.reason, 'model_switch')
})

test('buildTrend, yesterday comparison, and pageLiveUsage sparkline + pace estimate compute accurately', () => {
  const anchor = new Date(2026, 11, 15, 15, 30, 0).getTime()
  const dayStart = dOffset => new Date(2026, 11, 15 - dOffset, 10, 0, 0).getTime()
  const rows7 = [
    { session: 's1', step: 1, at: dayStart(6), model: 'Gemini 4 Neon (High)', input: 1000, cache: 9000, output: 100, cost: 1.0, source: 'ledger' },
    { session: 's1', step: 2, at: dayStart(2), model: 'Gemini 4 Neon (High)', input: 2000, cache: 8000, output: 200, cost: 2.0, source: 'ledger' },
    { session: 's1', step: 3, at: dayStart(0), model: 'Gemini 4 Neon (High)', input: 1000, cache: 19000, output: 300, cost: 4.0, source: 'ledger' }
  ]
  const breaks = new Map([['s1#2', { kind: 'drop', reason: 'ttl' }]])
  const tr7 = buildTrend(rows7, 7, breaks, anchor)
  assert.equal(tr7.granularity, 'day')
  assert.equal(tr7.points.length, 7)
  assert.equal(tr7.activeBuckets, 3)
  assert.equal(tr7.peakCost, 4.0)
  assert.equal(tr7.points[0].cost, 1.0)
  assert.equal(tr7.points[1].calls, 0)
  assert.equal(tr7.points[1].hitRate, null)
  assert.equal(tr7.points[4].breaks, 1)
  assert.equal(tr7.points[6].hitRate, 95.0)

  const tr1 = buildTrend([rows7[2]], 1, breaks, anchor)
  assert.equal(tr1.granularity, 'hour')
  assert.equal(tr1.points.length, 16) // 00:00..15:00
  assert.equal(tr1.points[10].calls, 1)
  assert.equal(tr1.points[10].cost, 4.0)

  // Yesterday comparison reflects costPct, hitDelta, and model filtering
  const prevRows = [
    { session: 'p1', step: 1, at: dayStart(1), model: 'Gemini 4 Neon (High)', input: 2000, cache: 8000, output: 200, cost: 2.0, source: 'ledger' }
  ]
  const withCmp = usage({ days: 1, view: 'tree' }, { hasSource: true, partial: false, rows: [rows7[2]], prevRows })
  assert.equal(withCmp.comparison.costPct, 100) // 4.0 vs 2.0 -> +100%
  assert.equal(withCmp.comparison.hitDelta, 15) // 95% vs 80% -> +15pp
  assert.equal(withCmp.comparison.prevCalls, 1)

  // pageLiveUsage builds chronological spark (<=14 points) and estimates remaining turns ignoring post-compact drops
  const liveEntries = [
    // Newest first (all[0] is latest)
    { at: anchor, step: 6, turn: 4, input: 2000, cache: 68000, output: 300, ttft: 1.2, cost: 0.05 }, // 70k
    { at: anchor - 10_000, step: 5, turn: 3, input: 2000, cache: 48000, output: 200, ttft: 0.9, cost: 0.04 }, // 50k (+20k)
    { at: anchor - 20_000, step: 4, turn: 2, input: 1000, cache: 29000, output: 200, ttft: 1.5, cost: 0.03 }, // 30k (+20k)
    { at: anchor - 30_000, step: 3, turn: 1, input: 5000, cache: 5000, output: 100, ttft: 0.6, cost: 0.02 }  // 10k
  ]
  const live = pageLiveUsage({
    title: 'Pace Test', busy: false, started: anchor,
    capacity: { used: 800_000, limit: 1_000_000, groups: [{ label: ['消息', 'Messages'], tokens: 800_000 }] },
    entries: liveEntries
  })
  assert.equal(live.spark.length, 4)
  assert.deepEqual(live.spark.map(p => p.step), [3, 4, 5, 6]) // chronological oldest -> newest
  assert.equal(live.spark[0].hit, 50)
  assert.equal(live.spark[3].ttft, 1.2)
  assert.equal(live.capacity.pace.growthPerTurn, 20000)
  assert.equal(live.capacity.pace.turnsLeft, 10) // 200k free / 20k per turn = 10 turns

  // Single-turn session must not infer per-turn growth from static system overhead
  const firstTurn = pageLiveUsage({
    title: 'Single Turn', busy: false, started: anchor,
    capacity: { used: 97_000, limit: 512_000, groups: [{ label: ['消息', 'Messages'], tokens: 60_000 }] },
    entries: [{ at: anchor, step: 1, turn: 1, input: 97_000, cache: 0, output: 200 }]
  })
  assert.equal(firstTurn.capacity.pace, undefined)

  // Post-compact checkpoint clears stale pre-compact deltas until 2 post-compact turns exist
  const preCompactHeavy = [
    { at: anchor - 40_000, step: 4, turn: 4, input: 10_000, cache: 360_000, output: 300 }, // 370k (+100k)
    { at: anchor - 50_000, step: 3, turn: 3, input: 10_000, cache: 260_000, output: 300 }, // 270k (+100k)
    { at: anchor - 60_000, step: 2, turn: 2, input: 10_000, cache: 160_000, output: 300 }, // 170k (+100k)
    { at: anchor - 70_000, step: 1, turn: 1, input: 70_000, cache: 0, output: 300 }        // 70k
  ]
  const rightAfterCompact = pageLiveUsage({
    title: 'After Compact', busy: false, started: anchor,
    capacity: { used: 97_000, limit: 512_000, groups: [] },
    entries: [
      { at: anchor - 10_000, step: 6, turn: 5, input: 7_000, cache: 90_000, output: 200 },
      { at: anchor - 20_000, step: 5, turn: 4, checkpoint: true, input: 370_000, cache: 0, output: 500 },
      ...preCompactHeavy
    ]
  })
  assert.equal(rightAfterCompact.capacity.pace, undefined)

  // Immediate capacity plunge after /compact (even before checkpoint row or new turn logs) clears stale pace
  const plungeOnly = pageLiveUsage({
    title: 'Plunge Only', busy: false, started: anchor,
    capacity: { used: 97_000, limit: 512_000, groups: [] },
    entries: preCompactHeavy
  })
  assert.equal(plungeOnly.capacity.pace, undefined)

  // Two turns after compact (even without checkpoint flag) compute fresh post-compact pace only
  const postCompactGrowing = pageLiveUsage({
    title: 'Post Compact Growth', busy: false, started: anchor,
    capacity: { used: 119_000, limit: 512_000, groups: [] },
    entries: [
      { at: anchor, step: 7, turn: 6, input: 12_000, cache: 107_000, output: 200 },         // 119k (+12k)
      { at: anchor - 10_000, step: 6, turn: 5, input: 10_000, cache: 97_000, output: 200 }, // 107k (+10k)
      { at: anchor - 20_000, step: 5, turn: 4, input: 7_000, cache: 90_000, output: 200 },  // 97k (dropped >30%)
      ...preCompactHeavy.map(r => ({ ...r, turn: r.turn - 1 > 0 ? r.turn - 1 : 1 })).filter(r => r.step >= 2)
    ]
  })
  assert.equal(postCompactGrowing.capacity.pace.growthPerTurn, 11000)
  assert.equal(postCompactGrowing.capacity.pace.turnsLeft, Math.floor((512_000 - 119_000) / 11000))

  // Median estimator resists a single-turn spike
  const spikeEntries = [
    { at: anchor, step: 6, turn: 6, input: 13_000, cache: 183_000, output: 200 },          // 196k (+13k)
    { at: anchor - 10_000, step: 5, turn: 5, input: 11_000, cache: 172_000, output: 200 }, // 183k (+11k)
    { at: anchor - 20_000, step: 4, turn: 4, input: 120_000, cache: 52_000, output: 200 }, // 172k (+120k spike)
    { at: anchor - 30_000, step: 3, turn: 3, input: 12_000, cache: 40_000, output: 200 },  // 52k (+12k)
    { at: anchor - 40_000, step: 2, turn: 2, input: 10_000, cache: 30_000, output: 200 },  // 40k (+10k)
    { at: anchor - 50_000, step: 1, turn: 1, input: 30_000, cache: 0, output: 200 }        // 30k
  ]
  const spikeLive = pageLiveUsage({
    title: 'Spike Resistant', busy: false, started: anchor,
    capacity: { used: 196_000, limit: 512_000, groups: [] },
    entries: spikeEntries
  })
  assert.equal(spikeLive.capacity.pace.growthPerTurn, 12000)
})

test('family attribution nests subagents under parent, rolls up family bills, supports family focus, and guards cycles', () => {
  const now = Date.now()
  const pId = '11111111-aaaa-4aaa-8aaa-111111111111'
  const c1Id = '22222222-bbbb-4bbb-8bbb-222222222222'
  const c2Id = '33333333-cccc-4ccc-8ccc-333333333333'
  const g1Id = '44444444-dddd-4ddd-8ddd-444444444444' // grandchild of pId via c2Id
  const sOther = '55555555-eeee-4eee-8eee-555555555555'
  const cycA = '66666666-ffff-4fff-8fff-666666666666'
  const cycB = '77777777-0000-4000-8000-777777777777'

  const names = new Map([
    [pId, { title: 'Main Feature', agent: '', parent: '', parentId: '' }],
    [c1Id, { title: '', agent: 'browser', parent: 'Main Feature', parentId: pId }],
    [c2Id, { title: '', agent: 'research', parent: 'Main Feature', parentId: pId }],
    [g1Id, { title: '', agent: 'research', parent: '', parentId: c2Id }],
    [sOther, { title: 'Standalone Chat', agent: '', parent: '', parentId: '' }],
    [cycA, { title: 'Cycle A', agent: 'worker', parent: 'Cycle B', parentId: cycB }],
    [cycB, { title: 'Cycle B', agent: 'worker', parent: 'Cycle A', parentId: cycA }]
  ])

  const rows = [
    // Parent own steps: cost = 1.0 + 0.5 = 1.5
    {
      session: pId, turn: 1, step: 1, at: now - 60_000, model: 'Claude Opus 4.6',
      input: 1000, cache: 9000, output: 300, duration: 5, cost: 1.0, source: 'ledger',
      events: [{ tool: 'read_file', service: '', status: 'DONE', action: 'read', paths: ['/p.js'] }]
    },
    {
      session: pId, turn: 2, step: 2, at: now - 50_000, model: 'Claude Opus 4.6',
      input: 500, cache: 9500, output: 200, duration: 3, cost: 0.5, source: 'ledger',
      events: []
    },
    // Child 1 (browser): cost = 0.3, 1 error
    {
      session: c1Id, turn: 0, step: 1, at: now - 40_000, model: 'Gemini 3 Flash',
      input: 2000, cache: 8000, output: 150, duration: 2, cost: 0.3, source: 'estimate',
      events: [{ tool: 'click', service: 'browser', status: 'ERROR', action: '', paths: [] }]
    },
    // Child 2 (research): cost = 0.2
    {
      session: c2Id, turn: 0, step: 1, at: now - 30_000, model: 'Gemini 3 Flash',
      input: 1500, cache: 8500, output: 100, duration: 2, cost: 0.2, source: 'estimate',
      events: []
    },
    // Grandchild of pId (under c2Id): cost = 0.5 -> rolls up to root pId!
    {
      session: g1Id, turn: 0, step: 1, at: now - 20_000, model: 'Gemini 3 Flash',
      input: 1000, cache: 9000, output: 100, duration: 1, cost: 0.5, source: 'estimate',
      events: []
    },
    // Standalone chat: cost = 1.8 (higher than parent own 1.5, LOWER than parent family 2.5!)
    {
      session: sOther, turn: 1, step: 1, at: now - 10_000, model: 'Claude Opus 4.6',
      input: 3000, cache: 7000, output: 400, duration: 4, cost: 1.8, source: 'ledger',
      events: []
    }
  ]

  // 1. Default cost sort: Parent family ($2.50) ranks ABOVE Standalone ($1.80) even though own cost is $1.50
  const tree = usage({ days: 1, view: 'tree', sort: 'cost' }, { hasSource: true, partial: false, rows, names })
  assert.equal(tree.sessionCount, 2)
  assert.equal(tree.subagentCount, 3)
  assert.equal(tree.sessions[0].id, '11111111')
  assert.equal(tree.sessions[1].id, '55555555')

  const fam = tree.sessions[0]
  assert.equal(fam.count, 5) // 2 own + 3 subagent steps
  assert.ok(Math.abs(fam.cost - 2.5) < 1e-9)
  assert.equal(fam.own.count, 2)
  assert.ok(Math.abs(fam.own.cost - 1.5) < 1e-9)
  assert.equal(fam.subagentCount, 3)
  assert.equal(fam.subagentSummary.sessions, 3)
  assert.equal(fam.subagentSummary.count, 3)
  assert.ok(Math.abs(fam.subagentSummary.cost - 1.0) < 1e-9)
  assert.equal(fam.subagentSummary.errors, 1)
  assert.deepEqual(fam.subagentSummary.agents, [{ agent: 'research', count: 2 }, { agent: 'browser', count: 1 }])
  assert.deepEqual(fam.subagents.map(s => s.id), ['44444444', '22222222', '33333333']) // sorted by cost desc

  // Global subagents summary
  assert.equal(tree.subagents.sessions, 3)
  assert.equal(tree.subagents.steps, 3)
  assert.ok(Math.abs(tree.subagents.cost - 1.0) < 1e-9)
  assert.equal(tree.subagents.costShare, 23.3) // 1.0 / 4.3 = 23.255% -> 23.3%
  assert.equal(tree.subagents.byAgent[0].agent, 'research')
  assert.equal(tree.subagents.byAgent[0].sessions, 2)

  // sessionOptions exposes 8-char parentId and parent childCount
  const pOpt = tree.sessionOptions.find(o => o.id === '11111111')
  const c1Opt = tree.sessionOptions.find(o => o.id === '22222222')
  assert.equal(pOpt.childCount, 3)
  assert.equal(c1Opt.parentId, '11111111')

  // 2. Focusing parent session includes entire family (parent + children + grandchild)
  const focusParent = usage({ days: 1, view: 'tree', session: '11111111' }, { hasSource: true, partial: false, rows, names })
  assert.equal(focusParent.sessionCount, 1)
  assert.equal(focusParent.subagentCount, 3)
  assert.equal(focusParent.matches, 5)
  assert.ok(Math.abs(focusParent.cost - 2.5) < 1e-9)

  // 3. Focusing a single leaf subagent isolates ONLY that subagent
  const focusLeaf = usage({ days: 1, view: 'tree', session: '22222222' }, { hasSource: true, partial: false, rows, names })
  assert.equal(focusLeaf.sessionCount, 1)
  assert.equal(focusLeaf.subagentCount, 0)
  assert.equal(focusLeaf.matches, 1)
  assert.ok(Math.abs(focusLeaf.cost - 0.3) < 1e-9)

  // 4. Model filter where parent has 0 matching calls: subagents stay top-level (with g1 nested under c2!)
  const flashOnly = usage({ days: 1, view: 'tree', model: 'Gemini 3 Flash' }, { hasSource: true, partial: false, rows, names })
  assert.equal(flashOnly.sessionCount, 2) // c1 standalone + c2 (with grandchild g1 nested under c2)
  assert.equal(flashOnly.subagentCount, 1)
  const c2Node = flashOnly.sessions.find(s => s.id === '33333333')
  assert.equal(c2Node.subagentCount, 1)
  assert.equal(c2Node.subagents[0].id, '44444444')

  // 5. Lazy on-demand expand works for nested subagent turns when pageSteps > 120
  const bigRows = [
    ...Array.from({ length: 121 }, (_, i) => ({
      session: pId, turn: 1, step: i + 1, at: now - 100_000 + i * 100, model: 'Claude Opus 4.6',
      input: 100, cache: 900, output: 50, cost: 0.01, source: 'ledger'
    })),
    {
      session: c1Id, turn: 0, step: 1, at: now - 1000, model: 'Gemini 3 Flash',
      input: 200, cache: 800, output: 50, cost: 0.02, source: 'estimate'
    }
  ]
  const lazyClosed = usage({ days: 1, view: 'tree' }, { hasSource: true, partial: false, rows: bigRows, names })
  assert.equal(lazyClosed.sessions[0].subagents[0].turns[0].steps, null)
  const lazyOpened = usage({ days: 1, view: 'tree', expand: ['22222222:0'] }, { hasSource: true, partial: false, rows: bigRows, names })
  assert.equal(lazyOpened.sessions[0].subagents[0].turns[0].steps.length, 1)

  // 6. Corrupt parent cycle never infinite-loops
  const cycRows = [
    { session: cycA, turn: 1, step: 1, at: now - 2000, model: 'Gemini 3 Flash', input: 100, cache: 0, output: 50, cost: 0.01, source: 'ledger' },
    { session: cycB, turn: 1, step: 1, at: now - 1000, model: 'Gemini 3 Flash', input: 100, cache: 0, output: 50, cost: 0.01, source: 'ledger' }
  ]
  const cycOut = usage({ days: 1, view: 'tree' }, { hasSource: true, partial: false, rows: cycRows, names })
  assert.equal(cycOut.matches, 2)
  assert.equal(cycOut.sessionCount, 2)
  assert.equal(cycOut.subagentCount, 0)

  // 7. pageLiveUsage forwards subagents family rollup cleanly
  const live = pageLiveUsage({
    title: 'Main Feature', busy: false, started: now, capacity: null,
    subagents: { count: 2, running: 1, steps: 18, cost: 0.5, priced: 18, estimated: 18, agents: [{ agent: 'browser', count: 2, steps: 18, cost: 0.5 }] },
    entries: [{ at: now, step: 2, turn: 2, input: 500, cache: 9500, output: 200, cost: 0.5 }]
  })
  assert.equal(live.subagents.count, 2)
  assert.equal(live.subagents.running, 1)
  assert.equal(live.subagents.cost, 0.5)
})

test('scan accepts a Set of session IDs matching the union of single-session scans', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-scan-set-'))
  try {
    const brainDir = join(dir, 'brain')
    const s1 = 'aaaaaaaa-1111-4111-8111-111111111111'
    const s2 = 'bbbbbbbb-2222-4222-8222-222222222222'
    const s3 = 'cccccccc-3333-4333-8333-333333333333'
    for (const [sid, ts] of [[s1, '2026-12-15T10:00:00Z'], [s2, '2026-12-15T10:01:00Z'], [s3, '2026-12-15T10:02:00Z']]) {
      const logDir = join(brainDir, sid, '.system_generated', 'logs')
      mkdirSync(logDir, { recursive: true })
      writeFileSync(join(logDir, 'transcript.jsonl'),
        JSON.stringify({ type: 'PLANNER_RESPONSE', step_index: 1, created_at: ts, model: 'gemini-3-flash', input_tokens: 1000, cache_read_tokens: 2000, output_tokens: 100 }) + '\n'
      )
    }
    const cache = new Map()
    const multi = scan(0, new Set([s1, s2]), { ledgerPath: join(dir, 'none.json'), brainDir, fileCache: cache })
    assert.deepEqual(multi.rows.map(r => r.session), [s1, s2])
    const emptyRes = scan(0, new Set(), { ledgerPath: join(dir, 'none.json'), brainDir, fileCache: cache })
    assert.deepEqual(emptyRes.rows, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('findAntigravityApp and relaunchDesktop validate macOS app bundle and spawn detached relauncher', () => {
  assert.equal(findAntigravityApp('linux', '/home/u', () => true), null)
  assert.equal(findAntigravityApp('darwin', '/Users/u', p => p === '/Applications/Antigravity.app'), '/Applications/Antigravity.app')
  assert.equal(findAntigravityApp('darwin', '/Users/u', p => p === '/Users/u/Applications/Antigravity.app'), '/Users/u/Applications/Antigravity.app')
  assert.equal(findAntigravityApp('darwin', '/Users/u', () => false), null)

  assert.throws(() => relaunchDesktop({ platform: 'linux', appPath: '/Applications/Antigravity.app' }), /Relaunch unavailable/)
  assert.throws(() => relaunchDesktop({ platform: 'darwin', exists: () => false }), /Relaunch unavailable/)

  let spawned = null
  let unreffed = false
  const res = relaunchDesktop({
    platform: 'darwin',
    appPath: '/Applications/Antigravity.app',
    spawner(cmd, args, opts) {
      spawned = { cmd, args, opts }
      return { unref() { unreffed = true } }
    }
  })
  assert.deepEqual(res, { relaunching: true })
  assert.equal(spawned.cmd, '/bin/sh')
  assert.equal(spawned.args[0], '-c')
  assert.match(spawned.args[1], /--remote-debugging-port=0/)
  // Must include `-a` so macOS pgrep does not exclude ancestor Antigravity,
  // double-fork out of the parent tree, and settle before calling `open`.
  assert.match(spawned.args[1], /\/usr\/bin\/pgrep -a -x Antigravity/)
  assert.doesNotMatch(spawned.args[1], /pgrep -x Antigravity/)
  assert.match(spawned.args[1], /trap '' HUP/)
  assert.match(spawned.args[1], /\/bin\/sleep 0\.6/)
  if (process.platform !== 'win32') {
    execFileSync('/bin/sh', ['-n', '-c', spawned.args[1]], { stdio: 'ignore' })
  }
  assert.equal(spawned.args[3], '/Applications/Antigravity.app')
  assert.deepEqual(spawned.opts, { detached: true, stdio: 'ignore' })
  assert.equal(unreffed, true)

  if (process.platform === 'darwin') {
    const procName = execFileSync('/bin/ps', ['-p', String(process.pid), '-o', 'ucomm='], { encoding: 'utf8' }).trim()
    const withAncestors = execFileSync('/usr/bin/pgrep', ['-a', '-x', procName], { encoding: 'utf8' })
      .trim().split(/\s+/).filter(Boolean)
    assert.equal(withAncestors.includes(String(process.pid)), true)
    let withoutAncestors = []
    try {
      withoutAncestors = execFileSync('/usr/bin/pgrep', ['-x', procName], { encoding: 'utf8' })
        .trim().split(/\s+/).filter(Boolean)
    } catch {}
    assert.equal(withoutAncestors.includes(String(process.pid)), false)
  }
})

test('installMacLauncher copies real icon files, replaces stale symlinks, writes valid plist, and registers bundle', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-launcher-'))
  try {
    const fakeApp = join(dir, 'Antigravity.app')
    const fakeRes = join(fakeApp, 'Contents', 'Resources')
    const destDir = join(dir, 'UserApps')
    mkdirSync(fakeRes, { recursive: true })
    writeFileSync(join(fakeRes, 'icon.icns'), Buffer.from('icns-bytes'))
    writeFileSync(join(fakeRes, 'Assets.car'), Buffer.from('car-bytes'))

    // Seed an existing launcher with an external symlink icon.icns to ensure it gets replaced cleanly.
    const existingRes = join(destDir, 'Antigravity (知韫).app', 'Contents', 'Resources')
    mkdirSync(existingRes, { recursive: true })
    symlinkSync(join(fakeRes, 'icon.icns'), join(existingRes, 'icon.icns'))

    const calls = []
    const res = installMacLauncher({
      platform: 'darwin',
      appPath: fakeApp,
      destDir,
      exec(cmd, args) { calls.push([cmd, args]) }
    })

    assert.equal(res.status, 'launcher_installed')
    assert.equal(res.hasIcon, true)
    assert.equal(res.hasAssetCatalog, true)
    assert.equal(res.signed, true)
    assert.equal(res.registered, true)

    const bundle = res.path
    assert.equal(statSync(join(bundle, 'Contents', 'Resources', 'icon.icns'), { throwIfNoEntry: false }), undefined)
    const iconPath = join(bundle, 'Contents', 'Resources', 'AppIcon.icns')
    const carPath = join(bundle, 'Contents', 'Resources', 'Assets.car')
    assert.equal(lstatSync(iconPath).isSymbolicLink(), false)
    assert.equal(lstatSync(carPath).isSymbolicLink(), false)
    assert.equal(readFileSync(iconPath, 'utf8'), 'icns-bytes')
    assert.equal(readFileSync(carPath, 'utf8'), 'car-bytes')

    const plist = readFileSync(join(bundle, 'Contents', 'Info.plist'), 'utf8')
    assert.match(plist, /<key>CFBundleIconFile<\/key>\s*<string>AppIcon<\/string>/)
    assert.match(plist, /<key>CFBundleIconName<\/key>\s*<string>AppIcon<\/string>/)
    assert.match(plist, /<key>CFBundleDisplayName<\/key>\s*<string>Antigravity \(知韫\)<\/string>/)
    assert.match(plist, /<key>CFBundleIdentifier<\/key>\s*<string>local\.zhiyun\.antigravity<\/string>/)

    const launch = readFileSync(join(bundle, 'Contents', 'MacOS', 'launch'), 'utf8')
    assert.match(launch, /DevToolsActivePort/)
    assert.match(launch, /--remote-debugging-port=0/)
    assert.match(launch, /\/usr\/bin\/pgrep -a -x Antigravity/)
    assert.doesNotMatch(launch, /pgrep -x Antigravity/)
    assert.match(launch, /\/bin\/sleep 0\.6/)
    if (process.platform !== 'win32') {
      execFileSync('/bin/sh', ['-n', join(bundle, 'Contents', 'MacOS', 'launch')], { stdio: 'ignore' })
    }
    assert.equal((statSync(join(bundle, 'Contents', 'MacOS', 'launch')).mode & 0o111) !== 0, true)

    assert.equal(calls.length, 2)
    assert.equal(calls[0][0], '/usr/bin/codesign')
    assert.match(calls[1][0], /lsregister$/)

    // Without Assets.car, CFBundleIconName is omitted
    rmSync(join(fakeRes, 'Assets.car'))
    const resNoCar = installMacLauncher({
      platform: 'darwin',
      appPath: fakeApp,
      destDir,
      bundleName: 'Antigravity (Zhiyun).app',
      exec() {}
    })
    assert.equal(resNoCar.hasIcon, true)
    assert.equal(resNoCar.hasAssetCatalog, false)
    const plist2 = readFileSync(join(resNoCar.path, 'Contents', 'Info.plist'), 'utf8')
    assert.match(plist2, /CFBundleIconFile/)
    assert.doesNotMatch(plist2, /CFBundleIconName/)

    assert.throws(() => installMacLauncher({ platform: 'linux', appPath: fakeApp, destDir }), /requires macOS/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('installMeter capacity footer keeps compact-tip distinct from remaining capacity readout', () => {
  const src = readFileSync(new URL('widgets.mjs', import.meta.url), 'utf8')
  assert.equal(src.includes('footer span:last-child'), false)
  assert.match(src, /summary>span:first-child\s*\{[^}]*overflow:hidden/)
  assert.match(src, /grid-template-columns:minmax\(0,1fr\)\s+138px\s+36px\s+64px/)
  // HUD palette follows the active Song theme instead of fixed neon hues.
  assert.match(src, /--hud-in:color-mix\(in srgb,var\(--celadon\)/)
  assert.match(src, /--hud-gold:color-mix\(in srgb,var\(--gold\)/)
  assert.doesNotMatch(src, /#38bdf8|#c084fc|#f472b6|prismFlow/)
  // Headings use the Song serif; all three popovers (capacity, live HUD, sidebar quota) carry the paper grain; the seal marks the HUD.
  assert.match(src, /strong \{ font:600 14px\/1\.3 \$\{SERIF\}/)
  assert.equal((src.match(/\$\{GRAIN\}/g) || []).length, 3)
  assert.match(src, /class="seal"/)

  class StubNode {
    constructor(tag = '') {
      this.tag = tag
      this.id = ''
      this.className = ''
      this.textContent = ''
      this.title = ''
      this.children = []
      this.parentElement = null
      this.attrs = new Map()
      this.style = { setProperty() {} }
    }
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'object' && n) n.parentElement = this
        this.children.push(n)
      }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes) }
    setAttribute(k, v) { this.attrs.set(k, String(v)) }
    matches() { return false }
    cloneNode() { return new StubNode(this.tag) }
    remove() {}
    before() {}
    contains() { return true }
    getClientRects() { return [{}] }
    querySelector(sel) {
      if (sel === 'footer > .foot-l') return this._footLeft || null
      if (sel === 'footer > .foot-r') return this._footRight || null
      return this._map?.get(sel) || null
    }
    querySelectorAll() { return [] }
  }

  const footLeft = new StubNode('span')
  footLeft.className = 'foot-l'
  const footRight = new StubNode('span')
  footRight.className = 'foot-r'
  const capRoot = new StubNode('shadow')
  capRoot._footLeft = footLeft
  capRoot._footRight = footRight
  capRoot._map = new Map([
    ['button', new StubNode('button')],
    ['section', new StubNode('section')],
    ['#arc', new StubNode('circle')],
    ['#segs', new StubNode('g')],
    ['strong', new StubNode('strong')],
    ['small', new StubNode('small')],
    ['#pct', new StubNode('span')],
    ['.bar', new StubNode('div')],
    ['ul', new StubNode('ul')]
  ])
  const liveRoot = new StubNode('shadow')
  liveRoot._map = new Map([
    ['#live', new StubNode('button')],
    ['#calls', new StubNode('section')],
    ['#list', new StubNode('div')],
    ['#close', new StubNode('button')],
    ['#prev', new StubNode('button')],
    ['#next', new StubNode('button')]
  ])

  const composer = new StubNode('div')
  const sid = '12345678-1234-4123-8123-1234567890ab'
  const saved = { window: globalThis.window, document: globalThis.document, location: globalThis.location }
  const win = { addEventListener() {} }
  let shadowIdx = 0
  const doc = {
    getElementById() { return null },
    createElement(tag) {
      const el = new StubNode(tag)
      el.attachShadow = () => (shadowIdx === 0 ? (shadowIdx++, capRoot) : shadowIdx === 1 ? (shadowIdx++, liveRoot) : (shadowIdx++, new StubNode('shadow')))
      return el
    },
    createTextNode(text) { return { nodeType: 3, textContent: String(text) } },
    createElementNS(ns, tag) { return new StubNode(tag) },
    querySelectorAll(sel) { return sel === '.surface-composer' ? [composer] : [] },
    querySelector() { return null },
    addEventListener() {}
  }
  Object.assign(globalThis, { window: win, document: doc, location: { pathname: '/c/' + sid, search: '' } })
  try {
    assert.equal(installMeter(), true)
    // Low utilization (19%) never shows compact-tip even with small turnsLeft
    win.zhiyunMeter.update(sid, {
      page: 0, pages: 1, count: 1, entries: [],
      capacity: { used: 97_280, limit: 512_000, groups: [{ label: ['消息', 'Messages'], tokens: 60_000 }], pace: { growthPerTurn: 80_000, turnsLeft: 2 } }
    }, 'zh')
    assert.equal(footLeft.children.length, 1)
    assert.equal(footLeft.children[0].textContent, '剩余容量')

    // First update: >3 turns left -> no compact-tip pill
    win.zhiyunMeter.update(sid, {
      page: 0, pages: 1, count: 1, entries: [],
      capacity: { used: 329700, limit: 512000, groups: [{ label: ['消息', 'Messages'], tokens: 329700 }], pace: { growthPerTurn: 45000, turnsLeft: 4 } }
    }, 'zh')
    assert.equal(footLeft.children.length, 1)
    assert.equal(footLeft.children[0].textContent, '剩余容量')
    assert.equal(footRight.textContent, '182.3k Tokens · 约 4 轮')

    // Second update: <=3 turns left -> compact-tip pill appears on the left without hijacking footRight
    win.zhiyunMeter.update(sid, {
      page: 0, pages: 1, count: 2, entries: [],
      capacity: { used: 372500, limit: 512000, groups: [{ label: ['消息', 'Messages'], tokens: 372500 }], pace: { growthPerTurn: 60000, turnsLeft: 2 } }
    }, 'zh')
    assert.equal(footLeft.children.length, 2)
    assert.equal(footLeft.children[0].textContent, '剩余容量')
    assert.equal(footLeft.children[1].className, 'compact-tip')
    assert.equal(footLeft.children[1].textContent, '建议 /compact')
    assert.equal(footRight.textContent, '139.5k Tokens · 约 2 轮')
    // Below 80% the ring is drawn as category segments; the single warning arc stays empty.
    const ringArc = capRoot._map.get('#arc'), ringSegs = capRoot._map.get('#segs')
    assert.equal(ringArc.attrs.get('stroke-dasharray'), '0 100')
    assert.equal(ringSegs.children.length, 1)

    win.zhiyunMeter.update(sid, {
      page: 0, pages: 1, count: 2, entries: [],
      capacity: { used: 430000, limit: 512000, groups: [{ label: ['消息', 'Messages'], tokens: 430000 }] }
    }, 'zh')
    assert.equal(ringSegs.children.length, 0)
    assert.match(ringArc.attrs.get('stroke-dasharray'), /^83\.98\d* 100$/)

    win.zhiyunMeter.dispose()
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  }
})

test('installMeter live elapsed timer formats seconds, minutes, and hours cleanly', () => {
  class StubNode {
    constructor(tag = '') {
      this.tag = tag
      this.id = ''
      this.className = ''
      this.textContent = ''
      this.title = ''
      this.hidden = false
      this.disabled = false
      this.isConnected = false
      this.scrollTop = 0
      this.children = []
      this.parentElement = null
      this.attrs = new Map()
      this.style = { setProperty() {} }
      const classes = new Set()
      this.classList = {
        add(c) { classes.add(c) },
        remove(c) { classes.delete(c) },
        toggle(c, force) {
          if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c) }
          else if (force) classes.add(c)
          else classes.delete(c)
        },
        contains(c) { return classes.has(c) }
      }
    }
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'object' && n) { n.parentElement = this; n.isConnected = true }
        this.children.push(n)
      }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes) }
    setAttribute(k, v) { this.attrs.set(k, String(v)) }
    matches() { return false }
    cloneNode() { return new StubNode(this.tag) }
    remove() { this.isConnected = false }
    before() {}
    contains() { return true }
    getClientRects() { return [{}] }
    querySelector(sel) { return this._map?.get(sel) || null }
    querySelectorAll() { return [] }
  }

  const capRoot = new StubNode('shadow')
  capRoot._map = new Map([
    ['button', new StubNode('button')],
    ['section', new StubNode('section')]
  ])
  const elapsedEl = new StubNode('span')
  const livePillSpan = new StubNode('span')
  const liveRoot = new StubNode('shadow')
  liveRoot._map = new Map([
    ['#live', new StubNode('button')],
    ['#calls', new StubNode('section')],
    ['#list', new StubNode('div')],
    ['#close', new StubNode('button')],
    ['#prev', new StubNode('button')],
    ['#next', new StubNode('button')],
    ['.elapsed', elapsedEl],
    ['#live-pill', new StubNode('span')],
    ['#live-pill span', livePillSpan],
    ['.ttft b', new StubNode('b')],
    ['.rate b', new StubNode('b')],
    ['.rate', new StubNode('span')],
    ['#title', new StubNode('span')],
    ['#hero', new StubNode('div')],
    ['#empty', new StubNode('div')],
    ['#count', new StubNode('span')],
    ['#page', new StubNode('span')]
  ])
  const titlebar = new StubNode('div')
  const sid = '12345678-1234-4123-8123-1234567890ab'
  const saved = { window: globalThis.window, document: globalThis.document, location: globalThis.location, now: Date.now }
  const win = { addEventListener() {} }
  let shadowIdx = 0
  const doc = {
    getElementById() { return null },
    createElement(tag) {
      const el = new StubNode(tag)
      el.attachShadow = () => (shadowIdx === 0 ? (shadowIdx++, capRoot) : shadowIdx === 1 ? (shadowIdx++, liveRoot) : (shadowIdx++, new StubNode('shadow')))
      return el
    },
    createTextNode(text) { return { nodeType: 3, textContent: String(text) } },
    querySelectorAll() { return [] },
    querySelector(sel) { return sel === '[class*="@container/titlebar"]' ? titlebar : null },
    addEventListener() {}
  }
  const fixedNow = 1_750_000_000_000
  Date.now = () => fixedNow
  Object.assign(globalThis, { window: win, document: doc, location: { pathname: '/c/' + sid, search: '' } })
  try {
    assert.equal(installMeter(), true)
    const runAt = (offsetMs, lang = 'zh') => {
      win.zhiyunMeter.update(sid, {
        page: 0, pages: 1, count: 0, entries: [], busy: true,
        started: offsetMs == null ? offsetMs : fixedNow - offsetMs,
        capacity: null
      }, lang)
    }

    runAt(-3000, 'zh')
    assert.equal(elapsedEl.textContent, '运行中 0s')
    assert.equal(livePillSpan.textContent, '运行中 0s')

    runAt(45_900, 'zh')
    assert.equal(elapsedEl.textContent, '运行中 45s')

    runAt(60_000, 'zh')
    assert.equal(elapsedEl.textContent, '运行中 1m 00s')

    runAt(125_400, 'zh')
    assert.equal(elapsedEl.textContent, '运行中 2m 05s')
    assert.equal(livePillSpan.textContent, '运行中 2m 05s')

    runAt(3_599_000, 'en')
    assert.equal(elapsedEl.textContent, 'Running 59m 59s')

    runAt(3_600_000, 'zh')
    assert.equal(elapsedEl.textContent, '运行中 1h 00m 00s')

    runAt(3_665_000, 'en')
    assert.equal(elapsedEl.textContent, 'Running 1h 01m 05s')
    assert.equal(livePillSpan.textContent, 'Running 1h 01m 05s')

    runAt(null, 'zh')
    assert.equal(elapsedEl.textContent, '运行中')

    // HUD hero-pace banner must not warn or suggest /compact at low utilization (19%)
    const heroEl = liveRoot._map.get('#hero')
    const findByClass = (node, cls) => {
      if (!node || typeof node !== 'object') return null
      if (String(node.className || '').split(/\s+/).includes(cls)) return node
      for (const ch of node.children || []) {
        const hit = findByClass(ch, cls)
        if (hit) return hit
      }
      return null
    }
    const updateCap = (used, pace) => {
      win.zhiyunMeter.update(sid, {
        page: 0, pages: 1, count: 2, entries: [], busy: false,
        summary: { input: 1000, cache: 9000, response: 200, thinking: 100, cost: 0.01, priced: 2, estimated: 0, turns: 2 },
        capacity: { used, limit: 512_000, groups: [], ...(pace ? { pace } : {}) }
      }, 'zh')
    }

    updateCap(97_280, { growthPerTurn: 80_000, turnsLeft: 5 }) // 19%
    assert.equal(findByClass(heroEl, 'hero-pace'), null)

    updateCap(297_000, { growthPerTurn: 50_000, turnsLeft: 4 }) // 58%: calm info only, no /compact hint
    const calm = findByClass(heroEl, 'hero-pace')
    assert.ok(calm)
    assert.equal(calm.className, 'hero-pace')
    assert.equal(findByClass(calm, 'pace-hint'), null)

    updateCap(372_500, { growthPerTurn: 60_000, turnsLeft: 2 }) // 72.7% + <=2 turns: hot + /compact hint
    const hot = findByClass(heroEl, 'hero-pace')
    assert.ok(hot)
    assert.equal(hot.className, 'hero-pace is-hot')
    assert.equal(findByClass(hot, 'pace-hint')?.textContent, '建议 /compact')

    updateCap(420_000, null) // 82% even without pace: warn + /compact hint
    const warn = findByClass(heroEl, 'hero-pace')
    assert.ok(warn)
    assert.equal(warn.className, 'hero-pace is-warn')
    assert.equal(findByClass(warn, 'pace-hint')?.textContent, '建议 /compact')

    // Call list groups steps under one header per turn instead of a pill on the first row.
    const callList = liveRoot._map.get('#list')
    const rec = (step, turn) => ({ step, turn, at: fixedNow, input: 10, cache: 90, output: 5, response: 5, thinking: null, cost: null, events: [] })
    win.zhiyunMeter.update(sid, {
      page: 0, pages: 1, count: 3, entries: [rec(5, 10), rec(4, 10), rec(3, 9)], busy: false, capacity: null
    }, 'zh')
    assert.deepEqual(callList.children.map(n => n.className || n.tag), ['turn-head', 'details', 'details', 'turn-head', 'details'])
    assert.deepEqual(callList.children[0].children.map(n => n.textContent), ['', '第 10 轮', '2 步'])
    assert.equal(findByClass(callList, 'turn-pill'), null)
  } finally {
    win.zhiyunMeter?.dispose()
    Date.now = saved.now
    for (const [k, v] of Object.entries(saved)) {
      if (k === 'now') continue
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  }
})

test('normalizeQuotaSummary parses 5h/weekly buckets, proto3 zero omission, fallbacks, workspace plans, and scrubs PII', () => {
  const fixedNow = Date.parse('2026-12-17T12:00:00Z')
  // 1. RetrieveUserQuotaSummary + GetUserStatus merged, proto3 omitted 0% with resetTime, PII scrubbed
  const merged = normalizeQuotaSummary(
    {
      response: {
        groups: [
          {
            displayName: 'Claude and GPT models',
            description: 'Claude Opus, Claude Sonnet, GPT-OSS',
            buckets: [
              { bucketId: '3p-weekly', displayName: 'Weekly Limit', window: '3p-weekly', remainingFraction: 0.92, resetTime: '2026-12-24T00:00:00Z' },
              { bucketId: '3p-5h', displayName: 'Five Hour Limit', window: '3p-5h', resetTime: '2026-12-17T15:30:00Z' } // proto3 omitted 0.0!
            ]
          },
          {
            displayName: 'Gemini Models',
            models: ['Gemini 4 Neon', 'Gemini 4 Carbon'],
            buckets: [
              { bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: 0.50, resetTime: '2026-12-21T00:00:00Z' },
              { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.85, resetTime: '2026-12-17T14:15:00Z' }
            ]
          }
        ]
      }
    },
    {
      userStatus: {
        email: 'secret-user@example.com',
        name: 'Private Real Name',
        userId: 'uid-99999',
        userTier: { id: 'g1-pro-tier', name: 'Google AI Pro', upgradeSubscriptionUri: 'https://secret.example/pay' },
        planStatus: {
          availablePromptCredits: 420,
          overageEnabled: true,
          planInfo: { planName: 'Pro', monthlyPromptCredits: 5000 }
        },
        bankedResets: { available: 2 }
      }
    },
    null,
    fixedNow
  )
  assert.ok(merged)
  assert.equal(merged.plan.name, 'Google AI Pro')
  assert.equal(merged.plan.isWorkspace, false)
  // Gemini sorted before Claude & GPT; within each group 5h sorted before weekly
  assert.deepEqual(merged.groups.map(g => g.name), ['Gemini Models', 'Claude and GPT models'])
  assert.deepEqual(merged.groups[0].buckets.map(b => [b.window, b.remaining]), [['5h', 0.85], ['weekly', 0.5]])
  assert.deepEqual(merged.groups[1].buckets.map(b => [b.window, b.remaining]), [['5h', 0], ['weekly', 0.92]])
  // Summary prioritizes Gemini Models and pins binding to Gemini weekly remaining (0.5)
  assert.equal(merged.summary.short.remaining, 0.85)
  assert.equal(merged.summary.short.group, 'Gemini Models')
  assert.equal(merged.summary.long.remaining, 0.5)
  assert.equal(merged.summary.long.group, 'Gemini Models')
  assert.equal(merged.summary.binding, 0.5)
  assert.equal(merged.summary.exhausted, false)
  assert.deepEqual(merged.credits, { available: 420, monthly: 5000, overageEnabled: true })
  assert.equal(merged.bankedResets, 2)
  // Zero PII leaks
  const serialized = JSON.stringify(merged)
  for (const forbidden of ['secret-user@example.com', 'Private Real Name', 'uid-99999', 'secret.example']) {
    assert.equal(serialized.includes(forbidden), false)
  }

  // 1b. Binding stays pinned to Gemini weekly (1.0) even when Gemini 5h (0.79) or Claude weekly (0.65) is lower
  const geminiWeeklyPinned = normalizeQuotaSummary({
    response: {
      groups: [
        {
          displayName: 'Gemini Models',
          buckets: [
            { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.79, resetTime: '2026-12-17T14:33:00Z' },
            { bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: 1, resetTime: '2026-12-24T11:00:00Z' }
          ]
        },
        {
          displayName: 'Claude and GPT models',
          buckets: [
            { bucketId: '3p-5h', window: '5h', remainingFraction: 1 },
            { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-22T17:00:00Z' }
          ]
        }
      ]
    }
  }, null, null, fixedNow)
  assert.equal(geminiWeeklyPinned.summary.short.remaining, 0.79)
  assert.equal(geminiWeeklyPinned.summary.long.remaining, 1)
  assert.equal(geminiWeeklyPinned.summary.binding, 1)
  assert.equal(geminiWeeklyPinned.summary.exhausted, false)

  // 1c. Exhausted Gemini weekly marks exhausted=true; non-Gemini-only plan falls back to available weekly
  const geminiWeeklyEmpty = normalizeQuotaSummary({
    response: {
      groups: [{
        displayName: 'Gemini Models',
        buckets: [
          { bucketId: 'gemini-5h', window: '5h', remainingFraction: 0.8, resetTime: '2026-12-17T15:00:00Z' },
          { bucketId: 'gemini-weekly', window: 'weekly', resetTime: '2026-12-24T11:00:00Z' }
        ]
      }]
    }
  }, null, null, fixedNow)
  assert.equal(geminiWeeklyEmpty.summary.binding, 0)
  assert.equal(geminiWeeklyEmpty.summary.exhausted, true)

  const nonGeminiOnly = normalizeQuotaSummary({
    response: {
      groups: [{
        displayName: 'Claude and GPT models',
        buckets: [
          { bucketId: '3p-5h', window: '5h', resetTime: '2026-12-17T15:30:00Z' },
          { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-22T17:00:00Z' }
        ]
      }]
    }
  }, null, null, fixedNow)
  assert.equal(nonGeminiOnly.summary.short.remaining, 0)
  assert.equal(nonGeminiOnly.summary.long.remaining, 0.65)
  assert.equal(nonGeminiOnly.summary.binding, 0.65)
  assert.equal(nonGeminiOnly.summary.exhausted, false)

  // 2. Fallback to GetUserStatus clientModelConfigs deduplicates shared pools per family
  const fromConfigs = normalizeQuotaSummary(
    null,
    {
      userStatus: {
        userTier: { name: 'Google AI Ultra' },
        cascadeModelConfigData: {
          clientModelConfigs: [
            { label: 'Gemini 4 Neon', quotaInfo: { remainingFraction: 0.72, resetTime: '2026-12-17T16:00:00Z' } },
            { label: 'Gemini 4 Carbon', quotaInfo: { remainingFraction: 0.72, resetTime: '2026-12-17T16:00:00Z' } },
            { label: 'Orchestrator (Neon)', quotaInfo: { remainingFraction: 0.72, resetTime: '2026-12-17T16:00:00Z' } },
            { label: 'Gemini 4 Hydrogen', quotaInfo: { remainingFraction: 1.0, resetTime: '2026-12-17T17:00:00Z' } },
            { label: 'Claude Opus 5.5', quotaInfo: { remainingFraction: 0.30, resetTime: '2026-12-17T18:00:00Z' } }
          ]
        }
      }
    },
    null,
    fixedNow
  )
  assert.equal(fromConfigs.groups.length, 2)
  assert.equal(fromConfigs.groups[0].name, 'Gemini Models')
  assert.equal(fromConfigs.groups[0].buckets.length, 2) // 0.72 pool (Neon+Carbon) & 1.0 pool (Hydrogen)
  assert.equal(fromConfigs.groups[0].buckets[0].remaining, 0.72)
  assert.equal(fromConfigs.groups[1].name, 'Claude & GPT')
  assert.equal(fromConfigs.groups[1].buckets[0].remaining, 0.3)
  assert.equal(fromConfigs.summary.short.remaining, 0.72)
  assert.equal(fromConfigs.summary.long.remaining, 1)
  assert.equal(fromConfigs.summary.binding, 0.72)

  // 3. Workspace Team plan without fractional buckets returns clean informational state
  const workspace = normalizeQuotaSummary(
    null,
    {
      userStatus: {
        userTier: { id: 'team-standard', name: 'Team Standard' },
        planStatus: { availableAiCredits: 1200 }
      }
    },
    null,
    fixedNow
  )
  assert.equal(workspace.plan.name, 'Team Standard')
  assert.equal(workspace.plan.isWorkspace, true)
  assert.equal(workspace.groups.length, 0)
  assert.equal(workspace.credits.available, 1200)
  assert.equal(workspace.summary.binding, null)

  // 4. Flat top-level buckets and nested quotaInfo.fiveHour/weekly both normalize cleanly
  const flatBuckets = normalizeQuotaSummary({
    buckets: [
      { bucketId: 'gemini-5h', remainingFraction: 0.6, resetTime: '2026-12-17T15:00:00Z' },
      { bucketId: 'gemini-weekly', remainingFraction: 0.4, resetTime: '2026-12-22T00:00:00Z' }
    ]
  }, null, null, fixedNow)
  assert.equal(flatBuckets.groups.length, 1)
  assert.equal(flatBuckets.summary.short.remaining, 0.6)
  assert.equal(flatBuckets.summary.long.remaining, 0.4)

  const nestedDual = normalizeQuotaSummary(null, {
    userStatus: {
      cascadeModelConfigData: {
        clientModelConfigs: [{
          label: 'Gemini 4 Neon',
          quotaInfo: {
            fiveHour: { remainingFraction: 0.9, resetTime: '2026-12-17T16:00:00Z' },
            weekly: { remainingFraction: 0.45, resetTime: '2026-12-23T00:00:00Z' }
          }
        }]
      }
    }
  }, null, fixedNow)
  assert.equal(nestedDual.summary.short.remaining, 0.9)
  assert.equal(nestedDual.summary.long.remaining, 0.45)

  // 5. Cold-start partial RetrieveUserQuotaSummary (omitting Gemini) cross-fills Gemini from GetUserStatus configs
  const coldPartial = normalizeQuotaSummary(
    {
      response: {
        groups: [{
          displayName: 'Claude and GPT models',
          buckets: [
            { bucketId: '3p-5h', window: '5h', remainingFraction: 1 },
            { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-23T07:38:11Z' }
          ]
        }]
      }
    },
    {
      userStatus: {
        userTier: { id: 'g1-ultra-lite-tier', name: 'Google AI Ultra' },
        cascadeModelConfigData: {
          clientModelConfigs: [
            { label: 'Gemini 4 Neon (High)', quotaInfo: { remainingFraction: 0.71, resetTime: '2026-12-17T16:00:00Z' } },
            { label: 'Claude Opus 5.5 (Low)', quotaInfo: { remainingFraction: 1, resetTime: '2026-12-17T18:00:00Z' } }
          ]
        }
      }
    },
    null,
    fixedNow
  )
  assert.equal(coldPartial.partial, true)
  assert.deepEqual(coldPartial.groups.map(g => g.name), ['Gemini Models', 'Claude and GPT models'])
  assert.equal(coldPartial.groups[0].buckets[0].remaining, 0.71)
  assert.equal(coldPartial.summary.binding, 0.71)
})

test('quotaUsage caches per port, bypasses cache on force, and falls back to GetCommandModelConfigs', async () => {
  const cache = new Map()
  let nowMs = 1_750_000_000_000
  const calls = []
  let failSummary = false
  let failStatus = false
  const fakeCall = async method => {
    calls.push(method)
    if (method === 'RetrieveUserQuotaSummary') {
      if (failSummary) throw new Error('unimplemented')
      return { groups: [{ displayName: 'Gemini Models', buckets: [{ window: '5h', remainingFraction: 0.88, resetTime: '2026-12-17T16:00:00Z' }] }] }
    }
    if (method === 'GetUserStatus') {
      if (failStatus) throw new Error('unimplemented')
      return { userStatus: { userTier: { name: 'Google AI Pro' } } }
    }
    if (method === 'GetCommandModelConfigs') {
      return { clientModelConfigs: [{ label: 'Gemini 4 Neon', quotaInfo: { remainingFraction: 0.65, resetTime: '2026-12-17T16:00:00Z' } }] }
    }
    throw new Error('unknown')
  }

  const first = await quotaUsage('5387', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(first.summary.short.remaining, 0.88)
  assert.equal(first.plan.name, 'Google AI Pro')
  assert.deepEqual(calls, ['RetrieveUserQuotaSummary', 'GetUserStatus'])

  // Within TTL: served from cache without calling Hub
  nowMs += 10_000
  const cached = await quotaUsage('5387', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(cached.summary.short.remaining, 0.88)
  assert.equal(calls.length, 2)

  // force=true bypasses cache and falls back to GetCommandModelConfigs if primary RPCs fail
  failSummary = true
  failStatus = true
  const fallback = await quotaUsage('5387', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(fallback.summary.short.remaining, 0.65)
  assert.deepEqual(calls.slice(2), ['RetrieveUserQuotaSummary', 'GetUserStatus', 'GetCommandModelConfigs'])
})

test('quotaUsage preserves transiently dropped groups/buckets, shortens retry TTL, and expires stale or switched plans', async () => {
  const cache = new Map()
  let nowMs = Date.parse('2026-12-17T09:24:00Z')
  let mode = 'full'
  let rpcCount = 0
  const fakeCall = async method => {
    if (method === 'RetrieveUserQuotaSummary') {
      rpcCount++
      if (mode === 'rpc-fail') throw new Error('upstream timeout')
      if (mode === 'workspace') return { response: { groups: [] } }
      if (mode === 'drop-gemini') {
        return {
          response: {
            groups: [{
              displayName: 'Claude and GPT models',
              buckets: [
                { bucketId: '3p-5h', window: '5h', remainingFraction: 1 },
                { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-23T07:38:11Z' }
              ]
            }]
          }
        }
      }
      if (mode === 'drop-gemini-5h') {
        return {
          response: {
            groups: [
              {
                displayName: 'Gemini Models',
                buckets: [{ bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: 0.36, resetTime: '2026-12-18T02:13:41Z' }]
              },
              {
                displayName: 'Claude and GPT models',
                buckets: [
                  { bucketId: '3p-5h', window: '5h', remainingFraction: 1 },
                  { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-23T07:38:11Z' }
                ]
              }
            ]
          }
        }
      }
      return {
        response: {
          groups: [
            {
              displayName: 'Gemini Models',
              buckets: [
                { bucketId: 'gemini-5h', window: '5h', remainingFraction: mode === 'recovered' ? 0.68 : 0.71, resetTime: '2026-12-17T10:09:33Z' },
                { bucketId: 'gemini-weekly', window: 'weekly', remainingFraction: mode === 'recovered' ? 0.35 : 0.37, resetTime: '2026-12-18T02:13:41Z' }
              ]
            },
            {
              displayName: 'Claude and GPT models',
              buckets: [
                { bucketId: '3p-5h', window: '5h', remainingFraction: 1 },
                { bucketId: '3p-weekly', window: 'weekly', remainingFraction: 0.65, resetTime: '2026-12-23T07:38:11Z' }
              ]
            }
          ]
        }
      }
    }
    if (method === 'GetUserStatus') {
      if (mode === 'workspace') {
        return { userStatus: { userTier: { id: 'team-standard', name: 'Team Standard' }, planStatus: { availableAiCredits: 900 } } }
      }
      return {
        userStatus: {
          userTier: { id: 'g1-ultra-lite-tier', name: 'Google AI Ultra' },
          planStatus: { availableAiCredits: 500, planInfo: { monthlyAiCredits: 50000 } },
          cascadeModelConfigData: mode === 'drop-gemini-permanent'
            ? { clientModelConfigs: [{ label: 'Claude Opus 5.5', quotaInfo: { remainingFraction: 1, resetTime: '2026-12-17T14:00:00Z' } }] }
            : {
              clientModelConfigs: [
                { label: 'Gemini 4 Neon', quotaInfo: { remainingFraction: 0.71, resetTime: '2026-12-17T10:09:33Z' } },
                { label: 'Claude Opus 5.5', quotaInfo: { remainingFraction: 1, resetTime: '2026-12-17T14:00:00Z' } }
              ]
            }
        }
      }
    }
    return { clientModelConfigs: [] }
  }

  // 1. Healthy baseline with both Gemini and Claude/GPT
  const base = await quotaUsage('51152', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(base.partial, undefined)
  assert.deepEqual(base.groups.map(g => g.name), ['Gemini Models', 'Claude and GPT models'])
  assert.equal(base.summary.short.remaining, 0.71)
  assert.equal(base.summary.long.remaining, 0.37)

  // 2. Upstream transiently drops Gemini Models: cached Gemini 5h+weekly is preserved and TTL shrinks to errorTtlMs (6s)
  nowMs += 30_000
  mode = 'drop-gemini'
  const healed = await quotaUsage('51152', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(healed.partial, true)
  assert.deepEqual(healed.groups.map(g => g.name), ['Gemini Models', 'Claude and GPT models'])
  assert.equal(healed.summary.short.remaining, 0.71)
  assert.equal(healed.summary.long.remaining, 0.37)
  assert.equal(healed.summary.binding, 0.37)

  // 3. After 6s (shorter than 25s normal TTL), next non-force call retries and heals with fresh Gemini data
  const callsBeforeRetry = rpcCount
  nowMs += 6_000
  mode = 'recovered'
  const recovered = await quotaUsage('51152', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(rpcCount, callsBeforeRetry + 1)
  assert.equal(recovered.partial, undefined)
  assert.equal(recovered.summary.short.remaining, 0.68)
  assert.equal(recovered.summary.long.remaining, 0.35)

  // 4. Upstream transiently drops only Gemini 5h bucket while resetAt is still in the future: 5h bucket preserved
  nowMs += 30_000
  mode = 'drop-gemini-5h'
  const partialBucket = await quotaUsage('51152', { hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(partialBucket.partial, true)
  assert.deepEqual(partialBucket.groups[0].buckets.map(b => [b.window, b.remaining]), [['5h', 0.68], ['weekly', 0.36]])

  // 5. RetrieveUserQuotaSummary briefly fails while GetUserStatus succeeds: holds structured 5h/weekly within rpcGraceMs
  nowMs += 30_000
  mode = 'rpc-fail'
  const heldRpc = await quotaUsage('51152', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(heldRpc.partial, true)
  assert.equal(heldRpc.groups[0].buckets[0].window, '5h')

  // 6. Past rpcGraceMs (90s), sustained RetrieveUserQuotaSummary outage cleanly falls back to clientModelConfigs
  nowMs += 95_000
  const degraded = await quotaUsage('51152', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(degraded.groups[0].buckets[0].window, 'other')
  assert.equal(degraded.groups[0].buckets[0].remaining, 0.71)

  // 7. Past groupStaleMs (5 min), permanently absent group expires cleanly instead of lingering forever
  nowMs += 10_000
  mode = 'full'
  await quotaUsage('51152', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  nowMs += 5 * 60_000 + 5_000
  mode = 'drop-gemini-permanent'
  const origFake = fakeCall
  const expired = await quotaUsage('51152', {
    force: true,
    hubClientFn: () => async m => m === 'RetrieveUserQuotaSummary'
      ? { response: { groups: [{ displayName: 'Claude and GPT models', buckets: [{ bucketId: '3p-5h', window: '5h', remainingFraction: 1 }] }] } }
      : origFake(m),
    cache,
    now: () => nowMs
  })
  assert.equal(expired.partial, undefined)
  assert.deepEqual(expired.groups.map(g => g.name), ['Claude and GPT models'])

  // 8. Switching to a Workspace plan clears carried-over personal groups immediately
  nowMs += 5_000
  mode = 'full'
  await quotaUsage('51152', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  nowMs += 5_000
  mode = 'workspace'
  const ws = await quotaUsage('51152', { force: true, hubClientFn: () => fakeCall, cache, now: () => nowMs })
  assert.equal(ws.plan.isWorkspace, true)
  assert.equal(ws.groups.length, 0)
})

test('installMeter sidebar quota ring mounts on Zhiyun row, draws dual arcs, isolates clicks, refreshes, and survives clear()', () => {
  class QStub {
    constructor(tag = '', attrs = {}) {
      this.tag = tag
      this.id = ''
      this.className = ''
      this.textContent = ''
      this.title = ''
      this.hidden = false
      this.isConnected = false
      this.children = []
      this.parentElement = null
      this.attrs = new Map(Object.entries(attrs))
      this.style = {
        _props: new Map(),
        setProperty(k, v) { this._props.set(k, v) }
      }
      this._width = 230
      this._open = false
      const classes = new Set()
      this.classList = {
        add(c) { classes.add(c) },
        remove(c) { classes.delete(c) },
        toggle(c, force) {
          if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c) }
          else if (force) classes.add(c)
          else classes.delete(c)
        },
        contains(c) { return classes.has(c) }
      }
    }
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'object' && n) {
          n.parentElement = this
          n.isConnected = true
        }
        this.children.push(n)
      }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes) }
    setAttribute(k, v) { this.attrs.set(k, String(v)) }
    getAttribute(k) { return this.attrs.get(k) ?? null }
    removeAttribute(k) { this.attrs.delete(k) }
    matches(sel) { return sel === ':popover-open' ? this._open : false }
    showPopover() { this._open = true }
    hidePopover() { this._open = false }
    getBoundingClientRect() { return { left: 16, right: this._width, top: 120, bottom: 152, width: this._width, height: 32 } }
    getClientRects() { return [{}] }
    remove() {
      this.isConnected = false
      if (this.parentElement) {
        this.parentElement.children = this.parentElement.children.filter(c => c !== this)
        this.parentElement = null
      }
    }
    before() {}
    contains(n) { return this.children.includes(n) }
    querySelector(sel) {
      if (sel === 'a') return this.children.find(c => c.tag === 'a') || null
      return this._map?.get(sel) || null
    }
    querySelectorAll() { return [] }
  }

  const mkSvg = () => {
    const svg = new QStub('svg')
    svg._map = new Map([
      ['.q-ring-fill', new QStub('circle')],
      ['.q-ring-track', new QStub('circle')],
      ['.q-bolt-fill', new QStub('rect')],
      ['.q-bolt-track', new QStub('path')]
    ])
    return svg
  }
  const qBtn = new QStub('button')
  const qPop = new QStub('section')
  const qRefresh = new QStub('button')
  const qClose = new QStub('button')
  const qPct = new QStub('span')
  const qNum = new QStub('span')
  const qTitle = new QStub('strong')
  const qPlan = new QStub('span')
  const qHero = new QStub('div')
  const qHeroRows = new QStub('div')
  const qGroups = new QStub('div')
  const qExtras = new QStub('div')
  const qSync = new QStub('span')
  const miniSvg = mkSvg()
  const heroSvg = mkSvg()
  const quotaRoot = new QStub('shadow')
  quotaRoot._map = new Map([
    ['#q-btn', qBtn], ['#q-pop', qPop], ['#q-refresh', qRefresh], ['#q-close', qClose],
    ['#q-pct', qPct], ['#q-num', qNum], ['#q-title', qTitle], ['#q-plan', qPlan], ['#q-hero', qHero],
    ['.q-hero-rows', qHeroRows], ['#q-groups', qGroups], ['#q-extras', qExtras],
    ['#q-sync', qSync], ['.q-mini', miniSvg], ['.q-hero-svg', heroSvg]
  ])
  const capRoot = new QStub('shadow')
  capRoot._map = new Map([['button', new QStub('button')], ['section', new QStub('section')]])
  const liveRoot = new QStub('shadow')
  liveRoot._map = new Map([
    ['#live', new QStub('button')], ['#calls', new QStub('section')], ['#list', new QStub('div')],
    ['#close', new QStub('button')], ['#prev', new QStub('button')], ['#next', new QStub('button')]
  ])

  const otherRow = new QStub('div', { 'data-testid': 'plugin-sidebar-sortable-item' })
  otherRow.isConnected = true
  const otherLink = new QStub('a', { href: '/plugins/other', 'aria-label': 'Other' })
  otherLink.textContent = 'Other'
  otherRow.append(otherLink)

  const zhiyunRow = new QStub('div', { 'data-testid': 'plugin-sidebar-sortable-item' })
  zhiyunRow.isConnected = true
  const zhiyunLink = new QStub('a', { href: '/plugins/agy-tools', 'aria-label': '知韫', title: 'Zhiyun (agy-tools_zhiyun)', 'data-tooltip-content': 'Zhiyun (agy-tools_zhiyun)' })
  zhiyunLink.textContent = '知韫'
  zhiyunRow.append(zhiyunLink)
  zhiyunRow.querySelectorAll = sel => (sel === '[title],[data-tooltip-content]' ? [zhiyunLink] : [])

  const titleWrap = new QStub('div')
  const titleImg = new QStub('img', { src: 'data:image/svg+xml;base64,abc' })
  const titleLabel = new QStub('span', { 'data-testid': 'plugin-view-title-bar-title' })
  titleLabel.textContent = '知韫'
  titleWrap.append(titleImg, titleLabel)
  titleWrap.querySelectorAll = sel => (sel === 'img' ? [titleImg] : [])

  const head = new QStub('head')
  let hostStyleEl = null
  let shadowIdx = 0
  const saved = {
    window: globalThis.window, document: globalThis.document, location: globalThis.location,
    innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, now: Date.now,
    MutationObserver: globalThis.MutationObserver
  }
  let observerCb = null, observerDisconnected = false
  class FakeObserver {
    constructor(cb) { observerCb = cb }
    observe() {}
    disconnect() { observerDisconnected = true }
  }
  const body = new QStub('body')
  const win = { addEventListener() {} }
  const doc = {
    head,
    body,
    getElementById(id) { return id === 'zhiyun-quota-host-style' ? hostStyleEl : null },
    createElement(tag) {
      const el = new QStub(tag)
      if (tag === 'style') {
        const origAppend = head.append.bind(head)
        head.append = (...nodes) => {
          for (const n of nodes) if (n.id === 'zhiyun-quota-host-style') hostStyleEl = n
          return origAppend(...nodes)
        }
      }
      el.attachShadow = () => (shadowIdx === 0 ? (shadowIdx++, capRoot) : shadowIdx === 1 ? (shadowIdx++, liveRoot) : (shadowIdx++, quotaRoot))
      return el
    },
    createTextNode(text) { return { nodeType: 3, textContent: String(text) } },
    querySelectorAll(sel) {
      if (sel === '[data-testid="plugin-sidebar-sortable-item"]') return [otherRow, zhiyunRow]
      if (sel === '[data-testid="plugin-view-title-bar-title"]') return [titleLabel]
      return []
    },
    querySelector() { return null },
    addEventListener() {}
  }

  const fixedNow = Date.parse('2026-12-17T12:00:00Z')
  Date.now = () => fixedNow
  Object.assign(globalThis, { window: win, document: doc, location: { pathname: '/', search: '' }, innerWidth: 1280, innerHeight: 800, MutationObserver: FakeObserver })

  const sampleQuota = {
    asOf: fixedNow,
    plan: { name: 'Google AI Pro', tierId: 'g1-pro-tier', isWorkspace: false },
    groups: [
      {
        name: 'Gemini Models',
        models: ['Gemini 4 Neon', 'Gemini 4 Carbon'],
        buckets: [
          { id: 'gemini-5h', label: '5-hour limit', window: '5h', remaining: 0.85, resetAt: fixedNow + 2 * 3600_000 + 15 * 60_000 },
          { id: 'gemini-weekly', label: 'Weekly limit', window: 'weekly', remaining: 0.30, resetAt: fixedNow + 3 * 86400_000 }
        ]
      }
    ],
    credits: { available: 500, monthly: 5000, overageEnabled: true },
    bankedResets: 1,
    summary: {
      short: { remaining: 0.85, resetAt: fixedNow + 2 * 3600_000 + 15 * 60_000, group: 'Gemini Models', label: '5-hour limit', window: '5h' },
      long: { remaining: 0.30, resetAt: fixedNow + 3 * 86400_000, group: 'Gemini Models', label: 'Weekly limit', window: 'weekly' },
      binding: 0.30,
      exhausted: false
    }
  }

  try {
    assert.equal(installMeter(), true)
    assert.deepEqual(win.zhiyunMeter.state(), ['', 0, 0])
    assert.equal(zhiyunRow.getAttribute('data-zhiyun-sidebar-row'), '')
    assert.equal(otherRow.getAttribute('data-zhiyun-sidebar-row'), null)
    assert.equal(zhiyunLink.getAttribute('title'), null)
    assert.equal(zhiyunLink.getAttribute('data-tooltip-content'), null)
    assert.equal(titleImg.getAttribute('data-zhiyun-seal-icon'), '')

    // Hovering Zhiyun suppresses Radix/DOM tooltip "Zhiyun (agy-tools_zhiyun)" and restores if reused for another plugin
    const tipWrap = new QStub('div', { 'data-radix-popper-content-wrapper': '' })
    tipWrap.nodeType = 1
    tipWrap.isConnected = true
    tipWrap.parentElement = body
    tipWrap.textContent = 'Zhiyun (agy-tools_zhiyun)Zhiyun (agy-tools_zhiyun)'
    tipWrap.matches = sel => sel.includes('data-radix-popper-content-wrapper')
    tipWrap.closest = sel => (sel.includes('data-radix-popper-content-wrapper') ? tipWrap : null)
    observerCb([{ type: 'childList', target: body, addedNodes: [tipWrap] }])
    assert.equal(tipWrap.getAttribute('data-zhiyun-hide-tip'), '')
    tipWrap.textContent = 'Other Plugin (other_mcp)'
    observerCb([{ type: 'characterData', target: { data: 'Other Plugin (other_mcp)', parentElement: tipWrap } }])
    assert.equal(tipWrap.getAttribute('data-zhiyun-hide-tip'), null)

    // Switching the plugin view title bar to another plugin strips data-zhiyun-seal-icon even if <img> is reused
    titleLabel.textContent = 'Other Plugin'
    win.zhiyunMeter.state()
    assert.equal(titleImg.getAttribute('data-zhiyun-seal-icon'), null)
    titleLabel.textContent = '知韫'
    win.zhiyunMeter.state()
    assert.equal(titleImg.getAttribute('data-zhiyun-seal-icon'), '')

    // Mounts ONLY on Zhiyun sidebar row, never Other plugin row
    win.zhiyunMeter.updateQuota(sampleQuota, 'zh')
    assert.equal(otherRow.children.length, 1)
    assert.equal(zhiyunRow.children.length, 2)
    assert.equal(zhiyunRow.children[1].id, 'zhiyun-quota')
    assert.equal(zhiyunRow.getAttribute('data-zhiyun-quota-row'), 'full')
    assert.ok(hostStyleEl)
    assert.ok(hostStyleEl.textContent.includes('[data-zhiyun-sidebar-row] img'))
    assert.ok(hostStyleEl.textContent.includes('background:currentColor!important'))
    assert.ok(hostStyleEl.textContent.includes('mask-image:url("data:image/svg+xml,'))

    // Outer weekly ring (30% warn) + inner liquid-filled 5h lightning bolt (85% calm)
    assert.equal(miniSvg._map.get('.q-ring-fill').getAttribute('stroke-dasharray'), '30.0 100')
    assert.equal(miniSvg._map.get('.q-ring-fill').style.stroke, 'var(--gold)')
    assert.equal(miniSvg._map.get('.q-bolt-fill').getAttribute('height'), '10.20')
    assert.equal(miniSvg._map.get('.q-bolt-fill').getAttribute('y'), '7.80')
    assert.equal(miniSvg._map.get('.q-bolt-fill').style.fill, 'var(--ring-bot)')
    assert.equal(qNum.textContent, '30')
    assert.equal(qBtn.classList.contains('is-warn'), true)
    assert.equal(qBtn.classList.contains('is-hot'), false)
    assert.equal(qBtn.getAttribute('title'), null)
    assert.ok(qBtn.getAttribute('aria-label').includes('Google AI Pro'))
    assert.equal(qTitle.textContent, '模型余量')
    assert.equal(qSync.textContent, '刚刚')
    assert.equal(qPlan.textContent, 'Google AI Pro')
    assert.equal(qHero.hidden, false)
    assert.equal(qGroups.hidden, false)
    assert.equal(qGroups.children.length, 1)
    // Reset countdown precedes right-aligned percentage in both hero rows and bucket headers so numeric columns align vertically
    assert.deepEqual(qHeroRows.children[0].children[1].children.map(c => c.tag), ['small', 'b'])
    assert.deepEqual(qGroups.children[0].children[1].children[0].children[1].children.map(c => c.className), ['q-breset', 'q-bpct'])
    assert.equal(qExtras.hidden, false)
    assert.equal(qExtras.children.length, 2) // AI credits + banked resets

    // Click isolation prevents navigating the Zhiyun <a> or dragging the sortable row
    let prevented = false, stopped = false
    qBtn.onclick({ preventDefault() { prevented = true }, stopPropagation() { stopped = true } })
    assert.equal(prevented, true)
    assert.equal(stopped, true)
    assert.equal(qPop._open, true)
    assert.equal(qClose.hidden, false)
    let pointerStopped = false
    qBtn.onpointerdown({ stopPropagation() { pointerStopped = true } })
    assert.equal(pointerStopped, true)

    // Manual refresh increments state()[2] and spins until refreshed update lands
    qRefresh.onclick({ stopPropagation() {} })
    assert.equal(qRefresh.classList.contains('is-spinning'), true)
    assert.deepEqual(win.zhiyunMeter.state(), ['', 0, 1])

    // Exhausted 0% marks track .is-empty, flips button to is-hot, switches to English, and clears spin
    const exhaustedQuota = {
      ...sampleQuota,
      summary: { ...sampleQuota.summary, short: { ...sampleQuota.summary.short, remaining: 0 }, binding: 0, exhausted: true }
    }
    win.zhiyunMeter.updateQuota(exhaustedQuota, 'en', { refreshed: true })
    assert.equal(qRefresh.classList.contains('is-spinning'), false)
    assert.equal(miniSvg._map.get('.q-bolt-fill').getAttribute('height'), '0')
    assert.equal(miniSvg._map.get('.q-bolt-track').classList.contains('is-empty'), true)
    assert.equal(qBtn.classList.contains('is-hot'), true)
    assert.equal(qTitle.textContent, 'Model quota')
    assert.equal(qNum.textContent, '0')

    // Narrow sidebar switches cleanly into compact icon-only mode
    zhiyunRow._width = 140
    win.zhiyunMeter.state()
    assert.equal(qBtn.classList.contains('is-compact'), true)
    assert.equal(zhiyunRow.getAttribute('data-zhiyun-quota-row'), 'compact')

    // clear() (leaving a conversation) keeps global sidebar quota mounted
    win.zhiyunMeter.clear()
    assert.equal(zhiyunRow.children.length, 2)

    // dispose() removes sidebar quota widget and restores host row attributes
    win.zhiyunMeter.dispose()
    assert.equal(zhiyunRow.children.length, 1)
    assert.equal(zhiyunRow.getAttribute('data-zhiyun-quota-row'), null)
    assert.equal(zhiyunRow.getAttribute('data-zhiyun-sidebar-row'), null)
    assert.equal(zhiyunLink.getAttribute('title'), 'Zhiyun (agy-tools_zhiyun)')
    assert.equal(zhiyunLink.getAttribute('data-tooltip-content'), 'Zhiyun (agy-tools_zhiyun)')
    assert.equal(titleImg.getAttribute('data-zhiyun-seal-icon'), null)
    assert.equal(observerDisconnected, true)
  } finally {
    win.zhiyunMeter?.dispose()
    Date.now = saved.now
    for (const [k, v] of Object.entries(saved)) {
      if (k === 'now') continue
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  }
})

test('desktopAppearance syncs quota on non-chat pages, honors manual refreshSeq, and SSH bridge serves /quota', async () => {
  const token = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f60002'
  let quotaCalls = 0
  let lastForce = false
  const makeQuota = rem => ({
    asOf: 1750000000000,
    plan: { name: 'Google AI Pro', tierId: 'g1-pro-tier', isWorkspace: false },
    groups: [{ name: 'Gemini Models', models: [], buckets: [{ id: 'g-5h', label: '5-hour limit', window: '5h', remaining: rem, resetAt: 1750010000000 }] }],
    credits: null,
    bankedResets: null,
    summary: { short: { remaining: rem, resetAt: 1750010000000, group: 'Gemini Models', label: '5-hour limit', window: '5h' }, long: null, binding: rem, exhausted: rem <= 0 }
  })

  // 1. Remote SSH loopback bridge /quota endpoint enforces auth/origin/method and serves fetchRemoteQuota
  const srv = startBridge({ port: 0, token }, async () => null, null, async force => {
    lastForce = force
    return makeQuota(force ? 0.77 : 0.88)
  })
  await new Promise(resolve => srv.once('listening', resolve))
  const bridgePort = srv.address().port
  try {
    assert.equal((await fetch(`http://127.0.0.1:${bridgePort}/quota`)).status, 401)
    assert.equal((await fetch(`http://127.0.0.1:${bridgePort}/quota`, {
      headers: { Authorization: 'Bearer ' + token, Origin: 'https://evil.example' }
    })).status, 403)
    const remoteQ = await fetchRemoteQuota([{ port: bridgePort, token }], true)
    assert.equal(lastForce, true)
    assert.equal(remoteQ.summary.binding, 0.77)
  } finally {
    await new Promise(resolve => srv.close(resolve))
  }

  // 2. desktopAppearance polls quota even when session === '' and reacts to refreshSeq + language changes
  let seq = 0
  const quotaUpdates = []
  const targets = [{ type: 'page', id: 'ee05', url: 'http://127.0.0.1:5387/' }]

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
        queueMicrotask(() => respond({ result: { executionContextId: 99 } }))
      } else if (msg.method === 'Runtime.evaluate') {
        const expr = msg.params.expression
        if (expr.includes('window.zhiyunMeter?.state()')) {
          queueMicrotask(() => respond({ result: { result: { value: ['', 0, seq] } } }))
        } else if (expr.includes('window.zhiyunMeter?.updateQuota')) {
          quotaUpdates.push(expr)
          queueMicrotask(() => respond({ result: { result: { value: true } } }))
        } else {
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

  const quotaForceHistory = []
  const ctl = desktopAppearance({ lang: 'zh', css: 'body{}', remotes: [] }, {
    readPort: () => ({ status: 'ok', port: '9222' }),
    discoverPorts: () => new Set(['5387']),
    fetchFn: async () => ({ ok: true, json: async () => targets }),
    quotaUsageFn: async (_port, opts) => {
      quotaCalls++
      quotaForceHistory.push(Boolean(opts?.force))
      if (quotaCalls === 3) return { ...makeQuota(0.55), partial: true }
      if (quotaCalls === 4) return makeQuota(0.42)
      return makeQuota(opts?.force ? 0.61 : 0.91)
    },
    WebSocketCtor: FakeWebSocket,
    discoverIntervalMs: 500,
    pollIntervalMs: 25,
    quotaPollIntervalMs: 60_000,
    quotaPartialRetryMs: 40,
    connectTimeoutMs: 200,
    requestTimeoutMs: 200
  })

  try {
    // Initial quota update arrives on Home page (session === '')
    assert.equal(await waitFor(() => quotaUpdates.length >= 1), true)
    assert.equal(quotaCalls, 1)
    assert.ok(quotaUpdates[0].includes('0.91'))
    assert.ok(quotaUpdates[0].includes('"zh"'))

    // Language switch re-renders cached quota immediately without re-fetching Hub
    ctl.set({ lang: 'en' })
    assert.equal(await waitFor(() => quotaUpdates.length >= 2), true)
    assert.equal(quotaCalls, 1)
    assert.ok(quotaUpdates[1].includes('"en"'))

    // Incrementing refreshSeq forces immediate Hub fetch with force: true
    seq = 1
    assert.equal(await waitFor(() => quotaUpdates.length >= 3), true)
    assert.equal(quotaCalls, 2)
    assert.ok(quotaUpdates[2].includes('0.61'))
    assert.ok(quotaUpdates[2].includes('"refreshed":true'))

    // Partial quota snapshot triggers a fast force-retry (40ms instead of 60s) and recovers automatically
    seq = 2
    assert.equal(await waitFor(() => quotaUpdates.length >= 5, 1000), true)
    assert.equal(quotaCalls, 4)
    assert.equal(quotaForceHistory[3], true)
    assert.ok(quotaUpdates[3].includes('0.55'))
    assert.ok(quotaUpdates[4].includes('0.42'))
  } finally {
    ctl.close()
  }
})

test('updater detects git/non-git updates, skips dirty worktrees, rolls back broken syntax, and fast-forwards cleanly', async () => {
  assert.equal(compareSemver('1.11.0', '1.10.0'), 1)
  assert.equal(compareSemver('v1.10.0', '1.10.0'), 0)
  assert.equal(compareSemver('1.9.9', '1.10.0'), -1)

  const dir = mkdtempSync(join(tmpdir(), 'agy-tools-updater-'))
  const bare = join(dir, 'origin.git')
  const seed = join(dir, 'seed')
  const clone = join(dir, 'clone')
  const nonGit = join(dir, 'non-git')
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf8' }).trim()

  try {
    mkdirSync(bare)
    mkdirSync(seed)
    mkdirSync(nonGit)
    git(bare, 'init', '--bare', '-b', 'main')
    git(seed, 'init', '-b', 'main')
    git(seed, 'config', 'user.email', 'test@zhiyun.local')
    git(seed, 'config', 'user.name', 'Test')
    writeFileSync(join(seed, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.10.0' }) + '\n')
    writeFileSync(join(seed, 'mcp_config.json'), JSON.stringify({ mcpServers: {} }) + '\n')
    writeFileSync(join(seed, 'server.mjs'), 'export const v = 1\n')
    writeFileSync(join(seed, 'dashboard.html'), '<html>v1</html>\n')
    git(seed, 'add', '.')
    git(seed, 'commit', '-m', 'chore: initial release')
    git(seed, 'remote', 'add', 'origin', bare)
    git(seed, 'push', '-u', 'origin', 'main')

    git(dir, 'clone', bare, clone)
    git(clone, 'config', 'user.email', 'test@zhiyun.local')
    git(clone, 'config', 'user.name', 'Test')

    // 1. Up to date initially
    const initial = await checkForUpdate({ dir: clone })
    assert.equal(initial.method, 'git')
    assert.equal(initial.available, false)
    assert.equal(initial.reason, 'up_to_date')
    assert.equal(initial.behind, 0)

    // 2. Push a broken syntax commit to origin -> check detects it, applyUpdate rolls back via node --check
    const prevHead = git(clone, 'rev-parse', 'HEAD')
    writeFileSync(join(seed, 'server.mjs'), 'export const broken = (\n')
    writeFileSync(join(seed, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.10.1' }) + '\n')
    git(seed, 'add', '.')
    git(seed, 'commit', '-m', 'fix: broken syntax commit')
    git(seed, 'push', 'origin', 'main')

    // 2a. Dirty working tree guard refuses auto-update and preserves local edits
    writeFileSync(join(clone, 'server.mjs'), 'export const v = 999 // local edit\n')
    const dirtyCheck = await checkForUpdate({ dir: clone })
    assert.equal(dirtyCheck.available, true)
    assert.equal(dirtyCheck.dirty, true)
    assert.equal(dirtyCheck.canAutoUpdate, false)
    assert.equal(dirtyCheck.reason, 'dirty')
    const dirtyApply = await applyUpdate({ dir: clone })
    assert.equal(dirtyApply.ok, false)
    assert.equal(dirtyApply.reason, 'dirty')
    assert.ok(readFileSync(join(clone, 'server.mjs'), 'utf8').includes('local edit'))

    // 2b. Clean working tree -> applyUpdate catches broken syntax with real node --check and rolls back to prevHead
    git(clone, 'checkout', '--', 'server.mjs')
    const brokenApply = await applyUpdate({ dir: clone })
    assert.equal(brokenApply.ok, false)
    assert.equal(brokenApply.updated, false)
    assert.equal(brokenApply.rolledBack, true)
    assert.equal(brokenApply.reason, 'verify_failed')
    assert.equal(brokenApply.failedFile, 'server.mjs')
    assert.equal(git(clone, 'rev-parse', 'HEAD'), prevHead)

    // 3. Push a valid fix commit modifying dashboard.html + plugin.json -> applyUpdate succeeds cleanly
    writeFileSync(join(seed, 'server.mjs'), 'export const v = 2\n')
    writeFileSync(join(seed, 'dashboard.html'), '<html>v2</html>\n')
    writeFileSync(join(seed, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.11.0' }) + '\n')
    git(seed, 'add', '.')
    git(seed, 'commit', '-m', 'feat: valid v1.11.0 update')
    git(seed, 'push', 'origin', 'main')

    const readyCheck = await checkForUpdate({ dir: clone })
    assert.equal(readyCheck.available, true)
    assert.equal(readyCheck.canAutoUpdate, true)
    assert.equal(readyCheck.behind, 2)
    assert.equal(readyCheck.latestVersion, '1.11.0')
    assert.equal(readyCheck.needsPanelReload, true)
    assert.equal(readyCheck.needsAppRestart, true)
    assert.ok(readyCheck.commits[0].includes('valid v1.11.0'))

    const okApply = await applyUpdate({ dir: clone })
    assert.equal(okApply.ok, true)
    assert.equal(okApply.updated, true)
    assert.equal(okApply.fromVersion, '1.10.0')
    assert.equal(okApply.toVersion, '1.11.0')
    assert.equal(okApply.needsPanelReload, true)
    assert.equal(okApply.needsAppRestart, true)
    assert.equal(readFileSync(join(clone, 'server.mjs'), 'utf8'), 'export const v = 2\n')

    // 4. Non-git directory falls back to GitHub manifest check without throwing
    writeFileSync(join(nonGit, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.10.0' }) + '\n')
    const nonGitAvail = await checkForUpdate({
      dir: nonGit,
      fetchFn: async () => ({ ok: true, json: async () => ({ version: '1.12.0' }) })
    })
    assert.equal(nonGitAvail.method, 'github')
    assert.equal(nonGitAvail.available, true)
    assert.equal(nonGitAvail.canAutoUpdate, false)
    assert.equal(nonGitAvail.reason, 'non_git')

    const nonGitErr = await checkForUpdate({
      dir: nonGit,
      fetchFn: async () => { throw new Error('offline') }
    })
    assert.equal(nonGitErr.available, false)
    assert.equal(nonGitErr.error, 'network_error')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('configure update_prefs persists autoUpdate/autoCheck flags cleanly without dirtying defaults', () => {
  const { paths, cleanup } = tempPaths()
  try {
    assert.deepEqual(preferences(paths), { theme: 'ruyao', lang: 'zh' })
    const enabled = configure({ action: 'update_prefs', autoUpdate: true }, paths)
    assert.equal(enabled.update.autoUpdate, true)
    assert.equal(enabled.update.autoCheck, true)
    assert.equal(preferences(paths).autoUpdate, true)

    const disabledCheck = configure({ action: 'update_prefs', autoCheck: false }, paths)
    assert.equal(disabledCheck.update.autoCheck, false)
    assert.equal(disabledCheck.update.autoUpdate, false)
    assert.equal(preferences(paths).autoCheckUpdate, false)
    assert.equal(preferences(paths).autoUpdate, undefined)

    configure({ action: 'update_prefs', autoCheck: true }, paths)
    assert.deepEqual(preferences(paths), { theme: 'ruyao', lang: 'zh' })
  } finally {
    cleanup()
  }
})

test('createSupervisor hot-restarts worker without dropping stdio connection or queued requests', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-tools-supervisor-'))
  const workerScript = join(dir, 'fake-worker.mjs')
  writeFileSync(workerScript, `
import { createInterface } from 'node:readline'
const gen = Number(process.env.ZHIYUN_GEN || 0)
const hot = process.env.ZHIYUN_HOT_UPDATED ? JSON.parse(process.env.ZHIYUN_HOT_UPDATED) : null
let initialized = false
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const line of rl) {
  const req = JSON.parse(line)
  if (req.method === 'notifications/initialized') { initialized = true; continue }
  if (req.id == null) continue
  if (req.method === 'initialize') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { gen, hot, proto: req.params?.protocolVersion } }) + '\\n')
  } else if (req.method === 'trigger_restart') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { ok: true, gen } }) + '\\n')
    process.stdout.write(JSON.stringify({ __zhiyun_ctl: 'restart', meta: { updated: true, toVersion: '1.11.0', toCommit: 'abc1234' } }) + '\\n')
  } else {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: req.id, result: { gen, hot, initialized, method: req.method } }) + '\\n')
  }
}
`)

  const hostIn = new PassThrough()
  const hostOut = new PassThrough()
  const received = []
  let buf = ''
  hostOut.on('data', chunk => {
    buf += chunk.toString('utf8')
    let nl
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (line) received.push(JSON.parse(line))
    }
  })

  const waitMsg = (pred, ms = 4000) => new Promise((resolve, reject) => {
    const start = Date.now()
    const check = () => {
      const hit = received.find(pred)
      if (hit) return resolve(hit)
      if (Date.now() - start > ms) return reject(new Error('timeout waiting for message'))
      setTimeout(check, 15)
    }
    check()
  })

  let exitCode = null
  const sup = createSupervisor({
    stdin: hostIn,
    stdout: hostOut,
    scriptPath: workerScript,
    exitFn: code => { exitCode = code }
  })

  try {
    // 1. Initial MCP handshake with Gen 1
    hostIn.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2026-01-26' } }) + '\n')
    const initReply = await waitMsg(m => m.id === 1)
    assert.equal(initReply.result.gen, 1)
    hostIn.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')

    // 2. Request hot-restart AND immediately queue a follow-up request mid-restart
    hostIn.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'trigger_restart' }) + '\n')
    const trigReply = await waitMsg(m => m.id === 2)
    assert.equal(trigReply.result.gen, 1)

    // Wait for supervisor notifications announcing the freshly hot-restarted worker
    const toolsNotif = await waitMsg(m => m.method === 'notifications/tools/list_changed')
    const resNotif = await waitMsg(m => m.method === 'notifications/resources/updated')
    assert.ok(toolsNotif)
    assert.equal(resNotif.params.uri, 'ui://zhiyun/usage.html')

    // 3. Follow-up request is answered by Gen 2 with replayed initialize + ZHIYUN_HOT_UPDATED metadata
    hostIn.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'ping' }) + '\n')
    const pingReply = await waitMsg(m => m.id === 3)
    assert.equal(pingReply.result.gen, 2)
    assert.equal(pingReply.result.initialized, true)
    assert.equal(pingReply.result.hot.toVersion, '1.11.0')
    assert.equal(sup.gen, 2)

    // Internal control messages & synthetic re-init replies never leak to the MCP host
    assert.equal(received.some(m => '__zhiyun_ctl' in m), false)
    assert.equal(received.some(m => typeof m.id === 'string' && m.id.startsWith('__zhiyun_reinit_')), false)

    await sup.shutdown()
    assert.equal(exitCode, 0)
  } finally {
    await sup.shutdown().catch(() => {})
    rmSync(dir, { recursive: true, force: true })
  }
})

test('version guard blocks unbumped runtime code commits, allows docs-only commits, and bumps plugin.json + dashboard.html in lockstep', () => {
  assert.equal(nextSemver('1.10.0', 'patch'), '1.10.1')
  assert.equal(nextSemver('1.10.0', 'minor'), '1.11.0')
  assert.equal(nextSemver('1.10.0', 'major'), '2.0.0')
  assert.equal(nextSemver('1.10.0', '1.12.3'), '1.12.3')
  assert.throws(() => nextSemver('1.10.0', '1.10.0'))
  assert.throws(() => nextSemver('1.10.0', '1.9.9'))

  assert.equal(isRuntimeCodeFile('server.mjs'), true)
  assert.equal(isRuntimeCodeFile('dashboard.html'), true)
  assert.equal(isRuntimeCodeFile('assets/logo.svg'), true)
  assert.equal(isRuntimeCodeFile('mcp_config.json'), true)
  assert.equal(isRuntimeCodeFile('README.md'), false)
  assert.equal(isRuntimeCodeFile('usage.test.mjs'), false)
  assert.equal(isRuntimeCodeFile('scripts/version.mjs'), false)
  assert.equal(isRuntimeCodeFile('.github/workflows/test.yml'), false)

  const dir = mkdtempSync(join(tmpdir(), 'zhiyun-verguard-'))
  const git = (args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    git(['init', '-b', 'main'])
    git(['config', 'user.email', 'test@example.com'])
    git(['config', 'user.name', 'Test'])
    mkdirSync(join(dir, 'scripts'), { recursive: true })
    mkdirSync(join(dir, '.githooks'), { recursive: true })
    writeFileSync(join(dir, 'scripts', 'version.mjs'), readFileSync(new URL('./scripts/version.mjs', import.meta.url), 'utf8'))
    writeFileSync(join(dir, '.githooks', 'pre-commit'), readFileSync(new URL('./.githooks/pre-commit', import.meta.url), 'utf8'))
    chmodSync(join(dir, '.githooks', 'pre-commit'), 0o755)
    git(['config', 'core.hooksPath', '.githooks'])

    writeFileSync(join(dir, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.10.0' }, null, 2) + '\n')
    writeFileSync(join(dir, 'dashboard.html'), "protocolVersion:'2026-01-26', appInfo:{ name:'Zhiyun', version:'1.10.0' }, appCapabilities:{}\n")
    writeFileSync(join(dir, 'usage.mjs'), 'export const v = 1\n')
    writeFileSync(join(dir, 'README.md'), '# Zhiyun\n')
    git(['add', '.'])
    git(['commit', '-m', 'init'])

    // 1. Docs-only change commits cleanly without a version bump
    writeFileSync(join(dir, 'README.md'), '# Zhiyun\nUpdated docs.\n')
    git(['add', 'README.md'])
    assert.deepEqual(checkVersion({ dir, mode: 'staged' }), { ok: true, codeChanged: false, version: '1.10.0', codeFiles: [] })
    git(['commit', '-m', 'docs: update readme'])

    // 2. Runtime code change without version bump is rejected by both checkVersion and pre-commit hook
    writeFileSync(join(dir, 'usage.mjs'), 'export const v = 2\n')
    git(['add', 'usage.mjs'])
    const unbumped = checkVersion({ dir, mode: 'staged' })
    assert.equal(unbumped.ok, false)
    assert.equal(unbumped.reason, 'version_not_bumped')
    assert.throws(() => git(['commit', '-m', 'fix: forgot bump']))

    // 3. Updating plugin.json without syncing dashboard.html is rejected as version_mismatch
    writeFileSync(join(dir, 'plugin.json'), JSON.stringify({ name: 'agy-tools', version: '1.10.1' }, null, 2) + '\n')
    git(['add', 'plugin.json'])
    const mismatch = checkVersion({ dir, mode: 'staged' })
    assert.equal(mismatch.ok, false)
    assert.equal(mismatch.reason, 'version_mismatch')
    assert.throws(() => git(['commit', '-m', 'fix: mismatch']))

    // 4. Reset plugin.json and use bumpVersion({ stage: true }) to bump both in lockstep -> pre-commit passes!
    git(['checkout', 'HEAD', '--', 'plugin.json'])
    const bumped = bumpVersion({ dir, target: 'patch', stage: true })
    assert.deepEqual(bumped, { fromVersion: '1.10.0', toVersion: '1.10.1', staged: true })
    assert.equal(checkVersion({ dir, mode: 'staged' }).ok, true)
    git(['commit', '-m', 'fix: bumped cleanly'])

    // 5. Range check (CI) passes for bumped commit and fails for unbumped code commit
    const rangeOk = checkVersion({ dir, mode: 'range', range: 'HEAD~1..HEAD' })
    assert.equal(rangeOk.ok, true)
    assert.equal(rangeOk.toVersion, '1.10.1')

    writeFileSync(join(dir, 'usage.mjs'), 'export const v = 3\n')
    git(['add', 'usage.mjs'])
    git(['commit', '--no-verify', '-m', 'fix: bypassed locally'])
    const rangeFail = checkVersion({ dir, mode: 'range', range: 'HEAD~1..HEAD' })
    assert.equal(rangeFail.ok, false)
    assert.equal(rangeFail.reason, 'version_not_bumped')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
