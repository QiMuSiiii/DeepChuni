# v147 自托管部署

在项目根目录运行 `npm run build:cloudflare` 和 `npm run package:selfhost`。使用生成的 `deploy/standalone` 发布目录，沿用原环境配置和 SQLite 文件。移动端筛选修复只涉及界面，部署无需数据库迁移。

启动后检查 `/api/build` 返回 `v147`，验证桌面内联筛选和手机端弹层。准备与启动步骤见 [自托管项目说明](../../deploy/standalone/README.md)。
