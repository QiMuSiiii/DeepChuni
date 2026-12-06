# DeepChuni v207 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v206 → **v207**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `b84a77e3-e43e-4744-8aca-afa38a6315a2`（回滚基线 v206 `4737f61a-852d-4530-a453-f4f4c713bf8c`）
- **三端一致 SHA-256**：`ab591a71d617b4a5d08d45c8c510766ad1fed9c5c7db2e86300ca0548dbd813b`
- **数据库迁移**：无 D1 迁移

## 修复与升级内容

1. **根治 74 张国服在库谱面缺失「站内」拟合定数（含《創造》《祈》《DA'AT》《神鳴》等）**（`src/fitted-constants188.json`）：
   - **根因**：`v188` 打包压缩拟合表时，当某国服谱面的 `站内 === 站外 === 混合` 精确相等到两位小数（如 `2461:3 《創造》 ～ Cries, beyond The End` 三版均为 `15.12`，站内实有 584 人样本），被折叠为单个整数 `1512`，导致 `fittedConstantEntry188()` 误判为 `extOnly: true`（显示「仅日服 · 站外统计」且缺失站内读数）；
   - **修复**：逐条对照站内统计表还原全部 **74 张**有真实站内样本的国服谱面为 `[site, ext, hyb]` 三元组（含 `2461:3 《創造》 15.12`、`1086:3 祈 15.57`、`2241:3 DA'AT 15.60`、`2838:3 神鳴 15.46`、`219:3 玩具狂奏曲 15.44`、`2161:3 POTENTIAL 15.41`、`63:4 Gate of Fate ULT 15.19`、`2441:3 空間創造理論 14.78` 等），严格保留 431 张真日服独有谱面为 `extOnly: true`，同步消除纯国服玩家游玩上述曲目被 QQ 机器人误判为日服的隐患。
2. **还原 X-VERSE-X 恢宏大气单字母 `X` 水印比例与位置**（`src/theme-xvx203.css`）：
   - 对照 `MATE` 单字母 `M` 水印原版规格，将 `X` 水印由误套三字母尺寸恢复为 **`clamp(260px, 35vw, 460px)`、`right: -0.06em`、`top: -0.07em`、`rgba(14, 165, 233, 0.145)`、`text-shadow: none`、`skew(-9deg)`**，与 `MATE` `M` 的恢宏气势和位置比例 100% 一致。
3. **全套演示档案补齐 WORLD'S END 游玩成绩**（`src/refactor-domain.js`、`src/refactor.js`、`src/evolution.js`）：
   - `buildDemo()` 为全部 8 档演示玩家自动生成贴合对应段位的 WE 游玩成绩（国服 52 张 / 日服 71 张，零影响常规 OP 与官方 Rating），演示状态下即可直接浏览 WE 成绩、查 WE 拟合定数并在拟合 B50 网页与长图中直观体验紫玫色 **`终末`** 标签。

## 验证结果

- `tests/v204-visual-theme-export-fixes.mjs`（含 `2461:3 《創造》`/`1086:3 祈`/`2241:3 DA'AT` 站内校验、演示账号 52 张 WE 成绩与拟合 B50 终末标签、`X` 水印 `460px` 恢宏尺寸及桌面/导图截图目视复检）、`v203`/`v201`/`v189` 与 `verify-release.mjs` 全部通过；
- 线上核验见 `docs/validation/v207/online-check.json`。
