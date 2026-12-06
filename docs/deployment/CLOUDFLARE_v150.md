# v150 Cloudflare 部署

运行 `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate`、`node scripts/verify-release.mjs` 以及 `node scripts/dx-test.mjs --jobs 3 --write-report` 后执行 `wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars`。沿用 Browser Run 和私有 `SOCIAL_IMAGES` 绑定，无数据库迁移。

公开定数表可通过 `node scripts/prebuild-constant-tables.mjs --versions=25000 --levels=13+,14+,15,15+` 生成，国服可加 `--region=cn --versions=24500`。在持有现有 R2 上传权限的工作环境中运行 `python scripts/upload-qq-constants-r2.py`。缺少预渲染缓存时可实时生成，生成成功后自动写入 R2。

核对两个域名的 `/api/build`、`/healthz`、站内 `/qq-bot` 指令说明及完整定数长图响应。回滚基线为 v149 修订 2 的 Worker `7e0bd3b0-5420-4f2e-8a41-586f4df510c3`。旧分页缓存与记录仍可供该版本使用。回滚 Worker 时 QQ 平台指令面板设置独立生效。
