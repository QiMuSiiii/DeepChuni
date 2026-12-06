# DeepChuni v85 部署与回滚

## 当前站点升级

沿用 `deepchuni` Worker、`deepchuni-v71` D1 与现有 Secrets。**v85 无数据库结构迁移，不导入旧快照、不修改用户数据库或账号偏好。** 发布前建议记录当前线上 Worker 版本 ID 以便随时回滚。

```powershell
node scripts/compose.mjs
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
python scripts/package85.py
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

## 验证清单

- 检查 `/api/build` 返回 `"version": "v85"`。
- 检查 `/app.js?v=<appRevision>` 响应头包含 `Cache-Control: public, max-age=31536000, immutable`，且未带匹配版本号的 `/app.js` 返回 `no-store`。
- 检查 `/api/catalog/query` 与 `/api/aliases` 返回 `public, max-age=300, stale-while-revalidate=3600`。
- 检查桌面端 (`1440×900`) 与移动端 (`390×844`) 在 `X-VERSE-X` 与 `MATE` 主题下均无横向溢出，视口内 `backdrop-filter` 保持 `<= 6`，`动效 ON/OFF` 与系统减少动态效果均可一键停止全部动效。
