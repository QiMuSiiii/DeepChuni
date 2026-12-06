# v141 · 手机端新增角色故事缓存毒化根治与全站三主题 SEGA 官方街机 HUD 视觉重构

2026-11-25。接续 `v140`，完成两项核心交付：(1) 彻底根治手机端老用户看不见 `v140` 新增角色故事（`七海 あおい／夢の合わさる場所で` 11 话与「大肥鹅」6 章《深海查分志》）的缓存毒化 Bug，建立基于内容哈希 `storyRevision` 的四重防毒与容错自愈链路；(2) 新建 `src/arcade-hud141.css`，对全站三大主题（`X-VERSE-X`、`MATE`、`PARADISE LOST`）以及 `OVER POWER` 控制台（`#achievementConsole`）、分类 OP 折叠卡（`#categoryExplorer .composite-folder`）、故事弹窗和低动效静瓷表面实施系统性 SEGA 官方街机 HUD 视觉重构与高密度排版优化。三端运行时字节级一致（SHA-256 `0e03027db28c9787ee21bbc69cae8b8f2a3d4aab4cad1a71be43c8f7288d556a`，`39,326,345` 字节），全量回归 **`126 / 126`** 组一次性全绿，已发布 Cloudflare 生产 Worker Version `fcf905c9-9867-46a6-9f4c-576568a08a78`（回滚基线 `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`，无 D1 数据库迁移）。

## 1. 彻底根治手机端新增角色故事缓存毒化 Bug（四重防毒与容错自愈）
- **变更前**：`src/features105.js` 中的 `buildRev105()` 被封装在私有 IIFE 内未暴露至全局，导致 `src/story-archive139.js` 读取版本号失败并始终回退请求固定地址 `/asset/chunithm-story-index?v=139`；叠加 `src/server.js` 对 `/asset/*` 统一返回的 7 天强缓存（`max-age=604800`）以及前端 IndexedDB 持久写入，致使曾经访问过 `v139` 的手机端浏览器被永久锁死在旧版索引中，缺少 `nanami_aoi`（11 话）与 `siteOriginals`（大肥鹅 6 章）；同时旧版分片请求 `catch{}` 静默吞错，失败时误显示「当前暂未公开长篇文字章节」。
- **变更后（四重根治）**：
  1. **内容哈希版本化（`scripts/compose.mjs`）**：构建时实时计算 `chunithm-stories139.json` 内容哈希 `storyRevision`（本次为 `5a1a3945a93bd16b`），同步写入 `/api/build` 与前端注入对象 `CLIENT_ASSET_REVS141`，每次故事库更新自动切换全新资源 URL。
  2. **服务端版本校验缓存策略（`src/server.js`）**：对 `/asset/chunithm-stor*` 实施严格版本校验——请求参数 `?v=` 精确匹配当前 `storyRevision` 时返回长期 `immutable` 缓存；缺失版本参数或命中旧版参数（如 `?v=139`、`?v=v139`）时强制返回 `Cache-Control: no-store`，阻断历史残留 URL 继续毒化浏览器与边缘缓存。
  3. **全局构建版本暴露与强制刷新（`src/features105.js`）**：将 `window.buildRev105` 暴露至全局作用域，并为静态资源拉取补齐 `_fresh` 强制绕过缓存刷新通道。
  4. **前端自愈重拉、显式错误与竞态防护（`src/story-archive139.js`）**：加载索引时自动校验版本与结构完整性，命中陈旧 IndexedDB 缓存立即自愈重拉；彻底取消 `catch{}` 静默吞错，分片加载失败时展示明确报错容器（`.story-no-ep139.is-error141`）与可点击重试按钮（`[data-retry-story-shard]`），不再误报无章节；加入 `paintSeq` 异步序列校验防止快速切换角色或章节时发生视图竞态覆盖。

## 2. `OVER POWER` 控制台与分类 OP 折叠卡 SEGA 官方街机 HUD 重构（`src/arcade-hud141.css`）
- **6 档 OP 百分比金属/宝石通透渐变重塑**：重写 `.op-pct-tone128` 全部 6 档金属与宝石色阶渐变，彻底消除 `platina` 黄蓝硬切、`silver` 廉价纯蓝与 `gold` 暗褐发闷的问题，同时严格保持 `0px` 文字描边与 `text-shadow: none` 的清晰字形。
- **下一档目标 HUD 槽与范围比较重塑**：彻底消灭 `#achievementConsole .op-next-goal` 的 `0px` 直角白纸条补丁观感，升级为左侧带 `3px` 主题竖条的 `8px` 圆角内嵌磨砂 HUD 槽，同步重构 `.op-scope-comparison` 信息层级与可读性。
- **修复铭牌色污与桌面裁切历史 Bug**：根治 `src/record.css:4` 污染 `.award-plaque > span` 为泥土黄 `#b69a50` 以及 `src/possession.css:547` 锁死 `max-width: 126px` 导致桌面端 `ALL SSS / ALL SSS+` 铭牌被硬裁切的历史问题，全面重塑为紧凑切角街机金属铭牌。
- **棱镜切角进度光轨与完整动效契约**：将 `.gem-bar` 升级为带 `10%` 精微刻度的棱镜切角光轨，完整保留 `prism-wash-gpu85 1.5s`、`award-shine85` 与 `body.lowmotion` 零动效契约。
- **高密度街机水晶数据磁贴与双栏布局**：达成标记与评级分布升级为高密度街机水晶数据磁贴——移动端评级分布采用 **`3 列 × 2 行`** 紧凑栅格，单张分类等级卡（`.composite-folder`）高度由约 `585px` 压实至约 **`370px`**，手机一屏可同时浏览 2 张以上等级卡；桌面端 `#categoryCards.composite-groups` 升级为 **2 列双栏网格**，并修复 `.rail-empty` 空轨右飘收缩问题。

## 3. 全站三主题深度美学纯化、官方竖屏素材启用与弹窗/低动效优化
- **`X-VERSE-X`（苍穹晶界）**：移动端启用 SEGA 官方竖屏原图 `/theme/art-xvx-mobile`；全站清扫旧灰紫文字、`--glass-pill` 残紫与主页差值残紫，统一为冰川天青与棱镜蓝阶。
- **`MATE`（暖阳电音）**：全面确立柠檬暖黄 `#ffcf25` + 电光青 `#00a8ba` + 珊瑚蜜桃 `#ff6b6b` + 深绀字墨 `#232036` 官方电音色系，卡片顶部嵌入 `3px` 动感斜纹饰带，彻底清扫顶栏许愿箱、`OVER POWER` 控制台、侧栏头像框、页脚与空态的残留冷紫色。
- **`PARADISE LOST`（曜石霓虹）**：移动端启用 SEGA 官方竖屏原图 `/theme/art-paradiselost-mobile`；清零全站低对比暗紫文字（含 `.op-scope-comparison`、`#filterCount`、侧栏 `Avatar` 标题、`versions` 提示与页脚）及全部残留浅白块（含【我的角色】`tier-normal` 卡片与底栏、内联目标编辑器、筛选面板与账号弹窗）；同步优化 `ALL SSS` 香槟暗铂铭牌区分度。
- **故事典藏弹窗与低动效静瓷升级**：优化 `#storyArchiveDialog139` 移动端搜索栏与筛选控件的同行网格排版及不截断章节标签；同步升级三套主题在 `body.lowmotion`（动效 OFF）下的静态晶瓷表面质感。

## 4. 构建、全量测试、部署状态与已知限制
- **三端构建字节级一致**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 完全一致，SHA-256 `0e03027db28c9787ee21bbc69cae8b8f2a3d4aab4cad1a71be43c8f7288d556a`（`39,326,345` 字节；`appRevision: "d2f21cf803fceac2"`、`cssRevision: "2375120b758c71ba"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "fc0a22e568dde4c6"`，见 `docs/validation/v141/build-verification.json`）。
- **全量回归测试**：全部 **`126 / 126`** 组自动化与浏览器回归测试一次性通过（含新增 `tests/v141-arcade-hud-stories-browser.mjs`，全量验证 `/api/build` `storyRevision`、旧参 `?v=139`/`?v=v139` 返回 `no-store`、当前版本返回 `immutable`、`window.buildRev105` 全局暴露、`character-11300`（七海 葵 11 话）与 `avatar-blue-whale-reference`（大肥鹅 6 章）真实浏览器抓包命中 `?v=${storyRevision}`、分片 HTTP 500 容错报错与一键重试自愈，以及 `320px / 390px / 1440px` × `xvx / mate / paradiselost` 9 组视口主题零溢出、HUD 紧凑高度、`3 列 × 2 行` 评级栅格、桌面双栏、`award-plaque` 零泥黄、OP% 零描边阴影、`MATE` 零冷紫与 `PARADISE LOST` 零浅白块和高对比可读性，见 `docs/validation/v141/test-results.json`）。
- **生产部署与双域名核验**：已使用 `--keep-vars` 正式部署至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Cloudflare Worker Version ID `fcf905c9-9867-46a6-9f4c-576568a08a78`，回滚基线 `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`），无 D1 数据库迁移与 R2 结构改动；线上验收记录路径见 `docs/validation/v141/online-check.json`。
- **已知限制**：曾经命中旧缓存的手机客户端在首次打开 `v141` 新版 HTML 后将自动切换至携带 `storyRevision` 的全新 URL 并完成 IndexedDB 自愈刷新，无需手动清缓存；第三方 OAuth、外部数据源、未知历史定数及官方无故事角色（`label_id === "99"`）等既有说明维持不变。
