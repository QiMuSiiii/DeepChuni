# v287 更新日志 · 未解禁全量解锁与重算联动、底板切换修复及侧栏与排行榜滑屏优化

日期：2026-12-12，基线：v286

## 变更

1. **全量玩家未解禁列表重置为全解禁状态**
   - 引入未解禁重置纪元 `OP_LOCKS_RESET_EPOCH = 287`（`src/domain.js`、`src/score-server.js`、`src/refactor.js`）：所有在 v287 前保存于云端 `sources.preferences` 或浏览器 `localStorage` / IndexedDB 的旧 `opExcludedSongs`、`opExcludedCharts`、`opUnlockedSongs`、`opUnlockedCharts` 自动清空为全解禁状态，无需破坏性 D1 迁移；玩家在 v287 及之后重新勾选保存的未解禁设置正常持久化。
2. **勾选未解禁时玩家 OP 与理论 OP 重算联动（区分落雪/直连同步榜单与非同步源）**
   - 主页 `renderHome()` 恢复采用受手动未解禁控制的 `metrics?.op`：勾选未解禁曲目或单难度谱面后，分子（玩家 OP）与分母（理论 OP）、达成率及下一档差额同步重算；落雪 / 直连账号下一行「显示超越之力」继续原样展示同步数值。
   - 服务端 `computeCnStandardMetrics107`、`buildLeaderboardRoster108` 与 `PATCH /api/sources/:id/preferences` 同步联动：落雪 / 直连具有同步超越之力时，排行榜继续按落雪 / 直连给出的同步总 OP、OP% 与底板排序及展示，不受个人未解禁勾选影响；水鱼等无同步超越之力的数据源在修改未解禁设置后自动重算 `cnOp`、`cnOpMax` 与 `cnOpPct` 并刷新榜单缓存。底板资格核验始终不因手动排除谱面而放宽。同步更新 `docs/GAME_RULES.md` 与主页说明弹窗。
3. **修复手动切换底板（如金底切银底）不生效问题**
   - 修复客户端 `preferences()` 与 `render-runtime-shim.js` 中直连账号 `netBoard272 || ...` 无条件覆盖用户手动选择的低档位底板、以及演示档案未标记 `demoBoardManual` 的问题。
   - 修复服务端 `PATCH /api/sources/:id/preferences` 与 `POST /api/sources/:id/verify-board` 在 `CONDITIONAL_UNLOCK_ENABLED=false` 时将已同步底板（直连 NET 资料框底板、落雪同步底板）错误下压至 `none` 的问题；支持在已解锁最高底板范围内自由切换金底、银底、无底板并跨刷新持久化。
4. **侧边栏重构、OP 排行榜分段切换按钮与全站卡片排版优化**
   - 替换侧边栏顶部孤立同步时间框为「SSS+ / AJ / 已游」三项实时速览指标与不折行的「切换档案 / B50 分表」双快捷按钮；移除侧边栏角色卡下方冗余 2×4 预设头像网格（`#partnerPicker`），替换为角色系列 / RANK 信息胶囊及规整双按钮（「角色图鉴 / 分类进度」）。
   - 重做 OP 排行榜「总 OP / OP%」一键分段胶囊切换器（`.lb-op-switch`），与左侧「整点刷新」胶囊等高对齐，支持各主题（X-VERSE-X、MATE、PARADISE LOST、清爽皮肤）一键切换并保持无障碍与自动化选择兼容。
   - 修复中等桌面宽度（761–1140px）下顶栏主导航页签右侧裁切、`#constantTools` 定数下拉框将「中二节奏2027」截断为「中二节奏2」，以及主页「下一步目标」卡片将数值与 `OP` 孤行折行的问题。
5. **滑动卡顿与白块闪屏治理**
   - 移除排行榜行 `.lb-row107`、分类进度夹 `.composite-folder` / `.categorycard`、统计页表格行及首屏成绩卡的 `content-visibility: auto`，消除快速滑动时的白块闪屏与表格列宽抖动（保留 13 张以后的长列表成绩卡延迟渲染）。
   - 移除桌面端 `#communityPage` 残余的 8 处 `backdrop-filter: blur(...)`，并在滑动期间（`body.is-scrolling227`）暂停排行榜称号扫光与星芒动画、将新入视口行的称号跑马灯宽度测量推迟至滑动停止后批量执行，消除滑动中同步强制回流。

## 验证

- 协作与构建指纹：无冲突合入合作方 v286（`3632a7d`），运行 `npm run dx:fingerprint` 核对变更段、`node tests/build-fingerprint.mjs` 通过。
- 结构债务门禁：`node scripts/debt-check.mjs` 通过（`versionedFiles: 335/335`，`cssImportant: 19339/19366` 净减 27，`cssNotIdHack: 11213/11233` 净减 20，`testExclusions: 34/34`，`frontendOverrides: 59/59`）。
- 三端构建一致性：`npm run build:cloudflare`、`npm run package:selfhost`、`node scripts/verify-release.mjs`、`npm run dx:doctor` 通过。
- 自动化测试：新增无版本号语义化回归测试 `tests/unlock-board-ui-browser.mjs` 通过；单元与浏览器回归测试通过。
- 多视口巡检：验证 320×568、375×812、812×375、768×1024、1024×768、1440×900 及 `dx:ui` 三主题无横向溢出、无文字截断与孤行折行。

## 部署

- 无 D1 数据库结构迁移。

## 已知限制

- 站内「玩家 OP」在全解禁默认状态下按站内曲库与定数表计算，若与游戏内 NET 主页「显示超越之力」因定数或解禁曲差异存在细微差值，落雪 / 直连账号仍以第二行同步「显示超越之力」为准。
