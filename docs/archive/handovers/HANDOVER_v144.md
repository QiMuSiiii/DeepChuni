# DeepChuni v144 交接

2026-11-25。接续 `v143` 完成移动端顶部菜单空栏根治、分数列表导出空「预览与保存」栏清除、底板「方案 1 双刃扫光 + 方案 4 360° 能量环框」动效升级（清除旧样式 `!important` 解决副刃静止，白金色原样保留）及全代谱面定数折线图合并为单一 14 代连贯视图，并已直接发布上线（Cloudflare Worker Version `24b70aef-e848-4809-b7d1-f25bf7159e73`，回滚基线 `8b861014-40a5-498b-8ec0-b73f70ff2471`，三端一致 SHA-256 `ecd7bf01936d27f24c469226d97f4261f241d49528a669e545670c484afe384d` / 293 静态资产 / 1,984 曲绘，`appRevision: "37fb5a20646c403c"` / `cssRevision: "175a5335456d0f2e"` / `storyRevision: "5a1a3945a93bd16b"` / `interfaceRevision: "cce559414238518a"`，`131 / 131` 组回归全绿，无 D1 迁移）：

1. **移动端顶部菜单 4+3 非滚动网格修复**：`src/design-system114.css` 在 `<=760px` 将 `nav.tabs` 改为 12 列 `4+3` 两行网格（`overflow: visible`，移除横向滚动容器与溢出遮罩），彻底消除 Android Chromium 合成滚动层裁剪空栏问题。
2. **分数列表导出空下拉框清除**：`src/features107.css` 补齐 `body #shareExportDialog .export-field108[hidden] { display: none !important; }`，`src/share-export.js` 仅在「全部等级」多页（`pageCount > 1`）时按需展示并命名为「分页页码」，单等级导出彻底不显示空栏。
3. **底板动效升级（FX 1 + FX 4）**：`src/arcade-hud141.css` Section 15 + `src/refactor.js` + `src/interface85.css` 上线双刃棱镜扫光（`board-blade-primary144` + `board-blade-counter144`）与 360° 绕框能量流光（`.board-orbital-rim144` + `mask-composite: exclude` + `board-orbital-spin144`），同步应用于主页名片与底板预览；保留原有全部底板底色（白金色未改），`body.lowmotion` / `prefers-reduced-motion` 下 0 运行动画，离屏/隐藏自动暂停。
4. **交接核验提示**：改动 `src/` 前先运行 `npm run dx:doctor` 核查一致性；严禁执行 `git` CLI，Cloudflare 部署务必带上 `--keep-vars`。新增专项浏览器回归见 `tests/v144-nav-export-boardfx-browser.mjs`。

[更新日志](UPDATE_LOG_v144.md) · [构建核验](docs/validation/v144/build-verification.json) · [测试记录](docs/validation/v144/test-results.json) · [线上验收](docs/validation/v144/online-check.json) · [开发工具箱](docs/DEV_TOOLKIT.md)
