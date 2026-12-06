# DeepChuni | 深度推分 v82 更新说明

**发布日期**：2026-11-13  
**线上地址**：<https://deepchuni.xyz>（Cloudflare Workers Version `221207b0-d81c-4b7d-9920-8336281458a9`）

## 核心优化

### 1. 全站通透毛玻璃视觉升级（彻底消除剩余实心白板）
- 调整 `src/interface82.css` 的双主题（`X-VERSE-X` 与 `MATE`）半透明毛玻璃色彩与背景虚化参数，让背景立绘与色彩层次自然透出，同时保持深色文字高对比可读性。
- 统一将全站剩余的 `<select>` 下拉框（`卡片显示`、`曲库`、`版本`、`谱面难度` 等）、普通功能按钮（`.btn:not(.gold)`、`导出 CSV ↗`、`手动录入成绩`、`↓ 降序`、`NEW 20` / `OLD 30`）、工具菜单与弹窗（`<dialog>`）切换为半透明磨砂玻璃胶囊外观，保留个人主页按钮边界及 `>= 42px` 触摸高度。
- 优化 `#viewNote` 容器为透明外壳，消除 B50 均分提示条外侧残留的米白色底框。

### 2. 乐曲成绩 → B50 操控区高密度紧凑重排
- 将 `卡片显示 [Rating]`、`[推分与工具 ▾]` 与 `[手动录入成绩]` 整合至同一紧凑水平行，去掉单独占行的空白落差。
- 优化 `#constantTools` 在 B50 视图下的内边距、下拉框高度与 `.query-scope-note` 排版。
- 修复移动窄屏下 `#listHeader`（`官方 B50  50 条` + `导出 CSV ↗`）三行叠放的问题，在 B50 等不显示排序下拉框的视图中锁定单行两端对齐（实测高度 `28px`）。
- 实测 390×844 移动端从 `#recordsTools` 顶部到 `#1` 乐曲卡片顶部总高度压缩至 **275px**，首屏直接完整展示第 1 张高分卡片及第 2 张卡片头部。

### 3. 版本进度页面控件对齐与不越界
- 修复 `src/refactor.js` 中 `#versionRegion` 选项为精简的 `国服` / `日服`，并在 `src/interface82.css` 改为同行紧凑横排布局，彻底消除高白框下拉条对下方 `Legend` / `Tribute` / `Spirit` 称号卡片的视觉拥挤。
- 为 `#recordsTools[hidden]` 等隐藏面板增加严格显隐兜底，确保切换至“版本进度”时不会残留乐曲成绩工具条。

## 校验与测试结果
- 全量测试套件：`node scripts/test.mjs` — **61/61** 测试组通过（含新增 `tests/v82_features.mjs`）。
- 多端浏览器回归：`interface71-browser.mjs`、`lxns79-browser.mjs`、`fish77-browser.mjs` 全部通过，`verify-release.mjs` 三端运行产物一致（SHA256 `1e36381f626e82bd21d790f01d53ae2b376c8d5aab9c7e4fd4ab2a07b535ebf5`）。
- 生产环境实测（`https://deepchuni.xyz`）：桌面端 `1440×900` 与移动端 `390×844`（X-VERSE-X 与 MATE 双主题）零报错、零横向溢出，实测截图见 `docs/validation/v82/prod-*.png`。
