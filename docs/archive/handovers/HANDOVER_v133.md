# DeepChuni v133 交接

继续使用 v132 的 Cloudflare Worker、D1 与 QQ AppID。没有新增数据库迁移。正式版本号见 [部署状态](DEPLOYMENT_STATUS.json)。

QQ 后台的「高级设置 → 菜单与指令」按场景配置。私聊显示 5 个自定义菜单，群聊与私聊的指令面板各 10 条。带固定参数的项目在 `src/qqbot132.js` 中的 `QQ133_MENU_PRESETS` 复用原有查询逻辑。

「开发设置 → 事件订阅与回调」中，**接入方式与接收事件配置分开保存**。保存 Webhook 地址后，在「接收事件配置」勾选并单独保存群聊艾特和私聊消息。重新载入后确认两项勾选仍在。只看账号头部的「在线」无法判断事件是否订阅。

[配置、发布及验收](docs/deployment/CLOUDFLARE_v133.md) · [指令一览](UPDATE_LOG_v133.md)
