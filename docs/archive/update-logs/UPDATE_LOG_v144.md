# v144 · 移动端 4+3 非滚动主导航防空栏修复、分数列表导出空下拉框清除与底板双刃流光 + 360° 能量环框升级

2026-11-25。接续 `v143`，完成 4 项精准问题修复与高定动效升级：(1) **修复手机端顶部主菜单偶发空白**：将移动端（`<=760px`）主导航 `nav.tabs` 重构为 12 列 `4+3` 两行紧凑网格（`overflow: visible`，取消横向滚动容器与遮罩箭头），彻底根治 Android Chromium 合成滚动层裁剪置空问题，7 个页面入口一屏直达；(2) **清除分数列表导出空「预览与保存」下拉栏**：补齐 `body #shareExportDialog .export-field108[hidden] { display: none !important; }` 并改名为「分页页码」，单等级或单页导出时彻底不渲染空下拉框，仅在「全部等级」多页（`pageCount > 1`）时按需展示；(3) **底板动效全面升维（方案 1 + 方案 4 组合，白金色原样保留）**：为主页名片（`.player-home.compact-profile`）与资料编辑底板预览（`#boardPreview`）上线 **棱镜极光双刃扫光**（主 114° 宽刃 + 反 66° 激光副刃）叠加 **360° 环绕流光能量边框**（`.board-orbital-rim144` + `mask-composite: exclude` 纯 GPU 旋转），并清除旧样式 `interface67.css` / `interface68.css` / `possession.css` / `interface76.css` 残留 `!important` 确保全部 5 档底板双刃流光丝滑位移无静止亮线，严格遵循 `body.lowmotion` / `prefers-reduced-motion` 0 运行动画及离屏/隐藏自动暂停契约；(4) **合并全代谱面定数折线图**：取消「新框时期 / 旧框时期」分栏，合并为单一完整的 **14 代连贯定数轨迹（`STAR+` ~ `MATE`）** 并默认滚动对齐最新世代。三端运行时字节级一致（SHA-256 `ecd7bf01936d27f24c469226d97f4261f241d49528a669e545670c484afe384d`，`43,354,303` 字节，293 静态资产，1,984 曲绘），`131 / 131` 组回归全绿（新增 `tests/v144-nav-export-boardfx-browser.mjs`），已使用 `--keep-vars` 直接发布至 Cloudflare 生产环境（Worker Version ID `24b70aef-e848-4809-b7d1-f25bf7159e73`，回滚基线 `8b861014-40a5-498b-8ec0-b73f70ff2471`，无 D1 迁移）。

## 1. 修复手机端顶部主菜单偶发显示为空
- **变更前**：移动端 `nav.tabs` 在带圆角与半透明背景的容器上启用 `overflow-x: auto`，在 Android Chromium 切页（尤其是切至最右侧「排行榜」并同步改 `scrollLeft`）时，合成器圆角裁剪层偶发丢失滚动子层纹理，导致顶部菜单呈现空玻璃条。
- **变更后**（`src/design-system114.css`）：
  - 在 `@media (max-width: 760px)` 下将 `nav.tabs` 升级为 `display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); overflow: visible !important;`，第一行 4 格（`个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度`，每格 `span 3`）、第二行 3 格（`统计数据 / 计算器 / 排行榜`，每格 `span 4`），`<=360px` 自动微调字号与内边距防折行。
  - 彻底移除移动端横向滚动容器与 `.tabs-shell::after` 右侧溢出遮罩，物理消除 Android Chromium 合成滚动层空栏问题，并让全部 7 个页面一屏一步直达；桌面端（`>760px`）维持单行布局不变。

## 2. 清除「分数列表导出」空「预览与保存」下拉选择
- **变更前**：`src/features107.css` 中 `body #shareExportDialog .export-field108 { display: flex !important; }` 优先级高于全局 `[hidden] { display: none !important; }`，导致本应只在「全部等级」多页导出时出现的 `#shareExportPageField`（「预览与保存」）在 `Lv. 13` 等单等级导出下依然占位显示为空 `<select>`。
- **变更后**（`src/features107.css`、`src/share-export.js`）：
  - 补充 `body #shareExportDialog .export-field108[hidden], body #shareExportDialog [hidden] { display: none !important; }`，恢复 `[hidden]` 生效。
  - 仅在 `model.scoreOrder && model.pageCount > 1` 时按需展示并改名为清晰的「分页页码」；单等级导出或筛选后仅 1 张图时彻底隐藏并清空选项。

## 3. 底板动效升级：棱镜极光双刃扫光（方案 1）+ 360° 环绕能量边框（方案 4）
- **变更前**：玩家名片底板仅有一条单向斜切移动（`3.8s`）与 5 颗微弱星点，动态层次与高级感偏弱。
- **变更后**（`src/arcade-hud141.css` Section 15、`src/refactor.js`、`src/interface85.css`）：
  - **主面双刃棱镜扫光（`::before` + `::after`）**：主 `114°` 暗边 + 档位色晕 + 极白镜面刃 + 尾随细光带（`board-blade-primary144` `3.1s`）与反 `66°` 激光副刃（`board-blade-counter144` `4.6s`）交错掠过。
  - **360° 环绕流光能量边框（`.board-orbital-rim144`）**：通过 `mask-composite: exclude` 镂空内区形成精确贴合圆角外缘的 `2.5px` 光环，内部 `conic-gradient` 仅用纯 GPU `transform: rotate()` 匀速疾走（`board-orbital-spin144` `3.6s`），同步覆盖主页名片与「编辑资料 → 底板预览」。
  - **白金色原样保留**：角色白金框（`.tier-platina`）与玩家白金底（`.possession-platina` / `.board-platina` / 导出海报）原有底色完全不变；`body.lowmotion`、`prefers-reduced-motion: reduce`、`[hidden]`、关闭弹窗与 `.offscreen85` 均严格暂停/隐藏，保证低动效下 **0 运行动画**。

## 4. 谱面定数折线图合并为单一 14 代连贯视图
- **变更前**：`#detailDialog` 中「谱面定数变迁」拆分为「新框时期（NEW ～ MATE）」与「旧框时期（STAR+ ～ PARADISE LOST）」两张独立卡片。
- **变更后**（`src/constant-history143-server.js`、`src/constant-history143.js`、`src/constant-history143.css`）：
  - 后端接口新增完整 14 代连续 `series` 及统一 `range` / `adjustments`（同时保留 `oldEra` / `newEra` 字段向后兼容）。
  - 前端直接合并渲染为**单张 14 代连贯 SVG 折线图**（`STAR+` ~ `MATE`），打开详情时自动对齐最新世代并支持平滑左滑溯源旧框定数。

## 5. 构建、测试与线上验收
- **三端构建一致**：SHA-256 `ecd7bf01936d27f24c469226d97f4261f241d49528a669e545670c484afe384d`（`43,354,303` 字节，Cloudflare Worker `8,354,817` 字节 / gzip `3,797,615` 字节，293 静态资产，1,984 曲绘；`appRevision: "37fb5a20646c403c"`、`cssRevision: "175a5335456d0f2e"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "cce559414238518a"`，见 `docs/validation/v144/build-verification.json`）。
- **回归测试**：**`131 / 131`** 组回归通过（新增 `tests/v144-nav-export-boardfx-browser.mjs` 实测全部 5 档底板双刃 + 环框实际位移及合并 14 代折线图，同步更新 `tests/v143-constant-history.mjs`，见 `docs/validation/v144/test-results.json`）。
- **部署与线上核验**：已使用 `--keep-vars` 发布至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Worker Version ID `24b70aef-e848-4809-b7d1-f25bf7159e73`，回滚基线 `8b861014-40a5-498b-8ec0-b73f70ff2471`，无 D1 迁移），线上双域名与 390px 实机核验全通（见 `docs/validation/v144/online-check.json`）。
- **已知限制**：维持 `v143` 关于早期极少数未见公开存档定数、WE 隔离及第三方接口说明不变。
