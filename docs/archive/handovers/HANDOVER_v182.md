# DeepChuni v182 交接与验证记录

- **版本**：`v182`（2026-12-02）
- **生产 Worker**：`4c35e523-464f-45cd-9284-2ce7b498b215`（回滚 `v181`：`1811301d-f11d-4699-bda2-12c2c1332140`）
- **三端 SHA-256**：`5e0e1fbdf56acde4b7a002eeb1b1cf74a940ec0537bf3576e6b275cbbc75bc54`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v182/online-check.json`

## 改动文件清单
- `src/domain.js`、`src/app.js`、`src/server.js`、`src/constant-history143-server.js`、`src/growth79-server.js`、`src/fish-oauth77.js`、`src/refactor.js`：`deepchuni.qimusi.workers.dev` 隔离预览 `2026-12-10` 国服曲库（按主机纪元隔离缓存、排行榜/样本不受影响、顶栏标注「12.10 曲库预览」）。
- `src/constant-history143.js`、`src/constant-history143.css`：谱面定数变迁图指针左键拖拽左右平移 + 滚轮横向滚动 + 隐藏底部滚动条 + `requestAnimationFrame` 自动对齐最新代数。
- `src/level-export99.js`、`src/share-export.js`、`src/polish164.css`：分数列表与定数表导出支持「自定义定数范围…」（`15.0–15.2` / 单定数 / 自动归一 / 600 谱安全上限）。
- `src/qqbot132.js`：QQ 机器人全部达成率排行接入站内 `communityStats109` 统计，默认合并站内+站外，支持 `仅站内 / 仅站外 / 合并`（含连写）。
- `tests/v182-preview-drag-constrange-rates.mjs`：四项新功能端到端与 Playwright 浏览器回归测试。
