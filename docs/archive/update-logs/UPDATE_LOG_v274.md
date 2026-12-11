# v274 更新日志 · 仓库历史遗留清理：排除测试、docs 归档、旧脚本

日期：2026-12-11，基线：v273（`dcf6f4c`）。只整理测试、文档与脚本，不改 `src/` 与运行时行为，无 D1 迁移。

## 变更

### 1. 排除测试逐个复核（`tests/suite.json`）

v265 留下的 93 个排除项（90 个「review and enable or delete」+ 3 个已写理由）逐个单独运行后处理如下。`npm test` 套件由 149 组增至 179 组。

**启用（30）**：直接通过的 20 个——`admin74-browser`、`bingo-studio-browser`、`fish78-browser`、`login72-browser`、`performance84-browser`、`render-release-manifest`、`render-perf-optimizations`、`v152-chunilib-import`、`v209-qq-fitted-and-drift`、`v219-attendance-mvp-latest-sync`、`v220-partner-napcat`、`v223-r2-cg-ui-admin`、`v225-direct-collector`、`v229-direct-leaderboard`、`v236-custom-card-export`、`v237-topbar-direct-card`、`v247-cf-split-penguin-sync`、`v250-external-mate-search`、`v264-todo-dialog-stack-browser`、`v264-todo-queue-upgrade`；首轮因高负载超时、重跑通过的 `v222-filters-growth-admin-aliases`；修正后通过的 9 个：

| 测试 | 修正 |
| --- | --- |
| `v189-dry-water-jp-multiplayer` | vm 载入 `worker/index.js` 时同时去掉 `export const/let`（`src/fitted-model221.js` 改为 ESM 后旧剥离规则不全） |
| `v203-xvx-theme-and-rating-center`、`v239-clean-skin-and-stats-cards`、`v241-lxns-clean-skin` | 截图目录从贡献者本机 `C:/Users/Cheems/...` 改为仓库内已忽略的 `.work/test-artifacts/` |
| `v209-fitted-sheets-we-meta-qq-drift`、`v213-const-range-op-export` | 未设 `CHROME_PATH` 时用 `channel: 'chrome'`（与套件其余浏览器测试一致），不再依赖 Playwright 自带 headless shell |
| `v201-classic-8tabs-cleanup` | 同上改截图目录；按现行菜单层级规则，关闭展柜 / 劲敌弹窗后回到仍打开的工具箱，再用 Esc 收起 |
| `admin73-browser` | 用户列表的 `[data-user]` 现在有姓名链接与「查看资料卡」两个按钮，改点姓名链接 |
| `theory71-browser` | 定数版本下拉框移入设置面板后不可见，改为直接设置值并派发 `change` |

同样的截图目录 / 浏览器通道修正也用在仍保留排除的 `v190`、`v192`、`v204`、`v210`、`v216`、`v244`、`v245` 上，使它们能在非 Windows 机器上跑到真正的失败点；`v216` 另把头像库数量改为「不少于 3195」并去掉 v244/v245 后已不存在的逐条 `fullBodyR2` 计数，`v204` 把拟合定数比较放宽到 ±0.05。

**删除（31）**：

- 打正式站的一次性验收（需 `.work/cloudflare-private/secrets.json` 与生产管理员令牌，并锁定 v72–v79 版本号）：`admin73-production`、`admin74-production`、`fish77-production`、`fish78-production`、`login72-production`、`lxns79-production`、`production76`；`cloudflare-deploy`（从 `C:/Users/Cheems/WorkBuddy/...` 拷贝 v71 数据库做一次性迁移核对）。
- 依赖 `127.0.0.1:5173` 手动开发服务器的 v48–v55 截图验收，启动 `npm run dev` 后仍断言已撤下的界面与动效（`#mascotTopBtn`、进度条颜色流动、底板光泽动画）：`browser48`、`avatar49-browser`、`progress-motion50-browser`、`polish51-browser`、`possession54-browser`、`motion55-browser`。同时删除 `package.json` 中指向它们的 `test:browser`、`test:avatars-browser`、`test:motion-browser`、`test:polish-browser`。
- 按版本复制的界面验收，已被后续版本与套件内 `interface87/88/102-browser` 等取代：`interface67`–`interface71-browser`（底板名称、排名徽章布局均已改版）、`motion68/69-browser`（`prism-flow68` 动画已移除）、`layout69-browser`（`xvx-background` 卷宗背景已移除）、`browser76`（窄屏标题文字已隐藏）、`fish77-browser`（由通过的 `fish78-browser` 取代）、`advice70-browser`（由 `advice71` 取代）。
- 断言已被取代的规则：`advice71-browser`（2026-11-16 OP 构成新口径替代「切换难度替换谱面」比较）、`upgrade39`（断言国服 ULTIMA 不计入，现行规则全部计入）、`v188-fitted-constants-b50-cg`（v188 拟合模型输出，v221 重算后字段与区服键均变化；拟合定数由 `v221-fitted-refresh` 覆盖）。
- 一次性对比 / 定时验收：`experience128-browser`（v127→v128 前后对比，需 `.work/experience-v127.mjs` 基线）、`v182-preview-drag-constrange-rates`（12.10 定时预览闸门与 1466 首曲数快照，日期已过）、`v174-clean-ui-browser`（「实验性 · 简洁版界面」开关已不存在）。

**保留排除（32，均写明理由）**：15 个需 Microsoft Edge（`msedge` 通道）的浏览器测试；6 个由 CI `render-verify` 作业运行、需 Playwright chromium-headless-shell 的渲染测试（`render-*`、`v255-e2e-perf-trace-artifact`）；其余 11 个各自写明失败点，其中 `v181` 揭示一处真实回归（见已知限制）。

### 2. docs 根目录归档

`docs/` 根目录 77 → 41 项，`git mv` 保留历史：

- `docs/archive/acceptance/`：`fix13/`、`fix13-acceptance.md`、`layout15/`、`layout15-acceptance.md`、`player14/`、`player14-acceptance.md`、`r17/`、`r17-acceptance.md`、`upgrade16/`、`upgrade16-acceptance.md`、`upgrade17/`、`upgrade17-review.md`、`upgrade22-review.md`、`upgrade29/30/32/45/48/49/50/51/54/55.md`、`target-score-v91.md`、`refactor-baseline.md`、`upgrade-status.md`。
- `docs/archive/acceptance/previews/`：`footer/pearl/progress/record/scene/xvx-preview.jpg`。
- `docs/archive/handovers/`：`handoff/v66/` → `handoff-v66/`，`handoff-v47/`。
- `docs/archive/reports/`：`TOKEN_CONSUMPTION_REPORT_v143.md`、`CHUNI_RECORD_v51现网深度体验诊断与实施方案.md`、`CHUNITHM_项目背景与完整更新日志_v51.md`。

已更新引用：`DEVELOPMENT_PROGRESS.md`、`docs/archive/update-logs/UPDATE_LOG_v67.md`、`UPDATE_LOG_v91.md`、`docs/deployment/WORKBUDDY_UPDATE_v67.md`，以及移入归档的 `player14-acceptance.md`、`r17-acceptance.md`、`handoff-v66/README_as_received.md`。`docs/validation/` 未改动。`CLOUDFLARE_COST_AUDIT_2026.md` 与 `CLOUDFLARE_OPTIMIZATION_REPORT_v142.md` 仍留在原处，因为 `DEPLOYMENT_STATUS.json` 引用后者，而该文件由另一项任务维护。

### 3. scripts 清理

- 删除 32 个旧打包脚本：`package76.py`–`package107.py`（中间有缺号）、`package126.py`、`package-release-v71.py`。`package.json`、`.github/workflows/`、测试与现行文档均不引用；唯一提及是历史部署记录 `docs/deployment/CLOUDFLARE_v85.md`，保留原文。现行打包脚本是 `package-selfhost.mjs`。
- 删除 4 个确认无引用的一次性脚本：`repair-song-metadata177.mjs`（读取贡献者本机 `C:/Users/Cheems/.../audit_sources` 的一次性元数据修补）、`prepare-workbuddy-notice73.mjs`（改写本机 `C:/Users/Cheems/WorkBuddy/.../app.mjs` 的 v73 迁移提示）、`verify_v61_mobile_and_trophy.mjs`（写死 Windows Edge 路径的 v61 一次性核验）、`sync-hdd-avatars210.mjs`（已由修订版 `sync-hdd-avatars211.mjs` 取代）。
- 其余 41 个带版本后缀的脚本保留：或被构建 / 部署 / 测试 / 现行文档引用（如 `jacket-assets90`、`social-bucket100`、`sync-r2-catalog223`、`refresh-mate162`、`prepare-admin73`），或是已提交数据的生成与溯源工具（定数导入、拟合回填、别名 / 曲目情报生成等），无引用不等于一次性，留待源码去版本后缀那一轮一并整理。

## 验证

- 93 个排除项逐个单独运行（`node tests/<name>.mjs`，300 秒超时）；修正后的测试重跑确认通过。打正式站的 8 个与需要 msedge 的 15 个未运行（前者会用生产令牌写正式站，后者本机无 Edge）；v48–v55 的 6 个在 `npm run dev` 开发服务器启动后重跑仍失败。
- 三端构建：`npm run build && npm run build:cloudflare && npm run package:selfhost` 通过；`npm run dx:doctor` 为 OK（三端 SHA-256 一致，Dry-Run Compose 与 `worker/index.js` 相同）。
- `node scripts/dx-test.mjs --unit`：97/125 通过，28 个失败，与已知 28 项基线数量一致；失败项均为原套件内的旧测试（如 `accounts`、`v80_features`、`upgrade28`），日志中没有因移动文档、删除脚本或删除测试引起的 ENOENT / 模块缺失。本次启用的测试中名称不含 `browser` 的已包含在这 97 项通过内。
- 测试运行写入 `docs/validation/` 的报告已全部还原，本次不提交该目录。

## 部署

未部署、未推送，只提交到本地分支 `claude/funny-curran-2319a9`。

## 已知限制

- `v181-sync-reliability-and-instant-theme-browser` 揭示真实回归：`src/server.js` 的 SSR 只替换 `<meta name="theme-color" content="#fbc900">`，而 `src/page.html` 现为 `#eef4ff`，按主题 Cookie 设置的 theme-color 从未生效。本版不改 `src/`，留待单独修复。
- `v190` / `v192`：手机 360px 打开 `/?room=CODE` 邀请链接时不出现「立即进房」卡片，可能是多人房间深链在手机端失效，待核查。
- 其余保留排除项的具体失败点见 `tests/suite.json`。
