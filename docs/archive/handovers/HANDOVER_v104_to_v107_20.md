# DeepChuni 完整工程交接文档：`v104` → `v107.20` 全量技术差异与架构规范

> **适用对象**：从 `v104`（Cloudflare 版本 `5644399b-1b53-4800-827d-b724f82fff2a`，2026-11-16）接手项目的后续开发模型（如 GPT / 新会话）。  
> **文档性质**：以 `releases/CHUNI_RECORD_v104_complete.zip` 为精确基线，对照当前线上生产版本 **`v107.20`**（2026-11-20 11:06 UTC+8）进行逐文件、逐路由、逐表结构、逐算法与逐 CSS/性能优化的技术交接。  
> **注意**：项目根目录的 `AGENTS.md` 底部「当前交接依据」仍停留在 `v104` 摘要，请以**本文档 + `DEPLOYMENT_STATUS.json` + 当前 `src/` 源码**为最新事实源，切勿按 `v104` 假设覆盖 `v105`–`v107.20` 的既有机制。

---

## 一、生产环境快照对比（`v104` vs `v107.20`）

| 维度 | `v104` 基线（2026-11-16） | 当前生产 `v107.20`（2026-11-20） |
| :--- | :--- | :--- |
| **线上域名 / 管理后台** | `https://deepchuni.xyz` / `/admin` | `https://deepchuni.xyz` / `/admin`（不变） |
| **Cloudflare Worker** | `deepchuni` | `deepchuni`（`deploy/cloudflare/wrangler.jsonc`） |
| **Cloudflare Version ID** | `5644399b-1b53-4800-827d-b724f82fff2a` | **`c39b543f-fac6-4385-9f22-ae77a24e2cf8`** |
| **上一可回滚版本** | `v103` | `v107.19` (`3320d913-06bd-4c02-9949-e577ff6a2a2a`) |
| **三端运行体 SHA-256** | `72d1f0a4d0629953...` | **`cb86e491a421225013ea32bea30d80fe53f228eaf5e01ad504b04a5553b028a4`** |
| **`appRevision`** | `9cbd67376bdcd417` | **`5d45788f088da05a`** |
| **`cssRevision`** | *(内联在 `page.html` 中，无独立 `/app.css`)* | **`2b3a94d3625fbb43`**（已抽离为外置 `/app.css?v=<rev>`） |
| **`interfaceRevision`** | `d477986969474ed1` | **`8d58a7a8292d449c`** |
| **D1 数据库 & 最新迁移** | `deepchuni-v71` / `0007_social100.sql` | `deepchuni-v71` (`<D1_DATABASE_ID>`) / **`0010_v107_lb_cache.sql`** |
| **Standalone Drizzle 迁移** | `0000` ～ `0009_social100.sql` | `0000` ～ **`0013_v107_lb_cache.sql`** |
| **R2 存储桶 (`SOCIAL_IMAGES`)** | 仅存社区私有上传图片 | `deepchuni-social-images`：私有社区图 + **`public-assets/` 前缀（1,595 项外置公共美术/头像/曲绘回退）** |
| **本地内置 WebP 曲绘** | `1,738` 张（`src/assets/jackets90/`） | **`1,984` 张**（补齐 MATE 新曲 + 282 首日服删除曲，100% 覆盖） |
| **Worker 产物大小** | 内嵌全部 CSS/图资源 | `5,721,893` bytes（gzip `2,212,153` bytes）；含 `155` 项 `_bundled` 静态资产 |
| **线上真实数据量级** | `129` 用户 / `128` 源 / `17` 样本 / `26,680` 样本谱 | **`397` 用户 / `376` 源 / `367` 样本 / `364,200` 样本谱 / `380,874` 排行谱索引** |
| **线上 D1 Time Travel 备份** | — | `00000232-00000000-00005125-f9506f429515e1e1060acc4f20bc0ac7`（`v105` 迁移前私有恢复点） |

### 版本演进时间线（`v104` 之后）
- **`v105`（2026-11-17，`0d73a406`）**：官方单曲 `0.01` 截断 Rating、Full Chain 优先级修正、外置 `/app.css` 与 R2 `public-assets/` 分层、IndexedDB 缓存 (`perf-cache105.js`)、段位认定 (`courses.json`) + WE 狂☆标注 + Random 抽曲、待打清单 To-Do (`user_todos`)、B50 沙盒、同分强弱雷达 (Gap Radar)、单/多源合并 (`merge-domain.js`)、云端偏好 (`users.preferences_json`)、独立部署后台无 `ADMIN_TOKEN` 鉴权修复。
- **`v106`（合并入 `v107` 交付）**：群体样本池体系重构（`users.active_source_id` 单源唯一入池、`sources.sample_opted_out` 自主撤回/恢复、`samples.rating` 全曲混合 B50 统一拟合口径、清洗 `< 950,000` 低分、同分强弱雷达同口径匹配并隐藏分段数字）。
- **`v107.0` ～ `v107.9`（2026-11-18～19）**：日服 `MATE (25000)` 1,702 首完整曲库 + `282` 首历史删除曲 (`deleted-songs-jp.json`) + `1,984` 张本地 WebP 曲绘 + 最新 `chunirec` 统计与 28 分段 `bestStats`；三档曲库切换 (`cn`/`jp`/`jp_all`)；B50 专属自定义分表；`cn`/`mate` 段位与 `maps.json` 地图课题曲；全站排行榜（OP / Rating / 单曲 Top 100 + 个人排名横幅）；后台 `visit_count` / `0.1` 分段 / 源分类 / `cnRating` & `mateRating` & `fittedRating` / D1 性能优化；新注册与访客公告红点修复；自定义目标 OP% (`targetOpPct` / `categoryTargetOpPct`)；保存头像 & `autoSyncAvatar` 开关；7 大规范双语乐曲风格筛选 & 高密度筛选面板。
- **`v107.10` ～ `v107.13`（2026-11-19）**：MATE 移动端分层 WebP 背景与不透明顶栏 (`z-index: 200`)；排行榜每日 00:00 (UTC+8) D1 快照缓存 (`leaderboard_snapshots108`) + 静态底板 + `resolveLeaderboardBoard108` 现行门槛封顶；`1JUSTICE30`；同分雷达强/弱卡片统一；导出分表强制 5 曲/行 `1920px` + XVX/MATE 双主题 + 完整五档底板装备 + 放大称号；`#opLocksDialog` 未解禁谱面管理全面美化与全能搜索。
- **`v107.14` ～ `v107.16`（2026-11-19～20）**：根治版本称号刷新回退（`prefSig108` 纳入 ETag 与 IDB 键）；长普通称号平滑跑马灯 (`updateTrophyMarquee108`)；柠檬谱师马甲补全 (`Lemon/レモン/MONSTER`)；全站 8 项隐蔽数值/条件 Bug 深度审计修复（含 B50 沙盒 50× 暴胀、水鱼底板锁死、周四更曲 OP% 倒挂、`id=0` 拦截、同分丢灯、`opFixed` 截断、`LV 16` 边界、旧版 B30 目标计算）；全站去 `◆` 与 7 档流光称号重绘。
- **`v107.17` ～ `v107.20`（2026-11-20）**：排行榜视口按需 60fps 动效 + 53px 紧凑加宽行；`/api/leaderboard/avatar/:sourceId` 剥离 76.6KB 内联 Base64 头像 + 非阻塞 `waitUntil` 回填（冷单曲榜 `5.8s → ~200ms`，前端预热 `16ms` 秒开）+ `content-visibility: auto` 与 `.lb-scrolling108` 滚动暂停；主页桌面/移动端称号宽度驱动等比放大 (`560×68` / `339×41`)；官方版本称号无框抠图贴合特效，其中 `Legend of ...` 去掉斜向扫光并全量拉满其余 8 项无框抠图特效。

---

## 二、相对 `v104` 的精确文件级 Diff 清单

通过直接比对 `releases/CHUNI_RECORD_v104_complete.zip` 与当前工作树，**零文件被删除**，精确新增与修改清单如下（略去 `src/assets/jackets90/*.webp` 增补的 246 张曲绘及构建输出目录 `deploy/cloudflare/public/`）：

### 2.1 新增文件（共 37 个工程文件）
- **数据库迁移（8 个）**
  - Cloudflare D1：`deploy/cloudflare/migrations/0008_v105.sql`、`0009_v106_samples.sql`、`0009_v107.sql`（合入 0009_v106 + v107）、`0010_v107_lb_cache.sql`
  - Standalone Drizzle：`drizzle/0010_v105.sql`、`0011_v106_samples.sql`、`0012_v107_admin.sql`、`0013_v107_lb_cache.sql`（同步复制到 `deploy/standalone/drizzle/`）
- **前端 / 共享源码与数据（11 个）**
  - `src/base.css`：从 `page.html` 抽离的基础样式表，合并输出至外置 `/app.css`
  - `src/runtime-assets.json`：运行时轻量内嵌资产清单（与 R2 `public-assets/` 分层配合）
  - `src/merge-domain.js`：多源合并 (`mergeMultiSourceScores`)、B50 模拟沙盒 (`simulateB50WhatIf`)、同分强弱雷达分类 (`classifyLocalGapChart` / `compareGapRadarItems`)、段位判定核心逻辑
  - `src/perf-cache105.js`：前端 IndexedDB 缓存层（`deepchuni-idb-v1`，按 `sourceId:syncedAt:sourceTag:scoreRevision:prefSig` 建键）
  - `src/features105.js` & `src/features105.css`：段位认定 UI、段位随机抽曲、自定义 3 曲段位、待打清单 To-Do、B50 沙盒弹窗、同分强弱雷达、云端偏好同步、单/多源统一工具栏
  - `src/features107.js` & `src/features107.css`：三档曲库与删除曲、B50 自定义分表（含 `1JUSTICE30`）、地图课题曲浏览器、全站排行榜客户端 + 60fps 视口动效 + 滚动守护、无框版本称号特效（含 `v107.20` Legend 八重特效）、高密度筛选面板、MATE 移动端重构、主页放大称号样式
  - `src/courses.json`：5 版本段位数据库（`cn` 40 / `mate` 30 / `xverse` 30 / `verse` 60 / `luminous` 50）
  - `src/deleted-songs-jp.json`：282 首日服官方历史删除曲完整数据（143 首 NEW～XVX + 139 首初代～PARADISE LOST）
  - `src/maps.json`：95 张地图课题曲与区域步数数据库
- **脚本与运维工具（3 个）**
  - `scripts/fetch-chunirec-best.mjs`：抓取 `chunirec.net/stat/best?rc=150..177` 合并进 `chunirec-snapshot.json`
  - `scripts/upload-public-assets-r2.py`：上传 1,595 项公共美术/头像/扩展曲绘至 R2 `public-assets/` 前缀
  - `scripts/package107.py`：打包发行 zip 并扫描私钥/数据库文件泄露
- **自动化测试（5 个）**
  - `tests/v105_features.mjs`、`tests/v105_browser.mjs`、`tests/v106_samples.mjs`、`tests/v106_samples-browser.mjs`、`tests/v107_features-browser.mjs`
- **文档（若干）**
  - `UPDATE_LOG_v105.md`、`UPDATE_LOG_v107.md`、`HANDOVER_v107.md`、`v107.15_fix_report.md`、`HANDOVER_v104_to_v107_20.md`（本文件）

### 2.2 修改的核心源码与基础设施文件
- **核心算法与领域层**：`src/domain.js`、`src/score-domain.js`、`src/refactor-domain.js`、`src/insights-domain.js`、`src/creator-search103.js`
- **服务端核心**：`src/server.js`、`src/growth79-server.js`、`src/score-server.js`、`src/fish-oauth77.js`、`src/fish-records77.js`、`src/lxns79-server.js`、`src/avatar-server.js`、`src/read-cache99.js`、`src/social100-server.js`、`src/social-shared100.js`、`src/admin.mjs`、`deploy/cloudflare/admin-console.mjs`
- **前端主程序与页面**：`src/page.html`、`src/app.js`、`src/refactor.js`、`src/features.js`、`src/community.js`、`src/interface67.js`、`src/interface87.js`、`src/interface102.js`、`src/share-export.js`、`src/level-export99.js`、`src/csv-import.js`、`src/json-import.js`、`src/import-review.js`、`src/evolution.js`、`src/evolution.css`、`src/random68.js`、`src/lxns79.js`、`src/performance84.js`、`src/performance104.css`、`src/upgrade22.css`、`src/social100.js`、`src/social100.css`、`src/wishes96.js`
- **后台前端**：`src/admin73.html`、`src/admin73.js`、`src/admin73.css`、`src/admin-social100.js`
- **数据与美术资源**：`src/history-snapshots.json`、`src/chunirec-snapshot.json`、`src/jacket-thumbs90.json`、`src/profile-assets.json`、`src/assets/theme45/art-mate-mobile.webp`
- **构建与测试基础设施**：`scripts/compose.mjs`、`scripts/prepare-cloudflare.mjs`、`scripts/prepare-admin73.mjs`、`scripts/package-selfhost.mjs`、`scripts/local-db.mjs`、`scripts/social-bucket100.mjs`、`scripts/test.mjs`、`deploy/standalone/*`（`db.mjs`、`server.mjs`、`admin-console.mjs`、`Dockerfile`、`compose.yaml` 等），以及 19 个同步更新断言的历史测试文件。

---

## 三、架构与构建流水线变更（`v104` → `v107.20`）

### 3.1 `scripts/compose.mjs` 拼接顺序与外置 `/app.css`
- **CSS 外置化（`v105` 新增）**：`page.html` 不再内联巨型 `<style>`，改用 `<link rel="stylesheet" href="/app.css?v=...">`。`scripts/compose.mjs` 将 47 个样式表按固定顺序拼接为常量 `CSS` 并计算 16 位 SHA-256 `cssRevision`，尾部最新层级顺序为：
  ```
  ... -> interface102.css -> performance104.css -> features105.css -> features107.css
  ```
  > **重要**：`features107.css` 位于整站 CSS 最末端（6,152 行），承载了排行榜、无框版本称号、主页放大称号、紧凑筛选栏及 MATE 移动端重构样式；任何样式覆盖需留意与 `features107.css` 末尾选择器的优先级关系。
- **前端 JS 拼接尾部顺序**：
  ```
  ... -> performance101.js -> op-contribution101.js -> interface102.js
      -> perf-cache105.js -> features105.js -> features107.js
  ```
  其中 `merge-domain.js` 位于 `insights-domain.js` 之后、`community.js` 之前；`appRevision` 由完整 `APP` 字符串的 SHA-256 前 16 位生成。
- **Worker 内嵌常量新增**：`CSS`、`ASSETS`（来自 `runtime-assets.json`）、`COURSES_DATA`（`courses.json`）、`DELETED_SONGS_JP`（`deleted-songs-jp.json`）、`MAPS_DATA`（`maps.json`）。

### 3.2 `scripts/prepare-cloudflare.mjs` 静态资产剥离与 R2 分层
- 将 `HTML` / `APP` / `CSS` 剥离写入 `deploy/cloudflare/public/{index.html,app.js,app.css}`，运行时通过 `env.ASSETS.fetch(...)` 提供服务，大幅降低 Worker JS 脚本体积。
- 将 `THEME_ASSETS` 与 `ASSETS` 中所有 `b64` 二进制剥离至 `deploy/cloudflare/public/_bundled/<sha256>`，并用 `env.ASSETS.fetch('/_bundled/' + assetKey)` 替换 `atob(...)` 解码。
- `jacketResponse()`（[server.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/server.js#L895-L917)）三级曲绘读取链：
  1. `JACKET_THUMBS90` 命中 → `env.ASSETS.fetch('/_jackets/<sha256>.webp')`（`1,984` 张全量覆盖，带 `ETag: "j90-<sha256>"` 与 `immutable`）；
  2. Cloudflare Cache API (`caches.default`) 命中；
  3. R2 `env.SOCIAL_IMAGES.get('public-assets/jackets-id/' + id)` 回退 → 未命中才回源抓取并异步回写 R2。
- 非内嵌头像与扩展美术资源（1,595 项）通过 `scripts/upload-public-assets-r2.py` 托管于 R2 `public-assets/` 前缀下，与社区用户私有上传图通过前缀严格隔离。

### 3.3 三端运行体一致性要求与标准构建/部署命令
`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 必须保持 **100% 字节相同（同一 SHA-256）**。每次改动 `src/` 后必须依次执行：
```powershell
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2"
node scripts/build-cloudflare.mjs      # compose -> build -> prepare-cloudflare -> prepare-cloudflare-admin -> prepare-admin73
node scripts/package-selfhost.mjs      # 同步 deploy/standalone（含 drizzle 迁移、admin 资产与 1,984 张曲绘）
node scripts/validate-artifact.mjs     # 校验 ESM 导出 default.fetch
node scripts/verify-release.mjs        # 强校验三端 SHA-256、build-info.json 与静态脚本 revision
```
部署至 Cloudflare 生产环境：
```powershell
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare"
npx.cmd wrangler deploy
```

---

## 四、数据库 Schema 变更与 JSON 契约（`v104` 之后全部增量）

所有新列与新表均已在生产库 `deepchuni-v71` 执行完毕，并在 `deploy/standalone/db.mjs`（SQLite `node:sqlite`，启动时按 `drizzle/meta/_journal.json` 幂等执行且忽略 `duplicate column name`）中保持完全同步。

### 4.1 增量表结构变更
1. **`users` 表新增 3 列 + 1 索引**：
   - `preferences_json TEXT NOT NULL DEFAULT '{}'`（`0008_v105`）：账号级跨设备云端偏好（主题、单/多源开关、OP 模式等）。
   - `active_source_id TEXT`（`0009_v106`/`0009_v107`）：玩家当前激活数据源 ID，**同时是群体样本唯一样本入池与全站排行榜一人一档的核心键**。
   - `visit_count INTEGER NOT NULL DEFAULT 0` + 索引 `users_visit_count107(visit_count DESC, last_visit_at DESC)`（`0009_v107` / `0012_v107_admin`）：由 `recordVisit97(user, env, isPageLoad)` 自动累加（页面加载 5s 去重，心跳 10min 去重）。
2. **`sources` 表新增 4 列**：
   - `summary_meta TEXT`（`0008_v105`）：轻量 JSON 摘要缓存，避免后台列表与排行榜扫描大体积 `payload`（见 4.2 契约）。
   - `source_tag TEXT NOT NULL DEFAULT 'cn_arcade'`（`0008_v105`）：取值 `'cn_arcade' | 'hand' | 'other'`。
   - `sample_eligible INTEGER NOT NULL DEFAULT 1`（`0008_v105`）：是否具备样本入池资格（`v106` 起日服 JSON 数据源也纳入全曲混合 B50 样本池，但 `csv` / `manual` / `partial=1` / `mode='developer'` / 非 `cn_arcade` 标签保持不可入池）。
   - `sample_opted_out INTEGER NOT NULL DEFAULT 0`（`0009_v106`/`0009_v107`）：玩家是否主动撤回群体样本。
3. **`samples` 表新增 1 列 & `sample_charts` 清洗**：
   - `rating REAL`（`0009_v106`/`0009_v107`）：存储**全曲混合 B50 拟合 Rating**（详见 6.5）。
   - 清洗历史 `< 950,000` 分谱面：`DELETE FROM sample_charts WHERE score < 950000;`。
4. **`feedbacks` 表新增 1 列**：
   - `status TEXT NOT NULL DEFAULT 'pending'`（`0008_v105`）：许愿状态（`pending` / `planned` / `done` 等，驱动许愿箱顶部三列焦点卡片）。
5. **新增 4 张业务与缓存表**：
   - **`user_todos`**（`0008_v105`）：
     `id, user_id, song_id, difficulty, target_type ('score'|...), target_value (default 1007500), note, status ('pending'|'completed'), baseline_score, baseline_combo, resolved_score, resolved_at, created_at, updated_at`，唯一约束 `UNIQUE(user_id, song_id, difficulty)`，索引 `user_todos_owner(user_id, status, updated_at DESC)`。
   - **`leaderboard_charts107`**（`0009_v107` / `0012_v107_admin`）：
     `(source_id, song_id, difficulty, score, lamp)` 主键 `(source_id, song_id, difficulty)` + 索引 `idx_lb_charts107(song_id, difficulty, score DESC)`，仅存**原始同步/导入成绩**（不含站内 `_scoreOverrides`），供单曲榜毫秒级 Top 100 检索。
   - **`leaderboard_indexed107`**（`0009_v107` / `0012_v107_admin`）：
     `(source_id PRIMARY KEY, synced_at)`，追踪各源最近写入 `leaderboard_charts107` 的时间戳。
   - **`leaderboard_snapshots108`**（`0010_v107_lb_cache` / `0013_v107_lb_cache`）：
     `(cache_key PRIMARY KEY, day_key, payload, updated_at)` + 索引 `idx_lb_snapshots108_day(day_key)`，存储每日 00:00 (UTC+8) 排行榜快照（最大单条 `< 900,000` 字节）。

### 4.2 `sources.summary_meta` 与 `sources.preferences` 新增字段契约
- **`sources.summary_meta`（JSON）**：
  - `player`: `{ name, rating, rating_possession, level, reborn_count, characterId, trophy: { id, name, color, ... } }`
  - `cnRating` / `cnRatingChecked`：按现行国服 `X-VERSE-X 24500`（`NEW 20 = [24000, 24500]`）重算的官方 B50 Rating
  - `cnOp` / `cnOpMax` / `cnOpPct`：按现行国服 `24500` 统一公开曲库计算的原始同步 OP（忽略 `_scoreOverrides` 与未解禁锁定）
  - `mateRating` / `mateRatingChecked`：`provider === 'json'` 时按日服 `MATE 25000`（`NEW 20 = [25000]`）重算的 B50 Rating
  - `partial`, `scoreCount`
- **`sources.preferences`（JSON，经 `PATCH /api/sources/:id/preferences` 校验）**：
  - 新增字段：
    - `targetOpPct` (`number | null`, `0.01~100`, 两位小数)：个人主页自定义目标 OP%
    - `categoryTargetOpPct` (`number | null`, `0.01~100`, 两位小数)：分类 OP 页独立自定义目标 OP%
    - `autoSyncAvatar` (`boolean`, 默认 `true`)：同步成绩时是否自动跟随源站角色更换头像
    - `boardManual` (`boolean`)：玩家主动选择了低于已解锁上限的底板时置 `true`，保护不被下次同步覆盖
    - `_syncedBoard` (`string`, 隐藏内部字段，由 `resolveSyncedAvatarPreferences` 维护)：记录上次同步的源站真实底板，用于区分「玩家升级了（自动升底板）」与「玩家手动选了低阶底板（保留手动选择）」
  - 既有字段：`displayName`, `board`, `avatar`, `avatarData` (max 130KB base64), `trophyId`, `hideFriendCode`, `quickSyncPriority`, `opExclusions` / `opLockedSongs` / `opLockedCharts`, `_scoreOverrides` (服务端隐藏/内部字段)。

---

## 五、HTTP API 路由增量清单（`v104` → `v107.20`）

### 5.1 新增与核心变更公开/静态路由
| 路由 | 方法 | 缓存与核心逻辑 |
| :--- | :--- | :--- |
| `/app.css?v=<cssRevision>` | `GET` | **新增**：外置合并 CSS，`immutable` 缓存 |
| `/favicon-192.png` / `/favicon-512.png` | `GET` | **新增**：PWA / 移动端图标路由 |
| `/api/courses` | `GET` | **新增**：返回 `COURSES_DATA`（5 版本段位），`etagJSON` 支持 `304` |
| `/api/maps` | `GET` | **新增**：返回 `MAPS_DATA`（95 张地图课题曲），`etagJSON` 支持 `304` |
| `/api/deleted-songs` | `GET` | **新增**：返回 `DELETED_SONGS_JP`（282 首历史删除曲），`etagJSON` 支持 `304` |
| `/api/leaderboard` | `GET` | **新增**：`?type=op|rating|song&songId=&difficulty=`。每日 00:00 (UTC+8) 缓存快照，返回 Top 100（含并列排名）+ 登录用户 `myRank` + `refreshedAt` + `nextRefreshAt` |
| `/api/leaderboard/avatar/:sourceId?v=<sig>` | `GET` | **新增 (`v107.18`)**：将排行榜中自定义 Base64 头像抽离为独立二进制响应，配 Cloudflare Cache API + `public, max-age=604800, immutable`（若无自定义头像则回退默认角色图） |
| `/api/catalog?version=...&fast=1` | `GET` | **增强**：`fast=1` 先返回内存/内置快照并在 `ctx.waitUntil` 异步刷新上游 |
| `/api/catalog/query?region=cn|jp|jp_all&constantVersion=...` | `GET` | **增强**：支持 `jp_all`（含 282 首删除曲）及按 `rev` 带短缓存响应 |

### 5.2 新增与核心变更鉴权业务路由（均受 `originGuard` + Session Cookie 保护）
| 路由 | 方法 | 核心逻辑 |
| :--- | :--- | :--- |
| `/api/account/preferences` | `GET` / `PATCH` | **新增 (`v105`)**：读写 `users.preferences_json` 账号级跨设备偏好 |
| `/api/account/active-source` | `POST` | **新增 (`v106`)**：切换 `users.active_source_id` 并触发 `setActiveSourceAndSyncSample` 刷新唯一样本入池 |
| `/api/todos` | `GET` / `POST` / `PATCH` / `DELETE` | **新增 (`v105`)**：云端待打清单 CRUD；成绩同步成功后由 `reconcileTodosAfterSync` 自动核销达标项 |
| `/api/sources/:id` | `GET` | **关键修复 (`v107.14`)**：ETag 升级为 `"src-${id}-${synced_at}-${scoreRevision}-${source_tag}-${sample_opted_out}-${prefSig}"`，响应体同步返回 `prefSig`、`sourceTag`、`sampleEligible`、`sampleOptedOut` |
| `/api/sources/:id/tag` | `PATCH` | **新增 (`v105`)**：切换 `source_tag` (`cn_arcade`/`hand`/`other`) 并重算 `sample_eligible` 与样本池 |
| `/api/sources/:id/sample` | `POST` / `DELETE` | **新增 (`v106`)**：`DELETE` 设 `sample_opted_out=1` 并从 `samples` 删除；`POST` 设 `sample_opted_out=0` 并立即重算混合 B50 重新入池 |
| `/api/sources/:id/preferences` | `PATCH` | **增强**：新增 `targetOpPct`、`categoryTargetOpPct`、`autoSyncAvatar`、`boardManual`；水鱼源未提供 `rating_possession` 时自动通过 `computeCnStandardMetrics107` 核算 `earnedBoard`；称号解锁校验支持跨源合并成绩；返回 `{ preferences, prefSig }` |

### 5.3 管理后台新增/优化路由（`deploy/cloudflare/admin-console.mjs`）
- `POST /api/admin/console/backfill-samples`：分页重建全站样本池（混合 B50 拟合 Rating）。
- `POST /api/admin/console/withdraw-sample`：管理员手动将指定源移出样本池。
- `GET /api/admin/users`、`GET /api/admin/user`、`GET /api/admin/console/overview`、`GET /api/admin/console/profile-card`：
  - 全面补齐 `visit_count`、`mateRating`、`cnRating`、`fittedRating`、按 `0.1` 分段统计与源类型 (`lxns`/`fish`/`json`/`unbound`) 分类；
  - `buildAdminUsersDataset107` 改用 SQL `json_extract` 避免扫描大体积 `payload` 与 Base64 头像，内存中执行 `computeNonSampleFromMemory108`；`overview` 与 `/user` 全并行查询，响应提速 2–4 倍。
- 独立部署支持仅凭已绑定的管理员会话访问后台（不再强制要求 `ADMIN_TOKEN`）。

---

## 六、核心算法、数值公式与数据单一事实源变更

### 6.1 单曲 `0.01` 向下截断 Rating（`v105` 修复）
- 在 `src/domain.js`（line 14）确立共享定点函数：
  ```js
  ratingUnits(v) // => Math.floor(Math.max(0, v) * 100 + 1e-7)
  ```
- **官方口径**：B30 与 N20 的每首单曲 Rating 先按 `0.01` 向下截断为整数单位 `ratingUnits`，再求和除以分母（现行 `50`，旧版 B30 时代 `30`），最终展示按 `0.01` 向下截断（例如总和 `841.38 / 50 = 16.8276 → 16.82`）。
- **B50 沙盒 50 倍暴胀 Bug 修复（`v107.16`）**：
  - `simulateB50WhatIf()`（`src/merge-domain.js:60`）返回的 `deltaUnits` 是 **B50 总和单位**（`= 实际 B50 变化 × denom × 100`）。
  - `src/features105.js` 新增 `fmtB50Delta108(sim)`：按 `deltaUnits / (denom * 100)`（四位小数截断）显示真实 B50 净变化，严禁直接把 `sim.deltaUnits` 传给只除以 `100` 的 `fmtRating4`。

### 6.2 全站单一事实源函数（`src/domain.js:153-225`）
`src/domain.js` 同时编入前端 `APP` 与服务端 Worker，确保前后端绝对一致：
1. **`lampRank108(lamp)`**：`alljusticecritical / ajc → 3`，`alljustice / aj → 2`，`fullcombo / fc → 1`，其他 `0`。全站同分去重统一比较 `score DESC, lampRank108(full_combo) DESC`（修复 `growth79-server.js`、`server.js`、`fish-records77.js`、`insights-domain.js` 此前同分丢灯导致损失 `0.5 / 1.0 OP` 的问题）。
2. **`normalizePossessionBoard108(val)`**：统一小写与别名映射（`platinum → platina`，`normal / '' → none`），合法集合恒为 `['none', 'silver', 'gold', 'platina', 'rainbow']`。
3. **`computeEarnedPossessionBoard108(rows, opPct, ratingValue)`**：
   - 依 SEGA 官方国服门槛判定：
     - `rainbow`：全解禁 MAS/ULT 最低 `SSS` (`≥ 1,007,500`) 且 `opPct ≥ 99.50%` 且 `rating ≥ 16.00`
     - `platina`：全解禁 MAS/ULT 最低 `SS+` (`≥ 1,005,000`) 且 `opPct ≥ 99.00%` 且 `rating ≥ 16.00`
     - `gold`：全解禁 MAS/ULT 最低 `SS` (`≥ 1,000,000`) 且 `opPct ≥ 97.50%` 且 `rating ≥ 16.00`
     - `silver`：全解禁 MAS/ULT 最低 `S` (`≥ 975,000`) 且 `rating ≥ 16.00`
   - 供 **Diving-Fish 水鱼同步**（`growth79-server.js:105` & `server.js:1101`）与 **客户端 `refactor-domain.js`** 共同调用，彻底修复水鱼玩家此前因上游不返回 `rating_possession` 导致底板永久锁死在 `none` 的问题；同时维持安全边界：**未验签 `json`/`csv` 文件源不可靠此伪造解锁底板**。
4. **`versionTrophyTier108(t)` & `resolveTrophyColor108(t)`**：
   - 正则识别 `Legend of ...` (`legend` → `rainbow`)、`Tribute of ...` (`tribute` → `platina`)、`Spirit of ...` (`spirit` → `silver`)，优先级高于外部 `t.color`，彻底修复排行榜与单曲榜中版本称号被错误降级为灰白 `normal` 的问题。
5. **`CANONICAL_GENRES108` / `normalizeGenreKey108` / `genreDisplayLabel108` / `matchesGenreFilter108`**：
   - 7 大规范乐曲风格键：`pops_anime` / `niconico` / `touhou` / `variety` / `irodorimidori` / `gekimai` / `original`；
   - 国服自动展示中文官方名（`流行&动漫 / niconico / 东方Project / 其他游戏 / 彩绿 / 音击舞萌 / 原创`），日服 / 日服+删除曲自动切换日服官方名（`POPS & ANIME / niconico / 東方Project / VARIETY / イロドリミドリ / ゲキマイ / ORIGINAL`），跨曲库切换不丢勾选且在「分类 OP」自动合并去重。

### 6.3 底板状态机与周四更曲防倒挂机制
- **底板状态机（`src/score-server.js` `resolveSyncedAvatarPreferences`）**：
  - 维护 `preferences._syncedBoard` 与 `preferences.boardManual`：
    - 当玩家**升阶**（`newSyncedIdx > prevSyncedIdx` 且非主动降级）→ 自动晋升 `preferences.board`；
    - 当玩家**掉底**（如周四新曲上线后 `newSyncedIdx < curBoardIdx`）→ 自动封顶降至 `newSynced`；
    - 当玩家在「编辑资料」中**主动选择低阶底板** → 置 `boardManual: true`，下次同步维持其手动选择（除非跌破下限）。
- **周四 07:00 (UTC+8) 新曲生效自动失效（`src/growth79-server.js:37` `ensureCnStandardCatalog107`）**：
  - 遍历 `queryCatalogFor('cn', 24500)` 时追踪所有未到发售时间的 `release_date + 'T07:00:00+08:00'`，将最早一首记录为 `cnStandardNextRelease108`；一旦 `Date.now() >= cnStandardNextRelease108` 自动失效缓存并重算 `liveMaxOp`。
  - 排行榜每日构建名单（`getDailyLeaderboardRoster108`）强制用**实时统一的 `liveMaxOp`** 重算所有人的 `cnOpPct = (cnOp / liveMaxOp) * 100`，再由 `resolveLeaderboardBoard108` 封顶校核（虹 `≥99.50%`、白金 `≥99.00%`、金 `≥97.50%`、银+ `RT ≥16.00`），彻底杜绝周四更曲后未同步玩家凭旧小分母 OP% 倒挂与越权保底板。

### 6.4 其余已修复的边界与公式细节
- **`1JUSTICE30` 整数反推公式（`src/features107.js` `isOneJusticeAJ108`）**：
  - 仅匹配 `full_combo === 'alljustice'`（严格排除 `alljusticecritical` 与 `fullcombo`）且满足：
    ```js
    score === 1010000 - Math.floor((10000 + notes - 1) / notes)
    ```
    （对应街机 1 JUSTICE 精确扣分 `ceil(10000 / N)`）。
- **曲目 `id = 0`（《天体観測》）放通**：`json-import.js`、`csv-import.js`、`score-domain.js`、`growth79-server.js`、`server.js`（未解禁锁定校验与单曲榜索引）均已放通 `id >= 0`（注：`POST /api/manual-scores` 第 935 行仍保留 `id < 1`，见第八节注意事项）。
- **Full Chain 优先级修正（`v105`）**：`MERGE_CHAIN_RANK = { fullchain2: 1, fullchain: 2 }`（官方白金 FC `fullchain` > 金 FC `fullchain2`）。
- **截断与边界统一**：全站 B50、自定义分表与排行榜统一按单曲 `ratingUnits` 排序并用 `opFixed` 截断替代 `.toFixed` 四舍五入；`LV 16`（定数 `16.0–17.0`）补齐至自定义分表正则、等级下拉与计算器；`targetCalculate` 修正旧版 B30 除数。

### 6.5 群体样本池拟合口径（`computeMixedB50Sample`）
- 玩家仅以 `users.active_source_id` 单一激活源入池（支持 `lxns`、`fish`、`json`，过滤 `< 950,000` 分与删除曲）。
- **全曲混合 B50 拟合 Rating**：不拆 B30/N20，直接取普通非删除谱面单曲 `ratingUnits` Top 50 均值（国服源用 `24500` 定数、日服 JSON 用 `25000` 定数；不足 50 曲按实际谱面数计），存入 `samples.rating`。
- **隐私展示约定**：该拟合 Rating **严格禁止在前台向玩家展示**（`features105.js` 隐藏 `.radar-band-note106` 与区间提示），仅用于后台管理员查看（`adminProfileCard87.fittedRating`）及后端 `±0.05` 同分强弱雷达匹配。

---

## 七、重点新模块技术详解

### 7.1 全站排行榜与三层缓存/零卡顿架构（`src/server.js:465-760` + `src/features107.js` + `src/features107.css`）
1. **每日 00:00 (UTC+8) 刷新实现原理**：
   - 并未使用 Cloudflare Cron Triggers，而是**基于 `Asia/Shanghai` 日期键 `dayKey = YYYY-MM-DD` 的惰性零点滚动缓存**（`leaderboardDayInfo108`）：
   - 三级查询链路：
     1. **客户端 `sessionStorage`**：键前缀 `chuni_lb_v5_<type>_<dayKey>[_<songId>_<diff>]` + 首页空闲 / 悬停 / 触摸静默预热 `prefetchLeaderboardOp108()`（命中时 **`~16ms`** 秒开）。
     2. **Worker 实例内存 LRU**：`lbMemoryCache108`（上限 64 项，核验 `mem.dayKey === dayKey`）。
     3. **D1 持久化快照表 `leaderboard_snapshots108`**：键前缀 `lb:v4:roster:<dayKey>`、`lb:v4:op:<dayKey>`、`lb:v4:rating:<dayKey>`、`lb:v4:song:<songId>:<diff>:<dayKey>`；午夜 00:00 后首个请求触发即时重建，并在 `ctx.waitUntil` 中异步写入新快照同时 `DELETE FROM leaderboard_snapshots108 WHERE day_key != ?` 清理昨日数据。
   - **手动强制刷新线上排行榜方法**（如需在当日内立即刷新）：
     ```powershell
     npx.cmd wrangler d1 execute deepchuni-v71 --remote -c deploy/cloudflare/wrangler.jsonc --command="DELETE FROM leaderboard_snapshots108;"
     ```
     （注意：若还要清掉已热 Worker 实例的内存缓存，需触发一次 `wrangler deploy` 或等待实例回收；若客户端结构变更则递增前端 `sessionStorage` 前缀 `chuni_lb_v5_`。）
2. **数据准入与防刷榜**：
   - OP 榜与 Rating 榜：仅纳入 `lxns`/`fish` 完整同步源（非 `partial`/`developer`），直接基于原始 `payload.scores` 计算 `cnOp` / `cnRating`，**自动忽略 `_scoreOverrides`**（不再封禁本地改分账号，也杜绝改分刷榜）。
   - 单曲榜：允许全部数据源（含 `json`/`csv`）的激活源原始成绩通过 `leaderboard_charts107` 毫秒检索，同分按 `lampRank108` 并列判定。
3. **极速加载与 60/120fps 渲染优化（`v107.18`）**：
   - 剔除 JSON 中 76.6 KB 内联 Base64 头像，改由 `/api/leaderboard/avatar/:sourceId?v=<sig>` 独立按需加载，Top 100 JSON 由 `103 KB → 26 KB`。
   - `ensureLeaderboardDataBackfill107`（15 分钟冷却 `lbLastBackfillMs108`）与 D1 快照写入全部移入 `ctx.waitUntil`，冷单曲榜由 `5,806ms → ~190ms`。
   - 渲染层：剥离 `.lb-container107` 整页 `backdrop-filter`；`.lb-row107` 启用 `content-visibility: auto; contain-intrinsic-size: auto 54px`；`observeLeaderboardFx108()` 仅给视口内可见行挂载 `.lb-fx-visible108`；`bindLeaderboardScrollGuard108()` 在快速甩动滚动时挂载 `#leaderboardPage.lb-scrolling108` 瞬时暂停动效，停滚 130ms 后恢复；`updateTrophyMarquee108` 采用单 `rAF` 批量写-读-写避免 200 次强制同步回流。
   - 移动端行高压缩至 `53px`、宽度扩至 `370px / 390px`（`#leaderboardPage` 剥离双层 `.feature-page` 外框），一屏可展示 13–14 名玩家。

### 7.2 称号显示体系与 `v107.20` Legend 无框八重特效（`src/refactor.js:354-385` + `src/features107.css:5080-5735`）
- **尺寸策略（`v107.19`）**：
  - 废除旧 `height: 34px` 压扁写法，官方版本图片称号（原图 `608×74` / `880×100`）改用宽度驱动 + `height: auto`（`aspectErr = 0.000`）：桌面端 `560×68 px`，移动端 `390px` 下 `339×41 px`（占名片宽 99%）；普通文字称号桌面 `460–560×48 px`，移动 `326×42 px`；编辑资料 `#trophyPreview108` 同步放大。
- **普通文字称号**：全站彻底去除 `◆` 装饰符，7 档全息流光配色 + 超长自动平滑往返跑马灯（`.net-title-track108` + `updateTrophyMarquee108`）。
- **官方版本抠图称号无框特效（`wrapVersionTrophyFx108`）**：
  - **严守无矩形边框**：`.ver-trophy-fx108` 保持 `border: 0; box-shadow: none; background: transparent; isolation: isolate; overflow: visible;`。
  - **`Spirit of ...`**：冰晶底晕 + 透明通道遮罩（`--ver-mask: url(...)`）单道银蓝斜扫。
  - **`Tribute of ...`**：香槟白金底晕 + 遮罩双道镜面斜扫 + 3 枚白金四角星芒。
  - **`Legend of ...`（`v107.20` 最终定稿）**：**无 `.ver-fx-sweep108` 斜扫**（排行榜 `.lb-trophy-tag107.ver-fx-legend` 同样移除 `::after` 斜扫），全量开启 8 项纯无框抠图特效：
    1. `.ver-fx-aura108`（`verLegendAuraHue108`：360° 全彩色相羽化极光底晕）
    2. `.ver-fx-body108 img`（`verLegendContour108`：3 阶段动态彩虹抠图轮廓 `drop-shadow`）
    3. `.ver-fx-sparks108`（8 枚异步多色四角星芒 `verSparkPop108`）
    4. `.ver-fx-dust108`（10 粒上升彩虹微光星尘 `verLegendDustRise108`）
    5. `.ver-fx-pulse108`（`background-image: var(--ver-mask)` 抠图剪影向外扩散冲击波 `verLegendCutoutPulse108`）
    6. `.ver-fx-chroma108`（`::before`/`::after` 青粉遮罩霓虹色散呼吸 `verLegendChromaCyan108` / `verLegendChromaPink108`）
    7. `.ver-fx-orbit108`（2 颗双色 3D 环绕流光星轨 `verLegendOrbitA108` / `verLegendOrbitB108`，通过父层无 `z-index` 让 `i` 直接在 `.ver-trophy-fx108` 堆叠上下文中以 `z-index: 1 <-> 9` 穿梭于 `z-index: 4` 徽章前后）
    8. `.ver-fx-body108`（轻盈失重悬浮呼吸 `verLegendFloat108`）

### 7.3 其他新增核心用户模块速查
- **自定义 B50 分表（`src/features107.js`）**：严格仅在 `recordsView === 'b50'` 显示；支持 `1~200` 首（`30首`/`50首` 快捷按钮，超 50 首自动启用 `#pagination` 翻页）；含 `💧 1JUSTICE30`、`寸`、`名刀`、`纯鸟`、`AJ`、`理论`、风格/谱师多维组合；所有分表统一按单曲 Rating 降序。
- **导出分表工坊（`src/share-export.js` / `src/level-export99.js`）**：强制 5 曲/行 `1920px` 高清大图（已移除尺寸下拉），`X-VERSE-X` / `MATE` 双主题实时预览（已精简去除 `"苍穹晶界 · 棱镜极光"` / `"暖阳电音 · 活力波普"` 副文案），同步装备玩家真实五档底板并将称号移入名片区大幅放大。
- **未解禁谱面管理（`#opLocksDialog` in `src/refactor.js`）**：双主题工坊卡片重构，实时预览 OP 与理论上限变化，接入全站 `searchMatch`（支持曲名、全拼/首字母、别名、曲师、谱师含 `柠檬 → Lemon/レモン/MONSTER`）。
- **通知与许愿箱（`src/social100-server.js`）**：移除公告未读判定中错误的 `Math.max(u.created_at, n.announcement_before)`，改为仅按 `n.announcement_before` 与 `announcement_reads100` 判定，修复新注册用户与访客看不到历史公告红点的问题。
- **缓存一致性（`v107.14`）**：`prefSig108`（FNV-1a 32-bit + 长度）同时嵌入 `GET /api/sources/:id` HTTP ETag、`listSources` 列表元数据及 `perf-cache105.js` IndexedDB 缓存键；`idbCache105.invalidateSource` 返回完整事务 Promise，彻底杜绝保存偏好后刷新页面命中旧缓存回退。

---

## 八、关键防踩坑指南与已知边界（编辑前必读）

1. **CSS 高优先级覆盖陷阱（`features107.css`）**：
   - 主页图片称号在 `features107.css` 中使用了高优先级链 `body .player-home.compact-profile .top-trophy .ver-trophy-fx108.ver-fx-legend .ver-fx-body108 img` (`!important`)；因此 `body.lowmotion` 与 `@media (prefers-reduced-motion: reduce)` 也必须列出同等三段选择器才能成功关停 `verLegendContour108` 动画（`v107.20` 已显式修复，后续修改动效时务必沿用）。
   - `.ver-fx-orbit108` **绝不能**加 `z-index` 或 `transform`，否则会创建独立堆叠上下文，导致 3D 星轨无法穿行到 `.ver-fx-body108`（`z-index: 4`）背面。
   - `body>header` 吸顶顶栏锁定不透明 `z-index: 200`（防止 MATE 滚动透底），`.calc-search-panel` 层级低于 200。
2. **四层缓存同步更新原则**：
   - 修改 `sources.preferences` 持久化逻辑时，必须确保服务端返回新 `prefSig` 且前端调用 `idbCache105.invalidateSource(sourceId)`。
   - 修改排行榜 JSON 响应结构时，必须同时递增服务端 `lb:v4:` 缓存前缀与前端 `features107.js` 中的 `chuni_lb_v5_` 前缀（或清空远端 `leaderboard_snapshots108`）。
3. **数据库字段名与未改边界**：
   - `sources` 表的时间戳字段为 **`synced_at`**，**没有 `created_at` 字段**。
   - `POST /api/manual-scores`（[server.js:935](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/server.js#L935)）目前仍保留 `id < 1` 校验；如需支持手工录入 `id = 0`（《天体観測》），改为 `id < 0` 即可（其他导入、成绩修正、未解禁、单曲榜索引均已放通 `id >= 0`）。
   - `deploy/standalone/data/` 下存在本地调试产生的 `chuni.sqlite` / `encryption.key`，**切勿打包进 release zip**（`scripts/package107.py` 与 `verify-release.mjs` 会拦截）。
4. **Windows 开发与 Playwright 测试环境注意**：
   - PowerShell 重定向符号 `>` 默认输出 UTF-16LE，写文件请使用 Node.js 或 `Out-File -Encoding utf8`。
   - 站点 CSP 禁止 `fetch('blob:...')`，在 Playwright 验证 Canvas 导出图时请通过 `ctx.drawImage(img, 0, 0)` 转 `toDataURL()`。
   - 启动本地浏览器验证时使用 `chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true }))` + `waitUntil: 'domcontentloaded'`。
5. **Safari 移动端已知保护**：
   - `src/app.js` 中 `renderBase()` 对 `#rankFilter` 必须保留空值重置 `'0'` 及 `?.selectedOptions?.[0]` 可选链保护，避免手机 Safari 修改/删除成绩后报错。

---

## 九、快速验证与回滚命令清单

```powershell
# 1. 核心单元测试（快速）
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2"
node tests/domain.mjs
node tests/refactor.mjs
node tests/score67.mjs
node tests/v105_features.mjs
node tests/v106_samples.mjs

# 2. 全量回归测试（101+ 组）
node scripts/test.mjs

# 3. 线上生产烟雾核验
node -e "(async()=>{console.log(await (await fetch('https://deepchuni.xyz/api/build')).json());})()"

# 4. 如需紧急回滚 Cloudflare Worker 至 v107.19
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare"
npx.cmd wrangler rollback 3320d913-06bd-4c02-9949-e577ff6a2a2a
```
