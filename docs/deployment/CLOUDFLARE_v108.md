# DeepChuni v108 · Cloudflare 部署

现有 Worker 为 `deepchuni`，生产数据库为 `deepchuni-v71`。v108 仅新增一张单行修订号表，隐私偏好保存到现有账号偏好中。现网基线为 v107.24。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs

npx.cmd wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file=deploy/cloudflare/migrations/0011_leaderboard_privacy.sql
npx.cmd wrangler deploy --config deploy/cloudflare/wrangler.jsonc
```

上线后核对 `/api/build`、统计来源和三榜响应。使用专用测试账号检查等级隐藏、匿名头像、退出后递补和会话切换。发布成功后更新 `DEPLOYMENT_STATUS.json`。

如上线后需要恢复旧前端，需同步保留 v108 的榜单隐私投影，或暂时停用公开榜单与榜单自定义头像接口。v107.24 对 v108 新保存的隐私设置没有识别能力。
