# DeepChuni v128 本地构建与独立部署

在项目根目录使用项目现有的 Node 环境运行以下命令。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/verify-release.mjs
node scripts/test.mjs
```

独立服务入口为 `deploy/standalone/server.mjs`。现有安装按其 README 更新应用与静态资源，保留原有数据目录、环境变量与 HTTPS 配置。此批更新仅涉及浏览器端呈现，沿用现有数据库结构和图片存储。

运行后通过 `/api/build` 核对版本 `v128`、脚本版本 `95dfde18ee65414b` 与样式版本 `928bb9da2e50779c`。在「统计数据」选择「每页条数 → 全部」，滑到底部或点击「显示更多谱面」可继续查看。用手机打开「分类 OP」，检查滚动时等级卡、评级牌和点灯进度条的显示。三个发行运行文件的哈希记录在 `docs/validation/v128/build-verification.json`。
