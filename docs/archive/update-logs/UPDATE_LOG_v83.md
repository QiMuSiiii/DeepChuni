# DeepChuni | 深度推分 v83 更新说明

**发布日期**：2026-11-13  
**线上地址**：<https://deepchuni.xyz>（Cloudflare Workers Version `1ccc2aa6-8ceb-4071-9970-4dda3ff47cc9`）

## 核心更新

### 1. 个人主页单行快捷工具栏 + 完整工具箱弹窗（首屏直达「下一步目标」）
- **收起多行工具面板**：移除 `#homeNextGoals` 上方原先占屏的「推分与工具箱」多行按钮网格，让用户打开个人主页即可在首屏直接看到「下一步目标」推分卡片，无需下滑。
- **单行 3 快捷 + 工具箱入口（`#homeQuickBar`）**：卡片下方仅保留紧凑单行工具条，左侧固定显示 **3 个常用快捷工具**（默认：`推 Rating` / `补 OP` / `随机`），右侧为小型 `🧰 工具箱` 按钮。
- **全部工具集中弹窗（`#toolboxDialog`）**：点击 `🧰 工具箱` 展开包含全站 9 项功能的磨砂玻璃网格卡片（`推 Rating`、`补 OP 建议`、`随机抽曲`、`好友查分`、`成长记录`、`收藏品进度`、`定数变化`、`导出名片`、`许愿箱`），同时修复工具箱调用 `成长记录`/`收藏品进度` 时透传当前玩家 `sourceId`。
- **自定义首页快捷 3 项**：工具箱底部内置第 1～3 位下拉槽位与防重复对调逻辑，支持持久化至浏览器 `localStorage['chuni-home-shortcuts']` 并可一键恢复默认。

### 2. 计算器、群体样本与页脚全量毛玻璃化（消除大白板）
- 重构 `src/interface83.css` 覆写 `.feature-page`、`#calculatorPage`、`#communityPage`、`.calcpanel`、`.table-scroll`、`.record-table`、`.record-end` 与 `.footer` 在 `X-VERSE-X` 及 `MATE` 双主题下的实心白色底板，全部统一为柔和通透的半透明毛玻璃层。

### 3. 群体样本首屏直达数据 + 状态栏换行修复
- **`chunirec 统计`（`src/community.js`）**：将详尽口径与更新时间长段文字折叠进 `.community-help-fold`（默认收起），顶部压缩为精简头部与双行筛选栏，打开即直接呈现前排谱面数据表（移动端首屏表格顶部 `y=582px`）。
- **`本站自愿样本`（`src/features.js`）**：保留顶部紧凑 Rating 区间条，将参与授权表单与说明收敛至 `#communityParticipateFold` 折叠卡（默认收起并实时显示当前数据源提示 `#communityFoldHint`），打开即直达筛选与样本结果（`y=407px`）。
- **状态提示防竖排**：为 `#communityDataSourceNote` 的提示文本增加 `<span class="pill-copy">` 与弹性换行约束，修复窄屏下玩家名逐字竖排问题。

### 4. 页脚文案与按钮边界修复（`src/page.html` / `src/interface83.css`）
- 精简页脚描述为「支持落雪与水鱼同步」，调整 `.footer-actions` 换行与胶囊边距，消除 `320px～390px` 移动端下「落雪查分器」「使用说明」左右边缘裁切。

## 校验与发布
- **测试套件**：`node scripts/test.mjs` — **62/62** 组全部通过（含新增 `tests/v83_features.mjs`）。
- **浏览器回归**：`interface71-browser.mjs`、`lxns79-browser.mjs`、`fish77-browser.mjs` 全部通过，`verify-release.mjs` 三端运行产物一致（SHA256 `0bb5bb5a55309e2508792bd760bcf85ef9179d325894f089708c69dbbf1bb67d`）。
- **线上生产验证**：已在 <https://deepchuni.xyz> 实测通过 `/api/build` (`v83`)、首页快捷栏与工具箱、计算器与无裁切毛玻璃页脚、群体样本首屏直达与双主题视觉截图验证（详见 `docs/validation/v83/`）。
