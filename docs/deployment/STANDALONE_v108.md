# DeepChuni v108 · 独立部署

使用 Node.js 22.13 或以上版本。现有部署保留 `data/`、原 `DATA_KEY` 和媒体存储设置。启动时自动应用 `drizzle/0014_leaderboard_privacy.sql`。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs

Set-Location deploy/standalone
node server.mjs
```

启动后通过 `/api/build` 核对 v108 和构建修订号。
