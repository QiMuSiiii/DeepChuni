# v289 更新日志 · 计算器紧凑化全新重构与暗色主题及顶栏绑定按钮对比度修复

日期：2026-12-12，基线：v288（无冲突合入合作方 PR #42 `acf631b` #36 / #39）

## 变更

- **计算器工作台高信息密度重构（`src/page.html`、`src/unslop155.css`、`src/tools91.js`、`src/features.js`、`src/refactor.js`）**：
  - 顶部整合为紧凑标题栏，内联显示当前所选定数版本与 Rating 封顶口径胶囊（如「中二节奏2027 · SSS+ 封顶 +2.15」或「PARADISE LOST · SSS 封顶 +2.00」），并将原置于页面最底部的「谱面物量与容错」「补 OP 建议」「定数变化」三枚联动工具按钮上移至工作台顶栏右侧，首屏直达。
  - 曲目检索卡片整合一键分数预设胶囊条（`AJC` / `SSS+` / `SSS` / `SS+` / `SS` / `S`），点击即同步填入单谱 OP 与单曲 Rating 分数并联动达成灯重算；未选曲时自动折叠已选曲目横幅，消除空白占位。
  - 「单谱 OP」与「单曲 Rating」改为卡片头内联实时读数徽章＋单行紧凑输入栅格（修复 `upgrade22.css` 强制第 3 项 `达成灯` 跨行占满整行造成的纵向空洞），桌面双栏等高对齐，移动端 390px 亦单行容纳 `定数 / 分数 / 达成灯`。
  - 「目标差分与反查」将目标类型、目标值、总物量、改用手动物量与提交按钮对齐至同一水平基线，精简冗余提示段落为紧凑元数据条，并统一容错表与角色等级里程碑表数值列表头及单元格右对齐排版。
  - 「目标角色等级」同步采用卡片头内联角色等级同步徽章、桌面单行五列 / 移动双列紧凑表单与紧凑企鹅像汇总卡片，100% 保留原有 DOM ID、无障碍表单标签与全部计算逻辑。
- **暗色主题与顶栏【绑定数据源】按钮可见性根治（`src/core-polish198.css`、`src/unslop155.css`、`src/performance104.css`、`src/interface83.css`、`src/interface85.css`、`src/design-system114.css`、`src/arcade-hud141.css`、`src/clean-ui174.css`、`src/field-visibility.css`）**：
  - 修复 `PARADISE LOST` 等暗色主题下顶栏【绑定数据源】（`#quickBindTopBtn226`）白底浅薄荷绿字（对比度仅约 1.4:1）看不清的问题，按 `xvx` / `mate` / `paradiselost` / `star` & `origin` / `clean` 分主题赋予高对比度深浅表面与清晰描边文字。
  - 移除计算器卡片对 `.panel` 全局 `#fff !important` 白底的耦合，剔除 `performance104.css` 在移动端（`.mobile-render104`）与低动效模式（`.lowmotion`）下对计算器面板强制施加的浅青色渐变覆盖，建立覆盖 `XVX`、`MATE`、`PARADISE LOST`、`STAR`、`ORIGIN`、`Clean Dark` 的 `--calc-*` 明暗语义色阶；补齐 `field-visibility.css` 对 `html[data-clean-scheme="dark"]` 的覆盖与暗色主题虹限企鹅像高亮渐变。
- **回归测试与结构债务下降**：
  - 新增无版本号 Playwright 回归测试 `tests/calculator-contrast-browser.mjs`，实测校验 6 套主题（`paradiselost` / `star` / `origin` / `clean-dark` / `xvx` / `mate`）下 `#quickBindTopBtn226` 与计算器 25 项文本/输入框/徽章/表格/企鹅像的真实有效背景合成 WCAG 对比度全部 `>= 4.5:1`，并校验 `320×568`、`375×812`、`812×375`、`768×1024`、`1024×768`、`1440×900` 六视口零横向溢出。
  - 原位清理历史冗余覆盖，全仓 `!important` 净减 87 处（`19339 → 19252`），`:not(#` 净减 32 处（`11213 → 11181`），零新增带版本号文件。

## 验证

- `node scripts/debt-check.mjs`：通过（5 项指标均未增且 2 项继续下降）。
- `npm run build:cloudflare` + `npm run package:selfhost` + `node scripts/verify-release.mjs` + `npm run dx:doctor`：三端运行时 SHA-256 完全一致，1996 张曲绘与迁移脚本校验通过。
- `npm run dx:ui`：320 / 360 / 390 / 1440 × `xvx` / `mate` / `paradiselost` 共 60 个状态 0 错误、0 警告。
- 测试：`node scripts/dx-test.mjs --unit` 126/126 全部通过（含合作方 v288 新增的 `tests/bump-version.mjs` 与 `tests/debt-check.mjs`，以及 `tests/audit127.mjs`）；浏览器套件 `calculator-contrast-browser`、`tools91-browser`、`character-rank112-browser`、`creator-search103-browser`、`legacy-constants119-browser`、`v83_features`、`v164-mega-upgrade-browser`、`v237-topbar-direct-card`、`unlock-board-ui-browser` 全部通过。

## 部署

- GitHub `QiMuSiiii/DeepChuni` `main` 脱敏同步推送 + Cloudflare Workers 生产部署（`--keep-vars`），无 D1 数据库迁移。

## 已知限制

- 排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实历史数据源，不在本次改动范围。
