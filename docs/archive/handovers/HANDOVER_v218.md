# DeepChuni v218 交接记录

- **线上版本**：`v218`（2026-12-05）
- **回滚基线**：`v217`（生产 Worker `69957baf-4a59-45ee-af96-5bf16e1ad8f1`）
- **D1 迁移**：无

## 变更文件

- `src/growth79-server.js`：`source79Growth` 新增 `kind=latest`，返回最新快照完整 `changes`、`summary`、上一快照 `previous` 与 `total`。
- `src/insights198.js`：新增 `buildAttendanceFromSnapshot198`；`resolveAttendanceModel198` 优先读取最新快照；战报列表/KPI/1080px 长图严格使用该记录；移除「当前高光前 6 首」兜底；长图最多 20 张、网页列表最多 60 张；首次基线不计新增。
- `src/encyclopedia158.js`：工具箱兜底注册 ID 改为 `trophyGuide158` / `songIntel158`，避免与 `src/chunk-loader198.js` 重复。
- `tests/v218-attendance-latest-sync.mjs`：服务端 `kind=latest` 契约、8 谱面严格过滤、1080px 长图与工具箱 DOM 去重回归。
- `docs/validation/v218/`：`attendance-latest-sync-1440.png`、`toolbox-dedup-1440.png`、线上核验记录。

## 口径说明

- 「最近一次同步记录」= `source_snapshots` 最新一条（成长记录中最新一行）。
- 战报包含该记录 `changes` 中所有 `after` 非空的新增/变更谱面；`removed` 不计入。
- 首次基线（`baseline:true`）无前一条记录，战报显示不计新增。
- KPI「本次同步谱面」显示该记录变化总数；「推新」只统计分数上涨或初见。

## 验证

- `node tests/v218-attendance-latest-sync.mjs` 全绿。
- `node tests/v143-constant-history.mjs`、`node tests/qqbot132.mjs` 全绿。
- `node scripts/verify-release.mjs` 三端一致。
- 线上双域名 `/api/build` 为 `v218`，详见 `docs/validation/v218/online-check.json`。
