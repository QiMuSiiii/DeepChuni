# DeepChuni v199 交接与线上验证记录（2026-12-03）

## 1. 上线与产物基线
- **版本**：`v199`（四阶段路线图 Phase 3 全部 5 项 P1 交付完成）
- **生产 Worker Version ID**：`6f14d229-1162-4ec6-a3f8-a289b0b507c4`
- **回滚基线（v198）**：`c40fac1e-3d56-4580-8d7b-22ff06421fc9`
- **三端一致 SHA-256**：`08edcf510f98d6cef5656427dd13bdc6a857d8fddf03cac5fa46da3f6be7e874`
- **Cloudflare 绑定**：新增 `env.MP_ROOMS_DO (MpRoomDurableObject199)` Durable Object（SQLite 迁移 `v199_mp_room_do`），原有 D1 (`deepchuni-v71`)、R2 (`deepchuni-social-images`)、Browser Run、Workflow、Assets 与全部环境变量保持完整。
- **D1 迁移**：`deploy/cloudflare/migrations/0017_v199_social_group.sql`（对应 `drizzle/0019_v199_social_group.sql`）已于部署前在远端 `deepchuni-v71` 无损执行（7 条 `CREATE TABLE/INDEX IF NOT EXISTS` 语句，5.48ms 完成，表数增至 40）。

## 2. 核心新增与修改文件
- 基础设施与 DO：`deploy/cloudflare/wrangler.jsonc`、`deploy/cloudflare/workflow-entry.mjs`、`drizzle/0019_v199_social_group.sql`、`deploy/cloudflare/migrations/0017_v199_social_group.sql`、`drizzle/meta/_journal.json`
- 多人联机 WS + 降级：`src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`
- QQ 群生态 + 渲染并发门控/复用 + R2 7天清理：`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`docs/plans/v199_satori_evaluation.md`
- 劲敌 1v1 踩头 + `/u/{handle}` SSR 展柜 + 工具箱整理：`src/server.js`、`src/insights198.js`、`src/chunk-loader198.js`、`src/refactor.js`、`src/polish164.css`
- 竖版抗压缩社交 B50（1080px · 2列大字）：`src/share-export.js`
- 自动化与双端视觉验收：`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v198-perf-breaker-insights-study.mjs`、`docs/validation/v199/online-check.json`

## 3. 线上核验摘要
- `https://deepchuni.xyz/api/build` & `https://deepchuni.qimusi.workers.dev/api/build` → `200 v199`（`appRevision: 84942c92d9a2e9ac`、`cssRevision: 1a1ceda522098134`）
- `GET /` → `200`，CSP 含 `connect-src 'self' wss:`，响应头含 Early Hints `Link`
- `GET /u/doesnotexist_v199_probe` → `404`（隐私默认关闭）
- `GET /api/rivals` & `GET /api/showcase/settings` 未登录 → `401`
- `GET /api/mp/rooms` → `200`，非升级 `GET /api/mp/rooms/ZZZZZZ/ws` → `426`
- 懒分包 `/chunks/insights198.js`、`/chunks/mp.js` 与 `/api/leaderboard?type=op` → `200`

## 4. 下一步（Phase 4 · `v200`）
- 8 主标签收敛为 5 大核心支柱（个人主页 / 乐曲成绩 / 进度与统计 / 社区与排行 / 游戏与工具）+ 经典 11 主题 / 简洁皮肤视觉令牌物理双解耦。
