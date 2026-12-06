# DeepChuni v183 交接与验证记录

- **版本**：`v183`（2026-12-02）
- **生产 Worker**：`c372d649-830f-45eb-a64b-70983ff849d9`（回滚 `v182`：`4c35e523-464f-45cd-9284-2ce7b498b215`）
- **三端 SHA-256**：`da8528989c23571e80f06ea9ed64cea21203a21ba96b5ca49d6f748bae9aebfc`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v183/online-check.json`

## 改动文件清单
- `src/share-export.js`、`src/polish164.css`：将 `#shareExportConstRangeWrap182` 移至 2×2 控制网格第 4 格常驻显示，新增一键「清空」与激活高亮/等级置灰联动。
- `src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`：新增 `qq183ParseConstRange`，支持 `fs / 分数列表` 与 `ds / 定数表` 按具体小数定数范围（如 `15.0-15.2` / `15.0`）直接输出完整长图。
- `tests/v182-preview-drag-constrange-rates.mjs`、`tests/qqbot132.mjs`：补充 390px 第 4 格位置校验、QQ 定数范围解析与实机 JPEG 渲染验证，并同步 `v180` ULT 猜歌断言。
