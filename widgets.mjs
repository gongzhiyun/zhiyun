// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Run inside the same isolated top-level world as the theme. No credentials enter the page.
export function installMeter(initialLang = 'zh') {
  window.zhiyunMeter?.dispose()
  document.getElementById('zhiyun-capacity')?.remove()
  const host = document.createElement('span')
  host.id = 'zhiyun-capacity'
  const root = host.attachShadow({ mode: 'closed' })
  // Song-style serif for headings, theme-reactive body font, and faint paper grain under popovers.
  const SERIF = `var(--zy-font-display,"Iowan Old Style",Georgia,"Source Han Serif SC","Songti SC","STSong","Noto Serif CJK SC",serif)`
  const SANS = `var(--zy-font-body,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif)`
  const GRAIN = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .09 0'/></filter><rect width='160' height='160' filter='url(%23g)'/></svg>") 0 0/160px 160px`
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
      #arc { transition:stroke-dasharray .4s cubic-bezier(.22,1,.36,1),opacity .2s ease; stroke-linecap:round }
      #segs circle { stroke-linecap:butt; transition:stroke-dasharray .4s cubic-bezier(.22,1,.36,1),stroke-dashoffset .4s cubic-bezier(.22,1,.36,1) }
      section {
        --ink:var(--zy-ink,var(--foreground,CanvasText));
        --accent:var(--zy-accent,var(--primary,#2e6059));
        --gold:var(--zy-gold,#825e2c);
        --soft:color-mix(in srgb,var(--ink) 66%,transparent);
        --line:var(--zy-line,color-mix(in srgb,var(--ink) 11%,transparent));
        --grain:${GRAIN};
        position:fixed; inset:auto; margin:0; box-sizing:border-box; width:min(348px,calc(100vw - 20px));
        background:
          var(--grain),
          radial-gradient(220px 100px at 14% 0%,color-mix(in srgb,var(--accent) 7%,transparent),transparent 72%),
          radial-gradient(200px 100px at 88% 100%,color-mix(in srgb,var(--gold) 5.5%,transparent),transparent 74%),
          color-mix(in srgb,var(--zy-surface,var(--popover,Canvas)) 96%,transparent);
        backdrop-filter:blur(24px) saturate(1.25); color:var(--ink);
        border:1px solid color-mix(in srgb,var(--line) 96%,transparent); border-radius:17px; overflow:hidden;
        padding:14px 16px 13px;
        box-shadow:
          0 18px 48px -8px rgba(6,20,24,.22),
          0 3px 10px rgba(6,20,24,.08),
          inset 0 1px 0 var(--zy-spec,rgba(255,255,255,.22)),
          inset 0 0 0 1px color-mix(in srgb,var(--zy-spec,rgba(255,255,255,.12)) 35%,transparent);
        font:12.5px/1.45 ${SANS};
        font-variant-numeric:tabular-nums; text-align:left; white-space:normal
      }
      section::before {
        content:""; position:absolute; left:14px; right:14px; top:0; height:1.5px; pointer-events:none;
        background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 72%,transparent) 24%,var(--gold) 52%,color-mix(in srgb,var(--accent) 72%,transparent) 78%,transparent);
        opacity:.64
      }
      section:popover-open { animation:capIn .18s cubic-bezier(.22,1,.36,1) }
      @keyframes capIn { from { opacity:.45; transform:translateY(5px) scale(.98) } to { opacity:1; transform:none } }
      header,footer,li { display:flex; align-items:center; justify-content:space-between; gap:8px }
      .head-right { display:inline-flex; align-items:center; gap:7px }
      small,b,em { font:inherit; font-style:normal; font-variant-numeric:tabular-nums }
      small,em,footer { color:var(--soft); font-size:11.5px }
      strong { font:600 14px/1.3 ${SERIF}; letter-spacing:.07em; color:var(--ink) }
      #pct {
        font-size:11px; font-weight:600; padding:1.5px 7.5px; border-radius:999px;
        color:var(--tint); background:color-mix(in srgb,var(--tint) 12%,transparent);
        border:1px solid color-mix(in srgb,var(--tint) 22%,transparent)
      }
      .bar {
        display:flex; gap:1.5px; padding:1.5px; height:8.5px; margin:12px 0 11px;
        background:color-mix(in srgb,var(--ink) 7%,transparent); overflow:hidden; border-radius:999px;
        box-shadow:inset 0 1px 2px rgba(0,0,0,.06)
      }
      .bar i { background:var(--color); border-radius:999px; transition:width .38s cubic-bezier(.22,1,.36,1) }
      ul { list-style:none; padding:0; margin:0 }
      li { padding:4px 6px; margin:1px -6px; border-radius:8px; transition:background .14s ease }
      li:hover { background:color-mix(in srgb,var(--ink) 4.5%,transparent) }
      li i { border-radius:50%; width:6.5px; height:6.5px; flex:none; background:var(--color); box-shadow:0 0 0 2px color-mix(in srgb,var(--color) 18%,transparent) }
      li span { flex:1; color:var(--ink) }
      b { min-width:44px; text-align:right; font-weight:540; color:var(--ink) }
      footer {
        margin-top:10px; padding-top:10px; flex-wrap:wrap; row-gap:5px;
        background:linear-gradient(90deg,transparent,var(--line) 8%,var(--line) 92%,transparent) top / 100% 1px no-repeat
      }
      footer .foot-l { display:inline-flex; align-items:center; gap:6px; white-space:nowrap }
      footer .compact-tip { font-size:11px; font-weight:600; white-space:nowrap; color:var(--tint) }
      footer .compact-tip::before { content:"·"; margin-right:6px; color:var(--soft); font-weight:400 }
      footer > .foot-r { color:var(--ink); font-weight:560; white-space:nowrap; margin-left:auto }
      @container style(--zy-glass: 1) {
        section {
          color-scheme:var(--zy-scheme, light dark);
          background:
            var(--grain),
            radial-gradient(230px 115px at 12% 0%,var(--zy-orb-1,transparent),transparent 74%),
            radial-gradient(210px 115px at 90% 100%,var(--zy-orb-2,transparent),transparent 74%),
            linear-gradient(154deg,light-dark(rgba(255,255,255,.68),rgba(255,255,255,.12)) 0%,transparent 44%,light-dark(rgba(255,255,255,.28),rgba(255,255,255,.045)) 100%),
            color-mix(in srgb,var(--zy-surface,var(--popover,Canvas)) 58%,transparent);
          backdrop-filter:blur(34px) saturate(1.98) contrast(1.02);
          -webkit-backdrop-filter:blur(34px) saturate(1.98) contrast(1.02);
          border-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.55)) 24%,var(--line));
          border-top-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.78)) 66%,var(--line));
          border-left-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.45)) 32%,var(--line));
          border-bottom-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.18)) 10%,var(--line));
          border-radius:19px;
          box-shadow:
            0 24px 62px -12px light-dark(rgba(16,32,36,.20),rgba(0,0,0,.58)),
            0 4px 14px light-dark(rgba(16,32,36,.07),rgba(0,0,0,.28)),
            inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.82)),
            inset 1px 0 0 light-dark(rgba(255,255,255,.46),rgba(255,255,255,.10)),
            inset 0 -1px 0 light-dark(rgba(255,255,255,.32),rgba(255,255,255,.06))
        }
        section::before {
          left:10px; right:10px; opacity:.94;
          background:linear-gradient(90deg,transparent 2%,var(--zy-rim-b,var(--accent)) 24%,var(--zy-rim-a,rgba(255,255,255,.92)) 50%,var(--zy-rim-c,var(--gold)) 76%,transparent 98%)
        }
      }
      @media (prefers-reduced-motion:reduce) { #arc,#segs circle,.bar i,section:popover-open { animation:none; transition:none } }
    </style>
    <button type="button" aria-expanded="false" aria-controls="usage">
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <circle id="track" cx="10" cy="10" r="7.4"></circle>
        <g id="segs"></g>
        <circle cx="10" cy="10" r="7.4" id="arc" pathLength="100" stroke-dasharray="0 100" opacity="0"></circle>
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
          /* Default Song 3-pigment mineral palette (Celadon Jade / Antique Gold / Cinnabar) when no Zhiyun window theme is active. */
          --hud-bg:var(--zy-hud-bg,color-mix(in srgb,var(--accent) 6%,rgba(16,20,23,.94)));
          --hud-ink:#ecebe5;                                         /* 月白宣 */
          --hud-muted:#c4ccc8;
          --hud-sub:#8c9895;
          --hud-line:rgba(218,228,224,.10);
          --hud-in:color-mix(in srgb,var(--celadon) 52%,#9ecbc6);     /* 天青 · input / TTFT */
          --hud-think:color-mix(in srgb,var(--celadon) 26%,#c2b7c7); /* 素藕荷 · thinking */
          --hud-good:color-mix(in srgb,var(--celadon) 56%,#96bfa8);  /* 秘色竹青 · cache hit / speed */
          --hud-aux:#97a9bc;                                         /* 黛蓝 · auxiliary */
          --hud-gold:color-mix(in srgb,var(--gold) 56%,#e0c690);     /* 泥金 · cost */
          --hud-low:#d89c5a;                                         /* 缃橘 · low */
          --hud-hot:#df7c68;                                         /* 朱砂 · error / hot */
          --hud-glow-a:color-mix(in srgb,var(--hud-in) 11%,transparent);
          --hud-glow-b:color-mix(in srgb,var(--hud-gold) 9%,transparent);
          font:12px/1.4 ${SANS};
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
          --grain:${GRAIN};
          background:
            var(--grain),
            radial-gradient(250px 130px at 8% 0%,var(--hud-glow-a),transparent 72%),
            radial-gradient(250px 130px at 94% 4%,var(--hud-glow-b),transparent 72%),
            var(--hud-bg);
          backdrop-filter:blur(26px) saturate(1.38);
          position:fixed; inset:auto; margin:0; width:min(496px,calc(100vw - 24px)); box-sizing:border-box;
          border:1px solid color-mix(in srgb,var(--hud-ink) 14%,transparent);
          border-top-color:color-mix(in srgb,var(--hud-ink) 24%,transparent);
          border-radius:17px;
          box-shadow:
            0 22px 60px rgba(4,10,14,.48),
            0 4px 14px rgba(4,10,14,.26),
            inset 0 1px 0 rgba(255,255,255,.16),
            inset 0 -1px 0 rgba(0,0,0,.22);
          padding:0; font:inherit; font-variant-numeric:tabular-nums; overflow:hidden; text-align:left; white-space:normal
        }
        /* On a light host the heavy dark drop shadow looks dirty; use a lighter, theme-tinted one. */
        section.on-light {
          box-shadow:0 18px 46px color-mix(in srgb,var(--accent) 16%,rgba(20,32,38,.16)),0 3px 10px rgba(20,32,38,.09),inset 0 1px 0 rgba(255,255,255,.18)
        }
        /* A thin ink-wash rule: quiet when idle, slowly drifting while the agent works. */
        section::before {
          content:""; position:absolute; left:14px; right:14px; top:0; height:1.5px; z-index:2; pointer-events:none;
          background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--hud-in) 74%,transparent) 24%,var(--hud-gold) 50%,color-mix(in srgb,var(--hud-in) 74%,transparent) 76%,transparent);
          background-size:200% 100%; background-position:50% 0;
          opacity:.62
        }
        section.is-busy::before { animation:inkFlow 4.8s ease-in-out infinite alternate; opacity:.95 }
        @keyframes inkFlow { from { background-position:100% 0 } to { background-position:0% 0 } }
        section:popover-open { display:flex; flex-direction:column; animation:appear .18s cubic-bezier(.22,1,.36,1) }
        @keyframes appear { from { opacity:.48; transform:translateY(-5px) scale(.982) } to { opacity:1; transform:none } }
        section button:hover:not(:disabled),section summary:hover { background:color-mix(in srgb,var(--hud-ink) 7%,transparent) }
        section button:focus-visible,section summary:focus-visible { outline:2px solid var(--hud-in); outline-offset:1px }
        header,footer { display:flex; align-items:center; gap:8px; padding:11px 15px 10px; flex:none }
        header { background:linear-gradient(90deg,transparent,var(--hud-line) 6%,var(--hud-line) 94%,transparent) bottom / 100% 1px no-repeat }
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

        /* Summary ribbon — quiet tonal stepping + fading hairline dividers instead of nested boxes */
        #hero {
          position:relative; flex:none; padding:11px 15px 11px;
          background:
            linear-gradient(90deg,transparent,var(--hud-line) 5%,var(--hud-line) 95%,transparent) bottom / 100% 1px no-repeat,
            linear-gradient(180deg,color-mix(in srgb,var(--hud-ink) 2.6%,transparent),transparent 85%);
          display:flex; flex-direction:column; gap:8.5px
        }
        .hero-top { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0 }
        .hero-model {
          display:inline-flex; align-items:center; padding:2px 8px 2px 7px; border-radius:0 6px 6px 0;
          background:color-mix(in srgb,var(--hud-in) 10%,transparent);
          border:0; border-left:2px solid color-mix(in srgb,var(--hud-in) 72%,transparent);
          color:color-mix(in srgb,var(--hud-in) 58%,var(--hud-ink)); font-weight:560; font-size:11px; max-width:62%;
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

        /* Sparkline & context pace strip — airy hairline dividers instead of nested boxes */
        .hero-spark {
          display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:9px;
          padding:7px 2px 1px; margin-top:1px; border-radius:0;
          background:transparent; border:0; border-top:1px solid var(--hud-line)
        }
        .spark-tabs { display:inline-flex; gap:2px; padding:2px; border-radius:7px; background:color-mix(in srgb,var(--hud-ink) 5%,transparent); border:0 }
        .spark-tab {
          height:18px; padding:0 6.5px; border-radius:5px; font-size:10px; font-weight:550; color:var(--hud-sub);
          transition:background .14s ease,color .14s ease
        }
        .spark-tab[aria-pressed=true] { background:color-mix(in srgb,var(--hud-in) 16%,transparent); color:var(--hud-in) }
        .spark-tab[data-mode=hit][aria-pressed=true] { background:color-mix(in srgb,var(--hud-good) 16%,transparent); color:var(--hud-good) }
        .spark-svg { display:block; width:100%; height:24px; overflow:visible }
        .spark-stat { display:flex; flex-direction:column; align-items:flex-end; line-height:1.2; font-size:10px; color:var(--hud-sub); white-space:nowrap }
        .spark-stat b { font-size:11px; font-weight:620; color:var(--hud-in) }
        .spark-stat.is-hit b { color:var(--hud-good) }
        .hero-pace {
          display:flex; align-items:center; justify-content:space-between; gap:8px;
          padding:4.5px 9px; border-radius:0 7px 7px 0; font-size:10.5px; color:var(--hud-muted);
          background:color-mix(in srgb,var(--hud-in) 7%,transparent); border:0; border-left:2px solid color-mix(in srgb,var(--hud-in) 58%,transparent)
        }
        .hero-pace b { font-weight:620; color:var(--hud-in) }
        .hero-pace.is-warn { background:color-mix(in srgb,var(--hud-gold) 9%,transparent); border-left-color:var(--hud-gold); color:color-mix(in srgb,var(--hud-gold) 45%,var(--hud-ink)) }
        .hero-pace.is-warn b,.hero-pace.is-warn .pace-hint { color:var(--hud-gold) }
        .hero-pace.is-hot { background:color-mix(in srgb,var(--hud-hot) 10%,transparent); border-left-color:var(--hud-hot); color:color-mix(in srgb,var(--hud-hot) 40%,var(--hud-ink)) }
        .hero-pace.is-hot b,.hero-pace.is-hot .pace-hint { color:var(--hud-hot) }
        .pace-hint { font-size:10.5px; font-weight:600; white-space:nowrap; letter-spacing:.01em }
        .hero-family {
          display:flex; align-items:center; justify-content:space-between; gap:8px;
          padding:4.5px 9px; border-radius:0 7px 7px 0; font-size:10.5px; color:color-mix(in srgb,var(--hud-think) 55%,var(--hud-ink));
          background:color-mix(in srgb,var(--hud-think) 7.5%,transparent);
          border:0; border-left:2px solid color-mix(in srgb,var(--hud-think) 58%,transparent)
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
          display:inline-flex; align-items:center; gap:4px; padding:1.5px 6.5px; border-radius:5px;
          background:color-mix(in srgb,var(--hud-ink) 5%,transparent);
          border:0; font-size:10.5px; color:var(--hud-ink); max-width:100%; overflow-wrap:anywhere
        }
        .tool-chip.is-err { color:var(--hud-hot); background:color-mix(in srgb,var(--hud-hot) 12%,transparent); box-shadow:inset 2px 0 0 var(--hud-hot) }
        .tool-chip .mcp-tag { font-size:9.5px; font-weight:650; color:var(--hud-in) }
        .tool-chip code { font:520 10.5px/1.3 ui-monospace,"SF Mono",Menlo,monospace; color:var(--hud-ink) }
        .tool-chip .files { color:var(--hud-gold); font-size:10px; opacity:.92 }

        footer {
          background:linear-gradient(90deg,transparent,var(--hud-line) 5%,var(--hud-line) 95%,transparent) top / 100% 1px no-repeat,
            color-mix(in srgb,var(--hud-ink) 2%,transparent);
          padding:8px 15px; color:var(--hud-sub); font-size:11px; gap:6px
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
        /* 知韫 seal: a small seal mark following the active theme, slightly askew like a hand-pressed stamp. */
        .seal {
          display:inline-grid; place-items:center; flex:none; width:15px; height:15px; border-radius:3px;
          background:linear-gradient(135deg,var(--zy-seal-1,#cc3f2e),var(--zy-seal-3,#8f1c14)); color:var(--zy-seal-ink,#fff8f1);
          font:600 10px/1 ${SERIF}; transform:rotate(-4deg); opacity:.92;
          box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--zy-seal-ink,#fff8f1) 28%,transparent)
        }

        /* The theme is inherited through the shadow host, including on live theme changes. */
        @container style(--zy-theme) {
          #live,#calls {
            --hud-ink:var(--ink);
            --hud-muted:color-mix(in srgb,var(--ink) 78%,var(--hud-bg));
            --hud-sub:color-mix(in srgb,var(--ink) 64%,var(--hud-bg));
            --hud-line:var(--line);
            --hud-in:var(--accent);
            --hud-good:var(--accent);
            --hud-think:var(--hud-muted);
            --hud-aux:var(--hud-sub);
            --hud-gold:var(--gold);
            --hud-low:light-dark(#865314,#dc9b63);
            --hud-hot:light-dark(#a13228,#ef9586);
            --hud-glow-a:color-mix(in srgb,var(--accent) 7%,transparent);
            --hud-glow-b:color-mix(in srgb,var(--gold) 5%,transparent);
            color-scheme:var(--zy-scheme);
          }
          #live,#live.running,#live.changed {
            border-color:transparent; border-radius:8px; background:transparent; box-shadow:none; animation:none
          }
          #live:hover,#live[aria-expanded=true] {
            background:var(--hover); border-color:color-mix(in srgb,var(--accent) 22%,transparent); box-shadow:none
          }
          #live .beat i,#calls .head-beat i { background:var(--accent) }
          #live .beat i:last-child,#calls .head-beat i:last-child { background:var(--gold) }
          #live .ttft b,#live .rate:not(.is-low) b { color:var(--hud-muted); font-weight:520 }
          #calls {
            backdrop-filter:none; border-color:var(--line); border-radius:16px;
            box-shadow:
              0 18px 46px -8px light-dark(rgba(24,40,42,.15),rgba(0,0,0,.46)),
              0 3px 10px light-dark(rgba(24,40,42,.06),rgba(0,0,0,.22)),
              inset 0 1px 0 var(--zy-spec,transparent),
              inset 0 0 0 1px color-mix(in srgb,var(--zy-spec,transparent) 30%,transparent)
          }
          #calls::before {
            left:14px; right:14px; opacity:.72;
            background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 72%,transparent) 26%,var(--gold) 52%,color-mix(in srgb,var(--accent) 72%,transparent) 76%,transparent)
          }
          #calls .hero-bar::after { content:none }
          #calls .hero-model { background:color-mix(in srgb,var(--accent) 7.5%,transparent); border-left-color:color-mix(in srgb,var(--accent) 70%,transparent); color:var(--accent) }
          #calls .spark-tabs { background:color-mix(in srgb,var(--zy-base) 78%,transparent) }
          #calls .turn-head i { background:var(--hud-bg) }
          #calls #live-pill i,#calls .fam-dot { box-shadow:none }
        }
        @container style(--zy-glass: 1) {
          #live,#live.running,#live.changed {
            border-radius:999px;
            background:
              linear-gradient(156deg,light-dark(rgba(255,255,255,.70),rgba(255,255,255,.13)),transparent 56%),
              color-mix(in srgb,var(--zy-surface,var(--hud-bg)) 52%,transparent);
            backdrop-filter:blur(20px) saturate(1.92);
            -webkit-backdrop-filter:blur(20px) saturate(1.92);
            border-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.55)) 22%,var(--line));
            border-top-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.78)) 64%,var(--line));
            border-bottom-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.18)) 10%,var(--line));
            box-shadow:
              0 2px 12px -4px light-dark(rgba(18,34,38,.14),rgba(0,0,0,.42)),
              inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.76))
          }
          #live.running {
            border-color:color-mix(in srgb,var(--accent) 46%,var(--zy-rim-a,rgba(255,255,255,.48)));
            box-shadow:
              0 3px 16px -4px color-mix(in srgb,var(--accent) 28%,transparent),
              inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.84))
          }
          #live:hover,#live[aria-expanded=true] {
            background:
              linear-gradient(156deg,light-dark(rgba(255,255,255,.78),rgba(255,255,255,.18)),transparent 58%),
              color-mix(in srgb,var(--zy-surface,var(--hud-bg)) 66%,transparent);
            border-color:color-mix(in srgb,var(--accent) 44%,var(--zy-rim-a,rgba(255,255,255,.64)));
            box-shadow:
              0 4px 18px -4px color-mix(in srgb,var(--accent) 22%,light-dark(rgba(18,34,38,.12),rgba(0,0,0,.46))),
              inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.88))
          }
          #calls {
            color-scheme:var(--zy-scheme, light dark);
            background:
              var(--grain),
              radial-gradient(290px 145px at 10% 0%,var(--zy-orb-1,var(--hud-glow-a)),transparent 72%),
              radial-gradient(270px 145px at 92% 100%,var(--zy-orb-2,var(--hud-glow-b)),transparent 74%),
              linear-gradient(154deg,light-dark(rgba(255,255,255,.64),rgba(255,255,255,.11)) 0%,transparent 44%,light-dark(rgba(255,255,255,.26),rgba(255,255,255,.04)) 100%),
              color-mix(in srgb,var(--zy-surface,var(--hud-bg)) 58%,transparent);
            backdrop-filter:blur(38px) saturate(2.0) contrast(1.02);
            -webkit-backdrop-filter:blur(38px) saturate(2.0) contrast(1.02);
            border-radius:19px;
            border-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.55)) 24%,var(--line));
            border-top-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.80)) 68%,var(--line));
            border-left-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.46)) 32%,var(--line));
            border-bottom-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.16)) 10%,var(--line));
            box-shadow:
              0 26px 68px -14px light-dark(rgba(16,32,36,.22),rgba(0,0,0,.62)),
              0 4px 16px light-dark(rgba(16,32,36,.08),rgba(0,0,0,.30)),
              inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.82)),
              inset 1px 0 0 light-dark(rgba(255,255,255,.46),rgba(255,255,255,.10)),
              inset 0 -1px 0 light-dark(rgba(255,255,255,.32),rgba(255,255,255,.06))
          }
          #calls::before {
            left:10px; right:10px; opacity:.95;
            background:linear-gradient(90deg,transparent 2%,var(--zy-rim-b,var(--accent)) 24%,var(--zy-rim-a,rgba(255,255,255,.92)) 50%,var(--zy-rim-c,var(--gold)) 76%,transparent 98%)
          }
          #calls .spark-tabs { background:color-mix(in srgb,var(--zy-base,var(--hud-bg)) 42%,transparent); border:0 }
          #calls .turn-head i { background:color-mix(in srgb,var(--zy-surface,var(--hud-bg)) 84%,transparent) }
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
        const modelText = row?.model || txt(row?.checkpoint ? '上下文压缩' : '模型调用', row?.checkpoint ? 'Checkpoint' : 'Model call')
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
      const singlePage = data.pages <= 1 && page === 0
      get('#page').textContent = (page + 1) + ' / ' + data.pages
      get('#page').hidden = singlePage
      get('#prev').hidden = singlePage
      get('#next').hidden = singlePage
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

  // Sidebar dual-arc quota ring + Song-styled quota popover anchored to the Zhiyun sidebar row.
  function installQuota(startLang = 'zh') {
    document.getElementById('zhiyun-quota')?.remove()
    document.getElementById('zhiyun-quota-host-style')?.remove()
    const styleId = 'zhiyun-quota-host-style'
    const qHost = document.createElement('span')
    qHost.id = 'zhiyun-quota'
    const qShadow = qHost.attachShadow({ mode: 'closed' })
    const BOLT_D = 'M13.1 6.0 7.9 12.6h3.7l-.7 5.4 5.2-6.6h-3.7Z'
    const ringSvg = (cls, size, sw, clipId) => `
      <svg class="${cls}" viewBox="1.4 1.4 21.2 21.2" width="${size}" height="${size}" aria-hidden="true">
        <defs><clipPath id="${clipId}"><path d="${BOLT_D}"/></clipPath></defs>
        <circle class="q-track q-ring-track" cx="12" cy="12" r="8.9" stroke-width="${sw}"/>
        <circle class="q-fill q-ring-fill" cx="12" cy="12" r="8.9" pathLength="100" stroke-dasharray="0 100" stroke-width="${sw}" transform="rotate(-90 12 12)"/>
        <path class="q-bolt-track" d="${BOLT_D}"/>
        <rect class="q-bolt-fill" x="6" y="18" width="12" height="0" clip-path="url(#${clipId})"/>
        <path class="q-bolt-rim" d="${BOLT_D}"/>
      </svg>`
    qShadow.innerHTML = `
      <style>
        :host {
          position:absolute; right:9px; top:50%; transform:translateY(-50%); z-index:3;
          display:inline-flex; align-items:center; -webkit-app-region:no-drag; pointer-events:auto;
          --ink:var(--zy-ink,var(--foreground,CanvasText));
          --accent:var(--zy-accent,var(--primary,#1c6459));
          --gold:var(--zy-gold,#bd8028);
          --celadon:var(--zy-celadon,#6b8779);
          --hot:color-mix(in srgb,#cf4638 82%,var(--ink));
          --soft:color-mix(in srgb,var(--ink) 66%,transparent);
          --sub:color-mix(in srgb,var(--ink) 48%,transparent);
          --line:var(--zy-line,color-mix(in srgb,var(--ink) 12%,transparent));
          --ring-top:var(--accent);
          --ring-bot:color-mix(in srgb,var(--ink) 80%,var(--accent));
          font:12px/1.4 ${SANS};
          font-variant-numeric:tabular-nums; color:var(--ink)
        }
        [hidden] { display:none!important }
        .q-u { font-size:.78em; font-weight:450; opacity:.54; margin-left:.5px }
        #q-btn {
          display:inline-flex; align-items:center; justify-content:center; gap:4.5px;
          height:22px; padding:0 5.5px 0 3.5px; border-radius:999px; cursor:pointer;
          border:1px solid transparent; background:transparent;
          color:color-mix(in srgb,var(--ink) 86%,transparent);
          font:560 11.5px/1 ${SANS};
          font-variant-numeric:tabular-nums;
          transition:background .18s ease,border-color .18s ease,color .16s ease,transform .14s ease,box-shadow .18s ease
        }
        #q-btn.is-compact { padding:0; width:22px; gap:0 }
        #q-btn.is-compact #q-pct { display:none }
        #q-btn:hover,#q-btn[aria-expanded=true] {
          color:var(--ink);
          background:color-mix(in srgb,var(--accent) 13%,transparent);
          border-color:color-mix(in srgb,var(--accent) 28%,transparent);
          box-shadow:0 2px 10px color-mix(in srgb,var(--accent) 14%,transparent),inset 0 1px 0 rgba(255,255,255,.08)
        }
        #q-btn:hover .q-mini,#q-btn[aria-expanded=true] .q-mini {
          filter:drop-shadow(0 0 4.5px color-mix(in srgb,var(--accent) 36%,transparent))
        }
        #q-btn.is-warn {
          padding:0 6.5px 0 4px;
          border-color:color-mix(in srgb,var(--gold) 26%,transparent);
          background:color-mix(in srgb,var(--gold) 9%,transparent)
        }
        #q-btn.is-hot {
          padding:0 6.5px 0 4px;
          border-color:color-mix(in srgb,var(--hot) 34%,transparent);
          background:color-mix(in srgb,var(--hot) 11%,transparent)
        }
        #q-btn.is-compact.is-warn,#q-btn.is-compact.is-hot { padding:0 }
        #q-btn:active { transform:scale(.94) }
        #q-btn:focus-visible { outline:2px solid var(--accent); outline-offset:1px }
        #q-pct { display:inline-flex; align-items:baseline; letter-spacing:-.015em }
        #q-btn.is-warn #q-pct { color:var(--gold) }
        #q-btn.is-hot #q-pct { color:var(--hot) }

        .q-svg { display:block; flex:none; overflow:visible; transition:filter .2s ease }
        .q-track { fill:none; stroke:var(--ink); opacity:.15; stroke-linecap:round; transition:stroke .25s ease,opacity .25s ease }
        #q-btn:hover .q-track,#q-btn[aria-expanded=true] .q-track { opacity:.22 }
        .q-track.is-empty { stroke:var(--hot); opacity:.34 }
        .q-fill { fill:none; stroke:var(--ring-top); stroke-linecap:round; transition:stroke-dasharray .42s cubic-bezier(.22,1,.36,1),stroke .25s ease,opacity .25s ease }
        .q-bolt-track { fill:var(--ink); opacity:.16; transition:fill .25s ease,opacity .25s ease }
        #q-btn:hover .q-bolt-track,#q-btn[aria-expanded=true] .q-bolt-track { opacity:.22 }
        .q-bolt-track.is-empty { fill:var(--hot); opacity:.34 }
        .q-bolt-fill { fill:var(--ring-bot); transition:y .42s cubic-bezier(.22,1,.36,1),height .42s cubic-bezier(.22,1,.36,1),fill .25s ease,opacity .25s ease }
        .q-bolt-rim { fill:none; stroke:var(--ink); stroke-width:.45; stroke-linejoin:round; opacity:.18; pointer-events:none }

        section#q-pop {
          position:fixed; inset:auto; margin:0; box-sizing:border-box;
          width:min(360px,calc(100vw - 24px)); max-height:min(540px,calc(100vh - 24px));
          --grain:${GRAIN};
          background:
            var(--grain),
            radial-gradient(230px 110px at 14% 0%,color-mix(in srgb,var(--accent) 7.5%,transparent),transparent 72%),
            radial-gradient(210px 110px at 90% 100%,color-mix(in srgb,var(--gold) 6%,transparent),transparent 74%),
            color-mix(in srgb,var(--zy-surface,var(--popover,Canvas)) 96%,transparent);
          backdrop-filter:blur(24px) saturate(1.24); color:var(--ink);
          border:1px solid var(--line); border-radius:17px; padding:0; overflow:hidden;
          box-shadow:
            0 18px 50px -8px rgba(6,20,24,.24),
            0 3px 10px rgba(6,20,24,.09),
            inset 0 1px 0 var(--zy-spec,rgba(255,255,255,.18)),
            inset 0 0 0 1px color-mix(in srgb,var(--zy-spec,rgba(255,255,255,.12)) 32%,transparent);
          font:12px/1.45 ${SANS};
          font-variant-numeric:tabular-nums; text-align:left; white-space:normal
        }
        section#q-pop:popover-open { display:flex; flex-direction:column; animation:qPopIn .18s cubic-bezier(.22,1,.36,1) }
        @keyframes qPopIn { from { opacity:.48; transform:translateX(-5px) scale(.982) } to { opacity:1; transform:none } }
        section#q-pop::before {
          content:""; position:absolute; left:14px; right:14px; top:0; height:1.5px; pointer-events:none;
          background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 72%,transparent) 24%,var(--gold) 52%,color-mix(in srgb,var(--accent) 72%,transparent) 78%,transparent);
          opacity:.66
        }
        .q-head { display:flex; align-items:center; gap:8px; padding:11px 15px 10px; background:linear-gradient(90deg,transparent,var(--line) 6%,var(--line) 94%,transparent) bottom / 100% 1px no-repeat; flex:none }
        .q-head strong { font:600 13.5px/1.25 ${SERIF}; letter-spacing:.06em; color:var(--ink) }
        #q-plan {
          display:inline-flex; align-items:center; font-size:10.5px; font-weight:560; line-height:1.3;
          padding:1.5px 8px 1.5px 7px; border-radius:0 6px 6px 0;
          color:var(--accent); background:color-mix(in srgb,var(--accent) 9%,transparent);
          border:0; border-left:2px solid color-mix(in srgb,var(--accent) 68%,transparent);
          max-width:136px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap
        }
        .q-head-actions { display:inline-flex; align-items:center; gap:4px; margin-left:auto; margin-right:-5px; flex:none }
        #q-sync { font-size:10.5px; color:var(--sub); white-space:nowrap; line-height:1; padding-right:1px }
        .q-ico {
          display:inline-grid; place-items:center; width:24px; height:24px; border-radius:7px;
          border:0; padding:0; background:transparent; color:var(--sub); cursor:pointer;
          transition:background .14s ease,color .14s ease
        }
        .q-ico:hover { background:color-mix(in srgb,var(--ink) 8%,transparent); color:var(--ink) }
        .q-ico:focus-visible { outline:2px solid var(--accent); outline-offset:1px }
        .q-ico svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
        #q-refresh.is-spinning svg { animation:qSpin .85s linear infinite }
        @keyframes qSpin { to { transform:rotate(360deg) } }

        .q-body { flex:1; min-height:0; overflow-y:auto; padding:12px 15px 14px; display:flex; flex-direction:column; gap:10px; scrollbar-width:thin }
        #q-hero {
          display:grid; grid-template-columns:48px minmax(0,1fr); align-items:center; gap:12px;
          padding:11px 12px; border-radius:12px;
          background:
            radial-gradient(120px 68px at 14% 50%,color-mix(in srgb,var(--accent) 11%,transparent),transparent 74%),
            color-mix(in srgb,var(--ink) 3.2%,transparent);
          border:0; box-shadow:inset 0 1px 0 var(--zy-spec,rgba(255,255,255,.10))
        }
        .q-hero-svg { filter:drop-shadow(0 0 6px color-mix(in srgb,var(--accent) 18%,transparent)) }
        .q-hero-rows { display:flex; flex-direction:column; gap:7px; min-width:0 }
        .q-hero-row { display:flex; align-items:baseline; justify-content:space-between; gap:8px; min-width:0 }
        .q-hero-k { display:inline-flex; align-items:center; gap:6px; font-size:11.5px; color:var(--soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
        .q-hero-k .q-glyph { display:inline-grid; place-items:center; width:11px; height:11px; flex:none; color:var(--dot,var(--accent)); transform:translateY(.5px) }
        .q-hero-k .q-glyph svg { display:block; width:10px; height:10px }
        .q-hero-k .q-glyph-ring { box-sizing:border-box; width:9px; height:9px; margin:0 1px; border-radius:50%; border:1.7px solid var(--dot,var(--accent)) }
        .q-hero-v { display:inline-flex; align-items:baseline; justify-content:flex-end; gap:8px; white-space:nowrap; flex:none }
        .q-hero-v b { display:inline-flex; align-items:baseline; justify-content:flex-end; min-width:38px; font-size:13px; font-weight:640; color:var(--ink); text-align:right }
        .q-hero-v b.is-warn { color:var(--gold) }
        .q-hero-v b.is-hot { color:var(--hot) }
        .q-hero-v small { font-size:10.5px; color:var(--sub); text-align:right }

        #q-groups {
          display:flex; flex-direction:column; gap:10px;
          padding:11px 12px; border-radius:12px;
          background:color-mix(in srgb,var(--ink) 2.4%,transparent);
          border:0
        }
        .q-group { display:flex; flex-direction:column; gap:8px }
        .q-group + .q-group { padding-top:10px; background:linear-gradient(90deg,transparent,var(--line) 4%,var(--line) 96%,transparent) top / 100% 1px no-repeat }
        .q-ghead { display:flex; align-items:baseline; justify-content:space-between; gap:8px; min-width:0 }
        .q-gname { font:600 12px/1.3 ${SERIF}; letter-spacing:.05em; color:var(--ink); white-space:nowrap }
        .q-bucket { display:flex; flex-direction:column; gap:5px }
        .q-btop { display:flex; align-items:baseline; justify-content:space-between; gap:8px; font-size:11.5px }
        .q-blabel { color:var(--soft); font-weight:500; white-space:nowrap }
        .q-bright { display:inline-flex; align-items:baseline; justify-content:flex-end; gap:8px; white-space:nowrap; flex:none }
        .q-bpct { display:inline-flex; align-items:baseline; justify-content:flex-end; min-width:38px; font-weight:620; color:var(--ink); text-align:right }
        .q-bpct.is-warn { color:var(--gold) }
        .q-bpct.is-hot { color:var(--hot) }
        .q-breset { font-size:10.5px; color:var(--sub); text-align:right }
        .q-btag {
          display:inline-flex; align-items:center; justify-content:center; min-width:38px;
          font-size:10px; font-weight:620; padding:0.5px 6px; border-radius:999px;
          color:var(--hot); background:color-mix(in srgb,var(--hot) 13%,transparent);
          border:1px solid color-mix(in srgb,var(--hot) 32%,transparent)
        }
        .q-bar {
          height:5.5px; width:100%; border-radius:999px; overflow:hidden;
          background:color-mix(in srgb,var(--ink) 8%,transparent)
        }
        .q-bar i {
          display:block; height:100%; border-radius:999px;
          background:linear-gradient(90deg,color-mix(in srgb,var(--bar-color,var(--accent)) 74%,transparent),var(--bar-color,var(--accent)));
          transition:width .4s cubic-bezier(.22,1,.36,1)
        }

        #q-extras {
          display:flex; flex-direction:column; gap:6px; padding:10px 12px; border-radius:0 10px 10px 0;
          background:color-mix(in srgb,var(--accent) 5.5%,transparent);
          border:0; border-left:2px solid color-mix(in srgb,var(--accent) 48%,transparent)
        }
        .q-extra-row { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:11.5px }
        .q-extra-row > span { display:inline-flex; align-items:center; color:var(--soft) }
        .q-extra-row b { font-weight:600; color:var(--ink); text-align:right }
        .q-extra-note { font-size:11px; color:var(--soft); line-height:1.45 }
        .q-pill {
          font-size:10px; font-weight:600; padding:1px 6px; border-radius:999px; margin-left:5px;
          color:var(--accent); background:color-mix(in srgb,var(--accent) 13%,transparent);
          border:1px solid color-mix(in srgb,var(--accent) 26%,transparent)
        }
        @container style(--zy-glass: 1) {
          section#q-pop {
            color-scheme:var(--zy-scheme, light dark);
            background:
              var(--grain),
              radial-gradient(250px 125px at 14% 0%,var(--zy-orb-1,transparent),transparent 74%),
              radial-gradient(230px 125px at 90% 100%,var(--zy-orb-2,transparent),transparent 74%),
              linear-gradient(154deg,light-dark(rgba(255,255,255,.66),rgba(255,255,255,.11)) 0%,transparent 44%,light-dark(rgba(255,255,255,.26),rgba(255,255,255,.04)) 100%),
              color-mix(in srgb,var(--zy-surface,var(--popover,Canvas)) 58%,transparent);
            backdrop-filter:blur(36px) saturate(2.0) contrast(1.02);
            -webkit-backdrop-filter:blur(36px) saturate(2.0) contrast(1.02);
            border-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.55)) 24%,var(--line));
            border-top-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.80)) 68%,var(--line));
            border-left-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.46)) 32%,var(--line));
            border-bottom-color:color-mix(in srgb,var(--zy-rim-a,rgba(255,255,255,.16)) 10%,var(--line));
            border-radius:19px;
            box-shadow:
              0 24px 64px -12px light-dark(rgba(16,32,36,.22),rgba(0,0,0,.60)),
              0 4px 16px light-dark(rgba(16,32,36,.08),rgba(0,0,0,.28)),
              inset 0 1px 0 var(--zy-rim-a,rgba(255,255,255,.82)),
              inset 1px 0 0 light-dark(rgba(255,255,255,.46),rgba(255,255,255,.10)),
              inset 0 -1px 0 light-dark(rgba(255,255,255,.32),rgba(255,255,255,.06))
          }
          section#q-pop::before {
            left:10px; right:10px; opacity:.95;
            background:linear-gradient(90deg,transparent 2%,var(--zy-rim-b,var(--accent)) 24%,var(--zy-rim-a,rgba(255,255,255,.92)) 50%,var(--zy-rim-c,var(--gold)) 76%,transparent 98%)
          }
          #q-hero,#q-groups {
            background:color-mix(in srgb,var(--zy-surface,Canvas) 34%,transparent);
            box-shadow:inset 0 1px 0 light-dark(rgba(255,255,255,.56),rgba(255,255,255,.09))
          }
        }
        @media (prefers-reduced-motion:reduce) {
          .q-fill,.q-bolt-fill,.q-bar i,section#q-pop:popover-open,#q-refresh.is-spinning svg { animation:none; transition:none }
        }
      </style>
      <button id="q-btn" type="button" aria-expanded="false" aria-controls="q-pop">
        ${ringSvg('q-svg q-mini', 18, 2.1, 'zyBoltMini')}
        <span id="q-pct"><span id="q-num"></span><small class="q-u">%</small></span>
      </button>
      <section id="q-pop" popover="manual">
        <div class="q-head">
          <strong id="q-title"></strong>
          <span id="q-plan" hidden></span>
          <span class="q-head-actions">
            <span id="q-sync"></span>
            <button type="button" class="q-ico" id="q-refresh">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 8A5.2 5.2 0 1 1 11.7 4.3M13.2 2.5v2.4h-2.4"/></svg>
            </button>
            <button type="button" class="q-ico" id="q-close" hidden>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg>
            </button>
          </span>
        </div>
        <div class="q-body">
          <div id="q-hero" hidden>
            ${ringSvg('q-svg q-hero-svg', 48, 1.95, 'zyBoltHero')}
            <div class="q-hero-rows"></div>
          </div>
          <div id="q-groups"></div>
          <div id="q-extras" hidden></div>
        </div>
      </section>`

    const qSel = s => qShadow.querySelector(s)
    const qBtn = qSel('#q-btn')
    const qPop = qSel('#q-pop')
    const qRefresh = qSel('#q-refresh')
    const qClose = qSel('#q-close')
    let qPinned = false, qTimer = null, qTick = null
    let qData = null, qLang = startLang === 'en' ? 'en' : 'zh', qStamp = '', refreshSeq = 0, mountedRow = null, taggedRow = null, taggedTitleImg = null

    const qAdd = (parent, tag, text = '', cls = '') => {
      const el = document.createElement(tag)
      if (cls) el.className = cls
      if (text) el.textContent = text
      parent.append(el)
      return el
    }

    function ensureHostStyle() {
      if (!document.head || document.getElementById(styleId)) return
      const sidebarIcon = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M15.2 3.5H6.5a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3V8.8"/>' +
        '<circle cx="19.3" cy="4.7" r="1.15" fill="#000" stroke="none"/>' +
        '<path d="M12 7.3 16.7 12 12 16.7 7.3 12Z"/>' +
        '<circle cx="12" cy="12" r="1.05" fill="#000" stroke="none"/>' +
        '</svg>'
      )
      const st = document.createElement('style')
      st.id = styleId
      st.textContent =
        '[data-zhiyun-quota-row]{position:relative!important}' +
        '[data-zhiyun-quota-row="full"] a{padding-right:66px!important}' +
        '[data-zhiyun-quota-row="compact"] a{padding-right:34px!important}' +
        '[data-zhiyun-hide-tip]{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}' +
        ':is([data-zhiyun-sidebar-row] img,[data-testid="plugin-sidebar-sortable-item"] :is(a[href*="agy-tools"],a[href*="zhiyun"],a[aria-label="Zhiyun"],a[aria-label="知韫"]) img,[data-testid="plugin-sidebar-sortable-item"] img:is([src*="agy-tools"],[alt="Zhiyun"],[alt="知韫"])){' +
        'object-fit:none!important;object-position:-9999px -9999px!important;' +
        'background:currentColor!important;background-clip:content-box!important;' +
        'border:0!important;border-radius:0!important;box-shadow:none!important;' +
        `-webkit-mask-image:url("${sidebarIcon}")!important;-webkit-mask-position:center!important;-webkit-mask-size:contain!important;-webkit-mask-repeat:no-repeat!important;` +
        `mask-image:url("${sidebarIcon}")!important;mask-position:center!important;mask-size:contain!important;mask-repeat:no-repeat!important}`
      document.head.append(st)
    }

    function findSidebarRow() {
      const items = document.querySelectorAll('[data-testid="plugin-sidebar-sortable-item"]')
      for (const item of items) {
        const link = item.querySelector?.('a') || item
        const href = (link.getAttribute?.('href') || '').toLowerCase()
        const aria = (link.getAttribute?.('aria-label') || '').trim()
        const text = (link.textContent || '').trim()
        if (href.includes('agy-tools') || href.includes('zhiyun') || /^(?:zhiyun|知韫)$/i.test(aria) || /^(?:zhiyun|知韫)$/i.test(text)) {
          return item
        }
      }
      const links = document.querySelectorAll('a.agy-sidebar-row, nav a, aside a, [class*="sidebar"] a')
      for (const link of links) {
        const href = (link.getAttribute?.('href') || '').toLowerCase()
        if (href.startsWith('/c/')) continue
        const aria = (link.getAttribute?.('aria-label') || '').trim()
        const text = (link.textContent || '').trim()
        if (href.includes('agy-tools') || href.includes('zhiyun') || /^(?:zhiyun|知韫)$/i.test(aria) || /^(?:zhiyun|知韫)$/i.test(text)) {
          return link.parentElement || link
        }
      }
      return null
    }

    function syncCompactMode(row) {
      if (!row || !qBtn) return
      const width = row.getBoundingClientRect?.().width || 0
      const noText = qData?.summary?.binding == null
      const compact = noText || (width > 0 && width < 172)
      qBtn.classList.toggle('is-compact', compact)
      row.setAttribute?.('data-zhiyun-quota-row', compact ? 'compact' : 'full')
    }

    const tipWrapperSel = '[data-radix-popper-content-wrapper],[data-floating-ui-portal],[data-tippy-root],[data-slot="tooltip-content"]'
    const tipNodeSel = tipWrapperSel + ',[role="tooltip"],[data-side],[data-state],[popover]'
    const tipStopSel = '#root,#app,[data-radix-portal],[id*="portal"],.agy-shell,main,nav,aside'
    const tipSkipSel = '[data-testid="conversation-view"],[data-testid="plugin-sidebar-sortable-item"],[data-testid="user-mcp-server-name"],[data-lexical-editor],main'
    const tipRe = /^(?:(?:zhiyun|知韫)\s*\(\s*agy-tools(?:_zhiyun)?\s*\)\s*){1,2}$/i
    const tipAttrRe = /\(\s*agy-tools(?:_zhiyun)?\s*\)|agy-tools_zhiyun/i
    const hiddenTips = new Set()
    const scrubbedAttrs = new Map()
    const brandNodes = new Map()
    const brandAttrs = new Map()
    let tipObserver = null

    function walkTextNodes(node, visit) {
      if (!node || node === qHost) return
      if (node.nodeType === 3) { visit(node); return }
      if (node.nodeType != null && node.nodeType !== 1) return
      const tag = (node.tagName || node.tag || '').toLowerCase()
      if (tag === 'script' || tag === 'style' || tag === 'svg') return
      for (const child of node.childNodes || node.children || []) walkTextNodes(child, visit)
    }

    function restoreBrandLabels() {
      for (const [node, orig] of brandNodes) {
        if (node.isConnected && /知韫/.test(node.data || '')) node.data = orig
      }
      brandNodes.clear()
      for (const [el, attrs] of brandAttrs) {
        if (!el.isConnected) continue
        for (const [attr, orig] of attrs) {
          if (el.getAttribute?.(attr) === '知韫') el.setAttribute?.(attr, orig)
        }
      }
      brandAttrs.clear()
    }

    function localizeBrandContainer(el, withAria = false) {
      if (!el || el === qHost) return
      if (withAria) {
        const aria = el.getAttribute?.('aria-label')
        if (aria && /^\s*zhiyun\s*$/i.test(aria)) {
          let saved = brandAttrs.get(el)
          if (!saved) { saved = new Map(); brandAttrs.set(el, saved) }
          if (!saved.has('aria-label')) saved.set('aria-label', aria)
          el.setAttribute?.('aria-label', '知韫')
        }
      }
      walkTextNodes(el, node => {
        const raw = node.data
        if (typeof raw !== 'string' || !/^\s*zhiyun\s*$/i.test(raw)) return
        if (!brandNodes.has(node)) brandNodes.set(node, raw)
        const next = raw.replace(/zhiyun/i, '知韫')
        if (node.data !== next) node.data = next
      })
    }

    function syncBrandLabels(row) {
      for (const node of [...brandNodes.keys()]) {
        if (!node.isConnected) brandNodes.delete(node)
      }
      for (const el of [...brandAttrs.keys()]) {
        if (!el.isConnected) brandAttrs.delete(el)
      }
      if (qLang !== 'zh') {
        restoreBrandLabels()
        return
      }
      const link = row?.querySelector?.('a') || row
      if (link) localizeBrandContainer(link, true)
      for (const title of document.querySelectorAll?.('[data-testid="plugin-view-title-bar-title"]') || []) {
        if (/^\s*zhiyun\s*$/i.test(title.textContent || '')) localizeBrandContainer(title, false)
      }
    }

    function scrubTooltipAttrs(root) {
      if (!root) return
      const nodes = [root, ...(root.querySelectorAll?.('[title],[data-tooltip-content]') || [])]
      for (const el of nodes) {
        if (!el || el === qHost) continue
        for (const attr of ['title', 'data-tooltip-content']) {
          const val = el.getAttribute?.(attr)
          if (val && tipAttrRe.test(val)) {
            let saved = scrubbedAttrs.get(el)
            if (!saved) { saved = new Map(); scrubbedAttrs.set(el, saved) }
            if (!saved.has(attr)) saved.set(attr, val)
            el.removeAttribute?.(attr)
          }
        }
      }
    }

    function isPositionedTip(el) {
      if (!el || el === document.body) return false
      if (el.matches?.(tipNodeSel)) return true
      if (el.parentElement === document.body) return true
      if (typeof getComputedStyle === 'function') {
        try {
          const pos = getComputedStyle(el).position
          if (pos === 'fixed' || pos === 'absolute') return true
        } catch {}
      }
      return false
    }

    function checkTipCandidate(node) {
      if (!node) return
      const el = node.nodeType === 1 ? node : node.parentElement
      if (!el || el === document.body || el === qHost) return
      const txt = (el.textContent || '').trim()
      if (!txt || txt.length > 96 || !tipAttrRe.test(txt)) return
      let target = el.closest?.(tipWrapperSel) || el.querySelector?.(tipWrapperSel)
      if (!target || !tipRe.test((target.textContent || '').trim())) {
        target = el
        for (let i = 0; i < 4 && target.parentElement && target.parentElement !== document.body; i++) {
          const p = target.parentElement
          if (p.matches?.(tipStopSel)) break
          if (!tipRe.test((p.textContent || '').trim())) break
          if (isPositionedTip(target) && !p.matches?.(tipWrapperSel)) break
          target = p
        }
      }
      if (!tipRe.test((target.textContent || '').trim())) return
      if (target.closest?.(tipSkipSel) || !isPositionedTip(target)) return
      target.setAttribute?.('data-zhiyun-hide-tip', '')
      hiddenTips.add(target)
    }

    function reconcileHiddenTips() {
      for (const el of hiddenTips) {
        if (!el.isConnected || !tipRe.test((el.textContent || '').trim())) {
          el.removeAttribute?.('data-zhiyun-hide-tip')
          hiddenTips.delete(el)
        }
      }
    }

    function watchZhiyunTooltips() {
      if (typeof MutationObserver !== 'function' || !document.body) return
      for (const el of document.querySelectorAll?.(tipNodeSel) || []) checkTipCandidate(el)
      tipObserver = new MutationObserver(records => {
        if (hiddenTips.size) reconcileHiddenTips()
        for (const m of records) {
          if (m.type === 'characterData') {
            if (tipAttrRe.test(m.target?.data || '')) checkTipCandidate(m.target)
            continue
          }
          if (m.target?.closest?.('[data-testid="conversation-view"],[data-lexical-editor]')) continue
          for (const node of m.addedNodes || []) checkTipCandidate(node)
        }
      })
      tipObserver.observe(document.body, { childList: true, subtree: true, characterData: true })
    }

    function tagSidebarRow() {
      if (taggedRow?.isConnected) {
        scrubTooltipAttrs(taggedRow)
        return taggedRow
      }
      const row = findSidebarRow()
      if (taggedRow && taggedRow !== row) taggedRow.removeAttribute?.('data-zhiyun-sidebar-row')
      taggedRow = row
      row?.setAttribute?.('data-zhiyun-sidebar-row', '')
      scrubTooltipAttrs(row)
      return row
    }

    function findTitleSealImg() {
      const titles = document.querySelectorAll('[data-testid="plugin-view-title-bar-title"]')
      for (const title of titles) {
        if (!/^(?:zhiyun|知韫)$/i.test((title.textContent || '').trim())) continue
        const inButton = !!title.closest?.('button')
        for (let cur = title, depth = 0; cur && depth < 4 && cur !== document.body; cur = cur.parentElement, depth++) {
          const imgs = cur.querySelectorAll?.('img') || []
          for (const img of imgs) {
            if (img.closest?.('[data-zhiyun-sidebar-row],[data-testid="plugin-sidebar-sortable-item"]')) continue
            if (!inButton && img.closest?.('button')) continue
            return img
          }
          if (cur.matches?.('[class*="@container/titlebar"],header,nav')) break
        }
      }
      const byAlt = document.querySelectorAll('[class*="@container/titlebar"] img:is([alt="Zhiyun"],[alt="知韫"])')
      for (const img of byAlt) {
        if (!img.closest?.('[data-zhiyun-sidebar-row],[data-testid="plugin-sidebar-sortable-item"]')) return img
      }
      return null
    }

    function tagBrandIcons() {
      const row = tagSidebarRow()
      syncBrandLabels(row)
      const img = findTitleSealImg()
      if (taggedTitleImg && taggedTitleImg !== img) taggedTitleImg.removeAttribute?.('data-zhiyun-seal-icon')
      taggedTitleImg = img
      img?.setAttribute?.('data-zhiyun-seal-icon', '')
      return row
    }

    function ensureMounted() {
      const row = tagBrandIcons()
      if (!qData) return false
      if (qHost.isConnected && mountedRow?.isConnected) {
        syncCompactMode(mountedRow)
        return true
      }
      if (!row) return false
      if (mountedRow && mountedRow !== row) mountedRow.removeAttribute?.('data-zhiyun-quota-row')
      mountedRow = row
      ensureHostStyle()
      row.append(qHost)
      syncCompactMode(row)
      return true
    }

    function qHide() {
      clearTimeout(qTimer)
      clearInterval(qTick)
      qTick = null
      qPinned = false
      if (qPop?.matches?.(':popover-open')) qPop.hidePopover()
      qBtn?.setAttribute('aria-expanded', 'false')
      if (qClose) qClose.hidden = true
    }

    function qPosition() {
      if (!qBtn || !qPop) return
      const rect = qBtn.getBoundingClientRect?.()
      if (!rect) return
      const popW = qPop.offsetWidth || 360
      const popH = qPop.offsetHeight || 280
      let left = rect.right + 12
      if (left + popW > innerWidth - 10) left = Math.max(10, rect.left - popW - 10)
      const top = Math.max(10, Math.min(innerHeight - popH - 10, rect.top - 14))
      qPop.style.left = left + 'px'
      qPop.style.top = top + 'px'
    }

    function qShow() {
      if (!qPop || !qData) return
      clearTimeout(qTimer)
      render(true)
      if (!qPop.matches?.(':popover-open')) qPop.showPopover?.()
      qPosition()
      qBtn?.setAttribute('aria-expanded', 'true')
      if (qClose) qClose.hidden = !qPinned
      if (!qTick) qTick = setInterval(() => { if (qData && qPop.matches?.(':popover-open')) render(true) }, 30000)
    }

    const stopNav = event => { event.stopPropagation() }
    if (qBtn) {
      qBtn.onpointerdown = stopNav
      qBtn.onmousedown = stopNav
      qBtn.onclick = event => {
        event.preventDefault()
        event.stopPropagation()
        if (qPinned) qHide()
        else { qPinned = true; qShow() }
      }
      qBtn.onpointerenter = () => {
        clearTimeout(qTimer)
        if (!qPinned) qTimer = setTimeout(qShow, 150)
      }
      qBtn.onpointerleave = () => {
        clearTimeout(qTimer)
        if (!qPinned) qTimer = setTimeout(qHide, 190)
      }
    }
    if (qPop) {
      qPop.onpointerenter = () => { clearTimeout(qTimer) }
      qPop.onpointerleave = () => {
        clearTimeout(qTimer)
        if (!qPinned) qTimer = setTimeout(qHide, 190)
      }
    }
    if (qRefresh) {
      qRefresh.onclick = event => {
        event.stopPropagation()
        refreshSeq++
        qRefresh.classList.add('is-spinning')
      }
    }
    if (qClose) {
      qClose.onclick = event => { event.stopPropagation(); qHide() }
    }
    document.addEventListener('pointerdown', event => { if (event.target !== qHost) qHide() }, options)
    document.addEventListener('keydown', event => { if (event.key === 'Escape') qHide() }, options)
    window.addEventListener('resize', () => {
      if (mountedRow?.isConnected) syncCompactMode(mountedRow)
      if (qPop?.matches?.(':popover-open')) qPosition()
    }, options)

    const pctNum = f => f == null ? '—' : String(Math.round(Math.max(0, Math.min(1, f)) * 100))
    const pctText = f => f == null ? '—' : pctNum(f) + '%'
    const addPct = (parent, tag, f, cls = '') => {
      const el = qAdd(parent, tag, '', cls)
      if (f == null) el.textContent = '—'
      else { el.append(document.createTextNode(pctNum(f))); qAdd(el, 'small', '%', 'q-u') }
      return el
    }
    const levelOf = f => f == null ? 'calm' : f <= .15 ? 'hot' : f <= .35 ? 'warn' : 'calm'
    const arcColor = (f, defaultColor) => f == null ? defaultColor : f <= .15 ? 'var(--hot)' : f <= .35 ? 'var(--gold)' : defaultColor

    function applyArcs(svgEl, ringFrac, boltFrac) {
      if (!svgEl) return
      const ringFill = svgEl.querySelector?.('.q-ring-fill')
      const ringTrack = svgEl.querySelector?.('.q-ring-track')
      const boltFill = svgEl.querySelector?.('.q-bolt-fill')
      const boltTrack = svgEl.querySelector?.('.q-bolt-track')
      if (ringFill && ringTrack) {
        if (ringFrac == null) {
          ringFill.setAttribute('stroke-dasharray', '0 100')
          ringFill.style.opacity = '0'
          ringTrack.classList.remove('is-empty')
        } else {
          const pct = Math.max(0, Math.min(100, ringFrac * 100))
          if (pct <= 0.05) {
            ringFill.setAttribute('stroke-dasharray', '0 100')
            ringFill.style.opacity = '0'
            ringTrack.classList.add('is-empty')
          } else {
            ringFill.setAttribute('stroke-dasharray', Math.max(2, pct).toFixed(1) + ' 100')
            ringFill.style.opacity = '1'
            ringFill.style.stroke = arcColor(ringFrac, 'var(--ring-top)')
            ringTrack.classList.remove('is-empty')
          }
        }
      }
      if (boltFill && boltTrack) {
        if (boltFrac == null) {
          boltFill.setAttribute('y', '18')
          boltFill.setAttribute('height', '0')
          boltFill.style.opacity = '0'
          boltTrack.classList.remove('is-empty')
        } else {
          const clamped = Math.max(0, Math.min(1, boltFrac))
          if (clamped <= 0.0005) {
            boltFill.setAttribute('y', '18')
            boltFill.setAttribute('height', '0')
            boltFill.style.opacity = '0'
            boltTrack.classList.add('is-empty')
          } else {
            const h = Math.max(1.4, clamped * 12)
            boltFill.setAttribute('y', (18 - h).toFixed(2))
            boltFill.setAttribute('height', h.toFixed(2))
            boltFill.style.opacity = '1'
            boltFill.style.fill = arcColor(clamped, 'var(--ring-bot)')
            boltTrack.classList.remove('is-empty')
          }
        }
      }
      const worst = [ringFrac, boltFrac].filter(v => v != null)
      const lvl = worst.length ? levelOf(Math.min(...worst)) : 'calm'
      svgEl.classList.toggle('is-warn', lvl === 'warn')
      svgEl.classList.toggle('is-hot', lvl === 'hot')
    }

    function fmtReset(resetAt, zh, nowMs) {
      if (resetAt == null || !Number.isFinite(resetAt)) return { short: '', full: '' }
      const diffSec = Math.round((resetAt - nowMs) / 1000)
      let short
      if (diffSec <= 0) short = zh ? '即将重置' : 'Resetting soon'
      else if (diffSec < 3600) {
        const m = Math.max(1, Math.ceil(diffSec / 60))
        short = zh ? m + 'm 后重置' : 'Resets in ' + m + 'm'
      } else if (diffSec < 86400) {
        const h = Math.floor(diffSec / 3600)
        const m = Math.floor((diffSec % 3600) / 60)
        const span = m > 0 ? `${h}h ${m}m` : `${h}h`
        short = zh ? span + ' 后重置' : 'Resets in ' + span
      } else {
        const d = Math.floor(diffSec / 86400)
        const h = Math.floor((diffSec % 86400) / 3600)
        const span = h > 0 ? `${d}d ${h}h` : `${d}d`
        short = zh ? span + ' 后重置' : 'Resets in ' + span
      }
      const dt = new Date(resetAt)
      const pad = n => String(n).padStart(2, '0')
      const full = `${dt.getMonth() + 1}/${dt.getDate()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`
      return { short, full }
    }

    function fmtSync(asOf, zh, nowMs) {
      if (!Number.isFinite(asOf)) return { short: '', full: '' }
      const sec = Math.max(0, Math.floor((nowMs - asOf) / 1000))
      const short = sec < 60 ? (zh ? '刚刚' : 'Just now')
        : sec < 3600 ? Math.floor(sec / 60) + (zh ? 'm 前' : 'm ago')
        : Math.floor(sec / 3600) + (zh ? 'h 前' : 'h ago')
      const dt = new Date(asOf)
      const pad = n => String(n).padStart(2, '0')
      const full = `${pad(dt.getHours())}:${pad(dt.getMinutes())}`
      return { short, full }
    }

    function groupLabel(name, zh) {
      if (!zh) return name
      if (/^gemini models?$/i.test(name)) return 'Gemini 模型'
      if (/^claude (?:and|&) gpt(?: models)?$/i.test(name)) return 'Claude 与 GPT 模型'
      if (/^other models?$/i.test(name)) return '其他模型'
      if (/^model quota$/i.test(name)) return '模型额度'
      return name
    }

    function bucketLabel(b, zh) {
      if (b.window === '5h') return zh ? '5 小时限额' : '5-hour limit'
      if (b.window === 'weekly') return zh ? '每周限额' : 'Weekly limit'
      if (/^remaining quota$/i.test(b.label || '')) return zh ? '剩余额度' : 'Remaining quota'
      return b.label || (zh ? '当前额度' : 'Quota')
    }

    function render(force = false) {
      if (!qData || !qBtn || !qPop) return
      ensureMounted()
      const zh = qLang === 'zh'
      const txt = (cn, en) => zh ? cn : en
      const nowMs = Date.now()
      const sum = qData.summary || {}
      // Outer ring = weekly pool (or sole pool when no weekly split exists); inner lightning bolt = 5h burst pool.
      const singlePool = !sum.long && sum.short?.window === 'pool'
      const ringItem = singlePool ? sum.short : (sum.long || null)
      const boltItem = singlePool ? null : (sum.short || null)
      const ringFrac = ringItem ? ringItem.remaining : null
      const boltFrac = boltItem ? boltItem.remaining : null
      const binding = sum.binding
      const lvl = levelOf(binding)

      applyArcs(qSel('.q-mini'), ringFrac, boltFrac)
      qBtn.classList.toggle('is-warn', lvl === 'warn')
      qBtn.classList.toggle('is-hot', lvl === 'hot')
      const pctEl = qSel('#q-pct')
      const numEl = qSel('#q-num')
      if (pctEl) {
        if (binding != null) {
          if (numEl) numEl.textContent = pctNum(binding)
          else pctEl.textContent = pctText(binding)
          pctEl.hidden = false
        } else {
          if (numEl) numEl.textContent = ''
          else pctEl.textContent = ''
          pctEl.hidden = true
        }
      }

      const tipBits = [txt('知韫 · 模型余量', 'Zhiyun · Model quota')]
      if (qData.plan?.name) tipBits.push(qData.plan.name)
      if (sum.short) tipBits.push((sum.short.window === '5h' ? txt('5h ', '5h ') : groupLabel(sum.short.group, zh) + ' ') + pctText(sum.short.remaining))
      if (sum.long) tipBits.push((sum.long.window === 'weekly' ? txt('周 ', 'Wk ') : groupLabel(sum.long.group, zh) + ' ') + pctText(sum.long.remaining))
      qBtn.removeAttribute?.('title')
      qBtn.setAttribute('aria-label', tipBits.join(' · '))

      const stamp = qLang + '|' + Math.floor(nowMs / 30000) + '|' + JSON.stringify(qData)
      if (!force && qStamp === stamp) return
      qStamp = stamp

      const titleEl = qSel('#q-title')
      if (titleEl) titleEl.textContent = txt('模型余量', 'Model quota')
      const planEl = qSel('#q-plan')
      if (planEl) {
        planEl.hidden = !qData.plan?.name
        if (qData.plan?.name) {
          planEl.textContent = qData.plan.name
          planEl.title = qData.plan.name
        }
      }
      if (qRefresh) {
        const refreshTip = txt('刷新余量', 'Refresh quota')
        qRefresh.title = refreshTip
        qRefresh.setAttribute('aria-label', refreshTip)
      }
      if (qClose) qClose.setAttribute('aria-label', txt('关闭', 'Close'))

      const heroEl = qSel('#q-hero')
      const heroRows = qSel('.q-hero-rows')
      if (heroEl && heroRows) {
        const hasHero = sum.short != null || sum.long != null
        heroEl.hidden = !hasHero
        if (hasHero) {
          applyArcs(qSel('.q-hero-svg'), ringFrac, boltFrac)
          heroRows.replaceChildren()
          const addHeroLine = (item, dotColor, kind) => {
            if (!item) return
            const row = qAdd(heroRows, 'div', '', 'q-hero-row')
            const k = qAdd(row, 'span', '', 'q-hero-k')
            const col = arcColor(item.remaining, dotColor)
            if (kind === 'bolt') {
              const glyph = qAdd(k, 'span', '', 'q-glyph')
              glyph.style.setProperty('--dot', col)
              glyph.innerHTML = `<svg viewBox="6 5 12 14" width="10" height="10" aria-hidden="true"><path fill="currentColor" d="${BOLT_D}"/></svg>`
            } else {
              const glyph = qAdd(k, 'i', '', 'q-glyph q-glyph-ring')
              glyph.style.setProperty('--dot', col)
            }
            const name = item.window === '5h' ? txt('5 小时余量', '5-hour left')
              : item.window === 'weekly' ? txt('每周余量', 'Weekly left')
              : groupLabel(item.group || item.label, zh)
            k.append(document.createTextNode(name))
            const v = qAdd(row, 'span', '', 'q-hero-v')
            const rs = fmtReset(item.resetAt, zh, nowMs)
            if (rs.short) {
              const sm = qAdd(v, 'small', rs.short)
              if (rs.full) sm.title = txt('重置时间：', 'Resets at ') + rs.full
            }
            const bLvl = levelOf(item.remaining)
            addPct(v, 'b', item.remaining, bLvl === 'hot' ? 'is-hot' : bLvl === 'warn' ? 'is-warn' : '')
          }
          addHeroLine(boltItem, 'var(--ring-bot)', 'bolt')
          addHeroLine(ringItem, 'var(--ring-top)', 'ring')
        }
      }

      const groupsEl = qSel('#q-groups')
      if (groupsEl) {
        groupsEl.replaceChildren()
        const groupsList = qData.groups || []
        groupsEl.hidden = !groupsList.length
        for (const g of groupsList) {
          const card = qAdd(groupsEl, 'div', '', 'q-group')
          const ghead = qAdd(card, 'div', '', 'q-ghead')
          const gname = qAdd(ghead, 'span', groupLabel(g.name, zh), 'q-gname')
          const subText = g.models?.length ? g.models.join(' · ') : (g.description || '')
          if (subText) gname.title = subText
          for (const b of g.buckets || []) {
            const bEl = qAdd(card, 'div', '', 'q-bucket')
            const top = qAdd(bEl, 'div', '', 'q-btop')
            qAdd(top, 'span', bucketLabel(b, zh), 'q-blabel')
            const right = qAdd(top, 'span', '', 'q-bright')
            const rs = fmtReset(b.resetAt, zh, nowMs)
            if (rs.short) {
              const rEl = qAdd(right, 'span', rs.short, 'q-breset')
              if (rs.full) rEl.title = txt('重置时间：', 'Resets at ') + rs.full
            }
            const bLvl = levelOf(b.remaining)
            if (b.remaining != null && b.remaining <= 0) {
              qAdd(right, 'span', txt('已用尽', 'Exhausted'), 'q-btag')
            } else {
              addPct(right, 'span', b.remaining, 'q-bpct' + (bLvl === 'hot' ? ' is-hot' : bLvl === 'warn' ? ' is-warn' : ''))
            }
            const bar = qAdd(bEl, 'div', '', 'q-bar')
            const fill = qAdd(bar, 'i')
            const baseCol = b.window === 'weekly' ? 'var(--celadon)' : 'var(--accent)'
            fill.style.setProperty('--bar-color', arcColor(b.remaining, baseCol))
            fill.style.width = b.remaining != null ? Math.max(0, Math.min(100, b.remaining * 100)).toFixed(1) + '%' : '0%'
          }
        }
      }

      const extrasEl = qSel('#q-extras')
      if (extrasEl) {
        extrasEl.replaceChildren()
        let hasExtra = false
        const fmtN = n => Number(n).toLocaleString('en-US')
        if (qData.credits) {
          const c = qData.credits
          const showBalance = c.available != null && (c.available > 0 || c.overageEnabled === true || Boolean(qData.plan?.isWorkspace))
          if (showBalance) {
            hasExtra = true
            const row = qAdd(extrasEl, 'div', '', 'q-extra-row')
            const lbl = qAdd(row, 'span', txt('AI 点数', 'AI credits'))
            if (c.overageEnabled) qAdd(lbl, 'span', txt('超额启用', 'Overage on'), 'q-pill')
            qAdd(row, 'b', c.monthly ? `${fmtN(c.available)} / ${fmtN(c.monthly)}` : fmtN(c.available))
          } else if (c.overageEnabled != null) {
            hasExtra = true
            const row = qAdd(extrasEl, 'div', '', 'q-extra-row')
            qAdd(row, 'span', txt('AI 点数超额', 'AI credit overages'))
            qAdd(row, 'b', c.overageEnabled ? txt('已开启', 'Enabled') : txt('未开启', 'Off'))
          }
        }
        if (qData.bankedResets != null && qData.bankedResets > 0) {
          hasExtra = true
          const row = qAdd(extrasEl, 'div', '', 'q-extra-row')
          qAdd(row, 'span', txt('已存重置次数', 'Banked resets'))
          qAdd(row, 'b', zh ? qData.bankedResets + ' 次' : String(qData.bankedResets))
        }
        if (!(qData.groups?.length)) {
          hasExtra = true
          const note = qData.plan?.isWorkspace
            ? txt('当前为工作区/团队共享额度方案，无个人 5 小时或每周倒计时桶。', 'Workspace / Team shared quota plan — no personal 5h/weekly countdown buckets.')
            : txt('暂未获取到模型余量分段数据。', 'No per-window quota buckets reported yet.')
          qAdd(extrasEl, 'div', note, 'q-extra-note')
        }
        extrasEl.hidden = !hasExtra
      }

      const syncEl = qSel('#q-sync')
      const syncInfo = fmtSync(qData.asOf, zh, nowMs)
      if (syncEl) {
        syncEl.textContent = syncInfo.short
        syncEl.hidden = !syncInfo.short
        if (syncInfo.full) syncEl.title = txt('更新于 ', 'Updated at ') + syncInfo.full
      }
      if (qPop.matches?.(':popover-open')) qPosition()
    }

    function setLang(lang) {
      const next = lang === 'en' ? 'en' : 'zh'
      if (qLang === next) return
      qLang = next
      syncBrandLabels(taggedRow?.isConnected ? taggedRow : findSidebarRow())
      if (qData) render(false)
    }

    function updateQuota(data, lang, meta = {}) {
      if (meta?.refreshed) qRefresh?.classList.remove('is-spinning')
      if (lang) {
        qLang = lang === 'en' ? 'en' : 'zh'
        syncBrandLabels(taggedRow?.isConnected ? taggedRow : findSidebarRow())
      }
      if (!data) {
        if (!qData) return
        render(true)
        return
      }
      qData = data
      render(false)
    }

    function dispose() {
      qHide()
      qHost.remove()
      if (mountedRow) {
        mountedRow.removeAttribute?.('data-zhiyun-quota-row')
        mountedRow = null
      }
      if (taggedRow) {
        taggedRow.removeAttribute?.('data-zhiyun-sidebar-row')
        taggedRow = null
      }
      if (taggedTitleImg) {
        taggedTitleImg.removeAttribute?.('data-zhiyun-seal-icon')
        taggedTitleImg = null
      }
      tipObserver?.disconnect()
      tipObserver = null
      for (const el of hiddenTips) el.removeAttribute?.('data-zhiyun-hide-tip')
      hiddenTips.clear()
      for (const [el, attrs] of scrubbedAttrs) {
        for (const [attr, val] of attrs) el.setAttribute?.(attr, val)
      }
      scrubbedAttrs.clear()
      restoreBrandLabels()
      document.getElementById(styleId)?.remove()
      qData = null
      qStamp = ''
    }

    ensureHostStyle()
    tagBrandIcons()
    watchZhiyunTooltips()

    return {
      updateQuota,
      setLang,
      ensureMounted,
      dispose,
      get refreshSeq() { return refreshSeq }
    }
  }
  const quota = installQuota(initialLang)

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
  const editorSel = 'textarea,[contenteditable],[data-lexical-editor]'
  const interactiveSel = 'button,[role="button"],a,label'
  function parseAlpha(color) {
    if (!color || color === 'transparent' || color === 'none') return 0
    const slash = color.match(/\/\s*([0-9.]+)(%?)\s*\)$/)
    if (slash) {
      const v = parseFloat(slash[1])
      return slash[2] ? v / 100 : v
    }
    const comma = color.match(/^(?:rgba|hsla)\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)(%?)\s*\)$/i)
    if (comma) {
      const v = parseFloat(comma[1])
      return comma[2] ? v / 100 : v
    }
    return 1
  }
  function isVisibleNode(el) {
    if (!el || el === host || (el.nodeType != null && el.nodeType !== 1)) return false
    const rects = el.getClientRects?.()
    if (rects && !rects.length) return false
    const rect = el.getBoundingClientRect?.()
    if (rect && (rect.width === 0 || rect.height === 0)) return false
    return true
  }
  function isPaintedSurface(el, composer) {
    if (!el || el === composer || (el.nodeType != null && el.nodeType !== 1)) return false
    if (el.querySelector?.(editorSel)) return false
    if (typeof getComputedStyle !== 'function') return false
    let cs
    try { cs = getComputedStyle(el) } catch { return false }
    if (!cs) return false
    const hasBg = parseAlpha(cs.backgroundColor) > 0.02 || (cs.backgroundImage && cs.backgroundImage !== 'none')
    const hasBoxBorder =
      parseFloat(cs.borderTopWidth) > 0 && parseAlpha(cs.borderTopColor) > 0.02 &&
      parseFloat(cs.borderBottomWidth) > 0 && parseAlpha(cs.borderBottomColor) > 0.02 &&
      parseFloat(cs.borderLeftWidth) > 0 && parseAlpha(cs.borderLeftColor) > 0.02 &&
      parseFloat(cs.borderRightWidth) > 0 && parseAlpha(cs.borderRightColor) > 0.02
    if (!hasBg && !hasBoxBorder) return false
    const cRect = composer.getBoundingClientRect?.()
    const eRect = el.getBoundingClientRect?.()
    if (cRect?.width > 0 && eRect?.width > 0 && eRect.width >= cRect.width * 0.72) return false
    return true
  }
  function isBadHostContainer(composer) {
    for (let cur = host.parentElement; cur && cur !== composer; cur = cur.parentElement) {
      if (cur.matches?.(interactiveSel) || isPaintedSurface(cur, composer)) return true
    }
    return false
  }
  function isSpaceBetween(el) {
    if (!el || typeof getComputedStyle !== 'function') return false
    try {
      const cs = getComputedStyle(el)
      return !!cs && (cs.display === 'flex' || cs.display === 'inline-flex') && cs.justifyContent === 'space-between'
    } catch { return false }
  }
  function isRightAlignedGroup(el) {
    if (!el || typeof getComputedStyle !== 'function') return false
    try {
      const cs = getComputedStyle(el)
      if (cs && (parseFloat(cs.marginLeft) || 0) >= 16) return true
    } catch {}
    return isSpaceBetween(el.parentElement)
  }
  function syncHostSpacing() {
    const parent = host.parentElement
    if (isSpaceBetween(parent)) {
      host.style.marginLeft = 'auto'
      let gap = 0
      try { gap = parseFloat(getComputedStyle(parent).columnGap || getComputedStyle(parent).gap) || 0 } catch {}
      host.style.marginRight = gap > 0 ? '' : '4px'
    } else if (host.style) {
      if (host.style.marginLeft) host.style.marginLeft = ''
      if (host.style.marginRight) host.style.marginRight = ''
    }
  }
  function isCompactIconControl(el) {
    if (!isVisibleNode(el) || el.querySelector?.(editorSel)) return false
    const btns = el.matches?.('button,[role="button"]')
      ? [el]
      : [...(el.querySelectorAll?.('button,[role="button"]') || [])].filter(isVisibleNode)
    if (btns.length !== 1) return false
    const rect = el.getBoundingClientRect?.()
    if (rect?.width > 0 && rect?.height > 0) return rect.width <= 44 && rect.height <= 44
    return !(el.textContent || '').trim()
  }
  function prevVisibleSibling(el) {
    for (let cur = el?.previousElementSibling; cur; cur = cur.previousElementSibling) {
      if (isVisibleNode(cur)) return cur
    }
    return null
  }
  function findAnchor(composer) {
    let anchor = composer.querySelector('[data-testid="send-button"],[data-testid="stop-button"]')
    if (anchor && !isVisibleNode(anchor)) anchor = null
    if (!anchor) {
      const buttons = [...(composer.querySelectorAll?.('button') || [])].filter(isVisibleNode)
      anchor = buttons[buttons.length - 1] || null
    }
    if (!anchor) return null
    const ctrl = anchor.closest?.(interactiveSel)
    if (ctrl && ctrl !== composer && composer.contains?.(ctrl)) anchor = ctrl
    while (anchor.parentElement && anchor.parentElement !== composer) {
      const parent = anchor.parentElement
      if (parent.matches?.(interactiveSel) || isPaintedSurface(parent, composer)) {
        anchor = parent
        continue
      }
      if (!parent.querySelector?.(editorSel)) {
        const visibleSiblings = [...(parent.children || [])].filter(isVisibleNode)
        if (visibleSiblings.length <= 1 && !isRightAlignedGroup(parent)) {
          anchor = parent
          continue
        }
      }
      break
    }
    // Keep voice/stop action icons grouped on the right: place the ring to the left
    // of all adjacent compact icon-only buttons (e.g. mic + voice + stop while running).
    for (let steps = 0; steps < 4; steps++) {
      const prev = prevVisibleSibling(anchor)
      if (!prev || !isCompactIconControl(prev)) break
      const prevRect = prev.getBoundingClientRect?.()
      const anchorRect = anchor.getBoundingClientRect?.()
      if (prevRect && anchorRect && Number.isFinite(prevRect.right) && Number.isFinite(anchorRect.left) && anchorRect.left - prevRect.right > 40) break
      anchor = prev
    }
    return anchor
  }
  function update(id, view, lang) {
    if (lang) quota.setLang(lang)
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
    const anchor = findAnchor(composer)
    if (anchor) {
      if (anchor.parentElement !== host.parentElement || host.nextElementSibling !== anchor || isBadHostContainer(composer)) {
        anchor.before(host)
      }
      syncHostSpacing()
    } else if (!composer.contains(host)) {
      return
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
    const colors = ['#357a70','#4b7396','#ba8636','#7a6b9e','#b86144','#56968f','#8f7a58','#7d8d91']
    const parts = groups.length ? groups : [{ tokens:used }]
    // Calm: the ring mirrors the category bar. Under pressure: one warning arc.
    const pressed = ratio >= .8
    const arc = select('#arc')
    arc.setAttribute('stroke-dasharray', (pressed ? Math.min(100, ratio * 100) : 0) + ' 100')
    arc.setAttribute('opacity', pressed ? '1' : '0')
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
    state: () => { quota.ensureMounted(); return [session(), activity.page, quota.refreshSeq] },
    update,
    updateQuota: quota.updateQuota,
    setLang: quota.setLang,
    clear,
    dispose() { clear(); quota.dispose(); events.abort(); delete window.zhiyunMeter }
  }
  return true
}
