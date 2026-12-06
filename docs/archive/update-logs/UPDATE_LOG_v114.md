# DeepChuni v114 更新日志

2026-11-21。基于线上 v113（`25d14fc6-48a8-47e2-9b3b-5fda83397cd7`）。

## 一、全站 Light Arcade Crystal 美术风格系统性重构（双主题统一）

- 新增统一设计令牌层 `src/design-system114.css`（挂载于 `scripts/compose.mjs` 样式链末位），将历代 48 个叠加样式表收口为统一的三层通透表面体系（L1 主面板 / L2 内容卡片 / L3 磨砂渐变控件）、圆角规范、焦环、等宽数字排版与双主题视觉语法（`X-VERSE-X` 苍穹棱镜晶透 / `MATE` 暖阳奶油波普）。
- **MATE 主题彻底去紫**：消除计算器副文案（`.calculator-result-detail`）、个人主页下一步目标、侧边栏辅助标签、统计项与弹窗中残留的 XVX 冷紫文本/边框色，全面统一为暖金橙棕体系。
- **专项视觉缺陷修复**：
  - 修复曲目卡片官方评级徽章 `.scoreline .rankimg` 因旧规则 `width: 81px; height: 17px; object-fit: fill` 导致的 `13.4%` 横向拉伸变形，恢复 SEGA 原生 `132:24 (5.5:1)` 严格比例（实测失真 `0%`）。
  - 修复桌面端个人名片 `B30 30/30 · N20 20/20（XV＋XVX）` 摘要被左列 `132px` 截断的问题（`src/interface95.css` 拓宽至 `minmax(185px, max-content)`）。
  - 修复版本进度页选中称号卡片（`.trophy-card.selected > span`）继承历史 `.selected span` 产生的三块白底套娃问题。
  - 修复移动端计算器 7 位分数输入（`1009000`）截断问题（改用 `0.85fr / 1.15fr` 双列均衡栅格 + 达成标记独占行，实测输入框宽 `177px`）。
  - 修复移动端「统计数据 → 外部数据」两行筛选下拉框文字被原生箭头裁切的问题（改用精简内联 SVG 指示箭 + 均衡列比，`全分段 / 全部难度 / 全部等级 / 玩家数` 完整可读）。
  - 桌面端单数据源/访客态 `#v105ScopeBar` 自动收拢为紧凑胶囊（`107px`），消除无效下拉与右侧留白，并在非曲库页面严格隐藏。
  - 保留全部既定视觉资产：五档拥有底板、放大主页称号、Legend 无框 8 特效、53px 排行榜与 5 曲/行双主题高清 PNG 导出海报。

## 二、B50 定数版本直选与严格历史曲目截至

- 在 B50 工具栏（`.records-actions88`）直接新增 `定数` 版本选择器（`#b50ConstantVersion114`：最新优先排列 `MATE / X-VERSE-X / X-VERSE / VERSE / LMNP / LUMINOUS`），桌面端与移动端同步可用，并与全局 `constantVersion`、云端偏好双向联动。
- 全链路落实严格历史版本曲目截至 `(r.chartVersion ?? r.version) <= scope.version`：
  - 覆盖 **官方 B50/旧版 B30**、**全曲混合 B30/B50 (`customBest`)**、**自定义分表 (`computeComboB50Rows107`)** 以及 **导出分表 PNG (`shareExportSelection`)**。
  - 选择如 `LMNP (22500)` 时，官方分表自动采用 LMNP 定数与旧版 B30 口径、过滤所有 `> 22500` 的新曲、同步收窄自定义分表「收录版本」选项，并在均值条旁展示独立 `截至 LUMINOUS PLUS` 版本标签（`混合 B50` 仍可按 LMNP 定数与严格 `<= 22500` 曲池计算 50 首）。

## 三、自定义分表快捷键折叠与交互逻辑修复

- **自定义分表快捷键折叠进多维组合**：默认将 `#comboQueryPanel107` 收拢为单行简洁栏（仅显示标题、提示、已生效条件胶囊与「展开多维组合」按钮）；9 枚快捷预设（`寸 / 名刀 / 纯鸟 / 1JUSTICE30 / AJ / 理论 / 东方 / V家 / 柠檬`）与 `30首 / 50首` 切换统一折叠在展开后的 `.combo-body107` 顶部。
- **「仅看纯国服」防冲突联动**：手动切换至非国服曲库或非 `24500` 定数版本时自动关闭 `pureCnOnly105`（`syncPureCnOff114`），避免按钮亮起但实际未过滤的状态冲突。
- **手工录入支持 `id = 0`**：修复 `src/server.js` 中 `POST /api/manual-scores` 的 `id < 1` 校验改为 `id < 0`，补齐对 `id = 0`（《天体観測》）手工录分的完整支持。

## 四、验证与部署

- 三端构建与校验一致（`worker/index.js`、`deploy/cloudflare/dist/server/index.js`、`deploy/standalone/worker/index.js`），运行时 SHA-256：`79b9fffd03a9ba57913673e16b4f0aa034e16a7dd577892226ffacc27b8195d8`。
- 全量 **109/109** 回归测试组全部通过（含更新的 `tests/v107_features-browser.mjs` 折叠预设与 LMNP 截至校验），并完成 `X-VERSE-X` & `MATE` 双主题 `1440px / 390px / 320px` 自动化断言与全视图逐张截图目视验收（`maxDistort: 0`、`toolbarOverlap: false`、全视口横向溢出 `0`）。
- 已发布至正式站 `https://deepchuni.xyz`：Cloudflare Worker 版本 ID `4c2019a7-b118-4f9e-b483-709a86dd9df7`（回滚基线 `v113`：`25d14fc6-48a8-47e2-9b3b-5fda83397cd7`），线上 `/api/build`、`/app.js?v=9f5aa65751ca18d5` 与 `/app.css?v=60a408ef4dd8f4ad` 核验全部 `200 OK`。无新增数据库迁移或 R2 变更。
