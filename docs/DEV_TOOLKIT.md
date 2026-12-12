# DeepChuni 开发、调试与子 Agent 工具箱 (`DEV_TOOLKIT.md`)

本文档汇总专为 **DeepChuni | 深度查分** 工程架构定制的本地开发、热更新预览、算分/曲库核验、QQ 机器人签名模拟、并行测试、三主题视觉巡检及 OpenCode 子 Agent 体系。

> **零副作用原则**：所有 `dx:*` 工具默认在内存或 `.work/dx-runtime/`、`.openai/dx-preview.sqlite` 中隔离运行，**绝不会覆盖** `worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 或正式发版报告，直到你显式执行 `npm run build` / `npm run build:cloudflare`。

---

## 一、 命令行快捷脚本（`npm run dx:*`）

### 1. 工作区与线上健康诊断：`npm run dx:doctor`
```powershell
# 本地全维度体检 + 内存试编译（耗时 ~0.6s，零磁盘写入）
npm run dx:doctor

# 同时只读比对线上双域名（deepchuni.xyz 与 deepchuni.qimusi.workers.dev）
npm run dx:online
```
自动检查：
- `VERSION.json` 与 `package.json`（不一致报错）、`build-info.json`、`CHANGELOG.md` 首条与 `AGENTS.md` 交接版本（不一致告警）版本对齐（部署记录见 `docs/DEPLOYMENT_RECORDS.md`）；
- 三端运行时（`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs`）SHA-256 一致性；
- 扫描 `src/` 与 `scripts/` 中晚于 `worker/index.js` 修改的未编译文件及尚未接入 `compose.mjs` 的模块；
- 校验 `src/app.js`、`src/server.js`、`src/admin.mjs` 的关键字符串切片锚点与语法；
- 校验迁移目录（`drizzle/`、`drizzle/d1-applied/`、`deploy/standalone/drizzle/`、生成的 `deploy/cloudflare/migrations/`）的连续编号、`_journal.json` 单调递增与纯 LF 换行；
  - 只有 `drizzle/` 手写。生产 D1 按文件名记录已执行的迁移（`d1_migrations`），历史上 D1 版本与 drizzle 版本内容有差异，因此原样冻结在 `drizzle/d1-applied/`；`npm run build:cloudflare` 把它们和之后的 drizzle 迁移一起生成到 `deploy/cloudflare/migrations/`（见 `scripts/d1-migrations.mjs`），`deploy/standalone/drizzle/` 由 `package:selfhost` 复制。已执行的文件不能改名或修改。
- 校验 `1,984` 张本地 WebP 曲绘与 `.env.example` 环境变量契约。

---

### 2. 全功能热更新开发工作台：`npm run dx:dev`
```powershell
# 默认实时编译并监听 src/* 热更新（不修改 worker/index.js）
npm run dx:dev

# 若想直接预览当前预编译好的 worker/index.js 基线产物：
npm run dx:dev:prebuilt
```
相比原始极简版 `scripts/dev.mjs`，`dx-dev.mjs` 完整补齐：
- **自动监听 `src/` 热重载**：保存任意 CSS/JS/HTML 后约 180ms 自动重编至 `.work/dx-runtime/`；
- **完整挂载管理后台 `/admin`**：自动同步后台静态资源与鉴权路由（默认本地 Token：`dx-local-admin-token`）；
- **完整本地 R2 桶模拟（`SOCIAL_IMAGES`）**：支持社区配图、头像缓存与 ChuniSupport 快照读写；
- **内置 `/__dx` 交互式调试室（`http://127.0.0.1:5173/__dx`）**：
  - 一键切换 `320×680` / `360×800` / `390×844` / `1440×900` 及 **三主题同屏对比（`X-VERSE-X` + `MATE` + `PARADISE LOST`）**；
  - 一键生成并登录**本地管理员 + 140 条高定数虹底测试成绩源**（免配第三方 OAuth 即可完整调试已登录态、我的排名、编辑资料与 `/admin`）；
  - **大肥鹅 QQ 机器人真实验签模拟器**：在网页右侧直接输入指令（如 `查歌 祈`、`定数表 15`、`鸟加率 14+`），走真实 Ed25519 签名回调与被动回复拦截，实时预览群聊 `@` 或私聊 `C2C` 回复文本；
  - 实时查看本地 SQLite 表行数、最近 API 耗时并一键清空 `read_cache99` / `leaderboard_snapshots108` 缓存。

---

### 3. 曲库、算分、容错、数据库与 QQ 机器人 CLI：`npm run dx:cli`
```powershell
# 1) 跨国服(24500) / 日服MATE(25000) / 282首删除曲 / 别名 / 拼音 / 谱师马甲检索乐曲与11代历史定数
node scripts/dx-cli.mjs song 酸神
node scripts/dx-cli.mjs song 天体観測

# 2) 精确核验单谱 Rating（含 0.01 截断与 PARADISE LOST 旧公式）、0.005 量化 OP 与物量容错表
node scripts/dx-cli.mjs calc 15.4 1008650 --lamp aj --notes 2222

# 3) 命令行直接模拟大肥鹅 QQ 机器人指令（真实 Ed25519 Webhook 验签链路）
node scripts/dx-cli.mjs qq "查歌 外神"
node scripts/dx-cli.mjs qq "定数表 15"
node scripts/dx-cli.mjs qq "鸟加率 14+"

# 4) 检索 1,640 项 Avatar 的大头裁切来源与角色故事关联
node scripts/dx-cli.mjs avatar 480

# 5) 只读检查本地 SQLite 库表计数或执行只读 SQL（PRAGMA query_only=ON）
node scripts/dx-cli.mjs db --file .openai/dx-preview.sqlite
node scripts/dx-cli.mjs db --sql "SELECT id, username, display_name FROM users LIMIT 10"
```

---

### 4. 高速并行与可筛选回归测试运行器：`npm run dx:test`
始终自动同步 `scripts/test.mjs` 的官方测试清单。测试与 `verify-release` 的报告都写入已忽略的 `.work/validation/`（`--write-report` 写 `.work/validation/<version>/test-results.json`）；`docs/validation/` 只保存冻结的历史验收记录，测试不再改写：
```powershell
# 按关键词筛选运行（支持多个正则/子串）
node scripts/dx-test.mjs radar 138
node scripts/dx-test.mjs qqbot

# 仅并行跑全部纯 Node 单元/接口测试（约 88 组，数秒跑完）
npm run dx:test:unit

# 快速冒烟最近 15 组版本回归测试
npm run dx:test:recent

# 失败即停并输出错误栈
node scripts/dx-test.mjs --unit --bail
```
> 正式发版全量门禁仍使用 `npm test`（`node scripts/test.mjs`）。

---

### 5. 三主题 × 四视口自动化 Playwright 视觉巡检：`npm run dx:ui`
```powershell
# 对当前 src/* 跑全主题（xvx, mate, paradiselost）× 全宽度（320, 360, 390, 1440）巡检
npm run dx:ui

# 快速指定视口、主题或页签：
node scripts/dx-ui-audit.mjs --widths 390,1440 --themes xvx,paradiselost --tabs profile,community,leaderboard
```
自动检测横向溢出元素定位、`paradiselost` 意外大白块、角色全身/大头 `object-fit` 边界以及浏览器 `pageerror`，截图与报告输出至 `.work/dx-ui-audit/<timestamp>/`。

### 6. 构建产物指纹对比：`npm run dx:fingerprint`
```powershell
# 默认：merge-base(HEAD, origin/main) 对比当前工作区（含未提交改动）
npm run dx:fingerprint

# 对比两个提交，或只打印当前指纹
node scripts/build-fingerprint.mjs --base origin/main --head HEAD
node scripts/build-fingerprint.mjs --print [--head HEAD]
```
纯搬移、纯合并类重构的判定器。用 `composeInMemory()` 分别组装基准与目标的构建产物（基准提交只解包 `VERSION.json`、`scripts/compose.mjs`、`src/`、`services/render-node/` 到临时 `.work/fingerprint-*`，用完删除），按段比较哈希：`HTML`、`APP`、`CSS`、各数据常量、`ASSETS`（懒加载 chunk 与主题 CSS 逐键解码）、服务端代码、渲染包与 `buildInfo` 各 revision。`VERSION.json` 的字段不参与比较，版本号变更本身不算差异。每个有差异的段给出判定（仅顺序变化 / 仅缩进或行尾空白变化 / 仅派生变化 / 内容变化）、变动行区间，以及移出和新增的行分别来自哪个 `src/` 文件。退出码：0 一致，1 有差异，2 出错。单次约 10 秒加上解包时间。

### 7. API 金样本对比：`npm run dx:api-golden`
```powershell
# 默认：merge-base(HEAD, origin/main) 对比当前工作区（含未提交改动）
npm run dx:api-golden

# 对比两个提交，或只打印当前的响应记录
node scripts/api-golden.mjs --base origin/main --head HEAD
node scripts/api-golden.mjs --print [--head HEAD]
```
后端路由重构的判定器。分别组装基准与目标的 Worker（基准提交另外解包 `drizzle/`、`scripts/local-db.mjs`、`scripts/jacket-assets90.mjs`，保证迁移与数据库层取自同一提交），各用一个全新的内存 SQLite，按 `scripts/api-golden-scenario.mjs` 的请求脚本依次发送 96 个请求：公开接口、页面、鉴权与跨站拦截、注册登录、落雪数据源（落雪 API 用固定样本代答）、手动成绩、待打清单、反馈、排行榜（含已同步玩家）、`/api/v1` 开放接口与登出。逐个比较状态码、全部响应头（含 CSP、`Vary`、`ETag`、CORS、限流头）、响应体（JSON 逐字段且不计键顺序，大文本与二进制比较哈希）、Worker 发出的对外请求，以及 `waitUntil` 后台任务的报错。运行期间冻结时间（2030-01-01）、`Math.random` 与 `crypto` 随机数按种子生成、对外请求一律不出网，所以同一份代码两次运行完全一致；`VERSION.json` 的字段与构建 revision（`buildInfo` 中的 16 位内容哈希，会出现在 `/api/build`、`ETag` 与资源链接里）被屏蔽，版本号变更和前端改动带来的 revision 变化不算差异，revision 由 `dx:fingerprint` 负责。有差异时按请求列出字段路径与前后值。退出码：0 一致，1 有差异，2 出错。单次约 1–2 分钟。

请求脚本的每一步都写明预期状态码（`expect`）。返回其他状态码的步骤在报告开头提示，`tests/api-golden.mjs` 要求当前代码上全部吻合，防止某一步因路径写错或会话丢失而悄悄失去覆盖。请求脚本只保护它走到的路由：新增或重构某个路由时，先在 `scripts/api-golden-scenario.mjs` 补上对应请求，在改动前的代码上确认它返回预期结果，再动手。`/healthz` 由 `deploy/cloudflare/entry.mjs` 在 Worker 之前应答，不在覆盖范围内。

---

## 二、 OpenCode 专用子 Agent、斜杠指令与技能（`.opencode/`）

### 1. 五个项目专属子 Agent（`.opencode/agents/`）
主 Agent 可通过 `subagent` 工具并行派发以下后台子会话：
- **`calc-auditor`**：专职核查 Rating、OP（`0.005` 量化与全局贡献代表谱面）、B30/N20 分池、`PARADISE LOST` 公式与同分段中位数/IQR 统计校准（只读安全权限）。
- **`ui-inspector`**：专职使用 `dx-ui-audit.mjs` 与 Playwright 审查 `xvx` / `mate` / `paradiselost` 三主题、`320/360/390/1440px` 视口、`lowmotion` 静态晶感与头像裁切边界。
- **`test-runner`**：专职通过 `dx-test.mjs` 并行执行单元与浏览器回归测试并定位失败根因。
- **`ops-doctor`**：专职只读核验三端运行时 SHA-256、三目录 LF SQL 迁移、Cloudflare/Standalone 配置与双域名线上健康状态。
- **`data-catalog`**：专职检索曲库、11 版本历史定数、删除曲、曲绘、Avatar 与角色故事数据。

### 2. 六个快捷斜杠指令（`.opencode/commands/`）
在 OpenCode 输入框可直接调用：
- `/doctor`：运行工作区与内存试编译诊断
- `/handover`：读取最新需求、版本状态与未编译改动摘要
- `/test-fast [关键词]`：快速并行跑指定回归测试
- `/calc <参数>`：调用 `dx-cli.mjs` 查询乐曲、定数、算分或模拟 QQ 机器人
- `/ui-audit [参数]`：后台派发 `ui-inspector` 子 Agent 执行多主题多视口巡检
- `/release-check`：后台派发 `ops-doctor` 子 Agent 执行发版前全量门禁与双域名在线比对

### 3. 两个按需加载项目技能（`.opencode/skills/`）
- `deepchuni-architecture`：`compose.mjs` 拼接顺序、核心字符串切片锚点、三端产物与三套迁移规范。
- `deepchuni-release`：零污染构建、`verify-release` 门禁、`--keep-vars` 部署与双域名验收标准流程。
