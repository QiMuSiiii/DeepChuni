# DeepChuni v197 更新日志（四阶段演进 · 第一阶段 P0 全面落地）

- **版本号**：`v197`（基线 `v196`）
- **发布日期**：2026-12-03
- **数据库迁移**：无（零 D1 迁移，100% 保留全部账号、成绩源、样本与 QQ 绑定）
- **生产部署**：Cloudflare Worker `deepchuni` · Version ID `d71ba045-ad64-4e93-b1a1-da91f0efeb1d`
- **三端一致 SHA-256**：`0957f4755a51d4e672d5cb43c59cc26b154391009849a560ac316a8bbffe381b`

## 变更总览

1. **QQ 机器人「大肥鹅」闲聊日志刹车与群主/管理员设置（P0-1）**
   - 完整保留 `v196` 既有无前缀触发词（`b50`、`help`、`定数`、`猜歌` 等）不变。
   - 默认关闭 `GROUP_MESSAGE_CREATE` 普通闲聊忽略日志（仅 `QQ_BOT_DEBUG_LOG=1` 或异常缺字段时输出），防止高活群撑爆 Cloudflare Workers Logs。
   - 新增「群设置」指令（`群设置` / `群设置 猜歌 关/开` / `群设置 长图私聊 开/关`），零 D1 迁移存储于 `qq_bot_contexts149`（key `qqgroupcfg197:<group_openid>` + 60 秒内存缓存）；开启长图私聊防刷屏后，`b50` / 定数表 / 分数列表 / 分类 OP 等长图优先私聊送达并在群内回短提示，非好友或私聊被拒时自动回退群内发图不丢图。
2. **移动端 iOS Canvas 15M 像素封顶、离屏显存释放与微信/QQ 稳定长按保存（P0-2）**
   - 新增 `fitCanvasPixels197` 将导出长图总像素严格控制在 `≤ 14,800,000 px`（安全低于 iOS Safari ~16.7M 崩溃红线）并限制单边 `≤ 15,600 px`。
   - 新增 `releaseCanvasVram197` 在导图解码完成、关闭弹窗及合成临时遮罩后显式清零 `canvas.width = canvas.height = 0`，及时回收离屏显存。
   - 新增 `canvasToInAppDataUrl197`：微信/QQ 内置浏览器下长按保存改用 JPEG DataURL（0.92 品质），规避 `blob:` URL 在内置浏览器长按失效问题并兼容 `blob:` 回收。
3. **动态 Open Graph 分享卡片与静态资源 PWA（P0-3）**
   - `GET /` 新增 `manifest`、`og:*`、`twitter:card` 元信息；当访问 `/?room=CODE` 时，公开房动态注入房间名、玩法、人数与轮次，私密房严格脱敏仅展示通用联机邀请（零信息泄露）。
   - 新增 `GET /manifest.webmanifest` 与 `GET /sw.js`（严格白名单缓存 `/_jackets/*`、`/theme/*`、`/asset/*` 及带 `?v=` 版本戳的静态脚本/样式，绝不拦截 HTML 导航、`/api/*`、`/admin*`、`/qq-bot*` 或 `/auth/*`）。
4. **合规与预览隔离加固（P0-5）**
   - `deepchuni.qimusi.workers.dev` 的 `2026-12-10` 国服未上线曲库提前预览锁定为仅站点管理员可见（核验 `x-admin-token` / `chuni_admin` 或管理员会话），且预览域名上 `/api/catalog`、`/api/catalog/query`、`/api/chart/constant-history` 强制 `Cache-Control: private, no-store` 并绕过边缘缓存，杜绝匿名访问泄露。
   - 页脚与全部前端/QQ 导出长图统一补充「非官方玩家工具 · CHUNITHM 名称、曲绘及角色等素材版权归 © SEGA 所有」声明。
   - 「外观设置」新增「无官图录屏模式（版权安全）」开关（同步 cookie + `localStorage` + 首帧防闪烁脚本），一键隐藏官方主题背景、曲绘、角色立绘与头像缩略图，便于主播/UP 主合规录屏。
5. **Daily DeepChallenge 每日全球同题三联（P0-4）**
   - 在「小游戏」顶部上线每日全球同题三联条（**今日 Wordle / 今日看谱猜歌 / 今日曲绘**），按北京时间（`Asia/Shanghai` UTC+8）零点全球同步刷新，提供期号 `#NNN`、实时倒计时、连续打卡天数与近 7 日迷你打卡日历。
   - 统一保存每日成绩与零剧透 Emoji 战绩矩阵，并在完成每日挑战与顶部三联条提供「一键复制无剧透战绩 / 今日三联战报」按钮（含外部 `role="status"` 悬浮反馈胶囊与不禁用按钮交互）。
6. **新用户 15 秒上手引导卡、3 步国服传分速成指引与免注册只读 B50 预览（P0-6）**
   - 新增 `POST /api/public/preview-b50`（按 IP 限流 + 60 秒内存缓存，支持水鱼公开用户名与落雪好友码只读拉取），**零 D1 写入**，绝不污染用户表、排行榜与站内样本。
   - 未登录访问个人主页展示可收起的「15 秒极速体验」引导卡：支持免注册直接预览 B50（附顶栏只读提示与一键跳转 B50 / 登录保存）、一键前往登录授权，以及原生 `<dialog closedby="any">` 呈现的「3 步国服传分速成指引」。

## 验证结果

- `node scripts/build.mjs` / `prepare-cloudflare.mjs` / `package-selfhost.mjs` / `verify-release.mjs`：通过（三端 SHA-256 一致，1996 曲绘资产齐备，0 私有文件泄露）。
- `tests/qqbot132.mjs`：通过（覆盖闲聊日志刹车、`群设置 猜歌 关/开`、`长图私聊 开/关` 与私聊失败自动回退群发）。
- `tests/v182-preview-drag-constrange-rates.mjs`：通过（核验匿名 `workers.dev` 不泄露 12.10 未上线曲目，管理员凭鉴权正常预览）。
- `tests/v197-p0-polish-daily-onboarding.mjs`：通过（核验 PWA、动态 OG 公开/私密脱敏、免注册预览零 D1 写入、Canvas ≤15M 像素与 VRAM 清理、Daily DeepChallenge、无剧透复制按钮与 3 步传分指引弹窗，并完成桌面 `1440×900` 与移动 `390×844` 8 张实机截图验收）。
- 线上实网验活：`docs/validation/v197/online-check.json` 全部 `200 OK` 通过。
