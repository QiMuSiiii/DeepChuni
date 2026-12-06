# DeepChuni v109 · Cloudflare 部署

生产 Worker 为 `deepchuni`，D1 为 `deepchuni-v71`。沿用私有 R2 桶 `deepchuni-social-images` 及 `SOCIAL_IMAGES` 绑定。保留原站的密钥和变量。现网基线为 v107.24。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs

npx.cmd wrangler d1 time-travel info deepchuni-v71 --config deploy/cloudflare/wrangler.jsonc --json
npx.cmd wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file=deploy/cloudflare/migrations/0011_leaderboard_privacy.sql
npx.cmd wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file=deploy/cloudflare/migrations/0012_v109_stats_trophies.sql
npx.cmd wrangler deploy --keep-vars --config deploy/cloudflare/wrangler.jsonc
```

逐条确认命令成功后再执行下一条。保留迁移前恢复时间点。第一段迁移补齐 v108 榜单隐私表，第二段增加样本索引和个人称号表，且统一落雪与水鱼档案归属。

上线后核对 `/api/build` 和前端资源修订号，检查站内统计多个 Rating 范围、排行榜三榜、ChuniSupport 定数与 D1 汇总数量，记录发布版本与验证结果。

若回退 v107.24，需要先保留新版榜单隐私投影或暂时停用公开榜单及榜单自定义头像接口，以继续尊重用户在新版保存的匿名、等级隐藏和退出排名设置。
