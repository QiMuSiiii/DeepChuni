# DeepChuni 更新日志 · v118

- **版本**：`v118`（基线 `v117`）
- **发布日期**：`2026-11-22`
- **线上部署**：Cloudflare Worker `deepchuni` (`https://deepchuni.xyz`)
- **Cloudflare Version ID**：`a924789b-19f3-4ffa-99cd-a5717ed504d3`（回滚基线 `v117`：`4ed429f8-dc8d-4f4e-ab03-0693242bddc4`）
- **三端一致性 SHA-256**：`9b00e67c22864aa7818f727e1fde4c4a3a4a3d7fca0078e6278785d2c737c729`
- **静态产物修订**：`appRevision: 5114cfe9de9e512a` / `cssRevision: 1127b15632922e43` / `interfaceRevision: 9b80d5a3bcb6f16d`
- **回归验收**：`109/109` 组全量回归通过；桌面 `1440×900` & 移动 `390×844` 共 18 个核心场景（含 `动效 OFF` 与弹窗）自动化白块扫描 **0 white slabs**，`X-VERSE-X` 与 `MATE` 零回归。

---

## 本次重构重点：`PARADISE LOST` 全面黑曜石深色玻璃视觉重构（彻底消除全站大白背景卡片）

针对 `v117` 中 `PARADISE LOST` 暗色故障涂鸦壁纸上各功能区仍沿用大块乳白卡片、与暗黑赛博主题割裂的问题，`v118` 将 `body[data-art-theme="paradiselost"]` 升级为 DeepChuni 首套旗舰级 **深色烟熏黑曜石玻璃（Smoked Obsidian Glass × 霓虹翡翠绿 `#34f5b5` × 皇家紫 `#b57cff` × 酸性荧光青黄 `#e6f028`）** 视觉体系：

### 1. 全站令牌与基础控件暗黑化（`src/design-system114.css`）
- 为 `body[data-art-theme="paradiselost"]` 启用 `color-scheme: dark`，重构全部 `--ds-*` 与 `--glass-*`（`--glass-surface` / `--glass-card` / `--glass-pill` / `--glass-pill-active` / `--glass-gold`）及 `--ui-*` 变量，彻底消除 `interface82.css` 银白磨砂按钮/下拉框泄漏。
- 原生 `<select>` / `<option>`、文本输入框、按钮、筛选胶囊（`.filterpanel`）、底栏 `.record-end` 与链接胶囊统一升级为深色黑曜石渐变底 + 翡翠细边 + 高亮 `#eef7f6` 字色。

### 2. 八大核心页面与全部 15+ 弹窗零白块重构
- **OVER POWER 控制台（`#achievementConsole`）与分类 OP 折叠卡（`.composite-folder`、`LV 15+` / `LV 15`）**：全面改为深色烟熏黑曜石通透玻璃卡与翡翠顶边；将残留的 `X` 水印替换为单枚低饱和 `PL` 水印；OP 百分比升级为翡翠-天蓝-霓虹紫发光渐变；达成标记/评级分布格、凹槽进度条轨道及 `ALL SS / ALL FC / ALL SSS+` 金属铭牌全面暗黑化。
- **统计数据与同分强弱雷达（`#communityPage`）**：桌面端数据表（覆盖 `interface85.css` 的 `#f8fbff` 表头/行背景）与移动端响应式卡片（覆盖 `interface86.css` 蓝白卡）全面黑曜石化，配套深凹 MAX/SSS+/SSS/SS+/SS 比率格、亮紫难度徽标及深色 `.radar-metric108` 4 格指标。
- **乐曲成绩 / B50、侧边栏、版本进度、计算器与排行榜**：桌面侧边栏 `.profile` 与 `.accountlink`、`.scorecard`（保留亮金 SSS 与霓虹彩虹 SSS+ 发光字色）、`#comboQueryPanel107`、`.calcpanel`、`.trophy-card` / `.title-song`、无底板排行榜行及 15+ `<dialog>`（含 `#shareExportDialog` 页头、控件栏与预览台）全部完成黑曜石深色适配。
- **保留 SEGA 原生五档底板质感**：个人主页与排行榜中已装备的 `银底 / 金底 / 白金底 / 虹底` 完整保留原生金属斜切光面与深色高对比文字及按钮，仅对 `无底板`（`possession-none` / `board-none`）与外围面板采用深色黑曜石风格。
- **移动端精简渲染与 `动效 OFF` 零动画同源**：`mobile-render104` / `webview-render101` / `lowmotion` / `prefers-reduced-motion: reduce` 同步适配静态黑曜石瓷面（确认运行中动画 `0` 个、横向溢出 `0px`）。

### 3. `PARADISE LOST` PNG 导出海报深色同步（`src/share-export.js` / `src/level-export99.js`）
- 将 `SHARE_EXPORT_THEMES108.paradiselost` 导出画布的曲目卡片、分组标题条、状态胶囊、底栏与等级分数列表卡片底条同步升级为黑曜石深色玻璃；同步适配深色背景下的发光 SSS/SSS+/Rating 梯度色、`1J`/`削除`/`FCn` 霓虹深色微标，以及 `无底板` 玩家导出名片的暗黑底板样式（同时修正 Profile 名片 4 格成就数使用 `bs.ink` / `bs.muted`，确保在亮色金属底板上同样清晰锐利）。
