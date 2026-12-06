# DeepChuni v112 Cloudflare 部署

接续 v111，使用现有 D1、站点变量与私有社区图片 R2。运行时变更无需执行数据库迁移。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
npx.cmd wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

上线后核对 `/api/build` 与资源修订号。检查公开公告更新信号、两种统计视图、移动端分类 OP 和角色计算器。公告自动刷新使用隔离站点验证。
