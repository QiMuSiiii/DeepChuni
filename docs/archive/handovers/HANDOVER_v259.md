# DeepChuni v259 交接记录

- **线上版本**：`v259`（2026-12-09）
- **生产 Worker**：`769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`（回滚：`v258` `ee073489-e620-4ee5-9641-13edd9c2e159`）
- **三端 SHA-256**：`21fdcc57d4267bac30267887df433bcd20dfc1c6d2edc5c535c690787228b235`
- **D1 迁移**：无

## 变更文件

- `src/domain.js`：`CN_SCHEDULED_RELEASES180` 增加 `unlockAt`；新增 `cnReleaseLocked180`；`cnDefaultLockedMeta180` 在解锁前对全部新增曲目/谱面硬锁；`cnCatalogScheduleEpoch180` 附带 `@locked` 以驱动全链路缓存整点失效。
- `src/server.js`：`withNationalAvailability` 支持整包硬锁与 07:00 自动清除临时锁；`resolveLeaderboardBoard108` 新增 `earnedBoard` 上限；排行榜行传入 `earnedBoard`；新增 `POST /api/sources/:id/verify-board`；`preferences` PATCH 底板校验改为「上游底板 ∩ 实测底板」。
- `src/growth79-server.js`：`computeCnStandardMetrics107` 底板判定纳入 `defaultLocked`（已游玩仍计入）；`sourceSummaryMetaWithRating108` 写入 `earnedBoard` 并校正落后上游底板。
- `src/score-server.js`：`summary_meta` 输出 `earnedBoard`。
- `src/refactor.js` / `src/refactor-domain.js`：前端每次激活校验底板（含缓存）、登录后调用 `verify-board`；`validBoardChoice` 向下钳制。
- 测试：新增 `tests/v259-cn1210-lock-and-board-verify.mjs`；更新 `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`。
- 线上核验：`docs/validation/v259/online-check.json`（双域名 `v259`、`cn-2026-12-10@locked`、ULT 单谱锁定、排行榜 100 行已重建）。

## 注意事项

- 12.10 07:00 前，新曲与 ULT 在曲库可见但计入 `defaultLocked`；如用户手动解锁（`opUnlockedSongs/Charts`）仍按既有规则覆盖。
- 底板校验属于「只有数据能证明才保留」：新增未游玩谱面会使底板归零（与游戏内全曲条件一致），玩家上线即生效；排行榜在下次整点刷新或玩家校验后同步。
- 排行榜快照已清空重建一次；内存缓存随部署版本切换自然失效。
