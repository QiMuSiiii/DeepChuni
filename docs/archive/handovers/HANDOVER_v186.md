# DeepChuni v186 交接与验证记录

- **版本**：`v186`（2026-12-02）
- **生产 Worker**：`814a2d6e-7373-4dd4-9762-16b3496e0b8a`（回滚 `v185`：`829ac8ec-82b6-4d7e-94d2-bfcc5aa1f039`）
- **三端 SHA-256**：`5f7e2512684cc5d865e935c433cf1edc3847d524a8575c0a5d9f3ce3effdf617`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v186/online-check.json`

## 改动文件清单
- `src/qqbot132.js`：重构 `qq185BuildRatingBand`（按 `radarBandSpec106` 实现 `±0.05` 及个人 `+0.1` ChuniSupport 校准）、`qq185ResolvePlayerBand`（优先实算 `computeMixedB50Sample` 拟合混合 B50，修复 `player.provider` 字段读取）、`qq182LocalRateMap`（镜像 `loadGapRadarLocal106` 在 `sampleCount < 3` 时自动扩至 `±0.15`/`±0.50`）与 `qq132Command` 标题展示。
- `tests/v182-preview-drag-constrange-rates.mjs`：覆盖实算拟合 B50（无 `samples` 记录且区别于官方 Rating）、严格 `±0.05` 边界、`±0.15` 自动扩容与 `+0.1` CS 校准。
