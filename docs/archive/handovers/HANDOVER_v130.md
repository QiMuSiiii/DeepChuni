# DeepChuni v130 交接

2026-11-23。以线上 v129 为基线。当前发布编号、验收状态和回退版本见 [部署状态](DEPLOYMENT_STATUS.json) 与 [更新日志](UPDATE_LOG_v130.md)。

- `src/refactor.js` 读取底板选择框的当前值，让自动段位向服务器发送显式清除值。同步保留手动低阶底板。`src/community.js` 通过站内通用谱面详情打开可匹配的外部条目。
- `src/server.js` 的角色等级榜沿用默认源与排名隐私逻辑。已有数据从档案读取，后续同步直接写入摘要。榜单缓存升级到 `lb:v6`，访客接口仅返回角色榜所需字段。
- `src/chunisupport-refresh130.js` 按官方 API 额度分批刷新。Cloudflare 工作流配置在 `deploy/cloudflare/workflow-entry.mjs` 和 `deploy/cloudflare/wrangler.jsonc`。最新聚合快照位于私有 R2 的 `statistics/chunisupport/latest.json.gz`。独立版继续使用内置数据。见 [部署与刷新说明](docs/deployment/CLOUDFLARE_v130.md) 和 [验证记录](docs/validation/v130/)。
