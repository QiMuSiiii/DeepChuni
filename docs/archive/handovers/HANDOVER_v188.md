# DeepChuni v188 交接与验证记录

- **版本**：`v188`（2026-12-03）
- **生产 Worker**：`a77d5e9b-2b9f-40f1-b8ed-4ba074214ad6`（回滚 `v187`：`e4d77726-3db5-466f-9c7a-a999ef17c137`）
- **三端 SHA-256**：`efd47351f99cdce2d43c2e4a1881ae9f252e5e02daca687d33c08f93a4dfcf2c`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v188/online-check.json`

## 改动文件清单
- `src/fitted-constants188.json`：2,277 张谱面三版拟合定数精简数据（51 KB raw / ~16 KB gzip）。
- `scripts/compose.mjs` & `src/domain.js`：全端注入 `FITTED_CONSTANTS188` 与 `fittedConstantEntry188 / fittedConstantValue188 / fittedModeLabel188`。
- `src/encyclopedia158.js`、`src/app.js`、`src/polish164.css`：【查看歌曲】单行拟合定数条（11 主题 + 简洁版浅/暗适配）与卡片两位拟合定数/偏差显示。
- `src/features107.js`、`src/share-export.js`、`src/evolution.js`、`src/arcade-core151.js`：自定义分表拟合定数 B50（混合/站内/站外）预设、指令解析、拟合 Rating 重算及 PNG 导出。
- `src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`：原版风格 `cg` 查歌卡底部左侧内嵌三版拟合定数，新增 `拟合b50 / nhb50 / fb 拟合` 指令并升级帮助图缓存前缀 `qqbot-help/v188/`。
- `tests/v188-fitted-constants-b50-cg.mjs`：全链路单元与 Chrome 浏览器回归测试。
