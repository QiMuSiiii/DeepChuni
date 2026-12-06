# DeepChuni v202 交接记录

- **线上版本**：`v202`（2026-12-04）
- **生产 Worker**：`450f3329-04bf-46f6-8b77-0871d15b476e`（回滚：`v201` `852d679e-f992-4613-92a8-07183ff73344`）
- **三端 SHA-256**：`91f1f89d5d08bf70b603bbe2a85245fdcd3023ef977e9a27cd80deaaf1163d4e`
- **D1 迁移**：无

## 变更文件

- `src/polish164.css`：将 `.games-mode-switch189` / `.gms-btn189` / `.gms-beta189` 并入核心 `app.css`，根治小游戏首屏未点多人房间前按钮裸奔问题。
- `src/games-guess151.js`、`src/games-chartle151.js`、`src/arcade-hud151.css`：「每日全球同题三联 #1」精简为「每日挑战」并去除冗余 `DAILY DEEPCHALLENGE` 徽章；移动端每日 3 卡片收口为单行 3 列无省略号；重构 Wordle / 看谱猜歌「答案揭晓」卡片 `.is-stacked202` + `.gs151-reveal-head202` 与 `flex-wrap: wrap`，修复移动端按钮溢出卡片边界与左侧大空白。
- `tests/v201-classic-8tabs-cleanup.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`：同步补充样式、每日挑战布局与移动端揭晓卡边界零溢出断言。
- 线上核验记录见 `docs/validation/v202/online-check.json`。
