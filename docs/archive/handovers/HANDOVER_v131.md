# DeepChuni v131 交接

2026-11-23。当前 Worker 版本为 `5f6a239f-550e-47a7-a858-9ae1d5c8c300`，两个正式域名已验证。回退版本为 v130 的 `12ae4419-b2f6-499f-935b-c8f71adb7ab1`。

`src/server.js` 将装备角色头像加入角色等级快照，排行榜缓存使用 `lb:v7`。`src/features107.js` 使用其他排行榜的显示昵称和榜单卡片布局，装备角色头像从默认数据源角色 ID 匹配。匿名与退出排名的行为由现有隐私设置控制。当前前 100 名均有角色头像资源。

ChuniSupport 的工作流、私有 R2 快照和调度方式见 [v130 交接](HANDOVER_v130.md) 与 [云端部署说明](docs/deployment/CLOUDFLARE_v130.md)。本批无数据库迁移。版本细节见 [更新日志](UPDATE_LOG_v131.md)。
