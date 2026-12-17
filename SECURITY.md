# Security & Privacy Policy · 安全与隐私策略

[English](#english) · [简体中文](#简体中文)

---

## 简体中文

### 本机隐私与安全边界
知韫（Zhiyun）严格以**纯本机、只读为主**的方式运行：

1. **零遥测与最小网络访问**：插件绝不上传任何用户数据、日志、Token、会话内容或壁纸。所有业务 HTTP 与 WebSocket 通信均严格限制在 `127.0.0.1`（Antigravity 本机 Hub 与本机 CDP 调试端口）。仅在启用版本更新检查（或用户手动点击「检查更新」）时，才向插件自身 GitHub 仓库（`gongzhiyun/zhiyun`）发起只读 `git fetch` 或 `plugin.json` 版本查询，不附带任何用户信息；自动更新默认关闭，且在本地存在未提交改动时自动跳过，更新后自动执行 `node --check` 校验并在失败时自动回滚。
2. **数据最小化**：
   - 只读访问 `~/.gemini/antigravity/conversation_summaries.db` 与 `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript*.jsonl`。
   - 向 MCP 工具响应、诊断洞察、子智能体汇总、`--diagnose` 输出与面板仅返回汇总数值与脱敏短文件名，**不传递用户提问正文、助手回复内容、命令参数或完整本机路径**。
3. **最小写入与安全校验**：
   - 仅在用户主动操作「应用 / 还原主窗口主题」时，以临时文件 + 原子重命名（`0o600` 权限）修改 `~/.gemini/config/config.json` 的主题字段，包含并发修改检测与写失败自动回滚。
   - 用户自选壁纸强制校验 `data:image/webp;base64,` 前缀、2 MB 上限与 `RIFF`/`WEBP` 魔数头；注入页面时仅使用 base64 编码内容，不拼接原始用户输入。
   - 桌面端界面脚本注入仅匹配本机 `hub_<port>.json` 来源或经只读 DOM 特征校验的本机回环 Antigravity 窗口（含远程 SSH 转发窗口），绝不注入普通网页、第三方网站或嵌套 iframe。
   - 可选的远程 SSH 遥测桥默认关闭；启用后仅绑定 `127.0.0.1`、强制 `0o600` 256 位随机 Bearer Token 常量时间校验、拒绝跨源 `Origin` 与非回环 `Host` 请求，且仅返回只读脱敏统计数值。

### 漏洞反馈
如发现安全隐患（例如路径穿越、配置损坏、注入漏洞或隐私越界），请**不要**直接公开提 Issue，请通过 GitHub 仓库的 **Security → Report a vulnerability**（Private Security Advisory）私下提交，我们将尽快确认并修复。

---

## English

### Security & Privacy Model
Zhiyun is designed as a **strictly local-first** plugin:

1. **Zero telemetry & minimal network footprint**: No analytics, no cloud uploads, no API keys. All operational HTTP and WebSocket traffic stays strictly on `127.0.0.1` (Antigravity's local Hub and localhost-only CDP port). When update checks are enabled (or manually triggered), Zhiyun performs only a read-only `git fetch` or `plugin.json` version lookup against its own GitHub repository (`gongzhiyun/zhiyun`) with zero user data; silent auto-update is opt-in, skips dirty working trees, verifies syntax with `node --check`, and rolls back automatically on verification failure.
2. **Minimal data exposure**:
   - Reads `~/.gemini/antigravity/conversation_summaries.db` and `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript*.jsonl` read-only.
   - Only numeric metrics and scrubbed file basenames cross the MCP UI boundary, diagnostics insights, subagent rollups, and `--diagnose` output—never message contents, prompts, command arguments, or absolute host paths.
3. **Safe writes & validation**:
   - Only touches `~/.gemini/config/config.json` when the user explicitly clicks **Apply** or **Restore**, using `0o600` atomic temp-file swaps, concurrent-edit checks, and automatic rollback of `preferences.json` on failure.
   - Custom wallpapers validate the `data:image/webp;base64,` prefix, 2 MB cap, and `RIFF`/`WEBP` magic bytes.
   - Desktop injection targets only top-level pages matching a local `hub_<port>.json` daemon file or loopback Antigravity Hub windows (including SSH-forwarded remote windows) verified via read-only DOM checks—never arbitrary web pages, embedded browsers, or third-party frames.
   - The optional Remote SSH telemetry bridge is disabled by default; when enabled, it binds strictly to `127.0.0.1`, enforces constant-time 256-bit Bearer token auth (stored `0o600`), rejects browser `Origin` and non-loopback `Host` headers, and serves read-only scrubbed metrics only.

### Reporting a Vulnerability
Please do **not** open a public issue for security vulnerabilities. Report them privately via **GitHub Security Advisories** (`Security → Report a vulnerability`) in this repository with reproduction steps.
