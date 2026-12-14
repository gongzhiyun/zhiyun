// Run inside the same isolated top-level world as the theme. No credentials enter the page.
export function installMeter() {
  window.zhiyunMeter?.dispose()
  document.getElementById('zhiyun-capacity')?.remove()
  const host = document.createElement('span')
  host.id = 'zhiyun-capacity'
  const root = host.attachShadow({ mode: 'closed' })
  root.innerHTML = `
    <style>
      :host { display:inline-flex; flex:none; align-items:center; align-self:center; vertical-align:middle; -webkit-app-region:no-drag }
      button {
        display:grid; place-items:center; width:26px; height:26px; border-radius:8px; padding:0;
        border:1px solid transparent; background:none; cursor:pointer;
        transition:background .16s ease,border-color .16s ease,transform .14s ease
      }
      button:hover,button[aria-expanded=true] {
        background:color-mix(in srgb,var(--tint) 12%,transparent);
        border-color:color-mix(in srgb,var(--tint) 24%,transparent)
      }
      button:active { transform:scale(.95) }
      button:focus-visible { outline:2px solid var(--tint); outline-offset:1px }
      svg { transform:rotate(-90deg); fill:none; stroke:var(--tint); stroke-width:2.5 }
      #track { opacity:.32 }
      #arc { transition:stroke-dasharray .4s cubic-bezier(.22,1,.36,1); stroke-linecap:round }
      section {
        --ink:var(--gl-ink,var(--foreground,CanvasText));
        --soft:color-mix(in srgb,var(--ink) 68%,transparent);
        --line:var(--gl-line,color-mix(in srgb,var(--ink) 12%,transparent));
        position:fixed; inset:auto; margin:0; box-sizing:border-box; width:min(334px,calc(100vw - 20px));
        background:color-mix(in srgb,var(--gl-surface,var(--popover,Canvas)) 95%,transparent);
        backdrop-filter:blur(20px) saturate(1.15); color:var(--ink);
        border:1px solid var(--line); border-radius:16px;
        padding:14px 16px 13px;
        box-shadow:0 14px 42px rgba(6,20,24,.20),0 2px 6px rgba(6,20,24,.07),inset 0 1px 0 var(--gl-spec,rgba(255,255,255,.12));
        font:12.5px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;
        font-variant-numeric:tabular-nums; text-align:left; white-space:normal
      }
      section:popover-open { animation:capIn .15s cubic-bezier(.22,1,.36,1) }
      @keyframes capIn { from { opacity:.6; transform:translateY(4px) scale(.985) } to { opacity:1; transform:none } }
      header,footer,li { display:flex; align-items:center; justify-content:space-between; gap:8px }
      .head-right { display:inline-flex; align-items:center; gap:7px }
      small,b,em { font:inherit; font-style:normal; font-variant-numeric:tabular-nums }
      small,em,footer { color:var(--soft); font-size:11.5px }
      strong { font-weight:580; font-size:13.5px; color:var(--ink) }
      #pct {
        font-size:11px; font-weight:600; padding:1px 7px; border-radius:999px;
        color:var(--tint); background:color-mix(in srgb,var(--tint) 13%,transparent);
        border:1px solid color-mix(in srgb,var(--tint) 24%,transparent)
      }
      .bar {
        display:flex; gap:1.5px; padding:1.5px; height:9px; margin:12px 0 11px;
        background:color-mix(in srgb,var(--ink) 8%,transparent); overflow:hidden; border-radius:999px
      }
      .bar i { background:var(--color); border-radius:999px; transition:width .35s cubic-bezier(.22,1,.36,1) }
      ul { list-style:none; padding:0; margin:0 }
      li { padding:4px 5px; margin:1px -5px; border-radius:7px; transition:background .12s ease }
      li:hover { background:color-mix(in srgb,var(--ink) 4.5%,transparent) }
      li i { border-radius:50%; width:7px; height:7px; flex:none; background:var(--color) }
      li span { flex:1; color:var(--ink) }
      b { min-width:44px; text-align:right; font-weight:540; color:var(--ink) }
      footer { margin-top:10px; border-top:1px solid var(--line); padding-top:10px }
      footer span:last-child { color:var(--ink); font-weight:550 }
      @media (prefers-reduced-motion:reduce) { #arc,.bar i,section:popover-open { animation:none; transition:none } }
    </style>
    <button type="button" aria-expanded="false" aria-controls="usage">
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <circle id="track" cx="10" cy="10" r="7.4"></circle>
        <circle cx="10" cy="10" r="7.4" id="arc" pathLength="100" stroke-dasharray="0 100"></circle>
      </svg>
    </button>
    <section id="usage" popover="manual">
      <header><strong></strong><span class="head-right"><small></small><span id="pct"></span></span></header>
      <div class="bar"></div><ul></ul><footer><span></span><span></span></footer>
    </section>`
  const select = s => root.querySelector(s)
  const button = select('button')
  const popup = select('section')
  const events = new AbortController()
  const options = { signal: events.signal, capture: true }
  let pinned = false, timer, last
  function hide() {
    clearTimeout(timer)
    pinned = false
    if (popup.matches(':popover-open')) popup.hidePopover()
    button.setAttribute('aria-expanded', 'false')
  }
  function show() {
    clearTimeout(timer)
    const rect = button.getBoundingClientRect()
    popup.showPopover()
    popup.style.left = Math.max(10, Math.min(innerWidth - popup.offsetWidth - 10, rect.right + 8 - popup.offsetWidth)) + 'px'
    popup.style.bottom = innerHeight - rect.top + 8 + 'px'
    popup.style.maxHeight = Math.max(0, rect.top - 16) + 'px'
    button.setAttribute('aria-expanded', 'true')
  }
  button.onclick = event => {
    event.stopPropagation()
    if (pinned) hide()
    else { pinned = true; show() }
  }
  for (const el of [button, popup]) {
    el.onpointerenter = () => { clearTimeout(timer); if (el === button) timer = setTimeout(show, 140) }
    el.onpointerleave = () => { clearTimeout(timer); if (!pinned) timer = setTimeout(hide, 170) }
  }
  document.addEventListener('pointerdown', event => { if (event.target !== host) hide() }, options)
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide() }, options)
  window.addEventListener('resize', hide, options)
  // Keep the frequent readings in the app's title bar. Open the full list in
  // the top layer so it isn't clipped by the draggable bar or the side pane.
  function installActivity() {
    document.getElementById('zhiyun-live')?.remove()
    const strip = document.createElement('span')
    strip.id = 'zhiyun-live'
    const shadow = strip.attachShadow({ mode:'closed' })
    shadow.innerHTML = `
      <style>
        :host {
          display:inline-flex; flex:none; align-items:center; align-self:center; position:relative; margin:0 8px 0 6px;
          --ink:var(--gl-ink,var(--foreground,CanvasText));
          --accent:var(--gl-accent,var(--primary,#1c6459));
          --gold:var(--gl-gold,#bd8028);
          --celadon:var(--gl-celadon,#6b8779);
          --muted:color-mix(in srgb,var(--ink) 66%,transparent);
          --sub:color-mix(in srgb,var(--ink) 52%,transparent);
          --line:var(--gl-line,color-mix(in srgb,var(--ink) 12%,transparent));
          --hover:color-mix(in srgb,var(--accent) 8%,transparent);
          --folio:color-mix(in srgb,var(--accent) 6%,transparent);
          --err:#c44536;
          font:12px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;
          color:var(--ink); font-variant-numeric:tabular-nums
        }
        :host,section,button,summary { -webkit-app-region:no-drag }
        [hidden] { display:none!important }
        button { font:inherit; color:inherit; border:0; padding:0; background:transparent; cursor:pointer; border-radius:8px; transition:background .15s ease,border-color .15s ease,color .15s ease }
        button:hover:not(:disabled),summary:hover { background:var(--hover) }
        button:disabled { cursor:default; opacity:.34 }
        button:focus-visible,summary:focus-visible { outline:2px solid var(--accent); outline-offset:1px }

        /* Titlebar Telemetry Capsule */
        #live {
          display:inline-flex; align-items:center; gap:0; height:26px; padding:0 9px 0 8px;
          border-radius:999px; white-space:nowrap; font-size:11.5px;
          background:color-mix(in srgb,var(--ink) 4.5%,transparent);
          border:1px solid color-mix(in srgb,var(--ink) 12%,transparent);
        }
        #live:hover,#live[aria-expanded=true] {
          background:color-mix(in srgb,var(--accent) 9%,transparent);
          border-color:color-mix(in srgb,var(--accent) 28%,transparent)
        }
        #live.running {
          background:color-mix(in srgb,var(--accent) 7.5%,transparent);
          border-color:color-mix(in srgb,var(--accent) 32%,transparent)
        }
        #live .seg { display:inline-flex; gap:4px; align-items:center; color:var(--muted); padding:0 8px; position:relative }
        #live .seg:first-of-type { padding-left:6px }
        #live .seg:not([hidden])~.seg::before {
          content:""; position:absolute; left:0; top:50%; transform:translateY(-50%);
          width:1px; height:10px; background:var(--line)
        }
        b { color:var(--ink); font-weight:570 }
        em { font-style:normal; font-size:11px; color:var(--muted) }
        #live svg,summary svg { width:12px; height:12px; fill:none; stroke:var(--muted); stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; flex:none; transition:transform .18s cubic-bezier(.22,1,.36,1) }
        #live[aria-expanded=true] .chev { transform:rotate(180deg); stroke:var(--accent) }
        #live .beat { display:inline-flex; align-items:center; height:13px; gap:2px; padding:0 2px 0 1px }
        .beat i { display:block; height:4px; width:2px; border-radius:2px; background:var(--accent); opacity:.8 }
        .beat i:nth-child(2) { height:8px; animation-delay:-.4s }
        .beat i:nth-child(3) { height:12px; animation-delay:-.2s }
        .beat i:nth-child(4) { height:7px; animation-delay:-.65s }
        .beat i:last-child { animation-delay:-.5s }
        #live.running .beat i { opacity:1; animation-name:wave; animation-timing-function:ease-in-out; animation-duration:.72s; animation-iteration-count:infinite; animation-direction:alternate }
        #live .elapsed { color:var(--accent); font-weight:550 }
        #live .rate b { color:var(--accent) }
        #live .cost b { color:var(--ink) }
        #live.changed { animation:flash 1.1s ease-out }
        @keyframes wave { from { transform:scaleY(.38) } to { transform:scaleY(1.18) } }
        @keyframes flash { from { background:color-mix(in srgb,var(--accent) 22%,transparent) } to { background:color-mix(in srgb,var(--ink) 4.5%,transparent) } }

        /* Call-History Popover */
        section {
          color:var(--ink);
          background:color-mix(in srgb,var(--gl-surface,var(--popover,Canvas)) 96%,transparent);
          backdrop-filter:blur(20px) saturate(1.15);
          position:fixed; inset:auto; margin:0; width:min(584px,calc(100vw - 24px)); box-sizing:border-box;
          border:1px solid var(--line); border-radius:16px;
          box-shadow:0 16px 48px rgba(6,20,24,.22),0 2px 6px rgba(6,20,24,.08),inset 0 1px 0 var(--gl-spec,rgba(255,255,255,.12));
          padding:0; font:inherit; font-variant-numeric:tabular-nums; overflow:hidden; text-align:left; white-space:normal
        }
        section:popover-open { animation:appear .14s cubic-bezier(.22,1,.36,1) }
        @keyframes appear { from { opacity:.68; transform:translateY(-4px) scale(.99) } to { opacity:1; transform:none } }
        header,footer { display:flex; align-items:center; gap:10px; padding:11px 16px }
        header { border-bottom:1px solid var(--line) }
        strong { font-weight:600; font-size:13.5px; color:var(--ink); flex:none }
        #title { color:var(--muted); font-size:12px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
        .ico-btn { display:inline-grid; place-items:center; width:26px; height:26px; border-radius:7px; color:var(--muted) }
        .ico-btn svg { width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round }
        #close,#prev { margin-left:auto }
        footer { border-top:1px solid var(--line); padding:8px 16px; color:var(--muted); font-size:11.5px; gap:6px }
        footer .ico-btn { border:1px solid var(--line); width:24px; height:24px; border-radius:7px }
        footer .ico-btn:hover:not(:disabled) { border-color:color-mix(in srgb,var(--accent) 36%,transparent); color:var(--accent) }
        #page { padding:0 4px; color:var(--ink); font-weight:520 }

        summary,#head { display:grid; align-items:center; grid-template-columns:1.02fr .66fr .78fr 180px .78fr; gap:6px; text-align:right; padding:10px 16px }
        #head { color:var(--sub); font-size:11px; font-weight:530; padding-block:8px; background:color-mix(in srgb,var(--ink) 3.5%,transparent); border-bottom:1px solid var(--line) }
        summary { list-style:none; cursor:pointer; transition:background .14s ease }
        summary::-webkit-details-marker { display:none }
        summary span:first-child,#head span:first-child { text-align:left; display:flex; gap:6px; align-items:center }
        #head span:first-child { padding-left:18px }
        summary .ts { display:inline-flex; flex-direction:column; line-height:1.25 }
        summary .ts-line { display:inline-flex; align-items:center; gap:3px }
        summary .approx { color:var(--sub); font-size:10.5px }
        summary span:last-child { color:var(--accent); font-weight:580 }
        summary svg { transform:rotate(-90deg) }
        details[open] { background:var(--folio); box-shadow:inset 2.5px 0 0 var(--accent) }
        details[open] summary svg { transform:none; stroke:var(--accent) }
        details+details { border-top:1px solid var(--line) }

        /* Expanded Folio Micro-Hierarchy */
        .detail-body { padding:2px 16px 13px 34px; display:flex; flex-direction:column; gap:8px }
        .meta { display:flex; align-items:center; flex-wrap:wrap; gap:5px 12px; color:var(--muted); font-size:11.5px }
        .model-tag {
          display:inline-flex; align-items:center; padding:2px 8px; border-radius:6px;
          background:color-mix(in srgb,var(--accent) 11%,transparent);
          color:var(--accent); font-weight:570; font-size:11.5px
        }
        .tok-bar {
          display:flex; height:3.5px; width:100%; border-radius:999px; overflow:hidden;
          background:color-mix(in srgb,var(--ink) 8%,transparent); gap:1.5px
        }
        .tok-bar i { display:block; height:100%; border-radius:999px }
        .tok-bar .t-cache { background:var(--accent) }
        .tok-bar .t-input { background:var(--gold) }
        .trio {
          display:inline-grid; grid-template-columns:48px 14px 42px 14px 44px;
          align-items:baseline; justify-items:center; justify-self:center
        }
        .trio i { font-style:normal; font-size:10.5px; color:var(--sub); opacity:.34; justify-self:center }
        .trio .t-in { color:var(--muted) }
        .trio .t-think { color:color-mix(in srgb,var(--accent) 44%,var(--ink)); font-weight:500 }
        .trio .t-out { color:var(--ink); font-weight:570 }
        .dim { opacity:.44 }
        .kv { display:inline-flex; align-items:baseline; gap:4px }
        .kv em { font-size:11px; color:var(--sub) }
        .kv b { font-size:11.5px; font-weight:540; color:var(--ink) }
        .tools-list { display:flex; flex-wrap:wrap; gap:5px }
        .tool-chip {
          display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px 5px; padding:2px 7px; border-radius:6px;
          background:color-mix(in srgb,var(--ink) 4.5%,transparent);
          border:1px solid var(--line); font-size:11px; color:var(--ink); max-width:100%; overflow-wrap:anywhere
        }
        .tool-chip.is-err {
          color:var(--err); background:color-mix(in srgb,var(--err) 10%,transparent);
          border-color:color-mix(in srgb,var(--err) 26%,transparent)
        }
        .tool-chip .mcp-tag { font-size:10px; font-weight:600; color:var(--accent); opacity:.9 }
        .tool-chip code { font:500 11px/1.3 ui-monospace,"SF Mono",Menlo,monospace }
        .tool-chip .files { color:var(--muted); font-size:10.5px }
        #list { overflow:auto; max-height:clamp(140px,100dvh - 205px,500px); scrollbar-width:thin }
        #empty { text-align:center; padding:26px; color:var(--muted) }
        .day { font-size:10px; color:var(--sub); display:block }
        @media(max-width:1230px) { #live .cost { display:none } }
        @media(max-width:1090px) { #live .speed { display:none } }
        @media(max-width:880px) { #live .seg { padding:0 6px } #live em { display:none } }
        @media(max-width:650px) { #live .seg { display:none } }
        @media(max-width:460px) {
          summary,#head { font-size:11px; padding-inline:10px; gap:2px; grid-template-columns:1fr .62fr .74fr 136px .82fr }
          .trio { grid-template-columns:42px 10px 36px 10px 38px }
        }
        @media(prefers-reduced-motion:reduce) { *,#live.running .beat i,#live.changed,section:popover-open { animation:none; transition:none } }
      </style>
      <button id="live" type="button" aria-expanded="false" aria-controls="calls" popovertarget="calls">
        <span class="beat" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="seg elapsed" hidden></span>
        <span class="seg ttft"><em></em><b></b></span>
        <span class="seg rate"><em></em><b></b></span>
        <span class="seg speed"><b></b><em>tok/s</em></span>
        <span class="seg cost"><b></b></span>
        <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      <section popover="auto" id="calls">
        <header>
          <strong></strong><span id="title"></span>
          <button type="button" class="ico-btn" id="close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg></button>
        </header>
        <div id="head"></div><div id="list"></div><div id="empty" hidden></div>
        <footer>
          <span id="count"></span>
          <button type="button" class="ico-btn" id="prev"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3.5-4.5 4.5L10 12.5"/></svg></button>
          <span id="page"></span>
          <button type="button" class="ico-btn" id="next"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg></button>
        </footer>
      </section>`
    const get = selector => shadow.querySelector(selector)
    const trigger = get('#live')
    const calls = get('#calls')
    const list = get('#list')
    let page = 0, renderedPage = 0, key, lastStep, openStep, tick
    function position() {
      const r = trigger.getBoundingClientRect()
      calls.style.top = (r.bottom + 8) + 'px'
      calls.style.maxHeight = (innerHeight - r.bottom - 20) + 'px'
      calls.style.left = Math.max(10,Math.min(innerWidth - calls.offsetWidth - 10,r.right - calls.offsetWidth)) + 'px'
    }
    trigger.onclick = event => event.stopPropagation()
    calls.ontoggle = () => {
      const open = calls.matches(':popover-open')
      trigger.setAttribute('aria-expanded',open)
      if (open) position()
    }
    get('#close').onclick = () => calls.hidePopover()
    function turn(delta) {
      page += delta
      openStep = undefined
      get('#prev').disabled = get('#next').disabled = true
      get('#page').textContent = '…'
    }
    get('#prev').onclick = () => turn(-1)
    get('#next').onclick = () => turn(1)
    window.addEventListener('resize', () => { if (calls.matches(':popover-open')) position() },options)
    function add(el, tag, text, cls = '') {
      const part = document.createElement(tag)
      if (cls) part.className = cls
      if (text) part.textContent = text
      el.append(part)
      return part
    }
    function update(data, lang) {
      if (!strip.isConnected) {
        const bar = document.querySelector('[class*="@container/titlebar"]')
        const controls = document.querySelector('[data-testid="toggle-aux-sidebar"]')?.closest('.absolute.right-0')
        const right = bar?.querySelector(':scope > div.shrink-0')
        if (right) right.before(strip)
        else if (controls) controls.prepend(strip)
        else if (bar) bar.append(strip)
        else return
      }
      if (page !== data.page) return
      const stamp = lang + JSON.stringify(data)
      if (key === stamp) return
      const newPage = renderedPage !== page
      renderedPage = page
      key = stamp
      const zh = lang === 'zh'
      const txt = (cn,en) => zh ? cn : en
      const fmt = n => n.toLocaleString('en-US')
      const fmtTok = n => n == null ? '—' : n >= 999950 ? (n / 1e6).toFixed(n >= 9995000 ? 1 : 2) + 'M' : n >= 1000 ? (n / 1e3).toFixed(1) + 'k' : String(n)
      const seconds = n => n == null ? '—' : n < 1 ? Math.round(n * 1000) + 'ms' : +n.toFixed(2) + 's'
      const cost = row => row?.cost == null ? '—' : (row.source === 'ledger' ? '' : '~') + '$' + row.cost.toFixed(row.cost > 0 && row.cost < 1e-4 ? 6 : 4)
      const rate = row => row && (row.cache + row.input) ? (row.cache * 100 / (row.cache + row.input)).toFixed(2) + '%' : '—'
      const speed = row => row?.speed == null ? '—' : row.speed.toFixed(1)
      const first = txt('首字','TTFT'), hit = txt('命中','Hit')
      const row = data.latest
      if (lastStep != null && row && lastStep !== row.step) {
        trigger.classList.remove('changed')
        void trigger.offsetWidth
        trigger.classList.add('changed')
      }
      lastStep = row?.step
      trigger.classList.toggle('running',data.busy)
      get('.elapsed').hidden = !data.busy
      clearInterval(tick)
      if (data.busy) {
        const started = data.started
        const elapsed = () => {
          get('.elapsed').textContent = txt('运行中','Running') + (started ? ' ' + Math.max(0,Math.floor((Date.now() - started)/1000)) + 's' : '')
        }
        elapsed()
        tick = setInterval(elapsed,1000)
      }
      get('.ttft em').textContent = first
      get('.ttft b').textContent = seconds(row?.ttft)
      get('.rate em').textContent = hit
      get('.rate b').textContent = rate(row)
      get('.speed b').textContent = speed(row)
      get('.cost b').textContent = cost(row)
      const heading = txt('调用明细','Call history')
      trigger.title = [txt('最近调用','Latest call'),txt('首 Token 延迟','TTFT') + ' ' + seconds(row?.ttft),txt('缓存命中率','Cache hit') + ' ' + rate(row),speed(row) + ' tok/s',cost(row)].join(' · ')
      trigger.setAttribute('aria-label',txt('知韫','Zhiyun') + ' · ' + heading + ' · ' + trigger.title)
      get('strong').textContent = heading
      get('#title').textContent = get('#title').title = data.title || txt('当前会话','Current chat')
      get('#close').setAttribute('aria-label',txt('关闭','Close'))
      const head = get('#head')
      head.replaceChildren()
      for (const title of [txt('时间','Time'),txt('首字','TTFT'),txt('命中率','Hit')]) add(head,'span',title)
      const headTrio = add(head,'span','','trio')
      add(headTrio,'span',txt('输入','In'))
      add(headTrio,'i','/')
      add(headTrio,'span',txt('思考','Think'))
      add(headTrio,'i','/')
      add(headTrio,'span',txt('输出','Out'))
      add(head,'span',txt('费用','Cost'))
      const scroll = list.scrollTop
      list.replaceChildren()
      for (const record of data.entries) {
        const line = add(list,'details','')
        const label = add(line,'summary','')
        const date = new Date(record.at)
        const clock = add(label,'span','')
        clock.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>'
        const tsWrap = add(clock,'span','','ts')
        const tsLine = add(tsWrap,'span','','ts-line')
        add(tsLine,'time',date.toLocaleTimeString('en-GB'))
        if (record.provisional) add(tsLine,'span','≈','approx')
        if (date.toDateString() !== new Date().toDateString()) {
          add(tsWrap,'small',(date.getMonth() + 1) + '/' + date.getDate(),'day')
        }
        clock.title = date.toLocaleString()
        add(label,'span',seconds(record.ttft))
        add(label,'span',rate(record))
        const inputAll = record.input + record.cache
        const thinkVal = record.thinking
        const respVal = record.response != null ? record.response : (thinkVal != null ? Math.max(0, record.output - thinkVal) : record.output)
        const trio = add(label,'span','','trio')
        add(trio,'span',fmtTok(inputAll),inputAll ? 't-in' : 't-in dim')
        add(trio,'i','/')
        add(trio,'span',thinkVal != null ? fmtTok(thinkVal) : '—',thinkVal ? 't-think' : 't-think dim')
        add(trio,'i','/')
        add(trio,'span',fmtTok(respVal),respVal ? 't-out' : 't-out dim')
        trio.title = [
          txt('输入 ','Input ') + fmt(inputAll) + ' (' + txt('未缓存 ','Uncached ') + fmt(record.input) + ' · ' + txt('缓存 ','Cached ') + fmt(record.cache) + ')',
          txt('思考 ','Thinking ') + (thinkVal != null ? fmt(thinkVal) : '—'),
          txt('输出 ','Output ') + fmt(respVal)
        ].join(' / ')
        const price = add(label,'span',cost(record))
        price.title = record.cost == null
          ? txt('未计价','Unpriced')
          : record.source === 'ledger' ? txt('本机账本','Local ledger') : txt('参考费用，~ 表示估算','Reference cost, ~ estimated')

        const body = add(line,'div','','detail-body')
        const modelRow = add(body,'div','','meta')
        const name = record.model || txt(record.checkpoint ? '上下文压缩' : '模型调用', record.checkpoint ? 'Checkpoint' : 'Model call')
        add(modelRow,'span',zh && window.guanlanChinese ? window.guanlanChinese.model(name) : name,'model-tag')
        const durKv = add(modelRow,'span','','kv')
        add(durKv,'em',txt('耗时','Duration')); add(durKv,'b',seconds(record.duration))
        const spdKv = add(modelRow,'span','','kv')
        add(spdKv,'b',speed(record)); add(spdKv,'em','tok/s')

        if (inputAll > 0) {
          const bar = add(body,'div','','tok-bar')
          if (record.cache) add(bar,'i','','t-cache').style.width = (record.cache * 100 / inputAll).toFixed(2) + '%'
          if (record.input) add(bar,'i','','t-input').style.width = (record.input * 100 / inputAll).toFixed(2) + '%'
        }

        const tokens = add(body,'div','','meta')
        for (const [k, v, tip] of [
          [txt('输入/思考/输出','In/Think/Out'), [fmtTok(inputAll), thinkVal != null ? fmtTok(thinkVal) : '—', fmtTok(respVal)].join(' / '), [fmt(inputAll), thinkVal != null ? fmt(thinkVal) : '—', fmt(respVal)].join(' / ')],
          [txt('未缓存','Uncached'), fmtTok(record.input), fmt(record.input)],
          [txt('缓存','Cached'), fmtTok(record.cache), fmt(record.cache)]
        ]) {
          const kv = add(tokens,'span','','kv')
          kv.title = tip
          add(kv,'em',k); add(kv,'b',v)
        }

        if (record.events?.length) {
          const tools = add(body,'div','','tools-list')
          for (const event of record.events) {
            const chip = add(tools,'span','','tool-chip' + (event.status === 'ERROR' ? ' is-err' : ''))
            if (event.service) add(chip,'span','MCP','mcp-tag')
            add(chip,'code',event.tool)
            if (event.files.length) add(chip,'span',event.files.join(', '),'files')
            if (event.status === 'ERROR') add(chip,'span',txt('失败','Failed'))
          }
        }
        line.open = openStep === undefined ? record === data.entries[0] : openStep === record.step
        label.onclick = event => {
          event.preventDefault()
          const close = line.open
          list.querySelector('details[open]')?.removeAttribute('open')
          line.open = !close
          openStep = close ? null : record.step
        }
      }
      list.scrollTop = newPage ? 0 : scroll
      get('#empty').hidden = !!data.entries.length
      get('#empty').textContent = txt('等待本次调用返回数据','Waiting for usage data')
      get('#count').textContent = fmt(data.count) + txt(' 次调用',' calls')
      get('#page').textContent = (page + 1) + ' / ' + data.pages
      get('#prev').disabled = !page
      get('#prev').title = txt('上一页','Previous page')
      get('#next').disabled = page >= data.pages - 1
      get('#next').title = txt('下一页','Next page')
      if (calls.matches(':popover-open')) position()
    }
    function clear() {
      clearInterval(tick)
      if (calls.matches(':popover-open')) calls.hidePopover()
      strip.remove()
      key = lastStep = openStep = undefined
      page = renderedPage = 0
    }
    return { update, clear, get page() { return page } }
  }
  const activity = installActivity()

  function clear() {
    activity.clear()
    hide()
    host.remove()
    last = ''
  }
  function session() {
    const id = location.pathname.match(/^\/c\/([a-f0-9-]{36})(?:\/|$)/i)?.[1] || new URLSearchParams(location.search).get('cascadeId')
    return /^[a-f0-9-]{36}$/i.test(id) ? id : ''
  }
  function update(id, view, lang) {
    if (id !== session() || !view) return clear()
    activity.update(view, lang)
    const data = view.capacity
    // An empty composer replaces Send with voice controls.
    const composer = [...document.querySelectorAll('.surface-composer')].find(el => el.getClientRects().length)
    if (!composer || !data) {
      hide()
      host.remove()
      last = ''
      return
    }
    if (!composer.contains(host)) {
      let anchor = composer.querySelector('[data-testid="send-button"],[data-testid="stop-button"],[aria-label="Record voice memo"],[aria-label="录制语音备忘"]')
      if (!anchor) anchor = [...composer.querySelectorAll('button')].findLast(el => el.getClientRects().length)
      if (!anchor) return
      while (anchor.parentElement.childElementCount === 1 && anchor.parentElement !== composer) {
        anchor = anchor.parentElement
      }
      anchor.before(host)
    }
    const stamp = lang + JSON.stringify(data)
    if (last === stamp) return
    last = stamp
    const { used, limit, groups } = data
    const zh = lang === 'zh'
    const fmt = n => n.toLocaleString('en-US')
    const fmtTok = n => n >= 999950 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1000 ? +(n / 1e3).toFixed(1) + 'k' : String(n)
    const pct = n => n > 0 && n < .001 ? '<0.1%' : +(100 * n).toFixed(1) + '%'
    const ratio = used / limit
    const title = zh ? '上下文容量' : 'Context window'
    host.style.setProperty('--tint', ratio >= .95 ? '#cc4538' : ratio >= .8 ? '#d4861e' : 'var(--gl-accent, var(--primary, #2e8b7a))')
    button.setAttribute('aria-label', (zh ? '知韫 · ' : 'Zhiyun · ') + title + ' ' + pct(ratio))
    select('#arc').setAttribute('stroke-dasharray', Math.min(100, ratio * 100) + ' 100')
    select('strong').textContent = title
    select('small').textContent = fmtTok(used) + ' / ' + fmtTok(limit)
    select('small').title = fmt(used) + ' / ' + fmt(limit) + ' Tokens'
    select('#pct').textContent = pct(ratio)
    const bar = select('.bar'), list = select('ul')
    bar.replaceChildren()
    list.replaceChildren()
    const colors = ['#2f8a78','#4c7fa3','#c88d32','#7d6ea6','#c46849','#5ca39d','#968262','#869599']
    for (const [i, group] of (groups.length ? groups : [{ tokens:used }]).entries()) {
      const segment = document.createElement('i')
      segment.style.setProperty('--color', colors[i % colors.length])
      bar.append(segment)
      if (group.label) {
        const li = document.createElement('li')
        li.append(segment.cloneNode())
        for (const [tag, text, tip] of [['span',group.label[zh ? 0 : 1]],['em',fmtTok(group.tokens),fmt(group.tokens) + ' Tokens'],['b',pct(group.tokens / used)]]) {
          const el = document.createElement(tag)
          el.textContent = text
          if (tip) el.title = tip
          li.append(el)
        }
        list.append(li)
      }
      segment.style.width = group.tokens * 100 / limit + '%'
    }
    const free = Math.max(0, limit - used)
    select('footer span').textContent = zh ? '剩余容量' : 'Free capacity'
    select('footer span:last-child').textContent = fmtTok(free) + ' Tokens'
    select('footer span:last-child').title = fmt(free) + ' Tokens'
  }
  window.zhiyunMeter = {
    state: () => [session(),activity.page], update, clear,
    dispose() { clear(); events.abort(); delete window.zhiyunMeter }
  }
  return true
}
