#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const defaultRepoDir = resolve(__dirname, '..')

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/
const APP_INFO_VERSION_RE = /(appInfo:\{\s*name:'Zhiyun',\s*version:')([^']+)(')/

export function parseSemver(value) {
  const m = String(value ?? '').trim().match(SEMVER_RE)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

export function compareSemver(a, b) {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return 0
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1
  }
  return 0
}

export function nextSemver(current, target = 'patch') {
  const cur = parseSemver(current)
  if (!cur) throw new Error(`Invalid current version: ${current}`)
  const spec = String(target || 'patch').trim()
  if (spec === 'patch') return `${cur[0]}.${cur[1]}.${cur[2] + 1}`
  if (spec === 'minor') return `${cur[0]}.${cur[1] + 1}.0`
  if (spec === 'major') return `${cur[0] + 1}.0.0`
  if (!parseSemver(spec)) throw new Error(`Invalid target version "${spec}" (use patch, minor, major, or X.Y.Z)`)
  if (compareSemver(spec, current) <= 0) {
    throw new Error(`Target version ${spec} must be greater than current version ${current}`)
  }
  return spec
}

export function isRuntimeCodeFile(file) {
  const p = String(file || '').replace(/\\/g, '/').replace(/^\.\//, '')
  if (!p) return false
  if (p === 'dashboard.html' || p === 'mcp_config.json') return true
  if (p.startsWith('assets/')) return true
  if (/^[^/]+\.mjs$/.test(p) && !p.endsWith('.test.mjs')) return true
  return false
}

export function readDashboardVersion(html) {
  return String(html || '').match(APP_INFO_VERSION_RE)?.[2] || ''
}

export function replaceDashboardVersion(html, nextVersion) {
  if (!APP_INFO_VERSION_RE.test(html)) {
    throw new Error('Could not locate appInfo.version in dashboard.html')
  }
  return html.replace(APP_INFO_VERSION_RE, `$1${nextVersion}$3`)
}

function defaultGit(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function readGitFile(refSpec, cwd, git) {
  try {
    return git(['show', refSpec], cwd)
  } catch {
    return null
  }
}

export function bumpVersion({ dir = defaultRepoDir, target = 'patch', stage = false, git = defaultGit } = {}) {
  const manifestPath = join(dir, 'plugin.json')
  const dashboardPath = join(dir, 'dashboard.html')
  const manifestRaw = readFileSync(manifestPath, 'utf8')
  const manifest = JSON.parse(manifestRaw)
  const fromVersion = String(manifest.version || '').trim()
  const toVersion = nextSemver(fromVersion, target)

  const nextManifestRaw = manifestRaw.replace(
    /("version"\s*:\s*")([^"]+)(")/,
    `$1${toVersion}$3`
  )
  if (nextManifestRaw === manifestRaw) {
    throw new Error('Could not update "version" in plugin.json')
  }
  const dashboardRaw = readFileSync(dashboardPath, 'utf8')
  const nextDashboardRaw = replaceDashboardVersion(dashboardRaw, toVersion)

  writeFileSync(manifestPath, nextManifestRaw, 'utf8')
  writeFileSync(dashboardPath, nextDashboardRaw, 'utf8')
  if (stage) git(['add', 'plugin.json', 'dashboard.html'], dir)
  return { fromVersion, toVersion, staged: Boolean(stage) }
}

export function checkVersion({ dir = defaultRepoDir, mode = 'staged', range = '', git = defaultGit } = {}) {
  const isRange = mode === 'range'
  let files = []
  let targetManifestRaw = null
  let targetDashboardRaw = null
  let baseManifestRaw = null

  if (isRange) {
    const [baseRef, headRef = 'HEAD'] = String(range || '').split('..')
    if (!baseRef) throw new Error('Range check requires --range <base>..<head>')
    files = git(['diff', '--name-only', '--diff-filter=ACMRD', `${baseRef}..${headRef}`], dir)
      .split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    targetManifestRaw = readGitFile(`${headRef}:plugin.json`, dir, git)
    targetDashboardRaw = readGitFile(`${headRef}:dashboard.html`, dir, git)
    baseManifestRaw = readGitFile(`${baseRef}:plugin.json`, dir, git)
  } else {
    files = git(['diff', '--cached', '--name-only', '--diff-filter=ACMRD'], dir)
      .split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    if (!files.length) return { ok: true, skipped: true, codeFiles: [] }
    targetManifestRaw = readGitFile(':plugin.json', dir, git) ?? readFileSync(join(dir, 'plugin.json'), 'utf8')
    targetDashboardRaw = readGitFile(':dashboard.html', dir, git) ?? readFileSync(join(dir, 'dashboard.html'), 'utf8')
    baseManifestRaw = readGitFile('HEAD:plugin.json', dir, git)
  }

  let version = ''
  try {
    version = String(JSON.parse(targetManifestRaw || '{}').version || '').trim()
  } catch {
    return { ok: false, reason: 'invalid_manifest', codeFiles: files.filter(isRuntimeCodeFile) }
  }
  if (!parseSemver(version)) {
    return { ok: false, reason: 'invalid_version', version, codeFiles: files.filter(isRuntimeCodeFile) }
  }

  const dashboardVersion = readDashboardVersion(targetDashboardRaw)
  if (dashboardVersion !== version) {
    return {
      ok: false,
      reason: 'version_mismatch',
      version,
      dashboardVersion,
      codeFiles: files.filter(isRuntimeCodeFile)
    }
  }

  const codeFiles = files.filter(isRuntimeCodeFile)
  if (!codeFiles.length) {
    return { ok: true, codeChanged: false, version, codeFiles: [] }
  }
  if (!baseManifestRaw) {
    return { ok: true, codeChanged: true, version, fromVersion: null, toVersion: version, codeFiles }
  }

  let baseVersion = ''
  try {
    baseVersion = String(JSON.parse(baseManifestRaw).version || '').trim()
  } catch {
    return { ok: true, codeChanged: true, version, fromVersion: null, toVersion: version, codeFiles }
  }
  if (!parseSemver(baseVersion)) {
    return { ok: true, codeChanged: true, version, fromVersion: baseVersion, toVersion: version, codeFiles }
  }

  if (compareSemver(version, baseVersion) <= 0) {
    return {
      ok: false,
      reason: 'version_not_bumped',
      fromVersion: baseVersion,
      version,
      codeFiles
    }
  }

  return { ok: true, codeChanged: true, fromVersion: baseVersion, toVersion: version, codeFiles }
}

function printFailure(res) {
  if (res.reason === 'invalid_manifest') {
    console.error('[zhiyun] plugin.json 无法解析，请检查 JSON 语法。')
  } else if (res.reason === 'invalid_version') {
    console.error(`[zhiyun] plugin.json 版本号 "${res.version}" 不是合法的 X.Y.Z 语义化版本。`)
  } else if (res.reason === 'version_mismatch') {
    console.error(
      `[zhiyun] 版本号不一致：plugin.json 为 "${res.version}"，dashboard.html 的 appInfo.version 为 "${res.dashboardVersion || '(缺失)'}"。\n` +
      '请保持两者一致并一同暂存，或直接运行：\n' +
      '  node scripts/version.mjs bump patch --stage'
    )
  } else if (res.reason === 'version_not_bumped') {
    const patchNext = nextSemver(res.fromVersion, 'patch')
    const minorNext = nextSemver(res.fromVersion, 'minor')
    const majorNext = nextSemver(res.fromVersion, 'major')
    console.error(
      `[zhiyun] 检测到代码变更（${res.codeFiles.join(', ')}），但版本号未递增（当前仍为 ${res.version}，基线为 ${res.fromVersion}）。\n` +
      '提交代码前请先升级版本号：\n' +
      `  node scripts/version.mjs bump patch --stage   # ${res.fromVersion} -> ${patchNext}（修复/微调）\n` +
      `  node scripts/version.mjs bump minor --stage   # ${res.fromVersion} -> ${minorNext}（新功能）\n` +
      `  node scripts/version.mjs bump major --stage   # ${res.fromVersion} -> ${majorNext}（破坏性变更）`
    )
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const args = process.argv.slice(2)
  const cmd = args[0]
  try {
    if (cmd === 'bump') {
      const stage = args.includes('--stage')
      const target = args.slice(1).find(a => !a.startsWith('--')) || 'patch'
      const res = bumpVersion({ target, stage })
      console.log(`v${res.fromVersion} -> v${res.toVersion}${res.staged ? ' (staged)' : ''}`)
      process.exit(0)
    }
    if (cmd === 'check') {
      const rangeIdx = args.indexOf('--range')
      const range = rangeIdx >= 0 ? (args[rangeIdx + 1] || '') : ''
      const mode = range ? 'range' : 'staged'
      const res = checkVersion({ mode, range })
      if (!res.ok) {
        printFailure(res)
        process.exit(1)
      }
      if (res.codeChanged && res.fromVersion) {
        console.log(`[zhiyun] version bump ok: v${res.fromVersion} -> v${res.toVersion}`)
      }
      process.exit(0)
    }
    console.error('Usage:\n  node scripts/version.mjs bump [patch|minor|major|X.Y.Z] [--stage]\n  node scripts/version.mjs check [--staged | --range <base>..<head>]')
    process.exit(2)
  } catch (err) {
    console.error('[zhiyun]', err?.message || String(err))
    process.exit(1)
  }
}
