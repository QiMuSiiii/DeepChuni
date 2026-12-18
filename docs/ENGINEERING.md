# DeepChuni 工程规则

本文件是代码结构、契约、验证和审查规则的唯一来源，与使用哪个 AI 工具或编辑器无关。游戏规则见 `docs/GAME_RULES.md`，版本与发布流程见 `AGENTS.md`「开发管理」与「当前交接依据」。人和 AI 协作者遵守同一套规则。

## 1. 必须先知道的架构事实

- **测试站**使用独立的 `dev` 分支、Worker、D1 和私有图片桶，操作见[合作开发手册](DEV_SITE.md)。发布任务从 `main` 读取测试站配置，`.github/dev/` 和两个发布工作流本身列入生产部署的忽略清单。手动运行生产工作流时只接受 `main`。

- **前后端都是拼接构建。** `scripts/compose.mjs` 把 `src/` 下的文件按手写顺序拼成一个全局作用域：前端为 `APP`，服务端为 Worker 代码。后加载的文件可以重新赋值，覆盖前面同名的函数。这是历史债务的主要来源。
- **合并进 `main` 就会自动部署生产环境**（`.github/workflows/deploy-prod.yml`），对 `main` 的改动通常等同上线。例外是只改文档、测试、`tools/`、其他工作流或开发工具脚本的提交，清单见该文件的 `paths-ignore`：会进入线上产物（Worker、静态资源、渲染镜像、`renderRevision`）的文件不得加入清单，构建要用的脚本不得以 `dx-` 开头命名。部署在门禁步骤失败、而修复只改了清单内的路径时，合并后不会自动重新部署，需要手动运行该工作流。
- 构建产物（`worker/`、`dist/`、`deploy/*/app.mjs` 等）不入库，清单以 `.gitignore` 为准。

## 2. 对外契约（不得改名或改变语义）

以下内容一旦变化，会破坏线上数据或外部调用方。（来源：v275 清理方案，待所有者确认后可增删。）

- URL 路径、R2 key、运行时资产 key（如 `sdvxin-charts151`、`theme-boot181`）
- D1 表名及 key 前缀（含 `qq_bot_contexts149`）；已执行的迁移文件不得修改或改名
- Durable Object 类名 `MpRoomDurableObject199`（改名需要 DO 迁移）
- localStorage / cookie 键名
- `/api/partner/v1/event` 协议与 QQ 指令文法（NoneBot 插件依赖）
- `window.DeepChuni107` 等测试与渲染节点依赖的全局名
- `src/domain.js` 的计算结果（游戏规则改动必须同步 `docs/GAME_RULES.md` 并有测试）

## 3. 写代码的规则

1. **改原处，不叠补丁。** 要改一个函数或样式，就改它原来所在的位置。不要新建文件去重新赋值覆盖它，也不要写优先级更高的规则把它盖掉。
2. **不新建带版本号的文件。** 源文件和测试都按功能命名，例如 `leaderboard-privacy.mjs`，而不是 `v282-xxx.mjs`。
3. **不新增优先级技巧，并按触碰范围渐进清债。** 不用 `!important` 或 `:not(#_)` 抢优先级；需要覆盖时，修改原规则或使用 CSS 变量。修改某个页面或组件的样式时，顺手清理本次触碰到的选择器/组件上的历史 `!important` 与 `:not(#_)`：先沿 `scripts/compose.mjs` 拼接顺序核查并合并或删除更早 CSS 文件对同一元素的重复覆写，再移除优先级 hack（严禁只删后层不查前层），并用 `npm run dx:style-golden` 验证无意外视觉变化。若该模块的历史样式债跨文件过多、会掩盖功能改动差异，则把纯样式清债拆为独立的相邻 PR，不在功能 PR 中硬塞大规模层叠重构；指标明显下降后可顺手运行 `node scripts/debt-check.mjs --update` 锁定成果。
4. **测试只增强不削弱。** 不为了通过而放宽断言。`tests/suite.json` 的排除项必须写明原因，并在 PR 里说明。能修好的不排除。
5. **删除前查动态引用。** grep 名字之外，还要查字符串拼接（如 `'possession-'+`）、`window[...]`、`typeof X==='function'` 和 `scripts/compose.mjs` 的拼接清单。
6. **一个 PR 一个主题。** 纯搬移或纯合并的 PR 不夹带行为修改。

## 4. 验证

| 命令 | 覆盖范围 |
|---|---|
| `npm run dx:doctor` | 源码、版本文档、预编译产物一致性 |
| `npm run build:cloudflare && npm run package:selfhost && node scripts/verify-release.mjs` | 三端构建一致性 |
| `npm test` | 全部 `tests/*.mjs`（排除项见 `tests/suite.json`） |
| `node scripts/debt-check.mjs` | 结构债务门禁（见第 5 节） |
| `npm run dx:ui` | 多视口、多主题（含暗色与 Clean 皮肤）、游客/登录双态与弹窗的布局溢出、暗色白块、空胶囊及对比度巡检（**不是**像素级视觉回归测试） |
| `npm run dx:fingerprint` | 构建产物指纹对比：默认 merge-base 对比工作区，逐段说明差异来源（用法见 `docs/DEV_TOOLKIT.md`）。纯搬移、纯合并类重构必须跑，每处差异都要能对应到本次改动；结果为"仅行顺序变化"时，仍需确认拼接顺序变化没有改变覆盖结果 |
| `npm run dx:api-golden` | API 金样本对比：在全新内存数据库上，对基准与工作区的 Worker 各发送同一组请求（`scripts/api-golden-scenario.mjs`），逐字段比较响应与对外请求（用法见 `docs/DEV_TOOLKIT.md`）。版本号与构建 revision 被屏蔽，revision 由 `dx:fingerprint` 判定，所以后端路由拆分与搬移两个判定器都必须跑；被改动的路由须先在请求脚本中覆盖 |
| `npm run dx:style-golden` | 计算样式与截图对比：分别组装基准与工作区的前端，在 Chromium 中以固定数据（冻结并由脚本推进的页面时钟、种子随机数、演示玩家、不出网）打开 `scripts/dx-style-golden-pages.mjs` 中的主题 × 视口 × 页面状态，逐元素比较全部可见元素（含 `::before` / `::after`）的计算样式与布局框，截图为可选的辅助信号（用法见 `docs/DEV_TOOLKIT.md`）。本地默认跑冒烟范围（约 4–8 分钟，峰值内存约 1.45 GiB），完整范围（`--full`）由 CI 在 PR 改动 `src/` 下的 CSS 时跑（不阻塞），其他前端重构手动运行。CSS 收敛、合并、搬移与前端覆盖链折叠必须跑，纯搬移的结果必须是全部一致；被改动的页面或弹窗须先加入页面清单 |

## 5. 结构债务门禁

`scripts/debt-check.mjs` 在 CI 中运行，本地和任何 AI 工具也调用同一个脚本。基线在 `scripts/debt-baseline.json`。

| 类型 | 内容 | 处理 |
|---|---|---|
| 硬门禁 | 带版本号的源文件与测试数、`!important` 数、`:not(#` 数、测试排除项数、前端覆盖层数（ESLint `no-func-assign` / `no-redeclare` / `no-class-assign` 在拼接后的 `APP` 上的计数），任一超过基线；本次新增了带版本号的文件；本次新增了某个测试排除项（按名字判断，不看总数）；基线被上调或删除了某项 | CI 失败 |
| 配置错误 | 基线缺项、类型错误；CI 中拿不到 diff 基准；读不出基准提交中的 `tests/suite.json` 或基线（文件不存在除外），或基准中的基线不是 JSON 对象 | CI 失败（退出码 3） |
| 警告 | 本次新写了 `!important` / `:not(#`，但总数没有超过基线（例如搬移或替换）；门禁脚本或 CI 配置被修改 | 输出提示，审查时说明理由 |
| 判断类 | 重复实现、不合理的架构决策、断言被削弱、构建复杂度上升 | 审查清单（第 6 节） |

- 基线只降不升：指标下降后可运行 `--update` 下调（可选，不下调也不会失败，以减少并行 PR 冲突）。
- 上调基线或新增测试排除项，需要所有者给 PR 加 `debt-baseline-raise` 标签（新增排除项另需在 PR 中写明原因）。`debt-ratchet` 在运行时读取 PR 当前的标签，加上或去掉标签后，在 Actions 中重跑该 job 即可生效。门禁脚本本身的修改由 CODEOWNERS 指定所有者审查。
- **从临时门禁到常态规则：** 某项指标降到 0 后，把它在基线中固定为 0，它就成了"不允许出现"的常态规则，不再需要下调流程。全部指标归零后，可以删掉基线文件和 `--update`，只保留"不得出现"的检查。

## 6. 审查清单（人、Claude、Codex、其他审查工具通用）

按严重程度排序，每条发现都要附 `文件:行号` 或命令输出作证据：

1. **生产与安全**：密钥、`wrangler*.jsonc`、迁移文件、部署工作流；新增写死的密钥回退
2. **契约**：第 2 节的任何一项被改名或语义变化
3. **声称无行为变化却有变化**：纯搬移 PR 里混入逻辑修改；覆盖链折叠后，加载期调用拿到的版本变了；`compose.mjs` 的拼接顺序变了
4. **删除是否安全**：被删的名字是否仍有动态引用
5. **测试被削弱**：断言删除或放宽、新增排除项、为了通过而改期望值、基线被上调
6. **新增债务**：第 3 节的规则被违反；同一逻辑出现新的重复实现
7. **范围**：改动超出 PR 标题
8. **文档同步**：动到的文件名、命令是否在文档中同步

## 7. 治理进度与决策

- 待办的债务项用 GitHub Issues 记录，标签 `tech-debt`。一个 issue 对应一个可独立验证的单元。
- 影响面较大的决定（例如是否迁移到 ES 模块、是否引入 `@layer`），在下方追加一行记录。

### 决策记录

- 2026-12：v275 清理方案选择保留拼接构建。这一点**尚未论证**，需要在判定器补齐之后、开始大规模折叠覆盖链和拆分后端路由之前，做一次架构评估。候选方案包括：维持现状；拼接加单一打包清单；源码改为 ES 模块、由打包工具输出同样的单文件产物。评估依据是迁移风险、对多人并行开发的冲突、工具生态收益和长期维护成本，不预设必须更换技术栈。
- 2026-12：引入 CSS `@layer` 渐进清债层序（`boot, field-visibility, mobile-filter-underlay, chart-history-credit, legacy, tokens, base, components, themes, utilities`）。`scripts/compose.mjs` 将既有核心与 15 个按需分包 CSS 统一归入 `@layer legacy`（避免分包与核心间的 `!important` 优先级反转），新规范样式零 `!important` / 零 `:not(#_)` 写入 `src/ui-system.css` 的高层语义层；纯分层迁移经 `dx:style-golden` 验证 56 态 41,364 元素零意外差异。
