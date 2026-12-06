# DeepChuni v146 交接

2026-11-25。接续 `v145`，完成自定义分表导出右上角总 Rating 取值联动分表自身均值，以及「低难度谱面 OP 更高」全场景快速筛选、一键按钮、`Alt + I` 全局快捷键与自定义分表预设，并已直接发布上线（Cloudflare Worker Version `f70cadfa-9b0b-40c1-b46c-851a857189cc`，回滚基线 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，三端一致 SHA-256 `bb83b6cbdbb1afa9e7457c93c2af2415eb04adb0ea701d6c0c014a9b63bee906` / 293 静态资产 / 1,984 曲绘，`appRevision: "6b2489abff72d714"` / `cssRevision: "b93ed83cb295cc62"` / `storyRevision: "5a1a3945a93bd16b"` / `interfaceRevision: "960ff91cb0bed9a5"`，`133 / 133` 组回归全通过，无 D1 迁移）：

1. **自定义分表右上角总 Rating**：`src/share-export.js`（`shareExportSelection` & `shareExportModel`）在 `kind === 'b50' && Boolean(selected.custom)`（覆盖 `combo` 自定义分表与 `mixed30`/`mixed50`）时，以分表精确均值 `rawMean` 作为顶栏 `rating` 并重算 `ratingTier` / `ratingLabel`，同时标注 `自定义分表 RATING` / `混合分表 RATING`（原官方 Rating 保留于 `profileRating`）；官方 B50、名片、分数列表与定数表不受影响。
2. **低难度谱面 OP 更高快速筛选与 `Alt+I` 快捷键**：
   - `src/refactor.js` 与 `src/performance85.js`：WeakMap 缓存 `lowerDiffHigherOPIndex146` / `lowerDiffHigherOPInfo146` 跨普通难度（`0..4`，排除 WE/锁定）精准检出 `bestEarned.level_index < topChart.level_index && bestEarned.op > topOP + 1e-7`，同时在 `performance85.js` 覆写的 `detectScoreInversion` 中补齐广义倒挂徽章回退（保留 `v64` `紫超黑`/`红超紫` 契约）。
   - `src/page.html`、`src/app.js`、`src/random68.js`、`src/features.js`、`src/arcade-hud141.css`：在 `#searchRow` 右侧提供 `#quickOpInversionBtn146` 一键切换按钮（严格遵循 `#searchRow[hidden]` 隐藏规则避免影响 B50 视口）、在 `#filterPanel` 提供 `#opInversionOnly146` 复选框与可移除筛选芯片、在 `listFilter` 与 `snapshotRecordPredicate` 双向接入谓词，并绑定全局 `Alt + I` 快捷键（开启时自动切入全部成绩并暂存放宽难度筛选，关闭时还原）。
   - `src/features107.js`：为自定义分表接入 `op_inversion` 达成条件、关键词解析与快捷预设芯片 `[data-combo-preset="op_inversion"]`。
3. **交接核验提示**：改动 `src/` 前先运行 `npm.cmd run dx:doctor` 核查一致性；任何新增列表筛选项须同步更新 `src/app.js`（`listFilter`）与 `src/random68.js`（`snapshotRecordPredicate`），且修改 `detectScoreInversion` 须同步检查 `src/performance85.js`；严禁执行 `git` CLI，Cloudflare 部署务必带上 `--keep-vars`。新增专项回归见 `tests/v146-custom-rating-op-inversion-browser.mjs`。

[更新日志](UPDATE_LOG_v146.md) · [构建核验](docs/validation/v146/build-verification.json) · [测试记录](docs/validation/v146/test-results.json) · [线上验收](docs/validation/v146/online-check.json) · [开发工具箱](docs/DEV_TOOLKIT.md)
