# DeepChuni v187 交接与验证记录

- **版本**：`v187`（2026-12-02）
- **生产 Worker**：`e4d77726-3db5-466f-9c7a-a999ef17c137`（回滚 `v186`：`814a2d6e-7373-4dd4-9762-16b3496e0b8a`）
- **三端 SHA-256**：`13671946951ce6576fb624e65c0f35044eec3648a6cdd741035cd702e72e7477`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v187/online-check.json`

## 改动文件清单
- `src/qqbot132.js`：`qq132Rates` 返回 `count`；`qq132Command` 行内输出统一改为 `（${chart.count}/${chart.players}人）`，移除每行 `，站内 xx`。
- `src/share-export.js`：移除 `#shareExportConstMin182` / `#shareExportConstMax182` 占位提示；为定数表导出添加 `.is-const-table187` 与 `.export-const-footer187` 紧凑底栏；为 `#shareExportConstClear183` 添加 `onmousedown` 防失焦位移吞点击。
- `src/polish164.css`：新增 `.is-const-table187` 桌面单行 4 列 + 单行底栏与移动端对称 2×2 + 紧凑底栏样式，并隐藏数字输入微调箭头、居中对齐。
- `tests/v182-preview-drag-constrange-rates.mjs`：新增 `xx/xx人` 合并人数断言、空占位符断言与桌面/390px 定数表紧凑高度及零溢出断言。
