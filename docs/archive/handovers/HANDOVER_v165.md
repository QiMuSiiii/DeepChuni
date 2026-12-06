# DeepChuni v165 交接

2026-12-01，已部署生产 Worker `296d8a13-1fc4-4ac3-9f20-0efba5f863a9`。回滚基线为 v164 `0800c18a-82a1-446d-aea7-c43fd6334b7a`。三端 SHA-256 `9bc9b06e643550cc5805fa7b1234b4febb97d6b97b75bc465c40e5cbf7e901e4`，无 D1 迁移。

## 改动摘要

- 修复 `#v105ScopeBar` 在「收藏品进度」「统计数据」「计算器」「排行榜」四个页面意外露出的问题（`src/features105.js` + `src/polish164.css` 严格按 `profile / records / op` 视图与 `[hidden]` 隔离）。
- 重排「导出定数表 / 导出 OP 进度长图」弹窗（`src/share-export.js` + `src/polish164.css`）：将「曲库」下拉框与「含删除曲」勾选放入同一水平行并等高对齐，同步收紧整体间距与移动端 2 列控件排版，确保首屏可直见预览图。
- 自动化回归与线上双域名 390px 实测通过，详见 [v165 更新日志](UPDATE_LOG_v165.md) 与 [online-check.json](docs/validation/v165/online-check.json)。
