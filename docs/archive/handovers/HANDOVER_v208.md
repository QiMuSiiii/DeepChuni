# DeepChuni v208 交接记录

- **线上版本**：`v208`（2026-12-04）
- **生产 Worker**：`a311d85e-832d-4a3a-aba2-acd042556601`（回滚：`v207` `b84a77e3-e43e-4744-8aca-afa38a6315a2`）
- **三端 SHA-256**：`6f335f9dbf2c42b19fdaa4adc9e67c959451a14a218593e7f129c2852395d3f7`
- **D1 迁移**：无

## 变更文件

- `src/fitted-constants188.json`：基于站内 D1 真实分层玩家样本（1,794 张锚定谱标定 + 分档陈旧成绩去偏 + 经验贝叶斯收缩 `k=18`）升级 107 张有真实样本的删除曲拟合定数（如 `刃渡り2億センチ 15.03`、`]-[|/34<#! EXP 14.44 / MAS 14.77`、`Love Cheat! 13.10`、`Sad Creature 13.37` 等，既有在库与 WE 条目零改动）。
- `tests/v204-visual-theme-export-fixes.mjs`：同步 `v208` 删除曲实测统计拟合值断言，线上核验见 `docs/validation/v208/online-check.json`。
