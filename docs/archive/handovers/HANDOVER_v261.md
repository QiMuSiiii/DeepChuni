# DeepChuni v261 交接记录

- **线上版本**：`v261`（2026-12-10）
- **生产 Worker**：`2141caf6-3493-49ac-a531-1c22d160e65c`（回滚：`v260` `57533def-8dd1-4ee7-aab3-246637de8fed`）
- **三端 SHA-256**：`830e888c73e87dfb778b47599b2c02dc6c090a3d8e45b568bb76f95b16f43785`
- **D1 迁移**：无

## 变更

- `src/server.js`
  - 新增 `computeUserEarnedBoard259(env,user,source,payload)`：合并账号全部非手动数据源成绩（按 `id:difficulty` 取最高分，应用 `_scoreOverrides`）后调用 `computeCnStandardMetrics107`，返回 `earned/cnOpPct/cnRating`。
  - `POST /api/sources/:id/verify-board` 与 `preferences` PATCH 均改用该函数，保证「登录校验 → 编辑弹窗可选项 → 保存上限」三者一致，消除选择底板后被静默改回 `none`。
- `src/refactor.js`
  - `effectiveUnlockedBoard108` 支持并优先采用 `account.boardVerified259`（服务端跨源认证结果），并纳入缓存键。
  - `verifyEarnedBoard259` 收到结果后写入 `account.boardVerified259` 并重绘个人主页；本地节流键升级为 `chuni-board-verify261:`。
- 测试 `tests/v259-cn1210-lock-and-board-verify.mjs`：新增「verify-board 结果再次保存必须原样保留」断言。
- 线上核验：`docs/validation/v261/online-check.json`。

## 注意

- 合并口径意味着只要账号任一数据源能证明某档底板，另一数据源也会显示同档，解决「直连没底板、落雪有底板」的不一致。
- 底板仍不可超过数据可证明的档位；选择项与实际保存值现在完全同步。
- 12.10 07:00 前曲库维持 `cn-2026-12-10@locked`，到点自动解禁。
