# DeepChuni v201 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v200 → **v201**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `852d679e-f992-4613-92a8-07183ff73344`（回滚基线 v200 `5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65`）
- **三端一致 SHA-256**：`6683f47fee230fb59cac30eebb29ea13f57b595885e98f23508bdc6d28971b9d`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **主菜单恢复经典 8 标签，清理多余子菜单与重复工坊页**（`src/page.html`、`src/refactor.js`、`src/features.js`、`src/evolution.js`）：
   - 顶层主菜单由 5 支柱恢复为熟悉的 **8 个经典标签**：`个人主页` / `乐曲成绩` / `分类 OP` / `收藏品进度` / `统计数据` / `计算器` / `排行榜` / `小游戏`；
   - 移除 `#pillarSubnav200` 第二层子菜单与 `#studioPage200` 重复工坊页，消除菜单排布杂乱感（同时保留 `v200` 单骨架极简清爽皮肤、OP 长图导出修复与性能拆包等底层优化）。
2. **排行榜去掉「劲敌 1v1 踩头」「公开个人展柜」按钮，收纳至「工具箱」并整理工具箱顺序**（`src/refactor.js`、`src/chunk-loader198.js`）：
   - 排行榜页恢复清爽纯粹的榜单展示（不再出现顶部「劲敌 1v1 踩头」「公开个人展柜」外露按钮）；
   - 「劲敌 1v1 踩头」「公开个人展柜」「今日出勤战报」统一收纳至「推分与工具箱」末尾（紧邻「许愿箱」之前），恢复原版顺手的高频工具排序。
3. **彻底移除「一念之差 · 血压榜」**（`src/chunk-loader198.js`、`src/insights198.js`）：
   - 移除工具箱入口、全局调用函数与 22.5 KB 血压榜分析/绘图代码。
4. **清理「公开个人展柜 & 劲敌隐私设置」及「劲敌 1v1 踩头」全部输入框提示字与代码腔文案**（`src/insights198.js`、`src/server.js`、`src/clean-ui174.js`）：
   - 移除「公开个人展柜 & 劲敌隐私设置」弹窗全部 4 个输入框（专属短链名、个人展柜签名、代表作筛选、代表作评语）以及劲敌添加输入框的 `placeholder` 占位提示字；
   - 替换所有带代码/术语的提示文案：`/u/{handle}` → 专属个人展柜链接、`立即返回 404` → `外部链接会立即失效`、`@handle` → `专属短链名`、去掉 `（handle）` 与 `yourname`、`纯 CSS 双层换肤` → `即时切换风格`。

## 验证结果

- `tests/v201-classic-8tabs-cleanup.mjs`：通过（桌面 1440px + 手机 390px/320px，经典与极简深色双皮肤，0 溢出，7 张截图人工复检通过）
- `tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`、`tests/v192-mp-host-controls-avatar-public.mjs`、`tests/qqbot132.mjs`：全部通过
- `scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose --online`：`[OK]`
- 线上双域名核验见 `docs/validation/v201/online-check.json`。
