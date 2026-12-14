import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  displayModel,
  fmtTok,
  modelKeyOf,
  parseTranscript,
  price,
  recordMetadata,
  scan,
  splitOutput,
  usage
} from './usage.mjs'
import { accents, configure, preferences, themes, windowTheme } from './server.mjs'
import { localizeDesktop } from './zh-cn.mjs'
import { installMeter } from './widgets.mjs'
import { desktopAppearance } from './desktop.mjs'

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

test('configure rolls back preferences.json if writing config.json fails', t => {
  if (process.getuid?.() === 0) return t.skip('root bypasses 0o500 directory permissions')
  const { configDir, paths, cleanup } = tempPaths()
  try {
    mkdirSync(configDir, { recursive: true })
    mkdirSync(paths.dataDir, { recursive: true })
    writeFileSync(paths.configPath, JSON.stringify({ userSettings: { themeMode: 'THEME_MODE_LIGHT' } }))
    const prior = JSON.stringify({ theme: 'jade', lang: 'en' }, null, 2) + '\n'
    writeFileSync(paths.prefsPath, prior)
    // Only configDir is read-only: backup write to prefsPath succeeds, config.json write fails and must roll back.
    chmodSync(configDir, 0o500)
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
