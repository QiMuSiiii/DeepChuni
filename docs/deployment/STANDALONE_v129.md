# DeepChuni v129 构建与部署

从项目根目录运行以下命令生成 Cloudflare 和独立版本。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
```

独立运行入口为 `deploy/standalone/server.mjs`，现有安装按目录中的 README 更新应用文件与静态资源，沿用已有数据库和环境变量。Cloudflare 使用以下命令更新现有 Worker，本批没有数据库迁移。

```powershell
npx --yes wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars
```

正式发布的 Worker 版本为 `16af8487-7095-4225-8a4c-03f310510c69`。如需回退，在 Cloudflare 选用发布前的 v128 版本 `b1a6fac2-1406-434f-89b7-e15861b3a8ef`，沿用生产 D1 和私有 R2。

使用 `/api/build` 查看运行版本。验收时在同分强弱雷达检查外部来源标签及 975,000 分下限，在分数列表选择两个全等级排序方式，切到第二张图并保存 PNG。
