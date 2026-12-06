# DeepChuni v219 交接记录

- **线上版本**：`v219`（2026-12-05）
- **回滚基线**：`v218`（生产 Worker `5f82ba9e-5b10-4318-83d4-3b2a0c872782`）
- **D1 迁移**：无

## 变更文件

- `src/insights198.js`：新增 `pickAttendanceMvp198`；快照/模拟/概览战报的 `mvp` 改为单曲 `newRating` 最高（同 Rating 按定数、分数降序）；网页列表 `★` 改为按 MVP 的 `id + level_index` 匹配，不再固定第一项。
- `src/refactor.js`：实时同步 diff `captureSyncDiff198` 的 `mvp` 同步改为单曲 `newRating` 最高。
- `tests/v219-attendance-mvp-latest-sync.mjs`：新增最高 Rating MVP 断言，并保留 v218 的最新记录过滤、1080px 长图与工具箱去重回归。
- `docs/validation/v219/`：截图与线上核验记录。

## 口径

- MVP = 最近一次同步记录中 `rating(constant, score)` 最高的谱面；同 Rating 时依次比较定数、分数。
- 战报包含的歌曲仍严格来自最近一次同步记录，不混入历史或当前高光曲目。

## 验证

- `node tests/v219-attendance-mvp-latest-sync.mjs` 全绿。
- `node scripts/verify-release.mjs` 三端一致。
- 线上双域名 `/api/build` 为 `v219`，详见 `docs/validation/v219/online-check.json`。
