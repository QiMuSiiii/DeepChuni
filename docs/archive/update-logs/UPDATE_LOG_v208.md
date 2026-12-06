# DeepChuni v208 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v207 → **v208**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `a311d85e-832d-4a3a-aba2-acd042556601`（回滚基线 v207 `b84a77e3-e43e-4744-8aca-afa38a6315a2`）
- **三端一致 SHA-256**：`6f335f9dbf2c42b19fdaa4adc9e67c959451a14a218593e7f129c2852395d3f7`
- **数据库迁移**：无 D1 迁移

## 变更内容

- **基于 DeepChuni 站内 D1 真实分层玩家样本重算 107 张删除曲拟合定数**（`src/fitted-constants188.json`）：
  - 在不依赖被屏蔽外部快照的前提下，直接对 DeepChuni 生产库 `leaderboard_charts107` 关联 `samples.rating_band` 执行只读聚合（提取 1,794 张国服在库锚定谱与 107 张有真实样本的删除曲 `MAS / ULT / EXP ≥ 12`）；
  - 使用玩家段位控制的多阈值岭回归（5 折 CV 中位误差 `0.306`）联合分档陈旧成绩去偏（消除删除曲因成绩冻结 1–3 年导致的整体高估偏差）与经验贝叶斯收缩（`w = n / (n + 18)`），将全部 107 张有真实站内成绩的删除曲由纯官方定数升级为真实统计拟合值：
    - `2391:3 刃渡り2億センチ(TV edit)`（`n=153`）：`14.60 → 15.03`
    - `2039:2 ]-[|/34<#! EXP`（`n=73`）：`14.00 → 14.44`
    - `2039:3 ]-[|/34<#! MAS`（`n=53`）：`14.90 → 14.77`
    - `2481:3 Love Cheat!`（`n=165`）：`13.60 → 13.10`
    - `2483:3 未来への咆哮`（`n=150`）：`11.90 → 11.41`
    - `2464:3 Sad Creature`（`n=100`）：`12.90 → 13.37`
    - `2445:3 Night Spider`（`n=78`）：`13.10 → 13.55`
    - `2173:3 怪物`（`n=101`）：`12.50 → 12.83`
    - 其余无站内样本的旧框体删曲继续沿用 1,602 对 PAVA 现代标尺平移先验；既有 2,365 张在库与 WE 拟合条目零改动。

## 验证结果
- `tests/v204-visual-theme-export-fixes.mjs`、`tests/v203-xvx-theme-and-rating-center.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上核验见 `docs/validation/v208/online-check.json`。
