# v272 更新日志 · 主页显示超越之力与直连 NET 底板

日期：2026-12-10，基线：v271（`ab6d5e4`）

## 变更

- **显示超越之力**（`src/refactor.js`、`src/evolution.css`）：同步行改为「显示超越之力：数值 (百分比)」，与「玩家 OP」同在一个框内、同一字体字号（两行都用 `.player-op-value`，外包 `.op-lines272`）。取代 v267 的「NET 同步 · … OP · …% · 底板」小字行。
- **玩家 OP 不计解禁条件**（`opRowsIgnoringUnlock272`，`profileScopedMetrics().opAll`）：主页分子分母计入全部已上线谱面，忽略解禁锁定与手动排除；说明弹窗同步改写，去掉「已排除未解禁」一项。
- **直连主页底板 = NET 底板**（`netSyncedBoard272`）：`effectiveUnlockedBoard108`（网页与出图运行时）和 `preferences()` 在直连账号取到 NET 底板时直接返回该底板。
- **窄屏**：≥ 361px 时两行保持单行（覆盖 theory.css ≤ 560px 的纵向排列）；≤ 360px 保持原纵向排列，避免与百分比重叠。

## 验证

- `tests/v267-synced-op.mjs`：`netSyncedBoard272` 只认直连且带 `boardSource: 'profile'` 的底板；`opRowsIgnoringUnlock272` 让锁定谱面进入分子分母、不改原数组。
- 本地 dx:dev（演示档案注入直连 NET 数据）：320×568、360×740、375×812、390×844、812×375、768×1024、1024×768、1440×900 无横向溢出、无截断、不与百分比重叠；清爽、PARADISE LOST、MATE 主题通过。
- 构建、`dx:doctor`、单元测试见 PR。

## 部署

合并后由 GitHub Actions 自动部署。

## 已知限制

- 「玩家 OP」与 NET 理论上一致，但定数或曲库差异仍可能造成小差异，以「显示超越之力」为准。
