# v143 · 谱面全代定数折线图、1,709 条历史定数全量补齐、50 谱师/269 曲师全别名检索、ALL AJC/SSS+ 顶级尊荣铭牌与全站流畅度优化

2026-11-25。接续 `v142`，完成 12 项系统性功能扩充、数据补齐与视觉/性能精修：(1) 谱面详情页新增双纪元「谱面定数变迁」SVG 折线图（新框 10 代 + 旧框 4 代，独立断线、变动标红绿与 9 主题适配）；(2) 经纯 HTTP 多源交叉核证补齐 7 个历史版本共 **1,709 条**缺失定数（`CRYSTAL PLUS` / `NEW` / `NEW PLUS` / `SUN` / `SUN PLUS` 全部达成 100.0% 覆盖）；(3) 上线 **50 组谱师（含 179 条精确单谱覆写）+ 269 组曲师（含 12 组合名单元与 55 短词精准护盾）**完整别名搜索引擎；(4) `ALL AJC` 与 `ALL SSS+` 成就铭牌升级顶级尊荣双星芒流光视觉特效；(5) 分数列表导出新增「全部歌曲 / 仅已游玩」及五色多选难度筛选；(6) 定数变化对照表移除旧「13+ 高难」选项并升级为等级筛选 + 多选难度筛选；(7) 9 套官方主题独立水波/巨字背景水印全线区分（`X / M / LMN / SUN / NEW / PL / CRYS / AMZ / STAR`）；(8) 修复电脑端与手机端长列表滚动卡顿及「统计数据」标签栏右侧溢出；(9) 演示档案「企鹅神」更名为「全理论值」，全 8 个演示档案多视口零折行零截断并升级终焉理论称号框；(10) 移除故事典藏独立「站点原创 · 大肥鹅」页签并将其 6 章故事自然整合至「特别收录与联动角色」；(11) 保持三端运行时字节级一致（SHA-256 `9b182f2d267b590e2b37156d0719a32443c277fd899129afbf9414aea7870d45`，`43,342,229` 字节，293 静态资产，1,984 曲绘）；(12) **`130 / 130`** 组自动化与浏览器回归测试全绿通过，已使用 `--keep-vars` 直接发布至 Cloudflare 生产环境（Worker Version ID `8b861014-40a5-498b-8ec0-b73f70ff2471`，回滚基线 `be102377-ee2d-43ce-b934-045f4f1b6742`，无 D1 迁移）。

## 1. 谱面详情页新增双纪元「谱面定数变迁」SVG 折线图
- **变更前**：谱面详情弹窗（`#detailDialog`）仅展示当前所选版本的单一定数，玩家无法直观追踪某张谱面自旧框至今的历代定数升降轨迹。
- **变更后**：
  - 新增后端接口 `GET /api/chart/constant-history?songId=<id>&difficulty=<0-4>`（`src/constant-history143-server.js`），基于 `history-snapshots.json` 与 `catalog-24000.json` 构建 14 代定数 O(1) 索引，对 `WORLD'S END`（`difficulty: 5`）或非法参数返回结构化 `{ supported: false }` 保护。
  - 新增前端双纪元折线图组件（`src/constant-history143.js`、`src/constant-history143.css`），挂载于 `#detailDialog` 内：
    - **新框时期（`NEW` ~ `MATE`，10 代，120Hz · `.5` 进位）** 与 **旧框时期（`STAR+` ~ `PARADISE LOST`，4 代，`.7` 进位）** 分区绘制，防止跨世代定数体系混线。
    - 缺失或尚未收录版本严格断线留白，不伪造插值；相邻版本升降定数自动标注 `+0.3` / `-0.1` 增减徽章；底部展示各世代专属主题色条、磨砂版本卡与等级标号。
    - 桌面端紧凑收束至 `600px` 完整落入详情弹窗零裁切，移动端支持横向顺滑滑动并附滑动提示，完整适配全部 9 套浅色 / 暗夜主题。

## 2. 7 版历史缺失定数全量交叉核证补齐（+1,709 条）
- **变更前**：`STAR PLUS (12500)` 至 `SUN PLUS (21500)` 7 个历史版本仍存在大量 `null` 缺失定数（含 `12500` 缺 551 条、`13500` 缺 696 条、`21000` 缺 229 条、`21500` 缺 255 条等）。
- **变更后**：
  - 编写可审计的纯 HTTP 补齐脚本 `scripts/backfill-legacy-constants143.py`，综合 Wayback 官方归档、`zkphi`、`reiwa` chunirec 历史快照、`Tachi` 等公开来源进行交叉核验——在 10,015 条既有已知谱面上实现 **0 条分歧**，且严格不改动任何既有已知定数、`PARADISE LOST (15500)` 及 `22000–25000` 近代快照。
  - 累计精准补齐 **1,709 条**历史定数，各版最新覆盖率如下：
    - `12500 STAR PLUS`：补齐 **523** 条 → `2,052 / 2,080`（`98.65%`，仅余 28 条未见公开记录）
    - `13500 AMAZON PLUS`：补齐 **673** 条 → `2,625 / 2,648`（`99.13%`，仅余 23 条未见公开记录）
    - `14500 CRYSTAL PLUS`：补齐 **3** 条 → `3,212 / 3,212`（**`100.0%`**，0 缺失）
    - `20000 NEW`：补齐 **14** 条 → `4,102 / 4,102`（**`100.0%`**，0 缺失）
    - `20500 NEW PLUS`：补齐 **12** 条 → `4,460 / 4,460`（**`100.0%`**，0 缺失）
    - `21000 SUN`：补齐 **229** 条 → `4,868 / 4,868`（**`100.0%`**，0 缺失）
    - `21500 SUN PLUS`：补齐 **255** 条 → `5,173 / 5,173`（**`100.0%`**，0 缺失）
  - 同步更新 `docs/constant-archives/sources.json`、`docs/validation/v142/legacy-archive-audit.json` 与 `docs/validation/v119/legacy-archive-audit.json`。

## 3. 50 组谱师与 269 组曲师全量别名搜索引擎
- **变更前**：`src/creator-search103.js` 仅内置 5 组基础谱师/曲师别名，大量社区高频简称、马甲与合写名义无法跨名义检出。
- **变更后**：
  - 汇总 CHUNITHM 中/日/英多站 Wiki 资料（`.work/v143-designers-aliases.json` 与 `.work/v143-artists-aliases.json`），编译全新检索内核至 `src/creator-search103.js`（73.6 KB）：
    - **50 组谱师别名 + 179 条 `(songId, diff)` 精确单谱覆写**（例如搜 `谱师:柠檬` 可完整检出 `じゃこレモン`、`Lem Nemesis`、`MONSTER`、`Acid God` 及 `譜面ボーイズ` 参与谱；搜 `桃子猫` 可检出 `MSИ-00100`、`R-BLACKJACK`；搜 `小鸟游` 可检出 `Op.hx`；搜 `100号` 可检出 `C0DE FF9C`）。
    - **269 组曲师别名 + 12 组单向合名单元**（如 `sskr` ↔ `TJ.hangneil` 双向打通，`onoken` ↔ `owl*tree` 精确隔离不串 `大国奏音`，`Ice` → `光吉猛修の弟` 不串 `光吉猛修`，`山茶花` → `Camellia / かめりあ / 李 龟琍椏`）。
    - **55 组短词精准词界护盾 + 互斥屏蔽集**：彻底杜绝 `xi` 误中 `TOXIC / Exitium / MAXION`、`wac` 误中 `WACCA`、`ice` 误中 `ALiCE`、`Jack` 误中 `R-BLACKJACK / JACKY LEMON` 等误召回，5,700+ 谱面全库热搜耗时 `< 200ms`。

## 4. `ALL AJC` & `ALL SSS+` 顶级尊荣铭牌特效与 9 主题专属水印
- **变更前**：`ALL AJC` 与 `ALL SSS+` 铭牌与普通达成铭牌层次差距有限；部分新增历代主题沿用旧水印字符。
- **变更后**：
  - 在 `src/arcade-hud141.css` 新增 Section 14，为 `ALL AJC`（`.award-burst`）打造曜金珠光虹晕 + 双四角星芒立体切面，为 `ALL SSS+`（`.award-rainbow`）打造冰晶紫青全息虹膜 + 棱镜扫光，同时严格保持 `award-shine85` 动画名契约、零 `backdrop-filter: blur(` 及 `body.lowmotion` 下 0 运行动画。
  - 全站 9 套官方主题在 `.op-main::after`、`.composite-folder::after` 及导出海报画布（`src/share-export.js`）全面启用独立专属水印：**`X` / `M` / `LMN` / `SUN` / `NEW` / `PL` / `CRYS` / `AMZ` / `STAR`**。

## 5. 分数列表导出、定数变化对照、演示档案与故事入口精修
- **分数列表导出筛选升级（`src/level-export99.js`、`src/share-export.js`、`src/features107.css`）**：新增「全部歌曲 / 仅已游玩」状态切换与 `BAS / ADV / EXP / MAS / ULT` 五色多选难度过滤器，实时联动表格展示与 PNG 分表导出（覆盖 `tests/v143-level-export-filters.mjs`）。
- **定数变化对照筛选升级（`src/evolution.js`、`src/evolution.css`）**：移除冗余的「13+ 高难」开关，升级为可组合的**等级筛选 + 五难度多选过滤**。
- **故事典藏入口收束（`src/story-archive139.js`）**：移除独立的「站点原创 · 大肥鹅」页签/模式按钮，将大肥鹅 6 章原创故事《深海查分志》自然收纳进「特别收录与联动角色」（`other`）分类。
- **演示档案命名与多视口零截断（`src/refactor-domain.js`、`src/refactor.js`、`src/theory.css`）**：演示玩家「企鹅神」更名为「**全理论值**」，修复 8 个演示档案在 `320px–1440px` 下的折行与截断问题，终焉理论称号框升级为 `❖ 終焉・全譜面理論制覇 ❖`。
- **全站流畅度与桌面标签栏修复（`src/arcade-hud141.css`、`src/performance85.js`、`src/motion89.js`）**：移动端 `.mobile-render104` 关闭 6 大新主题 1080p 双背景动画层、移除桌面端关键帧中的 `scale()` 重绘、`rAF` 批处理离屏暂停并设置 `.scorecard { contain: layout paint }`；修复电脑端「统计数据」子标签栏 `.community-tabs` 右侧溢出。

## 6. 构建、全量测试、部署状态与已知限制
- **三端构建字节级一致**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 完全一致，SHA-256 `9b182f2d267b590e2b37156d0719a32443c277fd899129afbf9414aea7870d45`（`43,342,229` 字节，Cloudflare Worker 产物 `8,354,964` 字节 / gzip `3,797,651` 字节，293 静态资产，1,984 曲绘，0 私有文件泄露；`appRevision: "8fcd86d123564014"`、`cssRevision: "e4a917e74223bebc"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "3f781c2c6ecbc303"`，见 `docs/validation/v143/build-verification.json`）。
- **全量回归测试**：全部 **`130 / 130`** 组自动化与浏览器回归测试通过（新增 `tests/v143-level-export-filters.mjs` 与 `tests/v143-constant-history.mjs`，同步升级 `tests/creator-search103.mjs`、`tests/creator-search103-browser.mjs`、`tests/legacy-constants119.mjs`、`tests/community48.mjs`、`tests/preview92-browser.mjs`、`tests/v140-chara-stories-ui-browser.mjs`、`tests/v141-arcade-hud-stories-browser.mjs`，见 `docs/validation/v143/test-results.json`）。
- **部署与线上验收**：已使用 `wrangler deploy --keep-vars` 直接发布至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Cloudflare Worker Version ID `8b861014-40a5-498b-8ec0-b73f70ff2471`，回滚基线 `be102377-ee2d-43ce-b934-045f4f1b6742`，本版无 D1 数据库迁移），双域名 `/api/build`、`/healthz`、`/api/chart/constant-history` 与 1440px/390px 线上实测均已通过（见 `docs/validation/v143/online-check.json`）。
- **已知限制**：
  - `STAR PLUS (12500)` 余留 28 条、`AMAZON PLUS (13500)` 余留 23 条早期删曲/罕见难度在现有全部公开存档中仍无实测记录，严格保持 `null`（未知），不借用邻版定数冒充；`CRYSTAL PLUS (14500)` 至 `SUN PLUS (21500)` 已全部 100% 补齐。
  - `WORLD'S END` 谱面因无定数体系，在「谱面定数变迁」折线图中显式跳过展示。
  - 其余第三方 OAuth 授权与外部接口可用性说明维持不变。
