<div align="center">

<img src="assets/logo.svg" alt="知韫 Zhiyun Logo" width="76" height="76" />

# 知韫 · Zhiyun

**面向 Antigravity Desktop 的宋式美学主题与实时调用监测插件**

**简体中文** · [English](README.en.md) · [Wiki 文档中心](https://github.com/gongzhiyun/zhiyun/wiki)

[![CI](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml/badge.svg)](https://github.com/gongzhiyun/zhiyun/actions/workflows/test.yml)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-1c6459?style=flat-square)
![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B-48647c?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-0-826938?style=flat-square)
[![License](https://img.shields.io/badge/License-MITNC--1.1-556d69?style=flat-square)](LICENSE)

</div>

---

**知韫（Zhiyun）** 是一款纯本机、零外部依赖的 Antigravity 插件，无需任何 API 密钥即可提供：

- **顶栏实时胶囊与宋式微面板（Live HUD）** 显示动态波形、生成计时（自动切换秒、分、时）、首字延迟（TTFT）与缓存命中率。点击可查看本会话累计用量、命中进度条、**24px 趋势微曲线**（首字或命中）、**子智能体实时费用**、**上下文剩余轮次提醒**（含 `/compact` 建议）与按轮次分组的调用明细。
- **输入框上下文容量环**：紧贴发送键以**按类别分色的弧段圆环**显示当前上下文占用率，达 80%/95% 切为单色预警；悬停查看各类上下文构成、剩余容量与**基于近期增速推算的约剩轮次**。
- **宋式跨会话用量监测与诊断面板**：采用宣纸微纹通栏画卷与宋体层级排版，融合**平衡四栏 KPI 与昨日环比**、**水墨晕染全宽平滑贝塞尔趋势丝带（分时 / 7 日 / 30 日 + 金色均值参考线）**、**缓存断点雷达与工具/MCP/高频文件三栏诊断洞察**、**滚动吸顶表头**，以及支持**主会话 + 子智能体家族账单归因**的「**会话 → 子智能体 / 轮次 → 步骤**」多级树形展开；支持按缓存断点、工具异常、MCP、写入与耗时/费用/时间排序检索，统一对齐展示 `输入 / 思考 / 输出`（`k` / `M` 单位），不统计总 Token。
- **主题工作室**提供七套宋式美学主题（三器物材质 + 三宋画画境 + 一套**动态长卷《清明上河图》**），浅色有「汝窑」「窗棂」「烟岚」，深色有「建盏」「金缮」「暮岚」，动态长卷为「清明上河图 · 汴河长卷」。全部七套预设主题均内置纯 CSS/SVG **宋式微动态氛围层**（汝窑蝉翼开片流光、窗棂午后金尘、烟岚云雾归鸿、建盏曜变星芒、金缮梨地流辉、暮岚荷塘微澜、清明上河图无缝横卷与行舟春燕，支持叠加东方琉璃毛玻璃并完整响应减少动态效果偏好）。可在「首页 / 对话」微缩画廊预览传统色名与壁纸不透明度，顶栏 HUD 随主题变色；支持自选本机图片、远程 SSH 窗口同步和一键还原。可选**无衬、宋刻、楷韵、仿宋**四套本机字体预设（附「永」字书体实时样本），代码块、编辑器和终端保留等宽字体。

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
      <img src="docs/theme-studio.webp" alt="知韫主题工作室弹窗" />
      <br />
      <sub><b>主题工作室弹窗</b>：实时预览首页与对话区阅读淡化效果、自定义壁纸、不透明度与宋韵字体</sub>
    </td>
  </tr>
</table>

### 七套宋式美学主题（三器物材质 + 三宋画画境 + 动态长卷）

<table>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/ruyao.webp" alt="汝窑 · 天青开片" />
      <br />
      <b>汝窑 · 天青开片</b>（浅色）<br />
      <sub>天青瓷釉 <code>#eef3f0</code> · <code>#2e6059</code> · <code>#825e2c</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/sunbeam.webp" alt="窗棂 · 竹影斜阳" />
      <br />
      <b>窗棂 · 竹影斜阳</b>（浅色）<br />
      <sub>暖白宣纸 <code>#f6f3eb</code> · <code>#8f4a30</code> · <code>#865c26</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/inkwash.webp" alt="烟岚 · 远山归舟" />
      <br />
      <b>烟岚 · 远山归舟</b>（浅色）<br />
      <sub>棉宣花青 <code>#f3f5f7</code> · <code>#395672</code> · <code>#8c5042</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33.3%">
      <img src="assets/tenmoku.webp" alt="建盏 · 曜变兔毫" />
      <br />
      <b>建盏 · 曜变兔毫</b>（深色）<br />
      <sub>玄黑曜变 <code>#171b1e</code> · <code>#86bcc2</code> · <code>#cfa972</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/kintsugi.webp" alt="金缮 · 乌漆流金" />
      <br />
      <b>金缮 · 乌漆流金</b>（深色）<br />
      <sub>乌漆流金 <code>#1b1917</code> · <code>#d4ad6a</code> · <code>#e2c388</code></sub>
    </td>
    <td align="center" width="33.3%">
      <img src="assets/dusk.webp" alt="暮岚 · 荷塘晚照" />
      <br />
      <b>暮岚 · 荷塘晚照</b>（深色）<br />
      <sub>暮紫藕荷 <code>#1e1b26</code> · <code>#d8a6ae</code> · <code>#ddb98a</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <img src="assets/qingming.webp" alt="清明上河图 · 汴河长卷（动态）" />
      <br />
      <b>清明上河图 · 汴河长卷</b>（浅色 · 动态长卷）<br />
      <sub>古绢石绿赭金 <code>#f4efe2</code> · <code>#355f4e</code> · <code>#845822</code> · 朱印 <code>#963125</code></sub>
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
帮我安装插件「知韫 (Zhiyun)」：
1. 将 https://github.com/gongzhiyun/zhiyun.git 克隆到 ~/.gemini/config/plugins/agy-tools（确保 plugin.json 在目录第一层）。
2. 检查节点环境是否为 Node.js 22.5+，并运行 node --test usage.test.mjs 验证。
3. 如果当前是 macOS，运行 `node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher` 在 ~/Applications/ 创建「Antigravity (知韫).app」启动器（自动实体拷贝应用图标、签名并刷新图标缓存，且已打开未带调试参数时会自动优雅重启）。
```

安装完成后：
1. 在左侧 **自定义 → 插件（Customizations → Plugins）** 确认 **Zhiyun** 已启用（若右侧面板暂未接入数据，在 MCP 设置中刷新 `agy-tools_zhiyun` 或重启一次应用即可）。
2. **启用主窗口增强**（顶栏胶囊、容量环、实景壁纸、字体）：macOS 可直接点击知韫面板顶部的**「重启并启用」**按钮，或直接打开 `~/Applications/Antigravity (知韫).app`；Windows 可为 Antigravity 快捷方式追加启动参数 `--remote-debugging-address=127.0.0.1 --remote-debugging-port=0`。

### 方式二：手动终端安装

将仓库克隆到 Antigravity 的全局插件目录，确保 `plugin.json` 位于第一层：

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

如需启用 macOS 主窗口实时顶栏、容量环、实景壁纸与字体，可一键生成带图标的智能启动器（推荐）：

```sh
node ~/.gemini/config/plugins/agy-tools/server.mjs --install-launcher
```

或按 `⌘Q` 完全退出 Antigravity 后在终端执行：

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> - 调试端口仅绑定本机 `127.0.0.1`，且随 Antigravity 退出自动关闭。
> - 直接点击原版图标启动时，侧栏「知韫」用量面板与原生配色依然可用；顶栏条、容量环、主窗口壁纸与字体需要带上述参数启动。
> - 插件启用、停用与管理均可在 Antigravity 左侧 **自定义 → 插件** 中随时切换。

### 更新与卸载

- **更新**：在插件目录执行 `git pull`（或直接对 Antigravity 说「更新 `~/.gemini/config/plugins/agy-tools` 里的知韫插件」），然后在 MCP 设置中刷新 `agy-tools_zhiyun`（或重启 Antigravity）。
- **卸载**：如需恢复安装前的 Antigravity 主题配色，请先在「主窗口主题」点击**「还原原主题」**，再在 **自定义 → 插件** 中卸载或删除 `~/.gemini/config/plugins/agy-tools`。

---

## 功能详解

### 顶栏实时胶囊与宋式微面板（Live HUD）
顶栏每秒更新一次。六套主题的波形都使用当前主题的强调色，展开的微面板和输入框底色一致。顶栏显示生成计时、首字延迟（TTFT）与缓存命中率，超窄窗口只保留波形。点击可展开微面板。
- **核心概览与趋势微曲线**：顶部显示宋体标题、当前模型徽标、弱化单位字重的本会话累计 `输入 / 思考 / 输出` 三元组、缓存命中条与参考费用；下方内置 **24px Sparkline**，可一键切换近 14 步「首字延迟 / 缓存命中率」曲线并对照均值。
- **子智能体实时家族条与上下文续航**：当主会话派生子智能体或 Swarm 任务时，自动呈现 `.hero-family` 实时家族条（含运行状态指示点、角色分布、子智能体增量费用与家族总费用）；当上下文压力升高时自动浮现续航提醒条（`上下文 XX% · 约剩 N 轮 · 建议 /compact`）。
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
1. 选一幅日间或夜间小景，切换顶部的「首页」和「对话」查看效果。主景在右侧，对话页会淡化正文下方的笔墨。
2. 背景图选「随主题」即可显示小景。也可以选「纯色」或「自选图片」（支持本机 JPG、PNG 和 WebP，应用时会在插件数据目录另存为 `wallpaper.webp`，原图不变）。拖动滑块调整不透明度。切换字体会同步到主窗口、面板和顶栏 HUD。
3. 点击「应用到 Antigravity」立即生效；点「还原原主题」移除壁纸并恢复首次应用前的配置。
4. 弹窗内实时展示主窗口连接状态（已同步顶栏 / 连接中 / 仅面板），悬停可查看本机 CDP 端口、已挂载窗口数与自动自愈/重连计数；宿主热更新或界面重绘后自动检测并重新注入。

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

- **Antigravity 升级后顶栏、壁纸或字体没出现？**  
  应用自动热更新重启时可能未携带调试参数。按 `⌘Q` 完全退出后，再次通过带 `--remote-debugging-port=0` 的命令或启动器打开即可；若仅为宿主 DOM 重绘或端口切换，知韫会在数秒内自动自愈重连。
- **如何排查本机日志、Hub 或主窗口连接状态？**  
  可在终端运行内置结构化诊断命令（全程只读且不含隐私路径或对话正文）：
  ```sh
  node ~/.gemini/config/plugins/agy-tools/server.mjs --diagnose
  ```
  或将鼠标悬停在「主窗口主题」右上角的连接状态徽标上查看端口、挂载窗口数与自愈计数。
- **远程 SSH 窗口中如何启用完整功能（含顶栏实时监控与容量环）？**  
  1. 本机以调试参数启动并安装知韫后，远程 SSH 窗口会自动生效**宋式主题 CSS、实景壁纸与字体**。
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
| `dashboard.html` | 单文件宋式通栏用量面板（宣纸微纹、平衡 KPI 轨、水墨趋势与均值线、三栏诊断洞察、吸顶表头多级家族树、自适应下拉与六主题工作室，全内联且兼容严格 CSP） |
| `widgets.mjs` | 顶栏紧凑实时胶囊、随主题联动的深墨宣纸 HUD 弹层（含 Sparkline、子智能体实时条、轮次分组与上下文续航提醒）及分段上下文容量环（零 Node 依赖） |
| `desktop.mjs` | 本机 CDP 端口热发现（本地与远程 SSH 窗口）、状态机串行收敛、延迟窗口热晋升、隔离世界注入与 DOM 自动自愈桥 |
| `usage.test.mjs` | 基于 `node:test` 的 44 项自动化测试，覆盖计价、思考拆分、缓存断点、趋势环比、子智能体家族归因、启动器安装、桌面自愈、配置回滚、多深色与字体预设同步校验 |

运行测试与语法检查：

```sh
node --check server.mjs updater.mjs usage.mjs widgets.mjs desktop.mjs scripts/version.mjs usage.test.mjs
node --test usage.test.mjs
```

欢迎阅读 [Wiki 文档中心](https://github.com/gongzhiyun/zhiyun/wiki)（含启动器制作、色板遮罩、计价原理与排障手册）、[贡献指南 (CONTRIBUTING.md)](CONTRIBUTING.md)、[更新日志 (CHANGELOG.md)](CHANGELOG.md) 与 [安全与隐私策略 (SECURITY.md)](SECURITY.md)。

---

## 致谢与协议

- 会话统计参考 [ccusage](https://ccusage.com/guide/session-reports)，费用来源设计参考 [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking)，上下文容量环参考 [Antigravity Usage Monitor](https://github.com/yuhuan-dev/antigravity-usage-monitor)。本机运行不依赖上述项目。
- 官方文档：[Antigravity 插件安装说明](https://antigravity.google/docs/plugins/) · [MCP Apps 运行环境](https://antigravity.google/docs/mcp-apps/)
- 许可协议：[MITNC-1.1 (MIT + No Capture License)](LICENSE)（源码可用，非 OSI 开源协议）

<details>
<summary>七套宋式主题壁纸的视觉构思与来源</summary>

三套器物材质（汝窑、建盏、金缮）采用博物馆平面微距视角，三套宋画画境（窗棂、烟岚、暮岚）采用宣纸光影与南宋院体绢本设色，第七套动态长卷（清明上河图）取材自北宋张择端公版原卷《清明上河图》汴河虹桥与百舸连续段落。全部画面均在阅读主区保留大面积留白以护眼，无题字、边框或水印。静态主题成图为 1664 × 936 WebP，动态长卷为 2808 × 936（精确 3:1 无缝循环）WebP。

**[汝窑 · 天青开片](assets/ruyao.webp)**

北宋汝窑天青釉莲瓣温碗博物馆级微距特写。左半为素净柔润的雨过天青雾光留白，右侧舒展出温润如玉的莲花口沿与微露香灰胎边，积釉深处透出清透蝉翼冰裂纹与一缕游丝香槟金丝。

**[窗棂 · 竹影斜阳](assets/sunbeam.webp)**

手工暖白桑皮宣纸纤维底色，午后斜阳自右上洒入。宋式步步锦木构窗棂光影柔焦铺展，与多层虚实相生的疏竹清影在暖金光池中错落交叠。

**[烟岚 · 远山归舟](assets/inkwash.webp)**

南宋马夏边角水墨山水，素绢冷雾设色。右侧远山以花青淡墨破墨退入云岚，苍松危石轻笼雾霭，一叶淡赭蓬舟与戴笠渔翁独行于大面积静水留白之中。

**[建盏 · 曜变兔毫](assets/tenmoku.webp)**

南宋建窑曜变天目黑釉微距，取「碗中宇宙」之意境。左半为镜面般沉静的玄黑铁釉，右侧釉层深处流淌出孔雀天青、窑变靛蓝与古铜金星云般的曜变流光。

**[金缮 · 乌漆流金](assets/kintsugi.webp)**

古法推光乌漆（黑大漆）微距，左半温润静谧。右侧一道优雅曲折的自然裂脉以哑光消粉泥金平嵌修补，向边缘生出游丝细金支脉，主脉旁轻撒微茫梨地金粉雾。

**[暮岚 · 荷塘晚照](assets/dusk.webp)**

深暮紫老绢没骨荷影。右侧一朵温润微光的白粉玉荷与高挑花苞静立暮色，石青石绿没骨荷叶边缘融于暮绢并勾以泥金细脉，水底仅以两缕极简玫瑰金细涟承托晚照余韵。

**[清明上河图 · 汴河长卷（动态）](assets/qingming.webp)**

取材自北宋张择端《清明上河图》（故宫博物院藏本，公共领域图像来源：[Wikimedia Commons — Alongtheriver QingMing.jpg](https://commons.wikimedia.org/wiki/File:Alongtheriver_QingMing.jpg)）汴河漕运与虹桥盛景连续段落。经古绢光学提亮还原至 `#f4efe2` 素绢留白，顶部以宋画云岚波纹柔和羽化，首尾经晨雾无缝衔接为 `2808 × 936`（精确 3:1）循环长卷，并叠加视差晨雾、乌篷行舟、轻舟、水面微澜与剪影春燕（全面响应系统减少动态效果偏好）。

</details>
