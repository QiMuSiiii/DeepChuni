# v293 更新日志 · API 金样本判定器

日期：2026-12-12，基线：v292

## 变更

- 新增 `scripts/api-golden.mjs` 与 npm 脚本 `dx:api-golden`（#40 第 3 项）。默认比较 `merge-base(HEAD, origin/main)` 与当前工作区，也可用 `--base` / `--head` 指定两个提交，`--print` 输出单侧的完整响应记录。退出码：0 一致，1 有差异，2 出错。
- 基准提交通过 `git archive` 解包到临时目录 `.work/api-golden-*`，除构建输入外还解包 `drizzle/`、`scripts/local-db.mjs`、`scripts/jacket-assets90.mjs`，使迁移与数据库层与代码取自同一提交；用完删除。
- 每一侧使用全新的内存 SQLite，按 `scripts/api-golden-scenario.mjs` 依次发送 96 个请求：公开数据接口与页面、未登录与跨站拦截、注册 / 重名 / 错误密码 / 登录、落雪数据源的添加、详情、越权访问、偏好、重新同步，手动成绩、待打清单、反馈、排行榜（上榜设置后读取，含已同步玩家）、`/api/v1` 开放接口、登出。后面的请求可以使用前面请求得到的会话与数据源 ID。每一步写明预期状态码 `expect`；预期 4xx 的步骤是有意固定某个真实路由的拦截或校验分支。
- 比较内容：状态码；全部响应头（含 CSP、`X-Content-Type-Options`、`Referrer-Policy`、`Vary`、`ETag`、CORS 与限流头）；JSON 响应体逐字段比较，不计对象键顺序；大文本与二进制比较长度和哈希；Worker 发出的对外请求列表；`waitUntil` 后台任务的报错（后台任务再登记的任务也会等待）。每个请求的差异全部计入，报告只列前 12 处并注明余数。
- 请求脚本与代码不符时（某步返回的状态码不是 `expect`），报告开头逐条提示；`tests/api-golden.mjs` 要求当前代码上全部吻合。
- 确定性：运行期间时间冻结在 2030-01-01，`Math.random`、`crypto.getRandomValues`、`crypto.randomUUID` 按种子生成；对外请求一律不出网，落雪 API 用固定样本代答，其他返回 503。每次运行重新加载 Worker 模块，并清除 Worker 挂在 `globalThis` 上的缓存，避免基准侧的缓存影响目标侧。`VERSION.json` 的字段与 `buildInfo` 中的构建 revision（16 位内容哈希）被屏蔽：版本号变更、前端改动导致的 `/api/build` revision、`ETag` 与资源链接变化不算差异，revision 由 `dx:fingerprint` 判定。
- `scripts/build-fingerprint.mjs` 导出 `extractRef`（可附加解包路径）和 `mergeBase`，供两个判定器共用。行为不变。
- `docs/ENGINEERING.md` 第 4 节加入该判定器，并从“尚未具备的判定器”中移除 API 金样本；`docs/DEV_TOOLKIT.md` 新增第 7 节说明用法。

## 验证

- 同一份代码在同一进程中运行两次，96 个响应完全一致；分两个进程运行，输出逐字节相同。
- 审查后修正：初版只记录 7 个响应头，且有十余个请求因路径或参数写错只走到兜底 404 / 400，排行榜在同步前被预热缓存、同步后仍为空。现记录全部响应头，修正或删除了这些请求，排行榜改为在数据源同步并设置上榜后读取（1 名玩家），并为每一步加上预期状态码。
- 能发现改动（以下为最终版脚本的结果）：把“请先登录账号”改掉并同时修改 `VERSION.json`，报告列出 3 个受影响的请求和字段，版本号不报差异，退出码 1；把一个路由判断移到另一处（行为不变），报告一致，退出码 0。
- 用真实历史提交 `a938f7c`（OP 排除设置相关改动）验证：报告列出 6 个请求——首页 HTML 内容变化，以及数据源相关的 5 个请求中偏好字段 `opExcludedCharts` / `opExcludedSongs` / `board` / `boardManual` 与 `prefSig`（含数据源 `ETag`）的变化，与该提交的内容一致；两侧均无预期状态码偏差。屏蔽构建 revision 之前，同一对比还会额外列出 11 个仅 `ETag` 中 revision 变化的请求。
- `node tests/api-golden.mjs`（比较逻辑、键顺序、差异计数、版本与 revision 屏蔽、预期状态码、确定性的安装与还原、参数解析、真实运行、数据源 ID 传递、排行榜有数据、安全头被记录、无后台报错、改动检出）、`node tests/build-fingerprint.mjs` 通过；`node scripts/debt-check.mjs` 通过，指标与 v292 相同（`versionedFiles` 335、`cssImportant` 19141、`cssNotIdHack` 11169、`testExclusions` 34、`frontendOverrides` 59）。

## 部署

只新增开发工具和文档，站点代码不变，无 D1 迁移。合并到 `main` 后由 Auto Deploy Production 工作流部署。

## 已知限制

- 请求脚本只保护它走到的路由。`/healthz` 由 `deploy/cloudflare/entry.mjs` 应答，不经过 Worker，不在覆盖范围内；chunisupport 单谱统计依赖外部服务，离线时固定为 502 分支。管理后台、QQ 机器人、直连同步、多人房间等需要密钥或外部服务的流程，目前只覆盖未授权或参数错误的分支；拆分这些路由前，先在请求脚本中补上对应请求。
- 落雪样本取自工作区的曲库文件，两侧相同；它用来驱动数据流程，不是真实玩家数据。
- 单次对比约 1–2 分钟（主要是两次构建与加载 Worker）。`tests/api-golden.mjs` 在本地慢盘上约 37 秒，`npm test` 对每个文件的上限是 60 秒。
