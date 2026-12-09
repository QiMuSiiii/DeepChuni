# v253 更新日志 · 香港常驻 Chromium 稳定性修复（/dev/shm 启用、崩溃检测自愈与画布资源释放）

- **版本**：`v253`（基线 `v252` / `bfc0c3c`，无 D1 迁移）
- **日期**：2026-12-09

## 1. 生产故障根因分析

结合香港生产容器遥测（内存上限 `1.5 GiB`、历史峰值 `535.6 MiB`、`memory.events` 全为 `0`、`/tmp` `21/128 MiB`、`/dev/shm` `0/256 MiB`，`help`/`combo`/`song` 曾成功随后连续 `HTTP 500 RENDER_EXECUTION_FAILED: page.evaluate: Target crashed`）与源码核查，确认存在三层叠加根因：

1. **首次 Chromium 渲染进程崩溃诱因（`/tmp` 128 MiB tmpfs 拥挤 + 共享内存重定向）**：
   - `ops/hk-renderer/updater.py` 已为容器分配独立 `256 MiB` `/dev/shm` 与 `128 MiB` `/tmp`，但 `services/render-node/browser-pool.mjs` 硬编码 `--disable-dev-shm-usage`，导致 `/dev/shm` 完全闲置（`0/256 MiB`），Chromium 全部共享内存段、Mojo/Skia 软件合成缓冲均被强行写入 `/tmp`；
   - 同时 Playwright 用户数据目录与未设上限的 Chromium HTTP 磁盘缓存亦落在 `/tmp`，仅数次出图即占 `21 MiB`，叠加长图大画布（单张约 50–60 MiB RGBA + 缩图临时画布 + 曲绘批量解码）后易触碰 `/tmp` `128 MiB` 上限引发 Linux tmpfs `SIGBUS`（渲染进程崩溃但不触发 cgroup OOM，崩溃后内核即回收未链接 shmem 文件，使 `/tmp` 回落至 `21 MiB`）。
2. **渲染页内存与画布未释放压力**：
   - `src/qqbot-render150.js` 中 `qq152BrowserSongChart` 缺少 `fitCanvasPixels197` 像素上限且未释放三层合成 `tmp` 画布；`qq164DrawVersionTrophyPlate` 未释放灰度临时画布；`qq150EncodeJpeg` 以 `1×1` 代替 `0×0` 释放；
   - `src/share-export.js`（`mystery` 龙虎合成层 `layer`）与 `src/profile-card-art.js`（`drawCardCustomBackdrop236` `tmp` 画布）存在未释放临时画布；
   - `src/render-runtime-shim.js`（`queryCatalogCache` 上限 16）与 `window.__qq232CatalogCache`（上限 8）在单页内重复缓存过多完整曲库对象。
3. **故障放大器（单次崩溃演变为永久 HTTP 500）**：
   - Playwright 中页面崩溃后 `page.isClosed()` 仍返回 `false`，`browserAlive` 仍为 `true`；`browser-pool.mjs` 既未监听 `page.on('crash')` / `page.on('close')`，异常恢复正则也遗漏 `Target crashed` / `Page crashed`，导致 `/readyz` 持续虚报 `ready: true`、后续全部请求永久复用已崩溃页面。

## 2. 核心修改内容

- **`services/render-node/browser-pool.mjs`**：
  - 动态探测 Linux `/dev/shm` 可写性与容量（`>= 128 MiB` 时取消 `--disable-dev-shm-usage` 启用独立 `256 MiB` `/dev/shm`；小容量环境自动回退）；新增 `--disk-cache-size=1`、`--media-cache-size=1`、`--disable-gpu-shader-disk-cache`、`--disable-breakpad`、`--disable-crash-reporter` 等启动参数，不提高任何宿主机资源限额。
  - 统一 `createReadyPage()` 与 `attachPageListeners()`：监听 `page.on('crash')`、`page.on('close')`、`page.on('pageerror')`、`page.on('console')`、`browser.on('disconnected')` 与子进程 `stderr`/`exit`（脱敏有界环形缓冲，绝不记录用户昵称、成绩、好友码或凭据）。
  - 显式维护 `pageHealthy` / `pageCrashed`；`closeBrowserInternal()` 增加超时与 `SIGKILL` 兜底；崩溃时执行完整浏览器重启，在剩余超时预算内自动透明重试 1 次；空闲崩溃立即后台自愈；非致命错误追加 1.5s 存活探针防止未知错误文案漏判；空闲及任务间回收接入 cgroup v2 `memory.current`、`/tmp` 与 `/dev/shm` 压力监测。
- **`services/render-node/server.mjs`**：
  - `/readyz` 新增非敏感遥测字段：`pageHealthy`、`pageCrashed`、`shmMode`、`cgroupMemMb`、`tmpUsedMb/tmpTotalMb`、`shmUsedMb/shmTotalMb` 及 `metrics.{pageCrashes,browserCrashes,recoveries,recoveredRenders,lastCrashAt,lastCrashKind,lastCrashReason}`；结构化日志补齐 `kind`/`theme`/`recovered`/`elapsedMs`。
- **`src/qqbot-render150.js`、`src/render-runtime-shim.js`、`src/share-export.js`、`src/profile-card-art.js`**：
  - 全部临时画布改用 `0×0` 显式释放，`qq152BrowserSongChart` 补齐 `fitCanvasPixels197` 像素封顶，页内曲库缓存上限统一收紧为 4 条先进先出淘汰。
- **`src/qqbot149.js`、`src/server.js`、`.github/workflows/{ci,deploy-prod}.yml`、`tests/render-crash-recovery.mjs`**：
  - `/api/qq-bot/diag` 新增 `nocache=1`（仅凭 `X-Diag-Token` 鉴权）绕过 R2 缓存直击香港常驻 Chromium 真图验证；`deploy-prod.yml` 发布冒烟升级为多类无缓存短/长图连发与前后 `/readyz` 资源/崩溃计数双验；新增 `tests/render-crash-recovery.mjs` 并加入 CI 门禁。

## 3. 验证与部署说明

- 本地完成三端构建、`verify-release.mjs`、`dx:doctor`、全部纯 Node 单测及真实 Chromium 崩溃恢复（空闲崩溃、请求中 `Page.crash` 透明重试、非致命错误免重启、恢复后长图连发、日志零隐私校验）、13 类/12 主题兼容与 E2E 测试。
- 暂缓合并 PR #4（Phase 4 移除 Browser Rendering），待 `v253` 在香港生产环境稳定验收通过后再推进。
