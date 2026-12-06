# DeepChuni v191 交接记录

- **线上版本**：`v191`（2026-12-03）
- **生产 Worker**：`6a829da6-8efd-4afe-8008-17b7f7ba5638`（回滚：`v190` `44662e09-6815-4fb4-9975-481371790244`）
- **三端 SHA-256**：`37215a2950f2f4dcb64d901fd9d71b529be9a7978e8a2688806d6da5c2ae1820`
- **D1 迁移**：无

## 关键变更

- `src/domain.js`：`isMultiplayerGamesEnabled189()` 放开至正式站点 `deepchuni.xyz` 及全部环境；`CN_PREVIEW_HOSTS182`（12.10 国服曲库预览）仍严格隔离在 `deepchuni.qimusi.workers.dev`。
- `src/mp-rooms189.js`、`src/mp-rooms189.css`：新增 `.mp189-exp-notice191` 大厅实验状态与不稳定风险提示横幅、`.mp189-exp-pill191` 房间顶栏实验标签，并适配明暗全主题与 360px 移动端。
- `tests/v189-dry-water-jp-multiplayer.mjs`、`tests/v190-mp-upgrades.mjs`：同步验证 `deepchuni.xyz` `/api/mp/rooms` 返回 `200` 与实验功能提示展示。
- 线上验证记录见 `docs/validation/v191/online-check.json`。
