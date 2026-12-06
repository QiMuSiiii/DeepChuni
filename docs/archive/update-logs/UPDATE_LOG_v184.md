# DeepChuni v184 更新日志

日期：2026-12-02

## 核心更新
- **QQ 机器人查询各种达成率改为默认全难度（BAS–ULT）并支持自选难度**（`src/qqbot132.js`）：
  - **变更前**：`sss / sssp / aj / ajc / fc / ssp / ss / sp / s` 未写难度时仅统计 `MASTER`。
  - **变更后**：默认统计 **全部普通难度（BAS / ADV / EXP / MAS / ULT）**，标题显示 `全难度` 并在每行紧凑标注谱面难度徽章（单定数如 `[MAS]` / `[ULT]`，等级/区间如 `[ULT 15.3]`）；用户仍可自由附加单难度或多难度筛选（如 `sssp 14.9 mas`、`sssp 15 ult`、`sss 14.5-14.9 mas+ult`、`aj 14 红+紫`）。

## 验证与部署
- 通过 `tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`verify-release.mjs` 与 `dx-doctor --dry-compose --online`；
- 三端一致 SHA-256：`3a3c528ef47df39ac73d44dd4df79ba322adaf46135a16373e36e427979a07bc`（无 D1 迁移），已部署生产 Worker `8244d3f3-c431-4ab8-ae6e-7af580fbcb2a`（回滚 `v183`：`c372d649-830f-45eb-a64b-70983ff849d9`）。
