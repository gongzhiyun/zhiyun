// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { basename, dirname, join, normalize, resolve } from 'node:path'

const root = join(homedir(), '.gemini', 'antigravity')
const brain = join(root, 'brain')
const ledger = join(root, 'pricing_ledger_v1.json')
const files = new Map()
const MAX_CACHED_FILES = 96
const MTIME_SKEW_MS = 60_000
const PROVISIONAL_MARGIN_MS = 86_400_000
const daemonFileCache = new Map()
const MAX_DAEMON_CACHE = 256
const hubDeadBackoffMs = [15_000, 30_000, 60_000, 120_000]
const daemon = join(root, 'daemon')
const defaultDaemonDirs = [
  daemon,
  join(homedir(), '.antigravity-hub-server'),
  join(homedir(), '.antigravity-hub-server', 'daemon')
]
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]'])
const windows = new Map()
const categories = {
  CHAT_MESSAGES: ['消息', 'Messages'], TOOLS: ['系统工具', 'System tools'],
  MCP_TOOLS: ['MCP 工具', 'MCP tools'], SKILLS: ['技能', 'Skills'],
  SYSTEM_PROMPT: ['系统提示词', 'System prompt'], RULES: ['规则', 'Rules'],
  PLUGINS: ['插件', 'Plugins'], SUBAGENTS: ['子智能体', 'Subagents'],
  OTHER: ['其他', 'Other']
}

// Only the top-level groups partition used context. Their children are already counted.
function capacity(meta) {
  const used = meta.estimatedTokensUsed ?? meta.tokenBreakdown?.totalTokens
  const limit = meta.maxContextTokens
  if (!Number.isSafeInteger(used) || used < 0 || !(limit > 0)) return null
  const counts = new Map()
  let remainder = used
  for (const { type, numTokens } of meta.tokenBreakdown?.groups || []) {
    if (!(numTokens > 0)) continue
    const key = type?.replace(/^TOKEN_TYPE_/, '')
    if (!Object.hasOwn(categories, key) || key === 'OTHER') continue
    counts.set(key, (counts.get(key) || 0) + numTokens)
    remainder -= numTokens
  }
  if (remainder < 0) counts.clear()
  if (remainder > 0 && counts.size) counts.set('OTHER', remainder)
  const groups = [...counts].sort((a, b) => b[1] - a[1])
    .map(([key, tokens]) => ({ label: categories[key], tokens }))
  return { used, limit, groups }
}

// Timing fields are protobuf durations expressed in seconds, e.g. "0.650s".
// Proto3 omits zero integer fields, so infer the zero side when split output fields exist.
const seconds = value => value ? Number.parseFloat(value) : undefined
const intField = value => value != null && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : undefined
const timings = new Map()
const hydratedOffset = new Map()
const hydratedStamp = new Map()

function recordMetadata(cascadeId, generatorMetadata) {
  let context
  for (const { chatModel, stepIndices } of generatorMetadata) {
    const meta = chatModel?.chatStartMetadata?.contextWindowMetadata
    if (meta) context = capacity(meta)
    if (!chatModel?.usage || !stepIndices?.length) continue
    const u = chatModel.usage
    const ttft = seconds(chatModel.timeToFirstToken)
    const stream = seconds(chatModel.streamingDuration)
    const output = intField(u.outputTokens)
    let thinking = intField(u.thinkingOutputTokens ?? u.thinkingTokens ?? u.thoughtTokens ?? u.reasoningTokens)
    let response = intField(u.responseOutputTokens ?? u.responseTokens)
    // Anthropic / Vertex Claude merges thinking into outputTokens without reporting a separate count.
    const unsplitThinking = /anthropic/i.test(u.apiProvider || '') ||
      chatModel.customMetadata?.used_claude === 'true' ||
      /claude/i.test(chatModel.responseModel || chatModel.modelDisplayName || u.model || '')
    if (output != null) {
      if (thinking == null && response != null) {
        if (!unsplitThinking || output === 0) thinking = Math.max(0, output - response)
      } else if (response == null && thinking != null) response = Math.max(0, output - thinking)
      else if (thinking == null && response == null && output === 0) { thinking = 0; response = 0 }
    }
    const entry = {}
    if (ttft != null && stream != null) {
      const duration = ttft + stream
      Object.assign(entry, { ttft, duration, speed: output && duration ? output / duration : undefined })
    }
    if (thinking != null) entry.thinking = thinking
    if (response != null) entry.response = response
    if (Object.keys(entry).length) {
      const key = cascadeId + '#' + stepIndices[0]
      timings.set(key, { ...timings.get(key), ...entry })
    }
  }
  return context
}

async function fetchMetadata(call, cascadeId, previous) {
  const prevOffset = hydratedOffset.get(cascadeId)
  const offset = prevOffset != null ? Math.max(0, prevOffset - 1) : 0
  const { generatorMetadata = [] } = await call('GetCascadeTrajectoryGeneratorMetadata', {
    cascadeId, generatorMetadataOffset: offset, includeMessages: false
  })
  if (generatorMetadata.length) hydratedOffset.set(cascadeId, offset + generatorMetadata.length)
  else if (prevOffset == null) hydratedOffset.set(cascadeId, 0)
  return recordMetadata(cascadeId, generatorMetadata) ?? previous?.capacity
}

function parseLoopbackAddress(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null
  const text = raw.trim()
  const parsed = URL.parse(/^https?:\/\//i.test(text) ? text : 'http://' + text)
  if (!parsed || parsed.protocol !== 'http:') return null
  if (!loopbackHosts.has(parsed.hostname) || !/^\d{1,5}$/.test(parsed.port)) return null
  return { host: parsed.hostname, port: parsed.port }
}

export function discoverDaemonClients(env = process.env, dirs = defaultDaemonDirs) {
  const list = []
  const seen = new Set()
  const push = (host, port, csrfToken, source) => {
    const p = String(port ?? '')
    if (!loopbackHosts.has(host) || !/^\d{1,5}$/.test(p) || typeof csrfToken !== 'string' || !csrfToken) return
    const key = host + ':' + p
    if (seen.has(key)) return
    seen.add(key)
    list.push({ host, port: p, csrfToken, source })
  }
  if (typeof env.ANTIGRAVITY_CSRF_TOKEN === 'string' && env.ANTIGRAVITY_CSRF_TOKEN) {
    const addr = parseLoopbackAddress(env.ANTIGRAVITY_LS_ADDRESS || env.ANTIGRAVITY_HUB_ADDRESS || '127.0.0.1:5387')
    if (addr) push(addr.host, addr.port, env.ANTIGRAVITY_CSRF_TOKEN, 'env')
  }
  const candidates = []
  for (const dir of dirs) {
    try {
      for (const file of readdirSync(dir)) {
        if (!file.endsWith('.json')) continue
        const full = join(dir, file)
        try {
          const st = statSync(full, { throwIfNoEntry: false })
          if (st?.isFile()) candidates.push({ full, file, mtime: st.mtimeMs, size: st.size })
        } catch {}
      }
    } catch {}
  }
  candidates.sort((a, b) => b.mtime - a.mtime)
  for (const { full, file, mtime, size } of candidates) {
    try {
      let parsed = daemonFileCache.get(full)
      if (!parsed || parsed.mtime !== mtime || parsed.size !== size) {
        let entry = null
        try {
          const obj = JSON.parse(readFileSync(full, 'utf8'))
          if (obj && typeof obj === 'object') {
            const csrfToken = obj.csrfToken ?? obj.csrf_token
            if (typeof csrfToken === 'string' && csrfToken) {
              const directPort = obj.httpPort ?? obj.http_port ?? obj.port ?? obj.listenPort
              if (directPort != null && /^\d{1,5}$/.test(String(directPort))) {
                entry = { host: '127.0.0.1', port: String(directPort), csrfToken }
              } else {
                const addr = parseLoopbackAddress(obj.httpAddress ?? obj.http_address ?? obj.address ?? obj.url)
                if (addr) entry = { host: addr.host, port: addr.port, csrfToken }
              }
            }
          }
        } catch {}
        parsed = { mtime, size, entry }
        daemonFileCache.delete(full)
        daemonFileCache.set(full, parsed)
        if (daemonFileCache.size > MAX_DAEMON_CACHE) {
          daemonFileCache.delete(daemonFileCache.keys().next().value)
        }
      }
      if (parsed.entry) push(parsed.entry.host, parsed.entry.port, parsed.entry.csrfToken, file)
    } catch {}
  }
  return list
}

function makeHubCall(client, timeoutMs = 2000) {
  const host = client.host || '127.0.0.1'
  const base = 'http://' + host + ':' + client.port + '/exa.language_server_pb.LanguageServerService/'
  return async function call(method, body) {
    const response = await fetch(base + method, {
      method: 'POST', signal: AbortSignal.timeout(timeoutMs), redirect: 'error', body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'x-codeium-csrf-token': client.csrfToken,
        'x-antigravity-csrf-token': client.csrfToken
      }
    })
    if (!response.ok) throw new Error('Local usage unavailable')
    return response.json()
  }
}

function hubClient(port, timeoutMs = 2000) {
  try {
    const { httpPort, csrfToken } = JSON.parse(readFileSync(join(daemon, 'hub_' + port + '.json'), 'utf8'))
    if (String(httpPort) === String(port) && csrfToken) {
      return makeHubCall({ host: '127.0.0.1', port: String(port), csrfToken }, timeoutMs)
    }
  } catch {}
  const match = discoverDaemonClients().find(entry => entry.port === String(port))
  return match ? makeHubCall(match, timeoutMs) : null
}

function rollupEntries(entries) {
  let input = 0, cache = 0, thinking = 0, thinkingCount = 0, response = 0
  let cost = 0, priced = 0, estimated = 0, duration = 0, durationCount = 0
  let tools = 0, mcp = 0, errors = 0, logged = 0
  for (const row of entries) {
    input += row.input || 0
    cache += row.cache || 0
    if (row.thinking != null) { thinking += row.thinking; thinkingCount++ }
    response += row.response != null ? row.response : (row.thinking != null ? Math.max(0, (row.output || 0) - row.thinking) : (row.output || 0))
    if (row.cost != null) {
      cost += row.cost
      priced++
      if (row.source !== 'ledger') estimated++
    }
    if (row.duration != null) { duration += row.duration; durationCount++ }
    if (row.events) {
      logged++
      for (const ev of row.events) {
        tools++
        if (ev.service) mcp++
        if (ev.status === 'ERROR') errors++
      }
    }
  }
  return {
    count: entries.length, input, cache,
    thinking: thinkingCount ? thinking : null, thinkingCount, response,
    cost: priced ? cost : null, priced, estimated,
    duration: durationCount ? duration : null, durationCount,
    tools, mcp, errors, logged
  }
}

const liveTurnKey = row => Number.isInteger(row.turn) && row.turn >= 0 ? String(row.turn) : 'none'

function estimatePace(all, capacity) {
  if (!capacity || !(capacity.limit > 0) || !(capacity.used >= 0)) return null
  const free = Math.max(0, capacity.limit - capacity.used)
  const chrono = [...all].sort((a, b) => (a.step ?? 0) - (b.step ?? 0) || (a.at ?? 0) - (b.at ?? 0))
  let start = 0
  for (let i = chrono.length - 1; i >= 0; i--) {
    if (chrono[i].checkpoint) { start = i + 1; break }
  }
  const turnPeaks = new Map()
  for (let i = start; i < chrono.length; i++) {
    const row = chrono[i]
    if (!Number.isInteger(row.turn) || row.turn <= 0) continue
    const totalIn = (row.input || 0) + (row.cache || 0)
    if (totalIn > (turnPeaks.get(row.turn) || 0)) turnPeaks.set(row.turn, totalIn)
  }
  const ordered = [...turnPeaks.entries()].sort((a, b) => a[0] - b[0]).map(([, peak]) => peak)
  if (!ordered.length || capacity.used < ordered[ordered.length - 1] * 0.7) return null
  const deltas = []
  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i] < ordered[i - 1] * 0.7) { deltas.length = 0; continue }
    const diff = ordered[i] - ordered[i - 1]
    if (diff > 0) deltas.push(diff)
  }
  if (!deltas.length) return null
  const recent = deltas.slice(-5).sort((a, b) => a - b)
  const mid = recent.length >> 1
  const growthPerTurn = recent.length % 2
    ? recent[mid]
    : Math.round((recent[mid - 1] + recent[mid]) / 2)
  if (!(growthPerTurn > 0)) return null
  return { growthPerTurn, turnsLeft: Math.max(0, Math.floor(free / growthPerTurn)) }
}

// Only the active chat's numeric metrics and scrubbed call rows go to the UI.
export function pageLiveUsage(live, page = 0, size = 8) {
  if (!live) return null
  const all = live.entries || []
  const pages = Math.max(1, Math.ceil(all.length / size))
  const current = Number.isSafeInteger(page) && page >= 0 ? Math.min(page, pages - 1) : 0
  const entries = all.slice(current * size, (current + 1) * size)
  const byTurn = new Map()
  for (const row of all) {
    const k = liveTurnKey(row)
    let arr = byTurn.get(k)
    if (!arr) { arr = []; byTurn.set(k, arr) }
    arr.push(row)
  }
  const summary = { ...rollupEntries(all), turns: byTurn.size }
  const turnTotals = {}
  for (const row of entries) {
    const k = liveTurnKey(row)
    if (!Object.hasOwn(turnTotals, k)) turnTotals[k] = rollupEntries(byTurn.get(k))
  }
  const spark = all.slice(0, 14).reverse().map(row => {
    const totalIn = (row.input || 0) + (row.cache || 0)
    return {
      step: row.step,
      ttft: row.ttft ?? null,
      hit: totalIn > 0 ? Math.round((row.cache || 0) * 1000 / totalIn) / 10 : null,
      cost: row.cost ?? null
    }
  })
  const pace = estimatePace(all, live.capacity)
  const capacity = live.capacity ? { ...live.capacity, ...(pace ? { pace } : {}) } : null
  return {
    title: live.title, busy: live.busy, started: live.started, capacity,
    latest: all[0], page: current, pages,
    count: all.length, summary, turnTotals, spark,
    subagents: live.subagents || null, entries
  }
}

function summarizeChildSubagents(childRows, names, trajectorySummaries = null, childIds = []) {
  const active = new Set()
  const byAgent = new Map()
  const bucket = empty()
  for (const row of childRows) {
    active.add(row.session)
    add(bucket, row)
    const agent = names.get(row.session)?.agent || 'subagent'
    let entry = byAgent.get(agent)
    if (!entry) {
      entry = { agent, sessions: new Set(), steps: 0, cost: 0, priced: 0 }
      byAgent.set(agent, entry)
    }
    entry.sessions.add(row.session)
    entry.steps++
    if (row.cost != null) { entry.cost += row.cost; entry.priced++ }
  }
  let running = 0
  if (trajectorySummaries) {
    for (const cid of childIds) {
      if (trajectorySummaries[cid]?.status === 'CASCADE_RUN_STATUS_RUNNING') running++
    }
  }
  if (!bucket.count && !running) return null
  const agents = [...byAgent.values()]
    .map(a => ({ agent: a.agent, count: a.sessions.size, steps: a.steps, cost: a.priced ? a.cost : null }))
    .sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1) || b.steps - a.steps)
    .slice(0, 4)
  return {
    count: active.size, running, steps: bucket.count,
    input: bucket.input, cache: bucket.cache, output: bucket.output,
    thinking: bucket.thinkingCount ? bucket.thinking : null,
    response: bucket.response,
    cost: bucket.priced ? bucket.cost : null,
    priced: bucket.priced, estimated: bucket.estimated,
    agents
  }
}

export async function conversationUsage(session, port = '') {
  try {
    if (!/^[a-f0-9-]{36}$/i.test(session)) return null
    const names = sessionNames()
    const childIds = findDescendants(session, names)
    let client = null
    if (port) {
      client = { call: hubClient(port, 2500), keyPort: String(port) }
      if (!client.call) client = null
    } else {
      let index = await hubIndex()
      let found = index.sessions.get(session)
      if (!found && Date.now() - hubIndex.lastAt > 800) {
        index = await hubIndex(true)
        found = index.sessions.get(session)
      }
      if (found) client = { call: makeHubCall(found.client, 2500), keyPort: found.client.port }
      else if (index.liveClients.length) client = { call: makeHubCall(index.liveClients[0], 2500), keyPort: index.liveClients[0].port }
    }
    if (client) {
      const { trajectorySummaries } = await client.call('GetAllCascadeTrajectories', {})
      const summary = trajectorySummaries?.[session]
      if (summary?.stepCount) {
        const { stepCount, lastModifiedTime, status, lastUserInputTime } = summary
        const title = summary.annotations?.title || ''
        const key = client.keyPort + '/' + session
        const subStamp = childIds.map(cid => {
          const ts = trajectorySummaries?.[cid]
          return ts ? cid.slice(0, 8) + ':' + ts.stepCount + '/' + ts.lastModifiedTime + '/' + ts.status : cid.slice(0, 8)
        }).join(',')
        const stamp = [stepCount, lastModifiedTime, status, lastUserInputTime, title, subStamp].join('/')
        const cached = windows.get(key)
        if (cached?.stamp === stamp && Date.now() < cached.until) return cached.data
        const busy = status === 'CASCADE_RUN_STATUS_RUNNING'
        const capacity = await fetchMetadata(client.call, session, cached?.data)
        hydratedStamp.set(session, stepCount + '/' + lastModifiedTime)
        const rows = scan(0, session).rows.reverse()
        const { targets } = summarize(rows)
        const entries = rows.map(row => detail(row, targets))
        const childRows = childIds.length ? scan(0, new Set(childIds)).rows : []
        const subagents = childIds.length ? summarizeChildSubagents(childRows, names, trajectorySummaries, childIds) : null
        const data = { title, capacity, busy, started: Date.parse(lastUserInputTime), subagents, entries }
        const now = Date.now()
        for (const [k, entry] of windows) if (now >= entry.until) windows.delete(k)
        windows.set(key, { stamp, until: now + (busy || subagents?.running ? 2500 : 30000), data })
        return data
      }
    }
    const rows = scan(0, session).rows.reverse()
    if (!rows.length) return null
    const { targets } = summarize(rows)
    const title = names.get(session)?.title || ''
    const childRows = childIds.length ? scan(0, new Set(childIds)).rows : []
    const subagents = childIds.length ? summarizeChildSubagents(childRows, names, null, childIds) : null
    return { title, capacity: null, busy: false, started: rows[0].at, subagents, entries: rows.map(row => detail(row, targets)) }
  } catch {
    // Older or restarting hubs may still have readable token logs.
    return null
  }
}

export function createHubIndex({
  discoverFn = discoverDaemonClients,
  callFactory = client => makeHubCall(client, 2000),
  cacheTtlMs = 3000,
  backoffMs = hubDeadBackoffMs,
  now = () => Date.now()
} = {}) {
  let cache = { at: 0, until: 0, sessions: new Map(), liveClients: [] }
  const dead = new Map()
  async function query(force = false, { bypassCooldown = false } = {}) {
    const ts = now()
    if (!force && ts < cache.until) return cache
    const sessions = new Map()
    const liveClients = []
    try {
      const clients = discoverFn()
      const seenKeys = new Set()
      const liveKeySet = new Set(cache.liveClients.map(c => `${c.host}:${c.port}:${c.csrfToken}`))
      const toProbe = []
      for (const client of clients) {
        const key = `${client.host}:${client.port}:${client.csrfToken}`
        seenKeys.add(key)
        const deadState = dead.get(key)
        if (!bypassCooldown && deadState && ts < deadState.until) continue
        toProbe.push({ client, key, wasLive: liveKeySet.has(key) })
      }
      for (const key of dead.keys()) {
        if (!seenKeys.has(key)) dead.delete(key)
      }
      toProbe.sort((a, b) => Number(b.wasLive) - Number(a.wasLive))
      await Promise.all(toProbe.map(async ({ client, key }) => {
        try {
          const call = callFactory(client)
          const { trajectorySummaries } = await call('GetAllCascadeTrajectories', {})
          dead.delete(key)
          liveClients.push(client)
          for (const [id, summary] of Object.entries(trajectorySummaries || {})) {
            if (summary?.stepCount) {
              sessions.set(id, { client, port: client.port, stamp: summary.stepCount + '/' + summary.lastModifiedTime })
            }
          }
        } catch {
          const prev = dead.get(key)
          const tries = prev ? prev.tries + 1 : 1
          const delay = backoffMs[Math.min(tries - 1, backoffMs.length - 1)]
          dead.set(key, { tries, until: now() + delay })
        }
      }))
    } catch {}
    const finished = now()
    cache = { at: finished, until: finished + cacheTtlMs, sessions, liveClients }
    return cache
  }
  return Object.defineProperties(query, {
    lastAt: { get: () => cache.at },
    deadCount: { get: () => dead.size }
  })
}
const hubIndex = createHubIndex()

const QUOTA_TTL_MS = 25_000
const QUOTA_ERR_TTL_MS = 6_000
const QUOTA_GROUP_STALE_MS = 5 * 60_000
const QUOTA_RPC_GRACE_MS = 90_000
const quotaCache = new Map()

function clamp01(n) {
  return Math.max(0, Math.min(1, n))
}

function finiteNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function parseTimestampMs(val) {
  if (val == null || val === '') return null
  if (typeof val === 'string') {
    const ms = Date.parse(val)
    return Number.isFinite(ms) ? ms : null
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val < 1e12 ? Math.round(val * 1000) : Math.round(val)
  }
  if (typeof val === 'object') {
    const sec = finiteNumber(val.seconds)
    if (sec != null && sec > 0) {
      const nanos = finiteNumber(val.nanos) || 0
      return Math.round(sec * 1000 + nanos / 1e6)
    }
  }
  return null
}

function parseQuotaFraction(obj, resetAt) {
  if (!obj || typeof obj !== 'object') return null
  const remFrac = finiteNumber(obj.remainingFraction ?? obj.remaining_fraction ?? obj.fractionRemaining)
  if (remFrac != null) return clamp01(remFrac)
  const remPct = finiteNumber(obj.remainingPercent ?? obj.remaining_percent ?? obj.remainingPercentage ?? obj.remaining_percentage)
  if (remPct != null) return clamp01(remPct / 100)
  const usedFrac = finiteNumber(obj.usedFraction ?? obj.used_fraction)
  if (usedFrac != null) return clamp01(1 - usedFrac)
  const usedPct = finiteNumber(obj.usedPercent ?? obj.used_percent ?? obj.usedPercentage ?? obj.used_percentage)
  if (usedPct != null) return clamp01(1 - usedPct / 100)
  // Proto3 omits 0.0 float values; an active resetTime or exhausted flag indicates 0% remaining.
  if (obj.isExhausted === true || obj.is_exhausted === true || obj.exhausted === true || resetAt != null) return 0
  return null
}

function classifyQuotaWindow(raw) {
  const hay = [
    raw?.window, raw?.windowType, raw?.window_type,
    raw?.bucketId, raw?.bucket_id, raw?.id,
    raw?.displayName, raw?.display_name, raw?.label, raw?.period
  ].filter(Boolean).join(' ').toLowerCase()
  if (/(?:^|[^a-z0-9])(?:5h|5[-_\s]?hour|five[-_\s]?hour|short[-_\s]?term)(?:[^a-z0-9]|$)|5h|five_?hour/.test(hay)) return '5h'
  if (/(?:^|[^a-z0-9])(?:weekly|week|7d|7[-_\s]?day|seven[-_\s]?day)(?:[^a-z0-9]|$)|weekly/.test(hay)) return 'weekly'
  return 'other'
}

function inferModelFamily(label) {
  const s = String(label || '')
  if (/gemini|orchestrator/i.test(s)) return 'Gemini Models'
  if (/claude|anthropic|gpt|openai|oss|3p/i.test(s)) return 'Claude & GPT'
  return 'Other Models'
}

function quotaGroupKey(name) {
  const s = String(name || '').trim()
  if (/gemini|orchestrator/i.test(s)) return 'gemini'
  if (/claude|anthropic|gpt|openai|oss|3p/i.test(s)) return '3p'
  return s.toLowerCase()
}

const familyRank = name => /gemini|orchestrator/i.test(name) ? 0 : /claude|gpt|3p/i.test(name) ? 1 : 2
const windowRank = w => w === '5h' ? 0 : w === 'weekly' ? 1 : 2
const PRIMARY_QUOTA_FAMILIES = new Set(['gemini', '3p'])
const quotaBucketKey = b => (b.window === '5h' || b.window === 'weekly') ? b.window : String(b.id || b.label || b.window)
const cloneQuotaGroup = g => ({
  ...g,
  models: Array.isArray(g.models) ? g.models.slice() : [],
  buckets: Array.isArray(g.buckets) ? g.buckets.map(b => ({ ...b })) : []
})

function isGeminiQuotaGroup(g) {
  if (!g || typeof g !== 'object') return false
  const key = quotaGroupKey(g.name)
  if (key === 'gemini') return true
  if (key === '3p') return false
  if (Array.isArray(g.models) && g.models.some(m => /gemini|orchestrator/i.test(String(m || '')))) return true
  return Array.isArray(g.buckets) && g.buckets.some(b => /gemini|orchestrator/i.test(String(b?.id || '')))
}

function sameQuotaPlan(a, b) {
  if (!a || !b) return true
  if (Boolean(a.isWorkspace) !== Boolean(b.isWorkspace)) return false
  if (a.tierId && b.tierId && a.tierId !== b.tierId) return false
  if (a.name && b.name && a.name !== b.name) return false
  return true
}

function buildQuotaSummary(groups, credits) {
  const activeGroups = groups.filter(g => g.buckets.some(b => b.remaining != null))
  const geminiGroups = activeGroups.filter(isGeminiQuotaGroup)
  const summaryGroups = geminiGroups.length ? geminiGroups : activeGroups
  const summaryBuckets = []
  for (const g of summaryGroups) {
    for (const b of g.buckets) {
      if (b.remaining != null) summaryBuckets.push({ ...b, group: g.name })
    }
  }
  const pickTightest = list => list.slice().sort((a, b) =>
    a.remaining - b.remaining || (a.resetAt ?? Infinity) - (b.resetAt ?? Infinity) || familyRank(a.group) - familyRank(b.group)
  )[0] || null

  const fiveHour = summaryBuckets.filter(b => b.window === '5h')
  const weekly = summaryBuckets.filter(b => b.window === 'weekly')
  let short = pickTightest(fiveHour)
  let long = pickTightest(weekly)

  if (!short && !long && summaryBuckets.length) {
    if (summaryGroups.length >= 2) {
      const g0 = summaryGroups[0].buckets.filter(b => b.remaining != null)
      const g1 = summaryGroups[1].buckets.filter(b => b.remaining != null)
      if (g0.length) short = { ...pickTightest(g0.map(b => ({ ...b, group: summaryGroups[0].name }))), window: 'pool' }
      if (g1.length) long = { ...pickTightest(g1.map(b => ({ ...b, group: summaryGroups[1].name }))), window: 'pool' }
    } else {
      const g0 = summaryGroups[0].buckets.filter(b => b.remaining != null).map(b => ({ ...b, group: summaryGroups[0].name }))
      if (g0[0]) short = { ...g0[0], window: 'pool' }
      if (g0[1]) long = { ...g0[1], window: 'pool' }
    }
  }

  let binding = long?.window === 'weekly'
    ? long.remaining
    : (summaryBuckets.length ? Math.min(...summaryBuckets.map(b => b.remaining)) : null)
  if (binding == null && credits?.available != null && credits?.monthly > 0) {
    binding = clamp01(credits.available / credits.monthly)
  }

  return {
    short: short ? { remaining: short.remaining, resetAt: short.resetAt, group: short.group, label: short.label, window: short.window } : null,
    long: long ? { remaining: long.remaining, resetAt: long.resetAt, group: long.group, label: long.label, window: long.window } : null,
    binding,
    exhausted: binding != null && binding <= 0
  }
}

function extractSummaryGroups(raw) {
  if (!raw || typeof raw !== 'object') return []
  const root = raw.response || raw.quotaSummary || raw.quota_summary || raw
  const list = root.groups || root.quotaGroups || root.quota_groups || root.modelGroups || root.model_groups
  if (!Array.isArray(list)) {
    const flat = root.buckets || root.quotaBuckets || root.quota_buckets
    if (!Array.isArray(flat) || !flat.length) return []
    const byFam = new Map()
    for (const b of flat) {
      if (!b || typeof b !== 'object') continue
      const resetAt = parseTimestampMs(b.resetTime ?? b.reset_time ?? b.resetAt ?? b.reset_at)
      const remaining = parseQuotaFraction(b, resetAt)
      if (remaining == null && resetAt == null) continue
      const fam = inferModelFamily(b.groupName || b.modelId || b.displayName || b.bucketId || '')
      const win = classifyQuotaWindow(b)
      const label = String(b.displayName || b.display_name || b.label || '').trim()
        || (win === '5h' ? '5-hour limit' : win === 'weekly' ? 'Weekly limit' : 'Quota')
      let entry = byFam.get(fam)
      if (!entry) { entry = { name: fam, description: '', models: [], buckets: [] }; byFam.set(fam, entry) }
      entry.buckets.push({ id: String(b.bucketId || b.bucket_id || b.id || win), label, window: win, remaining, resetAt })
    }
    const groups = [...byFam.values()].filter(g => g.buckets.length)
    for (const g of groups) g.buckets.sort((a, b) => windowRank(a.window) - windowRank(b.window) || (a.remaining ?? 2) - (b.remaining ?? 2))
    groups.sort((a, b) => familyRank(a.name) - familyRank(b.name))
    return groups
  }
  const groups = []
  for (const g of list) {
    if (!g || typeof g !== 'object') continue
    const name = String(g.displayName || g.display_name || g.name || g.groupName || g.group_name || '').trim() || 'Model Quota'
    const rawDesc = String(g.description || '').trim()
    const rawModels = g.models || g.modelNames || g.model_names
    const models = Array.isArray(rawModels)
      ? rawModels.map(m => typeof m === 'string' ? m.trim() : String(m?.label || m?.displayName || '').trim()).filter(Boolean).slice(0, 8)
      : []
    const rawBuckets = g.buckets || g.quotaBuckets || g.quota_buckets || []
    const buckets = []
    if (Array.isArray(rawBuckets)) {
      for (const b of rawBuckets) {
        if (!b || typeof b !== 'object') continue
        const resetAt = parseTimestampMs(b.resetTime ?? b.reset_time ?? b.resetAt ?? b.reset_at)
        const remaining = parseQuotaFraction(b, resetAt)
        if (remaining == null && resetAt == null) continue
        const win = classifyQuotaWindow(b)
        const label = String(b.displayName || b.display_name || b.label || '').trim()
          || (win === '5h' ? '5-hour limit' : win === 'weekly' ? 'Weekly limit' : 'Quota')
        buckets.push({
          id: String(b.bucketId || b.bucket_id || b.id || win),
          label,
          window: win,
          remaining,
          resetAt
        })
      }
    }
    if (!buckets.length) continue
    buckets.sort((a, b) => windowRank(a.window) - windowRank(b.window) || (a.remaining ?? 2) - (b.remaining ?? 2))
    groups.push({ name, description: rawDesc.slice(0, 140), models, buckets })
  }
  groups.sort((a, b) => familyRank(a.name) - familyRank(b.name))
  return groups
}

function extractModelConfigGroups(configs) {
  if (!Array.isArray(configs) || !configs.length) return []
  const byFamily = new Map()
  for (const cfg of configs) {
    if (!cfg || typeof cfg !== 'object') continue
    const q = cfg.quotaInfo || cfg.quota_info
    if (!q || typeof q !== 'object') continue
    const label = String(cfg.label || cfg.displayName || cfg.modelOrAlias?.model || cfg.modelOrAlias?.alias || '').trim()
    if (!label) continue
    const family = inferModelFamily(label)
    let fam = byFamily.get(family)
    if (!fam) {
      fam = { name: family, pools: new Map(), models: new Set() }
      byFamily.set(family, fam)
    }
    fam.models.add(label)
    const nestedBuckets = q.buckets || q.quotaBuckets || q.quota_buckets
    const dualEntries = []
    if (q.fiveHour || q.five_hour || q.shortTerm) dualEntries.push({ ...(q.fiveHour || q.five_hour || q.shortTerm), window: '5h' })
    if (q.weekly || q.weeklyQuota || q.longTerm) dualEntries.push({ ...(q.weekly || q.weeklyQuota || q.longTerm), window: 'weekly' })
    const structured = Array.isArray(nestedBuckets) && nestedBuckets.length ? nestedBuckets : dualEntries
    if (structured.length) {
      for (const b of structured) {
        const resetAt = parseTimestampMs(b.resetTime ?? b.reset_time ?? b.resetAt ?? b.reset_at)
        const remaining = parseQuotaFraction(b, resetAt)
        if (remaining == null && resetAt == null) continue
        const win = classifyQuotaWindow(b)
        const key = `${win}|${remaining == null ? 'x' : Math.round(remaining * 1000)}|${resetAt || 0}`
        let pool = fam.pools.get(key)
        if (!pool) {
          pool = {
            id: String(b.bucketId || b.bucket_id || win),
            label: String(b.displayName || b.display_name || b.label || '').trim()
              || (win === '5h' ? '5-hour limit' : win === 'weekly' ? 'Weekly limit' : 'Quota'),
            window: win,
            remaining,
            resetAt,
            models: []
          }
          fam.pools.set(key, pool)
        }
        if (!pool.models.includes(label)) pool.models.push(label)
      }
      continue
    }
    const resetAt = parseTimestampMs(q.resetTime ?? q.reset_time ?? q.resetAt ?? q.reset_at)
    const remaining = parseQuotaFraction(q, resetAt)
    if (remaining == null && resetAt == null) continue
    const win = classifyQuotaWindow(q)
    const key = `${win}|${remaining == null ? 'x' : Math.round(remaining * 1000)}|${resetAt || 0}`
    let pool = fam.pools.get(key)
    if (!pool) {
      pool = { id: win + '-' + fam.pools.size, label: '', window: win, remaining, resetAt, models: [] }
      fam.pools.set(key, pool)
    }
    if (!pool.models.includes(label)) pool.models.push(label)
  }
  const groups = []
  for (const fam of byFamily.values()) {
    const pools = [...fam.pools.values()]
    if (!pools.length) continue
    pools.sort((a, b) => windowRank(a.window) - windowRank(b.window) || (a.remaining ?? 2) - (b.remaining ?? 2))
    const multiOther = pools.filter(p => p.window === 'other').length > 1
    const buckets = pools.map(p => ({
      id: p.id,
      label: p.label || (p.window === '5h' ? '5-hour limit' : p.window === 'weekly' ? 'Weekly limit'
        : multiOther ? p.models.slice(0, 2).join(' / ') : 'Remaining quota'),
      window: p.window,
      remaining: p.remaining,
      resetAt: p.resetAt
    }))
    groups.push({
      name: fam.name,
      description: '',
      models: [...fam.models].slice(0, 8),
      buckets
    })
  }
  groups.sort((a, b) => familyRank(a.name) - familyRank(b.name))
  return groups
}

function parseCreditEntryAmount(entry) {
  if (!entry || typeof entry !== 'object') return null
  const amount = finiteNumber(
    entry.creditAmount ?? entry.credit_amount ??
    entry.remainingCredits ?? entry.remaining_credits ??
    entry.availableCredits ?? entry.available_credits ??
    entry.amount ?? entry.balance ?? entry.remaining ?? entry.available
  )
  if (amount != null) return Math.max(0, amount)
  // Proto3 omits 0 for int64 creditAmount when a typed credit bucket exists with zero balance.
  if (entry.creditType || entry.credit_type ||
      entry.minimumCreditAmountForUsage != null || entry.minimum_credit_amount_for_usage != null) {
    return 0
  }
  return null
}

function parseCreditBalance(raw) {
  if (raw == null) return null
  if (Array.isArray(raw)) {
    if (!raw.length) return null
    let total = 0
    let found = false
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const type = String(item.creditType || item.credit_type || '').toUpperCase()
      if (/PROMPT|FLOW/.test(type)) continue
      const amount = parseCreditEntryAmount(item)
      if (amount == null) continue
      total += amount
      found = true
    }
    return found ? total : null
  }
  const direct = finiteNumber(raw)
  if (direct != null) return Math.max(0, direct)
  if (typeof raw === 'object') return parseCreditEntryAmount(raw)
  return null
}

function extractCredits(quotaRoot, userStatus, userTier, planStatus, planInfo) {
  // Ignore legacy Codeium/Windsurf planStatus.availablePromptCredits and
  // planInfo.monthlyPromptCredits placeholders (e.g. 500 / 50,000), which do not
  // represent actual Google One / Antigravity AI credits.
  const tierCredits = parseCreditBalance(userTier.availableCredits ?? userTier.available_credits)
  const quotaCredits =
    parseCreditBalance(userStatus.availableCredits ?? userStatus.available_credits) ??
    parseCreditBalance(quotaRoot.availableAiCredits ?? quotaRoot.available_ai_credits) ??
    parseCreditBalance(quotaRoot.availableCredits ?? quotaRoot.available_credits) ??
    parseCreditBalance(quotaRoot.creditBalance ?? quotaRoot.credit_balance ?? quotaRoot.aiCredits ?? quotaRoot.ai_credits)
  const planCredits =
    parseCreditBalance(planStatus.availableAiCredits ?? planStatus.available_ai_credits) ??
    parseCreditBalance(planStatus.availableCredits ?? planStatus.available_credits)
  const availCredits = tierCredits ?? quotaCredits ?? planCredits
  const monthlyCredits = (tierCredits == null && quotaCredits == null && planCredits != null)
    ? finiteNumber(
      planInfo.monthlyAiCredits ?? planInfo.monthly_ai_credits ??
      planInfo.monthlyCredits ?? planInfo.monthly_credits
    )
    : null
  const overageRaw =
    userStatus.overageEnabled ?? userStatus.overage_enabled ??
    userStatus.enableAiCreditOverages ?? userStatus.enable_ai_credit_overages ??
    userTier.overageEnabled ?? userTier.overage_enabled ??
    planStatus.overageEnabled ?? planStatus.overage_enabled ??
    planStatus.enableAiCreditOverages ?? planStatus.enable_ai_credit_overages ??
    quotaRoot.overageEnabled ?? quotaRoot.overage_enabled ??
    quotaRoot.enableAiCreditOverages ?? quotaRoot.enable_ai_credit_overages
  const overageEnabled = typeof overageRaw === 'boolean' ? overageRaw : null
  if (availCredits == null && overageEnabled == null) return null
  return {
    available: availCredits != null ? Math.max(0, Math.round(availCredits)) : null,
    monthly: monthlyCredits != null && monthlyCredits > 0 ? Math.round(monthlyCredits) : null,
    overageEnabled
  }
}

function extractBankedResets(quotaRoot, userStatus) {
  const candidates = [
    quotaRoot?.bankedResets, quotaRoot?.banked_resets, quotaRoot?.availableBankedResets,
    quotaRoot?.resetVault, userStatus?.bankedResets, userStatus?.banked_resets,
    userStatus?.availableBankedResets, userStatus?.planStatus?.bankedResets
  ]
  for (const raw of candidates) {
    if (raw == null) continue
    const direct = finiteNumber(raw)
    if (direct != null && direct >= 0) return Math.floor(direct)
    if (typeof raw === 'object') {
      const nested = finiteNumber(raw.available ?? raw.remaining ?? raw.count ?? raw.total)
      if (nested != null && nested >= 0) return Math.floor(nested)
    }
  }
  return null
}

function normalizeQuotaParts(quotaRes = null, statusRes = null, configsRes = null, now = Date.now(), prev = null, {
  groupStaleMs = QUOTA_GROUP_STALE_MS,
  rpcGraceMs = QUOTA_RPC_GRACE_MS
} = {}) {
  const quotaRoot = quotaRes && typeof quotaRes === 'object'
    ? (quotaRes.response || quotaRes.quotaSummary || quotaRes.quota_summary || quotaRes)
    : {}
  const userStatus = statusRes && typeof statusRes === 'object'
    ? (statusRes.userStatus || statusRes.user_status || statusRes)
    : {}
  const statusSummaryGroups = extractSummaryGroups(userStatus.quotaSummary || userStatus.quota_summary || userStatus)
  const rawSummaryGroups = extractSummaryGroups(quotaRes)
  const summaryGroups = rawSummaryGroups.length ? rawSummaryGroups : statusSummaryGroups
  const configs = userStatus.cascadeModelConfigData?.clientModelConfigs
    || userStatus.cascade_model_config_data?.client_model_configs
    || configsRes?.clientModelConfigs
    || configsRes?.client_model_configs
    || []
  const configGroups = extractModelConfigGroups(configs)

  const userTier = userStatus.userTier || userStatus.user_tier || {}
  const planStatus = userStatus.planStatus || userStatus.plan_status || {}
  const planInfo = planStatus.planInfo || planStatus.plan_info || {}
  const planName = String(
    userTier.name || planInfo.planName || planInfo.plan_name || quotaRoot.planName || quotaRoot.tierName || ''
  ).trim().slice(0, 64)
  const tierId = String(userTier.id || planInfo.teamsTier || planInfo.teams_tier || '').trim().slice(0, 64)
  const isWorkspace = Boolean(
    quotaRoot.isWorkspace || quotaRoot.sharedQuota || userStatus.isWorkspace ||
    /team|workspace|enterprise|payg|starter/i.test(planName + ' ' + tierId)
  )
  let plan = (planName || tierId) ? { name: planName || tierId, tierId, isWorkspace } : null

  let credits = extractCredits(quotaRoot, userStatus, userTier, planStatus, planInfo)

  let bankedResets = extractBankedResets(quotaRoot, userStatus)

  const prevData = prev?.data || null
  const prevSeen = prev?.seenGroups instanceof Map ? prev.seenGroups : null
  const planMatches = sameQuotaPlan(prevData?.plan ?? prev?.lastPlan, plan)
  const allowCarryOver = Boolean(prevSeen?.size && planMatches && !plan?.isWorkspace)
  let partial = false

  // Hold recent plan/credits if GetUserStatus transiently fails while RetrieveUserQuotaSummary succeeds.
  const hasPrevStatus = Boolean(prevData && prev?.at != null && now - prev.at <= rpcGraceMs && planMatches)
  if (!statusRes && quotaRes && hasPrevStatus) {
    if (!plan && prevData.plan) { plan = prevData.plan; partial = true }
    if (!credits && prevData.credits) { credits = prevData.credits; partial = true }
    if (bankedResets == null && prevData.bankedResets != null) { bankedResets = prevData.bankedResets; partial = true }
  }

  const nextSeen = new Map()
  if (allowCarryOver) {
    for (const [gk, entry] of prevSeen) {
      if (now - entry.asOf <= groupStaleMs) nextSeen.set(gk, entry)
    }
  }

  let groups = []
  if (summaryGroups.length) {
    const byKey = new Map()
    for (const rawGroup of summaryGroups) {
      const g = cloneQuotaGroup(rawGroup)
      const gk = quotaGroupKey(g.name)
      const prevEntry = nextSeen.get(gk)
      const bucketAsOf = {}
      for (const b of g.buckets) bucketAsOf[quotaBucketKey(b)] = now
      // Preserve a transiently omitted 5h/weekly bucket inside a structured group if still fresh and un-reset.
      if (prevEntry?.structured && now - prevEntry.asOf <= groupStaleMs) {
        const present = new Set(g.buckets.map(quotaBucketKey))
        for (const pb of prevEntry.group.buckets) {
          const bk = quotaBucketKey(pb)
          if ((pb.window !== '5h' && pb.window !== 'weekly') || present.has(bk)) continue
          const bAge = prevEntry.bucketAsOf?.[bk] ?? prevEntry.asOf
          if (now - bAge > groupStaleMs) continue
          if (pb.resetAt != null && pb.resetAt <= now) continue
          g.buckets.push({ ...pb })
          bucketAsOf[bk] = bAge
          partial = true
        }
        g.buckets.sort((a, b) => windowRank(a.window) - windowRank(b.window) || (a.remaining ?? 2) - (b.remaining ?? 2))
      }
      byKey.set(gk, g)
      nextSeen.set(gk, { group: cloneQuotaGroup(g), asOf: now, structured: true, bucketAsOf })
    }
    // 1. Carry over recently-seen structured groups transiently omitted by RetrieveUserQuotaSummary.
    for (const [gk, entry] of nextSeen) {
      if (byKey.has(gk) || !entry.structured) continue
      byKey.set(gk, cloneQuotaGroup(entry.group))
      partial = true
    }
    // 2. Cold-start / expired-cache defense: fill any missing primary model family from GetUserStatus configs.
    for (const cg of configGroups) {
      const gk = quotaGroupKey(cg.name)
      if (!PRIMARY_QUOTA_FAMILIES.has(gk) || byKey.has(gk)) continue
      byKey.set(gk, cloneQuotaGroup(cg))
      partial = true
    }
    groups = [...byKey.values()]
  } else {
    // RetrieveUserQuotaSummary returned no groups (failed, timed out, or empty).
    // Hold recent structured 5h/weekly groups during a brief outage instead of downgrading to flat configs.
    const freshStructured = allowCarryOver && statusRes && !configsRes
      ? [...nextSeen.values()].filter(e => e.structured && now - e.asOf <= rpcGraceMs)
      : []
    if (freshStructured.length) {
      groups = freshStructured.map(e => cloneQuotaGroup(e.group))
      partial = true
    } else if (configGroups.length) {
      const byKey = new Map()
      for (const rawGroup of configGroups) {
        const g = cloneQuotaGroup(rawGroup)
        const gk = quotaGroupKey(g.name)
        byKey.set(gk, g)
        const prevEntry = nextSeen.get(gk)
        if (!prevEntry?.structured) {
          nextSeen.set(gk, { group: cloneQuotaGroup(g), asOf: now, structured: false, bucketAsOf: {} })
        }
      }
      for (const [gk, entry] of nextSeen) {
        if (byKey.has(gk)) continue
        byKey.set(gk, cloneQuotaGroup(entry.group))
        partial = true
      }
      groups = [...byKey.values()]
    } else if (allowCarryOver && (quotaRes || statusRes || configsRes) && nextSeen.size) {
      groups = [...nextSeen.values()].map(e => cloneQuotaGroup(e.group))
      partial = true
    }
  }

  groups.sort((a, b) => familyRank(a.name) - familyRank(b.name))
  if (!groups.length && !plan && !credits && bankedResets == null) {
    return { data: null, seenGroups: nextSeen, partial: false }
  }

  const data = {
    asOf: now,
    plan,
    groups,
    credits,
    bankedResets,
    summary: buildQuotaSummary(groups, credits)
  }
  if (partial) data.partial = true
  return { data, seenGroups: nextSeen, partial }
}

// Scrub all PII (email, personal name, userId, URLs) before returning quota state.
export function normalizeQuotaSummary(quotaRes = null, statusRes = null, configsRes = null, now = Date.now()) {
  return normalizeQuotaParts(quotaRes, statusRes, configsRes, now).data
}

export async function quotaUsage(port = '', {
  force = false,
  hubClientFn = hubClient,
  hubIndexFn = hubIndex,
  cache = quotaCache,
  ttlMs = QUOTA_TTL_MS,
  errorTtlMs = QUOTA_ERR_TTL_MS,
  groupStaleMs = QUOTA_GROUP_STALE_MS,
  rpcGraceMs = QUOTA_RPC_GRACE_MS,
  now = () => Date.now()
} = {}) {
  const key = String(port || 'auto')
  const ts = now()
  const cached = cache.get(key)
  if (!force && cached && ts < cached.until) return cached.data
  try {
    let call = null
    if (port) {
      call = hubClientFn(port, 3000)
    } else {
      let index = await hubIndexFn()
      if (!index.liveClients.length) index = await hubIndexFn(true)
      if (index.liveClients.length) call = makeHubCall(index.liveClients[0], 3000)
    }
    if (!call) {
      cache.set(key, {
        at: cached?.at ?? ts,
        until: ts + errorTtlMs,
        data: null,
        lastPlan: cached?.data?.plan ?? cached?.lastPlan ?? null,
        seenGroups: cached?.seenGroups,
        partialStreak: 0
      })
      return null
    }
    const [qRes, sRes] = await Promise.allSettled([
      call('RetrieveUserQuotaSummary', {}),
      call('GetUserStatus', {})
    ])
    const quotaRes = qRes.status === 'fulfilled' ? qRes.value : null
    const statusRes = sRes.status === 'fulfilled' ? sRes.value : null
    let configsRes = null
    const opts = { groupStaleMs, rpcGraceMs }
    const preliminary = normalizeQuotaParts(quotaRes, statusRes, null, ts, cached, opts)
    if (!preliminary.data?.groups?.length) {
      try { configsRes = await call('GetCommandModelConfigs', {}) } catch {}
    }
    const result = configsRes
      ? normalizeQuotaParts(quotaRes, statusRes, configsRes, ts, cached, opts)
      : preliminary
    const data = result.data
    const rpcRejected = qRes.status === 'rejected' || sRes.status === 'rejected'
    const partial = Boolean(data && (result.partial || rpcRejected))
    if (partial && !data.partial) data.partial = true
    const partialStreak = partial ? Math.min(5, (cached?.partialStreak || 0) + 1) : 0
    const nextTtl = !data ? errorTtlMs
      : partial ? Math.min(ttlMs, errorTtlMs * Math.min(4, partialStreak))
      : ttlMs
    cache.set(key, {
      at: data ? ts : (cached?.at ?? ts),
      until: ts + nextTtl,
      data,
      lastPlan: data?.plan ?? cached?.data?.plan ?? cached?.lastPlan ?? null,
      seenGroups: result.seenGroups,
      partialStreak
    })
    if (cache.size > 32) cache.delete(cache.keys().next().value)
    return data
  } catch {
    cache.set(key, {
      at: cached?.at ?? ts,
      until: ts + errorTtlMs,
      data: cached?.data ?? null,
      lastPlan: cached?.data?.plan ?? cached?.lastPlan ?? null,
      seenGroups: cached?.seenGroups,
      partialStreak: cached?.partialStreak || 0
    })
    return cached?.data ?? null
  }
}

async function hydrateSessions(sessionIds) {
  const index = await hubIndex()
  const targets = [...sessionIds].filter(id => {
    const info = index.sessions.get(id)
    if (info) return hydratedStamp.get(id) !== info.stamp
    return index.liveClients.length > 0 && !hydratedStamp.has(id)
  }).slice(0, 16)
  if (!targets.length) return
  await Promise.all(targets.map(async id => {
    const info = index.sessions.get(id)
    const client = info?.client || index.liveClients[0]
    if (!client) return
    try {
      await fetchMetadata(makeHubCall(client, 3000), id)
      hydratedStamp.set(id, info ? info.stamp : 'fallback')
    } catch {}
  }))
}

export async function diagnoseUsage() {
  const dirs = defaultDaemonDirs.map(dir => {
    try {
      const jsonFiles = readdirSync(dir).filter(f => f.endsWith('.json'))
      return { dir: basename(dirname(dir)) + '/' + basename(dir), exists: true, jsonFiles }
    } catch {
      return { dir: basename(dirname(dir)) + '/' + basename(dir), exists: false, jsonFiles: [] }
    }
  })
  const clients = discoverDaemonClients()
  const index = await hubIndex(true, { bypassCooldown: true })
  const [report, quota] = await Promise.all([
    usageAsync({ days: 1 }),
    quotaUsage('', { force: true }).catch(() => null)
  ])
  return {
    platform: process.platform,
    nodeVersion: process.version,
    envPresent: {
      lsAddress: Boolean(process.env.ANTIGRAVITY_LS_ADDRESS),
      hubAddress: Boolean(process.env.ANTIGRAVITY_HUB_ADDRESS),
      csrfToken: Boolean(process.env.ANTIGRAVITY_CSRF_TOKEN)
    },
    daemonDirs: dirs,
    clientsDiscovered: clients.map(({ host, port, source }) => ({ host, port, source })),
    liveClients: index.liveClients.map(({ host, port, source }) => ({ host, port, source })),
    indexedSessions: index.sessions.size,
    quota: quota ? {
      available: true,
      plan: quota.plan?.name || '',
      groups: quota.groups.length,
      bindingPct: quota.summary?.binding != null ? Math.round(quota.summary.binding * 100) : null
    } : { available: false },
    today: {
      calls: report.count,
      thinkingCount: report.thinkingCount,
      priced: report.priced,
      hasLedger: Boolean(statSync(ledger, { throwIfNoEntry: false }))
    }
  }
}

// Standard USD per million tokens: new input, cache reads, output. Sources in README.
const rates = new Map([
  ['gemini-4-neon', [3, .15, 15]],
  ['gemini-neon', [3, .15, 15]],
  ['gemini-4-carbon', [4, .20, 20]],
  ['gemini-carbon', [4, .20, 20]],
  ['gemini-4-hydrogen', [1.5, .075, 7.5]],
  ['gemini-hydrogen', [1.5, .075, 7.5]],
  ['gemini-helium', [1.5, .075, 7.5]],
  ['gemini-4-helium', [1.5, .075, 7.5]],
  ['gemini-4-argon', [4, .20, 20]],
  ['gemini-argon', [4, .20, 20]],
  ['gemini-3-8-flash', [.75, .075, 3.75]],
  ['gemini-3-7-flash', [.75, .075, 3.75]],
  ['gemini-3-6-flash', [.75, .075, 3.75]],
  ['gemini-3-1-pro', [2, .20, 12]],
  ['claude-opus-5-5', [4, .20, 20]],
  ['claude-sonnet-5-5', [2, .10, 10]]
])

const modelKeyOf = name => name
  ?.toLowerCase()
  .replace(/-(xhigh|extra[-_]?high|extra|high|medium|low|minimal|max)$/i, '')
  .replace(/(?:-(?:tiered|thinking|preview))+$/i, '')

const effortLabels = {
  xhigh: 'XHigh', 'extra high': 'Extra High', extra: 'Extra',
  high: 'High', medium: 'Medium', low: 'Low', minimal: 'Minimal', max: 'Max'
}

function displayModel(name) {
  if (!name) return ''
  const words = name
    .replace(/-tiered(?=-|$)/i, '')
    .replace(/(?<=[a-z]-)(\d{1,2})-(\d{1,2})(?=-|$)/gi, '$1.$2')
    .replace(/[-_]/g, ' ')
    .replace(/\b[a-z]/g, letter => letter.toUpperCase())
    .replace(/\bGpt\b/g, 'GPT')
  return words.replace(/ (Xhigh|Extra High|Extra|High|Medium|Low|Minimal|Max)$/i,
    (_, effort) => ' (' + effortLabels[effort.toLowerCase()] + ')')
}

function lookupRate(key) {
  if (!key) return null
  const norm = key.toLowerCase().replace(/(\d)\.(\d)/g, '$1-$2')
  return rates.get(norm) || rates.get(modelKeyOf(norm)) || null
}

function price(row) {
  if (row.cost != null) return row
  const rate = lookupRate(row.modelKey)
  if (!rate) return row
  const cost = (row.input * rate[0] + row.cache * rate[1] + row.output * rate[2]) / 1e6
  return { ...row, cost, source: 'estimate' }
}

// Short transcripts JSON-encode individual arguments and can truncate long arrays.
function argument(value) {
  if (typeof value !== 'string' || !['"', '['].includes(value[0])) return value
  try { return JSON.parse(value) } catch { return undefined }
}

function eventOf({ name, args = {} }) {
  const mcp = name.match(/^mcp__(.+?)__(.+)$/) || name.match(/^mcp_([^_]+)_(.+)$/)
  const service = mcp?.[1] || ''
  const tool = mcp?.[2] || name
  let action = ''
  let paths = []
  if (['read_file', 'write_file', 'edit_file'].includes(tool)) {
    action = tool.split('_')[0]
    paths = [argument(args.Path ?? args.path)]
  } else if (tool === 'fast_apply_edits') {
    action = 'edit'
    const edits = argument(args.edits)
    if (Array.isArray(edits)) paths = edits.map(edit => edit.path)
  } else if (tool === 'fast_quick_outline') {
    action = 'read'
    const listed = argument(args.paths)
    if (Array.isArray(listed)) paths = listed
  }
  const cwd = argument(args.cwd)
  const targets = paths.filter(p => typeof p === 'string' && p).map(p => cwd ? resolve(cwd, p) : normalize(p))
  return { name, tool, service, action, paths: [...new Set(targets)] }
}

function parseTranscript(text, session) {
  const rows = []
  const results = new Map()
  let incomplete = false
  let turn = 0
  let lastModelKey
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let row
    try { row = JSON.parse(line) } catch {
      incomplete = true
      continue
    }
    if (row.type === 'USER_INPUT') turn++
    if (row.type === 'GENERIC') results.set(row.step_index, row.status)
    if (row.input_tokens == null && row.output_tokens == null && row.cache_read_tokens == null) continue
    const modelKey = modelKeyOf(row.model) || (row.type === 'CHECKPOINT' ? lastModelKey : undefined)
    if (row.model) lastModelKey = modelKey
    rows.push({
      session, turn, step: row.step_index, at: Date.parse(row.created_at), model: displayModel(row.model),
      modelKey,
      input: row.input_tokens, cache: row.cache_read_tokens, output: row.output_tokens,
      checkpoint: row.type === 'CHECKPOINT', canceled: row.status === 'CANCELED',
      events: (row.tool_calls || []).map(call => eventOf(call))
    })
  }
  // In a parallel batch each following GENERIC step corresponds to one tool in order.
  for (const row of rows) {
    row.events.forEach((event, i) => {
      event.status = results.get(row.step + 1 + i) || 'UNKNOWN'
    })
  }
  return { rows, incomplete }
}

function parseLedger(text) {
  const rows = Object.values(JSON.parse(text).calls)
    .filter(call => call.status === 'final')
    .map(call => {
      const hasResponse = Number.isSafeInteger(call.responseTokens) && call.responseTokens >= 0
      const rawThinking = Number.isSafeInteger(call.thinkingTokens) && call.thinkingTokens >= 0 ? call.thinkingTokens : undefined
      const isClaude = /claude/i.test(call.modelKey || call.model || call.modelLabel || '')
      // Antigravity writes thinkingTokens: 0 without responseTokens for transcript-scanned and Claude rows.
      const thinking = rawThinking === 0 && call.outputTokens > 0 && (!hasResponse || isClaude) ? undefined : rawThinking
      return {
        session: call.cascadeId, step: call.stepIndex, at: call.timestamp,
        model: call.modelLabel || displayModel(call.model), modelKey: call.modelKey,
        input: call.inputTokens, cache: call.cacheReadTokens ?? call.cacheTokens, output: call.outputTokens,
        provisional: call.dateIsProvisional === true || call.dateSource === 'provisional',
        canceled: call.outcomeStatus === 'canceled', duration: call.durationSec, ttft: call.ttftSec,
        speed: call.tps,
        thinking,
        response: hasResponse ? call.responseTokens : undefined,
        ...(call.isPriced && Number.isFinite(call.costUSD) && call.costUSD >= 0
          ? { cost: call.costUSD, source: call.isEstimated ? 'ledgerEstimate' : 'ledger' } : {})
      }
    })
  return { rows }
}

function transcriptFile(id, brainDir = brain) {
  const logs = join(brainDir, id, '.system_generated', 'logs')
  const full = join(logs, 'transcript_full.jsonl')
  return statSync(full, { throwIfNoEntry: false }) ? full : join(logs, 'transcript.jsonl')
}

function touchCache(cache, key, value) {
  cache.delete(key)
  cache.set(key, value)
}

function scan(since, session = '', {
  ledgerPath = ledger,
  brainDir = brain,
  fileCache = files,
  maxCachedFiles = MAX_CACHED_FILES,
  readFile = readFileSync
} = {}) {
  const sessionSet = session instanceof Set ? session : null
  if (sessionSet && !sessionSet.size) return { rows: [], partial: false, hasSource: false }
  const targetSingle = typeof session === 'string' && session ? session : ''
  const targeted = Boolean(sessionSet || targetSingle)
  const sources = [[ledgerPath, parseLedger, '']]
  const liveSessions = targeted ? null : new Set()
  if (targetSingle) {
    sources.push([transcriptFile(targetSingle, brainDir), text => parseTranscript(text, targetSingle), targetSingle])
  } else if (sessionSet) {
    for (const sid of sessionSet) {
      if (sid) sources.push([transcriptFile(sid, brainDir), text => parseTranscript(text, sid), sid])
    }
  } else if (statSync(brainDir, { throwIfNoEntry: false })) {
    for (const dir of readdirSync(brainDir, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue
      liveSessions.add(dir.name)
      sources.push([transcriptFile(dir.name, brainDir), text => parseTranscript(text, dir.name), dir.name])
    }
  }

  let partial = false
  let hasSource = false
  const calls = new Map()
  const ledgerActiveSessions = new Set()
  if (!targeted) {
    const validFiles = new Set(sources.map(([file]) => file))
    for (const file of fileCache.keys()) {
      if (!validFiles.has(file)) fileCache.delete(file)
    }
  }
  for (const [file, parse, sid] of sources) {
    const isLedger = file === ledgerPath
    let cached = fileCache.get(file)
    try {
      const stat = statSync(file, { throwIfNoEntry: false })
      if (!stat) {
        fileCache.delete(file)
        continue
      }
      hasSource = true
      // Skip reading old inactive transcripts outside the requested time window unless referenced by today's ledger.
      if (!isLedger && since > 0 && stat.mtimeMs + MTIME_SKEW_MS < since && !ledgerActiveSessions.has(sid)) {
        continue
      }
      if (cached?.mtime !== stat.mtimeMs || cached.size !== stat.size) {
        cached = { ...parse(readFile(file, 'utf8')), mtime: stat.mtimeMs, size: stat.size }
        touchCache(fileCache, file, cached)
      } else {
        touchCache(fileCache, file, cached)
      }
    } catch {
      // Reuse the last good snapshot during an in-progress rewrite.
      partial = true
    }
    if (!cached) continue
    if (cached.incomplete) partial = true
    for (const row of cached.rows) {
      if (targetSingle && row.session !== targetSingle) continue
      if (sessionSet && !sessionSet.has(row.session)) continue
      if (!row.session || !Number.isInteger(row.step) || !Number.isFinite(row.at) ||
          ![row.input, row.cache, row.output].every(n => Number.isSafeInteger(n) && n >= 0)) {
        partial = true
        continue
      }
      liveSessions?.add(row.session)
      const key = row.session + '#' + row.step
      if (since > 0) {
        if (isLedger) {
          if (row.at + PROVISIONAL_MARGIN_MS < since) continue
          if (row.at >= since) ledgerActiveSessions.add(row.session)
        } else if (row.at < since && !calls.has(key)) {
          continue
        }
      }
      const entry = calls.get(key)
      // Prefer native timing and counts. Only attach ledger figures for the same usage.
      if (entry && row.events && row.input === entry.input && row.cache === entry.cache && row.output === entry.output) {
        calls.set(key, { ...entry, ...row, provisional: false, model: entry.model || row.model, modelKey: entry.modelKey || row.modelKey })
      } else calls.set(key, row)
    }
  }
  if (fileCache.size > maxCachedFiles) {
    for (const key of fileCache.keys()) {
      if (fileCache.size <= maxCachedFiles) break
      if (key === ledgerPath) continue
      fileCache.delete(key)
    }
  }
  if (fileCache === files && liveSessions && hasSource && !partial) {
    for (const id of hydratedOffset.keys()) if (!liveSessions.has(id)) hydratedOffset.delete(id)
    for (const id of hydratedStamp.keys()) if (!liveSessions.has(id)) hydratedStamp.delete(id)
    for (const key of timings.keys()) if (!liveSessions.has(key.slice(0, key.indexOf('#')))) timings.delete(key)
  }
  const rows = [...calls.values()].filter(row => row.at >= since).map(price)
    .sort((a, b) => a.at - b.at || a.step - b.step)
  return { rows, partial, hasSource }
}

const empty = () => ({ input: 0, cache: 0, output: 0, thinking: 0, thinkingCount: 0, response: 0, count: 0, provisional: 0, cost: 0, priced: 0, estimated: 0 })
function splitOutput(row) {
  const extra = timings.get(row.session + '#' + row.step)
  const thinking = extra?.thinking ?? row.thinking
  const rawResponse = extra?.response ?? row.response
  const response = rawResponse != null
    ? rawResponse
    : (thinking != null ? Math.max(0, row.output - thinking) : row.output)
  return { thinking, response }
}
function add(bucket, row) {
  const { thinking, response } = splitOutput(row)
  bucket.input += row.input
  bucket.cache += row.cache
  bucket.output += row.output
  bucket.response += response
  if (thinking != null) {
    bucket.thinking += thinking
    bucket.thinkingCount++
  }
  bucket.count++
  if (row.provisional) bucket.provisional++
  if (row.cost != null) {
    bucket.priced++
    bucket.cost += row.cost
    if (row.source !== 'ledger') bucket.estimated++
  }
}

// The native sidebar title can be renamed without a new model call.
let namesCache = { stamp: '', at: 0, map: new Map() }
function sessionNames() {
  const dbPath = join(root, 'conversation_summaries.db')
  const s1 = statSync(dbPath, { throwIfNoEntry: false })
  if (!s1) return new Map()
  const s2 = statSync(dbPath + '-wal', { throwIfNoEntry: false })
  const stamp = `${s1.mtimeMs}:${s1.size}|${s2 ? s2.mtimeMs + ':' + s2.size : ''}`
  const now = Date.now()
  if (namesCache.stamp === stamp && now - namesCache.at < 30000) return namesCache.map
  let db
  try {
    db = new DatabaseSync(dbPath, { readOnly: true })
    const rows = db.prepare(`
      SELECT chat.conversation_id AS id, trim(chat.title) AS title,
             chat.agent_name AS agent, trim(parent.title) AS parent,
             chat.parent_conversation_id AS parentId
      FROM conversation_summaries chat
      LEFT JOIN conversation_summaries parent ON parent.conversation_id = chat.parent_conversation_id
    `).all()
    const map = new Map(rows.map(({ id, title, agent, parent, parentId }) => [id, { title, agent, parent, parentId: parentId || '' }]))
    namesCache = { stamp, at: now, map }
    return map
  } catch {
    // The host may still be creating or migrating its conversation index.
    return namesCache.map
  } finally {
    db?.close()
  }
}

function findPresentAncestor(fullId, names, present) {
  if (!names?.size || !present?.size) return ''
  let cur = names.get(fullId)?.parentId
  let best = ''
  const seen = new Set([fullId])
  for (let depth = 0; cur && depth < 8; depth++) {
    if (seen.has(cur)) return ''
    seen.add(cur)
    if (present.has(cur)) best = cur
    cur = names.get(cur)?.parentId
  }
  return best
}

function belongsToFamily(fullId, targetShortId, names) {
  if (!fullId || !targetShortId) return false
  if (fullId.slice(0, 8) === targetShortId) return true
  if (!names?.size) return false
  let cur = names.get(fullId)?.parentId
  const seen = new Set([fullId])
  for (let depth = 0; cur && depth < 8 && !seen.has(cur); depth++) {
    seen.add(cur)
    if (cur.slice(0, 8) === targetShortId) return true
    cur = names.get(cur)?.parentId
  }
  return false
}

function findDescendants(parentFullId, names) {
  if (!parentFullId || !names?.size) return []
  const out = []
  for (const [id, meta] of names) {
    if (id === parentFullId || !meta?.parentId) continue
    let cur = meta.parentId
    const seen = new Set([id])
    for (let depth = 0; cur && depth < 8 && !seen.has(cur); depth++) {
      seen.add(cur)
      if (cur === parentFullId) { out.push(id); break }
      cur = names.get(cur)?.parentId
    }
  }
  return out
}

function buildSubagentSummary(rows, names, totals) {
  if (!names?.size) return null
  const sessions = new Set()
  const byAgent = new Map()
  const bucket = empty()
  for (const row of rows) {
    const meta = names.get(row.session)
    if (!meta?.parentId && !meta?.agent) continue
    sessions.add(row.session)
    add(bucket, row)
    const agent = meta.agent || 'subagent'
    let entry = byAgent.get(agent)
    if (!entry) {
      entry = { agent, sessions: new Set(), steps: 0, cost: 0, priced: 0 }
      byAgent.set(agent, entry)
    }
    entry.sessions.add(row.session)
    entry.steps++
    if (row.cost != null) { entry.cost += row.cost; entry.priced++ }
  }
  if (!bucket.count) return null
  return {
    sessions: sessions.size,
    steps: bucket.count,
    input: bucket.input, cache: bucket.cache, output: bucket.output,
    thinking: bucket.thinkingCount ? bucket.thinking : null,
    response: bucket.response,
    cost: bucket.priced ? bucket.cost : null,
    priced: bucket.priced, estimated: bucket.estimated,
    costShare: totals.priced && bucket.priced && totals.cost > 0
      ? Math.round(bucket.cost * 1000 / totals.cost) / 10 : null,
    byAgent: [...byAgent.values()]
      .map(a => ({ agent: a.agent, sessions: a.sessions.size, steps: a.steps, cost: a.priced ? a.cost : null }))
      .sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1) || b.steps - a.steps)
      .slice(0, 6)
  }
}

const shortId = row => row.session.slice(0, 8)
const failed = event => event.status === 'ERROR'
function summarize(rows) {
  const targets = new Map()
  const names = new Map()
  const stats = { logged: 0, tools: 0, errors: 0, mcp: 0 }
  for (const row of rows) {
    if (!row.events) continue
    stats.logged++
    for (const event of row.events) {
      if (event.service) stats.mcp++
      if (failed(event)) stats.errors++
      stats.tools++
      for (const path of event.paths) {
        if (targets.has(path)) continue
        const label = basename(path)
        names.set(label, (names.get(label) || 0) + 1)
        targets.set(path, label)
      }
    }
  }
  for (const [path, label] of targets) {
    if (names.get(label) > 1) targets.set(path, join(basename(dirname(path)), label))
  }
  return { targets, stats: { ...stats, files: targets.size } }
}

const rowKey = row => row.session + '#' + row.step

export function detectCacheBreaks(rows) {
  const breaks = new Map()
  const prevBySession = new Map()
  for (const row of rows) {
    const inputAll = (row.input || 0) + (row.cache || 0)
    if (!(inputAll > 0)) continue
    const hitRate = (row.cache || 0) / inputAll
    const prev = prevBySession.get(row.session)
    const gapSec = prev && Number.isFinite(prev.at) && Number.isFinite(row.at)
      ? Math.max(0, Math.round((row.at - prev.at) / 1000))
      : null
    const isDrop = Boolean(
      prev &&
      prev.hitRate >= 0.50 &&
      hitRate < 0.40 &&
      (prev.hitRate - hitRate) >= 0.30 &&
      row.input >= 5000
    )
    const isCold = !isDrop && row.input >= 20000 && hitRate < 0.25
    if (isDrop || isCold) {
      let reason
      if (row.checkpoint || prev?.checkpoint) reason = 'compact'
      else if (prev?.model && row.model && prev.model !== row.model) reason = 'model_switch'
      else if (gapSec != null && gapSec >= 300) reason = 'ttl'
      else reason = isDrop ? 'prefix_change' : 'cold_start'
      breaks.set(rowKey(row), {
        kind: isDrop ? 'drop' : 'cold',
        reason,
        prevHit: prev ? Math.round(prev.hitRate * 1000) / 10 : null,
        hit: Math.round(hitRate * 1000) / 10,
        gapSec,
        uncached: row.input
      })
    }
    prevBySession.set(row.session, {
      hitRate,
      model: row.model,
      at: row.at,
      inputAll,
      step: row.step,
      checkpoint: Boolean(row.checkpoint)
    })
  }
  return breaks
}

function buildInsights(rows, targets, breaks) {
  let cacheBreaks = 0, cacheBreakUncached = 0, cacheBreakCost = 0, cacheBreakPriced = 0
  let errorSteps = 0, errorStepCost = 0, errorStepPriced = 0
  const reasonMap = new Map()
  const toolMap = new Map()
  const serviceMap = new Map()
  const fileMap = new Map()

  for (const row of rows) {
    const br = breaks.get(rowKey(row))
    if (br) {
      cacheBreaks++
      cacheBreakUncached += row.input || 0
      if (row.cost != null) { cacheBreakCost += row.cost; cacheBreakPriced++ }
      const rStat = reasonMap.get(br.reason) || { reason: br.reason, count: 0, uncached: 0 }
      rStat.count++
      rStat.uncached += row.input || 0
      reasonMap.set(br.reason, rStat)
    }
    if (!row.events?.length) continue
    let stepHasError = false
    for (const ev of row.events) {
      const isErr = failed(ev)
      if (isErr) stepHasError = true
      const tKey = (ev.service ? ev.service + ':' : '') + ev.tool
      const tStat = toolMap.get(tKey) || { key: tKey, tool: ev.tool, service: ev.service || '', calls: 0, errors: 0 }
      tStat.calls++
      if (isErr) tStat.errors++
      toolMap.set(tKey, tStat)
      if (ev.service) {
        const sStat = serviceMap.get(ev.service) || { service: ev.service, calls: 0, errors: 0 }
        sStat.calls++
        if (isErr) sStat.errors++
        serviceMap.set(ev.service, sStat)
      }
      for (const path of ev.paths || []) {
        const label = targets.get(path)
        if (!label) continue
        const fStat = fileMap.get(label) || { file: label, count: 0, writes: 0, reads: 0 }
        fStat.count++
        if (ev.action === 'read') fStat.reads++
        else fStat.writes++
        fileMap.set(label, fStat)
      }
    }
    if (stepHasError) {
      errorSteps++
      if (row.cost != null) { errorStepCost += row.cost; errorStepPriced++ }
    }
  }

  const breakReasons = [...reasonMap.values()]
    .sort((a, b) => b.count - a.count || b.uncached - a.uncached)
  const topTools = [...toolMap.values()]
    .sort((a, b) => b.errors - a.errors || b.calls - a.calls || a.key.localeCompare(b.key))
    .slice(0, 6)
  const topServices = [...serviceMap.values()]
    .sort((a, b) => b.errors - a.errors || b.calls - a.calls || a.service.localeCompare(b.service))
    .slice(0, 5)
  const hotFiles = [...fileMap.values()]
    .sort((a, b) => b.count - a.count || b.writes - a.writes || a.file.localeCompare(b.file))
    .slice(0, 6)

  return {
    cacheBreaks,
    cacheBreakUncached,
    cacheBreakCost: cacheBreakPriced ? cacheBreakCost : null,
    breakReasons,
    errorSteps,
    errorStepCost: errorStepPriced ? errorStepCost : null,
    topTools,
    topServices,
    hotFiles
  }
}

// Only the requested page crosses the MCP boundary. Keep absolute paths and arguments local.
function detail(row, targets, breaks) {
  const { step, turn, model, checkpoint, canceled, duration, ttft, speed, source } = row
  const { thinking, response } = splitOutput(row)
  const cacheBreak = breaks?.get(rowKey(row))
  return {
    at: row.at, input: row.input, cache: row.cache, output: row.output, cost: row.cost, provisional: row.provisional,
    step, turn, model, checkpoint, canceled, duration, ttft, speed, source,
    ...timings.get(row.session + '#' + step),
    thinking, response,
    ...(cacheBreak ? { cacheBreak } : {}),
    session: shortId(row),
    events: row.events?.map(({ tool, service, status, action, paths }) => ({
      tool, service, status, action, files: paths.map(path => targets.get(path))
    }))
  }
}

export const fmtTok = n => n == null ? '—'
  : n >= 999950 ? (n / 1e6).toFixed(n >= 9995000 ? 1 : 2) + 'M'
  : n >= 1000 ? (n / 1e3).toFixed(1) + 'k'
  : String(n)

function sinceDay(days) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - days + 1)
  return +start
}

const pad2 = n => String(n).padStart(2, '0')
const localDayKey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

export function buildTrend(rows, days = 1, breaks = new Map(), now = Date.now()) {
  const nowDate = new Date(now)
  const buckets = new Map()
  const ordered = []
  if (days === 1) {
    const currentHour = nowDate.getHours()
    let maxHour = currentHour
    for (const row of rows) {
      if (!Number.isFinite(row.at)) continue
      const h = new Date(row.at).getHours()
      if (h > maxHour) maxHour = h
    }
    const endHour = Math.min(23, Math.max(5, maxHour))
    for (let h = 0; h <= endHour; h++) {
      const key = pad2(h)
      const b = { key, label: key + ':00', calls: 0, cost: 0, priced: 0, input: 0, cache: 0, breaks: 0 }
      buckets.set(key, b)
      ordered.push(b)
    }
    for (const row of rows) {
      if (!Number.isFinite(row.at)) continue
      const b = buckets.get(pad2(new Date(row.at).getHours()))
      if (!b) continue
      b.calls++
      b.input += row.input || 0
      b.cache += row.cache || 0
      if (row.cost != null) { b.cost += row.cost; b.priced++ }
      if (breaks?.has(rowKey(row))) b.breaks++
    }
  } else {
    const anchor = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate())
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(anchor)
      d.setDate(anchor.getDate() - i)
      const key = localDayKey(d)
      const b = { key, label: (d.getMonth() + 1) + '/' + d.getDate(), calls: 0, cost: 0, priced: 0, input: 0, cache: 0, breaks: 0 }
      buckets.set(key, b)
      ordered.push(b)
    }
    for (const row of rows) {
      if (!Number.isFinite(row.at)) continue
      const b = buckets.get(localDayKey(new Date(row.at)))
      if (!b) continue
      b.calls++
      b.input += row.input || 0
      b.cache += row.cache || 0
      if (row.cost != null) { b.cost += row.cost; b.priced++ }
      if (breaks?.has(rowKey(row))) b.breaks++
    }
  }
  let peakCost = 0, totalCost = 0, pricedBuckets = 0, activeBuckets = 0
  const points = ordered.map(b => {
    const totalIn = b.input + b.cache
    if (b.calls > 0) activeBuckets++
    if (b.priced > 0) {
      pricedBuckets++
      totalCost += b.cost
      if (b.cost > peakCost) peakCost = b.cost
    }
    return {
      key: b.key,
      label: b.label,
      calls: b.calls,
      cost: b.priced ? b.cost : 0,
      priced: b.priced,
      input: b.input,
      cache: b.cache,
      hitRate: totalIn > 0 ? Math.round(b.cache * 1000 / totalIn) / 10 : null,
      breaks: b.breaks
    }
  })
  return {
    granularity: days === 1 ? 'hour' : 'day',
    activeBuckets,
    peakCost: pricedBuckets ? peakCost : null,
    avgCost: pricedBuckets ? totalCost / pricedBuckets : null,
    points
  }
}

function buildComparison(rows, prevRows) {
  if (!Array.isArray(prevRows) || !prevRows.length || !rows.length) return null
  const cur = empty()
  const prev = empty()
  for (const row of rows) add(cur, row)
  for (const row of prevRows) add(prev, row)
  const curIn = cur.input + cur.cache
  const prevIn = prev.input + prev.cache
  const curHit = curIn > 0 ? cur.cache * 100 / curIn : null
  const prevHit = prevIn > 0 ? prev.cache * 100 / prevIn : null
  return {
    prevCalls: prev.count,
    prevCost: prev.priced ? prev.cost : null,
    prevHit: prevHit != null ? Math.round(prevHit * 10) / 10 : null,
    costPct: cur.priced && prev.priced && prev.cost > 0
      ? Math.round(((cur.cost - prev.cost) / prev.cost) * 1000) / 10 : null,
    hitDelta: curHit != null && prevHit != null
      ? Math.round((curHit - prevHit) * 10) / 10 : null,
    callsPct: prev.count > 0
      ? Math.round(((cur.count - prev.count) / prev.count) * 1000) / 10 : null
  }
}

export async function usageAsync(args = {}) {
  const days = args.days ?? 1
  const cutoff = sinceDay(days)
  const raw = scan(days === 1 ? sinceDay(2) : cutoff)
  const rows = days === 1 ? raw.rows.filter(r => r.at >= cutoff) : raw.rows
  const prevRows = days === 1 ? raw.rows.filter(r => r.at < cutoff) : []
  const scanned = { ...raw, rows, prevRows }
  const sessions = new Set()
  for (let i = rows.length - 1; i >= 0; i--) sessions.add(rows[i].session)
  await hydrateSessions(sessions)
  return usage(args, scanned)
}

const rowDuration = row => timings.get(row.session + '#' + row.step)?.duration ?? row.duration

const emptyGroup = () => ({
  ...empty(),
  firstAt: null, lastAt: null,
  duration: 0, durationCount: 0,
  tools: 0, mcp: 0, errors: 0, logged: 0,
  canceled: 0, checkpoints: 0,
  cacheBreaks: 0, cacheBreakUncached: 0,
  modelStats: new Map()
})

function addGroupMetrics(bucket, row, breaks) {
  add(bucket, row)
  if (bucket.firstAt == null || row.at < bucket.firstAt) bucket.firstAt = row.at
  if (bucket.lastAt == null || row.at > bucket.lastAt) bucket.lastAt = row.at
  const dur = rowDuration(row)
  if (dur != null) {
    bucket.duration += dur
    bucket.durationCount++
  }
  if (row.canceled) bucket.canceled++
  if (row.checkpoint) bucket.checkpoints++
  if (breaks?.has(rowKey(row))) {
    bucket.cacheBreaks++
    bucket.cacheBreakUncached += row.input || 0
  }
  if (row.model) {
    const stat = bucket.modelStats.get(row.model) || { count: 0, lastAt: -Infinity }
    stat.count++
    if (row.at > stat.lastAt) stat.lastAt = row.at
    bucket.modelStats.set(row.model, stat)
  }
  if (row.events) {
    bucket.logged++
    for (const event of row.events) {
      bucket.tools++
      if (event.service) bucket.mcp++
      if (failed(event)) bucket.errors++
    }
  }
}

function serializeGroup(g) {
  const models = [...g.modelStats.entries()]
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .map(([name]) => name)
  return {
    at: g.lastAt, firstAt: g.firstAt, lastAt: g.lastAt, models, count: g.count,
    input: g.input, cache: g.cache, output: g.output,
    thinking: g.thinkingCount ? g.thinking : null, thinkingCount: g.thinkingCount, response: g.response,
    cost: g.priced ? g.cost : null, priced: g.priced, estimated: g.estimated, provisional: g.provisional,
    duration: g.durationCount ? g.duration : null, durationCount: g.durationCount,
    tools: g.tools, mcp: g.mcp, errors: g.errors, logged: g.logged,
    canceled: g.canceled, checkpoints: g.checkpoints,
    cacheBreaks: g.cacheBreaks, cacheBreakUncached: g.cacheBreakUncached
  }
}

function compareGroups(a, b, sort) {
  if (sort === 'oldest') return (a.firstAt - b.firstAt) || ((a.order ?? 0) - (b.order ?? 0))
  if (sort === 'cost') {
    const ac = a.priced ? a.cost : -1
    const bc = b.priced ? b.cost : -1
    return (bc - ac) || (b.lastAt - a.lastAt) || ((b.order ?? 0) - (a.order ?? 0))
  }
  if (sort === 'duration') {
    const ad = a.durationCount ? a.duration : -1
    const bd = b.durationCount ? b.duration : -1
    return (bd - ad) || (b.lastAt - a.lastAt) || ((b.order ?? 0) - (a.order ?? 0))
  }
  return (b.lastAt - a.lastAt) || ((b.order ?? 0) - (a.order ?? 0))
}

function compareSteps(a, b, sort) {
  if (sort === 'oldest') return (a.at - b.at) || (a.step - b.step)
  if (sort === 'cost') return ((b.cost ?? -1) - (a.cost ?? -1)) || (b.at - a.at) || (b.step - a.step)
  if (sort === 'duration') return ((rowDuration(b) ?? -1) - (rowDuration(a) ?? -1)) || (b.at - a.at) || (b.step - a.step)
  return (b.at - a.at) || (b.step - a.step)
}

function mergeGroup(dst, src) {
  dst.input += src.input
  dst.cache += src.cache
  dst.output += src.output
  dst.response += src.response
  dst.thinking += src.thinking
  dst.thinkingCount += src.thinkingCount
  dst.count += src.count
  dst.provisional += src.provisional
  dst.cost += src.cost
  dst.priced += src.priced
  dst.estimated += src.estimated
  if (src.firstAt != null && (dst.firstAt == null || src.firstAt < dst.firstAt)) dst.firstAt = src.firstAt
  if (src.lastAt != null && (dst.lastAt == null || src.lastAt > dst.lastAt)) dst.lastAt = src.lastAt
  dst.duration += src.duration
  dst.durationCount += src.durationCount
  dst.tools += src.tools
  dst.mcp += src.mcp
  dst.errors += src.errors
  dst.logged += src.logged
  dst.canceled += src.canceled
  dst.checkpoints += src.checkpoints
  dst.cacheBreaks += src.cacheBreaks
  dst.cacheBreakUncached += src.cacheBreakUncached
  for (const [model, stat] of src.modelStats) {
    const prev = dst.modelStats.get(model)
    if (prev) {
      prev.count += stat.count
      if (stat.lastAt > prev.lastAt) prev.lastAt = stat.lastAt
    } else {
      dst.modelStats.set(model, { count: stat.count, lastAt: stat.lastAt })
    }
  }
}

function buildTree(list, { sort, page, expand, targets, breaks, names }) {
  const sessionMap = new Map()
  let turnCount = 0
  for (const row of list) {
    let sess = sessionMap.get(row.session)
    if (!sess) {
      sess = {
        ...emptyGroup(), fullId: row.session, id: shortId(row),
        agent: names?.get(row.session)?.agent || '',
        turns: new Map(), children: [], isNested: false
      }
      sessionMap.set(row.session, sess)
    }
    addGroupMetrics(sess, row, breaks)
    const hasTurn = Number.isInteger(row.turn) && row.turn >= 0
    const turnKey = hasTurn ? String(row.turn) : 'none'
    let turn = sess.turns.get(turnKey)
    if (!turn) {
      turn = { ...emptyGroup(), key: turnKey, turn: hasTurn ? row.turn : null, order: hasTurn ? row.turn : -1, rows: [] }
      sess.turns.set(turnKey, turn)
      turnCount++
    }
    addGroupMetrics(turn, row, breaks)
    turn.rows.push(row)
  }

  let subagentCount = 0
  if (names?.size) {
    for (const [fullId, sess] of sessionMap) {
      const rootId = findPresentAncestor(fullId, names, sessionMap)
      if (rootId && rootId !== fullId) {
        sessionMap.get(rootId).children.push(sess)
        sess.isNested = true
        subagentCount++
      }
    }
  }

  const rootSessions = []
  for (const sess of sessionMap.values()) {
    if (sess.isNested) continue
    if (sess.children.length) {
      const subGroup = emptyGroup()
      const agentCounts = new Map()
      for (const child of sess.children) {
        mergeGroup(subGroup, child)
        const role = child.agent || 'subagent'
        agentCounts.set(role, (agentCounts.get(role) || 0) + 1)
      }
      const familyGroup = emptyGroup()
      mergeGroup(familyGroup, sess)
      mergeGroup(familyGroup, subGroup)
      sess.family = familyGroup
      sess.subGroup = subGroup
      sess.agentCounts = agentCounts
    } else {
      sess.family = sess
    }
    rootSessions.push(sess)
  }

  rootSessions.sort((a, b) => compareGroups(a.family, b.family, sort))
  const size = 10
  const pages = Math.max(1, Math.ceil(rootSessions.length / size))
  const currentPage = Math.min(page, pages - 1)
  const slice = rootSessions.slice(currentPage * size, (currentPage + 1) * size)
  const pageSteps = slice.reduce((sum, s) => sum + s.family.count, 0)
  const inlineAll = pageSteps <= 120
  const expandSet = new Set(Array.isArray(expand) ? expand : [])

  const serializeTurns = (sessObj, autoFirst) =>
    [...sessObj.turns.values()].sort((a, b) => compareGroups(a, b, sort)).map((turn, ti) => {
      const fullKey = sessObj.id + ':' + turn.key
      const includeSteps = inlineAll || expandSet.has(fullKey) || (autoFirst && ti === 0 && (slice.length === 1 || turn.rows.length <= 80))
      const steps = includeSteps
        ? turn.rows.slice().sort((a, b) => compareSteps(a, b, sort)).map(row => detail(row, targets, breaks))
        : null
      return { key: turn.key, turn: turn.turn, ...serializeGroup(turn), steps }
    })

  const sessions = slice.map((sess, si) => {
    const turns = serializeTurns(sess, si === 0)
    if (!sess.children.length) {
      return { id: sess.id, ...serializeGroup(sess), turnCount: turns.length, turns, subagentCount: 0, subagents: [] }
    }
    const subagents = sess.children
      .slice()
      .sort((a, b) => compareGroups(a, b, sort))
      .map(child => {
        const childTurns = serializeTurns(child, false)
        return { id: child.id, agent: child.agent, ...serializeGroup(child), turnCount: childTurns.length, turns: childTurns }
      })
    const agents = [...sess.agentCounts.entries()]
      .map(([agent, count]) => ({ agent, count }))
      .sort((a, b) => b.count - a.count || a.agent.localeCompare(b.agent))
    const subagentSummary = { ...serializeGroup(sess.subGroup), sessions: subagents.length, agents }
    const own = { ...serializeGroup(sess), turnCount: turns.length }
    return {
      id: sess.id, ...serializeGroup(sess.family), turnCount: turns.length, turns,
      own, subagentCount: subagents.length, subagentSummary, subagents
    }
  })

  return { page: currentPage, pages, sessionCount: rootSessions.length, subagentCount, turnCount, sessions }
}

export function usage({ days = 1, model = '', session = '', page = 0, scope = '', sort = 'latest', view = 'flat', expand = [] } = {}, scanned = scan(sinceDay(days))) {
  const { rows: calls, partial, hasSource } = scanned
  const breaks = detectCacheBreaks(calls)
  const models = [...new Set(calls.map(row => row.model).filter(Boolean))].sort()
  const selected = models.includes(model) ? model : ''
  const filtered = selected ? calls.filter(row => row.model === selected) : calls
  const names = scanned.names instanceof Map ? scanned.names : sessionNames()
  const presentFull = new Set()
  const sessions = new Map()
  for (const row of filtered) {
    presentFull.add(row.session)
    const id = shortId(row)
    const meta = names.get(row.session)
    const prev = sessions.get(id)
    sessions.set(id, {
      id, at: prev ? Math.max(prev.at, row.at) : row.at,
      title: meta?.title || '', agent: meta?.agent || '', parent: meta?.parent || '',
      parentId: meta?.parentId ? meta.parentId.slice(0, 8) : ''
    })
  }
  const childCounts = new Map()
  for (const fullId of presentFull) {
    const rootId = findPresentAncestor(fullId, names, presentFull)
    if (rootId && rootId !== fullId) {
      const rid = rootId.slice(0, 8)
      childCounts.set(rid, (childCounts.get(rid) || 0) + 1)
    }
  }
  for (const [id, opt] of sessions) {
    const cc = childCounts.get(id) || 0
    if (cc) opt.childCount = cc
  }
  if (!sessions.has(session)) session = ''
  const rows = session ? filtered.filter(row => belongsToFamily(row.session, session, names)) : filtered
  const totals = empty()
  for (const row of rows) add(totals, row)
  const { targets, stats } = summarize(rows)
  const insights = buildInsights(rows, targets, breaks)
  const subagents = buildSubagentSummary(rows, names, totals)
  const trend = buildTrend(rows, days, breaks)
  const prevFiltered = days === 1 && Array.isArray(scanned.prevRows)
    ? scanned.prevRows.filter(row => (!selected || row.model === selected) && (!session || belongsToFamily(row.session, session, names)))
    : []
  const comparison = buildComparison(rows, prevFiltered)
  let list = rows.slice().reverse()
  if (scope === 'mcp') list = list.filter(row => row.events?.some(event => event.service))
  if (scope === 'errors') list = list.filter(row => row.events?.some(failed))
  if (scope === 'writes') list = list.filter(row => row.events?.some(event => event.paths.length && event.action !== 'read'))
  if (scope === 'cache_breaks') list = list.filter(row => breaks.has(rowKey(row)))
  const base = {
    asOf: Date.now(), days, selected, models, ...totals, session,
    sessionOptions: [...sessions.values()].sort((a, b) => b.at - a.at), partial, hasSource, stats, insights, subagents, trend, comparison,
    scope, sort, matches: list.length
  }
  if (view === 'tree') {
    const tree = buildTree(list, { sort, page, expand, targets, breaks, names })
    return { ...base, view: 'tree', ...tree, entries: [] }
  }
  if (sort === 'oldest') list.reverse()
  if (sort === 'cost') list.sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1))
  if (sort === 'duration') list.sort((a, b) => (rowDuration(b) ?? -1) - (rowDuration(a) ?? -1))
  const size = 12
  const pages = Math.max(1, Math.ceil(list.length / size))
  page = Math.min(page, pages - 1)
  return {
    ...base, view: 'flat', page, pages,
    entries: list.slice(page * size, (page + 1) * size).map(row => detail(row, targets, breaks))
  }
}

export { modelKeyOf, displayModel, price, parseTranscript, recordMetadata, splitOutput, scan }
