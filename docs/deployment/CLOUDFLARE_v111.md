# DeepChuni v111 · Cloudflare 部署

以 v110 为基础，使用原 D1、变量、密钥与私有 R2。v111 可直接部署。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
npx.cmd wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

上线后核对 `/api/build` 与资源修订号，在公开公告列表中检查标题和署名，并打开一篇现有公告核对正文。用隔离测试账号验证互动通知跳转、已读状态和退出账号后的缓存隔离。
