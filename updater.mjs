// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import { execFile as execFileCb } from 'node:child_process'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFileCb)
const GITHUB_MANIFEST_URL = 'https://raw.githubusercontent.com/gongzhiyun/zhiyun/main/plugin.json'
const SAFE_REF_RE = /^(?!-)[A-Za-z0-9._/-]+$/
const CHECK_MJS_FILES = ['server.mjs', 'updater.mjs', 'usage.mjs', 'desktop.mjs', 'widgets.mjs']
const CHECK_JSON_FILES = ['plugin.json', 'mcp_config.json']
const PANEL_RELOAD_FILES = new Set(['dashboard.html'])
const APP_RESTART_FILES = new Set(['plugin.json', 'mcp_config.json', 'assets/logo.svg'])

function defaultRepoDir(moduleUrl = import.meta.url) {
  const raw = dirname(fileURLToPath(moduleUrl))
  try { return realpathSync(raw) } catch { return raw }
}

function defaultExec(cmd, args, opts = {}) {
  return execFileAsync(cmd, args, {
    timeout: 12_000,
    maxBuffer: 1024 * 1024,
    windowsHide: true,
    ...opts,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C', ...(opts.env || {}) }
  }).then(r => ({ stdout: String(r.stdout || ''), stderr: String(r.stderr || '') }))
}

export function compareSemver(a, b) {
  const parse = v => String(v || '').trim().replace(/^v/i, '').split(/[-+]/)[0].split('.').map(n => Number.parseInt(n, 10) || 0)
  const pa = parse(a)
  const pb = parse(b)
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const da = pa[i] || 0
    const db = pb[i] || 0
    if (da > db) return 1
    if (da < db) return -1
  }
  return 0
}

function readLocalManifest(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'plugin.json'), 'utf8'))
  } catch {
    return {}
  }
}

export async function readLocalGitHead(dir = defaultRepoDir(), exec = defaultExec) {
  try {
    const { stdout } = await exec('git', ['rev-parse', '--short', 'HEAD'], { cwd: dir, timeout: 3000 })
    const hash = stdout.trim()
    return /^[0-9a-f]{6,40}$/i.test(hash) ? hash : ''
  } catch {
    return ''
  }
}

function classifyChanges(files) {
  let needsPanelReload = false
  let needsAppRestart = false
  for (const file of files) {
    if (PANEL_RELOAD_FILES.has(file)) needsPanelReload = true
    if (APP_RESTART_FILES.has(file)) needsAppRestart = true
  }
  return { needsPanelReload, needsAppRestart }
}

async function resolveUpstream(git) {
  try {
    const { stdout } = await git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
    const full = stdout.trim()
    const slash = full.indexOf('/')
    if (slash > 0) {
      const remote = full.slice(0, slash)
      const branch = full.slice(slash + 1)
      if (SAFE_REF_RE.test(remote) && SAFE_REF_RE.test(branch)) return { remote, branch }
    }
  } catch {}
  return { remote: 'origin', branch: 'main' }
}

export async function checkForUpdate({
  dir = defaultRepoDir(),
  currentVersion,
  exec = defaultExec,
  fetchFn = globalThis.fetch,
  now = () => Date.now()
} = {}) {
  const checkedAt = now()
  const manifest = readLocalManifest(dir)
  const version = currentVersion || manifest.version || '0.0.0'
  const git = (args, opts) => exec('git', args, { cwd: dir, ...opts })

  let isGit = false
  try {
    const inside = (await git(['rev-parse', '--is-inside-work-tree'], { timeout: 3000 })).stdout.trim()
    isGit = inside === 'true'
  } catch {}

  if (!isGit) {
    try {
      if (typeof fetchFn !== 'function') throw new Error('no_fetch')
      const res = await fetchFn(GITHUB_MANIFEST_URL, {
        signal: AbortSignal.timeout(8000),
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
      })
      if (!res?.ok) throw new Error('http_' + res?.status)
      const remote = await res.json()
      const latestVersion = typeof remote?.version === 'string' ? remote.version.trim() : version
      const available = compareSemver(latestVersion, version) > 0
      return {
        method: 'github',
        checkedAt,
        currentVersion: version,
        latestVersion,
        currentCommit: '',
        latestCommit: '',
        behind: available ? 1 : 0,
        ahead: 0,
        dirty: false,
        available,
        canAutoUpdate: false,
        reason: available ? 'non_git' : 'up_to_date',
        commits: [],
        needsPanelReload: available,
        needsAppRestart: available
      }
    } catch {
      return {
        method: 'github',
        checkedAt,
        currentVersion: version,
        latestVersion: version,
        currentCommit: '',
        latestCommit: '',
        behind: 0,
        ahead: 0,
        dirty: false,
        available: false,
        canAutoUpdate: false,
        reason: 'network_error',
        error: 'network_error',
        commits: [],
        needsPanelReload: false,
        needsAppRestart: false
      }
    }
  }

  let branch = ''
  let head = ''
  let dirty = false
  try {
    branch = (await git(['rev-parse', '--abbrev-ref', 'HEAD'], { timeout: 3000 })).stdout.trim()
    head = (await git(['rev-parse', 'HEAD'], { timeout: 3000 })).stdout.trim()
    dirty = (await git(['status', '--porcelain'], { timeout: 3000 })).stdout.trim().length > 0
  } catch {
    return {
      method: 'git',
      checkedAt,
      currentVersion: version,
      latestVersion: version,
      currentCommit: '',
      latestCommit: '',
      behind: 0,
      ahead: 0,
      dirty: false,
      available: false,
      canAutoUpdate: false,
      reason: 'git_error',
      error: 'git_error',
      commits: [],
      needsPanelReload: false,
      needsAppRestart: false
    }
  }

  const shortHead = head.slice(0, 7)
  const { remote, branch: remoteBranch } = await resolveUpstream(git)
  try {
    await git(['fetch', '--quiet', '--', remote, remoteBranch], { timeout: 12_000 })
  } catch {
    return {
      method: 'git',
      checkedAt,
      currentVersion: version,
      latestVersion: version,
      currentCommit: shortHead,
      latestCommit: shortHead,
      behind: 0,
      ahead: 0,
      dirty,
      available: false,
      canAutoUpdate: false,
      reason: 'network_error',
      error: 'network_error',
      commits: [],
      needsPanelReload: false,
      needsAppRestart: false
    }
  }

  try {
    const remoteHash = (await git(['rev-parse', 'FETCH_HEAD'], { timeout: 3000 })).stdout.trim()
    const shortRemote = remoteHash.slice(0, 7)
    const countRaw = (await git(['rev-list', '--left-right', '--count', 'HEAD...FETCH_HEAD'], { timeout: 3000 })).stdout.trim()
    const [aheadStr = '0', behindStr = '0'] = countRaw.split(/\s+/)
    const ahead = Number.parseInt(aheadStr, 10) || 0
    const behind = Number.parseInt(behindStr, 10) || 0

    let latestVersion = version
    try {
      const remoteManifest = JSON.parse((await git(['show', 'FETCH_HEAD:plugin.json'], { timeout: 3000 })).stdout)
      if (typeof remoteManifest?.version === 'string' && remoteManifest.version.trim()) {
        latestVersion = remoteManifest.version.trim()
      }
    } catch {}

    let commits = []
    let changedFiles = []
    if (behind > 0) {
      try {
        commits = (await git(['log', '--format=%s', '-n', '6', 'HEAD..FETCH_HEAD'], { timeout: 3000 })).stdout
          .split(/\r?\n/).map(s => s.trim()).filter(Boolean)
      } catch {}
      try {
        changedFiles = (await git(['diff', '--name-only', 'HEAD..FETCH_HEAD'], { timeout: 3000 })).stdout
          .split(/\r?\n/).map(s => s.trim()).filter(Boolean)
      } catch {}
    }

    const { needsPanelReload, needsAppRestart } = classifyChanges(changedFiles)
    const available = behind > 0
    const detached = branch === 'HEAD' || !branch
    const canAutoUpdate = available && ahead === 0 && !dirty && !detached
    let reason = 'up_to_date'
    if (available) {
      if (dirty) reason = 'dirty'
      else if (ahead > 0) reason = 'diverged'
      else if (detached) reason = 'detached'
      else reason = 'update_available'
    }

    return {
      method: 'git',
      checkedAt,
      currentVersion: version,
      latestVersion,
      currentCommit: shortHead,
      latestCommit: shortRemote,
      behind,
      ahead,
      dirty,
      available,
      canAutoUpdate,
      reason,
      commits,
      needsPanelReload,
      needsAppRestart
    }
  } catch {
    return {
      method: 'git',
      checkedAt,
      currentVersion: version,
      latestVersion: version,
      currentCommit: shortHead,
      latestCommit: shortHead,
      behind: 0,
      ahead: 0,
      dirty,
      available: false,
      canAutoUpdate: false,
      reason: 'git_error',
      error: 'git_error',
      commits: [],
      needsPanelReload: false,
      needsAppRestart: false
    }
  }
}

export async function verifyPluginFiles({
  dir = defaultRepoDir(),
  nodePath = process.execPath,
  exec = defaultExec
} = {}) {
  for (const file of CHECK_JSON_FILES) {
    const full = join(dir, file)
    if (!statSync(full, { throwIfNoEntry: false })) continue
    try {
      JSON.parse(readFileSync(full, 'utf8'))
    } catch {
      return { ok: false, failedFile: file }
    }
  }
  for (const file of CHECK_MJS_FILES) {
    const full = join(dir, file)
    if (!statSync(full, { throwIfNoEntry: false })) continue
    try {
      await exec(nodePath, ['--check', full], { cwd: dir, timeout: 8000 })
    } catch {
      return { ok: false, failedFile: file }
    }
  }
  return { ok: true }
}

export async function applyUpdate({
  dir = defaultRepoDir(),
  currentVersion,
  nodePath = process.execPath,
  exec = defaultExec,
  fetchFn = globalThis.fetch,
  verifyFn = verifyPluginFiles,
  now = () => Date.now()
} = {}) {
  const info = await checkForUpdate({ dir, currentVersion, exec, fetchFn, now })
  if (info.error) return { ok: false, updated: false, stage: 'check', reason: info.error, info }
  if (!info.available) return { ok: true, updated: false, reason: 'up_to_date', info }
  if (!info.canAutoUpdate) return { ok: false, updated: false, stage: 'guard', reason: info.reason, info }

  const git = (args, opts) => exec('git', args, { cwd: dir, ...opts })
  let prevHead = ''
  try {
    prevHead = (await git(['rev-parse', 'HEAD'], { timeout: 3000 })).stdout.trim()
    const dirtyNow = (await git(['status', '--porcelain'], { timeout: 3000 })).stdout.trim().length > 0
    if (dirtyNow) return { ok: false, updated: false, stage: 'guard', reason: 'dirty', info: { ...info, dirty: true, canAutoUpdate: false, reason: 'dirty' } }
  } catch {
    return { ok: false, updated: false, stage: 'guard', reason: 'git_error', info }
  }

  try {
    await git(['merge', '--ff-only', 'FETCH_HEAD'], { timeout: 12_000 })
  } catch {
    return { ok: false, updated: false, stage: 'merge', reason: 'ff_failed', info }
  }

  const verified = await verifyFn({ dir, nodePath, exec })
  if (!verified?.ok) {
    let rolledBack = false
    try {
      await git(['reset', '--hard', prevHead], { timeout: 8000 })
      rolledBack = true
    } catch {}
    return { ok: false, updated: false, rolledBack, stage: 'verify', reason: 'verify_failed', failedFile: verified?.failedFile, info }
  }

  const nextManifest = readLocalManifest(dir)
  let nextCommit = info.latestCommit
  try {
    nextCommit = (await git(['rev-parse', '--short', 'HEAD'], { timeout: 3000 })).stdout.trim() || nextCommit
  } catch {}
  return {
    ok: true,
    updated: true,
    fromVersion: info.currentVersion,
    toVersion: nextManifest.version || info.latestVersion,
    fromCommit: info.currentCommit,
    toCommit: nextCommit,
    commits: info.commits,
    needsPanelReload: info.needsPanelReload,
    needsAppRestart: info.needsAppRestart,
    updatedAt: now()
  }
}

export { defaultRepoDir }
