# v136 Cloudflare 部署

执行 `npm run build:cloudflare`、`node tests/leaderboard-refresh135.mjs`、`node tests/footer135-browser.mjs`。通过后使用 `npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。无需 SQL 迁移。

Wrangler 正式结果应显示 `0 * * * *`。在正式的 `/api/leaderboard` 核对三类主榜为 `refreshCadence: hourly`、下次刷新为北京时间下一整点。单曲为 `refreshCadence: daily`，下次刷新在北京时间 04:00。自动事件实际执行结果以 Cloudflare 日志或 D1 的整点快照时间为准。

生产版本、回退点、核验结果见 [部署状态](../../DEPLOYMENT_STATUS.json)。
