# DeepChuni v262 交接记录

- **线上版本**：`v262`（2026-12-10）
- **生产 Worker**：`8b079e69-0edc-4d0e-8685-53edba97bf1f`（回滚：`v261` `2141caf6-3493-49ac-a531-1c22d160e65c`）
- **三端 SHA-256**：`393eddab0710ce99419ab24033014abd5695b5da8a37a2862126b818742d147e`
- **D1 迁移**：无

## 变更

- `src/growth79-server.js`
  - `ensureCnStandardCatalog107()` 的谱面行补回 `maxOp`（`(constant+3)*5`），修复 `cnOpMax=0 → cnOpPct=null → earnedBoard=none` 的连锁故障。
  - `sourceSummaryMetaWithRating108()` 仅在 `!payload.partial && cnOpMax>0` 时写入 `earnedBoard`；lxns 不再覆盖上游 `rating_possession`；direct/fish 只在实测结果有效时向上补全。
- `src/server.js`
  - `computeUserEarnedBoard259()` 记录合并数据是否包含完整数据源；全部为 partial 时返回 `earned:null`，不撤销底板。
  - `verify-board` 与 `preferences` 在 `earned:null` 时保留原底板，只有有效结果才钳制/落库。
  - 排行榜 `resolveLeaderboardBoard108()` 在上游底板为 none 时采用实测 `earnedBoard`，避免 direct 抓不到 `rating_possession` 时被误判无底板。
- `src/refactor.js`
  - 登录校验缓存键升级为 `chuni-board-verify262:`。
- `tests/v259-cn1210-lock-and-board-verify.mjs`
  - 新增 CN 理论总 OP / 完整虹底回归、partial 数据不落 `earnedBoard=none`、lxns 上游底板不被覆盖、partial-only 账号保留底板等断言。
- 线上数据修复
  - 清理 11 个 `earnedBoard=none` 的错误快照并重建整点排行榜；2759983778 恢复金底、Koroyo 恢复虹底。

## 注意

- 2026-12-10 07:00 后新曲与 ULTIMA 进入底板检验，未游玩时按官方动态规则临时降档，属预期行为。
- 排行榜整点快照在部署后已清空重建；本次修复后的 `earnedBoard` 会随登录校验或下一次同步写入。
