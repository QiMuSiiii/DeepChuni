# v265 更新日志 · 统计口径复核：规则单一来源、FULL CHAIN 三档、国际服 MATE、曲库定时发布

日期：2026-12-10，基线：v264

## 变更

2026-12-10。（无 D1 迁移；基于 v264 `7925fa4`。）统计与计算专项复核：按 wikiwiki 与 SEGA 公告核实规则（汇总于新的 `docs/GAME_RULES.md`），修复错误数字，把重复实现收敛到 `src/domain.js`。

- **规则单一来源**：版本表、区服配置（`REGION_PROFILES`）、底板规则、OP% 分档、评级表（`GRADE_TABLE` / `gradeOf`）、理论 OP（`chartMaxOp`）各只保留一处定义，其余调用处改为引用。
- **OP% 颜色**：改为官方 70 / 80 / 90 / 95 分档（白 / 银 / 金 / 铂 / 虹），原为自定义的 90 / 95 / 97.5 / 99 / 99.6。主页 OP% 数字仍按底板配色。
- **国际服**：改用 MATE（25000）规则，NEW 20 为 MATE 曲，底板使用 MATE 放宽阈值（原按 X-VERSE-X 计算）。
- **FULL CHAIN**：统一为 金 < 铂 < 虹 三档（落雪 `fullchain2` = 金，`fullchain` = 铂，`fullchainrainbow` = 虹，虹仅日服 MATE PLUS）。修复直连同步排序与 QQ「传分」映射中的金 / 铂颠倒。
- **Open API**：`/me/b50` 原来返回空列表，现返回 bests / newBests；拟合定数原来读取失效的字段，现已生效；`clear` 原来把 `"failed"` 当作通关，现返回原始值并新增 `cleared`；`/me/op` 的非默认定数版本改与网页同一口径。
- **排行榜 OP**：服务器计算国服 OP 时与主页使用同一判定（默认锁定谱面超过 950,000 自动解禁），新增 `cnOpMaxBase`，使排行榜分母与当前曲库一致。
- **社区与样本**：社区统计 `band` 参数快 / 慢路径统一为 0.5 档；国服样本谱面表排除删除曲与未上线谱面。
- **QQ**：群排行与群单曲排行遵守网页隐私设置（关闭的玩家跳过，匿名显示为「匿名玩家」，自报来源加 `*`）并排除部分数据；传分预览保留用户手动排除 / 解禁设置。
- **评级标签**：分享导出、成绩排名、Bingo 改用统一评级表（原来 975,000 以下全标 A+、900,000 以下全标 B）。
- **曲库定时发布**：国服 / 国际服更新写入 `src/releases.json`（构建时注入）。国服公告日 07:00（UTC+8）、国际服 07:00（JST）上线，日服导入即生效。管理员可用 `?asOf=` 预览。每小时定时任务检测到上线后，分批重算全部数据源的 OP、OP%、Rating 与底板，再重建排行榜。新增 `npm run catalog:update` 与 `docs/CATALOG_UPDATE.md`。
- **清理**：「OP 构成」只保留一条判定路径；年度报告改为截断取整；删除已过期的国服 1.40 预览域名分支。
- **版本管理**：`VERSION.json` 为唯一手改来源，`npm run version:bump` 自动顺延版本号并同步 `VERSION.txt`、`package.json`（原停在 164.0.0）和日志模板，`dx:doctor` 校验 `package.json`。AGENTS.md 中历次基线移入 `docs/archive/BASELINES.md`。测试改为自动发现 `tests/*.mjs`，排除项及原因记录在 `tests/suite.json`，新纳入 v180 / v258 / v259 / v265。旧规则文档移入 `docs/archive/rules/`。

验证：`npm run build`、`build:cloudflare`、`package:selfhost`、`dx:doctor` 通过（三端 SHA-256 一致）。单元测试 73 / 101 通过；失败的 28 项与 v264 基线相同，jackets90 是并行时超时，单独运行通过。新增 `tests/v265-stats-ssot.mjs`。浏览器核对分类 OP 分档，以及 320×568、375×812、812×375、768×1024、1024×768、1440×900 无横向溢出。

已知限制：otoge-db 国际服数据尚未收录 MATE 曲目（最新新增停在 2026-10-08），国际服 NEW 20 暂时可能为空。MATE PLUS 与「虹（極）」底板只预留，未启用。群体质量统计 `fittedB50QualityStats189` 仍按 50 格计算，与样本分档的已填充平均不同，属于两个指标。生产 D1 全量重算待确认后执行。

## 部署

2026-12-10 经 PR #11 合并（`9c6781a`），GitHub Actions 自动部署成功：生产 Worker `a91bedab-7edd-46fd-a14f-1f2ec0e2ad5b`，回滚目标 v264 `8dc31b78-e186-4214-866d-36461b7d4246`，三端 SHA-256 `4b66f42f…`。`deepchuni.xyz` 与 `workers.dev` 的 `/healthz` 正常，`/api/build` 为 v265，app / css 修订与本地构建一致。无 D1 迁移。已打 tag `v265`。

生产全量重算（`op/repair`）尚未执行，需管理员登录后台后进行；执行前记录 D1 Time Travel 时间点作为恢复点。
