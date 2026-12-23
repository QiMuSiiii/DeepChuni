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
- `VERSION.json` 与 `package.json`（不一致报错）、`build-info.json` 与 `CHANGELOG.md` 首条（不一致告警）版本对齐（部署记录见 `docs/DEPLOYMENT_RECORDS.md`）；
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

### 4. 日常检查与测试：`npm run dx:test`、`npm test`
开发时只需要一个命令：
```powershell
npm run dx:test                  # 按需构建 + verify-release / doctor / debt-check + 全部纯 Node 测试
npm run dx:test -- qqbot radar   # 只跑文件名包含这些词的测试（先按需构建）
npm run dx:test -- --browser     # 另外逐个跑与改动最相关的浏览器测试（需要本机有 Chrome）
```
- 构建输入没变时跳过构建；只改 Markdown 时跳过构建和测试。
- 与改动文件直接相关的测试排在最前面。失败时打印输出末尾和单独复现的命令。
- 结尾列出与改动最相关的浏览器测试。这只是提示：影响站点的改动，CI 会跑全部浏览器测试。
- 并发数按 CPU 和可用内存决定，可用 `--jobs` 指定。
- 仓库放在 sshfs、9p、NFS 等网络或共享挂载盘上时会给出提示：每个测试都要读 58 MB 的 `worker/index.js`，在本机磁盘的 worktree 里快约 10 倍（实测构建 117 秒对 6 秒）。

`npm test` 是完整套件，由 CI 运行，也用来复现 CI 的失败：
```powershell
npm test -- v162                 # 复现某一组
npm test -- --kind node          # 只跑一类：node、browser 或 render（渲染服务）
npm test -- --changed --list     # 列出 CI 会为当前改动选择的浏览器测试
npm test -- --help
```
- 测试的收集、分类、选择和执行只有 `scripts/test-suite.mjs` 一份实现。是否属于浏览器测试看内容，不看文件名。
- 选择规则：改动只要涉及可能影响站点的文件（不在 `deploy-prod.yml` 的 `paths-ignore` 里），就跑全部浏览器测试；其余文件只选直接或间接引用它的测试。纯 Node 测试不做选择，每次全跑。
- 经运行器启动的测试不能从 Node 访问外网（`tests/no-network.mjs`），需要外部响应时在测试里提供固定样本。
- 报告写入已忽略的 `.work/validation/<version>/`；`docs/validation/` 只保存冻结的历史验收记录。

---

### 5. 三主题 × 四视口自动化 Playwright 视觉巡检：`npm run dx:ui`
```powershell
# 对当前 src/* 跑全主题（xvx, mate, paradiselost）× 全宽度（320, 360, 390, 1440）巡检
npm run dx:ui

# 快速指定视口、主题或页签：
node scripts/dx-ui-audit.mjs --widths 390,1440 --themes xvx,paradiselost --tabs profile,community,leaderboard
```
默认只用游客身份和少量宽度，用于快速检查。验收界面改动用 `--all-viewports --personas guest,player --dialogs`，覆盖 `docs/UI_DESIGN_SYSTEM.md` 第 6 节的 6 个视口、两种用户态和核心弹窗。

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

### 8. 计算样式与截图对比：`npm run dx:style-golden`
```powershell
# 默认：merge-base(HEAD, origin/main) 对比当前工作区（含未提交改动），冒烟范围 84 个页面状态
npm run dx:style-golden

# 对比两个提交；只跑部分主题 / 视口 / 状态；加截图对比；只列出计划
node scripts/dx-style-golden.mjs --base origin/main --head HEAD
node scripts/dx-style-golden.mjs --themes xvx,clean-dark --viewports 375x812,1440x900 --states home,tab-records
node scripts/dx-style-golden.mjs --screenshots
node scripts/dx-style-golden.mjs --explain       # 功能改动：对应到本次改动的差异不算失败
node scripts/dx-style-golden.mjs --shard 1/3     # 只跑计划的一部分（CI 用三台机器分担）
node scripts/dx-style-golden.mjs --list
```
CSS 收敛、合并、搬移与前端覆盖链折叠的判定器。分别组装基准与目标的前端（基准提交的解包方式同 `dx:api-golden`），用独立的服务进程（内存数据库、冻结时间与种子随机数、不出网）提供，在 Chromium 中用全新的浏览器档案（未登录，即内置演示玩家）打开，按 `scripts/dx-style-golden-pages.mjs` 的页面清单逐个截取：13 个主题（11 个经典主题与简洁版浅色 / 暗色）× UI 规范第 6 节规定的 6 个视口 × 19 个页面状态（主页、7 个主标签页、帮助 / 外观 / 账号 / 登录 / 工具箱 / 反馈 / 剧情档案 / 谱面详情弹窗、低动效、两套演示档案）。

两种范围：
- **冒烟范围**（默认，本地跑）：X-VERSE-X、PARADISE LOST、简洁版浅色 / 暗色 × 375×812、812×375、1440×900 × 布局最复杂的 7 个状态（主页、成绩、OP、版本、金牌演示档案、谱面详情、工具箱），共 84 个状态，约 4–8 分钟；运行中进程树（本进程、服务进程与 Chromium）通常约 1.2 GiB，峰值约 1.45 GiB。
- **完整范围**（`--full`，约 230 个状态，在 CI 上跑）：每个主题、视口与状态至少出现一次；X-VERSE-X 与简洁版浅色覆盖 375×812 与 1440×900 的全部状态和其余视口的布局状态，MATE、PARADISE LOST、简洁版暗色覆盖 1440×900 的全部状态，其余主题覆盖主页与 OP。触发条件见 `docs/ENGINEERING.md` 第 4 节；不改 CSS 的前端重构（如折叠覆盖链）对该分支手动运行 CI，并加 `-f strict_style=true`。开发机不要跑 `--full`。

内存：两侧严格先后执行，同一时刻只有一个服务进程、一个 Chromium 与一个页面。基准的解包与组装在短命子进程中完成；每次页面加载（一个主题 × 视口的全部状态）完成后把结果写入 NDJSON 文件（失败的一次加载整体重跑一次），两侧都完成后再逐状态读文件比较；一次页面加载最多截取 7 个状态，每 6 次页面加载重启一次 Chromium。`tests/style-golden.mjs` 测量整棵进程树的峰值内存，超过 1.5 GiB 时警告，超过 2 GiB 时失败；它也在 `npm test` 中，会启动 Chromium（约 1.1 GiB，2 分钟左右）。

每个状态比较两样东西：
- **计算样式**（主判定）：页面上每个渲染出来的元素以及它的 `::before` / `::after`（打开的弹窗另含 `::backdrop`），约 170 项计算属性（盒模型与布局、排版、颜色与绘制、SVG 填充与描边、可见性、动画与过渡的定义，完整清单见脚本中的 `PROPS`）和布局框（位置与尺寸）。元素用只含唯一 `id` 与 `:nth-of-type` 的路径定位，不受 class 改名影响；class 变化本身单独列出。资源链接中的服务地址被去掉，CSS revision 变化不算差异。
- **截图**（辅助信号，`--screenshots` 开启）：每个状态的视口截图逐像素比较（单通道容差 8，变化超过 0.05% 的像素算不同），截图与差异图写入 `.work/style-golden/<时间>/shots/`。完整报告总在同目录的 `report.json`。截图不同、但该状态所有计算样式与布局框一致时，只作为“注意”列出，不计为差异、不影响退出码：这种情况来自字体或图片渲染完成的时机（CI 上同一份代码对比自己也会出现），仍需看差异图确认。`PROPS` 之外的属性（如 `zoom`、多栏布局、`border-image` 的切片与宽度、`mask-size`）只有截图能看出变化，改动这些属性时要逐张看差异图。

归因（`--explain`，实现在 `scripts/dx-style-explain.mjs`）：元素或其祖先被内容有改动的规则选中，或增删、改类名的元素用到了脚本和页面里数量有变化的类名、id，算预期差异；同一状态中只有位置和尺寸变化的，视为连带影响。其余一律列为“对应不到”，包括 `:root`、`html`、`body` 等全局规则引起的变化，以及规则原样搬动后因覆盖顺序不同产生的变化。它不判断效果好坏，预期差异仍要看截图。

复查：有疑问的状态不超过 10 个时，会把所在的整次页面加载在两侧各重做一遍。元素这次没有任何差异，才按截取误差单独列出、不计入结果；仍有差异或没能重新打开的，保留原结论。

确定性：页面时钟固定在 2030-01-01 并暂停，由脚本按固定步长推进（每步之后等网络静止和两个真实渲染帧），所以定时器、轮询与延迟出现的内容在两侧总在同一时刻出现，与机器快慢无关；`Math.random` 按种子生成；截取前结束所有有限动画、把无限动画停在起点；`canvas`、`video`、`iframe` 被屏蔽（只比较布局框，截图中涂成品红）；由页面定时器改写的文字（`FREEZE_TEXT`，目前是每日挑战倒计时）在截取前把数字统一换成 0，避免渲染时刻不同造成宽度变化。同一份代码两次运行完全一致，`tests/style-golden.mjs` 验证这一点，并验证无副作用的 CSS 改写（插入注释与换行、重复最后一个块）结果一致、改动一条规则能定位到对应元素与属性并改变截图。报告按"元素 + 属性变化"分组并列出出现在哪些状态；只有布局框变化的元素单独计数，它们通常是样式变化的连带结果。两侧页面脚本错误不同、或页面清单中的状态在某一侧没能打开，都会提示；在两侧都没能打开的状态使退出码为 2。悬停、焦点等交互状态不在比较范围内。退出码：0 一致，1 有差异，2 出错或有状态没能打开。

页面清单只保护它走到的界面：被改动的页面或弹窗不在清单中时，先在 `scripts/dx-style-golden-pages.mjs` 补上（`open` 是在页面中执行的打开动作，`ready` 是打开后必须存在的选择器，`close` 撤销它），在改动前的代码上确认它能打开，再动手；需要更大范围时用 `--themes` / `--viewports` / `--states` 在本地补跑，或在 CI 上跑完整范围。登录后才有的界面暂不在范围内。

### 9. 玩家体验实验室：`npm run dx:lab`
并排打开固定基线与当前工作区，用同一个模拟玩家（不同水平、区服、数据源与合并策略）实际操作，并收集反馈。改动玩家看得到的功能时，用它复现具体玩家与页面状态、对照新旧版。用法、数据来源、与正式站的差别和扩展方式见 `tools/player-lab/README.md`。

---

## 二、 OpenCode 专用子 Agent、斜杠指令与技能（`.opencode/`）

> `.opencode/` 被 `.gitignore` 忽略，不随仓库分发。检出里没有这个目录，或使用其他工具时，跳过本节，直接用第一节的命令。

### 1. 五个项目专属子 Agent（`.opencode/agents/`）
主 Agent 可通过 `subagent` 工具并行派发以下后台子会话：
- **`calc-auditor`**：专职核查 Rating、OP（`0.005` 量化与全局贡献代表谱面）、B30/N20 分池、`PARADISE LOST` 公式与同分段中位数/IQR 统计校准（只读安全权限）。
- **`ui-inspector`**：专职使用 `dx-ui-audit.mjs` 与 Playwright 审查 `xvx` / `mate` / `paradiselost` 三主题、`320/360/390/1440px` 视口、`lowmotion` 静态晶感与头像裁切边界。
- **`test-runner`**：专职通过 `npm run dx:test` 与 `npm test` 执行回归测试并定位失败根因。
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
