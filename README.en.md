<div align="center">

<img src="assets/logo.svg" alt="Zhiyun Logo" width="76" height="76" />

# Zhiyun · 知韫

**Song-aesthetic themes and live token & cost telemetry for Antigravity Desktop**

[简体中文](README.md) · **English** · [Wiki](https://github.com/gongzhiyun/zhiyun/wiki)

[![CI](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml/badge.svg)](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-1c6459?style=flat-square)
![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B-48647c?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-0-826938?style=flat-square)
[![License](https://img.shields.io/badge/License-MITNC--1.1-556d69?style=flat-square)](LICENSE)

</div>

---

**Zhiyun (知韫)** is a local-first, zero-dependency plugin for Antigravity Desktop. No API keys or external services required:

- **Titlebar Capsule & Song-Style Live HUD** shows a live waveform, elapsed time while generating (`s` / `m` / `h`), time to first token (TTFT), and cache hit rate. Click to see session totals, cache progress, a **24px sparkline** for TTFT or hit rate, **live subagent costs**, **context runway** with a `/compact` hint, and expandable calls grouped by turn.
- **Segmented Context Window Ring**: Sits beside the send button as a **category-colored segmented ring** when calm and shifts to a solid amber (80%) or vermilion (95%) warning arc under pressure; hover or click to inspect token breakdown, free capacity, and **estimated remaining turns**.
- **Song-Scroll Usage & Diagnostics Dashboard**: Combines xuan-paper card grain and Song serif section hierarchy with **balanced 4-column KPIs & yesterday deltas**, an **ink-wash Bézier trend ribbon (hourly / 7d / 30d + dashed gold mean line)**, a **3-column Cache Breakpoint Radar & Tool/MCP/File Hotspots panel**, **sticky table headers**, and a **Session → Subagent / Turn → Step** tree with **Parent + Subagent Family Bill Attribution**. Filter by cache breaks, tool errors, MCP calls, or file writes, with column-aligned `Input / Think / Output` in `k` / `M` units (intentionally omitting misleading total token sums).
- **Theme Studio** curates seven Song-aesthetic themes—three craft glazes/lacquers, three Song paintings, and a **living dynamic handscroll (*Qingming · Bian River scroll*)**—spanning Ru Glaze, Lattice, Ink Mist, Tenmoku, Kintsugi, Dusk, and *Along the River During the Qingming Festival*. Every preset theme ships with a feather-light pure-CSS/SVG **living Song atmospheric layer** (cicada-wing celadon crackle shimmer, sunlit dust motes, drifting Ma-Xia cloud mist & birds, Yohen crystalline starlight halos, drifting *nashiji* gold dust, twilight pond ripples, and the seamless looping Bian River scroll with barges and collector seal—fully honoring `prefers-reduced-motion` and composing cleanly with Oriental Liuli Liquid Glass). Preview traditional mineral pigment triads in **Home** and **Chat**, adjust opacity, or choose a custom local image. The Live HUD follows the theme, with Remote SSH sync and one-click restore. The four presets **Sans, Song, Kai, and Fangsong** include live calligraphic specimens while keeping code blocks, editors, and terminals monospaced.

---

## Preview

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/dashboard-jade.webp" alt="Zhiyun Dashboard · Celadon Light (7-Day Ink-Wash Trend, Mean Line & Family Tree)" />
      <br />
      <sub><b>Song-Scroll Dashboard (7-Day Ink-Wash Trend, Mean Line + Family Tree) · Celadon (Light)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/dashboard-ink.webp" alt="Zhiyun Dashboard · Pine Ink Dark (Yesterday Deltas & Diagnostics)" />
      <br />
      <sub><b>Song-Scroll Dashboard (Yesterday Deltas + 3-Column Diagnostics &amp; Breakpoint Radar) · Pine ink (Dark)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/live-hud.webp" alt="Zhiyun Titlebar Capsule and Song-Style Live HUD" />
      <br />
      <sub><b>Titlebar Live HUD</b>: Theme-tied ink-paper popover, h/m/s timer, sparkline, subagent strip &amp; turn-grouped calls</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/theme-studio.webp" alt="Zhiyun Theme Studio Modal" />
      <br />
      <sub><b>Theme Studio</b>: Interactive Home &amp; Chat veil preview, custom wallpapers, opacity control, and Song typography</sub>
    </td>
  </tr>
</table>

### Seven Song-aesthetic themes (three craft glazes & lacquers, three Song paintings, and a living handscroll)

<table>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/ruyao.webp" alt="Ru Glaze · Celadon crackle" />
      <br />
      <b>Ru Glaze · Celadon crackle</b> (Light)<br />
      <sub>Celadon porcelain <code>#eef3f0</code> · <code>#2e6059</code> · <code>#825e2c</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/sunbeam.webp" alt="Lattice · Sunlit bamboo" />
      <br />
      <b>Lattice · Sunlit bamboo</b> (Light)<br />
      <sub>Warm Xuan paper <code>#f6f3eb</code> · <code>#8f4a30</code> · <code>#865c26</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/inkwash.webp" alt="Ink Mist · Lone skiff" />
      <br />
      <b>Ink Mist · Lone skiff</b> (Light)<br />
      <sub>Cotton-silk mist <code>#f3f5f7</code> · <code>#395672</code> · <code>#8c5042</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/tenmoku.webp" alt="Tenmoku · Hare's-fur glaze" />
      <br />
      <b>Tenmoku · Hare's-fur glaze</b> (Dark)<br />
      <sub>Yohen black glaze <code>#171b1e</code> · <code>#86bcc2</code> · <code>#cfa972</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/kintsugi.webp" alt="Kintsugi · Gilded seams" />
      <br />
      <b>Kintsugi · Gilded seams</b> (Dark)<br />
      <sub>Urushi lacquer &amp; gold <code>#1b1917</code> · <code>#d4ad6a</code> · <code>#e2c388</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/dusk.webp" alt="Dusk · Evening lotus" />
      <br />
      <b>Dusk · Evening lotus</b> (Dark)<br />
      <sub>Twilight silk lotus <code>#1e1b26</code> · <code>#d8a6ae</code> · <code>#ddb98a</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <img src="assets/qingming.webp" alt="Qingming · Bian River scroll (Dynamic)" />
      <br />
      <b>Qingming · Bian River scroll</b> (Light · Living Scroll)<br />
      <sub>Antique silk &amp; willow-ochre <code>#f4efe2</code> · <code>#355f4e</code> · <code>#845822</code> · seal <code>#963125</code></sub>
    </td>
  </tr>
</table>

---

## Quick Start

### Requirements
- **Antigravity Desktop** `2.34+` (verified on macOS `2.40.0` and Windows)
- **Node.js** `22.5+` (uses built-in `node:sqlite` and `WebSocket`; zero `npm install` needed)

### Option 1: Let Antigravity Install It (Recommended)

Open a new conversation in Antigravity and paste this prompt—the agent will install the plugin (and optionally create the macOS launcher) for you:

```text
Install the Zhiyun plugin for me:
1. Clone https://github.com/gongzhiyun/zhiyun.git into ~/.gemini/config/plugins/agy-tools (with plugin.json at the top level).
2. Verify Node.js is 22.5+ and run `node --test usage.test.mjs`.
3. If I'm on macOS, run `node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher --en` to create `~/Applications/Antigravity (Zhiyun).app` (copies real app icons, ad-hoc signs, refreshes LaunchServices cache, and gracefully relaunches if running without debug flags).
```

Once installed:
1. Open **Customizations → Plugins** in the left sidebar to confirm **Zhiyun** is enabled (if the MCP server hasn't connected yet, refresh `agy-tools_zhiyun` in MCP settings or restart Antigravity).
2. **To enable main-window features** (titlebar capsule, context ring, wallpapers, typography): on macOS, click **Restart & Enable** inside the Zhiyun panel or open `~/Applications/Antigravity (Zhiyun).app`; on Windows, launch Antigravity with `--remote-debugging-address=127.0.0.1 --remote-debugging-port=0` in its shortcut target.

### Option 2: Manual Terminal Install

Clone the repository into Antigravity's global plugins directory so `plugin.json` sits at the top level:

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

To enable the macOS live titlebar, context ring, main-window wallpapers, and typography, install the macOS launcher (recommended):

```sh
node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher --en
```

Or quit Antigravity completely (`⌘Q`) and launch with:

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> - The debugging port binds strictly to `127.0.0.1` and closes when Antigravity exits.
> - Launching Antigravity normally still gives you the full Zhiyun sidebar dashboard and native theme colors; the live titlebar strip, context ring, main-window wallpapers, and typography require the launch flag above.
> - You can enable, disable, or inspect the plugin anytime under **Customizations → Plugins**.

### Updating & Uninstalling

- **Update**: Run `git pull` inside `~/.gemini/config/plugins/agy-tools` (or simply ask Antigravity to update the Zhiyun plugin), then refresh `agy-tools_zhiyun` in MCP settings or restart Antigravity.
- **Uninstall**: Click **Restore original** inside **App theme** first if you want your pre-plugin Antigravity colors back, then uninstall it under **Customizations → Plugins** or remove `~/.gemini/config/plugins/agy-tools`.

---

## Feature Guide

### Titlebar Capsule & Song-Style Live HUD
The titlebar updates every second. In all six themes, the waveform uses the accent color and the popover matches the composer background. The titlebar shows elapsed time during generation, TTFT, and cache hit rate. Narrow windows show only the waveform. Click to expand the HUD.
- **Session Hero & Sparkline**: Song serif title, model pill, quiet-unit session `Input / Think / Output` totals, cache hit bar, reference cost, and a **24px Sparkline** tracing the last 14 steps with one-click `TTFT / Hit` toggle and average readout.
- **Live Subagent Family Strip & Context Pace**: Automatically displays a `.hero-family` strip whenever the active chat spawns subagents or swarms (pulsing activity indicator, active roles, incremental subagent cost, and combined family total), plus a context pressure banner (`Context XX% · ~N turns · Try /compact`) when utilization and remaining headroom tighten.
- **Turn-Grouped Activity Stream**: Groups calls under subtle turn headers linked by a thin vertical thread—click any step to reveal a single-row micro-detail (TTFT, duration, throughput, uncached input, and tool/MCP summary), with ink-wash paging skeletons, cinnabar seal footer, and `Esc` / click-outside dismissal.

### Context Window Ring
Appears next to the composer send button in active chats as a **category-colored segmented ring** when calm, shifting to a single amber arc at 80% and vermilion at 95%. Hover to peek or click to pin a detailed breakdown across messages, system tools, MCP tools, skills, system prompt, rules, plugins, subagents, other overhead, free capacity, and **estimated remaining turns** (automatically resetting growth baselines after `/compact` and gating compact hints by actual utilization).

### Song-Scroll Usage & Diagnostics Dashboard
Open **Zhiyun** from the Plugins sidebar (refreshes every 2 seconds while visible):
- **Xuan-Paper Overview Folio & Balanced KPI Rails**: Top-mounted filter bar above one seamless hairline folio overlaid with faint paper grain, Song serif section headings, and ink-wash loading skeletons, combining 4 baseline-aligned KPI columns (`Input / Think / Output` split rail, Cache Hit Rate with yesterday delta & one-click `N breaks` pill, Reference Cost with yesterday delta & Main-vs-Subagent cost rail, and Tool Calls with Built-in / MCP / Error 3-segment rail), the Trend Ribbon, and the Diagnostics panel.
- **Ink-Wash Full-Width Trend Ribbon**: Inline SVG Song-scroll chart (hourly for Today collapsed by default; daily auto-expanded for 7d / 30d) featuring rounded gold cost bars, a smooth monotone cubic Bézier cache hit-rate curve with an **SVG ink-wash bleed (`#trInk`)**, a **dashed gold mean reference line**, non-overlapping baseline gold diamond breakpoint markers, and interactive hover/focus readouts.
- **Cache Breakpoint Radar & 3-Column Diagnostics**: Detects sudden cache hit-rate drops and large cold starts on full session timelines before filters apply, classifying each break as **TTL Expiry**, **Compaction (`/compact`)**, **Model Switch**, **Prefix Change**, or **Cold Start**. Summarizes tool error hotspots, MCP service volume, and scrubbed hot files in a collapsible 3-column hairline drawer with aligned baselines and one-click drill-down.
- **Sticky Headers & Parent + Subagent Family Tree**: Column headers stay pinned beneath the toolbar while scrolling long histories, with quiet `$` prefixes and compact 2-decimal formatting at `$10+`. Reads `parent_conversation_id` (with cycle guards and multi-level ancestor rollups) to fold child subagents under their parent session for unified family sorting and pagination; root sessions display a clickable `N subagents` badge and a collapsible `Subagents` rollup row alongside centered L1–L4 vertical guide lines, while empty states mirror the HUD's cinnabar seal and verse.
- **Filter, Sort, Step Drawer & Independent Skin**: Scope to Today, 7 days, or 30 days; filter by conversation, model, scope (All / Cache Breaks / Tool Errors / MCP Only / File Writes), and sort (Newest / Oldest / Costliest / Slowest) via theme-aware custom dropdowns. Expand any step for its breadcrumb, cache-break banner, pricing provenance, TTFT, throughput, and tool/MCP/file activity. Switch panel skin or Simplified Chinese / English independently in the top toolbar.

### App Theme Studio & Self-Healing Attachment
Click **App theme** in the top-right toolbar:
1. Pick a light or dark theme and switch the preview between **Home** and **Chat**. The scene sits on the right and fades behind the text in Chat.
2. Select **Theme** to use the matching painting, **Solid** for a plain background, or **Custom** for a local JPG, PNG, or WebP. Applying a custom image saves a copy as `wallpaper.webp` in the plugin data directory and leaves the original untouched. Drag the slider to adjust opacity. Typography changes apply to the main window, dashboard, and Live HUD.
3. Click **Apply to Antigravity** to apply both native palette seeds and main-window wallpaper CSS, or **Restore original** to revert cleanly.
4. The status badge displays live desktop connection state (**HUD synced / Connecting / Panel only**) with a hover tooltip showing the active CDP port, attached window count, and self-heal / reconnect counts; Zhiyun automatically recovers if Antigravity redraws or switches debugging ports.

---

## Metrics, Pricing & Privacy

- **Token Accounting**: Always presented as `Input / Think / Output` without summing a total token figure. `Input` combines uncached input and cache reads; when thinking tokens are reported separately, `Output` counts response tokens only (`—` when thinking isn't split in the log). **Cache hit rate** is `cacheRead / totalInput`, summed before dividing across multiple calls.
- **Local-Only Privacy**: **Zero external network requests**:
  - Reads `~/.gemini/antigravity/conversation_summaries.db` (read-only, stat-cached) for chat titles, subagent roles, and `parent_conversation_id` links.
  - Reads `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl` (falling back to `transcript.jsonl`, with time-window pruning and bounded LRU caching), and merges settled costs from `~/.gemini/antigravity/pricing_ledger_v1.json` when present and token counts match exactly.
  - Only aggregated numbers and scrubbed basenames cross the MCP UI boundary, diagnostics insights, subagent rollups, and `--diagnose` output—**no prompts, assistant prose, command arguments, absolute paths, or credentials**.
  - Theme updates write `~/.gemini/config/config.json` atomically (`0o600`) with concurrent-edit detection and automatic rollback on failure.
- **Reference Costs**: Prefers local ledger figures; otherwise estimates from standard published API rates (prefixed with `~`). `-tiered` variants map to their base model rate, and model-less `CHECKPOINT` compaction steps inherit the preceding call's model in the same session. Always verify actual billing with your provider.

Built-in rates sourced from [Google Gemini](https://aistudio.google.com/docs/pricing) and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) published API pricing (verified 2026-12-19, USD per million tokens):

| Model | Uncached Input | Cache Read | Output |
| --- | ---: | ---: | ---: |
| Gemini 4 Neon | 3 | 0.15 | 15 |
| Gemini 4 Hydrogen, Gemini Helium | 1.5 | 0.075 | 7.5 |
| Gemini 4 Carbon, Argon | 4 | 0.20 | 20 |
| Gemini 3.8 / 3.7 / 3.6 Flash | 0.75 | 0.075 | 3.75 |
| Gemini 3.1 Pro | 2 | 0.20 | 12 |
| Claude Opus 5.5 | 4 | 0.20 | 20 |
| Claude Sonnet 5.5 | 2 | 0.10 | 10 |

---

## Upgrading & Troubleshooting

- **Titlebar, ring, wallpapers, or typography disappeared after an Antigravity auto-update?**  
  An in-place app restart may drop the `--remote-debugging-port=0` launch flag. Quit completely (`⌘Q`) and relaunch using the command in Quick Start. For ordinary UI redraws or debugging-port changes, Zhiyun self-heals and reattaches automatically within seconds.
- **How do I diagnose local log, Hub, or desktop CDP connection status?**  
  Run the built-in read-only, privacy-scrubbed diagnostic command:
  ```sh
  node ~/.gemini/config/plugins/agy-tools/server.mjs --diagnose
  ```
  Or hover over the connection badge inside **App theme** to inspect active CDP port, attached windows, and self-heal counters.
- **How do I enable all features (including titlebar telemetry & capacity ring) in Antigravity Remote SSH windows?**  
  1. With Zhiyun installed locally and Antigravity launched with `--remote-debugging-port=0`, **Song-style CSS, wallpapers, and typography** sync automatically to SSH windows.
  2. To also display the **titlebar live telemetry strip and composer capacity ring** in SSH windows (with Zhiyun installed on both local and remote hosts), enable the opt-in loopback telemetry bridge (off by default, `127.0.0.1`-only, protected by a 256-bit Bearer token):
     - On the **remote host**: `node ~/.gemini/config/plugins/agy-tools/server.mjs --bridge-init`
     - On your **local machine**: run the printed `--bridge-add <port> <token>` command and add `LocalForward 127.0.0.1:19372 127.0.0.1:19372` under that host in `~/.ssh/config` (or run `ssh -fNT -L 127.0.0.1:19372:127.0.0.1:19372 <host>`). Live reload applies within seconds without restarting; run `--bridge-off` to disable anytime.
- **A newly released model shows as `Unpriced`?**  
  Add its rate to `rates` in [usage.mjs](usage.mjs), or open a [Model Pricing issue](https://github.com/gongzhiyun/zhiyun/issues/new?template=model_pricing.yml).
- **Main-window styles look off after a major Antigravity UI overhaul?**  
  Click **App theme → Restore original** to revert immediately. Even if DOM changes disable main-window injection, the sidebar dashboard continues working normally.

---

## Architecture & Development

Pure ESM, zero external dependencies, split strictly by responsibility:

| File | Responsibility |
| --- | --- |
| `server.mjs` | MCP JSON-RPC server (with breakpoint/family insights), `--diagnose` checks, atomic theme config read/write, main-window CSS generation & optional Remote SSH loopback telemetry bridge |
| `usage.mjs` | Local JSONL/ledger/SQLite parsing, Cache Breakpoint Radar & hotspots, trend/yesterday deltas, sparkline & context pace estimation, Parent+Subagent family billing, multi-tier tree pagination & bounded LRU/cooldown caches |
| `dashboard.html` | Single-file Song-scroll usage dashboard (xuan-paper grain, balanced KPI rails, ink-wash trend & mean line, 3-column diagnostics, sticky-header family tree, custom themed dropdowns & 6-theme Studio; strict-CSP safe) |
| `widgets.mjs` | Compact titlebar capsule, theme-tied ink-paper live HUD popover (with Sparkline, Subagent family strip, turn grouping & context pace banner) & segmented context window ring (zero Node deps) |
| `desktop.mjs` | Localhost CDP hot discovery (local & SSH-forwarded windows), serialized convergence state machine, deferred window promotion, isolated-world injection & DOM self-healing bridge |
| `usage.test.mjs` | 44-case `node:test` suite covering pricing, thinking splits, cache breaks, trend/deltas, family attribution, macOS launcher bundling, desktop self-healing, config rollback, multi-dark themes & typography sync invariants |

Run checks and tests locally:

```sh
node --check server.mjs updater.mjs usage.mjs widgets.mjs desktop.mjs scripts/version.mjs usage.test.mjs
node --test usage.test.mjs
```

See the [GitHub Wiki](https://github.com/gongzhiyun/zhiyun/wiki) (macOS launcher builder, theme veil specs, pricing methodology & troubleshooting), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), and [SECURITY.md](SECURITY.md).

---

## Acknowledgments & License

- Inspired by [ccusage](https://ccusage.com/guide/session-reports) (session reporting), [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking) (cost provenance), and [Antigravity Usage Monitor](https://github.com/yuhuan-dev/antigravity-usage-monitor) (context capacity ring). None of these are runtime dependencies.
- Docs: [Antigravity Plugins](https://antigravity.google/docs/plugins/) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)
- License: [MITNC-1.1 (MIT + No Capture License)](LICENSE) (Source-Available, Not OSI Open Source)

<details>
<summary>Visual direction &amp; sources for the seven Song-aesthetic wallpapers</summary>

Three craft themes (Ru Glaze, Tenmoku, Kintsugi) use straight-on museum macro materiality, three scenic themes (Lattice, Ink Mist, Dusk) use handmade xuan-paper shadow play and Southern Song silk album painting, and the seventh theme (*Qingming · Bian River scroll*) adapts an unbroken public-domain Rainbow Bridge & Bian River section of Northern Song master Zhang Zeduan's *Along the River During the Qingming Festival*. Static themes ship as 1664 × 936 WebP files, while the living handscroll ships as a seamlessly tileable 2808 × 936 (exact 3:1) WebP panorama.

**[Ru Glaze · Celadon crackle](assets/ruyao.webp)**

Minimalist museum macro of a Northern Song Ru-ware celadon lotus-petal bowl emerging from uninterrupted misty sky-celadon gallery light on the left. Its sculpted scalloped rim and luminous milky-jade interior reveal sub-surface cicada-wing ice-crackle and a single gossamer champagne-gold jinsi filament.

**[Lattice · Sunlit bamboo](assets/sunbeam.webp)**

Architectural still-life on warm handmade mulberry xuan paper. Late-afternoon honey sunlight streams diagonally through a Song Dynasty bubujin timber lattice window on the right, casting soft-penumbra golden light pools layered with calligraphic translucent bamboo shadows.

**[Ink Mist · Lone skiff](assets/inkwash.webp)**

Southern Song Ma-Xia one-corner ink-wash landscape on cool silver-mist silk. Translucent slate-indigo peaks dissolve into rolling mountain mist beside a mist-veiled crag and windswept pine, while a solitary sage in a pale-ochre covered skiff drifts across expansive open water on the left.

**[Tenmoku · Hare's-fur glaze](assets/tenmoku.webp)**

Museum macro inspired by National Treasure Yohen Tenmoku ("universe in a tea bowl"). Mirror-smooth iron-black ceramic glaze on the left sweeps into a luminous sub-surface galaxy of peacock-celadon, kiln sapphire, and spun antique gold-bronze stardust on the right.

**[Kintsugi · Gilded seams](assets/kintsugi.webp)**

Museum macro of hand-rubbed satin-gloss black urushi lacquer. An unbroken warm obsidian left plane balances a calligraphic S-curved antique matte 24k gold-dust seam on the right, splitting into spider-silk hairline tributaries accompanied by a whisper-faint nashiji gold-dust halo.

**[Dusk · Evening lotus](assets/dusk.webp)**

Southern Song boneless mogu lotus study on deep twilight plum-indigo aged silk. A luminous alabaster-blush half-open lotus and poised bud rise above mist-softened malachite-teal leaves traced with hairline antique-gold veins, grounded by two quiet rose-gold twilight ripples.

**[Qingming · Bian River scroll (Living Scroll)](assets/qingming.webp)**

Adapted from an unbroken Rainbow Bridge and Bian River cargo-fleet segment of Northern Song painter Zhang Zeduan's *Along the River During the Qingming Festival* (Palace Museum, Beijing; public-domain source: [Wikimedia Commons — Alongtheriver QingMing.jpg](https://commons.wikimedia.org/wiki/File:Alongtheriver_QingMing.jpg)). Restored to luminous `#f4efe2` antique raw silk with organic Song cloud-mist upper feathering and a seamless 2808 × 936 (3:1) wraparound mist bridge, layered with parallax morning mist, drifting wooden river barges, golden water glints, and calligraphic spring swallows (fully honoring `prefers-reduced-motion`).

</details>
