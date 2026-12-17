# Zhiyun (知韫) Project Rules

## Versioning Policy (Mandatory on Code Commits)

- **Every commit that modifies runtime code, UI, assets, or MCP config MUST strictly bump the plugin version** (`X.Y.Z`):
  - Covered files: root `*.mjs` (excluding `*.test.mjs`), `dashboard.html`, `mcp_config.json`, `assets/*`.
  - Pure documentation, CI, tooling, or test-only commits (`README*.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/*`, `.github/*`, `.githooks/*`, `scripts/*`, `usage.test.mjs`) do not require a version bump.
- **How to bump**: Always run the helper so `plugin.json` (`version`) and `dashboard.html` (`appInfo.version`) stay in sync:
  - `node scripts/version.mjs bump patch --stage` — bug fixes, UI alignment/polish, translation updates
  - `node scripts/version.mjs bump minor --stage` — new user-facing features
  - `node scripts/version.mjs bump major --stage` — breaking changes
- **Enforcement**: Automatically enforced by `.githooks/pre-commit` (`git config core.hooksPath .githooks`) and `.github/workflows/test.yml`. Never bypass with `--no-verify` for code changes.

## Engineering & Verification Constraints

- **Zero external dependencies**: Pure Node.js 22.5+ standard library only; keep `dashboard.html` self-contained and CSP-compliant.
- **Privacy**: Never leak PII (`email`, `name`, `userId`, absolute paths, credentials, remote URLs with tokens) across MCP/UI boundaries.
- **Verify after every code change**:
  ```sh
  node --check server.mjs updater.mjs usage.mjs zh-cn.mjs widgets.mjs desktop.mjs scripts/version.mjs usage.test.mjs && node --test usage.test.mjs
  ```
- **Git hygiene**: Never run `git commit` or `git push` unless the user explicitly asks.
