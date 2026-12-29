# Changelog / 更新日志

All notable changes to **Zhiyun (知韫)** are documented in this file.  
本项目采用 [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) 风格记录主要版本变更。

## [1.17.4] - 2026-12-29

### Fixed / 修复
- **降低主题空闲时的渲染开销**。主窗口、知韫面板和主题预览保留六套静态背景与琉璃光斑，移除持续漂移和呼吸效果。《清明上河图》每秒最多更新 8 次，窗口失焦或页面隐藏时暂停。

## [1.10.0] - 2026-12-16

### Added / 新增
- **新增「杏雨」「雪霁」两套四季宋式主题与 16:9 实景壁纸**（Apricot & Snow Song Themes）：在原有「汝青」「秋山」「松烟」基础上新增春季「杏雨 · 杏花春雨」（`assets/apricot.webp`，暖绯宣纸 `#f7f1ef` / 胭脂 `#9a3f4a` / 缃金 `#a8743a`）与冬季「雪霁 · 断桥残雪」（`assets/snow.webp`，雪素 `#eef1f4` / 黛蓝 `#34557a` / 绛红 `#8f4a3c`），主题工作室升级为五栏画廊并同步面板独立换肤与壁纸遮罩校验。
- **macOS 一键重启启用与实景图标启动器生成**（One-Click macOS Relaunch & Launcher Installer）：`server.mjs` 新增 `--install-launcher` CLI（实体拷贝应用图标、自动签名并刷新 LaunchServices 缓存，在 `~/Applications/` 创建 `Antigravity (知韫).app` / `Antigravity (Zhiyun).app`）以及面板顶部「重启并启用」快捷动作，免去手敲调试参数。

### Changed / 优化与调整
- **宋式美学全链路打磨（看板与实时 HUD）**（Song-Aesthetic Visual Overhaul）：
  - **看板画卷**：为概览画卷与明细账本卡片叠加轻量宣纸微纹（不铺满 `body`，滚动无噪点爬行）；将分区标题与空状态题词升级为宋体层级体系并配倾斜朱砂「韫」印；趋势图新增**水墨晕染面积滤镜（`#trInk`）**与**金色虚线均值参考线**；表格表头改为 `position: sticky` 滚动吸顶（配合 `ResizeObserver` 动态对齐顶栏高度与 `.ledger` `overflow: clip`），费用列弱化 `$` 符号并在金额达到 `$10` 后收拢为两位小数；诊断洞察三栏空态与底栏齐平，补齐首次加载与 HUD 翻页水墨骨架屏，主题化页面 `::selection` 与滚动条色。
  - **实时 HUD 与容量环**：顶栏微面板改用随当前宋式主题联动的深墨宣纸色板（天青 / 藕荷 / 竹青 / 缃金）、弱化单位字重与更克制的动效，按轮次分组展示调用记录并配左侧细线与朱砂印落款；在浅色宿主下自动切换柔和的主题染色投影；输入框容量环常态下按上下文类别分段着彩，达到 80%/95% 切为单色预警弧。
- **重构遗留标识符并更新双语文档与预览图**：将代码与样式中遗留的 `guanlan` / `--gl-*` 标识符统一收拢为 `zhiyun` / `--zy-*`；重拍 4 张高分 WebP 预览图（含五套宋式主题工作室、水墨趋势与轮次分组 Live HUD），并同步补全双语 README 五主题画廊与 34 项单测说明。

### Fixed / 修复
- **修复未拆分思考 Token 误显为 `0`**：对 Anthropic/Claude 与仅账本记录未单独汇报思考 Token 的调用统一显示「—」，避免误导为 0 思考。
- **修复实时 HUD 计时格式与窄列重叠**：运行计时自动按 `Xs` / `Xm XXs` / `Xh XXm XXs` 格式化；加宽 HUD 弹层至 496px 并调整列宽避免轮次徽标与 Token 三元组碰撞。
- **修复 `/compact` 压缩后续航估算与提醒阈值**：上下文压缩后立即重置旧增速基线，并按实际占用率门控「建议 `/compact`」提示，消除低占用误报及容量浮层底栏文本覆盖。
- **加固简体中文汉化保护范围**：保护 `/compact` 等斜杠命令、自动补全菜单与待发送消息队列不被误译，细化多义词上下文匹配；全量单元测试扩充至 34 项。

## [1.9.0] - 2026-12-15

### Added / 新增
- **缓存断点雷达、工具/MCP 热点与高频文件洞察**（Cache Breakpoint Radar & Tool/MCP/File Hotspots）：`usage.mjs` 新增纯函数 `detectCacheBreaks()`（在模型/会话过滤前基于完整会话时序识别缓存骤降与大上下文冷启动，自动归因为 `compact` / `model_switch` / `ttl` / `prefix_change` / `cold_start`）与 `buildInsights()`（汇总工具失败热点、MCP 服务分布与短基名脱敏高频读写文件）；`server.mjs` 新增 `scope=cache_breaks` 筛选并在 `open_usage` 摘要中透出断点与失败洞察；`dashboard.html` 在缓存命中率 KPI 卡增加 `N 处断点` 一键筛查徽章、新增可折叠的三栏宋式通栏「诊断洞察」面板（对齐垂直刻度轨、零嵌套边框），并在调用树与步骤抽屉中标记断点徽章与原因说明横幅。
- **宋式趋势图、昨日环比与实时 HUD 极光微曲线/上下文续航**（Song-Scroll Trend Ribbon, Yesterday Deltas & Live HUD Sparkline/Pace）：`usage.mjs` 新增 `buildTrend()`（今日分时 / 近 7 天 / 近 30 天连续分桶费用、命中率与断点统计）、`buildComparison()`（今日较昨日费用百分比与命中率 pp 变化）以及 `pageLiveUsage()` 的近 14 步极光曲线序列 `spark` 与上下文增长速率/剩余轮次估算 `capacity.pace`（自动忽略 `/compact` 后回落）；`dashboard.html` 新增纯内联 SVG 宋式趋势丝带（支持柱条悬停/聚焦实时读数，今日默认折叠、7/30 天自动展开）与 KPI 环比胶囊；`widgets.mjs` 在顶栏流光弹层新增可切换 `首字 / 命中` 的 24px 极光 Sparkline、上下文高压续航提示条，以及输入框容量环「约 N 轮 / 建议 /compact」提示。
- **主会话 + 子智能体家族账单归因**（Parent + Subagent / Swarm Family Bill Attribution）：`usage.mjs` 扩展 `sessionNames()` 读取 `parent_conversation_id`（含循环引用保护与多级祖先归集），`buildTree()` 将子智能体折叠归属至主会话并按完整家族账单汇总排序与分页，支持主会话家族筛选、单个子智能体聚焦、嵌套子智能体按需懒加载展开以及 `scan(since, Set)` 多会话合并扫描；`dashboard.html` 新增主会话 `含 N 子智能体` 一键展开标签、`子智能体汇总` 行（含费用占比与角色分布）、居中对齐的多级树引导线及家族分组缩进会话下拉框；`widgets.mjs` 在顶栏弹层新增实时 `.hero-family` 子智能体家族账单条（含运行中脉冲状态与增量/家族总费用）；`server.mjs` 在 `open_usage` 摘要与结构化输出中附带脱敏 `subagents` 汇总。

### Changed / 优化与调整
- **宋式通栏画卷美学升级与视觉校准**（Song-Scroll Overview Folio & Visual Polish）：将时段与筛选控件置顶，把四栏 KPI、趋势丝带与诊断洞察整合进同一块带青金微光顶边的宋式通栏容器（消除多层叠盒感）；四栏 KPI 统一对齐底部刻度轨并补齐主会话/子智能体费用占比条与内置/MCP/失败三段工具条；趋势图升级为全宽 `1080×134` 平滑单调三次贝塞尔曲线、圆角金柱与不与折线重叠的基线金菱形断点标记；多级树引导线与胶囊徽标光学高度全局校准。
- **全量自动化测试扩充至 29 项**：`usage.test.mjs` 新增缓存断点归因、跨模型切换保护、路径隐私脱敏、趋势与昨日环比、Sparkline 与续航估算、多级子智能体家族账单归因、父链循环保护及多会话 `Set` 扫描单元测试。

## [1.8.1] - 2026-12-15

### Added / 新增
- **结构化桌面连接诊断**（Structured Desktop Diagnostics）：`node server.mjs --diagnose` 现补充 `desktop` 字段（检测 `DevToolsActivePort` 状态、CDP 可达性、本地 Hub 端口与挂载目标统计，全程不含隐私路径或会话内容）；`viewSettings` 透出 `desktopStatus`，看板设置页新增「主窗口连接中 / Connecting」状态与含端口、窗口数及自愈/重连计数的悬停诊断提示。

### Changed / 优化与调整
- **桌面挂载韧性与 DOM 自动自愈**（Desktop Attachment Resilience & Self-Healing）：重构 `desktop.mjs`，支持 `DevToolsActivePort` 变更自动切换并清理旧端口连接、主动回收 `/json/list` 消失目标、为 WebSocket 握手与 CDP 请求增加超时兜底；移除启动期探针永久拉黑上限并支持延迟就绪窗口的 `promoteLocalHub()` 原地热晋升；统一复用 `usage.mjs` 的 `discoverDaemonClients()` 发现本地 Hub 端口；将 `apply()` 改为 `desired` vs `applied` 串行收敛并校验全部注入脚本返回值，配合 `checkHealth()` 与 `window.guanlanChinese.alive()` 实现宿主重绘或升级后的 DOM/上下文自动自愈。
- **高频刷新性能优化与长跑内存管控**（Refresh Speedup & Bounded Caches）：`usage.mjs` 新增 `createHubIndex()` 对失效历史 `hub_*.json` 端口实施渐进冷却退避（`15s → 30s → 60s → 120s`，新 `csrfToken` 立即跳过冷却）并缓存 daemon JSON 解析结果；`scan()` 按请求时间窗对陈旧会话文件做 `mtime` 剪枝（保留账本引用会话完整性）并为 `files` 缓存增加 96 文件 LRU 上限；`sessionNames()` 增加基于 `.db` / `.db-wal` 状态戳的 SQLite 查询缓存。

### Fixed / 修复
- **跨平台路径与全量单元测试全绿（25/25）**：`appDataDir()` 按目标 `platform` 显式区分 `path.win32` 与 `path.posix`；`configure()` 原子回滚测试改用跨平台临时路径目录占位验证，消除 Windows 下的 POSIX 权限与路径分隔符差异，并补充 6 组覆盖桌面连接状态机、自愈、死端口退避与日志剪枝缓存的单元测试。

## [1.8.0] - 2026-12-15

### Added / 新增
- **会话 → 轮次 → 步骤三级层级调用面板**（Session → Turn → Step 3-Tier Tree View）：`usage.mjs` 与 `server.mjs` 新增 `view=tree` 三级聚合与按需展开接口（完整保留 `view=flat` 向后兼容），支持按会话分页、跨三级统一排序（最新 / 最早 / 费用 / 耗时）以及子智能体无轮次与仅账本记录的准确归组；`dashboard.html` 重构为带结构参考线的三级树表，提供表头一键「全部收起 / 展开会话」、会话快速聚焦漏斗、步骤抽屉路径面包屑及窄屏嵌套缩进卡片。
- **远程 SSH 窗口同步与回环遥测桥**（Remote SSH Sync & Authenticated Loopback Telemetry Bridge）：自动将宋式主题 CSS、实景壁纸与简体中文汉化同步至远程 SSH 窗口；新增默认关闭、仅绑定 `127.0.0.1` 且强制 256 位 Bearer Token 校验的可选回环遥测桥（`--bridge-init` / `--bridge-add` / `--bridge-off`），自动探测远程 SSH Hub 环境变量与 daemon JSON 以补全思考 Token、顶栏实时监控与输入框容量环。

### Changed / 优化与调整
- **顶栏紧凑多彩胶囊与独立流光微面板（HUD）**（Compact Titlebar Capsule & Vibrant Live HUD）：重构 `widgets.mjs`，顶栏胶囊精简为五色动态波形、仅生成中出现的 `运行中 Xs`、首字延迟（TTFT）与缓存命中率；顶栏与弹出层采用独立于主窗口主题的流光深曜多彩配色，突出动态与简要浏览（顶部流动棱镜光条、状态胶囊、模型徽标、多彩分色 `输入 / 思考 / 输出` 三元组、流光命中进度条、累计费用与可点击展开一行彩色微详情的活动流）；`pageLiveUsage` 新增整会话汇总与跨页轮次汇总。
- **汉化引擎大幅扩展与纯英文品牌切换**（Expanded zh-CN Dictionary & English Branding）：`zh-cn.mjs` 界面词典扩展至 3,250+ 条并强化 DOM 翻译覆盖率；英文模式下 `plugin.json`、侧栏标题与界面元数据统一为纯英文 `Zhiyun`。

### Fixed / 修复
- **修复暗色模式下筛选下拉列表白色背景问题**：将用量面板 4 个原生 `<select>` 筛选器升级为自适应亮/暗主题的自定义下拉菜单（支持键盘导航、`listbox` 无障碍属性与视口边界避让），并补充暗色兜底样式。
- **修复远程 SSH 遥测桥首次拉取与思考 Token 探测**：将远程桥首次请求超时放宽至 3.5 秒，完善远程 SSH Hub 环境变量与 daemon JSON 自动发现逻辑。
- **打磨细节与扩充自动化测试**：修复窄屏卡片左边框重复、末步参考线悬挂及弹出层估算符号 `~` 意外换行问题；在 `usage.test.mjs` 新增三级树聚合、跨页轮次汇总、远程桥鉴权及 `dashboard.html` 脚本语法校验测试。

## [1.7.1] - 2026-12-14

### Added / 新增
- **三套全新宋式实景壁纸与主题工作室**（Theme Studio & Triptych Wallpapers）：重绘 16:9「汝青 · 雨过天青」「秋山 · 秋山暮霭」「松烟 · 松烟月色」实景 WebP 壁纸，重新校准三套色板并全部通过 WCAG AA+ 对比度校验；弹窗新增可交互「首页 / 对话」微缩预览、动态主色调光晕与自选图片上传。
- **实时思考 Token 补全与统一三元组展示**：通过本机 Hub `GetCascadeTrajectoryGeneratorMetadata` 增量补全 `thinkingOutputTokens` / `responseOutputTokens`（含 proto3 零值反推），所有界面统一以垂直对齐的 `输入 / 思考 / 输出`（`k` / `M` 单位）展示，不再统计总 Token。
- **模块化拆分与零依赖测试套件**：将原 `zh-cn.mjs` 按职责拆分为 `zh-cn.mjs`（汉化词典）、`widgets.mjs`（顶栏与容量环组件）、`desktop.mjs`（CDP 桥接）；新增基于 `node:test` 的 `usage.test.mjs`（覆盖计价、Token 拆分、耗时排序、配置原子回滚与主题/遮罩同步校验）。
- **开源文档与 CI**：新增中英双语 `README.md` / `README.en.md`、MIT `LICENSE`、`CONTRIBUTING.md`、`SECURITY.md`、GitHub Issue 模板与 GitHub Actions 自动测试工作流。

### Fixed / 修复
- **消除未计价漏算**：兼容 `-tiered` 模型后缀并归并显示名；缺少 `model` 字段的 `/compact` 上下文压缩（`CHECKPOINT`）步骤自动沿用同会话前序模型估算费用。
- **修复「耗时最长」排序与大历史补全**：`sort=duration` 改为读取合并后的实时耗时；`hydrateSessions` 倒序优先补全最新会话并消除 `usageAsync` 重复全量扫描；`conversationUsage` 增加单会话快速扫描路径（提速约 10 倍）。
- **加固可靠性与安全写入**：修复 CDP `Runtime.evaluate` 异常导致进程崩溃的问题，增加 1 秒轮询防重入锁；`preferences.json` 损坏或非法字段自动回退安全默认值；`configure()` 写入 `config.json` 失败时自动回滚 `preferences.json`；对齐 `fmtTok` 进位边界与顶栏未计价提示。
