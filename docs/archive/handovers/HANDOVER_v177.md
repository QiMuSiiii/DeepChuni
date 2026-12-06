# DeepChuni v177 交接与验收记录

## 1. 版本与部署基线
- **当前版本**：`v177`（2026-12-01，基于 `v176`）
- **三端一致性 SHA-256**：`5e59112530e062d895e5ffb6b16509ecf6ea6638f5e0981854b64ebe8b4fb8ba`
- **生产 Worker Version ID**：`66b37e3a-56e8-468c-8691-d2e8cb4542e8`
- **回滚基线（`v176`）**：`901ce3bb-d602-4b41-82f3-42ae2193c960`
- **D1 数据库迁移**：无

## 2. 改动文件清单
- `src/clean-ui174.css`：
  - 移除简洁暗色模式对 `.rating-extreme` / `.rating-label-extreme` 的单色浅紫覆写，完整还原经典版暗色 CHUNITHM 官方 Rating 全梯度色阶（覆盖全底板、侧栏与排行榜）；
  - 为简洁暗色模式排行榜全 4 榜与 `.lb-my-banner107` 补齐 4× `:not(#_)` 高对比白字、亮副文、暗色排名/等级/角色名/评级胶囊与 SSS+/AJC 渐变；
  - 统一简洁模式子标签激活色。
- `scripts/repair-song-metadata177.mjs`：新增全曲库乐曲元数据幂等纠错脚本（四源交叉核验）。
- `src/catalog-24000.json` / `src/deleted-songs-jp.json` / `src/history-snapshots.json` / `src/chartle-slices151.json`：全库 1,993 首 BPM、截断/错位/占位谱师与物量全面纠错补全。
- `tests/v174-clean-ui-browser.mjs`：新增暗色主页 Rating 经典梯度回归断言。
- `VERSION.json` / `VERSION.txt` / `DEPLOYMENT_STATUS.json` / `CHANGELOG.md` / `DEVELOPMENT_PROGRESS.md` / `AGENTS.md` / `docs/requirements/CURRENT_REQUEST.md` / `docs/validation/v177/online-check.json` / `UPDATE_LOG_v177.md` / `HANDOVER_v177.md`。

## 3. 验证清单
- [x] 全库 0 缺失 BPM、`Ascension to Heaven` (`200`) / `赤壁、大炎上！！` (`200`) / `ゴーストルール` (`210`) / `妖怪ですから` (`180`) / `鳥の詩` (`START”ＡＩＲ”`) / `Zitronectar` (`1206`) 自动化断言
- [x] Playwright 移动端暗/浅主页经典 Rating 与 5 档真实模拟排行榜截图目视验收
- [x] 25 屏暗色对比度 + 4× CPU 性能审计（0 异常，0 运行动画，116ms 滚动）
- [x] `v174-clean-ui-browser` / `v159-encyclopedia` / `v162-mate-charts-browser` / `qqbot132` / `v151` / `v164` / `verify-release` 全通过
- [x] Cloudflare Workers `--keep-vars` 无损部署 + 双域名实测 + `npm.cmd run dx:online`
