# v134 Cloudflare 部署

本次发布 `9e92bc66-6c40-4d4c-ac5e-c67ef28d7aeb` 接续 v133。执行 `npm run build:cloudflare`，通过 `node tests/qqbot132.mjs` 后，在原 Worker 执行 `npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。不执行 SQL 迁移。

回退版本为 v133 的 `5ea6720d-57af-4e2f-a0cc-4e9f7f6913e9`。v133 存在 Cloudflare 外发回复的已知故障，不应用作 QQ 回复的长期回退方案。QQ 侧菜单与事件订阅不随应用版本变更。
