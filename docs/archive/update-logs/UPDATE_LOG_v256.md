# v256 更新日志 · 修复直连/合并源缓存命中读完整 payload 与香港不可变素材 LRU 扩容

- **版本**：`v256`（基线 `v255` / `2b7da8a`，无 D1 迁移；配套 `nonebot_plugin_deepchuni` `0.5.0` `b07f12f`）
- **日期**：2026-12-09

## 1. 优化项与评估依据

1. **修复 `direct` 直连及合并数据源缓存命中仍读取完整 `sources.payload`**（`src/qqbot132.js`）：
   - `v255` 生产 `traceId` 实测暴露：`version-trophy` 命令 `w_cmd` 仅 `556 ms`，而 `b50`/`combo`/`op`/`category`/`level` 对直连或合并源用户仍达 `1,410–1,875 ms`，根因为 `isPureCnArcade209` 未包含 `direct` 及全由国服街机源（`lxns`/`fish`/`direct` + `cn_arcade`）组成的合并源。
   - 新增 `_allCnArcade` 判定覆盖所有纯国服街机单源及合并源，并对未标注 `jsonCatalog` 的 `json`/`csv` 或混合源在 isolate 内按 `(sourceId, synced_at, mergeSig)` 缓存 `detectedJp189`，彻底消除个人图片缓存命中的冗余数 MB D1 `s.payload` 读取。
2. **高清谱面素材库评估与磁盘 LRU 扩容**（`services/render-node/asset-sync.mjs`、`local-assets.mjs`）：
   - 全库共 `4,318` 张 `sdvx.in` 谱面（10 谱线上采样均值 `531 KB`），全量约 `2.24 GiB`；香港宿主机剩余可用磁盘 `16 GiB`（已用 60%）。
   - 全量预同步在 12 Mbps 限速下需约 75 分钟且大部分冷门谱面极少被查；改为将本地不可变素材磁盘 LRU 上限由 `512 MiB` 升至 `1,536 MiB`、TTL 由 `7` 天延至 `30` 天，零后台预同步负担即可长期驻留全库曲绘（`42 MiB`）与约 `2,800` 张热门高清谱面。
3. **测试**：在 `tests/v255-e2e-perf-trace-artifact.mjs` 补充 `direct + lxns` 合并源 `b50` 缓存命中零 `s.payload` D1 查询回归测试。
