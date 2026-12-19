// This function runs in an isolated world of Antigravity's own top-level window.
// It has no Node access, storage, or network calls.
export function localizeDesktop(enabled) {
  if (window !== window.top) return false
  window.zhiyunChinese?.stop()
  if (!enabled) return true

  const normalize = text => text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‑‐–]/g, '-')
    .replace(/[\u200b\u2060]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const stripTail = text => text.replace(/(?:…|\.{3}|:|\.)$/, '').trim()
  const phrases = new Map()
  function add(lines) {
    for (const pair of lines.split('\n')) {
      const idx = pair.indexOf('|')
      if (idx < 0) continue
      const key = pair.slice(0, idx).trim()
      const value = pair.slice(idx + 1).trim()
      if (value) phrases.set(stripTail(normalize(key).toLowerCase()), value)
    }
  }
  add(`
    New conversation|新建对话
    New conversation in project|在项目中新建对话
    New conversation in workspace|在工作区新建对话
    New chat|新建对话
    New window|新建窗口
    New tab|新建标签页
    New side question|新建旁问
    New project|新建项目
    New workspace|新建工作区
    New worktree|新建工作树
    New terminal|新建终端
    New terminal tab|新建终端标签页
    New group|新建分组
    New agent|新建智能体
    New browser|新建浏览器
    Sidebar|侧边栏
    Customize sidebar|自定义侧边栏
    Toggle sidebar|切换侧边栏
    Close sidebar|关闭侧边栏
    Hide from sidebar|从侧边栏隐藏
    Show in sidebar|在侧边栏显示
    Toggle side panel|切换侧面板
    Toggle overview panel|切换概览面板
    Toggle terminal panel|切换终端面板
    Maximize pane|最大化窗格
    Restore pane|还原窗格
    Minimize|最小化
    Maximize|最大化
    Overview|概览
    Side panel|侧面板
    Bottom panel|底部面板
    Customize sections|自定义分区
    Application menu|应用菜单
    Breadcrumbs|导航路径
    Navigation|导航
    Home|首页
    Go to home|返回首页
    Conversations|对话
    Conversation|对话
    Conversation name|对话名称
    Conversation turns|对话轮次
    Conversation log|对话记录
    Conversation ID|对话 ID
    Conversation link|对话链接
    Conversation unavailable|对话暂时不可用
    Sort conversations|对话排序
    Search conversations|搜索对话
    Search for conversations|搜索对话
    Search projects|搜索项目
    Open conversation picker|选择对话
    Archive conversation|归档对话
    Unarchive conversation|取消归档
    Delete conversation|删除对话
    Rename conversation|重命名对话
    Edit conversation title|编辑对话标题
    Copy conversation ID|复制对话 ID
    Copy conversation Markdown|复制对话的 Markdown
    Pin conversation|置顶对话
    Unpin conversation|取消置顶
    Move conversation|移动对话
    Fork conversation|派生对话
    Continue as a new conversation|在新对话中继续
    Fork conversation in this folder|在此文件夹中派生对话
    Fork in new workspace|在新工作区派生
    Open in full conversation|打开完整对话
    Pinned|已置顶
    Recent|最近使用
    Recents|最近使用
    Today|今天
    Yesterday|昨天
    Earlier|更早
    Just now|刚刚
    Previous 7 days|过去 7 天
    Last 7 days|最近 7 天
    Earlier this week|本周早些时候
    Archived|已归档
    Archived only|仅显示已归档
    Group by|分组方式
    Sort by|排序方式
    Show all|全部显示
    View all|查看全部
    Show more|显示更多
    Show less|收起
    See all|查看全部
    Hide all|全部隐藏
    Move up|上移
    Move down|下移
    Back|返回
    Go back|返回
    Forward|前进
    Go forward|前进
    Reload|重新加载
    Reload app|重新加载应用
    Refresh|刷新
    Open search|打开搜索
    Search|搜索
    Search results|搜索结果
    Clear search|清空搜索
    No results|没有结果
    No results found|未找到匹配项
    Search for commands|搜索命令
    Open command palette|打开命令面板
    Open settings|打开设置
    Open settings menu|打开设置菜单
    Projects|项目
    Project|项目
    Project name|项目名称
    Project options|项目选项
    Project location|项目位置
    Create new project|新建项目
    Create a project|创建项目
    Create project|创建项目
    Enter project name|输入项目名称
    Edit project name|编辑项目名称
    Open project|打开项目
    Open projects|打开项目列表
    Select project|选择项目
    Open project picker|选择项目
    Open project settings|打开项目设置
    Project settings|项目设置
    Add project|添加项目
    Delete project|删除项目
    Archive project|归档项目
    Copy project name|复制项目名称
    No project|未选择项目
    Outside of project|项目外
    Outside of projects|项目外
    All projects|所有项目
    Workspaces|工作区
    Workspace|工作区
    Add workspace|添加工作区
    Select workspace|选择工作区
    Current workspace|当前工作区
    Archive workspace|归档工作区
    Edit workspace name|编辑工作区名称
    Copy workspace name|复制工作区名称
    Open folder|打开文件夹
    Add folder|添加文件夹
    Choose folder|选择文件夹
    Select folder|选择文件夹
    Folder|文件夹
    Folders|文件夹
    This computer|此电脑
    Local|本地
    Remote|远程
    Remote control|远程控制
    Open remote control|打开远程控制
    Enable remote control|启用远程控制
    SSH host|SSH 主机
    Open SSH host|打开 SSH 主机
    Connect to SSH host|连接 SSH 主机
    Connect over SSH|通过 SSH 连接
    Connecting over SSH|正在通过 SSH 连接
    Connected to SSH|已连接 SSH
    SSH server|SSH 服务
    Stop SSH server|停止 SSH 服务
    Restart SSH server|重启 SSH 服务
    SSH connection|SSH 连接
    Remote host|远程主机
    Remote workspace|远程工作区
    Remote environment|远程环境
    Remote machine|远程设备
    Local machine|本机设备
    Open remote folder|打开远程文件夹
    Search hosts|搜索主机
    Reopen locally|在本地重新打开
    Add environment variable|添加环境变量
    Clone repository|克隆仓库
    Select environment|选择环境
    Select worktree|选择工作树
    Worktree|工作树
    Previous worktrees|之前的工作树
    Search branches|搜索分支
    No branches|没有分支
  `)
  add(`
    Ask anything|有什么想问的？
    Ask anything, @ to mention, / for actions|输入问题，按 @ 引用内容，按 / 选择操作
    Ask anything, @ to mention|输入问题，按 @ 引用内容
    Ask a side question|在旁边提问
    Message subagent, @ to mention, / for actions|向子智能体发消息，按 @ 引用内容，按 / 选择操作
    Message subagent, @ to mention|向子智能体发消息，按 @ 引用内容
    Message this chat|在此对话中发消息
    Conversation input|消息输入框
    Add a message|添加消息
    Add context|添加上下文
    Add files|添加文件
    Upload files|上传文件
    Attach files|附加文件
    Add screenshot to conversation|将截图添加到对话
    Attach to prompt|附加到提示词
    Add to chat|添加到对话
    Mention suggestions|引用建议
    Mentions|引用
    Send|发送
    Send reply|发送回复
    Send message|发送消息
    Send now|立即发送
    Send immediately|立即发送
    Interrupt agent|中断智能体
    Stop|停止
    Stop generating|停止生成
    Stop recording|停止录音
    Cancel recording|取消录音
    Record audio|录音
    Record voice memo|录制语音备忘
    Start voice mode|开启语音模式
    Voice mode|语音模式
    Voice|语音
    Voice dictation|语音输入
    Voice dictation unavailable|语音输入暂不可用
    Voice speed|语速
    Voice volume|语音音量
    Queued messages|待发送消息
    Sends after agent finishes working|智能体完成后发送
    Sends after current tool call|本次工具调用后发送
    Sends after the current tool call|本次工具调用后发送
    Add to queue|加入队列
    Queue|加入队列
    Queued|已排队
    Unsent draft|未发送的草稿
    Continue|继续
    Resume|恢复
    Pause|暂停
    Rerun|重新运行
    Run|运行
    Run again|再次运行
    Run now|立即运行
    Run command|运行命令
    Cancel step|取消此步
    You said|你说
    Agent said|智能体回复
    Agent working|智能体正在处理
    Response actions|回复操作
    Good response|回复有帮助
    Bad response|回复没有帮助
    Undo to this point|撤销到此处
    Revert to this point|回退到此处
    Copy message|复制消息
    Copy as Markdown|复制为 Markdown
    Copy code|复制代码
    Copy path|复制路径
    Copy output|复制输出
    Copy to clipboard|复制到剪贴板
    Copied|已复制
    Copied to clipboard|已复制到剪贴板
    Working|处理中
    Thinking|思考中
    Running|运行中
    Waiting|等待中
    Searching|搜索中
    Generating|生成中
    Planning|规划中
    Done|完成
    Completed|已完成
    Interrupted|已中断
    Failed|失败
    Stopped|已停止
    Canceled|已取消
    Cancelled|已取消
    Paused|已暂停
    Pending|待处理
    In progress|进行中
    Ready|就绪
    Idle|空闲
    Needs attention|需要处理
    Requires approval|需要批准
    Waiting for approval|等待批准
    Agent terminated due to error|智能体因错误停止
    Agent|智能体
    Agents|智能体
    Main agent|主智能体
    Subagent|子智能体
    Subagents|子智能体
    Agent options|智能体选项
    Select agent|选择智能体
    Agent edits|智能体修改
    Background tasks|后台任务
    No agents|暂无智能体
    No agents running|暂无运行中的智能体
    Steps|步骤
    Show earlier steps|显示先前步骤
    Hide earlier steps|隐藏先前步骤
    Details|详情
    Show details|显示详情
    Hide details|隐藏详情
    Context|上下文
    Context usage|上下文用量
    Context window|上下文窗口
    Token usage|Token 用量
    Tokens|Token
    Usage|用量
    Model|模型
    Models|模型
    Select model|选择模型
    Select model to send message|选择模型后发送消息
    No model selected|尚未选择模型
    No models available|暂无可用模型
    Error loading models|模型加载失败
    Change model|切换模型
    Thinking level|思考深度
    Thinking effort|思考强度
    About thinking effort|了解思考强度
    Low|低
    Medium|中
    High|高
    Extra high|极高
    Extra|极高
    Model credits|模型点数
    Model quota|模型额度
    Model quota reached|模型额度已用完
    Quota|额度
    Credits|点数
    AI credits|AI 点数
    Refresh quota and credits data|刷新额度与点数
    Show breakdown|展开用量明细
    Hide breakdown|收起用量明细
    Model selection|模型选择
    Guided model selection|引导式模型选择
    Orchestrator settings|编排设置
    Orchestrator model|编排模型
    Executor model|执行模型
    Mode|模式
    Fast|快速
    Plan|计划
    Review|审阅
    Review changes|审阅更改
    Request review|请求审阅
    Accept|接受
    Accept all|全部接受
    Reject|拒绝
    Reject all|全部拒绝
    Allow|允许
    Allow once|仅允许一次
    Always allow|始终允许
    Deny|拒绝
    Always deny|始终拒绝
    Approve|批准
    Approve once|仅批准一次
    Approve all|全部批准
    Always proceed|始终执行
    Proceed in sandbox|在沙盒中执行
    Proceed|继续执行
    Run in sandbox|在沙盒中运行
    Require approval|需批准
    Full access|完全访问
    Restricted|受限
    Unrestricted|无限制
    Read only|只读
    Read-only|只读
    Recommended|推荐
    Auto|自动
    Automatic|自动
    Ask|询问
    Ask every time|每次询问
  `)
  add(`
    Settings|设置
    Preferences|偏好设置
    Open preferences|打开偏好设置
    Search settings|搜索设置
    Settings search results|设置搜索结果
    General|常规
    Account|账号
    Accounts|账号
    Profile|个人资料
    Signed-in accounts|已登录账号
    Add account|添加账号
    Switch account|切换账号
    Sign in|登录
    Sign out|退出登录
    Log in|登录
    Log out|退出登录
    Sign in required|需要登录
    Sign in with Google|使用 Google 账号登录
    Continue with Google|使用 Google 账号继续
    Hide name and email|隐藏姓名和邮箱
    Subscription|订阅
    Manage subscription|管理订阅
    Upgrade|升级
    See plans|查看方案
    Appearance|外观
    Advanced settings|高级设置
    Advanced|高级
    Hide advanced|收起高级选项
    Global|全局
    Global settings|全局设置
    Global (all projects)|全局（所有项目）
    Application|应用
    App|应用
    App settings|应用设置
    App version|应用版本
    Keyboard shortcuts|键盘快捷键
    Shortcuts|快捷键
    Keyboard|键盘
    Keybindings|按键绑定
    Keybinding scheme|键位方案
    Open keyboard shortcuts|打开键盘快捷键
    Customize shortcuts|自定义快捷键
    Add shortcut|添加快捷键
    Edit shortcut|编辑快捷键
    Reset all shortcuts to defaults|恢复所有默认快捷键
    Notifications|通知
    Enable notifications|启用通知
    Sound|声音
    Sounds|声音
    Volume|音量
    Chime volume|提示音音量
    Accessibility|辅助功能
    Interface layout|界面布局
    Knowledge work|知识工作
    Software engineering|软件开发
    Chat|对话
    Chat layout|对话布局
    Input box|输入框
    Theme|主题
    Themes|主题
    Theme mode|主题模式
    Light theme|浅色主题
    Dark theme|深色主题
    Light|浅色
    Dark|深色
    System|系统
    System default|系统默认
    Follow system|跟随系统
    Use system setting|使用系统设置
    Default light|默认浅色
    Default dark|默认深色
    Background color|背景色
    Text color|文字颜色
    Accent color|强调色
    Primary color|主色
    Font|字体
    Font size|字号
    Code font|代码字体
    Font family|字体系列
    Color|颜色
    Choose icon and color|选择图标和颜色
    Reset to preset|恢复预设
    Syntax highlighting|语法高亮
    Terminal placement|终端位置
    Choose where terminal sessions appear.|选择终端的显示位置。
    Markdown artifact width|Markdown 产物宽度
    Configure the default width of markdown artifacts.|设置 Markdown 产物的默认宽度。
    Conversation width|对话宽度
    Configure the maximum width of the conversation panel.|设置对话面板的最大宽度。
    Conversation steps|对话步骤
    Choose how much detail is shown during a conversation.|选择对话中展示的步骤详略。
    Verbose|详细
    Narrow|窄
    Wide|宽
    Fill|铺满
    Default|默认
    Custom|自定义
    Custom context menus|自定义右键菜单
    Replace the default browser right-click menu with quick actions.|使用快捷操作替代浏览器默认右键菜单。
    Screen reader mode|屏幕朗读模式
    Optimize the interface and terminal output for screen readers.|优化界面和终端输出，方便屏幕朗读器读取。
    Context and quota indicator|上下文与额度指示器
    Show how full the context window is next to the send button. Click it for a breakdown and to see your model quota.|在发送按钮旁显示上下文占用率，点击可查看用量明细与模型额度。
    Open links in|链接打开方式
    Choose where links open by default when clicked.|选择点击链接时的默认打开位置。
    Download location|下载位置
    Enter to send|按回车发送
    Configure when follow-up messages are sent.|设置后续消息的发送时机。
    Send after the current tool call.|本次工具调用结束后发送。
    Queue until after the current turn.|排队等到本轮结束后发送。
    Choose which key sends a message in the chat composer.|选择在输入框中发送消息的按键。
    Command setup script|命令初始化脚本
    A shell setup script run before every command the agent executes.|智能体每次执行命令前运行的 Shell 脚本。
    Enable terminal sandbox|启用终端沙盒
    Run terminal commands with sandbox restrictions.|在沙盒限制下运行终端命令。
    Terminal command auto execution|终端命令自动执行
    Enable sounds for agent|智能体提示音
    Play a sound when your action is needed or the agent finishes.|需要你操作或智能体完成任务时播放提示音。
    Enable notifications for agent|智能体通知
    Show system notifications when your action is needed or the agent finishes.|需要你操作或智能体完成任务时显示系统通知。
    Hide your name, email, and profile photo from the greeting, settings, and feedback screens.|在欢迎页、设置和反馈界面隐藏你的姓名、邮箱和头像。
    Prevent sleep|阻止休眠
    Prevent the computer from sleeping while the app is running.|应用运行期间阻止电脑休眠。
    Keep in menu bar|保留在菜单栏
    Keep the app accessible from the menu bar and running in the background when all windows are closed.|关闭所有窗口后在后台继续运行，可从菜单栏打开。
    Automatic check for updates|自动检查更新
    Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu.|有更新时自动提示重启应用。关闭后可从应用菜单手动检查更新。
    Enable telemetry|启用使用数据收集
    Conversation telemetry|对话使用数据
    Enable AI credit overages|额度用尽后使用 AI 点数
    Manage your conversations from the companion website.|从配套网站管理对话。
    Manage your model quota and credits.|管理模型额度和点数。
    Manage your notification preferences.|设置通知偏好。
    Manage your plan, credentials, and general preferences.|管理订阅方案、凭据和常规偏好。
    Manage project folders and settings.|管理项目文件夹与设置。
    Agent settings|智能体设置
    Permissions|权限
    Permission|权限
    Permission settings|权限设置
    Permission details|权限详情
    Permission preset|权限预设
    Permission presets|权限预设
    Security preset|安全预设
    Security|安全
    Privacy|隐私
    Global permissions|全局权限
    Local permissions|本地权限
    Network permissions|网络权限
    Terminal & tooling permissions|终端与工具权限
    File permissions|文件权限
    Tool permissions|工具权限
    Plugin permissions|插件权限
    File access rules|文件访问规则
    Network access rules|网络访问规则
    File reads|读取文件
    File writes|写入文件
    Commands outside sandbox|沙盒外命令
    Terminal commands|终端命令
    Execution|执行
    Sandbox|沙盒
    Sandbox mode|沙盒模式
    Enable sandbox mode|启用沙盒模式
    Manage permissions|管理权限
    Ask before sensitive operations.|执行敏感操作前询问。
    Browser|浏览器
    Built-in browser|内置浏览器
    External browser|外部浏览器
    Browser subagent|浏览器子智能体
    Enable browser agent|启用浏览器智能体
    Browser use|浏览器使用
    Browser file downloads|浏览器文件下载
    Browser JavaScript execution policy|浏览器 JavaScript 执行策略
    Controls whether the agent can run custom JavaScript to automate complex browser actions.|控制智能体能否运行自定义 JavaScript 来完成复杂的浏览器操作。
    Block all browser JavaScript execution.|禁止在浏览器中执行任何 JavaScript。
    Allow full browser script execution without prompting.|无需确认即可执行全部浏览器脚本。
    Prompt for approval before running browser scripts.|运行浏览器脚本前须经批准。
    Approved sites|已批准的网站
    Address bar|地址栏
    Open in external browser|在外部浏览器打开
    Open link in external browser|在外部浏览器打开链接
    Downloads|下载
    Labs|实验室
    Check for updates|检查更新
    Update available|有可用更新
    Restart to update|重启并更新
    About|关于
    Help|帮助
    Documentation|文档
    Feedback|反馈
    Send feedback|发送反馈
    Report issue|报告问题
    Get started|开始使用
    Learn more|了解详情
  `)
  add(`
    Customizations|自定义
    Customizations views|自定义视图
    Default customizations|默认自定义项
    Search customizations|搜索自定义项
    Marketplace|市场
    Featured|精选
    Plugins in Featured|精选插件
    Build with Google|使用 Google 开发
    Design, Creative & Media|设计、创意与媒体
    Science|科学研究
    Productivity & Project Management|效率与项目管理
    Cloud Hosting & Deployment|云托管与部署
    Developer Tools|开发工具
    Business|商务
    See more|查看更多
    Installed|已安装
    Installed plugins|已安装插件
    Available|可用
    Plugin|插件
    Plugins|插件
    Zhiyun|知韫
    Live titlebar TTFT, cache hit rate, throughput & cost telemetry with expandable call history, composer context window ring, Song-aesthetic themes, custom wallpapers, and Simplified Chinese UI.|会话顶栏实时显示首 Token 延迟、缓存命中率、速度和费用，点击查看调用明细。输入框旁显示上下文容量。支持宋式实景主题、个人壁纸和简体中文界面。
    Open Zhiyun to view today's call history and reference cost by conversation|打开知韫，按会话名称查看今天的调用明细和参考费用
    Plugins options|插件选项
    More plugins|更多插件
    Show plugins|显示插件
    Hide plugins|隐藏插件
    Show or hide plugins|显示或隐藏插件
    Explore the plugin marketplace|浏览插件市场
    UI plugins|界面插件
    Plugin details|插件详情
    Plugin metadata|插件信息
    Filter plugins|筛选插件
    Create plugin|创建插件
    Build with Google plugins|Google 出品插件
    Configure|配置
    Install|安装
    Install plugin|安装插件
    Uninstall|卸载
    Uninstall plugin|卸载插件
    Enable|启用
    Disable|停用
    Enabled|已启用
    Disabled|已停用
    Connect|连接
    Disconnect|断开连接
    Connected|已连接
    Disconnected|已断开
    Reconnect|重新连接
    Connecting|连接中
    Reconnecting|正在重新连接
    Online|在线
    Offline|离线
    Connections|连接
    Tools|工具
    Tool|工具
    Show tools|显示工具
    Hide tools|隐藏工具
    MCP servers|MCP 服务器
    MCP server|MCP 服务器
    MCP tools|MCP 工具
    Add MCP server|添加 MCP 服务器
    Add MCP servers|添加 MCP 服务器
    View MCP servers|查看 MCP 服务器
    Refresh MCP servers|刷新 MCP 服务器
    Open MCP config|打开 MCP 配置
    Search MCP servers by name|按名称搜索 MCP 服务器
    Search connectors|搜索连接器
    Connectors|连接器
    Context providers|上下文提供方
    Sidecars|后台服务
    Skills|技能
    Skill|技能
    Skills & rules|技能与规则
    Skills and rules|技能与规则
    Add skill|添加技能
    Global skills|全局技能
    Customize global skills|自定义全局技能
    Rules|规则
    Hooks|钩子
    Manage hooks|管理钩子
    Workflows|工作流
    Custom agents|自定义智能体
    Create agent|创建智能体
    Version|版本
    Author|作者
    Readme|说明文档
    Added|已添加
    Loading installed plugins|正在加载已安装的插件
    Automations|自动化
    Automation|自动化
    Show automations|显示自动化
    New automation|新建自动化
    Add automation|添加自动化
    Create automation|创建自动化
    No automations|暂无自动化任务
    Scheduled task|定时任务
    Scheduled|已计划
    Schedule|计划
    Add schedule|添加计划
    Change schedule|修改计划
    Next run|下次运行
    Last run|上次运行
    Trigger|触发器
    Triggers|触发器
    Add trigger|添加触发器
    Runs on this computer|在此电脑运行
    Runs remotely|远程运行
    New conversation each run|每次运行新建对话
    Same conversation each run|每次运行沿用同一对话
    Prompt|提示词
    Enter a prompt for the agent to run|输入要交给智能体执行的提示词
    What should the agent do on each run?|每次运行时要让智能体做什么？
    Daily|每天
    Weekly|每周
    Monthly|每月
    Days|天
    Time zone|时区
    History|历史记录
    Files|文件
    File|文件
    File explorer|文件资源管理器
    File viewer|文件查看器
    File viewer header|文件查看器标题栏
    File path breadcrumbs|文件路径
    All files|全部文件
    Modified files|修改的文件
    Recent files|最近的文件
    Files changed|已更改的文件
    Filter files|筛选文件
    Search file contents|搜索文件内容
    File changes|文件更改
    Changes|更改
    Staged changes|已暂存的更改
    Branch changes|分支更改
    Untracked|未跟踪
    Revert file changes|还原文件更改
    Hide whitespace changes|忽略空白差异
    Open diff|查看差异
    Open file|打开文件
    Open file search|搜索文件
    Open in|打开方式
    Open in tab|在标签页打开
    Open in new tab|在新标签页打开
    Open in side pane|在侧面板打开
    Open in new window|在新窗口打开
    Open in a new window|在新窗口打开
    Open side-by-side view|并排查看
    Open Antigravity IDE|打开 Antigravity IDE
    Open IDE|打开 IDE
    Show in folder|在文件夹中显示
    Reveal in Finder|在访达中显示
    Copy file path|复制文件路径
    Copy file name|复制文件名
    Copy link|复制链接
    Copy link address|复制链接地址
    Copy command|复制命令
    Terminal|终端
    Terminals|终端
    Kill terminal|结束终端
    Split terminal|拆分终端
    Terminal window|终端窗口
    Insert in terminal|插入终端
    Close tab|关闭标签页
    Close other tabs|关闭其他标签页
    Close tabs to the left|关闭左侧标签页
    Close tabs to the right|关闭右侧标签页
    Close panel|关闭面板
    Documents|文档
    Artifacts|产物
    Artifact|产物
    Links|链接
    Uploads|上传内容
    References|引用
    Tasks|任务
    Goals|目标
    Comments|评论
    Add comment|添加评论
    Edit comment|编辑评论
    Delete comment|删除评论
    Write a comment|撰写评论
    View comments|查看评论
    Attachments|附件
    No changes|暂无更改
    Preview|预览
    Download|下载
    Download files|下载文件
    Download PDF|下载 PDF
    Find|查找
    Previous match|上一个匹配项
    Next match|下一个匹配项
    Match case|区分大小写
    Match whole word|全词匹配
    Use regular expression|使用正则表达式
    Zoom in|放大
    Zoom out|缩小
    Zoom|缩放
    Zoom level|缩放比例
    Actual size|实际大小
    Previous page|上一页
    Next page|下一页
    This file type cannot be previewed.|此类文件暂不支持预览。
  `)
  add(`
    Actions|操作
    More actions|更多操作
    More options|更多选项
    More|更多
    Less|收起
    Menu|菜单
    Options|选项
    View|查看
    Open|打开
    Open menu|打开菜单
    Close|关闭
    Close menu|关闭菜单
    Close window|关闭窗口
    Close dialog|关闭对话框
    Cancel|取消
    Confirm|确认
    OK|确定
    Yes|是
    No|否
    Next|下一步
    Previous|上一步
    Skip|跳过
    Finish|完成
    Dismiss|关闭
    Got it|知道了
    Got it!|知道了
    Not now|暂时不用
    Ignore|忽略
    Save|保存
    Save changes|保存更改
    Save as|另存为
    Saving|正在保存
    Saved|已保存
    Apply|应用
    Apply changes|应用更改
    Discard|放弃
    Discard changes|放弃更改
    Submit|提交
    Confirm changes|确认更改
    Update|更新
    Reset|重置
    Reset to default|恢复默认值
    Restore defaults|恢复默认设置
    Restore|恢复
    Add|添加
    New|新建
    Create|创建
    Name|名称
    Title|标题
    Description|描述
    Edit|编辑
    Rename|重命名
    Duplicate|创建副本
    Delete|删除
    Remove|移除
    Remove all|全部移除
    Add to sidebar|添加到侧栏
    Remove from sidebar|从侧栏移除
    Archive|归档
    Unarchive|取消归档
    Archive all|全部归档
    Pin|置顶
    Unpin|取消置顶
    Star|收藏
    Unstar|取消收藏
    Move|移动
    Move to|移至
    Copy|复制
    Cut|剪切
    Paste|粘贴
    Paste as plain text|粘贴为纯文本
    Select all|全选
    Deselect all|取消全选
    Select|选择
    Clear|清除
    Clear all|全部清除
    Clear selection|清除选择
    Undo|撤销
    Redo|重做
    Revert|还原
    Retry|重试
    Try again|重试
    Restart|重新启动
    Restart app|重启应用
    Quit|退出
    Exit|退出
    Help and feedback|帮助与反馈
    Show|显示
    Hide|隐藏
    Expand|展开
    Expand all|全部展开
    Collapse|收起
    Collapse all|全部折叠
    View details|查看详情
    View more|查看更多
    Load more|加载更多
    Load older messages|加载更早的消息
    Expand sidebar|展开侧栏
    Collapse sidebar|收起侧栏
    Manage|管理
    Customize|自定义
    Browse|浏览
    Sort|排序
    Filter|筛选
    Filters|筛选条件
    All|全部
    None|无
    On|开
    Off|关
    Always|始终
    Never|从不
    Allow all|全部允许
    Deny all|全部拒绝
    Required|必填
    Optional|可选
    Error|错误
    Warning|警告
    Success|成功
    Something went wrong|出了点问题
    Loading|加载中
    Upload|上传
    Uploading|正在上传
    Downloading|正在下载
    Start|开始
    End|结束
    Active|活跃
    Inactive|未启用
    Status|状态
    Type|类型
    Path|路径
    Location|位置
    Last updated|上次更新
    Created|创建时间
    Updated|更新时间
    Search everywhere|全局搜索
    Command palette|命令面板
    Commands|命令
    Language|语言
    Show more options|显示更多选项
    Open in browser|在浏览器中打开
    Copy URL|复制网址
    Good morning|早上好
    Good afternoon|下午好
    Good evening|晚上好
    What can I help you with?|需要我帮你做什么？
    What would you like to work on?|今天想做点什么？
    How can I help you today?|今天有什么可以帮你的？
    Start a conversation|开始对话
    Start a new conversation|开始新对话
    Welcome to Antigravity|欢迎使用 Antigravity
    Untitled|未命名
    Untitled conversation|未命名对话
    No conversations yet|暂无对话
    No conversations found|未找到对话
    No projects|暂无项目
    No projects found|未找到项目
    All conversations|全部对话
    Recent conversations|最近的对话
    Archived conversations|已归档的对话
    View archived conversations|查看已归档的对话
    Manage projects|管理项目
    Show sidebar|显示侧栏
    Hide sidebar|隐藏侧栏
    Open sidebar|打开侧栏
    Open terminal|打开终端
    Toggle terminal|切换终端
    Add tab|添加标签页
    Context used|已用上下文
    Input|输入
    Output|输出
    Limits|限额
    Rate limits|速率限制
    Remaining|剩余
    Total|合计
    Today’s usage|今日用量
    Manage plan|管理方案
    Billing|结算
    Review required|需要审核
    Ask for review|请求审核
    Review policy|审核策略
    Show changes|显示更改
    View changes|查看更改
    Accept changes|接受更改
    Reject changes|拒绝更改
    Changes made|已做的更改
    Diff|差异
    Source control|源代码管理
    Branch|分支
    Current branch|当前分支
    Create branch|创建分支
    Commit|提交
    Commit changes|提交更改
    Pull request|拉取请求
    Create pull request|创建拉取请求
    Staged|已暂存
    Unstaged|未暂存
    Modified|已修改
    Deleted|已删除
    Renamed|已重命名
    Stage all changes|暂存全部更改
    Unstage all changes|取消全部暂存
    Expand plugins|展开插件
    Collapse plugins|收起插件
    Expand panel|展开面板
    Collapse panel|收起面板
    Expand message|展开消息
    Expand queued messages|展开待发送消息
    Collapse queued messages|收起待发送消息
    Expand all folders|展开所有文件夹
    Collapse all folders|折叠所有文件夹
    Expand diffs|展开差异
    Collapse diffs|收起差异
    Expand full view|展开完整视图
    Open conversation in new tab|在新标签页打开对话
    Open image in new tab|在新标签页打开图片
    Open link in new tab|在新标签页打开链接
    Open system browser|打开系统浏览器
    Open workspace selector|打开工作区选择器
    Open workspaces|打开工作区
    Open tabs|打开的标签页
    Select previous conversation|选择上一个对话
    Select next conversation|选择下一个对话
    Select branch|选择分支
    Select theme|选择主题
    Select a model to send message|选择模型以发送消息
    Select another model|选择其他模型
    Select an option|选择一项
    Not in project|未归入项目
    Give feedback|提供反馈
    Dismiss suggestion|关闭建议
    Announcements and tips|公告与提示
    Typeahead menu|输入建议
    Message input|消息输入框
    Build me a web app|帮我开发一个网页应用
    Add a Gemini feature to my app|为我的应用添加 Gemini 功能
    Bring over my setup from other Agentic Developer Tools|从其他智能体开发工具导入我的配置
    Welcome back. Where should we pick up?|欢迎回来。我们从哪里继续？
    Good to see you. What's next?|很高兴见到你。接下来做什么？
    Hey there, what should we build today?|你好，今天想做点什么？
    Where the agent runs|智能体运行位置
    Agent permissions preset selector|智能体权限预设
    Change|更改
    Not set|未设置
    Configure agent execution, queued message delivery, and permissions.|设置智能体的执行方式、排队消息的发送时机和权限。
    Simplified interface for research, writing, and everyday tasks.|精简界面，适合研究、写作和日常任务。
    Full interface for coding, developer tools, and managing agents.|完整界面，方便编程、使用开发工具和管理智能体。
    Configure what the agent can do in local and remote conversations.|设置智能体在本地和远程对话中可以执行的操作。
    Controls the actions the agent can take.|选择允许智能体执行的操作。
    Controls permissions for remote conversations.|设置远程对话的权限。
    Press Enter to send, Shift+Enter for a new line.|按 Enter 发送，按 Shift+Enter 换行。
    Press Cmd+Enter to send, Enter for a new line.|按 Cmd+Enter 发送，按 Enter 换行。
    Press Ctrl+Enter to send, Enter for a new line.|按 Ctrl+Enter 发送，按 Enter 换行。
    The voice used in Voice mode. Powered by Gemini Live.|语音模式使用的音色，由 Gemini Live 提供。
    The voice used in Voice mode.|语音模式使用的音色。
    Powered by Gemini Live.|由 Gemini Live 提供。
    Microphone|麦克风
    Input device for voice mode and dictation.|语音模式和听写使用的输入设备。
    How loud Antigravity's voice is.|调节 Antigravity 的语音音量。
    Set the volume of agent sounds.|调整智能体的提示音量。
    Manage Antigravity app settings.|管理 Antigravity 应用设置。
    Work with local agents from another device.|从其他设备使用本机的智能体。
    Notification settings|通知设置
    To modify notification settings, open your operating system's system preferences.|请前往系统设置更改通知选项。
    Open System Preferences|打开系统设置
    Configure the agent's visual theme and display preferences.|设置智能体的界面主题和显示偏好。
    Contrast|对比度
    Strong|增强
    Seasonal touches|节日装饰
    Small holiday details through Jan 1|显示节日装饰至 1 月 1 日
    Preset|预设
    Background color picker|选择背景色
    Foreground|前景
    Foreground color picker|选择前景色
    Accent|强调色
    Accent color picker|选择强调色
    Code preview|代码预览
    Open appearance|打开外观设置
    Keyboard shortcuts for quick navigation and control.|使用快捷键快速导航和操作。
    Search shortcuts|搜索快捷键
    Models & usage|模型与用量
    When toggled on, Antigravity will use your AI credits to fulfill model requests once you're out of model quota. Antigravity will always use your model quota first before using AI credits.|开启后，Antigravity 会优先使用模型额度，额度用尽后再消耗 AI 点数。
    Choose the models Orchestrator uses. A larger, smarter orchestrator model with a faster, cheaper executor gives high quality for fewer tokens.|为编排器选择模型。使用能力更强的编排模型，搭配更快、更经济的执行模型，可以兼顾效果和 Token 用量。
    Plans the work, makes design decisions, and reviews the result. Pick a top-tier model. You can also pick one per conversation from the Orchestrator row in the model menu.|负责规划任务、做出设计决策和检查结果。适合选择能力较强的模型。也可以在模型菜单的「编排器」一栏为每个对话单独选择。
    Carries out the plan: searches, edits, builds, and tests. Pick a faster, cheaper model.|负责搜索、编辑、构建和测试。适合选择更快、更经济的模型。
    Orchestrator|编排器
    Executor|执行器
    API Keys|API 密钥
    Gemini API key|Gemini API 密钥
    Enter API key|输入 API 密钥
    Show API key|显示 API 密钥
    Hide API key|隐藏 API 密钥
    to use Gemini models at API pricing for chats on this computer.|即可在这台电脑上按 API 价格使用 Gemini 模型对话。
    Environment|环境
    Configure global network secrets and environment variables for your remote environments.|为远程环境设置全局网络密钥和环境变量。
    Environment variables|环境变量
    Network secrets|网络密钥
    Add network secret|添加网络密钥
    Add secret|添加密钥
    Configure built-in browser, link opening, and browser subagent preferences.|设置内置浏览器、链接打开方式和浏览器子智能体的偏好。
    Browsing history|浏览历史
    Clear visited URLs and autocomplete suggestions from the built-in browser.|清除内置浏览器中访问过的网址和自动补全建议。
    Browser actuation rules|浏览器操作规则
    Configure allowed and denied URLs for the browser subagent. It runs in the built-in browser, so no separate browser install is needed.|设置浏览器子智能体可以访问和禁止访问的网址。子智能体使用内置浏览器，无需另行安装。
    Add site|添加站点
    Search Chrome sites|搜索 Chrome 站点
    Select Chrome profile|选择 Chrome 个人资料
  `)

  add(`
    Breadcrumb|导航路径
    Processing|处理中
    Cost summary|费用汇总
    Secondary action|辅助操作
    About embedding|关于嵌入
    Mentioned|提及
    A personal skill named|同名的个人技能
    Card|卡片
    Inline Widget|内嵌组件
    Settings -|设置 -
    For Turn|对应轮次
    Reason for opting out|不使用多方案择优的原因
    Why are you opting out of auto-triggered Best-of-N?|为什么不使用自动触发的多方案择优？
    The current trigger rate is too high.|目前触发得太频繁。
    This prompt is straightforward and does not need alternative comparisons.|这个问题很简单，无需比较多个方案。
    This request is not well-suited for parallel Best-of-N generation.|这项请求不适合并行生成多个方案。
    I prefer an immediate single response to prioritize productivity right now.|我希望尽快得到一个回答以提高效率。
    Best of N is not supported on Remote Control conversations.|远程控制对话不支持多方案择优。
    No model specified for Battle Mode, falling back to use current selected model|尚未指定对比模式的模型，将使用当前选中的模型。
    Failed to start Best of N mode|启动多方案择优模式失败
    Voice engine address|语音引擎地址
    Platform Token|平台令牌
    Secret|密钥
    Environment URL|环境网址
    Could not create Cog workspace|无法创建 Cog 工作区
    Console Telemetry|控制台使用情况数据
    Print telemetry to the console|在控制台输出使用情况数据
    Custom flags|自定义功能开关
    Search flags|搜索功能开关
    No matching flags|无匹配的功能开关
    Custom flag to turn on|要启用的自定义功能开关
    Override feature environment|覆盖功能环境
    Feature Environment Override|功能环境覆盖
    Operating system|操作系统
    Host environment|宿主环境
    User type|用户类型
    Auto (detected)|自动检测
    Developer-only tools. These settings do not affect other users.|仅供开发者使用。这些设置不会影响其他用户。
    No more older messages|已显示全部消息
    Worked|处理完成
    Thinking process|思考过程
    Thought|思考
    Thoughts|思考过程
    Reasoning|推理
    Reasoning effort|推理强度
    Default thinking level|默认思考深度
    Turbo|极速
    Manual|手动
    Standard|标准
    Balanced|均衡
    Minimal|最低
    Very high|极高
    Max|最高
    Choose model|选择模型
    Add model|添加模型
    Edit model|编辑模型
    Loading models|正在加载模型
    Model options|模型选项
    Show all models|显示所有模型
    View usage|查看用量
    View plans|查看方案
    Orchestrator model selection|选择编排模型
    Every command requires approval.|执行每条命令前都需要批准。
    Run commands in sandbox; ask before sensitive operations.|在沙盒中执行命令，敏感操作前先询问。
    Automatically decide if commands run.|自动判断是否执行命令。
    Run all commands without restrictions.|不加限制地执行所有命令。
    Controls how much time and quota the model spends reasoning before responding. Higher effort improves accuracy on hard problems, at the cost of slower responses and higher quota use.|控制模型在回复前用于推理的时间和额度。更高的推理强度能提高复杂问题的准确性，但回复更慢、消耗的额度更多。
    Default uses server-managed routing and Orchestrator quota. Custom pins specific models for orchestration and execution.|默认由服务端分配模型，并使用编排器额度。选择自定义后，可分别指定编排和执行模型。
    Use each model's recommended thinking level. Turn off to choose thinking levels manually.|使用各模型推荐的思考深度。关闭后可手动选择。
    Custom models are only supported on Linux machines.|仅 Linux 设备支持自定义模型。
    Instructions and tools|指令与工具
    Free capacity|剩余容量
    Usage limits|用量限制
    Weekly limit|每周限额
    5-hour limit|5 小时限额
    Gemini Models|Gemini 模型
    Claude and GPT models|Claude 与 GPT 模型
    Claude & GPT models|Claude 与 GPT 模型
    Claude and GPT|Claude 与 GPT
    Claude & GPT|Claude 与 GPT
    Other models|其他模型
    Third-party models|第三方模型
    Partner models|合作方模型
    Image models|图像模型
    Image generation models|图像生成模型
    Weekly Limit Remaining|每周剩余限额
    Five Hour Limit|5 小时限额
    Five-Hour Limit|5 小时限额
    5 Hour Limit|5 小时限额
    Five Hour Limit Remaining|5 小时剩余限额
    Five-Hour Limit Remaining|5 小时剩余限额
    5-Hour Limit Remaining|5 小时剩余限额
    5 Hour Limit Remaining|5 小时剩余限额
    Daily limit|每日限额
    Daily Limit Remaining|每日剩余限额
    Monthly limit|每月限额
    Monthly Limit Remaining|每月剩余限额
    Hourly limit|每小时限额
    Hourly Limit Remaining|每小时剩余限额
    Usage Limit Remaining|剩余用量限额
    Limit Remaining|剩余限额
    Quota Remaining|剩余额度
    Weekly limit reached|已达到每周限额
    Weekly usage limit reached|已达到每周用量上限
    5-hour limit reached|已达到 5 小时限额
    Five hour limit reached|已达到 5 小时限额
    Five-hour limit reached|已达到 5 小时限额
    Five hour usage limit reached|已达到 5 小时用量上限
    Daily limit reached|已达到每日限额
    Monthly limit reached|已达到每月限额
    Usage limit reached|已达到用量上限
    Limit reached|已达到限额
    Included models|包含的模型
    Models included|包含的模型
    Models in this group|此分组包含的模型
    Applies to|适用于
    Shared across|共享范围
    Quota is shared across all models in this group.|此分组中的所有模型共享同一额度。
    Usage limits are shared across all models in this group.|此分组中的所有模型共享同一用量限额。
    All models in this group share the same usage limits.|此分组中的所有模型共享同一用量限额。
    All models in this group share the same quota.|此分组中的所有模型共享同一额度。
    These models share a usage limit.|这些模型共享同一用量限额。
    These models share the same quota.|这些模型共享同一额度。
    Full limit available|限额充足
    No usage yet|尚未使用
    More info|更多信息
    More information|更多信息
    Remaining quota|剩余额度
    Refreshing|正在刷新
    No quota information available.|暂无额度信息。
    Default (Gemini Pro)|默认（Gemini Pro）
    See Activity|查看活动
    Get More AI Credits|获取更多 AI 点数
    Refill your Gemini limits to 100%. The soonest-expiring reset is used first.|将 Gemini 额度恢复至 100%，优先使用最早到期的重置次数。
    Banked resets vault|已存重置次数
    Banked resets|已存重置次数
    Use 1 banked reset?|使用 1 次已存重置机会？
    Use reset|使用重置机会
    Covered by Banked Resets|由已存重置次数覆盖
    You still have at least 20% quota remaining. Unused quota won't carry over.|你还剩至少 20% 的额度，未用完的额度不会结转。
    Gemini quota restored to 100%!|Gemini 额度已恢复至 100%！
    Your banked reset was applied. You can continue your conversation immediately.|已使用重置机会，可以继续对话了。
    Organization prepaid AI credits are empty|组织预付的 AI 点数已用完
    Pay-as-you-go usage is not enabled|尚未启用按量付费
    Disabled by your organization|已被组织停用
    Unable to verify organization policy|无法验证组织政策
    Verification required|需要验证
    Action required|需要处理
    Authentication expired|身份验证已过期
    Insufficient AI Credits|AI 点数不足
    5-hour usage limit reached|已达到 5 小时用量上限
    AI Credits are used when you've exceeded your model quota.|超出模型额度后将使用 AI 点数。
    Models Tab|模型选项卡
    You can prompt the model to try again or start a new conversation if the error persists.|你可以让模型重试。如果问题仍然存在，请新建对话。
    troubleshooting guide|故障排查指南
    Usage details|用量明细
    Cache|缓存
    cumulative total for the conversation up to this point|本次对话截至目前的累计用量
    Pricing is based on public API pricing|根据公开的 API 单价估算
    Click to view more|点击查看更多
    Input required|需要输入
    Needs input|等待输入
    Waiting for user input|等待用户输入
    Waiting for your approval|等待你批准
    Waiting for subagent|等待子智能体
    User cancelled agent execution.|用户已停止智能体运行。
    The conversation was compacted to fit within the context window.|为适应上下文窗口，已压缩本次对话。
    Context compacted|已压缩上下文
    Compacting conversation|正在压缩对话
    See more results|查看更多结果
    Go to turn|跳到指定轮次
    Previous card|上一张卡片
    Next card|下一张卡片
    Copy response|复制回复
    Cancel sending message|取消发送消息
    Cannot revert a message that is still being sent|消息正在发送，暂时无法撤销
    Confirm Undo|确认撤销
    Proceed Anyway|仍然继续
    Revert workspace changes|还原工作区更改
    Fork|派生
    Fork in Current Workspace|在当前工作区派生
    Fork in Shared Workspace|在共享工作区派生
    Fork warning|派生对话提示
    Creating Fork|正在派生对话
    Creating the forked conversation|正在创建派生对话
    Forked conversation ready|派生对话已就绪
    Failed to fork conversation|派生对话失败
    Forked from|派生自
    Original conversation was deleted|原对话已删除
    The conversation this was forked from is no longer available.|原对话已无法访问。
    Close split view and go to forked conversation|关闭分屏并前往派生对话
    Close split view|关闭分屏
    Close details|关闭详情
    Resize details panel|调整详情面板大小
    Side question|旁问
    Previous side question|上一个旁问
    Next side question|下一个旁问
    Stop side question|停止旁问
    Minimize side question|最小化旁问
    Delete side question|删除旁问
    Resize side question panel|调整旁问面板大小
    Ask a side question without interrupting the main conversation|发起旁问，不打断主对话
    Insert into main conversation|插入主对话
    The main conversation's input isn't available right now.|主对话的输入框暂时不可用。
    This side question isn't available in this conversation.|此对话中无法使用该旁问。
    Type your own answer|输入你的回答
    Multi-select|多选
    Previous question|上一题
    Next question|下一题
    Cancel questionnaire|取消问卷
    Expand questionnaire|展开问卷
    Cancel Questionnaire and Stop the Agent|取消问卷并停止智能体
    Question|问题
    Change conversation|切换对话
    Conversation History|对话历史
    Open parent conversation|打开父对话
    Parent thread|父对话
    Respond|回复
    Follow up|继续提问
    Watch live|实时查看
    Sources|来源
    Click to Open Docs|点击打开文档
    Show whitespace changes|显示空白差异
    View Diff|查看差异
    View Stacked Diff|查看上下排列的差异
    View Split Diff|并排查看差异
    Viewing Diff|正在查看差异
    View File|查看文件
    No changes to review|没有待审阅的更改
    No file changes|没有文件更改
    Merge Conflict|合并冲突
    Failed to fetch diffs|获取差异失败
    Failed to load some diffs|部分差异加载失败
    Failed to load diff contents.|差异内容加载失败。
    Failed to load diff.|加载差异失败。
    Failed to read file content|读取文件内容失败
    File not found|找不到文件
    True changes vs the parent workspace|相对父工作区的实际更改
    Files modified by the agent in this conversation|智能体在本次对话中修改的文件
    No artifacts generated|尚未生成产物
    Artifact updated by agent|智能体已更新产物
    File Diff Comments|文件差异评论
    File Comments|文件评论
    Artifact Comments|产物评论
    Add inline comment|添加行内评论
    Submit comment|提交评论
    Comment|评论
    Quote|引用
    Dismiss artifact update notice|关闭产物更新提醒
    Select text in the artifact to add a comment|选中产物中的文字即可添加评论
    Drag to select a region to comment|拖动选择要评论的区域
    Inspect element to comment|选择元素以添加评论
    View or edit comment|查看或编辑评论
    Click to view or edit comment|点击查看或编辑评论
    Resume comment draft|继续编辑评论草稿
    Discard comment draft|放弃评论草稿
    No comments yet|暂无评论
    Export Artifact|导出产物
    Export as PDF|导出为 PDF
    Failed to export artifact|导出产物失败
    Upload Debug Bundle|上传调试信息包
    Uploading to Google Drive|正在上传到 Google 云端硬盘
    Uploaded to Google Drive|已上传到 Google 云端硬盘
    Approve & proceed|批准并继续
    Approve & run|批准并运行
    View plan|查看计划
    Comment on plan|评论计划
    Review details|审阅详情
    Mark done|标记为完成
    Inspect|检查
    No background tasks|暂无后台任务
    Blocked, needs input|受阻，等待输入
    No subagents|暂无子智能体
    Subagent worker|执行子智能体
    Stop Subagent|停止子智能体
    Open Subagent|打开子智能体
    Run error|运行错误
    Full Error|完整错误
    Error details|错误详情
    Tool arguments|工具参数
    Tool output|工具输出
    Full output written to|完整输出已写入
    Task Logs|任务日志
    View Logs|查看日志
    Logs|日志
    Errors|错误
    Loading logs|正在加载日志
    Loading events|正在加载事件
    No events recorded|暂无事件
    Empty log|暂无日志
    This command ran in the sandbox.|此命令已在沙盒中执行。
    Command|命令
    Command output|命令输出
    Running command|正在执行命令
    Ran command|已执行命令
    Used tool|已使用工具
    Used MCP tool|已调用 MCP 工具
    Calling tool|正在调用工具
    Called tool|已调用工具
    Searched files|已搜索文件
    Searched for files|已查找文件
    Searched web|已搜索网页
    Read URL|已读取网址
    Opened browser|已打开浏览器
    Browser task|浏览器任务
    Using browser|正在使用浏览器
    Read files|读取文件
    Read URLs|读取网址
    Read resource|读取资源
    List resources|列出资源
    Read|读取
    Reading|正在读取
    Edited|已编辑
    Editing|正在编辑
    Wrote|已写入
    Writing|正在写入
    Creating|正在创建
    Opened|已打开
    Viewed|已查看
    Analyzed|已分析
    Analyzing|正在分析
    Updating|正在更新
    Reviewed|已审阅
    Checking|正在检查
    Checked|已检查
    Listed|已列出
    Inspected commit|已检查提交
    Found references to|找到以下引用
    Sent message|已发送消息
    Starting|正在启动
    Stopping|正在停止
    Canceling|正在取消
    Skipped|已跳过
    Stalled|已停滞
    Provisioning|正在准备环境
    Wait for|等待
    Goal|目标
    User Intent|用户意图
    Session Summary|会话摘要
    Code Change Summary|代码更改摘要
    Model Summarization Failed|模型生成摘要失败
    Fallback Summary Used|已使用备用摘要
    Error while editing|编辑时出错
    Error while viewing|查看时出错
    Error while editing notebook|编辑笔记本时出错
    Error while reading notebook|读取笔记本时出错
    Reload Window|重新加载窗口
    Started voice chat|开始语音对话
    Stopped voice chat|已结束语音对话
    Turn|轮次
    Task|任务
    Selected|已选择
    Settings Unavailable|设置暂不可用
    Display|显示
    Subtitle|副标题
    Subtitles|副标题
    Decorations|装饰
    Last Activity|最近活动
    Inbox|收件箱
    Inbox Mode|收件箱模式
    Working Section|处理中分区
    Keep running conversations in a separate Working section instead of in the Inbox.|将运行中的对话放在单独的「处理中」分区。
    Move idle Inbox conversations to Resolved automatically after the selected time.|经过设定时间后，将收件箱中闲置的对话自动移到「已解决」。
    Auto Pin|自动置顶
    Automatically pin conversations when you send a message. Unpin as needed to keep your Pinned list focused.|发送消息时自动置顶该对话，可随时取消置顶。
    Auto-Resolve|自动标记为已解决
    Pinned Actions|置顶操作
    Agents Options|智能体选项
    Filter agents|筛选智能体
    Choose which agents to show in your sidebar.|选择在侧边栏中显示的智能体。
    New Personal Agent|新建个人智能体
    New Team Agent|新建团队智能体
    Shared team agent|团队共享智能体
    Member|成员
    Members|成员
    Non-admin|非管理员
    Accept an invitation to add the project to your sidebar.|接受邀请后，该项目将出现在侧边栏。
    New conversation button|新建对话按钮
    Which workspace the New Conversation button and keyboard shortcut start you in.|选择点击「新建对话」或按快捷键时使用的工作区。
    Select the workspace type that will be used for new conversations started with the New Workspace option.|选择使用「新建工作区」开始对话时的工作区类型。
    Loading conversations|正在加载对话
    Starting the conversation|正在启动对话
    Failed to start conversation|启动对话失败
    Failed to send queued message|发送排队消息失败
    Failed to reorder queued messages|调整消息顺序失败
    Couldn't edit queued message|无法编辑排队中的消息
    Failed to rename conversation|重命名对话失败
    Failed to delete conversation|删除对话失败
    Failed to stop conversation|停止对话失败
    Failed to revert conversation|还原对话失败
    Failed to create terminal|创建终端失败
    Failed to stop agent|停止智能体失败
    Conversation Archived|对话已归档
    Conversation Unarchived|已取消归档对话
    Deleted conversation|已删除的对话
    This chat is archived.|该对话已归档。
    Are you sure you want to delete this conversation? This action cannot be undone.|确定删除该对话吗？此操作无法撤销。
    Conversation copied as Markdown to clipboard|对话已按 Markdown 格式复制到剪贴板
    Delete permanently|永久删除
    Permanently delete|永久删除
    Mark All as Read|全部标为已读
    Couldn't mark conversations as read|无法将对话标为已读
    Unread|未读
    Unread mention|未读提及
    Unread message|未读消息
    Only Unread|仅未读
    Only Archived|仅已归档
    Only Automations|仅自动化
    All workspaces|所有工作区
    Last Prompt|上次提问
    Snooze conversation|稍后提醒我处理对话
    Snooze|稍后提醒
    Snoozed|已推迟
    Wake now|立即恢复
    Resolved|已解决
    In 1 hour|1 小时后
    In 3 hours|3 小时后
    Tomorrow|明天
    Next week|下周
    Share|分享
    Split|分屏
    Split right|向右分屏
    Split down|向下分屏
    Remove from Split|移出分屏
    Replace with New|替换为新对话
    Move to Group|移至分组
    Remove from Group|移出分组
    Group name|分组名称
    Rename Group|重命名分组
    A group with this name already exists.|此分组名称已存在。
    Custom View|自定义视图
    Open in Side Panel|在侧面板中打开
    Keep Open|保持打开
    Open in Antigravity IDE|在 Antigravity IDE 中打开
    Open on phone|在手机上打开
    Open on another device|在其他设备上打开
    Switch roles|切换角色
    Window|窗口
    Open with|打开方式
    New models have been enabled for you!|已为你启用新模型！
    Loading apps|正在加载应用
    Remove from Recent|从最近使用中移除
    Search for content to open|搜索要打开的内容
    Search repositories|搜索仓库
    Create New|新建
    Use Existing|使用现有项
    Select a folder.|选择文件夹。
    Create a new project from one or more folders.|从一个或多个文件夹创建项目。
    Create a project on this computer or remotely.|在本机或远程设备上创建项目。
    Create a project on a machine you reach over SSH. It opens in that host's own window.|通过 SSH 在远程设备上创建项目。项目将在该主机的独立窗口打开。
    Could not create project|无法创建项目
    A project with this name already exists.|此项目名称已存在。
    A workspace with this name already exists.|此工作区名称已存在。
    This project is in Restricted Mode|此项目处于受限模式
    Stay restricted|保持受限模式
    Trust|信任
    Untrust|取消信任
    Untrusted folders|未受信任的文件夹
    Workspace setup warning|工作区设置提醒
    Workspace mismatch actions|工作区不匹配时的操作
    Clone locally|克隆到本机
    Clone from|克隆自
    Clone from This Computer|从本机克隆
    Local Checkout|本机检出
    GitHub Repositories|GitHub 仓库
    Work in a New Worktree|在新工作树中工作
    Run in your current workspace|在当前工作区运行
    Keeps your checkout untouched|保留当前检出状态
    Keeps working in this folder. Nothing is copied.|继续在此文件夹中工作，不复制任何内容。
    Loading worktrees|正在加载工作树
    No previous worktrees|没有以前的工作树
    Creating workspace|正在创建工作区
    Creating worktree|正在创建工作树
    Failed to create worktree|创建工作树失败
    No environments found|未找到环境
    Use Global Settings|使用全局设置
    Switch IDE Workspace|切换 IDE 工作区
    No project selected|未选择项目
    No workspaces open.|尚未打开工作区。
    No projects created|尚未创建项目
    Create a project first.|请先创建项目。
    Loading hosts|正在加载主机
    Hidden hosts|隐藏的主机
    SSH config|SSH 配置
    Couldn't load your SSH hosts|无法加载 SSH 主机
    Couldn't load your SSH hosts. You can still type one.|无法加载 SSH 主机，你仍可手动输入。
    Loading Repositories|正在加载仓库
    Type absolute path or navigate folders|输入绝对路径或浏览文件夹
    Choose file|选择文件
    Use Default|使用默认设置
    Find References|查找引用
    Close references|关闭引用
    Markdown view mode|Markdown 视图模式
    At mention code block|引用代码块
    Toggle file diff|切换文件差异视图
    Open in Notebook View|在笔记本视图中打开
    Copy content|复制内容
    Copy Image|复制图片
    Save Image|保存图片
    Copy Image Address|复制图片地址
    Copy full URL to clipboard|复制完整网址到剪贴板
    Click to copy URL|点击复制网址
    Link copied|链接已复制
    Download File|下载文件
    Filter rows|筛选行
    Clear row filter|清除行筛选
    Clear file filter|清除文件筛选
    Clear filter|清除筛选
    Empty table|空表格
    No files or folders found|未找到文件或文件夹
    Empty directory|空目录
    Couldn't search files|无法搜索文件
    No matching files|没有匹配的文件
    Match Case (Aa)|区分大小写 (Aa)
    Match Whole Word (ab)|全词匹配 (ab)
    Use Regular Expression (.*)|使用正则表达式 (.*)
    Previous Match (Shift+Enter)|上一个匹配项 (Shift+Enter)
    Next Match (Enter)|下一个匹配项 (Enter)
    Close (Escape)|关闭 (Esc)
    Close (Esc)|关闭 (Esc)
    Current Page|当前页
    More toolbar actions|更多工具栏操作
    Search in document|在文档中搜索
    Text Selection|选择文本
    Toggle Thumbnails|切换缩略图
    Thumbnails|缩略图
    Fit Mode|适应模式
    Page|页
    Select text in the PDF and click + Add to start commenting.|选中 PDF 中的文字并点击「＋ 添加」即可评论。
    Connecting to terminal|正在连接终端
    Starting terminal|正在启动终端
    No active terminals|没有正在运行的终端
    Resize terminal panes|调整终端窗格大小
    Full View|完整视图
    Drag to move|拖动以移动
    Drag to resize, double-click to reset|拖动调整大小，双击重置
    Unstage change|取消暂存更改
    Stage change|暂存更改
    Discard unstaged changes|放弃未暂存的更改
    Include unstaged changes|包含未暂存的更改
    Added (Staged)|新增（已暂存）
    Untracked (Unstaged)|未跟踪（未暂存）
    Staged index changes and working tree changes|暂存区和工作树中的更改
    Commit succeeded|提交成功
    Amend succeeded|修改提交成功
    Failed to Commit|提交失败
    Failed to Amend|修改提交失败
    Failed to Push|推送失败
    Failed to Generate Commit Message|生成提交说明失败
    Amend|修改上次提交
    Push|推送
    Uncommitted|未提交
    Detached at|分离头指针位于
    Show Remote Control QR code|显示远程控制二维码
    Remote Control link|远程控制链接
    Continue your work from another device with Remote Control. Scan the QR code or open the link below.|通过远程控制在其他设备上继续工作。请扫描二维码或打开下方链接。
    Enter device name|输入设备名称
    Device name|设备名称
    Computer|电脑
    Computer Use|电脑操作
    Computer app access|应用访问权限
    Control which apps the agent can use without asking. Terminals, code editors, password managers, and System Settings are always blocked.|设置智能体无需询问即可使用的应用。终端、代码编辑器、密码管理器和系统设置始终禁止访问。
    Computer windows|电脑窗口
    Computer steps|电脑操作步骤
    Computer is working|正在操作电脑
    Window hidden for privacy|为保护隐私已隐藏窗口
    No active computer session|暂无活动的电脑会话
    Starting computer view|正在启动电脑视图
    Screen is locked|屏幕已锁定
    Screen Recording|屏幕录制
    Browser agents|浏览器智能体
    Browser steps|浏览器操作步骤
    Browser actions|浏览器操作
    Live browser|实时浏览器
    Live preview unavailable|实时预览不可用
    Browser is working|正在操作浏览器
    Starting the browser|正在启动浏览器
    Launching the browser|正在启动浏览器
    No active browser session|暂无活动的浏览器会话
    No browser pages open|没有打开的网页
    Browser downloads|浏览器下载
    Open URL|打开网址
    Open link|打开链接
    Open search in external browser|在外部浏览器中搜索
    Address bar suggestions|地址栏建议
    Remove from history|从历史记录移除
    Remove from history (Shift+Delete)|从历史记录移除 (Shift+Delete)
    Close downloads|关闭下载列表
    Cancel download|取消下载
    Remove from list|从列表中移除
    View site information|查看网站信息
    Cookies and site data|Cookie 和网站数据
    This site can't be reached|无法访问此网站
    This page isn't working|此网页无法正常运行
    Page contents|网页内容
    View page|查看网页
    Mention page|引用网页
    Capture screenshot|截取屏幕
    Capture console logs|获取控制台日志
    Screenshot|屏幕截图
    Confirm Browser Interaction|确认浏览器操作
    Confirmation required to execute this step|执行此步骤前需要确认
    Sensitive action confirmation|敏感操作确认
    Denied Sites|禁止访问的网站
    The agent was prevented from accessing some sites|智能体对部分网站的访问已被阻止
    Open Browser Setup|打开浏览器设置
    Zoom out (-)|缩小 (-)
    Zoom in (+)|放大 (+)
    Reset Zoom|重置缩放
    Full screen|全屏
    No internet. Agent features may not work.|网络未连接，智能体可能无法正常工作。
    Select Billing Model|选择计费方式
    Choose a Subscription|选择订阅
    Other License|其他许可
    Loading licenses...|正在加载许可
    Other plan options|其他方案
    Select plan|选择方案
    Your plans|你的方案
    No plan found|未找到可用方案
    No plan found for this account. Antigravity may not be set up or available for your organization yet.|此账号没有可用方案。你的组织可能还未启用 Antigravity。
    I have a Gemini Enterprise plan or a Google Cloud project|我有 Gemini 企业版方案或 Google Cloud 项目
    Free tier conversations may be used to improve Google products and AI models, and may be reviewed by people. Avoid sharing confidential information.|免费版对话可能用于改进 Google 产品和 AI 模型，也可能由人工审核。请勿分享机密信息。
    Loading plans...|正在加载方案
    Validate|验证
    Validating setup script|正在验证设置脚本
    Setup script ran successfully.|设置脚本已成功运行。
    Setup script failed.|设置脚本运行失败。
    Delete All Data|删除所有数据
    Couldn't delete your data. Try again.|无法删除数据，请重试。
    Invite a Friend|邀请好友
    By using this app, you agree to its|使用此应用即表示你同意其
    Terms of Service|服务条款
    These settings can only be changed on the computer running the app, not from a remote session.|这些设置只能在运行应用的设备上修改。
    Scan the code to open this device in Remote Control, or|扫描二维码通过远程控制打开此设备，或
    Loading Remote Control QR code|正在加载远程控制二维码
    Windows Subsystem for Linux|适用于 Linux 的 Windows 子系统
    Run the app against a Linux environment. Connecting relaunches the app into the selected WSL distro.|使用 Linux 环境运行应用。连接后将在所选的 WSL 发行版中重新启动。
    Local Windows environment|本地 Windows 环境
    The app is currently connected to a WSL distro. Reopening locally relaunches it directly on Windows.|应用当前已连接到 WSL 发行版。选择在本机重新打开后，将直接在 Windows 上启动。
    Revoke all Always|撤销全部永久授权
    App permissions were reset. Every app asks again.|应用权限已重置。每个应用都会重新询问。
    App permissions are unavailable right now.|暂时无法获取应用权限。
    No saved app permissions.|没有已保存的应用权限。
    These allowed domain rules are set by your organization's administrator and cannot be removed.|这些允许的域名由组织管理员设置，无法移除。
    Opened from|打开来源
    Choose what to clear from the built-in browser. It can't be undone.|选择要从内置浏览器清除的数据。此操作无法撤销。
    Visited URLs and autocomplete suggestions.|访问过的网址和自动补全建议。
    Cookies and other site data|Cookie 和其他网站数据
    Cookies, site storage and cache. Signs you out of all sites in the built-in browser and reloads its open tabs.|包括 Cookie、网站存储和缓存。清除后将退出内置浏览器中的所有网站，并重新加载打开的标签页。
    An agent is using the built-in browser. Clearing its data signs the agent out of sites and may interrupt its task.|智能体正在使用内置浏览器。清除数据会使智能体退出网站，并可能中断任务。
    Couldn't clear browsing data. Try again.|无法清除浏览数据，请重试。
    No local Chrome profile available. Managed and work profiles are excluded.|没有可用的本地 Chrome 个人资料。受管理的个人资料和工作资料已排除。
    No sites have cookies in this Chrome profile.|此 Chrome 个人资料中没有网站 Cookie。
    Couldn't load cookies.|无法加载 Cookie。
    No sites have cookies in the built-in browser.|内置浏览器中没有网站 Cookie。
    Back to Cookies by Site|返回各网站的 Cookie 列表
    Import from Chrome|从 Chrome 导入
    Import selected|导入所选项
    Folder where files downloaded in the built-in browser are saved.|内置浏览器保存下载文件的文件夹。
    Please describe the issue in detail. The more actionable your feedback, the quicker our team can address your request. Some helpful information includes|请详细描述问题。信息越具体，我们就越能快速处理你的反馈。可提供以下信息
    Steps to reproduce the issue|复现问题的步骤
    Expected behavior|预期结果
    Actual behavior|实际结果
    Any error messages|错误信息
    Any relevant information|其他相关信息
    Please describe the feature you'd like to see. The more detailed the requirements, the easier it will be for our team to incorporate your ideas. Some helpful information includes|请详细描述你期望的功能。清晰的需求有助于我们采纳你的建议。可提供以下信息
    What is missing in your workflow|当前工作流缺少的功能
    What you would like to see to address this gap in your workflow|希望如何补足这项功能
    How this feature would help you and other users|该功能对你和其他用户的帮助
    Please describe your auth or billing issue. More details will help our support team resolve your issue quicker. Some helpful information includes|请说明登录验证或计费问题。提供更多细节有助于我们尽快解决。可提供以下信息
    What quota or feature is being incorrectly limited|哪项额度或功能受到错误限制
    What functionality you expect your account tier to have available that is missing|账号所属方案应有却缺失的功能
    Any error messages seen when trying to log in|尝试登录时看到的错误信息
    Use this form if you cannot connect to Remote Control. If your instance is already connected and you are experiencing issues in the browser, report directly from the Remote Control web page so that relevant logs are included. Some helpful information includes|如果无法连接远程控制，请通过此表单反馈。如果已连接但在浏览器中遇到问题，请直接从远程控制网页报告，以便附上相关日志。可提供以下信息
    Whether it never connects or is intermittent/flaky|始终无法连接，还是连接不稳定
    Did restarting the desktop app help?|重启桌面应用后是否解决？
    Join the Google Chat space|加入 Google Chat 群组
    Ask questions, report issues, and discuss features|提问、报告问题和讨论功能
    Feedback Type|反馈类型
    Steps to Reproduce|复现步骤
    Screenshot must be under 10 MB|截图必须小于 10 MB
    Attach a screenshot (optional)|附加截图（可选）
    Attaching logs requires an email address|附加日志需要填写电子邮箱
    Submitting...|正在提交
    We recommend attaching logs. Attaching logs will help the Antigravity team act on and prioritize your feedback.|建议附上日志，方便 Antigravity 团队确定反馈的处理优先级。
    Visit|访问
    Legal Help|法律帮助
    your Google AI Studio key|你的 Google AI Studio 密钥
    Permission decision|权限决定
    Edit permission target|编辑权限目标
    Site Access|网站访问权限
    Organization Allowed Domains (Read-Only)|组织允许的域名（只读）
    Browsing data|浏览数据
    Cookies by Site|按网站管理 Cookie
    Clear Browsing Data?|清除浏览数据？
    Clear cookies and site data|清除 Cookie 和网站数据
    Sites in Chrome|Chrome 中的网站
    Sites with cookies|存有 Cookie 的网站
    Chrome profile|Chrome 个人资料
    Checking Chrome profiles|正在检查 Chrome 个人资料
    Search sites|搜索网站
    No recent downloads|最近没有下载
    Browser Actuation Permissions|浏览器操作权限
    Execute URLs|可操作的网址
    Allow/deny agent browser actuation access to specific URLs.|允许或禁止智能体在特定网址操作浏览器。
    Allow/deny agent browser file downloads from specific sites.|允许或禁止智能体从特定网站下载文件。
    One list for all websites the agent can visit or read. Accessible from both General → Permissions and Browser.|在同一列表中管理智能体能够访问或读取的网站。可从「通用 → 权限」或「浏览器」进入。
    Allow or block sites from saving files to your computer through the built-in browser.|允许或禁止网站通过内置浏览器保存文件到电脑。
    Clear history, cookies and site data from the built-in browser, or manage cookies for each site.|清除内置浏览器的历史记录、Cookie 和网站数据，或单独管理每个网站的 Cookie。
    Allow/deny agent read access to specific files or directories.|允许或禁止智能体读取指定文件或目录。
    Allow/deny agent write access to specific files or directories.|允许或禁止智能体写入指定文件或目录。
    Allow/deny agent read access to specific URLs or domains.|允许或禁止智能体读取指定网址或域名。
    Allow/deny specific terminal commands.|允许或禁止执行特定终端命令。
    Allow/deny agent command execution outside the sandbox.|允许或禁止智能体在沙盒外执行命令。
    External tools the agent can call via Model Context Protocol.|智能体可通过模型上下文协议（MCP）调用的外部工具。
    Configure allowed and denied paths for file reads and writes.|设置允许或禁止读写文件的路径。
    Configure the websites the agent can visit or read.|设置智能体可以访问或读取的网站。
    Configure allowed and denied URLs for reading.|设置允许或禁止读取的网址。
    Configure allowed terminal commands.|设置允许执行的终端命令。
    Configure allowed commands outside the sandbox.|设置允许在沙盒外执行的命令。
    Configure external tools via Model Context Protocol.|通过模型上下文协议（MCP）设置外部工具。
    Changes plugins can make without asking.|插件无需询问即可进行的更改。
    Configure GitHub access policies.|设置 GitHub 访问策略。
    Outside of folders file access policy|工作目录外的文件访问策略
    Restricts agent tools to a secure, isolated local sandbox.|将智能体工具限制在安全、隔离的本地沙盒内。
    Configures how the agent tries to access files outside of its working folders.|设置智能体访问工作目录外文件的方式。
    Controls whether terminal commands require your approval before running.|设置终端命令运行前是否需要你批准。
    Configure workspace-specific permissions, resources, and customizations.|管理此工作区的权限、资源和自定义项。
    Allowed by you|你已允许
    Revoke all|全部撤销
    Included with plugin|插件自带
    These come with the plugin and can't be revoked.|这些权限随插件提供，无法撤销。
    Nothing is always allowed. You'll be asked before this plugin makes changes.|尚未授予永久权限。插件进行更改前会先询问你。
    Your agent's ability to execute commands is also controlled by enterprise security policies.|智能体的命令执行权限也受企业安全策略约束。
    Access grants|已授予的权限
    Commands and files these agents can use.|这些智能体可使用的命令和文件。
    Folders these agents can access.|这些智能体可以访问的文件夹。
    Never allow|始终禁止
    Site|网站
    Target|目标
    Confirmation|确认
    Unverified|未验证
    Verifying action|正在验证操作
    Blocked|已阻止
    Granted|已授权
    Enable Recommended Skills|启用推荐技能
    Loading customizations|正在加载自定义项
    No customizations match your search.|没有与搜索条件匹配的自定义项。
    Loading skills|正在加载技能
    No skills available|暂无可用技能
    Delete skill|删除技能
    Replace skill|替换技能
    Browse rules|浏览规则
    Filter skills and rules|筛选技能和规则
    Configure default behaviors, skills, and MCP servers.|设置默认行为、技能和 MCP 服务器。
    The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.|下方列出了规则、技能和 MCP 等自定义项占用的 Token。超出预算时，较大的规则会改用路径引用，过大的自定义项将自动排除。
    There are no customizations enabled.|尚未启用自定义项。
    No token data available.|暂无 Token 数据。
    Excluded|已排除
    Path copied!|路径已复制！
    Plugin Operation Error|插件操作出错
    Custom Agent Error|自定义智能体出错
    Browse the Marketplace|浏览插件市场
    Marketplace notice|插件市场通知
    Loading plugins|正在加载插件
    Loading plugin|正在加载插件
    Loading available plugins|正在加载可用插件
    No plugins available|暂无可用插件
    No matching plugins found.|没有找到匹配的插件。
    Browse and enable plugins from the Build With Google catalog.|浏览并启用 Build With Google 目录里的插件。
    Install this plugin to see the commands it adds, along with its skills, agents and MCP servers.|安装此插件后可查看它提供的命令、技能、智能体和 MCP 服务器。
    Installed plugins sync across your desktop and remote sessions.|已安装的插件会在桌面和远程会话间同步。
    This extension has no declared permissions requiring user input.|此扩展未声明需要你确认的权限。
    Resolving permissions|正在检查权限
    Review contents|检查内容
    Add anyway|仍然添加
    Available Locally|本机可用
    Available in Remote|远程可用
    Disabled. Open Details to finish setup or enable.|已停用。打开详情以完成设置或启用。
    Removed from the marketplace. Stays installed until you uninstall it.|已从市场下架，仍会保留在本机，直到你卸载。
    Currently installed|当前已安装
    Installed separately|已单独安装
    No longer available|已不可用
    Managed by plugin|由插件管理
    No plugin loads from this folder.|没有从此文件夹加载插件。
    Replace with|替换为
    Replace|替换
    Replacing removes the currently installed plugin and installs the new one in its place.|替换将移除当前插件并安装新插件。
    Review bundle before adding|添加前检查插件包
    What's in this bundle|插件包内容
    Bundles|插件包
    Loading bundles|正在加载插件包
    Loading bundle|正在加载插件包
    No bundles available.|暂无可用的插件包。
    This bundle has no plugins yet.|此插件包还没有插件。
    Disabling or removing this bundle doesn't affect it.|停用或移除此插件包不会影响它。
    Category|类别
    Manifest Changes|清单更改
    Source|来源
    Built In|内置
    Website|网站
    Repository|仓库
    Local only|仅本机
    Apps connected to your account|已连接你账号的应用
    Services this plugin connects to on your behalf.|此插件会代你连接的服务。
    Enable this plugin to manage its accounts.|启用此插件以管理其账号。
    Side Pane UI Available|可在侧面板中打开
    Plugin panel is stopped.|插件面板已停止运行。
    Could not load plugin panels|无法加载插件面板
    Could not load the plugin panel.|无法加载插件面板。
    Failed to load plugin. Please try again.|加载插件失败，请重试。
    Failed to load plugins. Please try again.|加载插件列表失败，请重试。
    Failed to load more plugins. Please try again.|加载更多插件失败，请重试。
    MCP Servers Disabled|MCP 服务器已停用
    Your administrator has disabled MCP servers for this workspace.|管理员已为此工作区停用 MCP 服务器。
    Add MCP|添加 MCP
    Your MCP servers|你的 MCP 服务器
    Installed MCP Servers|已安装的 MCP 服务器
    Loading MCP servers|正在加载 MCP 服务器
    No MCP servers installed|未安装 MCP 服务器
    MCP Configuration Error|MCP 配置错误
    MCP Install Error|MCP 安装失败
    MCP Restart Error|MCP 重启失败
    MCP server error|MCP 服务器错误
    MCP error|MCP 错误
    Delete MCP Server|删除 MCP 服务器
    Browse MCP resources|浏览 MCP 资源
    Search for MCP servers to add to your configuration|搜索要添加到配置中的 MCP 服务器
    These MCP allowlist rules are enforced by your organization's administrator.|这些 MCP 允许列表规则由组织管理员强制执行。
    Add a remote MCP server by URL to use its tools in your agents.|通过网址添加远程 MCP 服务器，让智能体使用其工具。
    Server URL|服务器地址
    Configured servers|已配置的服务器
    Enter tool name or server|输入工具名称或服务器
    Enter the configuration values this MCP server needs. Saving restarts the server with them.|填写此 MCP 服务器需要的配置。保存后将按新配置重启服务器。
    Copy Config File Path|复制配置文件路径
    Ask the agent to diagnose and fix this server|请智能体诊断并修复此服务器
    Fix with Agent|让智能体修复
    Failed to save configuration.|保存配置失败。
    Failed to update permissions. Please try again.|更新权限失败，请重试。
    Sidecar error|辅助进程错误
    Close Logs Modal|关闭日志窗口
    Working Directory|工作目录
    Uptime|运行时长
    Host Endpoint|主机地址
    Recent Events|近期事件
    Full Logs|完整日志
    Loading hooks|正在加载钩子
    New hook name|新钩子名称
    Agent Hooks Configuration|智能体钩子配置
    Configure hooks that run on agent lifecycle events.|设置智能体在生命周期事件发生时运行的钩子。
    All tools (*)|所有工具 (*)
    Hook will trigger if any tool is executed.|执行任意工具时触发钩子。
    Hook will only trigger if the tool name matches run_command.|仅在工具名为 run_command 时触发钩子。
    Hook will only trigger if the tool name matches run_command or view_file.|仅在工具名为 run_command 或 view_file 时触发钩子。
    Browser tools (browser_.*)|浏览器工具 (browser_.*)
    Hook will only trigger if the tool name starts with browser_.|仅在工具名以 browser_ 开头时触发钩子。
    Add Hook Card|添加钩子卡片
    Delete Hook|删除钩子
    Delete Handler|删除处理程序
    Event|事件
    Target Tools|目标工具
    Timeout|超时
    Definition|定义
    Applied|已应用
    Adding|正在添加
    Add & apply|添加并应用
    Enabling|正在启用
    Enable & apply|启用并应用
    Time|时间
    How often|重复频率
    Day of the week|星期几
    Number of hours|间隔小时数
    Repeat unit|重复单位
    Day of the month|每月几号
    Search by name or username|按姓名或用户名搜索
    Search identities|搜索身份
    Prompt to run when triggered...|触发时运行的提示词
    Edit task title|编辑任务标题
    Edit in chat|在对话中编辑
    Untrusted sidecar|不受信任的辅助进程
    Where it runs|运行位置
    Remove trigger|移除触发器
    Search triggers|搜索触发器
    What should the agent do on each run? For example: summarize new bugs assigned to me and anything that changed overnight.|每次运行时，智能体需要做什么？例如，汇总新分配给我的缺陷和昨晚的变更。
    Machine|设备
    Runs as|运行身份
    For example: every morning, summarize new bugs assigned to me and anything that changed overnight.|例如，每天早上汇总新分配给我的缺陷和昨晚的变更。
    For example: Morning bug summary|例如，晨间缺陷汇总
    Refresh all credentials|刷新所有凭据
    Set up remote automation in chat|在对话中设置远程自动化
    Not scheduled|未设置计划
    Hourly|每小时
    Weekdays|工作日
    builtin|内置
    This skill came from the marketplace, so you can add it again whenever you need it.|这项技能来自市场，需要时可以重新添加。
    Repeat every|重复间隔
    Runs|运行记录
    in the same conversation|在同一对话中
    Runs in|运行位置
    Each run continues this automation's latest unarchived conversation, or starts one if there is none.|每次运行会延续此自动化最近一次未归档的对话。如果没有，就会新建对话。
    No instructions.|暂无指令。
    Instructions|指令
    No command.|暂无命令。
    All runs|全部运行记录
    Execution Identity|执行身份
    Events|事件
    Sidecar feature is not available.|辅助进程功能不可用。
    No runs yet|暂无运行记录
    Standalone|独立运行
    Where should it run?|在哪里运行？
    An automation with this name already exists on this computer. Run it remotely, or go back and rename it.|这台电脑上已有同名自动化。你可以选择远程运行，或返回修改名称。
    When should it run?|何时运行？
    No automations yet|暂无自动化
    Run a prompt on a schedule, like a morning summary of yesterday's changes. Runs show up here.|按计划运行提示词，例如每天早上汇总昨天的变更。运行记录会显示在这里。
    Create with Prompt|用提示词创建
    Set up or change a remote automation in chat|在对话中设置或更改远程自动化
    Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.|描述要执行的任务和运行时间，智能体会向你确认细节并配置计划。
    Set up in chat|在对话中设置
    Loading trajectory...|正在加载运行记录
    Every hour|每小时
    Every day|每天
    Every weekday|每个工作日
    Every week|每周
    hours|小时
    week|周
    month|月
    Keep|保留
    Where|位置
    When|时间
    What should it do?|要执行什么任务？
    Refreshed credentials for all automations.|已刷新所有自动化的凭据。
    Failed to refresh credentials|刷新凭据失败
    Account connection was not completed.|账号连接未完成。
    Failed to create automation.|创建自动化失败。
    Recording shortcut for|正在录制快捷键
    Stop Editing|停止编辑
    Remove Shortcut|移除快捷键
    Shortcut|快捷键
    Reset All to Defaults|全部恢复默认设置
    Selected dictation languages|已选听写语言
    Search languages to add (e.g. English, Spanish, 中文, yue)...|搜索要添加的语言，例如英语、西班牙语、中文或粤语
    Toggle language list|展开或收起语言列表
    Dictation language options|听写语言选项
    Available dictation languages|可用的听写语言
    Voices|语音
    e.g., /path/to/file|例如 /path/to/file
    e.g., npm test|例如 npm test
    e.g., curl|例如 curl
    Choose between non-colliding VS Code defaults or standalone Antigravity chords.|选择不冲突的 VS Code 默认快捷键，或使用 Antigravity 独立组合键。
    All active Antigravity shortcuts and user keybinding overrides are managed directly by VS Code.|所有正在使用的 Antigravity 快捷键和用户自定义键位都由 VS Code 直接管理。
    Delete all recordings?|删除所有录音？
    Dictation|听写
    Try out early-stage features before they ship. These may be changed or removed at any time. These features are experimental, and we make no guarantees about performance or functionality.|提前试用尚未正式发布的功能。这些实验性功能随时可能更改或移除，性能和可用性尚无保证。
    Background tasks and terminals agents left running, across all conversations.|查看所有对话中智能体仍在运行的后台任务和终端。
    Manage your keybinding scheme and customize shortcuts in VS Code.|在 VS Code 中管理键位方案和自定义快捷键。
    Org required|组织要求
    Org recommended|组织推荐
    Save audio recordings|保存录音
    Only stored on your machine.|仅保存在本机。
    Recordings|录音
    VS Code keyboard shortcuts|VS Code 快捷键
    Inspect live bindings or record custom key chords filtered to|查看当前快捷键或录制自定义组合键，筛选条件为
    Press keys...|请按下快捷键
    No keyboard shortcuts found matching your filter.|未找到符合筛选条件的快捷键。
    Auto-detect (browser defaults)|自动检测（浏览器默认设置）
    Click items to multi-select · Drag or ‹/› pills to reorder|点击多选，拖动或使用 ‹/› 调整顺序
    Dictation languages|听写语言
    Constrain voice dictation to selected languages in priority order. Leave empty to auto-detect.|按优先顺序使用所选语言进行听写。留空则自动检测。
    Reset to auto|恢复自动检测
    Delete all|全部删除
    Good voice call|语音通话体验良好
    Bad voice call|语音通话体验不佳
    Additional voice call feedback|补充语音通话反馈
    Remove audio|移除音频
    Back to modes, choose model for|返回模式列表，选择模型
    Hide Seasonal Touches|隐藏节日装饰
    Dismiss microphone warning|关闭麦克风警告
    Stop transcription|停止转写
    Paste authorization code|粘贴授权码
    reorder|重新排序
    Switch mic|切换麦克风
    Finalizing transcription...|正在完成转写
    Sending transcribed message...|正在发送转写消息
    Set up|设置
    Listening. Ask anything.|正在聆听，请说。
    Thanks for the feedback|感谢你的反馈
    Rate call|评价通话
    Summarizing call|正在总结通话
    Misheard me|听错了我的话
    Made things up|编造内容
    Too wordy|过于啰嗦
    Too slow|反应太慢
    Didn't do it|没有完成任务
    Call dropped|通话中断
    Cut me off|打断了我
    Got it done|完成了任务
    Clear answers|回答清楚
    Understood me|理解了我的意思
    Accurate|内容准确
    Natural voice|声音自然
    Fast replies|回复迅速
    Generations|生成次数
    Voice dictation error|语音听写出错
    Invalid Media|媒体无效
    Error fetching MCP prompt|获取 MCP 提示词出错
    Use /feedback on its own to open the feedback form|单独输入 /feedback 即可打开反馈表单
    Feedback is not available here|此处无法提交反馈
    Paste .env entries|粘贴 .env 配置
    Dismiss error|关闭错误提示
    Network Secret|网络密钥
    Environment Variable|环境变量
    Code in the environment can read this value directly. Use Network Secrets for API keys instead.|环境中的代码可以直接读取此值。请使用网络密钥保存 API 密钥。
    Never exposed inside your environment. The proxy injects this secret only on requests to allowed hosts.|该密钥不会暴露在环境中。代理仅在请求已获准的主机时注入密钥。
    Paste a single KEY=VALUE line or fill fields below|粘贴一行 KEY=VALUE，或填写下方字段
    Paste .env|粘贴 .env
    Parse .env|解析 .env
    Auth format|认证格式
    Scope|作用范围
    Environment error|环境错误
    Are you sure you want to delete|确定要删除
    Please list the steps to reproduce the issue|请列出复现问题的步骤
    Delete key|删除密钥
    Paste auth code|粘贴授权码
    e.g. work|例如，工作
    Label for|标签
    Paste code|粘贴代码
    Authorization code for|授权码
    Filter resources...|筛选资源
    Remove resource|移除资源
    Retry loading sign-in for|重试加载登录页
    Retry loading|重新加载
    Continue to Sign In|继续登录
    Enter authorization code...|输入授权码
    Account this MCP server uses|此 MCP 服务器使用的账号
    Sign in to|登录到
    Sign-in required|需要登录
    Waiting for you to finish signing in|正在等待你完成登录
    Needs re-auth|需要重新认证
    Make default|设为默认
    No sign-in needed|无需登录
    Enable the plugin to sign in.|启用插件后即可登录。
    Finish signing in in your browser.|请在浏览器中完成登录。
    Paste a code instead|改用粘贴授权码
    Get API key|获取 API 密钥
    Scopes|权限范围
    Paste the code shown after you sign in.|粘贴登录后显示的授权码。
    Restart sign-in|重新开始登录
    Not connected|未连接
    No matching resources found.|未找到匹配的资源。
    Missing a repository? Configure on GitHub|缺少仓库？前往 GitHub 配置
    If your server requires an OAuth redirect URI, register|如果服务器需要 OAuth 重定向 URI，请注册
    Your sign-in page was opened in a new browser tab. If your browser blocked the popup, open it directly below.|登录页已在浏览器新标签页中打开。如果浏览器拦截了弹窗，可在下方直接打开。
    Open sign-in page|打开登录页
    Authenticate|身份验证
    Accounts tab|账号选项卡
    Signed in as|当前登录账号
    Needs reconnect|需要重新连接
    Developer|开发者
    To switch accounts, sign out in the|如需切换账号，请先退出登录
    Setup required|需要设置
    Unauthenticated|未认证
    App update required|需要更新应用
    Plugin update required|需要更新插件
    Backoff|退避等待
    Set up authentication|设置身份验证
    Go to Accounts|前往账号
    Trouble signing in? Enter authorization code|无法登录？输入授权码
    Sign in in your browser, then paste the authorization code shown on the callback page.|在浏览器中登录，然后粘贴回调页面上显示的授权码。
    Authorization code|授权码
    Last Used|上次使用
    Other sign-in options|其他登录选项
    Use Business Account|使用企业账号
    Business Account Sign In|企业账号登录
    Use Advanced SSO Config|使用高级单点登录配置
    Use this if your admin gave you a WIF config. Paste it below to sign in.|如果管理员提供了 WIF 配置，请粘贴到下方登录。
    Email|电子邮箱
    WIF Config|WIF 配置
    Having trouble signing in?|登录遇到困难？
    Use enterprise SSO|使用企业单点登录
    Workforce Identity Federation URL|员工身份联合网址
    Having trouble? Let us know|遇到困难？请告诉我们
    Use Google Cloud project instead|改用 Google Cloud 项目
    There was an unexpected issue setting up your account.|设置账号时出现意外错误。
    Continue with different account|换一个账号继续
    Please verify your account, then sign in again to continue. Learn more by visiting our|请验证账号，然后重新登录以继续。详情请参阅
    FAQ|常见问题
    Enter Google Cloud Project Details|输入 Google Cloud 项目信息
    Google Cloud Project ID|Google Cloud 项目 ID
    This Google Cloud project is not supported. Input a different project, or sign in with another account.|不支持此 Google Cloud 项目。请输入其他项目，或使用其他账号登录。
    Sign in with a different account|使用其他账号登录
    Remove policy|移除策略
    Workflow files|工作流文件
    e.g. ci.yml,deploy.yml or *|例如 ci.yml,deploy.yml 或 *
    Workflow refs|工作流引用
    e.g. main,dev or *|例如 main,dev 或 *
    e.g. jetski or *|例如 jetski 或 *
    Delete repository policy|删除仓库策略
    e.g. google or *|例如 google 或 *
    Delete organization policy|删除组织策略
    Get started with Remote Control|开始使用远程控制
    GitHub Personal Access Token|GitHub 个人访问令牌
    GitHub Policies|GitHub 策略
    Enable fine-grained GitHub permissions and define the org, repository, and resource-level access the agent is allowed to use.|启用细粒度权限，指定允许智能体访问的组织、仓库和资源。
    GitHub Permissions|GitHub 权限
    A new version is available.|有可用的新版本。
    To update|更新步骤
    Go to the machine you are controlling and quit Antigravity. It installs pending updates the next time it starts.|请在被控设备上退出 Antigravity。下次启动时将安装待处理的更新。
    Start it again.|重新启动应用。
    Reload this window.|重新加载此窗口。
    Validated with GitHub and stored in|已通过 GitHub 验证，保存位置为
    Create a token|创建令牌
    Authenticated as|已通过认证，身份为
    Agent can|智能体可以
    Agent can run|智能体可以运行
    Repositories|仓库
    A comma-separated list like repo-a, repo-b, or * for all.|用英文逗号分隔仓库名称，如 repo-a, repo-b，或用 * 表示全部。
    Contents|仓库内容
    Read access to code, refs, commits, and other repository contents.|允许读取代码、引用、提交及其他仓库内容。
    Read access|读取权限
    Toggle this on to enable read access on contents.|开启后允许读取仓库内容。
    Issues|议题
    Allow creating issues and grant access to specific issues.|允许创建议题和访问指定议题。
    Issue creation|创建议题
    Toggle this on to allow creating new issues.|开启后允许创建新议题。
    Access rules|访问规则
    Grant the selected actions on the listed issue numbers — a comma-separated list like 1, 2, 3, or * for all.|允许对指定议题执行所选操作。用英文逗号分隔编号，如 1, 2, 3，或用 * 表示全部。
    Pull requests|拉取请求
    Allow opening pull requests and grant access to specific PRs.|允许发起拉取请求和访问指定的拉取请求。
    Pull request creation|创建拉取请求
    Toggle this on to allow creating new pull requests.|开启后允许发起新的拉取请求。
    Grant the selected actions on the listed pull request numbers — a comma-separated list like 1, 2, 3, or * for all.|允许对指定拉取请求执行所选操作。用英文逗号分隔编号，如 1, 2, 3，或用 * 表示全部。
    Remote branches|远程分支
    Grant create, update, or delete access to specific branches.|允许创建、更新或删除指定分支。
    Grant the selected actions on the listed branch names — a comma-separated list like main, dev, prod (glob patterns like fix-* allowed), or * for all.|允许对指定分支执行所选操作。用英文逗号分隔分支名，如 main, dev, prod。支持 fix-* 等通配模式，* 表示全部。
    Workflow runs|工作流运行记录
    Grant read access to workflow runs and allow dispatching workflows on specific files and refs.|允许读取工作流运行记录，并对指定文件和引用触发工作流。
    Run visibility|运行记录可见范围
    Allow reading workflow runs (list, view, watch) across the whole repository.|允许列出、查看和跟踪整个仓库的工作流运行记录。
    Each rule lets the agent run the listed workflow files on the listed refs — each a comma-separated list like ci.yml, deploy.yml and main, dev (glob patterns like fix-* allowed), or * for all. Both fields must be set for a rule to grant anything.|每条规则允许智能体在指定引用上运行指定工作流。两个字段都必填，用英文逗号分隔，例如 ci.yml, deploy.yml 和 main, dev。支持 fix-* 等通配模式，* 表示全部。
    Organizations|组织
    A comma-separated list like org-a, org-b, or * for all.|用英文逗号分隔组织名，例如 org-a, org-b，或用 * 表示全部。
    Host|主机
    Copy gh auth login command|复制 gh auth login 命令
    Connect GitHub|连接 GitHub
    Go to slide|前往幻灯片
    Media actions|媒体操作
    e.g., chromium/chromium/src|例如 chromium/chromium/src
    e.g., main or refs/heads/main|例如 main 或 refs/heads/main
    Streamed browser viewport|浏览器实时画面
    Toggle Google Cloud projects|切换 Google Cloud 项目
    Billing model|计费模式
    Available licenses|可用许可
    United States|美国
    Europe|欧洲
    Verify|验证
    Enlarged media|放大的媒体
    Sent|已发送
    Owner|所有者
    Reply|回复
    Let the agent open URLs, read web pages, and interact with browser content. This gives the agent access to important (and often critical) knowledge and methods of validation, but any browser integration does increase exposure to external malicious parties for security exploits.|允许智能体打开网址、读取网页并与浏览器内容交互。智能体可借此获取重要知识、验证结果，但接入浏览器也会增加外部恶意攻击的风险。
    Include Jetski default customizations|包含 Jetski 默认自定义项
    Include default customizations, such as default skills.|包含默认技能等自定义项。
    Nickname|昵称
    A nickname for identifying this application in the companion website. Changing this will restart the connection.|用于在配套网站中识别此应用。更改昵称将重新连接。
    Default workspace VCS|工作区默认版本控制系统
    VCS used when creating a new workspace, including workspaces generated based off your initial prompt.|用于创建新工作区，包括根据初始提示词生成的工作区。
    Default Cog repository|默认 Cog 仓库
    Git-on-Borg repository used when creating a new Cog workspace from your initial prompt (e.g., chromium/chromium/src or android/platform/superproject).|根据初始提示词创建 Cog 工作区时使用的 Git-on-Borg 仓库，例如 chromium/chromium/src 或 android/platform/superproject。
    Default Cog branch / ref|默认 Cog 分支或引用
    Optional branch or ref used when creating a new Cog workspace (defaults to main if unset).|创建 Cog 工作区时使用的可选分支或引用，留空则使用 main。
    Sync JJ worktrees to head|将 JJ 工作树同步到最新版本
    Sync newly created JJ worktrees to head when starting a conversation.|开始对话时，将新建的 JJ 工作树同步到最新版本。
    Use full VCS clones for Best of N|多方案择优时完整克隆版本库
    Before|之前
    After|之后
    Open any web app or dev server in an isolated browser tab shared with the agent.|在与智能体共享的独立浏览器标签页中打开网页应用或开发服务器。
    Open and control tabs from your own Chrome with your sign-ins, security key, and Split View.|在自己的 Chrome 中打开和控制标签页，使用已有登录状态、安全密钥和分屏功能。
    Attackers might be able to see the images you're looking at on this site and trick you by modifying them.|攻击者可能看到你在该网站浏览的图片，并通过篡改图片欺骗你。
    Your information (for example, passwords or credit card numbers) is private when it is sent to this site.|发送到此网站的信息（如密码或信用卡号）受到隐私保护。
    Use a Gemini Enterprise license purchased on your own Google Cloud project.|使用通过你自己的 Google Cloud 项目购买的 Gemini Enterprise 许可。
    Pay only for the tokens you use, billed through Gemini platform API.|仅按实际使用的 Token 数量付费，通过 Gemini 平台 API 结算。
    Permanently delete your|永久删除你的
    Marketing emails|营销邮件
    Google One referral|Google One 邀请
    Share your referral link with friends|与朋友分享你的邀请链接
    Managed by Enterprise Gateway|由企业网关管理
    Not signed in|尚未登录
    Pay As You Go|按用量付费
    Select your license|选择许可
    Gemini platform API|Gemini 平台 API
    Open in Remote Control|在远程控制中打开
    No compatible devices found.|未找到兼容设备。
    Open Desktop Hub window required|需要打开桌面端主窗口
    Open a Desktop Hub window on your host machine to stream and control built-in browser tabs.|在主机上打开桌面端主窗口，即可实时查看和控制内置浏览器标签页。
    Failed to parse settings. Fix and restart.|设置解析失败。请修正后重启。
    Provide Google Cloud Project|提供 Google Cloud 项目
    Your Antigravity use will be associated with provided project.|你的 Antigravity 用量将关联到所提供的项目。
    Choose Region|选择区域
    Select License|选择许可
    Contact your administrator to set up Gemini Enterprise for this project|请联系管理员为此项目设置 Gemini Enterprise
    Your Antigravity use will be associated with provided project. Make sure you trust the project ID before proceeding. Account activity and data may be logged by your organization.|你的 Antigravity 用量将关联到所提供的项目。请在继续前确认项目 ID 可信。你的组织可能会记录账号活动和数据。
    Files and resources in cloud workspaces|云工作区中的文件与资源
    Stored and mounted in your cloud environment|保存在云环境中并挂载到该环境
    Connected Google Drive and GitHub resources|已连接的 Google 云端硬盘及 GitHub 资源
    Manage and delete your data anytime|随时管理和删除数据
    Google3 Configuration|Google3 配置
    Danger Zone|危险操作
    Uploaded project files and in-chat attachments are stored on Google servers and mounted into your cloud sandbox so your agent can read and work with them.|上传的项目文件和对话附件会保存在 Google 服务器上，并挂载到你的云端沙盒，供智能体读取和处理。
    Files, folders, and repositories you connect are accessible to your agent in this project, including during background or scheduled runs.|智能体在此项目中可以访问你连接的文件、文件夹和仓库，后台任务和计划任务也可以访问。
    Remove individual uploaded files or connected resources in Project Settings, or delete a project or conversation to remove its stored files.|可在项目设置中移除单个上传文件或连接的资源，也可以删除整个项目或对话来清除其中保存的文件。
    Here's how uploaded files, attachments, and connected resources work in your cloud environment|了解云环境如何处理你上传的文件、附件和已连接的资源
    Avoid uploading highly sensitive data and verify actions taken by your agent. Make sure you have the|请避免上传高度敏感的数据，并核实智能体执行的操作。请确保你拥有
    necessary rights|必要的权利
    Prohibited Use Policy|禁止使用政策
    Google Antigravity Terms of Service|Google Antigravity 服务条款
    Google Privacy Policy|Google 隐私政策
    Uploaded files and connected resources are mounted in your cloud environment.|上传的文件和已连接的资源会挂载到云环境中。
    Are you sure you want to delete the|确定要删除
    This will permanently delete|这将永久删除
    Continue with Google Cloud|使用 Google Cloud 继续
    Build new features|开发新功能
    Debug and fix|调试和修复
    Research anything|研究各类问题
    Write and edit docs|撰写和编辑文档
    Hand off a feature and come back to working code.|交给智能体开发一项功能，回来时就能看到可运行的代码。
    Automatically reproduce bugs, trace causes, test fixes.|自动复现问题，追踪原因并测试修复效果。
    Ask about your code or any topic, get clear answers.|询问代码或其他话题，获得清晰解答。
    Draft documents, emails, and notes that sound like you.|用你的口吻起草文档、邮件和笔记。
    Other|其他
    Use theme to be imported with settings|使用随设置一同导入的主题
    Optimized for you|为你优化
    Built to help, not hurt|安全地提供帮助
    You are in control|控制权在你手中
    Stay up to date.|了解最新动态。
    Getting started with Google Antigravity|Google Antigravity 入门
    Build with one agent or a team|使用一个智能体或组建智能体团队
    Review plans and walkthroughs|审阅计划和执行总结
    Set the rules, define the boundaries.|设置规则，明确边界。
    Describe what you want. Your agent plans and builds it, and brings in other agents when needed.|描述你的需求，智能体会制定计划并负责实现，必要时还会邀请其他智能体协作。
    Comment on the plan before your agent starts, and get a walkthrough when it finishes.|在智能体开始前对计划提出意见，完成后查看执行总结。
    By default, agents work in folders you choose and ask before sensitive changes. Adjust this anytime in Settings.|默认情况下，智能体在你选择的文件夹中工作，涉及敏感更改时会先征求同意。你可以随时在设置中调整。
    Terms of Service & Data Use|服务条款和数据使用
    AI coding agents are known to have certain security risks, including autonomous code execution, data exfiltration, prompt injection and supply chain risks. Ensure that you monitor and verify all actions taken by the agent.|编程智能体可能带来自主执行代码、数据泄露、提示词注入和供应链等安全风险。请监督并核实智能体执行的所有操作。
    Terms and Privacy|条款和隐私
    Privacy Notice|隐私声明
    One last thing before getting started|开始前的最后一步
    Automated safeguards help to protect your conversations from insecure or unsafe content. That being said, users should be aware of potential agentic risks, including data exfiltration.|自动防护措施可帮助避免对话中出现不安全的内容。请留意使用智能体可能带来的风险，包括数据泄露。
    Allow Google to collect and use your Interactions data, subject to the|允许 Google 根据以下条款收集和使用你的互动数据
    Here's how you and your agents work together|了解你与智能体的协作方式
    Tip|提示
    Authentication Required|需要身份验证
    Please sign in using the Antigravity sidebar panel to view this page.|请在 Antigravity 侧栏登录后查看此页。
    Filter feed|筛选动态
    Cancel Task|取消任务
    No documents|暂无文档
    No links|暂无链接
    Cloud Conversation|云端对话
    Icon|图标
    e.g. Release helper|例如，发布助手
    Coordinator name|协调者名称
    Code Search|代码搜索
    Trajectory Debug View|运行调试视图
    Coordinator settings|协调者设置
    Toggle Virtual Machine|切换虚拟机
    Dismiss service announcement|关闭服务公告
    Switch environment (|切换环境 (
    Close new agents popover|关闭新智能体弹窗
    Close project invitations popover|关闭项目邀请弹窗
    drawing line preview|绘制线段预览
    drawing rectangle preview|绘制矩形预览
    square bounding box|正方形边框
    line bounding box|线段边框
    Scroll position|滚动位置
    Target text in PDF...|在 PDF 中查找文字
    Dismiss text selection notice|关闭文字选择提示
    GitHub: not signed in|GitHub 尚未登录
    Select or enter a workspace URI|选择或输入工作区 URI
    Workspace URI to switch to|切换到此工作区 URI
    Workspace folder suggestions|工作区文件夹建议
    Failed to send side question|发送旁问失败
    Failed to start side question|发起旁问失败
    Failed to proceed|操作失败
    Failed to continue|继续失败
    Message from|消息来自
    view full search results|查看完整搜索结果
    Failed to unarchive local project|取消归档本地项目失败
    Failed to clone project locally|克隆项目到本地失败
    Seek|跳转
    Back 5s (←)|后退 5 秒（←）
    Forward 5s (→)|前进 5 秒（→）
    Copy debug info|复制调试信息
    Get more access|获取更多权限
    Complete verification|完成验证
    Log back in|重新登录
    Purchase Credits|购买点数
    Enable Overages|启用超额使用
    Search Google Drive|搜索 Google 云端硬盘
    Send feedback or report a problem.|发送反馈或报告问题。
    Install or enable the Google Drive plugin in Customizations to search files with @drive: or paste Drive links|请在「自定义」中安装或启用 Google 云端硬盘插件，即可用 @drive: 搜索文件或粘贴云端硬盘链接
    Too many surveys|问卷太多
    Prompt too simple|提示词太简单
    Not suitable for Best-of-N|不适合多方案择优
    In a rush|时间紧迫
    Don't show this for 2 days|两天内不再显示
    Resolving link|正在解析链接
    Pick up this remote conversation on your phone or in any browser. Scan the QR code or open the link below.|在手机或任意浏览器上继续这次远程对话。扫描二维码或打开下方链接。
    Getting scripts...|正在获取脚本
    New Agent Script|新建智能体脚本
    Repo|仓库
    Something went wrong!|出了点问题！
    Not Found|未找到
    in a terminal|在终端中
    Grant repository access|授予仓库访问权限
    Hold|按住
    License|许可
    No matching results|未找到匹配结果
    An error was thrown.|出现错误。
    Chosen|已选
    Image rendering blocked (strict mode enabled)|已阻止图片渲染（已开启严格模式）
    Alt text|替代文字
    Image URL|图片网址
    Raw|原始内容
    Preview unavailable|无法预览
    Not available|不可用
    Image preview not available|无法预览图片
    Preview disabled (experiment off)|已停用预览（实验功能已关闭）
    Open Source Code|打开源代码
    Suggested plugin|推荐插件
    Expired · Action not taken|已过期 · 未执行操作
    In chat|在对话中
    Quick Start|快速入门
    Taking longer than usual to load|加载时间比平时长
    Loading preview|正在加载预览
    Take control|接管控制
    Issued to|颁发给
    Issued by|颁发者
    Valid until|有效期至
    Protocol|协议
    Sign in directly on Google.|直接在 Google 登录。
    1 Draft|1 份草稿
    This page is blocked in the built-in browser by your organization's Context-Aware Access policy.|你所在组织的情境感知访问权限政策已阻止内置浏览器打开此页。
    Open the page in system browser|在系统浏览器中打开此页
    Your connection is not private|你的连接不是私密连接
    Attackers might be trying to steal your information from|攻击者可能正在尝试窃取你在此网站上的信息
    Back to safety|返回安全页面
    For Antigravity Business consumption options, see|如需了解 Antigravity 企业版用量方案，请参阅
    Running (Dev only)|运行中（仅开发者）
    Nothing is running right now|目前没有正在运行的任务
    Running processes are killed. This cannot be undone.|运行中的进程将终止。此操作无法撤销。
    daemon|守护进程
    Modified in|修改位置
    Learn more about|详细了解
    Also includes|还包括
    This project was created for|此项目的创建用途为
    Relaunch|重新启动
    Needs relaunch|需要重新启动
    Your organization is out of prepaid credits. Add credits or ask your admin to continue.|组织的预付点数已用完。请充值或联系管理员以继续。
    Pay-as-you-go usage is not enabled for your organization. Turn on pay-as-you-go billing or ask your admin to continue.|组织尚未启用按量付费。请启用按量计费或联系管理员以继续。
    Access restricted|访问受限
    Creating projects for your conversations|正在为你的对话创建项目
    This may take a few minutes|这可能需要几分钟
    This link wants to open an app on your device.|此链接请求打开设备上的应用。
    Successfully imported project|项目导入成功
    This project uses Firebase. Do you want to download the Firebase skill?|此项目使用 Firebase。要下载 Firebase 技能吗？
    Error loading Browser recording|加载浏览器录制内容出错
    Loading Browser recording...|正在加载浏览器录制内容
    Unable to resolve audio source URL|无法解析音频源网址
    View could not be opened|无法打开视图
    Confirm the command is safe to run outside of the sandbox with full network and disk access.|请确认此命令可以安全地在沙盒外运行，并获得完整的网络和磁盘访问权限。
    Trajectory ID|运行记录 ID
    Agent ID|智能体 ID
    Trajectory Stats|运行统计
    Step Type|步骤类型
    Count|数量
    Bytes|字节
    Cleared Count|已清除的数量
    Failed to send command input|发送命令输入失败
    Failed to approve browser interaction|批准浏览器交互失败
    Failed to reject browser interaction|拒绝浏览器交互失败
    Captured DOM tree for|已捕获 DOM 树
    Fetched network request for page.|已获取页面的网络请求。
    Fetched network requests for page.|已获取页面的网络请求。
    Agent can scroll on browser pages to access more content.|智能体可以滚动浏览器页面以查看更多内容。
    Rendering playback|正在生成回放
    Error rendering playback|生成回放时出错
    Playback available|可以回放
    The agent will wait for you to install the browser extension.|智能体将等待你安装浏览器扩展。
    Antigravity would like to use the browser.|Antigravity 希望使用浏览器。
    Setup|设置
    Agent can retrieve console logs from the browser and return it for further processing.|智能体可以从浏览器获取控制台日志以供后续处理。
    When Turbo mode is on, the agent will automatically capture screenshots in the Browser without explicit user input. You can toggle this setting in Antigravity's settings.|极速模式开启后，智能体会自动在浏览器中截屏，无需你逐次确认。可在 Antigravity 设置中更改。
    Unknown Notebook|未知笔记本
    A snapshot was saved before running. To restore your previous output|运行前已保存快照。恢复之前的输出
    Go to|前往
    Select the latest snapshot from the|选择最新的快照
    quick pick|快速选择
    Decline|拒绝
    Document Answers|文档解答
    Image Answers|图片解答
    Some non-image binary content was truncated.|部分非图片二进制内容已被截断。
    No content available for this resource|此资源暂无可用内容
    Open extracted DOM in editor|在编辑器中打开提取的 DOM
    View network requests|查看网络请求
    View network request|查看网络请求
    Knowledge Generation|生成知识
    Change VCS in General settings, under Advanced|在「通用」设置的「高级」中更改版本控制系统
    Waiting for tool permission approval — click Open in full conversation (↗) to approve|正在等待工具权限审批，请点击「在完整对话中打开」↗ 进行批准
    Tip: Complex tasks get better results with multiple responses.|提示：复杂任务可以尝试生成多个方案。
    Enable Best-of-2|开启双方案择优
    Couldn't trust this project. Try again.|无法信任此项目，请重试。
    Messages now send immediately. Configure in|消息现已改为立即发送。更改设置请前往
    Workflows are changing on October 19th—stay tuned for updates. You can use the agent to migrate your workflows.|工作流将于 10 月 19 日更新。可使用智能体迁移现有工作流。
    Migrate with Agent|使用智能体迁移
    Open Google Chrome on the machine running Antigravity.|在运行 Antigravity 的设备上打开 Google Chrome。
    on your cloudtop server|在你的云端服务器上
    Navigate to|前往
    Feeds|动态
    Reset (|重置 (
    Failed to load shared conversation|加载共享对话失败
    Importing shared conversation...|正在导入共享对话
    Open in Hub|在主窗口中打开
    Active Tasks & Conversations|当前任务和对话
    UI view does not exist.|此界面视图不存在。
    Password Prompt Blocked|已拦截密码提示
    Entering your corp password in the web terminal triggers a Chrome Password Alert (Watchword) forced password reset, so this prompt was automatically cancelled.|在网页终端输入企业密码会触发 Chrome 密码警报并强制重置密码，此提示已自动取消。
    Don't enter corp passwords|请勿输入企业密码
    Typing your corp password here may trigger a Password Alert reset.|在此处输入企业密码可能触发密码警报，要求重置密码。
    No instances yet.|暂无实例。
    You can close this tab and return to your IDE.|你可以关闭此标签页并返回 IDE。
    Loading page|正在加载页面
    Text selection is paused for smoother viewing. Search, comments, and annotations still work. Use the toolbar text button when selection is needed.|为使浏览更流畅，已暂停文字选择。搜索、评论和批注仍可使用。需要选择文字时，请点击工具栏中的文字按钮。
    Initializing...|正在初始化
    Controls whether terminal commands require your approval before running. Note: A change to this setting will only apply to new messages sent to the agent. In-progress responses will use the previous setting value.|设置执行终端命令前是否需要你批准。注意：更改仅对之后发送给智能体的新消息生效。正在生成的回复会继续使用之前的设置。
    Saved securely. Secret values are hidden after saving.|已安全保存。保存后将隐藏密钥值。
    When enabled, the agent will include default customizations, including default skills.|启用后，智能体将使用默认技能等内置自定义项。
    Resume it to load this file.|恢复运行后即可加载此文件。
    Resume it to see its git changes.|恢复运行后即可查看 Git 更改。
    Clone current workspace into a new independent workspace|将当前工作区克隆为新的独立工作区
    Resume it to open a new terminal. Anything that was running in this one has stopped.|恢复运行后即可打开新终端。原终端中的任务均已停止。
    Manage fine-grained permissions for GitHub.|管理 GitHub 细粒度权限。
    Enter a URL (e.g. http://localhost:8080)|输入网址，例如 http://localhost:8080
    Enter value (hidden after saving; multiline supported)|输入值（保存后隐藏，支持多行）
    Find plugins - bundles of skills, agents, MCP servers, UI extensions and more, and install them in one click.|在这里发现并一键安装插件。插件可包含技能、智能体、MCP 服务器和界面扩展等。
    Are you sure you want to delete this side question? This action cannot be undone.|确定要删除这条旁问吗？此操作无法撤销。
    No project selected or project management not available.|未选择项目或项目管理不可用。
    Remote Control isn't active on this instance. Enable it in|此实例未启用远程控制。请前往以下位置启用
    Let's tailor the experience for you. What best describes your work?|让我们根据你的需求进行设置。哪一项最符合你的工作？
    Browser is currently being operated by this conversation in another Hub window|此对话正在另一个主窗口中操作浏览器
    Automation backlog|自动化待办
    Work in a CitC workspace.|在 CitC 工作区中工作。
    Work in a Cog workspace.|在 Cog 工作区中工作。
    Work in an ABFS workspace.|在 ABFS 工作区中工作。
    Create a new project using normal folders and/or citc workspaces.|使用普通文件夹或 CitC 工作区创建新项目。
    Thought process|思考过程
    Worked for|处理用时
    Thinking for|已思考
    Thought for|思考用时
    Working for|已处理
    Resets in|重置倒计时
    XHigh|极高
    Go|前往
    Show version details|显示版本信息
    Hide version details|隐藏版本信息
    Approval|审批
    Start time|开始时间
    End time|结束时间
    Monday|星期一
    Tuesday|星期二
    Wednesday|星期三
    Thursday|星期四
    Friday|星期五
    Saturday|星期六
    Sunday|星期日
    Send all|全部发送
    Show all (|显示全部 (
    Comments (|评论 (
    When triggered|触发时
    Sign in needed|需要登录
    Sign in again|重新登录
    Authentication|身份验证
    Delete Task|删除任务
    Task not found|未找到任务
    Dismiss notification|关闭通知
    Dismiss Tip|关闭提示
    Loading media|正在加载媒体
    Failed to load image|加载图片失败
    Remove context from|移除上下文
    No uploads|暂无上传
    More actions for|更多操作
    More options for|更多选项
    Details for|详细信息
    No resources available|暂无可用资源
    Resources|资源
    Files to edit|要编辑的文件
    Find plugins|查找插件
    Set up my environment|设置我的环境
    Best of N|多方案择优
    Best-of-N|多方案择优
    Best-of-N Started|已开始多方案择优
    Best-of-N Ended|已完成多方案择优
    Best of N mode is not available|多方案择优模式不可用
    Telemetry|使用情况数据
    Telemetry is disabled in Settings|已在设置中关闭使用情况数据收集
    Loading instances|正在加载实例
    Unknown|未知
    External|外部
    Enterprise|企业
    This will restore your|此操作将恢复你的
    Use|使用
    Reset zoom (0)|重置缩放 (0)
    2x playback speed|2 倍速播放
    Link Settings|链接设置
    Open in Code Search|在代码搜索中打开
    Open Blame in Code Search|在代码搜索中查看逐行修改记录
    Attach Antigravity server logs|附加 Antigravity 服务器日志
    Import AI Studio Project|导入 AI Studio 项目
    Failed to select workspace|选择工作区失败
    Failed to delete side question|删除旁问失败
    Read URL rejected|已拒绝读取网址
    Embedded web preview|嵌入式网页预览
    Deny setting up browser|拒绝设置浏览器
    Image|图片
    Watch|关注
    Follow|跟随
    Snooze for 24 Hours|推迟 24 小时
    Attached|已附加
    Nothing said yet|还没有语音内容
    Chat anyways|仍然开始对话
    Available plans|可用方案
    CitC Workspace|CitC 工作区
    Cog Workspace|Cog 工作区
    ABFS Workspace (Beta)|ABFS 工作区（测试版）
  `)
  add(`
    Chats|对话
    All chats|全部对话
    Recent chats|最近的对话
    Archived chats|已归档的对话
    Starred|已收藏
    Favorites|收藏夹
    This week|本周
    Last week|上周
    This month|本月
    Older|更早
    Recent folders|最近的文件夹
    No recent folders|暂无最近文件夹
    Group|分组
    Groups|分组
    Ungrouped|未分组
    Tag|标签
    Tags|标签
    Add tag|添加标签
    Remove tag|移除标签
    Filter by|筛选方式
    Newest|最新
    Oldest|最早
    Recently updated|最近更新
    Alphabetical|按字母排序
    Name (A-Z)|名称 (A-Z)
    Name (Z-A)|名称 (Z-A)
    Search everything|全局搜索
    Jump to|跳转到
    Quick open|快速打开
    Recent activity|近期活动
    Active now|当前活跃
    Needs review|待审阅
    No starred conversations|暂无收藏对话
    All items|全部项目
    Show archived|显示已归档
    Hide archived|隐藏已归档
    Collapse all groups|折叠全部分组
    Expand all groups|展开全部分组
    Plan mode|计划模式
    Fast mode|快速模式
    Agent mode|智能体模式
    Chat mode|对话模式
    Ask mode|问答模式
    Edit mode|编辑模式
    Auto mode|自动模式
    Think|思考
    Effort|强度
    Auto-accept|自动接受
    Auto accept|自动接受
    Auto-approve|自动批准
    Auto approve|自动批准
    Compact conversation|压缩对话
    Compacting|正在压缩
    Summarize|总结
    Summary|摘要
    Attach|附加
    Attach image|附加图片
    Attach file|附加文件
    Paste image|粘贴图片
    Drop files here|将文件拖放到此处
    Drop files to attach|拖放文件以附加
    Slash commands|斜杠命令
    Use / for commands|输入 / 查看命令
    Type / for commands|输入 / 选择命令
    Type @ to mention|输入 @ 引用内容
    Follow-up|追问
    Send follow-up|发送追问
    Stop all|全部停止
    Cancel all|全部取消
    Regenerate|重新生成
    Retry message|重试消息
    Edit message|编辑消息
    Delete message|删除消息
    Branch from here|从此处分支
    Fork from here|从此处派生
    Copy link to message|复制消息链接
    Scroll to bottom|滚动到底部
    Jump to bottom|跳到底部
    New messages|新消息
    Unread messages|未读消息
    Live|实时
    Streaming|流式输出中
    Tool call|工具调用
    Tool calls|工具调用
    Tool result|工具结果
    Tool results|工具结果
    Arguments|参数
    Parameters|参数
    Exit code|退出码
    Stdout|标准输出
    Stderr|标准错误
    Duration|耗时
    Latency|延迟
    Elapsed|已用时
    Cost|费用
    Token|Token
    Input tokens|输入 Token
    Output tokens|输出 Token
    Thinking tokens|思考 Token
    Cached tokens|缓存 Token
    Cache read|缓存读取
    Cache hit|缓存命中
    Cache hit rate|缓存命中率
    Time to first token|首字延迟
    Response|回复
    Responses|回复
    Prompt tokens|提示词 Token
    Completion tokens|生成 Token
    Queued message|排队消息
    Edit draft|编辑草稿
    Discard draft|放弃草稿
    Sending|正在发送
    Retrying|正在重试
    Interrupted by user|已被用户中断
    Searched for|已搜索
    Searching for|正在搜索
    Searching the web|正在搜索网页
    Searched the web|已搜索网页
    Web search|网页搜索
    Read file|读取文件
    Reading file|正在读取文件
    Edit file|编辑文件
    Editing file|正在编辑文件
    Edited file|已编辑文件
    Write file|写入文件
    Writing file|正在写入文件
    Wrote file|已写入文件
    Create file|创建文件
    Creating file|正在创建文件
    Created file|已创建文件
    Delete file|删除文件
    Deleting file|正在删除文件
    Deleted file|已删除文件
    List directory|列出目录
    Listing directory|正在列出目录
    Listed directory|已列出目录
    Find files|查找文件
    Finding files|正在查找文件
    Found files|已找到文件
    Run terminal command|运行终端命令
    Terminal output|终端输出
    Command failed|命令执行失败
    Command succeeded|命令执行成功
    Command timed out|命令执行超时
    Running in background|在后台运行中
    Background command|后台命令
    Background task|后台任务
    Send input|发送输入
    Kill process|终止进程
    Stop process|停止进程
    Launch subagent|启动子智能体
    Launched subagent|已启动子智能体
    Invoked subagent|已调用子智能体
    Subagent finished|子智能体已完成
    Subagent failed|子智能体运行失败
    View output|查看输出
    Hide output|隐藏输出
    Show output|显示输出
    Full output|完整输出
    Truncated|已截断
    Output truncated|输出已截断
    Show diff|显示差异
    Hide diff|隐藏差异
    Accept edit|接受修改
    Reject edit|拒绝修改
    Revert edit|还原修改
    Keep changes|保留更改
    Undo changes|撤销更改
    Allow this time|本次允许
    Allow for this session|本次会话内允许
    Allow for this workspace|此工作区内允许
    Allow for this conversation|本次对话内允许
    Allow in this conversation|在本次对话中允许
    Allow in this project|在此项目中允许
    Allow in this workspace|在此工作区中允许
    Allow using this MCP tool?|是否允许使用此 MCP 工具？
    Allow using this tool?|是否允许使用此工具？
    Allow running this command?|是否允许运行此命令？
    Allow running commands?|是否允许运行命令？
    Allow running this command outside the sandbox?|是否允许在沙盒外运行此命令？
    Allow reading this file?|是否允许读取此文件？
    Allow reading files outside the workspace?|是否允许读取工作区外的文件？
    Allow writing to this file?|是否允许写入此文件？
    Allow editing this file?|是否允许编辑此文件？
    Allow modifying this file?|是否允许修改此文件？
    Allow writing files outside the workspace?|是否允许写入工作区外的文件？
    Allow editing files outside the workspace?|是否允许编辑工作区外的文件？
    Allow deleting this file?|是否允许删除此文件？
    Allow network access?|是否允许访问网络？
    Allow internet access?|是否允许访问互联网？
    Allow browser access?|是否允许访问浏览器？
    Allow accessing this site?|是否允许访问此网站？
    Allow accessing this URL?|是否允许访问此链接？
    Allow visiting this site?|是否允许访问此网站？
    Allow executing JavaScript on this page?|是否允许在此页面执行 JavaScript？
    Allow running browser scripts?|是否允许运行浏览器脚本？
    Allow this action?|是否允许此操作？
    Allow this request?|是否允许此请求？
    Yes, allow this time|是，本次允许
    Yes, allow once|是，仅允许本次
    Yes, allow for this conversation|是，本次对话内允许
    Yes, allow in this conversation|是，在本次对话中允许
    Yes, allow for this session|是，本次会话内允许
    Yes, allow in this project|是，在此项目中允许
    Yes, allow in this workspace|是，在此工作区中允许
    Yes, allow for this MCP server|是，允许此 MCP 服务器
    Yes, allow in sandbox|是，在沙盒中允许
    Yes, run in sandbox|是，在沙盒中运行
    Yes, allow outside sandbox|是，允许在沙盒外运行
    Yes, and always allow in this conversation|是，且在本次对话中始终允许
    Yes, and always allow for this conversation|是，且在本次对话中始终允许
    Yes, and always allow in this project|是，且在此项目中始终允许
    Yes, and always allow in this workspace|是，且在此工作区中始终允许
    Yes, and always allow in this folder|是，且在此文件夹中始终允许
    Yes, and always allow for this session|是，且在本次会话中始终允许
    Yes, and always allow this MCP tool|是，且始终允许此 MCP 工具
    Yes, and always allow this MCP server|是，且始终允许此 MCP 服务器
    Yes, and always allow this tool|是，且始终允许此工具
    Yes, and always allow this command|是，且始终允许此命令
    Yes, and always allow this site|是，且始终允许此网站
    Yes, and always allow this domain|是，且始终允许此域名
    Yes, and always allow|是，且始终允许
    Yes, always allow|是，始终允许
    Yes, always allow in this conversation|是，在本次对话中始终允许
    Yes, always allow in this project|是，在此项目中始终允许
    Yes, always allow in this workspace|是，在此工作区中始终允许
    No, deny|否，拒绝
    No, deny this time|否，本次拒绝
    No, and always deny|否，且始终拒绝
    No, skip|否，跳过
    No, cancel|否，取消
    Deny this time|本次拒绝
    Always deny in this conversation|在本次对话中始终拒绝
    tell the agent what to do instead|告诉智能体改做什么
    No, tell the agent what to do instead|否，告诉智能体改做什么
    No (tell the agent what to do instead)|否（告诉智能体改做什么）
    tell the agent what to do differently|告诉智能体换种做法
    No (tell the agent what to do differently)|否（告诉智能体换种做法）
    Waiting for command|等待命令执行
    Waiting for tool|等待工具执行
    Waiting for response|等待回复
    Waiting for agent|等待智能体
    Permission required|需要权限
    Permission denied|权限被拒绝
    Permission granted|已授予权限
    Check status|检查状态
    Checking status|正在检查状态
    Test|测试
    Tests|测试
    Inspecting|正在检查
    Inspected|已检查
    Verified|已验证
    Verifying|正在验证
    Testing|正在测试
    Tested|已测试
    Building|正在构建
    Built|已构建
    Compiling|正在编译
    Compiled|已编译
    Installing|正在安装
    Fetching|正在获取
    Fetched|已获取
    Downloaded|已下载
    Uploaded|已上传
    Syncing|正在同步
    Synced|已同步
    Cloning|正在克隆
    Cloned|已克隆
    Tool failed|工具调用失败
    Tool succeeded|工具调用成功
    No output|无输出
    Show raw|显示原始内容
    Hide raw|隐藏原始内容
    Raw output|原始输出
    Formatted|已格式化
    Copy result|复制结果
    Copy JSON|复制 JSON
    Swarm|智能体蜂群
    Swarms|智能体蜂群
    Swarm overview|蜂群概览
    Swarm settings|蜂群设置
    Swarm title|蜂群标题
    Swarm status|蜂群状态
    Active swarm|活动中的蜂群
    No active swarm|暂无活动中的蜂群
    Teamwork|团队协作
    Coordinator|协调者
    Worker|执行成员
    Workers|执行成员
    Active workers|活跃执行成员
    No workers|暂无执行成员
    Add worker|添加执行成员
    Spawn worker|创建执行成员
    Fork worker|派生执行成员
    Kill worker|结束执行成员
    Worker status|执行成员状态
    Message board|协作消息板
    Board|消息板
    Send to board|发送到消息板
    Post to board|发布到消息板
    Roster|成员列表
    Timeline|时间线
    Screenshot timeline|截图时间线
    Work groups|工作分组
    Groups of work|工作分组
    Switch model|切换模型
    Model switch|模型切换
    Brief|任务简报
    Assignment|任务分配
    Killed|已终止
    Monitor|监控器
    All members|全部成员
    Shared workspace|共享工作区
    Isolated branch|独立分支
    Inherit workspace|继承工作区
    Waiting on board|待命中
    Working on task|正在执行任务
    Helper|协助者
    Helpers|协助者
    Direct subagents|直接子智能体
    Subagent log|子智能体日志
    Kill all|全部终止
    Kill subagent|终止子智能体
    Terminate|终止
    Terminated|已终止
    Revive|唤醒
    Asleep|休眠中
    Explore other marketplace customizations|探索更多市场自定义项
    Connect to Google Workspace, including Docs, Sheets, Slides, Drive, Calendar, and Gmail.|连接 Google Workspace，包括文档、表格、幻灯片、云端硬盘、日历和 Gmail。
    Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.|基于 Google 开发者平台构建应用，涵盖 Android、Chrome、Gemini 与 Google Cloud。
    Design, creative, and media tools.|设计、创意与媒体工具。
    Agent skills, databases, and interactive viewers for scientific research.|面向科学研究的智能体技能、数据库与交互式视图。
    Plan work, track issues, sign documents, and manage your notes and files.|规划工作、追踪议题、签署文档以及管理笔记与文件。
    Deploy and host your apps, sites, and their backends.|部署与托管应用、网站及其后端服务。
    APIs, services, and tools to build, test, secure, and run your apps.|用于构建、测试、加固和运行应用的 API、服务与工具。
    Payments, CRM, accounting, data, identity, customer support, marketing, and workflow automation.|支付、CRM、财务、数据、身份认证、客服、营销与工作流自动化。
    Plugins Manager|插件管理器
    Browse plugins|浏览插件
    Search plugins|搜索插件
    Search marketplace|搜索市场
    Discover|发现
    Official|官方
    Partner|合作伙伴
    Partners|合作伙伴
    Community|社区
    Third-party|第三方
    Popular|热门
    New & noteworthy|精选推荐
    Open panel|打开面板
    Open full page|全屏打开
    Pin to sidebar|固定到侧边栏
    Unpin from sidebar|从侧边栏取消固定
    Plugin settings|插件设置
    Update plugin|更新插件
    Reinstall|重新安装
    Reload plugin|重新加载插件
    Restart server|重启服务器
    Restart MCP server|重启 MCP 服务器
    View server logs|查看服务器日志
    Connected accounts|已连接账号
    Sign in to connect|登录以连接
    Built-in|内置
    User|用户
    Catalog|目录
    Install from folder|从文件夹安装
    Install from URL|从网址安装
    Install from Git|从 Git 安装
    Local plugin|本地插件
    Marketplace plugin|市场插件
    Enabled plugins|已启用插件
    Disabled plugins|已停用插件
    All plugins|全部插件
    No plugins installed|尚未安装插件
    Add plugin|添加插件
    Remove plugin|移除插件
    Toggle plugin|切换插件状态
    Open plugin|打开插件
    Plugin logs|插件日志
    Server logs|服务器日志
    Server status|服务器状态
    Restart all|全部重启
    Disconnect account|断开账号
    Reconnect account|重新连接账号
    Default account|默认账号
    Account label|账号标签
    Permissions granted|已授予权限
    No permissions required|无需额外权限
    Built-in commands|内置命令
    Custom commands|自定义命令
    Slash command|斜杠命令
    Create skill|创建技能
    Edit skill|编辑技能
    Import skill|导入技能
    Export skill|导出技能
    Install skill|安装技能
    Uninstall skill|卸载技能
    Enable skill|启用技能
    Disable skill|停用技能
    Reload skills|重新加载技能
    Skill details|技能详情
    Rule|规则
    Create rule|创建规则
    Add rule|添加规则
    Edit rule|编辑规则
    Delete rule|删除规则
    Rule details|规则详情
    No rules|暂无规则
    User rules|用户规则
    Project rules|项目规则
    Global rules|全局规则
    Workspace rules|工作区规则
    Active rules|已生效规则
    Always on|始终生效
    Model decision|模型自动判断
    File pattern|文件匹配模式
    Hook|钩子
    Add hook|添加钩子
    Edit hook|编辑钩子
    Hook details|钩子详情
    No hooks|暂无钩子
    Workflow|工作流
    Add workflow|添加工作流
    Edit workflow|编辑工作流
    Delete workflow|删除工作流
    No workflows|暂无工作流
    Trigger condition|触发条件
    Lifecycle event|生命周期事件
    Explorer|资源管理器
    Outline|大纲
    Open editors|打开的编辑器
    No open editors|暂无打开的编辑器
    Working tree|工作树
    Stage|暂存
    Unstage|取消暂存
    Stage all|全部暂存
    Unstage all|全部取消暂存
    Discard all|全部放弃
    Commit message|提交说明
    Generate commit message|生成提交说明
    Commit & push|提交并推送
    Pull|拉取
    Fetch|获取
    Sync|同步
    Merge|合并
    Rebase|变基
    Checkout|检出
    Switch branch|切换分支
    New branch|新建分支
    Delete branch|删除分支
    Stash|贮藏
    Pop stash|弹出贮藏
    Cherry-pick|拣选提交
    Inline diff|行内差异
    Side-by-side|并排对比
    Side by side|并排对比
    Unified|统一视图
    Original|原始内容
    Wrap lines|自动换行
    Word wrap|自动换行
    Line numbers|行号
    Minimap|缩略图
    Format document|格式化文档
    Save file|保存文件
    Unsaved changes|未保存的更改
    Read-only file|只读文件
    Binary file|二进制文件
    Large file|大文件
    Open in editor|在编辑器中打开
    Reveal in sidebar|在侧边栏中定位
    Copy relative path|复制相对路径
    New file|新建文件
    New folder|新建文件夹
    Refresh explorer|刷新资源管理器
    Collapse folders|折叠文件夹
    Remote branch|远程分支
    Local branch|本地分支
    Recent commits|近期提交
    Commit history|提交历史
    View commit|查看提交
    Copy commit hash|复制提交哈希
    Revert commit|还原提交
    Push changes|推送更改
    Pull changes|拉取更改
    Fetch origin|从远端获取
    Sync changes|同步更改
    Clean working tree|工作树干净
    No staged changes|暂无已暂存更改
    No unstaged changes|暂无未暂存更改
    Additions|新增
    Deletions|删除
    Line|行
    Lines|行
    Column|列
    Spaces|空格
    Tabs|标签页
    Encoding|编码
    End of line|行尾序列
    Plain text|纯文本
    Rendered|渲染视图
    Preview mode|预览模式
    Source mode|源码模式
    Data|数据
    Data controls|数据控制
    Updates|更新
    Release notes|发行说明
    What's new|新功能
    Changelog|更新日志
    Mouse|鼠标
    Editor|编辑器
    Network|网络
    Proxy|代理
    Certificates|证书
    Diagnostics|诊断
    Export settings|导出设置
    Import settings|导入设置
    Reset settings|重置设置
    Open settings JSON|打开设置 JSON
    Open config file|打开配置文件
    Default model|默认模型
    Default mode|默认模式
    Default effort|默认思考强度
    Auto-compact|自动压缩
    Auto compact|自动压缩
    Context limit|上下文上限
    Beta features|测试功能
    Experimental features|实验性功能
    Early access|抢先体验
    Preview features|预览功能
    Check now|立即检查
    Up to date|已是最新版本
    You're up to date|当前已是最新版本
    Downloading update|正在下载更新
    Installing update|正在安装更新
    Update ready|更新已就绪
    Block|阻止
    Beta|测试版
    Alpha|内测版
    Experimental|实验性
    Deprecated|已弃用
    Legacy|旧版
    Stable|稳定版
    Internal|内部
    Public|公开
    Private|私有
    Personal|个人
    Team|团队
    Organization|组织
    Current|当前
    Primary|主要
    Secondary|次要
    Reset all|全部重置
    Clear cache|清除缓存
    Open logs|打开日志
    Open data folder|打开数据目录
    Copy diagnostics|复制诊断信息
    System info|系统信息
    Disk|磁盘
    Port|端口
    Are you sure?|确定要执行此操作吗？
    This action cannot be undone.|此操作无法撤销。
    Changes saved|更改已保存
    Settings saved|设置已保存
    Copied!|已复制！
    Network error|网络错误
    Connection lost|连接已断开
    Connection restored|连接已恢复
    Request failed|请求失败
    Request timed out|请求超时
    Rate limit exceeded|超出速率限制
    Quota exceeded|额度已用尽
    Context length exceeded|超出上下文长度上限
    Report a bug|反馈缺陷
    Copy error|复制错误信息
    Show stack trace|显示调用栈
    Hide stack trace|隐藏调用栈
    No data|暂无数据
    Nothing here|此处暂无内容
    Empty|空
    Unknown error|未知错误
    Internal error|内部错误
    Permission error|权限错误
    Access denied|访问被拒绝
    Unauthorized|未授权
    Forbidden|禁止访问
    Service unavailable|服务暂不可用
    Bad request|无效请求
    Invalid input|输入无效
    Required field|必填项
    Must not be empty|不能为空
    Try again later|请稍后重试
    Please wait|请稍候
    Just a moment|请稍等片刻
    Working on it|正在处理中
    Almost done|即将完成
    All set|全部就绪
    No items|暂无项目
    No matches|未找到匹配项
    No notifications|暂无通知
    Clear notifications|清空通知
    Mark as read|标为已读
    Mark as unread|标为未读
    Select a file|选择文件
    Drag and drop|拖放文件
    Click to upload|点击上传
    Or drag and drop|或拖放至此
    Max size|大小上限
    Supported formats|支持的格式
    Preview only|仅支持预览
    Read more|阅读更多
    See details|查看详情
    Open external link|打开外部链接
    Leave|离开
    Stay|留在此页
    Overwrite|覆盖
    Replace all|全部替换
    Ignore all|全部忽略
    Don't ask again|不再询问
    Remember my choice|记住我的选择
    Support|支持
    Keyboard navigation|键盘导航
    Shortcuts help|快捷键帮助
    Press Esc to close|按 Esc 关闭
    Press Enter to confirm|按回车确认
    a few seconds ago|几秒前
    less than a minute ago|不到 1 分钟前
    a minute ago|1 分钟前
    an hour ago|1 小时前
    a day ago|1 天前
    a week ago|1 周前
    a month ago|1 个月前
    a year ago|1 年前
    in a few seconds|几秒后
    in a minute|1 分钟后
    in an hour|1 小时后
    in a day|1 天后
    Now|现在
    Once|仅一次
    Forever|永久
    Unlimited|无限制
    Coming soon|即将推出
    Worktrees|工作树
    Branches|分支
    Commits|提交
    Edits|修改
    Diffs|差异
    Matches|匹配项
    Directory|目录
    Directories|目录
    Secrets|密钥
    Variable|变量
    Variables|变量
    Flag|开关
    Flags|功能开关
    Policy|策略
    Policies|策略
    Grant|授权
    Grants|授权
    Alert|提醒
    Alerts|提醒
    Draft|草稿
    Drafts|草稿
    Replies|回复
    Questions|问题
    Answer|回答
    Answers|回答
    Note|备注
    Notes|备注
    Windows|窗口
    Views|视图
    Panel|面板
    Panels|面板
    Cards|卡片
    Citation|引用
    Citations|引用
    Check|检查
    Checks|检查
    Process|进程
    Processes|进程
    Job|任务
    Jobs|任务
    Session|会话
    Sessions|会话
    Thread|话题
    Threads|话题
    Extension|扩展
    Extensions|扩展
    Provider|提供方
    Providers|提供方
    Schedules|计划
    Warnings|警告
    Item|项目
    Items|项目
    Entry|记录
    Entries|记录
    Record|记录
    Records|记录
    Row|行
    Rows|行
    Columns|列
    Cookie|Cookie
    Cookies|Cookie
    Domain|域名
    Domains|域名
    Hosts|主机
    URL|网址
    URLs|网址
    Images|图片
    Table|表格
    Tables|表格
    Message|消息
    Messages|消息
    Prompts|提示词
    Snippet|代码片段
    Snippets|代码片段
    Bookmark|书签
    Bookmarks|书签
  `)

  const units = { second: '秒', minute: '分钟', hour: '小时', day: '天', week: '周', month: '个月', year: '年' }
  const counts = {
    conversation: '个对话', chat: '个对话', session: '个会话', thread: '个会话',
    project: '个项目', workspace: '个工作区', worktree: '个工作树', folder: '个文件夹', directory: '个目录',
    file: '个文件', document: '份文档', artifact: '个产物', attachment: '个附件', image: '张图片', upload: '个上传',
    tool: '个工具', call: '次调用', server: '个服务器', resource: '项资源', connector: '个连接器', provider: '个提供方',
    plugin: '个插件', bundle: '个插件包', extension: '个扩展', sidecar: '个辅助进程',
    agent: '个智能体', subagent: '个子智能体', worker: '个执行成员', member: '位成员', swarm: '个蜂群',
    skill: '项技能', rule: '条规则', hook: '个钩子', workflow: '个工作流', automation: '项自动化', schedule: '个计划',
    change: '项更改', edit: '处修改', diff: '处差异', commit: '次提交', branch: '个分支', repo: '个仓库', repository: '个仓库',
    step: '个步骤', turn: '轮对话', run: '次运行', task: '个任务', job: '个任务', process: '个进程', terminal: '个终端',
    result: '个结果', match: '处匹配', item: '项', entry: '条记录', record: '条记录', row: '行', column: '列',
    error: '个错误', warning: '条警告', issue: '个问题', notification: '条通知', alert: '条提醒', event: '条事件', log: '条日志',
    comment: '条评论', message: '条消息', reply: '条回复', draft: '份草稿', question: '个问题', answer: '个回答', note: '条备注',
    line: '行', word: '个词', character: '个字符', byte: '字节', token: '个 Token',
    command: '条命令', shortcut: '个快捷键', option: '个选项', setting: '项设置', flag: '个开关', policy: '条策略',
    permission: '项权限', grant: '项授权', secret: '个密钥', variable: '个变量',
    model: '个模型', account: '个账号', site: '个网站', domain: '个域名', host: '台主机', link: '个链接', url: '个网址', cookie: '个 Cookie',
    page: '页', slide: '张幻灯片', tab: '个标签页', window: '个窗口', view: '个视图', panel: '个面板', card: '张卡片', group: '个分组', tag: '个标签',
    recording: '条录音', check: '项检查', test: '项测试', attempt: '次尝试', source: '个来源', reference: '处引用', citation: '条引用'
  }
  const nounOf = word => {
    const w = word.toLowerCase()
    if (counts[w]) return counts[w]
    if (w.endsWith('ies') && counts[w.slice(0, -3) + 'y']) return counts[w.slice(0, -3) + 'y']
    if (w.endsWith('es') && counts[w.slice(0, -2)]) return counts[w.slice(0, -2)]
    if (w.endsWith('s') && counts[w.slice(0, -1)]) return counts[w.slice(0, -1)]
    return ''
  }
  const brief = { ms: '毫秒', s: '秒', m: '分钟', min: '分钟', h: '小时', d: '天', w: '周', mo: '个月', y: '年' }
  const duration = raw => raw.replace(/(\d+(?:\.\d+)?)\s*(ms|min|mo|[smhdwy])\b/g, (_, n, unit) => n + brief[unit])
  const simple = text => phrases.get(stripTail(normalize(text).toLowerCase())) || text
  const effortMap = { xhigh: '极高', 'extra high': '极高', extra: '极高', high: '高', medium: '中', low: '低', minimal: '最低', max: '最高' }
  const effortSuffix = text => text.replace(/(?:\s*[·•—-]\s*|\s+)(?:\((XHigh|Extra High|Extra|High|Medium|Low|Minimal|Max)\)|(XHigh|Extra High|Extra|High|Medium|Low|Minimal|Max))$/i, (_, a, b) => ' · ' + (effortMap[(a || b).toLowerCase()] || simple(a || b)))
  const model = text => {
    const orch = text.match(/^Orchestrator\s*\(([^()]+)\)$/i)
    if (orch) {
      const inner = orch[1].trim()
      return '编排器（' + (phrases.get(inner.toLowerCase()) || effortSuffix(inner)) + '）'
    }
    return effortSuffix(text).replace(/^Orchestrator(?=\s*[·•—-]|$)/i, '编排器')
  }
  const pastVerb = {
    updated: '更新', created: '创建', modified: '修改', edited: '编辑', saved: '保存', synced: '同步',
    checked: '检查', ran: '运行', active: '活跃', started: '开始', completed: '完成', finished: '完成',
    failed: '失败', deleted: '删除', archived: '归档', pinned: '置顶', sent: '发送', published: '发布'
  }
  const lastVerb = {
    'last run': '上次运行于 ', 'last updated': '上次更新于 ', 'last active': '上次活跃于 ', 'last used': '上次使用于 '
  }
  const stepVerb = {
    read: '已读取', reading: '正在读取', edited: '已编辑', editing: '正在编辑', wrote: '已写入', writing: '正在写入',
    created: '已创建', creating: '正在创建', deleted: '已删除', deleting: '正在删除', removed: '已移除', removing: '正在移除',
    updated: '已更新', updating: '正在更新', viewed: '已查看', viewing: '正在查看', analyzed: '已分析', analyzing: '正在分析',
    checked: '已检查', checking: '正在检查', searched: '已搜索', searching: '正在搜索', listed: '已列出', listing: '正在列出',
    ran: '已运行', running: '正在运行', executed: '已执行', executing: '正在执行', called: '已调用', calling: '正在调用',
    used: '已使用', using: '正在使用', found: '找到', opened: '已打开', opening: '正在打开', modified: '已修改',
    changed: '已更改', renamed: '已重命名', moved: '已移动', copied: '已复制', downloaded: '已下载', downloading: '正在下载',
    uploaded: '已上传', uploading: '正在上传', installed: '已安装', installing: '正在安装', uninstalled: '已卸载',
    uninstalling: '正在卸载', enabled: '已启用', disabled: '已停用', loaded: '已加载', loading: '正在加载',
    fetched: '已获取', fetching: '正在获取', saved: '已保存', saving: '正在保存',
    'connecting to': '正在连接', 'reconnecting to': '正在重新连接', 'waiting for': '正在等待',
    validating: '正在验证', refreshing: '正在刷新', syncing: '正在同步', cloning: '正在克隆',
    compiling: '正在编译', building: '正在构建', testing: '正在测试'
  }
  const statusWord = {
    selected: '已选', active: '活跃', running: '运行中', pending: '待处理', failed: '失败',
    completed: '已完成', done: '已完成', queued: '已排队', unread: '未读', hidden: '已隐藏',
    installed: '已安装', enabled: '已启用', disabled: '已停用', connected: '已连接', disconnected: '已断开',
    available: '可用', modified: '已修改', changed: '已更改', staged: '已暂存', unstaged: '未暂存',
    untracked: '未跟踪', added: '已添加', removed: '已移除', deleted: '已删除', new: '新增',
    open: '打开', closed: '已关闭', resolved: '已解决', blocked: '已阻止', waiting: '等待中',
    working: '处理中', stopped: '已停止', stalled: '已停滞', skipped: '已跳过',
    remaining: '剩余', left: '剩余', more: '更多', total: '合计', matching: '匹配', matched: '匹配'
  }
  const futureAction = {
    expires: '过期', starts: '开始', 'next run': '下次运行', retries: '重试', retrying: '重试',
    resumes: '恢复', available: '可用', unlocks: '解锁', refreshes: '刷新', resets: '重置', reset: '重置'
  }
  const unitName = {
    page: '页', slide: '张幻灯片', match: '处匹配', result: '个结果', item: '项', step: '步',
    turn: '轮', question: '个问题', attempt: '次尝试', run: '次运行', file: '个文件',
    change: '项更改', tab: '个标签页', window: '个窗口'
  }
  const relTimeWords = {
    'just now': '刚刚', now: '现在', today: '今天', yesterday: '昨天',
    'a few seconds ago': '几秒前', 'less than a minute ago': '不到 1 分钟前',
    'less than 1 minute ago': '不到 1 分钟前',
    'a minute ago': '1 分钟前', 'an hour ago': '1 小时前',
    'a day ago': '1 天前', 'a week ago': '1 周前',
    'a month ago': '1 个月前', 'a year ago': '1 年前',
    'less than a second': '不到 1 秒', 'less than a minute': '不到 1 分钟',
    'less than 1 minute': '不到 1 分钟', 'under a minute': '不到 1 分钟', 'under 1 minute': '不到 1 分钟',
    'a moment': '片刻', 'a few moments': '片刻',
    'a few seconds': '几秒', 'a minute': '1 分钟', 'an hour': '1 小时',
    'a day': '1 天', 'a week': '1 周', 'a month': '1 个月', 'a year': '1 年'
  }
  const verboseDurRe = /^(\d+\s+(?:second|minute|hour|day|week|month|year)s?(?:(?:,\s*(?:and\s+)?|\s+and\s+|\s+)\d+\s+(?:second|minute|hour|day|week|month|year)s?)*)( ago)?$/i
  const formatVerboseDur = raw => {
    const parts = []
    for (const p of raw.matchAll(/(\d+)\s+(second|minute|hour|day|week|month|year)s?/gi)) {
      parts.push(p[1] + ' ' + units[p[2].toLowerCase()])
    }
    return parts.join(' ')
  }
  const relTime = raw => {
    const t = raw.trim()
    const low = t.toLowerCase()
    if (relTimeWords[low]) return relTimeWords[low]
    let m = t.match(verboseDurRe)
    if (m) return formatVerboseDur(m[1]) + (m[2] ? '前' : '')
    m = t.match(/^((?:\d+(?:\.\d+)?\s*(?:ms|min|mo|[smhdwy])\s*)+)( ago)?$/)
    if (m) return duration(m[1]) + (m[2] ? '前' : '')
    return ''
  }
  const isFutureRelTime = t => Boolean(t) && !t.endsWith('前') && !/^(刚刚|现在|今天|昨天)$/.test(t)
  const quotaLimitName = {
    'weekly limit': '每周限额', 'weekly usage limit': '每周用量限额', 'weekly quota': '每周额度',
    '5-hour limit': '5 小时限额', '5 hour limit': '5 小时限额', 'five-hour limit': '5 小时限额', 'five hour limit': '5 小时限额',
    '5-hour usage limit': '5 小时用量限额', '5 hour usage limit': '5 小时用量限额', 'five-hour usage limit': '5 小时用量限额', 'five hour usage limit': '5 小时用量限额',
    '5-hour quota': '5 小时额度', '5 hour quota': '5 小时额度', 'five-hour quota': '5 小时额度', 'five hour quota': '5 小时额度',
    'daily limit': '每日限额', 'daily usage limit': '每日用量限额', 'daily quota': '每日额度',
    'monthly limit': '每月限额', 'monthly usage limit': '每月用量限额', 'monthly quota': '每月额度',
    'hourly limit': '每小时限额', 'hourly usage limit': '每小时用量限额',
    'usage limit': '用量限额', 'model quota': '模型额度', quota: '额度', limit: '限额'
  }
  const quotaLimitOf = raw => {
    const low = raw.trim().toLowerCase()
    if (quotaLimitName[low]) return quotaLimitName[low]
    const m = low.match(/^(\d+)[- ]hour(?: (usage))? (limit|quota)$/)
    if (m) return m[1] + ' 小时' + (m[2] ? '用量' : '') + (m[3] === 'quota' ? '额度' : '限额')
    return ''
  }
  const joinNumZh = (prefix, body) => prefix + (/^\d/.test(body) ? ' ' : '') + body
  const formatRefreshTail = (fully, verb, prep, when) => {
    const act = (fully ? '完全' : '') + (verb.toLowerCase().startsWith('reset') ? '重置' : '刷新')
    if (!prep) return '即将' + act
    const p = prep.toLowerCase()
    if (p === 'in') {
      const t = relTime(when)
      return isFutureRelTime(t) ? joinNumZh('将在', t) + '后' + act : ''
    }
    const w = when.trim()
    return w ? '将于 ' + w + ' ' + act : ''
  }
  const quotaStateMap = {
    'used some of': '你已使用部分',
    'used most of': '你已使用大部分',
    'used almost all of': '你已使用几乎全部',
    'used all of': '你已用完',
    reached: '你已达到',
    exceeded: '你已超出',
    exhausted: '你已用尽',
    'not used any of': '你尚未使用'
  }
  const enumLabels = new Set(['status', 'mode', 'effort', 'scope'])
  const isCodeTarget = t => /^[./~@"'`]|[/\\.]\w{1,8}$/.test(t) || (!/\s/.test(t) && (/[./\\:@"'`_-]/.test(t) || /[a-z][A-Z]|[A-Z]{2,}/.test(t)))
  const plainPhraseStartRe = /^(?:a|an|the|this|that|these|those|your|my|our|all|any|some|and|or|to|for|with|from|into|in|on|at|of|it|them)\b/i
  const templates = [
    [/^(Worked|Working|Thought|Thinking|Ran|Running|Waited|Waiting|Elapsed|Completed|Finished|Took)(?: for| in|:)?\s+((?:\d+(?:\.\d+)?\s*(?:ms|min|mo|[smhdwy])\s*)+)$/i,
      (_, action, time) => ({worked:'处理用时',working:'已处理',thought:'思考用时',thinking:'已思考',ran:'运行用时',running:'已运行',waited:'已等待',waiting:'已等待',elapsed:'已用时',completed:'完成用时',finished:'完成用时',took:'耗时'})[action.toLowerCase()] + ' ' + duration(time)],
    [/^(Updated|Created|Modified|Edited|Saved|Synced|Checked|Ran|Last run|Last updated|Last active|Last used|Active|Started|Completed|Finished|Failed|Deleted|Archived|Pinned|Sent|Published) (.+?)$/i,
      (full, verb, rest) => {
        const t = relTime(rest)
        if (!t) return full
        const low = verb.toLowerCase()
        return lastVerb[low] ? lastVerb[low] + t : t + pastVerb[low]
      }],
    // A capacity of 1M must not be treated as a one-minute duration (1m).
    [/^((?:\d+(?:\.\d+)?\s*(?:ms|min|mo|[smhdwy])\s*)+)( ago)?$/, (_, time, ago) => duration(time) + (ago ? '前' : '')],
    [/^(about |over )?(\d+\s+(?:second|minute|hour|day|week|month|year)s?(?:(?:,\s*(?:and\s+)?|\s+and\s+|\s+)\d+\s+(?:second|minute|hour|day|week|month|year)s?)*)( ago)?$/i,
      (_, qual, span, ago) => (qual ? (qual.toLowerCase().startsWith('about') ? '约 ' : '超过 ') : '') + formatVerboseDur(span) + (ago ? '前' : '')],
    [/^in (.+)$/i, (full, time) => {
      const t = relTime(time)
      return isFutureRelTime(t) ? t + '后' : full
    }],
    [/^Every (\d+) (second|minute|hour|day|week|month|year)s?$/i, (_, n, unit) => '每 ' + n + ' ' + units[unit.toLowerCase()]],
    [/^(Expires|Starts|Next run|Retries|Retrying|Resumes|Available|Unlocks|Refreshes|Resets?) in (.+)$/i,
      (full, action, time) => {
        const t = relTime(time)
        return isFutureRelTime(t) ? t + '后' + futureAction[action.toLowerCase()] : full
      }],
    [/^Resets? at (.+)$/i, '重置时间为 $1'],
    [/^You(?:'ve| have) (used some of|used most of|used almost all of|used all of|reached|exceeded|exhausted|not used any of) your (.+?)(?: yet)?(?:(?:,\s*(?:and\s+)?|\.\s*|;\s*)(?:it\s+|this limit\s+|your limit\s+)?(?:will\s+)?(fully\s+)?(refresh(?:es)?|resets?)\s+(?:(in|at|on)\s+(.+)|(soon|shortly)))?$/i,
      (full, state, limRaw, fully, verb, prep, when, soon) => {
        const lim = quotaLimitOf(limRaw)
        if (!lim) return full
        const head = joinNumZh(quotaStateMap[state.toLowerCase()], lim)
        if (!verb) return head
        const tail = formatRefreshTail(fully, verb, soon ? '' : prep, when || '')
        return tail ? head + '，' + tail : full
      }],
    [/^You haven't used any of your (.+?)(?: yet)?$/i,
      (full, limRaw) => {
        const lim = quotaLimitOf(limRaw)
        return lim ? joinNumZh('你尚未使用', lim) : full
      }],
    [/^You(?:'ve| have) used (\d+(?:\.\d+)?)% of your (.+?)(?:(?:,\s*(?:and\s+)?|\.\s*|;\s*)(?:it\s+|this limit\s+|your limit\s+)?(?:will\s+)?(fully\s+)?(refresh(?:es)?|resets?)\s+(?:(in|at|on)\s+(.+)|(soon|shortly)))?$/i,
      (full, pct, limRaw, fully, verb, prep, when, soon) => {
        const lim = quotaLimitOf(limRaw)
        if (!lim) return full
        const head = joinNumZh('你已使用', lim) + '的 ' + pct + '%'
        if (!verb) return head
        const tail = formatRefreshTail(fully, verb, soon ? '' : prep, when || '')
        return tail ? head + '，' + tail : full
      }],
    [/^Your (.+?)\s+(?:will\s+)?(fully\s+)?(refresh(?:es)?|resets?)\s+(?:(in|at|on)\s+(.+)|(soon|shortly))$/i,
      (full, limRaw, fully, verb, prep, when, soon) => {
        const lim = quotaLimitOf(limRaw)
        if (!lim) return full
        const tail = formatRefreshTail(fully, verb, soon ? '' : prep, when || '')
        return tail ? joinNumZh('你的', lim) + tail : full
      }],
    [/^(?:It\s+will|Will|Fully)\s+(?:(fully)\s+)?(refresh(?:es)?|resets?)\s+(?:(in|at|on)\s+(.+)|(soon|shortly))$/i,
      (full, fully, verb, prep, when, soon) => {
        const isFully = Boolean(fully) || /^fully\b/i.test(full)
        const tail = formatRefreshTail(isFully, verb, soon ? '' : prep, when || '')
        return tail || full
      }],
    [/^(\d+(?:\.\d+)?)% of (?:your )?(.+?) (remaining|left|used)$/i,
      (full, pct, limRaw, state) => {
        const lim = quotaLimitOf(limRaw)
        if (!lim) return full
        return state.toLowerCase() === 'used'
          ? joinNumZh('已使用', lim) + '的 ' + pct + '%'
          : lim + '剩余 ' + pct + '%'
      }],
    [/^(.+? limit remaining):\s*(\d+(?:\.\d+)?)%$/i,
      (full, head, pct) => {
        const h = phrases.get(head.trim().toLowerCase())
        return h ? h + '：' + pct + '%' : full
      }],
    [/^(\d[\d,]*) lines? added, (\d[\d,]*) lines? removed$/i, '新增 $1 行，删除 $2 行'],
    [/^(\d[\d,]*) (?:additions?|insertions?), (\d[\d,]*) deletions?$/i, '新增 $1 行，删除 $2 行'],
    [/^(\d[\d,]*) files? changed$/i, '已更改 $1 个文件'],
    [/^(\d[\d,]*) matches? in (\d[\d,]*) files?$/i, '在 $2 个文件中找到 $1 处匹配'],
    [/^Found (\d[\d,]*) (?:results?|matches?) in (\d[\d,]*) files?$/i, '在 $2 个文件中找到 $1 处匹配'],
    [/^(Read|Reading|Edited|Editing|Wrote|Writing|Created|Creating|Deleted|Deleting|Removed|Removing|Updated|Updating|Viewed|Viewing|Analyzed|Analyzing|Checked|Checking|Searched|Searching|Listed|Listing|Ran|Running|Executed|Executing|Called|Calling|Used|Using|Found|Opened|Opening|Modified|Changed|Renamed|Moved|Copied|Downloaded|Uploaded|Installed|Uninstalled|Enabled|Disabled|Loaded|Loading|Fetched|Fetching|Saved|Saving) (\d[\d,]*) ([A-Za-z]+)$/,
      (full, verb, n, noun) => {
        const u = nounOf(noun)
        return u ? stepVerb[verb.toLowerCase()] + ' ' + n + ' ' + u : full
      }],
    [/^(\d[\d,]*) ([A-Za-z]+)$/i, (full, n, word) => {
      const u = nounOf(word)
      if (u) return n + ' ' + u
      const st = statusWord[word.toLowerCase()]
      if (!st) return full
      if (word.toLowerCase() === 'more') return '另有 ' + n + ' 项'
      if (word.toLowerCase() === 'remaining' || word.toLowerCase() === 'left') return '剩余 ' + n + ' 项'
      if (word.toLowerCase() === 'selected') return '已选 ' + n + ' 项'
      if (word.toLowerCase() === 'total') return '共 ' + n + ' 项'
      return n + ' 项' + st
    }],
    [/^No ([A-Za-z]+)(?: (found|yet|available|running|active|selected))?$/i, (full, word, state) => {
      const u = nounOf(word)
      if (!u) return full
      const bare = u.length > 1 ? u.replace(/^[个条份项张处次位台轮]\s*/, '') : (u === '项' ? '项目' : u)
      const prefix = { found: '未找到', yet: '暂无', available: '暂无可用', running: '暂无运行中的', active: '暂无活跃的', selected: '未选择' }
      return (state ? prefix[state.toLowerCase()] : '暂无') + bare
    }],
    [/^(?:\+|and )(\d[\d,]*) more$/i, '另有 $1 项'],
    [/^Showing (\d[\d,]*(?:\s*-\s*\d[\d,]*)?) of (\d[\d,]*)(?: ([A-Za-z]+))?$/i,
      (_, range, total, word) => {
        const u = word && nounOf(word)
        return '显示第 ' + range + ' / ' + total + ' ' + (u || '项')
      }],
    [/^(Page|Slide|Match|Result|Item|Step|Turn|Question|Attempt|Run|File|Change|Tab|Window) (\d[\d,]*) of (\d[\d,]*)$/i,
      (_, kind, i, n) => '第 ' + i + ' / ' + n + ' ' + unitName[kind.toLowerCase()]],
    [/^(\d[\d,]*) of (\d[\d,]*)(?: ([A-Za-z ]+))?$/i, (full, a, b, tail) => {
      if (!tail) return a + ' / ' + b
      const low = tail.trim().toLowerCase()
      const st = statusWord[low]
      if (st) return st + ' ' + a + ' / ' + b
      const m = low.match(/^([a-z]+) (done|completed|selected|remaining|failed|running)$/)
      if (m && nounOf(m[1])) return statusWord[m[2]] + ' ' + a + ' / ' + b + ' ' + nounOf(m[1])
      if (nounOf(low)) return a + ' / ' + b + ' ' + nounOf(low)
      return full
    }],
    [/^Lines? (\d[\d,]*)\s*-\s*(\d[\d,]*)(?: of (\d[\d,]*))?$/i, (_, a, b, t) => '第 ' + a + '–' + b + ' 行' + (t ? '（共 ' + t + ' 行）' : '')],
    [/^Line (\d[\d,]*)(?:,\s*(?:Col|Column) (\d[\d,]*))?$/i, (_, l, c) => '第 ' + l + ' 行' + (c ? '，第 ' + c + ' 列' : '')],
    [/^Exit code:?\s*(-?\d+)$/i, '退出码：$1'],
    [/^Exited with code (-?\d+)$/i, '已退出，退出码 $1'],
    [/^Load older messages, showing (\d+) of (\d+)$/i, '加载更早的消息，已显示 $1 条，共 $2 条'],
    [/^No more older messages, showing (\d+) of (\d+)$/i, '没有更早的消息，已显示 $1 条，共 $2 条'],
    [/^No messages in last (\d+) steps(?:, | — )load older(, showing (\d+) of (\d+))?$/i, (_, n, more, shown, all) => '最近 ' + n + ' 步没有消息，加载更早的消息' + (more ? '（' + shown + '/' + all + '）' : '')],
    [/^Go to turn (\d+) of (\d+)$/i, '跳到第 $1 轮，共 $2 轮'],
    [/^Plan, (\d+) of (\d+) steps done$/i, '计划共 $2 步，已完成 $1 步'],
    [/^Stop (\d+) selected$/i, '停止选中的 $1 项'],
    [/^Voice Speed, ([\d.]+)x$/i, '语速 $1 倍'],
    [/^Go to page (\d+)$/i, '前往第 $1 页'],
    [/^Go to slide (\d+)$/i, '前往第 $1 张幻灯片'],
    [/^Page (\d+) failed to load$/i, '第 $1 页加载失败'],
    [/^Cost summary: (.+)$/i, '费用汇总：$1'],
    [/^Edit comment: (.+)$/i, '编辑评论：$1'],
    [/^Filter skills and rules: (.+)$/i, (_, scope) => '筛选技能和规则：' + simple(scope)],
    [/^Fix with Agent: (.+)$/i, '让智能体修复「$1」'],
    [/^Account this MCP server uses: (.+)$/i, '此 MCP 服务器使用的账号：$1'],
    [/^Make (.+) the default (.+) account$/i, '将 $1 设为 $2 默认账号'],
    [/^Authorization code for (.+)$/i, '$1 的授权码'],
    [/^Back to modes, choose model for (.+)$/i, (_, mode) => '返回模式列表，为「' + simple(mode) + '」选择模型'],
    [/^Recording shortcut for (.+)\. Press keys to bind, Enter to save, Escape to cancel\.?$/i, (_, command) => '正在为「' + simple(command) + '」录制快捷键。按下要绑定的按键，按回车保存，按 Esc 取消。'],
    [/^Accept invitation to (.+)$/i, '接受「$1」的邀请'],
    [/^Decline invitation to (.+)$/i, '拒绝「$1」的邀请'],
    [/^Details for (.+)$/i, '「$1」的详细信息'],
    [/^Run (.+) now$/i, '立即运行「$1」'],
    [/^Version ([\d.]+(?:[-+]\S+)?)$/i, '版本 $1'],
    [/^Context window about (\d+(?:\.\d+)?)% full, compacted since the last response$/i, '上下文已用约 $1%，上次回复后已压缩'],
    [/^Context window (\d+(?:\.\d+)?)% full$/i, '上下文已用 $1%'],
    [/^(\d+(?:\.\d+)?)% used$/i, '已用 $1%'],
    [/^Agent permissions preset: ([^,]+), (.+)$/i, (_, name, desc) => '智能体权限预设：' + simple(name) + '，' + simple(desc)],
    [/^Turn (\d+)$/i, '第 $1 轮'],
    [/^Step (\d+)$/i, '第 $1 步'],
    [/^New conversation in (.+)$/i, '在「$1」中新建对话'],
    [/^More actions for (.+)$/i, '「$1」的更多操作'],
    [/^More options for (.+)$/i, '「$1」的更多选项'],
    [/^Welcome back, (.+)\. Where should we pick up\?$/, '欢迎回来，$1。我们从哪里继续？'],
    [/^Good to see you, (.+)\. What's next\?$/, '很高兴见到你，$1。接下来做什么？'],
    [/^Hey (.+), what should we build today\?$/, '你好，$1。今天想做点什么？'],
    [/^Show (\d+) more$/i, '再显示 $1 项'],
    [/^Show all \((\d+)\)$/i, '显示全部（$1）'],
    [/^(\d+(?:\.\d+)?)% (?:of (?:the )?)?context(?: window)? used$/i, '已用 $1% 上下文'],
    [/^(\d+(?:\.\d+)?)% (?:remaining|left|available)$/i, '剩余 $1%'],
    [/^(Gemini|Claude|GPT)([ -].+?)(?:\s*[·•—-]\s*|\s+)(?:\((XHigh|Extra High|Extra|High|Medium|Low|Minimal|Max)\)|(XHigh|Extra High|Extra|High|Medium|Low|Minimal|Max))$/i, name => model(name)],
    [/^Orchestrator(?:\s*\(([^()]+)\)|\s*[·•—-]\s*(.+))$/i, name => model(name)],
    [/^Model: (.+)$/i, (_, name) => '模型：' + model(name)],
    [/^(Project|Conversation|Workspace|File|Folder|Branch|Task|Command|Account|Agent|Status|Error|Worker|Coordinator|Swarm|Plugin|Server|Skill|Rule|Hook|Workflow|Mode|Effort|Scope|Target|Source|Host|Port|Version|Models|Included models|Applies to|Includes|Shared across): (.+)$/i,
      (_, label, value) => {
        const low = label.toLowerCase()
        const labelZh = low === 'server' ? '服务器' : low === 'includes' ? '包含' : simple(label)
        const valZh = enumLabels.has(low) ? (phrases.get(stripTail(value.toLowerCase())) || value) : value
        return labelZh + '：' + valZh
      }],
    [/^(Working|Thinking|Using browser|Running|Processing|Loading|Syncing|Waiting) \((.+)\)$/i,
      (full, label, time) => {
        const t = relTime(time)
        return t ? simple(label) + '（' + t + '）' : full
      }],
    [/^(Started voice chat|Stopped voice chat|Using browser) · (.+)$/i, (_, label, detail) => simple(label) + ' · ' + simple(duration(detail))],
    [/^View diff for (.+)$/i, '查看「$1」的差异'],
    [/^Remove (?:attachment|context) (?:from )?(.+)$/i, '移除「$1」'],
    [/^Open subagent: (.+)$/i, '打开子智能体「$1」'],
    [/^Go to turn (\d+)$/i, '跳到第 $1 轮'],
    [/^Search results for (.+)$/i, '「$1」的搜索结果'],
    [/^No results (?:found )?for (.+)$/i, '未找到与「$1」匹配的结果'],
    [/^Yes, (?:and )?always allow (.+?) (?:in|for) this (conversation|project|workspace|folder|session)$/i, (_, target, scope) => {
      const scopeZh = { conversation: '本次对话', project: '此项目', workspace: '此工作区', folder: '此文件夹', session: '本次会话' }[scope.toLowerCase()]
      const tZh = phrases.get(stripTail(target.trim().toLowerCase())) || target.trim()
      return '是，且在' + scopeZh + '中始终允许 ' + tZh
    }],
    [/^Yes, (?:and )?always allow (.+)$/i, (_, target) => {
      const tZh = phrases.get(stripTail(target.trim().toLowerCase())) || target.trim()
      return '是，且始终允许 ' + tZh
    }],
    [/^Yes, allow (.+?) (this time|once)$/i, (_, target, mode) => {
      const tZh = phrases.get(stripTail(target.trim().toLowerCase())) || target.trim()
      return (mode.toLowerCase() === 'once' ? '是，仅本次允许 ' : '是，本次允许 ') + tZh
    }],
    [/^Allow (?:using|calling) (.+)\?$/i, (_, target) => '是否允许使用 ' + target.trim() + '？'],
    [/^Allow (?:running|executing) (.+)\?$/i, (_, target) => '是否允许运行 ' + target.trim() + '？'],
    [/^Allow (?:accessing|visiting|opening|connecting to) (.+)\?$/i, (_, target) => '是否允许访问 ' + target.trim() + '？'],
    [/^(Reading|Editing|Writing|Creating|Deleting|Viewing|Analyzing|Checking|Listing|Searching|Running|Executing|Calling|Fetching|Loading|Installing|Uninstalling|Updating|Downloading|Uploading|Connecting to|Reconnecting to|Waiting for|Opening|Saving|Validating|Refreshing|Syncing|Cloning|Compiling|Building|Testing) (.{1,100})$/i,
      (full, verb, target) => {
        const t = target.trim()
        const tZh = phrases.get(stripTail(t.toLowerCase()))
        if (tZh) return stepVerb[verb.toLowerCase()] + tZh
        if (isCodeTarget(t)) return stepVerb[verb.toLowerCase()] + ' ' + t
        return full
      }],
    [/^(Read|Edited|Wrote|Created|Deleted|Viewed|Analyzed|Checked|Listed|Searched|Ran|Called|Opened|Saved|Installed|Uninstalled|Updated) (?:for )?(.{1,100})$/,
      (full, verb, target) => {
        const t = target.trim()
        const tZh = phrases.get(stripTail(t.toLowerCase()))
        if (tZh) return stepVerb[verb.toLowerCase()] + tZh
        if (isCodeTarget(t)) return stepVerb[verb.toLowerCase()] + ' ' + t
        return full
      }]
  ]
  const shortcutRe = /^(?:(?:⌘|⌃|⌥|⇧|Ctrl|Cmd|Alt|Opt|Shift|Meta|Win)\s*[+-]?\s*)+(?:\S+|Tab|Enter|Return|Esc|Escape|Space|Backspace|Delete|Up|Down|Left|Right|Home|End|PageUp|PageDown|F\d{1,2})$|^(?:Esc|Escape|Enter|Return|Tab|Space|Delete|Backspace|[+-]|0|←|→|↑|↓|Aa|ab|\.\*)$/i
  const qualifierSet = new Set([
    'beta', 'alpha', 'preview', 'experimental', 'recommended', 'default', 'optional', 'required',
    'read-only', 'readonly', 'local', 'remote', 'global', 'built-in', 'builtin', 'deprecated',
    'dev only', 'current', 'active', 'inactive', 'disabled', 'enabled', 'installed', 'staged',
    'unstaged', 'untracked', 'auto', 'xhigh', 'extra high', 'extra', 'high', 'medium', 'low', 'minimal', 'max', 'new', 'legacy'
  ])
  const prefixActionMap = {
    'switch to': '切换到', 'go to': '前往', 'back to': '返回', 'return to': '返回',
    'filter by': '筛选方式：', 'sort by': '排序方式：', 'group by': '分组方式：',
    'search in': '搜索范围：', 'search for': '搜索', 'sign in to': '登录到', 'sign in with': '使用',
    'connect to': '连接到', 'disconnect from': '断开', 'move to': '移至', 'add to': '添加到',
    'remove from': '移除自', 'open in': '打开方式：'
  }
  const attrActionRe = /^(Add|Install|Uninstall|Enable|Disable|Open|View|Show|Hide|Restart|Reload|Refresh|Delete|Remove|Edit|Copy|Rename|Archive|Unarchive|Pin|Unpin|Connect|Disconnect|Reconnect|Run|Stop|Pause|Resume|Cancel|Retry|Download|Upload|Export|Import|Share|Approve|Reject|Allow|Deny) (.+)$/i

  function translateCore(label, key, depth = 0) {
    if (!label || !/[A-Za-z]/.test(label)) return
    const low = label.toLowerCase()
    const exact = phrases.get(low)
    if (exact) return exact

    const selection = label.match(/^(.+?), current: (.+)$/i)
    if (selection) {
      const head = phrases.get(selection[1].toLowerCase())
      if (head) return head + '，当前为' + model(simple(selection[2]))
    }
    const shortcut = label.match(/^(Add shortcut|Remove shortcut|Shortcut)(?: (.+?))? for (.+)$/i)
    if (shortcut) {
      const command = phrases.get(shortcut[3].toLowerCase()) || shortcut[3]
      const action = { shortcut: '快捷键', 'add shortcut': '添加快捷键', 'remove shortcut': '移除快捷键' }
      return command + ' · ' + action[shortcut[1].toLowerCase()] + (shortcut[2] ? ' ' + shortcut[2] : '')
    }
    const group = label.match(/^See (more|less) in (.+)$/i)
    if (group) {
      const name = phrases.get(group[2].toLowerCase()) || group[2]
      return group[1].toLowerCase() === 'more' ? '查看更多「' + name + '」插件' : '收起「' + name + '」插件'
    }

    for (const [pattern, replacer] of templates) {
      if (pattern.test(label)) {
        const out = label.replace(pattern, replacer)
        if (out !== label) return out
      }
    }

    if (depth < 2) {
      const soloParen = label.match(/^\(([^()]+)\)$/)
      if (soloParen) {
        const innerZh = translateCore(soloParen[1].trim(), '', depth + 1)
        if (innerZh) return '（' + innerZh + '）'
      }
      const parenMatch = label.match(/^(.+?)\s*\(([^()]+)\)$/)
      if (parenMatch) {
        const base = parenMatch[1].trim()
        const inner = parenMatch[2].trim()
        const baseZh = translateCore(base, key, depth + 1)
        if (shortcutRe.test(inner) || /^[+-]?\d[\d,]*(?:\/\d[\d,]*)?%?$/.test(inner)) {
          if (baseZh) return baseZh + ' (' + inner + ')'
        } else {
          const innerZh = translateCore(inner, '', depth + 1)
          if (innerZh) {
            if (baseZh) return baseZh + '（' + innerZh + '）'
            if (qualifierSet.has(inner.toLowerCase()) || relTime(inner)) return base + '（' + innerZh + '）'
          }
        }
      }
    }

    if (depth < 1) {
      for (const sep of [' · ', ' • ', ' — ']) {
        if (!label.includes(sep)) continue
        const parts = label.split(sep)
        if (parts.length < 2 || parts.length > (sep === ' — ' ? 3 : 5)) continue
        if (sep === ' — ' && parts.some(p => p.length > 45)) continue
        let changed = false
        const mapped = parts.map(part => {
          const out = translateCore(part.trim(), key, depth + 1)
          if (out && out !== part.trim()) { changed = true; return out }
          return part.trim()
        })
        if (changed) return mapped.join(sep)
      }
    }

    if (depth < 1) {
      const pref = label.match(/^(Switch to|Go to|Back to|Return to|Open in|Filter by|Sort by|Group by|Search in|Search for|Sign in to|Sign in with|Connect to|Disconnect from|Move to|Add to|Remove from) (.+)$/i)
      if (pref) {
        const verbLow = pref[1].toLowerCase()
        const rest = pref[2].trim()
        const restZh = translateCore(rest, '', depth + 1)
        if (verbLow === 'open in') {
          if (restZh) return '在' + restZh + '中打开'
          if (rest.length <= 28 && !/[?!]|\.\s/.test(rest) && rest.split(/\s+/).length <= 4 && !plainPhraseStartRe.test(rest)) return '在 ' + rest + ' 中打开'
        } else if (verbLow === 'sign in with') {
          if (restZh) return '使用' + restZh + '登录'
          if (rest.length <= 28 && !/[?!]|\.\s/.test(rest) && rest.split(/\s+/).length <= 4 && !plainPhraseStartRe.test(rest)) return '使用 ' + rest + ' 登录'
        } else if (restZh) {
          return prefixActionMap[verbLow] + restZh
        }
      }
    }

    if (key === 'aria-label' || key === 'title' || key === 'data-tooltip-content') {
      const actionLabel = label.match(attrActionRe)
      if (actionLabel) {
        const target = actionLabel[2].trim()
        const targetZh = depth < 1 ? translateCore(target, '', depth + 1) : ''
        if (targetZh) return simple(actionLabel[1]) + targetZh
        if (target.length <= 40 && !/[?!]|\.\s/.test(target) && target.split(/\s+/).length <= 3 && !plainPhraseStartRe.test(target)) {
          return simple(actionLabel[1]) + '「' + target + '」'
        }
      }
    }
  }

  function translate(value, key) {
    if (!value || value.length > 650 || !/[A-Za-z]/.test(value)) return
    const original = value.trim()
    const hasColon = original.endsWith(':')
    const hasEllipsis = original.endsWith('…') || original.endsWith('...')
    const hasDot = !hasEllipsis && original.endsWith('.')
    const label = stripTail(normalize(original))
    let zh = translateCore(label, key, 0)
    if (!zh || zh === label) return
    if (!hasDot && zh.endsWith('。')) zh = zh.slice(0, -1)
    if (hasDot && !/[。！？…：)]$/.test(zh) && zh.length >= 8) zh += '。'
    if (hasColon && !zh.endsWith('：')) zh += '：'
    if (hasEllipsis && !zh.endsWith('…')) zh += '…'
    return value.replace(original, () => zh)
  }

  // Do not enter user-authored content, embedded apps, files or terminal output.
  const ignored = 'script,style,noscript,template,pre,code,kbd,samp,iframe,webview,canvas,.xterm,.monaco-editor,.monaco-diff-editor'
  const strictProtected = [
    'textarea,[contenteditable]:not([contenteditable="false"]),[data-lexical-editor],[data-markdown-root],[data-markdown-block-index]',
    '[data-file-uri],[data-project-name],[data-testid="ask-question-option-text"]',
    '[data-testid="user-message-content"],[data-testid="user-message-document-chip"],[data-testid="voice-transcript-summary"]',
    '[data-testid="file-title-name"],[data-testid="vcs-commit-message"],[data-testid="automation-name"]',
    '[data-testid="automation-command-text"],[data-testid="automation-instructions-markdown"],[data-testid="user-mcp-server-name"]',
    '[data-testid="plugin-suggested-prompt-row"],[data-testid="coordinator-card-title"],[data-testid="webview-download-filename"]',
    '[data-testid="project-selector-item"],[data-testid="agent-embed"],[data-testid="csv-file-viewer"]',
    '[data-testid="plugin-view-title-bar-title"],[data-testid="chat-composer-attachment"]',
    '[data-testid="chat-composer-context-files"],[data-testid="chat-composer-context-mentions"]',
    '[aria-label="Typeahead menu"],[aria-label="输入建议"],[aria-label="Mention suggestions"],[aria-label="引用建议"]',
    '[id="typeahead-menu"],[data-testid*="typeahead"],[data-testid*="slash-command"]'
  ].join(',')
  const safeButtonContainer = '[data-testid="artifact-view"],[data-testid="agent-message-bubble"],[data-testid="conversation-navigator-card"]'
  const excluded = [
    strictProtected,
    safeButtonContainer,
    'a[href^="/c/"],[data-testid="running-group-title"],[data-testid="project-header"]',
    '[data-sidebar-row-id] .truncate,[data-testid="plugin-sidebar-sortable-item"] a,[data-testid="file-tree-node"]'
  ].join(',')
  const zhiyunContainers = '[data-testid="plugin-sidebar-sortable-item"] a,[data-testid="plugin-view-title-bar-title"],[data-testid="plugin-suggested-prompt-row"]'
  const zhiyunOnly = /^(?:Zhiyun|Open Zhiyun to view today's call history and reference cost by conversation)$/i
  const queuedToggleSel = '[aria-label="Collapse queued messages"],[aria-label="Expand queued messages"],[aria-label="收起待发送消息"],[aria-label="展开待发送消息"]'
  const queuedHeadRe = /^\s*(?:Queued messages(?![A-Za-z])|待发送消息)/i
  const queuedSubRe = /(?:Sends after|完成后发送|调用后发送|结束后发送)/i
  const composerGuard = '.surface-composer,[data-lexical-editor],[data-testid="send-button"],[data-testid="stop-button"]'
  const attrs = ['title', 'aria-label', 'placeholder', 'aria-placeholder', 'aria-description', 'aria-valuetext', 'data-tooltip-content']
  const controls = 'button,[role="button"],[role="menuitem"],input,textarea,[data-lexical-editor],[data-testid="user-message-content"],svg[aria-label]'
  const rowMetaOnly = /^(?:just now|yesterday|today|working|thinking|running|waiting|idle|paused|failed|done|completed|archived|pinned|unread|needs input|needs attention|waiting for approval|requires approval|untitled conversation|a few seconds ago|less than a minute ago|a minute ago|an hour ago|a day ago|a week ago|a month ago|a year ago|\d+\s*(?:second|minute|hour|day|week|month|year)s?(?: ago)?|(?:\d+(?:\.\d+)?\s*(?:ms|min|mo|[smhdwy])\s*)+(?: ago)?)$/i
  const originals = new WeakMap()
  const observedRoots = new WeakSet()
  const shadowRefs = []

  function textOf(node, limit = 200) {
    let out = '', visited = 0
    const visit = cur => {
      if (!cur || out.length > limit || ++visited > 60) return
      if (cur.nodeType === Node.TEXT_NODE) {
        const t = cur.data || ''
        if (t) out += (out && !/\s$/.test(out) && !/^\s/.test(t) ? ' ' : '') + t
        return
      }
      if (cur.nodeType !== Node.ELEMENT_NODE) return
      for (const c of cur.childNodes) {
        visit(c)
        if (out.length > limit || visited > 60) return
      }
    }
    visit(node)
    return out
  }
  function hasNearbyContext(el, re, maxDepth = 6, maxLen = 420) {
    for (let cur = el, depth = 0; cur && cur !== document.body && depth < maxDepth; cur = cur.parentElement, depth++) {
      const text = textOf(cur, maxLen)
      if (text.length > maxLen) break
      if (re.test(text)) return true
    }
    return false
  }
  function hasQueuedHeader(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false
    const text = textOf(el, 180)
    if (text.length > 180 || !queuedHeadRe.test(text)) return false
    return queuedSubRe.test(text) || el.matches(queuedToggleSel) || !!el.querySelector(queuedToggleSel)
  }
  function isQueuedHeaderNode(el) {
    if (!hasQueuedHeader(el)) return false
    if (el.matches(queuedToggleSel)) return true
    let elemChildren = 0, childHasHeader = false
    for (const c of el.childNodes) {
      if (c.nodeType !== Node.ELEMENT_NODE) continue
      elemChildren++
      if (!childHasHeader && hasQueuedHeader(c)) childHasHeader = true
    }
    return !(elemChildren >= 2 && childHasHeader)
  }
  function inQueuedMessageList(el) {
    for (let child = el, depth = 0; child && child !== document.body && depth < 8; child = child.parentElement, depth++) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue
      if (child.matches(composerGuard) || child.querySelector(composerGuard)) return false
      for (let sib = child.previousSibling; sib; sib = sib.previousSibling) {
        if (sib.nodeType === Node.ELEMENT_NODE && isQueuedHeaderNode(sib)) return true
      }
    }
    return false
  }
  const contextualMap = new Map([
    ['compact', el => hasNearbyContext(el, /\b(?:Verbose|Conversation steps)\b|详细|对话步骤/i) ? '紧凑' : ''],
    ['tabs', el => hasNearbyContext(el, /\b(?:Spaces|Indent(?:ation)?)\b|空格|缩进/i) ? '制表符' : ''],
    ['from', el => hasNearbyContext(el, /\b(?:Subject|Reply|Cc|Bcc|Sent)\b|收件人|主题|抄送|密送|已发送|回复/i) ? '发件人' : ''],
    ['free', el => (el?.closest?.('[data-testid="context-usage-panel"]') || hasNearbyContext(el, /\b(?:Tokens?|Context|Used|Capacity|Disk|Storage)\b|上下文|已用|容量|磁盘|存储/i))
      ? '可用'
      : hasNearbyContext(el, /\b(?:Plans?|Subscription|Upgrade|Pricing|Billing|Pro|Ultra|Team)\b|方案|订阅|升级|计费|定价/i) ? '免费版' : ''],
    ['memory', el => hasNearbyContext(el, /\b(?:Disk|CPU|RAM|System info|Diagnostics)\b|磁盘|系统信息|诊断/i)
      ? '内存'
      : hasNearbyContext(el, /\b(?:Agent|Knowledge|Customizations?|Rules?|Skills?)\b|智能体|知识|自定义|规则|技能/i) ? '记忆' : ''],
    ['background', el => hasNearbyContext(el, /\b(?:Tasks?|Agents?|Terminals?|Process(?:es)?|Running|Run in)\b|任务|智能体|终端|运行中|进程/i)
      ? '后台'
      : hasNearbyContext(el, /\b(?:Theme|Color|Foreground|Opacity|Appearance|Wallpaper|Contrast|Style)\b|主题|颜色|前景|透明度|外观|壁纸|对比度/i) ? '背景' : ''],
    ['on the', el => hasNearbyContext(el, /\b(?:Repeat every|month|monthly)\b|重复间隔|每月/i) ? '在每月' : ''],
    ['to exit', el => hasNearbyContext(el, /\b(?:Hold|Press|Esc|Escape)\b|按住|按下/i) ? '退出' : ''],
    ['at ref', el => hasNearbyContext(el, /\b(?:Agent can run|workflow|ref)\b|智能体可以运行|工作流/i) ? '引用' : '']
  ])
  function translateForElement(value, key, el) {
    if (value) {
      const trimmed = value.trim()
      const low = stripTail(normalize(trimmed)).toLowerCase()
      const resolve = contextualMap.get(low)
      if (resolve) {
        const hit = resolve(el)
        if (hit) {
          let out = hit
          if (trimmed.endsWith(':') && !out.endsWith('：')) out += '：'
          if ((trimmed.endsWith('…') || trimmed.endsWith('...')) && !out.endsWith('…')) out += '…'
          return value.replace(trimmed, () => out)
        }
        if (low !== 'tabs') return
      }
    }
    return translate(value, key)
  }

  function sourceOf(textNode) {
    const saved = originals.get(textNode)?.get('')
    return saved && textNode.data === saved.translated ? saved.original : textNode.data
  }
  function saveRecord(node, key, original, translated) {
    if (!originals.has(node)) originals.set(node, new Map())
    originals.get(node).set(key, { original, translated })
  }
  function updateAttr(node, key) {
    const current = node.getAttribute(key)
    const saved = originals.get(node)?.get(key)
    if (saved && current === saved.translated) return
    const translated = translateForElement(current, key, node)
    if (!translated || translated === current) return
    saveRecord(node, key, current, translated)
    node.setAttribute(key, translated)
  }
  function updateTextSingle(node, filterRe = null) {
    const raw = sourceOf(node)
    if (filterRe && !filterRe.test(raw.trim())) return
    const translated = raw.trim() === 'of' && node.parentElement?.closest?.('[data-testid="context-usage-panel"]')
      ? ' /' : translateForElement(raw, '', node.parentElement)
    if (!translated || translated === raw) {
      const saved = originals.get(node)?.get('')
      if (saved && node.data === saved.translated && node.data !== raw) node.data = raw
      return
    }
    saveRecord(node, '', raw, translated)
    if (node.data !== translated) node.data = translated
  }
  function translateRun(run, filterRe = null) {
    if (!run.length) return
    if (run.length === 1) return updateTextSingle(run[0], filterRe)
    const rawParts = run.map(sourceOf)
    const combined = rawParts.join('')
    const canCombine = !filterRe || filterRe.test(combined.trim())
    const translated = canCombine ? translateForElement(combined, '', run[0].parentElement) : undefined
    if (translated && translated !== combined) {
      saveRecord(run[0], '', rawParts[0], translated)
      if (run[0].data !== translated) run[0].data = translated
      for (let i = 1; i < run.length; i++) {
        saveRecord(run[i], '', rawParts[i], '')
        if (run[i].data !== '') run[i].data = ''
      }
      return
    }
    for (let i = 0; i < run.length; i++) {
      const saved = originals.get(run[i])?.get('')
      if (saved && run[i].data === saved.translated && run[i].data !== rawParts[i]) {
        run[i].data = rawParts[i]
      }
      originals.get(run[i])?.delete('')
    }
    for (const node of run) updateTextSingle(node, filterRe)
  }
  function translateChildRuns(parent, filterRe = null) {
    let run = []
    for (const child of parent.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        run.push(child)
      } else {
        if (run.length) { translateRun(run, filterRe); run = [] }
      }
    }
    if (run.length) translateRun(run, filterRe)
  }
  function runContaining(textNode) {
    let start = textNode
    while (start.previousSibling?.nodeType === Node.TEXT_NODE) start = start.previousSibling
    const run = []
    for (let cur = start; cur && cur.nodeType === Node.TEXT_NODE; cur = cur.nextSibling) run.push(cur)
    return run
  }

  // Translate actions in message cards without touching their body or editable text.
  function updateAttributes(element) {
    for (const key of attrs) if (element.hasAttribute(key)) updateAttr(element, key)
  }
  function walkButtonText(el) {
    if (el.matches(ignored) || el.matches(strictProtected)) return
    updateAttributes(el)
    let run = []
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        run.push(child)
      } else {
        if (run.length) { translateRun(run); run = [] }
        if (child.nodeType === Node.ELEMENT_NODE) walkButtonText(child)
      }
    }
    if (run.length) translateRun(run)
  }
  function walkFiltered(el, filterRe, skipStrict = true) {
    if (el.matches(ignored) || (skipStrict && el.matches(strictProtected))) return
    if (filterRe === zhiyunOnly) {
      for (const key of attrs) {
        if (el.hasAttribute(key) && zhiyunOnly.test((el.getAttribute(key) || '').trim())) updateAttr(el, key)
      }
    }
    let run = []
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        run.push(child)
      } else {
        if (run.length) { translateRun(run, filterRe); run = [] }
        if (child.nodeType === Node.ELEMENT_NODE) walkFiltered(child, filterRe, skipStrict)
      }
    }
    if (run.length) translateRun(run, filterRe)
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return
    observedRoots.add(root)
    if (root !== document.body) shadowRefs.push(new WeakRef(root))
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: attrs })
  }

  function walk(node, protectedText = false) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!protectedText) updateTextSingle(node)
      return
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(ignored)) return
    const inQueued = !protectedText && inQueuedMessageList(node)
    if (protectedText || inQueued || node.matches(excluded)) {
      if (node.matches(controls)) updateAttributes(node)
      if (node.matches('textarea,[contenteditable],[data-lexical-editor]')) return
      for (const control of node.querySelectorAll(controls)) {
        if (!control.closest(ignored)) updateAttributes(control)
      }
      if (node.matches(zhiyunContainers) || (protectedText && node.closest(zhiyunContainers))) {
        walkFiltered(node, zhiyunOnly, false)
      }
      if (!inQueued && !node.closest(strictProtected)) {
        if (node.matches('a[href^="/c/"]') || (protectedText && node.closest('a[href^="/c/"]'))) {
          walkFiltered(node, rowMetaOnly, true)
        }
        if (node.matches(safeButtonContainer) || (protectedText && node.closest(safeButtonContainer))) {
          const btns = node.matches('button,[role="button"],[role="menuitem"]')
            ? [node]
            : [...node.querySelectorAll('button,[role="button"],[role="menuitem"]')]
          for (const btn of btns) {
            if (btn.closest(ignored) || btn.closest(strictProtected)) continue
            if (btn.querySelector('[data-file-uri],[data-project-name],[data-markdown-root]')) continue
            walkButtonText(btn)
          }
        }
      }
      return
    }
    updateAttributes(node)
    let run = []
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        run.push(child)
      } else {
        if (run.length) { translateRun(run); run = [] }
        walk(child, false)
      }
    }
    if (run.length) translateRun(run)
    if (node.shadowRoot) {
      observeRoot(node.shadowRoot)
      for (const child of node.shadowRoot.childNodes) walk(child, false)
    }
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      const target = record.target
      const element = target.nodeType === Node.TEXT_NODE ? target.parentElement : target
      if (!element?.isConnected || element.closest(ignored)) continue
      const inQueued = inQueuedMessageList(element)
      const protectedText = inQueued || !!element.closest(excluded)
      if (record.type === 'attributes') {
        if (!protectedText || element.matches(controls)) updateAttr(target, record.attributeName)
      } else if (record.type === 'characterData') {
        const saved = originals.get(target)?.get('')
        if (saved && target.data === saved.translated) continue
        if (!protectedText) {
          translateRun(runContaining(target))
        } else if (element.closest(zhiyunContainers)) {
          translateRun(runContaining(target), zhiyunOnly)
        } else if (!inQueued && element.closest('a[href^="/c/"]') && !element.closest(strictProtected)) {
          translateRun(runContaining(target), rowMetaOnly)
        } else if (!inQueued) {
          const btn = element.closest('button,[role="button"],[role="menuitem"]')
          if (btn && btn.closest(safeButtonContainer) && !element.closest(strictProtected) &&
              !btn.querySelector('[data-file-uri],[data-project-name],[data-markdown-root]')) {
            translateRun(runContaining(target))
          }
        }
      } else {
        let sawText = false
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) sawText = true
          else walk(node, protectedText)
        }
        for (const node of record.removedNodes) {
          if (node.nodeType === Node.TEXT_NODE) sawText = true
        }
        if (sawText) {
          if (!protectedText) translateChildRuns(element)
          else if (element.closest(zhiyunContainers)) translateChildRuns(element, zhiyunOnly)
          else if (!inQueued && element.closest('a[href^="/c/"]') && !element.closest(strictProtected)) translateChildRuns(element, rowMetaOnly)
          else if (!inQueued) {
            const btn = element.closest('button,[role="button"],[role="menuitem"]')
            if (btn && btn.closest(safeButtonContainer) && !element.closest(strictProtected) &&
                !btn.querySelector('[data-file-uri],[data-project-name],[data-markdown-root]')) {
              translateChildRuns(element)
            }
          }
        }
      }
    }
  })

  const oldLang = document.documentElement.lang
  function restoreTree(root) {
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      const changes = originals.get(node)
      if (!changes) continue
      for (const [key, { original, translated }] of changes) {
        if (key && node.getAttribute(key) === translated) node.setAttribute(key, original)
        if (!key && node.data === translated) node.data = original
      }
    }
  }
  let observedBody = null
  function start() {
    observedBody = document.body
    document.documentElement.lang = 'zh-CN'
    walk(document.body)
    observeRoot(document.body)
  }
  window.zhiyunChinese = {
    model,
    translate,
    alive: () => Boolean(document.body && observedBody === document.body),
    stop() {
      observedBody = null
      document.removeEventListener('DOMContentLoaded', start)
      observer.disconnect()
      if (document.documentElement.lang === 'zh-CN') document.documentElement.lang = oldLang
      // React may have replaced a label in the meantime. Restore only our changes.
      restoreTree(document)
      for (const ref of shadowRefs) {
        const root = ref.deref()
        if (root) restoreTree(root)
      }
      delete window.zhiyunChinese
    }
  }
  if (document.body) start()
  else document.addEventListener('DOMContentLoaded', start, { once: true })
  return true
}
