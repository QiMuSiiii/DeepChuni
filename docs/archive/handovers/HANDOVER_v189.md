# DeepChuni v189 交接与验证记录

- **版本**：`v189`（2026-12-03）
- **生产 Worker**：`187bc24c-1caa-40cf-ab06-82c59ef7155d`（回滚 `v188`：`a77d5e9b-2b9f-40f1-b8ed-4ba074214ad6`）
- **三端 SHA-256**：`299e692411bb0b927391f88c3f18d04633db0c4cc1f5458aaf1dcd013b1773b9`
- **D1 迁移**：无
- **线上双域名与隔离核验**：`docs/validation/v189/online-check.json`

## 改动文件清单
- `src/domain.js`：新增 `isMultiplayerGamesEnabled189`（严格仅限 `deepchuni.qimusi.workers.dev` 及本地调试）、`fittedDeltaTier189`（`±0.10` 干货/标准/水分判定）与 `fittedB50QualityStats189`（占比与较官方混合 B50 净差值）。
- `src/app.js`、`src/features107.js`、`src/share-export.js`、`src/polish164.css`：网页卡片与导图曲绘角标升级为 `干货 +0.xx` / `水分 -0.xx`，汇总条与 PNG Hero KPI #4 上线三段占比色条与 `较官方混合` 净差值；修复日服拟合 B50 截断 `25000` 谱面。
- `src/qqbot132.js`：修复多源合并 CN+JP、`拟合b50 mate` 及仅日服成绩玩家自动识别日服曲库（混合形式）。
- `src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`、`src/arcade-core151.js`、`src/server.js`、`scripts/compose.mjs`：workers.dev 独占实验性多人联机房间小游戏引擎、画板与 4 大模式 UI。
- `tests/v189-dry-water-jp-multiplayer.mjs`：全链路回归测试。
