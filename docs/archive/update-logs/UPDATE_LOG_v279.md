# v279 更新日志 · OP% 榜按同步显示超越之力百分比排名

日期：2026-12-11，基线：v278（`09c5325`）

## 变更

- OP% 榜按 OP% 排序时，优先采用落雪 / 直连同步的「显示超越之力」OP%（`summary_meta.synced.opPct`）作为排名与显示值，不再使用站内重算百分比排名。
- 无同步 OP% 的数据源（水鱼、文件导入、旧摘要）继续使用站内计算 OP%，并在榜单标注「计算 OP%」；有同步值标注「同步 OP%」，悬停说明来源。
- 总 OP 榜仍按站内计算的总 OP 排序，显示同步底板与 OP / OP%；Rating 榜与底板规则不变。
- 榜单缓存前缀升到 `lb:v12`，旧快照在发布后自动失效重建；同步更新 `tests/leaderboard-refresh135.mjs` 的缓存键断言。无 D1 迁移。

## 验证

- 新增 `tests/v279-op-pct-synced-browser.mjs`：构造「高重算、低同步」与「低重算、高同步」两名玩家，确认 OP% 榜按同步值排序并显示；无同步值时回退计算值并标注；覆盖 6 个视口。
- `tests/v267-synced-op.mjs`、`tests/v276-op-ranking-browser.mjs`、`tests/v277-mobile-scroll-browser.mjs`、`tests/score67.mjs`、`tests/leaderboard-refresh135.mjs`、`tests/v80_features.mjs`、`v81_features.mjs`、`v83_features.mjs`、`v84_features.mjs`、`v85_performance.mjs` 通过。
- 三端构建、`npm run validate`、`node scripts/verify-release.mjs`、`npm run dx:doctor`、leaderboard 多视口 UI 巡检通过。
- 完整单元测试 `dx:test:unit`：123/123 通过。生产双域名 v279，OP% 榜首 99.86%（同步值）；375×812 / 812×375 页面无横向溢出。

## 部署

- 已推送 GitHub `main`（`2e6b1b4`）；Auto Deploy Production #51 部署成功（2026-12-11，artifact `deployment-record-48718507402-1`）。无 D1 迁移。

## 已知限制

- 同步 OP% 取决于落雪 `over_power_progress` / 直连 NET「显示超越之力」是否可用；缺失时只能显示站内计算值。
- 榜单为小时快照，发布后首批请求会重建缓存；`lb:v12` 与旧快照隔离。
