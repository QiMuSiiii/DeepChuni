# 用户自行更新 WorkBuddy：v70

本轮未操作 WorkBuddy。保留用户 DEPLOY-RUNBOOK 中的增强 admin.mjs、平台 server.mjs、原环境、数据库和配套 encryption.key。

先备份原 app.mjs 与数据库／密钥，再替换升级包内 app.mjs 和 build-info.json。无新迁移，已有四份迁移保持；不得用通用后台覆盖已有增强后台。

启动后检查 /api/build 为 v70，范围对照与恢复、单谱两位收益、随机高收益权重、换一批与分页、登录同步及后台。失败可恢复原 app.mjs 和构建说明，保留原账号数据。
