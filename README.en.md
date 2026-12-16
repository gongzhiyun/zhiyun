<div align="center">

<img src="assets/logo.svg" alt="Zhiyun Logo" width="76" height="76" />

# Zhiyun · 知韫

**Song-aesthetic themes, live token & cost telemetry, and Simplified Chinese localization for Antigravity Desktop**

[简体中文](README.md) · **English** · [Wiki](https://github.com/gongzhiyun/zhiyun/wiki)

[![CI](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml/badge.svg)](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-1c6459?style=flat-square)
![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B-48647c?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-0-826938?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-556d69?style=flat-square)

</div>

---

**Zhiyun (知韫)** is a local-first, zero-dependency plugin for Antigravity Desktop. No API keys or external services required:

- **Vibrant Titlebar Capsule & Live HUD**: Styled with an independent multi-tone obsidian-aurora palette; the titlebar pill distills live telemetry into a 5-color waveform, active elapsed timer (shown only while running), TTFT, and cache hit rate, opening a compact live HUD popover with session rollups, shimmer hit bar, **24px Aurora Sparkline (`TTFT / Hit` toggle)**, **live Subagent Family cost strip (with running pulse)**, **context remaining-turns pace banner (`/compact` nudge)**, and expandable step micro-details.
- **Context Window Ring**: Sits beside the send button with 80% amber and 95% red warnings; hover or click to inspect token usage across messages, tools, MCP, skills, rules, subagents, free capacity, and **estimated remaining turns**.
- **Song-Scroll Usage & Diagnostics Dashboard**: Unifies **balanced 4-column KPIs with yesterday deltas**, a **full-width smooth Bézier trend ribbon (hourly / 7d / 30d)**, a **3-column Cache Breakpoint Radar & Tool/MCP/File Hotspots panel**, and a **Session → Subagent / Turn → Step** tree with **Parent + Subagent Family Bill Attribution**. Filter by cache breaks, tool errors, MCP calls, or file writes, with column-aligned `Input / Think / Output` in `k` / `M` units (intentionally omitting misleading total token sums).
- **Song-Aesthetic Theme Studio & Self-Healing Attachment**: Five curated palettes and bespoke 16:9 architectural wallpapers (**Apricot**, **Celadon**, **Autumn**, **Snow**, **Pine ink**) with an interactive **Home / Chat** preview, custom local wallpaper support, adjustable veil opacity, self-healing desktop connection diagnostics, Remote SSH window sync, and one-click restore.
- **Native Simplified Chinese Localization**: Localizes 3,250+ Antigravity UI strings on the fly in an isolated world while strictly skipping messages, code blocks, editors, and terminal output—switchable back to pure English (`Zhiyun` branding) anytime.

---

## Preview

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/dashboard-jade.webp" alt="Zhiyun Dashboard · Celadon Light (7-Day Trend & Family Tree)" />
      <br />
      <sub><b>Song-Scroll Dashboard (7-Day Smooth Trend + Family Billing Tree) · Celadon (Light)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/dashboard-ink.webp" alt="Zhiyun Dashboard · Pine Ink Dark (Yesterday Deltas & Diagnostics)" />
      <br />
      <sub><b>Song-Scroll Dashboard (Yesterday Deltas + 3-Column Diagnostics &amp; Breakpoint Radar) · Pine ink (Dark)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/live-hud.webp" alt="Zhiyun Live Titlebar Capsule and Vibrant HUD" />
      <br />
      <sub><b>Vibrant Titlebar Live HUD</b>: Independent obsidian-aurora glass, Aurora Sparkline, live Subagent strip &amp; context pace</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/theme-studio.webp" alt="Antigravity Theme Studio Modal" />
      <br />
      <sub><b>Theme Studio</b>: Interactive Home &amp; Chat veil preview, custom wallpapers, and opacity control</sub>
    </td>
  </tr>
</table>

### Three Song-Aesthetic Themes

<table>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/jade.webp" alt="Celadon · Morning mist" />
      <br />
      <b>Celadon · Morning mist</b> (Light)<br />
      <sub>Ru-ware celadon <code>#f0f4f2</code> · <code>#1c6459</code> · <code>#826938</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/amber.webp" alt="Autumn · Golden haze" />
      <br />
      <b>Autumn · Golden haze</b> (Light)<br />
      <sub>Sunlit parchment <code>#f8f3ea</code> · <code>#945618</code> · <code>#bd8028</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/ink.webp" alt="Pine ink · Moonlit lake" />
      <br />
      <b>Pine ink · Moonlit lake</b> (Dark)<br />
      <sub>Prussian indigo <code>#101b24</code> · <code>#8bd0cf</code> · <code>#ebb566</code></sub>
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
Install the open-source Zhiyun plugin for me:
1. Clone https://github.com/gongzhiyun/zhiyun.git into ~/.gemini/config/plugins/agy-tools (with plugin.json at the top level).
2. Verify Node.js is 22.5+ and run `node --test usage.test.mjs`.
3. If I'm on macOS, run `node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher --en` to create `~/Applications/Antigravity (Zhiyun).app` (copies real app icons, ad-hoc signs, refreshes LaunchServices cache, and gracefully relaunches if running without debug flags).
```

Once installed:
1. Open **Customizations → Plugins** in the left sidebar to confirm **Zhiyun** is enabled (if the MCP server hasn't connected yet, refresh `agy-tools_zhiyun` in MCP settings or restart Antigravity).
2. **To enable main-window features** (titlebar capsule, context ring, wallpapers, Chinese UI): on macOS, click **Restart & Enable** inside the Zhiyun panel or open `~/Applications/Antigravity (Zhiyun).app`; on Windows, launch Antigravity with `--remote-debugging-address=127.0.0.1 --remote-debugging-port=0` in its shortcut target.

### Option 2: Manual Terminal Install

Clone the repository into Antigravity's global plugins directory so `plugin.json` sits at the top level:

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

To enable the macOS live titlebar, context ring, main-window wallpapers, and Chinese UI, install the macOS launcher (recommended):

```sh
node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher --en
```

Or quit Antigravity completely (`⌘Q`) and launch with:

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> - The debugging port binds strictly to `127.0.0.1` and closes when Antigravity exits.
> - Launching Antigravity normally still gives you the full Zhiyun sidebar dashboard and native theme colors; the live titlebar strip, context ring, main-window wallpapers, and UI localization require the launch flag above.
> - You can enable, disable, or inspect the plugin anytime under **Customizations → Plugins**.

### Updating & Uninstalling

- **Update**: Run `git pull` inside `~/.gemini/config/plugins/agy-tools` (or simply ask Antigravity to update the Zhiyun plugin), then refresh `agy-tools_zhiyun` in MCP settings or restart Antigravity.
- **Uninstall**: Click **Restore original** inside **App theme** first if you want your pre-plugin Antigravity colors back, then uninstall it under **Customizations → Plugins** or remove `~/.gemini/config/plugins/agy-tools`.

---

## Feature Guide

### Vibrant Titlebar Capsule & Live HUD
Polls the active conversation every second using an **independent multi-tone obsidian-aurora palette**. The compact titlebar capsule surfaces only the essentials: a 5-color animated waveform, an active elapsed timer (`Running Xs`, shown only while generating), latest TTFT, and cache hit rate (gracefully collapsing metrics on ultra-narrow windows). Clicking the capsule opens a lightweight live HUD popover:
- **Session Hero & Aurora Sparkline**: Animated prism top border, model pill, color-coded session `Input / Think / Output` totals, shimmer hit-rate bar, reference cost, and a **24px Aurora Sparkline** tracing the last 14 steps with one-click `TTFT / Hit` toggle and average readout.
- **Live Subagent Family Strip & Context Pace**: Automatically displays a `.hero-family` strip whenever the active chat spawns subagents or swarms (pulsing green running indicator, active roles, incremental subagent cost, and combined family total), plus a context pressure banner (`Context XX% · ~N turns · Try /compact`) when remaining headroom tightens.
- **Compact Activity Stream**: Tagged by turn and step—click any step to reveal a single-row colorful micro-detail (TTFT, duration, throughput, uncached input, and tool/MCP summary), with pagination and `Esc` / click-outside dismissal.

### Context Window Ring
Appears next to the composer send button in active chats, shifting to amber at 80% and red at 95%. Hover to peek or click to pin a detailed breakdown across messages, system tools, MCP tools, skills, system prompt, rules, plugins, subagents, other overhead, free capacity, and **estimated remaining turns** (computed from recent per-turn growth while ignoring `/compact` drops).

### Song-Scroll Usage & Diagnostics Dashboard
Open **Zhiyun** from the Plugins sidebar (refreshes every 2 seconds while visible):
- **Unified Song-Scroll Overview Folio & Balanced KPI Rails**: Top-mounted filter bar above one seamless hairline folio combining 4 baseline-aligned KPI columns (`Input / Think / Output` split rail, Cache Hit Rate with yesterday delta & one-click `N breaks` pill, Reference Cost with yesterday delta & Main-vs-Subagent cost rail, and Tool Calls with Built-in / MCP / Error 3-segment rail), the Trend Ribbon, and the Diagnostics panel.
- **Full-Width Smooth Trend Ribbon**: Inline SVG Song-scroll chart (hourly for Today collapsed by default; daily auto-expanded for 7d / 30d) featuring rounded gold cost bars, a smooth monotone cubic Bézier cache hit-rate curve, non-overlapping baseline gold diamond breakpoint markers, and interactive hover/focus readouts.
- **Cache Breakpoint Radar & 3-Column Diagnostics**: Detects sudden cache hit-rate drops and large cold starts on full session timelines before filters apply, classifying each break as **TTL Expiry**, **Compaction (`/compact`)**, **Model Switch**, **Prefix Change**, or **Cold Start**. Summarizes tool error hotspots, MCP service volume, and scrubbed hot files in a collapsible 3-column hairline drawer with one-click drill-down.
- **Parent + Subagent Family Bill Attribution**: Reads `parent_conversation_id` (with cycle guards and multi-level ancestor rollups) to fold child subagents under their parent session for unified family sorting and pagination. Root sessions display a clickable `N subagents` badge and a collapsible `Subagents` rollup row (with cost share % and role breakdown) alongside centered L1–L4 vertical guide lines; the Session dropdown groups children cleanly under their parent so you can focus an entire family or isolate one subagent.
- **Filter, Sort, Step Drawer & Independent Skin**: Scope to Today, 7 days, or 30 days; filter by conversation, model, scope (All / Cache Breaks / Tool Errors / MCP Only / File Writes), and sort (Newest / Oldest / Costliest / Slowest) via theme-aware custom dropdowns. Expand any step for its breadcrumb, cache-break banner, pricing provenance, TTFT, throughput, and tool/MCP/file activity. Switch panel skin or Simplified Chinese / English independently in the top toolbar.

### App Theme Studio & Self-Healing Attachment
Click **App theme** in the top-right toolbar:
1. Pick **Apricot · Spring drizzle**, **Celadon · Morning mist**, **Autumn · Golden haze**, **Snow · Snowy bridge**, or **Pine ink · Moonlit lake**, and switch the live miniature window between **Home** and **Chat** views.
2. Choose **Theme** wallpaper, **Solid**, or upload a **Custom** local JPG/PNG/WebP image (copied to `wallpaper.webp` in the plugin data directory; your original file is untouched) and tune opacity live.
3. Click **Apply to Antigravity** to apply both native palette seeds and main-window wallpaper CSS, or **Restore original** to revert cleanly.
4. The header badge displays live desktop connection state (**Connected / Connecting / Disconnected**) with a hover tooltip showing the active CDP port, attached window count, and self-heal / reconnect counts; Zhiyun automatically recovers if Antigravity redraws or switches debugging ports.

### Simplified Chinese Desktop Localization
Runs locally via [zh-cn.mjs](zh-cn.mjs) inside an isolated browser world with 3,250+ localized strings, translating navigation, chat actions, thinking durations, settings, plugins, and automations while protecting user messages, markdown content, code blocks, editors, and terminals. Switching to **English** restores every touched DOM node cleanly and switches all branding and metadata to pure English (`Zhiyun`).

---

## Metrics, Pricing & Privacy

- **Token Accounting**: Always presented as `Input / Think / Output` without summing a total token figure. `Input` combines uncached input and cache reads; when thinking tokens are reported separately, `Output` counts response tokens only (`—` when thinking isn't split in the log). **Cache hit rate** is `cacheRead / totalInput`, summed before dividing across multiple calls.
- **Local-Only Privacy**: **Zero external network requests**:
  - Reads `~/.gemini/antigravity/conversation_summaries.db` (read-only, stat-cached) for chat titles, subagent roles, and `parent_conversation_id` links.
  - Reads `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl` (falling back to `transcript.jsonl`, with time-window pruning and bounded LRU caching), and merges settled costs from `~/.gemini/antigravity/pricing_ledger_v1.json` when present and token counts match exactly.
  - Only aggregated numbers and scrubbed basenames cross the MCP UI boundary, diagnostics insights, subagent rollups, and `--diagnose` output—**no prompts, assistant prose, command arguments, absolute paths, or credentials**.
  - Theme updates write `~/.gemini/config/config.json` atomically (`0o600`) with concurrent-edit detection and automatic rollback on failure.
- **Reference Costs**: Prefers local ledger figures; otherwise estimates from standard published API rates (prefixed with `~`). `-tiered` variants map to their base model rate, and model-less `CHECKPOINT` compaction steps inherit the preceding call's model in the same session. Always verify actual billing with your provider.

Built-in rates sourced from [Google Gemini](https://aistudio.google.com/docs/pricing) and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) published API pricing (verified 2026-12-14, USD per million tokens):

| Model | Uncached Input | Cache Read | Output |
| --- | ---: | ---: | ---: |
| Gemini 4 Neon | 3 | 0.15 | 15 |
| Gemini 4 Hydrogen | 1.5 | 0.075 | 7.5 |
| Gemini 4 Carbon, Argon | 4 | 0.20 | 20 |
| Claude Opus 5.5 | 4 | 0.20 | 20 |

---

## Upgrading & Troubleshooting

- **Titlebar, ring, wallpapers, or Chinese UI disappeared after an Antigravity auto-update?**  
  An in-place app restart may drop the `--remote-debugging-port=0` launch flag. Quit completely (`⌘Q`) and relaunch using the command in Quick Start. For ordinary UI redraws or debugging-port changes, Zhiyun self-heals and reattaches automatically within seconds.
- **How do I diagnose local log, Hub, or desktop CDP connection status?**  
  Run the built-in read-only, privacy-scrubbed diagnostic command:
  ```sh
  node ~/.gemini/config/plugins/agy-tools/server.mjs --diagnose
  ```
  Or hover over the connection badge inside **App theme** to inspect active CDP port, attached windows, and self-heal counters.
- **How do I enable all features (including titlebar telemetry & capacity ring) in Antigravity Remote SSH windows?**  
  1. With Zhiyun installed locally and Antigravity launched with `--remote-debugging-port=0`, **Chinese UI, wallpapers, and Song-style CSS** sync automatically to SSH windows.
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
| `dashboard.html` | Single-file Song-scroll usage dashboard (balanced KPI rails, smooth trend SVG, 3-column diagnostics, family tree, custom themed dropdowns & Theme Studio; strict-CSP safe) |
| `zh-cn.mjs` | 3,250+ phrase Simplified Chinese dictionary, DOM MutationObserver translator & health probe (zero Node deps) |
| `widgets.mjs` | Compact vibrant titlebar capsule, live HUD popover (with Aurora Sparkline, Subagent family strip & context pace banner) & context window ring (zero Node deps) |
| `desktop.mjs` | Localhost CDP hot discovery (local & SSH-forwarded windows), serialized convergence state machine, deferred window promotion, isolated-world injection & DOM self-healing bridge |
| `usage.test.mjs` | 29-case `node:test` suite covering pricing, cache breaks, trend/deltas, family attribution, desktop self-healing, config rollback & UI sync invariants |

Run checks and tests locally:

```sh
node --check server.mjs usage.mjs zh-cn.mjs widgets.mjs desktop.mjs usage.test.mjs
node --test usage.test.mjs
```

See the [GitHub Wiki](https://github.com/gongzhiyun/zhiyun/wiki) (macOS launcher builder, theme veil specs, pricing methodology & troubleshooting), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), and [SECURITY.md](SECURITY.md).

---

## Acknowledgments & License

- Inspired by [ccusage](https://ccusage.com/guide/session-reports) (session reporting), [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking) (cost provenance), and [Antigravity Usage Monitor](https://github.com/yuhuan-dev/antigravity-usage-monitor) (context capacity ring). None of these are runtime dependencies.
- Docs: [Antigravity Plugins](https://antigravity.google/docs/plugins/) · [MCP Apps](https://antigravity.google/docs/mcp-apps/)
- License: [MIT License](LICENSE)

<details>
<summary>Generation prompts for the three Song-aesthetic wallpapers</summary>

All three 16:9 architectural landscape wallpapers share a unified medium-format natural-light grammar (60%+ tranquil center negative space, asymmetrical left-branch / right-pavilion framing) and ship as optimized WebP assets.

**[Celadon · Morning mist](assets/jade.webp)**

Full-bleed fine-art architectural landscape photograph (Hasselblad 50mm f/2.8, Aman minimalism meets Hiroshi Sugimoto stillness) after spring rain at cool misty dawn in Jiangnan. True Ru-ware celadon palette (pale mineral blue-celadon mist, pearlescent porcelain-ivory fog, cool silvery sage-jade water, wet slate-grey stone, weathered ash-cedar wood). Open 60% unobstructed mirror-still celadon pond merging into pearlescent morning fog across the center; understated weathered Song tiled veranda corner with slender timber pillars over wet limestone steps along the right margin; one graceful dark blue-pine branch softly framing the upper-left corner.

**[Autumn · Golden haze](assets/amber.webp)**

Full-bleed fine-art golden-hour architectural landscape photograph from an open Southern Song hillside lake veranda near Hangzhou. Luminous sunlit rice-paper cream sky, warm champagne-gold mist, translucent backlit golden ginkgo leaves, warm honey-sandalwood timber, soft misty distant hills. Open 60% tranquil sunlit lake and layered receding hills across the center; slender weathered Song cedar column, minimalist veranda eave, and low wooden rail holding a single pale celadon tea cup along the right margin; airy backlit golden ginkgo branches softly framing the upper-left corner.

**[Pine ink · Moonlit lake](assets/ink.webp)**

Full-bleed blue-hour long-exposure architectural landscape photograph of a serene Southern Song lakeside retreat under veiled moonlight after rain. Lifted velvety Prussian indigo-slate sky and deep steel-teal water midtones (never crushed black), ethereal silver-blue moonlit cloud mist, and a single warm ivory-amber silk lantern reflecting softly in broken vertical ripples. Wide unobstructed moonlit lake and misty ridges across the center; refined minimalist Song waterside wooden pavilion lit gently from within on the right third; a sculptural weathered pine branch entering softly from the upper-left edge.

</details>
