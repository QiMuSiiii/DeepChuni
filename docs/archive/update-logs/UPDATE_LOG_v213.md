# DeepChuni v213 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v212 → **v213**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `6ba23bfe-4335-466a-a1bb-892be9766dec`（回滚基线 v212 `9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`）
- **三端一致 SHA-256**：`9e8fe80505d751bff14bac7007736de6a434635f308ea016e0afef761af132d0`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **网页端「导出 OP 进度长图」新增「指定定数范围 OP」与超紧凑排版**（`src/share-export.js`、`src/qqbot-render150.js`、`src/polish164.css`）：
   - 报表类型新增「`指定定数范围 OP（自定义）`」，可直接填入任意小数定数区间（如 `14.5 – 15.2`），严格按「玩家 OP 构成」仅统计该范围内实际计入玩家 OP 的代表谱面（或切「全体难度全谱面」），输出含范围总 OP% 6 档进度的总览卡 + 逐 `0.1` 细定数拆分长图；
   - 同步收紧 `.is-op-report151` 弹窗控件为桌面 3 列紧凑网格 + 单行底栏（总高 `162px`，底栏 `34px`，移动 390px 2 列 0 溢出、无冗余换行）。
2. **网页端「分数列表导出」新增零增行 `[☑ 仅计入 OP]`，支持导出指定定数范围内计入 OP 的逐谱 OP 图**（`src/level-export99.js`、`src/share-export.js`、`src/polish164.css`）：
   - 在底栏左侧 `[☑ 拟合定数]` 旁并入 `[☑ 仅计入 OP]`（桌面底栏保持单行 `34px`、控件总高 `158px`，移动 390px 开关单行 `28px`、0 溢出）；
   - 勾选后严格按 `playerOPContributionRows101` 仅保留该定数范围/等级内实际计入玩家 OP 的代表谱面，头部展示「范围 OP 达成率 + 实得/上限 OP」，每条 0.1 分组条显示该定数段 OP 达成率，每张谱面卡片左上角清晰标注单谱 `OP`（满分红玫金边）。
3. **QQ 机器人同步支持 `op 14.5-15.2` 与 `fs 14.5-15.2 op`**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`）：
   - 支持群聊免 `@` 直接查询指定定数范围 OP 进度长图（`op 14.5-15.2` / `op 15.0` / `op 14.5-15.2 全谱`）与仅计入 OP 的逐谱成绩长图（`fs 14.5-15.2 op` / `fs 14+ 计入op`）。

## 验证结果
- `tests/v213-const-range-op-export.mjs`、`tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v209-qq-fitted-and-drift.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上实测见 `docs/validation/v213/online-check.json`。
