# DeepChuni v199 更新日志（2026-12-03）

> **版本**：`v199`（基线 `v198`）  
> **生产 Worker Version ID**：`6f14d229-1162-4ec6-a3f8-a289b0b507c4`（回滚基线 `c40fac1e-3d56-4580-8d7b-22ff06421fc9`）  
> **三端一致 SHA-256**：`08edcf510f98d6cef5656427dd13bdc6a857d8fddf03cac5fa46da3f6be7e874`  
> **数据库迁移**：无损增表迁移 `deploy/cloudflare/migrations/0017_v199_social_group.sql` / `drizzle/0019_v199_social_group.sql`（已在生产 D1 `deepchuni-v71` 无损应用）

---

## 本次变更内容

### 0. 主页减负：出勤战报与「一念之差」收纳进工具箱
- 移除个人主页 `#profilePage` 上的常驻 `#profileInsightsBar198` 与 `#attendanceDiffPill198` 横条，恢复个人主页清爽布局。
- 将「今日出勤战报」「一念之差 · 血压榜」与本期新增的「劲敌 1v1 踩头」「公开个人展柜」统一置顶收纳于「推分与工具箱」（紧邻「待打清单」下方，桌面端与移动端首屏即可直达）。

### 1. 多人联机房间接入 Cloudflare Durable Objects + WebSocket Hibernation（P1-7）
- `deploy/cloudflare/wrangler.jsonc` 新增 `MP_ROOMS_DO`（`MpRoomDurableObject199`）绑定与 SQLite DO 迁移（`v199_mp_room_do`），`deploy/cloudflare/workflow-entry.mjs` 导出 `MpRoomDurableObject199`：采用 `acceptWebSocket()` + `setWebSocketAutoResponse('ping','pong')` 实现休眠零闲置时长计费，支持房间状态秒级推送（`/notify`）与你画我猜实时画笔转发（`stroke_live`）。
- `src/mp-rooms189-server.js` 新增 `GET /api/mp/rooms/:code/ws` 升级路由（Standalone Node 无 DO 绑定时自动返回 `426 { fallback: 'http' }` 无缝降级 HTTP 轮询），`src/server.js` CSP 更新为 `connect-src 'self' wss:`。
- `src/mp-rooms189.js` 与 `src/mp-rooms189.css` 接入 WS 自动建连/重连、WS 在线时自动拉长 HTTP 兜底心跳至 `8s / 14s`（大幅削减 D1 读取），并在房间顶栏显示 `⚡ 实时 WS` / `🔄 轮询` 连接通道状态胶囊；同步修复 `src/chunk-loader198.js` 严格模式下 `arguments.callee` 导致多人房间懒分包加载异常的问题。

### 2. QQ 群内战榜、群单曲榜、@群友踩头、群猜歌周榜与退群榜隐私开关（P1-8）
- 新增 D1 表 `qq_group_members199`（仅存哈希键与用户 ID，不存明文 QQ/openid），已绑定成员在群内触发指令自动登记，未绑定成员猜歌胜出亦可计入周榜。
- 新增指令（支持 `@` 与免 `@`）：`群榜` / `群op榜`、`群单曲 <曲名> [难度]`、`踩头 @群友 [等级]`（输出 Rating/OP/共同游玩胜平负 + 领先高光 + 险败复仇）、`群猜歌榜`（UTC+8 每周重置）以及隐私开关 `退群榜` / `入群榜`（退出后立即从群榜、群单曲、踩头与猜歌榜隐藏）。
- 帮助一图流缓存前缀升级至 `qqbot-help/v199/` 并同步补齐群生态指令说明。

### 3. Browser Rendering 并发门控、CDP 会话复用、R2 7 天清理与 Satori 评估（P1-9）
- `src/qqbot149.js` 实现 **≤8 并发 FIFO 门控（20s 队列超时保护）** 与 **CDP 会话热复用（`keep_alive: 60000` + `puppeteer.connect` / `browser.disconnect`，最多缓存 4 个热会话 50s，报错即 `browser.close()` 销毁）**，并在 `/api/qq-bot/diag` 暴露 `browserStats`。
- 新增 `qq199CleanupOldR2Cache` 并接入小时级 Cron（每 6 小时限流执行，单次 ≤400 对象），自动清理超 7 天的 `qqbot/` 动态出图及已废弃的旧版本 `qqbot-help/`、`qqbot-version/` 前缀，严格保护 `sdvxin-charts/`、`public-assets/` 与现役缓存。
- 输出无损样式可行性评估报告 [docs/plans/v199_satori_evaluation.md](docs/plans/v199_satori_evaluation.md)，建议在日均出图未破 5,000 前保留当前热复用方案以 100% 保持 11 套官方主题像素一致。

### 4. 网页端劲敌 1v1 踩头对比（P1-10）
- 新增 D1 表 `user_rivals199` 与接口 `GET/POST /api/rivals`、`DELETE /api/rivals/:id`、`GET /api/rivals/:id/compare`（最多绑定 10 位劲敌，**严格校验对方已主动开启 `rival_enabled = 1`**，未开启或关闭后立即返回 `403`）。
- 懒分包 `src/insights198.js` 新增原生 `<dialog id="rivalDialog199">`：内置自动缩放心仪分数区间的交互式 SVG 对角散点图（`<figure>` + `<svg role="img">` + 键盘/点击查看单点分差）、语义化 `<table>`「险败复仇榜单」与「一键加前 5 首进待打」批量同步，以及游客可用的演示模式。

### 5. 默认关闭的公开个人展柜 `/u/{handle}` 与竖版抗压缩社交 B50（P1-11）
- 新增 D1 表 `user_showcase199`（`showcase_enabled = 0, rival_enabled = 0` 默认完全关闭）、`GET/PUT /api/showcase/settings` 与 SSR 只读页 `GET /u/:handle`（未开启一律返回 `404`；开启后输出动态 `og:title`/`og:description`/`og:url`、3 首生涯代表作置顶、B50 Top 10 表格与 SEGA 非官方声明，零内联 `<script>` 与零 `onclick` 严格合规 CSP）。
- `src/share-export.js` 分表导出新增「版式模板」下拉（默认保留「经典横版街机 1920px · 5列」不变），可选切换 **「竖版抗压缩社交 (1080px · 2列大字)」**，超大分数/定数/Rating 排版防微信/QQ 压缩糊图，兼容无官图录屏模式与 15M 像素上限。

---

## 验证结果
- 三端构建与校验：`node scripts/verify-release.mjs` **PASS**（SHA-256 `08edcf510f98d6cef5656427dd13bdc6a857d8fddf03cac5fa46da3f6be7e874`）。
- 自动化与双端实机测试：
  - `tests/v199-do-qqgroup-rival-showcase-vertical.mjs` **PASS**（含桌面 `1440×900` 与移动端 `390×844` 共 10 张截图逐一人工视觉核查）。
  - `tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v198-perf-breaker-insights-study.mjs` 全部 **PASS**。
- 线上双域名验活：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均返回 `v199`，`docs/validation/v199/online-check.json` 全绿。
