# DeepChuni v136 交接

2026-11-24。Cloudflare Worker 每小时收到 `0 * * * *` 定时事件，调用 `refreshScheduledLeaderboards136`。OP、Rating、角色等级每次预生成，默认单曲只在北京时间 04:00 的事件预生成。其他单曲继续按需生成。异常延迟跨过单曲周期的定时事件不会重刷当前单曲。

主榜按 `lb:v8:hour:<北京时间整点>:<榜单或玩家数据>` 存储，单曲保留 v135 的每日缓存键。主榜通过索引范围清理旧整点缓存，单曲日榜换周期时清理旧日期。无需迁移 D1。

[更新日志](UPDATE_LOG_v136.md) · [部署](docs/deployment/CLOUDFLARE_v136.md) · [线上验证](docs/validation/v136/online-check.json)
