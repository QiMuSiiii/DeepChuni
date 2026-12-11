# CHUNITHM 计算规则（唯一说明）

本文件是站内 Rating、OVER POWER、底板、FULL CHAIN 与区服版本规则的唯一说明。代码实现集中在 `src/domain.js`（单谱公式在 `src/app.js` 的 `rating()` / `power()`），回归测试见 `tests/v265-stats-ssot.mjs`。规则变更时同时更新本文件、`domain.js` 和测试。

核验来源（2026-12-10）：wikiwiki「レーティング」「OVER POWER」；SEGA 公告 [7435](https://info-chunithm.sega.jp/7435/)（OP）、[13218](https://info-chunithm.sega.jp/13218/) / [13399](https://info-chunithm.sega.jp/13399/)（MATE PLUS / 虹 FULL CHAIN）、[1042](https://info-chunithm.sega.jp/1042/)（Rating 颜色）；chunithm.sega.com（国际服）；落雪查分器 API 文档（FullChainType）。

## 评级

| 评级 | 最低分 | 评级 | 最低分 |
|---|---:|---|---:|
| SSS+ | 1,009,000 | S | 975,000 |
| SSS | 1,007,500 | AAA | 950,000 |
| SS+ | 1,005,000 | AA | 925,000 |
| SS | 1,000,000 | A | 900,000 |
| S+ | 990,000 | BBB / BB / B / C / D | 800,000 / 700,000 / 600,000 / 500,000 / 0 |

唯一实现：`GRADE_TABLE` / `gradeOf()` / `gradeLabel()`。理论值 1,010,000 = AJC。

## 单谱 Rating（定数 c）

- SSS+（1,009,000）及以上：c + 2.15（封顶）
- SSS → SSS+：c + 2.00，每 100 分 +0.01
- SS+ → SSS：c + 1.50，每 50 分 +0.01
- SS → SS+：c + 1.00，每 100 分 +0.01
- S → SS：c，线性（990,000 = c + 0.6）
- A → S：900,000 = c − 5，线性到 S
- 更低按 wiki 分段线性，500,000 为 0，结果不小于 0

单谱值先向下截断到 0.01 再求和。

## 玩家 Rating

VERSE 起 = (Best 30 旧曲 + New 20 新曲) ÷ 50，两框不重叠；旧曲新增 ULTIMA 不进新曲框。各区服新曲框：

| 区服 / 定数版本 | 定数 | NEW 20 |
|---|---|---|
| 国服 中二节奏2027（24527，默认） | X-VERSE-X | X-VERSE + X-VERSE-X |
| 国服 中二节奏2026（23026） | VERSE | LUMINOUS PLUS + VERSE |
| 国服 MATE / XVX / XV / VERSE 预览 | 对应版本 | 单版本（与日服一致） |
| 国际服（默认 MATE 25000） | MATE | MATE |
| 日服（MATE 25000；MATE PLUS 预留未启用） | MATE | MATE |

未知历史定数不借用其他版本的值，缺失时标记为部分结果。

## 单谱 OVER POWER

- S 以下：Rating（截断到 0.01）× 5
- S → SSS：Rating × 5 + 灯加成
- SSS 及以上：(c + 2) × 5 + 灯加成 + (score − 1,007,500) × 0.0015
- 灯加成不叠加：FC 0.5，AJ 1.0，AJC 1.25
- 理论值：(c + 3) × 5（`chartMaxOp()`）

每谱 OP 先按 0.005 向下量化，再选代表并求和；总值显示时截断到 0.01。不要先把单谱四舍五入到两位再求和。

## 玩家 OP

- 每首歌在普通难度 0–4 中只取实际 OP 最高的一张；理论上限独立取最高的一张（两者可以是不同谱面）。
- 排除：WORLD'S END、删除曲、未上线谱面、未解禁谱面、定数未知的谱面（分子和分母同时排除）。
- 「OP 构成」：只让实际贡献玩家 OP 的代表谱面参与分类点灯、评级和进度；唯一判定 `isChartCountedInPlayerOP`。

## 解禁

**当前口径（2026-12-10 决定）：暂不区分是否解禁。** 所有已上线的国服曲目和谱面（含地图 / 连扉曲、全部 ULTIMA）都计入 OP、OP% 与底板；只有未到上线时间的内容不计入。开关为 `src/domain.js` 的 `CONDITIONAL_UNLOCK_ENABLED`（当前 `false`）。

开关打开后适用下列规则（已实现并有测试，待以后启用）：OP 与底板只算已解禁的谱面。

- 通常解禁（无条件开放）的谱面对所有玩家都算已解禁：没打过按 0 分计，理论值计入 OP 分母，底板判定视为不达标。国服所有已上线曲目的 MASTER 都是通常解禁。
- 需要条件解禁的谱面：地图 / 连扉 / 课题曲（整首，`src/releases.json` 中的 `defaultLocked`），以及国服全部 ULTIMA（按谱面，`withUltimaUnlock266`）。玩家打过且分数超过 950,000 才算已解禁；否则不计入 OP 的分子、分母和底板判定。
- 个人主页还会读取玩家在「未解禁谱面管理」中的手动解禁 / 排除；排行榜不读取这些个人设置，所有人按同一规则计算。
- 唯一判定：`chartOPLocked`（`src/domain.js`），服务器排行榜（`computeCnStandardMetrics107`）与主页共用。

## OP% 颜色（官方）

白 < 70% ≤ 银 < 80% ≤ 金 < 90% ≤ 铂 < 95% ≤ 虹。唯一实现：`opPctTier()`。

## 底板（Rating 底板）

都需要：Rating ≥ 16.00，且所有已解禁（见上文「解禁」）的 MASTER / ULTIMA 谱面都已游玩并达到对应评级。未解禁的谱面不影响底板。

| 底板 | OP% | MATE 前（国服） | MATE 起（国际服 / 日服） |
|---|---:|---|---|
| 银 | — | 全谱 S | 全谱 S |
| 金 | 97.5% | 全谱 S+ | 全谱 S |
| 铂 | 99.0% | 全谱 SS | 全谱 S+ |
| 虹 | 99.5% | 全谱 SSS | 全谱 SS |
| 虹（極，MATE PLUS） | 未官方公布 | — | 仅预留 |

唯一判定：`computeEarnedPossessionBoard108`（`src/domain.js`），即「计算值」的底板；排行榜显示的底板见下文「排行榜」。

## 同步值与计算值

- **同步值**：NET（直连同步）或落雪原样给出的底板、OP、OP%，只在玩家登录游戏游玩后才更新。落雪取 `rating_possession`、`over_power`、`over_power_progress`（百分比，已用真实账号核对）；直连从 NET 主页解析超越之力（国服为文字「显示超越之力 117266.96 (98.84%)」），存于 `player.net`；NET 底板取玩家资料框 `box_playerprofile` 的背景图 `images/profile_<档位>.png`（`normal` = 无底板，`silver` / `gold` / `platina` / `rainbow`；国服铂底已用真实账号核对，文件名与日服 / 国际服相同），称号背景 `honor_bg_*` 不是底板；识别不出的文件名记为未知，改用计算值。水鱼和文件导入没有同步值。唯一实现：`syncedPlayerStats`（`src/domain.js`），写入 `summary_meta.synced`。
- **主页显示**（v272）：「玩家 OP」= 当前 OP / 国服全部已上线谱面的理论 OP，不考虑解禁条件和手动排除（`opRowsIgnoringUnlock272`）；其下一行「显示超越之力」为同步值原样（NET 主页的数字与百分比）。直连账号的主页底板直接采用 NET 底板（`netSyncedBoard272`），不受计算底板与个人底板偏好影响；NET 底板未知时按原规则。
- **计算值**：本站按当前国服曲库重算的 OP、OP%、Rating 与底板（本文件上述规则）。
- 主页在站内计算的「玩家 OP」下方另起一行显示同步值。

## 排行榜

- OP 榜默认按当前曲库计算的总 OP 排序，也可按同步 OP%（落雪 / 直连的「显示超越之力」；无同步值时用计算值）排序。Rating 榜按计算 Rating 排序。
- 总 OP 榜有同步值时显示同步的底板、OP 和 OP%。百分比榜按同步 OP% 排序并显示该百分比；无同步值时使用计算值并标注为计算 OP%。玩家主动装备更低的底板时显示该底板。
- 新内容上线（国服 07:00 UTC+8）后，每小时的定时任务统一分批重算全部已验证数据源，再重建排行榜。

## FULL CHAIN

落雪口径：`fullchain2` = 金，`fullchain` = 铂，`fullchainrainbow` = 虹。排序 金 < 铂 < 虹（`FULL_CHAIN_ORDER`）。虹 FULL CHAIN 自日服 MATE PLUS 起才有（自己 AJ 且同难度或更高难度的对手也 AJ），国服与国际服尚无。FULL CHAIN 不影响 Rating 与 OP。

## 区服与上线时间

区服配置唯一来源：`REGION_PROFILES`。国服在公告日 07:00（UTC+8）上线，国际服在公告日 07:00（JST）上线，日服在导入数据后立即生效。曲库更新流程见 `docs/CATALOG_UPDATE.md`。

## 群体样本

- 混合 B50 拟合按已填充的谱面取平均（站内指标，不是游戏 Rating）。
- 社区分桶以 0.5 Rating 为一档。
- 样本资格（v258 起）：除手动传分（`manual`）与 CSV 导入外，所有数据源都纳入，包括部分记录、开发者模式和任意归属标签的 JSON 导入（日服 JSON 按日服 MATE 谱面计算）；用户可撤回自己的样本（`sample_opted_out`）。同一玩家（好友码；水鱼用户名不区分大小写）只保留最近一次同步的数据源，已验证身份的来源不会被 JSON 导入顶替（`src/server.js` `updateSample`）。
