# DeepChuni v262 更新日志

- **发布日期**：2026-12-10
- **版本基线**：v261 → **v262**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `8b079e69-0edc-4d0e-8685-53edba97bf1f`（回滚基线 v261 `2141caf6-3493-49ac-a531-1c22d160e65c`）
- **三端一致 SHA-256**：`393eddab0710ce99419ab24033014abd5695b5da8a37a2862126b818742d147e`
- **数据库迁移**：无 D1 迁移

## 修复：底板被错误「没收」（包括 2759983778 / Koroyo）

1. **根因**
   - `ensureCnStandardCatalog107()` 为每张谱面计算了理论 OP `maxOp`，但**没有写入谱面行对象**。
   - `selectPlayerOPCharts()` 因此跳过全部谱面，`cnOpMax` 恒为 `0`、`cnOpPct` 恒为 `null`。
   - `computeEarnedPossessionBoard108()` 要求 OP% 有效，于是**所有账号的实测底板都被判为 `none`**；`verify-board` 又把这个 `none` 写入 `summary_meta.earnedBoard`，排行榜与保存逻辑据此把真实底板（如 Koroyo 虹底、AOI 金底）钳制为无底板。
2. **修复**
   - 谱面行补回 `maxOp`，CN 理论总 OP 恢复（锁定 12.10 内容时 `117,397`）。
   - `verify-board` / `preferences` 改用合并账号全部数据源后的有效结果；`earnedBoard` 仅在 `maxOp>0` 且数据完整时写入。
   - `lxns` 同步不再改写上游 `rating_possession`；`direct` / `fish` 只允许向上补全，不向下破坏。
   - 部分抓取（partial）、CSV、开发者令牌等不完整数据**既不能证明也不能撤销**底板，校验返回未知并保留原底板。
   - 前端校验缓存键升级为 `chuni-board-verify262:`，上线后强制重新校验一次。
3. **存量修复**
   - 清理全部 11 个被错误写入 `earnedBoard=none` 的数据源，重建整点排行榜快照。
   - 2759983778 按真实成绩恢复为 **金底**（1,494 张已解禁紫/黑谱全部 ≥1,001,844，OP 98.00%，Rating 17.13）；Koroyo 恢复为 **虹底**（最低 1,007,500，OP 99.63%，Rating 17.33）。

## 验证

- 新增回归：CN 理论总 OP 必须 >0、完整 1,010,000 全谱数据必须判定为虹底；partial 数据不得写入 `earnedBoard=none`；lxns 上游底板不得被本地校验覆盖。
- `tests/v259-cn1210-lock-and-board-verify.mjs`、`tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`、`scripts/verify-release.mjs` 全部通过。
- 双域名 `/api/build` 均为 `v262`；线上排行榜快照已确认 Koroyo 虹底、AOI 金底。
- 线上核验：`docs/validation/v262/online-check.json`。

## 注意

- 2026-12-10 07:00（北京时间）Ver.CN1.40 解禁后，5 首直接开放新曲的紫谱与 10 张旧曲 ULTIMA 会立即进入底板检验；未游玩前底板会按官方规则暂时降档或熄灭，游玩达到对应评级后恢复。这是动态底板机制，不是数据丢失。
