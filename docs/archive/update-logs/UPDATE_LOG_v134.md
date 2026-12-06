# v134 · 恢复大肥鹅的回复发送

2026-11-24。QQ 事件订阅修复后，生产服务器能收到真实群指令，旧版回调在外发 QQ 回复前失败。Cloudflare Workers 不实现标准 Fetch 的 `redirect: 'error'`，构造请求即抛出 `TypeError`。v134 使用 `manual` 并显式拒绝 3xx，防止凭证随意转发。[Cloudflare Request 文档](https://developers.cloudflare.com/workers/runtime-apis/request/)

取凭证与回复分别记录处理阶段和错误类型。仅在网络故障或上游暂时不可用时以腾讯官方备用地址重试，复用原消息 ID 和回复序号。普通 QQ 业务错误保留原错误码，过期的访问凭证可以刷新一次。新增管理员连接检查，返回状态，无密钥或访问凭证。

机器人专项测试覆盖回调验签、备用地址、回复去重、按钮命令、账户隔离和管理员权限。使用本机 workerd 复现旧模式在发出请求前抛错，修复后的请求取得腾讯 API 响应。发行验证通过，部署保持原 D1、R2、快捷菜单和 QQ 订阅。生产日志确认腾讯接受了真实群里的定数表和鸟加率两条回复。[线上验收](docs/validation/v134/online-check.json) · [运行环境复现](docs/validation/v134/workerd-redirect.json)
