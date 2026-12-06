# DeepChuni v134 交接

2026-11-24。腾讯事件接收仍走 `/api/qq-bot/webhook`。群聊 @、好友私聊订阅与菜单配置见 [v133 交接](HANDOVER_v133.md)。

外发请求用 `redirect: 'manual'`，遇到 3xx 直接拒绝。生产版本及回退点见 [部署状态](DEPLOYMENT_STATUS.json)。数据库不需要迁移。当前站点管理员可以访问 `/api/qq-bot/connection`，查看取 QQ 临时访问凭证是否成功。真实回复通过 Worker 日志 `QQ bot reply sent` 或 `QQ bot reply failed` 核对。日志不记录密钥、令牌、消息正文和用户标识。

[更新日志](UPDATE_LOG_v134.md) · [部署记录](docs/deployment/CLOUDFLARE_v134.md)
