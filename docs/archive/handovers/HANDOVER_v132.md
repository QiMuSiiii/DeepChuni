# DeepChuni v132 交接

2026-11-23。大肥鹅 AppID 为 `1905976861`，QQ 后台当前使用 Webhook，回调为 `https://deepchuni.xyz/api/qq-bot/webhook`。仅在控制台订阅 `GROUP_AT_MESSAGE_CREATE`。当前正式 Worker ID 见 [部署状态](DEPLOYMENT_STATUS.json)。密钥在 Cloudflare 的 `QQ_BOT_SECRET`。

- 主逻辑在 `src/qqbot132.js`，由 `scripts/compose.mjs` 拼接入服务端。回调先验签，再异步处理消息。对已接收消息做去重，只回复触发指令的消息。
- 绑定入口为 `/qq-bot`。群 ID 与成员 ID 共同生成绑定标识。同一 QQ 用户换群后需要分别授权，网页可撤销本账号的全部授权。任务不需要查询 QQ 号码。
- 统计使用现有 chunirec 与 ChuniSupport 数据。ChuniSupport 来源的互斥评级档位按级累加；chunirec 数据已是累计口径。
- 站内历史定数、OP 贡献谱面、选定成绩档案和谱面状态沿用现有域逻辑。成绩列表通过已有 PNG 导出工具生成。
- v132 数据库迁移只新增三张有索引的表。之前的账号、凭据、公开榜单、私有 R2 及 ChuniSupport 调度继续使用原资源。

[功能与验收](UPDATE_LOG_v132.md) · [部署和回退](docs/deployment/CLOUDFLARE_v132.md)
