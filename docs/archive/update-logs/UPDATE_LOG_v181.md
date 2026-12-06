# DeepChuni v181 更新日志

日期：2026-12-02

## 核心修复

### 1. 根治「一键同步经常失效」
基于生产 D1 `source_health` 真实报错定位全部根因并一次性全链路修复：
- **变更前**：
  1. **同步锁残留 `SOURCE_BUSY`（线上第一大报错）**：同步写库后仍持有 90 秒 `refreshing_until` 锁并串行执行成长快照/单曲榜/样本更新，一旦 Worker 中断，`refreshing_until` 残留整整 90 秒；并发点击产生的 `SOURCE_BUSY` 还会反向覆盖正常的 `source_health` 状态；
  2. **落雪拉取超时过短 `LXNS_NETWORK`（线上第二大报错）**：拉取数千条完整成绩的 GET 接口超时仅 6.5 秒（总预算 14 秒、2 次尝试），跨境网络稍慢即被强行掐断；
  3. **OAuth 刷新超时/中断卡死**：Token 刷新超时仅 10 秒，`refreshPending` 无过期时间戳，若 Worker 异常中断可能长期卡住；
  4. **前端无瞬断自愈**：单次 502 或登录后台同步碰撞直接报错。
- **变更后**（`src/lxns79-server.js`、`src/fish-oauth77.js`、`src/growth79-server.js`、`src/server.js`、`src/features.js`、`src/refactor.js`、`src/clean-ui174.js`）：
  - 落雪 GET 成绩/玩家超时升至 **15 秒**（总预算 30 秒、3 次重试），落雪与水鱼 OAuth Token 刷新超时升至 **20 秒**，新增 `refreshPendingAt` 60 秒过期自愈；
  - 同步锁 `fishSourceLock` 时长由 90 秒缩至 **35 秒**，并在 `UPDATE sources` 写库同一 `DB.batch` 中**原子释放 `refreshing_until=NULL` 并置 `source_health='ready'`**；后置快照、单曲榜、样本与待打清单改为 `Promise.all` 并行执行；
  - `source79Failure` 不再让并发 `SOURCE_BUSY` 污染 `source_health`；
  - 前端 `api()` 透传 `status` 与 `code`，`syncCloud` 遇到 `SOURCE_BUSY` 自动等待 2.4 秒接管后台同步结果、遇到 502/网络波动自动重试 1 次，并给出清晰的重新授权引导；简洁版顶栏同步按钮直连 `window.triggerGlobalSync181`。

### 2. 根治「进入页面先停留在 XVX 主题几秒再切换」
- **变更前**：`src/page.html` 无主题属性且硬编码 X-VERSE-X Logo，`applyVisualTheme()` 直到 `init()` 依次完成 `/api/catalog`、`/api/session`、云端成绩下载与首次 `render()` 后才被调用，导致已选择其他主题的用户进站先看 2–4 秒 XVX 主题再闪烁切换。
- **变更后**（`src/theme-boot181.js`、`scripts/compose.mjs`、`src/page.html`、`src/server.js`、`src/theme-controller.js`、`src/clean-ui174.js`、`src/features105.js`、`src/refactor.js`）：
  - **首字节 SSR 注入**：切换主题或简洁版明暗模式时自动写入轻量同源 Cookie（`chuni_art_theme`、`chuni_ui_style`、`chuni_clean_scheme`），服务端 `GET /` 零数据库查询直接把 `data-art-theme`、`data-ui-style`、`theme-color` 与对应主题 Logo 写入首字节 HTML；
  - **预渲染零闪屏脚本**：在 `<head>` 紧接 `app.css` 引入 <1.5 KB 外部脚本 `/theme-boot.js?v=<hash>`（严格符合 `script-src 'self'` CSP，`immutable` 缓存），即使首次未带 Cookie 也能在 `<body>` 首次绘制前同步读取 `localStorage` 应用正确主题、简洁版明暗模式与 Logo；
  - **`theme-controller.js` 启动即时执行**：`app.js` 解析阶段立即调用 `applyVisualTheme()`，不再等待接口返回；同步持久化 `chuni-constant-version`，确保「自动」模式同样 0ms 命中正确历代主题。

## 验证与部署
- 新增 Playwright + SSR 专项回归 `tests/v181-sync-reliability-and-instant-theme-browser.mjs`（模拟 `/api/catalog` 与 `/api/session` 阻塞 1.5s，验证 `DOMContentLoaded` 时已无任何 XVX 闪烁、Cookie SSR 首字节正确、简洁暗色零闪屏以及 `syncCloud` 502 自动重试），全部通过；
- 全量回归 `lxns79.mjs`、`fishOAuth77.mjs`、`v106_samples.mjs`、`v180-scheduled-cn-and-autounlock.mjs`、`v174-clean-ui-browser.mjs`、`v179-notice-speed-and-pin-browser.mjs`、`verify-release.mjs` 与 `dx-doctor --dry-compose --online` 全部通过；
- 三端一致 SHA-256：`0b7a8263e29a8eb063b0eaede8266cb81dac5538e1489c0657b090959d61888a`（无 D1 迁移）；
- 已部署生产 Worker `1811301d-f11d-4699-bda2-12c2c1332140`（回滚基线 `v180`：`2faf303d-c675-4c8d-9bc0-1b166feabbaa`），双域名在线核验通过。
