# DeepChuni v260 更新日志

- **发布日期**：2026-12-10
- **版本基线**：v259 → **v260**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `57533def-8dd1-4ee7-aab3-246637de8fed`（回滚基线 v259 `769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`）
- **三端一致 SHA-256**：`67d04ba07bfb2e630ac42bb941eb197e6617ebbcea71419651c260475b7f258c`
- **数据库迁移**：无 D1 迁移

## 修复

1. **切换称号（如 Tribute of AMAZON）提示「该底板尚未解锁」**
   - 根因：`POST /api/sources/:id/preferences` 对底板做整包校验，客户端仍持有 07:00 前的旧曲库（新谱面仍视为锁定）算出较高底板，服务端按新曲库算出更低上限后直接 `403` 拒绝整次保存；且缺少 `board` 字段的局部保存（仅称号）也会被判定为非法底板。
   - 修复：底板改为「可低不可高」——缺失 `board` 时沿用已存底板；高于服务端实测上限时**自动向下钳制**而不是拒绝保存；仅当传入非法底板名时才报错。称号 / 头像 / 未解禁列表等保存不再被底板校验连带阻断。
2. **手动勾选「未解禁谱面」无法保存**
   - 根因一：同上，保存请求被底板校验整体拒绝。
   - 根因二：`validateOPExclusions` 的曲库白名单只包含内置快照与历史档案，未包含运行时合并的国服 12.10 新曲，导致勾选 `2870` 等新曲时报「不在已收录曲库」。
   - 修复：白名单增量并入运行时国服曲库（含定时上线的 Ver.CN1.40 与其新 ULTIMA 谱面），并以曲库纪元作为缓存键；未知曲目仍会被拒绝。
3. **局部偏好保存不再误清数据**：仅传 `trophyId` / `board` 等字段时，保留已存的头像、自定义头像与已装备称号；未变更的称号不再重复执行归属校验。

## 验证

- `tests/v259-cn1210-lock-and-board-verify.mjs` 扩展覆盖：旧的高底板 + 称号保存返回 200 且底板被钳制、无 `board` 字段保存成功、`opUnlockedSongs:[2870]` 保存成功、未知曲目仍 400。
- `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`、`scripts/verify-release.mjs` 全部通过；双域名 `/api/build` 均为 `v260`。
- 线上核验：`docs/validation/v260/online-check.json`（北京时间 00:22，12.10 内容仍按计划锁定至 07:00）。
