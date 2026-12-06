# DeepChuni v143 交接

2026-11-25。接续 `v142` 完成 12 项功能、数据、视觉与性能升级并已直接发布上线（Cloudflare Worker Version `8b861014-40a5-498b-8ec0-b73f70ff2471`，回滚基线 `be102377-ee2d-43ce-b934-045f4f1b6742`，三端一致 SHA-256 `9b182f2d267b590e2b37156d0719a32443c277fd899129afbf9414aea7870d45` / 293 静态资产 / 1,984 曲绘，`appRevision: "8fcd86d123564014"` / `cssRevision: "e4a917e74223bebc"` / `storyRevision: "5a1a3945a93bd16b"` / `interfaceRevision: "3f781c2c6ecbc303"`，`130 / 130` 组回归全绿，无 D1 迁移）：

1. **双纪元「谱面定数变迁」SVG 折线图**：新增 `src/constant-history143-server.js`（`GET /api/chart/constant-history` 14 代 O(1) 索引）、`src/constant-history143.js` 与 `src/constant-history143.css`，挂载于 `#detailDialog`；区分新框（`NEW` ~ `MATE` 10 代 `.5` 进位）与旧框（`STAR+` ~ `PL` 4 代 `.7` 进位），缺测断线、升降标差、桌面 `600px` 零裁切、移动横向滑动、适配 9 主题。
2. **历史定数全量交叉核证补齐（+1,709 条）**：`scripts/backfill-legacy-constants143.py` 纯 HTTP 补齐 7 个历史版本共 1,709 条缺失定数（10,015 条既有已知定数 0 分歧），`14500` / `20000` / `20500` / `21000` / `21500` 全部达到 **100.0%（0 未知）**，`12500` 达 `98.65%`（余 28）、`13500` 达 `99.13%`（余 23）；已同步更新 `docs/constant-archives/sources.json` 与 `v119`/`v142` 审计报告。
3. **50 组谱师（179 单谱覆写）+ 269 组曲师（12 合名单元）全量别名搜索**：重写 `src/creator-search103.js`（73.6 KB），内置 55 组短词精准词界护盾与 `excludeCredits`/`excludeNames` 互斥屏蔽（杜绝 `xi`/`wac`/`ice`/`Jack` 误召回），全库热搜 `< 200ms`。
4. **`ALL AJC` & `ALL SSS+` 顶级尊荣铭牌 + 9 主题独立水印**：`src/arcade-hud141.css` Section 14 新增 `.award-burst` 曜金虹晕双星芒与 `.award-rainbow` 冰晶全息棱镜扫光（守住 `award-shine85` 与 `lowmotion` 0 动画契约）；9 套官方主题全线配置专属水印 `X / M / LMN / SUN / NEW / PL / CRYS / AMZ / STAR`（含导出海报）。
5. **分数列表导出 & 定数变化对照筛选升级**：分数列表导出新增「全部歌曲 / 仅已游玩」与五色多选难度过滤（`src/level-export99.js`、`src/share-export.js`）；定数变化对照表移除「13+ 高难」并升级为等级筛选 + 多选难度筛选（`src/evolution.js`）。
6. **演示档案「全理论值」、故事入口整合与流畅度修复**：演示玩家「企鹅神」更名为「全理论值」并升级 `❖ 終焉・全譜面理論制覇 ❖` 称号框，全 8 演示多视口零折行；移除故事典藏独立「站点原创 · 大肥鹅」页签并将其 6 章故事整合进「特别收录与联动角色」（`other`）；修复桌面与移动滚动掉帧（`.scorecard { contain: layout paint }`、移动关 6 新主题 1080p 双背景层、`rAF` 批处理）及「统计数据」标签栏右侧溢出。
7. **交接核验提示**：接手后续开发前先运行 `npm run dx:doctor` 检查源码、文档与三端产物一致性；严禁执行会弹出凭证窗的 `git` CLI，Cloudflare 部署务必带上 `--keep-vars`。新增回归用例见 `tests/v143-level-export-filters.mjs` 与 `tests/v143-constant-history.mjs`。

[更新日志](UPDATE_LOG_v143.md) · [构建核验](docs/validation/v143/build-verification.json) · [测试记录](docs/validation/v143/test-results.json) · [线上验收](docs/validation/v143/online-check.json) · [历史定数审计](docs/validation/v142/legacy-archive-audit.json) · [开发工具箱](docs/DEV_TOOLKIT.md)
