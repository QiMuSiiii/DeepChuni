# DeepChuni v107 · Cloudflare 部署说明

更新现有 `deepchuni` Worker（`https://deepchuni.xyz`），保留现有 D1（`deepchuni-v71`）、Secrets 与私有 R2（`deepchuni-social-images` / `SOCIAL_IMAGES`）。`v105` 至 `v107` 包含增量结构迁移（`deploy/cloudflare/migrations/0009_v107.sql`）与 `1,984` 张本地内置 WebP 缩略曲绘。

```powershell
# 1. 构建并校验三端产物
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/verify-release.mjs

# 2. 远程应用 v105 -> v107 D1 增量迁移
npx wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file=deploy/cloudflare/migrations/0009_v107.sql

# 3. 部署 Worker 与静态资源（保留既有环境变量与密钥）
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc
```

- **当前线上版本**：`v107`（日期 `2026-11-18`）
- **回滚基线版本 ID**：`0d73a406-a446-48f0-b87f-39ed2c3c72f8`（`v105`；回滚前请保留已迁入的自然用户增长，不回灌旧库覆盖）
- **交接与完整技术说明**：详见根目录 `HANDOVER_v107.md` 与 `UPDATE_LOG_v107.md`。
