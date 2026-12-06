# v135 Cloudflare 部署

从 v134 接续。无需数据库迁移。运行 `npm run build:cloudflare`、`node tests/leaderboard-refresh135.mjs` 与 `node tests/footer135-browser.mjs`，再执行 `npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。

Wrangler 发布结果应显示 `0 20 * * *`；它对应次日北京时间 04:00。既有 ChuniSupport 工作流仍在北京时间 00:00 触发。可依次读取 `/api/leaderboard?type=op`、`type=rating`、`type=character`、`type=song` 预生成新版本快照，核对接口中的 `refreshTime`、`nextRefreshAt` 与 `refreshedAt`。

自动任务首次正式执行以 Cloudflare 日志为准。现有版本、上一版本和手动刷新证据见 [部署状态](../../DEPLOYMENT_STATUS.json)。
