# DeepChuni v135 交接

2026-11-24。榜单统计周期由 `leaderboardDayInfo108` 计算，从北京时间 04:00 开始。Cloudflare 的 UTC 定时表达式为 `0 20 * * *`。Worker 定时事件调用 `refreshDailyLeaderboards135`，复用现有排行榜逻辑与 D1 快照表。

缓存由 `lb:v7` 切到 `lb:v8`，旧快照无法进入新榜。每天生成 OP、Rating、角色等级和默认单曲榜，其他单曲按需生成。清理只删除比所生成周期更早的快照，避免跨日请求删除当前榜。

移动端页脚规则在 `src/interface85.css`。部署与校验见 [更新日志](UPDATE_LOG_v135.md) 和 [Cloudflare 部署](docs/deployment/CLOUDFLARE_v135.md)。
