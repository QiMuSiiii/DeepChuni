# v139 · 全站街机美学重构、CHUNITHM 全世界观与角色故事移植、我的角色居中放大与选人、双主题可读性修复、全链路加载提速及外部对比规则升级

2026-11-24（UTC+8 跨零点发布）。接续 `v138` 完成全站系统化美术重构、无用装饰性 Emoji 清扫与文案精简、收藏品进度【我的角色】严格居中大幅放大完整全身立绘与【选择角色】、完整移植 CHUNITHM 11 大世界观与全部角色故事、`X-VERSE-X` / `PARADISE LOST` 双主题透亮和谐重构与紫字对比度修复、前后端全链路读取与算法性能优化，以及【同分段数据对比】外部数据对比规则升级，并直发生产环境 Worker `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`（三端一致 SHA-256 `c7267d46759cf9b65fe326d2d452cb52e1e737351112ee5c61f8b8bace20c410`，无 D1 结构破坏性迁移）。

## 1. 全站系统化街机美学重构与逻辑风格统一
- **B50 模拟沙盒（`#b50SandboxDialog105`）重构**：彻底移除旧版内联灰框与冗长公式说明，升级为街机遥测控制台（`.sb-console139` 四格实时指标磁贴：原始 B50 / 模拟后 B50 / 净变化 / 已覆盖曲数）+ 乐曲铭牌式条目卡片（`.sb-card139`），完整适配 `X-VERSE-X`、`MATE`、`PARADISE LOST` 三主题与桌面/移动端视口。
- **QQ 机器人绑定页（`GET / POST /qq-bot`）重构**：重写 `src/qqbot132.js` 的独立服务端页面，接入三主题色彩令牌（`?theme=xvx|mate|paradiselost`，页脚点击自动透传当前主题），采用街机终端双步卡片排布与严格服务端转义（`qqEsc`），零内联脚本，完全遵循 `Content-Security-Policy: script-src 'self'`。
- **工具箱、待打清单、段位认定、未解禁管理与四大排行榜统一美化**：重构工具箱高透卡片矩阵、四大排行榜前三名金属铭牌徽标（`#1` 香槟金、`#2` 铂银、`#3` 古铜，零 Emoji）与玻璃态列表层级。

## 2. 全面清除无用装饰性 Emoji 与精简界面文案
- 清扫全站顶栏（含移动端 `#siteFeedbackBtn::before` 邮箱 Emoji 伪元素）、快捷栏、工具箱、排行榜页签、B50 沙盒、待打清单、随机选曲、谱面详情、段位认定、收藏品与账号中心中的所有装饰性 Emoji，统一替换为干净克制的排版徽标与几何指示器，并精简冗余提示文案。
- 按要求完整移除【我的角色】面板原提示文案：`ℹ️ 落雪查分器接口仅提供当前装备角色的等级，无法读取其他持有角色的等级，因此此处仅保留展示当前装备角色。导入包含 userCharacterList 的原生 JSON 导出文件可查看全部持有角色等级。`

## 3. 【我的角色】严格居中、大幅放大完整全身立绘 + 新增【选择角色】
- **修复偏左与再度大幅放大全身舞台**：修复单角色态网格 `justify-content: start` 导致的偏左问题，改为严格水平居中展示；将角色 1:1 舞台框大幅放大至桌面端 `396px` 宽、移动端 `342px` 宽（`min(100%, 342px)`），立绘统一保持 `object-fit: contain` 原始长宽比，完整呈现从头顶到脚尖的全身原画且首屏连同 RANK 与角色名牌完整可见。
- **新增【选择角色】与【恢复装备角色】**：在【我的角色】顶栏新增 `#pickMyCharacterBtn139`（选择角色）与 `#resetMyCharacterBtn139`（恢复装备角色），玩家可随时任选全库角色在【我的角色】舞台预览全身立绘并联动下方所属世界观与角色故事速览卡（`#myCharaLoreBox139`），不影响真实排行榜与源装备数据。

## 4. 完整移植 CHUNITHM 全世界观与角色故事（【我的角色】+【工具箱】双入口）
- **权威全量数据构建（`scripts/build-chunithm-stories.mjs`）**：整合 SEGA 官方角色门户（`chunithm.sega.jp/chara.json`）与中文角色故事译本库，构建覆盖 **11 大世界观**（ORIGIN METAVERSE、AIR METAVERSE、STAR METAVERSE、AMAZON METAVERSE、CRYSTAL METAVERSE、PARADISE METAVERSE、NEW METAVERSE、SUN METAVERSE、LUMINOUS METAVERSE、VERSE METAVERSE 及 IRODORI 彩绿学园等）、**657 名官方角色立绘与台词档案**、**223 篇多章节中文角色故事**的完整故事库。
- **零主包膨胀按需分片架构**：通过 `scripts/compose.mjs` 与 `scripts/prepare-cloudflare.mjs` 将故事索引（`/asset/chunithm-story-index`）与 11 个世界观分片（`/asset/chunithm-stories-<id>`）自动剥离至 Cloudflare `env.ASSETS` 静态边缘节点，Worker `app.mjs` 故事正文增量为 **0 字节**。
- **沉浸式故事档案馆（`src/story-archive139.js` / `#storyArchiveDialog139`）**：同时挂载于【我的角色】顶栏「角色故事」按钮与主页【工具箱 → 角色故事】；支持 11 大世界观切换、「世界观设定与年表 / 专有名词」与「角色立绘与多章节故事」双模式阅读、`<ruby>` 注音渲染、章节切换，以及一键「在我的角色中展示」。

## 5. `X-VERSE-X` 与 `PARADISE LOST` 双主题深度调优及紫色字可读性彻底修复
- **`X-VERSE-X` 天空水晶质感**：优化浅色毛玻璃卡片层次、冰蓝折射高光边框与柔和阴影，消除生硬灰白底块。
- **`PARADISE LOST` 曜石紫金质感与可读性修复**：彻底修复 `PARADISE LOST` 深色背景下所有深紫色文字与残留浅底色块看不清的问题——包括紫区 Rating 数字（提升为高明度薰衣草紫 `#e4cfff`，对比度 `> 9:1`）、未解禁谱面管理弹窗 `#opLocksDialog`、计算器难度徽标、ChuniSupport 统计弹窗与推荐灯牌等，经桌面/移动端实测 WCAG 对比度均达 `7:1–12:1`。

## 6. 全链路数据读取与前端渲染性能优化
- **消除排行榜大字段全表扫描与加速查询**：移除 `sources.payload` 大 JSON 字段的无谓读取，新增复合索引（`CREATE INDEX IF NOT EXISTS`）并以 `UNION ALL` B-Tree 范围扫描加速榜单与群体统计聚合。
- **并行化会话引导与静态资源边缘/本地二级缓存**：并行化 `/api/session` 查询；为 `/api/catalog`、`/api/aliases`、`/api/avatars` 等静态接口补齐预序列化快照与 `ETag` / `304 Not Modified`，前端 IndexedDB 结合 `buildRev105()` 实现热启动秒开；为四大排行榜增加客户端 60 秒内存切页缓存（`lbTabCache139`）。
- **固化全量 974 首国/日服歌曲别名快照**：将国服与日服共 974 首歌曲别名完整合入内置 `src/aliases.json`，使 `/api/aliases?fast=1` 冷启动与离线响应降至 `< 1ms`，彻底消除等待外部接口导致的阻塞。
- **消除前端重复重算**：移除 `setRows()` 中的冗余二次全量派生计算，大幅缩短刷新网页与切页首屏耗时。

## 7. 【同分段数据对比】→【外部数据对比】规则升级
- **对比目标切换为 `玩家拟合 Rating + 0.1` 对应分段**：在 `renderGapRadarPanel105()` 中统一采用 `resolveSupportBandKey126(effectiveRadarRating106(scopedCat) + 0.1)` 匹配外部同分段基准。
- **界面极简化与去公式化**：按要求隐藏分段计算细节、不展示拟合 Rating 等数值、移除外部数据同分段对比的分段下拉选择器（`#radarExtBandSel138`）及卡片上的档位数字，仅清晰呈现玩家成绩与外部基准的强弱对比结果。

## 8. 构建、全量测试与生产部署验收
- **三端构建字节级一致**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 完全一致，SHA-256 `c7267d46759cf9b65fe326d2d452cb52e1e737351112ee5c61f8b8bace20c410`（gzip `3.53 MB`，见 `docs/validation/v139/build-verification.json`）。
- **全量自动化与多端视觉回归**：`node scripts/test.mjs` 全部 **124 / 124 组**测试通过（含新增 `tests/v139-overhaul-stories-perf-browser.mjs`），桌面端（`1440×900`）与移动端（`390×844`）双主题实机截图逐张核验零溢出、零遮挡、零断图。
- **生产部署与在线验收**：已通过 `--keep-vars` 正式部署至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Worker Version `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`），双域名 `/api/build`（`v139` / `appRevision: 122c24a0dff62b4b` / `cssRevision: 61989fc3c3c70978` / `interfaceRevision: 5c78a1651f255faa`）、故事静态分片索引 `/asset/chunithm-story-index`（11 大世界观、657 名角色、223 篇故事）、`/api/leaderboard?type=character` 及桌面/移动端（`1440` / `390`）零溢出零报错核验全部通过（见 `docs/validation/v139/online-check.json`）。
