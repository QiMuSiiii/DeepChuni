# CHUNITHM OVERPOWER CONSOLE 协作入口

DeepChuni 是长期开发的 CHUNITHM 专用查分台，覆盖成绩查询、OP、Rating、版本和分类进度、玩家资料与可靠群体统计。

本文件对所有协作者有效，不依赖特定的 AI 工具或模型。这里只写协作边界与版本规则；其他规则各有一个权威文档，按任务需要读取对应的部分。用户本次及之后的明确要求优先于仓库里的历史文档。

## 去哪里看

| 内容 | 权威来源 |
|---|---|
| 代码结构、对外契约、写代码规则、测试策略、审查强度与清单 | `docs/ENGINEERING.md`（写代码前先读） |
| Rating、OP、解禁、底板、排行榜、定数、群体样本等游戏规则 | `docs/GAME_RULES.md`，代码集中在 `src/domain.js`；改规则时两处和测试一起改 |
| 视觉、主题、弹窗层级、必测视口与用户态 | `docs/UI_DESIGN_SYSTEM.md` |
| 出图与独立 Chromium 渲染服务 | `docs/RENDERER_OPERATIONS.md` |
| 测试站（`dev`）与正式站的发布步骤 | `docs/DEV_SITE.md`；部署记录与回滚见 `docs/DEPLOYMENT_RECORDS.md`，自建部署见 `README.md` |
| 曲库更新（国服 / 国际服 / 日服） | `docs/CATALOG_UPDATE.md`，发布清单 `src/releases.json` |
| `dx:*` 开发与调试工具 | `docs/DEV_TOOLKIT.md` |
| 当前状态：未决事项、已知问题 | `DEVELOPMENT_PROGRESS.md` |
| 各版本说明 | `CHANGELOG.md`。文件很长，只读顶部最近几条，更早的用搜索定位 |
| 历史资料（只供查背景，不代表当前需求或状态，也不再新增） | `docs/requirements/`、`docs/reference/`、`docs/archive/`（v264 及以前的基线见其中的 `BASELINES.md`） |

## 开工

- 先 `git fetch origin main`，看 `DEVELOPMENT_PROGRESS.md`；改 `src/` 前运行 `npm run dx:doctor` 核查工作区（新检出或新 worktree 还没有构建产物，先构建，否则会报运行时缺失）。
- 功能是否已经实现，以当前源码和测试为准，不以历史聊天、旧需求或旧交接为准。
- `src/` 和 `CHANGELOG.md` 里有很大的文件和超长行，先搜索定位，再读需要的片段。
- 子代理、浏览器和测试进程的并行数量，以当前环境的资源和用户要求为限。

## Git 与授权

- **用户的禁止优先。** 用户在当前任务中明确禁止的操作（例如“先不要推送”），不得依据本文件、技能、记忆或任何默认授权绕过，直到用户解除。
- **授权以任务意图为准**，在授权范围内不必逐步询问：
  - 普通开发任务：可以提交、推送自己的功能分支、创建 PR、触发 CI。
  - 用户要求合入：验证通过后可以合并进 `main`。业务改动合入后会自动部署正式站，合并前向用户说明这一点。
  - 用户要求部署上线：可以完成从开 PR 到合并的全过程，并核对线上 `/healthz` 与 `/api/build`。
  - 用户要求部署或更新测试站：可以推送共享的 `dev` 并核验测试站。其他任务不得发布测试站。
- **始终需要单独授权：** 手动运行部署类工作流、修改生产配置或数据、执行生产数据库迁移（正式部署的工作流不执行迁移，「部署上线」不包含这一步）。
- **不强制推送，不改写或丢弃他人的提交。** 同步 `main` 时，未推送的分支可以 rebase，已推送的分支用 merge；解决冲突时保留对方的全部改动。
- 功能分支从最新的 `origin/main` 建立。推送前和合并前各 `git fetch origin main` 一次，主分支有更新就先同步，再重跑受影响的检查。
- 不要在本地对生产运行 `wrangler deploy`（自建实例除外）；正式部署只走 `.github/workflows/deploy-prod.yml`。

## 版本与发布记录

- **只有会改变线上站点的改动才升版本。** 只动文档、测试、CI 或开发工具，且 `npm run dx:fingerprint` 报告构建产物一致的，不升版本，也不写 CHANGELOG，说明写在 PR 里。这类合并不触发正式部署（`deploy-prod.yml` 的 `paths-ignore`，约束见 `docs/ENGINEERING.md` 第 1 节）。
- 开发过程中不升版本，准备合入 `main` 时才运行 `npm run version:bump -- "<标题>"`。脚本对比 `origin/main` 顺延版本号，同步 `package.json`，并在 `CHANGELOG.md` 顶部生成条目模板。`VERSION.json` 是唯一手改的版本来源，`build-info.json` 由构建生成。
- 合并前 `main` 又有新版本时，重新运行 `version:bump`，把原条目内容移入新条目并删去旧标题，再重新构建与校验。
- 发布说明只写在 `CHANGELOG.md` 该版本的条目里（变更、验证、部署、已知限制）。
- 尚未发布的进展写在 PR 里；未决事项和已知问题在 `DEVELOPMENT_PROGRESS.md` 原地更新，不按版本追加。
- 交付时向用户说明改动前后的差别、验证结果、部署状态和已知限制；发版时附版本号。

## 安全边界

- 不提交密钥和私有数据：`.env`、`deploy/cloudflare/wrangler.prod.jsonc`、API Token、R2 / OAuth / Bot 密钥、服务器 SSH 私钥、Tunnel Token、数据库文件、个人隐私数据。推送前检查暂存的改动。
- 不提交构建产物，清单以 `.gitignore`「Generated build artifacts」一节为准，CI 会拒绝。发行包不包含账号库、密钥和令牌。
- `deploy/cloudflare/wrangler.jsonc` 是脱敏模板，保留全部绑定结构与 Strict JSON，测试与 CI 直接解析；生产配置由部署工作流从 Secret 还原。
- 数据库迁移只做增量无损修改，考虑兼容和备份，规则见 `CONTRIBUTING.md` 2.4 节。R2 桶 `SOCIAL_IMAGES` 保持私有，数据库备份不含其中的图片。
- v47 基线包 `backups/v47/CHUNI_RECORD_v47_complete.zip` 不入库，本机有这份文件时原样保留，不覆盖。旧站由用户自行发布。

## 出图与界面的底线

- 图片模板只有一套绘图实现（`src/` 的 Canvas 2D 引擎与 `src/render-registry.js`），不另建第二套；不重新引入 Cloudflare Browser Rendering。
- 渲染改动由 GitHub Actions 和签名清单自动发布，不需要登录服务器。
- 界面贴合 CHUNITHM X-VERSE-X，优先使用项目已有的游戏素材。排版简洁高效，不做不必要的换行与折行，不写宣传腔文案，不加冗余功能。
- **菜单层级**：下一级弹窗叠放在上一级之上，关闭时逐层退回并保留上一级状态。
- **多比例设备适配**：界面改动按规范覆盖必测视口，并同时核查游客态与已登录态。
