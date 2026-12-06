# v68 独立部署

Node >=22.13。进入含 server.mjs 的目录，配置 PORT、PUBLIC_ORIGIN、ADMIN_TOKEN 后运行 node server.mjs。首次自动创建 data 与密钥；升级须保留 data/chuni.sqlite 和配套 encryption.key。第四份迁移只补齐 feedbacks 表。

源码重建：node scripts/build.mjs；node scripts/package-selfhost.mjs；node scripts/test.mjs；node scripts/verify-release.mjs。浏览器测试需 package.json 固定的 Playwright 和 Chrome。

Docker 配置随包提供，但本次只实际运行 Node 服务。WorkBuddy 保留其增强后台和入口，见 WORKBUDDY_UPDATE_v68.md。
