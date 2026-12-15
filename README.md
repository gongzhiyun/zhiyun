<div align="center">

<img src="assets/logo.svg" alt="知韫 Zhiyun Logo" width="76" height="76" />

# 知韫 · Zhiyun

**面向 Antigravity Desktop 的宋式美学主题、实时调用监测与中文界面插件**

**简体中文** · [English](README.en.md) · [Wiki 文档中心](https://github.com/gongzhiyun/zhiyun/wiki)

[![CI](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml/badge.svg)](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-1c6459?style=flat-square)
![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B-48647c?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-0-826938?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-556d69?style=flat-square)

</div>

---

**知韫（Zhiyun）** 是一款纯本机、零外部依赖的 Antigravity 插件，无需任何 API 密钥即可提供：

- **顶栏实时胶囊与多彩微面板（Live HUD）**：采用独立于主窗口主题的流光深曜多彩配色；顶栏以极简形式展示五色动态波形、运行计时（仅生成中出现）、首字延迟（TTFT）与缓存命中率，点击展开轻量动态微面板，速览本会话累计用量、流光命中条、费用与可点开微详情的活动流。
- **输入框上下文容量环**：紧贴发送键显示当前上下文占用率与 80%/95% 预警，悬停查看各类上下文构成与剩余容量。
- **跨会话三级用量监测面板**：按「**会话 → 轮次 → 步骤**」三级层级树形展开（支持一键全部收起/展开与按会话分页），按今日 / 近 7 天 / 近 30 天、会话、模型、工具异常、MCP、写入与耗时/费用/时间排序检索；自适应主题自定义下拉菜单，统一以对齐的 `输入 / 思考 / 输出`（`k` / `M` 单位）展示，不统计总 Token。
- **宋式实景主题工作室**：内置「汝青」「秋山」「松烟」三套配色与配套 16:9 实景壁纸，支持交互式「首页 / 对话」双视图预览、自选本机壁纸、背景不透明度调节、远程 SSH 窗口同步与一键还原原主题。
- **主窗口简体中文汉化**：覆盖侧栏、对话操作、权限、设置、插件管理与自动化等 3,200+ 界面词条，自动跳过正文、代码与终端输出；支持随时一键切回纯英文界面与英文品牌元数据（`Zhiyun`）。

---

## 界面预览

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/dashboard-jade.webp" alt="知韫用量面板 · 汝青浅色" />
      <br />
      <sub><b>三级用量面板（会话 → 轮次 → 步骤）· 汝青（浅色）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/dashboard-ink.webp" alt="知韫用量面板 · 松烟深色" />
      <br />
      <sub><b>三级用量面板（会话 → 轮次 → 步骤）· 松烟（深色）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/live-hud.webp" alt="顶栏实时胶囊与多彩流光微面板" />
      <br />
      <sub><b>顶栏多彩实时微面板（Live HUD）</b>：独立流光深曜配色、动态波形与活动流微详情</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/theme-studio.webp" alt="Antigravity 主题工作室弹窗" />
      <br />
      <sub><b>主题工作室弹窗</b>：实时预览首页与对话区阅读淡化效果、自定义壁纸与不透明度</sub>
    </td>
  </tr>
</table>

### 三套宋式实景主题

<table>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/jade.webp" alt="汝青 · 雨过天青" />
      <br />
      <b>汝青 · 雨过天青</b>（浅色）<br />
      <sub>冷调青瓷 <code>#f0f4f2</code> · <code>#1c6459</code> · <code>#826938</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/amber.webp" alt="秋山 · 秋山暮霭" />
      <br />
      <b>秋山 · 秋山暮霭</b>（浅色）<br />
      <sub>暖宣纸米 <code>#f8f3ea</code> · <code>#945618</code> · <code>#bd8028</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/ink.webp" alt="松烟 · 松烟月色" />
      <br />
      <b>松烟 · 松烟月色</b>（深色）<br />
      <sub>普鲁士靛青 <code>#101b24</code> · <code>#8bd0cf</code> · <code>#ebb566</code></sub>
    </td>
  </tr>
</table>

---

## 快速开始

### 环境要求
- **Antigravity Desktop** `2.34+`（已在 macOS `2.40.0` 与 Windows 验证）
- **Node.js** `22.5+`（使用内置 `node:sqlite` 与 `WebSocket`，无需 `npm install`）

### 方式一：直接让 Antigravity 帮你安装（推荐）

在 Antigravity 新建一个对话，直接发送下面这段提示词，让智能体自动完成克隆安装（以及可选的 macOS 启动器创建）：

```text
帮我安装开源插件「知韫 (Zhiyun)」：
1. 将 https://github.com/gongzhiyun/zhiyun.git 克隆到 ~/.gemini/config/plugins/agy-tools（确保 plugin.json 在目录第一层）。
2. 检查节点环境是否为 Node.js 22.5+，并运行 node --test usage.test.mjs 验证。
3. 如果当前是 macOS，帮我在 ~/Applications/ 创建一个「Antigravity (知韫).app」启动器，内部执行：
   /usr/bin/open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

安装完成后：
1. 在左侧 **自定义 → 插件（Customizations → Plugins）** 确认 **Zhiyun**（中文界面显示为 **知韫**）已启用（若右侧面板暂未接入数据，在 MCP 设置中刷新 `agy-tools_guanlan` 或重启一次应用即可）。
2. **启用主窗口增强**（顶栏胶囊、容量环、实景壁纸、汉化）：macOS 按 `⌘Q` 完全退出 Antigravity，再打开 `~/Applications/Antigravity (知韫).app`；Windows 可为 Antigravity 快捷方式追加启动参数 `--remote-debugging-address=127.0.0.1 --remote-debugging-port=0`。

### 方式二：手动终端安装

将仓库克隆到 Antigravity 的全局插件目录，确保 `plugin.json` 位于第一层：

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

如需启用 macOS 主窗口实时顶栏、容量环、实景壁纸与汉化，按 `⌘Q` 完全退出 Antigravity，再用终端执行：

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> - 调试端口仅绑定本机 `127.0.0.1`，且随 Antigravity 退出自动关闭。
> - 直接点击原版图标启动时，侧栏「知韫」用量面板与原生配色依然可用；顶栏条、容量环、主窗口壁纸与主窗口汉化需要带上述参数启动。
> - 插件启用、停用与管理均可在 Antigravity 左侧 **自定义 → 插件** 中随时切换。

### 更新与卸载

- **更新**：在插件目录执行 `git pull`（或直接对 Antigravity 说「更新 `~/.gemini/config/plugins/agy-tools` 里的知韫插件」），然后在 MCP 设置中刷新 `agy-tools_guanlan`（或重启 Antigravity）。
- **卸载**：如需恢复安装前的 Antigravity 主题配色，请先在「主窗口主题」点击**「还原原主题」**，再在 **自定义 → 插件** 中卸载或删除 `~/.gemini/config/plugins/agy-tools`。

---

## 功能详解

### 顶栏实时胶囊与多彩微面板（Live HUD）
顶栏每秒检查当前会话，采用独立于主窗口主题的**流光深曜多彩配色**，以紧凑胶囊呈现五色动态波形、仅生成期间出现的呼吸式 `运行中 Xs` 计时、首字延迟（TTFT）与缓存命中率（超窄窗口下自动隐藏数值仅保留波形）。点击胶囊原地展开轻量动态微面板，顶部配流动棱镜光条、当前模型徽标、多彩分色的本会话累计 `输入 / 思考 / 输出` 三元组、流光命中进度条与参考费用；下方活动流以 `轮N` 徽标与步骤号紧凑排列，点击任意步骤展开一行彩色微详情（耗时、首字延迟、速度、未缓存输入及工具/MCP 摘要），支持翻页、按 `Esc` 或点空白收起。

### 会话上下文容量环
在已有回复的会话中，发送按钮旁会出现容量小环：已用率达 80% 转为琥珀色，95% 转为红色。鼠标悬停预览或点击固定展开，查看已用/上限 Token、各上下文类别（消息、系统工具、MCP 工具、技能、系统提示词、规则、插件、子智能体及其他）占比与剩余容量。

### 跨会话用量监测面板
从左侧「插件」打开 **Zhiyun / 知韫**，面板可见时每 2 秒自动同步本机记录：
- **会话 → 轮次 → 步骤三级树形展示**：首列带结构参考线逐级展开会话、轮次与步骤，支持表头一键「全部收起 / 展开会话」、按会话分页与按需加载步骤，各级自动汇总 Token、缓存命中率、耗时、工具与费用并保持排序一致；点击会话漏斗图标可快速聚焦筛选，窄屏自动切换为嵌套缩进卡片。
- **多维筛选、排序与主题自适应下拉**：按今日 / 近 7 天 / 近 30 天、会话名、模型、异常类型（工具失败 / 仅 MCP / 有写入）筛选，支持按时间、费用最高或耗时最长排序；全部筛选菜单均采用自适应亮/暗主题的自定义下拉列表。
- **统一三元组与步骤抽屉**：对齐展示 `输入 / 思考 / 输出`（`k` / `M` 单位，悬停看精确整数）；展开任意步骤可查看 `会话 / 轮次 / 步骤` 面包屑路径、计价来源、未缓存输入、缓存读取、首字延迟、输出速度以及工具、MCP 与文件操作记录。
- **独立换肤与语言**：点右上角双色圆点可单独切换面板配色或选择「跟随主窗口主题」；点翻译图标可即时切换中/英文。

### 主窗口主题工作室
点击右上角「主窗口主题」（窄侧栏为山景图标）：
1. 选择「汝青 · 雨过天青」、「秋山 · 秋山暮霭」或「松烟 · 松烟月色」，在顶部交互式预览中切换「首页 / 对话」视图。
2. 背景图可选「随主题」、「纯色」或「自选图片」（支持本机 JPG/PNG/WebP，应用后转存至插件数据目录的 `wallpaper.webp`，不改动原图），拖动滑块实时调节不透明度。
3. 点击「应用到 Antigravity」立即生效；点「还原原主题」移除壁纸并恢复首次应用前的配置。

### 主窗口简体中文汉化
由 [zh-cn.mjs](zh-cn.mjs) 在本机隔离世界中运行，内置 3,250+ 条界面词条，覆盖侧栏、对话操作、用时、模型与权限选择、设置、插件管理与自动化等界面。自动避开消息正文、代码块、编辑器、文件树与终端输出，在「主窗口主题」里切回 `English` 可无损还原原文并切换为纯英文 `Zhiyun` 品牌元数据。

---

## 统计口径、单价与隐私

- **Token 统计**：以「输入 / 思考 / 输出」合并呈现，**不统计总 Token**。输入包含未缓存输入与缓存读取；当记录包含思考 Token 拆分时，输出仅计正文响应部分，未拆分的日志思考位显示「—」。**缓存命中率**为 `缓存读取 / 全部输入`，跨调用汇总时先加总再求比率。
- **数据来源与隐私**：全部处理仅在本机完成，**零外部网络请求**：
  - 只读查询 `~/.gemini/antigravity/conversation_summaries.db` 获取会话标题与子智能体关系。
  - 只读解析 `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl`（缺少时读 `transcript.jsonl`），若本机存在 `~/.gemini/antigravity/pricing_ledger_v1.json` 则按严格一致的用量字段关联已结算金额。
  - 面板与 MCP 工具仅传输聚合指标与脱敏文件名，**不传递对话正文、命令参数、完整本地路径或任何凭据**。
  - 仅在用户主动「应用 / 还原主窗口主题」时以原子 `0o600` 方式修改 `~/.gemini/config/config.json` 中的主题字段，并支持失败自动回滚。
- **参考费用**：优先取本机账本金额；缺失时按公开标准单价估算（金额前标 `~`）。`-tiered` 模型变体按对应基础模型单价估算，缺少 `model` 字段的上下文压缩（`CHECKPOINT`）沿用同会话前序调用模型估算。实际扣费以服务商账单为准。

内置单价取自 [Google Gemini](https://aistudio.google.com/docs/pricing) 与 [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) 公开 API 定价（核对日期：2026-12-14，单位：美元／百万 Token）：

| 模型 | 未缓存输入 | 缓存读取 | 输出 |
| --- | ---: | ---: | ---: |
| Gemini 4 Neon | 3 | 0.15 | 15 |
| Gemini 4 Hydrogen | 1.5 | 0.075 | 7.5 |
| Gemini 4 Carbon、Argon | 4 | 0.20 | 20 |
| Claude Opus 5.5 | 4 | 0.20 | 20 |

---

## 升级与常见问题

- **Antigravity 升级后顶栏、壁纸或汉化没出现？**  
  应用自动热更新重启时可能未携带调试参数。按 `⌘Q` 完全退出后，再次通过带 `--remote-debugging-port=0` 的命令或启动器打开即可。
- **远程 SSH 窗口中如何启用完整功能（含顶栏实时监控与容量环）？**  
  1. 本机以调试参数启动并安装知韫后，远程 SSH 窗口会自动生效**简体中文汉化、实景壁纸与宋式主题 CSS**。
  2. 若需要在远程 SSH 窗口同时启用**顶栏实时 Token 监控与输入框容量环**（需本机与远程均安装知韫），可开启可选的回环遥测桥（默认关闭，仅监听 `127.0.0.1` 并强制 256 位 Bearer Token 鉴权）：
     - 在**远程主机**执行：`node ~/.gemini/config/plugins/agy-tools/server.mjs --bridge-init`（输出端口与配对命令）
     - 在**本机**执行输出的 `--bridge-add <port> <token>` 命令，并在 `~/.ssh/config` 对应主机下添加 `LocalForward 127.0.0.1:19372 127.0.0.1:19372`（或运行 `ssh -fNT -L 127.0.0.1:19372:127.0.0.1:19372 <host>`）。配置生效无需重启，数秒内自动点亮顶栏条与容量环；执行 `--bridge-off` 可随时关闭。
- **新模型显示「未计价」？**  
  在 [usage.mjs](usage.mjs) 的 `rates` 表补充该模型的公开单价（或提一个 [Model Pricing Issue](https://github.com/gongzhiyun/zhiyun/issues/new?template=model_pricing.yml)）。
- **Antigravity 大改版后样式错乱？**  
  打开面板点击「主窗口主题 → 还原原主题」即可立刻恢复原生外观；即使未来前端 DOM 变动导致主窗口注入停用，侧栏用量面板仍可正常使用。

---

## 架构与开发测试

纯 ESM 零外部依赖结构，按职责拆分：

| 文件 | 职责 |
| --- | --- |
| `server.mjs` | MCP JSON-RPC 服务、主题配置原子读写、主窗口 CSS 生成与可选远程 SSH 回环遥测桥 |
| `usage.mjs` | 本机日志/账本/SQLite 解析、`会话 → 轮次 → 步骤` 三级聚合与分页、单会话快速扫描、模型计价与 Token 统计 |
| `dashboard.html` | 单文件跨会话三级树形用量面板、自适应主题下拉菜单与主题工作室弹窗（全内联，兼容严格 CSP） |
| `zh-cn.mjs` | 主窗口简体中文 3,250+ 条词典与 DOM 翻译器（零 Node 依赖） |
| `widgets.mjs` | 顶栏紧凑多彩实时胶囊、流光微面板（HUD）与上下文容量环（零 Node 依赖） |
| `desktop.mjs` | 本机 CDP 端口发现（支持本地与远程 SSH 窗口）、隔离世界注入与 WebSocket 通信桥 |
| `usage.test.mjs` | 基于 `node:test` 的核心逻辑、三级树聚合、配置回滚与配色/遮罩同步自动化测试 |

运行测试与语法检查：

```sh
node --check server.mjs usage.mjs zh-cn.mjs widgets.mjs desktop.mjs usage.test.mjs
node --test usage.test.mjs
```

欢迎阅读 [Wiki 文档中心](https://github.com/gongzhiyun/zhiyun/wiki)（含启动器制作、色板遮罩、计价原理与排障手册）、[贡献指南 (CONTRIBUTING.md)](CONTRIBUTING.md)、[更新日志 (CHANGELOG.md)](CHANGELOG.md) 与 [安全与隐私策略 (SECURITY.md)](SECURITY.md)。

---

## 致谢与协议

- 会话统计参考 [ccusage](https://ccusage.com/guide/session-reports)，费用来源设计参考 [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking)，上下文容量环参考 [Antigravity Usage Monitor](https://github.com/yuhuan-dev/antigravity-usage-monitor)。本机运行不依赖上述项目。
- 官方文档：[Antigravity 插件安装说明](https://antigravity.google/docs/plugins/) · [MCP Apps 运行环境](https://antigravity.google/docs/mcp-apps/)
- 开源协议：[MIT License](LICENSE)

<details>
<summary>三幅宋式实景壁纸的生成提示词</summary>

三幅 16:9 宋式极简实景壁纸均采用同一套建筑风景摄影语法生成（中画幅自然光、中心 60%+ 低频留白、左枝右榭不对称构图），以 WebP 随插件分发。

**[汝青 · 雨过天青](assets/jade.webp)**

Full-bleed fine-art architectural landscape photograph (Hasselblad 50mm f/2.8, Aman minimalism meets Hiroshi Sugimoto stillness) after spring rain at cool misty dawn in Jiangnan. True Ru-ware celadon palette (pale mineral blue-celadon mist, pearlescent porcelain-ivory fog, cool silvery sage-jade water, wet slate-grey stone, weathered ash-cedar wood). Open 60% unobstructed mirror-still celadon pond merging into pearlescent morning fog across the center; understated weathered Song tiled veranda corner with slender timber pillars over wet limestone steps along the right margin; one graceful dark blue-pine branch softly framing the upper-left corner.

**[秋山 · 秋山暮霭](assets/amber.webp)**

Full-bleed fine-art golden-hour architectural landscape photograph from an open Southern Song hillside lake veranda near Hangzhou. Luminous sunlit rice-paper cream sky, warm champagne-gold mist, translucent backlit golden ginkgo leaves, warm honey-sandalwood timber, soft misty distant hills. Open 60% tranquil sunlit lake and layered receding hills across the center; slender weathered Song cedar column, minimalist veranda eave, and low wooden rail holding a single pale celadon tea cup along the right margin; airy backlit golden ginkgo branches softly framing the upper-left corner.

**[松烟 · 松烟月色](assets/ink.webp)**

Full-bleed blue-hour long-exposure architectural landscape photograph of a serene Southern Song lakeside retreat under veiled moonlight after rain. Lifted velvety Prussian indigo-slate sky and deep steel-teal water midtones (never crushed black), ethereal silver-blue moonlit cloud mist, and a single warm ivory-amber silk lantern reflecting softly in broken vertical ripples. Wide unobstructed moonlit lake and misty ridges across the center; refined minimalist Song waterside wooden pavilion lit gently from within on the right third; a sculptural weathered pine branch entering softly from the upper-left edge.

</details>
