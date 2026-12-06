# DeepChuni v200 交接与验收报告

## 1. 上线与基线信息
- **版本**：`v200`（2026-12-03）
- **路线图状态**：四阶段体检规划（`docs/plans/v197_v200_roadmap.md`）**Phase 1 (`v197`) → Phase 2 (`v198`) → Phase 3 (`v199`) → Phase 4 (`v200`) 全部交付上线**。
- **生产部署**：`npx.cmd wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`
- **Worker Version ID**：`5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65`（回滚目标 `v199`：`6f14d229-1162-4ec6-a3f8-a289b0b507c4`）
- **三端一致性 SHA-256**：`f51a9cf327b9ffdceb78c5685d8da42de8831e285282714833759a1207b251fa`
- **数据库迁移**：无（`v200` 零迁移，线上排行榜 100 样本、D1、R2、`MP_ROOMS_DO` 绑定均原样保留）
- **线上核验报告**：`docs/validation/v200/online-check.json`

## 2. 关键架构改动位置
- **OP 长图导出修复**：`src/qqbot-render150.js`（导出 `globalThis.qq150BrowserOpReport`）、`src/chunk-loader198.js`（透明异步桩按需拉取 `/chunks/qqbot-render.js`）、`src/share-export.js`（兜底检查）
- **5 支柱导航与原生工坊页**：`src/page.html`（5 支柱 `<nav class="tabs">` + `#pillarSubnav200` + `#studioPage200` + `#skinQuickBar200` + `#skinStyleMount200`）、`src/refactor.js`（`PILLAR_CONFIG200` / `renderPillarNav200` / `renderStudioPage200`）、`src/features.js`（`goto()` 兼容）
- **单骨架纯 CSS 极简皮肤**：`src/clean-ui174.js`（零 `MutationObserver`、零克隆 DOM、`<meta name="color-scheme">` 与跨标签页 `storage` 同步）、`src/clean-ui174.css`（直接换肤真实 `<header>` / `.workspace-heading` / `#sidebar` / `nav.tabs` / `#pillarSubnav200` / `#studioPage200`）、`src/theme-boot181.js`、`src/theme-controller.js`、`src/server.js`（SSR `<meta name="color-scheme">` 同步）
- **排版与多端适配**：`src/polish164.css`（`tabular-nums`、`88dvh` 弹窗、`::after` 边框底线 + `forced-colors: active`、`320px` 窄屏适配）、`src/app.js`（`songTitleLangAttr200` 为日文曲名/曲师添加 `lang="ja"`）

## 3. 验证摘要
- `tests/v200-five-pillars-single-skeleton-contrast.mjs`：PASS（静态无 `MutationObserver`、OP 进度长图生成 `1440×1478`、5 支柱 + 30 张工坊卡、零克隆节点、WCAG AA 对比度实测全绿、`1440×900` / `390×844` / `320×568` 全 5 支柱 0 横向溢出、13 张截图人工复检通过）
- 全量回归：`qqbot132.mjs`、`v182-preview-drag-constrange-rates.mjs`、`v197-p0-polish-daily-onboarding.mjs`、`v198-perf-breaker-insights-study.mjs`、`v199-do-qqgroup-rival-showcase-vertical.mjs` 全部 PASS
- 线上双域名验活：`https://deepchuni.xyz` & `https://deepchuni.qimusi.workers.dev` 全部 `200`（`/u/doesnotexist` 返回 `404`），`clean.css` 零遗留旧 ID，`qqbot-render.js` 已导出 `qq150BrowserOpReport`
