# 知韫 (Zhiyun)

面向 Antigravity Desktop 的零依赖本机插件：在聊天窗口顶栏实时显示调用延迟、缓存命中率、速度与参考费用，在输入框旁展示上下文容量，提供跨会话用量监测面板，并内置三套宋式实景主题与主窗口简体中文汉化，全程本机运行，无需 API 密钥。

## 安装与启动

需要支持 `node:sqlite` 的 Node.js（22.5+）与 Antigravity App 2.34+（当前在 macOS 2.40.0 上验证），无需安装任何 npm 依赖。

1. 将仓库克隆到 Antigravity 的插件目录（确保 `plugin.json` 位于插件目录第一层）：

```sh
git clone https://github.com/gongzhiyun/zhiyun.git ~/.gemini/config/plugins/agy-tools
```

2. 若需启用 macOS 主窗口实时顶栏、容量环、实景壁纸与汉化，按 `⌘Q` 完全退出 Antigravity 后，用带本机调试参数的命令启动（也可封装为 `~/Applications/Antigravity (知韫).app` 启动器）：

```sh
open /Applications/Antigravity.app --args --remote-debugging-address=127.0.0.1 --remote-debugging-port=0
```

> 直接通过原版图标启动时，侧栏的「知韫」用量面板与原生配色主题依然可用；本机调试端口仅监听 `127.0.0.1`，随应用退出关闭。

## 从顶栏查看实时调用

顶栏每秒检查当前会话，显示最近一次调用的首 Token 延迟、缓存命中率、平均输出速度和参考费用。运行中会显示动态波形和本轮计时，调用结束后更新读数。等待本机返回指标时，缺失值显示「—」。窗口变窄时会依次隐藏费用、速度和文字标签，点波形仍可查看明细。

点击顶栏指标，原地展开本会话的调用明细。最新一条默认展开，点其他行切换，可查看模型、耗时、Token 构成、工具和文件。底部箭头可翻页。再点顶栏、按 Esc 或点击空白处收起。

## 查看会话容量

在已有回复的会话中，把鼠标移到发送键旁的小环上，或点击固定展开。按 Esc 或点击其他位置收起。小环到 80% 变为琥珀色，到 95% 变为红色。用 Mac 上的「Antigravity (知韫)」入口启动后，才会显示这个按钮。

容量取自 Antigravity 本机服务最近一次模型请求的上下文估算和窗口上限。小环和分段条表示已用量占窗口上限的比例，各项百分比表示该项占已用量的比例。悬停可看精确 Token 数。消息、系统工具、MCP 工具、技能、系统提示词、规则、插件和子智能体按实际返回的类别展示，未细分的用量合为「其他」。压缩或切换模型后，等下一次请求更新估算。没有容量数据时，调用记录和费用仍可查看。

## 跨会话查找调用

需要跨会话筛选或设置主题时，从 Antigravity 左侧「插件」打开「知韫」。面板可见时每 2 秒读取一次本机记录，默认把最新调用放在第一行。新记录会短暂高亮，当前页内已展开的调用保持展开。

- **按名称查找**　选择今日、近 7 天或近 30 天，可按会话名和模型筛选。名称来自 Antigravity 的会话索引，重名时附上日期和时间。没有独立标题的子会话显示父会话名和子智能体名。仅剩账本记录或无法读取标题时显示「历史会话」和日期时间。
- **查看详情**　每行显示时间、会话名与模型、输入 / 思考 / 输出、缓存命中率、耗时、工具次数和参考费用（不汇总总 Token）。展开一行查看完整会话名称、计价来源、未缓存输入、缓存读取、首字延迟、输出速度和可用的工具、MCP 与文件记录。点展开区域的会话名称可筛选该会话。
- **排查异常**　可筛选「工具失败」「仅 MCP」或「有写入」，也可按费用或耗时排序。
- **切换语言**　右上角的翻译图标可切换简体中文与英语。

## 给知韫换色

点右上角的双色圆点，选择「汝青」「秋山」或「松烟」。汝青以雨过天青的冷调青瓷与松石灰配晨雾水廊，秋山以暖宣纸米与秋银杏金配暮霭湖亭，松烟以普鲁士靛青与月白配灯影水榭。面板的背景、文字、缓存命中条和状态提示会一起换色。开启系统「减少动态效果」可停用新记录高亮动画。

知韫默认跟随通过「主窗口主题」应用的配色。单独选择知韫配色后，插件会记住选择，Antigravity 的配色、壁纸和不透明度保持原样。选「跟随主窗口主题」可重新同步配色。

## 为 Antigravity 设置主题和背景

1. 在知韫右上角打开「主窗口主题」。窄侧栏中点山景图标。
2. 选择「汝青 · 雨过天青」、「秋山 · 秋山暮霭」或「松烟 · 松烟月色」。前两套使用浅色模式，松烟使用深色模式。顶部交互式预览窗口可实时切换「首页」与「对话」视图，直观查看正文阅读区的柔和淡化效果。
3. 背景图选「随主题」使用配套实景，选「纯色」关闭图片，或点「自选图片」使用本机 JPG、PNG 或 WebP。拖动不透明度滑块查看预览。
4. 点击「应用到 Antigravity」。打开「新建对话」看首页背景，已有对话的正文区域会自动淡化背景。主题也会调整主窗口的配色、标题字体、输入框与侧栏。点「还原原主题」可移除壁纸并恢复首次应用前的设置。

自选背景仅在应用后保存在本机插件数据目录的 `wallpaper.webp`，下次选用新图会替换这个副本，原图保持不变。

## 在 Mac 上启用顶栏、容量环、主窗口壁纸和汉化

按 ⌘Q 完全退出 Antigravity，再打开个人应用程序目录里的 `~/Applications/Antigravity (知韫).app`。以后冷启动也用这个入口。知韫默认使用简体中文，记住上次的语言选择。点「主窗口主题」里的 English 可即时还原主窗口的原文。

知韫通过本机随机调试端口连接 Antigravity 的主窗口。端口只监听 127.0.0.1，应用退出时关闭。直接用原版图标冷启动时，调用明细和原生配色仍可用。实时顶栏、会话容量环、主窗口壁纸、额外样式和汉化需要从知韫入口启动。

主窗口汉化由知韫的 `zh-cn.mjs` 在本机完成，无需旧汉化补丁或 Context Viewer。覆盖侧栏、对话操作、处理用时、上下文容量、模型与权限选择、设置、插件管理和自动化等界面。动态加载的按钮、提示和用量数字会随界面更新。项目名、会话名、消息正文、代码和终端输出保留原文。macOS 原生菜单、SSH 连接窗口、第三方嵌入页面和词表尚未收录的文案仍使用原文。

## 数字如何计算

**Token 统计**　以「输入 / 思考 / 输出」形式合并呈现，不计算总 Token。其中输入包含未缓存输入与缓存读取；记录含思考 Token 拆分时，输出仅计入正文响应部分，未拆分的原生日志思考位显示「—」。**缓存命中率**为缓存读取量除以全部输入量，跨调用汇总时先加总输入再计算比率。没有输入时显示「—」。

时间按本机自然日计算，包含今天。统计覆盖有 Token 数的步骤，包括上下文压缩。模型筛选可细分推理强度。

**数据来源**　只读查询 `~/.gemini/antigravity/conversation_summaries.db` 的会话标题、子智能体名称和父会话关系。调用数据读取 `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl`，缺少时读取同目录的 `transcript.jsonl`。若本机已有 Context Viewer 的 `~/.gemini/antigravity/pricing_ledger_v1.json`，再合并已结算的记录。按会话和步骤去重，优先使用原生日志的数字和时间。时间前的「≈」表示暂用账本写入时间，当天和分时统计可能随时间修正。

**参考费用**　优先使用本机账本的美元金额。两处都有同一步骤时，未缓存输入、缓存读取和输出需分别一致，才会关联账本数据。费用前的「~」表示估算。缺少账本金额时，按各类 Token 量分别乘以公开标准单价再求和；`-tiered` 变体按对应基础模型单价估算，缺少模型字段的上下文压缩步骤沿用同会话上一次调用的模型估算。模型仍无法匹配时显示「—」，总费用只累加已计价部分。参考费用未核对账户折扣、订阅额度或独立工具收费，实际扣费以服务商账单为准。

内置单价取自 [Google Gemini](https://aistudio.google.com/docs/pricing) 和 [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) 的标准 API 定价，核对日期为 2026 年 12 月 14 日。单位为美元／百万 Token。

| 模型 | 未缓存输入 | 缓存读取 | 输出 |
| --- | ---: | ---: | ---: |
| Gemini 4 Neon | 3 | 0.15 | 15 |
| Gemini 4 Hydrogen | 1.5 | 0.075 | 7.5 |
| Gemini 4 Carbon、Argon | 4 | 0.20 | 20 |
| Claude Opus 5.5 | 4 | 0.20 | 20 |

**耗时与速度**　当前会话的首 Token 延迟和流式输出耗时取自 Antigravity 本机服务。平均速度按输出 Token 除以两段耗时之和计算。已有账本时可补充历史调用的耗时、速度和思考 Token。

**工具记录**　只有账本时，工具数显示「—」。MCP 是工具调用的子集。工具结果根据同次调用后连续的结果步骤匹配。「已启动」只说明日志记录了启动事件。

**文件操作**　从 read_file、write_file、edit_file、fast_apply_edits 和 fast_quick_outline 的明确文件参数统计，按规范化路径去重。读写次数按工具请求计，包括失败尝试，同一次批量操作里的同一文件只计一次。命令和搜索的间接影响不计入。插件只在本机内存中处理路径，面板显示文件名，同名文件附上一级目录。面板不接收完整路径、命令参数、文件正文或对话正文。提供给对话的用量摘要仅含统计数字。

会话统计参考 [ccusage](https://ccusage.com/guide/session-reports)，费用来源参考 [Langfuse](https://langfuse.com/docs/observability/features/token-and-cost-tracking)，会话容量显示参考 [Antigravity Usage Monitor](https://github.com/yuhuan-dev/antigravity-usage-monitor)。本机运行不需要安装这些项目。

主题、语言偏好和原配色保存在插件数据目录的 `preferences.json` 中。只有应用或还原主窗口配色会改动 `~/.gemini/config/config.json` 的主题字段。移除插件前如需恢复原配色，先点「还原原主题」。

## 开发与测试

仓库采用纯 ESM 零依赖结构：

- `server.mjs`：MCP 服务器、主题配置读写与主窗口 CSS 注入
- `usage.mjs`：本机日志/账本解析、模型计价与 Token 统计
- `dashboard.html`：单文件跨会话用量面板与主题工作室弹窗
- `zh-cn.mjs`：主窗口简体中文词典与 DOM 翻译器
- `widgets.mjs`：顶栏实时调用条、调用明细弹窗与上下文容量环
- `desktop.mjs`：macOS 本机 CDP 发现与 WebSocket 通信桥

运行自动化测试：

```sh
node --test usage.test.mjs
```

[Antigravity 插件安装说明](https://antigravity.google/docs/plugins/) · [MCP Apps 面板和运行环境](https://antigravity.google/docs/mcp-apps/) · [MIT License](LICENSE)

<details>
<summary>三幅壁纸的生成提示词</summary>

三幅 16:9 宋式极简实景壁纸均采用同一套建筑风景摄影语法生成（中画幅自然光、中心 60%+ 低频留白、左枝右榭不对称构图），以 WebP 随插件分发。

**[汝青 · 雨过天青](assets/jade.webp)**

Full-bleed fine-art architectural landscape photograph (Hasselblad 50mm f/2.8, Aman minimalism meets Hiroshi Sugimoto stillness) after spring rain at cool misty dawn in Jiangnan. True Ru-ware celadon palette (pale mineral blue-celadon mist, pearlescent porcelain-ivory fog, cool silvery sage-jade water, wet slate-grey stone, weathered ash-cedar wood). Open 60% unobstructed mirror-still celadon pond merging into pearlescent morning fog across the center; understated weathered Song tiled veranda corner with slender timber pillars over wet limestone steps along the right margin; one graceful dark blue-pine branch softly framing the upper-left corner.

**[秋山 · 秋山暮霭](assets/amber.webp)**

Full-bleed fine-art golden-hour architectural landscape photograph from an open Southern Song hillside lake veranda near Hangzhou. Luminous sunlit rice-paper cream sky, warm champagne-gold mist, translucent backlit golden ginkgo leaves, warm honey-sandalwood timber, soft misty distant hills. Open 60% tranquil sunlit lake and layered receding hills across the center; slender weathered Song cedar column, minimalist veranda eave, and low wooden rail holding a single pale celadon tea cup along the right margin; airy backlit golden ginkgo branches softly framing the upper-left corner.

**[松烟 · 松烟月色](assets/ink.webp)**

Full-bleed blue-hour long-exposure architectural landscape photograph of a serene Southern Song lakeside retreat under veiled moonlight after rain. Lifted velvety Prussian indigo-slate sky and deep steel-teal water midtones (never crushed black), ethereal silver-blue moonlit cloud mist, and a single warm ivory-amber silk lantern reflecting softly in broken vertical ripples. Wide unobstructed moonlit lake and misty ridges across the center; refined minimalist Song waterside wooden pavilion lit gently from within on the right third; a sculptural weathered pine branch entering softly from the upper-left edge.

</details>
