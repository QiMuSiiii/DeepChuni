# 更新日志 v174

日期：2026-12-01  
基线：`v173` → `v174`  
部署状态：已上线（Cloudflare Worker `14ed9ebe-f301-4589-9f98-12cdd17310d6`，无 D1 迁移）

## 本次变更内容

### 1. 实验性「简洁版界面」与低显眼工具箱开关
- **保持经典 11 主题默认零改动**：未开启简洁版时，`html[data-ui-style]` 不设置，经典界面的背景、顶栏、侧栏、主题切换与全部既有交互完全不变。
- **工具箱底部低显眼入口**：在 `src/evolution.js` 的 `openToolboxDialog` 内调用 `window.DeepChuniCleanUI174?.mountToolbox(...)`，仅在「推分与工具箱」弹窗最底部新增虚线分隔的「实验性」区块与「简洁版界面」切换开关（使用原生 `<input type="checkbox" switch>` + 降级开关实现，不放入主顶栏、主标签栏或首页快捷 3 项）。
- **随时无损切回与状态同步**：简洁模式左侧栏/抽屉底部常驻「返回经典界面」按钮；偏好持久化至 `localStorage`（`chuni-ui-style` 与 `chuni-clean-scheme`），支持跨标签页 `storage` 同步及 `?ui=clean` / `?ui=classic` 预览参数，严格遵守 `script-src 'self'` CSP（零内联 `<script>`）。

### 2. 参考落雪（LXNS）工作台的清晰信息架构与鲸鱼娘标识
- **鲸鱼娘品牌图标**：左侧栏与移动端抽屉品牌区使用 `/theme/avatar-blue-whale-reference`（鲸鱼娘）作为图标。
- **桌面端 252px 固定分组侧栏**：上方展示紧凑玩家名片（头像、昵称、Rating、段位与切换按钮），中间按「主要视图（8 项）」与「常用功能（8 项）」清晰分组，底部固定保留 `浅色 / 深色 / 自动` 三态色彩模式切换与「返回经典界面」。
- **移动端原生左滑抽屉**：`≤ 1023px` 自动隐藏桌面侧栏并在 54px 极简顶栏展示汉堡菜单按钮，采用原生 `<dialog>` + CSS Scroll Snap + `IntersectionObserver` + 滚动驱动遮罩渐隐（含 JS 降级），支持手势滑动、点击遮罩与 `Escape` 关闭。
- **首页 4×2 常用功能入口矩阵**：在简洁版个人主页中新增 8 张高频功能入口卡片（全部乐曲成绩、B50 分表、推 Rating 建议、补 OP 建议、待打清单、分数与 OP 导图、高清谱面查看、乐曲情报与工具）以及 7 项扩展快捷入口。

### 3. 保留柔和静态底板颜色与浅/深双色全站重构
- **调淡且纯静态的 5 档底板**：在个人主页 `.player-home.compact-profile` 与排行榜 `.lb-row107` 上完整保留 `无底 / 银底 / 金底 / 白金底 / 虹底` 5 档底板色，将高饱和渐变与强金属高光调淡为低饱和度柔和静面色调（分别针对浅色与深色模式独立调校），并彻底关闭扫光、旋转光环及所有背景动效。
- **全 8 视图浅/深双色高对比度与移动端零溢出**：覆盖个人主页、乐曲成绩、分类 OP、收藏品进度、统计数据、计算器、排行榜、小游戏与全部弹窗，移除成就控制台巨型 `X` 水印与外层光晕，修复移动端 390px 下主页 OP 文案重叠与成绩工具栏折行溢出问题。

## 变更文件
- 新增：[src/clean-ui174.js](src/clean-ui174.js)、[src/clean-ui174.css](src/clean-ui174.css)、[tests/v174-clean-ui-browser.mjs](tests/v174-clean-ui-browser.mjs)
- 修改：[src/page.html](src/page.html)、[src/evolution.js](src/evolution.js)、[scripts/compose.mjs](scripts/compose.mjs)、[VERSION.json](VERSION.json)、[VERSION.txt](VERSION.txt)
- 构建产物：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs`（三端 SHA-256 `0578f0925f934b2a4626e2c7c5ed0ec15adeac3e920769d5ecd2a7e264092106`）

## 验证结果
- `scripts/validate-artifact.mjs` & `scripts/verify-release.mjs`：PASS
- `tests/v174-clean-ui-browser.mjs`：PASS（经典默认态、工具箱实验开关、鲸鱼娘图标、柔和静态底板、浅/深色切换、`color-scheme` meta 同步、移动端 390px 抽屉与零溢出、无损切回经典）
- `tests/qqbot132.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs`：全部 PASS
- 双域名线上验活（`https://deepchuni.xyz` & `https://deepchuni.qimusi.workers.dev`）：全部 HTTP 200，`version: "v174"`，详见 [online-check.json](docs/validation/v174/online-check.json)

## 已知限制
- 简洁版界面仍标注为实验性功能；部分深度二级工具弹窗（如曲库图表/导图预览）沿用原有功能表单逻辑，后续可根据玩家实测反馈继续微调细节间距与配色。
