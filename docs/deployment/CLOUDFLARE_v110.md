# DeepChuni v110 · Cloudflare 部署

以已部署 v109 为基础，保留现有 D1 数据库、密钥及私有 R2。可直接应用新的应用构建。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
npx.cmd wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

上线后核对 `/api/build` 及浏览器资源版本，查看 OP 榜的指标和手机站内统计九格。使用测试账号验证主页隐藏等级、三张榜单的投影、称号选项以及上榜设置弹窗。
