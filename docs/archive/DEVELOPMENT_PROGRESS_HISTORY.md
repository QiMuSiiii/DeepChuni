# 开发进度历史（v294 及以前）

逐版追加的开发进度记录，到 v294 为止冻结。之后的版本说明只写在 `CHANGELOG.md`，当前状态见仓库根目录的 `DEVELOPMENT_PROGRESS.md`。

# 开发进度 v294

2026-12-12。基于 v293。

无冲突合入合作方已推送的 v293（PR #47，`fff4b84`，API 金样本判定器 `npm run dx:api-golden`）并顺延版本号为 v294。完成「乐曲成绩」删除曲目右侧固定「最近游玩」标签与同曲同谱面重复游玩精准渲染、落雪 Recent 50 开发者接口回退读取、直连同步（服务端 HTML / 书签脚本 / 云代理 / 本机同步器）游玩记录解析，以及直连成绩写回落雪查分器（含设置开关、增量 `write_player` OAuth 授权与国服同好友码防串号校验）。详见 [v294 更新日志](update-logs/UPDATE_LOG_v294.md)。

- 验证：`node scripts/debt-check.mjs` 通过（`versionedFiles` 335、`cssImportant` 19141、`cssNotIdHack` 11169、`testExclusions` 34、`frontendOverrides` 59，零新增债务）；三端构建、`verify-release`（SHA-256 `8e35f2b93c33f010…`）、`dx:doctor`、`tests/api-golden.mjs`、126/126 单元测试及 `tests/recent-plays-lxns-writeback-browser.mjs`、`tests/scorecard-compact-browser.mjs` 全部通过。
- 未决：云端代理服务器（`proxy.deepchuni.xyz`）与本机同步器客户端需重新编译发布新版 Go 二进制，才能在手机微信直连时额外抓取 `playlog` 与 `playerData` HTML；未更新代理前，手机直连仍可通过服务端 JSON 接口正常将全部最佳成绩写回落雪。其余仓库治理项（#38/#40/#43/#46/#48）同前。
- 交付状态：双端同步部署（GitHub `main` + Cloudflare Workers `--keep-vars`）。无 D1 迁移。

# 开发进度 v293

2026-12-12。基于 v292。

新增 API 金样本判定器 `npm run dx:api-golden`（#40 第 3 项），后端路由拆分从此有判定器可用。详见 [v293 更新日志](update-logs/UPDATE_LOG_v293.md)。

- 验证：`node tests/api-golden.mjs`、`node tests/build-fingerprint.mjs` 通过；`node scripts/debt-check.mjs` 通过，各项指标与 v292 相同。
- 未决：#43、`main` Ruleset / CODEOWNERS、#38、#40 第 2 项（视觉与计算样式回归）。
- 交付状态：已合并 GitHub `main`（PR #47，合并提交 `fff4b84`），Auto Deploy Production 部署成功（run 48942941159）。无 D1 迁移。

# 开发进度 v292

2026-12-12。基于 v291。

无冲突基于已合入的合作方 v290（PR #44，`267a3b8`）与 v291（PR #45，`7bd9b32`）顺延为 v292。完成「乐曲成绩 / B50 / 最近游玩」（`#cards .scorecard`）街机横向甲板高密度紧凑卡片重构，完整保留炫彩流光分数/Rating 动效与官方 `S–SSS+`、`FC / AJ / AJC`、`FULL CHAIN` 原生比例贴图，并确保带 `FULL CHAIN` 时在全视口下保持单行对齐零跳高。详见 [v292 更新日志](update-logs/UPDATE_LOG_v292.md)。

- 验证：`node scripts/debt-check.mjs` 通过（`versionedFiles` 335、`cssImportant` 19141↓ 较 v291 再降 111、`cssNotIdHack` 11169↓ 再降 12、`testExclusions` 34、`frontendOverrides` 59）；`node scripts/build-fingerprint.mjs` 仅 `[worker:CSS]` 及派生 HTML 哈希变化，`[worker:APP]`、服务端与渲染包 100% 不变；三端构建、`verify-release`、`dx:doctor`、`dx:ui`（60/60 状态 0 错误 0 警告）通过；126/126 单元测试及新增 `tests/scorecard-compact-browser.mjs` 等全部浏览器回归套件通过。
- 未决：#43、`main` Ruleset / CODEOWNERS、#38、#40 第 2/3 项及 `legacy-constants119`、`v159-encyclopedia` 同前。
- 交付状态：双端同步部署（GitHub `main` + Cloudflare Workers `--keep-vars`）。无 D1 迁移。

# 开发进度 v291

2026-12-12。基于 v290。

CI `debt-ratchet` 改为运行时读取 PR 标签（#35），为开启 `main` Ruleset 扫清障碍。详见 [v291 更新日志](update-logs/UPDATE_LOG_v291.md)。

- 未决：#43（新增测试排除项能否用标签批准，需所有者决定）；`main` 的 Ruleset 与 CODEOWNERS 需所有者设置；#38；#40 第 2、3 项。
- 交付状态：已由所有者合并 GitHub `main`（PR #45，合并提交 `7bd9b32`）。

# 开发进度 v290

2026-12-12。基于 v289。

文档与门禁实现同步（#37），只改文档和注释，站点代码不变。详见 [v290 更新日志](update-logs/UPDATE_LOG_v290.md)。

- 未决：#43（新增测试排除项能否用标签批准，需所有者决定）；#35 需在开启 `main` Ruleset 前处理；#38；#40 第 2、3 项。
- 交付状态：已合并 GitHub `main`（`267a3b8`，PR #44），Auto Deploy Production 部署成功；双域名 v290。无 D1 迁移。

# 开发进度 v289

2026-12-12。基于 v288。

无冲突合入合作方 v288（PR #42，`acf631b`，门禁与版本脚本的 git 读取错误处理 #36 / #39）后顺延为 v289。完成计算器（`#calculatorPage`）全量紧凑化工作台重构、全暗色主题（`PARADISE LOST` / `STAR` / `ORIGIN` / `Clean Dark`）及移动端低动效模式下计算器可见性治理，以及顶栏【绑定数据源】（`#quickBindTopBtn226`）暗色低对比度修复。详见 [v289 更新日志](update-logs/UPDATE_LOG_v289.md)。

- 验证：`node scripts/debt-check.mjs` 通过（`versionedFiles` 335、`cssImportant` 19252↓ 较 v288 再降 87、`cssNotIdHack` 11181↓ 再降 32、`testExclusions` 34、`frontendOverrides` 59）；`node scripts/build-fingerprint.mjs` 逐段差异与本次改动一一对应；三端构建、`verify-release`、`dx:doctor`、`dx:ui`（60/60 状态 0 错误 0 警告）通过；126/126 单元测试与 `tests/calculator-contrast-browser.mjs` 等浏览器回归套件全部通过。
- 未决：#40 第 2 项（视觉与计算样式回归）、第 3 项（API 金样本）；#35、`legacy-constants119` 与 `v159-encyclopedia` 同前。
- 交付状态：双端同步部署（GitHub `main` + Cloudflare Workers `--keep-vars`）。无 D1 迁移。

# 开发进度 v288

2026-12-12。基于 v287。

GitHub `main` 为 v287（协作者 PR，OP 锁定与界面修复），v286（#41，构建产物指纹判定器）已部署。v288 修复门禁与版本脚本在 git 读取失败时静默降级的问题（#36、#39）。详见 [v288 更新日志](update-logs/UPDATE_LOG_v288.md)。

- 未决：#40 第 2 项（视觉与计算样式回归）、第 3 项（API 金样本）；#35 需在开启 `main` Ruleset 前处理；#37、#38 文档整理。
- 交付状态：已由所有者合并 GitHub `main`（PR #42，合并提交 `acf631b`），随 v289 由 Auto Deploy Production 部署；双域名 v289。无 D1 迁移。

# 开发进度 v287

2026-12-12。基于 v286。

合入合作方 v286（`3632a7d` 构建产物指纹判定器 `dx:fingerprint`）后顺延为 v287。完成全量玩家未解禁谱面重置为全解禁、勾选未解禁时玩家 OP 与理论 OP 重算联动（落雪 / 直连排行榜保持同步状态，无同步值数据源重算榜单）、手动切换低档位底板生效修复、侧边栏两处冗余区重构、OP 排行榜总 OP / OP% 一键分段切换器及滑动闪屏卡顿治理。详见 [v287 更新日志](update-logs/UPDATE_LOG_v287.md)。

- 验证：`node scripts/debt-check.mjs` 通过（`versionedFiles` 335、`cssImportant` 19339↓、`cssNotIdHack` 11213↓、`testExclusions` 34、`frontendOverrides` 59）；`npm run dx:fingerprint` 逐段差异与本次改动一一对应；三端构建、`verify-release`、`dx:doctor`、`dx:ui` 通过；新增语义化回归测试 `tests/unlock-board-ui-browser.mjs` 及全量 184/184 单元与浏览器测试通过。
- 未决：单元测试排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实数据。
- 交付状态：本地分支已就绪，待推送与生产部署确认。无 D1 迁移。

# 开发进度 v286

2026-12-12。基于 v285。

结构治理 #40 第 1 项：构建产物指纹判定器入库，只增工具不改站点代码。详见 [v286 更新日志](update-logs/UPDATE_LOG_v286.md)。

- 未决：#40 第 2 项（视觉与计算样式回归）、第 3 项（API 金样本）尚未开始；CSS 收敛与后端路由拆分仍以它们为前置。
- 交付状态：已合并 GitHub `main`（`3632a7d`，PR #41），Auto Deploy Production 部署成功；双域名 v286。无 D1 迁移。

# 开发进度 v285

2026-12-11。基于 v284。

结构治理第一步：工程规则文档与结构债务门禁入库，只增不改站点代码。详见 [v285 更新日志](update-logs/UPDATE_LOG_v285.md)。

- 验证：`node tests/debt-check.mjs` 12/12；`debt-check` 通过（五项与基线持平）；三端构建、`validate`、`verify-release`、`dx:doctor` 通过；`dx:test:unit`（`--jobs 3`）124/124。
- 未决：`main` 的 Ruleset、CODEOWNERS 与 `debt-baseline-raise` 标签需所有者设置；在此之前 `debt-ratchet` 只起提示作用。
- 交付状态：PR 待合并。

# 开发进度 v284

2026-12-11。基于 v283。

GitHub `main` 与 Cloudflare 双域名核对为 v283。v284 修复同分段数据对比的等级下拉菜单混入 WORLD'S END 等级。详见 [v284 更新日志](update-logs/UPDATE_LOG_v284.md)。

# 开发进度 v283

2026-12-11。基于 v282。

浏览器测试排查完成：22 个本地失败测试全部处理，其中 4 处为站点问题（历史版本 WE、OP 进度条双层流光、手机答案按钮折行、主页「下一步目标」消失）已修复。详见 [v283 更新日志](update-logs/UPDATE_LOG_v283.md)。

- 验证：完整 `dx-test` 181/181（footer135 合并 v281 后单独复跑通过）。
- 未决：单元测试排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实数据。
- 交付状态：已合并 GitHub `main`（`0082513`，PR #30），Auto Deploy Production #55 部署成功；双域名 v283。无 D1 迁移。

# 开发进度 v282

2026-12-11。基于 v281。

许愿箱和后台公告编辑器已接入统一的正文与附件预览。公告可显示更清晰的图像，新图缩略图在原有大小预算内提高分辨率。详见 [v282 更新日志](update-logs/UPDATE_LOG_v282.md)。

- 验证：`dx:test:unit` 123/123；`tests/social100-browser.mjs` 8 个流程、6 种视口通过；三端构建、`validate`、`verify-release`、`dx:doctor` 通过。
- 交付状态：已推送 GitHub `main`（`2c5eda9`），Auto Deploy Production #54 部署成功；双域名 v282。无 D1 迁移。

# 开发进度 v281

2026-12-11。基于 v280。

完成 OP 同步排序、各榜单同步底板、后台与线上统一快照及 OP 榜排序栏对齐。详见 [v281 更新日志](update-logs/UPDATE_LOG_v281.md)。

# 开发进度 v280

2026-12-11。基于 v279。

已核对 GitHub、Cloudflare 和本地 v279 基线。国际服切换至 SEGA 官方 MATE 在库快照，完成普通曲、ULTIMA、WORLD'S END 逐项比对。日服新增 MATE PLUS 空分类。无 D1 迁移。详见 [v280 更新日志](update-logs/UPDATE_LOG_v280.md)。

# 开发进度 v279

2026-12-11。基于合作方 v278（`09c5325`）。OP% 榜改为优先按落雪 / 直连同步的「显示超越之力」OP% 排名并显示，无同步值时回退站内计算 OP%；总 OP 榜、Rating 榜与底板规则不变。榜单缓存前缀升至 `lb:v12`。

- 验证：`dx:test:unit` 123/123；`tests/v279-op-pct-synced-browser.mjs`、`v267-synced-op.mjs`、`v276-op-ranking-browser.mjs`、`v277-mobile-scroll-browser.mjs`、`score67.mjs`、`leaderboard-refresh135.mjs`、v80/v81/v83/v84/v85 通过；三端构建、`validate`、`verify-release`、`dx:doctor`、leaderboard UI 24 状态巡检通过。
- 交付状态：已推送 GitHub `main`（`2e6b1b4`），Auto Deploy Production #51 部署成功；双域名 v279，OP% 榜首 99.86%（同步值），375×812 / 812×375 无横向溢出。无 D1 迁移。

# 开发进度 v278

2026-12-11。基于 v277。

过时测试排查（详见 CHANGELOG v278）：单元测试全部通过，不再需要失败基线；修复成绩修正被同步清除、窄屏登录标题溢出、全理论值演示 WE 三处问题；GAME_RULES 样本资格更正。

- 待办：排查本机 22 个失败的浏览器测试；核实 23 首日服删除曲的上线日期（`legacy-constants119`）；为曲 723「GO」补百科（`v159-encyclopedia`）；修复 SSR theme-color 后启用 `v181`；分块收敛 CSS 覆盖层；合并带版本后缀的 JS。

# 开发进度 v277

2026-12-11。基于已合并的 v276（`52c8384`）。修复移动端整页横向滑动，增加六种视口和嵌套滚动回归检查。详见 [v277 更新日志](update-logs/UPDATE_LOG_v277.md)。

# 开发进度 v276

2026-12-11。基于 GitHub `main` v275（`7d31043`）。完成 OP% 榜、站内谱面详情、按区服实时曲库筛选每日拟合、后台多字段成绩搜索和身份大头头像。无数据库迁移。详见 [v276 更新日志](update-logs/UPDATE_LOG_v276.md)。

# 开发进度 v275

2026-12-11。基于 v274（`7d4cac0`），分支 `chore/untrack-generated-v275`。构建生成文件不再纳入 Git，`.gitignore` 为唯一清单并由 CI 检查。详见 CHANGELOG v275。

- 待办：修复 SSR theme-color 替换后启用 `v181`；分块收敛 CSS 覆盖层；合并带版本后缀的 JS（先处理 13 个重复定义的函数）；`deploy/cloudflare/` 历史验收文件归档。

# 开发进度 v274

2026-12-11。基于 v273（`dcf6f4c`），分支 `claude/funny-curran-2319a9`。仓库历史遗留清理：排除测试复核（启用 30 / 删除 31 / 保留 32 并写明理由）、docs 根目录归档、删除旧打包脚本。详见 CHANGELOG v273 与 `docs/archive/update-logs/UPDATE_LOG_v273.md`。

- 待办：修复 SSR theme-color 替换（`src/server.js` 仍匹配 `#fbc900`，`src/page.html` 为 `#eef4ff`），修好后启用 `v181`；核查手机端 `/?room=CODE` 邀请深链（`v190` / `v192`）；其余保留排除项按 `tests/suite.json` 理由逐个处理；`src/` 文件名去版本后缀另开一轮。

# 开发进度 v273

2026-12-10。基于 v272（`219a2e0`），分支 `claude/great-poitras-d5a89f`。完成 v265 计划「批 3b 仓库版本管理」剩余三项：部署记录由工作流生成、测试报告移出 `docs/validation/`、迁移只手写 `drizzle/`。详见 CHANGELOG v273。

- 批 3b 已全部完成（版本单一来源、`version:bump`、测试自动发现、基线归档、部署记录、验收目录、迁移目录）。
- 待办：合并后第一次自动部署时核对 Summary 的部署记录与 artifact，确认 `workerVersionId` 能从 wrangler 输出读到；生产 D1 下次执行迁移前先 `npm run build:cloudflare` 生成迁移目录；国际服 MATE 曲目数据（上游未收录）。

# 开发进度 v272

2026-12-10。基于 v271（`ab6d5e4`），分支 `feat/home-net-op-v272`。主页「显示超越之力」、玩家 OP 不计解禁条件、直连主页底板采用 NET 底板。详见 CHANGELOG v272。

- 待办：银 / 金 / 虹 NET 底板在国服账号上核对；解禁规则以后再定；国际服 MATE 曲目数据（上游未收录）。

# 开发进度 v271

2026-12-10。基于 v270（`6fa9e1e`），分支 `fix/net-board-v271`。国服 NET 底板按资料框背景图识别，移除诊断样本。详见 CHANGELOG v271。

- 待办：银 / 金 / 虹 NET 底板在国服账号上核对；玩过但未解禁的谱面（如 OUTRAGE 连扉曲）如何计入待定；解禁规则以后再定；国际服 MATE 曲目数据（上游未收录）。

# 开发进度 v270

2026-12-10。基于 v269（`c8a23af`），分支 `fix/net-board-v270`。国服 NET 底板误判，暂不采用 NET 底板并记录匹配位置。详见 CHANGELOG v270。

- 待办：用户再次直连同步后按样本写准国服 NET 底板解析并移除诊断；玩过但未解禁的谱面（如 OUTRAGE 连扉曲）如何计入待定；解禁规则以后再定。

# 开发进度 v269

2026-12-10。基于 v268（`1ea4e56`），分支 `fix/proxy-home-html-v269`。直连云代理转发 NET 主页 HTML。详见 CHANGELOG v269。

- 待办：在腾讯云服务器部署新版代理；部署后直连同步，按诊断样本写准国服 NET 底板解析（随后移除诊断样本）；玩过但未解禁的谱面（如 OUTRAGE 连扉曲）如何计入待定。

# 开发进度 v268

2026-12-10。基于 v267（`00417db`），分支 `fix/cn-net-op-v268`。修复国服 NET 主页超越之力解析与未知底板。详见 CHANGELOG v268。

- 待办：部署后用真实直连同步核对 NET 同步值；玩过但未解禁的谱面（如 OUTRAGE 连扉曲）如何计入待定；解禁规则以后再定。

# 开发进度 v267

2026-12-10。基于 v266（`1f4dab9`），分支 `feat/synced-op-v267`。同步底板 / OP 与站内计算值并存，排行榜按计算 OP 排序、显示同步值。详见 CHANGELOG v267。

- 待办：部署后全量重算（补写落雪同步值并按 v266 口径更新计算值）；直连玩家重新同步后才有同步 OP；解禁规则以后再定；国际服 MATE 曲目数据（上游未收录）。

# 开发进度 v266

2026-12-10。基于 v265（`9c6781a`），分支 `feat/ultima-unlock-v266`。暂不区分解禁，所有国服谱面计入统计；解禁规则改为 `CONDITIONAL_UNLOCK_ENABLED` 开关保留。详见 CHANGELOG v266。

- 待办：部署后对全部数据源重算（v265 重算停在第 725 个）；解禁规则以后再定；国际服 MATE 曲目数据（上游未收录）。

# 开发进度 v265

2026-12-10。基于 v264（`7925fa4`），分支 `feat/stats-ssot-v265`。完成统计复核计划的批 1–3c 与版本管理整理，详细内容见 CHANGELOG v265 与 `docs/archive/update-logs/UPDATE_LOG_v265.md`。

- 已完成：规则单一来源、FULL CHAIN 三档、Open API 与排行榜口径修复、曲库定时发布与到点重算、版本管理与测试自动发现、`docs/GAME_RULES.md`、`docs/CATALOG_UPDATE.md`。
- 测试：单元测试 73 / 101，失败项与 v264 基线相同；新增 v265-stats-ssot。浏览器测试在本机缺少 msedge，未运行。
- 待办：国际服 MATE 曲目数据（上游未收录）；生产 D1 全量重算（需确认）；合并后在 main 打 `v265` tag；`DEPLOYMENT_STATUS.json` 在部署后更新。

# 开发进度 v264

2026-12-10。基于 `v259`（`f3b78ed`）开发、合并前变基到合作方 `v263`（`fc57b9f`），完成「待打清单」P0+P1 升级并经 PR 合并至 `main` 自动部署（无 D1 迁移）：P0 修复 FC/AJ 点灯判定、净 OP 去重汇总、批量上限 30、未完成 100/总计 200 上限、备注展示编辑、已完成战果回放与升级目标、清理已完成与删除撤销、曲库兜底；P1 新增收起式添加栏、清单搜索/难度筛选/7 种排序、置顶与标签、批量管理（`POST /api/todos/bulk`）、已达标一键核销、荐曲抽屉 5 场景、1 币 3 曲、看谱直达与工具栏（沙盒联动、打卡图、文本、JSON）。追加：子弹窗叠放与逐级返回（含工具箱 25 个入口与谱面查看来源）、清单内 Esc 逐层收起、难度多选按钮、320px / 手机横屏 / 首页长曲名适配修复，并把菜单层级与多比例适配写入 `AGENTS.md` 设计规范。验证：`tests/v264-todo-queue-upgrade.mjs`、`tests/v105_features.mjs`、`tests/v264-todo-dialog-stack-browser.mjs` 通过，本地 dx:dev 桌面与 375px 实机预览 0 溢出。未完成：QQ 机器人待打指令与独立宽屏 Studio（P2）。详见 `docs/archive/update-logs/UPDATE_LOG_v264.md`。

# 开发进度 v263

2026-12-10。修复「删除曲只减分母未减分子」并发布 Cloudflare Workers（`75b24cc8-67fc-419e-97ee-048917365f29`，无 D1 迁移，三端 SHA-256 `bff3abf68cf9aea7a3f1c0706adfd6354e3b114ef60c8312bfbe896c19ea98c8`）：`テトリス`（2823，紫谱 14.2）删除后分母减少 86.0，但删除前同步的 700 个数据源分子仍含该曲 OP；新增管理员接口 `POST /api/admin/console/op/repair` 按批重算 920 个数据源的 `cnOp/cnOpMax/cnOpPct/cnRating/earnedBoard`，删除曲同时从分子分母移除，并重建排行榜。Rayix 117,329.63→117,243.63（OP% 99.86%）、Koroyo 116,969.68→116,883.96（OP% 99.56%，虹底）、nyto21 115,981.27→115,895.77（OP% 98.72%，金底）、AOI 115,053.27 不变（金底）。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs`，`tests/v180-...`、`tests/v258-...` 与 `verify-release.mjs` 通过。详见 [v263 更新日志](update-logs/UPDATE_LOG_v263.md) 与 [v263 交接](handovers/HANDOVER_v263.md)。

# 开发进度 v262

2026-12-10。定位并修复「全站底板被错误撤销」并发布 Cloudflare Workers（`8b079e69-0edc-4d0e-8685-53edba97bf1f`，无 D1 迁移，三端 SHA-256 `393eddab0710ce99419ab24033014abd5695b5da8a37a2862126b818742d147e`）：根因是 `ensureCnStandardCatalog107()` 未把 `maxOp` 写入谱面行，导致 `cnOpMax=0`、`cnOpPct=null`、所有实测底板被判 `none`。修复后 CN 理论总 OP 恢复；`earnedBoard` 仅在 `maxOp>0` 且数据完整时写入；`lxns` 上游 `rating_possession` 不再被覆盖；partial 数据不能证明也不能撤销底板；前端校验键升级为 `chuni-board-verify262:`。清理 11 个错误 `earnedBoard=none` 并重建排行榜，2759983778 恢复金底、Koroyo 恢复虹底。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs`，`tests/v180-...`、`tests/v258-...` 与 `verify-release.mjs` 通过。详见 [v262 更新日志](update-logs/UPDATE_LOG_v262.md) 与 [v262 交接](handovers/HANDOVER_v262.md)。

# 开发进度 v261

2026-12-10。修复「底板可选但保存后被改回无底板」与「直连/落雪底板不一致」并发布 Cloudflare Workers（`2141caf6-3493-49ac-a531-1c22d160e65c`，无 D1 迁移，三端 SHA-256 `830e888c73e87dfb778b47599b2c02dc6c090a3d8e45b568bb76f95b16f43785`）：新增 `computeUserEarnedBoard259()` 合并账号全部数据源成绩做底板校验，`verify-board` 与 `preferences` PATCH 共用同一结果；前端登录校验后采用服务端认证底板并重绘，节流键升级为 `chuni-board-verify261:`；直连抓取不完整时不再单独撤销底板，两源显示一致。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs`，`tests/v180-...`、`tests/v258-...` 与 `verify-release.mjs` 通过。详见 [v261 更新日志](update-logs/UPDATE_LOG_v261.md) 与 [v261 交接](handovers/HANDOVER_v261.md)。

# 开发进度 v260

2026-12-10。基于 `v259` 修复两个保存类缺陷并发布 Cloudflare Workers（`57533def-8dd1-4ee7-aab3-246637de8fed`，无 D1 迁移，三端 SHA-256 `67d04ba07bfb2e630ac42bb941eb197e6617ebbcea71419651c260475b7f258c`）：(1) `POST /api/sources/:id/preferences` 底板校验改为「缺失沿用、超高钳制、非法名才报错」，局部保存保留未提供的头像 / 自定义头像 / 称号并跳过未变称号的归属复检，修复切换 `Tribute of AMAZON` 等称号时误报「该底板尚未解锁」；(2) `validateOPExclusions` 曲库白名单并入运行时国服曲库（含 Ver.CN1.40 新曲与 ULT）并按曲库纪元失效缓存，修复手动勾选 `2870` 等新曲报「不在已收录曲库」；未知曲目仍拒绝；(3) 前端曲库纪元变更时同步清空底板校验缓存。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs`，`tests/v180-...`、`tests/v258-...` 与 `verify-release.mjs` 全部通过。详见 [v260 更新日志](update-logs/UPDATE_LOG_v260.md) 与 [v260 交接](handovers/HANDOVER_v260.md)。

# 开发进度 v259

2026-12-09。基于 `v258`（`850edad`）完成 2 项修复并完成 Cloudflare Workers（`769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`）发布（无 D1 迁移，三端 SHA-256 `21fdcc57d4267bac30267887df433bcd20dfc1c6d2edc5c535c690787228b235`）：(1) 国服 Ver.CN1.40 全部内容锁定至 `2026-12-10 07:00 +08:00`：15 首新曲与 10 张新增 ULTIMA（含 `luna blu` 76:4）全部 `defaultLocked`，不进入 OP/Rating 与底板判定；到点自动解禁 5 首通常解禁曲与全部 ULT，10 首地图/连扉曲维持游戏内解禁；曲库缓存纪元带 `@locked`，整点自动失效重建；(2) 底板改为按真实紫/黑谱评级校验：新增 `POST /api/sources/:id/verify-board` 每次上线重算并落库 `earnedBoard`，排行榜以 `earnedBoard` 为上限，旧高底板偏好向下钳制，落雪/水鱼/直连统一校正滞后 `rating_possession`；排行榜快照已清空并即时重建。新增 `tests/v259-cn1210-lock-and-board-verify.mjs`，更新 `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`。详见 [v259 更新日志](update-logs/UPDATE_LOG_v259.md) 与 [v259 交接](handovers/HANDOVER_v259.md)。

# 开发进度 v258

2026-12-09。基于 `v257`（`f948242`）完成 5 项内容与功能升级并完成 Cloudflare Workers（`ee073489-e620-4ee5-9641-13edd9c2e159`）+ R2（`rev=a54b69a385a0cb25`）+ GitHub 双线发布（无 D1 迁移）：(1) 国服 Ver.CN1.40（2026-12-10）立刻上线（+15 普通曲 / +3 WE / +10 ULT / 移除 `2823 テトリス` 入删曲，5 首直玩与 10 首默认未解禁 `>950,000` 自动解禁）；(2) 全曲库上线时间 100% 补齐（全 22 代 `history-snapshots` 补填 `11,137` 条 + `deleted-songs-jp` `282` 条，0 缺失日期）；(3) 替换全部 63 张 `608×74` 官方 HDD 版本称号贴图并在日服版本进度及 QQ 机器人开放 `X-VERSE-X`；(4) 放宽群体样本规则纳入全部 JSON 及非手动/非 CSV 数据源（仅拦截手动、CSV 与重复账号）并回填生产 11 个存量 JSON 源；(5) 去除「制作名片」50 配件数量限制（前后端同步解除，云端容量提至 `512 KB`）。新增 `tests/v258-cn140-dates-trophies-samples-card.mjs`。详见 [v258 更新日志](update-logs/UPDATE_LOG_v258.md)。

# 开发进度 v257

2026-12-09。基于 `v256`（`16e161d`）全面升级「出勤宾果」模块并完成多比例设备实机验收（无 D1 迁移）：(1) `src/tierlist-bingo151.js` 新增推鸟/推鸟加/推 AJ/推理论值/推 OP 值（4 种子侧重 + 同曲最高 OP 净增算法）/推 Rating/补寸攻坚共 12 种模式、多维难度/定数/游玩状态/乐曲种类/版本筛选与排除、持久化排除曲目黑名单、单格锁定防刷、格子详情操作栏（含一键拉黑/加待打/看谱/详情）、6 套本地盘位存取、JSON 导入与高清 PNG 海报升级；(2) `src/arcade-hud151.css` 实现桌面三区域 Studio 布局与窄屏/手机单栏可折叠抽屉，通过 7 组视口比例（`1440×900` / `1280×620` / `844×390` / `768×1024` / `550×900` / `390×844` / `320×568`）防碰撞零溢出与全主题对比度回归测试（`tests/bingo-studio-browser.mjs`）。详见 [v257 更新日志](update-logs/UPDATE_LOG_v257.md)。

# 开发进度 v256

2026-12-09。基于 `v255`（`2b7da8a`）生产 `traceId` 实测数据完成第二轮定向收尾优化（无 D1 迁移，继续暂缓合并 PR #4）：(1) `src/qqbot132.js` 修复 `direct` 直连及 `direct`/`lxns`/`fish` 合并国服源在个人图片缓存命中时仍触发 `detectedJp189` 回退读取完整 `s.payload` 的问题，并对非国服未标注 `json`/`csv` 源记忆化 `detectedJp189`；(2) 评估全量 `4,318` 张高清谱面约 `2.24 GiB` 与香港 `16 GiB` 空闲磁盘后，将 `AssetSyncer` 磁盘 LRU 上限升至 `1,536 MiB`、不可变素材 TTL 延至 `30` 天（兼顾命中率与零预同步带宽占用）；(3) 配套 `nonebot_plugin_deepchuni` `0.5.0` 已推送私有仓库 `b07f12f`（`v0.5.0`，`keepalive_expiry=60s`）并部署至香港生产。详见 [v256 更新日志](update-logs/UPDATE_LOG_v256.md)。

# 开发进度 v255

2026-12-09。基于 `v254`（`9ffdb3d`）在香港 2C4G 生产机建立覆盖全部 13 类图片指令的真实基线后，完成跨仓库（DeepChuni `v255` + `nonebot_plugin_deepchuni` `0.5.0`）全链路单图延迟系统性优化与统一 `traceId` 观测：(1) 落地 `X-DeepChuni-Trace-Id` 全链路单调时钟分段计时；(2) 新增纯内存 `MemoryArtifactStore` + `artifact-ref` + 仅限直连回环 `/v1/artifacts/:id` + `ctx.waitUntil` 错峰 R2 异步回填，配合 NoneBot `0.5.0` 回环直取与纯内存不可变 URL LRU 缓存，消除香港 ↔ Cloudflare/R2 成品图双程发夹传输与重复 Pillow 解码；(3) 个人指令 `metaOnly` + `qq232LoadSourceMeta` 根治缓存命中读取数 MB `sources.payload`，渲染请求体经 `qq255CompactScores` + `gzip` 压缩，跳过 `song-chart` 无用查询；(4) 修复 `AssetSyncer` $O(N^2)$ 淘汰风暴，新增 `LocalAssetServer` 64 MiB RAM LRU / 并发合并 / `immutable` 缓存头 / `chartle` 共享谱面缓存 / 启动预热，修复 `ChromiumRenderPool` 回收后未预热冷启问题并跳过冗余 `__dcRenderSyncAssets`，并行化 `song-chart`/`song` 素材加载并记忆化 `chartle-crops151`；(5) 香港容器经 1.0/1.5/2.0 核实测升级为 `--cpus 2.0 --cpu-shares 256`。暂缓合并 PR #4，无 D1 迁移，详见 [v255 更新日志](update-logs/UPDATE_LOG_v255.md)。

# 开发进度 v254

2026-12-09。基于 `v253`（`73e55df`）生产实测遥测发现并根除 Playwright 隐式注入 `--disable-dev-shm-usage` 导致 `/tmp` 在 4 次渲染内由 `25 MiB` 暴涨至 `80/128 MiB` 且 `/dev/shm` 持续 `0/256 MiB` 的真正底层根因：在 `services/render-node/browser-pool.mjs` 传入 `ignoreDefaultArgs: ['--disable-dev-shm-usage']` 并基于 `spawnargs` 暴露 `devShmActive`、收紧 `/dev/shm` 与 `/tmp` 回收余量（分别预留 `80 MiB` / `40 MiB`），在 `tests/render-crash-recovery.mjs` 与 `deploy-prod.yml` 中增加 8 连发重型无缓存长图压测与 `devShmActive=true` / `tmpUsedMb < 64` 硬门禁。不提高任何宿主机容器限额，对 NapCat/NoneBot 零影响，暂缓合并 PR #4。无 D1 迁移，详见 [v254 更新日志](update-logs/UPDATE_LOG_v254.md)。

# 开发进度 v253

2026-12-09。基于 `v252`（`bfc0c3c`）完成香港常驻 Chromium 生产渲染稳定性故障的根因排查、修复、测试与发布验收（暂缓合并 PR #4 Phase 4）：(1) 定位首次 `Target crashed` 根因为 `browser-pool.mjs` 硬编码 `--disable-dev-shm-usage` 致 256 MiB `/dev/shm` 完全闲置且未禁磁盘缓存，将全部共享内存与 HTTP 缓存挤入 128 MiB `/tmp` tmpfs 引发 `SIGBUS`（无 cgroup OOM），以及部分临时画布未释放与 `song-chart` 缺像素上限；同时定位持续 HTTP 500 放大器为 `page.isClosed()` 在 `Target crashed` 后仍返回 `false`、缺失 `page.on('crash')` 监听及异常恢复正则遗漏 `Target crashed` 导致永久复用崩溃页；(2) 重构 `services/render-node/browser-pool.mjs` 与 `server.mjs`：动态启用 256 MiB `/dev/shm`、关闭 `/tmp` 冗余缓存与 crashpad 转储、接入全套崩溃/退出/stderr 脱敏诊断日志与 `/readyz` 遥测、落地完整浏览器重启 + 带 `SIGKILL` 兜底 + 预算内透明单次重试 + 空闲主动自愈 + 非致命异常存活探针；(3) 修复 `src/qqbot-render150.js`、`src/render-runtime-shim.js`、`src/share-export.js`、`src/profile-card-art.js` 中多处未释放临时画布与目录缓存上限；(4) 升级 `/api/qq-bot/diag` 支持 `nocache=1` 真渲染验收并强化 `deploy-prod.yml` 生产短/长图连发冒烟，新增 `tests/render-crash-recovery.mjs` 并接入 CI。无 D1 迁移，详见 [v253 更新日志](update-logs/UPDATE_LOG_v253.md)。

# 开发进度 v252

2026-12-09。基于 `v251`（`dd5dcda`）完成香港常驻 Chromium 独立渲染迁移 Phase 1–3 与 5 项 Worker 请求链路性能优化：(1) 落地 `src/render-registry.js` 唯一注册中心、精简渲染壳与自动 `renderRevision` 计算、`services/render-node/` 常驻 Chromium 渲染服务与 12 Mbps 5 层 `chromium-headless-shell` Dockerfile；(2) 在香港 2C/4GB 实机完成 `CHROMIUM_SANDBOX=1` 非 root 全加固实测（13/13 图片类型、12/12 主题、8/8 像素级 MAE=0、整包压缩 `397.84 MiB` / 模板增量 `232.8 KB`、自动切换 `5.1s` 与失败回滚 `8.99s`，NapCat/NoneBot 0 影响）并完成宿主机目录/隔离网络/`cloudflared`/`updater.py`/systemd 模板初始化；(3) 上线 `src/render-client.js` 与 Scheme A 零 R2 密钥白名单代理、全自动 CI/CD 编排及 5 项独立 Worker 性能优化（按需初始化、D1 去重、LXNS 别名异步解耦、近 3 代历史定数索引、公共图 Edge Cache 与 `usr-` 个人图隐私隔离）。全部 10 项测试与 `verify-release`/`dx:doctor` 全绿，无 D1 迁移。详见 `docs/RENDERER_OPERATIONS.md` 与 [v252 更新日志](update-logs/UPDATE_LOG_v252.md)。

# 开发进度 v251

2026-12-09。基于 `v250`（`74ac151`）根治 Cloudflare 区域默认 `max-age=14400`（4 小时）浏览器 HTTP 磁盘缓存在发版后污染新版 IndexedDB 外部统计缓存的问题：`src/community.js` 为 `/api/community/chunisupport` 请求附加 `&v=<appRevision>-<YYYY-MM-DD>`（发版即时失效 + 每日北京时间 00:00 自动接新 Workflow 数据）、为 `/api/community/chunirec` 附加 `?v=<appRevision>`，同步更新 `src/features105.js` 缓存键匹配与 `tests/v250-external-mate-search.mjs` 断言。完成三端构建、双域名线上与真机视口实测验收（生产 Worker `5935d1de-3f21-4daf-a95a-481fbec86095`，回滚 v250 `af3296d3-bccf-4b6a-a17c-81465d47f21e`，三端 SHA-256 `91f6a16f49870520b68988dd59583f6c393ea6d7740bb88dcf9123b0ad77fa3f`，无 D1 迁移）。详见 `docs/validation/v251/online-check.json` 与 [v251 更新日志](update-logs/UPDATE_LOG_v251.md)。

# 开发进度 v250

2026-12-09。基于 `v249`（`7fe2080`）定位并彻底修复「统计数据 → 外部数据」搜不出 CHUNITHM MATE 曲目（含切日服曲库也搜不出）的 3 层根因：(1) 同步 `src/chunisupport-map.json` 至 `1,711` 首 / `6,958` 谱补齐 9 首 11 月下旬新增 MATE 曲；(2) `src/server.js` `embeddedChunisupportSnapshot108()` 合并 `CHUNISUPPORT_EXTRA221`（ChuniSupport 覆盖 `512 → 793` 张谱面，`82/82` 全部 MATE 曲全覆盖），`chunisupportBand107()` 缓存并附带 `25000` 日服曲库元信息与防陈旧 ETag，同步扩展 `src/chunisupport-refresh130.js` 每日刷新上限至 10 批；(3) `src/community.js` 支持兜底服务端元信息、为 `searchMatch` 补齐 `id` 字段恢复国服曲库下 MATE 别名/拼音搜索，并支持国服曲库下点击 MATE 谱面按需拉取日服曲库直开详情弹窗。通过 `tests/v250-external-mate-search.mjs`、`tests/chunisupport107.mjs`、`tests/chunisupport-refresh130.mjs`、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/v228-loadmore-and-openapi.mjs`、`tests/v221-fitted-refresh.mjs` 与双域名线上验收（生产 Worker `af3296d3-bccf-4b6a-a17c-81465d47f21e`，回滚 v249 `d1a137ae-47d6-4cc8-bd1c-b4b80b1d2ce5`，三端 SHA-256 `3d43b70920fb0fce14ba7ecfaabd825ffd4fbad3e728984370383c064f2ef814`，无 D1 迁移）。详见 `docs/validation/v250/online-check.json` 与 [v250 更新日志](update-logs/UPDATE_LOG_v250.md)。

# 开发进度 v249

2026-12-09。基于 `v248`（`24a653e`）修复 `src/penguin-dressup244.js` 中「保存装扮」及 `src/features.js` 中「同步企鹅装扮」复选框误以 3 参数调用前台 2 参数 `api(path, options)` 导致发出 `GET` 而非 `PUT`、无法保存且被旧云端配置覆写的缺陷，补齐登录态刷新持久化端到端回归测试并完成双线部署（生产 Worker `d1a137ae-47d6-4cc8-bd1c-b4b80b1d2ce5`，回滚 v248 `503903d4-ad66-4a52-ad5b-ba0348a2e0f1`，三端 SHA-256 `874c1436cf2001c48f5f6e0f4e04b927a9dbdd70b5dd523edd0d26645166f0d6`，无 D1 迁移）。详见 `docs/validation/v249/online-check.json` 与 [v249 更新日志](update-logs/UPDATE_LOG_v249.md)。

# 开发进度 v248

2026-12-08。基于 `v247`（`c9a2307`）将 `src/qqbot149.js` 中 Cloudflare Browser Run 保活时长 `QQ199_BROWSER_KEEP_ALIVE_MS` 由 `300_000`（5 分钟）调整为 `10_000`（10 秒）、复用窗口 `QQ199_BROWSER_REUSE_WINDOW_MS` 调整为 `9_000`（9 秒），并增加 `puppeteer.launch` 参数回退保护，减少无头浏览器空闲计费时长。已部署上线 Cloudflare 生产（Worker `503903d4-ad66-4a52-ad5b-ba0348a2e0f1`，回滚 v247 `7b400ca5-12a6-449c-a664-b7d5a23b721d`，三端 SHA-256 `d3b5ede1b4b3b463b6e8653b75ecdea74025fad0c67fa77a70eaed3ef34d9df8`，无 D1 迁移）并同步推送 GitHub `main`。详见 `docs/validation/v248/online-check.json` 与 [v248 更新日志](update-logs/UPDATE_LOG_v248.md)。

# 开发进度 v247

2026-12-08。基于 `v246`（`1132c2c`）彻底解决线上直连企鹅装扮未同步的 3 处叠加根因并完成三线更新（生产 Worker `7b400ca5-12a6-449c-a664-b7d5a23b721d`，回滚 v246 `797305cd-2248-404d-a53e-d2b9df7fbc51`，腾讯云代理 `129.204.76.64` 已编译重启，三端 SHA-256 `d1e0d22ff96e45a29dea748e4b980569efefa4ee1c771667b74b396d0a21cc1f`，无 D1 迁移）：(1) 新增异步 `ensurePenguinWardrobeLookup245(env, request)` 修复 Cloudflare 拆包后企鹅字典为空的问题（支持 R2 缓存 / `env.ASSETS.fetch('/_bundled/<assetKey>')` / R2 直读 / `b64` 四级加载）；(2) 修复云代理与 `collector.js` 企鹅页抓取路由（支持 `avatarCustomise` 且仅在 `Parts > 0` 时跳出兜底）并补齐国服 6 部位中文标题（`面孔`/`背部饰物`/`前面饰物`）与顺序兜底。新增直接测试 Cloudflare 拆包产物 `deploy/cloudflare/app.mjs` 的 `tests/v247-cf-split-penguin-sync.mjs`。详见 `docs/validation/v247/online-check.json` 与 [v247 更新日志](update-logs/UPDATE_LOG_v247.md)。

# 开发进度 v246

2026-12-08。基于 `v245`（`cfb7905`）完成 3 项关键修复并完成 Cloudflare 生产 + 腾讯云代理服务器 + GitHub 三线同步更新（生产 Worker `797305cd-2248-404d-a53e-d2b9df7fbc51`，回滚 v245 `9b2b0bde-cfe6-4c1f-a037-1cf9d14243b6`，三端 SHA-256 `87592fae4037fdc60a321955b3a05c39837d49ead0b1a88608d8c10ceb753538`，无 D1 迁移）：(1) 为全量 `823` 件官方企鹅装扮生成 8×8 Box-Average 预乘 RGBA 视觉指纹（同步 R2 `rev=5fa5a2450c585d84`），云代理与 `collector.js` 并发提取 `.avatar_group` 7 层图层指纹实现中日英文跨语言 100% 精准识别，并已现场编译重启 `129.204.76.64` 云代理服务；(2) 移除 `src/interface85.css` 隐藏的 `.avatar-library-card { content-visibility: auto }`，锁定 `svh` 恒定高度、100% 实色不透明弹窗与独立 GPU 滚动层，根除手机滑屏闪屏与卡顿；(3) 角色库卡片获取文字改为「获取方式」按钮，点击在弹窗内展示小卡片，关闭或按 ESC 精确停留在原滚动位置绝不退回主页。详见 `docs/validation/v246/online-check.json` 与 [v246 更新日志](update-logs/UPDATE_LOG_v246.md)。

# 开发进度 v245

2026-12-08。基于 `v244`（`8668599`）完成 4 项体验与同步升级并双线部署上线（生产 Worker `9b2b0bde-cfe6-4c1f-a037-1cf9d14243b6`，回滚 v244 `5553afbe-878a-4617-ab1a-bd991eb4fe05`，三端 SHA-256 `635b0798d68e69e2346610b59c1e9b3465dcfc7c06cf026692320062f9fc94ad`，无 D1 迁移）：(1) 彻底根治打开角色库闪屏与卡成 PPT（按需加载篇章选项消灭 352.5 ms 同步布局尖峰、锁定稳定弹窗高度+独立滚动区+DOM 骨架复用、单例 `Intl.Collator` 与空搜索免 `NFKC`、行内暂停背景动画不触碰 `body/html` 类名，4× CPU 降频冷开 `151–182 ms` / 热重开 `34.3 ms`）；(2) 修复企鹅默认服装 `1100001`（围巾）与头饰 `1200001`（兜帽）未渲染问题，并将企鹅换装「肤色」改名为「鞋套」（同步 R2 `rev=5c0e04484c8405b9`）；(3) 在「收藏品进度 → 我的角色」顶栏下方新增左右双栏「我的角色 / 我的企鹅」，落地专属「我的企鹅」展示舞台与 7 部位点击直达换装卡；(4) 直连全链路（服务端、前端 HTML 直导/书签脚本、本机同步器 `collector.js` 与手机云代理 `deepchuni-cloud-proxy`）支持读取 CHUNITHM-NET 企鹅装扮并新增默认开启的「同步企鹅装扮」选项（零 D1 迁移）。通过 `tests/v245-avatar-perf-penguin-sync.mjs`、`tests/v244-avatars-trophies-penguin.mjs`、4 项核心回归测试与双域名线上验收。详见 `docs/validation/v245/online-check.json` 与 [v245 更新日志](update-logs/UPDATE_LOG_v245.md)。

# 开发进度 v244

2026-12-08。基于 GitHub `main` `v243`（`23bdc35`）完成 MATE 全量角色/称号导入及 2026-10-08 至 12-08 新增内容补全（角色库 `3,304` 名、基础称号 `8,239` 条、称号图鉴 `2,309` 条）、全角色 100% 补齐中文获取条件与方式、R2 全量三规格 WebP 上传（`11,494` 对象 0 失败）并零停机清理旧角色（删 `5,379` 留 `20` 大肥鹅与包外角色）、彻底根治角色库翻页与滚动卡顿（`512×512` 半身图 + 去网格同步 Canvas 像素扫描 + 预建索引缓存 + 单事件委托，翻页均耗 `89.3 ms`），并在工具箱上线与 CHUNITHM-NET 完全一致的 7 部位 823 件「企鹅换装」工坊（云端/本地保存 + 接入「我的角色」与主页看板/头像，零 D1 迁移）。生产 Worker `5553afbe-878a-4617-ab1a-bd991eb4fe05`，三端 SHA-256 `6071945960c4bd5309d96d293aef7cb2df0d19368f54322dcc42db232e59280a`。通过 `tests/v244-avatars-trophies-penguin.mjs`（含 Playwright 1440px/390px 截图目检）、5 项核心回归测试与双域名线上验收。详见 `docs/validation/v244/online-check.json` 与 [v244 更新日志](update-logs/UPDATE_LOG_v244.md)。

# 开发进度 v243

2026-12-08。基于 GitHub `main` `v242`（`d297efc`）完成管理后台「QQ 机器人」页 NapCat 运行监控模块与合作方轻量状态上报端点 `POST /api/partner/v1/status`（零 D1 迁移）：支持按 Bot ID 区分的当前登录状态、48 个半小时共享时间轴指令调用柱状图与在线状态色块联动详情条、跨实例 CAS 并发与乱序/超前时间戳保护、跨槽静默与部分异常精确聚合、启用前无数据区分及过期遥测物理清理，兼容旧版合作方插件。通过 `tests/v243-partner-monitor.mjs`（API、边界聚合与 Playwright 1440px/390px 交互验收）、`tests/v220-partner-napcat.mjs`、`tests/qqbot132.mjs`、`tests/v221-qq-sync.mjs` 与三端构建校验。尚未合并与部署（等待插件侧接入验证及发布授权）。详见 [v243 更新日志](update-logs/UPDATE_LOG_v243.md)。

# 开发进度 v242

2026-12-08。完成导出限定「神秘」主题全面重绘并双线部署上线（生产 Worker `3861c7e7-3525-4e2e-b16b-6c2cf16ec26d`，回滚 v241 `2d67516f-8dfb-47fd-82d6-df31d7e1ad3e`，三端 SHA-256 `b323f2efe001eb25a11e518bddeef39f38ce026d94530b98b1a817d22f8de6bd`，无 D1 迁移）：高饱和红蓝金撞色与去多余文字标注、龙虎张大嘴完整露脸且细长明显红蓝吐息对波、四枚眼瞳发射不对波贯通全图的细长红蓝镭射眼激光、新增 CC0 高清四圣兽图集（青龙/白虎/朱雀/玄武，`/theme/art-mystery-fourbeasts`）在下方成绩卡片中随机出现且不遮挡分数文字，并为神秘 B50 分数/Rating 增加清晰轮廓描边，QQ 帮助图前缀升级至 `qqbot-help/v242/`。通过 `tests/v232-speed-and-mystery.mjs`（连续红蓝对波 `180/177` 列与多图实图目检）、`tests/v241-lxns-clean-skin.mjs`、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/v236-custom-card-export.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs` 与 `scripts/verify-release.mjs` 全绿，双域名线上验收通过。详见 `docs/validation/v242/online-check.json` 与 [v242 更新日志](update-logs/UPDATE_LOG_v242.md)。

# 开发进度 v241

2026-12-08。基于 GitHub `main` `v240`（`be0c49e`）完整融合公共页脚改进，并将极简清爽皮肤重构为落雪（Mantine AppShell）风格：彻底去除顶部/侧栏角色卡片与移动端空框、上线桌面固定 `256px` 左侧快速定位菜单栏（8 主页 + 6 高频工具 + 底部功能/色彩切换）与移动端 `☰` 滑出抽屉、单行 `54–56px` 顶栏（含一键明暗图标按钮）、当前页动态标题及合并筛选条，清除深色模式下乐曲成绩/分类控制台残留霓虹边（生产 Worker `2d67516f-8dfb-47fd-82d6-df31d7e1ad3e`，三端 SHA-256 `17af46342b8d393594835345af4a9c70a9465d35fb3cc0ed7a18e6ffc07d9e9e`，无 D1 迁移）。通过 `tests/v241-lxns-clean-skin.mjs`（1440/390/320px 截图及抽屉/还原验收）、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/v238-ux-compact-growth-annual.mjs`、`tests/v237-topbar-direct-card.mjs`、`tests/v227-perf-community-stories.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose` 全绿，双域名线上验收通过。详见 `docs/validation/v241/online-check.json` 与 [v241 更新日志](update-logs/UPDATE_LOG_v241.md)。

# 开发进度 v240

2026-12-08。基于 GitHub main 的 v239 完成公共页脚优化。52 组 Chrome 布局、v239 极简皮肤与统计卡片回归、四项核心单测和三端构建校验均通过。尚未部署。详见 [v240 更新日志](update-logs/UPDATE_LOG_v240.md)。

# 开发进度 v239

2026-12-08。完成「极简清爽皮肤」开关排版修复、落雪（Mantine）风格极简皮肤重绘、站内外统计卡片样式统一（补齐外部数据 FC/AJ 数量与达成率、ChuniSupport S+ 完整 3×3、混合/rec 无 S+ 3 行对称排布及修复 ChuniSupport S 级截断），并落地 `docs/research/OP_POSSESSION_BENCHMARKS_AND_RECOMMENDATION.md` 调研考察报告（生产 Worker `cbe31520-4544-493c-8369-003ba9e5f3fd`，回滚 v238 `c8e7bb74-4c90-492f-9138-97c78cd49069`，三端 SHA-256 `cb067f6e813585ae3b5ff0750d62c5d39d89f20997c07048942b62c120a44ea5`，无 D1 迁移）。通过 `tests/v239-clean-skin-and-stats-cards.mjs`（含 1440px/390px 视觉截图验收）、`tests/v238-ux-compact-growth-annual.mjs`、`tests/v237-topbar-direct-card.mjs`、`tests/v227-perf-community-stories.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose` 全绿。详见 `docs/validation/v239/online-check.json`。

# 开发进度 v238

2026-12-08。完成首屏骨架屏防闪烁、编辑资料/角色库/待打清单/通知中心/成长记录/管理员卡全面紧凑无卡顿重构、解除数据源保留历史同步记录、年报补全多源同步与每日/无尽小游戏记录、默认筛选重置与工具箱「自定义分表」改造，并修复 Windows/Ubuntu 构建哈希偏差及 GitHub Actions 冒烟重试（生产 Worker `362265ff-9610-4686-8c28-597953f3ee58`，回滚 v237 `57f083f4-dc45-4b2b-9e93-840d5c6fcef7`，三端 SHA-256 `1b54f20f738d045be296deb5bab32add206b055e71868ebf154484e4aaaca748`，无 D1 迁移）。通过 `tests/v238-ux-compact-growth-annual.mjs`、`tests/v237-topbar-direct-card.mjs`、`tests/v236-custom-card-export.mjs`、`tests/v235-platinum-board.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose` 全绿。详见 `docs/validation/v238/online-check.json`。

# 开发进度 v237

2026-12-08。完成顶栏操作按钮右对齐、直连源一键打开微信直连链接引导与名片工坊单屏紧凑排版优化并部署上线（生产 Worker `57f083f4-dc45-4b2b-9e93-840d5c6fcef7`，回滚 v236 `a95b2d1e-c047-4051-8905-8ebcf73e4355`，三端 SHA-256 `661f23458cf0dd2663e23f969180e7c245227f79e5c27c5e0c4b74f8617b37b0`，无 D1 迁移）：(1) 修正 `.workspace-heading` 移动端选择器优先级，「绑定数据源 + 同步成绩」贴右对称排布；(2) 当前为直连源时点击「同步成绩」自动打开绑定弹窗并高亮聚焦「生成微信链接」；(3) 重排「制作名片」工坊，390px 移动端总高降至 `709px`（单屏无需翻页）、桌面端 `721px`、全主题零省略号、`320/390/1440px` 零溢出。新增 `tests/v237-topbar-direct-card.mjs`，全套单元与浏览器回归全绿。详见 `docs/validation/v237/online-check.json`。

# 开发进度 v236

2026-12-08。重构「制作名片」工坊并实现定制名片跨网页导出与 QQ 机器人按需套用（生产 Worker `a95b2d1e-c047-4051-8905-8ebcf73e4355`，回滚 v235 `77727628-55ed-4337-a277-139091f92a57`，三端 SHA-256 `e00c8d807558594ba50a32fd143c45c20e2bfff96bd8dd353b8679c40792a51d`，无 D1 迁移）：默认画布升级为与成绩导图顶部卡片 1:1 一致的 `1600 × 360` 横幅（支持切换 `1280 × 720` 16:9 海报），新增图层「前景/底纹」叠放、12 套官方主题原画与沿用底板模式；新增零迁移云端持久化接口 `/api/account/profile-card` 与 5 类导图勾选套用（分表/B50、分数列表、我的 OP、版本称号进度、出勤战报），接入网页导出弹窗快捷开关及 QQ 机器人渲染与缓存指纹失效。通过 `tests/v236-custom-card-export.mjs`、`tests/v235-platinum-board.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose` 全绿。详见 `docs/validation/v236/online-check.json`。

# 开发进度 v235

2026-12-07。修复导出图片白金底与白银过于接近的问题：`SHARE_BOARD_STYLES108.platina` 恢复官方白金香槟配色（象牙白顶 + 淡香槟渐变 + `#d4b970` 边框），移除 Canvas 白金分支的冰蓝月光叠层并改为暖香槟珍珠高光；网页导出与 QQ 导图共用同一套样式。Canvas 实测白金平均色 `[253,244,217]`、白银 `[205,236,251]`，色差 59.7。新增 `tests/v235-platinum-board.mjs`，无 D1 迁移。详见 `docs/validation/v235/online-check.json`。

# 开发进度 v234

2026-12-07。v233 双域名验证发现静态拆包清空了 QQ 专用出图页引用的 HTML 字符串。统一主页与出图页的文档加载逻辑，为 QQ 出图页加上构建版本，并在发布校验中验证 Cloudflare 产物能加载应用和出图脚本。

# 开发进度 v233

2026-12-07。根据对 v232 样张的反馈，换成朝左咆哮的侧身虎，把龙虎嘴部调到同一条对射线上，并加入多层光束、分叉电弧和中央双色爆点。神秘主题共用新版图集、红蓝光束和紧凑画布。QQ 神秘指令图更新缓存键。详见 [交接文档](handovers/HANDOVER_v233.md)。

# 开发进度 v232

2026-12-07。接续本地 v232 神秘导出主题与 QQ 出图提速，完成龙虎透明图层、长距离红蓝对波、金色浮雕卡和紧凑标题及页脚。实测 OP 总览由 1440 × 1816 缩到 1440 × 1478，与相同数据的 X-VERSE-X 导出等高。验证 QQ 图板、导出主题隔离、桌面／移动端预览与 v231 功能回归。发布记录见 [v232 交接](handovers/HANDOVER_v232.md)。

# 开发进度 v231

2026-12-07。完成 v231 全部 8 项需求开发、Playwright 双视口（`1440×900` / `390×844`）与 QQ 帮助长图 Canvas 截图验收并部署 Cloudflare 生产环境（生产 Worker `a21636f1-a416-4d7b-91ce-16a5996dc6f9`，回滚 v230 `c3c7d5fb-d0ed-4405-85cb-4e65765b7f4e`，三端 SHA-256 `c70a6d35826a95921ffc485fdbe683b403c4f9bd2bcc5f5b32a32eac5c9c4d96`，无 D1 迁移）：(1) 根治称号查询与乐曲情报「加载更多」乱跳与滑屏乱闪（移除 `content-visibility: auto` 与不准高度预估、恢复容器 `overflow-anchor: auto`、锁定 44px 称号图槽、同步首张可见卡锚点补偿）；(2) 修复待打清单难度行上下间距与编辑自定义分数控件三高不一问题（统一 32px），新增按单曲 Rating（17.00/16.50/16.00/15.25/自定义）二分精确反推最低分数功能；(3) 全站用户文案「原生直连」改名为「直连」，新增严格 CSP 独立手册 `/docs/direct-sync`（外链 `/docs/direct-sync.js`，UA 自动匹配平台配置、方式对比表与避坑指南）及直连卡片顶栏入口；(4) QQ 机器人新增 `cg` 谱面特征反查（物量/种类/难度等级/BPM/定数组合 + 翻页）与 `传分 / update / 撤销传分`（本地 `_scoreOverrides` 零污染榜单、防降分、即时算 RT/B50 变化、自动核销待打清单、更高同步自动清理，更新帮助长图 `qqbot-help/v231/`）；(5) 零 D1 迁移落地年度玩家成长与活跃轨迹采集账本（`/api/annual/beacon`、`/api/annual/summary`、`/api/v1/me/annual`）。通过 `tests/v231-all-features.mjs`、`tests/qqbot132.mjs`、`tests/v229-direct-leaderboard.mjs`、`tests/v228-loadmore-and-openapi.mjs`、`tests/v230-apidocs-layout.mjs`、`tests/v226-ui-admin-direct-cloud.mjs`、`dx-doctor.mjs --dry-compose` 与 `verify-release.mjs` 全绿。详见 `docs/validation/v231/online-check.json` 与 `docs/validation/v231/test-results.json`。

# 开发进度 v230

2026-12-07。完成开放 API 文档（`/api-docs`）及主站两处文档入口（页脚 `.footer-actions`、账号中心 `#openApiCard228`）的双端排版与乱换行修复并部署上线（生产 Worker `c3c7d5fb-d0ed-4405-85cb-4e65765b7f4e`，回滚 v229 `eef2ca1f-c2f5-4e9d-9b47-b768f8d076e4`，三端 SHA-256 `bbb18e35cd1a9ad20e0ac5d45b1af040df5ea0f3b80d9ec6e8a2ca396ae1a29f`，无 D1 迁移）：(1) `/api-docs` 移除 `word-break: break-all`，桌面端路径/权限/目录全单行零横向滚动，窄屏容器 via `@container` 自动转为结构化卡片（0 溢出），压缩移动顶栏至 51px 无省略号、目录改为横向胶囊条并优化 `Base URL` / `Rate Limit` 排版；(2) 移动端页脚 5 个入口改为居中 3+2 平衡两行（消除「使用说明」裁切）；(3) 账号中心 `#openApiCard228` 修复标题折行、`API 文档 ↗` 拉伸、复选框悬空及底部双按钮堆叠，适配暗色主题。通过 `tests/v230-apidocs-layout.mjs`、`tests/v229-direct-leaderboard.mjs`、`tests/v228-loadmore-and-openapi.mjs`、`verify-release.mjs` 与 `dx-doctor.mjs --dry-compose` 全绿。详见 `docs/validation/v230/online-check.json`。

# 开发进度 v229

2026-12-07。修复原生直连（`provider='direct'`）用户无法进入站内 OP / Rating / 角色榜的问题：将 `direct` 纳入 `LEADERBOARD_VERIFIED_PROVIDERS`，复用 CHUNITHM-NET 好友码身份识别、跨源去重、榜单隐私与样本口径；直连用户现可参与 OP / Rating / 角色榜、单曲榜及站内群体样本统计，线上 6 个活跃直连源已验证入榜（OP/Rating 848→854、角色 838→844）。新增 `tests/v229-direct-leaderboard.mjs`（直连用户三榜与样本统计均命中），无 D1 迁移。详见 `docs/validation/v229/online-check.json`。

# 开发进度 v228

2026-12-07。完成 v228 两项收尾需求并部署上线（无 D1 迁移，通过 `tests/v228-loadmore-and-openapi.mjs`、`tests/v227-perf-community-stories.mjs`、`tests/v226-source-ux.mjs`、`tests/v226-ui-admin-direct-cloud.mjs`、`tests/v225-direct-collector.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs` 全绿，桌面 1440×900 / 手机 390×844 双视口验收）：(1) 称号查询与乐曲情报「加载更多」改为增量追加 + 原位更新按钮，滚动容器 `overflow-anchor: none` 锁定视口并恢复弹窗/页面滚动位置，连续加载两次位移 0px；(2) 新增 `/api/v1/*` Open API（17 个公开资源端点 + OpenAPI 3.1 规范 + 严格 CSP 的 `/api-docs` 交互文档），个人接口使用可轮换/吊销的 `dc_api_` HMAC 密钥与 Scope 权限（profile/scores/collections/growth/todos 读取 + 可选 todos:write），公开 60 次/分、个人 120 次/分限流，零 D1 迁移复用 `qq_bot_contexts149`，拟合定数接口输出全量 2,651 条两位小数 site/ext/hyb 与 src 来源掩码，账号中心新增密钥管理卡与 `docs/OPEN_API.md`。详见 `docs/validation/v228/online-check.json`。

# 开发进度 v227

2026-12-07。完成 v227 页面性能防闪烁全面优化、站内统计数据 R2 预聚合分桶加速及全 405 篇角色剧情结构修复（无 D1 迁移，通过 `tests/v227-perf-community-stories.mjs`、`tests/v226-source-ux.mjs`、`tests/v225-direct-collector.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs` 全绿，多视口 1440×900 / 390×844 截图验收零视觉降级）：(1) 彻底根治页面闪烁与滚动掉帧（移除吸顶导航 `backdrop-filter` 与 XVX 全屏背景 `filter`、释放全屏/光刃常驻 `will-change`、主线程 `prism-flow68`/`trophyPrismFlow108` 全转 GPU 合成器、去列表 Rank 徽章 `drop-shadow`、新增 `body.is-scrolling227` 与 `.offscreen85` 原地 `animation-play-state: paused` 防归零跳闪、忽略移动端地址栏纯高度 `resize`、恢复折叠以下长列表 `content-visibility: auto`），`X-VERSE-X` 移动端滚动 P95 从 `24.1–84.8ms` 降至 `6.2–8.1ms`，桌面端 0 掉帧；(2) `/api/community` 升级为 R2 半步精确边界预聚合分桶（`statistics/community/buckets-v227-*.json.gz`）+ Worker L1 内存毫秒级合并 + 整点 Cron & 15 分钟非阻塞 `waitUntil` 刷新，任意 0.1 步长区间 0 D1 扫描且与实时 SQL 100% 数值一致；(3) 修复 `拉尔瓦` 第 5 章粘连的 EPISODE 6/7/8（拆为 8 章并更新索引），并全库排查顺带修复知云云雀损坏 `<ruby>` 标题、拔示巴异体文末空「后日谈」及明坂芹菜/月铃白奈标题导语粘连。详见 `docs/validation/v227/online-check.json`。

# 开发进度 v226

2026-12-06。完成 v226 全部 8 项需求开发、腾讯云广州轻量服务器（`129.204.76.64` / `proxy.deepchuni.xyz:8080`）方案 B 零证书微信云代理独立部署、全套自动化与 Playwright 桌面/移动截图验收（`tests/v226-ui-admin-direct-cloud.mjs`、`tests/v225-direct-collector.mjs`、`tests/v224-direct-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs` 与 `verify-release.mjs` 全绿，无 D1 迁移）：(1) 落地手机免证书微信云端代理方案 B（`tools/deepchuni-cloud-proxy/` Go 服务常驻腾讯云 systemd + Cloudflare DNS `proxy.deepchuni.xyz` + 后端 10 分钟一次性票据 `/api/direct-sync/cloud-ticket` & `/api/direct-sync/cloud-redeem` + 前端移动端直连主卡与 Clash/小火箭规则一键复制）；(2) 修复方案 A 个人主页读取（`/_deepchuni_home` 首包透传、`reborn_count`、`_01.png`、`.player_name_in`、行内 `style` 称号底色）与 Windows HSTS 证书拦截（RSA-2048 CA + SAN 90 天叶证书签发 + SHA-1 指纹核验 + 防代理回环）；(3) 修复 ULT 称号字体（移除 `font-synthesis: none`）、严格按 CHUNITHM 官方 `honor_bg_platina.png`（奶白象牙顶 + 极浅淡香槟底）与 `honor_bg_gold.png`（亮金黄顶 + 浓郁深琥珀橘金底）还原白金/金称号 6 端视觉并拉大区分度、修复 `15.25–15.99`（`.rating-platinum`）无色黑字缺陷并适配明暗主题及 Forced Colors；(4) 升级「佩戴称号」为「颜色 → 分类 → IME 安全搜索 + 视觉列表」装备器；(5) 后台新增「原生直连」标记/筛选/计数/分段，并修复群体样本未入池把同账号/好友码去重误报为「无 ≥950,000 分有效定数谱面」的问题；(6) 补齐 `/api/direct-sync/clash.yaml` 与 `shadowrocket.conf` 订阅链接、Clash `CONNECT :80` 隧道与图片称号佩戴交叉识别，并重构账号中心紧凑数据源卡（「查看」改「选择」、单卡压至 172px）、资料卡点击直切源卡片与首页一行快捷切源/绑定入口。详见 `docs/validation/v226/online-check.json`。

# 开发进度 v225

2026-12-06。接手修复 v224 原生直连扒分：将服务端盲抓改为微信内同源逐页采集（`tools/deepchuni-sync/collector.js`），修正 POST `send*` 后 GET 难度页、`collection/trophy/` 称号列表、`_t` CSRF、图片分数与 0 分有效成绩；代理增加 identity 解压与 CSP 移除，确保注入执行；服务端新增页面完整性、空同步拒绝、角色等级未知标记、收藏品合并与同步摘要。真实微信页面只读检查确认 1,820 条成绩、688 角色、1,065 称号、79 名牌版、18 地图头像，异常 0。`tests/v225-direct-collector.mjs` 与 `tests/v224-direct-sync.mjs` 通过，三端构建与 `verify-release` 待发布记录。另修复 ULTIMA 称号字体：普通 ULTIMA 不再误套用 ALL JUSTICE ULTIMA 的深红白字牌，改回官方香槟白中心 + 纯黑日本语粗体；ALL JUSTICE ULTIMA 保留深红白字专用牌。无 D1 迁移。

# 开发进度 v224

2026-12-06。完成 v224 方案 A（DeepChuni 原生直连扒分系统 + 全角色真实等级 + 全量称号拥有对比与任意装备）全栈开发、端到端测试（`tests/v224-direct-sync.mjs` + `tests/v223-r2-cg-ui-admin.mjs` + `verify-release.mjs`）及 Cloudflare + GitHub 双线部署（生产 Worker `7b40098c-258b-492c-ab0b-3ee93a799fc7`，回滚 `30a4fced-c326-46be-8964-d1b0065a1704`，三端 SHA-256 `4201225dc4c89856005f57df269a004c200851459f25c6c5640225faa086d255`，无 D1 迁移）：(1) 后端 `src/direct-sync224.js` 新增可轮换 HMAC 同步密钥及 CHUNITHM-NET 全页面 HTML 解析器，支持直推全 6 难度成绩、全部角色真实等级与全部已拥有称号入库；(2) 新增开源 Go 本机 MITM 同步器 `tools/deepchuni-sync/`（PC 微信稳过腾讯云 EdgeOne，自动抓取成绩/好友码/全角色真实等级/全称号）及 GitHub Actions 跨平台自动编译流程 `.github/workflows/build-direct-sync.yml`；(3) 前端绑定弹窗新增直连卡片（密钥生成、HTML 多文件直传、日/国际服书签脚本），主页切换角色实时显示该角色真实 RANK，称号图鉴升级为「全部 / ✓ 已拥有 / 未拥有」三态对比与一键装备，个人主页支持装备任意已拥有称号。详见 `docs/validation/v224/online-check.json`。

# 开发进度 v223

2026-12-06。完成 v223 全量 6 项需求开发、CHUNITHM 双层氛围详情卡与紧凑并排筛选精修、Playwright 多视口截图验收与 Cloudflare + GitHub 双线部署（生产 Worker `30a4fced-c326-46be-8964-d1b0065a1704`，回滚 `10a0263b-e9fb-4129-9087-fba8c9a500a5`，三端 SHA-256 `8234e816420618255d893acd2a0ba9b2938cddba5331c1ee31c88193fe9699fb`，无 D1 迁移）：(1) 乐曲曲库、日服扩展、历史定数、删曲、谱面索引、情报、称号、别名等 16 份数据集迁移至 R2 `catalog-data/*`（`rev=aeb628d8dd4017a9`），Worker 运行时自动按清单哈希增量热更新并提供后台一键热刷新，更新 R2 即可同步全站曲库与情报，无需修改 D1；(2) QQ 机器人 `cg / 查歌 / 查谱 / cf` 支持搜索日服/国服删除曲（标注 `[已删除曲]`），新增自然语言指令 `xxxx是什么歌`（群聊免 `@` 与 `@` 均生效）；(3) 谱面筛选升级为 4 组多开折叠卡 + 粘性对齐顶栏 + 「游玩状态 / 3 态删除曲（不含·含删曲·仅删曲）」与「单谱 OP 达成率 / OP 倒挂」各自并排成单行；乐曲详情弹窗升级为 100% 不透明 CHUNITHM 双层氛围（曲绘柔焦舞台头图 + 极淡主题官图底纹 + 顶边棱镜光带 + 主题联动 4-Tab + 官方难度色切换条 + 4 列街机评级徽章卡，移除无意义进度条）；谱面定数变迁整合为全 22 代单一连续横向轨；(4) 后台实时流量补齐 `静态资源 / 曲绘` 图例与开关、中文路由说明，修复 QQ 长图渲染与耗时长期为 0 的缺陷，零迁移按小时持久化各群调用次数/频次、指令分布、绑定用户明细及 Browser Rendering / R2 命中与耗时统计。通过 `v223-r2-cg-ui-admin`、`v147-filter-drawer-browser`、`v222-filters-growth-admin-aliases`、`v143-constant-history`、`qqbot132`、`v220-partner-napcat`、`v221-qq-sync` 与 `verify-release`。详见 `docs/validation/v223/online-check.json`。

# 开发进度 v222

2026-12-06。完成 v222 全量功能开发、验证与 Cloudflare + GitHub 双线部署（生产 Worker `10a0263b-e9fb-4129-9087-fba8c9a500a5`，三端 SHA-256 `9fbb87d179807227f0df08c3042a8df54ffbd5930386a1f70bae5ad8e0393f96`，无 D1 迁移）：(1) 乐曲成绩新增落雪同款 `FULL COMBO`（无/FC/AJ/AJC）与 `FULL CHAIN`（无/铂/金）双行筛选及智能翻页（每页条数切换/全部显示/输入页码自动跳转/长列表 `content-visibility: auto`）；(2) 合并工具箱「成长记录与战报」，成长曲线支持真实时间轴比例缩放与平移，每次历史同步均可独立生成 11 套游戏主题 1080px 高清战报海报；(3) 后台新增「实时流量」「QQ 机器人」「Cloudflare 监控」三大运维面板及「别名审计（乐曲 + 曲师/谱师/马甲）」实时 CRUD 管理；(4) 支持多管理员（`EXTRA_ADMIN_USERS`）、账号中心管理员快捷入口、公告 4 模发布名义（大肥鹅/管理员原名/Avatar 仓库/自定义上传头像）、后台导航重排（第 2 栏用户管理、实时房间右移）及 QQ 合作方机器人 API 密钥创建与管理（自动展示现有环境变量密钥并支持查/复/改/停/轮换/删，AES-GCM 加密存储）。

# v221 修订 · QQ 拟合定数表补齐 WORLD'S END，支持 MAS+ULT+WE 混合

2026-12-06。修复 QQ 机器人 `拟合ds` 对 WORLD'S END 的处理：此前 WE（difficulty 5）在无头渲染层被 0–4 难度过滤，`拟合ds we` 只返回用法，`拟合ds 15 we` 会静默退化为 MAS+ULT。现新增独立 WE 拟合定数表（国服 52 张 / 日服 71 张），支持 `拟合ds we`、`拟合ds we 15`、`拟合ds we 15.0-15.2`、`拟合ds we 站内/站外/混合`；并允许 `mas+ult+we` 混合查询，将 WE 行按拟合定数 0.1 分桶合并进现有定数表。实测 `拟合ds 15.0-16.0 mas+ult+we 日服` 共 240 张：MAS 173 / ULT 28 / WE 39，WE 39 张完整显示曲绘、WE 属性（如 狂☆5）与拟合定数值。同步清理 R2 旧图：`qqbot-constants/fitted-v221/` 1 个、`qqbot/` 12 个，避免命中旧表。已部署 `0a15bda3-4848-425f-861e-63dd174bd1d3`，三端 SHA-256 `89d64407c0dfdac9b3a4c9e4207f1e196758498ac98d6ace25a1e9ff4c0e78bd`，无 D1 迁移。回归 `tests/v209-qq-fitted-and-drift.mjs` + `tests/v221-*` 2/2。详见 `docs/validation/v221/qq-we-fitted-check.json`。

# 开发进度 v221 · 拟合定数每日无状态重算

2026-12-06。完成 v221 拟合定数引擎重构并部署生产 Worker `442b9924-03d1-4e38-b1c2-32c978641ebf`（回滚 `6b5eff15-3062-4a93-add8-7d80e398c520`，本地三端 SHA-256 `7aec4bd04868dacd0d7e8443d8e4173df04843a85db7af0f1c4660c889ef7233`，无 D1 迁移）：删除曲/历史 WE 线下冻结 374 条（286 + 88），`src/fitted-model221.js` 纯 JS 1:1 v188 分层 IRT，每日 `0 17 * * *` UTC（UTC+8 01:00）无状态重算 2,277 张在库谱，输出 2,651 条全三元组 + `src`；每日 SQL 53,428 行 / 4.45 MB，单次 heapUsed 55.1 MB；删除曲 `n>=10` 的 hyb 官方 MAE 0.107（旧 0.232）。R2 `latest`/`prev` 先备份后发布，熔断断言全量校验，chunirec 快照 3,383 行 / 160,376 B 已上传 `statistics/chunirec/snapshot.json.gz`；新增 `/api/fitted-constants`（max-age=600），前端异步拉取、Worker 请求入口统一消费 R2 最新表；QQ 拟合定数整图缓存前缀升至 `qqbot-constants/fitted-v221/`，避免命中旧图；4 处消费端按 `src` 区分来源，`src=5` 不误判 extOnly。通过 8 组拟合验收 + 4 组定向测试、`dx:doctor --dry-compose` 与线上冒烟。详见 `docs/validation/v221/fitted-online-check.json`、`audit/fitted-constants-v221/03-validation/PHASE2_PREDEPLOY_FIX_REPORT.md`。

# 开发进度 v221

2026-12-05。QQ 机器人新增 `同步 / 同步成绩 / 刷新 / sync` 指令：默认刷新当前数据源，`同步 2` 指定编号，`同步 全部` 刷新全部；复用 `syncSource79` 的 OAuth 续期、并发锁、快照、单曲榜、样本、待打清单与自动解禁，回复 Rating / OP / 新增 / 更新条数。文件导入提示重新导入；群聊免 `@` 与帮助图升级到 `qqbot-help/v221a/`。每日 04:00（UTC+8）清理 `qqbot/` 下超过 24 小时的动态图。未改动拟合定数每日重算与 `src/fitted-constants188.json`，拟合表仍为 v208 2,651 条；无 D1 迁移。修复群聊免 `@` 发「切源 水鱼 / 数据源 / 合并源 1+2」无响应：`qq195AllowBareGroup` 原先只放行「切换数据源 / 选择数据源 / 合并数据源 / 多源合并」，现补齐「切源 / 选源 / 换源 / 合并源 / 合源 / 多源」与「数据源」。通过 `tests/v221-qq-sync.mjs`、`tests/qqbot132.mjs`、`tests/v204-visual-theme-export-fixes.mjs` 与 `verify-release.mjs`。[v221 更新日志](update-logs/UPDATE_LOG_v221.md) · [v221 交接](handovers/HANDOVER_v221.md)

# 开发进度 v220

2026-12-05。新增 NapCat / NoneBot 合作方机器人网关 `POST /api/partner/v1/event`：复用官方 QQ 机器人的全部命令解析、绑定、猜歌/群榜/群设置与 Canvas 长图渲染，返回文字/图片 URL；`PARTNER_BOTS` Secret 按 botId 鉴权，支持群白名单、限流与消息去重，不存聊天正文。通过 `tests/v220-partner-napcat.mjs`（鉴权、帮助长图、去重、群 @、8 位码绑定、绑定后 b50 图片、fb 1j200 回复、群设置）与 `verify-release.mjs`。无 D1 迁移。[v220 更新日志](update-logs/UPDATE_LOG_v220.md) · [v220 交接](handovers/HANDOVER_v220.md) · [合作方 API](../PARTNER_NAPCAT_API.md)

# 开发进度 v219

2026-12-05。将「今日出勤战报」MVP 改为最近一次同步记录中**单曲 Rating 最高**的谱面（同 Rating 按定数、分数降序），列表 ★ 与 1080px 长图 Spotlight 同步；实时 diff 与云端最新快照两条路径一致。通过 `tests/v219-attendance-mvp-latest-sync.mjs`（含最高 Rating MVP 断言）与 `verify-release.mjs`。无 D1 迁移。[v219 更新日志](update-logs/UPDATE_LOG_v219.md) · [v219 交接](handovers/HANDOVER_v219.md)

# 开发进度 v218

2026-12-05。完成两项修复：(1) 「今日出勤战报」改为只统计本站「最近一次同步记录」的全部新增/变更谱面，新增 `GET /api/sources/:id/growth?kind=latest` 返回最新快照完整 `changes` 与上一快照摘要；战报不再使用旧的页面缓存 diff 或当前高光前 6 首兜底，列表、KPI 与 1080px 长图口径一致（首次基线不计新增）。(2) 修复工具箱「称号查询」「乐曲情报」各出现两次：统一使用 `trophyGuide158` / `songIntel158` 懒加载入口，百科全书分片只做缺失兜底，不再以 `trophy-guide` / `song-intel` 重复注册。通过 `tests/v218-attendance-latest-sync.mjs`（服务端 `kind=latest` 契约 + 8 谱面严格过滤 + 1080px 长图 + 工具箱 DOM 去重）与 `v143-constant-history`、`qqbot132` 及 `verify-release.mjs`。三端 SHA-256 见部署记录。无 D1 迁移。[v218 更新日志](update-logs/UPDATE_LOG_v218.md) · [v218 交接](handovers/HANDOVER_v218.md)

# 开发进度 v217

2026-12-04。已合入用户确认的定数档案署名及搜索筛选样式。浏览器回归覆盖 48 个控件，三端哈希一致，正式站与预览域均核验为 v217。Worker `4afa7fec-947c-4d0f-9886-d97de9d817f3` 承接 100% 流量。无 D1 迁移。[v217 更新日志](update-logs/UPDATE_LOG_v217.md) · [v217 交接](handovers/HANDOVER_v217.md)

# 开发进度 v216

2026-12-04。(1) 参考 `unknnownnn003/chuni-const` 完成 CHUNITHM 全 22 代历史定数融合（新增 `ORI / ORI+ / AIR / AIR+ / STAR / AMZ / CRYS / PARA` 8 代，补齐 `STAR+`/`AMZ+` 全部 51 条未知定数、`#723 GO`、`LUMINOUS` 485 谱、`VERSE` 393 谱、`XVX` 末期 14 谱，全 22 代 81,364 谱且 `10000–24500` 全部 0 未知），全站下拉升级 `<optgroup>` 分组并同步 QQ 机器人；(2) 重构「谱面定数变迁」为「变迁里程碑条 + 三态分段切换器（新框 10 代 / 旧框 12 代 / 全 22 代免滚动紧凑矩阵）」，彻底告别 22 列冗长横条并适配 11 套主题与简洁暗色；(3) 将 `avatar-fullbody` 全部 2,523 张 `1080×1080` HDD 官方全身立绘转码为 269.3 MB 透明 WebP 持久化上传至 R2 `public-assets/avatars-full-v216/`（与 `avatars-head-v2/` 官方大头隔离），实现全站 **3,195 / 3,195（100%）** 角色高清全身立绘覆盖。通过 `v216`（含多视口多主题 Playwright 截图复检）及 `v143 / v182 / v210 / data71 / history / legacy-constants119 / qqbot132` 与 `verify-release.mjs`，三端 SHA-256 `e4d149271028eebd7ed0688ebff33c029f711d6aee9796786c2a5b0d0935dd82`（无 D1 迁移），已部署生产 Worker `01945a86-e52d-4600-8810-7e426af45e3f`。[v216 更新日志](update-logs/UPDATE_LOG_v216.md) · [v216 交接](handovers/HANDOVER_v216.md)

# 开发进度 v215

2026-12-04。(1) 去除 OP 进度图「定数范围」默认填入的 `14.5 / 15.2` 保持空白；(2) 重构「上榜设置」弹窗为一体化 3 段分段器 + 紧凑匿名形象条（总高 ~490px → `339px`，明暗全主题适配）；(3) 移除桌面端侧栏 Avatar 背后的倾斜椭圆圈，替换为 CHUNITHM 街机棱镜角标 + 柔和斜光 + 亚克力立牌底部微光底座线。通过 Playwright 实测与 `verify-release.mjs`，三端 SHA-256 `a39e67a3768fa5904f7053909c4e408266cfb4b8c110603a2ba6e7a890a79f21`（无 D1 迁移），已部署生产 Worker `397d3782-d51c-422c-ab90-9162bb48bf23`。[v215 更新日志](update-logs/UPDATE_LOG_v215.md) · [v215 交接](handovers/HANDOVER_v215.md)

# 开发进度 v214

2026-12-04。重构「导出 OP 进度长图」弹窗控件：以顶部外露 7 维一键切换栏（`总览 / 按等级 / 按定数 / 按种类 / 按版本 / 单等级 / 定数范围`，桌面单行 7 列、手机 4×2 规整矩形且 `定数范围` 占 2 格）替代原「报表类型」下拉框，精简难度/口径短文案实现 0 省略号，并将定数范围/指定等级合入底栏左侧（桌面控件压至 `144px`）。通过 `v213` 回归测试与 `verify-release.mjs`，三端 SHA-256 `ac584bc6f8f3dbfaf0eb381db019b24166d4c832ed82f9909ad2d9e738018339`（无 D1 迁移），已部署生产 Worker `652aa919-8fd6-4554-beeb-9fba25c167a4`。[v214 更新日志](update-logs/UPDATE_LOG_v214.md) · [v214 交接](handovers/HANDOVER_v214.md)

# 开发进度 v213

2026-12-04。(1) 为网页端「导出 OP 进度长图」新增「指定定数范围 OP」模式（支持自定义小数区间如 `14.5–15.2`，严格按 `playerOPContributionRows101` 统计并按 0.1 拆分）及桌面 3 列 / 移动 2 列超紧凑零冗余换行排版；(2) 为网页端「分数列表导出」底栏零增行加入 `[☑ 仅计入 OP]`，支持导出任意定数范围内仅计入 OP 的逐谱 OP 列表长图（含范围 OP 达成率、每段 OP% 与单谱 OP 胶囊）；(3) QQ 机器人同步新增 `op 14.5-15.2`（免 `@`）与 `fs 14.5-15.2 op`。通过 `v213`/`v209` 回归测试与 `verify-release.mjs`，三端 SHA-256 `9e8fe80505d751bff14bac7007736de6a434635f308ea016e0afef761af132d0`（无 D1 迁移），已部署生产 Worker `6ba23bfe-4335-466a-a1bb-892be9766dec`。[v213 更新日志](update-logs/UPDATE_LOG_v213.md) · [v213 交接](handovers/HANDOVER_v213.md)

# 开发进度 v212

2026-12-04。全量排查公开 CHUNITHM Wiki（`chunithmstory.miraheze.org`、`gamerch.com`、`wikiwiki.jp`、`fandom`），通过 `scripts/enrich-wiki-fullbody212.mjs` 从 `chunithmstory.miraheze.org` 精准匹配并实装 **52 个**高清 `1080×1080` / `2160×2160` 觉醒/变身角色全身立绘（全站全身立绘 `660 → 712`），在 `src/avatar-server.js` 中增加 `static.wikitide.net` 白名单、规范 `User-Agent` 与独立 R2 命名空间 `public-assets/avatars-wiki-v212/`（与 `avatars-head-v2/` 官方大头完全隔离）并完成线上 R2 预热。通过 `v210/v212` 回归测试与 `verify-release.mjs`，三端 SHA-256 `5737b9bd3d8bec1f0229ebc15406ea871f7875cd5ef138e9f78749e6f86dbb96`（无 D1 迁移），已部署生产 Worker `9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`。[v212 更新日志](update-logs/UPDATE_LOG_v212.md) · [v212 交接](handovers/HANDOVER_v212.md)

# 开发进度 v211

2026-12-04。(1) 根据实机 Android Chrome 对比图将 `.xvx-scene` 改为 `top: auto; bottom: 0; height: 100lvh; background-position: center bottom;` 物理底边锚定，根治滑动时 Chrome 地址栏显隐导致的背景底图 56px 上下跳动；(2) 通过 `scripts/sync-hdd-avatars211.mjs` 彻底去重角色库（184 个 SEGA 全身立绘直接绑定对应 HDD `gameId`、跳过 203 处重名）、补齐 3 位 MATE ep. V SEGA 官方全身立绘（`660` 项全身立绘）、取消多余 `jp-limited / jp-new` 分类改按 CHUNITHM 官方版本归类，总库定版 **`3,195`** 项（`/api/avatars?v=211`）。通过 `v210/v211` 回归测试与 `verify-release.mjs`，三端 SHA-256 `4e3b04ec5a9903f69fdc9c14df8aa574bb4bcf136ac9acfb65fc194693286240`（无 D1 迁移），已部署生产 Worker `9c55d330-9aa3-4423-a156-458acf595e86`。[v211 更新日志](update-logs/UPDATE_LOG_v211.md) · [v211 交接](handovers/HANDOVER_v211.md)

# 开发进度 v210

2026-12-04。(1) 锁死全 11 套官方主题 `.xvx-scene` 为恒定 `height: 100lvh; top: 0; bottom: auto; filter: none;` 并禁用伪元素漂浮位移动画，彻底修复「分类 OP / 乐曲成绩」上下滑动时背景板跟随滑动与漂移问题；(2) 通过 `scripts/sync-hdd-avatars210.mjs` 整合 CHUNITHM HDD 全版本角色表并逐一实测核验 `assets2.lxns.net` `200 OK` 官方大头头像，为 `src/avatar-catalog.json` 新增 **1,737** 个日服限定与绝版联动角色（如 `神尾 観鈴 #900`、魔法少女小圆、物语、命运石之门、进击的巨人等，总计 `3,377` 项），升级 `src/avatar-server.js` 实现大头头像 `public-assets/avatars-head-v2/` 与全图双写 R2 持久化（主页头像、排行榜头像与导图全链路支持）。通过 `v210`/`v209`/`v203` 与 `verify-release.mjs`，三端 SHA-256 `0378db98129cdbbdfabc6d94b44b240095f281eaf843e2c8faed60aa1b28bf19`（无 D1 迁移），已部署生产 Worker `e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`。[v210 更新日志](update-logs/UPDATE_LOG_v210.md) · [v210 交接](handovers/HANDOVER_v210.md)

# 开发进度 v209

2026-12-04。完成四项升级并上线：(1) 网页端导出定数表与分数列表新增超紧凑「拟合定数（混合/站内/站外）」导出（按 0.1 分组、组内按小数点次位从左到右降序，桌面定数表控件维持 `107px`、分数列表压至 `158px`，零冗余换行）；(2) QQ 机器人新增 `拟合ds / 拟合定数表 / ds 15 拟合 / 拟合fs / fs 14+ 拟合` 指令（含免 `@` 与独立 R2 缓存 `qqbot-constants/fitted-v209/`，帮助图升级至 `qqbot-help/v209/`）；(3) 根治 QQ `fs/fb/b50` 曲库与主题乱飘（纯国服 `lxns`/`fish` 源排除全部 65 首国服删曲不再误切日服/MATE、重构 `fb` 位置无关参数解析、补齐无头渲染上下文隔离与 `options.region` 透传）；(4) 内置 164 首历史/水鱼 WE 元数据映射，彻底修复 `WORLD'S END #8xxx` 灰盘与标题星级缺失。通过 `v209`/`qqbot132`/`v204`/`v203`/`v189` 与 `verify-release.mjs`，三端 SHA-256 `15bcb6e5c902e5ee27f6c8666fe661d13abeeab8f9404cfca2327d85658cce4f`（无 D1 迁移），已部署生产 Worker `302db3e9-a430-4003-bfe7-b94fddbf9330`。[v209 更新日志](update-logs/UPDATE_LOG_v209.md) · [v209 交接](handovers/HANDOVER_v209.md)

# 开发进度 v208

2026-12-04。基于 DeepChuni 站内 D1 真实分层玩家样本（1,794 张国服锚定谱标定多阈值岭回归 + 分档陈旧成绩去偏 + 经验贝叶斯收缩 `k=18`），升级全部 107 张有真实样本的删除曲拟合定数（如 `刃渡り2億センチ 15.03`、`]-[|/34<#! EXP 14.44 / MAS 14.77`、`Love Cheat! 13.10`、`Sad Creature 13.37`、`怪物 12.83` 等），无样本旧框体删曲保留 PAVA 现代标尺平移，既有在库与 WE 条目零改动。通过 `v204/v203/v189` 与 `verify-release.mjs`，三端 SHA-256 `6f335f9dbf2c42b19fdaa4adc9e67c959451a14a218593e7f129c2852395d3f7`（无 D1 迁移），已部署生产 Worker `a311d85e-832d-4a3a-aba2-acd042556601`。[v208 更新日志](update-logs/UPDATE_LOG_v208.md) · [v208 交接](handovers/HANDOVER_v208.md)

# 开发进度 v207

2026-12-04。完成三项精准修复与升级并上线：(1) **修复 74 张国服在库谱面缺失「站内」拟合定数**：定位 `v188` 拟合表打包将 `站内===站外===混合` 相等的国服谱面误折叠为标量触发 `extOnly: true`，逐条对照站内统计表还原全部 74 张（含 `2461:3 《創造》`、`1086:3 祈`、`2241:3 DA'AT`、`2838:3 神鳴` 等）为标准三元组，严格保留 431 张真日服独有谱面；(2) **还原 X-VERSE-X 恢宏单字母 `X` 水印**：恢复与 `MATE` `M` 一致的 `clamp(260px, 35vw, 460px)` + `right:-0.06em; top:-0.07em` 恢宏比例与偏移；(3) **全套演示档案补齐 WE 游玩成绩**（国服 52 谱 / 日服 71 谱，零影响常规 OP 与 Rating），在演示态下即可完整体验 WE 拟合与拟合 B50「终末」标签。通过 `v204/v203/v201/v189` 与 `verify-release.mjs`，三端 SHA-256 `ab591a71d617b4a5d08d45c8c510766ad1fed9c5c7db2e86300ca0548dbd813b`（无 D1 迁移），已部署生产 Worker `b84a77e3-e43e-4744-8aca-afa38a6315a2`。[v207 更新日志](update-logs/UPDATE_LOG_v207.md) · [v207 交接](handovers/HANDOVER_v207.md)

# 开发进度 v206

2026-12-04（含 `v205` `69e39de3-a8fd-4132-b67f-38d9fc829ca0`）。完成三项连续优化并上线：(1) **X-VERSE-X 主题风格彻底统一**：移除深海军蓝按钮改用亮色冰晶青绿主按钮与亮色 `X-VERSE-X` 徽章，将 `X` 水印尺寸、位置偏移与无投影样式严格对齐其余 10 套官方主题；(2) **306 张历史/在库 WE 全量多级兜底拟合 + 拟合 B50 纳入「终末」标签**：拟合表新增 `wo`（290 键）/`wt`（295 键）索引并升级 `fittedConstantEntry188` 六级兜底查找，无论任何数据源/ID 口径 `Air`/`Gate of Fate`/`本能` 等全部 306 张 WE 100% 命中，拟合 B50 自动纳入 WE 并以紫玫色「终末」独立展示（不套干货/水分）；(3) **补全全部 286 张删除曲现代标尺拟合定数 + 拟合 B50 自动纳入「删曲」标签**：通过 `scripts/backfill-deleted-fitted206.mjs` 补齐 282 首日服删曲与国服/国际服删曲拟合定数（旧框体 132 谱按 PAVA PL→MATE 平移表校准至现代标尺，全表 `2,651` 条），网页与 QQ 拟合 B50 自动纳入删除曲并以暖灰金「删曲」独立展示（不打干货/水分标签）。通过 `v204`/`v203`/`v201`/`v189`/`qqbot132` 与 `verify-release.mjs`，三端 SHA-256 `4bad782c1b91a34f30880bb727d07b1ab23dcb025ad1fc23b862b5c5d5a0c5a5`（无 D1 迁移），已部署生产 Worker `4737f61a-852d-4530-a453-f4f4c713bf8c`。[v206 更新日志](update-logs/UPDATE_LOG_v206.md) · [v206 交接](handovers/HANDOVER_v206.md)

# 开发进度 v204

2026-12-04。一次性完成 8 项视觉体验、导图排版与数据修复并上线：(1) 重做 X-VERSE-X「苍穹棱镜晶银」豪华街机主题（回归官方 XVX 蓝天云景背景、统一双层晶边半透明卡片、加回倾斜蚀刻 `X` 水印、深蓝宝石珐琅金属主按钮，去除偏粉与塑料感）；(2) 修复 `ORIGIN`、`PARADISE LOST`、`STAR` 暗色主题下小游戏「每日挑战」白底白字、`ORIGIN` 移动顶栏文字过暗与滚动透底，以及待打清单空状态白底白字；(3) 精简导出分表（B50）弹窗，移除「版式模板」与多余勾选项，强制固定 `1920px · 5列经典`，仅保留上方主题风格 + 定数版本 + 分表方式；(4) 拟合定数标记升级为高醒目四档（`干货`红 ≥+0.10 / `偏硬`黄 +0.05~+0.09 / `偏水`绿 -0.09~-0.05 / `水分`蓝 ≤-0.10）与 5 段占比条，网页与 B50 导图统一；(5) 分数列表导出图接入官方 SEGA 评级与点灯贴图，置于曲绘正下方/分数正上方避免遮挡角色人脸，同步压实 `cardHeight: 216→198` 消除曲绘与分数间空白行（LV 15 长图由 `5556px` 收紧至 `5196px`）；(6) 排查并补全 88 张水鱼/历史 WE 拟合定数（含 `8087 Air 15.25`、`8196 Gate of Fate 15.12`、`8229 本能 15.16` 等，WE `79→167`，全表 `2,277→2,365`）并修复 QQ `cg` 查歌 WE 拟合定数 ID 查找。通过 `tests/v204-visual-theme-export-fixes.mjs`（含桌面/移动/导图近景实机截图复检）、`v203`/`v201`/`v199`/`v189`/`qqbot132` 与 `verify-release.mjs`，三端 SHA-256 `8f4e04d601b6c6970db2bb6346a70e1835954512365a0c292b0a3e1bffe070ac`（无 D1 迁移），已部署生产 Worker `914c0919-fd51-4712-bad7-5a7aafefdd0c`。[v204 更新日志](update-logs/UPDATE_LOG_v204.md) · [v204 交接](handovers/HANDOVER_v204.md)

# 开发进度 v203

2026-12-04。完成两项核心视觉升级：(1) 移除 Rating 上方 `【虹极】` 旁的 `★` 上标并修正字距偏移，实现 `【虹极】` 与下方 Rating 精确居中对齐（桌面/手机实测误差 `≤ 1.5px`）；(2) 全面重做 X-VERSE-X（XVX）美术主题（`src/theme-xvx203.css`）：移除旧版突兀绿黄斜杠与糊状绿球，重塑为「棱镜苍穹」瓷白玻璃 × 棱镜紫靛 × 水晶青统一美术体系，以全息靛青主按钮替代原芥末黄按钮并同步更新 `theme-color` 为 `#eef4ff`，其余 10 套官方主题与极简皮肤零影响。通过 `tests/v203-xvx-theme-and-rating-center.mjs`（6 张 1440px/390px 截图复检）、`tests/v201-classic-8tabs-cleanup.mjs` 与 `verify-release.mjs`，三端 SHA-256 `eaf24e4a3be44f1d1373ac27a1d914363fc96fe3c5d12d8b8a5ddc5fd529f368`（无 D1 迁移），已部署生产 Worker `008a358e-51ce-4173-b767-ee79d7887621`。[v203 更新日志](update-logs/UPDATE_LOG_v203.md) · [v203 交接](handovers/HANDOVER_v203.md)

# 开发进度 v202

2026-12-04。完成小游戏页面 3 项显示问题修复：(1) 将 `.games-mode-switch189` 并入核心 `app.css`，彻底修复未进入多人房前「单人猜歌 / 多人房间 实验」退化为浏览器默认按钮的问题；(2) 将「每日全球同题三联 #1」精简为「每日挑战」、去掉冗长 `DAILY DEEPCHALLENGE` 徽章，并将移动端 3 张每日挑战卡收口为单行 3 列无省略号紧凑排布；(3) 重构 Wordle / 看谱猜歌「答案揭晓」卡为顶部曲绘信息行 + 全宽战绩框 + 可换行按钮组，彻底修复移动端左侧大片空白与「再来一局 →」按钮溢出边框问题。通过 `tests/v201-classic-8tabs-cleanup.mjs`（含桌面/移动端 390px 截图复检与边界零溢出断言）、`tests/v197-p0-polish-daily-onboarding.mjs` 与 `verify-release.mjs`，三端 SHA-256 `91f1f89d5d08bf70b603bbe2a85245fdcd3023ef977e9a27cd80deaaf1163d4e`（无 D1 迁移），已部署生产 Worker `450f3329-04bf-46f6-8b77-0871d15b476e`。[v202 更新日志](update-logs/UPDATE_LOG_v202.md) · [v202 交接](handovers/HANDOVER_v202.md)

# 开发进度 v201

2026-12-03。按用户反馈整理恢复清爽熟悉的菜单结构并完成文案精修：(1) 主导航恢复经典 8 标签（`个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度 / 统计数据 / 计算器 / 排行榜 / 小游戏`），彻底移除 5 支柱子导航 `#pillarSubnav200` 与重复工坊页 `#studioPage200`，保留单骨架极简皮肤、OP 导图修复及 `v194–v200` 全部底层性能优化；(2) 移除排行榜外露的「劲敌 1v1 踩头」「公开个人展柜」按钮，收纳回工具箱末尾并恢复工具箱经典排序；(3) 彻底移除「一念之差 · 血压榜」；(4) 去掉「公开个人展柜 & 劲敌隐私设置」及「劲敌 1v1 踩头」全部输入框 `placeholder`，清除 `/u/{handle}`、`404`、`@handle`、`（handle）` 等代码术语。通过 `tests/v201-classic-8tabs-cleanup.mjs`（桌面 1440px + 手机 390px/320px + 7 张截图人工复检）、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v192-mp-host-controls-avatar-public.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs`，三端 SHA-256 `6683f47fee230fb59cac30eebb29ea13f57b595885e98f23508bdc6d28971b9d`（无 D1 迁移），已部署生产 Worker `852d679e-f992-4613-92a8-07183ff73344` 并核验双域名。[v201 更新日志](update-logs/UPDATE_LOG_v201.md) · [v201 交接](handovers/HANDOVER_v201.md)

# 开发进度 v200

2026-12-03。完成四阶段路线图（`docs/plans/v197_v200_roadmap.md`）Phase 4 终章交付并修复用户反馈的「导出 OP 进度长图」`qq150BrowserOpReport is not defined` 报错：(1) `src/qqbot-render150.js` + `src/chunk-loader198.js` + `src/share-export.js` 补齐 `qq150BrowserOpReport` 全局导出与透明按需懒分包桩，实测生成 `1440×1478` 高清 OP 进度图；(2) 顶层 8 标签收口为 5 支柱导航（`总览与名片 / 曲库与成绩 / 推分与导图 / 社区与劲敌 / 游乐场`，`<nav>` + `aria-current="page"` + 形状底线 + Forced Colors 适配），新增上下文子导航 `#pillarSubnav200` 与 4 组 30 项原生「推分与导图工坊」`#studioPage200`；(3) 彻底移除 `src/clean-ui174.js` 中 3 套 `MutationObserver` 与 4 个克隆 DOM 容器，重构为单骨架纯 CSS 双层换肤，通过 `<meta name="color-scheme">` + Cookie SSR + `storage` 跨标签页事件同步浅色/深色/跟随系统三态并防止 `applyVisualTheme()` 串色；(4) 全局落地 `tabular-nums`、`88dvh` 弹窗上限、日文曲名 `lang="ja"` 及 `320×568` 超窄屏零溢出适配。通过 `tests/v200-five-pillars-single-skeleton-contrast.mjs`（含 13 张 `1440/390/320` 截图视觉复检与 WCAG AA 实算对比度验收）、`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v198-perf-breaker-insights-study.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs` 与 `verify-release.mjs`，三端 SHA-256 `f51a9cf327b9ffdceb78c5685d8da42de8831e285282714833759a1207b251fa`（无 D1 迁移），已部署生产 Worker `5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65` 并核验线上双域名。[v200 更新日志](update-logs/UPDATE_LOG_v200.md) · [v200 交接](handovers/HANDOVER_v200.md)

# 开发进度 v199

2026-12-03。按用户要求将「今日出勤战报」与「一念之差 · 血压榜」从主页收纳至工具箱置顶区，并完成四阶段路线图（`docs/plans/v197_v200_roadmap.md`）Phase 3 全部 5 项 P1 交付：(1) 多人联机房间接入 Cloudflare Durable Objects + WebSocket Hibernation（`MP_ROOMS_DO` / `MpRoomDurableObject199`，`acceptWebSocket` + 自动 `ping/pong` 休眠零闲置计费、实时画笔转发、HTTP `426` 自动降级及顶栏连接通道徽章），同步修复 `chunk-loader198.js` 严格模式 `arguments.callee` 问题；(2) QQ 群生态上线 `群榜` / `群op榜` / `群单曲` / `踩头 @群友` / `群猜歌榜`（UTC+8 周榜）与 `退群榜` / `入群榜` 隐私开关（帮助图前缀 `qqbot-help/v199/`）；(3) Browser Run 新增 `≤8` 并发 FIFO 门控与 CDP 会话热复用（`connect`/`disconnect`）、Cron 接入 R2 7 天动态出图及过期缓存清理，并输出 Satori 轻卡可行性评估报告（`docs/plans/v199_satori_evaluation.md`）；(4) 网页端上线劲敌 1v1 踩头对比（双向授权、自动缩放 SVG 对角散点图、语义化险败复仇表与一键批量加待打）；(5) 上线默认关闭的 `/u/{handle}` 只读 SSR 个人展柜（动态 OG、3 代表作置顶、零内联 JS 合规 CSP）及分表导出「竖版抗压缩社交 (1080px · 2列大字)」模板（保留经典 1920px 横版为默认）。已在生产 D1 应用无损增表迁移 `0017_v199_social_group.sql`（对应 `drizzle/0019_v199_social_group.sql`），通过 `tests/v199-do-qqgroup-rival-showcase-vertical.mjs`（含 10 张桌面/移动端实机截图审查）、`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v198-perf-breaker-insights-study.mjs` 与 `verify-release.mjs`，三端 SHA-256 `08edcf510f98d6cef5656427dd13bdc6a857d8fddf03cac5fa46da3f6be7e874`，已部署生产 Worker `6f14d229-1162-4ec6-a3f8-a289b0b507c4` 并核验线上双域名。[v199 更新日志](update-logs/UPDATE_LOG_v199.md) · [v199 交接](handovers/HANDOVER_v199.md)

# 开发进度 v198

2026-12-03。完成四阶段演进路线图（`docs/plans/v197_v200_roadmap.md`）Phase 2 全部 6 项 P1 交付：(1) CSS 按主题/功能物理剥离（14 份 `/theme-css/*.css`，首屏 `app.css` gzip `368.4 KB → 221.6 KB`，-39.8%）+ `GET /` Cloudflare 103 Early Hints `Link` 预加载头；(2) 原生 ESM `import()` 动态拆包（8 份 `/chunks/*.js` 合计 842 KB，首屏 `app.js` 降 26.8%，严格合规 `script-src 'self'` CSP 且 `qq150BrowserRender` 零竞态）；(3) `sdvx.in` R2 懒写透缓存 + 4 次失败 45s 熔断器、落雪/水鱼异常本地只读兜底条，以及主页 Rating/OP 原生 `popover="auto"` 口径透明卡；(4) `syncCloud` 自动捕获今日出勤战报 Sync Diff，懒分包 `insights198.js` 生成 1080px 竖版手机打卡图；(5) 「一念之差」血压榜（寸止鸟加/寸止鸟/名刀断连/B50 守门员）+ 官方公式精确推演无失误理想 B50 + 一键批量加入待打清单 + 1080px 自嘲对比图；(6) 谱面查看「座学工坊」升级（归一化视口坐标书签、拆手批注与 `#study=` URL Hash 分享导入闭环）。通过 `tests/v198-perf-breaker-insights-study.mjs`（含 11 张桌面/移动端实机截图审查）、`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs` 与 `verify-release.mjs`，三端 SHA-256 `b3cb9bf3a774776b0e455142c667e7287ada036af07ff7587499413dd8f4f06d`（无 D1 迁移），已部署生产 Worker `c40fac1e-3d56-4580-8d7b-22ff06421fc9` 并核验线上双域名。[v198 更新日志](update-logs/UPDATE_LOG_v198.md) · [v198 交接](handovers/HANDOVER_v198.md)

# 开发进度 v197

2026-12-03。完成四阶段演进路线图（`docs/plans/v197_v200_roadmap.md`）Phase 1 全部 6 项 P0 交付：(1) QQ 机器人保留原无前缀短词不动，落地闲聊忽略日志刹车与群主/管理员 `群设置`（猜歌开关 + 长图私聊防刷屏并自动回退群发）；(2) iOS Canvas ≤15M 像素封顶、离屏显存释放与微信/QQ JPEG DataURL 长按保存；(3) 动态 `?room=` OG 元信息（私密房严格脱敏）与静态白名单 PWA `/manifest.webmanifest` + `/sw.js`；(4) `workers.dev` 12.10 未上线预览管理员鉴权墙 + SEGA 非官方声明 + 主播无官图录屏模式；(5) Daily DeepChallenge 每日全球同题三联（UTC+8 倒计时、7 日打卡日历、零剧透 Emoji 复制按钮）；(6) 游客 15 秒快速引导卡、3 步国服传分速成弹窗与零 D1 写入的 `POST /api/public/preview-b50` 免注册只读 B50 预览。通过 `tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`（含桌面/移动端 8 张实机截图复检）与 `verify-release.mjs`，三端 SHA-256 `0957f4755a51d4e672d5cb43c59cc26b154391009849a560ac316a8bbffe381b`（无 D1 迁移），已部署生产 Worker `d71ba045-ad64-4e93-b1a1-da91f0efeb1d` 并核验线上双域名。[v197 更新日志](update-logs/UPDATE_LOG_v197.md) · [v197 交接](handovers/HANDOVER_v197.md)

# 开发进度 v196

2026-12-03。增强 `GROUP_MESSAGE_CREATE` 实网字段兼容（`author.id`、`group_id`、`msg_elements` 文本兜底、`mentions.is_you`），补齐无前缀 `help`、`定数 <等级/定数>`、`分数 <等级>`、`cg/cf` 与猜歌无空格连写，并加入脱敏忽略日志。通过 `tests/qqbot132.mjs`、`tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v188-fitted-constants-b50-cg.mjs` 与 `verify-release.mjs`，三端 SHA-256 `31ac5cc9d58d1ba9aa71ce06bb8e202ba1594c817421b38c4df35e187903ccd1`（无 D1 迁移），已部署生产 Worker `c112365b-dc48-4f10-9c11-29829e630daf`。[v196 更新日志](update-logs/UPDATE_LOG_v196.md) · [v196 交接](handovers/HANDOVER_v196.md)

# 开发进度 v195

2026-12-03。QQ 机器人接入 `GROUP_MESSAGE_CREATE` 群聊免 `@` 支持：支持 `/ . !`（含全角）前缀触发全部指令、常用明确指令无前缀直发、活跃猜歌局内免 `@` 互动（无局静默零刷屏）、拦截 `@他人`/`@全体` 与机器人自身消息防循环，并实现内存 + D1 `qq_bot_receipts132` 双层去重防止 AT 与全量双推重复回复；同步更新帮助图提示（`qqbot-help/v195/`）。通过 `tests/qqbot132.mjs`（含完整 `v195` 用例）、`tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v188-fitted-constants-b50-cg.mjs` 与 `verify-release.mjs`，三端 SHA-256 `bcf9d394ac10d787a36f7a8b99ad838083bf5edc49d093764d3b615b73823cac`（无 D1 迁移），已部署生产 Worker `f5d7163c-ab52-4c90-b689-458269880c1b`。[v195 更新日志](update-logs/UPDATE_LOG_v195.md) · [v195 交接](handovers/HANDOVER_v195.md)

# 开发进度 v194

2026-12-03。完成四项交付：(1) 单人与多人联机看谱面猜歌新增上下滑动引导（起手自动定位、边缘渐隐与浮动方向提示、右侧竖向滚动进度轨及底部百分比 + `↑ 顶部`/`↓ 起手` 快捷栏）；(2) 多人联机房间新增房主自定义节奏（`极速/标准/慢享` 预设及 `clueSec` / `sprintSec` / `revealSec` / `turnSec`）与轮次（1–20 轮），支持开局前与对局中通过 `⏱ 节奏/轮次` 弹窗实时调整及 `⚡ 下条线索` 手动推进；(3) 管理后台 `/admin` 零迁移新增「实时房间」监控专页与概览卡片（公开/私密数、在线/房内人数、成员及 `<progress>` 实时对局进度，全脱敏且严格合规 CSP）；(4) 将 QQ 机器人与全部单人/联机猜歌中的「曲风」统一更名为「乐曲种类」（保留 `op 曲风` 解析兼容，帮助图前缀升级至 `qqbot-help/v194/`）。通过 `tests/v194-chartle-guide-pace-admin-rooms-genre.mjs`（含桌面/移动端 10 张截图复检）、8 套全量回归套件与 `verify-release.mjs`，三端 SHA-256 `36aa999486664ee29ba7b283b9f7e37970edac256838867d6f5fb6c847aef98f`（无 D1 迁移），已部署生产 Worker `82371c45-754d-4868-937e-bd820c4d7efe`。[v194 更新日志](update-logs/UPDATE_LOG_v194.md) · [v194 交接](handovers/HANDOVER_v194.md)

# 开发进度 v193

2026-12-03。修复多人联机房间匿名排行榜用户默认昵称显示为 `角色 #11300 【匿名】` 的问题：移除 `【匿名】` 后缀、通过 `ensureAvatarCatalogue()` 自动加载完整角色名（如 `七海 あおい／夢の合わさる場所で`）、放宽前后端昵称上限至 36 字并自动清理旧缓存。通过 `tests/v192-mp-host-controls-avatar-public.mjs`、`tests/v190-mp-upgrades.mjs` 与 `verify-release.mjs`，三端 SHA-256 `10c6a2b4d6dd6bb9fed91dee1399b39631d5280978d44520bda815109bb98465`（无 D1 迁移），已部署生产 Worker `fe651311-ba78-4cd1-a527-8983f963df3d`。[v193 更新日志](update-logs/UPDATE_LOG_v193.md) · [v193 交接](handovers/HANDOVER_v193.md)

# 开发进度 v192

2026-12-03。完成多人联机房间全套权限、头像身份与成本防护升级并清空存量旧房间：(1) 移除房间名称占位文字；(2) 公开/私密改为复选框打勾，且房主建房后在任意阶段可实时切换公开/私密；(3) 新增房主踢人、交出房主、退出前交接弹窗（指定交接/随机交接）及房主离线 60 秒自动随机交接在线成员；(4) 进房默认名称与头像严格对齐排行榜（含自定义头像与匿名模式），并支持自定义命名、上传头像（`96×96` 自动压缩）与接入完整 Avatar 角色库；(5) 同步上线 `document.hidden` 后台休眠停轮询、主键范围索引、3 秒大厅缓存、80 间上限与 45 分钟闲置回收。通过 `tests/v192-mp-host-controls-avatar-public.mjs`、`tests/v190-mp-upgrades.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、1440px/360px 截图复检与 `verify-release.mjs`，三端 SHA-256 `44dbaf8ce8432b163ca2dec8129409c7310f754cf1b06c2446401e1581216245`（无 D1 迁移），已部署生产 Worker `9f8ff6aa-9d77-4fff-b3a3-75eefb45c875`。[v192 更新日志](update-logs/UPDATE_LOG_v192.md) · [v192 交接](handovers/HANDOVER_v192.md)

# 开发进度 v191

2026-12-03。将 `v190` 多人联机房间小游戏（5 大玩法、房主随时切玩法、抢答与防剧透聊天分离、1:1 看谱面猜歌、玩家头像昵称、自定义房名与公开/私密房、移动端高效率排版）正式放开部署至主站 **`https://deepchuni.xyz`**，并在大厅顶部、创建区与房间顶栏清晰标注 **实验功能及可能不稳定/延迟提示**（适配全主题明暗色与 360px 窄屏）；同时保持 `2026-12-10` 国服曲库预览继续严格隔离于 `workers.dev`。通过 `tests/v190-mp-upgrades.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、`tests/v182-preview-drag-constrange-rates.mjs` 与 `verify-release.mjs`，三端 SHA-256 `37215a2950f2f4dcb64d901fd9d71b529be9a7978e8a2688806d6da5c2ae1820`（无 D1 迁移），已部署生产 Worker `6a829da6-8efd-4afe-8008-17b7f7ba5638` 并核验双域名。[v191 更新日志](update-logs/UPDATE_LOG_v191.md) · [v191 交接](handovers/HANDOVER_v191.md)

# 开发进度 v190

2026-12-03。完成 `https://deepchuni.qimusi.workers.dev` 实验性多人联机房间 6 项升级（主站 `https://deepchuni.xyz` 保持 100% 隐藏且 `/api/mp/*` 返回 `404`）：(1) 房主在任意阶段可点击「结束/切玩法」中止当前游戏回准备大厅无缝换玩法；(2) 彻底分离独立「抢答提交区」与「房间聊天室」（`POST /api/mp/rooms/:code/chat`），猜错不污染聊天、聊天自带对局防剧透；(3) 新增第 5 玩法 **🎼 看谱面猜歌（`chartle_race`）**，采用 1:1 `sdvx.in` 实谱切片（MAS/ULT）+ 定时扩段与 5 档线索 + 12 秒首杀冲刺；(4) 大厅支持选头像，排行榜、聊天消息与领奖台统一展示昵称与头像；(5) 支持自定义房间名与公开/私密选择（默认公开，私密房仅凭房间号或 `?room=CODE` 链接进入），创建后顶栏展示房间号与房名；(6) 移动端进房自动隐藏冗余外框并折叠聊天/排行为双页签，最大化 360px/390px 有效操作面积。通过 `tests/v190-mp-upgrades.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、10 套近期回归与 `verify-release.mjs`，三端 SHA-256 `8ea274582e2e6f22152d2faa1587bd4724ff3ae2fb9fbfa47f8c07eddbc4b6fe`（无 D1 迁移），已部署生产 Worker `44662e09-6815-4fb4-9975-481371790244` 并核验双域名隔离。[v190 更新日志](update-logs/UPDATE_LOG_v190.md) · [v190 交接](handovers/HANDOVER_v190.md)

# 开发进度 v189

2026-12-03。(1) 拟合 B50 全端上线「干货 / 水分」标签（`±0.10` 阈值）、三段占比色条与「较官方混合 B50 净差值」，覆盖网站卡片/汇总条及高清 PNG / QQ 机器人长图；(2) 修复日服玩家（含多源合并 CN+JP、`拟合b50 mate` 及含日服谱面成绩）查询拟合 B50 误用国服曲库的问题，确保按完整日服曲库以混合形式计算；(3) 仅在 `https://deepchuni.qimusi.workers.dev` 开放实验性多人联机房间小游戏（零 D1 迁移复用 `qq_bot_contexts149` + `rev` 增量轮询），支持创建/加入公开或私密房间、`?room=CODE` 邀请直达及 4 大玩法（**你画我猜** 实时矢量画板、**曲绘抢答赛**、**开字母竞速**、**线索连环抢答**），主站 `https://deepchuni.xyz` 100% 隔离（界面不露出且 `/api/mp/*` 返回 `404`）。通过 `tests/v189-dry-water-jp-multiplayer.mjs`、`tests/v188-fitted-constants-b50-cg.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs`，三端 SHA-256 `299e692411bb0b927391f88c3f18d04633db0c4cc1f5458aaf1dcd013b1773b9`（无 D1 迁移），已部署生产 Worker `187bc24c-1caa-40cf-ab06-82c59ef7155d` 并核验双域名隔离。[v189 更新日志](update-logs/UPDATE_LOG_v189.md) · [v189 交接](handovers/HANDOVER_v189.md)

# 开发进度 v188

2026-12-03。全端上线 **3 版拟合定数（混合 / 站内 / 站外，2,277 张谱面含 MAS / ULT / EXP ≥ 12 / WE）**：(1) 网站【查看歌曲】弹窗单行嵌入三版拟合定数与偏差胶囊（全主题+暗色适配）；(2) 网站「自定义分表」新增 `拟合50(混合/站内/站外)` 快捷预设、`定数口径` 下拉与拟合定数 B50 卡片/PNG 导出（精确两位定数 + 红绿偏差角标 + 拟合 RT）；(3) QQ 机器人 `cg` 查歌总览卡保持 100% 原版视觉风格并在难度胶囊底部左侧零加高内嵌三版拟合定数，新增 `拟合b50 / nhb50 / fb 拟合`（支持 `站内 / 站外 / 混合` 与 B1–B200 自定义曲数），帮助图缓存升级至 `qqbot-help/v188/`。通过 `tests/v188-fitted-constants-b50-cg.mjs`、`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v164-mega-upgrade-browser.mjs` 与 `verify-release.mjs`，三端 SHA-256 `efd47351f99cdce2d43c2e4a1881ae9f252e5e02daca687d33c08f93a4dfcf2c`（无 D1 迁移），已部署生产 Worker `a77d5e9b-2b9f-40f1-b8ed-4ba074214ad6` 并核验双域名。[v188 更新日志](update-logs/UPDATE_LOG_v188.md) · [v188 交接](handovers/HANDOVER_v188.md)

# 开发进度 v187

2026-12-02。(1) QQ 机器人全部达成率排行行内人数由 `（总人数 人，站内 xx）` 精简为 **`（达成/总人数人）`**（如 `（6895/20893人）`），站内+站外仅在顶部标题声明一次；(2) 移除分数列表与定数表导出弹窗「按定数范围」两个输入框的 `15.0` / `15.2` 占位符并隐藏数字微调箭头，同步通过 `onmousedown` 阻止焦点失焦重排吞掉「清空」点击；(3) 重构定数表导出弹窗选项区排版（桌面端单行 4 列 + 单行底栏 `107px`；移动端对称 2×2 + 单行底栏 `157px`，320px 零留白零溢出）。通过 `tests/v182-preview-drag-constrange-rates.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs`，三端 SHA-256 `13671946951ce6576fb624e65c0f35044eec3648a6cdd741035cd702e72e7477`（无 D1 迁移），已部署生产 Worker `e4d77726-3db5-466f-9c7a-a999ef17c137` 并核验双域名。[v187 更新日志](update-logs/UPDATE_LOG_v187.md) · [v187 交接](handovers/HANDOVER_v187.md)

# 开发进度 v186

2026-12-02。修正 QQ 机器人达成率「同分段」算法，完全对齐网站「同分段数据对比（站内对比）」口径：优先使用 `computeMixedB50Sample` 实算玩家 **拟合混合 B50** 并取 **`±0.05`** 区间（样本满 3 人严格按 `±0.05`，仅样本 `< 3` 时镜像网站 `loadGapRadarLocal106` 自动扩至 `±0.15` / `±0.50` 并明示）；默认仅站内同分段，显式加 `合并` 或 `日服 / jp / 仅站外 / cs` 时个人同分段按网站同款 `拟合 B50 + 0.1` 映射日服 ChuniSupport 分段。通过 `tests/v182-preview-drag-constrange-rates.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs`，三端 SHA-256 `5f7e2512684cc5d865e935c433cf1edc3847d524a8575c0a5d9f3ce3effdf617`（无 D1 迁移），已部署生产 Worker `814a2d6e-7373-4dd4-9762-16b3496e0b8a` 并核验双域名。[v186 更新日志](update-logs/UPDATE_LOG_v186.md) · [v186 交接](handovers/HANDOVER_v186.md)

# 开发进度 v185

2026-12-02。为 QQ 机器人全部达成率排行指令新增 **「同分段」查询**（按 0.1 Rating 分段，自动匹配已绑定玩家段位或手动指定 `分段17.2` / `r17.0-17.2`）：同分段查询默认严格使用 **仅站内同分段**，加 `合并` 池化合并站内 + 日服 ChuniSupport 同分段，加 `日服 / jp / 仅站外 / cs` 查询日服 ChuniSupport 同分段，支持多词连写（如 `sssp15.0同分段合并`）。通过 `tests/v182-preview-drag-constrange-rates.mjs`、`tests/qqbot132.mjs` 与 `verify-release.mjs`，三端 SHA-256 `c471367d5468831a5af72b0f945bb2bc85d49c0263051fe99b19f44f15d03674`（无 D1 迁移），已部署生产 Worker `829ac8ec-82b6-4d7e-94d2-bfcc5aa1f039` 并核验双域名。[v185 更新日志](update-logs/UPDATE_LOG_v185.md) · [v185 交接](handovers/HANDOVER_v185.md)

# 开发进度 v184

2026-12-02。将 QQ 机器人全部达成率排行（`sss / sssp / aj / ajc / fc / ssp / ss / sp / s`）默认难度由仅 `MASTER` 改为 **全难度（BAS–ULT）** 并在行内自动显示难度徽章，同时完整保留单/多难度筛选（如 `mas` / `ult` / `exp` / `mas+ult` / `紫黑`）。同步更新 `tests/qqbot132.mjs` 全部通过，三端 SHA-256 `3a3c528ef47df39ac73d44dd4df79ba322adaf46135a16373e36e427979a07bc`（无 D1 迁移），已部署生产 Worker `8244d3f3-c431-4ab8-ae6e-7af580fbcb2a` 并核验双域名。[v184 更新日志](update-logs/UPDATE_LOG_v184.md) · [v184 交接](handovers/HANDOVER_v184.md)

# 开发进度 v183

2026-12-02。完成两项快捷体验升级：(1) 将分数列表与定数表导出弹窗的「按定数范围」输入框移出下拉框、直接常驻放置在第 4 格（手机与桌面 2×2 网格中紧贴「全部歌曲 / 乐曲等级」右侧），留空走等级、填值即切小数定数范围并带一键「清空」与高亮反馈；(2) QQ 机器人「分数列表（fs）」与「定数表（ds / 定数表）」全面支持具体小数定数范围出高清长图（如 `fs 15.0-15.2`、`fs 15.0`、`ds 15.0-15.2 mas+ult`、`定数表 15.0`、连写 `ds15.0-15.2日服`）。更新 `tests/v182-preview-drag-constrange-rates.mjs` 与 `tests/qqbot132.mjs` 全部通过，三端 SHA-256 `da8528989c23571e80f06ea9ed64cea21203a21ba96b5ca49d6f748bae9aebfc`（无 D1 迁移），已部署生产 Worker `c372d649-830f-45eb-a64b-70983ff849d9` 并通过双域名实测。[v183 更新日志](update-logs/UPDATE_LOG_v183.md) · [v183 交接](handovers/HANDOVER_v183.md)

# 开发进度 v182

2026-12-02。完成四项交付：(1) 在 `https://deepchuni.qimusi.workers.dev` 提前隔离预览 `2026-12-10` 国服曲库（1,480 首，15 新曲含 10 首默认未解禁 + 10 张新 ULTIMA 含 `luna blu` + 下架《テトリス》移入删除曲），主站 `https://deepchuni.xyz` 与全服排行榜/社区样本 100% 隔离零影响；(2) 谱面定数变迁图改为直接鼠标左右拖动 + 滚轮横向滚动 + 自动对齐最新代数，隐藏底部滚动条；(3) 分数列表与定数表导出新增「自定义定数范围…」（支持 `15.0–15.2` 区间或单定数，兼容多难度/仅已游玩/叠加个人成绩/全 11 主题）；(4) QQ 机器人全部达成率指令接入站内统计，默认合并站内+站外，可选 `仅站内` / `仅站外` / `合并`。新增 `tests/v182-preview-drag-constrange-rates.mjs`，三端 SHA-256 `5e0e1fbdf56acde4b7a002eeb1b1cf74a940ec0537bf3576e6b275cbbc75bc54`（无 D1 迁移），已部署生产 Worker `4c35e523-464f-45cd-9284-2ce7b498b215` 并通过双域名实测。[v182 更新日志](update-logs/UPDATE_LOG_v182.md) · [v182 交接](handovers/HANDOVER_v182.md)

# 开发进度 v181

2026-12-02。完成两项根治级修复：(1) **一键同步高可用修复**：排查线上 `source_health` 锁定 `SOURCE_BUSY` 锁残留、`LXNS_NETWORK` 6.5s 过短超时与 `refreshPending` 异常中止残留三大根因；升级落雪 GET 超时至 15s/30s/3次、OAuth 刷新超时至 20s 与 60s 过期自愈、同步锁缩至 35s 并在 `UPDATE sources` 同一事务中原子释放 `refreshing_until=NULL` + 后置分析全并行、阻止 `SOURCE_BUSY` 覆盖健康状态，前端新增 `SOURCE_BUSY` 轮询接管与 502 瞬断自动重试及简洁版同步按钮直连；(2) **0ms 零闪屏主题直出**：新增 `/theme-boot.js` 预渲染阻塞脚本 + 服务端 Cookie 首字节 SSR 注入主题与 Logo + `theme-controller.js` 启动立即执行，彻底消除进入页面先停留 X-VERSE-X 几秒再切主题的问题（同时覆盖经典 11 套主题与简洁版浅/暗模式）。新增 `tests/v181-sync-reliability-and-instant-theme-browser.mjs`，三端 SHA-256 `0b7a8263e29a8eb063b0eaede8266cb81dac5538e1489c0657b090959d61888a`（无 D1 迁移），已部署生产 Worker `1811301d-f11d-4699-bda2-12c2c1332140` 并通过双域名实测。[v181 更新日志](update-logs/UPDATE_LOG_v181.md) · [v181 交接](handovers/HANDOVER_v181.md)

# 开发进度 v180

2026-12-02。完成三项升级：(1) 国服 `2026-12-10 07:00+08:00`（Ver.CN1.40）定时自动更新曲库机制（15 新曲 + 10 张旧曲 ULTIMA + 解除 `luna blu` ULT 屏蔽 + 下架《テトリス》移入国服删曲 + 全链路缓存跨点自刷）；(2) 10 首地图/连扉解禁曲默认勾选整曲【未解禁】且同步任一常规难度 `score > 950,000` 自动解禁，支持 `未解禁谱面管理` 手动覆写与自动解禁提示；(3) QQ 机器人猜歌延长至 2 小时防丢局、被覆盖/超时自动揭晓上一局答案，并为 `看谱猜歌` 与范围猜歌全面加入 ULTIMA 黑谱实谱支持。新增 `tests/v180-scheduled-cn-and-autounlock.mjs`，三端 SHA-256 `f417d4f6b49b03ab35193d9cd99fd53b982ff33ccc7a582eb795fe53c6a98b6f`（无 D1 迁移），已部署生产 Worker `2faf303d-c675-4c8d-9bc0-1b166feabbaa` 并通过双域名实测。[v180 更新日志](update-logs/UPDATE_LOG_v180.md) · [v180 交接](handovers/HANDOVER_v180.md)

# 开发进度 v179

2026-12-02。完成通知栏全链路提速（服务端 `globalThis` L1 共享公告缓存 + 登录用户 `Promise.all` 并行索引查已读 + 前端 `localStorage` SWR 10.1ms 秒开、空闲/悬停/双页签预取与公告详情缓存）、公告栏专属单置顶位（经典 11 主题 + 简洁版浅/暗适配）以及后台管理系统「公告管理」一键置顶/取消置顶与编辑器置顶选项（零 D1 迁移、原子单槽位替换）。三端 SHA-256 `0a718b27f1c19212f62efaf47f456b4d2d088ae4e3724f56dd608f21e4a7ea8e`（无 D1 迁移），已部署生产 Worker `793a3720-bbd0-434b-93a8-83ef06cbbd9a` 并通过双域名实测。[v179 更新日志](update-logs/UPDATE_LOG_v179.md) · [v179 交接](handovers/HANDOVER_v179.md)

# 开发进度 v178

2026-12-02。完成全项目深度排雷并一次性修复上线：(1) 简洁版界面顶栏补齐通知中心铃铛与实时未读红点，侧栏与移动抽屉补齐「许愿箱」，去重主页第 3 个「全部工具箱」；(2) 修复 320px 窄屏顶栏按钮裁切、主页卡片 OP 数值重叠、页脚孤立竖线 `|` 及暗色白金底铅笔图标偏暗问题；(3) 修复 `src/search104.js` 跨字段无分隔误匹配与 `src/json-import.js` 删除曲自动切 `jp_all` 未预热目录缓存的缺陷；(4) 同步更新 11 条滞后历史测试并新增 `v178` 断言。三端 SHA-256 `08b990418200565b06113e6d31c25793de79303c143492c6a7342e39f7e7455a`（无 D1 迁移），已部署生产 Worker `093c8d0a-8ec4-41f5-8e16-f86c4edadc40` 并通过双域名实测。[v178 更新日志](update-logs/UPDATE_LOG_v178.md) · [v178 交接](handovers/HANDOVER_v178.md)

# 开发进度 v177

2026-12-01。响应两轮实机与玩家反馈一次性交付三项核心修复：(1) **暗色模式排行榜全底板清晰可读**：在 `src/clean-ui174.css` 中覆盖旧版亮色 Scheme D 排行榜的深字与浅色徽章规则，暗色简洁模式下全部 5 档底板（无底/银/金/白金/虹）与个人排名横幅上的昵称与主数值改为 `#ffffff` + 轻投影，副文案 `#e2e8f0`，等级/排名/角色名/单曲评级胶囊与 SSS+/AJC 色阶全面暗色高对比适配，通过 Playwright 模拟 5 档真实榜单 4 图目视复检与全站 25 屏 0 异常审计；(2) **恢复经典版 Rating 配色**：移除简洁暗色模式对 `.rating-extreme` / `.rating-label-extreme` 的单色浅紫覆写，浅色沿用经典 `xverse`、暗色在全底板与排行榜完整应用经典暗夜版 CHUNITHM 官方流光梯度；(3) **全曲库乐曲信息四源全面排查修正**：新建幂等脚本 `scripts/repair-song-metadata177.mjs`，交叉比对官方 SEGA `music.json`、CHUNITHM Wiki、otoge-db、Zetaraku 与 SDVX.in，修正国服 92 首常规曲 + 4 首 WE 曲 BPM（含 `Ascension to Heaven` `100→200`、`赤壁、大炎上！！` `120→200` 等）、日服及删除曲 12 首错误/缺失 BPM、全部 14 个历史版本快照（255 处常规 BPM + 15 处 WE BPM + 52 处截断/错位/占位谱师 + 5 处物量修正）、删除曲库 288 张 EXP/MAS/ULT 物量与谱师及 `chartle-slices151.json` 5 处切片 BPM，实现全库 1,993 首曲目 0 缺失 BPM、0 标题/曲师偏差与 0 截断谱师。三端 SHA-256 `5e59112530e062d895e5ffb6b16509ecf6ea6638f5e0981854b64ebe8b4fb8ba`（无 D1 迁移），已部署生产 Worker `66b37e3a-56e8-468c-8691-d2e8cb4542e8` 并通过双域名验活。[v177 更新日志](update-logs/UPDATE_LOG_v177.md) · [v177 交接](handovers/HANDOVER_v177.md)

# 开发进度 v176

2026-12-01。针对简洁版界面实机体验反馈完成两项视觉精细化打磨：(1) **版本称号牌特效简化**：在 `src/clean-ui174.css` 中对全部 `.ver-trophy-fx108`（`Spirit` / `Tribute` / `Legend`）关闭残留的 `verLegendContour108` 彩虹闪烁轮廓与强霓虹多层 `drop-shadow` 光晕，隐藏全部装饰叠层，仅保留极轻单层中性阴影还原干净官方牌面；同步收敛排行榜版本称号胶囊（`.lb-trophy-tag107.ver-fx-*`）、文本称号牌外发光（`.net-title-plate`）与资料预览底框（`.trophy-preview-stage108`）；(2) **静态底板颜色显著增强**：重调简洁模式浅色与暗色两套银/金/白金/虹静态底板渐变与 1.5px 边框色，并降低内层卡片遮罩透明度（浅色 `0.62/0.56`、暗色 `0.36/0.44`），同步覆盖个人主页、排行榜行及个人排名横幅（`.lb-my-banner107`），并强化彩色底板上的文字对比度；经典 11 主题零改动。通过 `v174-clean-ui-browser`（新增 `v176` 版本称号牌断言）、25 屏暗色对比度审计（0 异常、0 运行动画）、全量回归单测及 12 张浅/暗多视口截图验收。三端 SHA-256 `b8f0bd190e733f40512bf0c7fa29ed8cab6890811a1db5aa0860ff3266373128`（无 D1 迁移），已部署生产 Worker `901ce3bb-d602-4b41-82f3-42ae2193c960` 并通过双域名验活。[v176 更新日志](update-logs/UPDATE_LOG_v176.md) · [v176 交接](handovers/HANDOVER_v176.md)

# 开发进度 v175

2026-12-01。针对真机反馈「简洁版界面太卡」及暗色模式下「下一步目标」白底白字等问题完成深度剖析与彻底修复：通过移除 `:root` 否定 `:has()` 失效链、覆写全套 `--ds-* / --glass-* / --ui-*` 底层令牌、按需懒挂载桌面侧栏/移动端抽屉（削减 335 个冗余节点）、启用低动效通道并清零后台动画、将主列改回单次流式 `block` 布局及 rAF 合帧同步，移动端 4× CPU 限速 12 帧滚动由经典版 `867ms` / `v174` `364ms` 降至 **`127ms–141ms`**（帧耗 0.6–15.8ms、运行动画 0 个）；通过深色底座桥接与全量梯度感知对比度审计，修复主页 `.insight-goal`、成绩卡 `article.scorecard`、分类 OP `.subrail`、收藏品 `.title-song` 及全部 16 个工具弹窗的暗色显示问题（25 屏审计 0 项异常）。三端 SHA-256 `02896c256b32b39723e14807c549c0fd4f0ad064a8b333056129191164297400`（无 D1 迁移），已部署生产 Worker `25a270c5-2ca6-4106-bd24-f68c1d3c6710` 并通过双域名验活。[v175 更新日志](update-logs/UPDATE_LOG_v175.md) · [v175 交接](handovers/HANDOVER_v175.md)

# 开发进度 v174

2026-12-01。响应玩家关于视觉略花、入口不够直观的反馈，从头重构一套完全隔离的实验性「简洁版界面」（`src/clean-ui174.js` + `src/clean-ui174.css`）：保持原有 11 套经典主题为默认且零回归，仅在「工具箱」弹窗底部虚线分隔的「实验性」区域提供低显眼切换开关（原生 `<input type="checkbox" switch>` + 降级实现）；简洁模式内以鲸鱼娘图标（`/theme/avatar-blue-whale-reference`）替换字母徽标，提供桌面端 252px 左侧分组导航（主要视图 8 项 + 常用功能 8 项 + 底部常驻「浅色 / 深色 / 自动」切换与「返回经典界面」）、移动端原生 `<dialog>` Scroll-Snap 左滑抽屉、主页 4×2 功能入口矩阵，并在个人主页与排行榜保留调淡后的静态 5 档底板色（关闭全部动效、扫光与背景装饰）。新增 `tests/v174-clean-ui-browser.mjs` 回归测试，三端 SHA-256 `0578f0925f934b2a4626e2c7c5ed0ec15adeac3e920769d5ecd2a7e264092106`（无 D1 迁移），已部署生产 Worker `14ed9ebe-f301-4589-9f98-12cdd17310d6` 并通过全量单测、多视口截图复检与双域名验活。[v174 更新日志](update-logs/UPDATE_LOG_v174.md) · [v174 交接](handovers/HANDOVER_v174.md)

# 开发进度 v173

2026-12-01。完成全曲库别名扩容与全端智能别名搜索升级：交叉比对 maimai DX 多源别名库（匹配 650 首共有曲、清洗导入 1,898 条高共识热门别名）并人工补全 488 首日服 MATE/XVX 独有曲、≥14.5 Boss 曲、国服经典曲与高人气删曲，使内置别名由 974 首 / 1,888 条扩至 1,688 首 / 5,600 条（日服独有曲与 ≥14.5 曲目 100% 覆盖），全库拼音索引扩至 1,843 首（含中文别名拼音）；网页端（乐曲成绩、小游戏自动补全、待打清单、计算器、沙盒、乐曲情报、称号查询、外部数据）与 QQ 机器人统一升级 `searchNorm173` 简繁/假名归一化、多词组合、精准排序及命中/常用别名胶囊展示。三端 SHA-256 `0d459702356aeead30b2c900a91e5a53fdf4efd505fc473ff2dabe1792546073`（无 D1 迁移），已部署生产 Worker `cb02a366-2048-4127-86b4-db40e25f2b1b` 并通过全量单测、浏览器 E2E、多视口截图验收与双域名验活。[v173 更新日志](update-logs/UPDATE_LOG_v173.md) · [v173 交接](handovers/HANDOVER_v173.md)

# 开发进度 v172

2026-12-01。完成 OpenCode `v171` 后半程交接并一次性交付 6 项升级：个人主页虹底 OP 百分比改为连续宝石棱镜彩虹渐变（含 Canvas 同步）；排行榜全 4 榜与后台玩家卡升级方案 D「流光月铂」底板配色；QQ 机器人 5 大猜歌小游戏全面支持多维范围限定（等级/定数/区间/曲风/版本/区服/黑谱，日服版本自动切区）；全部猜歌猜中/揭晓统一发送 `查歌` 乐曲总览卡并紧缩看谱猜歌游玩卡片防竖图刷屏（帮助图升至 `qqbot-help/v172/`）；网页与 QQ 高低擂台作答中隐藏右侧基准定数；网页 Wordle 移除「特征」列。三端 SHA-256 `f51b75352e6458c99738cd60493bd920668566834c76bf346896f66ffbc7558d`（无 D1 迁移），已部署生产 Worker `cdca87e2-c2b6-4c7a-803c-b7ad5c2405dd` 并通过全量单测、Playwright 视觉验收与双域名验活。[v172 更新日志](update-logs/UPDATE_LOG_v172.md) · [v172 交接](handovers/HANDOVER_v172.md)

# 开发进度 v171

2026-12-01。彻底定位并修复待打清单每次操作 2–3 秒卡顿（0ms 乐观 UI + 去除操作后多余 `GET /api/todos` + 有序后台同步与临时 ID 映射 + `POST /api/todos` 单条查重与 `DB.batch` 批量写入 + 修复 `courseRowsForVersion105`/`getTodoSongCatalog166` 缓存穿透，600ms 模拟延迟下全操作 0.4–28.5ms）；完成个人主页、资料预览、导出胶囊与全部 Canvas 导图 5 档底板重构（无底板=方案 A 晶曜冰铂，银/金/白金/虹=方案 D 流光月铂，排行榜保持现状）。三端 SHA-256 `aee656d2449b15934349db38fae3f074125d796d46d36c2b08c68d06c12ef65d`（无 D1 迁移），已部署生产 Worker `02c555d4-2378-49ad-b7f9-541110066921` 并通过双域名实测。[v171 更新日志](update-logs/UPDATE_LOG_v171.md) · [v171 交接](handovers/HANDOVER_v171.md)

# 开发进度 v170

2026-12-01。完成普通称号全站与 Canvas 导图纯白底改版、ULTIMA 称号官方 CHUNITHM-NET 斜纹黑红双翼 + 纯白暖金中心 + 黑字重构，以及「查看乐曲 / 乐曲情报」相关称号按稀有度色阶由低到高（上普通下高级）排序。三端 SHA-256 `32eda3e56b94e117d73ddaffd88551de5b1ee06b9d2804d36ba55a959b3e9707`（无 D1 迁移），已部署生产 Worker `61dac7e3-a03e-4783-94e0-090cb29a9dcb` 并通过双域名实测。[v170 更新日志](update-logs/UPDATE_LOG_v170.md) · [v170 交接](handovers/HANDOVER_v170.md)

# 开发进度 v169

2026-12-01。完成高低擂台限定仅 `MAS`/`ULT` 谱面并新增「好猜 / 标准 / 偏难 / 地狱」4 档猜测难度、移除谱面查看器「精选」快捷行、清理 Wordle 输入框曲目示例，以及 QQ 机器人全套 5 种群内互动猜歌小游戏（`猜歌` 曲绘高清海报、`看谱猜歌` 1:1 `sdvx.in` 实谱海报、`开字母`、`wordle`、`高低擂台` + `小游戏` 菜单，无需绑定、群内共享进度、升级帮助图 `qqbot-help/v169/`）。三端 SHA-256 `431b5838799b07aef4d1f1d021bb6d3dfed2139d4442e60412b775a92d3315a0`（无 D1 迁移），已部署生产 Worker `d13ae0ba-3e71-4a63-b1f8-168c535280ed` 并通过双域名实测。[v169 更新日志](update-logs/UPDATE_LOG_v169.md) · [v169 交接](handovers/HANDOVER_v169.md)

# 开发进度 v168

2026-12-01。完成高低擂台「高 / 相等 / 低」三按钮改版、看谱猜歌 `sdvx.in` 实谱 1:1 零纵向压缩修复、看谱猜歌提示设置条与「我的角色」4 按钮严格单行收口，以及落雪（LXNS）全量称号接口核查（确认仅暴露当前佩戴 `player.trophy`）并在「称号查询」接入云端个人称号清单的准确「已获得 / 未获得」标记。三端 SHA-256 `b3a1d8650a66bf55edf5f29130a2402d0323f7c3a760d1b456d6d75918156111`（无 D1 迁移），已部署生产 Worker `deaf5a25-60ec-483d-ae92-35a8257dbbea` 并通过双域名 390px 实测。[v168 更新日志](update-logs/UPDATE_LOG_v168.md) · [v168 交接](handovers/HANDOVER_v168.md)

# 开发进度 v167

2026-12-01。将猜歌大厅升格为主菜单第 8 项【小游戏】全页展示并把主导航栏重构为单行左右滑动；强化「我的角色」计算器跳转按钮为醒目青靛 CTA「角色升级计算 →」；将乐曲情报、查看歌曲底部相关称号与称号查询统一升级为主页同款金属/宝石称号牌与官方贴图；修复 QQ 机器人 `b30`（含连写、`b30 MAS` 与 `old30`）强制 30 曲输出。三端 SHA-256 `bc460f12e07d4cd49d38b53c04012731a736aceda0deb8af19909c8ff59f1621`（无 D1 迁移），已部署生产 Worker `b0b80e84-6334-4072-ac6e-b61900e20cad` 并完成双域名及 390px 实测。[v167 更新日志](update-logs/UPDATE_LOG_v167.md) · [v167 交接](handovers/HANDOVER_v167.md)

# 开发进度 v166

2026-12-01。完成全站性能深度排查与端到端访问加速（零视觉降级）：统计数据接入紧凑群体键 + L1 预序列化缓存 + Cloudflare Edge Cache/`ETag` + 前端 90s 缓存与预计算排序（线上由 7.1s 冷 / 1.07s 热降至 ~305ms）；待打清单改用 O(1) `prepareFastB50Delta166`（50 曲 `349ms → 3.4ms`，102.6x 提速、0 误差）与局部 DOM 更新；后台管理新增服务端 20s 与前端 25s 缓存、修复 `ensureAdminData107` 阻塞并并行化全部统计查询；静态资源补齐 `ETag`/`304`。同步将 QQ「版本称号」进度导图按「分数列表」旗舰排版与美术风格重构（按等级 LV 分组，保留查询版本称号点亮/灰度头卡）。三端 SHA-256 `b12166d9e74d5e3b35ab7f316912cb1047b498f1066554a898e0f276fb7cefbc`（无 D1 迁移），已部署生产 Worker `aef8299b-9d69-4b64-bfb6-760058919590`。[v166 更新日志](update-logs/UPDATE_LOG_v166.md) · [v166 交接](handovers/HANDOVER_v166.md)

# 开发进度 v165

2026-12-01。修复 `#v105ScopeBar` 在「收藏品进度」「统计数据」「计算器」「排行榜」四个页面意外露出的问题，并将导出图弹窗（「导出定数表」「导出 OP 进度长图」）的「含删除曲」移至「曲库」选择同一水平行、整体收紧排版间距与移动端 2 列控件布局。三端 SHA-256 `9bc9b06e643550cc5805fa7b1234b4febb97d6b97b75bc465c40e5cbf7e901e4`（无 D1 迁移），已部署生产 Worker `296d8a13-1fc4-4ac3-9f20-0efba5f863a9` 并通过双域名 390px 实测。[v165 更新日志](update-logs/UPDATE_LOG_v165.md) · [v165 交接](handovers/HANDOVER_v165.md)

# 开发进度 v164

2026-12-01。完成 11 项功能/体验升级、QQ 机器人版本称号按等级进度图与新版帮助一图流（`qqbot-help/v164/`）、重做 `SUN` 主题并新增官方 `AIR`（浅色）与 `ORIGIN`（暗色）两套历代主题（共 11 套主题）。重点包含：我的角色等级进度快捷跳转、待打清单全流程重构（曲绘搜歌/独立难度/分类徽标/行内改目标/详情返回）、移除排行榜来源角标、修复猜歌大厅 MATE 成绩识别、谱面查看器一键返回、彻底清除看谱猜歌非 `sdvx.in` 模拟谱并新增多策略提示与重抽、等级分数列表美化与 OP 导图 `99.5` 虹极无文字分档、三区服（国服/日服/国际服）精准按区服删除曲与成绩来源筛选，以及全站与页脚零 `↗` 排版收口。三端一致 SHA-256 `bce192d1d2d9768542fa0fbcd91ba9864b16c52e9376dc1ff8e7037582af858b`（无 D1 迁移），已部署生产 Worker `0800c18a-82a1-446d-aea7-c43fd6334b7a` 并完成双域名及线上 `sdvx.in` 实谱看谱猜歌全流程验活。[v164 更新日志](update-logs/UPDATE_LOG_v164.md) · [v164 交接](handovers/HANDOVER_v164.md)

# 开发进度 v163

2026-11-28。查明日服单曲空榜来自旧数据源筛选，线上《OUTRAGE》与《狂命》已有默认 JSON 档案成绩及完整索引。单曲榜已开放导入与同步成绩，移除仅由来源或同步完整度触发的拦截。保留默认档案、默认参与状态、匿名与退出、同一已验证账号绑定去重和分数检查。三类综合榜按原口径处理。撤下《星界のプレアデス》ULT 查看谱面入口，详情保留 15.6 和 2,500 物量。8/8 组专项测试通过。生产 Worker `61791f89-8926-4759-b001-a5b461d666db` 已通过双域名核验并刷新四类榜单。[v163 交接](handovers/HANDOVER_v163.md)

# 开发进度 v162

2026-11-28。已核对 v161 线上基线与 11 月 26 日 SEGA 日服名单。MATE 保留 1,711 首在库普通曲，补录先行解禁的 ULT 后为 6,958 张普通谱，单列 71 张 WORLD'S END。已补全《星界のプレアデス》的情报、谱师、物量和红／紫谱高清图，黑谱可通过实机视频查看。QQ 公开查谱可在国服没有精确匹配时查日服，修复《狂命》与《OUTRAGE》的查谱。已部署生产 Worker `6e78103b-e1f8-4d8d-8bf8-77d2bc9d305e`，双域名验收通过。回归 136/141，剩余为既有断言，详情见 [v162 交接](handovers/HANDOVER_v162.md)。

# 开发进度 v161

2026-11-28。完成日服 CHUNITHM MATE（25000）曲库更新：同步 2026/11/26 新增 9 首曲目（1,702 → 1,711 首、6,958 谱，含 `星界のプレアデス` MAS 13.0 / ULT 15+ 15.6、0 未知定数）、3 张新 WE 谱面曲绘（共新增 12 张官方 WebP 曲绘，全库 1,996 张）、2 处三源核证定数修订（`SQUAD-Phvntom-` EXP 13.3、`Linked Tune` EXP 10.7），同步更新 `sdvxin-charts151.json`、`chunirec-search91.json`、`song-intel158.json`（2,000 首索引 / 2,093 ID，9 首新曲均配齐中日双语情报）及 MATE 专用 R2 缓存前缀。

# 开发进度 v160

2026-11-27。相关称号已加入独立乐曲情报页、手机展开内容及成绩详情，修复历史日服曲库称号漏连，排除常规红/紫/黑同名 AJ 称号及版本全谱 `Spirit / Tribute / Legend` 称号（称号总图鉴完整保留）。站内外站名称与快捷链接已彻底清理。已完成三端构建、数据与移动端 Chrome 验收、生产发布及双域名全量 22 份分片线上核对。[本次交接](handovers/HANDOVER_v160.md)

# 开发进度 v159

2026-11-27。已从线上 v158 接手并发布 v159。国服、日服历史及删除曲共 2,084 个 ID 均有乐曲情报。合并 1,204 条角色同名称号后，白金分类的说明支持按角色名检索。已验证手机端查称号、查曲与成绩详情，三端运行文件一致。[本次交接与验证](handovers/HANDOVER_v159.md)

# 开发进度 v157

2026-11-27。完成三项新功能并直接发布上线生产 Worker `7403841e-2fc1-4deb-bdaa-dc7650c1b7c6`（回滚基线 `v156` `5d01d9d0-2192-4ecd-9e94-3fe9099b228b`，无 D1 迁移，三端一致 SHA-256 `22ab3d48dc168e7f3b75d119a6f3f061375d720365495cc06dc3873b33c7187e`）：(1) 原创曲详情弹窗与谱面查看器新增对应角色故事直达入口（`chunithm-stories139.json` + `maps.json` 覆盖 95%+ 原创曲）；(2) QQ 机器人与网页端全面新增混合 B50 直达查询（`混合b50 mate` / `b 混合` / `混合b30`–`混合b200` + 网页一键切换与工具箱入口）；(3) QQ 机器人与 `/qq-bot` 网页端新增数据源查看、切换、选择与多源合并（`数据源` / `切源` / `合并数据源` / `合并数据源 1+2` / `补全` / `关闭` / 临时 `源:xxx`，严格同账号租户隔离，升级 `qqbot-help/v157/`）。`qqbot132`、`qqbot149-render-browser`、`v139`、`v140`、`v142`、`v146`、`v151` 与多视口截图复核全部通过，双域名线上验活 200 OK。

# 开发进度 v156

2026-11-27。完成四项需求修复与增强并直接上线生产 Worker `5d01d9d0-2192-4ecd-9e94-3fe9099b228b`（回滚基线 `v155` `ea6d33ce-793c-493e-a24f-bd3e8337aa2f`，无 D1 迁移，三端一致 SHA-256 `d6591a74941ae0a821ec4a88347ece8b72bd9c9d9a591cc873a9c1530200bead`）：(1) 修复 `STAR` 与 `PARADISE LOST` 主题下金属/虹底板名片昵称变白不可见及切暗色主题瞬间导航与目标卡片闪白问题；(2) 保留网页端 `unslop155.css` 精修，将全部导出图恢复至 `v154` 经典样式并升级 `qqbot-help/v156/`、`qqbot-version/v156/` 缓存前缀；(3) QQ 机器人支持 `b20`/`b30`/`b40`/`b200` 等自定义分表数量（最高 `B200`）；(4) QQ 机器人达成率排行默认国服曲库+国服定数，支持 `日服曲库`/`日服`/`jp`/`日服+删除曲` 切换日服曲库与日服定数。所有核心单测、QQ 长图渲染（含 `b40`/`b200`）、多视口对比度检查与线上双域名验活全部通过。

# 开发进度 v153

2026-11-27。接手未发布的绑定去重改动，修复重复声明、榜单旧缓存和样本并发写入。已部署生产 Worker `ba179e0f-c881-48ff-aff5-3d80c9af533f`。去重、隐私、刷新、群体样本及三端构建专项通过，完整回归 136/137，剩余一项日服删曲导入断言在 v151 同样失败。生产双域名和五个功能接口通过，旧绑定样本由 3 份归零。见 [v153 更新日志](update-logs/UPDATE_LOG_v153.md) 与 [v153 交接](handovers/HANDOVER_v153.md)。

# 开发进度 v151

2026-11-26。接续 v150 完成六大功能与视觉升级、移动端交互收口及工具箱统一归整，并直接发布生产 Worker `958679fc-8f25-407f-823c-852fbf0f952a`（回滚基线 `ccf1bc57-0a2a-42b4-b2e9-f5b56b7646ee`）：(1) 定数版本新增 `中二节奏2027`（24527，默认首项）与 `中二节奏2026`（23026），并将 `X-VERSE`/`X-VERSE-X` 改为日服同款单版本划分；(2) 上线站内无滚动 3 等分精简指令速查面板并精简 QQ 机器人与自定义分表指令，QQ 分数列表支持「仅已游玩 / 全部谱面」筛选、特定等级细定数 OP 与显式可选全谱面模式；(3) 全面重做「我的 OP / 分类 OP」1440px 长图（6 档渐变 OP + 3D 晶面进度条）并接入网页端；(4) 隐藏「看谱猜歌」入口并将全部 6 项新增功能（导出 OP 图 / 谱面查看 / 猜歌大厅 / 梯度表 / 出勤宾果 / 指令速查）统一收纳进重排后的宽松简洁双列工具箱（移除主页与顶栏多余入口条）；(5) 全站 UI 降噪保留核心立体质感，完成移动端收口（乐曲成绩三按钮同行等宽等高、候补曲移入 B50 下拉框、自定义分表收窄压实）。三端一致 SHA-256 `3ee99aaa8d937df40265cc23218abc04a7b22f9238c08d7803476404bb9412c9`（无 D1 迁移），全量回归 136/136 通过，双域名线上验活通过。见 [v151 更新日志](update-logs/UPDATE_LOG_v151.md) 与 [v151 交接](handovers/HANDOVER_v151.md)。

# 开发进度 v150

2026-11-26。完成 QQ 图片单张长图、B50 和分数列表修复、通用指令面板及 help 更新。全量回归 135/135，面板修订专项通过。生产 Worker `870a7a54-bb08-430f-b94b-1c8be3480475` 已发布，两域名、八张 R2 长图及在线实时渲染通过检查。见 [v150 交接](handovers/HANDOVER_v150.md)。

# 开发进度 v148

2026-11-25。以 v146 布局为准恢复手机谱面筛选栏，完成底部覆盖和滚动隔离修复。九套主题和两种手机宽度通过前后布局比对，全量回归 134/134。生产 Worker `0a4de09a-bf79-4e66-8eff-948cd65a67f8` 已部署并完成双域名验收。详情见 [v148 交接](handovers/HANDOVER_v148.md)。

# 开发进度 v147

2026-11-25。完成 v146 交接核对和移动端筛选弹层修复。九主题、两档移动宽度和触屏边界已通过 Chrome 专项验证。134/134 组回归通过，生产 Worker `ff66299e-9158-4d52-8ff2-5532a10ed80f` 已部署并完成双域名核验。测试、部署和限制见 [v147 更新日志](update-logs/UPDATE_LOG_v147.md)。

# 开发进度 v146

2026-11-25。接续 v145 完成两项功能升级：(1) **自定义分表右上角总 Rating 联动分表均值**（`src/share-export.js`）：自定义分表（`combo`）与混合分表（`mixed30`/`mixed50`）导出顶栏右上角改取当前分表精确 Rating（同步重算 `ratingTier` / `ratingLabel` 并展示 `自定义分表 RATING` / `混合分表 RATING`），保留官方 B50、名片、分数列表与定数表原逻辑不变；(2) **低难度谱面 OP 更高一键筛选与 `Alt+I` 快捷键**（`src/refactor.js`、`src/performance85.js`、`src/page.html`、`src/app.js`、`src/random68.js`、`src/features.js`、`src/features107.js`、`src/arcade-hud141.css`）：新增 WeakMap 缓存的跨普通难度 OP 倒挂索引，提供搜索栏右侧一键切换按钮、筛选面板复选框与可移除芯片、全局 `Alt + I` 快捷键（含自动切页与难度范围暂存还原）以及自定义分表快捷预设。三端一致 SHA-256 `bb83b6cbdbb1afa9e7457c93c2af2415eb04adb0ea701d6c0c014a9b63bee906`（`43,368,413` 字节），133/133 组回归全通过（新增 `tests/v146-custom-rating-op-inversion-browser.mjs`），已发布 Worker `f70cadfa-9b0b-40c1-b46c-851a857189cc`（回滚基线 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，无 D1 迁移）。见 [v146 更新日志](update-logs/UPDATE_LOG_v146.md) 与 [v146 交接](handovers/HANDOVER_v146.md)。

# 开发进度 v145

2026-11-25。接续 v144 完成桌面端个人主页名片两项精准视觉修复（`src/arcade-hud141.css` Section 11E & Section 16）：(1) 取消 `max-width: none !important;`，在 `>=761px` 恢复 `.player-home.compact-profile` 为 `max-width: 760px` 水平居中布局，根治宽屏名片过长与大段空白；(2) 在 `>=961px` 将 `.profile-top` 固定于左右顶角，并通过对称安全通道让 `.top-trophy`（含版本图、纯图、文字板与终焉理论称号）实现水平 `0.0px` + 垂直顶底差 `<= 1.0px` 双轴居中且与左右角标零碰撞（移动/平板零回归）。三端一致 SHA-256 `e21f39704b7f22bafbef6474b3d05600e673c058d2a2cadd965dd133ee604f30`（`43,357,394` 字节），132/132 组回归全绿（新增 `tests/v145-desktop-profile-centering-browser.mjs`），已发布 Worker `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`（回滚基线 `24b70aef-e848-4809-b7d1-f25bf7159e73`，无 D1 迁移）。见 [v145 更新日志](update-logs/UPDATE_LOG_v145.md) 与 [v145 交接](handovers/HANDOVER_v145.md)。

# 开发进度 v144

2026-11-25。接续 v143 完成 4 项修复与体验升级：(1) 移动端（`<=760px`）`nav.tabs` 重构为 12 列 `4+3` 非滚动两行网格（`src/design-system114.css`），彻底根除 Android Chromium 横向滚动层裁剪空栏；(2) 修复 `src/features107.css` 与 `src/share-export.js` 中单等级分数列表导出出现空「预览与保存」下拉框的 `[hidden]` 覆盖 Bug，改为仅在全部等级多页时展示「分页页码」；(3) 主页名片与底板预览上线 **FX 1 棱镜极光双刃扫光 + FX 4 360° 环绕流光能量边框**（`src/arcade-hud141.css` Section 15、`src/refactor.js`、`src/interface85.css`），并清除旧样式 `interface67.css` / `interface68.css` / `possession.css` / `interface76.css` 残留 `!important` 修复副刃静止问题（白金色原样保留，`lowmotion` 0 动画且离屏暂停）；(4) 谱面详情「谱面定数变迁」取消新/旧框拆分，合并为单一完整的 **14 代连贯折线图**（`STAR+` ~ `MATE`）并自动滚动对齐最新代。三端一致 SHA-256 `ecd7bf01936d27f24c469226d97f4261f241d49528a669e545670c484afe384d`（`43,354,303` 字节），131/131 组回归全绿（新增 `tests/v144-nav-export-boardfx-browser.mjs`），已发布 Worker `24b70aef-e848-4809-b7d1-f25bf7159e73`（回滚基线 `8b861014-40a5-498b-8ec0-b73f70ff2471`，无 D1 迁移）。见 [v144 更新日志](update-logs/UPDATE_LOG_v144.md) 与 [v144 交接](handovers/HANDOVER_v144.md)。

# 开发进度 v143

2026-11-25。接续 v142 完成 12 项功能、历史定数补齐、别名搜索、视觉与性能升级：(1) 新增谱面详情双纪元「谱面定数变迁」SVG 折线图（`src/constant-history143-server.js` / `src/constant-history143.js` / `src/constant-history143.css`，新框 10 代 + 旧框 4 代、缺测断线、升降标差、桌面 600px 零裁切与 9 主题适配）；(2) `scripts/backfill-legacy-constants143.py` 纯 HTTP 交叉核证补齐 7 个历史版本共 **1,709 条**缺失定数（10,015 条既有已知谱面 0 分歧，`14500/20000/20500/21000/21500` 达 100.0%，`12500` 达 98.65%、`13500` 达 99.13%）；(3) `src/creator-search103.js` 升级为 50 组谱师（179 单谱覆写）+ 269 组曲师（12 合名单元、55 短词词界护盾与互斥屏蔽）全量别名搜索引擎；(4) `src/arcade-hud141.css` Section 14 为 `ALL AJC` 与 `ALL SSS+` 铭牌打造顶级尊荣双星芒与全息棱镜特效（守住 `award-shine85` 与 `lowmotion` 0 动画契约）；(5) 9 套官方主题全线配置专属水印 `X / M / LMN / SUN / NEW / PL / CRYS / AMZ / STAR`；(6) 分数列表导出新增「全部歌曲 / 仅已游玩」及五色多选难度筛选，定数变化对照表移除「13+ 高难」并升级等级 + 多选难度筛选；(7) 移除故事典藏独立「站点原创 · 大肥鹅」页签并将大肥鹅 6 章故事整合进「特别收录与联动角色」；(8) 演示档案「企鹅神」更名为「全理论值」并升级 `❖ 終焉・全譜面理論制覇 ❖` 称号框，全 8 演示多视口零折行零截断；(9) 修复桌面与移动滚动掉帧（`.scorecard { contain: layout paint }`、移动禁用 6 新主题 1080p 动画层、`rAF` 批处理）及「统计数据」标签栏右侧溢出。三端构建一致性核验（SHA-256 `9b182f2d267b590e2b37156d0719a32443c277fd899129afbf9414aea7870d45`，`43,342,229` 字节，293 静态资产，1,984 曲绘）与 130/130 组全量回归全绿（新增 `tests/v143-level-export-filters.mjs`、`tests/v143-constant-history.mjs`），已发布 Worker `8b861014-40a5-498b-8ec0-b73f70ff2471`（回滚基线 `be102377-ee2d-43ce-b934-045f4f1b6742`，无 D1 迁移）。见 [v143 更新日志](update-logs/UPDATE_LOG_v143.md) 与 [v143 交接](handovers/HANDOVER_v143.md)。

# 开发进度 v142

2026-11-25。接续 v141 完成八大板块功能、视觉与 Cloudflare 成本治理升级：(1) **OP 控制台与分类 OP 旗舰立体视觉重塑**：主进度条加厚至 2.4× 对比副条（总览 `28px`/`24px`、分类卡 `22px`/`19px` vs 副条 `11px`/`10px`）配 3D 圆柱高光与能量辉光；恢复双框斜切铸造立体成就铭牌（桌面 `50px` / 移动 `44px`，全视口保留副标题）；内嵌玻璃副舱配桌面单列宽幅分类卡；移除评级分布 `S+` 项（合并计入 `S` 保持总数守恒）并将「未达 S / 未游玩」并入第 6 格（移动 `3×2` 两行、桌面 `6×1` 一行）。(2) **新增 6 大 CHUNITHM 官方历代主题（共 9 主题）**：从 Wayback 抓取并归档 `releases/CHUNITHM_*_Assets/`，合成 `LUMINOUS`、`SUN`、`NEW`、`CRYSTAL`、`AMAZON`、`STAR`（好莱坞红丝绒剧场暗夜系）共 30 件 WebP 与 6 份独立 CSS（`src/theme-*142.css`），全站 9 主题按 `xvx-mate-lmn-sun-new-pl-crys-amz-star` 精确排序并接入切换器、账号偏好漫游、PNG 导出 `3×3` 九宫格画布、名片制作器与 `/qq-bot`。(3) **新增三版早期历史定数与自动切主题**：新增 `STAR PLUS (12500)`、`AMAZON PLUS (13500)`、`CRYSTAL PLUS (14500)`（合计 6,690 条核证定数、1,250 条未知 `null`，100% ID 匹配、`.7` 进位，审计见 `docs/validation/v142/legacy-archive-audit.json`）；`auto` 模式下切换任意定数版本自动联动对应官方主题。(4) **`WORLD'S END`（WE）全栈支持**：打通落雪 / 水鱼 / CSV / JSON 四源 WE 成绩与汉字/星级读取；筛选器新增默认不勾选的 `WORLD'S END` 且严格隔离于 OP / Rating / B50 / 称号；纯 WE 筛选与分类卡隐藏 OP 主轨；段位进度支持 WE 课题曲（`difficulty: 5`）按 ID 或曲名+汉字精准匹配。(5) **许愿箱去序号/排版修复与 `PARADISE LOST` 暗紫/白块清零**：移除 `#4/#2/#1` 序号，修复 `.social-post-head100 > div` 挤压折行与弹窗吸顶，彻底清零许愿箱正文 `#3d304e`、评论计数浅紫块、展开评论区白块及全站 20+ 处漏网暗紫字与白块。(6) **电脑端全站布局统一、故事典藏左栏修复与工具箱 3 列立体美化**：根治 `#storyArchiveDialog139` 左栏溢出截半与纵向塌陷；锁定 `#versionPage` 4 收藏品按钮坐标；拉回 `↓ 降序` 按钮并统一 6 大页面工具栏；`#toolboxDialog` 桌面端升级 3 列立体玻璃工具卡 + 内嵌快捷 Dock。(7) **单曲排行榜改为每日 `00:00`（UTC+8）刷新**：`SONG_LEADERBOARD_REFRESH_HOUR=0` 并同步前后端文案与定时回归。(8) **Cloudflare 2026-12-01 计费调研与 P0+P1 成本优化**：产出 `docs/CLOUDFLARE_COST_AUDIT_2026.md` 与 `docs/CLOUDFLARE_OPTIMIZATION_REPORT_v142.md`；关闭全量 `invocation_logs`（`head_sampling_rate: 0.1`、`traces: false`、`limits.cpu_ms: 10000`），释放 `/_jackets/*` 与 `/_bundled/*` 走免费 Static Assets，公告轮询退避至 45s（缓存 30s + 发布即刻失效）、访问心跳放宽至 5 分钟；已执行生产 D1 迁移 `0015_cf_cost_opt142.sql`（3 树同步 `drizzle/0017_cf_cost_opt142.sql`、`deploy/standalone/drizzle/0017_cf_cost_opt142.sql`）删冗余索引 `idx_lb_charts107`、建局部索引 `idx_sample_charts_low_score142`、零变动跳过重写并压缩历史快照，D1 体积由 `475.10 MB` 降至 `449.90 MB`（bookmark `000005c9-00000035-0000512e-ae501ac40c992df80985d68e630b9397`）。三端构建一致性核验（SHA-256 `b46a3d77f847f005876681e8f21e98b9e4d04dd27a27c34035f1164181a74c91`，`43,087,142` 字节，293 静态资产）与 128/128 组全量回归全绿（新增 `tests/v142-worlds-end.mjs`、`tests/v142-grand-visual-hierarchy-browser.mjs`），已发布 Worker `be102377-ee2d-43ce-b934-045f4f1b6742`（回滚基线 `fcf905c9-9867-46a6-9f4c-576568a08a78`）。见 [v142 更新日志](update-logs/UPDATE_LOG_v142.md) 与 [v142 交接](handovers/HANDOVER_v142.md)。

# 开发进度 v141

2026-11-25。接续 v140 完成两项核心修复与视觉重构：(1) 彻底根治手机端老用户看不见新增角色故事（`七海 あおい／夢の合わさる場所で` 11 话 & 大肥鹅 6 章）的缓存毒化 Bug——针对 `src/features105.js` `buildRev105()` 困在私有 IIFE 内导致 `src/story-archive139.js` 回退 `/asset/chunithm-story-index?v=139` 并被 `src/server.js` 7 天 `max-age=604800` 与 IndexedDB 锁死的根因，实施四重根治：`scripts/compose.mjs` 计算 `chunithm-stories139.json` 内容哈希 `storyRevision`（`5a1a3945a93bd16b`）注入前端 `CLIENT_ASSET_REVS141` 自动切换全新 URL；`src/server.js` 对 `/asset/chunithm-stor*` 实施版本校验缓存（匹配当前 `storyRevision` 返回 `immutable`，旧版本/无参返回 `no-store`）；`src/features105.js` 暴露全局 `window.buildRev105` 并补齐 `_fresh` 强刷；`src/story-archive139.js` 加入陈旧索引自动自愈重拉、取消 `catch{}` 静默吞错（改为显式报错与重试按钮）及 `paintSeq` 异步竞态防护。(2) 新建 `src/arcade-hud141.css` 实施全站三主题（`X-VERSE-X`、`MATE`、`PARADISE LOST`）SEGA 官方街机 HUD 视觉重构：重塑 `#achievementConsole` 6 档 `.op-pct-tone128` 金属/宝石渐变（零描边无阴影）、将 `.op-next-goal` 升级为带 3px 主题竖条的 `8px` 圆角内嵌磨砂 HUD 槽并重构 `.op-scope-comparison`；修复 `src/record.css:4` 污染 `.award-plaque > span` 泥土黄 `#b69a50` 及 `src/possession.css:547` 锁死 `max-width: 126px` 裁切桌面 `ALL SSS / ALL SSS+` 铭牌并重塑紧凑切角街机金属牌；升级 `.gem-bar` 为带 `10%` 精微刻度的棱镜切角光轨（保留 `prism-wash-gpu85 1.5s` / `award-shine85` / `lowmotion` 契约）；达成标记与评级分布升级高密度水晶数据磁贴（移动端评级 `3 列 × 2 行`、等级卡高度由 `~585px` 压实至 `~370px` 一屏可见 2 张+；桌面 `#categoryCards.composite-groups` 2 列双栏网格并修复 `.rail-empty` 右飘收缩）；`X-VERSE-X` 与 `PARADISE LOST` 移动端启用官方竖屏原图（`/theme/art-xvx-mobile`、`/theme/art-paradiselost-mobile`），`MATE` 全面确立柠檬暖黄 `#ffcf25` + 电光青 `#00a8ba` + 珊瑚蜜桃 `#ff6b6b` + 深绀字墨 `#232036` 电音色系与卡片顶 3px 动感斜纹并清扫全站冷紫，`PARADISE LOST` 清零全站低对比暗紫与残留浅白块（含【我的角色】`tier-normal`、内联目标编辑器、筛选面板与账号弹窗）并优化 `ALL SSS` 香槟暗铂区分度；同步优化 `#storyArchiveDialog139` 移动端搜索+筛选同行网格、不截断章节标签与三主题 `lowmotion` 静态晶瓷表面。三端构建一致性核验（SHA-256 `0e03027db28c9787ee21bbc69cae8b8f2a3d4aab4cad1a71be43c8f7288d556a`，`39,326,345` 字节）与 126/126 组全量回归一次性全绿（新增 `tests/v141-arcade-hud-stories-browser.mjs`），已发布 Worker `fcf905c9-9867-46a6-9f4c-576568a08a78`（回滚基线 `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`，无 D1 迁移）。见 [v141 更新日志](update-logs/UPDATE_LOG_v141.md) 与 [v141 交接](handovers/HANDOVER_v141.md)。

# 开发进度 v140

2026-11-25。接续已补齐文档的 v139 完成五项核心修复与扩充：(1) 修复 `.net-chara-stage137` 与 `.story-chara-artbox139` 隐式 Grid 行高撑破造成的竖版全身立绘底部断腿裁切，解耦半透明白衬底至 `::before`，并上线无损视觉脊柱居中引擎 `alignFullBodyCharacter140`（`spineCenterX` + 上半身 Alpha 质心 + `sessionStorage` 持久缓存）；(2) 抓取并逐话完整精译补齐全部 181 篇缺失的独立官方角色故事（新增 1,596 话，归档于 `docs/stories-supplement/`），使官方故事总量由 `223` 篇增至 `404` 篇（657 名官方角色中 620 名具备完整中文故事，`label_id !== "99"` 缺口归零，含 `七海 葵` 11 话及 80 项跨卡/异名映射），继续全量剥离至 `env.ASSETS` 边缘静态分片；(3) 修复无 `gameId` 头像默认落入 `id: 0` 导致大肥鹅误匹配 SEGA 中二企鹅十周年页的 Bug，创作 6 章（3,705 字）原创故事《深海查分志》（作者 `DeepChuni`），独立存放于 `siteOriginals` 与 `deepchuni-original` 分片并严格隔离于官方 11 大世界观/657 名官方角色；(4) 修复 `#storyArchiveDialog139` 移动端 `<header>` 命中全局吸顶规则引发的滚动叠字与 `.story-wv-rail139` 高度压缩，重构为 Flex Column 固定顶栏 + `#storyShellBody139` 独立滚动；(5) 移除全站 `.op-pct-tone128` 与 `.score-sss` 的 `-webkit-text-stroke` 空心棕边，单曲榜 `SSS` 升级为耀金→玫红→紫晶极光渐变配 `.lb-grade-pill139` 珠光微胶囊，`#toolboxDialog` 还原全视口紧凑 2 列一行展示全部 16 项工具，并补齐 v139 遗留记录与 `docs/DEV_TOOLKIT.md`。三端构建一致性核验（SHA-256 `5edded08ebf9daaabab193382406005dcbe04b6e36bd661548d589612f34ac7e`）、125/125 组全量自动化测试（含新增 `tests/v140-chara-stories-ui-browser.mjs`）及双域名 390px/1440px 生产实测通过，已发布 Worker `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`（回滚基线 `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`，无 D1 迁移）。见 [v140 更新日志](update-logs/UPDATE_LOG_v140.md) 与 [v140 交接](handovers/HANDOVER_v140.md)。

# 开发进度 v139

2026-11-24。接续 v138 完成全站系统化街机美学重构（B50 模拟沙盒、`/qq-bot` 三主题绑定页、工具箱、排行榜金属铭牌）、无用装饰性 Emoji 清扫与【我的角色】冗余提示文案移除、【我的角色】严格居中大幅放大完整全身立绘（`396px` / `342px`）及【选择角色】、CHUNITHM 11 大世界观与 657 名角色 / 223 篇中文故事全量分片移植（挂载【我的角色】与【工具箱】）、`X-VERSE-X` 与 `PARADISE LOST` 双主题深度调优及紫字对比度修复、前后端全链路加载提速（消除 `sources.payload` 扫描、内置全量 974 首国/日服别名、`ETag/304` + IndexedDB 缓存、消除 `setRows()` 二次重算），以及【同分段数据对比 → 外部数据对比】切换为 `玩家拟合 Rating + 0.1` 分段并隐藏计算细节与分段下拉框。三端构建一致性核验（SHA-256 `c7267d46759cf9b65fe326d2d452cb52e1e737351112ee5c61f8b8bace20c410`）、124/124 组自动化测试及双域名生产实测通过，已发布 Worker `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`。见 [v139 更新日志](update-logs/UPDATE_LOG_v139.md) 与 [v139 交接](handovers/HANDOVER_v139.md)。

# 开发进度 v138

2026-11-24。接续 v137 完成项目交接与三项升级：(1) 大头头像（`/theme/:id?head=1` 优先官方 CHUNITHM-NET 角色大头图标，无大头全身立绘精准定位头脸偏中间）严格收束于名片头像（主页、侧栏、资料预览、导出名片/分表/分数列表）与排行榜头像（四榜、我的排名、上榜设置），收藏品进度【我的角色】与 Avatar 角色库列表完整展示全身立绘；(2) 核实落雪 API 仅返回当前装备角色等级，落雪源在【我的角色】仅保留当前装备角色并补齐刷新装备角色的 D1 持久化；(3) 重构【同分段数据对比】外部对比口径（同段中位数基准 + 国服 16.5+ 新曲池自适应分段校准与手动分段选择器 + IQR/百分位排位对称筛选）。三端构建一致性核验（SHA-256 `2da045f0460649d8cffc5c6b6f180a62f5098a4f27a007917c51c9d73278aecc`）、123/123 组全量自动化测试及双域名生产实测通过，已发布 Worker `a2a061e6-67bf-4056-959a-9b7336076436`，无数据库迁移。见 [v138 更新日志](update-logs/UPDATE_LOG_v138.md) 与 [v138 交接](handovers/HANDOVER_v138.md)。

# 开发进度 v137

2026-11-24。接续 v136 完成项目交接、PARADISE LOST 角色等级榜有色底板高对比修复、四大排行榜视觉统一、「同分段数据对比」更名、全站 D1 598 份有效样本与站外同分段偏差定量核查，以及收藏品进度 CHUNITHM-NET 风格「我的角色」（7 档等级底色框、落雪角色接口按需同步与原生 JSON 角色导入）。三端构建一致性核验（SHA-256 `3cc4883f546eaeafd90b7e15bcebb239dc01b15b3d9902f28d415062a4d9f952`）及桌面/移动端三主题回归通过，已发布 Worker `e57a7684-615a-46b7-b16d-bf6868d676a3` 并通过双域名核验，无数据库迁移。见 [v137 更新日志](update-logs/UPDATE_LOG_v137.md) 与 [v137 交接](handovers/HANDOVER_v137.md)。

# 开发进度 v136

2026-11-24。独立处理主榜整点和单曲榜每日快照。已核对跨午夜、04:00 和普通整点的缓存周期，部署和在线证据见 [v136 更新日志](update-logs/UPDATE_LOG_v136.md)。

# 开发进度 v135

2026-11-24。修改排行榜刷新时段，新增 Cloudflare 定时预生成，并切换日榜缓存版本。移动端页脚紧凑排为一行。发布状态、在线榜单快照和定时配置见 [部署状态](DEPLOYMENT_STATUS_v272.json) 与 [更新日志](update-logs/UPDATE_LOG_v135.md)。

# 开发进度 v134

2026-11-24。修复 v133 在 Cloudflare Workers 使用不支持的重定向选项造成的发送失败。已构建并发布 Worker `9e92bc66-6c40-4d4c-ac5e-c67ef28d7aeb`。腾讯接口成功接收两条真实群回复，分别为定数表和鸟加率。见 [更新日志](update-logs/UPDATE_LOG_v134.md)、[交接](handovers/HANDOVER_v134.md)。

# 开发进度 v133

QQ 控制台已保存并重新加载验证群聊与私聊各 10 条指令、私聊底部 5 个菜单，以及两项消息订阅。服务端支持 QQ 指令面板的无空格写法。发布版本为 `5ea6720d-57af-4e2f-a0cc-4e9f7f6913e9`。机器人专项测试和发行核验通过，等待真实 QQ 会话复测。见 [更新日志](update-logs/UPDATE_LOG_v133.md) 和 [交接](handovers/HANDOVER_v133.md)。

# 开发进度 v132

2026-11-23。从 v131 接续。新增 QQ 群聊机器人和站内绑定页面。部署到生产 Worker 并通过 QQ 官方回调签名校验。数据库仅新增绑定、临时挑战与消息去重表。真实群内收发待群管理员添加机器人后验证。见 [更新日志](update-logs/UPDATE_LOG_v132.md)、[交接](handovers/HANDOVER_v132.md) 和 [云端部署](../deployment/CLOUDFLARE_v132.md)。

# 开发进度 v131

2026-11-23。从 v130 接续。增加角色等级榜昵称与装备角色头像。已发布 `5f6a239f-550e-47a7-a858-9ae1d5c8c300`，通过两个正式域名与移动端验证。118 组回归通过，首次 ChuniSupport 正式刷新更新 512 张谱面。本批无数据库迁移。见 [更新日志](update-logs/UPDATE_LOG_v131.md)。

# 开发进度 v130

2026-11-23。已完成低阶底板、自动段位、外部曲目详情与移除提示文案。已接入角色等级榜和 ChuniSupport 数据更新工作流，沿用生产 D1 和私有 R2，无数据库迁移。见 [更新日志](update-logs/UPDATE_LOG_v130.md)、[交接文档](handovers/HANDOVER_v130.md) 和 [部署说明](../deployment/CLOUDFLARE_v130.md)。

# 开发进度 v129

2026-11-23。从本地 v128 源码继续开发。使用本地公开统计快照复现 ZegalltA MASTER 的均分和评级率混用问题，并核对修复后的结果。全等级分数列表在 390 像素宽的移动端通过两种排序、换页和 PNG 下载验证。本地 Cloudflare 构建与独立版的运行文件一致，SHA-256 `0c46c8b0ac2d63717f215917600df4e98034e10b702036a891eceab7a893f1d4`。已发布 `16af8487-7095-4225-8a4c-03f310510c69`，通过双域名版本核验和正式站移动端验收，无数据库迁移。见 [更新日志](update-logs/UPDATE_LOG_v129.md)、[交接文档](handovers/HANDOVER_v129.md) 和 [构建说明](../deployment/STANDALONE_v129.md)。

# 开发进度 v128

2026-11-22。已按 v127 本地构建衔接 v126 交接。统计大表、分类 OP、称号判定、成绩动画及三主题主界面已完成优化。整套 114 组回归通过；320、390、1440 像素三个宽度下核对七个主页面和全部主题。构建及静态资源一致性通过（SHA-256 `3ca2561f048ee5ad649f29db35b2b4402dd92be5f932c6811f97365b1f261741`），已发布 `258e0ba8-26c0-4a7d-991b-ab91a9ae65d8` 至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 并通过线上验收。详见 [更新日志](update-logs/UPDATE_LOG_v128.md) 和 [交接文档](handovers/HANDOVER_v128.md)。

# 开发进度 v126

2026-11-22。接续线上 v125（Workers 新域名 `https://deepchuni.qimusi.workers.dev/` 与 `https://deepchuni.xyz/`）完成三大系统性升级：(1) **制作名片官方 SEGA 素材化与全角色透明**：从 `chunithm.sega.jp/profile-maker/card/` 完整引入 77 枚官方贴图（14 音符/31 对战段位/12 高清段位/20 气泡）并全面替换自绘音符（不在音符上写任何文字），配件选择器升级为 4 列棋盘缩略图网格；清除默认企鹅头像及名片左上角白底框并启用边缘泛洪自动透明与纯透明半身裁切，确保名片内所有角色均无白底；(2) **定数表图片导出与分数列表美化**：在「乐曲成绩」新增「导出定数表」（`#exportConstantTable126`），支持按国服/日服/日服+删除曲、全 11 个定数版本（含 `PARADISE LOST` 等历史版本）与任意等级导出 `1920px` 高清定数矩阵图（支持可选叠加个人成绩/点灯）；同步重绘美化「导出分数列表」卡片与顶栏 KPI 视觉排版；(3) **统计数据板块系统重构与真实 B50 合并外部雷达**：彻底去除 `#communityPage` 大白板底色，重构为三主题通透磨砂玻璃遥测界面（桌面 6 列防裁切累计评级与粘性实底列、移动难度色条卡片与彩色微进度条评级磁贴）；将 ChuniSupport 快照从 304 张扩充至 512 张热门谱面并修复混合统计排序与跨曲库匹配，首页 50/50 均清晰展示 ChuniSupport 平均分；将同分强弱雷达的 `chunirec 同分段对比` 升级为「外部数据同分段对比」，合并 `ChuniSupport + chunirec` 双源同分段数据并严格按玩家**真实官方 B50 Rating（Old 30 + New 20，而非拟合 B50）**匹配分段。112/112 组全量回归、多视口目视验收及双域名线上实测全部通过，三端 SHA-256 `5fc8477112d865b5be48946f655ed43ec5edd60f99f84360891c608afd9ccc7d`，已发布 `7793e776-eacb-499b-9c73-21527901bd57`。详见 [UPDATE_LOG_v126.md](update-logs/UPDATE_LOG_v126.md)。

# 部署记录 v125 · Workers 子域名调整

2026-11-22。已在 Cloudflare 控制台将 Workers 子域名改为 `qimusi.workers.dev`。账号设置和 `deepchuni` 的默认路由均核对通过。新地址与正式站首页已通过 HTTPS 检查，旧地址在两个公共 DNS 服务上均返回域名不存在。截图见 [控制台记录](../validation/cloudflare-qimusi.jpg)。

# 开发进度 v125

2026-11-22。接续线上 v124 完成三项核心视觉与功能重构：(1) 重新设计与微调主页个人名片排版（`src/design-system114.css`）：修正头像为严格 1:1 正方形，在左侧身份区与右侧 Rating 区之间加入柔和渐变竖向分割线，Rating 切换比例数字与全列居中消除首位 `1` 左偏错觉并按 `94:46` 原比例再次放大官方 SEGA 段位图标（桌面 `36px` / 移动 `33px` / 窄屏 `28px`，相对 Rating 偏差 `0.00px`），OP 百分比放入与上方统一的半透明磨砂数值带并收紧 `%` 间距，移动端下一档 OP 左右对称分布；(2) 系统性重构「制作名片」工作室（`src/profile-card-maker.js`、`src/profile-card-art.js`、`src/profile-card-maker.css`）：移动端顶部吸顶实时画布、桌面 `1140px` 宽幅双栏工作台、图标化 6 栏分段条、三主题预览卡、色点色板与配件快捷芯片、3×3 十字方向键（含居中 `◎`）与完整图层排序/复制/归零、智能防重叠落点及三主题暗色适配，同步全面升级 1280×720 成图画质（金属切角对战段位、街机原味音符贴纸、无接缝投影对话气泡与更大居中段位）；(3) 将「地图奖励与课题曲」接入【收藏品进度】新增独立子栏「地图奖励」（`#versionMapHost125`）。112/112 组全量回归、多视口目视验收及正式站实测通过，三端 SHA-256 `d356623a5f3e90e75c2441e52adbff17d7123ae3cc05362fa1e213c238012495`，已发布 `81b73d31-94ea-4c5b-ba7d-ee086b13aa11`。详见 [UPDATE_LOG_v125.md](update-logs/UPDATE_LOG_v125.md)。

# 开发进度 v124

2026-11-22。以 v123 为基线完成名片多图层、背景、样式和分享，调整分表主题、收藏品进度和演示主页。三端校验、112/112 组回归及正式站移动端验收通过，已发布至 deepchuni.xyz。详见 [更新日志](update-logs/UPDATE_LOG_v124.md)。

# 开发进度 v123

2026-11-22。以 v122 为基线完成主页好友码和等级遮罩对齐，以及工具箱自制名片。专项浏览器验收、三端构建校验及 112/112 组回归通过。已发布至 deepchuni.xyz，390 px 访客模式通过自制名片流程。见 [更新日志](update-logs/UPDATE_LOG_v123.md) 与 [正式站验收](../validation/v123/online-card-maker.json)。

# 开发进度 v122

2026-11-22。接续 v121，完成主页 Rating 档位、数值与段位徽标的垂直排版，以及定数版本与段位列表的降序排列。浏览器验证 12 种名片布局、4 种段位网格与 5 个定数选择器。三端构建校验和 111/111 组全量回归通过。已发布至 deepchuni.xyz，正式站的静态文件指纹和 390 px 访客模式验收均通过。见 [更新日志](update-logs/UPDATE_LOG_v122.md) 和 [正式站验收](../validation/v122/online-check.json)。

# 开发进度 v121

2026-11-22。接续线上 v120，完成四项细节视觉与名片排版精修（`src/design-system114.css`）：(1) 修复 `PARADISE LOST`/`MATE` 下 `.selected span` 选择器误命中 `#versionPage .trophy-card.selected` 内部动效层导致点击版本称号后贴图被暗色遮罩盖住的问题，并修正下方所选版本横幅扫光遮罩偏移及暗色文案对比度；(2) 移除个人主页名片「编辑资料」「同步成绩」按钮上方的横细线（`.profile-actions` `border-top: 0`）以及 `PARADISE LOST` 金属底板「下一档 OP」行背后多余的半透明白条；(3) 缩小主页玩家等级徽章尺寸并将 SEGA 官方段位图标与等级徽章、眼睛开关锁定在同一水平行不换行；(4) 锁定等级显示态与隐藏态等高，实测 `390×844`（`344.9px`）、`360×800`（`337.3px`）、`1440×900`（`342.4px`）切换隐藏/显示名片高度零抖动（`0.00px`）。111/111 组全量回归、Playwright 多视口目视验收及线上 200 核验全部通过，三端 SHA-256 `6b25cdb411b0bf64c1dcb51365b15308af189513d8a8d58884890f61c9dc2ee0`，已发布 `acb41481-b25e-451f-96ae-e2114cfcadd3`。见 [UPDATE_LOG_v121.md](update-logs/UPDATE_LOG_v121.md)。

# 开发进度 v120

2026-11-22。以 v119 为基线完成六项核心体验与精准计算升级：(1) 彻底修复 `PARADISE LOST` 暗色主题下排行榜无底板行名字/排名框/等级标签隐形、`#toolboxDialog` 等 25+ ID 弹窗白底与隐形标题、计算器/段位摘要暗字以及 `OVER POWER` 控制台双层重叠 `PL` 水印；(2) 接入 `PARADISE LOST`（`15500`）官方单曲 Rating 完整分段公式（SSS `1,007,500` 封顶 `+2.00`、`800,000` 以下归零、0.01 向下截断，全链路覆盖主页/列表/计算器/反查/沙盒/导出）及官方 9 档 Rating 颜色（`15.00+` 经典街机虹色【虹】）；(3) 重构 B50 PNG 导出为紧凑高冲击力排版（`138×138` 大封面、`34px` 分数、原生 1:1 `132×24` SEGA 评级与点灯双徽章、`35px` 全幅彩虹 Rating、外距与卡距收窄并修复导出工坊切换 `PARADISE LOST` 主题回退 Bug）；(4) 角色等级计算器新增界限突破所需普通企鹅（含小企鹅/企鹅魂折算）与虹企鹅数量估算；(5) 引入 12 枚 SEGA 官方 `94×46` 分层段位+缎带图标，装备至个人主页、资料编辑器与导出名片，并在「版本进度」新增「段位进度」子页签与 6 档官方段位图标总览条。111/111 组全量回归、Playwright 双视口对比度与导出目视验收及线上 200 校验全部通过，三端 SHA-256 `44c25c199dd763151fd295a8929087a0fffa8d96726e0b1be044adc89d0da2c3`，已发布 `3adb5b8d-1ae1-48d6-82cc-426692ff05f8`。见 [UPDATE_LOG_v120.md](update-logs/UPDATE_LOG_v120.md)。

# 开发进度 v119

2026-11-22。以 v118 为基线接入 5 个早期日服曲库和对应定数。按 SEGA 同版在库档案锁定曲目与难度，补录已查证的最后批次，统一成绩、分类 OP、分表和导出使用的历史范围。PARADISE LOST 的 3,572 张普通谱面均有定数。其余版本有 510 条 ADVANCED／EXPERT 精确值待核实。111 组回归、七组正式站曲库接口核对和正式站移动端验收均通过。已发布 `391cb756-2cb2-4b48-9046-b78638e79c00`。来源与验收见 [UPDATE_LOG_v119.md](update-logs/UPDATE_LOG_v119.md) 和 [v119 核对记录](../validation/v119/legacy-archive-audit.json)。

# 开发进度 v118

2026-11-22。接续线上 v117，针对 `PARADISE LOST` 暗色背景上各功能大白卡片视觉割裂的问题，将 `body[data-art-theme="paradiselost"]` 整体重构为 DeepChuni 首套 **旗舰级深色烟熏黑曜石玻璃（Smoked Obsidian Glass × 霓虹翡翠 `#34f5b5` × 皇家紫 `#b57cff` × 酸性青黄 `#e6f028`）** 主题：重写全站 `--ds-*` 与 `--glass-*` 暗黑令牌，彻底清除 `OVER POWER` 控制台、分类 OP 折叠卡（`PL` 水印取代 `X`、暗黑金属成就铭牌）、统计数据桌面表/移动卡、同分强弱雷达、B50 成绩卡、桌面侧边栏、版本进度、计算器、无底板排行榜、页脚 `.record-end` 与 15+ 弹窗（含导出工坊）的全部白底卡片，同时完整保留个人主页与排行榜上 SEGA 原生 `银/金/白金/虹` 金属底板质感并同步升级 `动效 OFF` 静态黑曜石瓷面与 `PARADISE LOST` 深色 B50/名片/分数列表 PNG 海报导出。经 18 场景桌面/移动自动化白块检测（全 **0 white slabs**）、`X-VERSE-X`/`MATE` 零回归目视校验与 109/109 组回归通过，三端 SHA-256 `9b00e67c22864aa7818f727e1fde4c4a3a4a3d7fca0078e6278785d2c737c729`，已发布 `a924789b-19f3-4ffa-99cd-a5717ed504d3`。见 [UPDATE_LOG_v118.md](update-logs/UPDATE_LOG_v118.md)。

# 开发进度 v117

2026-11-22。接续线上 v116，完成两项交付：(1) 依照 Bilibili 网页背景获取流程从 Internet Archive Wayback Machine 追溯 SEGA `chunithm.sega.jp` 官方 PARADISE LOST 运行期（2021-05 ~ 2021-11）快照，整理并校验打包 **81 件原生官方无损/原分辨率素材**（暗色故障涂鸦无缝底图、上下翡翠/皇家紫斜纹、3 色墨渍喷溅、20 帧涂鸦飞线雪碧图、官方 Logo、5 人透明主视觉立绘与全站 UI 部件）及 **2 套离线动态 HTML 壁纸**（兼容 Lively Wallpaper / Wallpaper Engine），归档至 `releases/CHUNITHM_PARADISE_LOST_Assets/` 与 `releases/CHUNITHM_PARADISE_LOST_Assets_2026-11-22.zip`（`5.07 MB`，SHA-256 `492c4e54624f1f92724c5e9258bfa72744e5386040ae1f38abffb2d3e74b6795`）；(2) 将 **`PARADISE LOST` (`paradiselost`)** 装备为 DeepChuni 第三大一等官方主题（支持工具栏/外观设置双入口切换与云端偏好漫游、黑曜石故障风顶栏与原比例霓虹 Logo、翡翠紫霓虹高对比控件与薄荷晶瓷卡片、桌面 GPU 墨渍/飞线叠层、全量 `动效 OFF` 零动画静态晶感适配，以及 B50 / 名片 / 分数列表 PNG 导出三主题海报支持）。109/109 组回归、三端 SHA-256（`a42fe49f7ba160ef6177cf4003e9aacde26ae5b5fc16423916e05e944d62b18d`）、多视口截图与线上 200 验收全部通过，已发布 `4ed429f8-dc8d-4f4e-ab03-0693242bddc4`。见 [UPDATE_LOG_v117.md](update-logs/UPDATE_LOG_v117.md)。

# 开发进度 v116

2026-11-21。接续线上 v115，完成三项核心优化与修复：(1) 全面重构全站 `动效 OFF`（`body.lowmotion` 与 `prefers-reduced-motion: reduce`）静态晶感视觉（清除五档玩家主页底板凝固白光斜杠、版本图片称号 `TRIBUTE/SPIRIT/LEGEND` 白色扫光漂白与静止星芒、分类 OP 进度条/铭牌/排行榜静止白斑，统一高清晰度无模糊静态晶瓷表面与长标题省略号截断）；(2) 修复 `design-system114.css` 中性按钮 6 重 `:not(...)` 高权重规则压掉全站选中/按下态的漏洞，为同分强弱雷达、排行榜、段位认定、待打清单、推分分析、外部数据、许愿箱、未解禁谱面与移动端纯国服开关恢复高对比双主题激活形态并补齐 `aria-pressed` / `aria-selected`；(3) 修复大体积 CHUNITHM JSON（`>= 500 KB`）走 Blob Web Worker 导入时报错 `equippedCharacterLevel is not defined` 的故障，同时从原生导出自动解析 `reincarnationNum` 与 `userCharacterList` 装备角色等级并在云端导入保存时保留 `character` 字段。109/109 组全量回归、多视口双主题截图目视验收及真实 1.81 MB `chusan_57291325_exported(1).json` 端到端导入验证全部通过，三端 SHA-256 `cb9019f8ed0a1293cef6d10ad7e6b518b55459560eed8b2147cd662a226119ef`，已发布 `88f45df5-db7f-4029-ae0d-390995ac5368`。见 [UPDATE_LOG_v116.md](update-logs/UPDATE_LOG_v116.md)。

# 开发进度 v115

2026-11-21。接续线上 v114，移除设置与账号中心「外观」按钮 Emoji；修复 `/admin` 移动端用户详情弹窗「关闭」按钮竖排折行及玩家资料卡名称/称号被压成单字竖排的显示故障（重构为移动端 2 行满宽栅格 + 通栏磨砂 Rating 条）；按主站 Light Arcade Crystal 视觉体系系统性重构美化整个后台管理系统；在后台全面显示并追踪匿名用户（用户列表标注匿名代号/不参与排名/隐藏等级、详情弹窗新增隐私与匿名头像卡片、新增「榜单与匿名」独立栏目提供 OP/Rating 榜 Top 100 实名透视与匿名心愿评论追踪）；大幅扩展后台多维高级查询能力（隐私/底板/样本状态/活跃度/Rating 区间/谱面数/QQ/8 项排序/CSV 导出，以及样本、审计日志与成绩弹窗筛选）。109/109 组全量回归与双端 Playwright 目视验收通过，三端 SHA-256 `79c44cb27ff06bfbfcba1be3b593dd4f34ea51ed7ffce292a9f837e86de8305b`，已发布 `28123d56-9d04-4db0-88ce-22900c55523e`。见 [UPDATE_LOG_v115.md](update-logs/UPDATE_LOG_v115.md)。

# 开发进度 v114

2026-11-21。接续线上 v113，新增统一 Light Arcade Crystal 双主题设计系统 `src/design-system114.css`（完成 MATE 彻底去紫、官方评级徽章 `5.5:1` 零拉伸、桌面主页 B30/N20 摘要防截断、版本进度选中卡片去三白框、移动端计算器 7 位分数输入扩容、外部数据移动端下拉防裁切及单数据源工具条紧凑化）；在 B50 工具栏新增双端直选定数版本切换器 `#b50ConstantVersion114` 并全链路落实历史版本曲目严格截至 `(r.chartVersion ?? r.version) <= scope.version`（覆盖官方 B50/B30、混合 B30/B50、自定义分表与 PNG 导出）；将自定义分表 9 枚快捷预设与 30/50 首切换折叠进「多维组合」抽屉；修复「仅看纯国服」切换曲库/定数后残留高亮及手工录入拒收 `id = 0`（《天体観測》）的逻辑漏洞。109/109 组全量回归与双主题多视口截图验收全部通过，三端 SHA-256 `79b9fffd03a9ba57913673e16b4f0aa034e16a7dd577892226ffacc27b8195d8`，已发布 `4c2019a7-b118-4f9e-b483-709a86dd9df7`。见 [UPDATE_LOG_v114.md](update-logs/UPDATE_LOG_v114.md)。

# 开发进度 v113

2026-11-21。接续 v112，完成紧凑名片布局与角色 RANK 显示开关，并接入档案设置保存与读取。109 组回归与正式站验收通过，已发布 `25d14fc6-48a8-47e2-9b3b-5fda83397cd7`。见 [UPDATE_LOG_v113.md](update-logs/UPDATE_LOG_v113.md)。

# 开发进度 v112

2026-11-21。接续线上 v111。公告使用短时边缘缓存，浏览器直接检查更新。站内统计合并样本和缓存读取，首次读取在同一条语句内生成并存入聚合。分类 OP 按进度条和铭牌的可见范围控制动效，并解绑已移除卡片。已接入装备角色 RANK 展示与目标等级计算。最终构建通过 109 组回归及正式站验收，已部署。见 [UPDATE_LOG_v112.md](update-logs/UPDATE_LOG_v112.md)。

# 开发进度 v111

2026-11-21。接续线上 v110，完成通知页短时缓存、轻量公告列表、互动通知详情直达、未读样式及统一公告署名。隔离测试验证了延迟已读请求、退出账号和双主题布局。108 组回归及 320px、390px、1440px 正式站验收通过，已发布 `dd88e6bc-e655-482d-bc4f-64e3df93dc2b`。见 [UPDATE_LOG_v111.md](update-logs/UPDATE_LOG_v111.md)。

# 开发进度 v110

2026-11-21：接续线上 v109，完成等级视图及快捷隐藏、主页 OP 去分隔线、称号入口精简、OP 榜指标、站内统计九格和上榜设置弹窗调整。登录测试验证等级隐藏跨刷新并同步三榜，两套主题弹窗通过 320px、390px 和 1440px 检查。108 组回归与正式站验收通过，已发布 `491d8e37-13c4-405f-8605-9da63c18aa55`。见 [UPDATE_LOG_v110.md](update-logs/UPDATE_LOG_v110.md)。

# 开发进度 v109

2026-11-21：接续 v108 的本地源码和 v107.24 的生产版本。完成站内统计按样本集合缓存、切换 Rating 时保留数据和重试入口、分类 OP 视口绘制、三榜复用、同步档案国服归属、ChuniSupport 定数回填及称号收藏。108/108 组回归通过并已上线，Cloudflare 版本 `6db27de2-4818-4e40-a576-5f64c60db80e`。两段迁移完成，核对保留 453 个账号、431 份档案与 416 份样本，沿用原私有 R2。生产验收见 [UPDATE_LOG_v109.md](update-logs/UPDATE_LOG_v109.md)。

# 开发进度 v108

2026-11-21：以 v107.24 为基线完成等级、榜单隐私及统计改版。三榜保留每日成绩快照，在响应时按当前账号设置重新投影与编号。新增隐私修订号的单行表供多个服务实例识别设置变更。站内达成率使用已游玩有效样本为分母，外部数据按来源区分累计值与分档值。三端构建校验及 107/107 组回归通过，当前本地交付。 [UPDATE_LOG_v108.md](update-logs/UPDATE_LOG_v108.md)

# 开发进度 v107

2026-11-20 (`v107.21`)：修复排行榜在用户退出登录与重新登录时「我的排名」状态反转/串数据的缓存污染 Bug（将 `/api/leaderboard` 响应头改为 `private, no-store` + `Vary: Cookie`，前端引入 `lbOwnerKey108`、`isLbDataCoherent108` 一致性校验与 `chuni_lb_v6_` 缓存隔离，并在登录/登出时自动刷新榜单）。已发布 Cloudflare 版本 `3b5044b1-3a3c-4b19-b4f3-60878a152a45`（三端 SHA-256 `bb8df19f13d264a0e43f0c7cfb70320aaa005dd8bf2979a8788d9d57eab4c668`）。

2026-11-19 (`v107.15`)：将主页与编辑资料中的官方版本图片称号（`Spirit / Tribute / Legend`）恢复为原本简洁的 `<img class="trophy-img">` 样式（保留 `prefSig108` 保存刷新持久化修复），为过长无法完整显示的普通文字称号（`.net-title-plate` 与排行榜 `.lb-trophy-tag107`）新增 `updateTrophyMarquee108` 智能溢出检测与平滑往返滚动效果；修复玩家升阶后旧 `preferences.board` 未随同步自动晋升且在排行榜被降级覆盖的 Bug（修复 `danger` 虹底显示）；补全「柠檬」谱师马甲（`Lemon` / `レモン` / `MONSTER`）使搜索「柠檬」可搜出《Acid God》（酸神）等谱面。已发布 Cloudflare 版本 `375963cf-a45d-47cc-8494-22c4179e4038`（三端 SHA-256 `243dc9e76b0cde92dd0dd5e189677562670a815f5605a18053f63d8d47848ea6`）。

2026-11-19 (`v107.14`)：修复编辑资料选择版本称号保存后刷新网页自动回退为「沿用源站称号 / 不佩戴」的 Bug（为 `GET /api/sources/:id` HTTP ETag、`listSources` 与 IndexedDB `cachedSource` 接入 `prefSig108` 偏好指纹，补齐 `invalidateSource` 事务等待与 `profileTrophyRows108` 全量成绩匹配），并全面升级主页称号与编辑资料实时预览（`#trophyPreview108`）的美术风格（官方版本图片称号 `.home-trophy-banner108` 分档暗晶金属展台与菱形翼饰，CHUNITHM-NET 文字称号宽幅双层斜切金属街机铭牌与左右宝石徽标）。已发布 Cloudflare 版本 `48a5768b-716a-4fdf-8699-5717cafcaefb`（三端 SHA-256 `1ea3a57baafac09a6b5b2efe7ab18e0d266f96e4fc7aaa6740111a5fb58d15ad`），本地全页面重载持久化测试与双端双主题截图验收全部通过。

2026-11-19 (`v107.13`)：完成导出分表称号下移放大、玩家底板状态完整装备（透映官方 `possession.css` 虹/白金/金/银/默认斜切光面与底板徽章）以及【设置未解禁谱面】（`#opLocksDialog`）双主题工坊视觉重构与全站拼音/别名/曲师/谱师检索接入，已发布 Cloudflare 版本 `76cb3db3-e12f-4b26-a78a-47fe47b7101f`（三端 SHA-256 `ba8a3c102f11363b8ff1a9ebd53a4cb9affec7e2f838f8e9a0c0433cf3c3b048`），本地双端截图、导出样例 PNG 与线上 `/api/build` 核验全部通过。

2026-11-19 (`v107.12`)：完成导出分表（含个人名片与分数列表）全面视觉重构与美化并发布 Cloudflare 版本 `85efcda8-53bc-4fc1-bb1f-23d275a009bc`（三端 SHA-256 `6ddab534658fa0176679d80bba54b65d28b050deddebf5b230c96cefcde2872c`）：强制统一 B50 及全部自定义分表为 **5 曲/行** `1920px` 高清画布并彻底移除「图片尺寸」选项；在 `#shareExportDialog` 顶部新增可视化双主题卡片选择器，为 `X-VERSE-X`（苍穹晶界）与 `MATE`（暖阳电音）分别打造基于官方分层素材的专属海报美术、完整官标、4 格截断均值 KPI 头部、组均/最高/底线分组条、官方原比例 SEGA 评级/点灯徽章与 `1J` 微标卡片，并重构导出弹窗工坊样式与实时加载进度条，经 Playwright 实测双端（360/390/1440px）与全部导出 PNG 样例目视验收通过。

2026-11-19：合入并线上发布自定义 B50 重构（含新增仅限已 AJ 谱面精确整数反推 1 JUSTICE 的 `💧 1JUSTICE30`）、自定义目标 OP% 双入口编辑、全站「🏆 排行榜」（原始成绩直算防刷榜、静态官方五档拥有底板与每日 `00:00` UTC+8 D1+内存二级缓存刷新、陈旧上游底板按现行国服 OP%/Rating 门槛封顶校核 `resolveLeaderboardBoard108` 及 MATE 下无底板/白金底视觉区分）、MATE 移动端官方分层美术背景重构、分类 OP 细分等级卡片 MATE 通透玻璃美化与吸顶顶栏滚动透底/计算器盖顶彻底修复、全站 7 大标签（含个人主页）右上角「同步成绩」按钮像素级统一、日服/日服+删除曲「查询删除曲成绩」按钮迁入 `#filterPanel`、乐曲成绩「设置」栏回归「全部成绩/B50/候补曲」上方并与分类 OP 共用 `#opTopControls108` 等高同行布局，以及同分强弱雷达「强/弱」统一卡片与 4 格指标视觉（`.radar-card108`）。已发布 Cloudflare 版本 `afb7f617-16e6-46b7-908d-0217e3e843a9`（前序 `0e95d923-ea09-41bd-ac5f-6227970a50fe`；三端 SHA-256 `c07388340e81604ccd477ca2ee7ae0d9df63d42abab4e950cbd36fb04b3f8e25`），远程 D1 完成 `0010_v107_lb_cache.sql` 迁移（`leaderboard_snapshots108` 表上线，Top 100 异常底板 `0`）。

2026-11-18：接续 `v105` 完成 `v106`–`v107` 全部研发、线上部署与精修优化。完成日服 `MATE (25000)` `1,702` 首现存曲目定数同步、`282` 首完整历史删除曲（`143` 新框 + `139` 旧框）、`1,984` 张本地 WebP 曲绘、`6,595` 张 `chunirec` 全谱面快照及抓取合并 `chunirec.net/stat/best` `15.0`～`17.7` 共 `1,593` 条同分段 BEST 数据；上线三档曲库切换与 `🗑️ 查询删除曲成绩` 按钮、JSON 导入删除曲保留修复、B50 专属 `🎯 自定义分表`（含 `✨ AJ50` 等 11 项预设）、`国服现行` (40) 与 `MATE` (30) 段位认定及 Random 三曲等级递进修复、`🗺️ 地图奖励与课题曲` 浏览器、工具箱四大弹窗升级；完善样本池单一激活源自动入池与自主撤回、本站样本默认上界提至 `17.7`、统一按全曲混合 B50（国服 XVX / 日服 MATE，对玩家隐藏）拟合匹配并接入同分强弱雷达「chunirec 同分段对比」与「同分段 BEST」浏览；修复手机 Safari 编辑成绩保存报错；完成新注册用户公告红点修复与通知/许愿箱排版美化；升级后台管理系统支持访问次数统计、JSON 源 `MATE B50` 与落雪/水鱼现行 `cnRating` 重算（修复 `even233` 等陈旧上传 `17.4` → `10.49` 错分）、`0.1` Rating 分段面板、玩家资料卡展示 **`拟合 B50`**，以及 `/admin` 并行请求与 D1 查询提速（`/api/admin/users` `409ms`、`/api/admin/user` `156ms`）。三端字节完全一致（SHA-256 `af3cac27ca6e61a53e3d92b3be2eab1942266046746b6b096c0c8d41e2d9bfc7`），已发布 `https://deepchuni.xyz`（`10edce2c-3dbf-42aa-902d-4da73ac42e47`），线上完成 387 用户 / 369 源 / 360 样本（354,686 条样本谱面）全量回填。详见 `UPDATE_LOG_v107.md` 与 `HANDOVER_v107.md`。

# 开发进度 v105

2026-11-17：围绕线上反馈（`16.82` 误显为 `16.83` 与图灵推分判定异常、Course 移动端防超界与 `WORLD'S END` 狂☆4/☆5 标注及 `8xxx` ID 匹配、Random 曲池抽曲、工具箱「段位随机曲目」、移动端三页统一折叠对齐与超常优势谱门槛修复）与全站架构拆分完成 v105 交付。三端字节一致（SHA-256 `cc3125032d31dbe3321dedb843da9175d28973432462ca8dcfd050f7e81d667d`）。全量 101/101 组测试通过，D1 `0008_v105.sql` 迁移（9 queries, `92.31 MB`）及 Cloudflare 部署 `0d73a406-a446-48f0-b87f-39ed2c3c72f8` 成功，线上 320/390/560/1440px 双主题与数据留存验收全部通过。见 `UPDATE_LOG_v105.md`。

# 开发进度 v104

2026-11-16：核对v103相关4002项哈希一致。完成成绩快照派生缓存、按渲染复用筛选池、隐藏列表跳过、控件身份保留、异步可见性、文字透明度高光/单条进度流光、手机高优先级不透明规则、搜索索引/拼音复用与范围输入合并。新增两组专项通过，原动效与手机检查更新通过；99/99组回归及正式站验收通过，已发布5644399b-1b53-4800-827d-b724f82fff2a。无DB/R2/真实内容写入。详见UPDATE_LOG_v104.md。

# 开发进度 v103

2026-11-16：核对v102相关4000项文件哈希一致。曲师/谱师与五个指定别名、字段限定、具体难度隔离和公共统计映射完成；分数列表FC绿/AJ黄/AJC粉，移除曲绘批次20秒截止、加入本站清单/解码/重试/取消。专项浏览器与慢网故障检查通过，97/97组回归及正式站验收通过，已发布9f08aa79-48d7-4de6-8550-f9b16f14e359。无数据库迁移。见UPDATE_LOG_v103.md。

# 开发进度 v102

2026-11-16：核对v101相关3993项哈希一致。手机筛选改为正常工具行、分数列表更名/工具箱/快捷项、分类OP各等级固定对应导出完成，专项双主题六宽度及真实PNG预览下载通过。94/94组回归及正式站验收通过，已发布2514453d-f613-427d-8ff5-842861aed554，无新数据库迁移。详见UPDATE_LOG_v102.md。

# 开发进度 v101

2026-11-16：核对v100相关3988项哈希一致。完成分页防换行、SVG评论折叠/计数和空态输入区；按用户追加要求，OP构成仅统计实际贡献谱面，非贡献条目在查看列表分页前稳定置后，保留紫高于黑倒挂、理论上限独立、原筛选入口与全谱面/B50。修复低动效毛玻璃/合成提示/称号动画与观察器残留、卡片高度估算和手机滚动；QQ/微信手机减少背景叠绘并保留可见游戏动效。最终93/93回归及正式站验收通过，已发布302bac85-31ae-4751-acbf-4f96aebc5053；原115账号/114源/16样本/25649谱面/5心愿/1评论保留，无新迁移或R2变更。真实QQ帧率未实测，Chrome手机与UA模拟证据单列。见UPDATE_LOG_v101.md。

# 开发进度 v100

2026-11-16：完成铃铛未读/公告和个人通知、折叠评论计数/定向回复/点赞、私密心愿双向交流、管理员实名/匿名标签、后台公告管理及私有R2配图。用户已开通R2和Workers，覆盖旧不启用R2限制；私有桶SOCIAL_IMAGES绑定完成，公开访问禁用。90/90回归、六宽度流程和正式R2写入/缩略图/权限/删除验收通过。迁移前恢复点私有保存，原115账号/114源/16样本/25649谱面/5心愿保持，凭据与源指纹一致。已发布7cf6ecb7-48f3-4491-8597-9ca5bd9aec86，线上未发测试帖子或通知。数据库ZIP不含R2对象，独立恢复说明已更新。详见UPDATE_LOG_v100.md。

# 开发进度 v99

2026-11-16：核对v98源码、资源与部署文件3973项哈希一致。完成派生统计持久缓存与事务触发失效、后台共享样本计数/用户源汇总、全等级按定数分层PNG导出、新补OP与目标评级达成率加权随机。读库/概率/完整性专项及六宽度浏览器预览下载通过；88/88组完整回归通过；私有恢复点、缓存迁移、正式发布与线上验收完成（a0365581-2a02-4ccd-a76e-f0aec5b03041）。暖缓存实测1读行，原110账号/109源/15样本/23283谱面/5心愿保持。新迁移仅增缓存表/索引/触发器；不改原成绩或重导入数据。见UPDATE_LOG_v99.md。

# 开发进度 v98

独立宣传资料交付（2026-11-15）：用户确认满意的当前成片为outputs内既有v4（111秒/1080p/60fps），本轮只核对元数据与原验收哈希一致，未制作或重渲染视频。另做四款1920×1080封面PNG/JPG与八条标题，分别突出细分OP、底板称号、多版本B50、推分容错，检查全图及320px缩略图通过；交付 `outputs/DeepChuni_v4_封面与标题备选.zip`。同时完成完整现存资料归档，收录原美术包及476个成员、指定音乐、用户诉求原话/整理与覆盖关系、v1～v4全工程/原始帧、QQ空间图文、v98安全源码包及封面，逐文件读取/哈希核对通过；12张早期手机截图缺失状态单列，实际视频素材齐全。归档 `outputs/DeepChuni_宣传项目_完整资料包_含v4与封面_20261115.zip`，记录 `outputs/promo_handoff_20261115/归档交付结果.json` 和UPDATE_LOG_宣传素材归档_20261115.md。网站仍v98，无部署或真实数据写入。

独立素材修订（2026-11-15）：宣传片v3已完成，119秒/1080p/30fps，Linked Tune纯音乐。分表改为完整固定手机视图内快速实际滚动，六段分别经过21～22张成绩卡，涵盖三版B50、OLD30、混合B30/B50；第二部分新增X-VERSE-X/MATE实际主题切换。检索改为老头、铁锭、suanshen、shuiniu，左侧只说明曲名/别名/拼音方式；名片新增底板成就进阶文字，计算器左侧只讲功能，右侧保留J219。3570帧完整音视频解码、固定比例/滚动/动效/检索/纯音乐来源及浏览器播放/拖动/下载核验通过。交付 `outputs/DeepChuni-v3.mp4`，工程 `outputs/DeepChuni_promo_landscape_v3_20261115`；仅本地视频交付，网站保持v98，无部署或数据写入。详见该目录UPDATE_LOG_video_v3.md与qa/validation.json。

独立素材修订（2026-11-15）：宣传片v2已完成，119秒/1080p/30fps，仅使用用户提供的Linked Tune，移除旁白和建站初衷/乐曲筛选/许愿箱介绍。OP完整固定录屏、按等级滚动和五档底板原生特效已录制；加入三版B50、总体B30/B50、OLD30＋NEW20、monan/suanshen/shuiniu真实输入，计算器使用J219 MASTER/999物量。3570帧及音轨完整核验通过，本机播放/拖动/下载实测通过。简短路径 `outputs/DeepChuni-v2.mp4`，源码素材在 `outputs/DeepChuni_promo_landscape_v2_20261115`；仅本地视频交付，网站仍v98，无部署或数据写入。详见该目录UPDATE_LOG_video_v2.md及qa/validation.json。

独立素材交付（2026-11-15）：已完成横屏宣传视频 v1，112 秒、1920×1080、30 fps，按分镜六模块顺序使用 v98 真实手机页面与 X-VERSE-X 美术，附旁白、31 条字幕、原创配乐、封面、完整代码素材工程。35 张原始手机截图选为 30 个镜头，3360 帧及音轨完整解码、章节/时长/画面/响度/截图哈希通过。交付目录 `outputs/DeepChuni_promo_landscape_20261115`，详见其 `UPDATE_LOG_video_v1.md` 和 `qa/validation.json`。此为本地视频交付，网站仍为 v98，无部署或真实用户数据变更。

2026-11-15：核对v97源/结构/配置2075项。后台列表、排序及详情汇总由最近绑定改为最近同步，采用非手动源最新synced_at，保留最近访问与原绑定记录。84/84回归、四宽度后台及正式站只读排序/汇总验收通过，已发布deepchuni.xyz（8fff974b-863e-4e72-a5f5-f9a6018664b5）。原D1/Secrets及83账号/82源/13样本/20997谱面、3心愿保持，无新迁移/重导入，私有恢复点已存。日志UPDATE_LOG_v98.md、证据docs/validation/v98、部署CLOUDFLARE_v98.md与STANDALONE_v98.md。旧站未改，包不含真实库和密钥。

# 开发进度 v97

2026-11-15：核对v96源/结构/配置2071项。独立访问时间、会话到访与前台心跳、用户默认访问排序、详情最近绑定汇总完成。新迁移前私有恢复点已存，迁移后83用户/0历史访问、索引有效，原数据保持。84组验证通过（初跑83/84，旧成绩卡补等待渲染后复查通过），四宽度后台、旧库升级/重启、正式站只读及访客拒绝验收通过。已发布deepchuni.xyz（0d4e9d6d-3c29-4d57-95e2-db2f7d3ca1f5）。原D1/Secrets、83账号/82源/13样本/20997谱面、3心愿保持。无快照导入；旧访问不回填，旧页面刷新启用，访问不增加登录次数。日志UPDATE_LOG_v97.md、证据docs/validation/v97、部署CLOUDFLARE_v97.md与STANDALONE_v97.md。旧站不改，包不含真实数据库与密钥。

# 开发进度 v96

2026-11-15：逐字节核对v95源/结构/构建配置2068项。页脚加入QQ交流群：1129249044；匿名角色由9项扩展至全库1640项，默认随机，可固定选择并按浏览器/账号记忆，独立于资料头像；匿名评论专用入口避免旧服务降级为实名。新增本人公开/私有/旧心愿管理和作者删除，评论删除与关联清理验证通过。最终构建82/82组回归、12组本地双主题布局、正式站6组UI/群号/匿名边界与只读后台验收通过；初轮记录保留initial-build。已发布deepchuni.xyz（2776bd0e-aeeb-49ab-9e92-afcc86ea8dca），原D1/Secrets与82账号/81源/13样本/20997谱面、4心愿/0评论/3点赞保持，无迁移/快照导入，私有恢复点已存。正式验收无真实发帖或删除。日志UPDATE_LOG_v96.md、证据docs/validation/v96、部署CLOUDFLARE_v96.md与STANDALONE_v96.md。旧站未改，包排除真实用户库与密钥。

# 开发进度 v95

2026-11-14：已核对v94源/结构/构建配置2065项，复现后台样本接口404及390px推荐按钮宽26px重叠。补齐管理员样本只读接口与点击资料卡、账号中心自动保存优先源、主页读取/优先提示同行对齐、推荐三按钮独立布局。80/80回归、12组主页/账号与48组按钮字号布局、正式站12组推荐及真实后台样本/资料卡验收通过。对照v94保留2039份源/素材/结构/配置，原计算、授权、动效保持。已发布deepchuni.xyz（82a96145-6fda-422d-a99a-ded45b059302），无迁移/重导入，原D1/Secrets及80账号/78源/13样本/20997样本谱面保持，私有恢复点已存。正式验收不改用户优先源/成绩/资料；写入流程在隔离夹具验证。日志UPDATE_LOG_v95.md、证据docs/validation/v95、部署CLOUDFLARE_v95.md与STANDALONE_v95.md。旧站未改，包排除真实用户库和密钥。

# 开发进度 v94

2026-11-14：账号中心、登录/注册/重置及首次落雪注册改用附件同款Whalpen，页脚指定说明与使用说明开发/API链接移除。78/78组回归、账号六宽度双主题和正式站16种图标显示组合、图片哈希/页脚/说明/后台检查通过。对照v93，1984份源/素材/结构文件保持，只改界面与版本标签。已发布deepchuni.xyz（11b4672d-f340-4df3-882b-b512338976d8）。无迁移/快照导入，原D1/Secrets、78账号/75源/13样本/20997样本谱面保留，私有恢复点已存。日志UPDATE_LOG_v94.md、证据docs/validation/v94、部署CLOUDFLARE_v94.md与STANDALONE_v94.md。v93登录优化保持，旧站未操作，包不含真实用户库或密钥。

# 开发进度 v93

2026-11-14：完成落雪入口零上游依赖、登录独立队列、安全公钥缓存/GET重试、已验证旧档案先登录后后台同步与失败保留；统一账号/登录注册/绑定/建议卡片及文案，推荐设置默认折叠。78/78回归通过（初跑及修正保留）、六宽度双主题和正式站验收通过。已发布deepchuni.xyz（a17e06c2-09a5-4063-854b-3946124d39a6）；入口启动此次实测242/173ms。完整真人新授权未由代理执行，签名夹具覆盖首次注册、回调和失败。原D1/Secrets、78账号/75源/13样本/20997样本谱面保留，无迁移/快照导入，私有恢复点已存。日志UPDATE_LOG_v93.md、证据docs/validation/v93、部署CLOUDFLARE_v93.md与STANDALONE_v93.md。旧站不改，包不含真实用户库和密钥。

# 开发进度 v92

2026-11-14：完成DeepChuni | 深度查分更名与标签/导出/授权返回页、访客默认虹底、八项固定顺序和简短简介。新增三种无底板演示按原公式校准17.10/16.00/15.80，旧生成器内部兼容，真实账号偏好保持。76/76组回归最终通过（旧数量断言同步后单组复查，初跑记录保留），八项实际Rating/底板、四宽度和正式站验收通过。已发布deepchuni.xyz（bb647f61-ded6-43c9-b277-098b5afca435）。私有恢复点已保存；无迁移/快照重导入，原78账号/75源/13样本/20997样本谱面及Secrets保留。日志UPDATE_LOG_v92.md，证据docs/validation/v92，部署CLOUDFLARE_v92.md与STANDALONE_v92.md。旧站不改，发行包不含真实用户库或密钥。

# 开发进度 v91

2026-11-14：完成白金底板同组香槟SSS流光、推Rating/补OP排序与详情封面、自动/手动物量目标容错、chunirec别名拼音和本站样本轨道全宽。75/75组回归、22排序组合、12样本布局、容错边界与正式站验收通过。已发布deepchuni.xyz（fe9888a1-ece6-4c5f-9876-a5c57668c808）。私有恢复点已保存；无数据库迁移/快照重导入，原78账号/75源/13样本/20997样本谱面及Secrets保留。OP/Rating/原chartTolerance和动效管理保持；曲绘仍使用v90静态资源。日志UPDATE_LOG_v91.md、证据docs/validation/v91、部署CLOUDFLARE_v91.md与STANDALONE_v91.md、容错说明docs/target-score-v91.md。旧站不改，发行包排除真实账号库和密钥。

# 开发进度 v90

2026-11-14：完成1,738张曲绘本站托管WebP（最大边256px，体积减少81.42%）、ETag/304与长缓存、Cloudflare/Node静态资源同步。不计入OP标注独立实底白字，仅内容淡化，六宽度双主题无遮挡溢出。73/73组回归、曲绘完整性/深滚动/外站不可用/路径边界和正式站验收通过。已发布deepchuni.xyz（257988ac-7ed9-4048-a0a9-cda3823ee483）。私有恢复点已保存，无迁移/快照重导入，原78账号/75源/13样本/20997样本谱面及Secrets保留。原统计/动效文件保持，仅前端图片缓存查询版本更新。日志UPDATE_LOG_v90.md；证据docs/validation/v90；部署CLOUDFLARE_v90.md、STANDALONE_v90.md、曲绘维护JACKETS_v90.md。旧站不改，发行包不含真实账号库、密钥与下载中间文件。

# 开发进度 v89

2026-11-14：完成手机设置三项同排、分类OP1.5秒色彩流动/1.15秒高光、SSS白金2.4秒和SSS+彩虹1.8秒分数流光，使用视口观察限制动画，保留动效和系统开关。71/71组回归、24种排版组合、真实背景/位移变化、屏外暂停及正式站验收通过。已发布deepchuni.xyz（53c1374c-a60a-4dfa-b08f-cc89f629bab6）。私有恢复点已保存；无新迁移或快照重导入，保留原78账号/75源/13样本/20997样本谱面和Secrets。三份运行程序一致，OP/Rating/称号规则与v88水印灰度保留。日志UPDATE_LOG_v89.md、证据docs/validation/v89、部署CLOUDFLARE_v89.md与STANDALONE_v89.md。旧站不改，真实数据和密钥不入包。

# 开发进度 v88

2026-11-14：完成分类小卡片X恢复v86右上定位、总览单一水印对齐、未达成/仅MASTER确认称号灰度与额外标识、手机成绩两排主操作及折叠设置。70/70组回归，六宽度双主题、七种称号状态、原功能兼容及正式域验收通过。已发布deepchuni.xyz（11809338-5e6e-4f0e-a878-dfb78b6e9bb2），私有恢复点已保存；本轮无结构迁移或快照导入，保留原78账号/75源/13样本/20997样本谱面和Secrets。源码/托管/Node运行程序一致，原动效和性能文件保留。日志UPDATE_LOG_v88.md、证据docs/validation/v88、部署CLOUDFLARE_v88.md与STANDALONE_v88.md。旧站不改，真实数据与密钥不入包。

# 开发进度 v87

2026-11-14：完成后台三种时间排序/直接资料卡、好友码默认隐藏且高度稳定、名片与分表重绘/预览修复、快速关闭重开导出保护、独立六版定数和三种分表、16淡彩17浓彩、手机成绩控件整合和OP水印统一。69/69组回归、六宽度专项、18导出组合及正式站PNG/后台只读验收通过。Cloudflare版本a87d1e95-7a52-4d16-9f57-39c691361bac已发布；迁移前私有恢复点已验证，仅执行0004_admin87兼容新增绑定时间，历史缺失保留未知。原78账号/75源/13样本/20997样本谱面保留，无快照重导入。源码/托管/独立运行程序一致。日志UPDATE_LOG_v87.md、验证docs/validation/v87、部署CLOUDFLARE_v87.md与STANDALONE_v87.md。旧站不改，真实用户库及Secrets不入包。

# 开发进度 v86

2026-11-13：基于逐字节核对的v85完成群体统计手机卡片，0–679单列、680–1023双列、1024以上保留表格；手机排序、筛选与长曲名/数字防遮挡完成。66/66组回归、九宽度双主题及大字号专项通过，源码/托管/独立运行程序一致。Cloudflare版本888410d0-1459-461c-a472-91aa8e919517已发布。保留原D1/Secrets和71账号/67源/12样本/19821样本谱面，没有结构迁移或快照重导入；恢复点私有保存，v85原包与历史证据保留。日志UPDATE_LOG_v86.md、验证docs/validation/v86、部署docs/deployment/CLOUDFLARE_v86.md。正式站验证结果以online-check.json为准。

v85接续已核对：性能/视口动效/缓存、工具箱防卡顿、群体表格不透明固定列、难度五色及页脚修复保留；详细原始日志UPDATE_LOG_v84_to_v85.md。

# 开发进度 v84

2026-11-13：以v83发行包核对源码后完成首次落雪登录注册衔接、主页“＋”快捷编辑及手机性能优化。64/64组回归、五尺寸新注册/自动绑定/刷新/快捷编辑/改分缓存失效、既有七尺寸页面和五尺寸落雪/水鱼流程通过。全部42个动画关键帧与v83一致，金底/企鹅神运行参数保持。三轮390×844/4倍CPU减速中位数：冷启动2147→1554ms、六次render1746.5→315.5ms、返回主页369.2→30.1ms；不代表真机GPU与网络。Cloudflare版本5c683f2f-faf8-4735-9fe1-60dafbfcce1b已发布，无结构迁移，保留D1/Secrets和原69账号/65源/12样本。已私有保存恢复点，旧站未改。完整日志UPDATE_LOG_v84.md、证据docs/validation/v84、部署docs/deployment/CLOUDFLARE_v84.md。首次真实新落雪身份注册未代替用户同意授权，隔离夹具证据与v79真人证据分开。

v80–v83已核对保留：快捷同步优先源、角色头像自动匹配、磨砂双主题、单行顶栏、B50拆分均分、主页快捷栏和工具箱、群体样本首屏布局与页脚修复。各版原始日志仍保留。

# 开发进度 v79

2026-11-13：完成落雪只读授权/OIDC登录、好友快捷查分、统一数据源状态、成长快照/Rating趋势/上传热力图/单谱历史/收藏品进度与排队安全续期。58组回归和五尺寸流程通过，快照与主页计算一致。新应用经用户确认创建，凭据私有保存；正式库恢复点已记录，兼容迁移前后69账号/66源/12样本保持，无快照重导入。最终Cloudflare版本3fdbc07f-814b-4b24-ba84-1d02851eb7f5已发布；本人真实授权及同步成功，1841条成绩/0未知，快照、趋势、热力图实看通过。修复首次状态及输入空格，正式站两个绑定入口/匿名登录、好友查询与收藏品目录通过，QA账号清理，前后69账号/65源/11样本保持。完整交付与迁移时点记录随包。详见UPDATE_LOG_v79.md和docs/validation/v79。

# 开发进度 v78

2026-11-13：已复现新账号原生表单 Origin:null/403。修复文档来源策略和官方授权跳转白名单，严格同源校验保持；57组回归通过。五尺寸15次原生表单、隔离回调/同步及正式站四入口真实新账号验证通过；Cloudflare 34590905-ac2b-4bbb-b209-25084ff5ef95 已发布，测试账号清理，71账号/66源/12样本前后不变。详见 UPDATE_LOG_v78.md。没有数据库迁移。

# 开发进度 v77

2026-11-13：v77 水鱼授权已发布，Cloudflare 3cfb9223-3ca1-4791-87c5-a3a871d111a0；56组回归、五尺寸与正式域入口验收通过。修复Cloudflare请求兼容、GET预览触发及重复回调，补全公开曲库历史记录匹配。本人已实际授权并手动同步：1309条全保存，28历史记录，0未匹配/遮罩。69账号/原65源/12样本保持，新增1份真实水鱼源。无新迁移，原库与Secrets保留；包不含凭据和真实用户库。日志UPDATE_LOG_v77.md，证据docs/validation/v77。

2026-11-12：接续已核对 v75，完成 Avatar 分类/Whalpen、DeepChuni 品牌与简明文案、无底板动效、许愿箱点赞评论与后台管理。54组回归、五尺寸浏览器和正式域手机登录/互动/刷新通过；线上测试数据清理。原库私有备份恢复后迁移仅新增互动表，69账号/65源/12样本保持。Cloudflare f1eb0bed-ed22-4486-9b9d-192a0ad4e2d3，前端 b4ed8728b068c671。交付和限制见 UPDATE_LOG_v76.md、docs/deployment/CLOUDFLARE_v76.md；旧站未改。

2026-11-12：交付独立介绍视频样片 v1（outputs/video-demo-v1）：准确 5 秒、1920×1080、30 fps，H.264／AAC；现有演示截图加入入场、转场及原声音效。150 帧完整解码、三个关键帧人工检查通过。视频交付不变更网站版本或线上部署，详细素材范围与限制见同目录更新日志。

2026-11-12：管理员2759983778已绑定唯一ID，原密码登录后台、已有玩家会话快捷入口已发布；备用令牌保留。52组回归和390/1440px流程通过，线上核对绑定、界面及普通账号拒绝。管理员公开QQ/好友码不再用于密码重置；没有索取或重置真实管理员密码，无数据库迁移。最终Cloudflare版本fde208e2-feaa-4c7f-a56d-9ab46ac22a6e。详见UPDATE_LOG_v74.md、docs/deployment/ADMIN_v74.md、docs/validation/v74。旧站均未更新。

2026-11-12：deepchuni新后台已发布，版本7ebcb4d6-d271-4cac-bf41-9b3986840ced，前端cd1edb4dc0fee312。用户/成绩/样本/反馈、会话、临时密码、完整备份与持久审计已验收，更新前备份已核验，仅新增admin_audit表；原66账号/61源/10样本保持。51组回归和手机/桌面及正式站临时账号操作通过，备份首次超时后重试恢复核验成功。WorkBuddy公告补丁完成，用户明确选择自行发布，旧站部署目录与线上均未改动；ChatGPT旧站不加公告。交付及范围见UPDATE_LOG_v73.md、docs/deployment/ADMIN_v73.md，证据docs/validation/v73。

2026-11-12：完成手机登录会话修复并发布deepchuni.xyz，版本d8a227c0-9624-47d6-b1b0-920acee6653d，前端0f5cd1eaf0f824df。HTTP强制HTTPS；核对会话后关闭弹窗、选择本人档案。50组回归和5尺寸专项通过，正式域触屏模拟实际登录及刷新保持通过，测试账号及档案清理完毕。无迁移、未重置用户密码；ChatGPT及WorkBuddy未更新。日志UPDATE_LOG_v72.md，证据docs/validation/v72。

2026-11-12 17:15：完成用户提供的16:34全量备份迁移至Cloudflare deepchuni.xyz。D1中66账号/61数据源/11样本完整保留，远端导出逐值一致；增强后台和SQL备份适配、真实登录及备份恢复验证通过。原站未修改。正式域HTTPS指定公开DNS地址验证200；当前电脑代理虚拟DNS导致普通浏览器连接未通过，同部署workers.dev已显示。详见UPDATE_LOG_v71_CLOUDFLARE.md及docs/deployment/CLOUDFLARE_v71.md。

2026-11-12：接续v70，按最新纠正修复OP先后顺序。玩家OP先筛选谱面，再在各范围/分类组内同曲取最高实际OP和独立理论上限；切MASTER替换红谱代表，仍有合格谱面的整曲不丢失。主页全难度与总体谱面累加保留。回归夹具确认同曲数量1→1、红紫理论上限87→93、主页本来已为93。

企鹅神完成蓝紫/白金雷电、光环、粒子、光晕，保持紧凑名片和曲绘位置，支持系统/手动减少动态。

定数290空缺补录，289档案确认＋1历史参考：群青EXP10.1由作者历史测量与同期OP贡献交叉核对，详情标明尚无XV直接确认。XV6280谱面无空值，6279档案确认＋1参考；原已知和其他版本不改，不导入公开记录为玩家样本。

验证：50组回归、7尺寸完整界面、5尺寸雷电/低动态和数据集成；最终结果见docs/validation/v71。最新OP规则测试opScope71.mjs及advice71-browser.mjs，不采用旧先选后筛断言。

原ChatGPT项目已于2026-11-12 16:27（北京时间）发布成功，托管版本57，前端修订d52870d16b2603ef；线上/api/build、实际脚本和国服定数查询核对通过。记录见DEPLOYMENT_STATUS.json、docs/deployment/CHATGPT_v71.json及docs/validation/v71/online-check.json。WorkBuddy未操作。无新迁移，发行包排除真实库和密钥。v70及修正前v71包均保留备份；详见UPDATE_LOG_v71.md。
