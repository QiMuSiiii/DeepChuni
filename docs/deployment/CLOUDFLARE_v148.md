# v148 Cloudflare 部署

上线基线为 v147。使用 `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate` 和 `npm test` 构建并验证，再执行 `wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。

核对正式域名与 Workers 域名的 `/api/build`、`/healthz` 以及首页的脚本与样式版本。将 `FILTER_TEST_URL` 指向正式站后运行 `node tests/v147-filter-drawer-browser.mjs`，验证公开演示档案下的筛选交互。此版本无需 D1 迁移或 R2 操作。

回滚基线为 v147 Worker `ff66299e-9158-4d52-8ff2-5532a10ed80f`。实际部署记录见 [DEPLOYMENT_STATUS.json](../../DEPLOYMENT_STATUS.json)。
