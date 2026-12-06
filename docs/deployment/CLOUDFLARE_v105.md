# DeepChuni v105 · Cloudflare 部署说明

更新现有 `deepchuni` Worker（`https://deepchuni.xyz`），保留现有 D1（`deepchuni-v71`）、Secrets 与私有 R2（`deepchuni-social-images` / `SOCIAL_IMAGES`）。`v104` 至 `v105` 包含增量结构迁移（`deploy/cloudflare/migrations/0008_v105.sql`）及向 R2 `public-assets/` 上传非内嵌美术资源。

```powershell
# 1. 构建并校验三端产物
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs
node scripts/validate-artifact.mjs

# 2. 执行全量 101 组回归测试
node scripts/test.mjs

# 3. 远程应用 v105 D1 迁移（勿用 d1 migrations apply，避免重跑未登记历史文件）
.\deploy\cloudflare\tooling\node_modules\.bin\wrangler.cmd d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file=deploy/cloudflare/migrations/0008_v105.sql

# 4. 部署 Worker 与静态资源（保留既有环境变量与密钥）
.\deploy\cloudflare\tooling\node_modules\.bin\wrangler.cmd deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

- **当前线上版本 ID**：`0d73a406-a446-48f0-b87f-39ed2c3c72f8`（日期 `2026-11-17`）
- **回滚目标版本 ID**：`5644399b-1b53-4800-827d-b724f82fff2a`（`v104`；回滚前请保留已迁入的自然用户增长，不回灌旧库覆盖）
- **线上只读验收**：`node .work/online105.mjs` 与 D1 行数核对已全部通过（`docs/validation/v105/online-check.json`、`docs/validation/v105/data-preservation.json`）。
