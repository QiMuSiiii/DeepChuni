# 独立部署 v119

从项目根目录生成应用和独立部署目录。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs
```

复制生成的 `deploy/standalone` 目录到运行环境，按目录中的 `README.md` 配置 Node、现有 SQLite、密钥和 HTTPS，再启动服务。五个早期日服档案随 `app.mjs` 提供，读取历史曲库无需联网或启动数据库迁移。保留原有应用数据目录，部署后用 `/api/build` 核对应用版本。
