# DeepChuni v185 交接与验证记录

- **版本**：`v185`（2026-12-02）
- **生产 Worker**：`829ac8ec-82b6-4d7e-94d2-bfcc5aa1f039`（回滚 `v184`：`8244d3f3-c431-4ab8-ae6e-7af580fbcb2a`）
- **三端 SHA-256**：`c471367d5468831a5af72b0f945bb2bc85d49c0263051fe99b19f44f15d03674`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v185/online-check.json`

## 改动文件清单
- `src/qqbot132.js`：新增 `qq185BuildRatingBand`、`qq185ParseRatingBandToken`、`qq185CsBandMap`、`qq185ResolvePlayerBand`；`qq132Options` 增强多段连写拆词与 `sameBand / ratingBandSpec / rateScopeExplicit / sourceExplicit` 解析；`qq182LocalRateMap` 与 `qq132Rates` 接入分段过滤，同分段严格默认仅站内，显式 `合并` 或 `日服 / cs / 仅站外` 切换。
- `tests/v182-preview-drag-constrange-rates.mjs`：新增 6 组同分段端到端断言。
