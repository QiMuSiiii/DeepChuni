# 开发进度（当前状态）

本页只写当前状态，原地更新，不按版本追加。当前版本见 `VERSION.json`，各版本的变更、验证、部署与已知限制见 `CHANGELOG.md`。v294 及以前的逐版进度见 [docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md](docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md)。

## 未决事项

- 云端代理（`proxy.deepchuni.xyz`）与本机同步器需重新编译发布 Go 二进制，手机微信直连才能额外抓取 `playlog` 与 `playerData` HTML；在此之前直连仍可经服务端 JSON 接口把最佳成绩写回落雪（v294）。
- 单元测试排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实数据。
- 仓库治理项以 GitHub 上标签为 `tech-debt` 的 issue 为准。需要所有者决定的：#38、#43、#46 第 2 项（不升版本号的改动合并后是否仍部署）、`main` 的 Ruleset 与 CODEOWNERS。

## 已知问题

- CI 不运行完整的 `npm test`（#48）。上次本地完整运行时有 5 个浏览器测试失败，是否在 `main` 上同样失败尚未确认。
