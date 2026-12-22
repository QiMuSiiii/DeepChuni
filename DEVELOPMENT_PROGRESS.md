# 开发进度（当前状态）

本页只写当前状态，原地更新，不按版本追加。当前版本见 `VERSION.json`，各版本的变更、验证、部署与已知限制见 `CHANGELOG.md`。v294 及以前的逐版进度见 [docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md](docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md)。

## 未决事项

- 本机同步器（`tools/deepchuni-sync`）可按需重新打包发布以同步 `v294` 的 `playlog` 抓取（云端代理已于 `v294/v295` 重新编译上线，支持 `playlog`、`playerData` 与 RinNET 只读中转）。
- 单元测试排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实数据。
- 仓库治理项以 GitHub 上标签为 `tech-debt` 的 issue 为准。需要所有者设置的：
  - `main` 目前没有分支保护。建议用 Ruleset 禁止强制推送和删除分支，要求经 PR 合并，并把 `CI result` 设为必需检查（它汇总其余阻塞作业）。
  - 为门禁脚本、部署工作流和迁移文件添加 CODEOWNERS。

## 已知问题

- `main` 上已有的浏览器测试失败见 `CI result` 的摘要，不在此重复列出；不阻塞合并，修复后自动恢复为阻塞。
- 开放 API 鉴权 `authenticateOpenApi228` 查询 `users.qq_verified`，但没有任何迁移创建这一列，真实 D1 上持有效 `dc_api_` 的请求可能一律 502（`tests/auth-hardening.mjs` 临时补列绕过）。尚未在线上核实。
