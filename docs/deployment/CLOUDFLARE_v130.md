# DeepChuni v130 部署与刷新

构建使用 `node scripts/build-cloudflare.mjs` 与 `node scripts/package-selfhost.mjs`，可用 `node scripts/verify-release.mjs` 校验两端产物。发布沿用生产 Worker、D1、私有 R2 和已有机密，无数据库迁移。

```powershell
npx --yes wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars
npx --yes wrangler workflows trigger deepchuni-chunisupport-refresh --config deploy/cloudflare/wrangler.jsonc --json
```

刷新需要 `CHUNISUPPORT_TOKEN` 只读机密。调度表达式 `0 16 * * *` 为 UTC，等于次日北京时间 00:00。工作流在现有私有 R2 中使用 `statistics/chunisupport/` 前缀，刷新失败保留此前快照。重复查询统计时，客户端和服务端各有 5 分钟缓存。独立版继续使用内置快照，云端定时任务由 Cloudflare 工作流承载。

发布时更换排行榜缓存版本，让各榜首次读取时重新计算当天快照。用 `/api/build` 检查版本，访问 `/api/leaderboard?type=character` 验证角色榜，检查 `/api/community/chunisupport?band=all` 的 `updatedAt` 和 `refreshedCount` 确认数据刷新。
