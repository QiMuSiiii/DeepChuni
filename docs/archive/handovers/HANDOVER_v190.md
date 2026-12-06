# DeepChuni v190 交接记录

- **线上版本**：`v190`（2026-12-03）
- **生产 Worker**：`44662e09-6815-4fb4-9975-481371790244`（回滚：`v189` `187bc24c-1caa-40cf-ab06-82c59ef7155d`）
- **三端 SHA-256**：`8ea274582e2e6f22152d2faa1587bd4724ff3ae2fb9fbfa47f8c07eddbc4b6fe`
- **D1 迁移**：无

## 变更文件

- `src/mp-rooms189-server.js`：新增 `chartle_race` 看谱面猜歌（随机混抽 MAS/ULT + 1:1 真实 `sdvx.in` 切片 + 5 档线索）、新增 `POST /api/mp/rooms/:code/chat` 独立聊天与全阶段防剧透、`POST /api/mp/rooms/:code/guess` 猜错零污染/零写入、`POST /api/mp/rooms/:code/next` 支持 `action:'lobby'` 随时结束对局切玩法、完善 `/theme/...` 头像白名单校验与 `serverNow` 时间同步。
- `src/mp-rooms189.js` & `src/mp-rooms189.css`：5 玩法卡片、自定义房间名、公开/私密（默认公开）与 `?room=CODE` 专属邀请横幅、6 款萌宠/鲸鱼头像选择器与排行/聊天/领奖台展示、独立抢答区与独立聊天室、1:1 高清可滚实谱渲染器、房主「结束/切玩法」按钮，以及移动端（`≤ 820px`）`body.mp-in-room190` 极简高面积排版与聊天/排行双页签。
- `tests/v190-mp-upgrades.mjs`：新增完整 API + Playwright 桌面/360px 移动端回归套件。

## 隔离与运维注意

- 多人联机实验功能继续由 `MP_GAMES_PREVIEW_HOSTS189`（`src/domain.js`）严格限制在 `deepchuni.qimusi.workers.dev`、`127.0.0.1`、`localhost`；主站 `https://deepchuni.xyz` 100% 隐藏且 `/api/mp/*` 返回 `404`。
- 若用户后续希望国内手机免代理直连测试多人房，可在 `deploy/cloudflare/wrangler.jsonc` 新增自定义测试子域名（如 `beta.deepchuni.xyz`）并将其加入 `MP_GAMES_PREVIEW_HOSTS189`。
- 线上验证记录见 `docs/validation/v190/online-check.json`。
