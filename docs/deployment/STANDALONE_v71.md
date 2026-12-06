# v71 独立部署

Node >=22.13。在含server.mjs目录配置 PORT、PUBLIC_ORIGIN、ADMIN_TOKEN，运行 node server.mjs。升级前备份数据库、配套encryption.key与运行文件，保留data目录。

源码：node scripts/build.mjs → node scripts/package-selfhost.mjs → node scripts/test.mjs → node scripts/verify-release.mjs。浏览器 tests/interface71-browser.mjs、advice71-browser.mjs、theory71-browser.mjs，需要Playwright1.62.1与Chrome。

无新迁移，沿用四份已有迁移，新装自动执行。WorkBuddy保留平台入口和增强后台，按WORKBUDDY_UPDATE_v71.md更新。Docker本轮未实际构建。

启动后 /api/build 应为v71；核对企鹅神雷电、低动态开关、OP范围解释与一键恢复、XV定数缺失0及唯一历史参考详情、登录同步和成绩编辑。原用户数据与密钥必须保留。
