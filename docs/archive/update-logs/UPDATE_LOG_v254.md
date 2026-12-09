# v254 更新日志 · 剥离 Playwright 隐式 `--disable-dev-shm-usage` 彻底根治 `/tmp` 128 MiB 暴涨

- **版本**：`v254`（基线 `v253` / `73e55df`，无 D1 迁移）
- **日期**：2026-12-09

## 1. 生产实测捕捉的底层根因

在 `v253` 上线香港容器后，新增的 `/readyz` 磁盘与 cgroup 遥测在 4 连发无缓存真图验收中捕捉到关键实证：

- 验收前（1 次 `help`）：`tmpUsedMb=25/128`、`shmUsedMb=0/256`、`cgroupMemMb=264`
- 连续 4 次无缓存出图（`help-xvx`、`constants-14plus-sun`、`version-songs-xvx-star`、`help-mystery`）后：**`tmpUsedMb=80/128`（`+55 MiB`）**、**`shmUsedMb=0/256`**、`cgroupMemMb=413`

核查 `playwright-core/lib/coreBundle.js` 证实：Playwright 自身的 `chromiumSwitches` 默认强制注入 `--disable-dev-shm-usage`。因此仅从自定义 `args` 中移除该参数不会生效，Chromium 依然将全部共享内存段写入 `128 MiB /tmp`，短短数次重型长图即触顶触发 `SIGBUS`（`page.evaluate: Target crashed`），且因未达 `1.5 GiB` 容器内存限额故 `memory.events` 全为 `0`，崩溃后内核释放未链接共享内存使 `/tmp` 回落至 `21 MiB`。

## 2. 修改内容

- **`services/render-node/browser-pool.mjs` & `services/render-node/server.mjs`**：
  - 在 Linux `/dev/shm` 可写且 `>= 128 MiB` 时，通过 `ignoreDefaultArgs: ['--disable-dev-shm-usage']` 真正剥离 Playwright 默认注入的 `--disable-dev-shm-usage`，使 Chromium 实际使用容器既有的独立 `256 MiB /dev/shm`。
  - 实测检查实际 Chromium 启动参数（优先 `browser.process().spawnargs`，不可用时在 Linux 下回退读取 `/proc/<pid>/cmdline` 或子进程 `/proc/*/cmdline`；若无法获取实际参数则严格判定 `devShmActive=false`，绝不误判为 `true`），并在启动日志与 `/readyz` 暴露 `devShmActive`。
  - 收紧 `maybeRecycleOrHeal()` 保护阈值：`/dev/shm` 低于 `80 MiB` 可用或超过 `65%`、`/tmp` 低于 `40 MiB` 可用或超过 `68%` 即触发安全回收，始终为最重长图保留充足余量，且不提高任何容器 CPU/内存/`/tmp`/`/dev/shm` 限额。
- **`tests/render-crash-recovery.mjs` & `.github/workflows/deploy-prod.yml`**：
  - 单元测试与 Linux CI 新增 `ignoreDefaultArgs`、`verifyDevShmActive` 空参数防误判、Linux `/proc/<pid>/cmdline` 回退与压测前后崩溃/恢复/失败计数零增量断言。
  - 生产发布冒烟升级为连续 8 次无缓存短/长图连发（含 `LV 13+` 388 谱、`LV 14+`、`LV 14`、`LV 15`、双版本曲目与神秘主题），严格门禁要求 `shmMode === 'dev-shm'`、`devShmActive === true`、完整非空资源遥测（`/tmp`、`/dev/shm`、`cgroupMemMb`、`rssMb`）、`tmpUsedMb < 64`、单次请求 `recovered === false` 以及压测前后 `pageCrashes`/`browserCrashes`/`crashes`/`recoveries`/`recoveredRenders`/`failed`/`timeouts` 增量为 `0`（失败立即阻断并自动回滚）。
