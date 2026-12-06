# DeepChuni v148 交接

2026-11-25。以 v147 为发布基线，将手机谱面筛选恢复到 v146 的原有实现和排版。恢复后的原始 HTML、脚本、样式分别通过 v146 的 `interfaceRevision`、`appRevision`、`cssRevision` 核对。此后仅修改筛选面板的底部覆盖与滚动处理。

- `src/interface102.css` 仅在手机宽度、筛选开启时覆盖原面板的底部外边距，给原主题渐变加实色衬底，并将页面与面板的滚动隔离。
- `src/interface102.js` 在面板失去入口或切换到桌面宽度时清理开启状态。`src/features.js` 避免打开或关闭时由焦点触发页面滚动。
- `tests/v147-filter-drawer-browser.mjs` 覆盖九主题、两个手机宽度、两页触摸边界、关闭与重置、切页和桌面宽度切换。提供经版本指纹核对的 v146 本地应用后，可以通过 `FILTER_TEST_REFERENCE` 启用原版布局比对。

[更新日志](UPDATE_LOG_v148.md) · [Cloudflare 部署](docs/deployment/CLOUDFLARE_v148.md) · [自托管部署](docs/deployment/STANDALONE_v148.md) · [全量回归](docs/validation/v148/test-results.json) · [线上验收](docs/validation/v148/online-check.json)
