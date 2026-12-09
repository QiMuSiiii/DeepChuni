# v255 更新日志 · 全链路单图延迟系统性性能优化与统一 `traceId` 追踪

- **版本**：`v255`（基线 `v254` / `9ffdb3d`，无 D1 迁移；配套 `nonebot_plugin_deepchuni` `0.5.0`）
- **日期**：2026-12-09

## 1. 生产基线定位的核心瓶颈（覆盖全部 13 类出图）

在香港 2C4G（Xeon Gold 6252，对 Cloudflare `SEA` 实测 RTT `157 ms`、吞吐 `~650 KB/s`）真实采集全部 13 类出图基线，发现 50%–99% 端到端等待时间消耗在以下非必要开销：

1. **成品图双程公网发夹传输 + 同步 R2 阻塞**：HK 渲染器生成 0.2–4.5 MB JPEG → 经 CF Tunnel 上传至 Worker（`SEA`）→ 同步 `R2.put` → 同机 NoneBot 再从 `deepchuni.xyz` 下载同一份 JPEG。`cg 业善 exp`（2.33 MB）仅往返公网传输与同步 R2 耗时即达 `5.73 s`。
2. **个人指令缓存命中仍读取数 MB D1 `sources.payload` + 未压缩请求体**：`qq132Player` 与 `qq232CacheKey` 重复查询 `s.payload` 导致 `b50` 缓存命中 Worker 侧耗时高达 `3,060 ms`；未命中时未压缩 900 KB 玩家成绩经 Tunnel 传输耗时近 `1 s`。
3. **1.0 核 CPU 硬限流与回收后冷启税**：实测 `--cpus 1.0 → 2.0` 令 `constants 13+` 渲染耗时由 `5,330 ms` 降至 `2,796 ms`（`-47.5%`）；`maybeRecycleOrHeal()` 空闲关闭 Chromium 后未预热，令下次请求承担 `+1,603 ms` 冷启动。
4. **渲染节点素材与缓存热路径**：`AssetSyncer.putCachedAsset()` 每次写盘触发全量 `readdir + stat` 扫描；`LocalAssetServer` 缺少 RAM LRU 与 `Cache-Control: immutable` 且 `game-chartle` 未复用共享谱面缓存；`song-chart` / `song` 串行拉取素材、`chartle-crops151` 每次重复解析、`op` 重复计算 `rowsForCharts`。

## 2. 核心变更

- **统一 `traceId` 全链路性能追踪**：`src/server.js`、`src/partner-api.js`、`src/qqbot149.js`、`src/render-client.js`、`src/qqbot-render150.js`、`services/render-node/{server,browser-pool,local-assets}.mjs` 与 `nonebot_plugin_deepchuni` 贯通 `X-DeepChuni-Trace-Id`，使用单调时钟记录独占与包含阶段耗时，零 PII/凭据泄露。
- **同机成品图回环直取 + 错峰异步 R2 回填**：
  - `services/render-node/server.mjs` 新增纯内存 `MemoryArtifactStore`（48 MiB 上限、60–90s TTL、零落盘、关闭清空），支持 `X-Render-Response-Mode: artifact-ref` 与 `/v1/artifacts/:id`（`X-Artifact-Token` 严格拒绝携带任何代理转发头的请求确保仅限直连回环；Worker 后台用 HMAC 鉴权拉取回填 R2）。
  - `src/partner-api.js` 支持 `X-DeepChuni-Local-Artifact: 1`，立即返回 `url + localArtifact` 并在 `ctx.waitUntil` 错峰 2.2s 后异步回填 R2（避免与 NapCat 上传 QQ 竞争 12 Mbps 上行）；对未开启该头的官方 Bot 与远端合作方保持 100% 兼容。
- **Worker D1 与传输优化**：`qq132Player(..., { metaOnly: true })`、`qq232LoadSourceMeta`、`qq255CompactScores`、`CompressionStream('gzip')` 请求体压缩、`song-chart` 跳过无用 `jpCat`/`recentConstants`，Partner 密钥缓存 TTL 调整为 `60s`。
- **香港渲染节点与 13 类绘图优化**：节流 `AssetSyncer` 磁盘淘汰与 `utimes`、`LocalAssetServer` 64 MiB RAM LRU / 请求合并 / `immutable` 头 / `chartle` 共享谱面缓存 / 启动预热、`ChromiumRenderPool` 回收后自动后台预热与跳过同版本 `__dcRenderSyncAssets`、`song-chart`/`song` 并行素材、`chartle-crops151` 记忆化、`op` 复用 `rows`。
- **容器调度优化**：`ops/hk-renderer/updater.py` 与 `updater.env.example` 升级默认 `--cpus 2.0 --cpu-shares 256`（内存/共享内存/`/tmp`/沙箱/非 root 隔离全部保持不变）。
- **测试覆盖**：新增 `tests/v255-e2e-perf-trace-artifact.mjs` 并接入 `.github/workflows/ci.yml`。
