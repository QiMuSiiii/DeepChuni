# DeepChuni v209 交接记录

- **线上版本**：`v209`（2026-12-04）
- **生产 Worker**：`302db3e9-a430-4003-bfe7-b94fddbf9330`（回滚：`v208` `a311d85e-832d-4a3a-aba2-acd042556601`）
- **三端 SHA-256**：`15bcb6e5c902e5ee27f6c8666fe661d13abeeab8f9404cfca2327d85658cce4f`
- **D1 迁移**：无

## 变更文件

- `scripts/build-we-meta209.mjs` & `src/fitted-constants188.json`（新增 `wm` 164 条 WE 元数据）、`src/domain.js`（`fittedWeMeta209`）、`src/app.js`、`src/features105.js`：补全全部历史/水鱼 WE `#8xxx` 真实标题、属性星级与原曲曲绘，彻底消除灰盘与 `WORLD'S END #8xxx`。
- `src/level-export99.js`、`src/share-export.js`、`src/polish164.css`：网页「导出定数表」与「导出分数列表」新增紧凑「拟合定数（混合/站内/站外）」导出（按 0.1 分组、组内从左到右按小数点次位降序，卡片展示精确两位定数；桌面/移动均紧凑无冗余换行），同步修复 `shareExportModel` `options.region` 透传。
- `src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/server.js`：新增 QQ `拟合ds / 拟合定数表 / ds 15 拟合 / 拟合fs / 拟合分数列表 / fs 14+ 拟合` 指令与独立 R2 缓存 `qqbot-constants/fitted-v209/`（帮助图升至 `qqbot-help/v209/`）；彻底修复 `fs/fb/b50` 因 `detectedJp189` 误判国服删曲、`fb` 正则吞参及渲染上下文复用导致的曲库/主题乱飘。
- `tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v209-qq-fitted-and-drift.mjs`、`docs/validation/v209/online-check.json`：完整浏览器 + QQ 单元回归与线上核验记录。
