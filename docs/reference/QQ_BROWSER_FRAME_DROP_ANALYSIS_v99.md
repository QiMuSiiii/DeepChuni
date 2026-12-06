# DeepChuni (`v99`) QQ 内置浏览器掉帧卡顿深度分析与解决方案

> **审计基准**：`C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\releases\CHUNI_RECORD_v99_cloudflare.zip`（`v99` 发布包，`2026-11-16`）  
> **对照反馈**：
> - 群友反馈：**“掉帧 / 加载数据还好 / 我关动效了也卡”**（直接在手机 QQ 内置浏览器打开 `https://deepchuni.xyz`）
> - 结合移动端实际截图可见：`OP` 页顶部悬浮筛选与底栏固定浮层下叠加了多层高亮、渐变、半透明 `.composite-folder` 卡片、全屏背景与密集评级/达成图标。
> **文档性质**：纯深度技术分析与可落地方案设计（未修改任何线上或本地工程代码）。

---

## 一、结论速览：为什么“加载不卡、关了动效照样掉帧、且 QQ 打开最严重”？

一句话定性：**当前前端是典型“数据读取快，但渲染/合成管线长期超载（GPU 填充率过载 + 合成层爆炸 + 滑动期间滚动重排/重绘）”的页面，而“动效 OFF”开关只关了一半 CSS 动画，几乎完全没有关掉最耗性能的图形特性。**

把群友的三句话和 `v99` 代码实测逐一对齐：

| 群友反馈 | 代码实测印证 |
| :--- | :--- |
| **1. “加载数据还好”** | `v99` 新增读缓存（`migrations/0006_read_cache99.sql`），数据接口与 JSON/曲库快照加载快；单曲封面图 1,738 张 WebP 平均仅 **17.8 KB**（最大 34.0 KB），列表按 24/50 张分页渲染，**网络与 JS 计算并非瓶颈**。 |
| **2. “我关动效了也卡（掉帧）”** | `app.js` 的 `#motionBtn` 仅切换 `body.lowmotion` 类，**只停用了部分 `@keyframes` 动画**。以下真正在滑屏时每秒吞掉几十毫秒 GPU/CPU 时间的“重负载”在 `动效 OFF` 状态下**依然 100% 运行**：<br>① 顶部吸顶栏/工具条的 **`backdrop-filter: blur(10px) saturate(1.24)` 实时高斯模糊**；<br>② **3 层全屏 `position: fixed` 背景 + 全站零不透明卡片**导致的巨量像素混合重绘（Overdraw）；<br>③ 进度条 `.gem-bar > i` 等上百个节点的 **`will-change: transform` / `translateZ(0)` 未释放**引发合成层爆炸；<br>④ 此前遗留的 **`content-visibility: auto` 与严重偏低的 `contain-intrinsic-size`** 在滑屏时不断唤醒整张卡重排光栅化；<br>⑤ 甚至还存在 **3 处完全漏写 `body.lowmotion` 覆盖的 CSS 动画** 和 **2 个在低动效下仍监听滚动的 `IntersectionObserver`**。 |
| **3. “直接在 QQ 打开浏览”** | 历史优化日志（`UPDATE_LOG_v84_to_v85.md`）主要在 **Chrome 桌面 4x CPU 限速环境** 验证流畅度。桌面 GPU 算力与显存宽裕，能硬抗全屏多层混合和毛玻璃；但 **QQ 内置浏览器**（Android 端受限的 TBS/X5 WebView 内核与较小的 GPU Tile 池、iOS 端在 QQ 宿主高压内存下的 `WKWebView`）对 **实时 `backdrop-filter` + 多层透明合成 + 过量合成层 + 重阴影/滤镜** 极其敏感，每一帧几乎必超 `16.6ms`，表现为拖动不跟手、明显掉帧。 |

---

## 二、`v99` 前端资源与 CSS/DOM 体量基线实测

对 `CHUNI_RECORD_v99_cloudflare.zip` 静态产物逐行统计，核心规模如下（供改造前/后对比）：

- **`public/index.html`**：总计 **489,815 bytes（5,834 行）**；其中内嵌 `<style>` 高达 **453,076 字符（5,830 行）**，实际 `<body>` HTML 仅 16,675 字符（`<svg>` 0 个）。由于多个版本（`v52`~`v99`）持续以覆盖补丁方式向后追加 CSS，同一选择器被层叠覆盖多达 4~8 次。
- **`public/app.js`**：**832,323 bytes（3,510 行）**，存在多处跨版本函数包壳与渲染后全量 DOM 扫描。
- **CSS 高成本图形与选择器命中频次**（`public/index.html` 实测统计）：
  - `backdrop-filter`：**45** 处（另 `-webkit-backdrop-filter`：**32** 处，合计 77 条毛玻璃声明）
  - `box-shadow`：**261** 处
  - 独立 `filter`（`drop-shadow` / `grayscale` / `saturate` / `blur` 等，不含 `backdrop-filter`）：**53** 处
  - `linear-gradient` / `radial-gradient` / `conic-gradient`：**342 / 33 / 3** 处
  - `border-radius`：**410** 处
  - `:has(...)` 复杂父子关联选择器：**52** 处
  - `will-change`：**26** 处（含高频列表子元素）
  - `animation` / `@keyframes`：**140** 处声明 / **47** 组关键帧定义 / **27** 条非 `none` 激活态动画声明
- **高分辨率字体与背景资源（`public/_bundled/`）**：
  - 日文字体 `art-font-jp-400`（`310.1 KB` `woff`）与 `art-font-jp-900`（`306.2 KB` `woff`），合计 **616.3 KB 未子集化 WOFF**。
  - 背景大图（WebP 文件体积小，但**解码成 RGBA GPU 纹理后占用巨大显存**）：
    - XVX：`art-xvx-mobile`（`800×1505`，38.4 KB）、`art-xvx-globe`（`386×386`，51.0 KB）、`art-xvx-corner`（`1149×240`，12.5 KB）、`art-xvx-pc`（`1920×1080`，50.8 KB）
    - MATE：`art-mate-mobile`（`800×1400`，15.2 KB）、`art-mate-float`（`1920×947`，62.5 KB）、`art-mate-bubbles`（`1920×1080`，63.3 KB）

---

## 三、核心根因拆解（按对 QQ WebView 掉帧的贡献排序）

> 以下行号均对应 `v99` 包内 `public/index.html`（前缀 `H`）与 `public/app.js`（前缀 `J`）。

### P0-1：顶部与浮条的实时 `backdrop-filter` 毛玻璃在“动效 OFF”下仍全程开启

- **代码实证**（`H4724–4738`，`v85` 样式层）：
  ```css
  body > header,
  nav.tabs,
  #constantTools,
  dialog,
  .insight-dialog,
  ...
  #toast {
    backdrop-filter: blur(10px) saturate(1.24) !important;
    -webkit-backdrop-filter: blur(10px) saturate(1.24) !important;
  }
  ```
  - 虽在 `H4740–4848` 清除了普通卡片的 `backdrop-filter`，且 `H5368–5391` 清除了弹窗本身，且 `H5567` 仅在 `records` 页移动抽屉内部对 `#constantTools` 清除了模糊，但 **`body > header`、`nav.tabs`、以及在主页 / `OP` / `版本进度` / `分类` / `计算器` 页面暴露在卡片正上方的 `#constantTools`**（正如移动端截图中顶部可见的 `曲库 国服 | 定数版本 X-VERSE-X | 美术 自动` 圆角条）依然保留着 **`blur(10px) saturate(1.24) !important`**。
  - 更重要的是，在 `@media (max-width: 760px)` 中 `header` 还设置了 `position: sticky !important; top: 0 !important; z-index: 100 !important`（`H606–612`）。
- **卡顿机理**：
  - `backdrop-filter` 不是 `@keyframes` 动画，所以 **`body.lowmotion` 对它零效果**。
  - 在 3x DPR 手机屏幕上，`blur(10px)` 实际需要采集周边约 **30px 物理像素半径** 的下层内容进行双趟可分离高斯模糊与色彩饱和度矩阵运算，并迫使移动 GPU（Mali / Adreno / Apple TBDR）每帧在离屏 RenderTarget 与主帧缓冲间切换（Render Pass Blit）。在 QQ 内置浏览器中，手指一滑就开始“每帧重新模糊后面滚动的渐变与图片”，直接把单帧耗时拉爆。

---

### P0-2：三层 `fixed` 全屏背景 + 全站半透明卡片（零不透明挡板）= 极高 Overdraw 与纹理显存压力

- **代码实证**：
  1. **三层全屏固定背景（`H301–307` & `H321` 移动端规则）**：
     - `body .xvx-scene` 强制 `position: fixed !important; inset: 0 !important; transform: translateZ(0) !important; contain: strict !important; backface-visibility: hidden !important`。
     - `body .xvx-scene:before`（`H303`）带有 `will-change: transform !important`。关闭动效时（`H324`）只写了 `animation: none !important; transform: none !important;`，**漏掉了 `will-change: auto`**。
     - **如果用户切换为或自动匹配到 `MATE` 美术风格（`25000` 版本默认自动切换 `data-art-theme="mate"`）**，移动端 `@media (max-width: 760px)` 下（`H321`）依然同时叠加 **3 张全屏覆盖图**：
       - 底图 `.xvx-scene`：`art-mate-mobile`（`800×1400`）
       - 中层 `::before`：`art-mate-float`（桌面版 `1920×947` 全图，`inset: 0; width: 100%; background-position: center`）
       - 顶层 `::after`：`art-mate-bubbles`（桌面版 `1920×1080` 全图，`background-size: auto 100%`）
       > 注：WebP 磁盘只有 15~63 KB 是网络传输错觉；解码进显存后，一张 `1920×1080` RGBA 纹理占 **约 7.9 MiB**，`art-mate-mobile`（`800×1400` ≈ 4.3 MiB）+ `art-mate-float`（`1920×947` ≈ 6.9 MiB）+ `art-mate-bubbles`（`1920×1080` ≈ 7.9 MiB）三层叠加仅背景就吃掉 **约 19.1 MiB 显存带宽**，且每帧都要整屏合成一遍！
  2. **全站半透明渐变卡片（`H4851–4897`）**：
     - 注释明确写着 *`zero opaque #fff slabs`*：所有 `.scorecard`、`.composite-folder`、`.categorycard`、`.feature-panel`、`.filterpanel`、`.footer` 均使用 `rgba(..., 0.78~0.88)` 的半透明多色渐变背景 + 双层 `box-shadow`（外弥散阴影 `0 8px 20px` + 内高光 `inset 0 1px 0`）+ 大圆角裁剪。
     - 从移动端截图也能肉眼看到：`.composite-folder`（`OVER POWER`、`LV 15+`、`LV 15`）后面能隐约透出背景青蓝色斜纹 `X`。
- **卡顿机理**：
  - 移动 GPU 原本有一项极其重要的省电/防掉帧机制叫 **Occlusion Culling（遮挡剔除）**——如果上层卡片是不透明的，下层背景像素可直接跳过计算。
  - 但由于 DeepChuni 几乎所有卡片都是 `alpha < 1` 的半透明层，GPU **无法跳过任何被卡片盖住的背景像素**！每次滑动屏幕上千个像素点都要实时把「3 层固定背景纹理 + 卡片半透明渐变 + 阴影圆角」逐像素混合一遍，Overdraw 高达 **3x~5x**。QQ 内置 WebView 填充率一触顶就掉帧。

---

### P0-3：`.gem-bar > i` 等上百个细碎 DOM 常驻 `will-change: transform`，制造合成层爆炸且“动效 OFF”不回收

- **代码实证**：
  - `H1354–1355` 与 `H1688–1697`：
    ```css
    .gem-bar { contain: paint !important; isolation: isolate !important; transform: translateZ(0); }
    .gem-bar > i {
      transform: translateZ(0);
      contain: paint;
      will-change: transform;
    }
    ```
  - 同时 `H1491`、`.achievement-console::before/::after`（`H1491/1552`）、`.op-main-track .gem-bar::after`（`H1679`）、`img.mark-ajc`（`H352`）、`.hero-uni`（`H27`）都声明了 `will-change`。
  - 再看 `OP` 视图与 `分类` 视图的 DOM 结构（`J248`、`J253`、`J1779`）：
    - 在 OP 页（每页 8 个 `.composite-folder` 加上顶部主控制台 `#achievementConsole`），**单个 `.composite-folder` 里有 3 条 `.gem-bar`**（总 OP 条 + FC/AJ/AJC 进度条 + 评级 S~SSS+ 进度条），每条里面有 3~7 个 `<i>` 分段节点，还有 `::before` 伪元素（`width: 200%`）和 `::after` 伪元素（其中 `H5620` 还叠加了 **`mix-blend-mode: screen`**！）。
    - 在 `Categories`（分类）页（`J253`），**甚至没有分页**，一次直接输出全部等级/版本/曲风卡片（20~30+ 张 `.categorycard` × 每卡 3 条 `.gem-bar`）。
  - **关键漏洞**：检查全站所有 `body.lowmotion` 规则（`H14`, `H26`, `H31`, `H49`, `H55`, `H120`, `H324`, `H1394`, `H1744–1748`, `H2456–2488`, `H2562`, `H4963–4966`, `H5628–5630`）：
    - `H1394` 写了 `body.lowmotion .gem-bar>i { animation:none!important; transform:none!important }`，但**没有写 `will-change: auto !important`！**
    - `H2488` 仅对部分等级颜色清除了 `will-change: auto`，**漏掉了 `.gem-bar` 本身、基础 `.gem-bar > i`、`.silver`、`.bronze`、`.op-main-track .gem-bar::after`（`H1679`）、`.xvx-scene::before`（`H303`）、`img.mark-ajc`（`H352`）、`.achievement-console::before/::after`（`H1491/1552`）**。
- **卡顿机理**：
  - 在 Chromium/Blink 与 WebKit 中，**只要 `will-change: transform` 存在，哪怕 `animation: none` 且 `transform: none`，浏览器依然强制为该元素创建独立的硬件合成层（Compositor Layer）并分配纹理 Tile**。
  - 首屏加滑动窗口同时存在 **60~150+ 个碎小纹理层** 时，QQ X5/WKWebView 会快速耗尽受限的图形内存配额（Layer Explosion），引发纹理频繁销毁/重建、层压平（Layer Squashing）失败以及滑屏卡顿。

---

### P1-1：`content-visibility: auto` 实际上**并没有被关掉**，且高度估算严重失真

- **代码实证（典型的多层补丁覆盖失误）**：
  - 在 `v85`（`H4978–4985`），开发注释明确写道：
    `/* 6. Paint/layout isolation without scroll-time content-visibility re-layout churn */`
    但其下方代码 **只写了 `contain: layout style paint;`**，**忘记覆盖 `content-visibility: visible !important`**！
  - 因此更早代码行里的两句规则在 `v99` **依然生效**：
    - `H22`：`.scorecard { ... content-visibility: auto; contain-intrinsic-size: 0 110px }`
    - `H75`：`.composite-folder { ... content-visibility: auto; contain-intrinsic-size: auto 320px }`
- **卡顿机理**：
  - 看用户提供的手机截图即可直观验证：一张 `.composite-folder`（例如 `LV 15+` 包含标题、大字百分比、OP 进度条、达成标记图例+4枚徽章图片+进度条、评级分布+6枚评级图例图片+ALL SS 徽章+进度条）在手机竖屏下**实际高度接近 650~750px**，是 `contain-intrinsic-size: auto 320px` 的两倍以上！而部分 `.scorecard` 含 badge row 后也远高于 `110px`。
  - 手指快速上滑时，原本被 `content-visibility: auto` 跳过布局/绘制的折叠区或卡片刚一进入预加载视区边界，浏览器就必须在当帧 **同步唤醒它们执行 Style -> Layout（滚动高度瞬间跳变引发滚动锚定重算）-> Paint -> 图像解码与纹理上传**。这种“边滑边炸”的帧时间毛刺在关闭动效时也照样发生！

---

### P1-2：低动效模式下两套 `IntersectionObserver` 照常运行，且滚动中频繁改写 Class 触发 `:has()` 全量匹配校验

- **代码实证**：
  - `J3153–3212`（`animObserver85`）与 `J3344–3361`（`scoreObserver89`）**均未检查 `body.lowmotion`**：
    1. 每次渲染（`renderCards` / `renderGroups` / `renderCategories` / `renderHome` / `render`）都会在 rAF 中遍历全部 `.scorecard` 检查 `.scorecard-badge-row`，并对所有目标节点执行同步 `getBoundingClientRect()`；
    2. **边滑动边触发回调**：页面滚动时，`animObserver85` 不断向 `.composite-folder` / `.categorycard` 等增删 `.offscreen85`，`scoreObserver89` 不断向高分数字 `.score-sss/.score-sssp` 增删 `.score-flow-active89`（触发重绘渐变文字 `-webkit-background-clip: text; -webkit-text-fill-color: transparent` 与描边 `-webkit-text-stroke`）。
  - 与此同时，全局 CSS 中存在 **52 个 `:has(...)` 选择器** 与 **5,830 行巨型样式表**：在较旧内核的 Android X5 WebView 中，高频改动 DOM class 极易导致非预期范围的 Style Invalidation 与匹配开销。

---

### P1-3：`motionBtn`（动效 OFF）存在多处“漏网之鱼”与移动端 `overflow-x: hidden` 陷阱

- **实测未受 `body.lowmotion` 控制的活跃动画与重滤镜**：
  1. **`img.mark-ajc`（`H350–358`）**：带有双层高半径模糊阴影 `filter: drop-shadow(0 0 5px rgba(255,215,0,0.85)) drop-shadow(0 0 10px rgba(255,105,180,0.6))` + `will-change: transform` + `animation: ajc-pulse 2s infinite alternate`，**没有任何 `body.lowmotion` 覆盖规则**。玩家只要页面里有 AJC 曲目，每张卡角标都在做实时滤镜发光+缩放合成！
  2. **`.net-title-plate.title-color-rainbow`（`H536–548`）**：`animation: net-title-rainbow 6s linear infinite !important` 动画化 `background-position`（在旧内核中这会退化为 **CPU 逐帧 Paint 重绘**！），同样**没有 `body.lowmotion` 覆盖**。
  3. **`opInversionGlow`（`H886–894`）**：`animation: opInversionGlow 2.4s infinite ease-in-out` 逐帧动画化 `box-shadow` 模糊半径（100% 强制逐帧 CPU/GPU 重绘而非仅合成），**没有 `body.lowmotion` 覆盖**。
  4. **未优化的小图标与图片标签（`J256`）**：`asset()` 生成的每个徽章 `<img>`（单张 `.composite-folder` 的 `progressPlates` 内含 **9 个 `<img>`**，分别为 `AJC/AJ/FC` 3 枚 + `SSS+ ~ S` 6 枚）缺少固定 `width` / `height` HTML 属性，也未标记 `decoding="async"` / `loading="lazy"`；部分成就图章与封面还附带 `filter: drop-shadow(...)`（`H5542`、`H457` 等）。
- **移动端根滚动属性陷阱（`H600–615`）**：
  - `@media (max-width: 760px)` 下给 **`html, body` 同时写了 `max-width: 100vw !important; overflow-x: hidden !important;`**，紧接着又给 `header` 写了 `position: sticky !important; top: 0`：
  - 在移动端浏览器（包括微信/QQ WebView）规范下，**同时对 `html` 与 `body` 设置 `overflow-x: hidden` 会让 `body` 变成独立可滚动容器，直接破坏 `header` 相对于 Viewport 的 `position: sticky`（这也与你发来的手机截图2里顶部 `<header>` 滑出屏幕、只剩 `#constantTools` 的实际现象完全一致！）**，并且可能让 WebView 退出最顺滑的根视口原生滚动合成 fast-path。

---

### P2：长期体量隐患（字体重排与补丁式 CSS 可维护性）

- **全量未子集化日文字体（`616.3 KB`）**：`ChuniJP` 在 `H295–296` 设为 `body` 首选字体（`font-display: swap`）。QQ 内置浏览器首次打开或清理缓存后重新下载 616 KB WOFF 并完成解析替换时，全页卡片的中文与日文曲名会整体发生一次字形度量重排。
- **453 KB 堆叠内联样式难以彻底排查**：`public/index.html` 中 CSS 从 52 版叠到 99 版，前文出现问题（例如 `H4978` 注释想关掉 `content-visibility: auto` 却漏写属性、`H324` 停用了 `scene` 动画却漏掉 `will-change`）正是因为补丁层级过多、职责分散在几千行样式的各个角落。

---

## 四、完整详细解决方案（分级可落地清单）

设计原则：**保留 Chrome/桌面端玩家最爱的 X-VERSE-X / MATE 炫彩视效，同时让“动效 OFF”名副其实、并针对 QQ / 微信内置 WebView 实现无感自动护航。**

### 阶段一：P0 立即止血方案（解决“关动效也卡”与 QQ 掉帧，投入最低、收益最大）

#### 方案 1：引入「渲染分级」与 QQ / 内置 WebView 自动降级（`webview-lite`）
建议把当前的单一“动效 ON/OFF”扩展或在内部叠加环境识别，在 `<head>` 尽早执行一次轻量识别（不阻塞网络，约 10 行 JS）：
- 当命中 **内置浏览器 UA**（如 `/QQ\/|MQQBrowser|MicroMessenger|Weibo|BaiduApp/i.test(navigator.userAgent)`）且用户未手动强制开启“全特效”时，自动给 `<body>` 加上 **`lite-render`**（流畅极速渲染）类，或将其与 **`body.lowmotion`**（动效 OFF）绑定同一套底层渲染降负规则：
  - **100% 保留**：所有查分数据、B30/N20/Mixed、OP 计算器、图鉴、颜色主题区分（XVX 冰蓝紫 vs MATE 暖金白）。
  - **精确砍掉**：QQ WebView 最扛不住的离屏 `backdrop-filter`、三层透明叠绘、常驻 `will-change` 与 `box-shadow` 动画。

#### 方案 2：彻底在 `lowmotion` / `lite-render` 下剥离全部 `backdrop-filter` 与多层叠绘（关键 CSS 清单）

在 `index.html` 样式最末段增加统一的降负覆盖块（注意确保选择器优先级高于 `H4725` 和 `H4851`）：

1. **停用顶部粘滞栏与控件条毛玻璃，改用高质感不透明渐变底**：
   ```css
   body:is(.lowmotion, .lite-render) header,
   body:is(.lowmotion, .lite-render) > header,
   body:is(.lowmotion, .lite-render) nav.tabs,
   body:is(.lowmotion, .lite-render) #constantTools,
   body:is(.lowmotion, .lite-render) #mobileFilterBtn,
   body:is(.lowmotion, .lite-render) .btn:not(.gold),
   body:is(.lowmotion, .lite-render) #toast {
     backdrop-filter: none !important;
     -webkit-backdrop-filter: none !important;
     background: linear-gradient(180deg, #f7fbff 0%, #eaf3ff 100%) !important;
   }
   body[data-art-theme="mate"]:is(.lowmotion, .lite-render) header,
   body[data-art-theme="mate"]:is(.lowmotion, .lite-render) nav.tabs,
   body[data-art-theme="mate"]:is(.lowmotion, .lite-render) #constantTools {
     background: linear-gradient(180deg, #fffdf4 0%, #fff4d6 100%) !important;
   }
   ```
2. **背景降维：停掉 `::before` / `::after` 副图层与 `will-change` 强制合成**：
   - XVX/MATE 仅保留底层 `.xvx-scene`（纯色+单张低分辨率移动端背景图），在 `lowmotion` / `lite-render` 甚至移动端 `max-width: 760px` 内置浏览器下直接关闭 `.xvx-scene::before` 和 `::after`（立即省去 MATE 下两张 `1920px` 级别大图的解码与每帧混合，省下约 14.8 MiB 纹理开销）：
   ```css
   body:is(.lowmotion, .lite-render) .xvx-scene {
     transform: none !important;
     will-change: auto !important;
     backface-visibility: visible !important;
   }
   body:is(.lowmotion, .lite-render) .xvx-scene::before,
   body:is(.lowmotion, .lite-render) .xvx-scene::after {
     display: none !important;
     animation: none !important;
     will-change: auto !important;
     background-image: none !important;
   }
   ```
3. **卡片表面转“不透明渐变”以激活 GPU 遮挡剔除（大幅砍掉 Overdraw）**：
   - 把 `.scorecard`、`.composite-folder`、`.categorycard`、`.feature-panel`、`.filterpanel`、`.stat` 从 `rgba(..., 0.78~0.88)` 改为等价 RGB 近似色的**不透明色值（`alpha = 1`）**，同时减薄阴影为轻边框+单层低半径阴影（如 `0 2px 6px rgba(46,66,118,.08)`）：
   ```css
   body:is(.lowmotion, .lite-render) :is(
     .scorecard, .composite-folder, .categorycard, .feature-panel, .filterpanel, .stat
   ) {
     background: linear-gradient(155deg, #fbfdff 0%, #f1f7ff 58%, #f6f1ff 100%) !important;
     box-shadow: 0 2px 6px rgba(46, 66, 118, 0.08) !important;
   }
   body[data-art-theme="mate"]:is(.lowmotion, .lite-render) :is(
     .scorecard, .composite-folder, .categorycard, .feature-panel, .filterpanel, .stat
   ) {
     background: linear-gradient(155deg, #fffef8 0%, #fff7df 58%, #fffaf0 100%) !important;
     box-shadow: 0 2px 6px rgba(120, 82, 22, 0.08) !important;
   }
   ```
   > 视觉差异极微（依然保持淡冰蓝/柔紫/暖金质感与圆角），但因为面板全不透明，移动 GPU 在滑动卡片覆盖区域时可直接跳过背后背景图的像素着色，瞬间解决重度 Overdraw。

#### 方案 3：全面收回泛滥的 `will-change` 与 `contain: paint`，避免合成层爆炸
- **立即修改基础规则 `H1354–1355` / `H1688–1697`**：移除 `.gem-bar` 与 `.gem-bar > i` 上常驻的 `will-change: transform`、`contain: paint` 与 `transform: translateZ(0)`（实际上，现代浏览器对正在运行 `transform` CSS 动画的元素本身就会按需临时升层，**静默子段落加 `will-change: transform` 毫无必要，反而撑爆显存**）。
- 在 `body.lowmotion` / `body.lite-render` 兜底块里一次性清零：
  ```css
  body:is(.lowmotion, .lite-render) *,
  body:is(.lowmotion, .lite-render) *::before,
  body:is(.lowmotion, .lite-render) *::after {
    animation: none !important;
    transition: none !important;
    will-change: auto !important;
  }
  ```
  - 这一条可以顺带把漏网的 `ajc-pulse`（`H354`）、`net-title-rainbow`（`H539`）、`opInversionGlow`（`H886`）、`prism-wash-gpu85`、`rail-gloss89`（及内含 `mix-blend-mode: screen` 的 `::after` 伪元素建议一起 `display: none !important`）全部干干净净停掉。
- 同时在 `lowmotion` / `lite-render` 下，将 `.scorevalue.score-sss`、`.scorevalue.score-sssp`、`.scorevalue.score-ajc` 改为高对比纯色或普通加粗文字（去掉 `-webkit-background-clip: text; -webkit-text-fill-color: transparent`），大幅减轻滑屏字体光栅开销。

#### 方案 4：解决 `content-visibility: auto` 残留与高度跳变问题
- **直接修复 `H4979` 与 `H22`/`H75` 的冲突**：
  既然每次卡片列表分页已控制在 **24 / 50 张**、OP 组合文件夹控制在 **8 张**（DOM 体量本身可控），**滑屏期间真正致命的是 `content-visibility: auto` 的反复切入切出计算**。建议直接覆盖：
  ```css
  .scorecard,
  .composite-folder,
  .categorycard {
    content-visibility: visible !important;
    contain-intrinsic-size: auto !important;
    contain: layout style !important; /* 移除 paint 避免强迫切出独立绘制缓存 */
  }
  ```
  - 说明：去掉 `content-visibility: auto` 之后，首屏渲染时已一次性算好页面高度，接下来手指快速上下滑屏时**再也不会突然醒来重排/跳跃/卡顿**。

---

### 阶段二：P1 体验与流畅度进阶优化（滚动线程减负、图片解码优化与移动端结构修复）

1. **在 `lowmotion` / `lite-render` 下短路所有滚动期 JS `IntersectionObserver`**：
   - 改造 `app.js` 的 `syncViewportAnimations85()`（`J3169`）与 `observeScoreMotion89()`（`J3345`）：
     - 如果启用低动效或轻量模式，**直接 `disconnect()` 两个 Observer 并早退**，不在滑屏期间增删 `.offscreen85` / `.score-flow-active89`，也不调用 `getBoundingClientRect()`。
   - **消除 `.scorecard` 额外遍历**：`J3172–3176` 每次渲染都用 JS 遍历全量 `.scorecard` 查询 `.scorecard-badge-row` 并加 `.has-badge-row`。建议直接在生成卡片模板或补充徽章节点的阶段同步附带 `has-badge-row` 类名，彻底省去渲染后回扫。
2. **修复移动端 `html, body { overflow-x: hidden !important }` 破坏吸顶与滚动机制（`H600–602`）**：
   - 将 `@media (max-width: 760px)` 的 `html, body { overflow-x: hidden !important; }` 改为仅作用于外层内容包装器 `.wrap { overflow-x: clip; }` 或 `body { overflow-x: clip; }`（注意**绝对不要同时在 `html` 和 `body` 上设 `overflow-x: hidden`**）。如要兼容极老的 TBS X5（不支持 `clip`），可仅在 `html` 保留 `max-width: 100%; overflow-x: hidden` 而移除 `body` 的 `overflow-x: hidden` 并改在横向宽元素自身做约束。
3. **优化 `asset()` 图标标签与去除卡片高频 `filter: drop-shadow`**：
   - 修改 `app.js` `J256` `asset()`：为 `music_rank` / `music_icon` 图标明确写出与展示一致的 HTML `width` / `height` 属性，并加上 `decoding="async"`（防止主线程解码阻塞），以及在非首屏文件夹上配合 `loading="lazy"`。
   - 对高频出现的小图标（`img.mark-ajc`、`H351`、`H5542` 等），在移动端 / `lite-render` 下全面关闭 `filter: drop-shadow(...)`（改由静态素材本身抗锯齿或极轻边框呈现，避免每个徽章都跑一次 Alpha 通道模糊）。
4. **控制 OP 页 / 分类页单屏 DOM 密度**：
   - `renderCategories()`（`J253`）目前不分页一次性输出全部分类卡片（几十个按钮 × 3 条 `gem-bar`），建议接入与 `renderGroups()` 相同的分页或折叠；
   - 移动端 OP 列表默认可以每页展示 **6 组**（或默认折叠每张 `.composite-folder` 里的 9 枚评级/达成小角标明细，保留主 OP 数字 + 总进度条，点击“展开评级/达成详情”再展开），这能立刻大幅减少 OP 首屏 DOM 节点与图片解码数量。

---

### 阶段三：P2 架构与资源长期治理（彻底根除后续版本“改东忘西”回归）

1. **拆分清理 `453 KB` 内联堆叠 CSS**：
   - 将 `index.html` 中跨越 `v52~v99` 的 5,830 行历史补丁式 CSS 整理合并为模块化外部样式表（启用长缓存 + 构建期压缩与去重），消灭同一元素被 5~8 个互搏 `!important` 规则拉扯的问题，也能顺便审计并合并简化 52 个 `:has()` 选择器（常用状态建议直接在渲染 HTML 时由 JS 写入类名，如 `is-checked`）。
2. **字体资产子集化与 WOFF2 替换**：
   - 将 `616 KB` 的 `art-font-jp-400` / `900` 转为高压缩比 WOFF2，并可考虑：首屏 UI 与数字使用系统级 `tabular-nums` + 极小拉丁/数字子集（仅 ~15–30 KB），日文曲名扩展区异步按需加载或优先走移动端原生字体栈（`'PingFang SC', 'Hiragino Sans', 'Noto Sans CJK SC'`），杜绝移动端首次字形切换带来的全局版面晃动与重排。
3. **为移动端场景提供预合成轻量贴图**：
   - 把当前 MATE 移动端同时贴 3 张图（含两张 `1920px` 宽桌面底图）的做法，在离线资产生成阶段直接用脚本合成为 **1 张** 手机竖屏尺寸（例如 `750×1334`）的扁平 WebP，既 100% 保留气泡与柔和光晕美术风格，又把背景纹理显存占用从 ~19.1 MiB 压到 ~3.8 MiB（约为原来的 **1/5**）。
4. **QQ 内置浏览器用户友好提示条（产品侧兜底）**：
   - 由于部分安卓老机型自带 QQ TBS X5 内核版本极老、自身滚动插值机制就有先天局限，在检测到 QQ 内置浏览器时：
     - **默认自动启用流畅模式（`lite-render`）**保证直接打开就不卡；
     - 可在顶部状态条给出一个极低打扰度的提示：“*已为您自动开启轻量流畅视图；如需体验全特效背景或导出高清大图，建议右上角「···」选择在默认浏览器打开*”。

---

## 五、改造实施与真机验收检查表（供后续动手修改时对照核验）

| 检查项 | 验收标准（基于真机 QQ 内置浏览器 / Chrome Remote Debug） |
| :--- | :--- |
| **1. “动效 OFF”真正生效检查** | 开启“动效 OFF”后，DevTools Computed 检查：`body > header`、`nav.tabs`、`#constantTools` 的 `backdrop-filter` 必须为 `none`；`.xvx-scene::before/::after` 必须为 `none`；全页激活的 `will-change` 与运行中 `@keyframes` 数量必须为 **0**。 |
| **2. 图层与重绘检查（Layers / Paint Flashing）** | 开启 `lite-render` / `lowmotion` 后，Chrome DevTools Layers 面板的独立合成层总数控制在 **< 20 层**（改动前仅进度条段落就会制造 60~150 层）；开启 Paint Flashing 快速上下划动，列表卡片主体区域不应整片闪烁绿框。 |
| **3. `content-visibility` 检查** | DevTools Computed 查看 `.scorecard` 和 `.composite-folder`：`content-visibility` 为 `visible`，长列表快速拖拽滚动条时不再出现明显高度跳变与顿挫。 |
| **4. 吸顶与横向溢出检查** | 移动端（`390×844`）检查 `header` 吸顶行为是否正常，且页面无横向滚动条、无文字重叠截断。 |
| **5. 真机帧率表现（Android QQ & iOS QQ）** | 在中端安卓手机 QQ 内直接打开 `OP` 页与 `B50` 列表页上下急速滑屏，Performance / 帧率监测下无明显 `> 33ms` 连续掉帧毛刺，滑屏跟手度接近原生页面；同时验证 Chrome 桌面端未命中 `lite-render` 时，X-VERSE-X 与 MATE 全套动态特效与 100% 视觉还原不受影响。 |
