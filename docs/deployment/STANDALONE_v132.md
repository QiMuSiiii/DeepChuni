# v132 独立部署

运行 `npm run build:cloudflare` 与 `npm run package:selfhost` 准备 `deploy/standalone`，部署目录中启动 `node server.mjs`。Node 需要支持内置 SQLite。首次启动按 Drizzle journal 应用新增表。

现有部署按需配置 `QQ_BOT_APP_ID`、`QQ_BOT_SECRET` 及对外 HTTPS 的 `PUBLIC_ORIGIN`。将 QQ 官方后台的 Webhook 指向自己的 HTTPS 域名下 `/api/qq-bot/webhook`，仅订阅所需事件。正式大肥鹅当前接 Cloudflare，修改官方回调会切换接收方。

示例环境文件不含凭据。未配置机器人凭据时，主站其他功能照常使用。
