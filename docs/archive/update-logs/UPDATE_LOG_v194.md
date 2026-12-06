# DeepChuni v194 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v193 → **v194**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `82371c45-754d-4868-937e-bd820c4d7efe`（回滚基线 v193 `fe651311-ba78-4cd1-a527-8983f963df3d`）
- **三端一致 SHA-256**：`36aa999486664ee29ba7b283b9f7e37970edac256838867d6f5fb6c847aef98f`
- **数据库迁移**：无 D1 迁移

## 更新内容

1. **看谱面猜歌（单人 + 多人联机）新增上下滑动引导与滚动进度指示**（`src/games-chartle151.js`、`src/arcade-hud151.css`、`src/mp-rooms189.js`、`src/mp-rooms189.css`）：
   - 为单人 DeepChartle 与多人联机 `chartle_race` 统一封装 `attachChartleScrollGuide194`：谱面垂直溢出时自动滚至底部起手位置，并在顶部/底部边缘展示浮动方向提示胶囊（如 `↑ 向上滑看后续小节` / `↓ 向下滑看起手`）、边缘柔和渐隐阴影与右侧竖向滚动进度轨（采用现代 CSS `scroll-timeline` + `scroll-state()` + JS 降级，遵循 `prefers-reduced-motion` 并适配经典 11 套主题与简洁版暗色模式）；
   - 谱面下方新增固定引导条，实时显示当前小节阅读百分比及一键 `↑ 顶部` / `↓ 起手` 快速跳转按钮；切换镜像或缩放倍数时保留当前阅读位置。
2. **多人联机房间支持房主自定义节奏与轮次（开局前与对局中随时可调）**（`src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`）：
   - 建房与大厅设置新增节奏快捷预设（`⚡ 极速` 6s / `🎯 标准` 12s / `🐢 慢享` 20s）及自定义参数：轮次 `rounds`（1–20）、线索间隔 `clueSec`（4–30s）、首杀冲刺 `sprintSec`（5–30s）、揭晓停留 `revealSec`（3–15s）与单轮上限 `turnSec`（15–180s）；
   - 对局中房主可通过顶栏 `⏱ 节奏/轮次` 弹窗（`#mp189PaceDialog194`）实时调整总轮次（不可小于当前轮号）与节奏速度，服务端即时钳制倒计时并向房间系统消息播报；同时支持点击 `⚡ 下条线索` / `⚡ 给提示`（`POST /api/mp/rooms/:code/next` `action: 'advance_clue'`）手动提前推进线索或谱面扩段；
   - 优化移动端房间顶栏 5 按钮操作条为弹性折行排版，避免窄屏按钮文字截断。
3. **管理后台（`/admin`）新增实时联机房间监控**（`deploy/cloudflare/admin-console.mjs`、`src/admin73.html`、`src/admin73.js`、`src/admin73.css`）：
   - 零 D1 迁移读取 `qq_bot_contexts149` 房间主键范围，新增 `GET /api/admin/console/mp-rooms` 并在概览接口返回实时房间统计（严格脱敏，不下发玩家 token 或未揭晓答案）；
   - 后台导航栏新增「实时房间」栏目及在线房数角标；概览页新增「实时联机房间」KPI 卡片与活跃房间预览条；专页提供总数 / 公开房 / 私密房 / 房内总人数（在线数）4 格汇总、公开/私密与对局状态筛选、搜索、成员在线状态与得分胶囊、原生 `<progress>` 对局进度条（严格合规 `style-src 'self'` CSP）以及切后台自动暂停的 10 秒轮询刷新。
4. **QQ 机器人与全部猜歌将「曲风」统一更名为「乐曲种类」**（`src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`、`src/arcade-core151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/mp-rooms189-server.js`、`src/share-export.js`）：
   - 全量将 QQ 机器人提示/帮助一图流/OP 统计/猜歌线索、网页端全部单人猜歌（DeepChartle / Wordle / 曲绘猜歌 / 开字母 / 线索猜歌）及多人联机猜歌线索中的「曲风」更名为「乐曲种类」，消除词义误解；
   - 解析器向后兼容旧指令 `op 曲风`（自动归一化至 `乐曲种类`），同步将 R2 帮助一图流缓存前缀升级至 `qqbot-help/v194/`。

## 验证结果

- 新增专项端到端与浏览器测试 `node tests/v194-chartle-guide-pace-admin-rooms-genre.mjs`（涵盖桌面 `1440×900` 与移动 `390×844` 10 张全视觉验收截图，包含经典/简洁暗色与后台实时房间面板）：全部通过
- 8 套全量相关回归套件（`qqbot132`、`admin73`、`admin87-browser`、`v189`、`v190`、`v192`、`v151`、`v164`）：全部通过
- `node scripts/verify-release.mjs` 与 `npm run dx:online`：`[OK]`
- 线上双域名与 `/admin`、`/api/mp/rooms` 实时核验记录见 `docs/validation/v194/online-check.json`。
