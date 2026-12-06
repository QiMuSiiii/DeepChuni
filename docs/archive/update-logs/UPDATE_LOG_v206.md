# DeepChuni v206 更新日志（含 v205 连续迭代）

- **发布日期**：2026-12-04
- **版本基线**：v204 → v205（`69e39de3-a8fd-4132-b67f-38d9fc829ca0`）→ **v206**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `4737f61a-852d-4530-a453-f4f4c713bf8c`（回滚基线 v205 `69e39de3-a8fd-4132-b67f-38d9fc829ca0`）
- **三端一致 SHA-256**：`4bad782c1b91a34f30880bb727d07b1ab23dcb025ad1fc23b862b5c5d5a0c5a5`
- **数据库迁移**：无 D1 迁移

## 更新内容

### 一、v205：X-VERSE-X 全站风格彻底统一 + 306 张 WE 多级兜底拟合 + 拟合 B50 纳入 WE 专属「终末」标签
1. **X-VERSE-X 主题风格与全站其余 10 套官方主题彻底统一**（`src/theme-xvx203.css`）：
   - 移除深海军蓝按钮，改为与 `CRYSTAL / MATE / LUMINOUS / SUN / NEW` 一致的**亮色冰晶青绿高光主按钮**（`#d8fff5 → #86e3ff → #a5d8ff`，深海蓝高对比文字 `#0c2448`）及亮色磨砂 `X-VERSE-X` 徽章；
   - `X` 水印尺寸、位置偏移、色度与无投影风格严格对齐全站规范（`clamp(156px, 20vw, 276px)`、`right: -0.02em`、`top: 0.02em`、`rgba(14,165,233,0.13)`、`text-shadow: none`、`skew(-9deg)`）。
2. **全部 306 张历史/在库 WE 谱面多级兜底拟合查找**（`scripts/backfill-legacy-we-fitted204.mjs`、`src/fitted-constants188.json`、`src/domain.js`、`src/encyclopedia158.js`、`src/chart-viewer151.js`、`src/qqbot-render150.js`、`src/qqbot132.js`）：
   - 在拟合表新增紧凑 `wo`（原曲 ID+属性 / 原曲 ID，290 键）与 `wt`（归一化曲名+属性 / 曲名，295 键）索引，覆盖全部 306 张 `sdvxin` 历史与在库 WE（包括 `Air [狂☆4] 15.25`、`Gate of Fate [改☆3] 15.12`、`Gate of Fate [敷☆4] 15.47`、`《本能》 ～ ReCoda [半☆3] 15.16`）；
   - 无论成绩来自落雪、水鱼、Chuni-Net JSON、CSV 或谱面查看器，均按 `id:5 → 原曲ID+属性 → 原曲ID → 曲名+属性 → 曲名 → 星级先验` 多级 100% 命中，并在谱面查看器同步显示 `WORLD'S END · 拟合 XX.XX`。
3. **拟合 B50 自动纳入 WE 谱面并赋予专属「终末」标签**（`src/features107.js`、`src/app.js`、`src/polish164.css`、`src/share-export.js`、`src/domain.js`）：
   - 查询拟合 B50（未显式限定常规单难度时）自动纳入已游玩 WE 谱面；
   - WE 谱面不套用干货/水分，统一采用独立紫玫色 **`终末 狂☆4` / `终末 WE`** 徽章与 `we` 独立占比段（网页 + 导出长图一致）。

### 二、v206：补全全部删除曲拟合定数 + 拟合 B50 自动计入删除曲（不打干货/水分标签）
1. **补全全部 286 张删除曲常规谱面拟合定数**（`scripts/backfill-deleted-fitted206.mjs`、`src/fitted-constants188.json`）：
   - 覆盖 282 首 `deleted-songs-jp.json` 日服削除曲及国服/国际服删除曲的全部 `MAS`（282）+ `ULT`（2）+ `EXP ≥ 12`（2），拟合表总条目由 **`2,365 → 2,651`**（既有 2,365 条及 `wo/wt` 零改动）；
   - 132 张旧框体时代（`PARADISE LOST` 及以前 `≤ 15500`）删曲按 1,602 对跨时代官方定数 PAVA 0.25 档平移表（`5-fold MAE 0.1624`）准确校准至现代 `NEW/XVX/MATE` 定数标尺；154 张新框体删曲结合 chunirec 多阈值统计与最后官方定数标定（如 `0:3 天体観測 9.00`、`417:3/4 Redo 12.80/13.70`、`908:3 God knows... 12.50`、`2039:3 ]-[|/34<#! 14.90`、`2391:3 刃渡り2億センチ 14.60`）。
2. **拟合 B50（网页 + QQ 机器人）自动纳入删除曲且不打干货/水分标签**（`src/features107.js`、`src/domain.js`、`src/app.js`、`src/encyclopedia158.js`、`src/polish164.css`、`src/share-export.js`、`src/qqbot132.js`）：
   - 网页端 `computeComboB50Rows107` 在拟合模式下自动合并 `getDeletedRows107()` 删曲成绩，QQ 机器人 `拟合b50` 自动切为含删除曲曲库（`cn_all / jp_all / intl_all`）；
   - 删除曲在拟合 B50、歌曲详情与导图中均**不打干货/偏硬/偏水/水分标签**，改为独立的暖灰金 **`删曲`** 徽章与 `del` 独立占比段，不污染干货/水分占比统计。

## 验证结果
- `tests/v204-visual-theme-export-fixes.mjs`（含 `v205`/`v206` 全部断言与 X-VERSE-X 桌面/移动截图复检）、`tests/v203-xvx-theme-and-rating-center.mjs`、`tests/v201-classic-8tabs-cleanup.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、`tests/qqbot132.mjs` 全部通过；
- 三端构建校验 `verify-release.mjs` 与双域名线上核验 `docs/validation/v206/online-check.json` 全部通过。
