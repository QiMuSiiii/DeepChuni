# DeepChuni v107 · 独立运行部署

源码、Cloudflare Worker 与独立部署（`deploy/standalone/app.mjs`）使用同一构建；生成命令 `node scripts/package-selfhost.mjs`，完整运行说明见 `deploy/standalone/README.md` 与 `HANDOVER_v107.md`。

- 已有 `v105` 独立部署数据库升级至 `v107` 时，`deploy/standalone/db.mjs` 会在启动时自动按 `drizzle/meta/_journal.json` 幂等应用 `drizzle/0011_v106_samples.sql` 与 `drizzle/0012_v107_admin.sql`（保留原 `DATA_KEY`、管理员配置、数据源密钥及图片目录）。
- `v107` 新增 `/api/maps`、`/api/deleted-songs`、`/api/sample/withdraw`、`/api/sample/opt-in`、`/api/account/active-source` 等接口，内置 `1,984` 张 256px WebP 缩略曲绘（`deploy/standalone/public/_jackets/`），并升级后台管理控制台支持访问次数统计、JSON 源按 `MATE (25000)` B50 计算 Rating、按 `0.1` Rating 分段统计及按 `落雪 / 水鱼 / JSON` 分类筛选玩家。
