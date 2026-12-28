// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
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
const desktopDataDir = join(gemini, 'antigravity', 'plugin_data', 'agy-tools')
const dataDir = process.env.PLUGIN_DATA || desktopDataDir
const defaultPaths = {
  configPath: join(gemini, 'config', 'config.json'),
  dataDir,
  prefsPath: join(dataDir, 'preferences.json'),
  customPath: join(dataDir, 'wallpaper.webp'),
  desktopLockPath: join(desktopDataDir, 'desktop-cdp.lock')
}
const NON_DESKTOP_DATA_RE = /(?:^|[\\/])antigravity-(?:cli|ide)(?:[\\/]|$)/i

function shouldAttachDesktop({ env = process.env, dataDir: dir = env?.PLUGIN_DATA || '' } = {}) {
  if (env?.ZHIYUN_NO_DESKTOP === '1' || env?.ANTIGRAVITY_AGENT === '1') return false
  return !NON_DESKTOP_DATA_RE.test(String(dir || ''))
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
const DEFAULT_MATERIAL = 'paper'
const materials = { paper: true, glass: true }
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
  ruyao:    { background: '#eef3f0', foregroundOverride: '#1c2d2c', primary: '#2e6059', primaryForegroundOverride: '#f7fcfa', codeForegroundOverride: '#27524c' },
  sunbeam:  { background: '#f6f3eb', foregroundOverride: '#2a261f', primary: '#8f4a30', primaryForegroundOverride: '#fffaf3', codeForegroundOverride: '#733c27' },
  inkwash:  { background: '#f3f5f7', foregroundOverride: '#1f2a35', primary: '#395672', primaryForegroundOverride: '#fafdff', codeForegroundOverride: '#2e4760' },
  tenmoku:  { background: '#171b1e', foregroundOverride: '#e6e7e3', primary: '#86bcc2', primaryForegroundOverride: '#102226', codeForegroundOverride: '#a4d0cf' },
  kintsugi: { background: '#1b1917', foregroundOverride: '#ebe5da', primary: '#d4ad6a', primaryForegroundOverride: '#21190f', codeForegroundOverride: '#e3c999' },
  dusk:     { background: '#1e1b26', foregroundOverride: '#ece5e8', primary: '#d8a6ae', primaryForegroundOverride: '#281820', codeForegroundOverride: '#e4c2c8' },
  qingming: { background: '#f4efe2', foregroundOverride: '#262119', primary: '#355f4e', primaryForegroundOverride: '#f8fcf9', codeForegroundOverride: '#2c5041' }
}
const accents = {
  ruyao: {
    dark: false, gold: '#825e2c', celadon: '#7ca69c', surface: '#fafcf9', sidebar: '#e3ebe6',
    spec: 'rgba(255,255,255,.88)', glow: 'rgba(28,45,44,.11)',
    seal: ['#2d7a73', '#1d5d58', '#113f3c', '#f5fcfa', '#092321'],
    composer: 'linear-gradient(90deg, transparent 4%, #7ca69c77 24%, #d3e7e1ee 50%, #9a7a4a66 76%, transparent 96%) center top / 90% 1px no-repeat, linear-gradient(90deg, transparent 8%, #a8cac0bb 30%, #8fb8accc 50%, #a8cac0bb 70%, transparent 92%) bottom / 100% 2px no-repeat, linear-gradient(176deg, #fdfefd 4%, #f2f8f5 84%, #e5f0eb)',
    glass: {
      orb1: 'rgba(104,196,182,.56)', orb2: 'rgba(222,184,114,.42)', orb3: 'rgba(138,212,216,.48)',
      caustic: 'rgba(255,255,255,.38)', rimA: 'rgba(255,255,255,.96)', rimB: 'rgba(137,196,186,.62)', rimC: 'rgba(201,166,107,.44)'
    },
    position: 'calc(80% + var(--zy-offset) * .7) 52%', homeLight: '60% 88% at 78% 52%', chatLight: '42% 84% at 88% 52%', textVeil: 44
  },
  sunbeam: {
    dark: false, gold: '#865c26', celadon: '#7e886f', surface: '#fffdf8', sidebar: '#ece7dc',
    spec: 'rgba(255,252,244,.92)', glow: 'rgba(42,38,31,.11)',
    seal: ['#b46144', '#8f4a30', '#6d3621', '#fffaf3', '#442014'],
    composer: 'linear-gradient(90deg, transparent 4%, #c99a5b77 22%, #e6c68ccc 50%, #b4614466 78%, transparent 96%) center top / 88% 1px no-repeat, linear-gradient(90deg, transparent 10%, #d4be9877 50%, transparent 90%) bottom / 100% 1.5px no-repeat, linear-gradient(176deg, #fffefb 5%, #fbf7ee 85%, #f0e8d8)',
    glass: {
      orb1: 'rgba(234,180,104,.54)', orb2: 'rgba(218,136,102,.40)', orb3: 'rgba(164,190,140,.44)',
      caustic: 'rgba(255,252,242,.40)', rimA: 'rgba(255,253,247,.96)', rimB: 'rgba(222,178,122,.60)', rimC: 'rgba(200,126,96,.42)'
    },
    position: 'calc(82% + var(--zy-offset) * .8) 54%', homeLight: '60% 88% at 76% 54%', chatLight: '42% 84% at 86% 54%', textVeil: 50
  },
  inkwash: {
    dark: false, gold: '#8c5042', celadon: '#809db8', surface: '#fcfdfe', sidebar: '#e7ecf0',
    spec: 'rgba(255,255,255,.90)', glow: 'rgba(31,42,53,.11)',
    seal: ['#486e96', '#335275', '#213954', '#f6faff', '#101e2e'],
    composer: 'linear-gradient(90deg, transparent 4%, #39567262 22%, #9ebad4bb 50%, #8c504258 78%, transparent 96%) center top / 88% 1px no-repeat, linear-gradient(90deg, transparent 10%, #a5bacd66 50%, transparent 90%) bottom / 100% 1.5px no-repeat, linear-gradient(176deg, #fdfeff 5%, #f5f8fa 85%, #e8eef3)',
    glass: {
      orb1: 'rgba(120,166,208,.54)', orb2: 'rgba(170,198,226,.48)', orb3: 'rgba(202,142,126,.36)',
      caustic: 'rgba(255,255,255,.38)', rimA: 'rgba(255,255,255,.96)', rimB: 'rgba(144,179,212,.60)', rimC: 'rgba(196,141,126,.40)'
    },
    position: 'calc(78% + var(--zy-offset) * .6) 64%', homeLight: '66% 90% at 78% 62%', chatLight: '48% 84% at 88% 62%', textVeil: 46
  },
  tenmoku: {
    dark: true, gold: '#cfa972', celadon: '#579299', surface: '#1f2529', sidebar: '#111518',
    spec: 'rgba(190,232,238,.16)', glow: 'rgba(2,6,11,.44)',
    seal: ['#4a8a9a', '#316676', '#1d4452', '#f0fbfd', '#0b1e26'],
    lineBase: '#dcebf2', veil: ['#111518', '#15191c', '#171b1e', '#0f1215'],
    composer: 'linear-gradient(90deg, transparent 4%, #3a758a88 22%, #8ec7cdcc 50%, #cfa972aa 78%, transparent 96%) center top / 90% 1px no-repeat, linear-gradient(180deg, #252d32 0%, #1d2327 100%)',
    glass: {
      orb1: 'rgba(66,178,194,.42)', orb2: 'rgba(54,116,188,.36)', orb3: 'rgba(212,172,110,.28)',
      caustic: 'rgba(186,236,242,.11)', rimA: 'rgba(216,248,252,.52)', rimB: 'rgba(122,202,210,.38)', rimC: 'rgba(214,174,112,.32)'
    },
    position: 'calc(78% + var(--zy-offset) * .7) 56%', homeLight: '62% 88% at 76% 56%', chatLight: '44% 84% at 86% 56%', textVeil: 54
  },
  kintsugi: {
    dark: true, gold: '#e2c388', celadon: '#88a691', surface: '#25221e', sidebar: '#141311',
    spec: 'rgba(246,220,166,.18)', glow: 'rgba(4,3,2,.46)',
    seal: ['#c49852', '#9b7336', '#6e4e21', '#fffaf0', '#38240c'],
    lineBase: '#f3e7d2', veil: ['#141311', '#181614', '#1b1917', '#11100e'],
    composer: 'linear-gradient(90deg, transparent 4%, #9b733688 20%, #ecd092e6 50%, #c9a05d99 80%, transparent 96%) center top / 92% 1px no-repeat, linear-gradient(180deg, #2c2822 0%, #22201c 100%)',
    glass: {
      orb1: 'rgba(224,182,102,.40)', orb2: 'rgba(172,116,50,.32)', orb3: 'rgba(122,168,142,.26)',
      caustic: 'rgba(250,226,176,.11)', rimA: 'rgba(255,240,200,.54)', rimB: 'rgba(222,180,108,.38)', rimC: 'rgba(148,186,162,.28)'
    },
    position: 'calc(88% + var(--zy-offset) * .6) 48%', homeLight: '60% 88% at 82% 48%', chatLight: '42% 84% at 88% 48%', textVeil: 54
  },
  dusk: {
    dark: true, gold: '#ddb98a', celadon: '#7da3b0', surface: '#272333', sidebar: '#16141f',
    spec: 'rgba(244,210,222,.16)', glow: 'rgba(6,4,13,.44)',
    seal: ['#a66f84', '#815165', '#5a3547', '#fdf5f8', '#2d1722'],
    lineBase: '#ede0f6', veil: ['#16141f', '#1b1823', '#1e1b26', '#14121b'],
    composer: 'linear-gradient(90deg, transparent 4%, #7da3b080 22%, #e4b6becc 50%, #ddb98a99 78%, transparent 96%) center top / 90% 1px no-repeat, linear-gradient(180deg, #2f2a3d 0%, #252130 100%)',
    glass: {
      orb1: 'rgba(218,146,168,.40)', orb2: 'rgba(130,106,192,.36)', orb3: 'rgba(226,188,140,.28)',
      caustic: 'rgba(248,218,232,.11)', rimA: 'rgba(254,228,240,.52)', rimB: 'rgba(220,170,178,.38)', rimC: 'rgba(226,188,140,.30)'
    },
    position: 'calc(82% + var(--zy-offset) * .7) 56%', homeLight: '62% 88% at 80% 56%', chatLight: '44% 84% at 88% 56%', textVeil: 50
  },
  qingming: {
    dark: false, dynamic: true, gold: '#845822', celadon: '#7c9b7e', surface: '#fdfbf4', sidebar: '#e8e1cf',
    spec: 'rgba(255,253,245,.92)', glow: 'rgba(38,33,25,.11)',
    seal: ['#b84333', '#963125', '#6e2118', '#fffaf3', '#42120c'],
    composer: 'linear-gradient(90deg, transparent 4%, #7c9b7e77 20%, #cfa462aa 50%, #96312566 80%, transparent 96%) center top / 90% 1px no-repeat, linear-gradient(90deg, transparent 10%, #d4c39b66 50%, transparent 90%) bottom / 100% 1.5px no-repeat, linear-gradient(176deg, #fefcf6 5%, #f9f4e7 85%, #eee5cf)',
    glass: {
      orb1: 'rgba(136,184,152,.50)', orb2: 'rgba(226,186,118,.48)', orb3: 'rgba(202,134,112,.34)',
      caustic: 'rgba(255,250,238,.42)', rimA: 'rgba(255,252,244,.96)', rimB: 'rgba(156,196,166,.58)', rimC: 'rgba(214,172,108,.50)'
    },
    position: 'calc(76% + var(--zy-offset) * .6) 100%', homeLight: '78% 72% at 62% 76%', chatLight: '54% 72% at 82% 76%', textVeil: 48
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
    `<rect x="7" y="7" width="114" height="114" rx="12" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.2"/>` +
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
const svgDataUrl = svg => 'data:image/svg+xml,' + encodeURIComponent(svg)
// Hand-crafted Northern Song ink-and-silk ambient layers for the living Qingming handscroll theme.
const qmMistUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 180" width="640" height="180">` +
  `<defs>` +
  `<radialGradient id="m1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f4efe2" stop-opacity=".72"/><stop offset="56%" stop-color="#f4efe2" stop-opacity=".28"/><stop offset="100%" stop-color="#f4efe2" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="m2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#faf6eb" stop-opacity=".56"/><stop offset="60%" stop-color="#f4efe2" stop-opacity=".18"/><stop offset="100%" stop-color="#f4efe2" stop-opacity="0"/></radialGradient>` +
  `</defs>` +
  `<ellipse cx="0" cy="86" rx="190" ry="52" fill="url(#m1)"/>` +
  `<ellipse cx="640" cy="86" rx="190" ry="52" fill="url(#m1)"/>` +
  `<ellipse cx="215" cy="112" rx="175" ry="44" fill="url(#m2)"/>` +
  `<ellipse cx="430" cy="70" rx="195" ry="48" fill="url(#m1)"/>` +
  `<ellipse cx="320" cy="134" rx="150" ry="34" fill="url(#m2)"/>` +
  `</svg>`
)
const qmBoatUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 64" width="160" height="64">` +
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M18 46 Q52 44 86 46 T146 45" stroke="#8a7452" stroke-opacity=".26" stroke-width="1.2"/>` +
  `<path d="M98 51 Q124 49 154 51" stroke="#8a7452" stroke-opacity=".20" stroke-width="1"/>` +
  `<path d="M26 39 C40 44 106 44 128 36 C122 39 116 42 104 43 L44 43 C34 42 29 41 26 39 Z" fill="#8b6b42" fill-opacity=".46" stroke="#4c3b28" stroke-opacity=".62" stroke-width="1.25"/>` +
  `<path d="M20 35 C27 39 40 41 64 41 L108 40 C122 39 131 35 137 30 C131 37 121 43 106 44 L44 44 C31 44 23 40 20 35 Z" fill="#6f5538" fill-opacity=".38" stroke="#443424" stroke-opacity=".66" stroke-width="1.3"/>` +
  `<path d="M46 39 C48 25 60 22 76 22 C92 22 100 25 102 39 Z" fill="#a88a5b" fill-opacity=".42" stroke="#4e3d2b" stroke-opacity=".62" stroke-width="1.2"/>` +
  `<path d="M58 23 C59 29 59 34 59 39 M74 22 C74 29 74 34 74 39 M90 23 C90 29 90 34 90 39" stroke="#4e3d2b" stroke-opacity=".42" stroke-width=".95"/>` +
  `<path d="M62 22 L62 11 M62 13 L94 24" stroke="#5a4732" stroke-opacity=".48" stroke-width="1"/>` +
  `<circle cx="116" cy="29" r="2.2" fill="#463625" fill-opacity=".62"/>` +
  `<path d="M116 31 L115 39 M114 33 L127 45" stroke="#463625" stroke-opacity=".62" stroke-width="1.2"/>` +
  `</g></svg>`
)
const qmSkiffUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 44" width="112" height="44">` +
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M8 33 Q36 31 64 33 T104 32" stroke="#8a7452" stroke-opacity=".22" stroke-width="1"/>` +
  `<path d="M22 26 C32 30 78 30 92 24 C86 29 78 32 66 32 L36 32 C28 31 24 29 22 26 Z" fill="#7f6544" fill-opacity=".34" stroke="#5a4835" stroke-opacity=".50" stroke-width="1.1"/>` +
  `<path d="M40 28 C42 20 50 18 60 18 C70 18 75 20 76 28 Z" fill="#a88c5f" fill-opacity=".34" stroke="#5a4835" stroke-opacity=".48" stroke-width="1"/>` +
  `<circle cx="31" cy="21" r="1.7" fill="#5a4835" fill-opacity=".50"/>` +
  `<path d="M31 23 L32 28 M32 24 L21 33" stroke="#5a4835" stroke-opacity=".48" stroke-width="1"/>` +
  `</g></svg>`
)
const qmSwallowsUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 76" width="180" height="76">` +
  `<g fill="#4c4032" fill-opacity=".42">` +
  `<path d="M44 28 C37 22 28 21 21 24 C29 24 35 27 40 31 C45 27 52 24 61 23 C54 20 47 23 44 28 Z"/>` +
  `<path d="M41 30 L47 35 L43 32 L45 36 Z"/>` +
  `<path d="M118 46 C112 41 105 40 99 43 C106 43 111 45 115 48 C119 45 125 43 132 42 C126 39 121 42 118 46 Z" fill-opacity=".34"/>` +
  `<path d="M115 47 L120 51 L117 49 L118 52 Z" fill-opacity=".34"/>` +
  `</g></svg>`
)
const qmShimmerUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 160" width="520" height="160">` +
  `<g fill="none" stroke="#b9904c" stroke-linecap="round">` +
  `<path d="M22 126 Q56 123 90 126" stroke-opacity=".28" stroke-width="1.3"/>` +
  `<path d="M148 138 Q194 135 240 138" stroke-opacity=".22" stroke-width="1.1"/>` +
  `<path d="M294 122 Q332 119 370 122" stroke-opacity=".26" stroke-width="1.2"/>` +
  `<path d="M416 144 Q456 141 496 144" stroke-opacity=".20" stroke-width="1.1"/>` +
  `<path d="M84 148 Q112 146 140 148" stroke-opacity=".18" stroke-width="1"/>` +
  `</g>` +
  `<g fill="#d2b478">` +
  `<ellipse cx="68" cy="34" rx="2.4" ry="1.1" transform="rotate(-18 68 34)" fill-opacity=".34"/>` +
  `<ellipse cx="212" cy="58" rx="2.1" ry="1" transform="rotate(14 212 58)" fill-opacity=".28"/>` +
  `<ellipse cx="356" cy="24" rx="2.6" ry="1.1" transform="rotate(-24 356 24)" fill-opacity=".32"/>` +
  `<ellipse cx="462" cy="68" rx="1.9" ry=".9" transform="rotate(20 462 68)" fill-opacity=".26"/>` +
  `<ellipse cx="144" cy="88" rx="2.2" ry="1" transform="rotate(-12 144 88)" fill-opacity=".24"/>` +
  `</g></svg>`
)

const qmSealUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96" width="64" height="96">` +
  `<rect x="14" y="10" width="36" height="58" rx="6" fill="#9c2e22" fill-opacity=".11" stroke="#9c2e22" stroke-opacity=".24" stroke-width="1.4"/>` +
  `<rect x="17.5" y="13.5" width="29" height="51" rx="3.5" fill="none" stroke="#9c2e22" stroke-opacity=".16" stroke-width=".8"/>` +
  `<path d="M25 22 H39 M32 22 V36 M24 30 H40 M25 43 H39 V55 H25 Z M26 49 H38" fill="none" stroke="#9c2e22" stroke-opacity=".26" stroke-width="1.6" stroke-linecap="square"/>` +
  `<circle cx="32" cy="79" r="8" fill="#9c2e22" fill-opacity=".08" stroke="#9c2e22" stroke-opacity=".20" stroke-width="1.1"/>` +
  `<path d="M28.5 79 H35.5 M32 75.5 V82.5" stroke="#9c2e22" stroke-opacity=".22" stroke-width="1.1"/>` +
  `</svg>`
)

// Bespoke zero-JS Song atmospheric micro-scene SVGs for each static preset theme.
const ruCrackleUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420">` +
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M420 34 L348 92 L292 78 L236 134 L172 126 M348 92 L364 168 L304 224 L322 296 L262 356 M236 134 L254 206 L304 224 M364 168 L418 198 M322 296 L396 322" stroke="#5c8a82" stroke-opacity=".10" stroke-width=".8"/>` +
  `<path d="M292 78 L272 24 M254 206 L196 248 L224 318 M304 224 L276 268" stroke="#6c9a92" stroke-opacity=".07" stroke-width=".7"/>` +
  `<path d="M412 52 L348 92 L364 168 L304 224" stroke="#b89352" stroke-opacity=".14" stroke-width=".75"/>` +
  `</g></svg>`
)
const ruMistUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 220" width="640" height="220">` +
  `<defs><radialGradient id="rm" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#d4e6e0" stop-opacity=".44"/><stop offset="60%" stop-color="#eef3f0" stop-opacity=".16"/><stop offset="100%" stop-color="#eef3f0" stop-opacity="0"/></radialGradient></defs>` +
  `<ellipse cx="0" cy="110" rx="190" ry="62" fill="url(#rm)"/>` +
  `<ellipse cx="640" cy="110" rx="190" ry="62" fill="url(#rm)"/>` +
  `<ellipse cx="320" cy="84" rx="220" ry="56" fill="url(#rm)"/>` +
  `</svg>`
)
const sbMotesUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 360" width="460" height="360">` +
  `<g fill="#d4a04a">` +
  `<circle cx="72" cy="64" r="1.6" fill-opacity=".36"/><circle cx="154" cy="128" r="1.1" fill-opacity=".28"/>` +
  `<circle cx="242" cy="52" r="2.0" fill-opacity=".32"/><circle cx="316" cy="176" r="1.4" fill-opacity=".34"/>` +
  `<circle cx="118" cy="242" r="1.8" fill-opacity=".26"/><circle cx="384" cy="92" r="1.2" fill-opacity=".32"/>` +
  `<circle cx="268" cy="264" r="1.5" fill-opacity=".28"/><circle cx="410" cy="236" r="1.9" fill-opacity=".30"/>` +
  `<circle cx="196" cy="312" r="1.2" fill-opacity=".24"/><circle cx="342" cy="318" r="1.6" fill-opacity=".26"/>` +
  `</g></svg>`
)
const iwCloudUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 200" width="640" height="200">` +
  `<defs><radialGradient id="ic" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f3f5f7" stop-opacity=".76"/><stop offset="58%" stop-color="#dfe8f0" stop-opacity=".26"/><stop offset="100%" stop-color="#f3f5f7" stop-opacity="0"/></radialGradient></defs>` +
  `<ellipse cx="0" cy="100" rx="205" ry="52" fill="url(#ic)"/>` +
  `<ellipse cx="640" cy="100" rx="205" ry="52" fill="url(#ic)"/>` +
  `<ellipse cx="220" cy="72" rx="185" ry="44" fill="url(#ic)"/>` +
  `<ellipse cx="445" cy="124" rx="195" ry="48" fill="url(#ic)"/>` +
  `</svg>`
)
const iwBirdsUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 76" width="180" height="76">` +
  `<g fill="none" stroke="#395672" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M24 28 Q33 21 41 27 Q49 20 58 26" stroke-opacity=".36" stroke-width="1.35"/>` +
  `<path d="M84 44 Q91 39 98 43 Q105 38 112 42" stroke-opacity=".28" stroke-width="1.15"/>` +
  `<path d="M128 24 Q134 20 139 23 Q144 19 150 22" stroke-opacity=".22" stroke-width="1"/>` +
  `</g></svg>`
)
const tmHalosUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420">` +
  `<g fill="none" stroke-linecap="round">` +
  `<path d="M72 44 Q82 96 76 154 M248 28 Q260 88 252 146 M358 176 Q368 232 362 292 M152 246 Q160 302 154 358" stroke="#86bcc2" stroke-opacity=".09" stroke-width=".8"/>` +
  `<path d="M188 112 Q196 164 190 218 M312 68 Q318 116 314 164" stroke="#cfa972" stroke-opacity=".08" stroke-width=".7"/>` +
  `</g>` +
  `<g fill="#b8ecf0">` +
  `<circle cx="96" cy="112" r="1.15" fill-opacity=".36"/><circle cx="288" cy="84" r="1.35" fill-opacity=".30"/>` +
  `<circle cx="192" cy="242" r="1.05" fill-opacity=".32"/><circle cx="340" cy="296" r="1.2" fill-opacity=".28"/>` +
  `<circle cx="128" cy="348" r=".95" fill-opacity=".26"/><circle cx="252" cy="186" r="1.1" fill-opacity=".28"/>` +
  `</g>` +
  `<g fill="#e6c88e">` +
  `<circle cx="144" cy="76" r=".95" fill-opacity=".28"/><circle cx="316" cy="212" r="1.1" fill-opacity=".26"/>` +
  `<circle cx="218" cy="332" r=".9" fill-opacity=".24"/>` +
  `</g></svg>`
)
const ksDustUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420">` +
  `<g fill="#ebd092">` +
  `<circle cx="78" cy="72" r="1.5" fill-opacity=".44"/><circle cx="164" cy="138" r="1.1" fill-opacity=".34"/>` +
  `<circle cx="246" cy="58" r="1.8" fill-opacity=".42"/><circle cx="332" cy="166" r="1.3" fill-opacity=".38"/>` +
  `<circle cx="122" cy="248" r="1.6" fill-opacity=".36"/><circle cx="286" cy="274" r="1.2" fill-opacity=".40"/>` +
  `<circle cx="368" cy="316" r="1.7" fill-opacity=".34"/><circle cx="198" cy="356" r="1.1" fill-opacity=".30"/>` +
  `<ellipse cx="222" cy="196" rx="2.6" ry=".9" transform="rotate(-28 222 196)" fill-opacity=".38"/>` +
  `<ellipse cx="312" cy="108" rx="2.2" ry=".8" transform="rotate(22 312 108)" fill-opacity=".32"/>` +
  `</g></svg>`
)
const dkRippleUrl = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 180" width="520" height="180">` +
  `<g fill="none" stroke-linecap="round">` +
  `<path d="M24 128 Q64 124 104 128" stroke="#dfb0b8" stroke-opacity=".22" stroke-width="1.2"/>` +
  `<path d="M182 146 Q234 142 286 146" stroke="#ddb98a" stroke-opacity=".20" stroke-width="1.1"/>` +
  `<path d="M342 120 Q384 117 426 120" stroke="#9ec4cf" stroke-opacity=".18" stroke-width="1.1"/>` +
  `<path d="M438 154 Q474 151 508 154" stroke="#dfb0b8" stroke-opacity=".16" stroke-width="1"/>` +
  `</g>` +
  `<g fill="#f0d2c8">` +
  `<circle cx="96" cy="48" r="1.4" fill-opacity=".32"/><circle cx="268" cy="36" r="1.7" fill-opacity=".28"/>` +
  `<circle cx="412" cy="68" r="1.3" fill-opacity=".30"/><circle cx="188" cy="84" r="1.1" fill-opacity=".24"/>` +
  `</g></svg>`
)

function windowQingmingCss({ strength }) {
  const s = Math.max(0, Math.min(100, Number(strength) || 0))
  const homeAtmoOpacity = (s / 100 * 0.66).toFixed(3)
  const chatAtmoOpacity = (s / 100 * 0.38).toFixed(3)
  return `
    @property --zy-qm-mist  { syntax: '<length>';     inherits: false; initial-value: 0px; }
    @property --zy-qm-boat  { syntax: '<percentage>'; inherits: false; initial-value: 108%; }
    @property --zy-qm-bob   { syntax: '<percentage>'; inherits: false; initial-value: 92%; }
    @property --zy-qm-skiff { syntax: '<percentage>'; inherits: false; initial-value: -10%; }
    @property --zy-qm-bird  { syntax: '<percentage>'; inherits: false; initial-value: 106%; }
    @property --zy-qm-shim  { syntax: '<length>';     inherits: false; initial-value: 0px; }
    @keyframes zyQmScrollHome {
      from { background-position: center, 0vh 100%; }
      to   { background-position: center, -300vh 100%; }
    }
    @keyframes zyQmScrollChat {
      from { background-position: center, center, 0vh 100%; }
      to   { background-position: center, center, -300vh 100%; }
    }
    @keyframes zyQmMist {
      from { --zy-qm-mist: 0px; }
      to   { --zy-qm-mist: 640px; }
    }
    @keyframes zyQmBoat {
      from { --zy-qm-boat: 112%; }
      to   { --zy-qm-boat: -16%; }
    }
    @keyframes zyQmBob {
      from { --zy-qm-bob: 91.4%; }
      to   { --zy-qm-bob: 92.8%; }
    }
    @keyframes zyQmSkiff {
      from { --zy-qm-skiff: -14%; }
      to   { --zy-qm-skiff: 112%; }
    }
    @keyframes zyQmSwallow {
      from { --zy-qm-bird: 108%; }
      to   { --zy-qm-bird: -18%; }
    }
    @keyframes zyQmShimmer {
      from { --zy-qm-shim: 0px; }
      to   { --zy-qm-shim: -520px; }
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-scene: qingming;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      position: relative;
      isolation: isolate;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home {
      background-size: cover, 300vh 100vh;
      background-repeat: no-repeat, repeat-x;
      background-position: center, 0vh 100%;
      animation: zyQmScrollHome 128s linear infinite;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      background-size: cover, cover, 300vh 100vh;
      background-repeat: no-repeat, no-repeat, repeat-x;
      background-position: center, center, 0vh 100%;
      animation: zyQmScrollChat 172s linear infinite;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::after,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: -1;
      opacity: ${homeAtmoOpacity};
      background-image:
        linear-gradient(90deg, rgba(244,239,226,.34) 0%, transparent 4%, transparent 96%, rgba(244,239,226,.36) 100%),
        url("${qmSealUrl}"),
        url("${qmMistUrl}"),
        url("${qmBoatUrl}"),
        url("${qmSkiffUrl}"),
        url("${qmSwallowsUrl}"),
        url("${qmShimmerUrl}");
      background-repeat: no-repeat, no-repeat, repeat-x, no-repeat, no-repeat, no-repeat, repeat-x;
      background-size: 100% 100%, 44px 66px, 640px 180px, 148px 59px, 100px 39px, 152px 64px, 520px 160px;
      background-position:
        center,
        96% 12%,
        var(--zy-qm-mist) 50%,
        var(--zy-qm-boat) var(--zy-qm-bob),
        var(--zy-qm-skiff) 74%,
        var(--zy-qm-bird) 22%,
        var(--zy-qm-shim) 98%;
      -webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,.22) 0%, rgba(0,0,0,.48) 38%, rgba(0,0,0,1) 70%);
      mask-image: linear-gradient(90deg, rgba(0,0,0,.22) 0%, rgba(0,0,0,.48) 38%, rgba(0,0,0,1) 70%);
      animation:
        zyQmMist 47s linear infinite,
        zyQmBoat 61s linear infinite,
        zyQmBob 5.4s ease-in-out infinite alternate,
        zyQmSkiff 79s linear infinite,
        zyQmSwallow 43s linear infinite,
        zyQmShimmer 37s linear infinite;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
      opacity: ${chatAtmoOpacity};
      -webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,.08) 0%, rgba(0,0,0,.18) var(--zy-text-end), rgba(0,0,0,.92) min(100%, var(--zy-text-end) + 9%));
      mask-image: linear-gradient(90deg, rgba(0,0,0,.08) 0%, rgba(0,0,0,.18) var(--zy-text-end), rgba(0,0,0,.92) min(100%, var(--zy-text-end) + 9%));
    }
    @media (prefers-reduced-motion: reduce) {
      body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home,
      body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"],
      body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::after,
      body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
        animation: none !important;
      }
    }`
}

function windowSceneCss({ key, strength }) {
  const s = Math.max(0, Math.min(100, Number(strength) || 0))
  const homeOp = (s / 100 * 0.62).toFixed(3)
  const chatOp = (s / 100 * 0.34).toFixed(3)
  const specs = {
    ruyao: {
      images: `url("${ruCrackleUrl}"), url("${ruMistUrl}")`,
      repeat: 'no-repeat, repeat-x',
      size: '360px 360px, 640px 220px',
      pos: '100% 0%, var(--zy-sc-x) 48%',
      xTo: '640px', yTo: '0px',
      anim: 'zyScDriftX 59s linear infinite, zyScBreath 13s ease-in-out infinite alternate'
    },
    sunbeam: {
      images: `url("${sbMotesUrl}"), linear-gradient(128deg, transparent 34%, rgba(255,244,210,.22) 52%, transparent 72%)`,
      repeat: 'repeat, no-repeat',
      size: '460px 360px, 120% 120%',
      pos: 'var(--zy-sc-x) var(--zy-sc-y), 80% 40%',
      xTo: '-460px', yTo: '-360px',
      anim: 'zyScDriftX 53s linear infinite, zyScDriftY 67s linear infinite, zyScBreath 11s ease-in-out infinite alternate'
    },
    inkwash: {
      images: `url("${iwCloudUrl}"), url("${iwBirdsUrl}")`,
      repeat: 'repeat-x, no-repeat',
      size: '640px 200px, 168px 70px',
      pos: 'var(--zy-sc-x) 58%, var(--zy-sc-p) 22%',
      xTo: '640px', yTo: '0px',
      anim: 'zyScDriftX 61s linear infinite, zyScGlide 47s linear infinite'
    },
    tenmoku: {
      images: `url("${tmHalosUrl}"), linear-gradient(132deg, transparent 38%, rgba(120,210,224,.09) 54%, rgba(212,172,110,.07) 64%, transparent 78%)`,
      repeat: 'repeat, no-repeat',
      size: '420px 420px, 120% 120%',
      pos: 'var(--zy-sc-x) var(--zy-sc-y), 78% 50%',
      xTo: '-420px', yTo: '-420px',
      anim: 'zyScDriftX 71s linear infinite, zyScDriftY 83s linear infinite, zyScBreath 9s ease-in-out infinite alternate'
    },
    kintsugi: {
      images: `url("${ksDustUrl}"), linear-gradient(124deg, transparent 40%, rgba(240,208,136,.10) 54%, transparent 70%)`,
      repeat: 'repeat, no-repeat',
      size: '420px 420px, 120% 120%',
      pos: 'var(--zy-sc-x) var(--zy-sc-y), 76% 48%',
      xTo: '-420px', yTo: '-420px',
      anim: 'zyScDriftX 67s linear infinite, zyScDriftY 79s linear infinite, zyScBreath 10s ease-in-out infinite alternate'
    },
    dusk: {
      images: `url("${dkRippleUrl}"), linear-gradient(136deg, transparent 38%, rgba(236,184,198,.08) 56%, transparent 76%)`,
      repeat: 'repeat-x, no-repeat',
      size: '520px 180px, 120% 120%',
      pos: 'var(--zy-sc-x) 92%, 82% 46%',
      xTo: '-520px', yTo: '0px',
      anim: 'zyScDriftX 43s linear infinite, zyScBreath 12s ease-in-out infinite alternate'
    }
  }
  const spec = specs[key]
  if (!spec) return ''
  return `
    @property --zy-sc-x { syntax: '<length>';     inherits: false; initial-value: 0px; }
    @property --zy-sc-y { syntax: '<length>';     inherits: false; initial-value: 0px; }
    @property --zy-sc-p { syntax: '<percentage>'; inherits: false; initial-value: 108%; }
    @keyframes zyScDriftX { from { --zy-sc-x: 0px; } to { --zy-sc-x: ${spec.xTo}; } }
    @keyframes zyScDriftY { from { --zy-sc-y: 0px; } to { --zy-sc-y: ${spec.yTo}; } }
    @keyframes zyScGlide  { from { --zy-sc-p: 108%; } to { --zy-sc-p: -18%; } }
    @keyframes zyScBreath { from { filter: brightness(.96); } to { filter: brightness(1.08); } }
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-scene: ${key};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      position: relative;
      isolation: isolate;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::after,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: -1;
      opacity: ${homeOp};
      background-image: ${spec.images};
      background-repeat: ${spec.repeat};
      background-size: ${spec.size};
      background-position: ${spec.pos};
      -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.18) 42%, rgba(0,0,0,1) 76%);
      mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.18) 42%, rgba(0,0,0,1) 76%);
      animation: ${spec.anim};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
      opacity: ${chatOp};
      -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.10) var(--zy-text-end), rgba(0,0,0,.90) min(100%, var(--zy-text-end) + 9%));
      mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.10) var(--zy-text-end), rgba(0,0,0,.90) min(100%, var(--zy-text-end) + 9%));
    }
    @media (prefers-reduced-motion: reduce) {
      body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::after,
      body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::after {
        animation: none !important;
      }
    }`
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

function windowGlassCss({ key, hasTheme, hasPhoto }) {
  const tone = accents[key] || accents[DEFAULT_THEME]
  const g = tone.glass
  const isDark = Boolean(tone.dark)
  const orb1 = hasTheme ? g.orb1 : 'color-mix(in srgb, var(--primary, #2e6059) 24%, transparent)'
  const orb2 = hasTheme ? g.orb2 : 'color-mix(in srgb, var(--accent, #825e2c) 18%, transparent)'
  const orb3 = hasTheme ? g.orb3 : 'color-mix(in srgb, var(--foreground, #888) 10%, transparent)'
  const caustic = hasTheme ? g.caustic : 'color-mix(in srgb, var(--foreground, #fff) 6%, transparent)'
  const rimA = hasTheme ? g.rimA : 'rgba(255,255,255,.42)'
  const rimB = hasTheme ? g.rimB : 'color-mix(in srgb, var(--primary, #2e6059) 34%, transparent)'
  const rimC = hasTheme ? g.rimC : 'color-mix(in srgb, var(--foreground, #fff) 20%, transparent)'
  const surfVar = hasTheme ? 'var(--zy-surface)' : 'var(--card, Canvas)'
  const accentVar = hasTheme ? 'var(--zy-accent)' : 'var(--primary, #2e6059)'
  const lineVar = hasTheme ? 'var(--zy-line)' : 'var(--border, rgba(128,128,128,.16))'
  const glow = hasTheme ? tone.glow : 'rgba(8,16,24,.18)'
  const bodyAlpha = hasTheme ? (isDark ? '54%' : '58%') : '62%'
  const sidebarAlpha = hasTheme ? (isDark ? '64%' : '62%') : '66%'
  const topSpec = hasTheme ? (isDark ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.94)') : 'rgba(255,255,255,.42)'
  const botSpec = hasTheme ? (isDark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.42)') : 'rgba(255,255,255,.12)'
  const sheenTint = hasTheme ? (isDark ? '#ffffff' : '#ffffff') : '#ffffff'
  const sheenStrength = hasTheme ? (isDark ? 15 : 54) : 20
  const glassVeil = hasTheme
    ? (isDark
      ? 'linear-gradient(156deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.015) 44%, rgba(255,255,255,.055) 100%)'
      : 'linear-gradient(156deg, rgba(255,255,255,.68) 0%, rgba(255,255,255,.14) 44%, rgba(255,255,255,.34) 100%)')
    : 'linear-gradient(156deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,.03) 44%, rgba(255,255,255,.08) 100%)'
  const ambientOpacity = hasPhoto ? (isDark ? '.78' : '.72') : '1'
  const chatAmbientOpacity = hasPhoto ? (isDark ? '.58' : '.52') : (isDark ? '.76' : '.74')
  const blurFilter = hasTheme
    ? (isDark ? 'blur(30px) saturate(1.75) contrast(1.04)' : 'blur(26px) saturate(1.92) brightness(1.03)')
    : 'blur(26px) saturate(1.75)'
  const rimOutline = hasTheme
    ? (isDark ? `color-mix(in srgb, ${rimA} 44%, ${lineVar})` : `color-mix(in srgb, #ffffff 74%, ${lineVar})`)
    : `color-mix(in srgb, rgba(255,255,255,.46) 40%, ${lineVar})`
  return `
    @property --zy-gx1 { syntax: '<percentage>'; inherits: false; initial-value: 16%; }
    @property --zy-gy1 { syntax: '<percentage>'; inherits: false; initial-value: 18%; }
    @property --zy-gx2 { syntax: '<percentage>'; inherits: false; initial-value: 82%; }
    @property --zy-gy2 { syntax: '<percentage>'; inherits: false; initial-value: 74%; }
    @property --zy-gx3 { syntax: '<percentage>'; inherits: false; initial-value: 58%; }
    @property --zy-gy3 { syntax: '<percentage>'; inherits: false; initial-value: 28%; }
    @property --zy-ga  { syntax: '<angle>';      inherits: false; initial-value: 126deg; }
    @keyframes zyOrbA {
      0%   { --zy-gx1: 12%; --zy-gy1: 16%; }
      50%  { --zy-gx1: 36%; --zy-gy1: 72%; }
      100% { --zy-gx1: 78%; --zy-gy1: 24%; }
    }
    @keyframes zyOrbB {
      0%   { --zy-gx2: 86%; --zy-gy2: 76%; }
      50%  { --zy-gx2: 64%; --zy-gy2: 20%; }
      100% { --zy-gx2: 22%; --zy-gy2: 68%; }
    }
    @keyframes zyOrbC {
      0%   { --zy-gx3: 56%; --zy-gy3: 24%; --zy-ga: 122deg; }
      50%  { --zy-gx3: 32%; --zy-gy3: 64%; --zy-ga: 152deg; }
      100% { --zy-gx3: 74%; --zy-gy3: 48%; --zy-ga: 136deg; }
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) {
      --zy-glass: 1;
      --zy-orb-1: ${orb1};
      --zy-orb-2: ${orb2};
      --zy-orb-3: ${orb3};
      --zy-caustic: ${caustic};
      --zy-rim-a: ${rimA};
      --zy-rim-b: ${rimB};
      --zy-rim-c: ${rimC};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(.agy-shell,.agy-inset-shell,.agy-sheet) {
      ${hasTheme ? `--sidebar: color-mix(in srgb, ${tone.sidebar} ${sidebarAlpha}, transparent);` : ''}
      --card: color-mix(in srgb, ${surfVar} ${isDark ? '64%' : '68%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] {
      position: relative;
      isolation: isolate;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::before,
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::before {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: -1;
      background:
        radial-gradient(ellipse 56% 52% at var(--zy-gx1) var(--zy-gy1), var(--zy-orb-1), transparent 72%),
        radial-gradient(ellipse 52% 48% at var(--zy-gx2) var(--zy-gy2), var(--zy-orb-2), transparent 72%),
        radial-gradient(ellipse 46% 52% at var(--zy-gx3) var(--zy-gy3), var(--zy-orb-3), transparent 74%),
        linear-gradient(var(--zy-ga), transparent 24%, var(--zy-caustic) 50%, transparent 76%);
      opacity: ${ambientOpacity};
      animation:
        zyOrbA 29s ease-in-out infinite alternate,
        zyOrbB 37s ease-in-out infinite alternate,
        zyOrbC 47s ease-in-out infinite alternate;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::before {
      opacity: ${chatAmbientOpacity};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer {
      background:
        radial-gradient(290px circle at var(--zy-mx, 50%) var(--zy-my, 0%), color-mix(in srgb, ${sheenTint} calc(var(--zy-mo, 0) * ${sheenStrength}%), transparent), transparent 68%),
        linear-gradient(90deg, transparent 3%, ${rimB} 24%, ${rimA} 50%, ${rimC} 76%, transparent 97%) center top / 94% 1.5px no-repeat,
        ${glassVeil},
        color-mix(in srgb, ${surfVar} ${bodyAlpha}, transparent);
      backdrop-filter: ${blurFilter};
      -webkit-backdrop-filter: ${blurFilter};
      border-radius: 17px;
      outline: 1px solid ${rimOutline};
      box-shadow:
        0 2px 4px ${glow},
        0 16px 40px -12px ${glow},
        0 30px 68px -24px color-mix(in srgb, ${accentVar} ${isDark ? '26%' : '20%'}, transparent),
        inset 0 1px 0 0 ${topSpec},
        inset 1px 0 0 0 ${isDark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.60)'},
        inset -1px 0 0 0 ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.28)'},
        inset 0 -1px 0 0 ${botSpec};
      transition: outline-color .24s cubic-bezier(.22,1,.36,1), box-shadow .28s cubic-bezier(.22,1,.36,1), background-color .22s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer:focus-within {
      outline-color: color-mix(in srgb, ${accentVar} ${isDark ? '78%' : '74%'}, ${isDark ? 'rgba(255,255,255,.48)' : '#ffffff'});
      box-shadow:
        0 0 0 3.5px color-mix(in srgb, ${accentVar} ${isDark ? '20%' : '14%'}, transparent),
        0 20px 48px -12px color-mix(in srgb, ${accentVar} ${isDark ? '34%' : '24%'}, ${glow}),
        0 2px 6px ${glow},
        inset 0 1px 0 0 ${isDark ? 'rgba(255,255,255,.36)' : 'rgba(255,255,255,.98)'},
        inset 0 -1px 0 0 color-mix(in srgb, var(--zy-gold, ${accentVar}) ${isDark ? '28%' : '32%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home .surface-composer > .surface-composer-card {
      border-radius: 0 0 16px 16px;
      border-top: 1px solid color-mix(in srgb, ${rimA} ${isDark ? '18%' : '56%'}, ${lineVar});
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row {
      border-radius: 9px;
      transition: background .18s cubic-bezier(.22,1,.36,1), color .16s ease, box-shadow .2s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:hover {
      background:
        radial-gradient(150px circle at var(--zy-mx, 50%) var(--zy-my, 50%), color-mix(in srgb, ${sheenTint} calc(var(--zy-mo, 0) * ${isDark ? 12 : 46}%), transparent), transparent 72%),
        color-mix(in srgb, ${surfVar} ${isDark ? '34%' : '46%'}, transparent);
      backdrop-filter: blur(14px) saturate(1.45);
      box-shadow: inset 0 1px 0 ${isDark ? 'rgba(255,255,255,.11)' : 'rgba(255,255,255,.68)'};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:is([aria-current="page"],[data-active="true"]) {
      background:
        linear-gradient(90deg, ${accentVar} 0 2.5px, transparent 2.5px),
        linear-gradient(145deg, ${isDark ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.62)'}, transparent 70%),
        color-mix(in srgb, ${accentVar} ${isDark ? '16%' : '11%'}, color-mix(in srgb, ${surfVar} ${isDark ? '42%' : '54%'}, transparent));
      backdrop-filter: blur(16px) saturate(1.55);
      box-shadow:
        0 4px 14px -8px ${glow},
        inset 0 1px 0 ${isDark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.82)'},
        inset 0 0 0 1px color-mix(in srgb, ${accentVar} ${isDark ? '24%' : '18%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"] {
      border-radius: 10px;
      padding: 10px 12px;
      transition: background .2s cubic-bezier(.22,1,.36,1), color .18s ease, box-shadow .22s ease, transform .18s cubic-bezier(.22,1,.36,1);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"]:hover {
      background:
        radial-gradient(200px circle at var(--zy-mx, 50%) var(--zy-my, 50%), color-mix(in srgb, ${sheenTint} calc(var(--zy-mo, 0) * ${isDark ? 14 : 52}%), transparent), transparent 72%),
        color-mix(in srgb, ${surfVar} ${isDark ? '48%' : '56%'}, transparent);
      backdrop-filter: blur(18px) saturate(1.65);
      box-shadow:
        0 6px 20px -10px ${glow},
        inset 0 1px 0 ${topSpec},
        inset 0 0 0 1px ${rimOutline};
    }
    @media (prefers-reduced-motion: reduce) {
      body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home::before,
      body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"]::before {
        animation: none !important;
      }
    }`
}

// Antigravity draws the home and conversation canvases separately. Keep
// the text column quiet while retaining the corner motif at the margins.
function windowTheme(prefs, paths = defaultPaths) {
  const fontKey = Object.hasOwn(fonts, prefs.font) ? prefs.font : DEFAULT_FONT
  const materialKey = prefs.material === 'glass' ? 'glass' : DEFAULT_MATERIAL
  const key = resolveThemeKey(prefs.theme) ?? DEFAULT_THEME
  if (!prefs.previous) {
    let out = ''
    if (materialKey === 'glass') out += windowGlassCss({ key, hasTheme: false, hasPhoto: false })
    if (fontKey !== DEFAULT_FONT) out += windowFontCss(fontKey)
    return out
  }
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
      --zy-spec: ${tone.spec};
      --zy-hud-bg: ${tone.surface};
      --zy-line: color-mix(in srgb, ${isDark ? tone.lineBase : 'var(--zy-ink)'} ${isDark ? '12%' : '11%'}, transparent);
      --zy-seal-1: ${seal1};
      --zy-seal-2: ${seal2};
      --zy-seal-3: ${seal3};
      --zy-seal-ink: ${sealInk};
      scrollbar-color: color-mix(in srgb, var(--zy-ink) ${isDark ? '24%' : '20%'}, transparent) transparent;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) ::selection {
      background: color-mix(in srgb, var(--zy-accent) ${isDark ? '28%' : '20%'}, transparent);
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
      position: relative;
      font-family: var(--zy-font-display, "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","STSong","Noto Serif CJK SC",serif);
      font-weight: 500;
      letter-spacing: .058em;
      text-wrap: balance;
      color: var(--zy-ink);
      text-shadow: ${isDark ? '0 2px 16px rgba(0,0,0,.32)' : '0 1px 1px rgba(255,255,255,.55)'};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="home-greeting"] :is(h1,h2)::after {
      content: "";
      display: block;
      width: 44px;
      height: 1.5px;
      margin-top: 9px;
      border-radius: 99px;
      background: linear-gradient(90deg, var(--zy-accent), var(--zy-gold) 62%, transparent);
      opacity: ${isDark ? '.68' : '.56'};
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home [data-testid="home-greeting"] {
      width: min(100%, 48rem);
      margin-inline: auto;
      align-items: flex-start;
      text-align: start;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] blockquote {
      border-inline-start: 2.5px solid color-mix(in srgb, var(--zy-gold) 62%, var(--zy-accent));
      background: linear-gradient(90deg, color-mix(in srgb, var(--zy-accent) ${isDark ? '9%' : '5.5%'}, transparent), transparent 86%);
      padding-block: 6px;
      padding-inline: 14px 10px;
      border-radius: 0 8px 8px 0;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] hr {
      border: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--zy-line) 16%, var(--zy-line) 84%, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid="conversation-view"] pre {
      border: 1px solid var(--zy-line);
      box-shadow: inset 0 1px 0 var(--zy-spec);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home [data-testid="suggested-actions-section"] {
      background: transparent;
      border: 0;
      box-shadow: none;
      padding: 0;
      gap: 0;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"] {
      border-radius: 8px;
      padding: 10px 10px;
      background: linear-gradient(90deg, var(--zy-line) 0%, var(--zy-line) 74%, transparent 100%) left bottom / 100% 1px no-repeat;
      color: color-mix(in srgb, var(--zy-ink) 80%, var(--zy-base));
      transition: background-color .18s cubic-bezier(.22,1,.36,1), color .18s ease, padding-inline-start .2s cubic-bezier(.22,1,.36,1);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer {
      background: ${tone.composer ? tone.composer + ', ' : ''}var(--zy-surface);
      border-radius: 14px;
      outline: 1px solid color-mix(in srgb, ${isDark ? tone.lineBase : 'var(--zy-ink)'} ${isDark ? '16%' : '13%'}, transparent);
      box-shadow: 0 1px 2px ${tone.glow}, 0 12px 32px -12px ${tone.glow}, inset 0 1px 0 var(--zy-spec);
      transition: outline-color .22s cubic-bezier(.22,1,.36,1), box-shadow .24s cubic-bezier(.22,1,.36,1);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer:focus-within {
      outline-color: color-mix(in srgb, var(--zy-accent) ${isDark ? '68%' : '72%'}, var(--zy-surface));
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--zy-accent) ${isDark ? '15%' : '11%'}, transparent), 0 14px 36px -10px ${tone.glow}, inset 0 1px 0 var(--zy-spec);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .surface-composer > .surface-composer-card {
      border-radius: inherit;
      background: transparent;
      border: 0;
      box-shadow: none;
      backdrop-filter: none;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-home .surface-composer > .surface-composer-card {
      border-radius: 0 0 14px 14px;
      border-top: 1px solid var(--zy-line);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:is([aria-current="page"],[data-active="true"]) {
      background:
        linear-gradient(180deg, var(--zy-accent), var(--zy-gold)) left center / 2.5px 72% no-repeat,
        linear-gradient(90deg, color-mix(in srgb, var(--zy-accent) ${isDark ? '16%' : '10%'}, transparent) 0%, color-mix(in srgb, var(--zy-accent) ${isDark ? '5%' : '2.8%'}, transparent) 78%, transparent);
      box-shadow: none;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) [data-testid^="suggested-action-row-"]:hover {
      background-color: color-mix(in srgb, var(--zy-accent) ${isDark ? '12%' : '7.5%'}, transparent);
      color: var(--zy-ink);
      padding-inline-start: 14px;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row {
      transition: background-color .16s ease, color .16s ease, box-shadow .18s ease;
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) .agy-sidebar-row:hover {
      background-color: color-mix(in srgb, var(--zy-accent) ${isDark ? '12%' : '8%'}, transparent);
    }
    body:is([data-agy-theme],[data-zhiyun-theme]) :is(
      img[data-zhiyun-seal-icon],
      img:is([alt="Zhiyun"],[alt="知韫"],[src*="agy-tools"][src*="logo.svg"]):not([data-zhiyun-sidebar-row] img):not([data-testid="plugin-sidebar-sortable-item"] img)
    ) {
      object-fit: none !important;
      object-position: -9999px -9999px !important;
      background: url("${sealUrl}") center / contain no-repeat !important;
      background-clip: content-box !important;
    }` + (preset && photo ? (tone.dynamic ? windowQingmingCss({ strength }) : windowSceneCss({ key, strength })) : '') + (materialKey === 'glass' ? windowGlassCss({ key, hasTheme: true, hasPhoto: Boolean(photo) }) : '') + windowFontCss(fontKey)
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
  if (prefs.material === 'glass') prefs.material = 'glass'
  else delete prefs.material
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
  unset ZHIYUN_WORKER ZHIYUN_SUPERVISED ZHIYUN_SUPERVISOR_PID ZHIYUN_GEN ZHIYUN_HOT_UPDATED ZHIYUN_LAST_UPDATE_TO PLUGIN_ROOT PLUGIN_DATA ANTIGRAVITY_AGENT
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
unset ZHIYUN_WORKER ZHIYUN_SUPERVISED ZHIYUN_SUPERVISOR_PID ZHIYUN_GEN ZHIYUN_HOT_UPDATED ZHIYUN_LAST_UPDATE_TO PLUGIN_ROOT PLUGIN_DATA ANTIGRAVITY_AGENT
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

const RELAUNCH_STRIP_ENV_RE = /^(?:ZHIYUN_|PLUGIN_(?:ROOT|DATA)$|ANTIGRAVITY_AGENT$)/

function sanitizeRelaunchEnv(env = process.env) {
  const clean = {}
  for (const [k, v] of Object.entries(env || {})) {
    if (v === undefined || RELAUNCH_STRIP_ENV_RE.test(k)) continue
    clean[k] = v
  }
  return clean
}

function relaunchDesktop({ platform = process.platform, home = homedir(), appPath, exists, spawner = spawn, env = process.env } = {}) {
  const target = appPath ?? findAntigravityApp(platform, home, exists)
  if (platform !== 'darwin' || !target) throw new Error('Relaunch unavailable')
  const child = spawner('/bin/sh', ['-c', RELAUNCH_SCRIPT, '_', target], {
    detached: true,
    stdio: 'ignore',
    env: sanitizeRelaunchEnv(env)
  })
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

function isSupervisedWorker(env = process.env, ppid = process.ppid) {
  if (env?.ZHIYUN_WORKER !== '1') return false
  const supPid = Number.parseInt(String(env.ZHIYUN_SUPERVISOR_PID || ''), 10)
  return Number.isInteger(supPid) && supPid > 0 && supPid === ppid
}

const isWorkerProcess = isSupervisedWorker()
const isSupervised = isWorkerProcess && process.env.ZHIYUN_SUPERVISED === '1'
let hotUpdated = (() => {
  if (!isSupervised) return null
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
    theme: prefs.theme, panel: prefs.panel ?? 'auto', font: prefs.font ?? DEFAULT_FONT, material: prefs.material ?? DEFAULT_MATERIAL, background: prefs.background ?? 'preset', opacity: prefs.opacity ?? 76,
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
  else if (action === 'material' && Object.hasOwn(materials, value)) {
    if (value === DEFAULT_MATERIAL) delete prefs.material
    else prefs.material = value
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
      action: { type: 'string', enum: ['panel', 'font', 'material', 'language', 'preview', 'apply', 'restore', 'relaunch', 'check_update', 'update', 'restart_plugin', 'update_prefs'] },
      value: { type: 'string', enum: ['zh', 'en', 'auto', ...Object.keys(themes), ...Object.keys(fonts), ...Object.keys(materials)] },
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
      if (shouldAttachDesktop()) {
        desktop ??= desktopAppearance(
          { lang: prefs.lang, css: windowTheme(prefs), remotes: prefs.remotes || [] },
          { onTick: watchPrefsTick, lockPath: defaultPaths.desktopLockPath }
        )
      }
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
  let lastUpdateTo = ''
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
      ZHIYUN_SUPERVISOR_PID: String(process.pid),
      ZHIYUN_GEN: String(gen)
    }
    if (hotMeta) {
      workerEnv.ZHIYUN_HOT_UPDATED = JSON.stringify(hotMeta)
      if (hotMeta.toCommit) lastUpdateTo = String(hotMeta.toCommit)
    } else {
      delete workerEnv.ZHIYUN_HOT_UPDATED
    }
    if (lastUpdateTo) workerEnv.ZHIYUN_LAST_UPDATE_TO = lastUpdateTo
    else delete workerEnv.ZHIYUN_LAST_UPDATE_TO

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

export { themes, accents, fonts, materials, windowTheme, preferences, configure, html, startBridge, initBridge, addRemote, disableBridge, findAntigravityApp, relaunchDesktop, installMacLauncher, createSupervisor, shouldAttachDesktop, sanitizeRelaunchEnv, isSupervisedWorker }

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
  if (!isWorkerProcess) {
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
