# v148 独立部署

按 [独立运行包说明](../../deploy/standalone/README.md) 使用 Node.js 22.13 或更新版本运行 `server.mjs`。构建时使用 `npm run build:cloudflare` 和 `npm run package:selfhost`。升级时保留原有 `data/`、机密和授权配置。

核对 `/api/build` 返回 v148，再到「乐曲成绩」和「分类 OP」打开手机筛选栏，检查面板能滚到末尾，面板上下边界的手势不会滚动背景。关闭筛选后可继续滚动页面。
