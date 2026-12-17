# Contributing to Zhiyun · 参与贡献

[English](#english) · [简体中文](#简体中文)

---

## 简体中文

感谢你考虑为 **知韫（Zhiyun）** 贡献代码、模型单价或译文！

### 设计原则
1. **零外部依赖**：仅使用 Node.js 22.5+ 标准库（`node:fs`、`node:sqlite`、`node:test`、内置 `WebSocket` 与 `fetch`），不引入 `package.json` 第三方依赖。
2. **严格遵守 CSP**：`dashboard.html` 保持单文件内联 HTML/CSS/JS，不加载任何外部脚本、样式或字体。
3. **本机隐私优先**：不发起任何发往外部互联网的请求；不将对话正文、提示词、完整本机路径或凭据传入面板或 MCP 响应。
4. **最小改动**：修复问题或新增功能时保持代码克制、可测、易读。

### 本地开发与测试

```sh
# 0. 首次克隆启用版本校验 Git Hook（改动代码提交前自动检查版本号是否递增）
git config core.hooksPath .githooks

# 1. 语法检查全部模块
node --check server.mjs updater.mjs usage.mjs zh-cn.mjs widgets.mjs desktop.mjs scripts/version.mjs usage.test.mjs

# 2. 运行零依赖自动化测试
node --test usage.test.mjs

# 3. 改动代码准备提交前，一键递增并同步版本号（plugin.json + dashboard.html）
node scripts/version.mjs bump patch --stage   # 修复/微调
node scripts/version.mjs bump minor --stage   # 新功能
```

修改后端 `.mjs` 文件后，在 Antigravity 的 MCP 设置中刷新 `agy-tools_zhiyun`（或重启应用）即可立即生效；只改 `dashboard.html` 时重新打开知韫面板即可。

### 常见贡献场景
- **补充 / 更新模型单价**：修改 `usage.mjs` 中的 `rates` 表（注明官方定价来源与核对日期），同步更新 `README.md` 与 `README.en.md` 表格，并在 `usage.test.mjs` 补充用例。
- **补充主窗口汉化词条**：在 `zh-cn.mjs` 的 `add(\`...\`)` 块中按 `原文|译文` 格式添加（注意避免与已有键重复，也不要误伤用户正文区域）。
- **调整三套主题配色或背景遮罩**：需同时更新 `server.mjs`（`themes` / `accents` / `windowTheme`）与 `dashboard.html`（CSS 变量、`palettes` 与 `previewTheme`），`node --test usage.test.mjs` 会自动校验两处核心色值与遮罩渐变保持一致。

### 提交 PR 前请确认
- [ ] 如改动了运行时代码、界面或资源（`*.mjs` / `dashboard.html` / `mcp_config.json` / `assets/*`），已通过 `node scripts/version.mjs bump patch|minor` 递增版本号（`plugin.json` 与 `dashboard.html` 保持一致）。
- [ ] `node --check` 全部通过，`node --test usage.test.mjs` 全部通过。
- [ ] 如变更用户可见功能、单价或版本，已同步更新 `README.md`、`README.en.md` 与 `CHANGELOG.md`。
- [ ] 未提交本机临时文件、`.DS_Store` 或真实会话日志。

---

## English

Thank you for contributing to **Zhiyun (知韫)**!

### Core Principles
1. **Zero external dependencies**: Standard Node.js 22.5+ built-ins only (`node:fs`, `node:sqlite`, `node:test`, built-in `WebSocket` and `fetch`).
2. **Strict CSP compliance**: `dashboard.html` remains a self-contained single file with no external scripts, stylesheets, or webfonts.
3. **Local-first privacy**: Zero external network calls; never pass conversation prose, prompts, absolute local paths, or credentials across the MCP UI boundary.
4. **Small, focused changes**: Keep every diff lean, readable, and backed by a targeted test for risky logic.

### Local Verification

```sh
# Enable pre-commit version guard once after cloning
git config core.hooksPath .githooks

node --check server.mjs updater.mjs usage.mjs zh-cn.mjs widgets.mjs desktop.mjs scripts/version.mjs usage.test.mjs
node --test usage.test.mjs

# Bump and sync plugin.json + dashboard.html before committing code changes
node scripts/version.mjs bump patch --stage
```

After editing `.mjs` files, refresh `agy-tools_zhiyun` in Antigravity MCP settings (or restart Antigravity). Edits to `dashboard.html` load on reopening the Zhiyun pane.

### Common Contributions
- **Model pricing updates**: Update `rates` in `usage.mjs`, keep the pricing tables in `README.md` and `README.en.md` in sync, and add a regression case in `usage.test.mjs`.
- **UI localization entries**: Add `English|中文` lines inside `zh-cn.mjs` without duplicating existing keys or translating user-authored containers.
- **Theme palettes or veils**: Update both `server.mjs` and `dashboard.html`; `usage.test.mjs` automatically enforces palette, veil, and version parity.

### PR Checklist
- [ ] Any runtime code, UI, or asset change (`*.mjs`, `dashboard.html`, `mcp_config.json`, `assets/*`) bumps the version via `node scripts/version.mjs bump patch|minor`.
- [ ] All syntax checks and `node --test usage.test.mjs` pass.
- [ ] User-facing changes, pricing updates, or version bumps are reflected in `README.md`, `README.en.md`, and `CHANGELOG.md`.
- [ ] No local logs, credentials, or `.DS_Store` files are staged.
