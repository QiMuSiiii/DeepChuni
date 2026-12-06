# v70 独立部署

Node >=22.13。在含 server.mjs 的目录配置 PORT、PUBLIC_ORIGIN、ADMIN_TOKEN，运行 node server.mjs。升级前备份数据库、配套 encryption.key 和运行文件，保留 data 目录。

源码重建：node scripts/build.mjs → node scripts/package-selfhost.mjs → node scripts/test.mjs → node scripts/verify-release.mjs。浏览器：tests/interface70-browser.mjs 与 tests/advice70-browser.mjs，需要 Playwright 1.62.1 和 Chrome。

本次无新迁移，沿用四份已有迁移，新装自动执行。WorkBuddy 使用 WORKBUDDY_UPDATE_v70.md，保留平台增强后台。Docker 未实际构建。

启动后 /api/build 应为 v70。检查 OP 范围对照、恢复主页数值、Rating 两位收益和重抽／分页、登录同步与成绩编辑。运行哈希见验证记录。
