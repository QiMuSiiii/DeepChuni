# DeepChuni v180 交接与验证记录

- **版本**：`v180`（2026-12-02）
- **生产 Worker**：`2faf303d-c675-4c8d-9bc0-1b166feabbaa`（回滚 `v179`：`793a3720-bbd0-434b-93a8-83ef06cbbd9a`）
- **三端 SHA-256**：`f417d4f6b49b03ab35193d9cd99fd53b982ff33ccc7a582eb795fe53c6a98b6f`
- **D1 迁移**：无（复用现有 `sources.preferences` JSON 与 `qq_bot_contexts149`）
- **线上双域名核验**：`docs/validation/v180/online-check.json`

## 改动文件清单
- `src/domain.js`：`AUTO_UNLOCK_MIN_SCORE180 = 950000`、`CN_SCHEDULED_RELEASES180`（`cn-2026-12-10`）、`activeCnScheduledReleases180` / `cnCatalogScheduleEpoch180` / `cnScheduledRemovedSongIds180` / `cnScheduledUnblockedCharts180` / `buildPlayedOPContext180` / `reconcileOPLocksOnScores180`、`chartOPLocked` 升级。
- `src/server.js`：`JP_TO_CN_GENRE180`、`withNationalAvailability` / `withNationalAvailabilityAsync180`、`regionDeletedSongs164`、`catalogWithConstants`（统一 07:00+08:00）、`queryCatalogFor`、`validateOPExclusions`（支持 `opUnlockedSongs` / `opUnlockedCharts`）、`applyAutoUnlockLocksAfterSync180`、`saveSource`、`fileImport`、`/api/catalog` 与 `/api/catalog/query` 缓存跨点失效。
- `src/constant-history143-server.js`、`src/fish-records77.js`、`src/growth79-server.js`、`src/fish-oauth77.js`：接入定时国服曲库与同步自动解禁持久化。
- `src/app.js`、`src/evolution.js`、`src/features105.js`、`src/refactor.js`、`src/features107.css`：前端默认未解禁、`>950,000` 自动解禁、未解禁管理弹窗适配、自动解禁提示与 IndexedDB 跨点缓存失效。
- `src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`：QQ 猜歌 2 小时 TTL + 覆盖/超时答案揭晓、`看谱猜歌` 与范围猜歌全面支持 ULTIMA 黑谱实谱。
- `tests/v180-scheduled-cn-and-autounlock.mjs`：专项回归测试。
