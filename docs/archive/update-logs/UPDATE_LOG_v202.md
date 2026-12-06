# DeepChuni v202 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v201 → **v202**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `450f3329-04bf-46f6-8b77-0871d15b476e`（回滚基线 v201 `852d679e-f992-4613-92a8-07183ff73344`）
- **三端一致 SHA-256**：`91f1f89d5d08bf70b603bbe2a85245fdcd3023ef977e9a27cd80deaaf1163d4e`
- **数据库迁移**：无 D1 迁移

## 修复内容

1. **修复小游戏顶栏「单人猜歌 / 多人房间 实验」按钮显示为浏览器默认灰框的样式缺失**（`src/polish164.css`）：
   - 根因：`v198` CSS 分包将 `mp-rooms189.css` 拆至懒加载的 `/theme-css/mp.css`，导致打开「小游戏」默认页（单人猜歌）时尚未加载该样式表；
   - 修复：将 `.games-mode-switch189` / `.gms-btn189` / `.gms-beta189`（含经典 11 主题与极简暗色适配）移入核心首屏 `app.css`，打开小游戏立即呈现完整胶囊切换样式。
2. **「每日全球同题三联 #1」精简为「每日挑战」并消除无意义占空间换行**（`src/games-guess151.js`、`src/arcade-hud151.css`）：
   - 移除冗长的 `DAILY DEEPCHALLENGE` 英文徽章与 `#1` 编号，标题改为简洁单行的 **`每日挑战`** + `0/3 通关`；
   - 手机端三张每日挑战卡片（`Wordle` / `看谱猜歌` / `曲绘猜歌`）由三行竖排收口为 **单行 3 列紧凑横排**（文字完整无省略号），右侧 `复制战报` 按钮压实高度并与 7 日打卡格对齐，大幅减少首屏纵向占位。
3. **修复移动端 Wordle / 看谱猜歌「答案揭晓」卡片左侧大片空白与「再来一局 →」按钮溢出边框**（`src/games-guess151.js`、`src/games-chartle151.js`、`src/arcade-hud151.css`）：
   - 将揭晓卡重构为「顶部曲绘 + 曲目信息横排 → 中部全宽无剧透战绩框 → 底部可换行全宽按钮组」，修正 `flex-wrap: nowrap` 及旧版 `dialog.arcade-dialog151` 选择器失效问题，移动端全按钮严格收敛在卡片边界内零溢出。

## 验证结果

- `tests/v201-classic-8tabs-cleanup.mjs`（新增桌面/手机模式切换样式、每日挑战 3 列同行、390px Wordle 揭晓卡按钮边界零溢出断言与实机截图复检）与 `tests/v197-p0-polish-daily-onboarding.mjs`：全部通过
- `scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose --online`：`[OK]`
- 线上双域名核验见 `docs/validation/v202/online-check.json`。
