# v146 · 自定义分表右上角总 Rating 联动分表均值与低难度更高 OP 快捷筛选及快捷键

2026-11-25。接续 `v145`，完成 2 项核心功能升级并直接发布上线：(1) **自定义分表右上角总 Rating 改取分表自身 Rating**：导出自定义分表（含「自定义分表」组合条件与「混合 B30/B50」）时，图片右上角总 Rating 不再显示玩家官方 B50 Rating，而是精确取当前自定义分表的 Rating 值（CHUNITHM 单曲 0.01 向下取整后按榜单槽位均值，同时联动更新右上角标题为「自定义分表 RATING / 混合分表 RATING」及对应 Rating 档位色与标签如 `【虹】` / `【白金】`），玩家官方 B50、个人名片、分数列表与定数表导出保持原官方 Rating 不受影响；(2) **新增「低难度谱面 OP 更高」全场景快速筛选与快捷键**：构建 O(N) WeakMap 缓存的跨全普通难度（`BAS/ADV/EXP/MAS/ULT`）倒挂索引 `lowerDiffHigherOPIndex146`，准确识别任意低难度实际 OP 严格高于最高难度谱面 OP 的乐曲（覆盖 `紫超黑`、`红超紫`、`红超黑`、`黄超紫`、`绿超紫` 等，且不误报正常高难更高 OP 曲目），在「乐曲成绩 → 全部成绩」搜索栏旁新增一键切换按钮「⚡ 低难度OP更高（`Alt+I`）」、筛选面板新增「OP 倒挂」勾选项与可移除条件芯片、全局新增 **`Alt + I`** 快捷键（自动切至全部成绩并临时放宽难度筛选以便同曲高低难度对照，关闭后自动还原原难度筛选），并在「B50 → 自定义分表」新增快捷预设按钮与指令关键字（`低难度op更高` / `op倒挂`）。三端运行时字节级一致（SHA-256 `bb83b6cbdbb1afa9e7457c93c2af2415eb04adb0ea701d6c0c014a9b63bee906`，`43,368,413` 字节，293 静态资产，1,984 曲绘），**`133 / 133`** 组回归全通过（新增 `tests/v146-custom-rating-op-inversion-browser.mjs`），已使用 `--keep-vars` 直接发布至 Cloudflare 生产环境（Worker Version ID `f70cadfa-9b0b-40c1-b46c-851a857189cc`，回滚基线 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，无 D1 迁移）。

## 1. 自定义分表右上角总 Rating 联动分表值
- **变更前**：在「乐曲成绩 → B50 → 自定义分表 / 混合 B30/B50」导出分表 PNG 时，顶栏右上角始终展示玩家官方 B50 Rating（例如 `17.11 【虹极】`），与下方当前自定义分表实际均值（例如 `16.23`）不一致。
- **变更后**（`src/share-export.js`）：
  - `shareExportSelection` 为 `mixed30`/`mixed50` 显式写入 `targetLimit`（`30` / `50`）。
  - `shareExportModel` 在 `kind === 'b50' && Boolean(selected.custom)` 分支下，以自定义分表自身精确均值 `rawMean` 作为顶栏 `rating`，同步按该值重新计算 `ratingTier` 与 `ratingLabel`（保留原官方值于 `profileRating`），并将右上角标题标注为 `自定义分表 RATING`（`combo`）或 `混合分表 RATING`（`mixed30`/`mixed50`）。
  - 官方 B50、名片、分数列表及定数表导出保持原官方 Rating 口径不变。

## 2. 低难度谱面 OP 更高：跨难度检测、一键筛选、`Alt+I` 快捷键与自定义分表预设
- **变更前**：仅有卡片上的 `紫超黑` / `红超紫` 局部标签，没有快捷入口或快捷键一键筛出全曲库中低难度实际 OP 更高的乐曲，且未覆盖 `黄超紫` / `绿超紫` / `红超黑` 等更广义倒挂。
- **变更后**：
  - **跨难度倒挂引擎**（`src/refactor.js`、`src/performance85.js`）：新增 WeakMap 缓存的 `lowerDiffHigherOPIndex146(allCharts)` 与 `lowerDiffHigherOPInfo146(r, allCharts)`（排除 WE / 锁定谱面），对每首拥有 ≥2 张普通难度谱面的乐曲定位最高难度 `topChart` 与最高实际 OP 谱面 `bestEarned`，仅当 `bestEarned.level_index < topChart.level_index && bestEarned.op > topOP + 1e-7` 时命中；同步将广义倒挂卡片徽章补齐至 `performance85.js` 的 O(1) `detectScoreInversion` 覆写中，保持 `v64` `紫超黑` / `红超紫` 契约零变更。
  - **一键快捷按钮、筛选面板与全链路谓词同步**（`src/page.html`、`src/app.js`、`src/random68.js`、`src/features.js`、`src/arcade-hud141.css`）：
    - 搜索栏 `#searchRow` 右侧新增一键按钮 `#quickOpInversionBtn146`（实时显示倒挂曲目计数，桌面/移动零溢出，B50/非成绩页随 `#searchRow[hidden]` 严格隐藏）。
    - 筛选面板 `#filterPanel` 新增 `#opInversionFilterGroup146`（`#opInversionOnly146` 勾选框）及顶部可一键移除的条件芯片 `低难度 OP 更高 ×`。
    - 同步更新 `listFilter` 与 `performance84.js` 快路径使用的 `snapshotRecordPredicate()`，确保全部成绩列表渲染、OP 统计条与随机抽曲口径一致。
  - **全局快捷键 `Alt + I`**：非文本输入焦点下按下 `Alt + I` 可即时切换「低难度 OP 更高」筛选；若当前不在全部成绩页将自动切入，且当当前已收窄难度勾选（如仅看 `MAS`）时会自动暂存并放宽难度范围以同时呈现高低难度对照，再次按 `Alt + I` 关闭时自动恢复原难度勾选。
  - **自定义分表联动**（`src/features107.js`）：在 `COMBO_ACH_LIST107`、指令解析（支持 `低难度op更高` / `op倒挂` / `倒挂` / `紫超黑` / `红超紫`）及快捷预设栏新增 `[data-combo-preset="op_inversion"]` 一键预设，可直接生成「低难度 OP 更高」专属自定义分表。

## 3. 构建、全量测试与生产验收
- **三端构建一致**：SHA-256 `bb83b6cbdbb1afa9e7457c93c2af2415eb04adb0ea701d6c0c014a9b63bee906`（`43,368,413` 字节，Cloudflare Worker `8,354,817` 字节 / gzip `3,797,614` 字节，293 静态资产，1,984 曲绘；`appRevision: "6b2489abff72d714"`、`cssRevision: "b93ed83cb295cc62"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "960ff91cb0bed9a5"`，见 `docs/validation/v146/build-verification.json`）。
- **回归测试**：全部 **`133 / 133`** 组回归测试通过（新增 `tests/v146-custom-rating-op-inversion-browser.mjs`，含 `v85_performance`、`v140-chara-stories-ui-browser`、`v64` OP 倒挂全套及 `v107` 自定义分表回归，见 `docs/validation/v146/test-results.json`）。
- **生产部署与线上核验**：已使用 `--keep-vars` 发布至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Worker Version ID `f70cadfa-9b0b-40c1-b46c-851a857189cc`，回滚基线 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，无 D1 迁移），双域名 `/api/build`、`/healthz` 与桌面 `1440px` / 移动 `390px` 实机核验通过（见 `docs/validation/v146/online-check.json`）。
- **已知限制**：维持 `v145` 说明不变；部分移动端浏览器无实体键盘，移动端可直接点搜索栏右侧的「⚡ 低难度OP更高」一键按钮或自定义分表预设使用。
