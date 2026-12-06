# DeepChuni | 深度推分 v85 更新日志

日期：2026-11-13。接续 v84，完整保留 X-VERSE-X 与 MATE 双主题视觉资产、磨砂玻璃层次、流光进度条、成就铭牌扫光及推分功能，集中消除线上卡顿与 GPU/主线程负荷。

## 问题诊断（针对 v84 与线上 deepchuni.xyz 实测）

通过本地 Chrome CDP 4x CPU 节流采样与线上站点追踪，定位导致滚动掉帧、风扇高转与首屏慢的根因：

1. **多层嵌套与超高模糊半径的 `backdrop-filter` 堆叠**：单一视口内同时存在 `25–33` 个 `backdrop-filter: blur(10px–22px)`（卡片、按钮、下拉框、内嵌子面板叠加模糊），触发整屏多重离线高斯模糊重合成。
2. **CPU 软件光栅化动效风暴**：
   - `.scorevalue.score-sssp` / `.scorevalue.score-sss` 在 `-webkit-background-clip: text` 上高频动画 `background-position`，导致每次滚动都全卡片软件重绘（Desktop B50 Paint 达 `478.1 ms`）。
   - `.composite-folder` / `.categorycard` / `.minigauge` 的彩虹进度条与 `.award-plaque::after` 通过 `background-position` 与 `prism-light68` 同时驱动至多 `92–93` 个持续动画，并在离屏与隐藏页签内持续运行。
3. **主线程 O(N²) 与布局抖动**：
   - `detectScoreInversion` 与 `isChartCountedInPlayerOP` 在大曲库下对每张谱面全量线性扫描 `allCharts`（~400,000 次比较）。
   - `updateThemeNavigation` 直接同步读写 `scrollWidth` / `clientWidth` / `dataset.overflow` 触发布局抖动；`insightScoreText` 高频重复实例化 `Intl.NumberFormat`。
   - `renderEvolutionCardMetrics` 为每张卡片线性 `rows.find(...)` 并重复读取 `#sortSelect`；`nextTitleGoal84` 全量克隆并排序所有称号谱面；`renderCards` 为每张卡片绑定独立闭包监听器。
4. **冷启动瀑布流、重复整页重绘与零缓存**：
   - `init()` 先渲染初始页，再串行请求 `/api/catalog/query`，后台 `/api/pinyin`、`/api/aliases` 返回后再次无条件触发全量 `render()`（首屏连续 3 次整页渲染）。
   - `setupPartners()` 启动即生成完整 37 项隐藏角色画廊 DOM 与图片节点，`#partnerArt`、`.verse-cover img` 未声明 `loading="lazy" decoding="async"`。
   - `/app.js?v=<rev>` 与 `/api/catalog/query` 返回 `no-store`，刷新重复传输 `~4.3 MB`。

## v85 核心优化（保留特效同时减负）

### 1. 合成器优先 GPU 渲染管线（`src/interface85.css`）
- **保留顶栏与核心浮层 `backdrop-filter: blur(10px) saturate(1.24)`**（顶栏、`nav.tabs`、`#constantTools`、弹窗与 Toast），将视口内实时模糊层从 `25–33` 层降至 **`4` 层**。
- 去掉子按钮、筛选器、卡片、内嵌面板与整页容器的冗余叠加 `backdrop-filter`，保留多层半透明渐变磨砂质感与高光内描边（无纯白硬块）。
- 为固定背景场景 `.xvx-scene` 添加 `contain: strict`；为 `.scorecard`、`.composite-folder`、`.categorycard`、`.title-card`、`.title-song` 与表格行添加布局/绘制隔离（`contain: layout style paint`），避免分页卡片开启 `content-visibility: auto` 引起的滚动期 `Layout` / `Layerize` 抖动。
- 将 `.award-plaque::after` 扫光（`award-shine85`）与分类/复合文件夹进度条流光（`prism-wash-gpu85`）改造为纯 GPU 合成层 `transform: translate3d(...)` 动画；`.scorevalue.score-sssp` / `.score-sss` 保留饱满渐变配色并移除逐帧 CPU 文本剪裁重绘；`#achievementConsole` 主进度条完整保留 `prism-flow68` 与 `motion68/69` 兼容；`body.lowmotion` 与 `prefers-reduced-motion: reduce` 仍可一键关闭全部动效。

### 2. 视口内动画按需运行与 O(1) 算法升级（`src/performance85.js`、`src/evolution.js`、`src/insights-domain.js`、`src/theme-controller.js`）
- `detectScoreInversion` 与 `isChartCountedInPlayerOP` 升级为 `WeakMap` 按曲目 ID 分桶索引的 **O(1)** 查询（保留原公式与文本输出，3,000 张谱面全量遍历耗时约 `1.2 ms`）。
- 移除 `.scorecard:has(.scorecard-badge-row)` 选择器开销，改用轻量 `.has-badge-row` 类同步（`src/evolution.css` + `src/performance85.js`）。
- 通过 `IntersectionObserver`（`rootMargin: 120px 0px`）自动为视口外或隐藏页签内的 `.composite-folder` / `.categorycard` / `.achievement-console` / `.player-home` / `.insight-home` 添加 `.offscreen85` 暂停动画。
- `updateThemeNavigation` 合并至 `requestAnimationFrame` 并增加脏值比较，消除重复写入 DOM 引发的重排；`insightScoreText` 改为零分配整数千分位格式化；`renderCards` 改为容器事件委托与 `Map` O(1) 卡片定位；`nextTitleGoal84` 直接线性选出最近未达成目标，不再全量克隆排序。

### 3. 并行启动、图片按需解码与 HTTP 强缓存（`src/features.js`、`src/app.js`、`src/page.html`、`src/server.js`）
- `init()` 并行拉取 `/api/catalog?fast=1`、`/api/session`、`/api/profile-trophies` 与 `/api/catalog/query`，单次完成首屏渲染；`/api/pinyin`、`/api/aliases` 仅清空搜索索引，仅在搜索框非空时重绘。
- 移除启动阶段无用的隐藏 `#mascotGalleryGrid` 预构建（打开头像库弹窗时按需渲染），为 `#partnerPicker`、`#partnerArt`、`.verse-cover img` 添加 `loading="lazy" decoding="async"` 与显式尺寸。
- `/app.js?v=<appRevision>` 启用 `public, max-age=31536000, immutable`（无修订号或不一致版本保持 `no-store`）；`/api/catalog/query` 与 `/api/aliases` 启用 `public, max-age=300, stale-while-revalidate=3600`；`/api/catalog?fast=1` 启用 `public, max-age=60, stale-while-revalidate=600`。

## 本地 A/B 实测对比（Chrome CDP，4x CPU 节流，v84 vs v85）

> 详见 [docs/validation/v85/performance-summary.json](docs/validation/v85/performance-summary.json)。本地测试对比同一预览服务与种子档案（`sample-rainbow`）。

| 场景 / 指标 | v84 | v85 | 变化 |
| --- | ---: | ---: | ---: |
| 移动端冷启动耗时 (`390×844`) | 1145.2 ms | 912.6 ms | **-20.3%** |
| 移动端二次刷新传输量 | 4289.7 KB | 426.0 KB | **-90.1%** |
| 移动端 OP 分类页 视口 `backdrop-filter` | 13 | 4 | **-69.2%** |
| 移动端 OP 分类页 Paint 总耗时 | 364.4 ms | 82.2 ms | **-77.4%** |
| 移动端 OP 分类页 平均帧耗时 (4x CPU) | 20.40 ms | 11.85 ms | **-41.9%** |
| 移动端 OP 分类页 >16.7ms 掉帧数 | 35 帧 | 10 帧 | **-71.4%** |
| 移动端 B50 视口 `backdrop-filter` | 30 | 4 | **-86.7%** |
| 移动端 B50 合成层数 | 40 | 16 | **-60.0%** |
| 移动端 全部成绩 Paint 总耗时 | 318.4 ms | 171.5 ms | **-46.1%** |
| 桌面端 OP 分类页 Paint 总耗时 (`1440×900`) | 381.9 ms | 133.4 ms | **-65.1%** |
| 桌面端 B50 Paint 总耗时 | 478.1 ms | 193.0 ms | **-59.6%** |
| 桌面端 B50 平均帧耗时 (4x CPU) | 21.15 ms | 13.31 ms | **-37.1%** |
| 桌面端 全部成绩 Paint 总耗时 | 428.7 ms | 164.8 ms | **-61.6%** |

---

## 追加体验与问题修复（v85 终版）

1. **群体样本表格滚动文字重影彻底消除（#chunirecTable / #communityResult）**
   - 取消 `thead` 独立堆叠上下文，统一为不透明表头底色（X-VERSE-X `#e6f0ff` / MATE `#fff0ca`，左上角 `th:first-child` `z-index: 8`、其余表头 `z-index: 6`）与交替不透明表行底色，横向/纵向交叉滚动不再透字叠字。
2. **谱面筛选已选项高对比重构 + 难度按钮专属底色**
   - 修复未激活与已选按钮对比度不足问题，选中项增加高对比底色、`✓` 标识并禁用点击瞬态焦点框干扰；`全部` 芯片依据组内选中状态自动切换。
   - 五个谱面难度按钮启用专属高亮底色：**BASIC 绿底 (`#16a34a`)**、**ADVANCED 黄底 (`#facc15` + 深色文字)**、**EXPERT 红底 (`#dc2626`)**、**MASTER 紫底 (`#9333ea`)**、**ULTIMA 黑底 (`#14151c`)**。
3. **桌面端页脚排版修复（1440×900）**
   - 解除桌面视口下 `.footer-actions` 的 `100%` 满宽挤占，恢复 `.footer-identity` 横向舒展布局（实测 `idW: 799px`、`idDivH: 62px`，`overflowX: 0`）。
4. **工具箱「推 Rating」「补 OP」「随机抽曲」点击卡顿优化**
   - `normChunirecTitle` 增加 ASCII 快速路径与 NFKC 缓存、`sampleChartRates` 缓存，消除万次重复字符串规整；`ratingSongAdvice` 由 O(N×M) 查找与重复排序改为 Map O(1) 匹配与单趟筛选。
   - `openRecommendations` 拆分首帧与异步渲染、引入 `_adviceMemo67` 会话缓存（成绩变动自动失效），并仅对当前可见 20 张卡片懒计算样本统计；移除弹窗双重全屏 `backdrop-filter` 模糊合成，保留半透明质感与动效开关响应。
   - 4x CPU 节流实测对比：推 Rating 首次点击同步耗时降至 **10.8 ms**（就绪 **223.0 ms**，较此前 **571.8 ms** 大幅缩短），二次打开 **75.4 ms**；补 OP 同步 **19.4 ms** / 就绪 **110.7 ms**；随机抽曲同步 **20.6 ms** / 就绪 **90.2 ms**。常态性能实测：三项工具同步响应均 **< 5 ms**（`4.9 / 3.5 / 4.8 ms`）。
