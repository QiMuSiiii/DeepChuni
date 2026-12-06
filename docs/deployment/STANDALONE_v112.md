# DeepChuni v112 独立部署

使用 Node.js 22.13 或以上版本。升级时复用 v111 的数据目录、`DATA_KEY` 与社区图片存储配置。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs

Set-Location deploy/standalone
node server.mjs
```

启动后用 `/api/build` 核对 v112 及资源修订号。
