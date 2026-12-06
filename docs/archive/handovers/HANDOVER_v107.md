# DeepChuni | 深度查分 · 完整工程交接文档（v107.24）

> **用途**：全新 AI 会话零前置接手，不需要任何历史聊天记录。
> **生成时间**：2026-11-20 16:42 UTC+8
> **权威顺序**：本文件 → `DEPLOYMENT_STATUS.json` → `src/` 源码 → `HANDOVER_COMPLETE_v107_20.md`（仅可参考 Schema/API，版本数字已过期）
> **警告**：根目录 `AGENTS.md` 底部交接状态停留在 `v104`，禁止作为版本依据。

---

## 0. 接手前必须知道的现状（最重要）

| 项目 | 当前真实值 |
| :--- | :--- |
| 线上正式站 | `https://deepchuni.xyz`（后台 `/admin`） |
| 线上版本 | `v107.24`（`VERSION.json` / `VERSION.txt` 仍为 `v107`） |
| Cloudflare Worker | `deepchuni`，Version ID `096ffbda-26a9-4b9f-bb36-03e52b622f46` |
| 三端运行体 SHA-256 | `8bf03dff932eec237dd64c2b79e155d0ae8987d05ac431403c4b8e105a73bdca` |
| 静态指纹 | `appRevision cada1a53c1a64a87` · `cssRevision 3ba2f27e3d3111e3` · `interfaceRevision 8697e97875152392` |
| 发布包 | `releases/CHUNI_RECORD_v107_complete.zip` `81d14efc…` · `_cloudflare.zip` `81871705…`（2026-11-20 16:18 生成） |
| **全套回归** | **105 / 105 通过，0 失败**（2026-11-20 16:40 实测） |
| 仍未覆盖 | 排行榜登录态缓存隔离（v107.21 修复）仍无专项测试 |
| Git 仓库 | **0 个提交**，全部文件 untracked |

### 接手第一件事
不要直接改功能。先跑第 3 节的构建与测试命令，确认你看到的三端 SHA 和测试数字与上表一致；不一致就先查环境，不要继续叠加改动。

### 已知文档漂移（待校正，不要盲信）
1. `DEPLOYMENT_STATUS.json` 的 `rollback_version_id` 仍为 `3320d913…`（v107.19），按部署顺序应为 `c39b543f…`（v107.20）。
2. 同文件 `updated_at` 仍为 `2026-11-20T11:06:00+08:00`，实际 v107.21 部署时间为 13:26。
3. `HANDOVER_COMPLETE_v107_20.md` 是 v107.20 快照，其中版本号、Worker ID、SHA、测试结论均已过期；仅其数据库 Schema、API 清单、踩坑条目仍有参考价值。
4. `AGENTS.md` 的 `regressionGroups`、版本状态停留在 v104/v107 早期。

---

## 1. 项目坐标与不可违背的铁律

### 1.1 坐标
- **本地工程根目录**：`C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2`
- **Cloudflare 配置**：`deploy/cloudflare/wrangler.jsonc`
- **D1**：`deepchuni-v71`（`<D1_DATABASE_ID>`）
- **R2**：`deepchuni-social-images`（Binding `SOCIAL_IMAGES`，私有桶）
- **管理员**：`2759983778` / UUID `424e58f5-ed69-41c0-8de7-a1dd760b2fd9`
- **生产迁移**：`deploy/cloudflare/migrations/`，最新 `0010_v107_lb_cache.sql`；本地完整迁移在 `drizzle/0000…0013`

### 1.2 铁律
1. **三端同构零漂移**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 必须字节相同，SHA-256 一致，由 `scripts/verify-release.mjs` 强制校验。
2. **双主题零溢出**：任何界面改动必须覆盖 `X-VERSE-X` 与 `MATE` 双主题，桌面 `1440×900`、移动 `390×844` / `360×780`，无横向溢出、无遮挡、无断图，官方美术资产保持原始长宽比。
3. **动效可关闭**：所有动画必须响应 `body.lowmotion` 与 `@media (prefers-reduced-motion: reduce)`。
4. **安全红线**：绝不导出/提交真实用户库、`DATA_KEY`、`ADMIN_TOKEN`、`LXNS_*`、`FISH_*`、`QQ_*`；不向前台泄露群体样本的拟合 B50；演示档案不得进入真实样本池或排行榜。
5. **只维护主工程**：除非用户明确要求，不改、不询问 `chuni-console-opensource` 开源包。
6. **去外部 Bot 命名**：全站 UI、注释、代码严禁出现「随心配」「可怜BOT」「KarenBot」等外部机器人名称。
7. **Windows 编码**：不要用 `@' ... '@ | python -` 传中文（OEM 代码页会破坏 UTF-8）；用文件读写工具直接写 UTF-8。

---

## 2. 架构与构建流水线

零前端框架（Vanilla ES + Canvas 2D）+ 单源同构编译。`src/` 经 `scripts/compose.mjs` 拼接为：

```
src/
 ├─► build-cloudflare.mjs
 │     ├─ compose.mjs              → worker/index.js + build-info.json
 │     ├─ build.mjs                → dist/server/index.js
 │     ├─ prepare-cloudflare.mjs   → deploy/cloudflare/app.mjs + public/{index.html,app.js,app.css,_jackets}
 │     ├─ prepare-cloudflare-admin.mjs → deploy/cloudflare/admin.mjs
 │     └─ prepare-admin73.mjs      → admin-assets.mjs / admin-score-domain.mjs / admin-song-names.mjs
 ├─► package-selfhost.mjs → deploy/standalone/{app.mjs,server.mjs,db.mjs,drizzle,public/_jackets}
 ├─► validate-artifact.mjs → 校验 ESM 与 default.fetch
 └─► verify-release.mjs    → 三端 SHA、/api/build、app.js 修订号
```

- **前端 CSS**：外置 `/app.css?v=cssRevision`，`base.css → … → features107.css` 顺序拼接，`features107.css` 在末尾（逾 6,150 行，掌控排行榜/称号/筛选栏/MATE 移动端）。
- **前端 JS**：`/app.js?v=appRevision`，`vendor/pinyin → domain → … → features107.js`。
- **服务端**：`worker/index.js` 内嵌 `BUILD_INFO/HTML/APP/CSS/CATALOG/HISTORY_SNAPSHOTS/COURSES_DATA/DELETED_SONGS_JP/MAPS_DATA/PROFILE_TROPHIES/CHUNIREC_SNAPSHOT/JACKET_INDEX/AVATAR_CATALOG` 等常量，再拼接 `avatar-server → score-domain → score-server → fish-* → wishes-server → [app.js 数学段] → domain → lxns79-server → growth79-server → read-cache99 → social100-server → server.js`。
- **Cloudflare 入口**：`deploy/cloudflare/entry.mjs` 负责 HTTP→HTTPS 308、`/healthz`、把 `/admin*` 与 `/api/admin/*` 交给 `admin-console.mjs`，其余交给 `app.mjs`，并给 `/api/session` 注入 `admin_access`。

---

## 3. 构建、测试、部署、回滚（完整命令）

```powershell
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2"

# 1) 构建三端 + Cloudflare 静态资源 + 管理后台资产
node scripts/build-cloudflare.mjs

# 2) 生成独立自托管目录（含 SQLite 迁移与 1,984 张曲绘）
node scripts/package-selfhost.mjs

# 3) 校验 ESM 导出
node scripts/validate-artifact.mjs

# 4) 校验三端 SHA-256 与 /api/build 元数据（必须 PASS）
node scripts/verify-release.mjs

# 5) 快速单元测试（当前 v105_features 一项为已知红）
node tests/domain.mjs
node tests/refactor.mjs
node tests/score67.mjs
node tests/v105_features.mjs
node tests/v106_samples.mjs

# 6) 完整回归（104 组，含浏览器；当前 80/104）
node scripts/test.mjs

# 7) 部署（仅在第 4、6 步满足门槛后）
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare"
npx.cmd wrangler deploy

# 8) 线上烟雾核验
node -e "(async()=>{console.log(await (await fetch('https://deepchuni.xyz/api/build')).json())})()"

# 9) 刷新当日排行榜快照（可选）
npx.cmd wrangler d1 execute deepchuni-v71 --remote -c wrangler.jsonc --command="DELETE FROM leaderboard_snapshots108;"

# 10) 紧急回滚（示例：回 v107.20）
npx.cmd wrangler rollback c39b543f-fac6-4385-9f22-ae77a24e2cf8

# 11) 打包发行 zip（需先把 DEPLOYMENT_STATUS.json 的 revision 同步为本次构建值）
python scripts/package107.py
```

**部署门槛（用户明确要求）**：任何代码改动后，必须完成第 1–4 步且 `verify-release` PASS，并跑通第 6 步，才能部署。当前第 6 步是红的，见第 9 节；在修绿之前，不要对外声称「回归通过」。

---

## 4. 数据库（29 张表）

SQLite / D1 同构，迁移见 `drizzle/0000…0013`。

- **账号与认证（6）**：`users`、`sessions`、`identities`、`oauth_states`、`external_auth_states`、`auth_attempts`
- **数据源与快照（5）**：`sources`、`source_health`、`source_snapshots`、`upstream_limiter`、`lookup_cache`
- **样本与派生缓存（3）**：`samples`、`sample_charts`、`read_cache99`
- **排行榜（3）**：`leaderboard_charts107`、`leaderboard_indexed107`、`leaderboard_snapshots108`
- **待打清单（1）**：`user_todos`
- **社区（10）**：`feedbacks`、`feedback_comments`、`feedback_likes`、`comment_likes100`、`notifications100`、`notification_state100`、`announcement_reads100`、`social_images100`、`social_image_usage100`、`social_image_cleanup100`
- **审计（1）**：`admin_audit`

**关键陷阱**：
- `sources` 的时间字段是 `synced_at` 与 `bound_at`，**没有 `created_at`**。
- `sources.credentials` 为 AES-GCM 密封（`DATA_KEY`），内含导入撤销快照，禁止明文落库。
- `leaderboard_charts107` 只存原始成绩；站内 `_scoreOverrides` 改分不影响榜单。
- `samples.rating` 是混合 B50 拟合 Rating，仅后台可见。
- `read_cache99` 上限 24 条 / 单条 < 900KB / TTL 1h。

---

## 5. 环境变量与 Secrets

- **`wrangler.jsonc` vars**：`PUBLIC_ORIGIN`、`ADMIN_USER_ID`、`ADMIN_USERNAME`、`FISH_CLIENT_ID`、`LXNS_CLIENT_ID`
- **Cloudflare Secrets（只列名称，禁止导出值）**：`DATA_KEY`、`LXNS_CLIENT_SECRET`、`LXNS_DEVELOPER_TOKEN`、`FISH_CLIENT_SECRET`、`QQ_CLIENT_ID`、`QQ_CLIENT_SECRET`、`ADMIN_TOKEN`（可选）
- **Standalone**：参考 `.env.example`；`node:sqlite` 读取 `deploy/standalone/drizzle/meta/_journal.json` 自动幂等迁移；已绑定管理员会话可免 `ADMIN_TOKEN` 登录 `/admin`。

---

## 6. HTTP API 清单（server.js 内 43 个 `/api/*` 路由 + 后台独立路由）

- **认证/账号**：`POST /api/auth/{register,login,logout,reset-password}`、`GET /api/session`、`GET/PATCH /api/account`、`GET/PATCH /api/account/preferences`、`POST /api/account/{password,password/set,active-source,quick-sync,visit}`、`DELETE /api/account/qq`
- **OAuth/查分**：`GET /api/oauth/{lxns,fish,qq}/start`、`POST /api/oauth/lxns/register`、`/oauth/{lxns,fish,qq}/callback`、`GET /api/lookup/lxns`、`GET /api/collections/lxns`、`POST /api/sync`
- **数据源/成绩/导入**：
  - `GET /api/sources`、`GET/DELETE /api/sources/:id`（ETag 含 `prefSig108`）
  - `POST /api/sources/:id/sync`、`GET /api/sources/:id/sync-status`、`GET /api/sources/:id/recents`
  - `PATCH /api/sources/:id/preferences`、`PATCH /api/sources/:id/tag`、`POST/DELETE /api/sources/:id/sample`
  - `PATCH/DELETE /api/sources/:id/scores/:song/:diff`、`POST …/restore`
  - `GET/POST/DELETE /api/manual-scores`、`POST /api/import/{csv,file}`
- **曲库/元数据**：`GET /api/build`、`/api/catalog`、`/api/catalog/query`、`/api/catalog/fish-charts`、`/api/courses`、`/api/maps`、`/api/deleted-songs`、`/api/aliases`、`/api/pinyin`、`/api/avatars`、`/api/profile-trophies`、`/api/jackets/manifest`
- **待打/样本/排行榜**：`GET/POST/PATCH/DELETE /api/todos`、`GET /api/community`、`GET /api/community/chunirec`、`GET /api/leaderboard?type=op|rating|song&songId=&difficulty=`、`GET /api/leaderboard/avatar/:sourceId?v=<sig>`
- **社区/通知/静态**：`/api/wishes*`、`/api/notifications*`、`/api/social/*`、`/app.js`、`/app.css`、`/theme/*`、`/game-art/trophy/:id`、`/_jackets/<sha256>.webp`
- **后台**：`/api/admin/console/{session,login,logout,overview,users,user,profile-card,profile,scores,score,backfill-samples,withdraw-sample,health-audit,health-repair,social,wish-comments,comment/delete,audit,revoke-sessions,account-login}`

---

## 7. 核心业务规则

### 7.1 曲库与检索
- 三档曲库：`cn`（国服，XVX 24500）、`jp`（日服 1,702 首，MATE 25000，6,921 张已知定数、0 未知）、`jp_all`（+282 首删除曲：143 新框 + 139 旧框 `0..808`）。
- 删除曲严格排除出 OP、B50、样本拟合；`jp` 模式仅通过 `#filterPanel` 的 `#deletedFilterGroup108` 查询，`jp_all` 才并入列表。
- `id = 0`《天体観測》全链路放通（`id >= 0`）。
- 内置 1,984 张 256px WebP 曲绘（`src/assets/jackets90/`）。
- 曲师/谱师马甲：`sskr`、`天津红牛`、`桃子猫`、`企鹅`、`柠檬`（含 `じゃこレモン` / `Lem Nemesis` / `Lemon` / `レモン` / `MONSTER`）。

### 7.2 Rating 与 OP
- 单曲 Rating 先 `ratingUnits(v)=Math.floor(max(0,v)*100+1e-7)`，再求和 `/ (denom*100)` 后向下截断至 `0.01`。
- 国服 B50：24500 定数，B30 `<24000` + N20 `[24000,24500]`；日服 MATE：25000 定数，B30 `<25000` + N20 `===25000`。
- OP 整数算法：S/SS/SS+/SSS 分段 + 灯牌（1,010,000 `+1.25`、AJ/AJC `+1.0`、FC `+0.5`），最终 `Math.floor(units/50)/200`，Kahan `sumOP()` 求和；同分按 `lampRank108`（AJC>AJ>FC）去重。
- 主页/分类 OP：同曲难度 0–4 取最高实际 OP 的单一代表谱；理论上限独立取最高；分类「OP 构成」只让贡献谱参与点灯/评级/进度，非贡献谱置后。

### 7.3 底板
- 五档：`rainbow / platina / gold / silver / none`。
- 落雪信源站 `rating_possession`；水鱼用 `computeEarnedPossessionBoard108` 按全解禁 MAS/ULT 最低评级 + 国服 OP%（97.5/99.0/99.5）+ Rating ≥ 16.00 核算。
- `_syncedBoard` + `boardManual` 区分自然升阶、掉底封顶、玩家主动选低阶；升阶自动晋升（`boardManual` 除外）。

### 7.4 排行榜
- 三榜：OP / Rating / 单曲，`data-tab="leaderboard"`。
- 一人一档（`users.active_source_id`）；OP/Rating 仅 `lxns`/`fish`，按 `payload.scores` 原始成绩，忽略 `_scoreOverrides`；快照用实时 `liveMaxOp` 重算 `cnOpPct` 与底板。
- 单曲榜允许 `lxns/fish/json/csv`，走 `leaderboard_charts107`。
- 缓存：Worker 内存 `lbMemoryCache108` + D1 `leaderboard_snapshots108`（`lb:v4:`，每日 00:00 UTC+8）；响应头 `private, no-store, no-cache, must-revalidate` + `Vary: Cookie`。
- 前端：`lbOwnerKey108()`（`userId@sourceId`，访客 `guest@none`）、`isLbDataCoherent108()`、`chuni_lb_v6_` sessionStorage，登录/登出/切源清空重拉。

### 7.5 样本与雷达
- 混合 B50 拟合（国服 XVX 24500 / 日服 JSON MATE 25000），`samples.rating` 仅后台可见；默认筛选上界 17.7。
- `chunirec` 快照：6,595 谱、1,593 条 `bestStats`（15.0–17.6）；驱动「chunirec 同分段对比」与「同分段 BEST」。
- 后台三栏：已纳入 / 无法加入（附原因）/ 已撤回。

### 7.6 称号、导出、分表、段位、地图
- 称号：`prefSig108` 修复刷新回退；桌面版本称号 560×68、普通 460–560×48；手机 339×41 / 326×42；普通称号去 `◆`、7 档流光、超长跑马灯；版本称号无框抠图（Spirit 冰蓝、Tribute 香槟双扫光、Legend 八重特效无斜扫）。
- 导出：B50/自定义分表统一 5 曲/行 1920px，XVX / MATE 双主题，底板与称号入名片区。
- 自定义分表：仅 B50 显示；`1JUSTICE30`、寸、名刀、纯鸟、AJ、理论、东方、V家、柠檬；30/50/1–200 首，>50 自动分页，按 `ratingUnits` 降序。
- 段位：`cn` 40、`mate` 30、`xverse` 30、`verse` 60、`luminous` 50。
- 地图：`src/maps.json` 现有 **135 张地图事件、1,060 个区域、599 个课题曲区域（465 首不同课题曲）**；旧文档「95 张」已过期。
- 未解禁谱面：`#opLocksDialog`，实时 OP 预览、曲绘、单难度开关、全能检索。

---

## 8. 关键源码地图

| 文件 | 职责 |
| :--- | :--- |
| `src/app.js` / `src/domain.js` | Rating/OP/底板/称号色阶；`CANONICAL_GENRES108` |
| `src/server.js` | 主路由、会话、导入、排行榜、ETag/`prefSig108` |
| `src/features107.js` / `.css` | 三档曲库、删除曲、自定义分表、地图、排行榜、称号/筛选样式 |
| `src/features105.js` | 雷达、chunirec 统计、To-Do、B50 沙盒 |
| `src/refactor.js` / `refactor-domain.js` | 主页、称号、编辑资料、未解禁谱面工坊 |
| `src/share-export.js` / `level-export99.js` | 海报/名片/分数列表导出 |
| `src/creator-search103.js` / `search104.js` | 曲名/拼音/别名/曲师/谱师检索 |
| `src/growth79-server.js` / `score-server.js` | B50 计算、底板核算、样本拟合 |
| `src/social100-server.js` / `social100.js` | 社区、通知、公告 |
| `deploy/cloudflare/admin-console.mjs` / `src/admin73.*` | 管理后台 |

---

## 9. 测试现状（2026-11-20 15:24 实测）

**105 / 105 全绿。** 24 组历史红测试已在本轮全部修复，原则是「过期断言更新到当前已确认行为、测试桩补依赖/迁移、默认视图入口补点击；不改运行体行为」。

主要修复类型：

- **导航/文案**：7 个主标签、统计数据/站内统计、雷达文案「高于均分」、导出弹窗标题「分数列表导出」。
- **选择器/默认视图**：`op-top-controls108`、`#deletedFilterGroup108` / `#filterDeletedScoresBtn108`；外部数据默认 chunisupport 后，访问 chunirec 归档需先点「chunirec 归档」。
- **数据规模**：282 首删除曲进入演示档案、MATE 6,921 定数、JP 24000 的 9 个 ULTIMA 未知定数（保持未知，不借版冒充）。
- **导出尺寸**：B50 预览 1920px、名片 1600×920+；尺寸下拉已按 v107.12 移除。
- **测试桩**：补 `DELETED_SONGS_JP`、`RANKS`、`createRadialGradient`、mock `style`；legacy DB 只回放 0000–0006 再升级。
- **阈值/行为**：移动端 chrome 与首卡位置阈值、主题水印 X/M、演示选择跨刷新保留、登出回虹底、新用户公告红点。

### 仍缺的覆盖

- **排行榜登录态缓存隔离（v107.21）**：服务端 `Cache-Control/Vary`、前端 `lbOwnerKey108` / `isLbDataCoherent108`、`guest → 登录 → 登出` 三态切换，仍无专项测试。建议新增 `tests/leaderboard-cache107.mjs`。
- **chunisupport**：已新增 `tests/chunisupport107.mjs`（映射/归一化/缓存/Token 分支），但未覆盖真实上游网络失败与 429。

## 10. 高频踩坑

1. **CSS 优先级**：`features107.css` 对主页 Legend 称号 `img` 有三段 `!important`（约 line 5334），覆盖 `animation/filter` 时必须同优先级；`.ver-fx-orbit108` 不能加 `z-index`/`transform`。
2. **缓存键递增**：改排行榜结构时同步递增服务端 `lb:v4:` 与前端 `chuni_lb_v6_`，或清 D1 快照。
3. **`POST /api/manual-scores`（`src/server.js:935`）仍保留 `id < 1` 校验**，其他链路已放通 `id = 0`。
4. **`renderBase()` 的 `#rankFilter`** 需保留空值回退 `'0'` 与可选链，防手机 Safari 报错。
5. **`deploy/standalone/data/`** 是本地 SQLite，打开发行包时严禁包含。
6. **Windows/Playwright**：用 `channel:'chrome'`，失败回退 `msedge`；`waitUntil:'domcontentloaded'`；CSP 禁 `fetch('blob:')`，读导出图用临时 Canvas `drawImage` + `toDataURL()`。
7. **发布后同步**：更新 `DEPLOYMENT_STATUS.json`（`provider_version_id`、`rollback_version_id`、`updated_at`、三端 SHA、三个 revision）、`CHANGELOG.md`、本文件。

---

## 11. 建议的下一步（按优先级）

1. **补排行榜缓存专项回归**：v107.21 的登录态隔离仍无测试，优先补服务端响应头 + 前端三态切换。
2. **建立 git 基线**：当前 0 提交，建议先提交 v107.22 全绿快照，再开始功能迭代。
3. **发行包已生成（v107.23）**：`complete 81d14efc…`、`cloudflare 81871705…`；后续版本沿用 `python scripts/package107.py` 并更新清单哈希。
4. 再进入新功能开发；每次改动后严格执行第 3 节门槛（构建 → 三端校验 → 105 组回归 → 部署 → 烟雾 → 文档同步）。

---

## 12. v107.22–v107.23 改动与 chunisupport 接入说明

### 12.1 改名
- 主导航「群体样本」→「统计数据」。
- 页内「chunirec 统计」→「外部数据」；「本站样本」→「站内统计」。
- 样本相关文案统一为「站内样本 / 站内统计」。

### 12.2 外部数据（v107.23 最终形态）
- 与站内统计同款：筛选栏 + 表格（桌面）/ 卡片（移动端），复用 `community-responsive-table` / `community-local-table`。
- 列：曲目 / 难度等级 / 玩家数 / 平均分 / 评级分布 / AJ以上 / 来源。
- 默认「合并」；可选「仅 chunirec」「仅 chunisupport」。
- Rating 分段 15.0–17.7（0.1 步进），默认玩家当前分段；支持难度、等级、搜索、每页条数与分页。
- 合并行优先使用 chunisupport 的分段数据；chunirec-only 行的玩家数/评级分布为全段口径并标注「全段」；摘要显示快照日期。
- 已移除 KPI 卡、分布卡和「常用谱面」快捷按钮。

### 12.3 数据与接口
- `GET /api/community/chunisupport?band=16.5`：返回该分段的快照聚合行（玩家数、平均分、中位数、评级/灯牌计数），内存缓存 1 小时。
- `GET /api/community/chunisupport?songId=&difficulty=`：单谱实时上游接口保留，供单谱查询与测试。
- 快照：`src/chunisupport-snapshot.json`，由 `scripts/fetch-chunisupport-snapshot.mjs` 从 chunirec 各分段 BEST 并集生成（304 首 × 30 分段）。
- ID 映射：`src/chunisupport-map.json`（`official_idx` → 16 位 chunisupport ID，1,702 首）。
- Token：`CHUNISUPPORT_TOKEN` 可选；配置时走官方 `/v1`，否则回退公开 `/internal`。

### 12.4 能力边界（重要）
- chunisupport 官方限流为 **150 次/15 分钟**（一般用户），且没有「全站同分段 BEST」的批量聚合接口。
- 当前快照只覆盖 304 首常用谱面，不是全库 6,921 首；「仅 chunisupport」不会出现快照外的谱面。
- 要覆盖全库需离线慢速抓取约 6,921 个谱面（约 11.5 小时）并定期更新，属于后续独立任务。
- chunirec 归档仍有价值：保留历史「同分段 BEST 构成」，与 chunisupport 的实时分段数据互补。

### 12.5 新增/改动文件
- 新增：`src/chunisupport-map.json`、`src/chunisupport-snapshot.json`、`scripts/fetch-chunisupport-map.mjs`、`scripts/fetch-chunisupport-snapshot.mjs`、`tests/chunisupport107.mjs`。
- 改动：`src/page.html`（导航）、`src/community.js`（统一外部数据表格 + 来源筛选）、`src/server.js`（分段快照/单谱代理/缓存/限流）、`src/features107.css` / `src/interface86.css`（表格与移动端卡片）、`src/features.js` / `src/features105.js` / `src/lxns79.js` / `src/score-editor.js`（样本文案）、`scripts/compose.mjs`（内嵌映射与快照）、`.env.example`（可选 Token）。

### 12.6 全分段与移动端筛栏（v107.24）
- 「Rating 分段」新增「全分段」并设为默认；服务端 `band=all` 直接取快照内 `ALL` 聚合（304 首），不逐段相加。
- 全分段下 chunirec 数据源改用全部谱面的全段 `players/counts`，合并池约 6,598 首；chunirec-only 行不再标注「全段」（全分段视图本身就是全段口径）。
- 移动端（≤1023px）筛栏固定两行不换行：第一行 数据源 / 分段 / 难度 / 等级；第二行 搜索 / 每页条数 / 排序 / 升降序。桌面端保持原单行，排序列与方向按钮仅移动端显示。
- 窄屏选项文案：`合并 / 仅 rec / 仅 support`、`25/页 · 50/页 · 100/页 · 全部`。
- 样式入口：`src/features107.css` 的 `.external-frow108`（桌面 `display:contents`，移动端 grid 四列）与 `.external-sort-field108/.external-dir108`（桌面隐藏）。
