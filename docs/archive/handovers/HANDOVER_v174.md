# DeepChuni v174 交接与验证记录

- **版本**：`v174`（2026-12-01，基线 `v173`）
- **生产 Cloudflare Worker Version ID**：`14ed9ebe-f301-4589-9f98-12cdd17310d6`
- **回滚版本（`v173`）**：`cb02a366-2048-4127-86b4-db40e25f2b1b`
- **三端一致 SHA-256**：`0578f0925f934b2a4626e2c7c5ed0ec15adeac3e920769d5ecd2a7e264092106`
- **数据库迁移**：无（D1 结构保持 `0016_qqbot149.sql` / Drizzle `0018_qqbot149.sql`）
- **线上验证证据**：`docs/validation/v174/online-check.json`

## 架构摘要
1. **零侵入隔离机制**：
   - `src/clean-ui174.js` 在 `app.js` 末尾注册，仅在 `localStorage['chuni-ui-style'] === 'clean'` 或 `?ui=clean` 时设置 `html[data-ui-style="clean"]` 与 `body[data-ui-style="clean"]` 并挂载 `#cleanSidebar174`、`#cleanTopbar174`、`#cleanNavDrawer174`、`#cleanHomeHub174`。
   - 既有业务 DOM（`#sidebar`、`#playerName`、`#playerRating`、`#globalSync`、`#siteAccountBtn`、`nav.tabs` 等）保留于 DOM 中供同步镜像与事件代理，不破坏任何既有模块。
   - `src/clean-ui174.css` 全部简洁模式样式严格限定于 `[data-ui-style="clean"]` 下（仅 `.toolbox-exp-panel174` 与开关控件作用于工具箱弹窗底部），采用 5-ID 选择器层级可靠覆盖经典 11 套主题，同时保证关闭后经典界面 100% 零回归。
2. **工具箱入口与品牌/底板约定**：
   - 切换入口位于 `#toolboxDialog` 底部 `.toolbox-exp-panel174`（`src/evolution.js` `paint()` 内调用 `window.DeepChuniCleanUI174?.mountToolbox(body, d)`）。
   - 品牌图标固定使用 `/theme/avatar-blue-whale-reference`（鲸鱼娘）。
   - 个人主页与排行榜 5 档底板在简洁模式下使用 `--cu-board-{none,silver,gold,platina,rainbow}-{bg,bd}` 独立浅/深色调柔和静态渐变，`animation: none !important` 并隐藏 `::before`/`::after`/`.board-orbital-rim144`。
3. **测试与验收**：
   - 持久化回归脚本：`tests/v174-clean-ui-browser.mjs`（支持设置 `V174_SHOT_DIR` 输出多视口截图）。
   - 全量自动化套件：`validate-artifact.mjs`、`verify-release.mjs`、`tests/v174-clean-ui-browser.mjs`、`tests/qqbot132.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`npm.cmd run dx:doctor`、`npm.cmd run dx:online` 全部通过。
