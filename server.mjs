import { execFileSync, spawn } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { chmodSync, copyFileSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { conversationUsage, diagnoseUsage, fmtTok, pageLiveUsage, quotaUsage, usageAsync } from './usage.mjs'
import { desktopAppearance, diagnoseDesktop } from './desktop.mjs'
import { applyUpdate, checkForUpdate, readLocalGitHead } from './updater.mjs'

const gemini = join(homedir(), '.gemini')
const dataDir = process.env.PLUGIN_DATA || join(gemini, 'antigravity', 'plugin_data', 'agy-tools')
const defaultPaths = {
  configPath: join(gemini, 'config', 'config.json'),
  dataDir,
  prefsPath: join(dataDir, 'preferences.json'),
  customPath: join(dataDir, 'wallpaper.webp')
}
const manifest = JSON.parse(readFileSync(new URL('plugin.json', import.meta.url)))
const name = manifest.displayName
let desktop
let bridgeServer
const DEFAULT_BRIDGE_PORT = 19372
const isBridgePort = n => Number.isInteger(n) && n >= 1024 && n <= 65535
const isBridgeToken = s => typeof s === 'string' && /^[a-f0-9]{32,128}$/i.test(s)
const normalizeEndpoint = entry => entry && typeof entry === 'object' && isBridgePort(entry.port) && isBridgeToken(entry.token)
  ? { port: entry.port, token: entry.token } : null
const resource = { uri: 'ui://zhiyun/usage.html', name, mimeType: 'text/html;profile=mcp-app' }
const DEFAULT_THEME = 'ruyao'
const DEFAULT_FONT = 'sans'
const fonts = {
  sans: {
    display: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Source Han Serif SC","Noto Serif CJK SC","Songti SC","STSong",serif',
    body: '-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
    ui: false,
    spacing: '0em',
    displaySpacing: '.045em',
    proseLineHeight: ''
  },
  song: {
    display: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Source Han Serif SC","Noto Serif CJK SC","Songti SC","STSong","SimSun",serif',
    body: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Source Han Serif SC","Noto Serif CJK SC","Songti SC","STSong","SimSun",serif',
    ui: true,
    spacing: '.015em',
    displaySpacing: '.06em',
    proseLineHeight: '1.72'
  },
  kai: {
    display: '"LXGW WenKai","LXGW WenKai Screen","Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Kaiti SC","STKaiti","KaiTi",serif',
    body: '"LXGW WenKai","LXGW WenKai Screen","Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Kaiti SC","STKaiti","KaiTi",serif',
    ui: true,
    spacing: '.02em',
    displaySpacing: '.065em',
    proseLineHeight: '1.76'
  },
  fangsong: {
    display: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"STFangsong","FangSong","FangSong_GB2312","Songti SC","STSong",serif',
    body: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"STFangsong","FangSong","FangSong_GB2312","Songti SC","STSong",serif',
    ui: true,
    spacing: '.02em',
    displaySpacing: '.07em',
    proseLineHeight: '1.76'
  }
}
const LEGACY_THEMES = {
  jade: 'ruyao',
  amber: 'sunbeam',
  snow: 'inkwash',
  apricot: 'sunbeam',
  ink: 'tenmoku',
  porcelain: 'ruyao',
  vellum: 'sunbeam',
  celadon: 'ruyao',
  obsidian: 'kintsugi',
  twilight: 'dusk',
  indigo: 'tenmoku'
}
const themes = {
  ruyao:    { background: '#eff4f1', foregroundOverride: '#1f302f', primary: '#376660', primaryForegroundOverride: '#f7fcfa', codeForegroundOverride: '#325951' },
  sunbeam:  { background: '#f7f5ef', foregroundOverride: '#292720', primary: '#914d34', primaryForegroundOverride: '#fffaf2', codeForegroundOverride: '#77402c' },
  inkwash:  { background: '#f5f6f7', foregroundOverride: '#222c36', primary: '#405b74', primaryForegroundOverride: '#fcfdff', codeForegroundOverride: '#354f66' },
  tenmoku:  { background: '#191c1e', foregroundOverride: '#e3e4e0', primary: '#89b7ba', primaryForegroundOverride: '#152629', codeForegroundOverride: '#a8c9c6' },
  kintsugi: { background: '#1e1d1b', foregroundOverride: '#e6e2d9', primary: '#c9a66b', primaryForegroundOverride: '#251e16', codeForegroundOverride: '#dbc298' },
  dusk:     { background: '#211f29', foregroundOverride: '#e8e3e5', primary: '#d0a6ac', primaryForegroundOverride: '#2b1c21', codeForegroundOverride: '#ddbfc5' }
}
const accents = {
  ruyao: {
    dark: false, gold: '#866638', celadon: '#85aba3', surface: '#fafbf9', sidebar: '#e4ece8',
    glow: 'rgba(31,48,47,.08)', seal: ['#2c7d78', '#1d615d', '#124240', '#f4fbfa', '#092423'],
    composer: 'linear-gradient(#b0cfc6, #b0cfc6) bottom / 100% 2px no-repeat, linear-gradient(175deg, #fcfefa 5%, #f2f8f5 87%, #e4efea)',
    position: 'calc(88% + var(--zy-offset) * .7) 50%', homeLight: '56% 84% at 92% 50%', chatLight: '38% 80% at 97% 50%', textVeil: 46
  },
  sunbeam: {
    dark: false, gold: '#896332', celadon: '#878b76', surface: '#fffefb', sidebar: '#edeae1',
    glow: 'rgba(41,39,32,.08)', seal: ['#b56548', '#914d34', '#713923', '#fffaf2', '#462419'],
    position: 'calc(85% + var(--zy-offset) * .85) 45%', homeLight: '58% 85% at 93% 44%', chatLight: '38% 82% at 98% 45%', textVeil: 52
  },
  inkwash: {
    dark: false, gold: '#94584c', celadon: '#8aa4be', surface: '#fcfdfe', sidebar: '#eaeef1',
    glow: 'rgba(34,44,54,.08)', seal: ['#4c7199', '#375678', '#243c57', '#f6f9fd', '#122030'],
    position: 'calc(80% + var(--zy-offset) * .6) 66%', homeLight: '62% 86% at 88% 66%', chatLight: '46% 80% at 94% 66%', textVeil: 48
  },
  tenmoku: {
    dark: true, gold: '#c9ac79', celadon: '#579096', surface: '#222628', sidebar: '#141718',
    glow: 'rgba(4,7,12,.24)', seal: ['#478494', '#316473', '#1f4452', '#f0fafc', '#0c2029'],
    lineBase: '#dce9f2', veil: ['#141718', '#171a1c', '#191c1e', '#121516'],
    composer: 'linear-gradient(90deg, transparent, #507b8366 36%, #87a6ab 56%, #b69a6f99 73%, transparent) center top / 88% 1px no-repeat',
    position: 'calc(88% + var(--zy-offset) * .7) 46%', homeLight: '58% 84% at 92% 48%', chatLight: '38% 80% at 97% 48%', textVeil: 56
  },
  kintsugi: {
    dark: true, gold: '#d8bd8e', celadon: '#8ba693', surface: '#282724', sidebar: '#181715',
    glow: 'rgba(6,5,4,.24)', seal: ['#b88f50', '#946e38', '#6b4d24', '#fff9ee', '#38250e'],
    lineBase: '#f0e6d6', veil: ['#181715', '#1b1a18', '#1e1d1b', '#161513'],
    position: 'calc(84% + var(--zy-offset) * .85) 44%', homeLight: '54% 84% at 90% 44%', chatLight: '36% 80% at 96% 44%', textVeil: 58
  },
  dusk: {
    dark: true, gold: '#d6b68e', celadon: '#779ba8', surface: '#2b2833', sidebar: '#1c1a22',
    glow: 'rgba(8,6,14,.24)', seal: ['#9e6d80', '#7b5062', '#573545', '#fcf5f8', '#2d1822'],
    lineBase: '#eae0f4', veil: ['#1c1a22', '#1e1c26', '#211f29', '#191720'],
    position: 'calc(84% + var(--zy-offset) * .85) 48%', homeLight: '60% 86% at 88% 48%', chatLight: '38% 82% at 95% 46%', textVeil: 52
  }
}
const resolveThemeKey = value => {
  if (Object.hasOwn(themes, value)) return value
  if (typeof value === 'string' && Object.hasOwn(LEGACY_THEMES, value)) return LEGACY_THEMES[value]
  return null
}

const asset = path => readFileSync(new URL('assets/' + path, import.meta.url), 'base64')
const imageUrl = bytes => 'data:image/webp;base64,' + bytes
function sealSvgDataUrl([c1, c2, c3, ink, shadow]) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">` +
    `<defs>` +
    `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="8" x2="118" y2="120">` +
    `<stop offset="0" stop-color="${c1}"/><stop offset=".52" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/>` +
    `</linearGradient>` +
    `<radialGradient id="s" gradientUnits="userSpaceOnUse" cx="38" cy="30" r="98">` +
    `<stop offset="0" stop-color="#ffffff" stop-opacity=".14"/><stop offset=".58" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".16"/>` +
    `</radialGradient>` +
    `</defs>` +
    `<rect x="6" y="6" width="116" height="116" rx="13" fill="url(#g)"/>` +
    `<rect x="6" y="6" width="116" height="116" rx="13" fill="url(#s)"/>` +
    `<path fill="none" stroke="${ink}" stroke-opacity=".82" stroke-width="3.1" stroke-linecap="butt" stroke-linejoin="round" d="M 21 15.5 H 96 M 104 15.5 H 107 Q 112.5 15.5 112.5 21 V 107 Q 112.5 112.5 107 112.5 H 34 M 26 112.5 H 21 Q 15.5 112.5 15.5 107 V 21 Q 15.5 15.5 21 15.5"/>` +
    `<g transform="translate(0 1.4)" fill="none" stroke="${shadow}" stroke-opacity=".28" stroke-linecap="square" stroke-linejoin="round">` +
    `<g stroke-width="6.5"><path d="M 31 35.5 H 50 M 26.5 49.5 H 54 M 27.5 64 H 52.5 V 80.5 H 49 M 39.5 28.5 V 97.5"/><path d="M 68 30 H 98 V 56.5 H 68 Z M 69 43.2 H 97"/><path d="M 67 96 V 70 H 99 V 96 M 62.5 96 H 103.5"/></g>` +
    `<path stroke-width="5.6" d="M 77.7 70.5 V 95.5 M 88.3 70.5 V 95.5"/>` +
    `</g>` +
    `<g fill="none" stroke="${ink}" stroke-linecap="square" stroke-linejoin="round">` +
    `<g stroke-width="6.5"><path d="M 31 35.5 H 50 M 26.5 49.5 H 54 M 27.5 64 H 52.5 V 80.5 H 49 M 39.5 28.5 V 97.5"/><path d="M 68 30 H 98 V 56.5 H 68 Z M 69 43.2 H 97"/><path d="M 67 96 V 70 H 99 V 96 M 62.5 96 H 103.5"/></g>` +
    `<path stroke-width="5.6" d="M 77.7 70.5 V 95.5 M 88.3 70.5 V 95.5"/>` +
    `</g>` +
    `</svg>`
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}
function wallpaper({ theme, background = 'preset' }, paths = defaultPaths) {
  if (background === 'none') return ''
  if (background === 'custom') {
    return statSync(paths.customPath, { throwIfNoEntry: false }) ? imageUrl(readFileSync(paths.customPath, 'base64')) : ''
  }
  return imageUrl(asset((resolveThemeKey(theme) ?? DEFAULT_THEME) + '.webp'))
}

function windowFontCss(fontKey) {
  const font = fonts[fontKey] || fonts[DEFAULT_FONT]
  if (!font.ui) {
    return `
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-font-display: ${font.display};
      --zy-font-body: ${font.body};
    }`
  }
  return `
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-font-display: ${font.display};
      --zy-font-body: ${font.body};
      --font-sans: var(--zy-font-body);
      font-family: var(--zy-font-body);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(.agy-shell,.agy-inset-shell,.agy-sheet,.agy-home,[data-testid="conversation-view"],textarea,input,button,select) {
      font-family: var(--zy-font-body);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="home-greeting"] :is(h1,h2) {
      font-family: var(--zy-font-display);
      letter-spacing: ${font.displaySpacing};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th) {
      font-family: var(--zy-font-body);
      letter-spacing: ${font.spacing};
      line-height: ${font.proseLineHeight};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(
      pre,code,kbd,samp,.font-mono,
      .monaco-editor,.monaco-editor *,
      .xterm,.xterm *,
      [class*="code-block"],[class*="code-block"] *,
      [class*="monospace"],[class*="cm-editor"],[class*="cm-editor"] *,
      [data-testid*="terminal"],[data-testid*="terminal"] *,
      [data-testid*="editor"],[data-testid*="editor"] *
    ) {
      font-family: ui-monospace,"SF Mono",Menlo,Monaco,Consolas,"Liberation Mono",monospace !important;
      letter-spacing: normal !important;
    }`
}

// Antigravity draws the home and conversation canvases separately. Keep
// the text column quiet while retaining the corner motif at the margins.
function windowTheme(prefs, paths = defaultPaths) {
  const fontKey = Object.hasOwn(fonts, prefs.font) ? prefs.font : DEFAULT_FONT
  if (!prefs.previous) {
    return fontKey === DEFAULT_FONT ? '' : windowFontCss(fontKey)
  }
  const key = resolveThemeKey(prefs.theme) ?? DEFAULT_THEME
  const theme = themes[key]
  const tone = accents[key]
  const isDark = Boolean(tone.dark)
  const [v0, v1, v2, v3] = tone.veil || [theme.background, theme.background, theme.background, theme.background]
  const [seal1, seal2, seal3, sealInk] = tone.seal
  const sealUrl = sealSvgDataUrl(tone.seal)
  const photo = wallpaper({ ...prefs, theme: key }, paths)
  const strength = prefs.opacity ?? 76
  const veil = (weight, floor = 0, color = theme.background) =>
    `color-mix(in srgb, ${color} ${Math.max(floor, 100 - Math.round(strength * weight))}%, transparent)`
  // Fade each preset away from its focal point, keeping the text column clear.
  // Custom photos use the centered crop and the full-width light/dark veils.
  const preset = (prefs.background ?? 'preset') === 'preset'
  const { homeLight, chatLight, textVeil } = tone
  const homeLayers = !photo ? 'none'
    : preset ? `radial-gradient(ellipse ${homeLight}, ${veil(1)} 16%, ${veil(.67)} 52%, ${veil(0)} 93%)`
    : isDark
    ? `radial-gradient(ellipse 48% 36% at 50% 41%, ${veil(.46, 46, v0)}, transparent 78%),
        linear-gradient(180deg, ${veil(.76, 20, v1)} 0%, ${veil(.84, 12, v2)} 58%, ${veil(.66, 22, v3)} 100%)`
    : `radial-gradient(ellipse 46% 34% at 50% 41%, ${veil(.32, 24)}, transparent 78%),
        linear-gradient(180deg, ${veil(.92, 8)} 0%, ${veil(.84, 6)} 64%, ${veil(.66, 14)} 100%)`
  const chatLayers = !photo ? 'none'
    : preset ? `linear-gradient(90deg, color-mix(in srgb, var(--zy-base) ${textVeil}%, transparent) var(--zy-text-end), transparent min(100%, var(--zy-text-end) + 7%)),
        radial-gradient(ellipse ${chatLight}, ${veil(1)} 20%, ${veil(.78)} 46%, ${veil(.18)} 72%, ${veil(0)} 93%)`
    : isDark
    ? `linear-gradient(90deg, ${veil(.64, 30)} 0%, ${veil(.26, 68)} 16%, ${veil(.14, 80)} 36%, ${veil(.10, 84)} 50%, ${veil(.14, 80)} 64%, ${veil(.26, 68)} 84%, ${veil(.64, 30)} 100%)`
    : `linear-gradient(90deg, ${veil(.54, 14)} 0%, ${veil(.20, 68)} 16%, ${veil(.08, 84)} 36%, ${veil(.06, 88)} 50%, ${veil(.08, 84)} 64%, ${veil(.20, 68)} 84%, ${veil(.54, 14)} 100%)`
  return `
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-photo: ${photo ? 'url("' + photo + '")' : 'none'};
      --zy-theme: ${key};
      --zy-scheme: ${isDark ? 'dark' : 'light'};
      --zy-offset: min(8vw, 134px);
      --zy-accent: ${theme.primary};
      --zy-base: ${theme.background};
      --zy-ink: ${theme.foregroundOverride};
      --zy-gold: ${tone.gold};
      --zy-celadon: ${tone.celadon};
      --zy-surface: ${tone.surface};
      --zy-spec: transparent;
      --zy-hud-bg: ${tone.surface};
      --zy-line: color-mix(in srgb, ${isDark ? tone.lineBase : 'var(--zy-ink)'} ${isDark ? '12%' : '11%'}, transparent);
      --zy-seal-1: ${seal1};
      --zy-seal-2: ${seal2};
      --zy-seal-3: ${seal3};
      --zy-seal-ink: ${sealInk};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) ::selection {
      background: color-mix(in srgb, var(--zy-accent) ${isDark ? '26%' : '20%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(.agy-shell,.agy-inset-shell,.agy-sheet) {
      --shell-canvas: ${tone.sidebar};
      --sidebar: ${tone.sidebar};
      --background: var(--zy-base);
      --foreground: var(--zy-ink);
      --primary: var(--zy-accent);
      --primary-foreground: ${theme.primaryForegroundOverride};
      --card: var(--zy-surface);
      --border: var(--zy-line);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      background-color: var(--zy-base);
      background-size: cover;
      background-repeat: no-repeat;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home {
      background-position: ${preset ? 'center, ' + tone.position : 'center'};
      background-image:
        ${homeLayers},
        var(--zy-photo);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      /* The centered 48rem column shrinks with a split view. */
      --zy-text-end: min(50% + 24rem, 100% - 1.5rem);
      background-position: ${preset ? 'center, center, ' + tone.position : 'center'};
      background-image:
        ${chatLayers},
        var(--zy-photo);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="home-greeting"] :is(h1,h2) {
      font-family: var(--zy-font-display, "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","STSong","Noto Serif CJK SC",serif);
      font-weight: 500;
      letter-spacing: .045em;
      text-wrap: balance;
      color: var(--zy-ink);
      text-shadow: none;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home [data-testid="home-greeting"] {
      width: min(100%, 48rem);
      margin-inline: auto;
      align-items: flex-start;
      text-align: start;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home [data-testid="suggested-actions-section"] {
      background: transparent;
      border: 0;
      box-shadow: none;
      padding: 0;
      gap: 0;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"] {
      border-radius: 6px;
      padding: 10px 6px;
      background: linear-gradient(var(--zy-line), var(--zy-line)) center bottom / calc(100% - 12px) 1px no-repeat;
      color: color-mix(in srgb, var(--zy-ink) 76%, var(--zy-base));
      transition: background-color .16s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer {
      background: ${tone.composer ? tone.composer + ', ' : ''}var(--zy-surface);
      border-radius: 12px;
      outline: 1px solid color-mix(in srgb, var(--zy-ink) 17%, transparent);
      box-shadow: 0 3px 10px -5px ${tone.glow};
      transition: outline-color .18s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer:focus-within {
      outline-color: color-mix(in srgb, var(--zy-accent) 72%, var(--zy-surface));
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer > .surface-composer-card {
      border-radius: inherit;
      background: transparent;
      border: 0;
      box-shadow: none;
      backdrop-filter: none;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home .surface-composer > .surface-composer-card {
      border-radius: 0 0 12px 12px;
      border-top: 1px solid var(--zy-line);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:is([aria-current="page"],[data-active="true"]) {
      background: color-mix(in srgb, var(--zy-ink) 6%, transparent);
      box-shadow: ${key === 'kintsugi' ? 'inset 2px 0 0 var(--zy-accent)' : 'none'};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"]:hover {
      background-color: color-mix(in srgb, var(--zy-accent) ${isDark ? '12%' : '8%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row {
      transition: background-color .14s ease, color .14s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:hover {
      background-color: color-mix(in srgb, var(--zy-accent) ${isDark ? '12%' : '8.5%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(
      img[data-zhiyun-seal-icon],
      img:is([alt="Zhiyun"],[alt="知韫"],[src*="agy-tools"][src*="logo.svg"]):not([data-zhiyun-sidebar-row] img):not([data-testid="plugin-sidebar-sortable-item"] img)
    ) {
      object-fit: none !important;
      object-position: -9999px -9999px !important;
      background: url("${sealUrl}") center / contain no-repeat !important;
      background-clip: content-box !important;
    }` + windowFontCss(fontKey)
}

function normalizePrefs(raw) {
  const prefs = raw && typeof raw === 'object' ? { ...raw } : {}
  prefs.theme = resolveThemeKey(prefs.theme) ?? DEFAULT_THEME
  prefs.lang = prefs.lang === 'en' ? 'en' : 'zh'
  if (prefs.panel !== 'auto') {
    const panel = resolveThemeKey(prefs.panel)
    if (panel) prefs.panel = panel
    else delete prefs.panel
  }
  if (Object.hasOwn(fonts, prefs.font) && prefs.font !== DEFAULT_FONT) prefs.font = prefs.font
  else delete prefs.font
  if (!['preset', 'custom', 'none'].includes(prefs.background)) delete prefs.background
  if (!Number.isInteger(prefs.opacity) || prefs.opacity < 0 || prefs.opacity > 100) delete prefs.opacity
  if (prefs.previous && typeof prefs.previous !== 'object') delete prefs.previous
  if (prefs.autoCheckUpdate === false) prefs.autoCheckUpdate = false
  else delete prefs.autoCheckUpdate
  if (prefs.autoUpdate === true) prefs.autoUpdate = true
  else delete prefs.autoUpdate
  if (!Number.isSafeInteger(prefs.lastUpdateCheck) || prefs.lastUpdateCheck <= 0) delete prefs.lastUpdateCheck
  const bridge = normalizeEndpoint(prefs.bridge)
  if (bridge) prefs.bridge = bridge
  else delete prefs.bridge
  if (Array.isArray(prefs.remotes)) {
    const seen = new Set()
    const valid = []
    for (const item of prefs.remotes) {
      const clean = normalizeEndpoint(item)
      if (!clean || seen.has(clean.port)) continue
      seen.add(clean.port)
      valid.push(clean)
      if (valid.length >= 16) break
    }
    if (valid.length) prefs.remotes = valid
    else delete prefs.remotes
  } else delete prefs.remotes
  return prefs
}

function preferences(paths = defaultPaths) {
  try {
    if (!statSync(paths.prefsPath, { throwIfNoEntry: false })) return { theme: DEFAULT_THEME, lang: 'zh' }
    return normalizePrefs(JSON.parse(readFileSync(paths.prefsPath, 'utf8')))
  } catch {
    return { theme: DEFAULT_THEME, lang: 'zh' }
  }
}

function writeFile(file, data) {
  const temp = file + '.' + process.pid + '.tmp'
  writeFileSync(temp, data, { mode: 0o600 })
  renameSync(temp, file)
}

function writeJson(file, data) {
  writeFile(file, JSON.stringify(data, null, 2) + '\n')
}

// Double-fork into a HUP-immune background subshell and pass `-a` to pgrep so macOS
// does not exclude ancestor processes (Antigravity -> language_server -> node -> sh).
// Without `-a`, pgrep can falsely report Antigravity as exited while it is still
// shutting down language_server, causing `open` to reactivate the dying Electron
// instance into a blank white window that vanishes as soon as shutdown completes.
const RELAUNCH_SCRIPT = `(
  trap '' HUP
  /bin/sleep 0.4
  if /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
    /usr/bin/osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1
  fi
  i=0
  while /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1 && [ "$i" -lt 60 ]; do
    /bin/sleep 0.3
    i=$((i + 1))
  done
  if /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
    exit 0
  fi
  /bin/sleep 0.6
  if ! /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
    /usr/bin/open "$1" --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0 >/dev/null 2>&1 || {
      /bin/sleep 0.8
      /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1 || /usr/bin/open "$1" --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0 >/dev/null 2>&1
    }
  fi
) </dev/null >/dev/null 2>&1 &`
const LAUNCHER_SCRIPT = `#!/bin/sh
APP="/Applications/Antigravity.app"
[ -d "$APP" ] || APP="$HOME/Applications/Antigravity.app"
PORT_FILE="$HOME/Library/Application Support/Antigravity/DevToolsActivePort"

if /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
  PORT=""
  if [ -f "$PORT_FILE" ]; then
    PORT=$(/usr/bin/head -n 1 "$PORT_FILE" | /usr/bin/tr -dc '0-9')
  fi
  if [ -n "$PORT" ] && /usr/bin/curl -sf --max-time 1 "http://127.0.0.1:\${PORT}/json/version" >/dev/null 2>&1; then
    exec /usr/bin/open "$APP"
  fi
  /usr/bin/osascript -e 'tell application "Antigravity" to quit' >/dev/null 2>&1
  i=0
  while /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1 && [ "$i" -lt 60 ]; do
    /bin/sleep 0.3
    i=$((i + 1))
  done
  if /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
    exit 0
  fi
  /bin/sleep 0.6
  if /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1; then
    exit 0
  fi
fi

/usr/bin/open "$APP" --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0 >/dev/null 2>&1 || {
  /bin/sleep 0.8
  /usr/bin/pgrep -a -x Antigravity >/dev/null 2>&1 || exec /usr/bin/open "$APP" --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
}
`
const LSREGISTER = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
const xmlEscape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function findAntigravityApp(platform = process.platform, home = homedir(), exists = p => !!statSync(p, { throwIfNoEntry: false })) {
  if (platform !== 'darwin') return null
  for (const candidate of ['/Applications/Antigravity.app', join(home, 'Applications', 'Antigravity.app')]) {
    if (exists(candidate)) return candidate
  }
  return null
}

function relaunchDesktop({ platform = process.platform, home = homedir(), appPath, exists, spawner = spawn } = {}) {
  const target = appPath ?? findAntigravityApp(platform, home, exists)
  if (platform !== 'darwin' || !target) throw new Error('Relaunch unavailable')
  const child = spawner('/bin/sh', ['-c', RELAUNCH_SCRIPT, '_', target], { detached: true, stdio: 'ignore' })
  child?.unref?.()
  return { relaunching: true }
}

function installMacLauncher({
  platform = process.platform,
  home = homedir(),
  appPath,
  destDir,
  bundleName = 'Antigravity (知韫).app',
  exec = execFileSync
} = {}) {
  if (platform !== 'darwin') throw new Error('Launcher install requires macOS')
  const target = appPath ?? findAntigravityApp(platform, home)
  if (!target || !statSync(target, { throwIfNoEntry: false })) throw new Error('Antigravity.app not found')
  const baseDir = destDir ?? join(home, 'Applications')
  const bundle = join(baseDir, bundleName.endsWith('.app') ? bundleName : bundleName + '.app')
  const contents = join(bundle, 'Contents')
  const macosDir = join(contents, 'MacOS')
  const resDir = join(contents, 'Resources')
  mkdirSync(macosDir, { recursive: true })
  mkdirSync(resDir, { recursive: true })

  const launchPath = join(macosDir, 'launch')
  writeFileSync(launchPath, LAUNCHER_SCRIPT, { mode: 0o755 })
  chmodSync(launchPath, 0o755)

  // Copy real icon files (never external symlinks, which macOS IconServices often refuses to resolve).
  for (const stale of ['icon.icns', 'AppIcon.icns', 'Assets.car']) rmSync(join(resDir, stale), { force: true })
  const srcRes = join(target, 'Contents', 'Resources')
  const iconSrc = ['icon.icns', 'AppIcon.icns'].map(f => join(srcRes, f)).find(p => statSync(p, { throwIfNoEntry: false }))
  let hasIcon = false
  if (iconSrc) {
    copyFileSync(iconSrc, join(resDir, 'AppIcon.icns'))
    hasIcon = true
  }
  const carSrc = join(srcRes, 'Assets.car')
  let hasAssetCatalog = false
  if (statSync(carSrc, { throwIfNoEntry: false })) {
    copyFileSync(carSrc, join(resDir, 'Assets.car'))
    hasAssetCatalog = true
  }

  const displayName = xmlEscape(bundleName.replace(/\.app$/, ''))
  const ver = xmlEscape(manifest.version || '1.0.0')
  const iconKeys = [
    hasIcon ? '\t<key>CFBundleIconFile</key>\n\t<string>AppIcon</string>' : '',
    hasAssetCatalog ? '\t<key>CFBundleIconName</key>\n\t<string>AppIcon</string>' : ''
  ].filter(Boolean).join('\n')
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>CFBundleDevelopmentRegion</key>
\t<string>en</string>
\t<key>CFBundleDisplayName</key>
\t<string>${displayName}</string>
\t<key>CFBundleExecutable</key>
\t<string>launch</string>
${iconKeys ? iconKeys + '\n' : ''}\t<key>CFBundleIdentifier</key>
\t<string>local.zhiyun.antigravity</string>
\t<key>CFBundleInfoDictionaryVersion</key>
\t<string>6.0</string>
\t<key>CFBundleName</key>
\t<string>${displayName}</string>
\t<key>CFBundlePackageType</key>
\t<string>APPL</string>
\t<key>CFBundleShortVersionString</key>
\t<string>${ver}</string>
\t<key>CFBundleVersion</key>
\t<string>${ver}</string>
\t<key>LSUIElement</key>
\t<true/>
</dict>
</plist>
`
  writeFileSync(join(contents, 'Info.plist'), plist, 'utf8')

  let signed = false
  try {
    exec('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', bundle], { stdio: 'ignore' })
    signed = true
  } catch {}
  try {
    const now = new Date()
    utimesSync(bundle, now, now)
  } catch {}
  let registered = false
  try {
    exec(LSREGISTER, ['-f', bundle], { stdio: 'ignore' })
    registered = true
  } catch {}

  return { status: 'launcher_installed', path: bundle, appPath: target, hasIcon, hasAssetCatalog, signed, registered }
}

const UPDATE_CHECK_INTERVAL_MS = 6 * 3600_000
const UPDATE_STARTUP_DELAY_MS = 5000
const SUPERVISOR_CTL_PREFIX = '{"__zhiyun_ctl":'
const isSupervised = process.env.ZHIYUN_SUPERVISED === '1'
let hotUpdated = (() => {
  try { return process.env.ZHIYUN_HOT_UPDATED ? JSON.parse(process.env.ZHIYUN_HOT_UPDATED) : null } catch { return null }
})()
let localCommit = ''
let updateStatus = hotUpdated ? 'updated' : 'idle'
let updateInfo = null
let updateError = ''
let updateInflight = null
let updateStartupTimer = null
let updateIntervalTimer = null
let pendingRestart = null
let restartSignaled = false
let onRestartSignal = null

function emitRestartSignal(meta) {
  if (!isSupervised || restartSignaled) return false
  restartSignaled = true
  if (onRestartSignal) onRestartSignal(meta)
  else process.stdout.write(JSON.stringify({ __zhiyun_ctl: 'restart', meta }) + '\n')
  return true
}

function recordUpdateCheckTime(ts, paths = defaultPaths) {
  if (!Number.isSafeInteger(ts) || ts <= 0) return
  try {
    mkdirSync(paths.dataDir, { recursive: true })
    const cur = preferences(paths)
    if (cur.lastUpdateCheck === ts) return
    writeJson(paths.prefsPath, { ...cur, lastUpdateCheck: ts })
    if (paths === defaultPaths) lastPrefsStamp = prefsStamp()
  } catch {}
}

async function runUpdateCheck({ force = false, allowAutoUpdate = false } = {}) {
  if (updateInflight) return updateInflight
  const prefs = preferences()
  const lastAt = updateInfo?.checkedAt || prefs.lastUpdateCheck || 0
  if (!force && lastAt && Date.now() - lastAt < UPDATE_CHECK_INTERVAL_MS) {
    return updateInfo
  }
  const task = (async () => {
    updateStatus = 'checking'
    updateError = ''
    const info = await checkForUpdate({ currentVersion: manifest.version })
    if (info.currentCommit) localCommit = info.currentCommit
    updateInfo = info
    if (force) hotUpdated = null
    if (info.error) {
      updateStatus = 'error'
      updateError = info.error
    } else {
      updateStatus = info.available ? 'available' : 'up_to_date'
      recordUpdateCheckTime(info.checkedAt)
    }
    return info
  })()
  updateInflight = task
  let info
  try {
    info = await task
  } finally {
    if (updateInflight === task) updateInflight = null
  }
  if (allowAutoUpdate && info?.canAutoUpdate && preferences().autoUpdate === true &&
      info.latestCommit !== process.env.ZHIYUN_LAST_UPDATE_TO) {
    await runApplyUpdate({ automatic: true })
  }
  return info
}

async function runApplyUpdate({ automatic = false } = {}) {
  if (updateInflight) await updateInflight.catch(() => {})
  const task = (async () => {
    updateStatus = 'updating'
    updateError = ''
    const res = await applyUpdate({ currentVersion: manifest.version })
    if (!res.ok) {
      updateInfo = res.info || updateInfo
      updateStatus = res.info?.available ? 'available' : 'error'
      updateError = res.reason || 'update_failed'
      return { ...res, restarted: false }
    }
    if (!res.updated) {
      updateInfo = res.info || updateInfo
      updateStatus = 'up_to_date'
      recordUpdateCheckTime(res.info?.checkedAt || Date.now())
      return { ...res, restarted: false }
    }
    localCommit = res.toCommit || localCommit
    updateStatus = 'updated'
    updateInfo = {
      ...(updateInfo || {}),
      available: false,
      behind: 0,
      ahead: 0,
      dirty: false,
      currentVersion: res.toVersion,
      latestVersion: res.toVersion,
      currentCommit: res.toCommit,
      latestCommit: res.toCommit,
      reason: 'up_to_date',
      commits: res.commits || [],
      needsPanelReload: !!res.needsPanelReload,
      needsAppRestart: !!res.needsAppRestart,
      checkedAt: res.updatedAt
    }
    recordUpdateCheckTime(res.updatedAt)
    const meta = { ...res, automatic, restarted: isSupervised }
    hotUpdated = meta
    if (isSupervised) {
      if (automatic) emitRestartSignal(meta)
      else pendingRestart = meta
    }
    return { ...res, restarted: isSupervised, restartRequired: !isSupervised }
  })()
  updateInflight = task
  try {
    return await task
  } finally {
    if (updateInflight === task) updateInflight = null
  }
}

function scheduleAutoUpdateChecks() {
  clearTimeout(updateStartupTimer)
  clearInterval(updateIntervalTimer)
  updateStartupTimer = null
  updateIntervalTimer = null
  if (preferences().autoCheckUpdate === false) return
  if (!hotUpdated) {
    updateStartupTimer = setTimeout(() => {
      if (preferences().autoCheckUpdate !== false) {
        void runUpdateCheck({ force: false, allowAutoUpdate: true })
      }
    }, UPDATE_STARTUP_DELAY_MS)
    updateStartupTimer.unref?.()
  }
  updateIntervalTimer = setInterval(() => {
    if (preferences().autoCheckUpdate !== false) {
      void runUpdateCheck({ force: false, allowAutoUpdate: true })
    }
  }, UPDATE_CHECK_INTERVAL_MS)
  updateIntervalTimer.unref?.()
}

function viewSettings(prefs) {
  const diag = desktop?.diagnostics
  return {
    theme: prefs.theme, panel: prefs.panel ?? 'auto', font: prefs.font ?? DEFAULT_FONT, background: prefs.background ?? 'preset', opacity: prefs.opacity ?? 76,
    lang: prefs.lang, canRestore: !!prefs.previous, desktopConnected: !!desktop?.connected,
    canRelaunch: !!findAntigravityApp(),
    update: {
      currentVersion: manifest.version,
      currentCommit: localCommit || updateInfo?.currentCommit || '',
      autoCheck: prefs.autoCheckUpdate !== false,
      autoUpdate: !!prefs.autoUpdate,
      supervised: isSupervised,
      status: updateStatus,
      error: updateError,
      info: updateInfo,
      lastResult: hotUpdated
    },
    ...(diag ? { desktopStatus: {
      state: diag.state, port: diag.port, ready: diag.ready, attached: diag.attached,
      probing: diag.probing, heals: diag.heals, reconnects: diag.reconnects
    } } : {})
  }
}

// Keep only the original theme fields. Leave all other Antigravity settings alone.
function configure({ action, value, background, opacity, image, autoCheck, autoUpdate }, paths = defaultPaths) {
  if (action === 'preview') return { image: wallpaper({ background: 'custom' }, paths) }
  const beforePrefsText = statSync(paths.prefsPath, { throwIfNoEntry: false })
    ? readFileSync(paths.prefsPath, 'utf8') : null
  const beforePrefs = preferences(paths)
  const prefs = { ...beforePrefs, ...(beforePrefs.previous ? { previous: { ...beforePrefs.previous } } : {}) }
  mkdirSync(paths.dataDir, { recursive: true })
  if (action === 'panel' && (value === 'auto' || Object.hasOwn(themes, value))) {
    prefs.panel = value
    writeJson(paths.prefsPath, prefs)
    return viewSettings(prefs)
  }
  if (action === 'update_prefs') {
    if (typeof autoUpdate !== 'boolean' && typeof autoCheck !== 'boolean') throw new Error('Invalid update preference')
    if (typeof autoUpdate === 'boolean') {
      if (autoUpdate) { prefs.autoUpdate = true; delete prefs.autoCheckUpdate }
      else delete prefs.autoUpdate
    }
    if (typeof autoCheck === 'boolean') {
      if (autoCheck) delete prefs.autoCheckUpdate
      else { prefs.autoCheckUpdate = false; delete prefs.autoUpdate }
    }
    writeJson(paths.prefsPath, prefs)
    if (paths === defaultPaths) {
      lastPrefsStamp = prefsStamp()
      scheduleAutoUpdateChecks()
    }
    return viewSettings(prefs)
  }
  if (action === 'language' && ['zh', 'en'].includes(value)) prefs.lang = value
  else if (action === 'font' && Object.hasOwn(fonts, value)) {
    if (value === DEFAULT_FONT) delete prefs.font
    else prefs.font = value
  }
  else if (action === 'apply' || (action === 'restore' && prefs.previous)) {
    const readConfig = () => statSync(paths.configPath, { throwIfNoEntry: false })
      ? readFileSync(paths.configPath, 'utf8') : null
    const before = readConfig()
    const config = before != null ? JSON.parse(before) : {}
    const settings = config.userSettings ??= {}
    let custom
    let backupChanged = false
    if (action === 'apply') {
      if (!Object.hasOwn(themes, value) || !['preset', 'custom', 'none'].includes(background) ||
          !Number.isInteger(opacity) || opacity < 0 || opacity > 100) throw new Error('Invalid theme')
      if (background === 'custom') {
        if (image) {
          if (image.length > 2_000_000 || !image.startsWith('data:image/webp;base64,')) throw new Error('Invalid image')
          custom = Buffer.from(image.slice('data:image/webp;base64,'.length), 'base64')
          if (custom.toString('ascii', 0, 4) !== 'RIFF' || custom.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Invalid WebP')
        } else if (!statSync(paths.customPath, { throwIfNoEntry: false })) throw new Error('Missing wallpaper')
      }
      Object.assign(prefs, { theme: value, background, opacity })
      const mode = accents[prefs.theme]?.dark ? 'Dark' : 'Light'
      const changes = {
        themeMode: 'THEME_MODE_' + mode.toUpperCase(),
        ['customThemeSeeds' + mode]: themes[prefs.theme],
        ['pluginTheme' + mode]: null
      }
      prefs.previous ??= {}
      for (const key of Object.keys(changes)) {
        if (!Object.hasOwn(prefs.previous, key)) {
          prefs.previous[key] = settings[key] ?? null
          backupChanged = true
        }
        if (changes[key] === null) delete settings[key]
        else settings[key] = changes[key]
      }
    } else {
      for (const key of ['themeMode', 'customThemeSeedsLight', 'customThemeSeedsDark', 'pluginThemeLight', 'pluginThemeDark']) {
        if (!Object.hasOwn(prefs.previous, key)) continue
        if (prefs.previous[key] === null) delete settings[key]
        else settings[key] = prefs.previous[key]
      }
      delete prefs.previous
    }
    if (readConfig() !== before) throw new Error('Settings changed')
    mkdirSync(dirname(paths.configPath), { recursive: true })
    if (custom) writeFile(paths.customPath, custom)
    // Persist original colors before editing config.json, and roll back if that write fails.
    if (action === 'apply' && backupChanged) {
      writeJson(paths.prefsPath, { ...beforePrefs, previous: prefs.previous })
    }
    try {
      writeJson(paths.configPath, config)
    } catch (error) {
      if (action === 'apply' && backupChanged) {
        try {
          if (beforePrefsText == null) rmSync(paths.prefsPath, { force: true })
          else writeFile(paths.prefsPath, beforePrefsText)
        } catch {}
      }
      throw error
    }
  } else throw new Error('Invalid preference')
  writeJson(paths.prefsPath, prefs)
  if (paths === defaultPaths) {
    lastPrefsStamp = prefsStamp()
    desktop?.set(action === 'language' ? { lang: prefs.lang } : { css: windowTheme(prefs) })
  }
  return viewSettings(prefs)
}

const appOnly = { ui: { visibility: ['app'] } }
const readOnly = { readOnlyHint: true }
const filters = {
  scope: ['', 'mcp', 'errors', 'writes', 'cache_breaks'],
  sort: ['latest', 'oldest', 'cost', 'duration'],
  view: ['flat', 'tree']
}
const tools = [
  {
    name: 'open_usage', title: name, description: 'Open Zhiyun live usage monitor to inspect per-call Input/Thinking/Output tokens, cache hit rate, reference cost, latency, and tool records.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: readOnly,
    _meta: {
      ui: { resourceUri: resource.uri },
      'com.google.antigravity/ui': { entrypoints: [
        { type: 'aux_pane', title: name, hideFloatingComposer: true },
        { type: 'global', title: name }
      ] }
    }
  },
  {
    name: 'read_usage', description: 'Read local call history filtered by date range, conversation, model, scope, and sort order.', _meta: appOnly,
    annotations: readOnly,
    inputSchema: { type: 'object', properties: {
      days: { type: 'integer', enum: [1, 7, 30] }, model: { type: 'string' },
      page: { type: 'integer', minimum: 0 }, session: { type: 'string' },
      scope: { type: 'string', enum: filters.scope },
      sort: { type: 'string', enum: filters.sort },
      view: { type: 'string', enum: filters.view },
      expand: { type: 'array', items: { type: 'string', maxLength: 32 }, maxItems: 64 }
    }, additionalProperties: false }
  },
  {
    name: 'set_appearance', description: 'Configure Zhiyun panel theme, typography preset, toggle UI language, preview wallpapers, check/apply plugin updates, and apply or restore Antigravity main-window themes.', _meta: appOnly,
    inputSchema: { type: 'object', properties: {
      action: { type: 'string', enum: ['panel', 'font', 'language', 'preview', 'apply', 'restore', 'relaunch', 'check_update', 'update', 'restart_plugin', 'update_prefs'] },
      value: { type: 'string', enum: ['zh', 'en', 'auto', ...Object.keys(themes), ...Object.keys(fonts)] },
      background: { type: 'string', enum: ['preset', 'custom', 'none'] },
      opacity: { type: 'integer', minimum: 0, maximum: 100 },
      image: { type: 'string', maxLength: 2000000 },
      autoCheck: { type: 'boolean' },
      autoUpdate: { type: 'boolean' }
    }, required: ['action'], additionalProperties: false }
  }
]

function result(text, structuredContent) {
  return { content: [{ type: 'text', text }], structuredContent }
}

let writeQueue = Promise.resolve()
let relaunchInFlightUntil = 0
async function callTool(tool, args) {
  if (tool === 'set_appearance') {
    if (args.action === 'relaunch') {
      const now = Date.now()
      if (now < relaunchInFlightUntil) {
        return result('OK', { ...viewSettings(preferences()), relaunching: true })
      }
      const out = relaunchDesktop()
      relaunchInFlightUntil = now + 15_000
      return result('OK', { ...viewSettings(preferences()), ...out })
    }
    if (args.action === 'check_update') {
      await runUpdateCheck({ force: true, allowAutoUpdate: false })
      return result('OK', viewSettings(preferences()))
    }
    if (args.action === 'update') {
      const run = writeQueue.then(async () => {
        const updateResult = await runApplyUpdate({ automatic: false })
        return result('OK', { ...viewSettings(preferences()), updateResult })
      })
      writeQueue = run.catch(() => {})
      return run
    }
    if (args.action === 'restart_plugin') {
      if (isSupervised) {
        pendingRestart = {
          manual: true,
          fromVersion: manifest.version,
          toVersion: manifest.version,
          fromCommit: localCommit,
          toCommit: localCommit,
          updatedAt: Date.now(),
          restarted: true
        }
      }
      return result('OK', { ...viewSettings(preferences()), restartingPlugin: isSupervised })
    }
    const run = writeQueue.then(() => result('OK', configure(args)))
    writeQueue = run.catch(() => {})
    const out = await run
    if (args.action === 'update_prefs' && (args.autoUpdate === true || args.autoCheck === true)) {
      void runUpdateCheck({ force: false, allowAutoUpdate: args.autoUpdate === true })
    }
    return out
  }
  if (tool === 'open_usage') {
    const en = preferences().lang === 'en'
    const { input, cache, thinking, thinkingCount, response, count, provisional, partial, hasSource, cost, priced, estimated, stats, insights, subagents } = await usageAsync()
    const inputAll = input + cache
    const ratio = inputAll ? (100 * cache / inputAll).toFixed(2) + '%' : '—'
    const trio = [fmtTok(inputAll), thinkingCount ? fmtTok(thinking) : '—', fmtTok(response)].join(' / ')
    let text
    if (en) {
      text = hasSource
        ? `Today: ${count} calls, Input/Thinking/Output ${trio} (cache hit ${ratio}).`
        : 'No local Antigravity usage records found yet.'
      if (priced) text += ` Reference cost $${cost.toFixed(4)} (${priced}/${count} priced, ${estimated} estimated).`
      if (subagents?.sessions) {
        const subCost = subagents.cost != null ? `, $${subagents.cost.toFixed(4)}` + (subagents.costShare != null ? ` (${subagents.costShare.toFixed(1)}%)` : '') : ''
        text += ` Includes ${subagents.sessions} subagent(s) (${subagents.steps} steps${subCost}).`
      }
      if (stats.logged) text += ` ${stats.logged} logged calls invoked ${stats.tools} tools (${stats.mcp} MCP) across ${stats.files} files.`
      if (insights?.cacheBreaks) text += ` Detected ${insights.cacheBreaks} cache breakpoint(s) (${fmtTok(insights.cacheBreakUncached)} uncached).`
      if (stats.errors) text += ` ${stats.errors} tool error(s) across ${insights.errorSteps} step(s).`
      if (provisional) text += ` ${provisional} entries use ledger timestamps.`
      if (partial) text += ' Some records were temporarily unreadable.'
    } else {
      text = hasSource
        ? '今日 ' + count + ' 次调用，输入/思考/输出 ' + trio + '（缓存命中率 ' + ratio + '）。'
        : '尚未发现本机的 Antigravity 用量记录。'
      if (priced) text += '参考费用 $' + cost.toFixed(4) + '，已计价 ' + priced + '/' + count + ' 次，其中估算 ' + estimated + ' 次。'
      if (subagents?.sessions) {
        const subCost = subagents.cost != null ? '，参考费用 $' + subagents.cost.toFixed(4) + (subagents.costShare != null ? '（占 ' + subagents.costShare.toFixed(1) + '%）' : '') : ''
        text += '其中含 ' + subagents.sessions + ' 个子智能体（' + subagents.steps + ' 步' + subCost + '）。'
      }
      if (stats.logged) text += stats.logged + ' 次有日志的调用共使用工具 ' + stats.tools + ' 次，含 MCP ' + stats.mcp + ' 次，涉及 ' + stats.files + ' 个文件。'
      if (insights?.cacheBreaks) text += '检测到 ' + insights.cacheBreaks + ' 处缓存断点（未缓存 ' + fmtTok(insights.cacheBreakUncached) + '）。'
      if (stats.errors) text += '共 ' + stats.errors + ' 次工具失败（分布在 ' + insights.errorSteps + ' 步）。'
      if (provisional) text += provisional + ' 条按账本写入时间统计。'
      if (partial) text += '部分数据暂时无法读取。'
    }
    return result(text, { input: inputAll, uncachedInput: input, cacheRead: cache,
      thinking: thinkingCount ? thinking : null, output: response, count, provisional, partial, hasSource,
      referenceUSD: priced ? cost : null, priced, estimated, stats, insights, subagents })
  }
  if (tool === 'read_usage') {
    const { days = 1, page = 0, model = '', session = '', expand } = args
    if (![1, 7, 30].includes(days) || !Number.isSafeInteger(page) || page < 0 ||
        ![model, session].every(value => typeof value === 'string') ||
        (expand !== undefined && (!Array.isArray(expand) || expand.length > 64 || !expand.every(v => typeof v === 'string' && v.length <= 32))) ||
        Object.entries(filters).some(([key, values]) => key in args && !values.includes(args[key]))) {
      throw new Error('Invalid query')
    }
    return result('OK', { ...(await usageAsync(args)), settings: viewSettings(preferences()) })
  }
  throw new Error('Unknown tool')
}

function html() {
  return readFileSync(new URL('dashboard.html', import.meta.url), 'utf8')
    .replace(new RegExp('assets/(' + Object.keys(themes).join('|') + ')\\.webp', 'g'), (_, theme) => wallpaper({ theme }))
}

function secretEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const left = Buffer.from(a, 'utf8')
  const right = Buffer.from(b, 'utf8')
  return left.length === right.length && timingSafeEqual(left, right)
}

// Optional loopback-only read-only telemetry bridge for Antigravity Remote SSH.
// Disabled unless explicitly configured in preferences.json (0o600).
function startBridge(config, lookup = conversationUsage, onError, quotaLookup = force => quotaUsage('', { force })) {
  const endpoint = normalizeEndpoint(config)
  if (!endpoint && !(config && config.port === 0 && isBridgeToken(config.token))) return null
  const port = config.port
  const token = config.token
  const server = createServer(async (req, res) => {
    const send = (code, body) => {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      })
      res.end(body == null ? '' : JSON.stringify(body))
    }
    try {
      const host = req.headers.host || ''
      if (req.headers.origin || !/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host)) return send(403)
      if (req.method !== 'GET') return send(405)
      const auth = req.headers.authorization || ''
      if (!auth.startsWith('Bearer ') || !secretEqual(auth.slice(7), token)) return send(401)
      const url = URL.parse(req.url || '/', 'http://127.0.0.1')
      if (!url) return send(400)
      if (url.pathname === '/health') return send(200, { ok: true })
      if (url.pathname === '/quota') {
        const force = url.searchParams.get('force') === '1'
        const q = await quotaLookup(force)
        if (!q) return send(404)
        return send(200, q)
      }
      const match = url.pathname.match(/^\/conversation\/([^/]+)$/)
      if (!match) return send(404)
      const session = match[1]
      if (!/^[a-f0-9-]{36}$/i.test(session)) return send(400)
      const rawPage = Number(url.searchParams.get('page') ?? 0)
      const page = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0
      const live = await lookup(session)
      if (!live) return send(404)
      return send(200, pageLiveUsage(live, page))
    } catch {
      return send(500)
    }
  })
  server.on('error', () => {
    try { server.close() } catch {}
    onError?.()
  })
  server.listen(port, '127.0.0.1').unref()
  return server
}

function initBridge(port = DEFAULT_BRIDGE_PORT, paths = defaultPaths) {
  if (!isBridgePort(port)) throw new Error('Invalid port (1024-65535)')
  const prefs = preferences(paths)
  const token = prefs.bridge?.token || randomBytes(32).toString('hex')
  prefs.bridge = { port, token }
  mkdirSync(paths.dataDir, { recursive: true })
  writeJson(paths.prefsPath, prefs)
  return prefs.bridge
}

function addRemote(port, token, paths = defaultPaths) {
  if (!isBridgePort(port) || !isBridgeToken(token)) throw new Error('Invalid remote bridge port or token')
  const prefs = preferences(paths)
  const rest = (prefs.remotes || []).filter(entry => entry.port !== port)
  prefs.remotes = [...rest, { port, token }].slice(-16)
  mkdirSync(paths.dataDir, { recursive: true })
  writeJson(paths.prefsPath, prefs)
  return prefs.remotes
}

function disableBridge(paths = defaultPaths) {
  const prefs = preferences(paths)
  delete prefs.bridge
  delete prefs.remotes
  mkdirSync(paths.dataDir, { recursive: true })
  writeJson(paths.prefsPath, prefs)
  return prefs
}

let bridgeConfigured = false
function syncBridge(prefs) {
  const next = prefs.bridge
  bridgeConfigured = !!next
  if (bridgeServer && (!next || bridgeServer.zhiyunPort !== next.port || bridgeServer.zhiyunToken !== next.token)) {
    bridgeServer.close()
    bridgeServer = null
  }
  if (next && !bridgeServer) {
    const srv = startBridge(next, conversationUsage, () => {
      if (bridgeServer === srv) bridgeServer = null
    })
    if (srv) {
      srv.zhiyunPort = next.port
      srv.zhiyunToken = next.token
      bridgeServer = srv
    }
  }
}

let lastPrefsStamp = ''
const prefsStamp = () => {
  const st = statSync(defaultPaths.prefsPath, { throwIfNoEntry: false })
  return st ? st.mtimeMs + ':' + st.size : ''
}
function watchPrefsTick() {
  const stamp = prefsStamp()
  if (stamp === lastPrefsStamp) {
    if (bridgeConfigured && !bridgeServer) syncBridge(preferences())
    return
  }
  lastPrefsStamp = stamp
  const prefs = preferences()
  syncBridge(prefs)
  desktop?.set({ lang: prefs.lang, css: windowTheme(prefs), remotes: prefs.remotes || [] })
}

async function dispatch(method, params) {
  switch (method) {
    case 'initialize': {
      const prefs = preferences()
      lastPrefsStamp = prefsStamp()
      syncBridge(prefs)
      desktop ??= desktopAppearance(
        { lang: prefs.lang, css: windowTheme(prefs), remotes: prefs.remotes || [] },
        { onTick: watchPrefsTick }
      )
      if (!localCommit) void readLocalGitHead().then(h => { if (h) localCommit = h })
      scheduleAutoUpdateChecks()
      return {
        protocolVersion: params.protocolVersion,
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: manifest.name, version: manifest.version }
      }
    }
    case 'ping': return {}
    case 'tools/list': return { tools }
    case 'tools/call':
      try {
        return await callTool(params.name, params.arguments || {})
      } catch {
        const msg = preferences().lang === 'en'
          ? 'Operation failed. Check local data directory or configuration file and try again.'
          : '操作失败，请检查本机数据目录或配置文件后重试。'
        return { isError: true, content: [{ type: 'text', text: msg }] }
      }
    case 'resources/list': return { resources: [resource] }
    case 'resources/templates/list': return { resourceTemplates: [] }
    case 'resources/read':
      if (params.uri !== resource.uri) throw { code: -32002, message: 'Resource not found' }
      return { contents: [{ ...resource, text: html(), _meta: { ui: { prefersBorder: false } } }] }
    default: throw { code: -32601, message: 'Method not found' }
  }
}

function createSupervisor({
  stdin = process.stdin,
  stdout = process.stdout,
  scriptPath = fileURLToPath(import.meta.url),
  execPath = process.execPath,
  env = process.env,
  spawnFn = spawn,
  exitFn = code => process.exit(code)
} = {}) {
  let gen = 0
  let worker = null
  let initParams = null
  let sawInitialized = false
  let restarting = false
  let handshaking = false
  let hostClosed = false
  let expectedReinitId = ''
  const pendingQueue = []
  let crashTimes = []
  let restartChain = Promise.resolve()

  function writeHost(line) {
    if (!hostClosed) stdout.write(line + '\n')
  }

  function flushQueue() {
    if (!worker || !worker.stdin || worker.stdin.destroyed || restarting || handshaking) return
    while (pendingQueue.length) {
      worker.stdin.write(pendingQueue.shift() + '\n')
    }
  }

  function stopChild(child, timeoutMs = 2500) {
    if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
    return new Promise(resolve => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(t1)
        clearTimeout(t2)
        resolve()
      }
      child.once('exit', finish)
      try { child.stdin?.end() } catch {}
      const t1 = setTimeout(() => { try { child.kill('SIGTERM') } catch {} }, timeoutMs)
      const t2 = setTimeout(() => { try { child.kill('SIGKILL') } catch {}; finish() }, timeoutMs + 800)
      t1.unref?.()
      t2.unref?.()
    })
  }

  function spawnWorker(hotMeta = null) {
    gen++
    const workerEnv = {
      ...env,
      ZHIYUN_WORKER: '1',
      ZHIYUN_SUPERVISED: '1',
      ZHIYUN_GEN: String(gen)
    }
    if (hotMeta) {
      workerEnv.ZHIYUN_HOT_UPDATED = JSON.stringify(hotMeta)
      if (hotMeta.toCommit) workerEnv.ZHIYUN_LAST_UPDATE_TO = String(hotMeta.toCommit)
    } else {
      delete workerEnv.ZHIYUN_HOT_UPDATED
    }

    const child = spawnFn(execPath, [scriptPath], {
      stdio: ['pipe', 'pipe', 'inherit'],
      windowsHide: true,
      env: workerEnv
    })
    worker = child
    const out = createInterface({ input: child.stdout, crlfDelay: Infinity })
    out.on('line', line => {
      if (worker !== child) return
      if (line.startsWith(SUPERVISOR_CTL_PREFIX)) {
        let ctl = null
        try { ctl = JSON.parse(line) } catch {}
        if (ctl?.__zhiyun_ctl === 'restart') {
          restartChain = restartChain.then(() => performRestart(child, ctl.meta || null))
        }
        return
      }
      if (handshaking && expectedReinitId) {
        let msg = null
        try { msg = JSON.parse(line) } catch {}
        if (msg && msg.id === expectedReinitId) {
          handshaking = false
          expectedReinitId = ''
          if (sawInitialized && child.stdin && !child.stdin.destroyed) {
            child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')
          }
          writeHost(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' }))
          writeHost(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/resources/updated', params: { uri: resource.uri } }))
          flushQueue()
          return
        }
      }
      writeHost(line)
    })

    child.on('exit', code => {
      if (worker !== child) return
      worker = null
      if (hostClosed || restarting) return
      const now = Date.now()
      crashTimes = crashTimes.filter(t => now - t < 30_000)
      if (crashTimes.length < 2) {
        crashTimes.push(now)
        restarting = true
        const next = spawnWorker(null)
        if (initParams) {
          handshaking = true
          expectedReinitId = '__zhiyun_reinit_' + gen
          restarting = false
          next.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: expectedReinitId, method: 'initialize', params: initParams }) + '\n')
        } else {
          restarting = false
          flushQueue()
        }
      } else {
        exitFn(code ?? 1)
      }
    })
    return child
  }

  async function performRestart(oldChild, meta) {
    if (hostClosed) return
    restarting = true
    handshaking = false
    await stopChild(oldChild, 2500)
    if (hostClosed) return
    const next = spawnWorker(meta)
    if (initParams) {
      handshaking = true
      expectedReinitId = '__zhiyun_reinit_' + gen
      restarting = false
      next.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: expectedReinitId, method: 'initialize', params: initParams }) + '\n')
    } else {
      restarting = false
      flushQueue()
    }
  }

  spawnWorker(null)

  const hostIn = createInterface({ input: stdin, crlfDelay: Infinity })
  hostIn.on('line', line => {
    try {
      const msg = JSON.parse(line)
      if (msg?.method === 'initialize') initParams = msg.params || {}
      else if (msg?.method === 'notifications/initialized') sawInitialized = true
    } catch {}
    if (restarting || handshaking || !worker || !worker.stdin || worker.stdin.destroyed) {
      pendingQueue.push(line)
    } else {
      worker.stdin.write(line + '\n')
    }
  })

  async function shutdown() {
    if (hostClosed) return
    hostClosed = true
    const current = worker
    await stopChild(current, 1500)
    exitFn(0)
  }

  hostIn.on('close', () => { void shutdown() })
  return { shutdown, get gen() { return gen } }
}

export { themes, accents, fonts, windowTheme, preferences, configure, html, startBridge, initBridge, addRemote, disableBridge, findAntigravityApp, relaunchDesktop, installMacLauncher, createSupervisor }

async function runCli(args) {
  const cmd = args[0]
  if (cmd === '--diagnose') {
    const [usageDiag, desktopDiag] = await Promise.all([diagnoseUsage(), diagnoseDesktop()])
    console.log(JSON.stringify({ ...usageDiag, desktop: desktopDiag }, null, 2))
    return true
  }
  if (cmd === '--check-update') {
    console.log(JSON.stringify(await checkForUpdate({ currentVersion: manifest.version }), null, 2))
    return true
  }
  if (cmd === '--update') {
    console.log(JSON.stringify(await applyUpdate({ currentVersion: manifest.version }), null, 2))
    return true
  }
  if (cmd === '--bridge-init') {
    const port = args[1] ? Number(args[1]) : DEFAULT_BRIDGE_PORT
    const { port: p, token } = initBridge(port)
    console.log(JSON.stringify({
      status: 'remote_bridge_enabled',
      port: p,
      token,
      localCommand: `node ~/.gemini/config/plugins/agy-tools/server.mjs --bridge-add ${p} ${token}`,
      sshForward: `LocalForward 127.0.0.1:${p} 127.0.0.1:${p}`,
      sshTunnelCommand: `ssh -fNT -L 127.0.0.1:${p}:127.0.0.1:${p} <your-ssh-host>`
    }, null, 2))
    return true
  }
  if (cmd === '--bridge-add') {
    const port = Number(args[1])
    const token = args[2]
    const remotes = addRemote(port, token)
    console.log(JSON.stringify({ status: 'local_remote_added', remotes: remotes.map(r => r.port) }, null, 2))
    return true
  }
  if (cmd === '--bridge-off') {
    disableBridge()
    console.log(JSON.stringify({ status: 'bridge_disabled' }, null, 2))
    return true
  }
  if (cmd === '--relaunch') {
    console.log(JSON.stringify(relaunchDesktop(), null, 2))
    return true
  }
  if (cmd === '--install-launcher') {
    const bundleName = args.includes('--en') ? 'Antigravity (Zhiyun).app' : 'Antigravity (知韫).app'
    console.log(JSON.stringify(installMacLauncher({ bundleName }), null, 2))
    return true
  }
  return false
}

async function main() {
  if (await runCli(process.argv.slice(2))) return
  if (process.env.ZHIYUN_WORKER !== '1') {
    const supervisor = createSupervisor()
    process.on('SIGTERM', () => { void supervisor.shutdown() })
    process.on('SIGINT', () => { void supervisor.shutdown() })
    return
  }
  const inflight = new Set()
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
  for await (const line of input) {
    const task = (async () => {
      const reply = { jsonrpc: '2.0', id: null }
      try {
        const request = JSON.parse(line)
        if (request.id == null || !request.method) return
        reply.id = request.id
        reply.result = await dispatch(request.method, request.params)
      } catch (error) {
        reply.error = Number.isInteger(error.code) ? error : { code: -32603, message: 'Could not process request' }
      }
      process.stdout.write(JSON.stringify(reply) + '\n')
      if (pendingRestart) {
        const meta = pendingRestart
        pendingRestart = null
        emitRestartSignal(meta)
      }
    })()
    inflight.add(task)
    task.finally(() => inflight.delete(task))
  }
  await Promise.allSettled(inflight)
  clearTimeout(updateStartupTimer)
  clearInterval(updateIntervalTimer)
  bridgeServer?.close()
  desktop?.close()
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  await main()
}
