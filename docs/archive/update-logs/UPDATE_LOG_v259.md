# DeepChuni v259 更新日志

- **发布日期**：2026-12-09
- **版本基线**：v258 → **v259**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`（回滚基线 v258 `ee073489-e620-4ee5-9641-13edd9c2e159`）
- **三端一致 SHA-256**：`21fdcc57d4267bac30267887df433bcd20dfc1c6d2edc5c535c690787228b235`
- **数据库迁移**：无 D1 迁移

## 1. 国服 Ver.CN1.40（12.10）全部内容锁定至 07:00 自动解禁

- `CN_SCHEDULED_RELEASES180` 新增 `unlockAt = 2026-12-10 07:00 +08:00`：在 12.10 07:00 前，**15 首新曲（含 5 首通常解禁曲）与 10 张新增 ULTIMA 谱面**（如 `luna blu` 76:4、`145:4`）全部标记为 `defaultLocked`，不进入个人 OP 分子分母、不影响底板判定、不出现在可游玩成绩统计里（曲库仍可见，便于预览）。
- 到达 **12.10 07:00** 后自动解除：通常解禁的 5 首新曲与 10 张 ULTIMA 谱面自动解锁；10 首地图 / 连扉课题曲保持「游戏内解禁」（含 >950,000 分自动解禁与手动解禁）。
- 目录缓存纪元增加 `@locked` 标记（`cn-2026-12-10@locked`），保证 Worker / Edge / 客户端 `/api/catalog/query` 缓存在 07:00 整点全部失效重建，无需人工干预。
- 线上实测：`2870 ソウルのピース`、`2869 OUTRAGE` 全难度 `locked=true`；`145`/`76` 仅 ULT 谱面 `locked=true`。

## 2. 底板（Possession Board）改为按真实曲池校验

- 新增服务端 `POST /api/sources/:id/verify-board`：玩家每次上线由前端触发，服务端读取原始成绩重新计算底板并写入 `summary_meta.earnedBoard`。
- 底板判定除 OP% / Rating 外，强制检查**全部可计分紫谱/黑谱**是否都达到对应评级（`computeEarnedPossessionBoard108`：未游玩的新谱面会直接撤销底板；单谱低于档位下限则降档）。
- 同步链路（`sourceSummaryMetaWithRating108`）落库 `earnedBoard`，并校正落后的上游 `rating_possession`（落雪 / 水鱼 / 直连）；排行榜 `resolveLeaderboardBoard108` 新增 `earnedBoard` 上限，禁止排行榜继续展示数据无法证明的底板。
- 前端 `effectiveUnlockedBoard108` 对所有数据源（不再仅水鱼）在每次激活时按当前曲库校验，并把旧的高底板自动夹到实际可证明档位（`validBoardChoice` 改为向下钳制而非直接归零）。
- 排行榜已即时清理并重建（104 条快照），新的 `earnedBoard` 会在玩家登录校验或下次同步后写入并参与榜单。

## 验证

- `tests/v259-cn1210-lock-and-board-verify.mjs`：底板逐谱评级校验、排行榜钳制、07:00 边界、`verify-board` 持久化全部通过。
- `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`：按新锁定语义更新并通过。
- `scripts/verify-release.mjs` 三端一致；双域名 `/api/build` 均为 `v259`。
- 线上核验：`docs/validation/v259/online-check.json`。
