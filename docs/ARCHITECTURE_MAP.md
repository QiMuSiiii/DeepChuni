# DeepChuni Architecture Map

本文档帮助协作者在 5 分钟内理清 DeepChuni 的**单源三端编译管线**、`src/` 模块分层、静态资源懒加载策略以及 Cloudflare 线上拓扑。

---

## 1. 构建管线与三端一致性

DeepChuni 采用**零外部打包器（No Webpack/Vite）**的纯 Node.js 组合编译管线（`scripts/compose.mjs`），确保源码改动在 1 秒内产出完全一致的运行时：

```text
src/*.html + src/*.css + src/*.js + src/*.json + src/assets/*
                        │
                        ▼  scripts/compose.mjs (npm run build)
          ┌─────────────┴─────────────┐
          ▼                           ▼
   worker/index.js           dist/server/index.js      (100% SHA-256 一致)
          │                           │
          │ npm run build:cloudflare  │ npm run package:selfhost
          ▼                           ▼
deploy/cloudflare/           deploy/standalone/
  ├── app.mjs (剥离大静态资源)   ├── app.mjs (与 worker/index.js 一致)
  ├── workflow-entry.mjs       ├── server.mjs (Node HTTP + node:sqlite)
  └── public/                  └── public/_jackets/ (1,996 WebP)
      ├── index.html, app.js, app.css
      ├── _bundled/<sha256>    (主题贴图、分包 JS/CSS、数据分片)
      └── _jackets/*.webp      (1,996 张曲绘缩略图)
```

### 关键构建锚点（`scripts/dx-doctor.mjs` 与 `scripts/verify-release.mjs` 自动校验）
- `src/app.js` 中 `function sumOP(` 到 `const RATING_TIERS=` 之间的区间会被 `compose.mjs` 直接切片注入服务端，保证前后端 Rating / OP 计算**完全同源**。
- `scripts/prepare-cloudflare.mjs` 会把 `worker/index.js` 中内联的 `HTML` / `APP` / `CSS` / `THEME_ASSETS` / `ASSETS` 自动剥离到 `deploy/cloudflare/public/`，把 Worker 脚本体积压到 Cloudflare 限制以内。
- **开发期零副作用**：`npm run dx:dev` 直接在内存 / `.work/dx-runtime/` 中执行组合编译，不会修改 `worker/index.js` 或 `build-info.json`。

---

## 2. 前端静态资源拆包架构

为兼顾首屏速度与严格 CSP（`script-src 'self'`），前端资源拆为三层：

1. **首屏核心**（随页面加载，带 16 位 SHA-256 内容哈希查询串防旧缓存）：
   - `/theme-boot.js`（`src/theme-boot181.js`）：极小预渲染脚本，配合 SSR Cookie 实现主题零闪烁
   - `/app.css`：核心基础样式 + 默认主题（`X-VERSE-X` / `MATE`）样式
   - `/app.js`：核心算分、页面骨架、成绩视图、多源同步与导图核心
2. **14 份按需 CSS（`/theme-css/<name>.css`）**：
   - 主题样式：`luminous`、`sun`、`new`、`crystal`、`amazon`、`star`、`air`、`origin`、`clean`（简洁皮肤）
   - 功能样式：`arcade`、`mp`（联机房）、`encyclopedia`（曲库/称号百科）、`pcm`（名片工坊）、`ch143`（定数变迁图）
3. **13 份按需原生 JS 分包（`/chunks/<name>.js`，由 `src/chunk-loader198.js` 调度）**：
   - `pinyin`：中文拼音检索（`src/vendor/pinyin-pro-3.27.0.js`，搜索聚焦按需加载）
   - `creator-search`：曲师/谱师别名词典（`src/creator-search103.js`，搜索聚焦按需加载）
   - `export`：Canvas 2D 导图与名片工坊（`board-art.js` 底板绘制，与年度报告和出图服务共用、`share-export.js` 绘图与弹窗、`level-export99.js` 绘图、`profile-card-art.js`、`sticker-drag.js` 贴纸拖动算法（与年度报告共用，两个分包各带一份）、`profile-card-maker.js`）
   - `community`：外部统计与 `CHUNIREC_SONG_IDS91` 检索索引（`src/community.js`、`src/chunirec-search91.json`）
   - `tools`：推分建议与随机抽曲弹窗（`src/tools67.js`、`src/random68.js` 弹窗部分）
   - `import`：CSV/JSON 成绩导入与复核流程（`src/csv-import.js`、`src/json-import.js`、`src/import-review.js`）
   - `qqbot-render`：OP 进度与机器人风格长图浏览器渲染（`src/qqbot-render150.js`）
   - `arcade`：谱面预览、DeepChartle 看谱猜歌、猜歌与 Bingo（`chart-viewer151.js`, `games-chartle151.js`, `games-guess151.js`, `tierlist-bingo151.js`）
   - `mp`：多人联机房间客户端（`src/mp-rooms189.js`）
   - `encyclopedia`：乐曲情报与称号百科（`src/encyclopedia158.js`）
   - `stories`：CHUNITHM 角色故事归档（`src/story-archive139.js`）
   - `ch143`：22 代定数变迁可视化（`src/constant-history143.js`）
   - `insights198`：成长记录（`src/growth-records.js`，其中「综合」由 `src/growth-combined.js` 按综合设置还原）、同步明细与战报图、劲敌对比（`src/insights198.js`）

---

## 3. `src/` 核心模块地图

### A. 领域模型与算分引擎（前后端共用）
- `src/domain.js`：曲库规范化、版本/等级/难度常量、国服/日服切库规则
- `src/score-domain.js`：成绩清洗、评级/点灯判定、多源合并规则
- `src/app.js`：主应用控制器及核心 `sumOP` / Rating 分段线性算法
- `src/op-contribution101.js`：分类 OP「实际贡献代表谱面」与理论上限独立计算
- `src/fitted-model221.js` / `src/fitted-debias221.js` / `src/fitted-refresh221.js`：多阈值岭回归 + 分档陈旧去偏 + 经验贝叶斯收缩拟合定数引擎与每日无状态刷新任务
- `src/search104.js` / `src/creator-search103.js`：多语言曲名/别名/拼音/谱师检索

### B. 前端视图、主题与导图
- `src/page.html`：经典 8 标签单页应用骨架（个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度 / 统计数据 / 计算器 / 排行榜 / 小游戏）
- `src/theme-controller.js` / `src/theme-boot181.js` / `src/clean-ui174.js`：11 套官方主题与单骨架极简皮肤切换
- `src/share-export.js` / `src/level-export99.js` / `src/qqbot-render150.js` / `src/profile-card-maker.js`：B50、拟合 B50、竖版社交 B50、OP 进度图、分数列表、定数表、名片卡导出
- `src/community.js` / `src/social100.js` / `src/insights198.js`：站内/站外统计、排行榜、劲敌 1v1 对比、公开展柜、同步明细与战报图

### C. 服务端路由、持久化与外部集成
- `src/server.js`：主 HTTP Router、Session/Auth、CSP 与缓存响应头、SSR 入口（`/`、`/u/{handle}`、`/qq-bot`）
- `src/lxns79-server.js` / `src/fish-oauth77.js` / `src/fish-records77.js` / `src/growth79-server.js`：落雪/水鱼 OAuth 与成绩同步、增量成长记录
- `src/community-server109.js` / `src/read-cache99.js` / `src/chunisupport-refresh130.js`：排行榜快照、站内群体统计、ChuniSupport 定时刷新
- `src/avatar-server.js` / `src/trophy-server109.js` / `src/social100-server.js`：R2 头像/称号/社区图读写代理
- `src/mp-rooms189-server.js` + `deploy/cloudflare/workflow-entry.mjs`：多人联机房 API 与 `MpRoomDurableObject199`（WebSocket Hibernation + HTTP 降级）
- `src/qqbot132.js` / `src/qqbot149.js` / `src/partner-api.js`：官方 QQ 机器人（多 AppID、Ed25519 验签、香港常驻 Chromium 渲染客户端与 R2 缓存）及 NapCat/NoneBot 合作方网关
- `src/admin.mjs` / `src/admin73.*`：独立管理后台（`/admin`）

### D. 嵌入式核心数据（`src/*.json`）
- `src/catalog-24000.json`：主曲库（含 1,990+ 乐曲元数据、BPM、物量、谱师、版本）
- `src/history-snapshots.json`：全 22 代历史定数快照（`10000–24500`）
- `src/deleted-songs-jp.json` / `src/region-availability164.json`：删曲与国服/日服可用性映射（含定时曲库生效规则）
- `src/fitted-constants188.json` / `src/fitted-deleted-frozen221.json`：基线拟合定数与 374 条冻结删曲拟合定数
- `src/avatar-catalog.json` / `src/profile-trophies.json` / `src/trophy-catalog109.json`：3,195 个角色立绘与称号目录
- `src/aliases.json` / `src/pinyin.json` / `src/sdvxin-charts151.json` / `src/jacket-thumbs90.json`：别名、拼音、实谱索引与曲绘清单

---

## 4. Cloudflare 线上资源拓扑

| Cloudflare 绑定 | 名称 / 类型 | 职责 |
| :--- | :--- | :--- |
| `DB` | D1（SQLite） | 账号、会话、成绩源、同步成长、排行榜快照、群体统计、QQ 绑定、群榜与猜歌状态 |
| `SOCIAL_IMAGES` | R2 Bucket | 社区用户图（`social100/`）、公共头像与曲绘镜像（`public-assets/`）、`sdvx.in` 谱面懒缓存（`sdvxin-charts/`）、QQ 长图与定数表缓存（`qqbot/`、`qqbot-constants/`）、ChuniSupport / chunirec / 拟合定数每日快照（`statistics/`） |
| `MP_ROOMS_DO` | Durable Object (`MpRoomDurableObject199`) | 多人联机房实时状态与 WebSocket Hibernation 广播 |
| `CHUNISUPPORT_REFRESH` | Cloudflare Workflow (`ChunisupportRefresh130`) | 每日抓取并压缩外部统计快照写入 R2 |
| `RENDER_SERVICE_URL` + 签名清单 | 香港常驻 Chromium 渲染节点（`services/render-node/`） | QQ 机器人复杂长图服务端渲染（常驻页面池 + 本地静态资产 + HMAC 鉴权 + Cloudflare Tunnel，详见 `docs/RENDERER_OPERATIONS.md`；已彻底下线 Cloudflare Browser Rendering） |
| `ASSETS` | Workers Static Assets | 托管 `deploy/cloudflare/public/` 下的静态 JS/CSS/曲绘/贴图 |
| `triggers.crons` | `0 * * * *`, `0 17 * * *`, `0 20 * * *` | 每小时刷新主排行榜；每日 01:00/04:00 (UTC+8) 刷新拟合定数并清理 24h QQ 动态图 |
