# DeepChuni（CHUNI_RECORD）完整项目交接文档（全新会话零前置版 · `v107.20`）

> **用途**：供全新开启的 AI 会话从零无缝接手项目，无需阅读任何历史聊天记录。  
> **本地项目根目录**：`C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2`  
> **线上生产版本**：`v107.20`（发布时间：`2026-11-20 11:06 UTC+8`）  
> **注意**：项目根目录的 `AGENTS.md` 底部交接状态仍停留在旧版 `v104`，请以**本文件 + `DEPLOYMENT_STATUS.json` + 当前 `src/` 源码**为准。

---

## 一、项目概览与线上生产坐标

**DeepChuni | 深度查分** 是面向音游 **CHUNITHM（中二节奏）** 玩家的全栈 Web 查分与数据分析平台，覆盖国服（X-VERSE-X）与日服（MATE + 282 首历史删除曲）的成绩同步、OverPower（OP）与 Rating 精确核算、分类/版本进度、段位认定、地图课题曲、推分沙盒与待打清单、自定义 B50 分表、高清双主题分表海报导出、群体样本与同分强弱雷达、全站排行榜、站内通知/许愿箱社区以及独立管理后台。

### 线上基础设施坐标（Cloudflare Production）
| 项目 | 线上真实配置 |
| :--- | :--- |
| **线上正式地址** | `https://deepchuni.xyz`（管理后台：`https://deepchuni.xyz/admin`） |
| **Cloudflare Worker** | `deepchuni`（配置位于 `deploy/cloudflare/wrangler.jsonc`） |
| **当前线上 Version ID** | `c39b543f-fac6-4385-9f22-ae77a24e2cf8` |
| **上一可回滚 Version ID** | `3320d913-06bd-4c02-9949-e577ff6a2a2a`（`v107.19`） |
| **三端运行体一致 SHA-256** | `cb86e491a421225013ea32bea30d80fe53f228eaf5e01ad504b04a5553b028a4` |
| **当前资源修订号 (`/api/build`)** | `appRevision: 5d45788f088da05a` · `cssRevision: 2b3a94d3625fbb43` · `interfaceRevision: 8d58a7a8292d449c` |
| **Cloudflare D1 数据库** | `deepchuni-v71`（ID：`<D1_DATABASE_ID>`，最新迁移 `0010_v107_lb_cache.sql`） |
| **Cloudflare R2 存储桶** | `deepchuni-social-images`（Binding：`SOCIAL_IMAGES`；存社区私有图 + `public-assets/` 前缀 1,595 项公共资源） |
| **D1 Time Travel 恢复点** | `00000232-00000000-00005125-f9506f429515e1e1060acc4f20bc0ac7` |
| **当前真实线上数据规模** | `397` 用户 / `376` 数据源 / `367` 群体样本 / `364,200` 样本谱 / `380,874` 排行谱索引 |

### 不可违背的工程铁律
1. **三端同构零漂移**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 必须由同一套 `src/` 构建生成，SHA-256 必须完全一致（由 `scripts/verify-release.mjs` 强制校验）。
2. **双主题 + 多视口零溢出**：任何界面改动必须在 **`X-VERSE-X`** 与 **`MATE`** 双主题下，覆盖桌面端（`1440×900`）与移动端（`390×844`、`360×780`）检查无横向溢出、无遮挡、无断图，官方美术资产严守原始长宽比。
3. **动效可关闭**：所有动画必须完整响应顶栏「动效 OFF」（`body.lowmotion`）与系统 `@media (prefers-reduced-motion: reduce)`。
4. **安全与隐私红线**：绝不导出或提交真实用户库/密钥/Token（`DATA_KEY`、`ADMIN_TOKEN`、`LXNS_*`、`FISH_*`、`QQ_*`）；不用演示档案冒充真实玩家进入群体样本或排行榜；不向前台玩家泄露群体样本的「拟合 B50 Rating」数值。

---

## 二、整体架构与构建流水线

本项目采用**零前端框架（Vanilla ES + Canvas 2D）+ 单源同构编译**架构，通过 `scripts/compose.mjs` 将 `src/` 拼接编译为一套可在 **Cloudflare Workers + D1 + R2** 与 **Node.js `>=22.5` (`node:sqlite`) 独立服务** 同时运行的 ESM 运行体：

```text
src/ (前端 JS/CSS/HTML + 共享领域算法 + 服务端路由 + JSON 曲库/段位/地图 + 1,984 张 WebP 曲绘)
  │
  ├──► node scripts/build-cloudflare.mjs
  │      ├── scripts/compose.mjs            ──► worker/index.js + build-info.json
  │      ├── scripts/build.mjs              ──► dist/server/index.js (与 worker/index.js 字节相同)
  │      ├── scripts/prepare-cloudflare.mjs ──► deploy/cloudflare/app.mjs
  │      │                                      deploy/cloudflare/public/{index.html,app.js,app.css,_bundled/*,_jackets/*}
  │      ├── scripts/prepare-cloudflare-admin.mjs & prepare-admin73.mjs ──► admin-console.mjs + admin 静态资源
  │
  ├──► node scripts/package-selfhost.mjs    ──► deploy/standalone/{app.mjs,server.mjs,db.mjs,admin-console.mjs,drizzle/*,assets/*}
  ├──► node scripts/validate-artifact.mjs   ──► 校验 ESM 与 default.fetch 导出
  └──► node scripts/verify-release.mjs      ──► 校验三端 SHA-256 与 /api/build 元数据一致
```

### 2.1 `scripts/compose.mjs` 拼接顺序（极重要，决定全局符号与 CSS 覆盖优先级）
- **外置 CSS (`/app.css?v=<cssRevision>`)**：共拼接 47 个 CSS 文件，按年代递进，最关键尾部顺序为：
  `base.css → ... → possession.css → interface67..102.css → performance104.css → features105.css → features107.css`
  （`features107.css` 位于最末端，逾 6,150 行，掌控排行榜、版本称号特效、主页称号尺寸、紧凑筛选栏及 MATE 移动端布局。）
- **外置前端 JS (`/app.js?v=<appRevision>`)**：
  `vendor/pinyin-pro-3.27.0.js → domain.js → performance-domain104.js → creator-search103.js → search104.js → score-domain.js → app.js → features.js → refactor-domain.js → insights-domain.js → merge-domain.js → community.js → csv-import.js → json-import.js → import-review.js → refactor.js → theme-controller.js → share-export.js → evolution.js → theory71.js → tools67.js → random68.js → interface67.js → score-editor.js → avatar-domain.js → avatars.js → ... → interface102.js → perf-cache105.js → features105.js → features107.js`
- **服务端 Worker 运行体**：内嵌 `BUILD_INFO`、`HTML`/`APP`/`CSS`（Cloudflare 包中剥离为 `env.ASSETS.fetch`）、`CATALOG`、`HISTORY_SNAPSHOTS`、`COURSES_DATA`、`DELETED_SONGS_JP`、`MAPS_DATA`、`PROFILE_TROPHIES`、`CHUNIREC_SNAPSHOT`、`JACKET_INDEX`、`JACKET_THUMBS90`、`AVATAR_CATALOG` 等常量，依次拼接 `avatar-server.js → score-domain.js → score-server.js → fish-records77.js → fish-oauth77.js → wishes-server.js → [app.js 核心数学片段] → domain.js → lxns79-server.js → growth79-server.js → read-cache99.js → social100-server.js → server.js`。
- **Cloudflare 请求入口**：`deploy/cloudflare/entry.mjs` 统一做 HTTP→HTTPS 308 跳转、`/healthz` 健康检查，将 `/admin*` 与 `/api/admin/*` 分发至 `admin-console.mjs`，其余全部交由 `app.mjs`，并对 `/api/session` 注入 `admin_access` 标记。

### 2.2 环境变量与 Secrets
- **Cloudflare `wrangler.jsonc` 明文 vars**：`PUBLIC_ORIGIN` (`https://deepchuni.xyz`)、`ADMIN_USER_ID`、`ADMIN_USERNAME` (`2759983778`)、`FISH_CLIENT_ID`、`LXNS_CLIENT_ID`。
- **Cloudflare Secrets（线上已配置，勿覆盖/导出）**：`DATA_KEY`（64 位 hex，用于 AES-GCM 加密数据源凭据）、`LXNS_CLIENT_SECRET`、`LXNS_DEVELOPER_TOKEN`、`FISH_CLIENT_SECRET`、`QQ_CLIENT_ID`、`QQ_CLIENT_SECRET`、`ADMIN_TOKEN`（可选）。
- **Standalone Node.js**：参考 `.env.example`，使用 `node:sqlite` 读取 `deploy/standalone/drizzle/meta/_journal.json` 自动幂等建表/迁移；支持仅凭已绑定管理员会话登录 `/admin`（无需强制配置 `ADMIN_TOKEN`）。

---

## 三、核心源码文件地图

| 模块分类 | 核心文件 | 职责说明 |
| :--- | :--- | :--- |
| **共享数学与领域规则** | `src/app.js`（数学段）、`src/domain.js` | `rating`、`ratingUnits`、`power`、`sumOP`、`bestSelection`、`profileRating`、`selectPlayerOPCharts`、`playerOPContributionRows101`、`lampRank108`、`normalizePossessionBoard108`、`computeEarnedPossessionBoard108`、`versionTrophyTier108`、`resolveTrophyColor108`、`CANONICAL_GENRES108` |
| **多源/沙盒/雷达/修正** | `src/merge-domain.js`、`src/score-domain.js`、`src/refactor-domain.js`、`src/insights-domain.js`、`src/performance-domain104.js` | 多源成绩合并、B50 模拟沙盒、同分强弱雷达分类、本地改分 `_scoreOverrides` 合并、OP 快照不可变缓存 |
| **检索与创作者索引** | `src/search104.js`、`src/creator-search103.js`、`src/pinyin.json`、`src/aliases.json` | 曲名/全拼/首字母/别名/曲师/谱师检索，含策展马甲映射（如 `柠檬 → Lemon/レモン/MONSTER`、`桃子猫`、`企鹅`、`sskr`） |
| **服务端主路由与同步** | `src/server.js`、`src/growth79-server.js`、`src/score-server.js`、`src/lxns79-server.js`、`src/fish-oauth77.js`、`src/fish-records77.js` | 账号会话、AES-GCM 密封、OAuth 登录与成绩拉取、国服/MATE B50 与标准 OP 计算、周四更曲自动失效、排行榜快照与头像接口、待打清单自动核销、样本入池 |
| **服务端社区与缓存** | `src/social100-server.js`、`src/wishes-server.js`、`src/read-cache99.js`、`src/avatar-server.js` | 许愿箱、站内公告与未读通知红点、R2 私有图片上传与回收、D1 并发防击穿缓存 `read_cache99` |
| **前端核心交互与视图** | `src/page.html`、`src/app.js`、`src/refactor.js`、`src/features.js`、`src/community.js`、`src/interface67..102.js` | 7 大主标签页渲染、个人主页/称号/未解禁管理弹窗、曲目筛选与排序、版本进度、群体样本与 `chunirec` 统计、计算器、工具箱 |
| **v105–v107 特性前端** | `src/perf-cache105.js`、`src/features105.js/.css`、`src/features107.js/.css` | IndexedDB 缓存、段位认定/随机抽曲/自定义段位、To-Do 清单、B50 沙盒、同分雷达、三档曲库与删除曲、自定义 B50 (`1JUSTICE30`)、地图课题曲、全站排行榜与 60fps 动效、无框版本称号特效 |
| **Canvas 导出与主题** | `src/share-export.js`、`src/level-export99.js`、`src/theme-controller.js`、`src/motion89.js` | 强制 5 曲/行 `1920px` 双主题分表/名片/等级分数表 PNG 导出、XVX/MATE 主题切换、动效开关 |
| **导入模块** | `src/csv-import.js`、`src/json-import.js`、`src/import-review.js` | CSV / 日服 Chuni-Net JSON 导入（完整支持 `id = 0` 与 282 首删除曲）及差异预览 |
| **管理后台** | `deploy/cloudflare/admin-console.mjs`、`src/admin.mjs`、`src/admin73.html/.js/.css`、`src/admin-social100.js` | 站点概览、`visit_count` 统计、`0.1` Rating 分段面板、按数据源分类用户、用户资料卡（含拟合 B50）、三栏群体样本管理与回填、公告/许愿审核 |
| **核心内置数据与资源** | `src/catalog-24000.json`、`src/history-snapshots.json`、`src/deleted-songs-jp.json`、`src/courses.json`、`src/maps.json`、`src/chunirec-snapshot.json`、`src/profile-trophies.json`、`src/jacket-thumbs90.json`、`src/assets/jackets90/` | 6 版定数快照（含 MATE `25000` 1,702 首 / 6,921 定数）、282 首删除曲、5 版本段位、95 张地图课题曲、`chunirec` 6,595 谱 + 28 分段 `bestStats` (1,593 条)、1,984 张 256px WebP 本地曲绘 |

---

## 四、完整数据库 Schema（全部 29 张表）

SQLite / Cloudflare D1 同构 Schema（由 `drizzle/0000_accounts.sql` ～ `0013_v107_lb_cache.sql` 演进，Cloudflare 生产迁移位于 `deploy/cloudflare/migrations/0001..0010`）：

### 4.1 账号、会话与身份认证（6 张）
- **`users`**：`id(PK), username, display_name, password_hash(PBKDF2-SHA256 100k), password_salt, qq, created_at, password_login_enabled, last_visit_at, preferences_json, active_source_id, login_count, last_login_at, visit_count`
- **`sessions`**：`token_hash(PK), user_id, expires_at`（Cookie：`chuni_session`，30 天 HttpOnly Secure SameSite=Lax）
- **`identities`**：`provider(PK), subject(PK), user_id, created_at`（绑定落雪/水鱼/QQ 外部身份）
- **`oauth_states`** / **`external_auth_states`**：`state_hash(PK), user_id, verifier(AES-GCM), expires_at`
- **`auth_attempts`**：`attempt_key(PK), count, expires_at`（15 分钟 12 次防爆破限流）

### 4.2 玩家数据源、健康状态与历史快照（4 张）
- **`sources`**：`id(PK), user_id, provider('lxns'|'fish'|'json'|'csv'|'manual'), mode, friend_code, credentials(AES-GCM), payload(JSON), synced_at, refreshing_until, preferences(JSON), bound_at, summary_meta(JSON), source_tag('cn_arcade'|'hand'|'other'), sample_eligible, sample_opted_out`
  > ⚠️ 注意：`sources` 表的时间字段是 **`synced_at`** 与 **`bound_at`**，**没有 `created_at` 列**！
- **`source_health`**：`source_id(PK), status, attempted_at, succeeded_at, error_code, error_message`
- **`source_snapshots`**：`id(PK), source_id, recorded_at, fingerprint, summary, changes, records`（单源最多保留最近 60 条成长快照）
- **`upstream_limiter`** / **`lookup_cache`**：上游频率控制与临时查询缓存

### 4.3 群体样本与派生只读缓存（3 张）
- **`samples`**：`sample_key(PK), user_id, source_id, version, rating_band, submitted_at, rating(REAL, 混合B50拟合Rating)`
- **`sample_charts`**：`sample_key(PK), song_id(PK), difficulty(PK), score(>=950000), rank, lamp, in_best`
- **`read_cache99`**：`cache_key(PK), generation, payload, expires_at, created_at`（防并发击穿派生统计缓存，上限 24 条、单条 `<900KB`、TTL 1h）

### 4.4 全站排行榜索引与每日快照（3 张）
- **`leaderboard_charts107`**：`source_id(PK), song_id(PK), difficulty(PK), score, lamp` + 索引 `idx_lb_charts107(song_id, difficulty, score DESC)`（仅存原始成绩，忽略本地改分）
- **`leaderboard_indexed107`**：`source_id(PK), synced_at`
- **`leaderboard_snapshots108`**：`cache_key(PK), day_key(YYYY-MM-DD UTC+8), payload, updated_at` + 索引 `idx_lb_snapshots108_day(day_key)`

### 4.5 待打清单（1 张）
- **`user_todos`**：`id(PK), user_id, song_id, difficulty, target_type, target_value, note, status, baseline_score, baseline_combo, resolved_score, resolved_at, created_at, updated_at`（`UNIQUE(user_id, song_id, difficulty)`）

### 4.6 社区许愿箱、站内公告、通知与 R2 私有图片（10 张）
- **`feedbacks`**：`id(PK), user_id, username, content, is_public, is_anonymous, anon_avatar_id, anon_avatar_name, created_at, client_ip, kind('wish'|'announcement'), title, announced_at, is_admin, like_count, comment_count, image_count, submission_key, status`
- **`feedback_comments`**：`id(PK), feedback_id, user_id, username, avatar_id, content, created_at, reply_to, reply_name, is_admin, is_anonymous, like_count, image_count, submission_key`
- **`feedback_likes`** / **`comment_likes100`**
- **`notifications100`** / **`notification_state100`** / **`announcement_reads100`**
- **`social_images100`** / **`social_image_usage100`** / **`social_image_cleanup100`**

### 4.7 管理后台审计（1 张）
- **`admin_audit`**：`id(PK), action, subject, created_at`

### 4.8 关键 JSON 字段契约
- **`sources.summary_meta`**：`{ player: { name, rating, rating_possession, level, reborn_count, characterId, trophy }, cnRating, cnRatingChecked, cnOp, cnOpMax, cnOpPct, mateRating, mateRatingChecked, partial, scoreCount }`
- **`sources.preferences`**：`{ displayName, board, boardManual, _syncedBoard(内部), avatar, avatarData(<=130KB base64), trophyId, hideFriendCode, autoSyncAvatar(默认true), targetOpPct, categoryTargetOpPct, quickSyncPriority, opExclusions/opLockedSongs/opLockedCharts, _scoreOverrides(内部) }`

---

## 五、CHUNITHM 核心规则与数学公式（严禁随意改动）

### 5.1 单曲 Rating 与总 Rating（官方 0.01 截断口径）
- 区间线性插值（`rating(c, s)` in `src/app.js`）：
  - `≥ 1,009,000` (SSS+)：`c + 2.15`（封顶）
  - `1,007,500 ～ 1,008,999` (SSS)：`c + 2.0 + (s - 1007500) / 10000`
  - `1,005,000 ～ 1,007,499` (SS+)：`c + 1.5 + (s - 1005000) / 5000`
  - `1,000,000 ～ 1,004,999` (SS)：`c + 1.0 + (s - 1000000) / 10000`
  - `975,000 ～ 999,999` (S)：`c + (s - 975000) / 25000`
  - `< 975,000`：按 925k / 900k / 800k / 500k 分段递减并截断 `≥ 0`
- **每首先向下截断至 `0.01`**：`ratingUnits(v) = Math.floor(Math.max(0, v) * 100 + 1e-7)`。
- **B30 / N20 分组与版本定数**：
  - 国服 `X-VERSE (24000)` / `X-VERSE-X (24500)`：`NEW 20` 混合 `24000 + 24500`；
  - 日服 `MATE (25000)`：`NEW 20` 仅 `25000`；
  - `VERSE (23000)`：`NEW 20` 混合 `22500 (LMNP) + 23000`；
  - 历史六版定数独立选择，未知历史定数保持未知、绝不借用他版冒充；
  - 总 Rating 为 `(∑ B30 ratingUnits + ∑ N20 ratingUnits) / (denom * 100)` 再按 `0.01` 向下截断（`denom = 50`，旧版 B30 为 `30`）。
  - B50 模拟沙盒 `simulateB50WhatIf().deltaUnits` 为总和单位，展示单曲推分对总 B50 的净变化必须通过 `fmtB50Delta108(sim)` 除以 `denom * 100`。

### 5.2 OverPower（OP）精确整数算法与「OP 构成」规则
- **单谱 OP (`power(c, s, fc)`)**：
  - `s < 975,000`：`Math.floor(rating(c, s) * 100 + 1e-7) / 20`
  - `s ≥ 975,000`：以万分之一为单位整数累加 `units = Math.round(c * 50000)` + 分段分值增益（S `+2/分`、SS `+5/分`、SS+ `+10/分`、SSS `+15/分`）+ 灯牌奖励（`1,010,000` `+12500` / `+1.25`、AJ/AJC `+10000` / `+1.0`、FC `+5000` / `+0.5`），最终 `Math.floor(units / 50) / 200`（严格量化至 `0.005` OP 步进）。
  - 单谱理论上限 `maxOp = (c + 3) * 5`。求和统一使用 Kahan 补偿求和 `sumOP()`，截断展示用 `opFixed`（勿用四舍五入 `.toFixed`）。
- **主页个人 OP 与分类 OP「OP 构成」规则**：
  - 每首曲目在普通难度 `0..4`（排除 WE、未上线、用户标记未解禁、删除曲）中取**最高实际 OP 的单一代表谱**贡献实际 OP；理论上限独立取最高。
  - 分类 OP 处于「OP 构成」模式时，仅让全曲代表谱参与该分类范围内的点灯、评级与进度统计，非贡献谱排在列表末尾（分页前）。
  - 删除曲（`deleted-songs-jp.json` 共 282 首）严格排除出 OP 与 B50，列表置于常规曲目之后并标注 `【削除曲】`。
- **同分灯牌与 Full Chain 优先级**：
  - `lampRank108`：`AJC (3) > AJ (2) > FC (1) > 无 (0)`；同分去重必须同时比较灯牌避免丢 `0.5 / 1.0 OP`。
  - `MERGE_CHAIN_RANK`：`fullchain`（白金，2）`>` `fullchain2`（金，1）。
- **`1JUSTICE30` 整数反推公式**：仅匹配 `full_combo === 'alljustice'` 且 `score === 1010000 - Math.floor((10000 + notes - 1) / notes)`。

### 5.3 五档底板判定与周四更曲防倒挂
- 官方五档底板（`normalizePossessionBoard108` 统一 `platinum → platina`）：
  - `rainbow`：全解禁 MAS/ULT 最低 `SSS` + `OP ≥ 99.50%` + `RT ≥ 16.00`
  - `platina`：最低 `SS+` + `OP ≥ 99.00%` + `RT ≥ 16.00`
  - `gold`：最低 `SS` + `OP ≥ 97.50%` + `RT ≥ 16.00`
  - `silver`：最低 `S` + `RT ≥ 16.00`
  - `none`：无底板
- 落雪源优先信源站 `rating_possession`；水鱼源因上游不返回底板，服务端调用 `computeEarnedPossessionBoard108` 按实绩核算；未验签 `json`/`csv` 不可伪造解锁底板。
- 偏好状态机通过 `_syncedBoard` + `boardManual` 区分「自然升阶自动升级」「周四掉底自动封顶」「玩家主动选低阶底板保留」。
- `ensureCnStandardCatalog107` 追踪下一首未发售新曲的 `release_date + 'T07:00:00+08:00'`，到点自动失效缓存并用实时统一 `liveMaxOp` 重算全站排行榜 OP% 与底板封顶（`resolveLeaderboardBoard108`）。

---

## 六、完整 HTTP API 清单

- **认证与账号**：`POST /api/auth/{register,login,logout,reset-password}`、`GET /api/session`、`GET/PATCH /api/account`、`GET/PATCH /api/account/preferences`、`POST /api/account/{password,password/set,active-source,quick-sync,visit}`、`DELETE /api/account/qq`
- **第三方 OAuth 与查分**：`GET /api/oauth/{lxns,fish,qq}/start`、`POST /api/oauth/lxns/register`、`/oauth/{lxns,fish,qq}/callback`、`GET /api/lookup/lxns`、`GET /api/collections/lxns`、`POST /api/sync`
- **数据源、成绩编辑与导入**：
  - `GET /api/sources`、`GET/DELETE /api/sources/:id`（带 `ETag: "src-...-${prefSig}"` 与 `304`）、`POST /api/sources/:id/sync`、`GET /api/sources/:id/sync-status`、`GET /api/sources/:id/recents`
  - `PATCH /api/sources/:id/preferences`（返回 `{ preferences, prefSig }`）、`PATCH /api/sources/:id/tag`、`POST/DELETE /api/sources/:id/sample`
  - `PATCH/DELETE /api/sources/:id/scores/:song/:diff` & `POST .../restore`（本地改分/删分/恢复，存入 `_scoreOverrides`）
  - `GET/POST/DELETE /api/manual-scores`、`POST /api/import/{csv,file}`
- **曲库与业务元数据**：`GET /api/build`、`GET /api/catalog`（支持 `?fast=1`）、`GET /api/catalog/query`（`cn|jp|jp_all`）、`GET /api/catalog/fish-charts`、`GET /api/courses`、`GET /api/maps`、`GET /api/deleted-songs`、`GET /api/aliases`、`GET /api/pinyin`、`GET /api/avatars`、`GET /api/profile-trophies`、`GET /api/jackets/manifest`
- **待打清单 / 社区样本 / 排行榜**：
  - `GET/POST/PATCH/DELETE /api/todos`
  - `GET /api/community`（`read_cache99` 缓存）、`GET /api/community/chunirec`
  - `GET /api/leaderboard?type=op|rating|song&songId=&difficulty=`（每日 00:00 UTC+8 快照 + 原始成绩防刷榜）
  - `GET /api/leaderboard/avatar/:sourceId?v=<sig>`（独立边缘缓存自定义头像）
- **许愿箱、通知与静态资源**：`/api/wishes*`、`/api/notifications*`、`/api/social/*`、`/app.js`、`/app.css`、`/theme/*`、`/game-art/trophy/:id`、`/_jackets/<sha256>.webp`、`/favicon*.png`
- **管理后台 (`/admin`)**：`/api/admin/console/{session,login,logout,overview,users,user,profile-card,profile,scores,score,backfill-samples,withdraw-sample,health-audit,health-repair,social,wish-comments,comment/delete,audit,revoke-sessions,account-login}` 等。

---

## 七、前端架构、双主题与关键交互/性能优化

### 7.1 七大主页面与核心弹窗
- **主导航标签**：`个人主页 (profile)`、`乐曲成绩 (records)`、`分类 OP (op)`、`版本进度 (versions)`、`群体样本 (community)`、`计算器 (calculator)`、`排行榜 (leaderboard)`（全部 7 页右上角统一 `#globalSync` 同步按钮）。
- **核心弹窗**：`#profileEditor`（编辑资料 + 称号实时预览 `#trophyPreview108` + 保存头像 + 自动同步头像开关 + 未解禁谱面管理 `#opLocksDialog`）、`#bindDialog`、`#accountsDialog`、`#siteAccountDialog`、`#appearanceDialog`、`#detailDialog`（含直达单曲榜）、`#shareExportDialog`（5 曲/行双主题海报导出）、`#courseDialog105` / `#customCourseDialog105` / `#courseRandomDialog105`、`#mapExplorerDialog107`、`#todoQueueDialog105`、`#b50SandboxDialog105`、`#comboQueryPanel107`（仅 B50 显示）、`#feedbackDialog`（许愿箱与通知中心）。

### 7.2 视觉体系与 `v107.20` 称号特效规格
- **双主题**：`X-VERSE-X`（棱镜苍穹）与 `MATE`（暖金波普，移动端采用官方分层合成 `art-mate-mobile.webp`，`body>header` 锁定不透明 `z-index: 200` 防止滚动透底）。
- **称号比例与特效**：
  - 文本称号全站去 `◆`，7 档流光配色 + 超长自动平滑往返跑马灯（`updateTrophyMarquee108` 单 `rAF` 批量写-读-写）。
  - 官方版本抠图称号（`Spirit / Tribute / Legend of ...`）严格零矩形边框、宽度驱动 `height: auto`（桌面 `560×68`，手机 390px 下 `339×41`，`aspectErr = 0`）：
    - `Spirit`：冰晶底晕 + 透明通道遮罩（`--ver-mask`）单扫光；
    - `Tribute`：香槟白金底晕 + 遮罩双扫光 + 3 枚白金星芒；
    - **`Legend`（`v107.20`）**：**已移除斜扫**，满配 8 重无框抠图特效——② 极光全彩色相底晕、③ 抠图三色动态霓虹轮廓 `drop-shadow`、④ 8 枚异步多色四角星芒、⑤ 10 粒上升彩虹微光星尘、⑥ 抠图剪影能量冲击波、⑦ 青粉霓虹立体色散呼吸、⑧ 双色 3D 前后环绕流光星轨（`z-index: 1 <-> 9` 穿梭 `z-index: 4` 徽章前后）、⑨ 轻盈失重悬浮呼吸；排行榜 `Legend` 胶囊同步无斜扫、保留炫彩底色+双星芒。

### 7.3 关键性能与缓存链路
1. **源数据双层强一致缓存**：服务端 `GET /api/sources/:id` ETag 含 `prefSig108(preferences)`；前端 `perf-cache105.js` IndexedDB（`deepchuni-idb-v1`）键为 `source:${id}:${syncedAt}:${sourceTag}:${scoreRevision}:${prefSig}`，修改偏好后必须 await `idbCache105.invalidateSource(id)`。
2. **排行榜零等待与 60fps**：首页空闲/悬停/触摸静默预热 + `sessionStorage` (`chuni_lb_v5_`) `16ms` 秒开；Worker 内存 LRU + D1 `leaderboard_snapshots108` (`lb:v4:`) 每日 00:00 (UTC+8) 惰性刷新，后台回填与快照落库均走非阻塞 `ctx.waitUntil`；DOM 侧启用 `content-visibility: auto`、`IntersectionObserver` `.lb-fx-visible108` 视口按需动效与 `.lb-scrolling108` 甩滚瞬时暂停。
3. **三级曲绘缓存**：`/_jackets/<sha256>.webp` (`immutable`, 1,984 张全覆盖) → Cloudflare Cache API → R2 `public-assets/jackets-id/<id>` → 回源。

---

## 八、日常开发、测试、部署与防踩坑清单

### 8.1 标准开发-构建-测试-部署流程
```powershell
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2"

# 1. 构建三端产物并校验一致性（每次修改 src/ 后必跑）
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs

# 2. 核心快速单元测试
node tests/domain.mjs
node tests/refactor.mjs
node tests/score67.mjs
node tests/v105_features.mjs
node tests/v106_samples.mjs

# 3. 完整 101+ 组回归（含浏览器测试）
node scripts/test.mjs

# 4. 部署 Cloudflare 生产环境
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare"
npx.cmd wrangler deploy

# 5. 线上烟雾核验
node -e "(async()=>{console.log(await (await fetch('https://deepchuni.xyz/api/build')).json());})()"

# 6. 如需立即刷新当日线上排行榜缓存（并可配合部署清内存缓存）
npx.cmd wrangler d1 execute deepchuni-v71 --remote -c wrangler.jsonc --command="DELETE FROM leaderboard_snapshots108;"

# 7. 紧急回滚至 v107.19
npx.cmd wrangler rollback 3320d913-06bd-4c02-9949-e577ff6a2a2a
```

### 8.2 高频防踩坑注意事项
1. **CSS 优先级**：`features107.css` 对主页 Legend 称号 `img` 使用了三段高优先级 `!important` 选择器（line 5334），覆盖 `animation` 或 `filter`（尤其是 `body.lowmotion` / `prefers-reduced-motion`）时必须保持同等优先级；`.ver-fx-orbit108` 绝不能加 `z-index`/`transform`。
2. **缓存键同步递增**：变更排行榜接口结构时须同步递增服务端 `lb:v4:` 与前端 `chuni_lb_v5_` 前缀（或清 D1 快照表）。
3. **已知小边界**：`POST /api/manual-scores`（`src/server.js:935`）目前仍保留 `id < 1` 校验（其他全链路已放通 `id = 0` 《天体観測》）；`src/app.js` `renderBase()` 对 `#rankFilter` 需保留空值回退 `'0'` 及可选链保护以防手机 Safari 报错；`deploy/standalone/data/` 含本地开发 SQLite 文件，打包发行 zip 时严禁包含。
4. **Windows & Playwright 规范**：PowerShell 重定向 `>` 会写 UTF-16LE，写文件请用 Node 或 `Out-File -Encoding utf8`；Playwright 启动浏览器用 `chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true }))` + `waitUntil: 'domcontentloaded'`；因 CSP 禁止 `fetch('blob:...')`，读取导出图请借临时 Canvas `drawImage` + `toDataURL()`。
5. **发布后文档同步**：每次正式部署完成后，同步更新 `DEPLOYMENT_STATUS.json`、`UPDATE_LOG_v107.md` 及交接快照中的 `provider_version_id`、`rollback_version_id`、三端 `runtimeSHA256` 与修订号。
