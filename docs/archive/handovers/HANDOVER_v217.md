# DeepChuni v217 交接记录

2026-12-04。正式站和预览域均运行 v217。生产 Worker `4afa7fec-947c-4d0f-9886-d97de9d817f3` 承接 100% 流量，回滚至最近的 v216 修订 `0952251b-5eec-4e50-b0e8-88d2a7942223`。三端 SHA-256 `3ee0a2628c5fed945ead3b1653e153e4876000938d1b21234c5afa4d70a9b078`。

- `src/constant-history143.js`、`src/constant-history143.css`。在三个视图共用的区域下显示原档案链接，新标签页打开。档案加载失败或没有历史记录时，保留原有提示。
- `src/field-visibility.css`、`scripts/compose.mjs`、`src/page.html`、`src/encyclopedia158.js`。为搜索、数字筛选和下拉框提供不透明底色、清晰边界、可读的占位提示及聚焦状态。乐曲成绩和计算器主搜索新增放大镜。
- `docs/validation/v217/`。保留 [构建核验](docs/validation/v217/build-verification.json)、[浏览器检查](docs/validation/v217/ui-check.json)、[线上核验](docs/validation/v217/online-check.json) 和 [服务端比对](docs/validation/v217/production-baseline.json)。定数变迁与历史资料回归通过。旧版 `version48.mjs` 测试环境缺少 `window`，在进入断言前退出。

## 独立构建与发布

```powershell
npm run build:cloudflare
npm run package:selfhost
node scripts/verify-release.mjs
node deploy/cloudflare/tooling/node_modules/wrangler/bin/wrangler.js deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

本版无 D1 迁移。重新发布前先确认 Cloudflare 当前版本，正式站和预览域均通过 `/api/build` 确认版本、CSS 与定数变迁分包的摘要。
