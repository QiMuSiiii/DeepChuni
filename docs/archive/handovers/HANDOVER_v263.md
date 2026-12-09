# DeepChuni v263 交接记录

- **线上版本**：`v263`（2026-12-10）
- **生产 Worker**：`75b24cc8-67fc-419e-97ee-048917365f29`（回滚：`v262` `8b079e69-0edc-4d0e-8685-53edba97bf1f`）
- **三端 SHA-256**：`bff3abf68cf9aea7a3f1c0706adfd6354e3b114ef60c8312bfbe896c19ea98c8`
- **D1 迁移**：无

## 变更

- `deploy/cloudflare/admin-console.mjs`
  - 从 `app.mjs` 引入 `computeCnStandardMetrics107`。
  - 新增 `POST /api/admin/console/op/repair`：管理员鉴权、按 `{ offset, limit }` 分批读取 `lxns` / `fish` / `direct` 数据源，重算 `cnOp`、`cnOpMax`、`cnOpPct`、`cnRating`、`earnedBoard` 并写回 `summary_meta`，写入 `admin_audit`。
- `tests/v259-cn1210-lock-and-board-verify.mjs`
  - 新增「已删除曲加入成绩集后分子分母均不变」断言。
- 数据修复
  - 全量重算 **920** 个数据源；删除曲（含 2823 テトリス）同时从分子与分母移除。
  - 清理并重建整点排行榜快照。

## 关键结果

| 玩家 | 修复前 OP | 修复后 OP | 修复前 OP% | 修复后 OP% | 底板 |
|---|---:|---:|---:|---:|---|
| Rayix | 117,329.63 | 117,243.63 | 99.94% | 99.86% | 虹 |
| Koroyo | 116,969.68 | 116,883.96 | 99.63% | 99.56% | 虹 |
| nyto21 | 115,981.27 | 115,895.77 | 98.79% | 98.72% | 金 |
| 2759983778（AOI） | 115,053.27 | 115,053.27 | 98.00% | 98.00% | 金 |

## 运维

- 重算命令示例（需要管理员 `chuni_session` 或 `chuni_admin` Cookie）：
  `POST /api/admin/console/op/repair`，body `{"offset":0,"limit":10}`，循环使用返回的 `nextOffset` 直到返回空数组。
- 本次已执行 92 个批次（最后一批为空确认结束），共 920 个数据源。
- 该接口保留为后续曲库删除/定数变更后的管理员维护工具。

## 注意

- 当前 12.10 内容仍锁定；07:00 解锁后建议再跑一次维护接口或等待玩家同步，让新曲与 ULTIMA 进入 OP。
- 绝对 OP 现在与删除曲后的曲库一致；OP% 对「从未游玩删除曲」的玩家会上升约 0.073 个百分点，这是分子不变、分母减少 86 的正确结果。
