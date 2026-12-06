# DeepChuni v200 更新日志

- **发布日期**：2026-12-03
- **版本基线**：`v199` → `v200`（Phase 4 终章 + 线上一键导出 OP 进度图紧急修复）
- **数据库迁移**：无（Zero D1 Migration，100% 保留既有账号、成绩源、群体样本、QQ 绑定与 Durable Objects 房间）
- **生产 Worker Version ID**：`5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65`（回滚版本 `v199`：`6f14d229-1162-4ec6-a3f8-a289b0b507c4`）
- **三端运行包 SHA-256**：`f51a9cf327b9ffdceb78c5685d8da42de8831e285282714833759a1207b251fa`

## 一、核心变更与修复

1. **紧急修复「导出 OP 进度长图」报错 `qq150BrowserOpReport is not defined`**
   - **根因**：`v198` 将 `src/qqbot-render150.js` 拆入原生 ESM 懒加载分包 `/chunks/qqbot-render.js` 后，仅挂载并代理了 `qq150BrowserRender`，遗漏了浏览器端 OP 长图入口 `qq150BrowserOpReport`。
   - **修复**：在 `src/qqbot-render150.js` 显式导出 `globalThis.qq150BrowserOpReport`，在 `src/chunk-loader198.js` 增加透明异步桩自动按需加载 `qqbot-render` 分包，并在 `src/share-export.js` 加上兜底加载校验；已实测生成 `1440×1478` 高清 OP 进度长图 PNG。

2. **顶层信息架构收口：8 标签 + 深藏工具箱 → 5 支柱导航 + 原生工坊页**
   - **`src/page.html`、`src/refactor.js`、`src/features.js`、`src/polish164.css`**：
     - 顶层 `<nav class="tabs" aria-label="主要页面">` 精简为 **5 大支柱**：`总览与名片`、`曲库与成绩`、`推分与导图`、`社区与劲敌`、`游乐场`（严格使用 `<nav>` + `aria-current="page"` + 形状边框底线指示，符合 WCAG 1.4.1 与 Forced Colors Mode）。
     - 支柱下方新增上下文子导航 `#pillarSubnav200`：`曲库与成绩` 下切换 `乐曲成绩 / 分类 OP / 收藏品进度`；`推分与导图` 下切换 `推分与导图工坊 / OP·Rating 计算器`；`社区与劲敌` 下切换 `排行榜 / 统计数据` 并外露 `劲敌 1v1 踩头` 与 `公开个人展柜` 快捷按钮。
     - 新增原生 **「推分与导图工坊」**（`#studioPage200`），将 30 项工具按「推分洞察与待打 / 高清导图与个性名片 / 谱面座学与百科词典 / 抽曲查分与外部联动」四组直接平铺在页面上，同时 100% 兼容原有 `goto()` 路由与 `#toolboxDialog`。

3. **终结双份 DOM 克隆与 `MutationObserver`：单骨架 + 纯 CSS 双层换肤**
   - **`src/clean-ui174.js`、`src/clean-ui174.css`、`src/theme-boot181.js`、`src/theme-controller.js`、`src/server.js`**：
     - 彻底移除 `src/clean-ui174.js` 中 3 套 `MutationObserver` 镜像循环与 4 个克隆容器（`#cleanSidebar174`、`#cleanTopbar174`、`#cleanNavDrawer174`、`#cleanHomeHub174`），精简为 ~250 行纯 CSS 皮肤控制器。
     - 经典街机 11 主题与极简清爽皮肤共享同一套语义 DOM 骨架；切换极简皮肤自动锁定对应浅/深底色并阻止 `applyVisualTheme()` 串色，`<meta name="color-scheme">` 与服务端 Cookie SSR 实时同步 `light` / `dark` / `light dark`（跟随系统），并支持跨标签页 `storage` 同步。
     - 在「外观与皮肤设置」（`#appearanceDialog`）、工具箱与极简皮肤快捷栏（`#skinQuickBar200`）均提供 1 键切换皮肤与三态色彩方案。

4. **排版、动态视口与无障碍精修**
   - 全局分数/Rating/OP/定数/排名统一启用 `font-variant-numeric: tabular-nums`；
   - `dialog` 弹窗高度上限升级为 `88dvh`，适配移动端动态地址栏；
   - 日文曲名与曲师（含平/片假名）自动标注 `lang="ja"`（`src/app.js`、`src/refactor.js`）；
   - 补齐 `320×568` 超窄屏与 `390×844` 移动端零横向溢出适配，实测极简浅色/深色关键文字与按钮全部达到 WCAG AA（`≥ 4.5:1`）。

## 二、验证与部署

- **自动化测试全绿（6/6）**：
  - `tests/v200-five-pillars-single-skeleton-contrast.mjs`（含 13 张桌面 `1440×900` / 移动 `390×844` / 超窄 `320×568` 截图审查、WCAG AA 实算对比度验收与 OP 进度长图实测生成）
  - `tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v198-perf-breaker-insights-study.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`
  - `scripts/verify-release.mjs` 三端 SHA-256 一致性检验通过
- **双域名线上验活**：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均已切至 `v200`（`docs/validation/v200/online-check.json`）。
