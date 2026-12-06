# DeepChuni v109 · 独立部署

使用 Node.js 22.13 或以上版本。现有部署保留 `data/`、原 `DATA_KEY` 和媒体存储配置。启动时自动补齐尚未执行的迁移，包括 `drizzle/0014_leaderboard_privacy.sql` 与 `drizzle/0015_v109_stats_trophies.sql`。升级前备份现有数据库。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs

Set-Location deploy/standalone
node server.mjs
```

启动后用 `/api/build` 核对 v109 及构建修订号。
