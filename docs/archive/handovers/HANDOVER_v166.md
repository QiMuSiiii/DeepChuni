# DeepChuni v166 交接

2026-12-01，已部署生产 Worker `aef8299b-9d69-4b64-bfb6-760058919590`。回滚基线为 v165 `296d8a13-1fc4-4ac3-9f20-0efba5f863a9`。三端 SHA-256 `b12166d9e74d5e3b35ab7f316912cb1047b498f1066554a898e0f276fb7cefbc`，无 D1 迁移。

## 核心改动摘要

- **统计数据访问加速**：`src/community-server109.js` 将 `read_cache99` 键由 ~50KB 压缩为 ~140 字节确定性签名、去除 `json_valid(payload)` 并增加按 `generation` 校验的 L1 预序列化内存缓存；`src/server.js` 为 `/api/community`、`/api/community/chunirec`、`/api/community/chunisupport`、`/api/catalog/query` 接入 Cloudflare `caches.default` 与 `ETag`/`304`，并为 `/theme/*`、`/asset/*` 补齐 `ETag`/`304`；前端 `src/features.js` 增加 90 秒站内统计缓存，`src/community.js` 改用预计算排序键。
- **待打清单流畅化**：`src/merge-domain.js` 新增与 `simulateB50WhatIf` 逐位一致的 O(1)/O(K log K) 引擎 `prepareFastB50Delta166`（50 曲实测 `349ms → 3.4ms`，102.6x 提速、0 误差）；`src/features105.js` 将 `rowByKey105` 升为 O(1) Map、拆分选曲区与列表区局部更新、缓存归一化检索索引并即时打开后台静默刷新。
- **后台管理提速**：`deploy/cloudflare/admin-console.mjs` 新增 20 秒 `adminDatasetCache166`（写操作自动失效）、修复 `ensureAdminData107` 12 秒阻塞、`health-audit`/`audit`/`wish-comments` 全 `Promise.all` 并行化、`/api/admin/samples` 复用数据集、`sampleChartCounts99` 增加 L1 `generation` 缓存；`src/admin73.js` 新增 25 秒客户端 GET 缓存（刷新按钮/写操作自动失效）。
- **版本称号进度图对齐「分数列表」风格**：`src/qqbot-render150.js`（`qq164BrowserVersionTrophy`）与 `src/level-export99.js`（`levelCanvasCard99`）统一为顶部品牌条 + 1600px 底板玩家头卡（查询版本称号牌达标点亮/未达标灰度）+ 5 格 KPI + 52px 横向渐变等级分节条（按等级 LV 分组）+ 7 列分数列表同款成绩卡。

## 验证与线上记录

- `read-cache99`、`stats-trophies109`、`v105_features`、`qqbot132`、`level-export99`、`level-export99-browser`、`performance104-browser`、`community108-browser`、`v105_browser`、`qqbot149-render-browser`、`v164-mega-upgrade-browser` 全通过；线上实测与提速数据见 [online-check.json](docs/validation/v166/online-check.json) 与 [v166 更新日志](UPDATE_LOG_v166.md)。
