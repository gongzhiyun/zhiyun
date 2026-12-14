# Changelog / 更新日志

All notable changes to **Zhiyun (知韫)** are documented in this file.  
本项目采用 [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) 风格记录主要版本变更。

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
