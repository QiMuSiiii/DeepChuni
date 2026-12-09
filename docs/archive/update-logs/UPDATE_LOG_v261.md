# DeepChuni v261 更新日志

- **发布日期**：2026-12-10
- **版本基线**：v260 → **v261**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `2141caf6-3493-49ac-a531-1c22d160e65c`（回滚基线 v260 `57533def-8dd1-4ee7-aab3-246637de8fed`）
- **三端一致 SHA-256**：`830e888c73e87dfb778b47599b2c02dc6c090a3d8e45b568bb76f95b16f43785`
- **数据库迁移**：无 D1 迁移

## 修复：选择底板后自动变回「无底板」

1. **原因**
   - 底板可选项由前端 `effectiveUnlockedBoard108()` 计算（只看当前数据源，且受旧曲库缓存影响），而后端保存时用另一套计算（当时只看当前源）得到更低上限，于是把选择静默钳制成 `none`，界面刷新后就显示「无底板」。
   - 「直连」抓取不完整时（例如部分 ULTIMA / 页面未抓到），单源校验会判定未游玩谱面存在 → 撤销底板；而「落雪」数据完整 → 保留，出现同账号两个源底板不一致。
2. **修复**
   - 新增统一函数 `computeUserEarnedBoard259()`：底板校验改为**合并该账号全部已绑定数据源的成绩**（按谱面取最高分），`verify-board` 与 `preferences` 保存共用同一结果，保存上限与登录校验完全一致，不再出现「能选但保存被还原」。
   - 前端在登录校验（`POST /api/sources/:id/verify-board`）返回后记录服务端认证的底板并即时重绘主页与编辑弹窗，选择列表与实际可保存档位一致；校验缓存键升级为 `chuni-board-verify261:`，强制本次上线后重新校验一次。
   - 直连与落雪现在使用同一份合并成绩判定，底板显示保持一致。

## 验证

- `tests/v259-cn1210-lock-and-board-verify.mjs` 扩展：`verify-board` 返回的底板再次保存必须原样保留（不被还原为 none）、称号/头像/解禁列表保存不受影响。
- `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`、`scripts/verify-release.mjs` 全部通过；双域名 `/api/build` 均为 `v261`。
- 线上核验：`docs/validation/v261/online-check.json`。
