// Run inside the same isolated top-level world as the theme. No credentials enter the page.
export function installMeter() {
  window.zhiyunMeter?.dispose()
  document.getElementById('zhiyun-capacity')?.remove()
  const host = document.createElement('span')
  host.id = 'zhiyun-capacity'
  const root = host.attachShadow({ mode: 'closed' })
  // Song-style serif for headings, and a faint paper grain under both popovers.
  const SERIF = `"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",Georgia,serif`
  const GRAIN = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .07 0'/></filter><rect width='160' height='160' filter='url(%23g)'/></svg>") 0 0/160px 160px`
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
      #segs circle { stroke-linecap:butt; transition:stroke-dasharray .4s cubic-bezier(.22,1,.36,1),stroke-dashoffset .4s cubic-bezier(.22,1,.36,1) }
      section {
        --ink:var(--zy-ink,var(--foreground,CanvasText));
        --soft:color-mix(in srgb,var(--ink) 68%,transparent);
        --line:var(--zy-line,color-mix(in srgb,var(--ink) 12%,transparent));
        position:fixed; inset:auto; margin:0; box-sizing:border-box; width:min(348px,calc(100vw - 20px));
        background:${GRAIN},color-mix(in srgb,var(--zy-surface,var(--popover,Canvas)) 95%,transparent);
        backdrop-filter:blur(20px) saturate(1.15); color:var(--ink);
        border:1px solid var(--line); border-radius:16px;
        padding:14px 16px 13px;
        box-shadow:0 14px 42px rgba(6,20,24,.20),0 2px 6px rgba(6,20,24,.07),inset 0 1px 0 var(--zy-spec,rgba(255,255,255,.12));
        font:12.5px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;
        font-variant-numeric:tabular-nums; text-align:left; white-space:normal
      }
      section:popover-open { animation:capIn .15s cubic-bezier(.22,1,.36,1) }
      @keyframes capIn { from { opacity:.6; transform:translateY(4px) scale(.985) } to { opacity:1; transform:none } }
      header,footer,li { display:flex; align-items:center; justify-content:space-between; gap:8px }
      .head-right { display:inline-flex; align-items:center; gap:7px }
      small,b,em { font:inherit; font-style:normal; font-variant-numeric:tabular-nums }
      small,em,footer { color:var(--soft); font-size:11.5px }
      strong { font:600 14px/1.3 ${SERIF}; letter-spacing:.06em; color:var(--ink) }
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
      footer { margin-top:10px; border-top:1px solid var(--line); padding-top:10px; flex-wrap:wrap; row-gap:5px }
      footer .foot-l { display:inline-flex; align-items:center; gap:6px; white-space:nowrap }
      footer .compact-tip { font-size:11px; font-weight:600; white-space:nowrap; color:var(--tint) }
      footer .compact-tip::before { content:"·"; margin-right:6px; color:var(--soft); font-weight:400 }
      footer > .foot-r { color:var(--ink); font-weight:550; white-space:nowrap; margin-left:auto }
      @media (prefers-reduced-motion:reduce) { #arc,#segs circle,.bar i,section:popover-open { animation:none; transition:none } }
    </style>
    <button type="button" aria-expanded="false" aria-controls="usage">
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <circle id="track" cx="10" cy="10" r="7.4"></circle>
        <g id="segs"></g>
        <circle cx="10" cy="10" r="7.4" id="arc" pathLength="100" stroke-dasharray="0 100"></circle>
      </svg>
    </button>
    <section id="usage" popover="manual">
      <header><strong></strong><span class="head-right"><small></small><span id="pct"></span></span></header>
      <div class="bar"></div><ul></ul><footer><span class="foot-l"></span><span class="foot-r"></span></footer>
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
          --ink:var(--zy-ink,var(--foreground,CanvasText));
          --accent:var(--zy-accent,var(--primary,#1c6459));
          --gold:var(--zy-gold,#bd8028);
          --celadon:var(--zy-celadon,#6b8779);
          --muted:color-mix(in srgb,var(--ink) 66%,transparent);
          --sub:color-mix(in srgb,var(--ink) 52%,transparent);
          --line:var(--zy-line,color-mix(in srgb,var(--ink) 12%,transparent));
          --hover:color-mix(in srgb,var(--accent) 8%,transparent);
          --folio:color-mix(in srgb,var(--accent) 6%,transparent);
          --err:#c44536;
          /* Song palette for the always-dark HUD. 天青 and 缃金 follow the active theme. */
          --hud-bg:color-mix(in srgb,var(--accent) 8%,rgba(13,19,24,.95));
          --hud-ink:#edf1ee;                                         /* 月白 */
          --hud-muted:#c6cfcb;
          --hud-sub:#8e9b98;
          --hud-line:rgba(206,224,218,.13);
          --hud-in:color-mix(in srgb,var(--celadon) 45%,#c2e1dc);     /* 天青 · input / TTFT */
          --hud-think:#c3a7c6;                                       /* 藕荷 · thinking */
          --hud-good:#a9c98f;                                        /* 竹青 · cache hit / speed */
          --hud-aux:#a0abcf;                                         /* 黛蓝 · auxiliary */
          --hud-gold:color-mix(in srgb,var(--gold) 45%,#f1dcae);     /* 缃金 · cost */
          --hud-low:#dc9b63;                                         /* 橘 · low */
          --hud-hot:#e3876f;                                         /* 朱砂 · error / hot */
          --hud-glow-a:color-mix(in srgb,var(--hud-in) 15%,transparent);
          --hud-glow-b:color-mix(in srgb,var(--hud-gold) 11%,transparent);
          font:12px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;
          color:var(--ink); font-variant-numeric:tabular-nums
        }
        :host,section,button,summary { -webkit-app-region:no-drag }
        [hidden] { display:none!important }
        button { font:inherit; color:inherit; border:0; padding:0; background:transparent; cursor:pointer; border-radius:8px; transition:background .15s ease,border-color .15s ease,color .15s ease }
        button:hover:not(:disabled),summary:hover { background:var(--hover) }
        button:disabled { cursor:default; opacity:.34 }
        button:focus-visible,summary:focus-visible { outline:2px solid var(--accent); outline-offset:1px }
        .u { font-size:.76em; font-weight:500; opacity:.58; margin-left:.5px; letter-spacing:0 }
        .cur { font-size:.8em; font-weight:500; opacity:.62; margin-right:.5px }

        /* Titlebar capsule */
        #live {
          display:inline-flex; align-items:center; gap:0; height:26px; padding:0 9px 0 8px;
          border-radius:999px; white-space:nowrap; font-size:11.5px; color:var(--hud-ink);
          background:
            radial-gradient(90px 32px at 14% 0%,var(--hud-glow-a),transparent 72%),
            radial-gradient(90px 32px at 88% 100%,var(--hud-glow-b),transparent 72%),
            var(--hud-bg);
          border:1px solid color-mix(in srgb,var(--hud-ink) 20%,transparent);
          box-shadow:0 2px 10px rgba(4,10,14,.24),inset 0 1px 0 rgba(255,255,255,.10);
          transition:background .16s ease,border-color .16s ease,box-shadow .16s ease
        }
        #live:hover,#live[aria-expanded=true] {
          background:
            radial-gradient(100px 34px at 16% 0%,color-mix(in srgb,var(--hud-in) 24%,transparent),transparent 72%),
            radial-gradient(100px 34px at 86% 100%,color-mix(in srgb,var(--hud-gold) 18%,transparent),transparent 72%),
            var(--hud-bg);
          border-color:color-mix(in srgb,var(--hud-in) 46%,transparent);
          box-shadow:0 3px 14px color-mix(in srgb,var(--hud-in) 14%,transparent),inset 0 1px 0 rgba(255,255,255,.14)
        }
        #live.running {
          border-color:color-mix(in srgb,var(--hud-good) 42%,transparent);
          box-shadow:0 2px 12px color-mix(in srgb,var(--hud-good) 14%,transparent),inset 0 1px 0 rgba(255,255,255,.12)
        }
        #live:focus-visible { outline:2px solid var(--hud-in); outline-offset:1px }
        #live .seg { display:inline-flex; gap:4px; align-items:center; color:var(--hud-muted); padding:0 7px; position:relative }
        #live .seg:first-of-type,#live .elapsed[hidden]+.seg { padding-left:6px }
        #live .seg:not([hidden])~.seg::before {
          content:""; position:absolute; left:0; top:50%; transform:translateY(-50%);
          width:1px; height:10px; background:color-mix(in srgb,var(--hud-ink) 18%,transparent)
        }
        b { color:var(--hud-ink); font-weight:580 }
        em { font-style:normal; font-size:11px; color:var(--hud-sub) }
        #live svg,summary svg { width:12px; height:12px; fill:none; stroke:var(--hud-sub); stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round; flex:none; transition:transform .18s cubic-bezier(.22,1,.36,1),stroke .16s ease }
        #live:hover .chev,#live[aria-expanded=true] .chev { stroke:var(--hud-in) }
        #live[aria-expanded=true] .chev { transform:rotate(180deg) }
        #live .beat { display:inline-flex; align-items:center; height:13px; gap:2px; padding:0 2px 0 1px }
        .beat i { display:block; height:4px; width:2px; border-radius:2px; background:var(--hud-good); opacity:.8 }
        .beat i:nth-child(2) { height:8px; background:var(--hud-in); animation-delay:-.4s }
        .beat i:nth-child(3) { height:12px; background:var(--hud-think); animation-delay:-.2s }
        .beat i:nth-child(4) { height:7px; background:var(--hud-aux); animation-delay:-.65s }
        .beat i:last-child { background:var(--hud-gold); animation-delay:-.5s }
        #live.running .beat i { opacity:1; animation-name:wave; animation-timing-function:ease-in-out; animation-duration:.9s; animation-iteration-count:infinite; animation-direction:alternate }
        #live .elapsed { color:var(--hud-good); font-weight:580 }
        #live .ttft b { color:var(--hud-in) }
        #live .rate b { color:var(--hud-good) }
        #live .rate.is-low b { color:var(--hud-low) }
        #live.changed { animation:flash 1.1s ease-out }
        @keyframes wave { from { transform:scaleY(.42) } to { transform:scaleY(1.12) } }
        @keyframes flash { from { box-shadow:0 0 0 2px color-mix(in srgb,var(--hud-in) 42%,transparent),0 0 16px color-mix(in srgb,var(--hud-gold) 28%,transparent) } to { box-shadow:0 2px 10px rgba(4,10,14,.24) } }

        /* Call-history popover */
        section {
          color:var(--hud-ink);
          color-scheme:dark;
          background:
            ${GRAIN},
            radial-gradient(240px 120px at 8% 0%,var(--hud-glow-a),transparent 70%),
            radial-gradient(240px 130px at 94% 4%,var(--hud-glow-b),transparent 72%),
            var(--hud-bg);
          backdrop-filter:blur(24px) saturate(1.2);
          position:fixed; inset:auto; margin:0; width:min(496px,calc(100vw - 24px)); box-sizing:border-box;
          border:1px solid color-mix(in srgb,var(--hud-ink) 17%,transparent); border-radius:16px;
          box-shadow:0 20px 56px rgba(4,10,14,.46),0 4px 14px rgba(4,10,14,.26),inset 0 1px 0 rgba(255,255,255,.12);
          padding:0; font:inherit; font-variant-numeric:tabular-nums; overflow:hidden; text-align:left; white-space:normal
        }
        /* On a light host the heavy dark drop shadow looks dirty; use a lighter, theme-tinted one. */
        section.on-light {
          box-shadow:0 18px 44px color-mix(in srgb,var(--accent) 18%,rgba(20,32,38,.18)),0 3px 10px rgba(20,32,38,.10),inset 0 1px 0 rgba(255,255,255,.12)
        }
        /* A thin ink-wash rule: quiet when idle, slowly drifting while the agent works. */
        section::before {
          content:""; position:absolute; left:0; right:0; top:0; height:1.5px; z-index:2; pointer-events:none;
          background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--hud-in) 70%,transparent) 24%,var(--hud-gold) 50%,color-mix(in srgb,var(--hud-in) 70%,transparent) 76%,transparent);
          background-size:200% 100%; background-position:50% 0;
          opacity:.5
        }
        section.is-busy::before { animation:inkFlow 4.8s ease-in-out infinite alternate; opacity:.95 }
        @keyframes inkFlow { from { background-position:100% 0 } to { background-position:0% 0 } }
        section:popover-open { display:flex; flex-direction:column; animation:appear .16s cubic-bezier(.22,1,.36,1) }
        @keyframes appear { from { opacity:.68; transform:translateY(-4px) scale(.985) } to { opacity:1; transform:none } }
        section button:hover:not(:disabled),section summary:hover { background:color-mix(in srgb,var(--hud-ink) 8%,transparent) }
        section button:focus-visible,section summary:focus-visible { outline:2px solid var(--hud-in); outline-offset:1px }
        header,footer { display:flex; align-items:center; gap:8px; padding:11px 14px 10px; flex:none }
        header { border-bottom:1px solid var(--hud-line) }
        .head-beat { display:inline-flex; align-items:center; height:13px; gap:2px; flex:none }
        .head-beat i { display:block; width:2.2px; height:5px; border-radius:2px; background:var(--hud-good); opacity:.8 }
        .head-beat i:nth-child(2) { height:10px; background:var(--hud-in); animation-delay:-.35s }
        .head-beat i:nth-child(3) { height:13px; background:var(--hud-think); animation-delay:-.15s }
        .head-beat i:last-child { height:7px; background:var(--hud-gold); animation-delay:-.55s }
        section.is-busy .head-beat i { opacity:1; animation:wave .9s ease-in-out infinite alternate }
        #title { color:var(--hud-ink); font:600 13px/1.35 ${SERIF}; letter-spacing:.03em; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; min-width:0; flex:1 }
        #live-pill {
          display:inline-flex; align-items:center; gap:5px; flex:none; height:21px; padding:0 8.5px; white-space:nowrap;
          border-radius:999px; font-size:10.5px; font-weight:600; color:var(--hud-good);
          background:color-mix(in srgb,var(--hud-good) 13%,transparent);
          border:1px solid color-mix(in srgb,var(--hud-good) 32%,transparent)
        }
        #live-pill i {
          width:5.5px; height:5.5px; border-radius:50%; background:var(--hud-good);
          box-shadow:0 0 5px color-mix(in srgb,var(--hud-good) 70%,transparent); animation:dotPulse 1.6s ease-in-out infinite
        }
        @keyframes dotPulse { 0%,100% { opacity:1; transform:scale(1) } 50% { opacity:.4; transform:scale(.78) } }
        .ico-btn { display:inline-grid; place-items:center; width:24px; height:24px; border-radius:7px; color:var(--hud-sub); flex:none }
        .ico-btn:hover:not(:disabled) { color:var(--hud-ink) }
        .ico-btn svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
        #prev { margin-left:auto }

        /* Summary ribbon */
        #hero {
          position:relative; flex:none; padding:10px 14px 11px;
          background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.01));
          border-bottom:1px solid var(--hud-line);
          display:flex; flex-direction:column; gap:8px
        }
        .hero-top { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0 }
        .hero-model {
          display:inline-flex; align-items:center; padding:2px 8px; border-radius:7px;
          background:color-mix(in srgb,var(--hud-in) 12%,transparent);
          border:1px solid color-mix(in srgb,var(--hud-in) 26%,transparent);
          color:color-mix(in srgb,var(--hud-in) 55%,var(--hud-ink)); font-weight:580; font-size:11px; max-width:62%;
          overflow:hidden; white-space:nowrap; text-overflow:ellipsis
        }
        .hero-rate { font-size:11px; color:var(--hud-sub); white-space:nowrap; flex:none }
        .hero-rate b { font-weight:600 }
        .hero-rate .r-ttft { color:var(--hud-in) }
        .hero-rate .r-spd { color:var(--hud-good) }
        .hero-stats { display:grid; grid-template-columns:1.58fr .76fr .86fr; gap:8px; align-items:end }
        .stat { min-width:0; display:flex; flex-direction:column; gap:1.5px }
        .stat.is-right { text-align:right; align-items:flex-end }
        .stat-k { font-size:10px; color:var(--hud-sub); font-weight:520; letter-spacing:.02em }
        .stat-v { font-size:14px; font-weight:640; color:var(--hud-ink); line-height:1.22; white-space:nowrap }
        .stat-v.is-hit { color:var(--hud-good) }
        .stat-v.is-cost { color:var(--hud-gold) }
        .stat-trio { display:inline-flex; align-items:baseline; gap:3.5px; font-size:13px }
        .stat-trio i { font-style:normal; font-size:10.5px; color:var(--hud-sub); opacity:.42; font-weight:400 }
        .stat-trio .t-in { color:var(--hud-in) }
        .stat-trio .t-think { color:var(--hud-think) }
        .stat-trio .t-out { color:var(--hud-ink) }
        .hero-bar {
          position:relative; height:3px; width:100%; border-radius:999px; overflow:hidden;
          background:color-mix(in srgb,var(--hud-ink) 11%,transparent)
        }
        .hero-bar i {
          display:block; height:100%; border-radius:999px;
          background:linear-gradient(90deg,color-mix(in srgb,var(--hud-good) 80%,transparent),var(--hud-in));
          transition:width .35s cubic-bezier(.22,1,.36,1)
        }
        section.is-busy .hero-bar::after {
          content:""; position:absolute; inset:0; width:36%; border-radius:999px;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,.36),transparent);
          animation:glide 2.2s cubic-bezier(.4,0,.2,1) infinite
        }
        @keyframes glide { from { transform:translateX(-110%) } to { transform:translateX(290%) } }

        /* Sparkline & context pace strip */
        .hero-spark {
          display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:9px;
          padding:5.5px 9px; border-radius:9px;
          background:rgba(4,8,12,.26); border:1px solid var(--hud-line)
        }
        .spark-tabs { display:inline-flex; gap:2px; padding:2px; border-radius:6px; background:rgba(4,8,12,.32); border:1px solid var(--hud-line) }
        .spark-tab {
          height:18px; padding:0 6px; border-radius:4.5px; font-size:10px; font-weight:560; color:var(--hud-sub);
          transition:background .14s ease,color .14s ease
        }
        .spark-tab[aria-pressed=true] { background:color-mix(in srgb,var(--hud-in) 18%,transparent); color:var(--hud-in) }
        .spark-tab[data-mode=hit][aria-pressed=true] { background:color-mix(in srgb,var(--hud-good) 18%,transparent); color:var(--hud-good) }
        .spark-svg { display:block; width:100%; height:24px; overflow:visible }
        .spark-stat { display:flex; flex-direction:column; align-items:flex-end; line-height:1.2; font-size:10px; color:var(--hud-sub); white-space:nowrap }
        .spark-stat b { font-size:11px; font-weight:620; color:var(--hud-in) }
        .spark-stat.is-hit b { color:var(--hud-good) }
        .hero-pace {
          display:flex; align-items:center; justify-content:space-between; gap:8px;
          padding:4px 9px; border-radius:8px; font-size:10.5px; color:var(--hud-muted);
          background:color-mix(in srgb,var(--hud-in) 8%,transparent); border:1px solid color-mix(in srgb,var(--hud-in) 20%,transparent)
        }
        .hero-pace b { font-weight:620; color:var(--hud-in) }
        .hero-pace.is-warn { background:color-mix(in srgb,var(--hud-gold) 10%,transparent); border-color:color-mix(in srgb,var(--hud-gold) 30%,transparent); color:color-mix(in srgb,var(--hud-gold) 45%,var(--hud-ink)) }
        .hero-pace.is-warn b,.hero-pace.is-warn .pace-hint { color:var(--hud-gold) }
        .hero-pace.is-hot { background:color-mix(in srgb,var(--hud-hot) 11%,transparent); border-color:color-mix(in srgb,var(--hud-hot) 34%,transparent); color:color-mix(in srgb,var(--hud-hot) 40%,var(--hud-ink)) }
        .hero-pace.is-hot b,.hero-pace.is-hot .pace-hint { color:var(--hud-hot) }
        .pace-hint { font-size:10.5px; font-weight:600; white-space:nowrap; letter-spacing:.01em }
        .hero-family {
          display:flex; align-items:center; justify-content:space-between; gap:8px;
          padding:4.5px 9px; border-radius:8px; font-size:10.5px; color:color-mix(in srgb,var(--hud-think) 55%,var(--hud-ink));
          background:color-mix(in srgb,var(--hud-think) 9%,transparent);
          border:1px solid color-mix(in srgb,var(--hud-think) 24%,transparent)
        }
        .hero-family .fam-left { display:inline-flex; align-items:center; gap:5px; min-width:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
        .hero-family .fam-dot { width:5.5px; height:5.5px; border-radius:50%; background:var(--hud-think); flex:none }
        .hero-family.is-running .fam-dot { background:var(--hud-good); box-shadow:0 0 5px color-mix(in srgb,var(--hud-good) 70%,transparent); animation:dotPulse 1.6s ease-in-out infinite }
        .hero-family .fam-role { color:var(--hud-sub); font-size:10px; overflow:hidden; text-overflow:ellipsis }
        .hero-family .fam-right { display:inline-flex; align-items:baseline; gap:5px; white-space:nowrap; flex:none }
        .hero-family .fam-add { color:var(--hud-think); font-weight:580 }
        .hero-family .fam-tot { color:var(--hud-gold); font-weight:640 }

        /* Activity stream */
        #list { flex:1; min-height:0; overflow-y:auto; scrollbar-width:thin; scrollbar-color:color-mix(in srgb,var(--hud-ink) 24%,transparent) transparent; padding:3px 0 }
        details { position:relative; transition:background .14s ease }
        details+details { border-top:1px solid color-mix(in srgb,var(--hud-ink) 7%,transparent) }
        details.is-fresh { animation:rowFresh 1.4s ease-out }
        @keyframes rowFresh { from { background:color-mix(in srgb,var(--hud-in) 15%,transparent) } to { background:transparent } }
        details[open] { background:color-mix(in srgb,var(--hud-in) 6%,transparent) }
        details[open]::before {
          content:""; position:absolute; left:0; top:0; bottom:0; width:2px;
          background:linear-gradient(180deg,var(--hud-in),color-mix(in srgb,var(--hud-in) 30%,transparent))
        }
        summary {
          list-style:none; cursor:pointer; display:grid; align-items:center;
          grid-template-columns:minmax(0,1fr) 138px 36px 64px; gap:6px;
          padding:7.5px 14px; font-size:11.5px; text-align:right
        }
        summary::-webkit-details-marker { display:none }
        summary>span:first-child { display:flex; align-items:center; gap:4px; text-align:left; min-width:0; overflow:hidden }
        summary svg { width:11px; height:11px; stroke:var(--hud-sub); transform:rotate(-90deg); opacity:.8 }
        details[open] summary svg { transform:none; stroke:var(--hud-in); opacity:1 }
        .turn-head {
          position:relative; display:flex; align-items:center; gap:6px; padding:7px 14px 1px 4px;
          font-size:10.5px; font-weight:600; letter-spacing:.03em; color:var(--hud-in)
        }
        .turn-head:first-child { padding-top:4px }
        .turn-head.is-aux { color:var(--hud-aux) }
        .turn-head i {
          position:relative; z-index:1; flex:none; box-sizing:border-box; width:7px; height:7px; border-radius:50%;
          border:1.5px solid currentColor; background:#111a20
        }
        .turn-head span { font-family:${SERIF}; letter-spacing:.08em }
        .turn-head em { font-size:10px; font-weight:450; letter-spacing:0; color:var(--hud-sub) }
        /* One quiet thread ties the steps of a turn together. */
        .turn-head::after,details::after {
          content:""; position:absolute; left:7px; top:0; bottom:0; width:1px; pointer-events:none;
          background:color-mix(in srgb,var(--hud-in) 20%,transparent)
        }
        .turn-head::after { top:50% }
        .step-num { font-family:ui-monospace,"SF Mono",Menlo,monospace; font-size:10.5px; color:var(--hud-sub); flex:none }
        .ts-txt { font-size:11.5px; color:var(--hud-ink); white-space:nowrap }
        .approx { color:var(--hud-sub); font-size:10px; margin-left:1px }
        .row-tools {
          font-size:10px; font-weight:600; color:var(--hud-think); padding:0 5px; height:16px; line-height:16px;
          border-radius:999px; background:color-mix(in srgb,var(--hud-think) 13%,transparent);
          border:1px solid color-mix(in srgb,var(--hud-think) 28%,transparent); flex:none
        }
        .row-tools.is-err { color:var(--hud-hot); background:color-mix(in srgb,var(--hud-hot) 15%,transparent); border-color:color-mix(in srgb,var(--hud-hot) 38%,transparent) }
        .trio {
          display:inline-grid; grid-template-columns:44px 8px 38px 8px 40px;
          align-items:baseline; justify-items:center; justify-self:end; white-space:nowrap
        }
        .trio i { font-style:normal; font-size:9.5px; color:var(--hud-sub); opacity:.36 }
        .trio .t-in { color:var(--hud-in) }
        .trio .t-think { color:var(--hud-think); font-weight:520 }
        .trio .t-out { color:var(--hud-ink); font-weight:580 }
        .dim { opacity:.36 }
        .col-hit { font-size:11px; color:var(--hud-good); font-weight:560 }
        .col-hit.is-low { color:var(--hud-low) }
        .col-cost { font-size:11.5px; color:var(--hud-gold); font-weight:600; white-space:nowrap }
        .col-cost .dim { color:var(--hud-sub); font-weight:400 }
        .tilde { color:color-mix(in srgb,var(--hud-gold) 60%,transparent); font-weight:400; margin-right:.5px }

        /* Inline detail */
        .detail-body { padding:2px 14px 9px 30px; display:flex; flex-direction:column; gap:6px }
        .meta { display:flex; align-items:center; flex-wrap:wrap; gap:4px 10px; color:var(--hud-muted); font-size:11px }
        .kv { display:inline-flex; align-items:baseline; gap:3.5px }
        .kv em { font-size:10.5px; color:var(--hud-sub) }
        .kv b { font-size:11px; font-weight:580; color:var(--hud-ink) }
        .kv.k-ttft b { color:var(--hud-in) }
        .kv.k-dur b { color:var(--hud-think) }
        .kv.k-spd b { color:var(--hud-good) }
        .kv.k-new b { color:var(--hud-low) }
        .cancel-tag {
          font-size:10px; font-weight:600; color:var(--hud-hot); padding:0.5px 6px; border-radius:999px;
          background:color-mix(in srgb,var(--hud-hot) 14%,transparent); border:1px solid color-mix(in srgb,var(--hud-hot) 34%,transparent)
        }
        .tools-list { display:flex; flex-wrap:wrap; gap:4.5px }
        .tool-chip {
          display:inline-flex; align-items:center; gap:4px; padding:2px 6.5px; border-radius:6px;
          background:color-mix(in srgb,var(--hud-ink) 6%,transparent);
          border:1px solid color-mix(in srgb,var(--hud-aux) 24%,transparent); font-size:10.5px; color:var(--hud-ink); max-width:100%; overflow-wrap:anywhere
        }
        .tool-chip.is-err { color:var(--hud-hot); background:color-mix(in srgb,var(--hud-hot) 12%,transparent); border-color:color-mix(in srgb,var(--hud-hot) 36%,transparent) }
        .tool-chip .mcp-tag { font-size:9.5px; font-weight:650; color:var(--hud-in) }
        .tool-chip code { font:520 10.5px/1.3 ui-monospace,"SF Mono",Menlo,monospace; color:var(--hud-ink) }
        .tool-chip .files { color:var(--hud-gold); font-size:10px; opacity:.92 }

        footer {
          border-top:1px solid var(--hud-line); padding:7.5px 14px; color:var(--hud-sub); font-size:11px; gap:6px;
          background:rgba(255,255,255,.02)
        }
        footer .ico-btn { border:1px solid color-mix(in srgb,var(--hud-ink) 16%,transparent); width:22px; height:22px; border-radius:6px; color:var(--hud-muted) }
        footer .ico-btn:hover:not(:disabled) { border-color:color-mix(in srgb,var(--hud-in) 46%,transparent); color:var(--hud-in); background:color-mix(in srgb,var(--hud-in) 11%,transparent) }
        #page { padding:0 4px; color:var(--hud-ink); font-weight:560 }
        #empty { text-align:center; padding:24px; color:var(--hud-sub); font-size:12px }
        .sk-row { display:grid; grid-template-columns:minmax(0,1fr) 138px 36px 64px; gap:6px; align-items:center; padding:11px 14px }
        .sk-row+.sk-row { border-top:1px solid color-mix(in srgb,var(--hud-ink) 7%,transparent) }
        .sk-row i {
          display:block; height:9px; border-radius:5px;
          background:linear-gradient(100deg,
            color-mix(in srgb,var(--hud-ink) 7%,transparent) 20%,
            color-mix(in srgb,var(--hud-in) 22%,transparent) 44%,
            color-mix(in srgb,var(--hud-gold) 15%,transparent) 56%,
            color-mix(in srgb,var(--hud-ink) 7%,transparent) 80%);
          background-size:280% 100%; animation:inkWash 2.4s ease-in-out infinite
        }
        @keyframes inkWash { from { background-position:100% 0 } to { background-position:0% 0 } }
        .sk-row i:first-child { width:74% }
        .sk-row:nth-child(2n) i:first-child { width:58% }
        .sk-row:nth-child(2) i { animation-delay:.1s }
        .sk-row:nth-child(3) i { animation-delay:.2s }
        .sk-row:nth-child(4) i { animation-delay:.3s }
        .sk-row:nth-child(5) i { animation-delay:.4s }
        .sk-row:nth-child(6) i { animation-delay:.5s }
        #empty .verse { display:block; margin-top:8px; font:400 11.5px/1.6 ${SERIF}; font-style:normal; letter-spacing:.24em; opacity:.72 }
        /* 知韫 seal: a small cinnabar mark, slightly askew like a hand-pressed stamp. */
        .seal {
          display:inline-grid; place-items:center; flex:none; width:15px; height:15px; border-radius:3px;
          background:color-mix(in srgb,var(--hud-hot) 78%,#7a1d12); color:#fbefe6;
          font:600 10px/1 ${SERIF}; transform:rotate(-4deg); opacity:.9;
          box-shadow:inset 0 0 0 1px rgba(255,240,230,.26)
        }

        @media(max-width:520px) { #live .seg { display:none } }
        @media(max-width:480px) {
          summary { padding-inline:10px; gap:5px; grid-template-columns:minmax(0,1fr) 122px 58px }
          summary>.col-hit { display:none }
          .trio { grid-template-columns:40px 6px 34px 6px 36px }
          .detail-body { padding-left:22px }
        }
        @media(prefers-reduced-motion:reduce) {
          *,#live.running .beat i,#live.changed,section.is-busy::before,section.is-busy .head-beat i,#live-pill i,section.is-busy .hero-bar::after,details.is-fresh,section:popover-open {
            animation:none; transition:none
          }
        }
      </style>
      <button id="live" type="button" aria-expanded="false" aria-controls="calls" popovertarget="calls">
        <span class="beat" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="seg elapsed" hidden></span>
        <span class="seg ttft"><b></b></span>
        <span class="seg rate"><b></b></span>
        <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      <section popover="auto" id="calls">
        <header>
          <span class="head-beat" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span id="title"></span>
          <span id="live-pill" hidden><i></i><span></span></span>
          <button type="button" class="ico-btn" id="close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg></button>
        </header>
        <div id="hero" hidden></div>
        <div id="list"></div><div id="empty" hidden></div>
        <footer>
          <span class="seal" title="知韫" aria-hidden="true">韫</span>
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
    let page = 0, renderedPage = 0, key, lastStep, openStep = null, tick, sparkMode = 'ttft', lastData = null, lastLang = 'zh'
    function position() {
      const r = trigger.getBoundingClientRect()
      calls.style.top = (r.bottom + 8) + 'px'
      calls.style.maxHeight = Math.max(200, Math.min(520, innerHeight - r.bottom - 20)) + 'px'
      calls.style.left = Math.max(10,Math.min(innerWidth - calls.offsetWidth - 10,r.right - calls.offsetWidth)) + 'px'
    }
    trigger.onclick = event => event.stopPropagation()
    calls.ontoggle = () => {
      const open = calls.matches(':popover-open')
      trigger.setAttribute('aria-expanded',open)
      if (open) {
        // Host ink is dark on light themes: luminance of the inherited text color tells us the host scheme.
        const ink = getComputedStyle(strip).color
        const v = (ink.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map(x => ink.startsWith('color(') ? x * 255 : x)
        calls.classList.toggle('on-light', v.length === 3 && v[0] * .299 + v[1] * .587 + v[2] * .114 < 128)
        position()
      }
    }
    get('#close').onclick = () => calls.hidePopover()
    function turn(delta) {
      page += delta
      openStep = null
      get('#prev').disabled = get('#next').disabled = true
      get('#page').textContent = '…'
      // Ink-wash placeholders hold the list's shape until the next page lands.
      list.replaceChildren()
      get('#empty').hidden = true
      for (let i = 0; i < 6; i++) {
        const row = add(list,'div','','sk-row')
        for (let j = 0; j < 4; j++) add(row,'i','')
      }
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
      const stamp = lang + '|' + sparkMode + '|' + JSON.stringify(data)
      if (key === stamp) return
      lastData = data
      lastLang = lang
      const newPage = renderedPage !== page
      renderedPage = page
      key = stamp
      const zh = lang === 'zh'
      const txt = (cn,en) => zh ? cn : en
      const fmt = n => n.toLocaleString('en-US')
      const fmtTok = n => n == null ? '—' : n >= 999950 ? (n / 1e6).toFixed(n >= 9995000 ? 1 : 2) + 'M' : n >= 1000 ? (n / 1e3).toFixed(1) + 'k' : String(n)
      const seconds = n => {
        if (n == null) return '—'
        if (n < 1) return Math.round(n * 1000) + 'ms'
        if (n < 59.95) return +n.toFixed(n < 10 ? 2 : 1) + 's'
        const total = Math.round(n)
        if (total < 3600) return Math.floor(total / 60) + 'm ' + (total % 60) + 's'
        return Math.floor(total / 3600) + 'h ' + Math.floor((total % 3600) / 60) + 'm'
      }
      const fmtElapsed = sec => {
        const total = Math.max(0, Math.floor(sec))
        if (total < 60) return total + 's'
        const h = Math.floor(total / 3600)
        const m = Math.floor((total % 3600) / 60)
        const s = total % 60
        const pad = n => String(n).padStart(2, '0')
        return h > 0 ? h + 'h ' + pad(m) + 'm ' + pad(s) + 's' : m + 'm ' + pad(s) + 's'
      }
      const moneyVal = (n, digits = 4) => '$' + n.toFixed(n > 0 && n < 10 ** -digits ? 6 : digits)
      // Quiet units: the number carries the reading, k/M and $ step back.
      const addTok = (el, n, cls) => {
        const part = add(el, 'span', '', cls)
        const m = /^(.*?)([kM])$/.exec(n == null ? '—' : fmtTok(n))
        if (m) { part.append(m[1]); add(part, 'small', m[2], 'u') } else part.textContent = n == null ? '—' : fmtTok(n)
        return part
      }
      const addMoney = (el, n, digits) => { add(el, 'small', '$', 'cur'); el.append(moneyVal(n, digits).slice(1)) }
      const cost = row => row?.cost == null ? '—' : (row.source === 'ledger' ? '' : '~') + moneyVal(row.cost)
      const rateNum = row => row && (row.cache + row.input) ? row.cache * 100 / (row.cache + row.input) : null
      const rate = row => { const n = rateNum(row); return n == null ? '—' : n.toFixed(2) + '%' }
      const speed = row => row?.speed == null ? '—' : row.speed.toFixed(1)
      const unitTxt = (n, cn, en, en1 = en) => fmt(n) + (zh ? ' ' + cn : ' ' + (n === 1 ? en1 : en))
      const first = txt('首字','TTFT'), hit = txt('命中','Hit')
      const row = data.latest
      const stepped = lastStep != null && row && lastStep !== row.step
      if (stepped) {
        trigger.classList.remove('changed')
        void trigger.offsetWidth
        trigger.classList.add('changed')
      }
      lastStep = row?.step
      trigger.classList.toggle('running',data.busy)
      calls.classList.toggle('is-busy',data.busy)
      get('.elapsed').hidden = !data.busy
      get('#live-pill').hidden = !data.busy
      clearInterval(tick)
      if (data.busy) {
        const started = data.started
        const elapsed = () => {
          const text = txt('运行中','Running') + (Number.isFinite(started) && started > 0 ? ' ' + fmtElapsed((Date.now() - started) / 1000) : '')
          get('.elapsed').textContent = text
          get('#live-pill span').textContent = text
        }
        elapsed()
        tick = setInterval(elapsed,1000)
      }
      get('.ttft b').textContent = seconds(row?.ttft)
      get('.rate b').textContent = rate(row)
      const latestHit = rateNum(row)
      get('.rate').classList.toggle('is-low', latestHit != null && latestHit < 40)
      const heading = txt('调用明细','Call history')
      trigger.title = [txt('最近调用','Latest call'),txt('首 Token 延迟','TTFT') + ' ' + seconds(row?.ttft),txt('缓存命中率','Cache hit') + ' ' + rate(row),speed(row) + ' tok/s',cost(row)].join(' · ')
      trigger.setAttribute('aria-label',txt('知韫','Zhiyun') + ' · ' + heading + ' · ' + trigger.title)
      get('#title').textContent = get('#title').title = data.title || heading
      get('#close').setAttribute('aria-label',txt('关闭','Close'))

      // Compact Dynamic Summary Hero
      const hero = get('#hero')
      const sum = data.summary
      hero.hidden = !(sum && data.count > 0)
      if (!hero.hidden) {
        hero.replaceChildren()
        const top = add(hero,'div','','hero-top')
        const rawModel = row?.model || txt(row?.checkpoint ? '上下文压缩' : '模型调用', row?.checkpoint ? 'Checkpoint' : 'Model call')
        const modelText = zh && window.zhiyunChinese ? window.zhiyunChinese.model(rawModel) : rawModel
        const mTag = add(top,'span',modelText,'hero-model')
        mTag.title = modelText
        const liveMeta = add(top,'span','','hero-rate')
        const liveBits = []
        if (row?.ttft != null) liveBits.push([first + ' ', seconds(row.ttft), 'r-ttft'])
        if (row?.speed != null) liveBits.push(['', speed(row) + ' tok/s', 'r-spd'])
        liveBits.forEach(([k, v, cls], i) => {
          if (i > 0) liveMeta.append(' · ')
          if (k) liveMeta.append(k)
          add(liveMeta,'b',v,cls)
        })

        const stats = add(hero,'div','','hero-stats')
        const sIn = sum.input + sum.cache
        const c1 = add(stats,'div','','stat')
        add(c1,'span',txt('输入 / 思考 / 输出','In / Think / Out'),'stat-k')
        const st = add(c1,'div','','stat-v stat-trio')
        addTok(st,sIn,sIn ? 't-in' : 't-in dim')
        add(st,'i','/')
        addTok(st,sum.thinking,sum.thinking ? 't-think' : 't-think dim')
        add(st,'i','/')
        addTok(st,sum.response,sum.response ? 't-out' : 't-out dim')
        const thinkMissing = txt('—（未单独统计，含在输出中）', '— (not separated; incl. in output)')
        const thinkSumTip = sum.thinking != null
          ? fmt(sum.thinking) + (sum.thinkingCount < sum.count ? ` (${sum.thinkingCount}/${sum.count})` : '')
          : thinkMissing
        st.title = [txt('未缓存 ','Uncached ') + fmt(sum.input),txt('缓存 ','Cached ') + fmt(sum.cache),txt('思考 ','Think ') + thinkSumTip,txt('输出 ','Out ') + fmt(sum.response)].join(' · ')

        const c2 = add(stats,'div','','stat is-right')
        add(c2,'span',txt('缓存命中','Cache hit'),'stat-k')
        const hitN = rateNum(sum)
        add(c2,'div',hitN == null ? '—' : hitN.toFixed(1) + '%','stat-v is-hit')

        const c3 = add(stats,'div','','stat is-right')
        add(c3,'span',txt('累计费用','Total cost'),'stat-k')
        const costDiv = add(c3,'div','','stat-v is-cost')
        if (sum.priced) {
          if (sum.estimated) add(costDiv,'span','~','tilde')
          addMoney(costDiv, sum.cost, sum.cost >= 1 ? 2 : 4)
        } else costDiv.textContent = '—'

        const bar = add(hero,'div','','hero-bar')
        if (hitN != null && hitN > 0) add(bar,'i','').style.width = hitN.toFixed(2) + '%'

        // Micro Aurora Sparkline (last <=14 steps)
        const sparkPts = Array.isArray(data.spark) ? data.spark : []
        const ttftPts = sparkPts.filter(p => p.ttft != null)
        const hitPts = sparkPts.filter(p => p.hit != null)
        if (ttftPts.length >= 2 || hitPts.length >= 2) {
          const activeMode = sparkMode === 'ttft' ? (ttftPts.length >= 2 ? 'ttft' : 'hit') : (hitPts.length >= 2 ? 'hit' : 'ttft')
          const series = activeMode === 'ttft' ? ttftPts.map(p => ({ step: p.step, v: p.ttft })) : hitPts.map(p => ({ step: p.step, v: p.hit }))
          const spBox = add(hero,'div','','hero-spark')
          const tabs = add(spBox,'div','','spark-tabs')
          for (const [m, label, enabled] of [['ttft', first, ttftPts.length >= 2], ['hit', hit, hitPts.length >= 2]]) {
            const b = add(tabs,'button',label,'spark-tab')
            b.type = 'button'
            b.dataset.mode = m
            b.disabled = !enabled
            b.setAttribute('aria-pressed', activeMode === m)
            b.onclick = event => {
              event.stopPropagation()
              if (sparkMode === m) return
              sparkMode = m
              key = undefined
              if (lastData) update(lastData, lastLang)
            }
          }
          const NS = 'http://www.w3.org/2000/svg'
          const mk = (tag, attrs) => {
            const el = document.createElementNS(NS, tag)
            for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
            return el
          }
          const W = 180, H = 24, pX = 4, pY = 3
          const svg = mk('svg', { class: 'spark-svg', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' })
          const gid = activeMode === 'ttft' ? 'spTtft' : 'spHit'
          const defs = mk('defs', {})
          const lg = mk('linearGradient', { id: gid + 'Line', x1: '0', y1: '0', x2: '1', y2: '0' })
          // CSS variables only resolve through style, not presentation attributes.
          const [c0, c1] = activeMode === 'ttft' ? ['var(--hud-in)', 'var(--hud-think)'] : ['var(--hud-good)', 'var(--hud-in)']
          for (const [off, col] of [['0%', c0], ['100%', c1]]) lg.append(mk('stop', { offset: off, style: 'stop-color:' + col }))
          const ag = mk('linearGradient', { id: gid + 'Area', x1: '0', y1: '0', x2: '0', y2: '1' })
          ag.append(
            mk('stop', { offset: '0%', style: 'stop-color:' + c0 + ';stop-opacity:.28' }),
            mk('stop', { offset: '100%', style: 'stop-color:' + c1 + ';stop-opacity:0' })
          )
          defs.append(lg, ag)
          svg.append(defs)

          const vals = series.map(s => s.v)
          const minV = activeMode === 'hit' ? 0 : Math.min(...vals) * 0.85
          const maxV = activeMode === 'hit' ? 100 : Math.max(minV + 0.05, Math.max(...vals))
          const span = Math.max(1e-6, maxV - minV)
          const coords = series.map((s, idx) => ({
            x: pX + (W - pX * 2) * (idx / Math.max(1, series.length - 1)),
            y: pY + (H - pY * 2) * (1 - (s.v - minV) / span)
          }))
          const lineD = coords.map((pt, idx) => (idx === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ',' + pt.y.toFixed(1)).join(' ')
          const areaD = lineD + ` L${coords[coords.length - 1].x.toFixed(1)},${H} L${coords[0].x.toFixed(1)},${H} Z`
          svg.append(
            mk('path', { d: areaD, fill: `url(#${gid}Area)` }),
            mk('path', { d: lineD, fill: 'none', stroke: `url(#${gid}Line)`, 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
            mk('circle', { cx: coords[coords.length - 1].x.toFixed(1), cy: coords[coords.length - 1].y.toFixed(1), r: '2.7', style: 'fill:' + c1, stroke: 'rgba(8,12,16,.9)', 'stroke-width': '1.1' })
          )
          spBox.append(svg)

          const avg = vals.reduce((a, b) => a + b, 0) / vals.length
          const lastVal = vals[vals.length - 1]
          const stat = add(spBox,'div','','spark-stat' + (activeMode === 'hit' ? ' is-hit' : ''))
          add(stat,'b',activeMode === 'ttft' ? seconds(lastVal) : lastVal.toFixed(0) + '%')
          add(stat,'span',(zh ? '均 ' : 'avg ') + (activeMode === 'ttft' ? seconds(avg) : avg.toFixed(0) + '%'))
          spBox.title = (zh ? `近 ${series.length} 步` : `Last ${series.length} steps`) + ' · ' + (activeMode === 'ttft' ? first : hit)
        }

        // Subagent Family Bill Attribution Strip (shown when parent has active subagents)
        const subFam = data.subagents
        if (subFam && (subFam.steps > 0 || subFam.running > 0)) {
          const famEl = add(hero,'div','','hero-family' + (subFam.running > 0 ? ' is-running' : ''))
          const fl = add(famEl,'span','','fam-left')
          add(fl,'i','','fam-dot')
          const cnt = Math.max(subFam.count || 0, subFam.running || 0)
          add(fl,'b',txt('子智能体 ×' + cnt, 'Subagents ×' + cnt))
          const roleText = (subFam.agents || []).slice(0, 2).map(a => a.agent).filter(Boolean).join('·')
          const detailBits = []
          if (roleText) detailBits.push(roleText)
          if (subFam.running > 0) detailBits.push(txt(subFam.running + ' 运行中', subFam.running + ' running'))
          else if (subFam.steps > 0) detailBits.push(unitTxt(subFam.steps, '步', 'steps', 'step'))
          if (detailBits.length) add(fl,'span',detailBits.join(' · '),'fam-role')

          const fr = add(famEl,'span','','fam-right')
          if (subFam.cost != null) {
            const subCostStr = (subFam.estimated ? '~' : '') + moneyVal(subFam.cost, subFam.cost >= 1 ? 2 : 4)
            add(fr,'span','+' + subCostStr,'fam-add')
            if (sum.priced) {
              const famTotal = sum.cost + subFam.cost
              fr.append(document.createTextNode(' · '))
              add(fr,'span',txt('家族 ','Family ') + ((sum.estimated || subFam.estimated) ? '~' : '') + moneyVal(famTotal, famTotal >= 1 ? 2 : 4),'fam-tot')
              const share = famTotal > 0 ? ' (' + (subFam.cost * 100 / famTotal).toFixed(1) + '%)' : ''
              famEl.title = txt('主会话 ','Parent ') + moneyVal(sum.cost, 4) + ' + ' + txt('子智能体 ','Subagents ') + moneyVal(subFam.cost, 4) + share + ' = ' + moneyVal(famTotal, 4) + ' · ' + unitTxt(subFam.steps, '步', 'steps', 'step')
            } else {
              famEl.title = txt('子智能体 ','Subagents ') + moneyVal(subFam.cost, 4) + ' · ' + unitTxt(subFam.steps, '步', 'steps', 'step')
            }
          } else {
            const subTok = (subFam.input || 0) + (subFam.cache || 0) + (subFam.output || 0)
            if (subTok > 0) add(fr,'span','+' + fmtTok(subTok) + ' tok','fam-add')
            famEl.title = txt('子智能体 ','Subagents ') + unitTxt(subFam.steps, '步', 'steps', 'step')
          }
        }

        // Context Window Pace Banner (shown when context pressure is notable)
        const cap = data.capacity
        if (cap && cap.limit > 0) {
          const capRatio = cap.used / cap.limit
          const turnsLeft = cap.pace?.turnsLeft
          if (capRatio >= 0.65 || (capRatio >= 0.55 && turnsLeft != null && turnsLeft <= 5)) {
            const hot = capRatio >= 0.90 || (capRatio >= 0.70 && turnsLeft != null && turnsLeft <= 2)
            const warn = !hot && (capRatio >= 0.80 || (capRatio >= 0.65 && turnsLeft != null && turnsLeft <= 4))
            const paceEl = add(hero,'div','','hero-pace' + (hot ? ' is-hot' : warn ? ' is-warn' : ''))
            const left = add(paceEl,'span','')
            left.append(document.createTextNode(txt('上下文 ','Context ')))
            add(left,'b',Math.round(capRatio * 100) + '%')
            if (turnsLeft != null) {
              left.append(document.createTextNode(zh ? ' · 约剩 ' : ' · ~'))
              add(left,'b',turnsLeft > 99 ? '99+' : String(turnsLeft))
              left.append(document.createTextNode(zh ? ' 轮' : (turnsLeft === 1 ? ' turn' : ' turns')))
            }
            if (hot || warn) add(paceEl,'span',txt('建议 /compact','Try /compact'),'pace-hint')
            else add(paceEl,'span',fmtTok(Math.max(0, cap.limit - cap.used)) + ' ' + txt('可用','free'))
          }
        }
      }

      const scroll = list.scrollTop
      list.replaceChildren()
      let prevTurn = null
      const turnKey = record => Number.isInteger(record.turn) && record.turn >= 0 ? String(record.turn) : 'none'
      const turnSteps = new Map()
      for (const record of data.entries) turnSteps.set(turnKey(record), (turnSteps.get(turnKey(record)) || 0) + 1)
      for (const record of data.entries) {
        const turnId = turnKey(record)
        if (turnId !== prevTurn) {
          prevTurn = turnId
          const isNum = Number.isInteger(record.turn) && record.turn > 0
          const head = add(list,'div','','turn-head' + (isNum ? '' : ' is-aux'))
          add(head,'i','')
          add(head,'span',isNum ? (zh ? '第 ' + record.turn + ' 轮' : 'Turn ' + record.turn) : record.turn === 0 ? txt('初始','Init') : txt('其他','Other'))
          add(head,'em',unitTxt(turnSteps.get(turnId),'步','steps','step'))
        }
        const line = add(list,'details','')
        if (stepped && page === 0 && record === data.entries[0]) line.classList.add('is-fresh')
        const label = add(line,'summary','')
        const date = new Date(record.at)
        const left = add(label,'span','')
        left.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>'

        add(left,'span','#' + record.step,'step-num')
        const ts = add(left,'time',date.toLocaleTimeString('en-GB'),'ts-txt')
        if (record.provisional) add(ts,'span','≈','approx')
        const toolCount = record.events?.length || 0
        if (toolCount > 0) {
          const hasErr = record.events.some(ev => ev.status === 'ERROR')
          add(left,'span',String(toolCount),'row-tools' + (hasErr ? ' is-err' : ''))
        }
        left.title = [
          Number.isInteger(record.turn) && record.turn > 0 ? (zh ? '第 ' + record.turn + ' 轮' : 'Turn ' + record.turn) : '',
          txt('步骤 #','Step #') + record.step,
          date.toLocaleString()
        ].filter(Boolean).join(' · ')

        const inputAll = record.input + record.cache
        const thinkVal = record.thinking
        const respVal = record.response != null ? record.response : (thinkVal != null ? Math.max(0, record.output - thinkVal) : record.output)
        const trio = add(label,'span','','trio')
        addTok(trio,inputAll,inputAll ? 't-in' : 't-in dim')
        add(trio,'i','/')
        addTok(trio,thinkVal,thinkVal ? 't-think' : 't-think dim')
        add(trio,'i','/')
        addTok(trio,respVal,respVal ? 't-out' : 't-out dim')
        trio.title = [txt('输入 ','In ') + fmt(inputAll),txt('思考 ','Think ') + (thinkVal != null ? fmt(thinkVal) : txt('—（未单独统计，含在输出中）', '— (not separated; incl. in output)')),txt('输出 ','Out ') + fmt(respVal)].join(' / ')

        const hitN = rateNum(record)
        add(label,'span',hitN == null ? '—' : hitN.toFixed(0) + '%',hitN == null ? 'col-hit dim' : ('col-hit' + (hitN < 40 ? ' is-low' : '')))

        const price = add(label,'span','','col-cost')
        if (record.cost == null) {
          add(price,'span','—','dim')
        } else {
          if (record.source !== 'ledger') add(price,'span','~','tilde')
          addMoney(price, record.cost, record.cost >= 1 ? 2 : 4)
        }
        price.title = record.cost == null
          ? txt('未计价','Unpriced')
          : record.source === 'ledger' ? txt('本机账本','Local ledger') : txt('参考费用，~ 表示估算','Reference cost, ~ estimated')

        const body = add(line,'div','','detail-body')
        const metaRow = add(body,'div','','meta')
        if (record.canceled) add(metaRow,'span',txt('已取消','Canceled'),'cancel-tag')
        for (const [k, v, cls] of [
          [first, seconds(record.ttft), 'k-ttft'],
          [txt('耗时','Dur'), seconds(record.duration), 'k-dur'],
          ['', speed(record) + ' tok/s', 'k-spd'],
          [txt('未缓存','New'), fmtTok(record.input), 'k-new']
        ]) {
          if (v === '—' || v === '— tok/s') continue
          const kv = add(metaRow,'span','','kv ' + cls)
          if (k) add(kv,'em',k)
          add(kv,'b',v)
        }
        if (record.events?.length) {
          const tools = add(body,'div','','tools-list')
          for (const event of record.events) {
            const chip = add(tools,'span','','tool-chip' + (event.status === 'ERROR' ? ' is-err' : ''))
            if (event.service) add(chip,'span','MCP','mcp-tag')
            add(chip,'code',event.tool)
            if (event.files.length) add(chip,'span',event.files.join(', '),'files')
            if (event.status === 'ERROR') add(chip,'span',txt('失败','Err'))
          }
        }
        line.open = openStep === record.step
        label.onclick = event => {
          event.preventDefault()
          const close = line.open
          list.querySelector('details[open]')?.removeAttribute('open')
          line.open = !close
          openStep = close ? null : record.step
        }
      }
      list.scrollTop = newPage ? 0 : scroll
      const empty = get('#empty')
      empty.hidden = !!data.entries.length
      empty.replaceChildren(document.createTextNode(txt('等待本次调用返回数据','Waiting for usage data')))
      if (zh) add(empty,'i','行到水穷处，坐看云起时','verse')
      const countText = sum?.turns
        ? unitTxt(sum.turns,'轮','turns','turn') + ' · ' + unitTxt(data.count,'步','steps','step')
        : unitTxt(data.count,'次调用','calls','call')
      const countEl = get('#count')
      countEl.textContent = countText
      if (sum) {
        countEl.title = [countText, sum.duration != null ? seconds(sum.duration) : '', sum.logged ? txt('工具 ','Tools ') + sum.tools : ''].filter(Boolean).join(' · ')
      }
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
      key = lastStep = undefined
      openStep = null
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
    host.style.setProperty('--tint', ratio >= .95 ? '#c4473a' : ratio >= .8 ? '#c98a2b' : 'var(--zy-accent, var(--primary, #2e8b7a))')
    button.setAttribute('aria-label', (zh ? '知韫 · ' : 'Zhiyun · ') + title + ' ' + pct(ratio))
    const colors = ['#2f8a78','#4c7fa3','#c88d32','#7d6ea6','#c46849','#5ca39d','#968262','#869599']
    const parts = groups.length ? groups : [{ tokens:used }]
    // Calm: the ring mirrors the category bar. Under pressure: one warning arc.
    const pressed = ratio >= .8
    select('#arc').setAttribute('stroke-dasharray', (pressed ? Math.min(100, ratio * 100) : 0) + ' 100')
    const segs = select('#segs')
    segs.replaceChildren()
    if (!pressed) {
      let start = 0
      for (const [i, group] of parts.entries()) {
        const len = group.tokens * 100 / limit
        if (len >= .8) {
          const seg = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
          for (const [k, v] of [['cx',10],['cy',10],['r',7.4],['pathLength',100],['stroke-dasharray',Math.max(.4, len - (parts.length > 1 ? 1 : 0)) + ' 100'],['stroke-dashoffset',-start]]) seg.setAttribute(k, String(v))
          seg.style.setProperty('stroke', colors[i % colors.length])
          segs.append(seg)
        }
        start += len
      }
    }
    select('strong').textContent = title
    select('small').textContent = fmtTok(used) + ' / ' + fmtTok(limit)
    select('small').title = fmt(used) + ' / ' + fmt(limit) + ' Tokens'
    select('#pct').textContent = pct(ratio)
    const bar = select('.bar'), list = select('ul')
    bar.replaceChildren()
    list.replaceChildren()
    for (const [i, group] of parts.entries()) {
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
    const pace = data.pace
    const footLeft = select('footer > .foot-l')
    footLeft.replaceChildren(document.createTextNode(zh ? '剩余容量' : 'Free capacity'))
    if (ratio >= .8 || (ratio >= .65 && pace && pace.turnsLeft <= 3)) {
      const tip = document.createElement('span')
      tip.className = 'compact-tip'
      tip.textContent = zh ? '建议 /compact' : 'Try /compact'
      footLeft.append(tip)
    }
    const footRight = select('footer > .foot-r')
    const turnText = pace && pace.turnsLeft <= 99
      ? (zh ? ' · 约 ' + pace.turnsLeft + ' 轮' : ' · ~' + pace.turnsLeft + (pace.turnsLeft === 1 ? ' turn' : ' turns'))
      : ''
    footRight.textContent = fmtTok(free) + ' Tokens' + turnText
    footRight.title = fmt(free) + ' Tokens' + (pace ? (zh ? ' · 每轮约增 ' : ' · ~') + fmtTok(pace.growthPerTurn) + (zh ? ' Tokens' : '/turn') : '')
  }
  window.zhiyunMeter = {
    state: () => [session(),activity.page], update, clear,
    dispose() { clear(); events.abort(); delete window.zhiyunMeter }
  }
  return true
}
