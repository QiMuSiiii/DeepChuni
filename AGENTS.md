# CHUNITHM OVERPOWER CONSOLE 项目永久指令

本项目长期持续开发 CHUNITHM 专用查分台，覆盖成绩查询、OP、Rating、版本和分类进度、玩家资料与可靠群体统计。

## 接手顺序

1. 阅读 `docs/requirements/CURRENT_REQUEST.md` 和最新需求资料。用户本次及之后明确要求优先于历史文档，附件中的“从零重建”不是继续开发的指令。
2. 阅读 `DEVELOPMENT_PROGRESS.md`（当前状态）和 `CHANGELOG.md`（各版本说明），核对当前源码与实际测试。
3. 不假设历史聊天中的功能已经实现，不假设旧 Work 临时文件或运行状态继承，不重复实现已验证功能。

## 数据规则

- 所有成绩计算使用经过核实的 CHUNITHM 规则，Rating 与 OP 使用不同计算体系。
- 主页个人 OP 在同曲所有普通难度（0–4）中取最高实际 OP；理论上限独立取最高，排除 WE、锁定和未上线谱面。
- 分类 OP：2026-11-16最新明确升级“OP构成”：只让全曲普通难度中实际贡献玩家OP的代表谱面参与范围内点灯、评级和进度，非贡献谱面保留在查看列表末尾；紫谱实际OP高于黑谱时仍有效，平分按原理论上限/难度规则选单一代表。理论上限仍在当前范围内独立取最高。此规则替代2026-11-12局部重新选实际代表的旧“OP构成”口径；全谱面模式仍按所选范围累加，主页规则与OP/Rating基础公式保持。
- 解禁：当前暂不区分是否解禁（`CONDITIONAL_UNLOCK_ENABLED=false`），所有已上线的国服曲目与谱面（含地图 / 连扉曲、全部 ULTIMA）都计入 OP、OP% 与底板，只有未到上线时间的内容不计入。打开开关后：通常解禁谱面（国服全部 MASTER）没打过按 0 分计；条件解禁谱面（地图 / 连扉曲整首、国服全部 ULTIMA）只在分数超过 950,000 后计入。排行榜统一按当前曲库计算，不读取个人手动解禁 / 排除设置。详见 `docs/GAME_RULES.md`。
- 同步值与计算值：落雪 / 直连同步的底板、OP、OP% 原样保存为「同步值」（`summary_meta.synced`），本站按当前曲库重算的为「计算值」。主页两者都显示；总 OP 榜按计算 OP 排序，显示同步底板与 OP / OP%（无同步值时显示计算值）；百分比榜按同步 OP%（落雪 / 直连的「显示超越之力」）排序并显示该百分比；无同步值时使用计算值。
- 不用虚构数据冒充真实玩家；演示档案明确标注，不进入真实群体样本。
- 国服“版本进度”仅到 VERSE；日服另含 X-VERSE 与 X-VERSE-X（v258 恢复日服 X-VERSE-X 版本进度并替换全 63 张官方 HDD 称号贴图）。历史六版定数选择维持不变。
- 定数来源须区分档案确认与历史参考；v71唯一历史参考是群青シグナル EXP10.1，保留谱面标记，不能称为XV直接确认。
- 国服 Rating 按所选定数重算：默认「中二节奏2027（24527）」采用 XVX 定数且 NEW 20 混合 XV＋XVX；「中二节奏2026（23026）」采用 VERSE 定数且 NEW 20 混合 LMNP＋VERSE；MATE / X-VERSE-X / X-VERSE / VERSE 均采用与日服一致的单版本划分与计算方式。曲库可用性与定数表分开，未知历史定数不得借用其他版本冒充。
- 国际服默认采用 MATE（25000）规则：NEW 20 为 MATE 曲，底板使用 MATE 放宽阈值；国服底板保持 MATE 前严格阈值（金 S+ / 铂 SS / 虹 SSS）。OP% 颜色按官方 70/80/90/95 分档。
- FULL CHAIN 采用落雪口径：`fullchain2`=金、`fullchain`=铂；虹 FULL CHAIN（`fullchainrainbow`）仅日服 MATE PLUS 有，国服与国际服尚无。排序 金 < 铂 < 虹，不影响 Rating 与 OP。

## 工程协作与高效率规则

- 写代码前读 `docs/ENGINEERING.md`（代码结构、对外契约、验证与审查规则）；提交前运行 `node scripts/debt-check.mjs`。
- 优先串行推进核心改动，减少无效全盘扫描；读大文件先用搜索定位再按行精读，任务失败先缩小范围或换方案，不整段原样重试。
- 严格遵循安全边界：禁止将任何 `.env`、生产 `deploy/cloudflare/wrangler.prod.jsonc`、API Token、R2/OAuth/Bot 密钥、数据库文件或构建产物（`npm run build` / `build:cloudflare` / `package:selfhost` 生成的文件，清单以 `.gitignore`「Generated build artifacts」一节为准，CI 拒绝跟踪任何被忽略的文件）提交进 Git。
- 公开仓库中的 `deploy/cloudflare/wrangler.jsonc` 为脱敏模板（保留全部绑定结构与 Strict JSON 以便测试与 CI 直接解析）；本地生产部署请复制为 gitignored `deploy/cloudflare/wrangler.prod.jsonc` 并使用 `npx wrangler deploy --config deploy/cloudflare/wrangler.prod.jsonc --keep-vars`。
- **双线部署约定**：今后每次用户要求「部署上线」，均同步执行 **Cloudflare Workers 生产部署（`--keep-vars`）+ GitHub（`QiMuSiiii/DeepChuni` `main`）脱敏同步推送**，推送前严格核查绝不包含任何 D1/R2/Bot 密钥、生产配置或个人隐私数据。
- **多人 GitHub 无冲突协作约定**：仓库有多位协作者通过 PR 合并至 `main`。每次开工前与推送/部署前均须先 `git fetch origin main` 核查远端最新提交；若远端已有合作方新合入版本，先无冲突拉取并合并保留对方全部改动；本次改动升了版本号时，重跑 `npm run version:bump` 顺延版本号（把原条目内容移入新条目并删去旧标题），并重跑三端构建与校验后再推送，严禁 `--force` 强推或覆盖他人提交。
- v294 及以前的逐版更新日志、交接文档与开发进度归档于 `docs/archive/update-logs/`、`docs/archive/handovers/` 与 `docs/archive/DEVELOPMENT_PROGRESS_HISTORY.md`，不再新增。

## 独立 Chromium 渲染引擎规范（SSOT：`docs/RENDERER_OPERATIONS.md`）

- 全部图片模板、主题与新增出图种类统一维护在现有 `src/` Canvas 2D 引擎与 `src/render-registry.js` 注册表，禁止维护第二套绘图实现。
- 新增图片类型须同步完成：`src/render-registry.js` 注册（权限/缓存/隐私/超时/数据依赖）、`src/qqbot-render150.js` 绘制分发、`tests/render-compat.mjs` 与 `tests/render-visual.mjs` 测试覆盖。
- `renderRevision` 由 `scripts/compose.mjs` 对实际渲染构建产物与 `services/render-node/` 自动计算，与 `protocolVersion` 严格解耦；协议不兼容变更须执行两步平滑迁移并具备回滚方案。
- 渲染改动经 GitHub Actions 与签名清单自动发布，无需开发者手动登录服务器；严禁使用 `:latest` 标签或宿主机全局 `docker prune`，严禁将服务器 SSH 私钥/Tunnel Token/生产密钥提交入库。
- 迁移至香港常驻 Chromium 并完成下线后，禁止重新引入 Cloudflare Browser Rendering（`env.BROWSER` / `@cloudflare/puppeteer`）作为生产渲染或自动回退路径。

## 开发管理

- 每次项目更新都向用户提供更新日志，写明版本、变更前后的功能或修复、验证结果、部署状态及已知限制。用户要求详细介绍时，补充必要的游戏背景、规则和项目功能说明。
- 发布说明只写在 `CHANGELOG.md` 该版本的条目里（变更、验证、部署、已知限制）。`DEVELOPMENT_PROGRESS.md` 是一页当前状态（未决事项、已知问题），原地更新，不按版本追加。
- 不改变线上站点的改动（只动文档、测试、CI 或开发工具，且 `npm run dx:fingerprint` 报告构建产物一致）不升版本号，也不写 CHANGELOG 条目，说明写在 PR 里；合并后不触发生产部署（`deploy-prod.yml` 的 `paths-ignore`，清单的约束见 `docs/ENGINEERING.md`）。
- 不未经核验覆盖最新版本；数据库修改考虑兼容和备份，发行包不包含账号库、密钥和令牌。
- 保留可运行源码、必要资源、测试和独立部署文档；开发与交付包保持同一构建版本。

## 设计

贴合 CHUNITHM X-VERSE-X，优先使用项目已有游戏素材、清晰文字、紧凑布局与移动端体验。**所有排版必须简洁高效，不做不必要的换行与冗余折行。**避免 AI 式宣传文案与冗余功能。

- **菜单层级**：从弹窗或菜单中打开的下一级弹窗必须叠放在上一级之上，不得先关闭上一级；关闭下一级（关闭按钮、返回按钮、Esc、点击遮罩）只退回上一级，上一级的筛选、滚动与展开状态保持不变。弹窗内部的抽屉、展开面板、行内编辑与批量模式同样由内到外逐层收起，Esc 每次只收起最内一层。仅当操作会离开当前页面（切换主页面或跳转站外）时才关闭上一级。
- **多比例设备适配**：任何界面改动都要覆盖手机竖屏、手机横屏、平板与桌面，至少验证 320×568、375×812、812×375、768×1024、1024×768、1440×900：页面与弹窗无横向溢出、按钮与标签文字不被截断、矮屏下主要内容在首屏可见；窄屏优先缩短文案或调整栅格而不是增加换行。`npm run dx:ui` 只覆盖宽度巡检（默认 320/360/390/1440，可 `--widths` 追加），横屏与平板尺寸需在浏览器中另行验证。

## 当前交接依据

- 当前版本以 `VERSION.json` 为准，它是唯一手改的版本来源。新版本用 `npm run version:bump -- "<标题>"` 开始：脚本对比 `origin/main` 顺延版本号，同步 `package.json`，并在 `CHANGELOG.md` 顶部生成该版本的条目模板。`build-info.json` 由构建生成，不手改。
- 各版本说明见 `CHANGELOG.md`；v264 及以前的基线、生产 Worker ID 与回滚目标见 `docs/archive/BASELINES.md`；v273 起每次部署的版本、提交、Worker 版本 ID、时间与 run id 由 Auto Deploy Production 工作流生成（见 `docs/DEPLOYMENT_RECORDS.md`），v272 及以前的部署历史见 `docs/archive/DEPLOYMENT_STATUS_v272.json`。
- 游戏规则（Rating、OP、底板、FULL CHAIN、区服版本）的唯一说明：`docs/GAME_RULES.md`；代码实现集中在 `src/domain.js`。
- 曲库更新（国服 / 国际服 / 日服）：`docs/CATALOG_UPDATE.md`，入口 `npm run catalog:update`，发布清单 `src/releases.json`。
- 测试：`npm test` 自动运行 `tests/*.mjs`，排除项与原因记录在 `tests/suite.json`，新测试无需手动登记。
- 工作区核查：接手后续开发或改动 `src/` 前，先运行 `npm run dx:doctor` 核查源码、版本文档与预编译产物的一致性；未经完整验证不随意覆盖 `worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs`。
- 开发与调试工具链：见 `docs/DEV_TOOLKIT.md`（含 `dx:doctor`、`dx:dev` 热更新工作台与 `/__dx` 调试室、`dx:cli` 定数/算分/QQ机器人模拟器、`dx:test` 并行测试器、`dx:ui` 三主题多视口自动巡检，以及 `.opencode/` 专用子 Agent、斜杠指令与技能）。
- 最新范围：`docs/requirements/CURRENT_REQUEST.md`。最新 OP 构成规则覆盖旧局部重选代表口径；R2 仍保持私有 `SOCIAL_IMAGES`，数据库备份不含图片对象。当前发布见 `docs/DEPLOYMENT_RECORDS.md`；旧站由用户自行发布。

- 基线：`backups/v47/CHUNI_RECORD_v47_complete.zip`，原包保留，不覆盖。
- 原始需求与评估：`docs/reference/`。
- 本次详细范围和确认：`docs/requirements/CURRENT_REQUEST.md`。
