# DeepChuni | 深度推分 完整更新总日志（对比 v84 → v85）

- **对比基线**：`v84`（`CHUNI_RECORD_v84_complete.zip`，Cloudflare 版本 `5c683f2f-faf8-4735-9fe1-60dafbfcce1b`，前端修订 `f4b3a660a102f3b1`，界面修订 `904b14f54e43cb31`，运行程序 SHA256 `7edac247ca348c1258e212803fa63b6a1fec87211ee2dbb87c8d511179a3bce9`，`64 / 64` 回归测试）
- **当前终版**：`v85`（`CHUNI_RECORD_v85_complete.zip`，Cloudflare 版本 `fcf18b9a-00c8-422e-8592-9657f96e2cce`，前端修订 `455a035879617db8`，界面修订 `6363a1902930c9ac`，运行程序 SHA256 `da47bc68603f4be50e2624b4204a9af3ca84930a38360615d019b1ed3b02243f`，`65 / 65` 回归测试）
- **线上站点**：<https://deepchuni.xyz>（D1 数据库 `deepchuni-v71` 零迁移、零写入；发布前后账号/源数据/样本完整保留）
- **汇总日期**：2026-11-13

---

## 一、v84 → v85 版本指标总览对照

| 对比维度 | v84（基线） | v85（当前正式站） | 变化说明 |
| --- | --- | --- | --- |
| **Cloudflare Worker Version ID** | `5c683f2f-faf8-4735-9fe1-60dafbfcce1b` | `fcf18b9a-00c8-422e-8592-9657f96e2cce` | 无停机替换上线，保留历史版本用于回滚 |
| **运行程序 SHA256**（源码 / Cloudflare Worker / 独立版） | `7edac247ca348c1258e212803fa63b6a1fec87211ee2dbb87c8d511179a3bce9` | `da47bc68603f4be50e2624b4204a9af3ca84930a38360615d019b1ed3b02243f` | 三端产物继续逐字节一致 |
| **前端 / 界面修订号** | `f4b3a660a102f3b1` / `904b14f54e43cb31` | `455a035879617db8` / `6363a1902930c9ac` | `v85` 增量重构性能管线并修复 4 项界面/工具卡顿问题 |
| **自动化回归测试规模** | `64 / 64` 组通过 | **`65 / 65` 组通过** | 新增 `tests/v85_performance.mjs` 全项性能与回归断言 |
| **核心特效与双主题保留** | 保留 X-VERSE-X / MATE、42 个 `@keyframes`、流光/扫光与毛玻璃 | 完整保留双主题、所有关键帧与核心磨砂视觉，同时收敛模糊层与 CPU 重绘 | 兼顾美观与低负荷 |
| **视口实时 `backdrop-filter` 层数** | 单屏最高 `25–33` 层（OP 视图 13–16、B50 视图 30、全部成绩 25） | 统一收敛至 **`4` 层**（顶栏、`nav.tabs`、`#constantTools`、浮层/Toast） | 最高减少 **86.7%** 实时模糊重合成开销 |
| **静态资源与目录 HTTP 缓存** | `/app.js` 与目录查询接口 `no-store` | `/app.js?v=<rev>` `immutable` 一年；`/api/catalog/query` & `/api/aliases` `max-age=300`；`/api/catalog?fast=1` `max-age=60` | 移动端二次刷新传输量从 `4289.7 KB` 降至 `426.0 KB`（**-90.1%**） |
| **D1 数据库与线上用户数据** | `deepchuni-v71` 无迁移 | `deepchuni-v71` 零迁移、零写入；实测保留 `71` 账号 / `67` 源 / `12` 样本 / `19,821` 样本谱面 | 保存发布前 Time Travel 书签，密码与 OAuth 绑定完好 |

---

## 二、用户原话全收录（v84 发布后按时间顺序一字未改）

> 以下完整保留自 `v84` 上线后你在对话中提出的全部需求原话（含附带截图编号与本地时间 UTC+8），方便回溯每处改动的原始依据。

### 1. 第一阶段：全面性能诊断与带特效减负（2026-11-13 16:14:47）

- **用户原话**：
  > @[c:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\releases] 检查v84的log与文件 查看线上站点 彻底解决网站卡顿 性能差的问题，在保留特效的同时减轻网站负荷

### 2. 第二阶段：群体样本遮挡、筛选对比与色标、桌面页脚及工具箱防卡顿（2026-11-13 16:56:11）

- **附带截图**：`media_1794558289647_d6c295eb.jpg`、`media_1794558289648_da7446ca.jpg`、`media_1794558289649_d5c4a910.jpg`、`media_1794558498320_383ba027.jpg`
- **用户原话**：
  > 修改群体样本的文字遮挡问题，并且我发现筛选谱面的时候筛选项很不明显。我用红圈标注了，把所有这些筛选项都改的醒目 区分度明显，按钮上选了basic用绿底 advance用黄底 expert用红底 master用紫底 ultima用黑底，我前面说的这个底指的只是那个按钮的背景色 让已选项更加明显。修改桌面端的显示问题。另外我发现进入工具箱的推rating和补op、随机抽曲的时候卡顿的现象最明显。加上这些问题的修改之后直接发布 不需要询问

### 3. 第三阶段：生成对比 v84 的完整合并日志（2026-11-13 17:26:10）

- **用户原话**：
  > 跟v84相比 对比所有更新内容 整合成一个大日志文件 包含我说的原话

---

## 三、对比 v84 的全量技术与视觉更新明细

### 模块 A：v84 线上卡顿根因诊断（对比基线问题清单）

针对 `v84` 发布包与当时线上 `https://deepchuni.xyz` 进行 Chrome DevTools Protocol 4x CPU 节流采样，定位出 4 类叠加卡顿根因：

1. **多层高半径 `backdrop-filter` 叠加**：单一视口同时激活 `25–33` 个 `blur(10px–22px)`（卡片、按钮、下拉框、内嵌子面板多层嵌套），迫使合成器每帧反复做全屏离屏高斯模糊。
2. **CPU 软件光栅化动效风暴**：
   - `.scorevalue.score-sssp` / `.scorevalue.score-sss` 在 `-webkit-background-clip: text` 上持续动画 `background-position`，触发全卡片软件重绘（桌面端 B50 Paint 高达 `478.1 ms`）。
   - `.composite-folder` / `.categorycard` / `.minigauge` 的进度条与 `.award-plaque::after` 驱动最多 `92–93` 个持续动画，且在离屏与隐藏页签内仍不断合成。
3. **主线程 `O(N²)` 算法、布局抖动与工具栏冷算瓶颈**：
   - `detectScoreInversion` 与 `isChartCountedInPlayerOP` 在大曲库下对每张谱面全量扫描 `allCharts`（约 `400,000` 次比较）。
   - `updateThemeNavigation` 同步混写布局属性触发布局抖动；`insightScoreText` 高频创建 `Intl.NumberFormat`；`renderEvolutionCardMetrics` 逐卡 `rows.find`；`nextTitleGoal84` 全量克隆并排序所有称号规则。
   - **工具箱热路径（第二阶段定位）**：打开「推 Rating」「补 OP」「随机抽曲」时，`normChunirecTitle` 重复执行上万次 `String.prototype.normalize('NFKC')`；`sampleChartRates` 重复计算胜率比例；`ratingSongAdvice` 对每张候选谱面全数组线性 `.find(...)` 与千次阵列克隆排序；`recommendOP` 一次同步为全量数千首曲目计算 `insightStats`；外加 `<dialog>::backdrop` 与 `<dialog>` 本体双重全屏 `backdrop-filter` 叠加导致点击“冻屏”。
4. **冷启动瀑布流、重复整页重绘与零缓存**：
   - `init()` 串行请求目录、后台 `/api/pinyin` 与 `/api/aliases` 返回后再次触发整页 `render()`，首屏连续重绘 3 次。
   - `setupPartners()` 启动时即预先创建 37 项隐藏角色画廊节点与图片；`/app.js?v=<rev>` 与 `/api/catalog/query` 下发 `no-store`，刷新重复传输约 `4.3 MB`。

---

### 模块 B：渲染管线重构与核心视觉保留（`src/interface85.css`、`src/evolution.css`）

1. **核心四层实时毛玻璃 + 轻量视觉保真**：
   - 保留顶栏 `header`、`nav.tabs`、`#constantTools`、交互浮层与 Toast 的 `backdrop-filter: blur(10px) saturate(1.24)`，视口内实时模糊层从 `25–33` 层降至 **`4` 层**。
   - 取消卡片、内嵌块、列表按钮与整页容器的多余 `backdrop-filter`，保留 `X-VERSE-X` 与 `MATE`（`body[data-art-theme="mate"]`）双主题渐变透明层次、高光内描边与投影，无纯白硬块回归。
2. **GPU 合成层动画改造与隔离渲染**：
   - 为固定背景层 `.xvx-scene` 添加 `contain: strict`；为 `.scorecard`、`.composite-folder`、`.categorycard`、`.title-card`、`.title-song` 及表格行启用 `contain: layout style paint`。
   - `.award-plaque::after` 扫光（`award-shine85`）与分类/文件夹进度条流光（`prism-wash-gpu85`）改为纯 GPU `transform: translate3d(...)` 位移合成。
   - `.scorevalue.score-sssp` / `.scorevalue.score-sss` 保留饱满渐变配色，停止逐帧文本裁剪软件重绘；`#achievementConsole` 主进度条完整保留 `prism-flow68` 动画与既有测试兼容。
   - 严格支持 `.offscreen85` 离屏暂停及顶部 `动效 ON / OFF`（`body.lowmotion`）、系统 `prefers-reduced-motion: reduce` 一键停止全部动画。
3. **选择器降负**：
   - 将 `src/evolution.css` 中高开销的 `.scorecard:has(.scorecard-badge-row) .cardmain` 替换为轻量类名 `.scorecard.has-badge-row .cardmain`，由 JS 渲染阶段同步维护。

---

### 模块 C：算法升级、视口按需调度与首屏并行缓存（`src/performance85.js`、`src/evolution.js`、`src/theme-controller.js`、`src/features.js`、`src/app.js`、`src/server.js`、`src/page.html`）

1. **视口内动画按需运行（`src/performance85.js`）**：
   - 挂载 `IntersectionObserver`（`rootMargin: '120px 0px'`），自动为离开视口或处于 `[hidden]` 页签内的 `.composite-folder`、`.categorycard`、`.achievement-console`、`.player-home`、`.insight-home` 添加 `.offscreen85` 暂停动画，回入视口即刻恢复（实测移动端 OP 页 11 个监控对象中自动暂停 10 个，仅保持当前可见 1 个运行）。
2. **`O(1)` 曲目桶索引与 DOM 热路径消除**：
   - 在保留原有结果与文案语义前提下，用 `WeakMap` 建曲目 ID 桶重写 `detectScoreInversion` 与 `isChartCountedInPlayerOP`（实测 3,000 张谱面全量遍历耗时仅 **`1.1–1.4 ms`**），`setRows` 时自动失效。
   - `evolution.js`：`renderEvolutionCardMetrics` 通过 `cardsRoot.__rowMap85`（`Map`）实现 `O(1)` 卡片定位并复用 `#sortSelect` 查询与 `sampleChartRates` 读取；`nextTitleGoal84` 改为单趟线性遍历选出最接近未达成紫谱称号，不再全量克隆排序；`insightScoreText` 改为零分配整数千分位拼接。
   - `theme-controller.js`：`updateThemeNavigation` 通过 `requestAnimationFrame`（`navOverflowRaf85`）合并测量与写入；`app.js` 优化 `renderCards` 切片与 `setupPartners` 懒加载 37 项画廊（打开头像弹窗时按需渲染），`#partnerArt` / `.verse-cover img` 声明 `loading="lazy" decoding="async"` 与显式尺寸。
3. **首屏并行预加载与 HTTP 强缓存（`src/features.js`、`src/server.js`、`src/page.html`）**：
   - `init()` 并行拉取 `/api/catalog?fast=1`、`/api/session`、`/api/profile-trophies` 与 `fetchQueryCatalog(...)`，单次完成首屏完整渲染；`/api/pinyin` 与 `/api/aliases` 仅刷新索引，仅当 `#searchInput` 有输入时触发重绘。
   - `src/server.js` 缓存响应策略：
     - `/app.js?v=<appRevision>` → `Cache-Control: public, max-age=31536000, immutable`（无版本参数或版本不匹配时严格保持 `no-store, no-cache, must-revalidate`）。
     - `/api/catalog/query` & `/api/aliases` → `public, max-age=300, stale-while-revalidate=3600`。
     - `/api/catalog?fast=1` → `public, max-age=60, stale-while-revalidate=600`。

---

### 模块 D：第二阶段追加修复与工具箱防卡顿（回应第 2 次用户诉求）

1. **群体样本表格滚动文字重影彻底修复（`#chunirecTable` / `#communityResult`，`src/interface85.css`）**：
   - 将 `#communityPage .record-table`、`.feature-page .record-table` 与 `.insight-dialog .record-table` 的 `thead` 设回 `position: static !important; z-index: auto !important;`，避免独立栈上下文与固定首列冲突。
   - 统一表头为 100% 不透明渐变底色（X-VERSE-X `#e6f0ff`，MATE `#fff0ca`），`thead th:first-child` 置顶 `z-index: 8`、普通表头 `z-index: 6`；全部表体单元格与固定首列（`z-index: 4`）启用不透明交替行色（X-VERSE-X `#f7faff` / `#edf4ff`；MATE `#fffdf7` / `#fff7e2`），横向与纵向交叉滑动不再透出下层文字。
2. **谱面筛选已选项高对比度 + 五难度专属底色（`src/interface85.css`）**：
   - 纠正此前 `.chip:not(.active)` 覆盖导致未选/已选难以区分的问题，恢复 `inline-flex` 对齐与 `padding: 6px 12px` 以免勾选标贴边；为所有 `.filterpanel .chip:has(input:checked)` 赋予深蓝（X-VERSE-X `#254896`）/ 琥珀（MATE `#9c5308`）实体底色、白色粗体与 `✓` 前缀，并屏蔽鼠标点击焦点环（保留 `:focus-visible` 键盘可访问性）。
   - `.filtervalues:has(.chip input:checked) .allchip` 根据组内筛选实时切换选中/未选对比。
   - 精确实现五个难度按钮专属高亮底色：
     - `input[value="0"]:checked`（**BASIC**）：**绿底** `#16a34a` + 白色文字
     - `input[value="1"]:checked`（**ADVANCED**）：**黄底** `#facc15` + 深色文字 `#2b1d00`
     - `input[value="2"]:checked`（**EXPERT**）：**红底** `#dc2626` + 白色文字
     - `input[value="3"]:checked`（**MASTER**）：**紫底** `#9333ea` + 白色文字
     - `input[value="4"]:checked`（**ULTIMA**）：**黑底** `#14151c` + 白色文字
3. **桌面端页脚排版挤压修复（`src/interface85.css`）**：
   - 在 `@media (min-width: 761px)` 下覆写 `interface83.css` 中遗留的 `.footer-actions { width: 100% }` 规则为 `width: auto !important`，同时限制 `.footer-identity`（`flex: 1 1 360px !important; min-width: 260px !important`），彻底修复 `1440×900` 桌面视图中页脚说明栏被挤成竖条换行的问题。
4. **工具箱「推 Rating」「补 OP」「随机抽曲」点击防卡顿（`src/insights-domain.js`、`src/tools67.js`、`src/interface85.css`）**：
   - `src/insights-domain.js`：`normChunirecTitle` 增加 ASCII 可打印字符快速分支与 `_nfkcTitleCache` 缓存；`sampleChartRates` 命中索引内部槽位缓存 `_rates`；`recommendRating` 用 `Set` 判断新曲版本；`recommendOP` 新增 `lazyStats` 参数，仅对当前可视卡片按需统计样本率，避免全曲库千次无关计算。
   - `src/tools67.js`：`ratingSongAdvice` 使用 `Map` `O(1)` 定位谱面并单趟筛选最佳未达成方案，消除重复数组克隆与排序；新增 `_adviceMemo67` 会话缓存（监听 `chuni:score-change` 自动失效）；`openRecommendations` 先开 `<dialog>` 并将冷计算排入 `requestAnimationFrame`，且仅计算当前页 20 张可见卡片统计；启动后通过 `requestIdleCallback` / `setTimeout` 闲时预热 `ensureInsightStats()`。
   - `src/interface85.css`：取消 `dialog::backdrop`、`dialog` / `.insight-dialog` / `#toolboxDialog` 的双重全屏 `backdrop-filter`，保留渐变半透明毛玻璃感，并为 `#toolboxDialog .toolbox-grid`、`#adviceResults`、`#randomSetResults` 添加 `contain: layout style`。

---

## 四、实测数据对比（v84 vs v85）

### 1. 本地 Chrome CDP 4x CPU 节流 A/B 对比（来源：[performance-summary.json](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/performance-summary.json)）

| 测试端 / 场景指标 | v84 | v85 | 优化幅度 |
| --- | ---: | ---: | ---: |
| 移动端（`390×844`）冷启动耗时 | 1145.2 ms | 912.6 ms | **-20.3%** |
| 移动端 二次刷新传输量 | 4289.7 KB | 426.0 KB | **-90.1%** |
| 移动端 二次刷新耗时 | 1066.0 ms | 726.0 ms | **-31.9%** |
| 移动端 OP 分类页 视口 `backdrop-filter` | 13 | 4 | **-69.2%** |
| 移动端 OP 分类页 运行动画数 | 92 | 18 | **-80.4%** |
| 移动端 OP 分类页 Paint 总耗时 | 364.4 ms | 82.2 ms | **-77.4%** |
| 移动端 OP 分类页 LayoutTree 总耗时 | 277.5 ms | 121.2 ms | **-56.3%** |
| 移动端 OP 分类页 平均帧耗时 (4x CPU) | 20.40 ms | 11.85 ms | **-41.9%** |
| 移动端 OP 分类页 >16.7ms 掉帧数 | 35 帧 | 10 帧 | **-71.4%** |
| 移动端 全部成绩 视口 `backdrop-filter` | 25 | 4 | **-84.0%** |
| 移动端 全部成绩 Paint 总耗时 | 318.4 ms | 171.5 ms | **-46.1%** |
| 移动端 全部成绩 >16.7ms 掉帧数 | 30 帧 | 18 帧 | **-40.0%** |
| 移动端 B50 视口 `backdrop-filter` | 30 | 4 | **-86.7%** |
| 移动端 B50 合成层数 | 40 | 16 | **-60.0%** |
| 移动端 B50 Paint 总耗时 | 163.8 ms | 130.1 ms | **-20.6%** |
| 桌面端（`1440×900`）二次刷新传输量 | 4289.7 KB | 620.0 KB | **-85.5%** |
| 桌面端 OP 分类页 视口 `backdrop-filter` | 16 | 4 | **-75.0%** |
| 桌面端 OP 分类页 Paint 总耗时 | 381.9 ms | 133.4 ms | **-65.1%** |
| 桌面端 OP 分类页 >16.7ms 掉帧数 | 35 帧 | 11 帧 | **-68.6%** |
| 桌面端 全部成绩 Paint 总耗时 | 428.7 ms | 164.8 ms | **-61.6%** |
| 桌面端 全部成绩 >16.7ms 掉帧数 | 34 帧 | 17 帧 | **-50.0%** |
| 桌面端 B50 Paint 总耗时 | 478.1 ms | 193.0 ms | **-59.6%** |
| 桌面端 B50 平均帧耗时 (4x CPU) | 21.15 ms | 13.31 ms | **-37.1%** |
| 桌面端 B50 >16.7ms 掉帧数 | 38 帧 | 16 帧 | **-57.9%** |

### 2. 工具箱三项热点交互与线上真机实测

| 工具箱 / 界面实测项 | 本地 4x CPU 实测 | 本地常态测试 (`v85_performance.mjs`) | 线上 `https://deepchuni.xyz/` 实测 |
| --- | --- | --- | --- |
| **推 Rating** | 首次同步 `10.8 ms` / 就绪 `223.0 ms`（原基线 `571.8 ms`）；二次就绪 `75.4 ms` | 同步 `4.8 ms` / 就绪 `18.3 ms`（`20` 项，`dlgBf: none`） | 同步 `5.1 ms` / 就绪 `19.8 ms`（`20` 项，`dlgBf: none`） |
| **补 OP 建议** | 首次同步 `19.4 ms` / 就绪 `110.7 ms` | 同步 `4.0 ms` / 就绪 `12.6 ms`（`20` 项，`dlgBf: none`） | 同步 `3.9 ms` / 就绪 `12.2 ms`（`20` 项，`dlgBf: none`） |
| **随机抽曲** | 首次同步 `20.6 ms` / 就绪 `90.2 ms` | 同步 `5.0 ms` / 就绪 `5.0 ms`（`3` 项，`dlgBf: none`） | 同步 `4.5 ms` / 就绪 `4.5 ms`（`3` 项，`dlgBf: none`） |
| **桌面页脚（1440×900）** | — | `idW: 799`、`idDivH: 62`、`actsW: 287`、`overflowX: 0` | `idW: 799`、`idDivH: 62`、`actsW: 287`、`overflowX: 0` |
| **群体样本滚动透明度** | — | `thead: static`、`th0/td0: sticky`、`Opaque: true` | `thead: static`、`th0/td0: sticky`、`Opaque: true` |
| **难度按钮选中底色** | — | `0`: `rgb(22, 163, 74)`、`1`: `rgb(250, 204, 21)`、`2`: `rgb(220, 38, 38)`、`3`: `rgb(147, 51, 234)`、`4`: `rgb(20, 21, 28)` | 与本地完全一致，零 console / page 错误 |

> 说明：线上验证过程中拦截并过滤了 Cloudflare 自带 RUM 脚本 `static.cloudflareinsights.com/beacon.min.js` 被站点既定 CSP `script-src 'self'` 拦截产生的浏览器提示，站点自身脚本与接口零错误。

---

## 五、相对 v84 源码与工程变更文件精确清单

通过逐文件 SHA256 比对 `releases/CHUNI_RECORD_v84_complete.zip` 与当前工作区，确认 `src/`、`scripts/`、`tests/` 变更如下（新增 `4` 项、修改 `11` 项、删除 `0` 项）：

- **新增文件（4 个）**：
  - [src/interface85.css](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/interface85.css)：核心磨砂视觉分层、GPU 合成动画、群体样本不透明固定行列、难度五色芯片、桌面端页脚布局及去除弹窗双层模糊。
  - [src/performance85.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/performance85.js)：`WeakMap` 曲目桶 `O(1)` 倒挂与 OP 统计、`IntersectionObserver` 视口动画启停管理及 `.has-badge-row` 同步。
  - [scripts/package85.py](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/scripts/package85.py)：`v85` 全量/Cloudflare 打包脚本、私钥扫描、数据库文件排除检查与 `SHA256SUMS_v85.txt` 生成。
  - [tests/v85_performance.mjs](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/tests/v85_performance.mjs)：`HTTP Cache-Control` 校验、`O(1)` 一致性与耗时基准、视口模糊层计数、GPU 关键帧、桌面页脚、工具箱三项防卡顿、五难度色值及群体样本滚动不透明回归测试。
- **修改文件（11 个）**：
  - [scripts/compose.mjs](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/scripts/compose.mjs)：将 `performance85.js` 与 `interface85.css` 合成至 `app.js` 与 `index.html`。
  - [scripts/test.mjs](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/scripts/test.mjs)：注册第 65 组回归测试 `v85_performance`。
  - [src/app.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/app.js)：`renderCards` 切片映射与 `setupPartners` 按需画廊及图片懒解码。
  - [src/evolution.css](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/evolution.css)：`.scorecard.has-badge-row` 替换 `:has(...)` 选择器。
  - [src/evolution.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/evolution.js)：`__rowMap85` `O(1)` 卡片指标刷新、`nextTitleGoal84` 线性最接近目标选择、`insightScoreText` 零分配格式化。
  - [src/features.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/features.js)：`init()` 四路并行首屏加载、按需拼音/别名搜索重绘。
  - [src/insights-domain.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/insights-domain.js)：`normChunirecTitle` 缓存与 ASCII 快路径、`sampleChartRates` 缓存、`recommendRating` `Set` 查重、`recommendOP` `lazyStats`。
  - [src/page.html](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/page.html)：为 `#partnerArt` 与 `/theme/verse-jacket` 图片标签添加 `loading="lazy" decoding="async"` 按需解码属性。
  - [src/server.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/server.js)：按版本修订下发 `/app.js` 长期不可变缓存与目录查询缓存头。
  - [src/theme-controller.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/theme-controller.js)：`updateThemeNavigation` 通过 `requestAnimationFrame` 合批执行并缓存溢出状态。
  - [src/tools67.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/tools67.js)：`ratingSongAdvice` `Map` 化、`_adviceMemo67` 会话缓存、分帧首屏开启与闲时预热样本统计索引。

---

## 六、最终发布与交付文件索引

- **全量发布日志与分项日志**：
  - 对比 v84 完整汇总日志：[UPDATE_LOG_v84_to_v85.md](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/UPDATE_LOG_v84_to_v85.md)（副本 [releases/UPDATE_LOG_v84_to_v85.md](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/releases/UPDATE_LOG_v84_to_v85.md)）
  - v85 单版本说明：[UPDATE_LOG_v85.md](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/releases/UPDATE_LOG_v85.md)
  - 此前 v79 → v83 汇总日志参考：[UPDATE_LOG_v79_to_v83.md](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/UPDATE_LOG_v79_to_v83.md)
- **发布压缩包与校验文件**：
  - [CHUNI_RECORD_v85_complete.zip](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/releases/CHUNI_RECORD_v85_complete.zip)（完整源码、前后端产物、独立部署包与实测验收档案）
  - [CHUNI_RECORD_v85_cloudflare.zip](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/releases/CHUNI_RECORD_v85_cloudflare.zip)（Cloudflare Worker 部署精简包）
  - 校验和清单：[SHA256SUMS_v85.txt](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/releases/SHA256SUMS_v85.txt)（含打包校验，详见 `docs/validation/v85/packages.json`）
- **测试、部署与线上验收证据**：
  - [DEPLOYMENT_STATUS.json](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/DEPLOYMENT_STATUS.json)
  - [test-results.json](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/test-results.json)（`65 / 65`）
  - [browser-v85-check.json](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/browser-v85-check.json)
  - [performance-summary.json](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/performance-summary.json)
  - 线上实测截图：[live-desktop-footer.png](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/live-desktop-footer.png)、[live-mobile-community-scrolled.png](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/live-mobile-community-scrolled.png)、[live-mobile-filters.png](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/validation/v85/live-mobile-filters.png)
