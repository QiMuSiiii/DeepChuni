# DeepChuni v166 更新日志

发布日期：2026-12-01  
生产 Worker：`aef8299b-9d69-4b64-bfb6-760058919590`（回滚基线 `v165` `296d8a13-1fc4-4ac3-9f20-0efba5f863a9`）  
三端一致 SHA-256：`b12166d9e74d5e3b35ab7f316912cb1047b498f1066554a898e0f276fb7cefbc`  
数据库迁移：无 D1 迁移

## 一、总体性能瓶颈调查与全链路提速（零视觉降级）

1. **站内与外部统计数据加载大幅提速**（`src/community-server109.js`、`src/read-cache99.js`、`src/server.js`、`src/features.js`、`src/community.js`）
   - **调查根因**：`/api/community` 原实现将 800 名样本拼成 ~50 KB JSON 字符串作为 `read_cache99` 主键，并在每次命中时在 SQLite 内对 374 KB JSON 执行 `json_valid(payload)`、全量传回 Worker 后重复 `JSON.parse`/`JSON.stringify`，且未接入 Worker L1 内存缓存、Cloudflare Edge Cache 与 `ETag`/`304`，实测冷启达 **7,136ms**、缓存命中仍需 **1,074ms**。
   - **优化措施**：
     - 将 `read_cache99` 群体键压缩为 ~140 字节确定性签名（保留不同查询区间命中同一群体时的缓存复用），移除热路径 `json_valid(payload)` 扫描；
     - 引入 **L1 Worker 隔离区预序列化缓存**（通过 `generation` 比对实现热命中 0 字节 `payload` 传输、零 JSON 编解码）+ **Cloudflare `caches.default` 边缘缓存 + `ETag`/`304`**（同步覆盖 `/api/community`、`/api/community/chunirec`、`/api/community/chunisupport?band=`、`/api/catalog/query`）；
     - 前端「站内统计」新增 90 秒内存缓存（点刷新强制拉最新），「外部数据」排序改用 Schwartzian 预计算键避免 `N log N` 次 WeakMap 与 `localeCompare` 重复计算。
   - **实测效果**：线上默认「站内统计」由 `7,136ms`（冷）/ `1,074ms`（热）降至 **~305ms**（同会话切换 0ms），`chunisupport?band=all` 由 `651ms` 降至 **230ms**，`/api/catalog/query` 支持 `304`（**197ms**）。
2. **待打清单彻底消除卡顿**（`src/merge-domain.js`、`src/features105.js`）
   - **调查根因**：每次打开、切标签、选曲、切难度或改目标，都会在列表循环中对每条待打调用 `simulateB50WhatIf`（每次全量扫描并排序 6,900 张谱面两次），同时 `rowByKey105` 逐条做 `O(6900)` 线性查找，搜索框每次击键无防抖全量归一化 1,700 首歌曲并重建整弹窗 `innerHTML`。
   - **优化措施**：
     - 新增 O(1) 单曲 / O(K log K) 批量 B50 差值引擎 `prepareFastB50Delta166`（与 `simulateB50WhatIf` 100% 逐位一致）；
     - `rowByKey105` 升级为 `O(1)` 哈希表索引；
     - 拆分待打弹窗 DOM 为独立选曲区与列表区（选歌、切难度、选目标不再重建列表或重算 B50），缓存歌曲目录与归一化检索索引并增加 55ms 防抖，打开弹窗即刻渲染缓存列表并在后台静默同步云端。
   - **实测效果**：50 条待打计算耗时由 **349ms → 3.4ms**（桌面端 **102.6x** 提速、0 误差；手机端消除 >1s 掉帧卡死）。
3. **后台管理全面加速**（`deploy/cloudflare/admin-console.mjs`、`src/admin73.js`、`src/read-cache99.js`）
   - **调查根因**：`buildAdminUsersDataset107` 每次点击概览、用户分页/排序/筛选、榜单与匿名均重复全表查 5 张 D1 表；`ensureAdminData107` 遇异常档案时未写入冷却导致反复阻塞最高 12 秒；`/api/admin/console/health-audit` 5 条查询串行执行；前端展开筛选/分段图按钮也会重复触发整页网络请求。
   - **优化措施**：
     - 服务端新增 20 秒 `adminDatasetCache166`（带并发合并，任意管理写操作立即失效），修复 `ensureAdminData107` 冷却与后台异步补全，`/api/admin/samples` 复用缓存数据集，`/api/admin/console/health-audit`（5 查询并行 + 30 秒缓存）、`/api/admin/console/audit` 与 `/api/admin/console/wish-comments` 全部 `Promise.all` 并行化，`sampleChartCounts99` 新增 `generation` 级 L1 缓存；
     - 后台前端新增 25 秒 GET 视图缓存（写操作或点「刷新数据」自动清空并带 `fresh=1` 强刷），切换栏目、展开高级筛选与分段图实现 0ms 零闪烁切换。
4. **全站静态与内置资源访问加速**（`src/server.js`）
   - 为 `/theme/*`、`/asset/*` 补齐 `ETag`/`304 Not Modified` 与长效不可变缓存头（同时完整保留 Cloudflare `env.ASSETS` 直出锚点），大幅减少重复传输。

## 二、版本称号进度图按「分数列表」风格重构（按等级分组）

- 重构 `qq164BrowserVersionTrophy`（`src/qqbot-render150.js`）并扩展 `levelCanvasCard99`（`src/level-export99.js`）：
  - 完整对齐旗舰版「分数列表」PNG 的美术与版式：顶部官方 Logo 品牌条 + 3 枚主题胶囊、1600px 金属/虹底板玩家头卡（顶部称号牌保持为本次查询的版本称号，已达成点亮原彩、未达成灰度显示）+ 段位章 + 5 格带微占比 KPI 条；
  - 取消左侧窄栏，改为与分数列表一致的 **52px 横向渐变等级分节条**（按 **LV 15+ / LV 15 / LV 14+ / LV 14 …** 等级分组，含已达成/待攻克/SSS+/AJ 统计与光泽进度条）+ **7 列分数列表同款曲绘成绩卡**（未达成谱面轻度降亮并展示目标标签，已达成谱面保留全彩曲绘与达成发光边框）。

## 验证结果与已知限制

- **三端构建与测试**：`build-cloudflare`、`package-selfhost`、`validate-artifact`、`verify-release` 全通过；`read-cache99`、`stats-trophies109`、`v105_features`、`qqbot132`、`level-export99`、`level-export99-browser`、`performance104-browser`、`community108-browser`、`v105_browser`、`qqbot149-render-browser`、`v164-mega-upgrade-browser` 全部通过；50 曲 B50 差值基准验证 0 误差且提速 102.6x。
- **视觉与线上核验**：检查了 `X-VERSE-X`（浅色）与 `ORIGIN`（暗色）两版新版「版本称号进度」PNG 导图；线上双域名 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均返回 `v166`（`/healthz 200`），实测提速结果记录于 `docs/validation/v166/online-check.json`。
- **已知限制**：当大量玩家同时同步导致 D1 样本缓存刚被清空且对应边缘节点冷启动时，首次聚合统计仍需 D1 计算一次，随后请求立即命中边缘与 L1 缓存。
