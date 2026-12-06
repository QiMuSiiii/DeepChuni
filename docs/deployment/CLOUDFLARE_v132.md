# v132 Cloudflare 部署

在已有 `deepchuni` Worker 上部署。继续使用原 D1 数据库 `deepchuni-v71`、R2 和 ChuniSupport Workflow。

1. 在 D1 查看当前恢复点。新增表脚本为 `deploy/cloudflare/migrations/0014_qqbot132.sql`，可重复执行。
2. 在 Cloudflare 机密设置中配置 `QQ_BOT_SECRET`，在 Worker 变量中配置 `QQ_BOT_APP_ID`。这两项与 QQ 登录的凭据独立。
3. 运行 `npm run build:cloudflare`、`node tests/qqbot132.mjs`，再使用 `npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name deepchuni --keep-vars` 发布。
4. QQ 后台的开发设置切换 Webhook，填入 `https://deepchuni.xyz/api/qq-bot/webhook`，订阅群聊艾特消息。QQ 会发送签名挑战。刷新后台确认机器人显示在线。
5. 群主或管理员在手机 QQ 扫「服务范围 → 群聊」卡片的专用二维码，把它加入目标群。在群内从成员列表选中大肥鹅执行艾特，再发送 `帮助`。随后测试一个资料查询或绑定命令。后台的通用二维码和好友二维码不作为入群确认。

生产版本 ID、回退版本以及检测结果见 [部署状态](../../DEPLOYMENT_STATUS.json)。若需要回退到 v131，可用 `96de9297-c828-42c1-a616-9191865cb200`，这个版本保留新 QQ 机密。回退期间 QQ 回调不可用。该次部署前 D1 恢复点是 `00000516-00000004-0000512c-2ccbb160873e684c5a97b3efe84825db`。常规应用回退保留新增表及其用户数据。

默认纯文本指引。确认 QQ 消息 URL 白名单已准许本站域名后，可设置 `QQ_BOT_LINKS=1`，启用站内分数列表与定数表快捷入口。

[QQ 回调文档](https://bot.q.qq.com/wiki/develop/api-v2/dev-prepare/interface-framework/event-emit.html) · [QQ 访问凭证](https://bot.q.qq.com/wiki/develop/api-v2/dev-prepare/access-token.html)
