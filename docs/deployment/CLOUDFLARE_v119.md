# Cloudflare 部署 v119

从项目根目录生成部署目录并验证同版运行文件。部署沿用 `deepchuni` Worker、原 D1 和私有 `SOCIAL_IMAGES` R2。此次源码自带历史档案。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
npx.cmd --offline wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

线上 `/api/build` 应返回 `v119`。五个新版本的 `GET /api/catalog/query` 应各自返回正确的 `cutoffDate` 和 `constantVersion`。使用访客浏览器检查成绩、分类 OP 和分表。发布记录见 [部署状态](../../DEPLOYMENT_STATUS.json)。

需要回滚时使用 Worker 发布记录中的上一版 `a924789b-19f3-4ffa-99cd-a5717ed504d3`。
