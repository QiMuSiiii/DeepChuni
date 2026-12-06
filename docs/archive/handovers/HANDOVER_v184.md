# DeepChuni v184 交接与验证记录

- **版本**：`v184`（2026-12-02）
- **生产 Worker**：`8244d3f3-c431-4ab8-ae6e-7af580fbcb2a`（回滚 `v183`：`c372d649-830f-45eb-a64b-70983ff849d9`）
- **三端 SHA-256**：`3a3c528ef47df39ac73d44dd4df79ba322adaf46135a16373e36e427979a07bc`
- **D1 迁移**：无
- **线上双域名核验**：`docs/validation/v184/online-check.json`

## 改动文件清单
- `src/qqbot132.js`：`qq132Rates` 默认由 `[3]` 改为 `[0,1,2,3,4]`（全难度），有显式 `difficulties` 时按所选难度过滤；输出标题与行内难度徽章同步适配。
- `tests/qqbot132.mjs`：更新达成率默认全难度断言，并新增 `sssp 14.9 mas` 与 `sssp 15 ult` 显式难度筛选测试。
