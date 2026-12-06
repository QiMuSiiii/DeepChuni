# DeepChuni v206 交接记录

- **线上版本**：`v206`（2026-12-04；前续 `v205` `69e39de3-a8fd-4132-b67f-38d9fc829ca0`）
- **生产 Worker**：`4737f61a-852d-4530-a453-f4f4c713bf8c`（回滚：`v205` `69e39de3-a8fd-4132-b67f-38d9fc829ca0`）
- **三端 SHA-256**：`4bad782c1b91a34f30880bb727d07b1ab23dcb025ad1fc23b862b5c5d5a0c5a5`
- **D1 迁移**：无

## 变更文件

- `src/theme-xvx203.css`：将 X-VERSE-X 主按钮改为亮色冰晶青绿（`#d8fff5→#86e3ff→#a5d8ff`，深海蓝字 `#0c2448`），亮色磨砂 `X-VERSE-X` 徽章，并将 `X` 水印尺寸/偏移/色度/无投影完全统一至全站 10 套主题标准。
- `scripts/backfill-legacy-we-fitted204.mjs`、`scripts/backfill-deleted-fitted206.mjs`、`src/fitted-constants188.json`：补全 306 张 WE 的 `wo`（290 键）/`wt`（295 键）多级索引及 286 张删除曲现代标尺拟合定数（总表 `2,651` 条：`m` 2,651 + `wo` 290 + `wt` 295）。
- `src/domain.js`、`src/app.js`、`src/features107.js`、`src/encyclopedia158.js`、`src/chart-viewer151.js`、`src/polish164.css`、`src/share-export.js`、`src/qqbot132.js`、`src/qqbot-render150.js`：拟合定数多级 WE 兜底查找；网页与 QQ 拟合 B50 自动纳入 WE 谱面与删除曲；WE 展示专属紫玫「终末」标签、删除曲展示暖灰金「删曲」标签且均不打干货/水分标签。
- `tests/v204-visual-theme-export-fixes.mjs`、`tests/v203-xvx-theme-and-rating-center.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`：全量覆盖验证，线上核验见 `docs/validation/v206/online-check.json`。
