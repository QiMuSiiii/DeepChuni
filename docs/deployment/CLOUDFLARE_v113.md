# DeepChuni v113 Cloudflare 部署

接续 v112，沿用现有 D1、站点变量及私有图片 R2。角色等级显示开关存入玩家档案原有资料字段。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
npx.cmd wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

上线后核对 `/api/build` 与资源修订号。用手机尺寸检查名片布局，用隔离档案验证角色等级开关的保存与刷新。
