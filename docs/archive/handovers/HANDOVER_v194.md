# DeepChuni v194 交接记录

- **线上版本**：`v194`（2026-12-03）
- **生产 Worker**：`82371c45-754d-4868-937e-bd820c4d7efe`（回滚：`v193` `fe651311-ba78-4cd1-a527-8983f963df3d`）
- **三端 SHA-256**：`36aa999486664ee29ba7b283b9f7e37970edac256838867d6f5fb6c847aef98f`
- **D1 迁移**：无（复用 `qq_bot_contexts149` 主键范围 `mproom189:`..`mproom189;`）

## 变更文件

- **看谱面猜歌上下滑动引导**：
  - `src/games-chartle151.js`：实现并暴露通用 `attachChartleScrollGuide194`，自动滚至起手位置、更新上下边缘浮动提示与阅读百分比、`↑ 顶部` / `↓ 起手` 快捷跳转及镜像/缩放滚动位置保持。
  - `src/arcade-hud151.css`：新增 `.chartle-scroll-frame194`、`.chartle-scroller194`、`@container scroll-state` 边缘阴影、CSS `scroll-timeline` 竖向进度轨、现代 `scrollbar-color` / `scrollbar-width` 与暗色适配样式。
  - `src/mp-rooms189.js`、`src/mp-rooms189.css`：为多人联机 `chartle_race` 接入相同滑动引导与移动端 5 按钮弹性折行顶栏。
- **联机房间自定义节奏与轮次**：
  - `src/mp-rooms189-server.js`：新增 `clueSec`（4–30s）、`sprintSec`（5–30s）、`revealSec`（3–15s）与 `rounds`（1–20）/ `turnSec`（15–180s）严格校验，支持对局中热更新 `POST /api/mp/rooms/:code/config` 并即时钳制计时器、广播系统日志，以及 `POST /api/mp/rooms/:code/next` `action: 'advance_clue'` 手动提前揭露下一线索。
  - `src/mp-rooms189.js`、`src/mp-rooms189.css`：新增极速/标准/慢享三档快捷预设、建房/大厅自定义输入、对局中 `⏱ 节奏/轮次` 弹窗（`#mp189PaceDialog194`）及 `⚡ 下条线索` / `⚡ 给提示` 按钮。
- **管理后台实时房间监控**：
  - `deploy/cloudflare/admin-console.mjs`：新增 `summarizeAdminMpRooms194(env)`、扩展 `GET /api/admin/console/overview` 并新增 `GET /api/admin/console/mp-rooms`（全脱敏）。
  - `src/admin73.html`、`src/admin73.js`、`src/admin73.css`：新增「实时房间」栏目与角标、概览 KPI 与活跃房间预览、专页 4 格统计、筛选搜索、成员列表、CSP 合规 `<progress>` 进度条与 10 秒可视化感知轮询。
- **「曲风」统一更名为「乐曲种类」**：
  - `src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`（帮助图前缀 `qqbot-help/v194/`，保留 `op 曲风` 指令兼容别名）、`src/arcade-core151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/mp-rooms189-server.js`、`src/share-export.js`。
- **测试与核验**：
  - 新增 `tests/v194-chartle-guide-pace-admin-rooms-genre.mjs`，更新 `tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs` 断言；线上核验见 `docs/validation/v194/online-check.json`。
