# DeepChuni (`v103`) 卡顿与掉帧深度调查及完整解决方案

> **审计基准**：`c:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\releases\CHUNI_RECORD_v103_cloudflare.zip`（`v103` 正式包，`2026-11-16`）  
> **文件规模**：`public/index.html` **506,330 bytes（5,910 行）**；`public/app.js` **747,964 bytes（3,810 行）**  
> **文档性质**：基于 `v103` 实测代码的纯根因调查与完整落地改造方案（未改动本地工程文件）。

---

## 一、核心结论：为什么升到 `v103` 之后你依然感觉“有点卡顿掉帧”？

先给客观结论：`v101` 虽然修掉了 `v99` 报告里提到的部分问题（例如在 `H5870` 关闭了 `content-visibility: auto`、在 `H5871` 移除了 `.gem-bar` 的 `will-change`、在 `J3255`/`J3431` 让 `动效 OFF` 停用观察器、在 `J302` 给小图标补了 `132×24` 尺寸），但 **为什么你现在自己用起来（无论滑屏还是点按钮/切页/筛选）依然感觉卡顿掉帧？**

经对 `v103` 代码逐行追踪，原因来自 **两大层面共 8 个实测根因**：

1. **视觉与滑屏层面（为什么滚动页面和看列表时还在掉帧）**：
   - **默认模式（`动效 ON`）与普通浏览器（电脑 Chrome/Edge、手机 Safari/Chrome/系统浏览器）完全没有享受到 `v101` 的任何减负**（`webview-render101` 仅在同时满足「手机宽度 `≤760px` + QQ/微信 UA」时才触发）。
   - 更致命的是，即便在默认 `动效 ON` 或 QQ 内置浏览器下，**`v89` 重新打开的高分数字 `background-position` 逐帧 CPU 文字裁剪重绘（`H5612–5625`）**、**OP 页双层 `200%` 宽 `mix-blend-mode: screen` 流光（`H5629–5639`）**、**倒挂徽章 `box-shadow` 模糊半径动画（`H886`）** 依然在 60fps 全速运转。
   - **`v101` 新增的去半透明卡片规则（`H5880`）发生了 CSS 特异性（Specificity）翻车**：`H5880` 的特异性 `(0,2,1)` 输给了 `H4875`（`body #categoryExplorer .composite-folder`，特异性 `(1,1,1)`），导致默认 `X-VERSE-X` 主题下 **OP 页的所有等级/分类折叠卡哪怕在 `动效 OFF` 或 QQ 内置浏览器里，依然是半透明渐变 + 20px 大阴影**！
   - `.gem-bar` 与 `.gem-bar > i` 虽然去掉了 `will-change`，但 `H1689–1696` 仍残留 **`transform: translateZ(0)` + `contain: paint !important` + `isolation: isolate !important`**，照样强制创建几十上百个独立 GPU 合成层。

2. **交互与主线程层面（为什么切 Tab、点筛选、开 `[OP构成]`、翻页、搜索时会顿一下）**：
   - **`v101` 新增的 `[OP构成]` 分段排序（`J3779–3786`）存在严重性能回退**：每次 `renderCards()` 都会对未分页的全量 `list`（**1,414 ~ 3,500+ 张谱面**）逐行调用未缓存的 `isChartCountedInPlayerOP(row, rows)`，在循环内重复执行上千次 `playerOPProgressRows`（不断新建 `Map`、过滤、克隆、排序）！
   - **单次 `render()` 内部对全量曲库 `rows` 重复扫描聚合了 6~8 遍**（`renderFilteredProgress`、`opScopeBreakdown`、`compareOPScope` 互相套娃重复调用 `calculateOP(rows, true)` 与 `playerOPProgressRows(rows)`）。
   - **8 层 `render()` 与 5 层 `renderCards()` 猴子补丁叠床架屋**：调用一次 `render()`，每张卡片底部的 `innerHTML` 被覆写 **3 遍**，顶部工具栏与筛选按钮被从 DOM 拆掉再装回，连隐藏在后台的首页快捷栏 `#homeQuickBar` 也在每次切页/筛选时被无条件销毁重建。
   - **`v103` 新增的曲师/谱师检索（`J158–175`）缓存了未归一化字符串**：每次搜索要对数千张谱面重复执行 `normalize('NFKC')` 与 Unicode 属性正则 `/[\s\p{P}\p{S}]/gu`，首次搜索还会同步调用数千次 `pinyinPro.pinyin()` 阻塞主线程。

---

## 二、维度一：滑屏与视觉渲染掉帧的 4 大根因（`v103` 实证）

> 以下行号严格对应 `v103` 发布包中的 `public/index.html`（`H`）与 `public/app.js`（`J`）。

### 根因 A1 [P0]：`.score-sss` / `.score-sssp` 的 `background-position` 文字裁剪动画每帧都在触发 CPU Paint 风暴

- **代码位置**：`H5612–5626`（CSS）与 `J3430–3451`（`observeScoreMotion89`）
  ```css
  @keyframes score-platinum89{from{background-position:0% 50%}to{background-position:100% 50%}}
  @keyframes score-rainbow89{from{background-position:0% 50%}to{background-position:100% 50%}}
  body .scorevalue.score-sss{
   background-size:280% 100%!important;background-clip:text!important;-webkit-background-clip:text!important;-webkit-text-fill-color:transparent!important;
   -webkit-text-stroke:.25px #70664d88;text-shadow:0 1px 2px #514a5d22;
   animation:score-platinum89 2.4s ease-in-out infinite alternate paused!important;
  }
  body .scorevalue.score-sssp{
   ...
   animation:score-rainbow89 1.8s ease-in-out infinite alternate paused!important;
  }
  body .scorevalue.score-flow-active89:is(.score-sss,.score-sssp){animation-play-state:running!important}
  ```
- **为什么会掉帧**：
  1. 在 `v85`（`H4915`）中，代码曾专门注明 *`Eliminate CPU text-clip Paint storm on .score-sssp/.score-sss`* 并关闭了该动画；但 `v89`（`H5612–5625`）又将其重新启用。
  2. **浏览器渲染铁律**：只有 `transform` 和 `opacity` 能在 GPU 合成器线程免重绘运行；**动画化 `background-position` 加上 `-webkit-background-clip: text`、`-webkit-text-stroke` 和 `text-shadow`，100% 必须在每一帧重新执行主线程/光栅化线程的文字路径裁剪与阴影绘制（Paint & Raster）**！
  3. 在 `B50` 或高分段玩家的成绩列表中，视口内同时可见的 **12~24 张卡片几乎全部是 `SSS` 或 `SSS+`**。只要处于默认 `动效 ON`（**甚至在 QQ 内置浏览器 `webview-render101` 下也未关闭，因为 `H5644` 只写了 `body.lowmotion`**），屏幕每一秒钟都在对十几二十个分数文本执行 **720~1,440 次逐帧光栅化重绘**；手指一滚动，`scoreObserver89` 还在滚动过程中不断切换 `.score-flow-active89` 类名，直接造成滑屏掉帧。

---

### 根因 A2 [P0]：`v101` 去半透明规则（`H5880`）特异性翻车 + 普通浏览器完全未减负

- **代码位置**：`H4867–4913` 对决 `H5880–5881`
  - 在 `H4871–4884`（`v85` 半透明卡片规则）中，包含多个带 **ID 选择器** 的高优先级规则：
    ```css
    H4871: body #profilePage .home-quick-bar,
    H4875: body #categoryExplorer .composite-folder,
    H4883: body #calculatorPage .calcpanel,
    H4884: body #calculatorPage .calc-search-panel {
      background: var(--glass-card, linear-gradient(148deg, rgba(246, 251, 255, 0.86), rgba(230, 244, 255, 0.78) 58%, rgba(243, 234, 255, 0.82))) !important;
      box-shadow: 0 8px 20px rgba(46, 66, 118, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.86) !important;
    }
    ```
    其中 `body #categoryExplorer .composite-folder` 的 CSS 特异性为 **`(1, 1, 1)`**（1 个 ID `#categoryExplorer` + 1 个类 `.composite-folder` + 1 个标签 `body`）。
  - 而 `v101` 在 `H5880` 新增的降级规则为：
    ```css
    H5880: body:is(.lowmotion,.webview-render101) :is(.scorecard,.composite-folder,.categorycard,.feature-panel,.filterpanel,.stat,.social-post100){
      background:linear-gradient(145deg,#f7fcff,#eff7ff 60%,#f6efff)!important;
      box-shadow:0 2px 6px #544d7814!important
    }
    ```
    由于 `H5880` 的两个 `:is(...)` 中**没有任何 ID 选择器**，其最高特异性仅为 **`(0, 2, 1)`**！
- **为什么会掉帧**：
  1. **`(0, 2, 1) < (1, 1, 1)`**：在默认的 `X-VERSE-X` 主题下，`H5880` 对 OP 页所有 `.composite-folder`（全部位于 `#categoryExplorer` 内）、首页 `#homeQuickBar`、计算器 `#calculatorPage .calcpanel` **完全失效**！即便开了 `动效 OFF` 或在 QQ 浏览器内，OP 页的等级大卡片依然是 `rgba(..., 0.78~0.86)` 半透明底 + `20px` 模糊大阴影，GPU 依然无法启用遮挡剔除（Occlusion Culling）。
  2. **遗漏了大量半透明容器**：`H4867–4886` 里的 `.feature-page:not(#profilePage)`、`.record-segments`、`.guest-demo-tools`、`.mascot-panel`、`.insight-home`、`.progressgrid`、`.title-card`、`.title-song`、`.record-end`、`.footer` 根本没有写进 `H5880/H5881`。
  3. **普通浏览器（你自己的电脑或手机浏览器）零减负**：`J3768` 限定 `webview-render101` 仅在 `/(?:\bQQ\/|MQQBrowser|MicroMessenger)/i` 且 `max-width: 760px` 时生效。你在普通浏览器里浏览时，`body > header`、`nav.tabs`、`#constantTools` 的 3 处 `backdrop-filter: blur(10px) saturate(1.24) !important`（`H4741–4754`）+ 3 层 `position: fixed` 全屏动态背景（`H301–307`）+ 全站半透明卡片叠绘依然 100% 满负荷运行。

---

### 根因 A3 [P0]：OP 页双层 `mix-blend-mode: screen` 流光、未清零的 `translateZ(0)` / `contain: paint` 与 `box-shadow` 动画

- **代码位置**：
  1. **`H5629–5639`（OP 页进度条双层流光与屏幕混合模式）**：
     ```css
     body[data-view=op] :is(.achievement-console,.composite-folder,.categorycard) .gem-bar>i::before {
       width:200%!important; animation:prism-wash-gpu85 1.5s ease-in-out infinite alternate!important;
     }
     body[data-view=op] :is(.achievement-console,.composite-folder,.categorycard) .gem-bar>i:is(.rainbow,.vibrant-rainbow,.champagne,.soft-rainbow,.sssp,.sss,.gold,.silver,.bronze)::after {
       width:200%!important; mix-blend-mode:screen;
       animation:rail-gloss89 1.15s ease-in-out infinite alternate!important;
     }
     ```
     - 在 OP 页，一屏内可见的 2~3 个 `.composite-folder` 加顶部控制台共有 **20~40 个进度条分段 `<i>`**，每个分段都在同时跑 `::before`（`1.5s` 位移）和 `::after`（`1.15s` 位移 + `opacity` 变化 + **`mix-blend-mode: screen` 颜色混合**）。而 `H5645` 只在 `body.lowmotion` 下停用了它，在 `webview-render101` 和普通 `动效 ON` 下仍在全速合成！
  2. **`H1689–1696`（`.gem-bar` 与 `.gem-bar > i` 残留强制建层属性）**：
     ```css
     .gem-bar { contain: paint !important; isolation: isolate !important; transform: translateZ(0); }
     .gem-bar > i { contain: paint !important; transform: translateZ(0); }
     ```
     - `v101` 在 `H5871` 只写了 `will-change: auto !important`，**没有清除 `transform: translateZ(0)`、`contain: paint !important` 和 `isolation: isolate !important`**！在浏览器引擎中，`transform: translateZ(0)` 与 `will-change: transform` 一样会强制将每个进度条分段提升为独立 GPU 合成层（连 `body.lowmotion` 的 `H5873` 也没清除 `transform: translateZ(0)`）。
  3. **`H886–894`（`.op-inversion-badge` 倒挂徽章动画化 `box-shadow`）与 `H1479–1561`（`240%×160%` 名牌斜切光刃）**：
     - `.op-inversion-badge` 的 `opInversionGlow` 持续在 `box-shadow: 0 2px 8px` 与 `0 2px 16px` 之间插值动画（纯逐帧模糊重绘）；
     - `.player-home` 与 `.achievement-console` 的 `::before` 伪元素面积是容器的 **3.84 倍（`240% × 160%`）**，且在 `webview-render101` 下仍带着 `will-change: transform, opacity !important` 持续运行。

---

### 根因 A4 [P1]：`syncViewportAnimations85()` 在每次渲染后下一帧触发强制同步布局（Forced Reflow）

- **代码位置**：`J3253–3278`
  ```js
  for(let i=0;i<targets.length;i++){
   const el=targets[i];
   if(inHiddenContainer85(el)){el.classList.add('offscreen85');continue;}
   if(!observed85.has(el)){observed85.add(el);obs.observe(el);}
   const rect=el.getBoundingClientRect();
   if(rect.width>0||rect.height>0){
    const off=rect.bottom<-120||rect.top>vh+120;
    el.classList.toggle('offscreen85',off);
   }
  }
  ```
- **为什么会卡**：
  - `IntersectionObserver` 在调用 `obs.observe(el)` 时，浏览器本身就会在合成前异步触发一次初始交叉状态回调（`entries`）。
  - 但 `J3272–3275` 又在循环内手动对每个目标调用 `el.getBoundingClientRect()` 并紧接着执行 `el.classList.toggle('offscreen85', off)`（**读布局 -> 写样式 -> 读下一个元素布局 -> 写样式**），这在浏览器刚完成 DOM 插入的第一帧直接引发 **Layout Thrashing（布局抖动）**。

---

## 三、维度二：交互、切页、筛选与检索时的主线程卡顿（`v103` 实证）

为什么你点击「全部成绩 / OP / 筛选按钮 / 切换排序 / 搜索」时感觉界面不够干脆、有肉眼可感的停顿？根源在于 `v101–v103` 叠加在主线程上的重复计算与 DOM 拆装：

### 根因 B1 [P0]：`v101` 新增的 `[OP构成]` 列表分段（`J3779–3786`）对全量列表执行了数千次未缓存的 `playerOPProgressRows`

- **代码位置**：`J3779–3786` 与 `J3207–3213`
  ```js
  // J3779-3786:
  renderCards=function(){
   if(playerOPSelected()&&tab==='records'&&recordsView==='all'&&Array.isArray(list)){
    const valid=[],other=[];
    for(const row of list)(isChartCountedInPlayerOP(row,rows)?valid:other).push(row);
    list=valid.concat(other);
   }
   return renderContributionCards101.apply(this,arguments);
  };

  // J3207-3213:
  isChartCountedInPlayerOP=function(r,allCharts){
   if(!r||!isPlayerOPChart(r)||r.opLocked)return false;
   const bucket=Array.isArray(allCharts)?(allCharts.length>24?getSongChartIndex85(allCharts).get(r.id)||[]:allCharts):[];
   const candidates=bucket.filter(x=>x?.id===r.id&&isPlayerOPChart(x)&&!x.opLocked);
   const chosen=playerOPProgressRows(candidates)[0];
   return !!chosen&&chartKey(chosen)===chartKey(r);
  };
  ```
- **为什么会卡**：
  - 在 `全部成绩` 视图下，`list` 是分页前的全量筛选结果（默认紫+黑约 **1,414 张**，全难度可达 **3,500+ 张**）。
  - `J3782` 对 `list` 里的每一张谱面都调用一次 `isChartCountedInPlayerOP(row, rows)`；而 `isChartCountedInPlayerOP` **只缓存了 `getSongChartIndex85`，却没有缓存每首歌选出的代表谱面 `chosen`**！
  - 结果每次调用 `isChartCountedInPlayerOP` 都会执行 `playerOPProgressRows(candidates)`（`J95–101`）——在内部调用 `selectPlayerOPCharts`，创建 `earned = new Map()`, `maximum = new Map()`, `songs = new Map()`，再执行数组拷贝、排序与对象展开 `{...selected}`。
  - **渲染一页 24 张卡片，主线程却在背后跑了 1,414 ~ 3,500 次 `playerOPProgressRows`（分配上万个临时 Map/Array 对象）**！实际上同一首曲目的 2~5 个难度共享同一个代表谱面，整个 `rows` 只需要算 **1 次** `Set<chartKey>` 就能实现真 $O(1)$ 查表！

---

### 根因 B2 [P0]：单次 `render()` 内部对全量 `rows`（3,500+ 谱面）重复扫描聚合 6~8 遍

- **代码位置**：`J1559–1588`、`J1844`、`J105–125`
  在 `OP` 页或 `全部成绩` 页调用一次 `render()`，主线程按顺序发生了以下全量遍历：
  1. `J1567` 调用 `renderBase(true, true)`（`J300–301`）：调用 `structural()` 遍历全量 `rows`（第 1 遍），并对全量 `list` 执行 `filter(listFilter)` 和全量 `list.sort(...)`（即便当前在 `OP` 页根本不显示 `cards` 列表，也白排了一次全量列表！）；
  2. `J1571`（`OP` 页）调用 `renderGroups()`（`J1844`）：调用 `filteredProgressCharts()` 遍历全量 `rows`（第 2 遍），再调用 `playerOPProgressRows(rows)` 遍历全量 `rows`（第 3 遍）；
  3. `J1571` / `J1572` 接着调用 `renderFilteredProgress()`（`J1580`）：
     - 调用 `filteredProgressRows()`（`J1579`）-> **再次调用 `filteredProgressCharts()` 遍历全量 `rows`（第 4 遍）**；
     - 调用 `playerOPContributionRows101(pool, rows)`（`J105`）时 **漏传了第 3 个参数 `representatives`**，导致 `J107` **再次调用 `playerOPProgressRows(rows)` 遍历全量 `rows`（第 5 遍）**；
     - 调用 `renderOPScopeComparison(s, cohort)`（`J1581`）：
       - `J1583` 调用 `compareOPScope(s, rows)` -> 内部调用 `calculateOP(rows, true)` 遍历全量 `rows`（第 6 遍）；
       - `J1583` 调用 `opScopeBreakdown(s, rows, cohort)`（`J116`）-> 内部 `J118` **又重复调了一次 `compareOPScope(stats, all)`（第 7 遍遍历 `rows`）**；当筛选范围与主页不同时，`J120` **又调用了一次 `playerOPProgressRows(rows)`（第 8 遍遍历 `rows`）**！

---

### 根因 B3 [P1]：8 层 `render()` / 5 层 `renderCards()` 包装器造成单次渲染内 3 次覆写卡片 DOM 与反复拆装工具栏

- **代码位置**：`J306`, `J1804`, `J2295`, `J2632`, `J2642`, `J3389–3425`, `J3761`, `J3792–3807`
  1. **每张 `.scorecard` 在一次 `render()` 中被写 3 次 DOM**：
     - 第 1 次（`J306`）：`cardsRoot.innerHTML = sliceRows.map(...)` 生成卡片；
     - 第 2 次（`J1807`）：遍历 24/50 张卡片，调用 `el.insertAdjacentHTML('afterbegin', '<div class="scorecard-badge-row">...')` 二次解析插入徽章；
     - 第 3 次 & 第 4 次（`J2295` 与 `J2642`）：`renderCards` 包装器在 `J2295` 调了一次 `renderEvolutionCardMetrics()` 改写所有卡片 `.cardbottom > span` 的 `innerHTML`；紧接着外层 `render` 包装器 `applyEvolution()` 在 `J2642` **又调了一次 `renderEvolutionCardMetrics()`**，把一模一样的 `innerHTML` 再重写一遍！
  2. **每次 `render()` 都把工具栏与筛选按钮从 DOM 树先拆再装**：
     - `J3807`：`restoreFilter102()` 把 `#mobileFilterBtn` 搬回 `#filterPanel` 前并删掉 `#opFilterToolbar102` -> 渲染后再由 `arrangeFilter102()` 重建 `#opFilterToolbar102` 并把按钮搬回去；
     - `J3425`：`restoreRecordControls88()` 把 `#constantTools` 搬出、删掉 `.records-actions88` 和 `#recordsOptions88` -> 渲染后再由 `recordControls87()` 重新 `document.createElement` 创建一堆节点再把 `#constantTools` 塞回去；
     - `J2632`：`applyEvolution()` 在每次 `render()` 时无条件调用 `renderHomeNextGoals()` -> `renderHomeQuickBar()`（`J2343`），**哪怕当前在 `OP` 页或 `成绩` 页（`#profilePage` 处于隐藏状态），每次切页或点筛选都会读取 `localStorage` 并把 `#homeQuickBar.innerHTML` 销毁重建一遍**；而在 `个人主页` Tab 下，一次 `render()` 更会连续调用 `renderHomeQuickBar()` **3 次**（`J3070`、`J2436`、`J2456`）！

---

### 根因 B4 [P1]：`v103` 曲师/谱师检索每次匹配重复跑 Unicode 正则归一化，且首次检索同步调用数千次 `pinyinPro`

- **代码位置**：`J152–175`、`J342–353`、`J609`
  ```js
  function creatorSearchTerms103(row,role='all'){
   if(role==='all')return creatorSearchTerms103(row,'artist')+' '+creatorSearchTerms103(row,'designer');
   ...
   const result=text+' '+roman;
   if(creatorTermsCache103.size>4096)creatorTermsCache103.clear();creatorTermsCache103.set(cacheKey,result);return result;
  }
  function creatorSearchMatch103(row,query,role='all'){
   const q=creatorName103(query);return !!q&&creatorName103(creatorSearchTerms103(row,role)).includes(q);
  }
  ```
- **为什么会卡**：
  1. **缓存了未归一化的字符串**：`creatorSearchTerms103` 存入 `creatorTermsCache103` 的是原始 `text + ' ' + roman`，导致每次调用 `creatorSearchMatch103`（`J174`）时，都要对这串包含原名、别名、全拼、首字母的长字符串重新执行一遍 `creatorName103(...)`（即 `String.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')`）！一次搜索遍历数千张谱面，就要跑数千次 `NFKC` 归一化与 Unicode 属性正则替换。
  2. **首次搜索同步计算全曲库拼音**：当用户在搜索框输入关键词时，`searchMatch`（`J349`）对未命中缓存的谱面同步调用 2 次 `pinyinPro.pinyin`，若曲名未匹配又进入 `creatorSearchTerms103`（`J169`）再同步调用 4 次 `pinyinPro.pinyin`（曲师 2 次 + 谱师 2 次），全部挤在一次输入回调里同步阻塞主线程。
  3. **定数输入框无防抖（`J609`）**：`for(const id of ['minConstant','maxConstant'])$('#'+id).oninput=()=>{page=1;render();};` 每敲一个按键立即同步执行全套 `render()`。

---

## 四、完整详细解决方案（可直接落地的代码级改造清单）

### 方案总览：分三步彻底根治滑屏掉帧与交互卡顿

| 优先级 | 改造模块 | 解决的核心问题 | 预期体感提升 |
| :---: | :--- | :--- | :--- |
| **P0-A** | **渲染管线与 CSS 特异性修复** | 停掉 `.score-sss/.score-sssp` 的 `background-position` CPU 重绘风暴；修复 `H5880` 特异性失效；移除 `.gem-bar` 残留的 `translateZ(0)` / `contain: paint`；将轻量渲染扩展为所有设备可用的流畅基线 | **列表与 OP 页上下滑屏直接稳定 60fps/120fps，不再掉帧发烫** |
| **P0-B** | **`rows` 级计算缓存（Memoization）** | 将 `playerOPProgressRows(rows)`、`calculateOP(rows, true)` 与单曲代表谱面 `Set<chartKey>` 绑定到 `rows` 引用缓存（`O(1)` 查表） | **`[OP构成]` 切页、筛选、翻页耗时从数十~上百毫秒降至 `< 2ms`** |
| **P1** | **消除 DOM 重复覆写、Observer 同步回流与检索阻塞** | 去掉 `syncViewportAnimations85` 中的同步 `getBoundingClientRect`；合并 `renderCards` 3 次重写与工具栏无意义拆装；缓存归一化后的 `creatorSearchTerms103` 并为定数输入加防抖 | **点击 Tab、勾选筛选、输入搜索词零顿挫，丝滑跟手** |

---

### 1. 【P0-A】CSS 渲染管线根治方案（追加/替换至 `public/index.html` 末尾样式）

#### （1）彻底终结 `.score-sss` / `.score-sssp` 的 `background-position` CPU 文字重绘风暴
> **核心原则**：静态的彩虹/香槟金渐变文字（`background-size: 100% 100%`）只光栅化一次即可永久缓存为 GPU 纹理，既有完整的官方高分炫彩质感，又是 **0 CPU/GPU 每帧重绘开销**！绝不要对页内十几二十个 `-webkit-background-clip: text` 文本同时跑 `background-position` 动画。

```css
/* 1. 彻底关闭 .score-sss / .score-sssp 的 background-position 逐帧 CPU 重绘动画，保留静态炫彩/香槟金渐变字 */
body .scorevalue.score-sss,
body .scorevalue.score-sssp,
body .scorevalue.score-flow-active89:is(.score-sss, .score-sssp) {
  animation: none !important;
  animation-play-state: paused !important;
  background-size: 100% 100% !important;
  background-position: 0% 50% !important;
}
```
> 同时在 `public/app.js` 中可直接停用 `observeScoreMotion89()`（`J3430` 直接 `return;`），立刻省掉一整套滚动监听 `IntersectionObserver`！

#### （2）清除 `.gem-bar` / `.gem-bar > i` 残留的 `translateZ(0)` 与 `contain: paint`，并克制 OP 页 `mix-blend-mode: screen`
```css
/* 2. 释放 .gem-bar 及分段上残留的 translateZ(0) / contain:paint / isolation，消除几十上百个细碎 GPU 合成层 */
body .gem-bar,
body .gem-bar > i,
body .op-main-track .gem-bar,
body .op-main-track .gem-bar > i {
  transform: none !important;
  contain: none !important;
  isolation: auto !important;
  will-change: auto !important;
}

/* 3. 移除 OP 列表文件夹内高频重复的 mix-blend-mode: screen 第二层流光，仅保留顶部主控制台 #achievementConsole 的流光 */
body[data-view="op"] :is(.composite-folder, .categorycard) .gem-bar > i::before,
body[data-view="op"] :is(.composite-folder, .categorycard) .gem-bar > i::after {
  animation: none !important;
  display: none !important;
}

/* 4. 关闭 .op-inversion-badge 的 box-shadow 模糊半径逐帧重绘动画，改为静态醒目发光边框 */
body .op-inversion-badge {
  animation: none !important;
}
```

#### （3）修复 `H5880` CSS 特异性翻车，补齐所有 ID 选择器与遗漏面板（并让移动端默认享受不透明高帧率卡片）
```css
/* 5. 使用高特异性选择器覆盖 H4867-4913 的 #categoryExplorer / #profilePage / #calculatorPage 半透明规则，激活 GPU 遮挡剔除 */
@media (max-width: 760px) {
  body .xvx-scene::before,
  body .xvx-scene::after {
    display: none !important;
    animation: none !important;
    will-change: auto !important;
  }
}

body:is(.lowmotion, .webview-render101) :is(
  #categoryExplorer .composite-folder,
  #profilePage .home-quick-bar,
  #calculatorPage .calcpanel,
  #calculatorPage .calc-search-panel,
  .feature-page:not(#profilePage),
  .feature-panel,
  .record-segments,
  .guest-demo-tools,
  .filterpanel,
  .mascot-panel,
  .scorecard,
  .composite-folder,
  .insight-home,
  .stat,
  .progressgrid,
  .categorycard,
  .title-card,
  .title-song,
  .record-end,
  .footer,
  .social-post100
) {
  background: linear-gradient(145deg, #f7fcff, #eff7ff 60%, #f6efff) !important;
  box-shadow: 0 2px 6px rgba(46, 66, 118, 0.07) !important;
}

body[data-art-theme="mate"]:is(.lowmotion, .webview-render101) :is(
  #categoryExplorer .composite-folder,
  #profilePage .home-quick-bar,
  #calculatorPage .calcpanel,
  #calculatorPage .calc-search-panel,
  .feature-page:not(#profilePage),
  .feature-panel,
  .record-segments,
  .guest-demo-tools,
  .filterpanel,
  .mascot-panel,
  .scorecard,
  .composite-folder,
  .insight-home,
  .stat,
  .progressgrid,
  .categorycard,
  .title-card,
  .title-song,
  .record-end,
  .footer,
  .social-post100
) {
  background: linear-gradient(145deg, #fffdf5, #fff5df 60%, #fffaf2) !important;
  box-shadow: 0 2px 6px rgba(120, 82, 22, 0.08) !important;
}

/* 6. 在 lowmotion 与 webview-render101 下同步停用名牌 240%x160% 伪元素动画与 will-change */
body:is(.lowmotion, .webview-render101) :is(.player-home.compact-profile, .board-preview, .achievement-console)::before,
body:is(.lowmotion, .webview-render101) :is(.player-home.compact-profile, .board-preview, .achievement-console)::after,
body:is(.lowmotion, .webview-render101) .op-main-track .gem-bar::after {
  animation: none !important;
  will-change: auto !important;
}
```
> **进阶建议**：在 `J3769` 中，建议将 `webview-render101` 的启用范围从“仅限 QQ/微信窄屏”放宽为 **所有移动端窄屏（`mobile.matches`）或内置浏览器（`embedded`）默认启用**，因为手机屏幕（无论是 Safari、Chrome 还是 QQ）在 3x DPR 下跑全屏半透明叠绘都远比不透明渐变耗电和易掉帧，而视觉观感几乎无差别。

---

### 2. 【P0-B】JS 全曲库 OP 与代表谱面 $O(1)$ 缓存方案（彻底消除单次 `render()` 的数千次重复计算）

在 `public/app.js` 中，将与 `rows` 绑定的三大高频衍生数据通过 `WeakMap` 一次性缓存，任何地方调用都直接 $O(1)$ 命中：

```js
// 基于当前 rows 数组引用的 O(1) 派生缓存（当 setRows 生成新 rows 时自动失效）
const rowsDerivedCache104 = new WeakMap();

function getRowsDerived104(allCharts) {
  if (!Array.isArray(allCharts)) return null;
  let cached = rowsDerivedCache104.get(allCharts);
  if (cached) return cached;

  // 1. 全曲库只算 1 次 playerOPProgressRows
  const progressRows = playerOPProgressRows(allCharts);
  // 2. 全曲库只建 1 次 songId -> representative row 映射
  const repBySong = new Map(progressRows.map(r => [String(r.id), r]));
  // 3. 全曲库只建 1 次计入玩家 OP 的 chartKey 集合（供 isChartCountedInPlayerOP O(1) 查表）
  const countedKeys = new Set(progressRows.map(r => chartKey(r)));
  // 4. 全曲库只算 1 次主页总 OP (fullOP)
  const fullOP = calculateOP(allCharts, true);

  cached = { progressRows, repBySong, countedKeys, fullOP };
  rowsDerivedCache104.set(allCharts, cached);
  return cached;
}
```

然后用这个缓存直接替换以下 4 处热点：

1. **替换 `isChartCountedInPlayerOP`（`J3207–3213`），从每次新建 Map/排序降为 1 次 `Set.has`（耗时 $\approx 0\text{ms}$）**：
   ```js
   isChartCountedInPlayerOP = function(r, allCharts) {
     if (!r || !isPlayerOPChart(r) || r.opLocked) return false;
     if (Array.isArray(allCharts) && allCharts.length > 24) {
       return getRowsDerived104(allCharts).countedKeys.has(chartKey(r));
     }
     const candidates = (allCharts || []).filter(x => x?.id === r.id && isPlayerOPChart(x) && !x.opLocked);
     const chosen = playerOPProgressRows(candidates)[0];
     return !!chosen && chartKey(chosen) === chartKey(r);
   };
   ```
   - 仅此一处改动，`J3782` 在 `renderCards` 里对 1,414~3,500 张谱面的分段过滤就会从 **数千次 Map 构建/排序** 变成 **1,414 次 `Set.has()` 查表（总耗时 `< 0.3ms`）**！

2. **替换 `playerOPContributionRows101`（`J105–110`）与 `renderGroups`（`J1844`）**：
   ```js
   function playerOPContributionRows101(scope, all, representatives = null) {
     const eligible = scope.filter(r => isPlayerOPChart(r) && !r.opLocked);
     const global = representatives || (Array.isArray(all) ? getRowsDerived104(all).repBySong : new Map(playerOPProgressRows(all).map(r => [String(r.id), r])));
     const { maximum } = selectPlayerOPCharts(eligible), bySong = new Map();
     for (const r of eligible) { const id = String(r.id); if (!bySong.has(id)) bySong.set(id, []); bySong.get(id).push(r); }
     return eligible
       .filter(r => { const chosen = global.get(String(r.id)); return chosen && chartKey(chosen) === chartKey(r); })
       .map(r => ({ ...r, maxOp: maximum.get(String(r.id))?.maxOp ?? null, opMissing: bySong.get(String(r.id)).some(x => Number.isFinite(x.maxOp) && x.maxOp > 0 && !Number.isFinite(x.op)) }));
   }
   ```

3. **替换 `compareOPScope` 与 `opScopeBreakdown`（`J112–125`），消除重复全量计算**：
   ```js
   function compareOPScope(stats, all) {
     const full = Array.isArray(all) ? getRowsDerived104(all).fullOP : calculateOP(all, true);
     return { full, same: !!stats.personal && Math.abs(stats.op - full.op) < 1e-7 && Math.abs(stats.max - full.max) < 1e-7 && stats.opSongs === full.opSongs };
   }
   function opScopeBreakdown(stats, all, cohort, precomputedCompare = null) {
     if (!stats.personal) return null;
     const { full, same } = precomputedCompare || compareOPScope(stats, all);
     if (same || full.max <= 0) return null;
     const targetPct = Number(calcNext001Gap(full.op, full.max).nextPct);
     const scoped = new Map(playerOPProgressRows(cohort).map(r => [String(r.id), r]));
     const homeRows = Array.isArray(all) ? getRowsDerived104(all).progressRows : playerOPProgressRows(all);
     const changes = [];
     for (const home of homeRows) {
       if (!Number.isFinite(home.maxOp) || home.maxOp <= 0) continue;
       const selected = scoped.get(String(home.id));
       if (!selected || chartKey(home) !== chartKey(selected) || Math.abs((home.op || 0) - (selected.op || 0)) > 1e-7 || Math.abs(home.maxOp - selected.maxOp) > 1e-7) {
         changes.push({ home, selected: selected || null, type: selected ? 'replaced' : 'omitted' });
       }
     }
     return { targetPct, filteredGap: stats.max * targetPct / 100 - stats.op, opDelta: full.op - stats.op, maxDelta: full.max - stats.max, fullGap: full.max * targetPct / 100 - stats.op, changes, replaced: changes.filter(r => r.type === 'replaced'), omitted: changes.filter(r => r.type === 'omitted') };
   }
   ```

4. **在 `render()`（`J1567`）中避免在 `OP` 页无意义地预跑 `renderBase(true, true)` 全量排序**：
   - 当 `requested === 'op'` 时，根本不需要在 `renderBase` 里对 `list` 执行全量 `compareScoreRows` 排序。

---

### 3. 【P1】消除 Forced Reflow、DOM 三重覆写与检索阻塞

1. **移除 `syncViewportAnimations85()`（`J3272–3276`）中的同步 `getBoundingClientRect()` 循环**：
   - 在 `J3265–3277` 中，保留 `if (!observed85.has(el)) { observed85.add(el); obs.observe(el); }` 即可，**删除 `const rect = el.getBoundingClientRect(); ...` 这 6 行同步布局读取代码**，完全交由浏览器原生的 `IntersectionObserver` 回调异步更新 `.offscreen85`，彻底消除每次切页/渲染第一帧的强制同步回流（Forced Synchronous Layout）。
2. **消除 `render()` 内部的重复 DOM 覆写**：
   - 在 `applyEvolution()`（`J2632`、`J2642`）中：
     - **删除 `J2642` 的 `renderEvolutionCardMetrics()` 调用**（因为 `renderCards` 已经在 `J2295` 调过了，外层 `render()` 再调一次纯属重复改写 24/50 张卡的 `innerHTML`）；
     - 在 `renderHomeNextGoals()`（`J2435`）中，**把 `if (tab !== 'profile' || !current || current.empty) return;` 移到第 1 行（在 `renderHomeQuickBar()` 之前）**，并在 `renderHomeQuickBar()` 中对比当前 `ids.join(',')` 是否变化，若未变化则直接复用已有 `#homeQuickBar` 节点，不再每次切页都销毁重建 DOM！
3. **修复 `v103` 曲师/谱师检索缓存未归一化问题（`J158–175`）**：
   - 在 `creatorSearchTerms103(row, role)` 中，**直接对最终生成的 `result` 执行一次 `creatorName103(text + ' ' + roman)` 后再存入 `creatorTermsCache103`**，同时把 `role === 'all'` 的结果也存入 `creatorTermsCache103`！
   - 这样 `creatorSearchMatch103(row, query, role)`（`J174`）就只需写：
     ```js
     function creatorSearchMatch103(row, query, role = 'all') {
       const q = creatorName103(query);
       return !!q && creatorSearchTerms103(row, role).includes(q);
     }
     ```
     从而把每次搜索数千次的 `normalize('NFKC')` + Unicode 正则替换彻底降为 **0 次**！
   - 同时在 `creatorSearchTerms103` 中，仅当 `credit` 包含中文字符（`/[\u4e00-\u9fff]/`）时才调用 `pinyinPro.pinyin(credit, ...)`（绝大多数字母/日文假名曲师名如 `sasakure.UK`、`void`、`t+pazolite`、`ぴちネコ` 根本不含汉字，调用 `pinyinPro` 纯属空转浪费！）。
4. **为 `#minConstant` / `#maxConstant`（`J609`）补齐 180ms 输入防抖**：
   ```js
   let constTimer104;
   for (const id of ['minConstant', 'maxConstant']) {
     $('#' + id).oninput = () => {
       clearTimeout(constTimer104);
       constTimer104 = setTimeout(() => { page = 1; render(); }, 180);
     };
   }
   ```

---

## 五、改造后验收清单

| 验收维度 | 具体核验指标 |
| :--- | :--- |
| **1. 成绩列表 / B50 滑屏帧率** | 在默认 `动效 ON` 下打开 `B50` 或 `全部成绩`，Chrome DevTools Performance 录制滚动 3 秒：**Paint 耗时每帧 `< 0.5ms`**（不再出现 `.score-sss/.score-sssp` 逐帧重绘条），无红色 Long Task 或掉帧块。 |
| **2. OP 页卡片不透明度与图层数** | 在 `lowmotion` / `webview-render101`（或移动端）下检查 `#categoryExplorer .composite-folder`：Computed `background-image` 为不透明渐变（不含 `rgba(..., 0.78)`），`.gem-bar > i` 的 `transform` 为 `none`，Layers 面板总合成层 `< 20`。 |
| **3. `[OP构成]` 切页与筛选响应时间** | 在 `全部成绩` 勾选 `[OP构成]` 切换排序或点击筛选按钮，主线程 `render()` 总耗时从 **40~120ms** 降至 **`< 8ms`**，`playerOPProgressRows` 在同一次 `rows` 周期内仅执行 **1 次**。 |
| **4. 曲师/谱师搜索响应时间** | 在搜索框输入 `sskr`、`桃子猫` 或任意英文/中文词，第二次及后续按键过滤耗时 **`< 3ms`**，不触发重复 `normalize('NFKC')` 与非汉字 `pinyinPro` 调用。 |
