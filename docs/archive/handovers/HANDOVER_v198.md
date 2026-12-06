# DeepChuni v198 交接文档（Phase 2 已上线）

- **当前线上版本**：`v198`（2026-12-03）
- **生产 Worker Version ID**：`c40fac1e-3d56-4580-8d7b-22ff06421fc9`
- **回滚基线**：`v197`（`d71ba045-ad64-4e93-b1a1-da91f0efeb1d`）
- **三端一致性 SHA-256**：`b3cb9bf3a774776b0e455142c667e7287ada036af07ff7587499413dd8f4f06d`
- **数据库迁移**：无（0 迁移，全量无损上线）
- **线上验证报告**：`docs/validation/v198/online-check.json`

## 本版关键架构改动索引
1. **CSS / JS 物理拆包与 103 Early Hints**
   - `scripts/compose.mjs`：定义 `splitCssMap198`（14 份）与 `chunkJsDefs198`（8 份），将 `themeCssRevs` / `chunkJsRevs` 注入 `CLIENT_ASSET_REVS141` 与 `BUILD_INFO`，产物经 `runtimeAssets` 自动由 `scripts/prepare-cloudflare.mjs` 剥离至 Cloudflare Static Assets（`/_bundled/*`）。
   - `src/core-polish198.css`：承接从 `arcade-hud151.css`、`encyclopedia158.css` 抽离的全局主界面与 `#toolboxDialog` 样式，确保首屏 0 视觉回退。
   - `src/chunk-loader198.js`：统一管理 `ensureCss198` / `ensureThemeCss198` / `ensureChunk198` 及透明异步代理桩（含 `window.qq150BrowserRender` 防竞态代理）。
   - `src/server.js`：新增 `GET /theme-css/:name.css`、`GET /chunks/:name.js`（保持 `Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0))` 以匹配 `prepare-cloudflare.mjs` 自动转换）、`GET /` 动态 `Link` Early Hints 头及 `/sw.js` 静态白名单放行。
2. **上游容错与透明口径**
   - `src/server.js`：`fetchSdvxLayer198` 实现 `SOCIAL_IMAGES` R2 `sdvxin-layers/...` 读写穿透 + `globalThis.__sdvxBreaker198`（4 次失败触发 45s 熔断）。
   - `src/refactor.js`：`upstreamFallbackState198` + `#upstreamDegradedBanner198`；原生 `popover="auto"` `#ratingRulePopover198` / `#opRulePopover198`（含非支持浏览器降级）。
3. **出勤战报 & 血压榜 / 理想 B50（懒加载分包）**
   - `src/refactor.js`：`captureSyncDiff198` 在 `syncCloud` 成功时计算并持久化 `chuni-sync-diff198:<key>`，渲染 `#attendanceDiffPill198` 与 `#profileInsightsBar198`。
   - `src/insights198.js`：独立 `/chunks/insights198.js` 实现 `openAttendanceReport`、`openUnchokeBoard`、`computeUnchokeAnalysis` 及两套 `1080px` 竖版 Canvas 打卡/对比图；`src/features105.js` 导出 `DeepChuni105.addTodoBatch`。
4. **谱面座学工坊**
   - `src/chart-viewer151.js`：`bindChartPinchZoom152` 返回 `{ getViewState, focusNormalized }`；`paintStudyWorkshop198` 管理 `localStorage`（`chuni-study198`）坐标书签、拆手批注与 base64url `#study=` 分享/导入闭环；`src/arcade-core151.js` `checkDeepLink151` 支持 `#study=` 入口。

## 下一阶段待推进
- **Phase 3 (`v199`)**：Cloudflare Durable Objects + WebSocket Hibernation 多人房间升级（需确认付费/免费配额边界）、QQ 机器人群内战榜 / `@` 踩头 / Browser Rendering 并发门控与 R2 7 天清理。
- **Phase 4 (`v200`)**：导航 8 标签 → 5 支柱信息架构重构、双皮肤解耦与深/浅设计令牌统一。
