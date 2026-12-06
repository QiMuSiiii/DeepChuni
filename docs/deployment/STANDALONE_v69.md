# v69 独立部署

Node >=22.13。在含 server.mjs 的目录配置 PORT、PUBLIC_ORIGIN、ADMIN_TOKEN，运行 `node server.mjs`。已有部署先备份数据库、对应 encryption.key 与运行文件，保留数据目录。

源码重建：`node scripts/build.mjs` → `node scripts/package-selfhost.mjs` → `node scripts/test.mjs` → `node scripts/verify-release.mjs`。浏览器验收：tests/interface69-browser.mjs、layout69-browser.mjs、motion69-browser.mjs；需 Playwright 1.62.1 与 Chrome。

本次无新增数据库迁移，继续沿用四份迁移；全新安装自动执行。升级 v66+ 的 WorkBuddy 增强部署使用 WORKBUDDY_UPDATE_v69.md，不用通用入口覆盖平台后台。Docker 未在本轮实际构建。

发布后核对 `/api/build` 是 v69；国服 XV／XVX 下並行天涯 MASTER 分别为 15.2／15.1，VERSE 的 NEW 20 为 LMNP＋VERSE；检查登录、同步和成绩编辑。完整包与线上同构建，哈希见验证记录。
