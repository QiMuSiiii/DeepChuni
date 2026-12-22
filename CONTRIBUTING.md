# Contributing to DeepChuni

感谢你愿意参与 **DeepChuni | 深度查分** 的共建！无论你想改进前端视觉与主题、补充曲库/定数数据、扩展 QQ 机器人指令，还是基于公开 API 开发移动端 App，这份指南都能帮助你以最低摩擦快速上手并顺利合入 PR。

---

## 1. 快速开始

有主仓写入权限的协作者请先看[测试站与正式发布手册](docs/DEV_SITE.md)。推送到 `dev` 自动更新测试站，合入 `main` 的业务改动会自动上线。

### 环境要求
- **Node.js ≥ 22**（使用内置 `node:sqlite` 与 ESM，无需额外编译原生 SQLite 插件）
- （可选）Python 3.10+（仅在运行曲绘/头像镜像或历史定数核对脚本时需要）

### 本地开发流程
```bash
# 1. Fork 本仓库并克隆到本地
git clone https://github.com/<your-username>/DeepChuni.git
cd DeepChuni

# 2. 安装依赖
npm install

# 3. 启动热更新本地开发服务器（零密钥，自动创建本地 SQLite 与模拟 R2）
npm run dx:dev
```

打开：
- `http://127.0.0.1:5173/` —— 完整 Web 应用
- `http://127.0.0.1:5173/__dx` —— 内置调试室（一键创建虹底测试账号、多视口预览、三主题对比、QQ 机器人本地验签测试）

---

## 2. 必须遵守的工程铁律

以下规则由 CI 与本地体检脚本自动兜底，提交 PR 前请务必确认：

### 2.1 严格内容安全策略（CSP）
- 生产环境强制启用 `script-src 'self'`。
- **严禁**在任何 HTML 模板（如 `src/page.html`、`/qq-bot`、`/u/{handle}`、`/admin`）或服务端渲染字符串中写入内联 `<script>...</script>` 或内联事件属性（`onclick=`、`onerror=`、`onload=` 等）。
- 所有前端脚本必须通过外部文件或 `scripts/compose.mjs` 注册的 `/app.js`、`/theme-boot.js`、`/chunks/*.js` 加载。

### 2.2 严禁提交密钥与编译产物
- **不要提交**：`.env`、`.dev.vars`、`deploy/cloudflare/wrangler.prod.jsonc`、任何 API Token / R2 密钥 / OAuth Secret / SQLite 数据库文件。
- **不要提交生成物**：`worker/`、`dist/`、`deploy/cloudflare/app.mjs`、`deploy/cloudflare/public/`、`deploy/standalone/app.mjs`、`deploy/standalone/public/`。CI 会在流水线中执行完整构建并校验三端一致性。
- 若需在 `deploy/cloudflare/wrangler.jsonc` 中增加新绑定（如新的 D1/R2/DO/Cron），**请保持其为合法 Strict JSON（不要加 `//` 注释）且只使用占位符 ID**（不要写入个人 Account ID 或 Database ID）。

### 2.3 CHUNITHM 算分与数据口径
- **Rating 分段线性插值**严格遵循官方规则（`975,000` Base、`1,000,000` +1.00、`1,005,000` +1.50、`1,007,500` SSS +2.00、`1,009,000` SSS+ +2.15 封顶；`PARADISE LOST` 及更早版本按对应世代口径）。
- **主页个人 OP 与分类 OP** 必须使用整数或高精度定点运算避免浮点舍入误差；普通谱面（`0–4`）严格排除 `WORLD'S END`、锁定及未上线谱面。
- **不混用版本定数与曲库**：未知历史定数不可用其他版本强行冒充；演示档案严禁写入真实站内统计样本。
- **排行榜与群体样本去重**：多账号绑定同一落雪好友码或水鱼账号时，仅按最近一次同步的有效源计入一份样本。

### 2.4 数据库迁移规范（若修改表结构）
- 只允许**增量无损迁移**，严禁破坏既有用户数据、成绩源或 QQ 绑定关系。
- 只在 `drizzle/` 手写一份迁移：新增 `drizzle/00XX_*.sql`（**4 位连续编号 + 纯 LF（`\n`）换行**，语句之间用 `--> statement-breakpoint` 分隔），并更新 `drizzle/meta/_journal.json`（`idx` 连续、`when` 严格单调递增）。
- `deploy/standalone/drizzle/` 由 `npm run package:selfhost` 复制，`deploy/cloudflare/migrations/`（生产 D1，已忽略）由 `npm run build:cloudflare` 生成：`drizzle/d1-applied/` 是生产 D1 已执行的原文件，之后的 drizzle 迁移顺延 D1 编号并去掉分隔行（`scripts/d1-migrations.mjs`）。
- D1 按文件名记录已执行的迁移：已执行的文件（含 `drizzle/d1-applied/` 与已上线的 drizzle 文件）不得改名或修改。生产 D1 执行迁移须经所有者批准。

### 2.5 视觉与多端响应式验收
- 官方分层视觉素材（背景、角色立绘、称号框、难度徽章、Rank/AJ/FC 印章）必须保持原始长宽比，避免无意义的 AI 渐变/发光噪点或冗长营销文案。
- 修改界面时请至少验证：
  - [UI 设计规范](docs/UI_DESIGN_SYSTEM.md)第 6 节的 6 个必测视口与通过标准，游客态与已登录态各看一遍
  - 经典官方主题（至少抽查亮色 `X-VERSE-X` / `MATE` + 暗色 `PARADISE LOST`）与「简洁版界面」浅色/暗色模式

---

## 3. 分工方向与推荐切入文件

| 协作方向 | 重点文件 | 说明 |
| :--- | :--- | :--- |
| **前端 UI / 主题样式** | `src/page.html`, `src/theme-*.css`, `src/clean-ui174.*`, `src/polish164.css` | 新增 CSS 需同步在 `scripts/compose.mjs` 注册（首屏或 `splitCssMap198` 懒加载） |
| **算分 / 拟合定数 / 曲库** | `src/domain.js`, `src/score-domain.js`, `src/fitted-model221.js`, `src/catalog-24000.json`, `src/history-snapshots.json` | 改动后务必跑对应算法单元测试 |
| **导出长图与名片工坊** | `src/share-export.js`, `src/level-export99.js`, `src/qqbot-render150.js`, `src/profile-card-maker.js` | 注意 iOS Canvas `≤ 15M` 像素封顶与字体回退 |
| **QQ 机器人 / 合作方网关** | `src/qqbot132.js`, `src/qqbot149.js`, `src/partner-api.js` | 合作方对接详见 [docs/PARTNER_NAPCAT_API.md](docs/PARTNER_NAPCAT_API.md) |
| **小游戏 / 联机房** | `src/games-*.js`, `src/mp-rooms189*.js`, `deploy/cloudflare/workflow-entry.mjs` | DO WebSocket 房间需兼容 HTTP 426 降级 |
| **后端路由 / API** | `src/server.js`, `src/community-server109.js`, `src/lxns79-server.js` | 新增公开接口请同步补充 [docs/API_REFERENCE.md](docs/API_REFERENCE.md) |

---

## 4. 提交 PR 前自检清单

```bash
# 1. 完整构建三端产物
npm run build
npm run package:selfhost

# 2. 校验三端 SHA-256、/api/build、SQL 迁移（纯 LF）与 .env.example 契约
node scripts/verify-release.mjs

# 3. 运行工作区体检（含内存试编译与切片锚点校验）
npm run dx:doctor

# 4. 运行受影响模块的测试（按关键词筛选；完整回归由 CI 运行）
node scripts/dx-test.mjs <关键词>

# 5. 结构债务门禁（与 CI 的 debt-ratchet 相同，规则见 docs/ENGINEERING.md 第 5 节）
node scripts/debt-check.mjs
```

### 分支与提交约定
- 建议分支命名：`feat/<topic>`、`fix/<topic>`、`data/<topic>`、`docs/<topic>`
- 提交信息建议使用 Conventional Commits：`feat:`、`fix:`、`perf:`、`data:`、`docs:`、`chore:`
- 每个 PR 尽量聚焦单一主题；涉及视觉改动请在 PR 描述中附上桌面端与移动端前后对比截图。
- 改变线上站点的 PR 运行 `npm run version:bump -- "<标题>"`，发布说明只写在 `CHANGELOG.md` 该版本的条目里；只动文档、测试、CI 或开发工具的 PR 不升版本号。细则见 `AGENTS.md`「版本与发布记录」。
- 不要强制推送。同步 `main` 时，未推送的分支可以 rebase，已推送的用 merge。
