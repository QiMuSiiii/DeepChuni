# DeepChuni v260 交接记录

- **线上版本**：`v260`（2026-12-10）
- **生产 Worker**：`57533def-8dd1-4ee7-aab3-246637de8fed`（回滚：`v259` `769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`）
- **三端 SHA-256**：`67d04ba07bfb2e630ac42bb941eb197e6617ebbcea71419651c260475b7f258c`
- **D1 迁移**：无

## 变更

- `src/server.js`
  - `preferences` PATCH：底板缺失沿用旧值、超上限自动钳制、仅非法名称报 `INVALID_BOARD`；新增 `previousPreferences` 提前解析；`avatar` / `avatarData` / `trophyId` 未提供时保留原值，未变更称号跳过归属校验。
  - `getOPValidationIndex105(env)`：并入运行时国服曲库（`queryCatalogFor('cn', versionOf(env))`），缓存按 `cnCatalogScheduleEpoch180()` 失效，修复 12.10 新曲手动解禁报「不在已收录曲库」。
  - `validateOPExclusions(pref, previous, env)` 透传 env。
- `src/refactor.js`：曲库纪元变更时同时清空 `boardVerifyCache108`，避免 07:00 解禁后仍用旧底板结果。
- `tests/v259-cn1210-lock-and-board-verify.mjs`：新增称号保存、无 board 保存、手动解禁 12.10 曲目、未知曲目拒绝等断言。
- 线上核验：`docs/validation/v260/online-check.json`。

## 说明

- 12.10 07:00（北京时间）前曲库仍显示 `cn-2026-12-10@locked`；到点后缓存纪元自动切换为 `cn-2026-12-10`，5 首通常解禁曲与 10 张 ULT 自动解锁。
- 若客户端仍持有旧曲库，底板保存会被钳制到服务端实测档位；刷新页面后显示与服务端一致。
