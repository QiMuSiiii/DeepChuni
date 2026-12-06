# DeepChuni v213 交接记录

- **线上版本**：`v213`（2026-12-04）
- **生产 Worker**：`6ba23bfe-4335-466a-a1bb-892be9766dec`（回滚：`v212` `9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`）
- **三端 SHA-256**：`9e8fe80505d751bff14bac7007736de6a434635f308ea016e0afef761af132d0`
- **D1 迁移**：无

## 变更文件

- `src/level-export99.js`、`src/share-export.js`、`src/polish164.css`：为「分数列表导出」底栏零增行加入 `[☑ 仅计入 OP]`（按 `playerOPContributionRows101` 过滤、头部与每段展示范围 OP% 与实得/上限 OP、卡片显示单谱 OP），并为「导出 OP 进度长图」新增「指定定数范围 OP」与超紧凑 3 列/2 列排版（零冗余换行）。
- `src/qqbot-render150.js`、`src/qqbot132.js`、`src/qqbot149.js`：`qq150BrowserOpReport` 支持 `constRange` 自定义定数范围拆分，QQ 机器人新增 `op 14.5-15.2`（含免 `@`）与 `fs 14.5-15.2 op`。
- `tests/v213-const-range-op-export.mjs`、`docs/validation/v213/online-check.json`：完整桌面/移动 UI 紧凑度、PNG 渲染与 QQ 单元回归和线上核验记录。
