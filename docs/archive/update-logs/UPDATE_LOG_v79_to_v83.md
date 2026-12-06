# DeepChuni | 深度推分 完整更新日志（对比 v79：v80 → v83）

- **对比基线**：`v79`（`CHUNI_RECORD_v79_complete.zip`，线上版本 ID `3fdbc07f-814b-4b24-ba84-1d02851eb7f5`，58/58 回归测试）
- **当前版本**：`v83`（`CHUNI_RECORD_v83_complete.zip`，线上版本 ID `1ccc2aa6-8ceb-4071-9970-4dda3ff47cc9`，62/62 回归测试）
- **线上地址**：<https://deepchuni.xyz>（数据库与账号数据完整保留，v79 至 v83 期间无破坏性库表迁移）

---

## 一、版本总览（v79 → v83 演进对比）

| 版本 | 对应需求核心 | 关键实现与视觉/功能变化 | 测试规模 | 运行时产物 SHA256 | Cloudflare Worker Version ID |
| --- | --- | --- | --- | --- | --- |
| **v79（基线）** | 落雪 OAuth、好友查分、成长记录 | 确立落雪授权与成长快照体系，前端仍有白色顶框与实心白板卡片 | 58 / 58 | — | `3fdbc07f-814b-4b24-ba84-1d02851eb7f5` |
| **v80** | 文案润色、顶栏美化、快捷同步、角色 ID 自动匹配头像/Avatar | 润色全站文案、顶部毛玻璃化、新增快捷同步优先数据源与角色 ID 联动（未匹配初次默认 Whalpen） | 59 / 59 | `5e180bb89a5b7e0b6579de1c48427f925b844b90028b0fcf89763ee101aa2a7f` | `6edb6643-4259-4aff-9244-cad0a2f92c7f` |
| **v81** | 顶栏/版本栏不换行、功能区去大白板、B50 均分分类展示 | 锁定移动端单行顶栏及「曲库/定数版本/美术」同行不换行；全站主区域毛玻璃化；按 `Old + New` / 传统与混合口径分类展示均分 | 60 / 60 | `965e39c03b4bfb5d7d6946461d16c67f49a90b1fd1b1ed7e0093557046a73166` | `79b6427d-7e49-4805-9431-d5c56ec71f0c` |
| **v82** | 彻底消除剩余大白板、B50 筛选区改紧凑、版本进度下拉对齐 | 全站 `<select>`/按钮/工具栏/#viewNote 统一毛玻璃；B50 操控区与 `#listHeader` 高密度重排（首屏 275px 即出第 1 卡）；修复 `#versionRegion` 挤占下方卡片问题 | 61 / 61 | `1e36381f626e82bd21d790f01d53ae2b376c8d5aab9c7e4fd4ab2a07b535ebf5` | `221207b0-d81c-4b7d-9920-8336281458a9` |
| **v83（当前）** | 工具箱收纳、首页自定义 3 快捷、首屏见下一步目标、计算器/群体样本去白板+首屏见数据、页脚修复 | 移除首页多行工具网格，保留单行 3 快捷 + `🧰 工具箱`（9 工具 + 自定义 3 项）；个人主页直达「下一步目标」；计算器/群体样本/页脚全毛玻璃；压缩统计/样本说明、修复状态竖排与页脚按钮裁切 | 62 / 62 | `0bb5bb5a55309e2508792bd760bcf85ef9179d325894f089708c69dbbf1bb67d` | `1ccc2aa6-8ceb-4071-9970-4dda3ff47cc9` |

---

## 二、全阶段用户诉求原话与逐项落地明细

> 说明：以下严格按实际对话时间顺序（UTC+8）完整收录自 `v79` 发布之后你提出的所有诉求原话（一字未改），并对应列出每次改动的具体模块与功能细节。

### 阶段 0：v79 衔接与生态命名/审核准备（v80 前置）

- **用户原话（2026-11-12 22:00:02）**：
  > 给鲸鱼企鹅起个英文名
- **用户原话（2026-11-12 22:02:14）**：
  > 最新版部署包在哪？
- **用户原话（2026-11-12 23:10:21）**：
  > 登记新应用  
  > 应用名称与描述将展示在用户的授权页上，请如实填写。 提交后由水鱼进行审核，审核结果会在本页显示。  
  > 应用名称：`DeepChuni | 深度推分`（不超过 20 个字，将作为授权页上的应用标题展示。）  
  > 应用描述：`获取用户中二游戏数据 查看op 等级进度 分析rating等`（不超过 100 个字，用于说明该应用的用途。）  
  > 主页地址（可留空）：`https://deepchuni.xyz/`（如填写，须可公开访问；提交时将对该地址发起一次请求校验。）  
  > 接入方式：`bot / 工具`（设备码绑定 + 换票，无需回调地址） / `网页 / 客户端应用`（授权码 + PKCE，需要回调地址）  
  > 部署形态：`由你自己部署运行`（机密客户端，使用 client_secret） / `分发给用户各自部署`（公开客户端，不使用 client_secret。插件、桌面程序、微信小程序等需要分发的应用，请选择公开客户端。公开客户端不签发 client_secret， bot 形态改用设备码绑定换取 refresh token ，由你的应用为每位用户各自保存。）  
  > 回调地址（仅网页应用）：`https://example.com/callback`（每行一个。授权时须与此处登记的地址逐字符一致；本机地址之外须使用 https 。桌面程序填 http://127.0.0.1/callback 一类的回环地址即可， 端口不参与比对，运行时用系统分配的端口不必回来改登记。）  
  > 需要的权限：`profile`（读取你的用户名、昵称、头衔）、`email`（读取你的账号邮箱及其是否已验证）、`prober.profile.read`（读取你在查分器的资料 Rating、姓名框等）、`prober.records.read`（读取你的舞萌 DX 成绩）、`prober.records.write`（代你上传、修改舞萌 DX 成绩）、`chunithm.records.read`（读取你的中二节奏成绩）、`chunithm.records.write`（代你上传、修改中二节奏成绩）。请仅申请实际需要的权限。首次申请或新增写入权限将转由人工审核；已人工批准的写入权限未增加时交由 AI 审核。 审核通过前写入权限不会生效。  
  > 我要怎么填写？
- **用户原话（2026-11-12 23:13:24）**：
  > https://maimai.diving-fish.com/manual/docs/category/%E5%BC%80%E5%8F%91%E8%80%85%E6%96%87%E6%A1%A3  
  > 我已经通过审核 下一步怎么做？

**落地关联**：确定站点吉祥物英文名（默认白鲸企鹅形象沿用至 `v80` 角色匹配兜底策略 `avatar-blue-whale-reference` / `Whalpen`），并完成水鱼 OAuth 新应用登记指导与品牌命名 `DeepChuni | 深度推分` 的统一。

---

### 阶段 1：v79 → v80（文案润色、顶栏磨砂美化、快捷同步与角色 ID 联动）

- **用户原话（2026-11-13 13:26:16）**：
  > @[c:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\releases] 现在版本已经更新到v79 优化所有操作说明和文案逻辑 让文字更加自然生动，并且把顶上的白框美化 这个白框看起来不太贴合背景。在编辑资料可以首选“快捷同步”的优先数据源。当一键同步的时候 哪个优先就用哪个的数据，编辑资料卡也要加上绑定的数据信息，并且 我发现落雪和水鱼都可以获取用户的角色id，如果同步的时候有角色id与avatar里角色id匹配 头像和avatar自动更换成对应的，否则不替换，使用默认avatar
- **用户原话（2026-11-13 14:03:33）**：
  > 直接在cloudfare发布新版本

**对比 v79 的具体更新（v80）**：
1. **全站文案与操作引导自然化润色**：梳理 `src/page.html`、`src/app.js`、`src/features.js`、`src/avatars.js` 与 `src/theme-controller.js` 的操作说明、绑定提示、弹窗文本及空状态反馈，统一站点品牌标识为 `DeepChuni | 深度推分`。
2. **顶部导航栏磨砂玻璃美化**：新增 `src/interface80.css` 并合入 `scripts/compose.mjs`，移除 `body > header > .head` 纯白实体底框，为 `body > header` 应用渐变半透明毛玻璃（`backdrop-filter: blur(22px) saturate(...)`），分别适配 `X-VERSE-X` 与 `MATE` 双主题。
3. **编辑资料绑定信息展示 + 快捷同步优先数据源**：
   - `src/server.js` 扩展 `GET /api/session`（新增 `quickSyncSourceId` 及源的 `syncable`、`quickSyncPriority`、`displayName`、`avatar`、`characterId`、`characterMatch` 字段），新增 `POST /api/account/quick-sync`（鉴权、同源校验、禁止对纯 `csv`/`json` 导入源设置优先同步，写入 `sources.preferences.quickSyncPriority`，免数据库迁移）。
   - 编辑资料弹窗（`#profileEditor`）增加「已绑定数据源信息」（`#profileBoundInfo`）与「快捷同步优先数据源」（`#quickSyncSourceSelect`）。
   - 存在优先数据源时，主页 `#homeSync` 与顶部 `#globalSync` 显示「⚡ 快捷同步」并附优先源徽标，一键同步时优先刷新该源并自动切至对应档案。
4. **落雪 / 水鱼角色 ID 自动匹配站内头像与看板 Avatar**：
   - 基于 `src/avatar-catalog.json`（1640 项角色资产，1434 项带唯一整型 `gameId`）在 `src/score-server.js` 实现 `applySyncedAvatarPreference`。
   - 扩展 `src/fish-records77.js` 提取 `character?.id` / `character_id` / `chara_id`，打通 `src/fish-oauth77.js`、`src/growth79-server.js`、`src/json-import.js`、`src/server.js`。
   - 同步命中角色 ID 时自动切换头像与看板 Avatar 并清除 `avatarData` 自定义上传覆盖；未返回或未命中时保留既有头像（初次绑定使用默认 `avatar-blue-whale-reference` / Whalpen）。

---

### 阶段 2：v80 → v81（顶栏/版本栏防换行、全站去白板、B50 均分规则显示）

- **用户原话（2026-11-13 14:09:41，附带 1 张移动端截图 `media_1794550052263_9a8af868.jpg`）**：
  > 上面的区域看起来太宽了，不要让他换行。把曲库 定数版本 美术的位置缩小 不要换行。另外所有这些功能区域都进行美术优化，不要看起来背景有个大白板。在b50那里的时候，要显示均分，如果是old+new的计算方法，就显示：均分：xx（oldxx+new++）如果是lmnp 或者lmn 或者是混合b30/混合b50 就直接写均分：xx
  > 这次更改 直接部署到cloudfare，不需要我确认

**对比 v79 / v80 的具体更新（v81）**：
1. **顶部栏与版本切换栏单行紧凑布局**：
   - 新增 `src/interface81.css` 覆盖 `src/interface76.css` 对 `.head` 的强制换行，锁定桌面端（`51px`）与移动端（`45px`）单行顶栏且零横向溢出。
   - 精简 `src/refactor.js` 与 `src/theme-controller.js` 选项文本（地区：`国服` / `日服`；美术：`自动` / `X-VERSE-X` / `MATE`），锁定「曲库 + 定数版本 + 美术」在 320px/390px/桌面端全视口保持单行横排不换行。
2. **全站核心功能区域毛玻璃视觉优化**：
   - 通过 `src/interface81.css` 覆盖 `upgrade17.css` 与 `evolution.css` 中的纯白底板规则，按 `X-VERSE-X` 与 `MATE` 分别定制渐变毛玻璃、描边与阴影，美化导航栏、查询栏、侧边栏、演示栏、B50 分段控件、谱面卡片、筛选面板、个人工具箱、版本进度、计算器及页脚，并兼容外观弹窗 `--panel-strength` 不透明度调节。
3. **B50 均分显示修复与口径分类展示**：
   - 修复 `src/refactor.js` 中 `#viewNote` 在列表渲染后未解除 `hidden` 的问题。
   - **Old + New 口径（VERSE / X-VERSE / X-VERSE-X / MATE）**：默认官方 B50 显示 `均分：xx（Old xx + New xx）`；切至仅 `NEW 20` 或 `OLD 30` 时同步给出当前分组均分与完整 B50 参考。
   - **传统 B30 口径（LMN / LMNP）及全曲混合榜单（混合 B30 / 混合 B50）**：直接简洁显示 `均分：xx`，不附拆分后缀。

---

### 阶段 3：v81 → v82（彻底消除残留白板、B50 筛选区紧凑化、版本进度修复）

- **用户原话（2026-11-13 14:31:42，附带 2 张移动端截图 `media_1794551455641_794cde2a.jpg`、`media_1794551457608_9a2820d9.jpg`）**：
  > 把所有这种大白板的不美观的都改好看，另外把b50那里的显示区域改紧凑，你没发现b50那里筛选的地方太宽松了吗？
- **用户原话（2026-11-13 14:32:01，附带 2 张移动端截图 `media_1794551509089_541b302c.jpg`、`media_1794551510039_ab386a5e.jpg`）**：
  > 把所有这种大白板的不美观的都改好看，另外把b50那里的显示区域改紧凑，你没发现b50那里筛选的地方太宽松了吗？这次也是直接更改就部署，不需要询问

**对比 v79–v81 的具体更新（v82）**：
1. **全局残留实心白板全面毛玻璃化（`src/interface82.css`）**：
   - 统一全站残留的 `<select>` 下拉框（`卡片显示`、`曲库`、`版本`、`谱面难度` 等）、功能按钮（`.btn:not(.gold)`、`导出 CSV ↗`、`手动录入成绩`、`↓ 降序`、`NEW 20` / `OLD 30`）、工具菜单与 `<dialog>` 弹窗为双主题半透明磨砂玻璃，保留个人主页按钮边界及 `>= 42px` 触摸高度。
   - 将 `#viewNote` 外壳改为透明，去掉 B50 均分条外侧残留的米白色底框。
2. **B50 操控区与 `#listHeader` 紧凑重排**：
   - 将 `卡片显示 [Rating]`、`[推分与工具 ▾]`、`[手动录入成绩]` 整合进同一紧凑行，去除多余留白；压缩 `#constantTools` 内边距、下拉高度与 `.query-scope-note` 排版。
   - 修复 `#listHeader`（`官方 B50  50 条` + `导出 CSV ↗`）三行叠放问题，锁定为单行两端对齐（实测高 `28px`）；移动端 `390×844` 从 `#recordsTools` 顶部到 `#1` 乐曲卡片顶部压缩至 **275px**，首屏直接完整显示第 1 张卡与第 2 张卡头部。
3. **版本进度页面修复与对齐**：
   - 修改 `src/refactor.js` 中 `#versionRegion` 选项为精简的 `国服` / `日服`，并在 `src/interface82.css` 改为同行紧凑横排，解决下拉条挤占下方 `Legend` / `Tribute` / `Spirit` 称号卡的问题，同时补充 `[hidden]` 严格显隐兜底，防止切到版本进度时残留乐曲成绩工具条。

---

### 阶段 4：v82 → v83（首页快捷自定义、工具箱收纳、首屏目标/数据直达、计算器/群体样本/页脚重构）

- **用户原话（2026-11-13 14:53:24，附带 4 张标注截图 `media_1794552794296_ed183bea.jpg`、`media_1794552794298_2b546371.jpg`、`media_1794552794301_bcfaedae.jpg`、`media_1794552794304_9ee6b52f.jpg`）**：
  > 把绿圈内的内容去掉，搞成一个小按钮，点进去之后是工具箱，展开之后是所有功能，然后红圈那块 一行有三个选项 增加一个功能 自己定义三个选项是什么功能 把好友查分 成长记录 收藏品进度也加入工具箱 那三个工具一行 默认显示推rating 补op 随机。让用户能一眼看到下一步目标而不是得往下滑才能看到。把计算器 群体样本的大白板也改掉 全部改成你优化的那种美术风格。另外，我画的大红框那里的说明 貌似显示有问题 一并修改。把自愿样本的显示内容压缩 不要一整页都是说明 要让用户打开就能看到数据 而不是往下拉才能看到。这次也是直接部署 不需要我确认

**对比 v79–v82 的具体更新（v83）**：
1. **个人主页单行快捷 3 项 + 工具箱按钮 + 自定义功能（`src/evolution.js` / `src/lxns79.js`）**：
   - 彻底移除首页 `#homeNextGoals` 上方原先占屏的「推分与工具箱」多行按钮网格，玩家名片下方保留唯一单行工具栏 `#homeQuickBar`：**3 个快捷工具按钮**（默认：`推 Rating`、`补 OP`、`随机`）+ 右侧小型 **`🧰 工具箱`** 按钮（`#openToolboxBtn`）。
   - **首屏一眼见「下一步目标」**：线上 `390×844` 移动端实测 `#homeQuickBar` 四枚按钮 `topSpread = 0`（单行零换行），紧随其后的「下一步目标」第一张卡片顶部位于 `712px`，首屏直接可见，无需下滑。
   - **完整工具箱弹窗（`#toolboxDialog`）**：点击 `🧰 工具箱` 展开所有 **9 项全站功能**（`推 Rating`、`补 OP 建议`、`随机抽曲`、`好友查分`、`成长记录`、`收藏品进度`、`定数变化`、`导出名片`、`许愿箱`），并修复通过工具箱调用 `成长记录`/`收藏品进度` 时透传 `current?.sourceId`。
   - **自定义首页快捷 3 项**：工具箱底部内置第 1～3 位选择槽位与防重复自动对调逻辑，支持持久化至 `localStorage['chuni-home-shortcuts']` 并可一键恢复默认。
2. **计算器、群体样本与页脚全量毛玻璃化（`src/interface83.css`）**：
   - 覆写 `.feature-page`（`#calculatorPage` / `#communityPage`）、`.calcpanel`、`.table-scroll`、`.record-table`、`.record-end` 与 `.footer` 在 `X-VERSE-X` 及 `MATE`（`body[data-art-theme="mate"]`）双主题下的实心白色底板，消除大白板割裂感。
3. **群体样本说明压缩与状态栏防竖排**：
   - **`chunirec 统计`（`src/community.js`）**：精简顶部结构并将统计口径长说明默认收进 `.community-help-fold`，线上 `390×844` 移动端表格从 `582px` 开始直接展示前 4 条谱面数据。
   - **`本站自愿样本`（`src/features.js`）**：保留顶部紧凑 Rating 区间条，将参与说明与勾选授权表单折叠至 `#communityParticipateFold`（默认收起，摘要栏实时展示 `#communityFoldHint` 状态），打开即见数据区（实测 `407px`）。同时为 `#communityDataSourceNote` 增加 `<span class="pill-copy">` 与弹性换行约束，修复窄屏玩家名逐字竖排显示问题。
4. **页脚红框文案与按钮裁切修复（`src/page.html` / `src/interface83.css`）**：
   - 将页脚说明精简为「支持落雪与水鱼同步」，调整 `.footer-actions` 换行与胶囊边距，消除 `320px–390px` 移动端下「落雪查分器」「水鱼查分器」「使用说明」左右边缘被裁切的问题。

---

## 三、最新验证与线上部署交付清单（截至 v83）

- **回归测试**：`node scripts/test.mjs` — **62 / 62** 组全部通过（包含 `v80_features.mjs`、`v81_features.mjs`、`v82_features.mjs`、`v83_features.mjs`）；多端浏览器回归 `interface71-browser.mjs`、`lxns79-browser.mjs`、`fish77-browser.mjs` 全通过；`verify-release.mjs` 三端运行文件字节一致（SHA256 `0bb5bb5a55309e2508792bd760bcf85ef9179d325894f089708c69dbbf1bb67d`）。
- **线上部署**：已上线至 <https://deepchuni.xyz>（Cloudflare Workers Version `1ccc2aa6-8ceb-4071-9970-4dda3ff47cc9`），并通过真实无头浏览器线上检验，详情见 `DEPLOYMENT_STATUS.json` 与 `docs/validation/v83/production-results.json`。
- **各版本发行日志与当前归档**：
  - 分版本日志：`UPDATE_LOG_v80.md`、`UPDATE_LOG_v81.md`、`UPDATE_LOG_v82.md`、`UPDATE_LOG_v83.md`
  - 完整汇总日志：`UPDATE_LOG_v79_to_v83.md`
  - v83 发行包：`releases/CHUNI_RECORD_v83_complete.zip`、`releases/CHUNI_RECORD_v83_cloudflare.zip`、`releases/SHA256SUMS_v83.txt`
