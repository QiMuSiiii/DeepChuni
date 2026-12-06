# v147 Cloudflare 部署

基线为 v146。运行 `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate` 和 `npm test`。验证通过后，执行 `wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。本版本无 SQL 迁移与 R2 数据操作。

部署后比对双域名 `/api/build`、首页引用的应用和样式版本以及 `/healthz`。可通过 `FILTER_TEST_URL` 指向线上，运行 `node tests/v147-filter-drawer-browser.mjs` 验证公开演示档案下的筛选交互。

生产回滚基线为 v146 Worker 版本 `f70cadfa-9b0b-40c1-b46c-851a857189cc`。上线版本与验收记录见 [DEPLOYMENT_STATUS.json](../../DEPLOYMENT_STATUS.json) 和 [online-check.json](../validation/v147/online-check.json)。
