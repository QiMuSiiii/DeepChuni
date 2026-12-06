# v140 · 全身立绘防断腿与无损脊柱居中、CHUNITHM 官方角色故事 100% 全量精译补全、大肥鹅原创《深海查分志》、故事弹窗移动端叠字修复及 OP%/SSS/工具箱精修

2026-11-25。接续已完成文档补齐的 `v139`，完成【我的角色】全身立绘防断腿修复与无损视觉脊柱居中引擎、CHUNITHM 全库官方角色故事 100% 精译补全（`223 → 404` 篇）、站点虚构角色「大肥鹅（Whalpen）」专属 6 章原创故事与官方严格隔离、角色故事典藏弹窗移动端滚动叠字与世界观切换栏修复，以及 OP 百分比去空心棕边、单曲排行榜 `SSS` 极光重塑与工具箱紧凑双列还原；同步补齐上一轮 `v139` 的文档记录与 `dx:*` 开发者工具箱文档。三端运行时字节级一致（SHA-256 `5edded08ebf9daaabab193382406005dcbe04b6e36bd661548d589612f34ac7e`），全量回归 **`125 / 125`** 组通过，已发布 Cloudflare 生产 Worker Version `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`（回滚版本 `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`，无 D1 数据库迁移）。

## 1. 【我的角色】全身立绘防断腿修复 + 无损视觉脊柱居中引擎（`alignFullBodyCharacter140`）
- **变更前**：`.net-chara-stage137` 与 `.story-chara-artbox139` 受隐式 Grid 行高被图片自然尺寸撑破影响，竖版全身立绘（如 `七海 あおい／夢の合わさる場所で` `900×1136`）底部脚部会被容器硬裁切并出现放大偏左；同时大量带有单侧飞衣、飘带或长武器的官方全身透明图，按画布几何居中后人像躯干视觉上明显偏离中线。
- **变更后**：
  - 锁定 1:1 舞台框的显式边界与行高约束，确保从头顶到脚尖的完整全身立绘严格落于容器内部零裁切，并将半透明白衬底解耦至 `::before` 伪元素，避免衬底随立绘平移错位。
  - 在 `src/features107.js` 新增无损视觉脊柱居中引擎 `alignFullBodyCharacter140`（同时接入 `src/story-archive139.js` 与 `src/avatars.js`），基于纵向高密度脊柱核 `spineCenterX` 与上半身 Alpha 质心自动估算人像重心，在不放大、不裁切边缘像素的前提下施加安全水平平移补偿，并将计算结果持久化缓存于 `sessionStorage`，使单侧飞衣/持武器的全身立绘人像主体精准落回视觉正中。

## 2. CHUNITHM 官方角色故事 100% 全量精译补全（`223 → 404` 篇，官方有故事角色缺口归零）
- **变更前**：`v139` 首批收录 223 篇官方中文故事，仍有 181 篇官方故事（涵盖 `七海 葵`、`高砂 瑞穗`、`蓝泽 奏雨` 及彩绿二三期、GUMIN、Genesis Of Destiny、Animalia、Metaverse 等众多角色与分篇）仅有基础档案而缺少完整中文剧情。
- **变更后**：
  - 抓取并逐话精译补齐此前缺失的全部 **181 篇独立官方角色故事（新增 1,596 话，归档于 `docs/stories-supplement/`）**，官方中文角色故事总量由 `223` 篇跃升至 **`404` 篇**。
  - 完整覆盖 **`七海 葵`**（全 11 话，联动绑定 `七海 あおい／夢の合わさる場所で`（`chunithm/p10` / `character-11300`）与情人节合卡）、**`高砂 瑞穗`**（11 话）、**`蓝泽 奏雨`**（8 话）、彩绿二三期全角色与全分篇（27 篇）、GUMIN 全角色与分篇（29 篇）、Genesis Of Destiny 全补齐（27 篇）、Animalia 全补齐（20 篇）、Metaverse / SEELISCH TACT / 特别收录全补齐，并补建 **80 项**跨卡、异名与 RPG 礼装关联映射（累计联动 **917** 项站内 Avatar）。
  - 全库 **657 名** SEGA 官方角色中已有 **620 名**拥有完整中文故事（`label_id !== "99"` 的官方有故事角色缺口归 **0**）。全部索引与世界观分片维持剥离至 Cloudflare `env.ASSETS` 边缘静态分片按需加载，不增加 Worker 主脚本体积。

## 3. 站点虚构角色「大肥鹅（Whalpen）」专属 6 章原创故事《深海查分志》（与官方严格隔离）
- **Bug 修复**：修复无 `gameId` 的站点自定义头像默认回落到 `id: 0` 导致在【我的角色】选中「大肥鹅（`avatar-blue-whale-reference`）」时误匹配 SEGA 官方中二企鹅十周年档案页（错误显示 `画师：SEGA` 与十周年条目）的问题。
- **原创故事与严格边界**：为站点吉祥物「大肥鹅（Whalpen）」创作 6 章（3,705 字）原创轻小说《深海查分志》（源稿 `docs/stories-supplement/deepchuni-original/whalpen.json`），明确署名 **`作者：DeepChuni`**，独立存放于索引的 `siteOriginals` 字段与独立分片 `/asset/chunithm-stories-deepchuni-original`。档案卡与阅读器均醒目标注「DeepChuni 站点原创虚构角色 · 非 CHUNITHM 官方角色」，绝不混入 CHUNITHM 官方 11 大世界观与 657 名官方角色计数。

## 4. 角色故事典藏弹窗（`#storyArchiveDialog139`）移动端滚动叠字与世界观栏修复
- **根除移动端章节头吸顶叠字**：将章节标题容器由语义 `<header>` 调整为 `<div>` 并增加全局 `dialog header` 样式隔离，彻底解决移动端命中 `evolution.css` 裸 `header` 吸顶规则导致滚动正文时章节头覆盖弹窗顶栏、文字重影叠字的问题。
- **弹窗独立滚动与世界观栏高度修复**：将 `#storyArchiveDialog139` 升级为 Flex Column 布局（固定顶部标题栏 + `#storyShellBody139` 独立滚动区），并修复 `.story-wv-rail139` 世界观横向切换栏在窄屏下高度被 Flex 压缩的问题。

## 5. OP 百分比、单曲排行榜 `SSS` 配色、工具箱双列紧凑排版与文档/工具链补齐
- **OP 百分比去空心棕边**：彻底移除全站 `.op-pct-tone128` 与 `.score-sss` 上的 `-webkit-text-stroke` 吃字描边及多余阴影，消除 `97.95%` 等白金/高档 OP 百分比数字出现空心棕边与字形发糊的问题。
- **单曲排行榜 `SSS` 流光香槟瑰紫极光重塑**：替换原暗沉泥铜色 `SSS` 分数配色，升级为耀金 → 玫红 → 紫晶的极光渐变，并配以 `.lb-grade-pill139` 珠光微胶囊评级标，兼顾银/金/白金/虹/无底板及三套主题对比度。
- **工具箱还原紧凑双列布局**：将 `#toolboxDialog` 还原为全视口（含 390px 移动端）紧凑 **`2 列一行`** 栅格并清除 `.toolbox-item` 残留按钮外边距，一屏看全全部 16 项工具，高度紧凑且零横向溢出。
- **补齐 `v139` 遗留记录与 `dx:*` 开发者工具箱文档**：补齐上一轮 `v139` 的更新/交接/验证/需求记录，并沉淀 `docs/DEV_TOOLKIT.md`（覆盖 `dx:doctor`、`dx:dev` 热更新工作台与 `/__dx` 调试室、`dx:cli`、`dx:test` 并行测试器及 `dx:ui` 三主题多视口巡检）。

## 6. 构建、全量测试、部署状态与已知限制
- **三端构建字节级一致**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 完全一致，SHA-256 `5edded08ebf9daaabab193382406005dcbe04b6e36bd661548d589612f34ac7e`（`39,234,592` 字节；`appRevision: "0bfd7306b961dace"`、`cssRevision: "b34b7a5ef0b1f97d"`、`interfaceRevision: "84c2fe5501b80b9d"`，见 `docs/validation/v140/build-verification.json`）。
- **全量回归测试**：全部 **`125 / 125`** 组自动化与浏览器回归测试通过（含新增 `tests/v140-chara-stories-ui-browser.mjs`，验证 11 世界观 / 657 官方角色 / 404 篇官方故事、`七海 あおい／夢の合わさる場所で` 1:1 舞台无断腿及 11 话故事、大肥鹅原创故事严格隔离与作者署名、移动端弹窗滚动零叠字与世界观栏高度、OP% 零描边、单曲榜 `SSS` 微胶囊及手机端工具箱双列紧凑高度）。
- **生产部署与双域名核验**：已使用 `--keep-vars` 正式部署至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Cloudflare Worker Version ID `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`，回滚版本 ID `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`），无 D1 数据库迁移与 R2 结构改动；390px / 1440px 双视口与双域名验收记录见 `docs/validation/v140/online-check.json`。
- **已知限制**：官方角色中 `label_id === "99"` 的 37 名特殊/联动无故事角色保留纯档案展示而不杜撰正文；全身立绘脊柱居中依赖前端同源画布像素检测并缓存至 `sessionStorage`，图片尚未解码完成或异常加载失败时回退原居中展示；第三方 OAuth、外部数据源与历史未知定数等既有说明维持不变。
