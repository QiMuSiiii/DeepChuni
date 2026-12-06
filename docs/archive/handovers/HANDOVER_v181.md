# DeepChuni v181 交接与验证记录

- **版本**：`v181`（2026-12-02）
- **生产 Worker**：`1811301d-f11d-4699-bda2-12c2c1332140`（回滚 `v180`：`2faf303d-c675-4c8d-9bc0-1b166feabbaa`）
- **三端 SHA-256**：`0b7a8263e29a8eb063b0eaede8266cb81dac5538e1489c0657b090959d61888a`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v181/online-check.json`

## 改动文件清单
- `src/lxns79-server.js`：GET 超时 6.5s→15s / 总预算 30s / 3 次重试、POST Token 刷新超时 20s、`refreshPendingAt` 60s 过期自愈、登录后台同步传 `ctx`。
- `src/fish-oauth77.js`：`fishSourceLock` 90s→35s、Token 超时 20s、`refreshPendingAt` 60s 自愈、`UPDATE sources` 原子清空 `refreshing_until=NULL` + `source_health='ready'`、后置任务 `Promise.all` 并行。
- `src/growth79-server.js`：`source79Failure` 跳过 `SOURCE_BUSY` 避免污染健康态、`syncSource79` 原子清空 `refreshing_until=NULL` + `source_health='ready'`、后置快照/单曲榜/样本/待打清单 `Promise.all` 并行。
- `src/features.js`、`src/refactor.js`、`src/clean-ui174.js`：`api()` 透传 `status`/`code`、`syncCloud` 自动接管 `SOURCE_BUSY` 与 502 自动重试 1 次、暴露 `window.triggerGlobalSync181` 并直连简洁版同步按钮、切换 `constantVersion` 写入 `chuni-constant-version`、简洁版 Cookie 同步与 `savedClassicLowMotion` 安全恢复。
- `src/theme-boot181.js`、`src/page.html`、`scripts/compose.mjs`、`src/server.js`、`src/theme-controller.js`、`src/features105.js`：新增预渲染阻塞脚本 `/theme-boot.js`、服务端 Cookie 首字节 SSR 注入 `data-art-theme` / `data-ui-style` / Logo / `theme-color`、`theme-controller.js` 启动立即应用主题并同步 Cookie。
- `tests/v181-sync-reliability-and-instant-theme-browser.mjs`：SSR + 真实浏览器零闪屏 + 同步重试回归测试。
