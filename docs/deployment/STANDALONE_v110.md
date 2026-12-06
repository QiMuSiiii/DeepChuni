# DeepChuni v110 · 独立部署

使用 Node.js 22.13 或以上版本。沿用 v109 的数据目录、原 `DATA_KEY`、媒体存储配置及数据库结构。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs

Set-Location deploy/standalone
node server.mjs
```

启动后用 `/api/build` 核对 v110 及构建修订号。
