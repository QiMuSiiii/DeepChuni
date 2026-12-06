# DeepChuni v201 交接记录

- **线上版本**：`v201`（2026-12-03）
- **生产 Worker**：`852d679e-f992-4613-92a8-07183ff73344`（回滚：`v200` `5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65`）
- **三端 SHA-256**：`6683f47fee230fb59cac30eebb29ea13f57b595885e98f23508bdc6d28971b9d`
- **D1 迁移**：无（保留 `v199` 无损表及 `MP_ROOMS_DO` Durable Object）

## 变更文件

- `src/page.html`、`src/refactor.js`、`src/features.js`、`src/evolution.js`：恢复经典 8 主标签（`个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度 / 统计数据 / 计算器 / 排行榜 / 小游戏`），移除 `#pillarSubnav200` 与 `#studioPage200`（`goto('studio')` 兼容回退至个人主页并打开工具箱）。
- `src/chunk-loader198.js`、`src/insights198.js`、`src/server.js`：彻底移除「一念之差 · 血压榜」；「劲敌 1v1 踩头」「公开个人展柜」仅保留在「工具箱」末尾（许愿箱前）；移除个人展柜与劲敌弹窗全部输入框 `placeholder`，将 `/u/{handle}`、`404`、`@handle`、`（handle）` 等代码腔文案改为自然中文。
- `src/clean-ui174.js`：将皮肤切换界面技术词汇改为自然中文，继续保留单骨架零 `MutationObserver` 极简换肤能力。
- `tests/v201-classic-8tabs-cleanup.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`：新增/更新回归验收测试，线上核验记录见 `docs/validation/v201/online-check.json`。
