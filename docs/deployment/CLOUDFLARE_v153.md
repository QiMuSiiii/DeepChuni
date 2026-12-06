# v153 Cloudflare 生产部署

构建与验证使用 `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate` 和 `node scripts/verify-release.mjs`。去重专项运行 `node tests/v153-leaderboard-dedupe.mjs`。

发布使用项目锁定的 Wrangler 及现有 `deploy/cloudflare/wrangler.jsonc`。

```powershell
.\deploy\cloudflare\tooling\node_modules\.bin\wrangler.cmd deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars
```

v153 已发布至 `ba179e0f-c881-48ff-aff5-3d80c9af533f`。生产回滚基线为 `f2cdfa0a-7ba6-48d6-b236-7d133f7bd739`。无需 D1 迁移，存量样本由 Worker 自行整理。核验 `/healthz`、`/api/build`、四个 `/api/leaderboard` 类型和 `/api/community`。[上线记录](../validation/v153/online-check.json)
