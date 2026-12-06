# DeepChuni v218 更新日志

- **发布日期**：2026-12-05
- **线上版本**：`v218`
- **数据库迁移**：无（0 D1 迁移）

## 更新内容

### 1. 今日出勤战报只统计「最近一次同步记录」
- 新增 `GET /api/sources/:id/growth?kind=latest`：返回该数据源最新一条 `source_snapshots` 的完整 `changes`、`summary` 与上一条快照摘要，最多 200 条变化并返回 `total`。
- `今日出勤战报`（`src/insights198.js`）不再使用页面缓存 diff，也不再用「当前高光前 6 首」兜底：
  - 列表、KPI 与 1080px 长图严格只包含该最新记录中的新增/变更谱面；
  - 首次基线记录显示「不计作新增进步」；
  - 无新增/变更时显示空态，不再混入无关曲目；
  - 长图最多展示 20 张，标注「前 N / 共 M」；网页列表最多展示 60 张。
- KPI 口径改为「本次同步谱面 M 张 · 推新 N 张」，与成长记录中的「M 张谱面更新」一致。
- 战报提示显示最近一次同步时间与谱面数，便于核对。

### 2. 修复工具箱重复入口
- `称号查询` 与 `乐曲情报` 原先同时由 `src/chunk-loader198.js`（`trophyGuide158` / `songIntel158`）和 `src/encyclopedia158.js`（`trophy-guide` / `song-intel`）注册，导致工具箱出现两张同名卡片。
- 统一使用 `trophyGuide158` / `songIntel158` 作为唯一 ID；百科全书分片仅在缺失时兜底注册，不再产生重复。

## 验证

- `tests/v218-attendance-latest-sync.mjs`：
  - 服务端 `kind=latest` 返回最新快照、上一快照、2 条变化与 `total=2`；
  - 浏览器 mock 最新记录 8 张谱面，战报列表恰好 8 张且无历史/高光曲目混入；
  - 1080px 长图正常生成；
  - 加载百科全书分片后，`HOME_TOOL_LIST` 中「称号查询」「乐曲情报」各仅 1 条，工具箱 DOM 各 1 张卡片。
- `tests/v143-constant-history.mjs`、`tests/qqbot132.mjs` 通过；`verify-release.mjs` 三端一致。
- 线上双域名 `/api/build`、`/healthz` 核验见 `docs/validation/v218/online-check.json`。

## 已知限制

- 战报长图最多展示 20 张谱面（超出显示「前 20 / 共 M」），避免单次大规模补分导致图片过长；网页列表最多 60 张。
- 若同步后云端快照尚未写入（异步快照），战报可能显示上一条记录；稍后重新打开即可看到最新记录。
