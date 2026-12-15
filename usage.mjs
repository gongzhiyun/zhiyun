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
    if (output != null) {
      if (thinking == null && response != null) thinking = Math.max(0, output - response)
      else if (response == null && thinking != null) response = Math.max(0, output - thinking)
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
  return {
    title: live.title, busy: live.busy, started: live.started, capacity: live.capacity,
    latest: all[0], page: current, pages,
    count: all.length, summary, turnTotals, entries
  }
}

export async function conversationUsage(session, port = '') {
  try {
    if (!/^[a-f0-9-]{36}$/i.test(session)) return null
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
        const stamp = [stepCount, lastModifiedTime, status, lastUserInputTime, title].join('/')
        const cached = windows.get(key)
        if (cached?.stamp === stamp && Date.now() < cached.until) return cached.data
        const busy = status === 'CASCADE_RUN_STATUS_RUNNING'
        const capacity = await fetchMetadata(client.call, session, cached?.data)
        hydratedStamp.set(session, stepCount + '/' + lastModifiedTime)
        const rows = scan(0, session).rows.reverse()
        const { targets } = summarize(rows)
        const entries = rows.map(row => detail(row, targets))
        const data = { title, capacity, busy, started: Date.parse(lastUserInputTime), entries }
        const now = Date.now()
        for (const [k, entry] of windows) if (now >= entry.until) windows.delete(k)
        windows.set(key, { stamp, until: now + (busy ? 2500 : 30000), data })
        return data
      }
    }
    const rows = scan(0, session).rows.reverse()
    if (!rows.length) return null
    const { targets } = summarize(rows)
    const title = sessionNames().get(session)?.title || ''
    return { title, capacity: null, busy: false, started: rows[0].at, entries: rows.map(row => detail(row, targets)) }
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
  const report = await usageAsync({ days: 1 })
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
  ['gemini-4-carbon', [4, .20, 20]],
  ['gemini-4-hydrogen', [1.5, .075, 7.5]],
  ['gemini-4-argon', [4, .20, 20]],
  ['claude-opus-5-5', [4, .20, 20]]
])

const modelKeyOf = name => name?.replace(/-(xhigh|high|medium|low)$/i, '').replace(/-tiered$/i, '')

function displayModel(name) {
  if (!name) return ''
  const words = name.replace(/-tiered(?=-|$)/i, '').replace('claude-opus-5-5', 'Claude Opus 5.5').replace(/[-_]/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase())
  return words.replace(/ (Xhigh|High|Medium|Low)$/i, (_, effort) => ' (' + effort.replace('Xhigh', 'XHigh') + ')')
}

function price(row) {
  if (row.cost != null) return row
  const rate = rates.get(row.modelKey) || rates.get(modelKeyOf(row.modelKey))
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
    .map(call => ({
      session: call.cascadeId, step: call.stepIndex, at: call.timestamp,
      model: call.modelLabel || displayModel(call.model), modelKey: call.modelKey,
      input: call.inputTokens, cache: call.cacheReadTokens ?? call.cacheTokens, output: call.outputTokens,
      provisional: call.dateIsProvisional === true || call.dateSource === 'provisional',
      canceled: call.outcomeStatus === 'canceled', duration: call.durationSec, ttft: call.ttftSec,
      speed: call.tps,
      thinking: Number.isSafeInteger(call.thinkingTokens) && call.thinkingTokens >= 0 ? call.thinkingTokens : undefined,
      response: Number.isSafeInteger(call.responseTokens) && call.responseTokens >= 0 ? call.responseTokens : undefined,
      ...(call.isPriced && Number.isFinite(call.costUSD) && call.costUSD >= 0
        ? { cost: call.costUSD, source: call.isEstimated ? 'ledgerEstimate' : 'ledger' } : {})
    }))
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
  const sources = [[ledgerPath, parseLedger, '']]
  const liveSessions = session ? null : new Set()
  if (session) {
    sources.push([transcriptFile(session, brainDir), text => parseTranscript(text, session), session])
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
  if (!session) {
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
      if (session && row.session !== session) continue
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
             chat.agent_name AS agent, trim(parent.title) AS parent
      FROM conversation_summaries chat
      LEFT JOIN conversation_summaries parent ON parent.conversation_id = chat.parent_conversation_id
    `).all()
    const map = new Map(rows.map(({ id, title, agent, parent }) => [id, { title, agent, parent }]))
    namesCache = { stamp, at: now, map }
    return map
  } catch {
    // The host may still be creating or migrating its conversation index.
    return namesCache.map
  } finally {
    db?.close()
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

// Only the requested page crosses the MCP boundary. Keep absolute paths and arguments local.
function detail(row, targets) {
  const { step, turn, model, checkpoint, canceled, duration, ttft, speed, source } = row
  const { thinking, response } = splitOutput(row)
  return {
    at: row.at, input: row.input, cache: row.cache, output: row.output, cost: row.cost, provisional: row.provisional,
    step, turn, model, checkpoint, canceled, duration, ttft, speed, source,
    ...timings.get(row.session + '#' + step),
    thinking, response,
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

export async function usageAsync(args = {}) {
  const scanned = scan(sinceDay(args.days ?? 1))
  const sessions = new Set()
  for (let i = scanned.rows.length - 1; i >= 0; i--) sessions.add(scanned.rows[i].session)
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
  modelStats: new Map()
})

function addGroupMetrics(bucket, row) {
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
    canceled: g.canceled, checkpoints: g.checkpoints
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

function buildTree(list, { sort, page, expand, targets }) {
  const sessionMap = new Map()
  let turnCount = 0
  for (const row of list) {
    let sess = sessionMap.get(row.session)
    if (!sess) {
      sess = { ...emptyGroup(), id: shortId(row), turns: new Map() }
      sessionMap.set(row.session, sess)
    }
    addGroupMetrics(sess, row)
    const hasTurn = Number.isInteger(row.turn) && row.turn >= 0
    const turnKey = hasTurn ? String(row.turn) : 'none'
    let turn = sess.turns.get(turnKey)
    if (!turn) {
      turn = { ...emptyGroup(), key: turnKey, turn: hasTurn ? row.turn : null, order: hasTurn ? row.turn : -1, rows: [] }
      sess.turns.set(turnKey, turn)
      turnCount++
    }
    addGroupMetrics(turn, row)
    turn.rows.push(row)
  }

  const allSessions = [...sessionMap.values()].sort((a, b) => compareGroups(a, b, sort))
  const size = 10
  const pages = Math.max(1, Math.ceil(allSessions.length / size))
  const currentPage = Math.min(page, pages - 1)
  const slice = allSessions.slice(currentPage * size, (currentPage + 1) * size)
  const pageSteps = slice.reduce((sum, s) => sum + s.count, 0)
  const inlineAll = pageSteps <= 120
  const expandSet = new Set(Array.isArray(expand) ? expand : [])

  const sessions = slice.map((sess, si) => {
    const turns = [...sess.turns.values()].sort((a, b) => compareGroups(a, b, sort)).map((turn, ti) => {
      const fullKey = sess.id + ':' + turn.key
      const includeSteps = inlineAll || expandSet.has(fullKey) || (si === 0 && ti === 0 && (slice.length === 1 || turn.rows.length <= 80))
      const steps = includeSteps
        ? turn.rows.slice().sort((a, b) => compareSteps(a, b, sort)).map(row => detail(row, targets))
        : null
      return { key: turn.key, turn: turn.turn, ...serializeGroup(turn), steps }
    })
    return { id: sess.id, ...serializeGroup(sess), turnCount: turns.length, turns }
  })

  return { page: currentPage, pages, sessionCount: allSessions.length, turnCount, sessions }
}

export function usage({ days = 1, model = '', session = '', page = 0, scope = '', sort = 'latest', view = 'flat', expand = [] } = {}, scanned = scan(sinceDay(days))) {
  const { rows: calls, partial, hasSource } = scanned
  const models = [...new Set(calls.map(row => row.model).filter(Boolean))].sort()
  const selected = models.includes(model) ? model : ''
  const filtered = selected ? calls.filter(row => row.model === selected) : calls
  const names = sessionNames()
  const sessions = new Map()
  for (const row of filtered) {
    const id = shortId(row)
    sessions.set(id, { id, at: row.at, ...names.get(row.session) })
  }
  if (!sessions.has(session)) session = ''
  const rows = session ? filtered.filter(row => shortId(row) === session) : filtered
  const totals = empty()
  for (const row of rows) add(totals, row)
  const { targets, stats } = summarize(rows)
  let list = rows.slice().reverse()
  if (scope === 'mcp') list = list.filter(row => row.events?.some(event => event.service))
  if (scope === 'errors') list = list.filter(row => row.events?.some(failed))
  if (scope === 'writes') list = list.filter(row => row.events?.some(event => event.paths.length && event.action !== 'read'))
  const base = {
    asOf: Date.now(), days, selected, models, ...totals, session,
    sessionOptions: [...sessions.values()].sort((a, b) => b.at - a.at), partial, hasSource, stats,
    scope, sort, matches: list.length
  }
  if (view === 'tree') {
    const tree = buildTree(list, { sort, page, expand, targets })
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
    entries: list.slice(page * size, (page + 1) * size).map(row => detail(row, targets))
  }
}

export { modelKeyOf, displayModel, price, parseTranscript, recordMetadata, splitOutput, scan }
