# DeepChuni v105 · 独立运行部署

源码、Cloudflare Worker 与独立部署（`deploy/standalone/app.mjs`）使用同一构建；生成命令 `node scripts/package-selfhost.mjs`，完整运行说明见 `deploy/standalone/README.md`。

- 已有 `v104` 独立部署数据库升级至 `v105` 前请先备份数据库文件，并应用对应的增量 SQL 变更（`drizzle/0010_v105.sql` 或 `deploy/cloudflare/migrations/0008_v105.sql`）；保留原 `DATA_KEY`、管理员配置、数据源密钥及图片目录。
- `v105` 已修复未配置 `ADMIN_TOKEN` 环境变量时已绑定管理员会话访问 `/api/admin/*` 的鉴权路径，并将样式抽离为 `/app.css` 与新增 `/favicon-192.png`、`/favicon-512.png`、`/api/courses`、`/api/todos`、`/api/account/preferences`。
- 回退时仅恢复 `v104` 应用代码，保留正在使用的数据库与图片存储，不回灌旧库。
