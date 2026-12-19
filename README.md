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

- **顶栏实时胶囊与宋式微面板（Live HUD）**：采用随当前宋式主题联动的深墨宣纸浮层（天青 / 藕荷 / 竹青 / 缃金），浅色宿主下自动适配柔和主题投影；顶栏以极简形式展示五色动态波形、运行计时（自动按 `s` / `m` / `h` 切换，仅生成中出现）、首字延迟（TTFT）与缓存命中率；点击展开微面板，速览本会话累计用量、命中进度条、**24px 趋势微曲线（`首字 / 命中` 切换）**、**子智能体家族实时费用条（含运行中脉冲状态）**、**上下文剩余轮次续航提醒（`/compact` 建议）**与**按轮次分组**的可点开活动流。
- **输入框上下文容量环**：紧贴发送键以**按类别分色的弧段圆环**显示当前上下文占用率，达 80%/95% 切为单色预警；悬停查看各类上下文构成、剩余容量与**基于近期增速推算的约剩轮次**。
- **宋式跨会话用量监测与诊断面板**：采用宣纸微纹通栏画卷与宋体层级排版，融合**平衡四栏 KPI 与昨日环比**、**水墨晕染全宽平滑贝塞尔趋势丝带（分时 / 7 日 / 30 日 + 金色均值参考线）**、**缓存断点雷达与工具/MCP/高频文件三栏诊断洞察**、**滚动吸顶表头**，以及支持**主会话 + 子智能体家族账单归因**的「**会话 → 子智能体 / 轮次 → 步骤**」多级树形展开；支持按缓存断点、工具异常、MCP、写入与耗时/费用/时间排序检索，统一对齐展示 `输入 / 思考 / 输出`（`k` / `M` 单位），不统计总 Token。
- **宋式实景主题工作室与自愈挂载**：内置「杏雨」「汝青」「秋山」「雪霁」「松烟」五套配色与配套 16:9 实景壁纸，支持交互式「首页 / 对话」双视图预览、自选本机壁纸、背景不透明度调节、主窗口自愈重连与诊断提示、远程 SSH 窗口同步与一键还原原主题。
- **主窗口简体中文汉化**：覆盖侧栏、对话操作、权限、设置、插件管理与自动化等 3,250+ 界面词条，自动跳过正文、代码与终端输出；支持随时一键切回纯英文界面与英文品牌元数据（`Zhiyun`）。

---

## 界面预览

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/dashboard-jade.webp" alt="知韫用量面板 · 汝青浅色（7 日水墨趋势、均值参考线与家族树）" />
      <br />
      <sub><b>宋式通栏用量面板（7 日水墨趋势、均值参考线 + 家族账单树）· 汝青（浅色）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/dashboard-ink.webp" alt="知韫用量面板 · 松烟深色（昨日环比与三栏诊断洞察）" />
      <br />
      <sub><b>宋式通栏用量面板（昨日环比 + 三栏诊断洞察 + 断点雷达）· 松烟（深色）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/live-hud.webp" alt="顶栏实时胶囊与宋式微面板（Live HUD）" />
      <br />
      <sub><b>顶栏实时微面板（Live HUD）</b>：主题联动深墨宣纸浮层、时分秒计时、微曲线、子智能体实时条与轮次分组</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/theme-studio.webp" alt="知韫主题工作室弹窗（五套宋式实景主题）" />
      <br />
      <sub><b>主题工作室弹窗（五套宋式实景主题）</b>：实时预览首页与对话区阅读淡化效果、自定义壁纸与不透明度</sub>
    </td>
  </tr>
</table>

### 五套宋式实景主题

<table>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/apricot.webp" alt="杏雨 · 杏花春雨" />
      <br />
      <b>杏雨 · 杏花春雨</b>（浅色）<br />
      <sub>暖绯宣纸 <code>#f7f1ef</code> · <code>#9a3f4a</code> · <code>#a8743a</code></sub>
    </td>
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
  </tr>
</table>
<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/snow.webp" alt="雪霁 · 断桥残雪" />
      <br />
      <b>雪霁 · 断桥残雪</b>（浅色）<br />
      <sub>清冷雪素 <code>#eef1f4</code> · <code>#34557a</code> · <code>#8f4a3c</code></sub>
    </td>
    <td align="center" width="50%">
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
3. 如果当前是 macOS，运行 `node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher` 在 ~/Applications/ 创建「Antigravity (知韫).app」启动器（自动实体拷贝应用图标、签名并刷新图标缓存，且已打开未带调试参数时会自动优雅重启）。
```

安装完成后：
1. 在左侧 **自定义 → 插件（Customizations → Plugins）** 确认 **Zhiyun**（中文界面显示为 **知韫**）已启用（若右侧面板暂未接入数据，在 MCP 设置中刷新 `agy-tools_zhiyun` 或重启一次应用即可）。
2. **启用主窗口增强**（顶栏胶囊、容量环、实景壁纸、汉化）：macOS 可直接点击知韫面板顶部的**「重启并启用」**按钮，或直接打开 `~/Applications/Antigravity (知韫).app`；Windows 可为 Antigravity 快捷方式追加启动参数 `--remote-debugging-address=127.0.0.1 --remote-debugging-port=0`。

### 方式二：手动终端安装

将仓库克隆到 Antigravity 的全局插件目录，确保 `plugin.json` 位于第一层：

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

如需启用 macOS 主窗口实时顶栏、容量环、实景壁纸与汉化，可一键生成带图标的智能启动器（推荐）：

```sh
node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher
```

或按 `⌘Q` 完全退出 Antigravity 后在终端执行：

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> - 调试端口仅绑定本机 `127.0.0.1`，且随 Antigravity 退出自动关闭。
> - 直接点击原版图标启动时，侧栏「知韫」用量面板与原生配色依然可用；顶栏条、容量环、主窗口壁纸与主窗口汉化需要带上述参数启动。
> - 插件启用、停用与管理均可在 Antigravity 左侧 **自定义 → 插件** 中随时切换。

### 更新与卸载

- **更新**：在插件目录执行 `git pull`（或直接对 Antigravity 说「更新 `~/.gemini/config/plugins/agy-tools` 里的知韫插件」），然后在 MCP 设置中刷新 `agy-tools_zhiyun`（或重启 Antigravity）。
- **卸载**：如需恢复安装前的 Antigravity 主题配色，请先在「主窗口主题」点击**「还原原主题」**，再在 **自定义 → 插件** 中卸载或删除 `~/.gemini/config/plugins/agy-tools`。

---

## 功能详解

### 顶栏实时胶囊与宋式微面板（Live HUD）
顶栏每秒检查当前会话，采用随当前宋式主题联动的**深墨宣纸色板**（天青 / 藕荷 / 竹青 / 缃金，浅色宿主下自动切换柔和主题染色投影），以紧凑胶囊呈现五色动态波形、仅生成期间出现的 `运行中` 计时（自动切换秒 / 分 / 时）、首字延迟（TTFT）与缓存命中率（超窄窗口下自动隐藏数值仅保留波形）。点击胶囊原地展开轻量微面板：
- **核心概览与趋势微曲线**：顶部配细墨流光线、宋体标题、当前模型徽标、弱化单位字重的本会话累计 `输入 / 思考 / 输出` 三元组、缓存命中条与参考费用；下方内置 **24px Sparkline**，可一键切换近 14 步「首字延迟 / 缓存命中率」曲线并对照均值。
- **子智能体实时家族条与上下文续航**：当主会话派生子智能体或 Swarm 任务时，自动呈现 `.hero-family` 实时家族条（含运行中呼吸绿点、角色分布、子智能体增量费用与家族总费用）；当上下文压力升高时自动浮现续航提醒条（`上下文 XX% · 约剩 N 轮 · 建议 /compact`）。
- **轮次分组活动流与微详情**：以左侧细线按「第 N 轮」分组排列各步骤，点击任意步骤展开一行彩色微详情（耗时、首字延迟、速度、未缓存输入及工具/MCP 摘要），支持水墨骨架翻页、页脚朱砂「韫」印落款、按 `Esc` 或点空白收起。

### 会话上下文容量环
在已有回复的会话中，发送按钮旁会出现容量小环：常态下以**按类别着彩的分段弧**呼应构成条；已用率达 80% 转为琥珀色预警弧，95% 转为朱红色。鼠标悬停预览或点击固定展开，查看已用/上限 Token、各上下文类别（消息、系统工具、MCP 工具、技能、系统提示词、规则、插件、子智能体及其他）占比、剩余容量以及按近期轮次增速估算的**约剩轮次**（自动在 `/compact` 压缩后重置基线，避免误报提醒）。

### 宋式跨会话用量监测与诊断面板
从左侧「插件」打开 **Zhiyun / 知韫**，面板可见时每 2 秒自动同步本机记录：
- **宣纸通栏概览与平衡 KPI 刻度轨**：顶置时段与筛选栏，将四栏 KPI（对齐底部刻度轨：输入/思考/输出占比条、缓存命中率 + 昨日环比 + `N 处断点` 快捷筛查、参考费用 + 昨日环比 + 主会话/子智能体费用占比条、工具调用 + 内置/MCP/失败三段占比条）、趋势丝带与诊断洞察整合为同一宣纸微纹画卷，配宋体层级小标题与水墨加载骨架屏。
- **水墨晕染全宽趋势丝带**：纯内联 SVG 宋式趋势图（今日分时默认折叠，近 7 天 / 近 30 天自动展开），以圆角金柱展示费用、带**水墨晕染边缘（`#trInk`）**的平滑单调三次贝塞尔曲线展示缓存命中率、叠加**金色虚线均值参考线**，并在基线下方以金菱形精准标记缓存断点，支持鼠标悬停与键盘聚焦实时读数。
- **缓存断点雷达与三栏诊断洞察**：自动在完整会话时序上识别缓存命中率骤降与大上下文冷启动，智能归因为**超时过期（TTL）**、**上下文压缩（`/compact`）**、**切换模型**、**前缀变化**或**大上下文冷启动**；同步在可折叠三栏画卷中汇总工具失败热点、MCP 服务分布与脱敏高频读写文件，并支持一键聚焦筛查。
- **滚动吸顶表头与主会话/子智能体家族树**：长列表滚动时表头自动吸顶紧贴顶栏，费用列弱化 `$` 并在 `$10+` 自动收拢为两位小数；自动读取 `parent_conversation_id`（含父链循环保护与多级祖先归集），将子智能体账单折叠归属至主会话并按完整家族指标排序与分页；主会话行展示 `含 N 子智能体` 快捷徽标，多个子智能体聚合为带费用占比与角色分布的 `子智能体汇总` 行，逐级以居中对齐引导线展开「**会话 → 子智能体 / 轮次 → 步骤**」；空态呈现朱砂「韫」印与题词。
- **多维筛选、步骤抽屉与独立换肤**：支持今日 / 近 7 天 / 近 30 天、会话、模型、筛选范围（全部 / 缓存断点 / 工具失败 / 仅 MCP / 有写入）与排序（最新 / 最早 / 费用 / 耗时）；全部筛选器采用自适应亮/暗主题自定义下拉列表；展开任意步骤可查看面包屑路径、缓存断点原因横幅、计价来源、未缓存输入、缓存读取、TTFT、输出速度及工具/文件记录。右上角支持面板独立换肤（或跟随主窗口）与一键中/英切换。

### 主窗口主题工作室与自愈挂载
点击右上角「主窗口主题」（窄侧栏为山景图标）：
1. 选择「杏雨 · 杏花春雨」、「汝青 · 雨过天青」、「秋山 · 秋山暮霭」、「雪霁 · 断桥残雪」或「松烟 · 松烟月色」，在顶部交互式预览中切换「首页 / 对话」视图。
2. 背景图可选「随主题」、「纯色」或「自选图片」（支持本机 JPG/PNG/WebP，应用后转存至插件数据目录的 `wallpaper.webp`，不改动原图），拖动滑块实时调节不透明度。
3. 点击「应用到 Antigravity」立即生效；点「还原原主题」移除壁纸并恢复首次应用前的配置。
4. 弹窗顶部实时展示主窗口连接状态（已连接 / 连接中 / 未连接），悬停可查看本机 CDP 端口、已挂载窗口数与自动自愈/重连计数；宿主热更新或界面重绘后自动检测并重新注入。

### 主窗口简体中文汉化
由 [zh-cn.mjs](zh-cn.mjs) 在本机隔离世界中运行，内置 3,250+ 条界面词条，覆盖侧栏、对话操作、用时、模型与权限选择、设置、插件管理与自动化等界面。自动避开消息正文、代码块、编辑器、文件树与终端输出，在「主窗口主题」里切回 `English` 可无损还原原文并切换为纯英文 `Zhiyun` 品牌元数据。

---

## 统计口径、单价与隐私

- **Token 统计**：以「输入 / 思考 / 输出」合并呈现，**不统计总 Token**。输入包含未缓存输入与缓存读取；当记录包含思考 Token 拆分时，输出仅计正文响应部分，未拆分的日志思考位显示「—」。**缓存命中率**为 `缓存读取 / 全部输入`，跨调用汇总时先加总再求比率。
- **数据来源与隐私**：全部处理仅在本机完成，**零外部网络请求**：
  - 只读查询 `~/.gemini/antigravity/conversation_summaries.db` 获取会话标题、子智能体角色与 `parent_conversation_id` 家族关系（带状态戳缓存）。
  - 只读解析 `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl`（缺少时读 `transcript.jsonl`，含时间窗剪枝与有界 LRU 缓存），若本机存在 `~/.gemini/antigravity/pricing_ledger_v1.json` 则按严格一致的用量字段关联已结算金额。
  - 面板、诊断洞察、子智能体汇总、`--diagnose` 输出与 MCP 工具仅传输聚合指标与脱敏短文件名，**不传递对话正文、命令参数、完整本地路径或任何凭据**。
  - 仅在用户主动「应用 / 还原主窗口主题」时以原子 `0o600` 方式修改 `~/.gemini/config/config.json` 中的主题字段，并支持失败自动回滚。
- **参考费用**：优先取本机账本金额；缺失时按公开标准单价估算（金额前标 `~`）。`-tiered` 模型变体按对应基础模型单价估算，缺少 `model` 字段的上下文压缩（`CHECKPOINT`）沿用同会话前序调用模型估算。实际扣费以服务商账单为准。

内置单价取自 [Google Gemini](https://aistudio.google.com/docs/pricing) 与 [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) 公开 API 定价（核对日期：2026-12-19，单位：美元／百万 Token）：

| 模型 | 未缓存输入 | 缓存读取 | 输出 |
| --- | ---: | ---: | ---: |
| Gemini 4 Neon | 3 | 0.15 | 15 |
| Gemini 4 Hydrogen、Gemini Helium | 1.5 | 0.075 | 7.5 |
| Gemini 4 Carbon、Argon | 4 | 0.20 | 20 |
| Gemini 3.8 / 3.7 / 3.6 Flash | 0.75 | 0.075 | 3.75 |
| Gemini 3.1 Pro | 2 | 0.20 | 12 |
| Claude Opus 5.5 | 4 | 0.20 | 20 |
| Claude Sonnet 5.5 | 2 | 0.10 | 10 |

---

## 升级与常见问题

- **Antigravity 升级后顶栏、壁纸或汉化没出现？**  
  应用自动热更新重启时可能未携带调试参数。按 `⌘Q` 完全退出后，再次通过带 `--remote-debugging-port=0` 的命令或启动器打开即可；若仅为宿主 DOM 重绘或端口切换，知韫会在数秒内自动自愈重连。
- **如何排查本机日志、Hub 或主窗口连接状态？**  
  可在终端运行内置结构化诊断命令（全程只读且不含隐私路径或对话正文）：
  ```sh
  node ~/.gemini/config/plugins/agy-tools/server.mjs --diagnose
  ```
  或将鼠标悬停在「主窗口主题」右上角的连接状态徽标上查看端口、挂载窗口数与自愈计数。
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
| `server.mjs` | MCP JSON-RPC 服务（含断点/家族洞察摘要）、`--diagnose` 结构化诊断、主题配置原子读写、主窗口 CSS 生成与可选远程 SSH 回环遥测桥 |
| `usage.mjs` | 本机日志/账本/SQLite 解析、缓存断点雷达与热点分析、趋势/昨日环比、极光曲线与上下文续航估算、主会话+子智能体家族账单归因、`会话 → 子智能体 / 轮次 → 步骤` 多级树与有界 LRU/冷却缓存 |
| `dashboard.html` | 单文件宋式通栏用量面板（宣纸微纹、平衡 KPI 轨、水墨趋势与均值线、三栏诊断洞察、吸顶表头多级家族树、自适应下拉与五主题工作室，全内联且兼容严格 CSP） |
| `zh-cn.mjs` | 主窗口简体中文 3,250+ 条词典、DOM 翻译器与健康自检探针（零 Node 依赖） |
| `widgets.mjs` | 顶栏紧凑实时胶囊、随主题联动的深墨宣纸 HUD 弹层（含 Sparkline、子智能体实时条、轮次分组与上下文续航提醒）及分段上下文容量环（零 Node 依赖） |
| `desktop.mjs` | 本机 CDP 端口热发现（本地与远程 SSH 窗口）、状态机串行收敛、延迟窗口热晋升、隔离世界注入与 DOM 自动自愈桥 |
| `usage.test.mjs` | 基于 `node:test` 的 34 项自动化测试，覆盖计价、思考拆分、缓存断点、趋势环比、子智能体家族归因、启动器安装、桌面自愈、配置回滚与配色/遮罩同步校验 |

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
<summary>五幅宋式实景壁纸的生成提示词</summary>

五幅 16:9 宋式极简实景壁纸均采用同一套西湖亭榭风景摄影语法生成（中画幅自然光、中心 60%+ 低频留白、左枝右榭不对称构图），覆盖四季晨暮与夜色，以 WebP 随插件分发。

**[杏雨 · 杏花春雨](assets/apricot.webp)**

Photorealistic desktop wallpaper of misty West Lake in Hangzhou in gentle spring rain, 16:9 landscape. On the right edge, a partially cropped traditional Chinese lakeside pavilion with wet dark-grey tiled upturned eaves, damp wooden pillars, and rain-darkened stone steps descending into the lake. A graceful apricot and peach blossom branch entering from the top-left corner with pale pink blossoms, buds, and damp spring leaves. Faint misty hills and hints of fresh pale-green weeping willow trees along the far horizon; calm lake water with tiny rain ripples across the lower half; open low-contrast warm-white sky with a faint blush tint (`#f7f1ef`) and muted rouge accents across the center.

**[汝青 · 雨过天青](assets/jade.webp)**

Full-bleed fine-art architectural landscape photograph (Hasselblad 50mm f/2.8, Aman minimalism meets Hiroshi Sugimoto stillness) after spring rain at cool misty dawn in Jiangnan. True Ru-ware celadon palette (pale mineral blue-celadon mist, pearlescent porcelain-ivory fog, cool silvery sage-jade water, wet slate-grey stone, weathered ash-cedar wood). Open 60% unobstructed mirror-still celadon pond merging into pearlescent morning fog across the center; understated weathered Song tiled veranda corner with slender timber pillars over wet limestone steps along the right margin; one graceful dark blue-pine branch softly framing the upper-left corner.

**[秋山 · 秋山暮霭](assets/amber.webp)**

Full-bleed fine-art golden-hour architectural landscape photograph from an open Southern Song hillside lake veranda near Hangzhou. Luminous sunlit rice-paper cream sky, warm champagne-gold mist, translucent backlit golden ginkgo leaves, warm honey-sandalwood timber, soft misty distant hills. Open 60% tranquil sunlit lake and layered receding hills across the center; slender weathered Song cedar column, minimalist veranda eave, and low wooden rail holding a single pale celadon tea cup along the right margin; airy backlit golden ginkgo branches softly framing the upper-left corner.

**[雪霁 · 断桥残雪](assets/snow.webp)**

Photorealistic desktop wallpaper of misty West Lake in Hangzhou in winter just after snowfall, 16:9 landscape. On the right edge, a partially cropped traditional Chinese lakeside pavilion with grey tiled upturned eaves, wooden pillars, and stone steps topped with a fresh blanket of clean white snow. A slender dark winter plum branch entering from the top-left corner carrying light snow along the twigs and sparse small deep-red plum blossoms. Faint blue-grey snowy distant hills along the horizon; calm mirror-still pale grey lake water across the lower half; bright airy overcast winter light near `#eef1f3` with muted indigo-slate shadows across the open center.

**[松烟 · 松烟月色](assets/ink.webp)**

Full-bleed blue-hour long-exposure architectural landscape photograph of a serene Southern Song lakeside retreat under veiled moonlight after rain. Lifted velvety Prussian indigo-slate sky and deep steel-teal water midtones (never crushed black), ethereal silver-blue moonlit cloud mist, and a single warm ivory-amber silk lantern reflecting softly in broken vertical ripples. Wide unobstructed moonlit lake and misty ridges across the center; refined minimalist Song waterside wooden pavilion lit gently from within on the right third; a sculptural weathered pine branch entering softly from the upper-left edge.

</details>
