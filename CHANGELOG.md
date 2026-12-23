# v384 · 定数变化重做：换代前后 B30 对照

2026-12-23，基于 v383。

- 变更：
  - **工具箱「定数变化」重做**，回答一个问题：同样的成绩，换到另一个版本后 B30 怎么变。打开即出结果，不用再点「立即对比」。
    - 全部 B30：不分新旧曲取前 30 张。版本 B30：只算旧曲，不含当前版本的新曲。两者都先列出变动的谱面，再左右对照换代前后的完整 30 张，标出升降、进榜、掉出和已删。
    - 歌曲列表：列出改了定数的谱面，以及只在其中一个版本收录的谱面，可按变化、等级、难度筛选，并显示每张谱面的 Rating 与 OP 变化。
  - **删除曲计入比较**：日服删掉的歌会从换代后的 B30 中移除，由后面的谱面补上。此前这些歌被漏掉，或因为没有定数而算成损失。
  - **可以从新版回看旧版**：先后按实际稼动日期判断，不看版本号，例如中二节奏2027 晚于日服 MATE。正向显示新增、已删除，逆向显示旧版尚未收录、旧版仍收录；跨服比较只说哪一服收录，无法判断先后时用左侧、右侧。收录了但缺定数的谱面单独标出，沿用原定数，不影响 B30。
  - 跨 PARADISE LOST 与 NEW 比较时，两边各用自己版本的 Rating 算法，与记录页选该版本时一致。
  - 旧弹窗的玩家 OP 总变化、理论 OP、参考 Rating（B50）和日服定数预演不再单独列出，OP 改为在歌曲列表中按谱面显示。
  - 版本资料新增各版本的稼动日期 `launched`；日服曲库接口新增 `removedSongs`，列出该版本当时还在、后来删除的歌及当时的定数。
  - 游客打开「好友查分」时显示登录表单，不再停在空白页。
  - Rating、OP 与 B30 的计算方法不变。
- 验证：
  - 日服相邻版本双向与另外 4 组、共 48 组比较，和各版本定数快照直接相减的结果一致；唯一不同的 HECATONCHEIR 是 LUMINOUS 快照提前收录，页面按稼动日计入 LUMINOUS PLUS。
  - 给所有谱面（含已删曲）造上成绩，13 组逆向比较的右侧 B30 与直接选该旧版本时逐张相同，左侧与站内选曲结果相同。
  - 国服、日服、国际服曲库下的正向、逆向、同版本、跨服和缺定数的说法逐组核对；13 种主题、320 至桌面宽度，正向与逆向两种内容，无溢出、截断或对比度不足。
  - `insights45`、`history` 增加稼动日期、说法和删除曲的断言；新增 `constant-change-browser`。三端构建与校验、`dx:doctor`、`debt-check`。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站。版本资料 `src/domain.js` 也打包在出图服务里，修订号随之变化，出图服务会一并自动更新；绘图代码没有改动。无数据库迁移。
- 已知限制：
  - 国服和国际服的删歌以日服为准，换代时的实际删歌可能不同。
  - 「日服＋删除曲」曲库下按各版本当时的曲目比较，不含更早删除的歌，均分可能与记录页不同。
  - 稼动日期：日服 AMAZON 以后的版本与中二节奏2026 查自官方公告；ORIGIN 至 STAR PLUS 的公告已下线，采用引用这些公告的资料，并与当日首发曲核对；中二节奏2027 依据首发曲日期与官方次日动态。

# v383 · 强调色小字更清楚

2026-12-23，基于 v382。

- 变更：
  - **强调色文字单独取色**：标签、链接、OP 数值等强调色小字改用已有的文字色变量 `--ds-accent-text`，各浅色主题取同色相的深一档；按钮底色、描边、进度条和图形仍用原来的强调色，整体观感不变。
  - **简洁皮肤深色**：故事角标、目标标签等小字此前误用浅色模式的深蓝，现在用亮蓝。
  - 计算器标题旁的口径标签加了不透明底色，不再直接压在背景图上；新手引导的「收起」去掉半透明；小游戏图例「早·EARLY」加深。
  - 开放 API 文档与直连使用手册两个页面的蓝色链接同样加深。
- 验证：
  - 用浏览器截图取真实背景逐项计算：20 个页面与弹窗、8 套浅色主题与简洁皮肤两种模式，手机已登录态，新旧两版用同一参数。低于 4.5 的强调色小字由 262 处降为 0，改前最低 2.25。手机游客态与桌面另测，同样为 0。
  - 新旧版本在 13 种主题下逐元素比对样式（约 9 万个元素），除上述几处外只有文字色及跟随它的图标变化。
  - 三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`ui-responsive-contrast-browser` 新增两项：每个主题的文字色对比度，以及不得再把装饰色当文字色用。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，出图服务不变，无数据库迁移。
- 已知限制：STAR、ORIGIN 的工具箱图标由浅黄变为主题的琥珀色。部分主题里直接压在背景图上的标题（如 SUN 的「计算器」）仍然看不清，属于另一个问题，未在本版处理。

# v382 · 读屏能读出分布图与进度条的名称

2026-12-23，基于 v381。

- 变更：
  - 分档评级分布、进度条、职业徽章、等级徽章等 33 处的名称写在读屏软件会忽略的元素上，现在补上角色：图形标为图片，含文字的容器标为分组，内部文字仍会读出。
  - 小游戏的「单人猜歌 / 多人房间」改为一组带按下状态的按钮；猜测记录表格可以用键盘横向滚动。
  - 外观不变。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`dx:api-golden` 只有首页 HTML 不同，即新增的两处角色属性；用 axe 扫描 8 个主要页面、谱面详情与 2 个弹窗，这几类严重问题全部消失；新增 `aria-label-roles`，防止再次出现。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，出图服务随之更新，无数据库迁移。
- 已知限制：默认主题的强调色 `#0284c7` 作为小号文字时对比度为 3.4–4.1，低于 4.5 的标准；调整会改变全站观感，留待决定。

# v381 · 群体统计与排行榜少重复下载，曲绘恢复长期缓存

2026-12-23，基于 v380。

- 变更：
  - **群体统计按列传输**：`/api/community/chunirec` 带内部参数 `cols=1` 时同名字段只写一次，压缩后由 338 KB 降到 204 KB。不带该参数的响应不变。
  - **排行榜头像没变就不重传**：玩家上传的头像以前每次打开排行榜都要重新下载。现在浏览器仍会逐个向服务端确认，内容相同只回 304；玩家改为匿名或不参与排名后，服务端照旧返回 404，已存的图片不会再显示。没有上传图片时返回小图而不是整张立绘。
  - **曲绘恢复长期缓存**（`scripts/prepare-cloudflare.mjs`）：`/_jackets/` 与 `/_bundled/` 的文件名就是内容哈希，本应缓存一年，但缓存规则文件 `_headers` 以前放在不入库的构建目录里，已经丢失，线上每次都要重新确认。现在由构建生成。
  - **修复 `/favicon.ico` 返回 404**：原因相同，文件现在随构建放入发布目录。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求全部一致）；`catalog-columns` 逐字段比对统计数据；新增 `leaderboard-avatar-cache`，覆盖 304、换图、无图、匿名与不公开；`verify-release` 检查缓存规则与图标在发布目录内。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：排行榜头像仍需逐个确认，请求次数不变，只省下载量。

# v380 · 清理无引用的函数与样式

2026-12-23，基于 v379。

- 变更：
  - 删除 21 个没有任何引用的函数与常量，包括早已被 `social100` 取代的旧许愿箱接口 `wishesAPI`。
  - 删除 478 条没有对应元素的样式规则和 22 个没有使用的动画，`app.css` 少 53 KB（未压缩）。
  - 债务基线随之下调：`!important` 19366 → 15587，`:not(#_)` 写法 11233 → 10189，前端覆盖 59 → 45。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求全部一致）；逐条核对构建后的 `app.css`，其余规则的内容与顺序不变；CI 的样式比对。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，出图服务随之更新，无数据库迁移。
- 已知限制：无；界面与功能不变。

# v379 · 曲库少下载三分之一，首屏少做无用计算

2026-12-23，基于 v378。

- 变更：
  - **曲库改为按列传输**（`src/catalog-columns.js`、`src/server.js`）：网页读取 `/api/catalog/query` 时带内部参数 `cols=1`，同名字段只写一次。国服曲库压缩后由 221 KB 降到 146 KB，本机缓存由 1.76 MB 降到 0.65 MB。不带该参数的响应不变，其他调用方不受影响。
  - **用到搜索框才准备搜索索引**（`src/search104.js`、`src/chunk-loader198.js`）：以前每次打开网页都会在后台建一遍，点搜索框后又要重建。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求全部一致）；新增 `catalog-columns`，逐字段比对各地区与历史版本共 120 种曲库，解包后与原数据完全相同。4 倍 CPU 降速、登录玩家实测：首屏脚本时间 327 → 176 毫秒，内存 11.9 → 8.7 MB；首次搜索的等待时间没有可测的变化。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：升级后第一次打开会重新下载一次曲库，那一次没有旧副本可以在服务器出错时顶替；旧格式的本机缓存在 30 天未使用后自动清理。

# v378 · 首屏少下载约 180 KB，默认头像与图标更小

2026-12-23，基于 v377。

- 变更：
  - **`app.js` 与 `app.css` 改用构建时压好的 brotli 11**（`scripts/prepare-cloudflare.mjs`、`src/server.js`）：Cloudflare 边缘实时压缩的结果合计约 671 KB，现在为 493 KB。按浏览器支持的格式判断，不支持 brotli 或缺少文件时照旧返回。
  - **默认头像缩小**：小尺寸显示时返回 256 像素版本，123 KB 降到 38 KB；大图与下载不变。
  - **图标缩小**：`favicon-192.png` 76 → 17 KB，`favicon-512.png` 398 → 74 KB；`/favicon.png` 不再返回整张立绘。
  - **读屏软件能读出弹窗名称**：弹窗打开时以标题作为名称。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求全部一致）；`verify-release` 与 workerd 测试覆盖支持与不支持 brotli 的请求；新增 `image-sizes`，弹窗名称加入 `dialog-stack-and-craft-browser`。测试站实测：约 2 Mbps、4 倍 CPU 降速下，首屏流量 1136 → 956 KB，首次绘制 3.3 → 2.8 秒，可操作 6.8 → 5.9 秒（各 4 次取中位数）。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：预压缩只用于 Cloudflare 部署，自建部署的传输方式不变。

# v377 · 首次搜索不再卡顿，首个结果就是完整结果

2026-12-23，基于 v376。

- 变更：
  - **首次搜索不再卡顿**（`src/search104.js`、`src/creator-search103.js`）：第一次搜索要为全部谱面准备索引，以前每首歌的标题、别名、拼音、曲师会按难度重复处理几遍。现在每首歌只处理一次，由各难度共用；之后每次输入的计算量也减少约三分之一。
  - **首个结果就是完整结果**（`src/chunk-loader198.js`、`src/app.js`）：点搜索框后才下载的拼音索引、拼音库和曲师别名，以前每到一份就重排一次列表。现在等它们到齐、索引建好再显示，最多等 0.8 秒；网络慢时先显示已有结果并注明「拼音搜索加载中」，到齐后只更新一次，没有结果时显示「正在准备」而不是「没有符合条件的谱面」。
  - **不再漏掉曲师、谱师的拼音结果**：以前如果在拼音库下载完之前输入字母，本次访问里再搜曲师、谱师的拼音都搜不到。
  - 拼音数据下载失败时，不再每输入一个字就重试并重建索引。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求全部一致）；1375 个查询（曲名、曲师、谱师、别名、拼音全拼与首字母、多词、限定曲师/谱师）在 6123 张谱面上与旧版逐条比较，命中、分数与顺序完全一致。新增 `search-index` 与 `search-first-query-browser`。4 倍 CPU 降速、2947 条成绩的实测：首次搜索的最长卡顿由 0.58–0.83 秒降到 0.11–0.15 秒。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，出图服务随之更新，无数据库迁移。
- 已知限制：曲库中没有收录拼音的别名，仍需要下载拼音库（约 140 KB）后才能按拼音搜到。

# v376 · 发版后不再重复下载没变的曲库，浏览器缓存自动清理

2026-12-23，基于 v375。

- 变更：
  - **按内容判断更新**（`src/features105.js`、`src/server.js`）：曲库、称号、课题曲、地图、社区统计等数据，以前每次发版都要整份重新下载，哪怕内容没变。现在服务端按内容生成 ETag，程序版本变化后每份数据只核对一次，没变就沿用本机的。同一版本内仍然不发请求；曲库也可能不随发版更新（R2），所以每份数据最多每天在后台核对一次。
  - **缓存自动清理**（`src/perf-cache105.js`）：每份数据只保留一份，旧版本留下的条目在打开页面后自动删除，30 天没用过的也会删除。成绩快照不受影响，同一数据源只清掉更早同步的旧快照。
  - **更新失败时继续可用**：发版后服务器暂时无法响应，先用本机同一期曲库的数据，下次打开再核对。
  - **只改数据的发版也能及时生效**（`scripts/compose.mjs`）：以前程序没变、只有曲库数据变化时，本机已有缓存的玩家看不到更新。现在数据变化也会改变程序版本，下次打开即核对。
  - **存储空间写满时不再卡住**：以前写入被浏览器中止后，读取成绩会一直等待。
  - **曲库数据保持一致**：课题曲、地图、称号、拼音、删除曲接口也会等 R2 曲库读完再回答；国际服曲库的服务端缓存会随上线日期更新。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`、`dx:api-golden`（96 个请求中 10 个只有 ETag 不同）；新增 `data-cache-browser`，覆盖发版、不同地区、多标签页、更新失败、内容变化与清理。实测连续发版 6 次：IndexedDB 由 2.37 MB 降为稳定的 0.40 MB，后 5 次的数据下载由每次 2051 KB（未压缩）降为 0；用旧版代码积累 8 次发版的缓存后升级，16 个旧条目全部清除，成绩快照保留，仍打开着的旧版标签页可以继续使用。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移；出图服务不受影响。
- 已知限制：升级到本版后的第一次打开，仍要完整下载一次曲库。

# v375 · 首页打开更快更稳，首屏脚本减小约 8%

2026-12-23，基于 v374。

- 变更：
  - **打开首页不再等曲库**（`src/server.js`）：首页以前要等拟合定数和 R2 曲库读完才返回，而页面本身用不到这些数据；实测约三分之一的首页请求多花 0.1–0.5 秒。改为返回页面的同时在后台读取，后面的数据请求照常等待读取完成。
  - **曲库读取期间不再返回旧数据**（`src/r2-catalog223.js`）：以前读完清单、数据还没到时，同时到达的请求会直接用旧曲库回答；现在一起等这次读取完成。发起读取的访问中途断开，也不会中断读取；读取超过 20 秒仍无结果时视为失败，不再拖住后面的请求。
  - **首屏脚本减小**（`src/client-compaction.mjs`）：`app.js` 由 1453 KB 减到 1363 KB，压缩后由 377 KB 减到 347 KB。拟合定数表改用紧凑格式内嵌，载入时还原成原来的内容；其中的整行注释不再发给浏览器。功能与数据不变。
  - **通知少查一次**（`src/social100.js`、`src/social100-server.js`）：通知状态直接带上公告版本，打开页面时不再连续查询两次。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；新增 `client-compaction`（逐文件核对删注释前后的语法记号、定数表还原后与源数据一致）和 `live-catalog-loading`（首页不等待、数据请求等待、只读取一次）；`first-load-budget` 收紧 `app.js` 上限，并核对首屏只查询一次通知状态。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移；出图服务不受影响。
- 已知限制：刚启动的服务器实例上，第一个曲库请求仍要等 R2 读取完成。

# v374 · 国服版本列表去掉 MATE PLUS，称号牌上下居中，上榜设置不再裁字

2026-12-23，基于 v373。

- 变更：
  - **国服版本列表**（`src/catalog-24000.json`）：去掉尚未在国服上线的「MATE PLUS」，乐曲成绩的版本筛选不再出现选了没有歌的选项；日服不变（#129）。
  - **称号图鉴**（`src/trophy-guide158.json`）：20 个「角色 RANK 150」同名称号原来被列成单独条目，稀有度也标错；现与其他角色一样归入「角色同名称号」，在白金分类里搜角色名可以查到（#60）。
  - **主页称号牌**（`src/arcade-hud141.css`）：桌面宽度下上下居中。默认主题上下间距由 15 / 10 px 改为 12.5 / 12.5 px，简洁版由 17 / 10 px 改为 14.5 / 12.5 px，名片高度不变；文字、图片和全理论称号一致，手机布局不变（#56）。
  - **上榜设置**（`src/ui-system.css`）：「Rating 榜」一列至少留出自身内容的宽度，系统字体较宽时不再裁掉 2–4 px（#130）。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；恢复称号牌居中测试（改名 `profile-title-centering-browser`，名片宽度按现行规范核对“与工作区同宽”）与 `v159-encyclopedia`，测试排除项清零并固定为 0；`v280-catalog-browser`、`leaderboard-settings-browser` 恢复通过，后者改为打印全部失败布局；五种视口 × 四种主题实测称号牌，六种视口 × 三种主题（含加宽字体）实测上榜设置。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。称号牌与上榜设置随部署生效；国服版本列表与称号图鉴由线上优先读取的 R2 曲库副本提供，需运行 `node scripts/sync-r2-catalog223.mjs` 后才生效，进度见 #129。
- 已知限制：称号图鉴只列出已确认的 150 级奖励，这 20 个角色的 200 级奖励尚无资料。

# v373 · 好友码默认保持隐藏，修复开放 API 密钥验证

2026-12-23，基于 v372。

- 变更：
  - **好友码**（`src/server.js`）：数据源从未设置过「隐藏好友码」时，只保存部分偏好会把它存成不隐藏，之后好友码就会显示出来。现在没有设置过就按隐藏保存，与页面的默认一致；已经明确选择过的不受影响（#137）。
  - **开放 API**（`src/open-api228.js`）：验证个人密钥时查询了 `users.qq_verified`，数据库迁移从未创建这一列，库里没有该列时持有效密钥的请求都会失败。改为按 QQ 绑定记录判断，与网站登录一致，返回的 `qqVerified` 含义不变。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`profile-preferences` 增加从未设置过的用例；`auth-hardening` 去掉临时补列，直接在迁移生成的库结构上验证有效密钥与 `qqVerified`。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：此前已被存成不隐藏的数据源无法与玩家主动公开区分，不做批量改动，需要玩家在「编辑资料卡」里重新勾选。

# v372 · 年度报告的个人信息可显示底板

2026-12-23，基于 v371。

- 变更：
  - **底板**（`src/annual-report.js`）：横版、长图、竖版的个人信息都垫上主页当前佩戴的底板（银、金、白金、虹），文字换成底板对应的深色。「资料 → 玩家」新增「底板」开关，默认显示，选择随草稿和预设保存；没有底板时不出现该选项，图片与此前相同。排行榜设置里隐藏了底板的玩家，新建或「重新填写」的报告默认不显示。
  - **横版分栏**：显示底板时 LOGO 略微缩小，不与底板重叠。
  - 「称号 → 自己填写」里原名「底板」的选项改名为「样式」，避免与上面的开关混淆。
  - **底板绘制共用一份**（`src/board-art.js`）：从 `src/share-export.js` 移出，供导出图片、出图服务与年度报告共用，导出图片的效果不变；打开年度报告仍不加载导出分包。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-values-browser` 增加四档底板 × 三种版式、开关与保留选择、无底板的用例，`annual-report-devices-browser` 增加隐藏底板偏好的用例；另逐张检查四档底板 × 11 个主题 × 各版式的文字重叠与对比度，电脑与手机视口、游客与登录状态实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，出图服务随之更新，无数据库迁移。
- 已知限制：底板档位跟随主页，不能在年度报告里单独选择。

# v371 · 年度之最统计所有数据源，并说明各板块的统计范围

2026-12-23，基于 v370。

- 变更（`src/annual-report.js`、`src/features105.js`）：
  - **年度之最看所有数据源**：默认统计全部已绑定的数据源，每张谱面取最高分，与主页的「单源 / 最优 / 补全」和「仅落雪/水鱼」无关。此前只统计主页曲库里的谱面，合并了 RinNET 也看不到日服独有曲。主页曲库没有的谱面取所在区服的曲库与定数，在图片、搜索结果和可选谱面里标注「日服」等。
  - **手动搜歌**：范围相同，直接带出其他数据源的分数。
  - **选择范围**：「内容 → 年度之最」标题下列出数据源，点击排除或恢复，至少保留一个；选择随草稿和预设保存。
  - **说明范围**：「资料」顶部写明个人信息与成绩数据所用的档案、合并方式与曲库，这部分仍与主页一致；旁边的「管理数据源」叠层打开账号中心，关闭后报告按新设置更新。底部的「数据源：…」移到这里。
  - **载入过程**：数据源读完之前，已有条目保持原样，不会先换成别的歌或打乱顺序。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-sources-browser` 增加落雪加日服卡的用例（默认范围、排除与恢复、搜索带分数、迟到的数据源、叠层管理数据源、成绩数据与主页一致）；三种版式（含 10 项全部带标注）与电脑、手机视口实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：两服都有的谱面用主页曲库的定数，日服独有的用日服定数，两者的定数版本不同，跨服比较会有少量误差。

# v370 · 年度报告的 Rating 曲线可逐月选择是否显示

2026-12-23，基于 v369。

- 变更（`src/annual-report.js`、`src/annual-report.css`）：
  - **逐月选择**：「资料 → Rating」列出曲线上的每个月份与 Rating，点击可隐藏或恢复；缺少 1 月数据时的「年初」点同样可以隐藏。选择随草稿和预设保存，新出现的月份默认显示，「重新填写」恢复全部显示。
  - **只影响曲线**：「年初 → 中二节奏2026 结算」一行不变；选中的月份少于两个时不画曲线，只显示当前 Rating。
  - 「年初」填写了无效内容时，不再把它画进曲线。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-devices-browser` 增加隐藏与恢复、重新打开后保留、剩两个月与一个月、「年初」点和重新填写的用例；三种版式与电脑、手机视口实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：每月的数值只能选择是否显示，不能手动修改。

# v369 · 年度报告可搜到全部历代曲目，Rating 趋势图标明每个点

2026-12-23，基于 v368。

- 变更（`src/annual-report.js`）：
  - **搜索范围**：「年度之最」可以搜到中二收录过的全部曲目，含已删除的曲目与历代 WORLD'S END，以及只出现在这些曲目里的曲师、谱师。同等匹配时，删除曲排在现有曲目之后。旧 WORLD'S END 使用原曲封面。
  - **统计口径不变**：成绩数据、Rating、OP 仍按主页计算；谱师、曲师名旁的作品数不计删除曲，名字只见于删除曲时不显示数量。
  - **Rating 趋势图**：每个点标明 Rating 与月份。数值放在点的上方，曲线下凹处放在下方，避免压线。左侧的当前 Rating 按实际宽度收窄，图表区加高约 24–30 px，为标注留出位置。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-values-browser` 增加删除曲、旧 WORLD'S END 与作品数的用例，`annual-report-devices-browser` 增加三种版式下全年 12 个点的标注用例；另以多种走势逐张检查 11 个主题与三种版式的文字重叠和对比度。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：删除曲选中后只显示难度与定数，成绩需要自己填。3 张愚人节 WORLD'S END（なるがちゃん、小野ちゃん、ラストバトル）没有可用的封面，图片上直接写曲名。

# v368 · 年度报告与所选数据源一致，年度记录按数据源统计

2026-12-23，基于 v367。

- 变更：
  - **成绩与主页同一口径**（`src/annual-report.js`、`src/refactor.js`）：年度报告的成绩数量、「当前 Rating」、OP 都按主页当前档案、地区曲库和「单源 / 最优 / 补全」计算。此前 Rating 取账号最后一次同步的来源，日服档案从个人主页打开时漏掉日服独有曲。WORLD'S END 不再计入 SSS+、AJ 等数量。侧栏的 SSS+ / AJ / 游玩数同样改按当前地区曲库统计。
  - **显示数据源**：年度报告窗口底部显示当前数据源与合并策略，例如「数据源：水鱼 · 最优（含落雪）」，生成的图片不标注。副源晚到或曲库刚读完时自动更新；读取失败会说明是哪一项，并可重试。
  - **年度数据按数据源统计**（`src/annual231.js`、`src/growth79-server.js`）：「今年 OP 增长」「今年涨分最多」改为按每次同步的记录比较合并后的成绩：同一批成绩经多个数据源同步只算一次，后来绑定的数据源自带的成绩不算增长，也不会抵消此前的增长；只出现当前档案里的谱面，并标明从哪天起有记录。Rating 曲线以当前数据源的记录为准，「补全」用落雪历史补上缺少的月份，「最优」取参与合并的同区服来源中的最高值。账号里已有的记录全部保留；只绑过一个数据源、且账号记录更早时沿用账号记录，分不清来源的不使用。
  - **同步历史不再丢失**：每个数据源仍保留最近 30 份快照，更早的在清理前并入该来源的年度记录（`qq_bot_contexts149`，键 `annual_source:<年>:<数据源>`）。解绑数据源或注销账号时一并删除。
  - **年度记录不再互相覆盖**：同步、快照、页面统计与 QQ 指令同时写入时逐次重算，不丢失先写入的内容。
  - **合并后的资料补全**：当前数据源没有等级、星数、总游玩次数、段位或称号时，用参与合并的同区服来源补上；合并了落雪时也读取年初与中二节奏2026 结算 Rating。
  - **多源合并**（`src/features105.js`，全站）：同步或修改某个数据源后，合并时不再使用旧成绩；「补全」始终以当前数据源为主。
  - **跨设备来源**（`src/features.js`、`src/refactor.js`）：最后选择的数据源随账号保存，其他设备打开时使用同一个。群体样本、排行榜、QQ 机器人与开放 API 的默认数据源不受影响。
  - **单曲榜搜索**（`src/features107.js`）：榜单加载完成时不再清掉正在输入的候选列表（v367 引入）。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；新增 `annual-report-sources-browser`（落雪与水鱼 × 三种策略、页面内同步、副源迟到、失败与后绑定、日服档案）和 `annual-source-record`（40 次同步、快照清理、并发写入、旧记录沿用、解绑与注销），成绩经替身上游走真实绑定与同步；`annual-report-devices-browser` 按新口径更新；电脑与手机视口实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：本版之前已被清理的快照无法恢复，这部分按现存最早的记录起算。开放 API `/api/v1/me/annual` 的 `syncStats` 仍是账号内全部数据源的累计。

# v367 · 全局搜歌排序重构、单曲榜文件导入、数据源导出、OP 数值排序与全角色关联乐曲勘误

2026-12-23，基于 v366。

- 变更：
  - **统一公共搜歌打分排序引擎与单曲榜搜索修复**（`src/search104.js`、`src/features107.js`、`src/app.js`、`src/refactor.js`、`src/evolution.js`、`src/community.js`、`src/tools67.js`、`src/features105.js`、`src/annual-report.js`、`src/arcade-core151.js`、`src/mp-rooms189.js`）：建立 `scoreMusicSearch104` / `rankMusicSearch104` / `sortRowsWithSearch104` 严格相关性阶梯（曲目 ID > 曲名精确 > 曲名前缀 > 曲名词边界 > 曲名包含 > 别名 > 拼音 > 曲师 > 谱师 > 跨字段兜底），完整保留 `曲师:` / `谱师:` 前缀限定；单曲排行榜选曲按相关性排序并补全全区服曲库索引、支持命中副标提示与回车首条选中，彻底修复 `IMPACT`、`Ai C`、`air` 等被截断沉底的问题；乐曲成绩页有搜索词时按匹配层级优先、同层级内沿用用户当前排序。
  - **单曲排行榜文件导入准入与统一「文件导入」徽章**（`src/server.js`、`src/features107.js`、`src/features107.css`、`docs/GAME_RULES.md`）：单曲榜与私服源同等待遇，无论是否开启「多源取最高分」均纳入账号内已导入 CSV / JSON 源取最高分（总 OP / Rating / 角色榜仍严格拦截）；`/api/import/csv` 入库同步索引 `leaderboard_charts107`；单曲榜来源胶囊将 `JSON` / `CSV` 统一展示为「文件导入」。
  - **「管理数据源」支持无损导出 JSON / CSV**（`src/source-export.js`、`src/features.js`、`src/lxns79.js`、`src/app.js`、`src/csv-import.js`、`src/ui-system.css`、`scripts/compose.mjs`）：每个已绑定云端数据源卡片与未登录本机档案新增紧凑「导出 ▾」（导出 JSON / 导出 CSV），按需随 `/chunks/import.js` 懒加载不增加首屏体积；导出非当前激活源静默拉取不切换激活源；导出格式涵盖普通谱面与 WORLD'S END（含属性/星级），100% 兼容本站无损重导。
  - **乐曲成绩新增「OP 数值」排序**（`src/page.html`、`src/domain.js`、`src/evolution.js`、`src/features107.js`）：`#sortSelect` 新增「OP 数值」（`op_value`），未游玩/WE/未知定数谱面升序降序均沉底、同值按定数降序；选中时卡片右下角自动切换展示单谱精确 OP 数值（`.005` 步长 3 位小数）。
  - **全量 666 名角色与 427 篇故事关联乐曲审计勘误及展示逻辑修复**（`src/chunithm-stories139.json`、`src/maps.json`、`src/features107.js`、`src/story-archive139.js`、`scripts/build-chunithm-stories.mjs`）：逐一核查全部 666 名角色与 427 篇故事并修正 152 处角色曲目、41 处故事与分片曲目、219 处 `avatarMap` 映射及 3 处 `maps.json` 课题曲错误（包括 `G．O．D／魔縁` 修正为 `Gate of Doom`、美嶋はるな修正为 `After the rain` / `Sentimental Snow`、清理误写入 `song` 字段的角色简介与版本名、修正拼写与多形态错继承）；修复角色档案卡片与曲目反查中主故事曲名覆盖衍生形态曲名及斜杠/顿号拆曲名 Bug。
- 验证：三端构建与 SHA-256 校验（`build:cloudflare`、`package:selfhost`、`verify-release`）、`dx:doctor`、`debt-check`（0 新增债务）、`first-load-budget`（`/app.js` 1454.3 KB / Brotli 376.6 KB 达标）；新增 `tests/search-export-op-sort.mjs` 与 `tests/search-export-op-sort-browser.mjs`，同步通过 `domain`、`leaderboard-best-sources`、`leaderboard-source-badges-browser`、`story-archive` 等回归测试与 CI 全部必选门禁。
- 部署：经 PR 合入 `main` 后由 `Auto Deploy Production` 自动部署正式站（`deepchuni.xyz`），并同步至测试站（`dev.deepchuni.xyz`）。无新增数据库迁移。
- 已知限制：部分活动限定/扭蛋换装角色（wiki 标注「対応楽曲無し」）按统一口径清空了继承自初版的关联曲目，仅在具备专属课题曲/解锁曲时展示。

# v366 · 年度报告贴纸可超出边缘，新增三个预设

2026-12-23，基于 v365。

- 变更（`src/annual-report.js`、`src/annual-report.css`）：
  - **贴纸可超出边缘**：取消贴纸必须整个留在图内的限制，可以放大到超过图片，也可以探出任意一边，超出部分裁掉。始终保留一小部分在图内，方便再次拖动；缩放与删除按钮不离开图片，也不互相遮挡。
  - **预设**：底部新增「预设」，三个栏位可保存、加载、覆盖和删除整份报告（含上传的图片与贴纸），显示缩略图与保存时间。覆盖、删除，以及会丢掉未保存内容的加载，需再点一次确认。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-browser` 增加贴纸越界用例，`annual-report-values-browser` 增加预设用例；电脑、手机与 Clean 深色实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：预设保存在当前浏览器（IndexedDB `chuni-annual-report`），不跨设备同步，清除浏览器数据会一并删除。

# v365 · 年度报告标题点选排序，文字与立绘可调整，玩家信息可填

2026-12-22，基于 v364。

- 变更（`src/annual-report.js`、`src/annual-report.css`）：
  - **年度之最点选排序**：标题按钮常驻并标出序号，点选的先后就是图片上的顺序；取消后内容保留，再点即恢复。不常用的标题收在「更多标题」里。
  - **框内调整**：文字、立绘与上传图片可在图上直接拖动、缩放、旋转，支持双指与键盘，表单里另有大小、旋转、左右、上下滑杆与恢复默认。歌曲封面始终铺满。
  - **玩家信息**：抬头称号牌右侧显示总游玩次数，数据源提供时自动填入，也可以自己填，留空不显示；等级与星数可以修改，默认读取档案，清空等级后恢复。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-values-browser` 增加排序、框内调整与玩家信息的用例，其余年度报告用例同步更新；电脑、手机视口与双指手势实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：双指手势以模拟触摸验证，未在真机上测试。

# v364 · 年度报告成绩与 Rating 可手填，谱师曲师名联想

2026-12-22，基于 v363。

- 变更（`src/annual-report.js`、`src/annual-report.css`）：
  - **手填成绩**：「年度之最」选中歌曲后，表单预填档案里的分数与 FC / AJ / AJC，改过的以手填为准，可一键恢复档案成绩。没有成绩的歌也能填。AJC 与 1,010,000 分自动对应。
  - **谱师、曲师名联想**：输入时给出站内收录的谱师与曲师名，支持别名，全角与半角写法合并，按谱面数或歌曲数排序；标题是谱师或曲师时，名字排在歌曲前面。候选标题增加「最喜欢的曲师」。
  - **并列谱面可选**：「单曲 Rating 最高」「定数最高的 SSS+ / AJ / AJC」「游玩次数最多」有多张谱面同时符合时，列出全部供选择，选过的只要仍符合条件就保持不变。
  - **当前 Rating** 可以手填，默认读取档案，清空后恢复。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；新增 `annual-report-values-browser`，覆盖以上四项；电脑与手机视口实测。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：手填的内容只用于年度报告图片，不会写入成绩档案。

# v363 · 年度报告选歌范围扩到最新曲库，年度之最合并为一个列表

2026-12-22，基于 v362。

- 变更（`src/annual-report.js`、`src/annual-report.css`）：
  - **选歌范围**：无论当前选的是哪个服，都能搜到最新曲库里的歌，国服还没更新的也可以选。当前服已有的歌仍用当前服的定数和成绩；没有的歌只显示难度与定数。最新曲库在打开某一项时才读取，读取失败时仍可搜当前曲库。
  - **年度之最**：原来的「从成绩选出」并入同一个列表，图片里有几项，列表里就有几项，都能修改或删除。成绩带出的项目随档案更新；改动或删除后不再自动补回，需要时从「添加项目」里选回来。「游玩次数最多」改为可选标题，选中后自动填好。
  - **成绩数据**：按点选的先后显示，按钮上标出序号。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；`annual-report-browser`、`annual-report-devices-browser` 增加选歌范围、列表合并与数据顺序的用例。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：最新曲库以站内收录的日服最新版本为准。

# v362 · 年度报告重做，全站弹窗标题栏居中

2026-12-22，基于 v361。

- 变更：
  - **年度报告重做**（`src/annual-report.js`、`src/annual-report.css`）：
    - 打开就是按当前档案生成好的报告；编辑区分为内容、资料、外观、贴纸四页，电脑左右并排，平板与手机上图下填。移除示例预设、撤销与重做；点图片放大，大图随时能退出。
    - 图片显示用户名、等级、段位、称号与头像，头像可选站内立绘；成绩数据取自档案，只能选择是否显示。Rating 的年初与中二节奏2026 结算可以自己填。
    - 「年度之最」给出 19 个候选标题，每项可选歌曲、直接写字、选立绘或上传图片，用上一项 / 下一项连续填写。搜歌依次匹配曲名与别名、曲师、谱师，玩过的和定数高的靠前。
    - 主题扩展到 11 个大版本（新增 NEW、CRYSTAL、AMAZON、AIR、ORIGIN），MATE 使用本代标志并排在最前。SSS+、AJ、AJC 有各自的边框与成绩牌。
    - 贴纸直接在图上拖动、缩放、旋转、删除，支持双指与键盘。图片底部固定显示网址与日期。
    - 修复同一句话里字体粗细不一。旧草稿自动转换，已填内容保留。
  - **落雪 Rating 趋势**（`src/growth79-server.js`）：`kind=trend` 可带 `version=23000` 读取中二节奏2026 的记录，不带时与原来相同。
  - **弹窗标题栏**（`src/ui-system.css`、`src/design-system114.css`、`src/features107.css`、`src/arcade-hud141.css`、`src/todo264.css`）：标题与关闭按钮上下居中；修复「称号查询」「乐曲情报」的关闭按钮占满整行、「编辑谱面成绩」标题栏过高。
- 验证：三端构建与 SHA-256 校验、`dx:doctor`、`debt-check`；11 个主题 × 3 种版式的文字重叠、贴边与对比度检查；`annual-report-browser` 更新并覆盖 6 种视口、经典与 Clean 深浅皮肤、游客与登录态；全站弹窗标题栏在桌面与手机逐个测量。
- 部署：合入 `main` 后由 `Auto Deploy Production` 自动发布正式站，无数据库迁移。
- 已知限制：落雪的中二节奏2026 历史曲线尚未用真实账号核对，读不到时可手动填写。

# v361 · 顶栏新增「我的年度报告」对称快捷按钮并正式站全量开放年度报告

2026-12-22，基于 v360。

- 变更：
  - **顶栏「我的年度报告」快捷入口**（`src/page.html`、`src/ui-system.css`、`src/evolution.js`、`src/clean-ui174.css`、`src/interface82.css`、`src/unslop155.css`、`src/core-polish198.css`）：
    - 经典皮肤下隐藏工作区顶栏左侧的 `DeepChuni` 标题文字（采用 sr-only 语义保留，不影响无障碍、深色主题计算色值与 Clean UI 动态页面标题），原位替换为靠左对齐、与右侧「同步成绩」同高（34px）、同圆角、同字重对称呼应的「我的年度报告」醒目快捷按钮，自适应全 11 套经典主题与 Clean 浅/深色皮肤，在 320px–1440px 视口保持单行不换行、零横向溢出。
  - **正式站正式开放年度报告（含最新打磨）**（`src/evolution.js`、`src/annual-report.js`、`src/annual-report.css`）：
    - 解除年度报告仅限测试站限制，顶栏快捷按钮、工具箱、成长记录与自定义快捷栏均在正式站可用，同时保持首屏零加载、点击按需懒加载 `/chunks/annual-report.js` 与 `/theme-css/annual-report.css`。
    - 同步合入测试站已验收的年度报告打磨：放大预览平滑缩放无闪屏、版本称号（`Spirit of` / `Tribute of` / `Legend of`）选中直接渲染官方称号贴图、玩家称号铭牌改为贴近个人主页的紧凑款式。
- 验证：三端构建与 SHA-256 校验、`npm run validate`、`dx:doctor`、`debt-check`、`first-load-budget`、`annual-report-browser`、`toolbox-ux`、`v241-lxns-clean-skin`、`v204-visual-theme-export-fixes`、`plate-progress-browser` 及多主题多视口截图验收全部通过。
- 部署：通过 PR 合入 `main` 由 `Auto Deploy Production` 自动发布正式站（`deepchuni.xyz`），并同步合入 `dev` 发布测试站（`dev.deepchuni.xyz`，同时保持挑战课题仅限测试站）。无新增数据库迁移。
- 已知限制：无新增。

# v360 · 精简底板样式预览，移除描述文字仅保留底板色与名称

2026-12-22，基于 v359。

- 变更：精简 `boardPreviewMarkup`（`src/refactor.js`、`src/plate-progress.css`），移除「收藏品进度 → 底板进度」与「编辑资料卡 → 底板样式」预览块中的颜色与动效文字描述行（如「冰蓝银色 · 双刃流光 + 能量环框」等），仅保留底板色样与档位标识。
- 验证：三端构建与 SHA-256 校验、`npm run validate`、`dx:doctor`、`debt-check`、`plate-progress-browser`（覆盖底板进度与编辑资料卡预览断言）及发布门禁单测通过。
- 部署：通过 PR 合入 `main` 由 `Auto Deploy Production` 自动发布正式站（`deepchuni.xyz`），并同步合入 `dev` 发布测试站（`dev.deepchuni.xyz`）。无数据库迁移。
- 已知限制：无新增。

# v359 · 收藏品进度新增底板进度与下一步目标补 AJ 推荐逻辑修复

2026-12-22，基于 v358。

- 变更：
  - **收藏品进度新增「底板进度」**（`src/domain.js`、`src/refactor.js`、`src/plate-progress.js`、`src/plate-progress.css`、`src/clean-ui174.js`、`src/design-system114.css`、`src/arcade-hud141.css`、`src/ui-system.css`、`scripts/compose.mjs`、`src/chunk-loader198.js`）：
    - 在「收藏品进度」子标签栏中将「底板进度」置于「段位进度」与「地图奖励」之间，桌面与手机全视口（含 320px 窄屏）严格保持 5 个按钮单行不换行、零截断、零横向溢出，核心渲染按需懒加载不增加首屏 `/app.js` 负担。
    - 提供 **银底 / 金底 / 白金底 / 虹底** 四档进度卡片与详情视图，自动按玩家当前所在曲库切换官方口径：国服采用 MATE 前口径（银 S / 金 97.5%+S+ / 白金 99%+SS / 虹 99.5%+SSS），国际服与日服采用 MATE 口径（银 S / 金 97.5%+S / 白金 99%+S+ / 虹 99.5%+SS）；实时核算 Rating 门槛、OP% 门槛及 OP 差额、全部已解禁紫/黑谱达标明细（不含删除曲，不受手动未解禁排除放宽），支持按未达标/未游玩/全部/已达标、MASTER/ULTIMA 难度与离目标最近/分数/定数筛选排序并点击直达谱面详情。
  - **修复「下一步目标」与 OP 推荐的补 AJ 逻辑**（`src/insights-domain.js`、`src/evolution.js`）：
    - 未 AJ 谱面的「补 AJ」推荐门槛由原 1,000,000 调整为 **目标分数 ≥ 1,009,700**，不再对 1,006,xxx–1,008,xxx 等较低目标分数推荐补 AJ。
    - 当未 AJ 谱面的下一步推荐目标分数 ≥ 1,009,700（且低于理论值 1,010,000）时，自动附带补 AJ 目标并同步计入 OP 增量与「补 AJ」标签；已 AJ 谱面维持原推分推荐。
- 验证：三端构建与 SHA-256 一致性校验、`npm run validate`、`dx:doctor`、`debt-check`（零新增 `!important` 且总数下降）、`first-load-budget`、`insights45`、`v265-stats-ssot`、`v142-grand-visual-hierarchy-browser`、`plate-progress-browser`（覆盖国服/国际服/日服口径、4 档底板、5 套主题×7 种视口单行不换行与截图复核）及部署门禁纯 Node 单测全部通过。
- 部署：通过 PR 合入 `main` 由 `Auto Deploy Production` 自动发布正式站（`deepchuni.xyz`），并同步合入 `dev` 发布测试站（`dev.deepchuni.xyz`）。无新增数据库迁移。
- 已知限制：日服 MATE PLUS 的「虹（極）」底板因官方尚未公布条件，仍维持预留状态。

# v358 · 排行榜上榜设置新增多同步源最高分选项并重构紧凑排版

2026-12-22，基于 v357。

- 变更：上榜设置新增「多源取最高分」，默认关闭。开启后，单曲榜比较本人全部非手动来源，同分按达成灯择优。OP、OP%、Rating 和角色等级分别从完整国服同步源选取最高值。跨账号重复绑定先判定归属，每人每榜保留一条成绩。切换时立即清除榜单快照，保留 RinNET 维护记录。
- 界面：默认方式改为单行分段选择，各榜设置固定两行两列，五个展示开关和匿名角色操作各占一行。手机横屏采用双栏布局。
- 验证：三端构建与一致性校验、排行榜取值与隐私、跨账号去重、定时刷新、首屏预算、结构债务检查和工作区检查通过。Chrome 覆盖五套主题、六种视口的游客和登录态，验证无横向溢出、控件文字不折行、保存后立即刷新。
- 部署：面向 `main` 和 `dev`，本地验证，尚未发布。无需数据库迁移。
- 已知限制：开关只影响站内排行榜，不合并不同来源的谱面重算总榜。完全同分同灯时沿用原有来源优先顺序。

# v357 · 移除私服卡号直连绑定说明注释

2026-12-22，基于 v356。

- 变更：选择 RinNET、ShiroNet 或 MuNET 时清空并隐藏绑定说明，不再占位。切回落雪或水鱼时恢复原提示。
- 验证：三端构建与一致性校验、首屏体积检查、三种私服绑定浏览器测试及结构债务检查均通过。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：仅调整提示显示，卡号绑定与成绩同步逻辑不变。

# v356 · 导出图片整合：成绩分表 / 定数表 / OP 图同窗切换，定数表可不分组

2026-12-21，基于 v355。

- 变更：
  - 图片归为三类并统一命名（`src/share-export.js`、`src/evolution.js`、`src/interface87.js`、`src/toolbox-dialog.js`）：导出弹窗顶部新增「成绩分表 / 定数表 / OP 图」分段页签，在同一层弹窗内切换并沿用曲库、版本与主题；成绩页金色按钮改为「导出图片」，工具箱与快捷栏改为「导出成绩分表 / 导出定数表 / 导出 OP 图」。从等级文件夹打开的固定等级定数表不显示页签。
  - 「分数列表」与「定数表」合并为一类「定数表」：原「导出分数表」「导出定数表」两个入口并为一个；有成绩档案时默认叠加我的成绩（原分数列表），关闭「显示我的成绩」即为纯定数表（原定数表），等级、定数范围、拟合、分类与版本筛选随切换保留。移除原定数表的「叠加成绩」勾选及其绘制分支（与分数列表重复，QQ 机器人从未使用）。工具箱旧的 `const-table` 快捷项自动迁移到合并后的入口。
  - 定数表新增「按定数分组」开关（底部开关行，默认勾选，与旧版一致）；取消勾选即整表连排，曲绘角标直接显示定数（`src/level-export99.js`）。等级下拉的「全部等级 · 分数降序 / 升序」两项合为「全部等级」，固定不分组、按分数降序分页，开关随之禁用。
  - 成绩分表的「分表方式」新增「拟合定数 B50」，「OLD 30 + NEW 20（旧版为 B30）」精简为「官方 B30+N20」（手机端不再截断）；不必先去 B50 页配置自定义分表；临时套用指令生成，不改动成绩页上的自定义分表状态（`src/features107.js`）。新增「更多条件…」链接：关闭全部弹窗（含打开导出的工具箱）并直接跳到 B50 页的组合筛选。
  - 状态栏不再显示「已生成 1920×… PNG · 主题 · 5 曲/行」这类生成摘要，只保留曲绘缺失与「长按图片保存」等需要用户处理的提示（摘要改写在弹窗的 `data-export-result`，供测试读取）；成绩分表标题旁不再显示「5 曲 / 行」胶囊，关闭按钮与标题对齐到同一水平线（原被通用 `dialog .btn` 的 14px 上边距压低；因该规则未分层，在同一块已有 `!important` 的规则里补 `margin-top: 0 !important` 一处）。
  - 导出弹窗筛选区整理（`src/share-export.js`、`src/polish164.css`、`src/core-polish198.css`、`src/ui-system.css`、`src/features107.css`）：
    - 「定制名片」从标题行移到底部开关行，改为与「拟合定数 / 显示我的成绩」同款勾选框，旁边「编辑」链接；标题行只留标题、底板（仅成绩分表）与关闭，定数表与 OP 图标题后不再显示「含我的成绩 无底板」「我的 OP 无底板」这类复述筛选项的说明胶囊。原名片胶囊样式随之删除。
    - 三类图共用同一底部行：左侧开关与链接，右侧「重新生成 / 保存 PNG」；成绩分表原先占三行的「更多条件…」与整宽按钮并为一行。
    - 成绩分表桌面端「曲库 / 定数版本 / 分表方式」并为一行，三类图的下拉与「含删除曲」统一 32px 高度。
    - 难度行改为「难度 + 五个难度 + 全选 / 紫+黑」（原标题「难度筛选（可多选）」与芯片之间留有大段空白）；窄屏芯片另起一行铺满。
    - 定数表「谱面」下拉字号与其它下拉统一为 12px（原被 `dialog select` 的 15px 撑大），选项缩为「全部 / 已游玩」；筛选行只剩「分类 / 版本 / 谱面」三项。
    - 底部行的「编辑」「更多条件…」链接与旁边勾选项同字号、同字重、同行高（原为 12.5px / 750，看起来比「定制名片」高一截）。
  - OP 图去掉「总览」：它与「按等级」都按 LV10 起的等级拆分，只差顶部总数口径；保留「按等级」一项，顶部总数取全曲库，与主页 OP 一致。模式栏由 7 项改为 6 项（手机 3×2）；从 OP 页按等级打开时落到同一项。QQ 机器人 `op` / `op 等级` 指令不变。
  - OP 图的「谱面难度」由单选下拉改为与定数表相同的单行多选芯片（全选 / 紫+黑），手机端 OP 图的曲库下拉沿用定数表的紧凑样式（原先 375px 下「国服」被截成「国·」），各 OP 模式按所选难度集合统计，图内范围注记写出所选难度（如 `MAS+ULT`）；渲染器同时接受 `difficulties` 数组，QQ 机器人 `op` 指令随之支持多难度，如 `op 14+ mas+ult`（`src/qqbot-render150.js`）。
  - 导出弹窗把空间让给预览图：原先占四行的 12 张主题卡片收进页签右侧的「主题 · 当前主题 ▾」按钮弹出层（手机为底部弹层，Esc 先收起弹层），预览图起始位置在各视口上移约 200px；删除随之失效的「主题风格」标题样式（`src/share-export.js`、`src/ui-system.css`、`src/features107.css`、`src/polish164.css` 等）。
  - QQ 机器人 `ds` / `fs` 新增 `不分组`（或 `nogroup`）参数，例如 `ds 14+ 不分组`、`fs 13+ 不分组 升序`；原有指令与别名全部保持不变（`src/qqbot132.js`、`src/qqbot-render150.js`）。帮助图与 `/qq-bot` 页改为推荐「ds 15 拟合」一种写法，并把 `fs` 说明为「定数表叠加我的成绩」（`src/qqbot-help-commands.js`）。
  - 首屏瘦身（`scripts/compose.mjs`、`src/features107.js`）：导出的选择与模型代码（`shareExportModel`、`levelExportSelection99`、`constTableSelection126` 等，约 26KB）原先拆成两半，一半随首屏 `/app.js` 下发，实际只有导出弹窗、名片工坊和 QQ 机器人渲染会调用；现整份随 `/chunks/export.js` 按需加载。自定义分表对 `shareExportSelection` 的包装改为具名安装函数，网页端在导出块到达后由块末尾钩子挂上，渲染包里直接挂上，行为不变。首屏 `/app.js` 由约 1475KB 降到约 1449KB（brotli 约 380→374KB），`first-load-budget` 预算随之下调到 1455KB / 377KB。未删任何注释或格式。
- 验证：新增 `tests/export-table-grouping.mjs`（按定数分组默认不变、不分组连排、分数升序（模型层，QQ `asc` 仍用）、全部等级固定不分组）与 `tests/export-dialog-tabs-browser.mjs`（三类同窗切换、预览图位置、主题弹出层、显示我的成绩与分组开关切换、拟合 B50 不改页面状态、标题行与底部行对齐、OP 难度多选与 6 个模式、「更多条件…」关闭全部弹窗、320px 无溢出）；按新入口、文案与控件更新 `tests/toolbox-ux.mjs`、`tests/interface102-browser.mjs`、`tests/radar-export129-browser.mjs`、`tests/profile-card124-browser.mjs`、`tests/v232-speed-and-mystery.mjs`、`tests/export103-browser.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v213-const-range-op-export.mjs`（OP 控件区上限 200px、手机定数表开关最多两行）、`tests/qqbot132.mjs`（`ds/fs 不分组`、`op 14+ mas+ult`）。本地只跑三端构建、`verify-release`、`debt-check` 与 `dx:dev` 多视口巡检（320×568、375×812、812×375、768×1024、1440×900 三类图零溢出、零截断下拉）；测试套件在 GitHub Actions CI 运行。
- 部署：功能分支 `feat/export-unify` 开 PR 合入 `main`，合并后由 Auto Deploy Production 自动发布；无数据库迁移。
- 已知限制：网站导出不再提供「分数升序」（原「全部等级 · 分数升序」与上一版的「升序」排列），QQ 机器人 `fs … asc` 仍可用；版本曲目与版本称号图仍只在 QQ 机器人提供；工具箱「分表与导图」一组正式站为 5 项（工具共 29 项；年度报告按 v354 仅测试站显示，测试站为 6 项 / 30 项）；在页面里直接调用导出模型函数的脚本与测试，需先 `await ensureChunk198('export')`。

# v355 · 修复日服与私服卡号底板校验及分页拉取，补充 Melodiniq 常见拼写别名

2026-12-21，基于 v354。

- 变更：
  - 修复日服与私服卡号（ShiroNet / RinNET / MuNET / 日服直连）首页底板校验误用国服基础曲库的问题（`src/refactor.js`）：`effectiveUnlockedBoard108` 在非国服区域改用已加载的 `queryCatalog`（且不因手动 OP 排除列表放宽底板资格），避免日服/私服玩家在首页被国服曲库压成无底板；登录后 `verifyEarnedBoard259` 同步覆盖非国服完整档案。
  - 统一后端日服与私服底板核验逻辑（`src/growth79-server.js`、`src/server.js`）：抽离 `computeJpStandardMetrics355`，修复 `POST /api/sources/:id/verify-board` 与 `PATCH /api/sources/:id/preferences` 对私服/日服档案误跑国服 `computeCnStandardMetrics107` 导致覆盖 `earnedBoard` 的问题；为日服/私服分支补充 `!payload.partial` 保护，防止部分数据误降级底板；国服跨数据源合算不再混入部分导入或日服档案。
  - 为 RinNET 与 ShiroNet 的 `GetUserMusicApi` 补充通用 `nextIndex` 多页拉取逻辑（`src/rinnet-server.js`：`fetchRemainingPrivateMusicPages355`，与 MuNET 共享），避免上游接口分页时高曲目号或后页成绩被截断。
  - 修复 R2 曲库热更加载 `aliases` 时整表覆盖导致新建内置别名丢失的问题（`src/r2-catalog223.js` 改为按曲目 ID 合并去重，仍完整保留后台删除覆盖）；为 `#2999 Melodiniq` 补充常见拼写别名 `melodininq`（`src/aliases.json`）。
- 验证：三端构建、`verify-release`、`validate`、`debt-check`、`dx:doctor`、`first-load-budget`（`/app.js` 原始 `1471.1 KB` / Brotli `379.9 KB`）、全量单元测试 `dx:test:unit`（157/157 通过）、`shironet-private-card-browser`（新增分页拉取 `#2999 Melodiniq`、`melodininq` 搜索、日服首页金底核验与防手动排除绕过、ShiroNet `/verify-board` 断言）、`munet-private-card-browser`、`v223-r2-cg-ui-admin`、`v259-cn1210-lock-and-board-verify` 全部通过，`renderRevision` 保持 `22c5fd50b83c1ee2`。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：年度报告功能仍仅在测试站（`dev.deepchuni.xyz`）开放；生产 R2 `statistics/fitted-constants/latest.json.gz` 上次写入日期为 `2026-12-17`，待下次定时刷新更新全区服站内样本（含 `#3078 星界のプレアデス`）。

# v354 · 正式站暂隐藏年度报告、精简角色与小人快捷栏并修复歌曲详情实时拟合定数加载

2026-12-21，基于 v353。

- 变更：
  - 正式站暂隐藏年度报告入口，仅在测试站（`dev.deepchuni.xyz` / `data-deepchuni-dev`）保留预览（`src/evolution.js`、`src/toolbox-dialog.js`、`src/lxns79.js`、`src/chunk-loader198.js`）：正式站工具箱恢复 30 项（每组 6 项），首页快捷工具不再露出年度报告，成长记录弹窗不显示年度报告按钮，直接调用懒加载入口在正式站安全忽略。
  - 精简年度报告工作室「小人装饰」页的「角色与小人」区（`src/annual-report.js`）：移除下方 6 个固定快捷角色按钮（我的企鹅 / 中二企鹅 / 小二企鹅 / 企鹅神 / UNI / Navi），统一通过「＋ 从角色库选择角色 / 立绘」挑选。
  - 修复冷启动后直接打开曲目详情、拟合分表、WE 谱面预览或导图时未按需拉取 `/api/fitted-constants` 导致读到静态兜底表（例如 `Outrage` `#2869` MASTER 误显「仅站外统计」而非实时「站内 15.30 · 站外 15.19」及 BAS/ADV 缺失站内实测）的问题（`src/encyclopedia158.js`、`src/features107.js`、`src/chart-viewer151.js`、`src/chunk-loader198.js`）：首屏仍保持零拟合请求，首次打开相关视图时自动拉取并在数据更新后立即刷新显示。
- 验证：三端构建、`verify-release`、`debt-check`、`dx:doctor`、`first-load-budget`（`/app.js` 原始 `1470.7 KB` / Brotli `379.9 KB`）、`toolbox-ux`、`annual-report-browser`（覆盖正式站隐藏、测试站展示与移除 6 个快捷小人按钮）、新增 `fitted-on-demand-browser`（10 项场景覆盖 `Outrage #2869` MAS/BAS/ADV、加载期切难度、自定义拟合 B50、WE 谱面预览、失败重试、取消导出与定数表/分数列表导图）与 `leaderboard108-browser` 全部通过，`renderRevision` 保持 `22c5fd50b83c1ee2`。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：年度报告功能当前仅在测试站（`dev.deepchuni.xyz`）开放，待后续确认后统一开放至正式站。

# v353 · 手填年度结算报告表、名片式装饰与「站内称号」预留栏位

2026-12-21，基于 v352。

- 变更
  - 新建年报默认使用 1920×1080 横版结算报告表。保留 1080×1920 典藏长图、1080×1350 精简画报及旧草稿原有版式。六套官方主题支持双行标题、制表与填表署名、可选头像、七种金属称号、Rating 变化与曲线、十格年度之最和四段自由问答。
  - 工作室改为「主题版式」「问答战绩」「年度之最」「小人装饰」四个标签。十格均可改标题、展示文字和角标，可按曲名、别名、拼音或 ID 搜歌填入曲绘和成绩，也可选择角色、企鹅或本地图片。示例预设包含真实曲目与角色素材，成绩和感言为示例。
  - 三种版式共用名片的角色库和官方音符、对战段位、段位徽标、对话气泡，按需加载绘制代码。支持文字和透明贴纸、鼠标及触屏拖动、前后景、微调、缩放、旋转、翻转、透明度、排序、复制、归零、删除和撤销重做。放大查看使用独立按钮，PNG 导出包含装饰。
  - 档案填充提供玩家资料、Rating、候选曲目和角色，保留第 3 至 6 题已有回答。请求期间若玩家编辑、切换档案或更改年度，过期结果不会覆盖新内容。
  - 资料编辑的佩戴称号区与工具箱的称号查询均新增「站内称号」预留入口，游戏称号仍可正常浏览。
- 验证
  - 三端构建及 `verify-release`、`debt-check`、`dx:doctor`、`first-load-budget`、`leaderboard108-browser`、`toolbox-ux`、`SAVE_ANNUAL_PREVIEWS=1 node tests/annual-report-browser.mjs` 全部通过。三端运行文件 SHA-256 一致，`renderRevision` 保持 `22c5fd50b83c1ee2`。首屏 `/app.js` 原始 1473.9 KB，Brotli 379.9 KB。
  - Chromium 覆盖六主题 × 三版式 × 背景强度 0、0.8、1，检测实际字形边界、文字相交与采样对比度（至少 4.5∶1）。已验证鼠标和触屏拖动、角色库叠放、图层历史、透明图片、装饰预览与 PNG 逐像素一致、档案填充与异步竞争。
  - 游客演示与已登录测试账号 × 四种皮肤 × 六个视口 × 四个标签共 192 组布局检查通过。320×568 和 1440×900 均验证两个「站内称号」入口。已生成并复核六套横版示例、竖版长图及工作室预览。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：站内称号尚未开放具体内容。档案缺少谱面游玩次数时仅提供待确认候选曲，不将站内浏览量视作游玩次数。草稿和上传图片仅保存在当前浏览器，存储不足时请及时导出。超出固定画幅的长文会缩小或省略，前景贴纸由玩家自行避开文字。

# v352 · 新增 CHUNITHM 个人年度报告工作室（自定义填写与精美主题长图生成）

2026-12-21，基于 v351。

- 变更：
  - 新增按需加载的「个人年度报告工作室」（`src/annual-report.js` / `src/annual-report.css`）：游客、演示档案与已登录玩家均可纯手动填写。四个编辑标签覆盖主题、玩家与称号、Rating 起止与峰值、四格可自定义战绩、关键词与标签、三首代表曲、三条里程碑、寄语、明年目标、鸣谢及署名；支持本地头像、自动保存草稿、恢复默认与示例预设。
  - 一键读取当前档案的头像、称号、Rating、OP、已玩谱面和 SSS+ / AJ / AJC、代表曲真实成绩；登录后补充所选年度的站内活跃与 Rating 轨迹，并可将同步、小游戏及 QQ 指令统计填入任一战绩格。明确区分累计成绩、站内年度活跃与玩家自行填写的机厅出勤 / PC；缺失、失败或年度不匹配时保留手动编辑，异步响应不会覆盖请求期间的新编辑。
  - 选曲支持真实曲库的曲名、别名、拼音与 ID 检索，自动填写曲师、难度、定数、个人成绩及达成标记，加载真实曲绘；也可完全手写曲目。
  - Canvas 2D 原生绘制 X-VERSE-X、LUMINOUS、MATE PLUS、PARADISE LOST、SUN、STAR 六种官方素材主题，提供 1080×1920 典藏长图及 1080×1350 精简画报。包含官方 Logo、金属称号、Rating 渐变、玻璃战绩格、曲绘卡片、足迹与寄语；逐项测量缩放 / 截断文本，长段落按中日文与拉丁字符实际宽度换行，空足迹自动收起。
  - 年报视觉润色：将原先统一的深蓝海报改为 X-VERSE-X / LUMINOUS / MATE PLUS / SUN 四套明亮晶瓷主题与 PARADISE LOST / STAR 两套深色玻璃主题，分别配套正文、说明、胶囊与编辑器色卡。收紧年份与中文标题间距，加入渐变分隔、棱镜光带、四角星与金属角标；Rating 成长曲线增加渐变面积、光轨与端点，分档数字使用适配明暗的高对比渐变。五种达成标记改为填充金属徽章，手写曲目使用主题唱片占位；预览改为主题自适应画廊衬底与海报自身投影，保持原始比例及纯净 UTF-8 中文。
  - 工具箱增加「年度报告」（共 31 项，分表与导图组 7 项），保留原单行紧凑卡片；成长记录的游客操作区与登录标签栏也增加入口。支持叠放放大预览、高清 PNG 下载、微信 / QQ 长按保存及复制图片，复制权限不可用时回退 PNG 保存。修复 Chromium 将异步弹窗归入同一 CloseWatcher 组后，一次 Esc 连带关闭父弹窗的问题。
  - 年报 JS / CSS 不在首屏加载；所有新增年报样式均位于 `@layer components`，零新增 `!important` / `:not(#_)` / 前端覆盖层，独立渲染构建与 `renderRevision` 保持不变。
- 验证：三端构建、`verify-release`、`debt-check`、`dx:doctor`、`first-load-budget`、`toolbox-ux`、`annual-report-browser`（`SAVE_ANNUAL_PREVIEWS=1`）及 `dialog-stack-and-craft-browser` 通过，额外运行 `npm test -- --node-only`，115 / 115 项通过。年报测试覆盖六套海报、两种精确尺寸、真实曲库与别名 / 拼音选曲、草稿重开与刷新、本地头像、PNG / 复制及微信导出、统计失败 / 缺失 / 编辑竞争，以及游客与已认证测试账号 × 经典浅色 / 深色、Clean 浅色 / 深色 × 六个规定视口 × 四个编辑标签。视觉润色复验覆盖六主题 × 两比例 × 背景强度两端、玻璃主墨色 ≥ 7:1 / 说明与胶囊 ≥ 4.5:1、五种金属徽章、预览衬底与原始显示比例；六张主题预览（含四张指定 PNG）与八张工作室截图已生成并复核。首屏 `/app.js` 1474.4 KB（门限 1475 KB），年报无启动请求；`renderRevision` 保持 `22c5fd50b83c1ee2`。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：站内年度统计只包含已采集的站内活动，不等同机厅出勤或年度 PC；缺少的年初 Rating 等历史信息需玩家自填。超过海报容量的文字会缩小或以省略号收尾。头像与草稿保存在当前浏览器；图片资源不可用时使用装饰占位。复制权限取决于浏览器，失败时可保存 PNG。

# v351 · 多数据源合并策略收入管理数据源弹窗，主页不再直接显示

2026-12-21，基于 v350。

- 变更：
  - 将「单源 / 最优 / 补全」多数据源合并策略从个人主页数据源栏（`#homeSourceBar226`）移入「管理数据源」弹窗（`#siteAccountDialog` / `#sourceHub79`）（`src/features105.js`、`src/ui-system.css`）：个人主页不再直接露出 `#mergeControlWrap105` 下拉框，数据源栏在手机与电脑端均精简为左侧源胶囊与右侧「管理数据源」（当混有私服、文件导入或手动改分时按需展示「含导入/手动 | 仅落雪/水鱼」）；点击「管理数据源」打开账号中心后，已绑定 2 个及以上数据源的账号可在「优先同步数据源」卡片内一键切换 `单源 / 最优 / 补全` 分段胶囊（与乐曲成绩 / 分类 OP 曲库面板中的 `#mergeStrategy105` 双向实时同步并漫游保存）。
- 验证：`tests/munet-private-card-browser.mjs`、`tests/mate-plus-full-sync.mjs`、`tests/dialog-stack-and-craft-browser.mjs`、`tests/first-load-budget.mjs`、三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：无。

# v350 · 手机端数据源栏按需收起第二行空白

2026-12-21，基于 v349。

- 变更：
  - 手机端主页数据源栏（`.home-source-bar226`）按需收起第二行空白（`src/ui-system.css`）：当账号仅绑定国服官方同步源（如「直连 + 落雪」）且无本地导入/手动改分时，`#scoreScopeWrap164`（「含导入/手动 | 仅落雪/水鱼」）按需自动隐藏；此时移动端（`≤760px` 及 `≤359px`）仅在 `#scoreScopeWrap164:not([hidden])` 显示时启用双行双列对齐网格，隐藏时自动收拢为紧凑单行（左侧可横向滑动切换源胶囊，右侧紧排紧凑 `64px/58px`「单源/最优/补全」与「管理数据源」），彻底消除左下角空白与右侧双按钮上下悬空问题。
- 验证：`tests/munet-private-card-browser.mjs`（新增 `320×568`、`375×812`、`1440×900` 下纯国服双源单行收拢零留白与含私服/导入双源双行等宽对齐双向断言）、`tests/mate-plus-full-sync.mjs`、`tests/first-load-budget.mjs`、三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过。
- 部署：同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：无。

# v349 · 新增 MuNET 私服卡号直连、样本与单曲榜/后台接入、绑定弹窗与数据源栏精修及桌面直连算分修复

2026-12-21，基于 v348。

- 变更：
  - 新增 `MuNET` 私服 20 位 Aime 卡号只读直连导入（`src/rinnet-server.js`、`src/server.js`、`src/page.html`、`src/app.js`、`src/features.js`、`src/lxns79.js`、`src/refactor.js`、`src/penguin-dressup244.js`、`src/qqbot132.js`）：实现 11 位 Keychip 截断的 `Pragma: DFI` `PowerOn`（`play.mumur.net`）、固定 `aime.mumur.net:22345` AimeDB 卡号解析（AES-128-ECB）及 `ChuniServlet` `nextIndex` 循环分页全量拉取（突破 MuNET 单页 150 首上限，完整同步全部曲目成绩、角色真实等级、称号、Recent 与企鹅装扮）；Keychip 严格从服务端环境变量 `MUNET_KEYCHIP` 读取不入库，测试站维持生产隔离。
  - `MuNET` 纳入站内样本、单曲排行榜（显示 `MuNET` 来源徽章）与管理后台（`src/domain.js`、`src/score-server.js`、`src/growth79-server.js`、`src/features107.js`、`src/features107.css`、`src/admin73.js`、`src/admin73.css`、`deploy/cloudflare/admin-console.mjs`、`docs/GAME_RULES.md`）：绑定或同步 `MuNET` 自动纳入站内群体样本（独立于国服主数据源，按 `MATE PLUS` 口径记录 Rating）；参与单曲排行榜并展示亮/暗双色 `.lb-prov-pill107.prov-munet`（「MuNET」）来源胶囊（不计入国服总 OP / Rating / 角色榜）；管理后台新增 `munet_users` 概览统计、`MuNET` 独立筛选标签、分段统计及「私服卡号 · MuNET」徽章。
  - 绑定弹窗「目标私服」手机端单行紧凑不换行（`src/interface93.css`、`src/ui-system.css`）：将 `#privateServerRow` 锁死单行 `flex-wrap: nowrap`（总高 `≤38px`），「目标私服」标签禁止折行，`RinNET / ShiroNet / MuNET` 三等分紧凑胶囊在 `320px–1440px` 全视口与全部主题下零换行、零截断、零溢出。
  - 修复数据源栏合并下拉省略号与成绩来源分段器高度字号不一致（`src/features105.js`、`src/features105.css`、`src/polish164.css`、`src/clean-ui174.css`、`src/core-polish198.css`、`src/ui-system.css`）：将 `#mergeStrategy105` 选项文案精简为「单源 / 最优 / 补全」并设 `text-overflow: clip` 彻底消除 `...` 省略号，保持与「管理数据源」等宽等高（`28px`）；清理旧 `.pure-cn-btn105` 冲突 `!important`，统一「含导入/手动」与「仅落雪/水鱼」为完全一致的 `28px` 外框 / `22px` 内胶囊分段器（同字号、同字重、同行高、垂直居中对齐；净减 66 处 `!important` 与 15 处 `:not(#_)`）。
  - 修复桌面端国服「直连」开启「仅落雪/水鱼」时个人 OP/Rating 归零及顶部导航被吸顶顶栏遮挡（`src/features105.js`、`src/evolution.js`、`src/features.js`、`src/refactor.js`、`src/ui-system.css`）：将国服 `DeepChuni 直连`（`sourceTag === 'cn_arcade'`）纳入官方国服同步口径（`isCnProberSource164`），并将多源合并/成绩范围戳记（`effectiveScoresStamp105`）写入 `analysisContextKey()` 消除 `analysisCache84` 陈旧空数组缓存，切换至私服或文件导入数据源时自动复位至「含导入/手动」；将 `goto()` 中的 `.tabs.scrollIntoView({block:'start'})` 修正为滚动至页面顶部并补充全局 `scroll-padding-top: 68px`，消除登录后或切页时 `.workspace-heading` 与 `nav.tabs` 滑入吸顶 `header` 下方的问题；侧栏 `#playerCode` 同步遵循好友码隐私掩码。
- 验证：新增 `tests/munet-private-card-browser.mjs`（验证 11 位 Keychip `PowerOn`、独立 `aime.mumur.net` AimeDB、320 谱面三页分页拉取、零密钥泄露、样本自动入池、单曲榜 `MuNET` 来源胶囊、后台 `MuNET` 筛选与统计、「目标私服」6 视口 × 5 皮肤零换行、数据源栏「单源/最优/补全」与分段按钮等高同字体，以及桌面 `LUMINOUS` 下国服直连 +「仅落雪/水鱼」非零算分与顶栏/标签栏零遮挡断言）通过；`tests/leaderboard-source-badges-browser.mjs`、`tests/shironet-private-card-browser.mjs`、`tests/deployment-isolation.mjs`、`tests/toolbox-ux.mjs`、`tests/first-load-budget.mjs`、`tests/v81_features.mjs`、`tests/mate-plus-full-sync.mjs`、`tests/v105_browser.mjs`、三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过。
- 部署：在完整保留合作方 `v348`（PR `#109` 工具箱单行卡片排版与工具名称优化）全部改动的基础上顺延至 `v349`，同步推送测试站 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动同步 `MUNET_KEYCHIP` Secret 与正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：测试站 `dev.deepchuni.xyz` 按安全隔离规范不注入生产私服 Keychip，可通过正式站账号 PKCE 只读快照移交（`dev-handoff`）在测试站预览 `MuNET` 档案。

# v348 · 工具箱单行卡片排版与工具名称优化

2026-12-21，基于 v347。

- 变更：
  - 工具箱单行紧凑卡片：去掉标题下方的副文小字（原说明保留为鼠标悬停 `title` 提示与搜索匹配词），改为 40px 等高单行卡片（图标 + 工具标题 + 快捷槽位/待打计数/跳转标识），弹窗宽度收窄至 820px；`1440×900` 下无需滚动即可一屏完整显示全部 5 组 30 项工具与底部快捷栏设置。
  - 工具名称与弹窗标题同步精简：「补 OP 建议」与「推 Rating 建议」入口及对应弹窗标题统一精简为「补 OP」「推 Rating」；「成长记录与战报」（快捷栏「成长战报」）及对应弹窗标题统一为「成长记录」；工具箱中「梯度表」卡片改为「夯？人上人？拉完了……」（工坊内页标签与工具自身标题仍保持「梯度表」，搜索框输入「梯度表」或无空格「补OP」均可匹配）。
  - 窄屏适配：微调 `≤640px` 与 `≤359px` 工具箱内边距与间距，保证 11 字长标题在窄屏下完整展示、零横向溢出。
- 验证：`tests/toolbox-ux.mjs`（新增单行无副文、悬停提示、三项新名称与对应弹窗标题、无空格/原名检索断言）、`tests/v83_features.mjs`、`tests/v142-grand-visual-hierarchy-browser.mjs`、`tests/first-load-budget.mjs` 通过，在 `320×568`、`375×812`、`768×1024`、`1440×900` 截图核验单屏零滚动与零溢出。三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过（结构债务未增加；`src/page.html` 首行文案修改触碰该行既有的 2 处 `@layer boot` `!important`，无新增）。
- 部署：同步 `dev` 并通过 PR 合并至 `main`，由 Auto Deploy Production 自动发布生产环境，无数据库迁移。
- 已知限制：触屏设备无鼠标悬停提示，工具说明仍可通过顶部搜索框按功能关键词检索。

# v347 · 曲库面板含删除曲同行紧凑排版、多源切换与管理数据源等宽对齐及正式站全量发布

2026-12-21，基于 v346。

- 变更：
  - 曲库与口径面板同行紧凑排版：将 `#includeDeletedWrap164`（「含删除曲」）从 `#v105ScopeBar` 上移至 `#constantTools` 中「定数版本」紧邻右侧（`src/features105.js`、`src/refactor.js`），移动端（`≤760px`）折叠面板内采用 `minmax(62px, 0.72fr) minmax(0, 1.28fr) auto` 三列同行网格（`≤359px` 自适应紧凑内边距），桌面与平板端紧随「曲库」「定数版本」同行排布，消除多余折行；当 `#v105ScopeBar` 无可见子项时在移动端自动收起空白行。
  - 数据源栏「多源 · 单源」与「管理数据源」严格等宽对齐：统一 `.home-source-bar226` 操作控件宽度令牌（桌面端 `--hsb-ctrl-w: 102px` 等宽并排，移动端 `≤760px` 采用 `minmax(0, 1fr) var(--hsb-ctrl-w)` 双列网格使第一行「管理数据源」与第二行「多源 · 单源」同列等宽、左右边缘严格对齐，`≤359px` 收紧至 `96px` 零溢出）；顺手移除历史样式表中阻断 `@layer components` 窄屏覆盖的 `!important`。
  - 生产站全量同步发布：将 `v344–v347` 全部更新（日服 `CHUNITHM MATE PLUS 25500` 曲库与全渠道成绩同步、新角色/中文故事/情报/地图/称号、全曲库站内拟合、工具箱 5×6 分组检索、暗色彩色底板名片高对比对齐，以及 `X-VERSE-X / MATE / MATE PLUS` 三列定数 QQ 机器人 `查歌` 图与生产 R2 `catalog-data/` 清单）合入 `main`，联动升级香港常驻 Chromium 渲染节点与正式站 Worker。
- 验证：`tests/mate-plus-full-sync.mjs`（新增 `320×568`、`360×800`、`375×812`、`390×844`、`812×375`、`768×1024`、`1024×768`、`1440×900` × 经典/极简双皮肤下「曲库 / 定数版本 / 含删除曲」同行不折行与「多源 · 单源 / 管理数据源」等宽对齐断言）、`tests/v105_browser.mjs`、`tests/records-chrome-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`tests/dialog-stack-and-craft-browser.mjs`、`tests/community-catalog-browser.mjs` 通过；三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过（`renderRevision` 保持 `4fb4b1f4e5673ba3`，既有 R2 预渲染查歌缓存 100% 命中）。
- 部署：同步生产 R2 `catalog-data/`（`33c017698b6d2597`），推送 `dev`（`dev.deepchuni.xyz`）并通过 PR 合入 `main`，由 `Auto Deploy Production` 自动发布香港渲染节点与正式站 `deepchuni.xyz`。无数据库迁移。
- 已知限制：国际服仍运行 `CHUNITHM MATE (25000)`，待国际服官方升级 `MATE PLUS` 后再切换国际服默认在库与定数版本。

# v346 · MATE PLUS 全渠道同步、新角色/故事/情报/称号、日服上线日与查歌图全量重渲染及紧凑排版暗色名片精修

2026-12-21，基于 v345。

- 变更：
  - 全渠道成绩导入与同步接入日服 `CHUNITHM MATE PLUS (25500)`：修复客户端 JSON/MuNET 导入（`src/json-import.js`，含 `userData.characterName` 解析）、确认导入弹窗（`src/import-review.js`）、编号与 CHUNILIB CSV 导入（`src/csv-import.js`，补齐 WORLD'S END 合并匹配）、RinNET / ShiroNet 私服卡号同步（`src/rinnet-server.js`，修复空角色字段误装备 `mascot-0`）、DeepChuni 直连与官网 HTML 导入（`src/direct-sync224.js`）、日服直连与日服 CSV 服务端 `mateRating`/样本与成长快照口径（`src/growth79-server.js`、`src/score-server.js`、`src/server.js`）、手动录入与单曲排行榜索引、联机选曲池（`src/mp-rooms189-server.js`）、管理端检索（`src/alias-audit222.js`）及档案切换与版本进度页（`src/refactor.js`）中的 `25000` / `MATE` 旧默认值与曲库漏查，确保含 `MATE PLUS` 新曲或新 WORLD'S END 的数据 `0` 误跳过并完整计入分类 OP 与 B50。
  - 角色库同步 `MATE PLUS` 官方新角色、系列分类与装备自动识别：新增 `MATE PLUS`（`chunithm-mate-plus`）系列分类；同步 `Mate ep.V` 与第 8 回 UNLOCK CHALLENGE 6 名官方原创角色（`神城 千華`、`閻哭`、`天柄 いすず`、`キーゼル`、`フリード・カーネリアン`、`セイラ`）、`超かぐや姫！` 8 名角色、`からめる` 7 名角色（含按官方归入彩绿的 `小仏 凪／からめる`）及 `茜 虎ノ守`（`#26801`），并为 `Mate ep.SHADE` / `P丸様。` / `ゲーセン少女と異文化交流` / `maimai` / `オンゲキ` / `レイラ` 共 30 名后期角色回填实机 `gameId`（`26310–26920`）；全套 `132` 个三规格 WebP（`1080` 全身 / `512` 半身 / `128` 头像）上传至 R2，服务端与前端同步支持按 `gameId` 或角色名自动识别并展示玩家当前装备的 `MATE PLUS` 角色与真实 RANK（总角色数增至 `3,326`）。
  - 角色故事、乐曲情报、地图与相关称号同步补全：完整翻译收录 `アカネ様`（与 `マガミ`、`ハギノ` 共通篇）全 8 话中文剧情，并为 `m_1–m_26` 补齐中文人物档案、官网台词译文与关联故事索引（`src/chunithm-stories139.json` 增至 `666` 名官方角色、`427` 篇中文档案/剧情，完整保留既有拉尔瓦 8 话与角色头像绑定）；补齐 `MATE PLUS` 全部 27 首新曲与 3 张新 WORLD'S END 的中文乐曲情报与谱面考据（`src/song-intel158.json` 覆盖全部 `2,151` 首曲目/WE）；同步 `Mate ep.V`、`Mate ep.SHADE`、`超かぐや姫！`、`HARDCORE TANO*C 第二弾`、`からめる` 等 7 张新地图与 `Encounters with Mates ep. Ⅰ` 第 3 区（`src/maps.json` 增至 `142` 张）；新增 `44` 条 `MATE PLUS` 乐曲游玩、联动任务、虹框 Rating 与角色称号（`src/trophy-guide158.json` 增至 `2,353` 条，`src/trophy-catalog109.json` 增至 `8,283` 条），同步热更新至测试站 R2 `catalog-data/`。
  - 全曲库严格日服上线时间与 QQ 机器人 `查歌` 图全量重渲染：核验全曲库 `2,151` 个曲目/WE ID 的日服首发追加日，修正 `#2869 OUTRAGE`（`2025-10-02`）等国服移植曲在 `查歌`、Open API 与乐曲百科中误显国服上线日的问题（同时完整保留国服曲库的定时解锁门控，并将国服排期参考映射扩展至 `24500/25000/25500`）；内置官方 `MATE PLUS` 标志（`art-mate-plus-logo`），将 `查歌` 三列定数表头升级为 `X-VERSE-X / MATE / MATE PLUS`（`24500 / 25000 / 25500`），放行 `25500` 定数表与版本曲目表 R2 缓存键，并批量重新渲染全部常规与删除曲 `查歌` 图（`2,010+` 张）上传至 R2。
  - 消除全站新增换行与暗色主题底板美化：收紧 `@layer components` 独立 `.textbtn` 内边距与字号，将移动端「曲库与口径」折叠栏（`#recordsOptions88 > summary`）、谱面详情 5 按钮工具条、成绩页 OP 折叠摘要条、自定义分表顶栏、B50 均分条（`320px–1440px` 零横向溢出）及各筛选操作栏全部锁死单行紧凑不折行；将经典暗色（`PARADISE LOST / STAR / ORIGIN`）与极简深色（`Clean Dark`）下的银/金/白金/虹领域名片与排行榜彩色底板统一对齐为与亮色模式一致的明亮金属/极光卡面及全 Rating 色阶高对比深色文字（无底板保持暗色卡面）。
- 验证：新增 `tests/mate-plus-full-sync.mjs`（覆盖 MuNET JSON、ID-CSV、DeepChuni 日服直连 `mateRating`、手动录入、RinNET 私服解析、`MATE PLUS` 角色系列与名称装备匹配、8 话中文剧情、新曲情报与称号、日服首发日期、`320px/360px` 零换行零溢出与暗色金底名片全色阶对比度）通过；全部纯 Node 阻塞门禁测试（`115/115`，含 `upgrade35`、`version48`、`v106_samples`、`v189`、`v209`、`qqbot132`）全部通过；`tests/toolbox-ux.mjs`、`tests/v227-perf-community-stories.mjs`、`tests/v228-loadmore-and-openapi.mjs`、`tests/v244-avatars-trophies-penguin.mjs`、`tests/v81_features.mjs`、`tests/render-compat.mjs`、三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过。
- 部署：已合并远端 `dev` 最新 `v345` 更新，顺延至 `v346` 推送测试站 `dev.deepchuni.xyz` 验收，生产站 `main`（`v343`）未改动。无数据库迁移。
- 已知限制：`MATE PLUS` 刚上线的部分角色（`m_21–m_26` 及 12/10 联动角色）公开 HDD 尚未释出数字 `charaId`，当前通过标准化角色名与别名自动匹配装备状态，待实机数字 ID 公开后可直接回填。

# v345 · 工具箱分组检索、快捷栏与菜单优化

2026-12-21，基于 v344。

- 变更：
  - 工具箱弹窗：桌面端（≥860px）由 590px 双列扩展为 880px 三列（平板竖屏与手机端保持双列），30 项工具按用途整理为 5 组（「推分与规划 / 抽曲与谱面 / 分表与导图 / 资料与装扮 / 查分与社区」，每组 6 项），补齐「导出分表」与「导出定数表」，并将「企鹅装扮」归回「资料与装扮」。
  - 检索与状态反馈：顶部增加分类筛选胶囊与实时搜索框（匹配名称、简介与 B50 / Tier / 大肥鹅等常用词；按 `/` 聚焦搜索，按 `Esc` 先清空筛选或搜索再关窗）。卡片配 `1.8px` 线框图标，快捷项标注具体槽位（`快捷 1–3`），跳转页面的工具标注 `↗`，「待打清单」显示未完成数量并在子弹窗关闭后同步刷新。
  - 快捷栏与多处入口：工具箱底部「自定义首页快捷 3 项」改为常驻底栏（桌面单行、小屏自适应，下拉选项按 5 组归类）；主页快捷栏「工具箱」按钮增加扳手图标（≤359px 收起图标留出文字空间）；已登录未绑定数据源的空白主页补充「工具箱」按钮；乐曲成绩页「工具箱」下拉菜单改为无双层胶囊嵌套的紧凑菜单项，补充「待打清单」「B50 模拟沙盒」及底部「全部工具…」。
  - 按需分包与样式清债：工具箱弹窗移入按需分包 `toolbox`（`src/toolbox-dialog.js`）；移除 11 个旧 CSS 文件中重复堆叠的 `#toolboxDialog` 规则，统一迁入 `src/ui-system.css` 的语义层（0 新增 `!important` / `:not(#`）。
- 验证：新增 `tests/toolbox-ux.mjs`（5×6 分组、分类筛选、`/` 快捷键与关键词搜索、空状态恢复、`Esc` 逐层退栈、待打计数刷新、6 视口列数与零横向溢出、成绩页菜单「全部工具…」、未绑源主页打开工具箱）通过。tools91、evolution45、demo46、community48、version48、v66、v83、v84、v140、v142、v239、v264、interface88、interface102、dialog-stack-and-craft、ui-audit-fixes、`first-load-budget` 通过。`dx:ui`（6 种视口 × X-VERSE-X / PARADISE LOST / STAR / 极简浅色 / 极简深色 × 游客 / 登录用户 × 弹窗）0 错误，工具箱弹窗 0 对比度与卡片套娃告警。三端构建、`verify-release` 与结构债务检查通过，其余交给 CI。
- 部署：推送测试站 `dev` 验收，未合入 `main`。无数据库迁移。
- 已知限制：工具箱搜索按中文、英文缩写与内置关键词匹配，不含拼音首字母匹配。

# v344 · MATE PLUS 25500 曲库定数、全曲库站内拟合与称号特效交互精修

2026-12-21，基于 v343。

- 变更：
  - 日服 CHUNITHM MATE PLUS（`25500`）曲库与定数转正：导入全部 1,713 首在库常规曲目（6,966 张谱面，0 未知定数，含 27 首 MATE PLUS 新曲与 75 张旧曲定数变更）、65 张在库 WORLD'S END（含 3 张 MATE PLUS 新增 WE）及 25 首新移入删除曲（日服删除曲增至 307 首），补齐 30 张官方 WebP 曲绘缩略图、`sdvx.in` 谱面映射与乐曲情报索引。
  - 日服默认定数版本由 `MATE (25000)` 切换为 `MATE PLUS (25500)`（国服保持 `中二节奏2027 (24527)`、国际服保持 `MATE (25000)`），定数版本下拉、单曲 23 代定数演化轨迹、跨服定数预演与导出分表同步接入 `25500`。
  - 放开全曲库自动站内拟合：移除 `src/fitted-model221.js` 与 `src/fitted-refresh221.js` 中的国服在库限制（`inCn`），日服/MATE PLUS 独占曲、国际服曲目、低难度（`BAS / ADV / EXP < 12.0` ≥ 3 样本）、WORLD'S END 及有站内游玩的删除曲只要具备有效站内样本即自动计算站内与混合拟合；`0` 站内样本在纯「站内统计」模式下严格回退官方定数（即使站外回退触发也不借用站外值），并移除前端「国服外用站外」文案。
  - 独立可交互按钮统一加框：全站所有弹窗头部关闭按钮及独立操作型 `.textbtn` 统一采用 `1px solid var(--ds-border-ctrl)` 主题自适应边框与轻底色（排除主导航 `.tab`、页脚降权链接与 16px 行内微图标），同步写入 `docs/UI_DESIGN_SYSTEM.md`。
  - 版本称号动态特效解耦升级与通用底座：锁死 `608 / 72` 比例并将底图 `<img class="trophy-img">` 解耦为无滤镜纯净图层（根治移动端 Blink 底图纹理丢失），下层独立承载贴边呼吸轮廓辉光，上层升级为闪卡级金属/虹彩蒙版折光扫掠与边缘星芒；移除编辑资料卡预览的 `animation: none` 冻结，且将扫光默认静止态置于画布外 `opacity: 0`（动效关闭/减弱动态下零白块）；同时抽象 `data-title-fx="spirit | silver | tribute | gold | legend | holo"` 可插拔预设供后续站内专属称号直接复用。
  - 谱面筛选面板精简对齐：「游玩状态」与「删除曲」在 `≥360px` 下锁定同行等高（标题行 `18px` + 分段器精确 `34px`），`320px` 窄屏紧凑单列堆叠无多余空行。
  - 谱面详情弹窗操作栏重排：移除底部常驻吸底栏与「加入待打」的亮黄实心块，将「查看谱面 / 加入待打 / 编辑成绩 / 计算器 / 排行榜」统一为轻量 `1px` 边框工具条，上移至难度胶囊下方、四标签栏上方随页面自然滚动。
- 验证：新增 `tests/fitted-all-regions.mjs` 通过；`fitted-lower-charts`、`v221-fitted-refresh`、`v209-qq-fitted-and-drift`、`data71`、`v258`、`v265-stats-ssot`、`v280-catalog-browser`、`v223-r2-cg-ui-admin`、`munet-rinnet-trophy-tierlist-browser`、`triple-trophy-home-penguin-browser`、`first-load-budget` 通过。Playwright 在 320×568、375×812、812×375、768×1024、1440×900 × X-VERSE-X / MATE / PARADISE LOST / 极简明暗皮肤 × 虹底/金底 × 动效开/关实测截图核验通过。三端构建、`verify-release`、`dx:doctor` 与 `debt-check` 通过（零新增 `!important` / `:not(#_)`，顺手清理历史 `!important` 212 处）。
- 部署：推送测试站 `dev`（`dev.deepchuni.xyz`）验收，未合入 `main`。无数据库迁移。
- 已知限制：国际服仍运行 `CHUNITHM MATE (25000)`，待国际服官方升级 MATE PLUS 后再切换国际服默认在库与定数版本。

# v343 · 账号中心与外观设置弹窗重做

2026-12-21，基于 v342。

- 变更：
  - 账号中心（已登录）：桌面端（≥860px）弹窗由 488px 加宽到 940px，分两栏：左栏「我的数据源」，右栏「账号资料」（显示名与 QQ 并排、默认含删除曲、开放 API、修改密码、注销账号）。1440×900 下高度约 2150px → 830px。窄屏为单列，数据源在前。
  - 账号中心头部合并头像、显示名与 @用户名，「角色收藏 / 外观设置 / 退出登录」移到头部右侧；去掉重复的「我的账号」标题与身份条。保存显示名后头部同步更新。
  - 「修改密码」（未设密码时为「设置本站密码」）默认收起，与「注销账号」统一为带「展开 / 收起」的折叠条，Esc 逐层收起。
  - 外观设置：改为「名称 + 控件」的设置行（界面风格、版本主题、背景可见度、面板不透明度），滑块右侧显示百分比；「恢复默认」改为右下角文字按钮。极简模式下隐藏不起作用的「版本主题」和「背景可见度」，只多一行「明暗」。
  - 外观设置的调节范围放宽：背景可见度 35%–100% → 0%–100%，面板不透明度 82%–100% → 25%–100%（步长均为 5%）。
  - 修复：外观设置滑块在 100% 时滑块头到不了最右（全局弹窗输入框规则给滑块加了内边距和边框）。
  - 修复：极简模式下所有弹窗标题栏为灰底（一条灰色面板规则误含 `.dialoghead`，且优先级高于白底规则）。
  - 去掉页面顶部 3px 的彩色装饰条（`.top`）及各主题对它的样式。
  - QQ 机器人绑定：账号中心「关联 QQ 号码」改为只读，默认为空（用户以前手填的 `users.qq` 旧值保留不删，前台不再显示，管理后台「联系QQ」照旧），只有向机器人发送「绑定 XXXXXXXX」成功后才显示绑定的 QQ 号（官方机器人不提供 QQ 号，显示「已绑定」）；`PATCH /api/account` 不再接受 `qq`。绑定时在 `users.preferences_json.qqBotLinks` 记下机器人、群号或私聊、QQ 号与时间，不改表结构。`/qq-bot` 新增「已绑定的 QQ」列表，可逐条解除。旧版绑定不用重绑：旧账号中心填过的 QQ 号与某个合作机器人的绑定哈希吻合时直接显示，否则在机器人里发任意指令后自动补全；`/api/session` 返回 `user.qq_bot`。
  - 删除「无官图录屏模式」：开关、启动脚本与服务端首屏的 `chuni_copyright_safe` 读取、导出图片里的对应分支及隐藏图片样式。曾开启的用户，本地残留设置在下次打开时自动清除。
- 验证：新增 `tests/qq-bot-link-details.mjs`（只读 QQ 号、绑定详情、旧手填 QQ 号与下一条消息补全、逐条解除）。`accounts` / `accounts-extra` 中「网页可写 QQ 号」的断言改为断言写不进去（行为按需求变更）。qqbot132、v220-partner-napcat、v221、v199、v231、v243 通过。account93、priority95、lxns79、v230-apidocs-layout、v198-perf-breaker-insights-study、export45、first-load-budget 通过。在 320×568、375×812、390×844、812×375、768×1024、1024×768、1440×900 下，游客 / 登录用户、PARADISE LOST / X-VERSE-X / 极简浅色 / 极简深色截图检查两个弹窗，无横向溢出。结构债务未增加（`#sourceHub79` 外多了一层分栏容器，修改了两处 `#siteAccountBody > #sourceHub79` 选择器，被计为新写 `!important`，没有新增）。其余交给 CI。
- 部署：推送测试站 `dev` 验收，未合入 `main`。无数据库迁移。
- 已知限制：「落雪登录关联」正文受全局 `dialog p { font-size: 15px !important }` 影响偏大。平板竖屏下账号中心仍为单列。

# v342 · 主页曲库与数据源整理、排行榜分项隐私

2026-12-20，基于 v341。

- 变更：
  - 修复：桌面端标题栏「外观设置」停在中间。旧规则让「绑定数据源」也带 `margin-left:auto`，两者平分剩余空间；现在三个按钮一起靠右。
  - 曲库面板只放曲库口径：曲库、定数版本、含删除曲、N20 口径。去掉「主题」下拉（与外观设置里的「版本主题」重复）和手机折叠面板里的「外观」按钮；手机端定数版本因此不再被截断。
  - 外观入口：手机标题栏的「外观设置」改为调色板图标按钮（原先手机上隐藏，只能从折叠面板进入）。已登录且同时显示绑定、同步按钮时，≤420px 隐藏标题旁的版本徽章（原为 ≤370px），保证一行放下。
  - 数据源栏：主页上「含导入/手动 · 仅落雪/水鱼」与多源合并方式移到数据源芯片右侧、「管理数据源」左侧；乐曲成绩和分类 OP 页仍在曲库面板里。手机端换到第二行。
  - 「含导入/手动 · 仅落雪/水鱼」只在结果可能不同时显示（有直连、CSV、手动成绩或改分），已开启时保留以便关闭；多源合并只在 2 个以上数据源时显示（手机端原先单源也显示）。
  - 排行榜：「上榜设置」新增各榜单单独设置（OP / Rating / 单曲 / 角色，选「默认」跟随上方的默认方式），以及公开上榜时逐项选择是否展示名字、头像、称号、等级与星数、底板。隐藏名字或头像时用所选匿名角色的代号与头像。规则写入 `docs/GAME_RULES.md`。旧设置含义不变。上榜设置弹窗移入按需分包 `lb-settings`（`src/leaderboard-settings.js`），只在点「上榜设置」时加载，首屏 `/app.js` 1474.9KB（main）→ 1472.2KB。
  - 修复：`PATCH /api/account/leaderboard` 的参数错误原先没有被捕获（路由返回了未 await 的 Promise），现返回 400。
- 验证：新增 `tests/leaderboard-privacy.mjs`（各榜单方式覆盖默认方式、逐项隐藏、`null` 恢复跟随、参数校验）通过。`dx:ui` 6 种视口 × X-VERSE-X / PARADISE LOST / 简洁暗色 × 游客 / 登录用户 × 弹窗：PASS，只有改动前已有的对比度提示。在 320–1440 实测标题栏、曲库折叠面板、单源与「落雪+直连」双源的数据源栏、上榜设置弹窗，无横向溢出。三端构建与 `verify-release` 通过，结构债务未增加（改写的整行 CSS 被计为新写，净计 `!important` −15、`:not(#` −2）。v80 / v81 / v83 / motion89 / v105 / v106 中依赖面板主题下拉或手机「外观」按钮的步骤与控件数断言改为走外观设置，`first-load-budget` 通过，其余交给 CI。`dx:style-golden` 对 main 的差异均为上述有意改动（面板控件减少、手机外观图标、游客不再显示成绩来源切换）。
- 部署：推送测试站 `dev` 验收，未合入 `main`。无数据库迁移（新字段存在 `users.preferences_json.leaderboard`）。
- 已知限制：QQ 群内榜和多人联机房间只看默认上榜方式。后台的榜单隐私统计仍按默认方式计数。

# v341 · 谱面详情弹窗重做

2026-12-20，基于 v340。

- 变更：
  - 布局：整个弹窗一起滚动，标签栏（成绩 / 谱面 / 定数 / 情报）滚到顶部后吸顶并铺满整行，只在贴到关闭按钮下方时让位。查看谱面、待打、编辑成绩、计算器、排行榜合并为底部一条操作栏。难度胶囊不再压缩文字，放不下时横向滑动并自动定位到当前难度。去掉各区块的多层边框。
  - 容错：可填写已出的赤 J / Attack / Miss（任意组合），实时显示分数与评级；表格给出 SSS、SSS+ 和自填分数还能再出多少个单一失误，已低于目标时显示差多少分；自填分数会判断能否打出，打不出时给出相邻可达分。删除 1,009,900 目标。
  - chunirec 达成率改为 SSS / SSS+ / FC / AJ / 理论值 五条进度条。
  - 定数页：标题与日服 / 国服定数同行，版本里程碑去框，换行时箭头不落在行首；删去统计行和图例说明；「CHUNITHM 历代定数档案」做成独立的链接行。
  - 移除「查看落雪历史成绩」按钮与弹窗（服务端接口保留）、「OP 归属」行、拟合定数的「站内+站外」标签、目标分差说明和编辑成绩弹窗里的同步说明。各页区块标题统一样式。
  - 删除不再执行的旧版详情布局代码与样式。
- 验证：新增 `chartMistakeBudget()`、`chartScoreReachable()`、`nearestReachableScores()`，与小物量谱面穷举全部失误组合的结果一致（`tests/insights45.mjs`），规则写入 `docs/GAME_RULES.md`。`dx:ui` 6 种视口 × X-VERSE-X / PARADISE LOST / 简洁暗色 × 游客 / 登录用户，无 FAIL，详情弹窗只剩改动前已有的对比度提示。在 320、375、812×375、1440 截图检查四个标签页。insights45、v143、v162、v164、v216、v223、v264、lxns79、tools91、priority95、落雪回写、interface87、v142、计算器对比度、弹窗叠放、frontend-support67、v221、首屏预算测试通过。结构债务各项均下降。
- 部署：合并 main 后由 Auto Deploy Production 自动发布，无数据库迁移。
- 已知限制：段位字色、「拟合定数」标签与简洁暗色选中态的对比度偏低（改动前已存在）。简洁主题下容错表格沿用全站表格的隔行底色。部分乐曲情报的分句来自数据本身。

# v340 · 谱面详情弹窗覆盖链折叠

2026-12-20，基于 v339。

- 变更：谱面详情弹窗原先由 10 层 `detail=function(){…}` 逐层包装拼出（`app.js` 之后依次经 features、evolution、score-editor、lxns79、motion89、features105、features107、arcade-core151、chunk-loader198），现改为 `features.js` 里一个按同样顺序调用各段的 `detail()`，闭包模块通过已有的 `window.DeepChuni105 / DeepChuni107 / DeepChuniArcade151` 导出自己的那段。encyclopedia158、story-archive139 中从未生效的两层包装（被 `__detailLazyManaged198` 跳过）连同该标记一并删除。界面与行为不变；唯一差别是以空参数调用 `detail()` 时现在直接返回（原链会在 score-editor 层抛 TypeError，现有调用方均已先判空）。
- 验证：详情弹窗 DOM 快照（游客演示与登录用户 × 已游玩 / 未游玩 / ULTIMA / WORLD'S END / BASIC / 删除曲 × 4 个标签页，以及难度切换，共 59 个状态）与改动前逐字节一致，两侧均无页面错误；`dx:style-golden`（X-VERSE-X、简洁暗色 × 375×812、1440×900 × 详情弹窗、乐曲成绩）全部一致；9 个纯 Node 测试与 10 个浏览器测试（含 lxns79、待打弹窗叠放、v164、v216、v223、tools91、v162、priority95、落雪回写）通过；`dx:fingerprint` 的差异仅为 APP、encyclopedia / stories 两个分包与派生的 HTML 资源版本号；三端构建与 `verify-release` 通过；结构债务 frontendOverrides 55（origin/main）→ 47。
- 部署：合并 main 后由 Auto Deploy Production 自动发布，无数据库迁移。
- 已知限制：各段仍先输出 HTML、再由 `organizeDetailDialog223` 搬入标签页，这部分随下一步详情弹窗体验改版一起重写。

# v339 · 首页下一步目标重做、称号目标与 QQ 绑定页精简

2026-12-20，基于 v338。

- 变更：
  - 首页「下一步目标」重做：推荐曲目显示当前分数、评级与灯到目标分数、差值和 Rating / OP 收益，并标注「入榜 B30/N20」「补 AJ」。
  - 称号目标可保存，默认不设。在「收藏品进度」的称号详情中设为首页目标后，首页显示彩色称号图、进度、各难度剩余张数，未达成谱面按定数从高到低列出。未设置时首页提示去该页设置。
  - 曲目详情「成绩与推分」五个按钮统一高度，仅「加入待打清单」高亮。首页企鹅影子固定在脚下。
  - QQ 机器人绑定页精简，指令列表与 help 图共用同一份数据。移除旧版 12 位确认绑定流程，只保留「绑定 8 位码」，有效期文案改为实际的 5 分钟。
  - 删除首页改版后不再使用的旧样式。
- 验证：三端构建、结构债务检查、首屏预算（1489.9KB）、称号目标保存与校验、QQ 绑定与帮助测试通过。测试站完成部署并以 1440、375 宽度实测首页目标、称号设置、详情按钮和绑定页，无横向溢出与页面错误。
- 部署：合并 main 后由 Auto Deploy Production 自动发布 Worker 与渲染服务，偏好新增可空字段 titleGoalId，无数据库迁移。
- 已知限制：配套 NoneBot 插件仍保留旧「确认绑定」规则，需另行更新。称号剩余谱面最多列出 5 张，完整列表在「收藏品进度」查看。

# v338 · 顶部操作右对齐与谱面筛选按钮优化

2026-12-19，基于 v337。

- 变更
  - 「绑定数据源」和「同步成绩」靠右并排。谱面筛选中的「重置」「全选」「反选」沿用当前主题的小按钮，「完成筛选」采用有边框的主题色按钮。短屏下操作区避开顶部导航。
  - 「玩家 OP」与「全谱面 OP」等宽铺满整行。修复深色主题选中状态不明显、切回已用主题后按钮沿用其他配色的问题。
- 验证通过三端构建与版本校验、筛选交互、11 套历代主题和简洁明暗两种外观的 6 种视口检查，以及主题往返切换测试。
- 部署由合并 main 后的 Auto Deploy Production 自动完成，无数据库迁移。
- 已知限制为本地登录态使用测试账号，屏幕适配通过 Chromium 仿真验证。

# v337 · 侧栏、成绩筛选与弹窗体验优化

2026-12-18，基于 v336。

- 变更：
  - 调整侧栏玩家卡、主页看板角色、成绩工具栏及配色。成绩折叠时展示 OP 进度，筛选面板收起时保留已选条件。
  - 统一表单、浅暗主题和简洁皮肤的排版与控件颜色。绑定、工具箱和谱面详情等弹窗按层返回，精简重复文案。
  - 修复仅筛选 WORLD’S END 时无法收起 OP 面板的问题，键盘焦点跟随可见按钮。保留究极称号的字重回退。
  - 保留 v336 的 B30 自动补算提示及完整数据导出保护。
- 验证：三端构建、首屏预算、成绩筛选和弹窗、响应式对比度、B30 补算与 CSV、低难度拟合和部署隔离专项通过。六种屏幕尺寸、七套主题累计检查 798 个界面状态，无阻塞错误。
- 部署：合并 main 后由 Auto Deploy Production 自动发布，无新增数据库迁移。
- 已知限制：登录态专项使用本地种子账号。巡检仍有文字对比度和工具栏控件高度提示。

# v336 · B30 旧样本补算自动恢复与国服低难度拟合更新

2026-12-18，基于 v335。

- 变更：
  - 修复旧样本补算时 B30 采用率整列显示横线、补算完成后仍被缓存的问题。过渡结果不再写入缓存，页面显示补算进度提示并自动重取，避免导出缺失数据。真实零采用率保留 0.00%。
  - 国服低难度拟合首次补齐改用独立聚合，保留原表及已有的高难度拟合。中断可重试，写入时核对快照版本。夜间重算分开处理高低难度以减少内存占用。
- 验证：旧样本补算、缓存失效、B30 采用率与导出、低难度增量和全量一致性、三端构建。
- 部署：合并 main 后自动发布，沿用 v334 数据结构。
- 已知限制：临时补算遇到长时间中断时自动重试六次，之后可手动刷新。样本量不足的谱面不虚构拟合。

# v335 · 测试站授权交接、快照隐私与公共镜像校正

2026-12-17，基于 v334。

- 变更：测试站授权交换改用 Workers 支持的手动重定向并拒绝跳转；独立限制发起与失败流量，确认绑定会话、状态和档案清单。修复称号列、快照覆盖个人源、分批忽略错误、隐私与重复索引写入。公开榜和本地排名分开展示，修正精确分段、社区分页和镜像缓存。
- 验证：三端构建、授权隔离、三源 4,200 条成绩、回滚与重试、双站 Chromium 登录、取消、刷新及六视口榜单；CI 增加双 workerd、D1 和 Cache API 门禁。
- 部署：通过 main 和 dev 各自的自动发布工作流，不新增生产绑定或迁移。
- 已知限制：两站均更新后重新发起授权。旧快照在再次同意导入时替换；容量和可见范围见 docs/DEV_SITE.md。真实账号需本人在线验收。

# v334 · 统计筛选与样本导出、B30 采用率、国服全难度拟合和 QQ 多难度分表

2026-12-17，基于 v333。

- 变更：
  - 站内统计将样本说明与管理移到上方，移除重复标题。B30 默认范围 16.5–17.8，范围、刷新与其他筛选集中排列，手机排序和搜索同排。
  - 站内谱面随所选曲库与定数版本切换，外部统计固定日服当前版本。两个列表都能按筛选和排序导出跨页 CSV。
  - 站内列表、排序与 CSV 改用 B30 采用率，QQ 新增「B30采用率」及同分段查询。保留原 B50 字段和拟合分段，旧样本分批补算。
  - 国服拟合扩展至 BASIC、ADVANCED、低定数 EXPERT。旧快照升级期间继续服务，新增低难度采用独立的分段对照，不干扰高难度校准。
  - 修复 QQ「拟合b50 mas+ult」将部分难度名误识别为曲师、谱师关键词而漏选成绩的问题。
- 验证：三端构建、缓存与旧样本回填、站内外曲库切换、CSV 全量下载、机器人查询及六种视口通过。多难度用例由误选 7 张恢复到 50 张。历史高难度基准 2,277 张拟合结果保持一致。
- 部署：合并 main 后由 Auto Deploy Production 同步发布 Worker 与渲染服务。新增 samples.best30_keys 可空列，兼容旧版程序与原数据。
- 已知限制：旧样本回填期间暂缺的采用率显示为「—」。拟合只对有足量有效样本及参照数据的谱面标记站内实测。

# v333 · 修复正式站授权登录测试站 Referrer-Policy 与 Origin 校验冲突并补充浏览器端到端回归测试

2026-12-17，基于 v332。

- 变更：
  - **修复 `/dev-authorize` 真实浏览器表单提交 403 `ORIGIN` 缺陷**（`src/dev-handoff-server.js`）：
    - `devHandoffPageHeaders()` 原先将 `Referrer-Policy` 设为 `no-referrer`，按 Fetch 规范会导致浏览器在提交同源原生 HTML `<form method="post">` 时发送 `Origin: null`，进而被 `originGuard()` 拒绝。
    - 现将授权页面响应头调整为与正式站 `security` 一致的 `Referrer-Policy: same-origin`（不放宽 `originGuard()`、不接受 `Origin: null`、不削弱 CSRF 防护），同时在跨站取消链接上保留 `rel="noreferrer"`，并顺带收口 `devHandoffTarget()` 测试白名单校验与 `intent=login` 的密码哈希平滑升级逻辑。
  - **收尾加固与端到端浏览器回归覆盖**（`.github/dev/runtime.mjs`、`.github/dev/handoff.mjs`、`.github/dev/mirror.mjs`、`tests/dev-site-parity.mjs`、`tests/dev-handoff-browser.mjs`）：
    - `.github/dev/runtime.mjs` 的 CSP `connect-src`/`form-action` 重写按 `PUBLIC_ORIGIN`/`PROD_MIRROR_ORIGIN` 动态推导（生产行为不变，支持本地双源真实浏览器严格 CSP 联调）；`.github/dev/handoff.mjs` 清理排行榜缓存时保留 `maint:%` 键；`.github/dev/mirror.mjs` 代理二进制图片补齐 `X-Content-Type-Options: nosniff`。
    - `tests/dev-site-parity.mjs` 补充 `Referrer-Policy: same-origin` 与 `Origin: null` 必须返回 `403 ORIGIN` 断言；新增真实 Chromium 端到端测试 `tests/dev-handoff-browser.mjs`，在独立双域名（`127.0.0.1` 与 `localhost`）下完整验证取消授权（登录页/确认页）、错密码重试、正式站登录、授权确认、PKCE S256 交换、只读成绩快照导入、测试站会话隔离持久化及已登录一键刷新流程。
- 验证：
  - `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate`、`npm run dx:doctor`、`node scripts/verify-release.mjs`、`node scripts/debt-check.mjs`、`tests/deployment-isolation.mjs`、`tests/dev-site-parity.mjs`、`tests/dev-handoff-browser.mjs`、`tests/first-load-budget.mjs`、`tests/auth-hardening.mjs`、`tests/backend-security-hardening.mjs` 全部通过。
- 部署：PR 合并进 `main` 后由 Auto Deploy Production 发布正式站 Worker，同步合并进 `dev` 后由 Deploy Dev 发布 `dev.deepchuni.xyz`，并实测双站 `/healthz`、`/api/build` 与 `/dev-authorize` 响应头。
- 已知限制：无新增。

# v332 · 测试站拟真升级与正式站只读授权登录

2026-12-17，基于 v331。

- 变更：
  - **正式站到测试站的单向 PKCE 授权交接**（`src/dev-handoff-server.js`、`src/server.js`、`src/features.js`、`src/features.css`、`src/growth79-server.js`、`scripts/compose.mjs`、`.github/dev/handoff.mjs`）：
    - 正式站新增 `/dev-authorize`（明确授权确认页 + CSRF Cookie 校验 + 60 秒一次性授权码）与 `/api/dev-handoff/exchange`（PKCE S256 交换），仅回调硬编码的 `https://dev.deepchuni.xyz/api/dev-handoff/callback`。
    - 测试站用户可一键使用正式站账号授权登录并导入只读成绩快照（`mode='prod-snapshot'`）、待打清单与展柜设置，签发独立测试站会话；绝不共享密码、正式站 Cookie、QQ 号、管理员权限或上游数据源凭据（`sources.credentials`）。
  - **测试站公网拟真与架构级分级隔离**（`.github/dev/runtime.mjs`、`.github/dev/mirror.mjs`、`.github/dev/seed.mjs`、`.github/dev/config.mjs`、`.github/dev/smoke.mjs`、`.github/workflows/deploy-dev.yml`、`src/direct-sync224.js`、`deploy/cloudflare/admin-console.mjs`、`docs/DEV_SITE.md`）：
    - 新增两级缓存（L1 内存 + Edge Cache + 并发合并）的正式站公开只读镜像与本地叠加层：排行榜（OP / Rating / 单曲 / 角色，按姓名去重且本地优先）、站内群体统计、ChuniSupport、拟合定数、公开许愿/公告（镜像帖子映射虚拟 ID 只读保护）及公开个人展柜（`/u/:handle`）。
    - 解禁测试站安全自给能力：水鱼公开 B50 预览、个人令牌同步（白名单 `mode ∈ {'fish','personal'}`）、直连本地 HTML 推分（边缘层 + 服务端双重硬禁用 `syncWriteLxns` 落雪写回），并新增幂等边界合成种子（`@dev-rival-ace`、`@dev-edge-ui`、`@dev-anon-edge`）与测试站独立 `/admin` 可选密钥接入。
    - 维持严格红线隔离：独立 Worker/D1/R2/DO 与 `DEV_DATA_KEY`，继续 `403` 拦截 QQ Bot、Partner API、香港渲染器内部路由、私服卡号、云端代理链接与生产后台监控；补齐 `/robots.txt`、`X-Robots-Tag: noindex, nofollow`、`<meta name="robots">` 与全视口可见的紧凑 `DEV` 徽章。
- 验证：
  - 更新 `tests/deployment-isolation.mjs` 并新增 `tests/dev-site-parity.mjs`（覆盖完整 PKCE 授权、防重放、防 CSRF、零凭据/零 QQ/零密码泄漏、混合排行榜合并、虚拟 ID 写保护与合成种子幂等性）。
  - 通过三端构建（`build:cloudflare`、`package:selfhost`）、`npm run validate`、`npm run dx:doctor`、`verify-release.mjs`、`debt-check.mjs`、`first-load-budget.mjs`、`auth-hardening.mjs`、`backend-security-hardening.mjs` 及真实浏览器桌面/移动端多页面验证。
- 部署：PR 合并进 `main` 后由 Auto Deploy Production 自动发布正式站 Worker（启用 `/dev-authorize`），随后同步 `dev` 分支由 Deploy Dev 发布 `dev.deepchuni.xyz` 并实测双站验收。
- 已知限制：测试站 `/admin` 管理后台与第三方 OAuth 一键按钮默认未配置测试专用密钥，如需使用由仓库所有者在 GitHub `development` Environment 按 `docs/DEV_SITE.md` 第四节补充独立测试密钥即可启用。

# v331 · QQ 机器人回复文案精简优化

2026-12-15，基于 v330。

- 变更：
  - **精简并统一 QQ 机器人回复文案**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-v231.js`）：
    - `状态`、`下一页`、削除曲附文（`削除曲 · 历史信息`）与群聊长图私聊防刷屏回执文案改为更简洁表述。
    - 精简账号绑定全流程回复（`绑定`、`绑定状态`、`解绑`、`确认绑定`、未绑定查询/同步/传分提示等），`绑定` 直接引导网页 1 步 8 位绑定码，不再附带冗长旧版临时码说明；`传分` 未绑定提示同步遵循 `QQ_BOT_LINKS` 链接开关。
    - 精简 `默认含删除曲 开/关` 切换成功提示为单行。
- 验证：
  - 更新 `tests/qqbot132.mjs` 与 `tests/v223-r2-cg-ui-admin.mjs` 断言并保留旧版 12 位 challenge 兼容路径覆盖；运行三端构建（`build:cloudflare`、`package:selfhost`）、`verify-release`、`debt-check`、`dx:doctor` 与 QQ 机器人相关测试套件全部通过。
- 部署：PR 合并进 `main` 后由 Auto Deploy Production 自动发布生产 Worker，并核验 `/healthz` 与 `/api/build`。
- 已知限制：无新增。

# v330 · 修复远端渲染链路透传后台实时谱师别名与业务报错解包

2026-12-15，基于 v329。

- 变更：
  - **打通 Worker → 香港常驻 Chromium 渲染服务 `creatorOverrides` 透传**（`src/render-client.js`、`services/render-node/server.mjs`）：此前 `renderViaRemoteService` 与香港渲染端 `/v1/render` 仅显式转发 `spec / account / userTheme / songInfo`，漏掉了 `creatorOverrides`，导致后台别名审计新加的谱师别名（如 `哈八基米`）在 QQ 机器人 `fb` 查图时未到达渲染页。现两端均完整透传 `creatorOverrides`，后台保存别名后 QQ 机器人 `fb` 立即命中。
  - **解包 Playwright 业务报错提示**（`services/render-node/browser-pool.mjs`、`src/render-client.js`）：剥离 `page.evaluate: Error:` 前缀与堆栈尾行，避免如 `没有符合分表条件的成绩` 等明确业务提示被误吞为「出图服务维护中，请稍后重试」。
- 验证：
  - 新增端到端用例（`tests/render-compat.mjs` `combo-live-admin-alias` 与 `tests/combo-penguin-todo-polish.mjs` 透传+报错解包断言），本地与三端构建校验全部通过。
- 部署：推送 `main` 后由 Auto Deploy Production 自动滚动更新香港 Chromium 渲染镜像并发布 Worker，核验双域名 `/healthz` 与 `/api/build`。
- 已知限制：无新增。

# v329 · 护眼分表卡片 + fb 谱师与升序/后台实时别名修复 + QQ 随机企鹅 + 待打置顶修复

2026-12-15，基于 v328。

- 变更：
  - **浅色主题导出分表卡片护眼优化**（`src/share-export.js`、`src/level-export99.js`）：柔和化 8 套浅色主题（`xvx` / `mate` / `luminous` / `sun` / `new` / `crystal` / `amazon` / `air`）的曲目卡片、分区头与胶囊底色（去除刺眼纯白 `rgba(255,255,255,0.93~0.99)` 炫光，改用主题协调柔和釉面雾感色调并叠加极淡难度色光洗与柔和封面描边），同步应用于 B50 / 自定义分表 / 竖版分享卡 / 分数列表与定数表；暗色与神秘主题保持不变。
  - **修复 `fb` 谱师查询、`升序` 遗漏谱面与后台别名审计即时生效**（`src/features107.js`、`src/creator-search103.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/qqbot132.js`、`src/render-client.js`、`src/server.js`、`src/features.js`、`src/admin-ops222.js`、`src/alias-audit222.js`）：
    - 修正 `323` / `三二三` 谱师别名指向 `ミニミライト`（修复原误配 `みすみ`）并支持 `32320` 连写曲数。
    - `parseComboCommand107` 优先解析并剥离 `升序` / `asc` / `降序` / `desc`（并在 `computeComboB50Rows107` 实现真升序排序），彻底修复 `fb 小鳥遊さん20 升序` / `fb 小鳥遊さん50 升序` 因 `升序` 污染谱师关键词导致 `Phoenix` 等马甲谱面全部漏匹配、仅显示 18–19 首的问题。
    - 在解析成就/难度/版本/流派关键字前保护所有活跃谱师与曲师别名（含静态内置与后台实时审计新增），修复 `fb 小鸟游20` 被单字 `鸟` 截断、`红牛`/`黑魔`/`紫罗兰`/`masaki`/`plight` 等误命中单字或英文难度/版本词的问题。
    - `/api/aliases` 改为直读 D1（`force=true`）+ `Cache-Control: public, max-age=0, must-revalidate` + 跨标签页即时刷新；QQ 机器人 `combo` 渲染将最新 `creatorOverrides` 实时注入 `preloadedData` 并在 `qq150BrowserRender` 执行前即时应用、同步纳入 `qq232CacheKey` 指纹防旧缓存命中；`qq132Search` 同步支持最新谱师/曲师别名查询。
    - 修复 `src/render-client.js` 在 `409 ASSET_REV_MISMATCH` 重试后若远端返回业务错误（如 `500 没有符合分表条件的成绩`）被误报为 `曲库资源同步中，请稍后重试` 的问题。
  - **QQ 机器人新增【随机企鹅】功能**（`src/render-registry.js`、`services/render-node/local-assets.mjs`、`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`）：新增 `随机企鹅` / `随企鹅` / `企鹅换装` / `随机换装` 指令（支持全量群免 @ 与可选主题如 `随机企鹅 神秘`），全 7 部位随机搭配官方中二企鹅，按 14 层官方 544×660 图层合成并输出含 7 部位清单的展示卡，无需绑定。
  - **修复待打清单刚添加曲目无法置顶**（`src/features105.js`）：`addTodoItem105` 服务端 UUID 回填时同步刷新全部 `data-todo-*` DOM 属性（含 `data-todo-pin`），并在所有卡片按钮点击处理中统一通过 `resolveTodoServerId171` 解析临时 ID。
- 验证：
  - `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate`、`npm run dx:doctor`、`node scripts/verify-release.mjs`、`node scripts/debt-check.mjs`、`node tests/first-load-budget.mjs`、`node tests/font-integrity.mjs`、`node tests/render-worker-e2e.mjs`、`node tests/render-service.mjs`、`node tests/render-compat.mjs`、`node tests/combo-penguin-todo-polish.mjs` 与 `npm test -- --node-only` 全部通过。
- 部署：推送 `main` 后由 Auto Deploy Production 自动构建新版香港 Chromium 渲染镜像并发布 Worker，核验双域名 `/healthz` 与 `/api/build`。
- 已知限制：无新增。

# v328 · 前端字体修复：数字字体 Hind 与简体中文字形

2026-12-15，基于 v327。修复网站前端两处字体问题：数字字体 `Hind` 从未在网站加载，以及 Windows / macOS 上简体中文混用日文字形。

- 变更：
  - **补上 `Hind` 字体声明**（`src/xverse.css`）：网站 CSS 大量使用 `Hind`（`--number-font`、OP、百分比、标题等），此前只有出图用的 `render-fonts.css` 声明了它，网站上这些数字一直退回 Arial。现复用已有的 `/theme/hind-bold`、`/theme/hind-medium`，与 `XVerse` 共用同一字体文件。两个文件只含拉丁字符，声明 `unicode-range`（起点 U+0021，不含空格）：纯中文文本（如演示档案的好友码位「演示玩家」）不会下载它，也不会从它取行高，首屏体积保持不变。
  - **中文字体优先于日文字体**：此前正文字体栈为 `Hiragino Sans, Yu Gothic, Noto Sans JP, PingFang SC, Microsoft YaHei…`，Windows 上由 Yu Gothic、macOS 上由 Hiragino Sans 渲染中文，常用汉字显示为日文字形，「这、还、张」等缺字再逐字回退到微软雅黑，同一行粗细字形不一。现在 `src/base.css` 的 `:root` 统一定义 `--cjk-font`（苹方 / 冬青黑 / 微软雅黑 / 思源黑体 SC）与 `--ui-font`（`Segoe UI`、系统字体，再接中文字体），正文、私密遮罩、称号牌（含 ULTIMA 称号）改为引用 `var(--ui-font)`；删去 `evolution.css` 中重复覆写的 `body` 字体。日文曲名中的假名与汉字由中文字体覆盖显示。
- 验证：
  - 三端构建与 `verify-release.mjs` 通过；本地单跑 `tests/first-load-budget.mjs`、`tests/font-integrity.mjs` 通过，完整 `npm test` 由 CI 分片执行；`debt-check.mjs` 通过（9 处 `!important` 警告为原声明仅改取值，未新增）；`tests/first-load-budget.mjs` 首屏 br 体积 1491KB（预算 1500KB），未放宽预算。
  - 本地 `dx:dev` 浏览器核对：`Hind` 两个字重均已加载，首页可见文字不再有以日文字体打头的字体栈；320×568、375×812、812×375、768×1024、1024×768、1440×900 下无横向溢出、按钮文字无截断。
- 部署：合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 与线上字体加载。
- 已知限制：分享图导出（`src/share-export.js` 的 Canvas 字体栈）未改动，仍以 `Noto Sans JP` 优先，仅在本机装有该字体时影响导出图中的中文字形。

# v327 · Phase 4 正式下线 Cloudflare Browser Rendering、@cloudflare/puppeteer 与回退路径

2026-12-15，基于 v326。香港常驻 Chromium 渲染服务稳定运行一周后，正式执行 Phase 4 下线清理，彻底移除 Cloudflare Browser Rendering 绑定、依赖与自动回退路径（替代已过期草稿 PR #4）。

- 变更：
  - **彻底移除 Cloudflare Browser Rendering 与回退链路**（`src/qqbot149.js`、`src/render-client.js`、`src/server.js`、`src/telemetry222.js`、`src/admin-ops222.js`）：
    - 删除 `qq199WithBrowserSession`、`qq199BrowserStats`、CDP 会话热复用池、`isRemoteRenderTrafficEnabled`（`RENDER_TRAFFIC_ENABLED` 切流开关）及 `env.BROWSER` 回退分支；保留 `qq199CleanupOldR2Cache`（7 天 R2 缓存清理）与 v255/v315 渲染性能优化（`traceId`、`perf`、`artifact-ref`、`constantRev`/`versionRev`）。
    - `qq149Render` 与 `qq149Probe` 无条件路由至 HK 常驻 Chromium 服务；未配置 `RENDER_SERVICE_URL` 时直接返回 `503 RENDER_NOT_CONFIGURED`，绝不回退。
    - `/api/qq-bot/diag` 移除已废弃的 `browserStats` 与 `engine` 分流参数；管理后台 QQ 机器人运维面板与遥测接口（`src/telemetry222.js`、`src/admin-ops222.js`）移除 `browserBound` / `browserRenderingBound` / `renderTrafficEnabled`，仅展示 `HK Chromium (常驻)` / `未配置`。
  - **配置与依赖清理**（`deploy/cloudflare/wrangler.jsonc`、`package.json`、`package-lock.json`）：
    - 从 `deploy/cloudflare/wrangler.jsonc` 移除 `"browser": {"binding": "BROWSER"}`；从 `package.json` 与 `package-lock.json` 移除 `@cloudflare/puppeteer`。
  - **永久回归防线与测试同步**（`tests/render-worker-e2e.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/render-perf-optimizations.mjs`、`tests/render-crash-recovery.mjs`、`tests/v255-e2e-perf-trace-artifact.mjs`）：
    - 在 `tests/render-worker-e2e.mjs` 新增永久回归断言，禁止 `worker/index.js`、`deploy/cloudflare/wrangler.jsonc` 与 `package.json` 重新引入 `env.BROWSER`、`@cloudflare/puppeteer`、`qq199WithBrowserSession`、`qq199BrowserStats` 或 `isRemoteRenderTrafficEnabled`；
    - 移除测试中已废弃的 `RENDER_TRAFFIC_ENABLED` 配置与 `qq199WithBrowserSession` 并发测试段，保留全部 R2 7 天清理与端到端渲染测试。
- 验证：
  - `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate`、`node scripts/verify-release.mjs`、`npm run dx:doctor`、`node scripts/debt-check.mjs` 全部通过；
  - `tests/render-worker-e2e.mjs`、`tests/render-perf-optimizations.mjs`、`tests/render-crash-recovery.mjs`、`tests/v255-e2e-perf-trace-artifact.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v222-filters-growth-admin-aliases.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/render-release-manifest.mjs` 全部通过（`tests/v232-speed-and-mystery.mjs` Part 1 通过，完整浏览器套由 CI 验证）。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，随后核验 `/healthz`、`/api/build` 与线上 HK 渲染探针。
- 已知限制：
  - 生产 GitHub Secret `WRANGLER_PROD_JSONC_B64` 需由仓库所有者同步移除 `"browser": {"binding": "BROWSER"}` 以彻底解绑线上 Worker 的 Browser Rendering 绑定；云端多余环境变量 `RENDER_TRAFFIC_ENABLED` 可在上线后按需清理。

# v326 · 页面密度、长列表渲染稳定与信息层级优化（审计 U-7）

2026-12-15，基于 v325。处理审计报告 P1 信息架构与页面密度项（U-7），同时严格保持 `v142-grand-visual-hierarchy-browser` 与 `community86-browser` 等既有视觉与交互契约。

- 变更：
  - **成绩页与统计页长列表渲染优化**（`src/performance104.css`、`src/core-polish198.css`、`src/polish164.css`）：
    - 为 `#cards .scorecard:nth-child(n+13)` 按断点设置响应式 `contain-intrinsic-size`（桌面 `auto 168px`、≤760px 手机 `auto 130px`），消除移动端滚动条跳动，顺手移除 1 处 `!important`；
    - 为统计页表格 `#communityPage .community-responsive-table tbody tr:nth-child(n+11)` 启用 `content-visibility: auto; contain-intrinsic-size: auto 240px`，降低长统计列表的布局重排开销。
  - **分类 OP 页信息降噪与紧凑度**（`src/app.js`、`src/polish164.css`）：
    - 在 `progressPlates()` 中为零计数图例项标记 `data-zero="1"`，在分类 OP 卡片（`.composite-folder`）内以弱化态（`opacity: 0.45`）降噪展示并收紧卡片纵向内边距，既突出非零达成项又完整保留 6 列/3 列对称栅格与总览区全量槽位。
  - **首页演示态操作层级与统计页每页条数**（`src/refactor.js`、`src/features.js`、`src/community.js`、`src/polish164.css`）：
    - 演示档案下将 `#editProfile` 降级为静默次级操作（`.demo-quiet-action`），突出「同步/绑定」主按钮，减少首屏按钮竞争；
    - 站内与站外统计页每页条数选择器新增 `20 条/页` 选项（保留默认 `50` 兼容既有布局预期）。
  - **测试稳定性加固**（`tests/ui-responsive-contrast-browser.mjs`、`tests/first-load-budget.mjs`）：
    - 补充 U-7 断言（响应式 `contain-intrinsic-size`、分类 OP 零值项弱化、演示态静默按钮、`20/页` 选项），并消除 `first-load-budget.mjs` 异步响应体读取与断言间的竞态。
- 验证：
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（`cssImportant` 18897 → 18896，零告警）全部通过；
  - `tests/ui-responsive-contrast-browser.mjs`、`tests/first-load-budget.mjs`、`tests/community86-browser.mjs`、`tests/v142-grand-visual-hierarchy-browser.mjs` 全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上页面渲染与交互。
- 已知限制：
  - 分类 OP 卡片在 1440px 桌面端沿用单列宽栏与 6 格评级图例（锁定于 `tests/v142-grand-visual-hierarchy-browser.mjs`），统计页默认保持 `50 条/页`（锁定于 `tests/community86-browser.mjs`），未做破坏既有契约的强制改列或强制截断。

# v325 · 横屏矮屏首屏适配、对比度加固与深色主题一致性（审计 U-6 / U-8 / U-9）

2026-12-14，基于 v324。处理审计报告 P1 界面适配与视觉一致性项（U-6、U-8、U-9），严格遵循按触碰范围渐进清债规则（`cssImportant` -7、`cssNotIdHack` -4）。

- 变更：
  - **U-6 横屏矮屏与手机标签栏滑动提示**（`src/polish164.css`、`src/evolution.js`、`src/features107.css`、`src/unslop155.css`）：
    - 在 `@media (max-height: 500px) and (orientation: landscape)` 下隐藏侧栏（保留简洁皮肤含导航的侧栏）、标题文案、演示切换与单源重复条，保留顶栏「绑定数据源」按钮并将首页快速引导卡排在资料卡之后，`812×375` 手机横屏下资料卡顶部由 448px 提至 **291px**（首屏直接可见）；
    - 为横向溢出的 `nav.tabs` 增加 `.is-scrollable` / `.at-end` 滚动监听、`scroll-snap-type: x proximity` 与右侧渐隐提示遮罩；顺手清理触碰到的 `.workspace-heading` 上 2 处 `!important` 与 4 处 `:not(#_)`。
  - **U-8 对比度与 10px 小字修复**（`src/upgrade16.css`、`src/clean-ui174.css`、`src/theme-xvx203.css`、`src/design-system114.css`、`src/features107.css`、`src/core-polish198.css`、`src/interface86.css`）：
    - 统计页 5 个浅色难度徽标（`.stat-diff-0..3`、`.stat-diff-5`）文字色全面加深至 WCAG AA ≥ 6.2:1（MASTER 达 **6.77:1**）；
    - 统计页小字百分比由 `10px` 提至 `11px` 且去除降透明（`opacity: 1`），XVX 与简洁浅色次级灰字加深至 `#465f82` / `#5c6670`（**≥ 5.7:1**）；顺手清除 `core-polish198.css` 触碰区块的 5 处 `!important`。
  - **U-9 深色主题资料卡与极速体验面板一致性**（`src/polish164.css`）：
    - 修复 `paradiselost`、`star`、`origin` 三套暗色主题下「15 秒极速体验」面板（`#onboardingCard197`）此前白底白字不可读的问题，改为深色暗调卡面配高对比亮字与暗色输入框；
    - 为三套暗色主题的 `.player-home` 虹/银/金/白金底板提供深色极光/金属渐变与暗色内层底栏（通过既有 CSS 变量 `--board-fill` / `--board-ink` 实现，零新增 `!important`）。
- 验证：
  - 新增 `tests/ui-responsive-contrast-browser.mjs`（覆盖 6 视口零溢出、`812×375` 资料卡首屏可见、`375×812` 标签栏渐隐提示、三套暗色主题卡片、简洁浅色与统计页 WCAG AA 对比度）；
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（`cssImportant` 18905 → 18898、`cssNotIdHack` 11182 → 11178）及 `tests/ui-audit-fixes-browser.mjs` 全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上横屏/暗色/对比度表现。
- 已知限制：
  - U-7（信息架构与页面长度优化）将作为独立批次 PR 紧随推进。

# v324 · 后端安全加固、热路径去 DDL 与合作方网关协议对齐（W-S6 / W-C1 / X-1 / B-SEC-2）

2026-12-14，基于 v323。处理审计报告 P1 后端安全（W-S6）、热路径 DDL（W-C1）以及合作方网关与网页绑定码主站侧加固（X-1、B-SEC-2）。

- 变更：
  - **W-S6 安全加固**（`src/server.js`、`src/qqbot132.js`、`tools/deepchuni-cloud-proxy/proxy.go`）：
    - `/api/qq-bot/diag` 改用常量时间 `equal()` 比对 `X-Diag-Token`；
    - `qq217TraceWebhook()` 移至 Ed25519 验签（及 `op=13` 身份校验）通过之后，杜绝未认证伪造请求写入 D1；
    - 主文档 CSP `connect-src` 由通配 `wss:` 收紧为 `'self' wss://deepchuni.xyz wss://*.workers.dev`；
    - 移除 `/api/admin/console/resync-rinnet` 与 `/api/admin/feedbacks` 上永远不命中的 `chuni_admin` Cookie 明文比对死逻辑；
    - 收紧云端代理 `isAllowedConnectHost()` 白名单，移除过宽的 `.qq.com` 与 `.wechat.com` 后缀。
  - **W-C1 消除热路径运行期 DDL**（`drizzle/0021_lb_hotpath_indexes.sql`、`drizzle/meta/_journal.json`、`src/server.js`、`src/growth79-server.js`）：
    - 将排行榜两枚热路径索引（`idx_lb_charts139`、`idx_sources_provider139`）固化入 Drizzle 迁移 `0021_lb_hotpath_indexes.sql`（LF 格式，构建时自动同步生成 D1 迁移）；
    - 移除 `recordVisit97()` catch 内的 `ALTER TABLE users ADD COLUMN visit_count` 与 `ensureLeaderboardTables107()` 6 条运行期 `CREATE TABLE/INDEX IF NOT EXISTS`。
  - **X-1 与 B-SEC-2 主站侧修复**（`src/partner-api.js`、`src/qqbot132.js`、`docs/PARTNER_NAPCAT_API.md`）：
    - 统一合作方网关 `allowGroups: []` 与 `null` 语义为「不限制群」（修复此前 `PARTNER_BOTS` 传空数组反而拒绝所有群的口径不一致）；
    - 合作方网关空回复 `reply: []` 补充 `reason` 字段（`ignored` / `deduped` / `empty_result`）并同步更新协议文档；
    - 网页一次性 QQ 绑定码有效期由 10 分钟缩短至 **5 分钟**（降低群内被抢用窗口）。
- 验证：
  - 新增 `tests/backend-security-hardening.mjs` 全面覆盖上述全部项；
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`、`tests/api-golden.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v243-partner-monitor.mjs`、`tests/visits97.mjs`、`tests/leaderboard-refresh135.mjs`、`tests/auth-hardening.mjs` 全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上 CSP 响应头与 `/qq-bot` 页面。
- 已知限制：
  - 会话 Cookie 沿用既有对外契约键名 `chuni_session`（`docs/ENGINEERING.md` 第 2 节），未更名为 `__Host-` 以避免全站强制登出及破坏本地 HTTP 测试环境；D1 新迁移 `0019_lb_hotpath_indexes.sql` 需由管理员择机执行 `wrangler d1 migrations apply --remote`（两枚索引在生产历史库上通常已存在，`IF NOT EXISTS` 幂等安全）；`B-SEC-2` 撤回消息与 `X-1` 本地副本删除需在独立仓库 `nonebot_plugin_deepchuni` 侧另行同步。

# v323 · 前端 JS 按需分包与拟合定数首屏去重（U-5 PR-B）

2026-12-14，基于 v322。处理审计报告 U-5（合并 W-P1）第二阶段：消除首屏拟合定数重复下载，并将 5 组非首屏前端模块拆入 `/chunks/*.js` 按需加载。

- 变更：
  - **消除 `/api/fitted-constants` 首屏重复请求并新增经典脚本分包加载器**（`src/domain.js`、`src/chunk-loader198.js`）：停止 `DOMContentLoaded` 在已有内联 `FITTED_CONSTANTS188` 时无条件拉取 `/api/fitted-constants`（省 112.4 KB raw / 31.9 KB br），改为进入导图导出或统计页时幂等刷新一次；`ensureChunk198()` 新增经典 `<script>` 加载通道支持全局作用域分包，兼顾懒加载与既有全局接口。
  - **导图与名片制作分包 `/chunks/export.js`**（`scripts/compose.mjs`、`src/server.js`、`src/chunk-loader198.js`）：将 `share-export.js` 与 `level-export99.js` 的 Canvas 2D 渲染和导出弹窗逻辑以及 `profile-card-art.js`、`profile-card-maker.js` 迁入 `/chunks/export.js`，仅在 `/app.js` 保留纯数据筛选辅助函数；香港常驻渲染壳 `render-bundle.js` 保持独立装配，`/qq-bot/render` 并行预加载 `export.js` 与 `qqbot-render.js`；`/app.js` 直降 319.7 KB raw / 76.3 KB br。
  - **统计与外部样本分包 `/chunks/community.js`**（`src/community.js`、`src/features.js`、`src/refactor.js`、`src/features105.js`、`src/chunk-loader198.js`、`scripts/compose.mjs`）：将首页游客演示切换（`demoChoice` / `renderDemoControls`）迁入 `src/refactor.js`，将 `CHUNIREC_SONG_IDS91` 与 `src/community.js` 迁入 `/chunks/community.js`，进入统计页或调用 `ensureChunirec108` / `ensureSupportBand108` 时按需加载并自动挂载同分段雷达增强；`/app.js` 再降 92.7 KB raw / 31.4 KB br。
  - **曲师/谱师搜索词典分包 `/chunks/creator-search.js`**（`src/search104.js`、`src/features.js`、`src/chunk-loader198.js`、`scripts/compose.mjs`）：将 `src/creator-search103.js` 迁入 `/chunks/creator-search.js`，在搜索框首次聚焦或输入时与 `pinyin.js` 并行加载并自动应用覆盖表；`/app.js` 再降 73.4 KB raw / 25.6 KB br。
  - **推分/随机弹窗与文件导入分包 `/chunks/tools.js`、`/chunks/import.js`**（`src/features105.js`、`src/chunk-loader198.js`、`scripts/compose.mjs`）：将 `openRecommendations`、`openRandomSet` 弹窗体迁入 `/chunks/tools.js`（兼容 U-4 Esc 取消与 `+ 待打` 挂载），将 `csv-import.js`、`json-import.js` 与 `import-review.js` 导入流程迁入 `/chunks/import.js`；`/app.js` 再降 77.7 KB raw / 19.0 KB br。
  - **收紧首屏预算判定器**（`tests/first-load-budget.mjs`）：修复响应体异步读取竞争，将 `forbidOnBoot` 扩展至 `/chunks/{export,community,creator-search,tools,import}.js` 与 `/api/fitted-constants`，预算阈值同步收紧至 `maxAppJsRawKB: 1475` / `maxAppJsBrKB: 380`。
- 验证：
  - `/app.js` 从 v321/v322 的 **2,009 KB raw / 523 KB br** 降至 **1,456.2 KB raw（-27.5%）/ 373.5 KB br（-28.6%）**；冷启动首屏总负载累计从 v321 基线 **28 请求 / 10,391.6 KB raw / 2,282.2 KB br** 降至 **23 请求 / 5,882.0 KB raw（-43.4%）/ 1,491.2 KB br（-34.7%）**。
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（`frontendOverrides` 由 59 降至 55）、`tests/render-visual.mjs`（8/8 用例 MAE 均为 0）、`tests/first-load-budget.mjs`、`tests/ui-audit-fixes-browser.mjs`、`tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v213-const-range-op-export.mjs`、`tests/v236-custom-card-export.mjs`、`tests/v198-perf-breaker-insights-study.mjs`、`tests/v264-todo-dialog-stack-browser.mjs` 及全量单测全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上首屏与按需分包行为。
- 已知限制：
  - 阻塞渲染的 `/app.css`（1.62 MB raw / 220 KB br）拆分与层叠治理（U-5 PR-C）属高风险视觉改动，按治理计划在独立 worktree 中单独推进并配合 `dx:style-golden --full` 验收。

# v322 · 首屏网络与启动链路瘦身（U-5 PR-A）

2026-12-14，基于 v321。处理审计报告 U-5（合并 W-P1）第一阶段：首屏网络请求与启动链路去重。

- 变更：
  - **首屏预算判定器**（`tests/first-load-budget.mjs`）：新增冷启动 + 3.5s 空闲窗口的网络请求与体积预算判定器，同时校验按需加载 `pinyin`、`chunirec`（唯一请求且带 `?v=`）与单曲库启动后的 WORLD'S END 完整性。
  - **移除 `chunirec` 首屏空闲偷跑并统一缓存键**（`src/tools67.js`、`src/evolution.js`）：删除首页 1.2s 空闲预热 `warm67`，改为进入统计页、打开推分建议、曲目详情或按公开样本排序时按需加载；`ensureInsightStats()` 统一复用 `ensureChunirec108()`（带 `?v=<rev>` 与并发去重），消除双缓存键二次下载（首屏直降 2,199 KB raw / 294 KB br）。
  - **默认国服首屏曲库去重**（`src/server.js`、`src/refactor.js`、`src/features.js`、`src/app.js`、`src/refactor-domain.js`）：`/api/catalog/query` 新增可选参数 `withWe=1`，对国服返回附带 55 首 `worldsEndSongs`（默认不带参数时响应保持字节级兼容，`/api/catalog?fast=1` 契约原样保留）；默认国服启动（`cn:24527`）仅请求一份 `/api/catalog/query?...&withWe=1` 并复用为 `baseCatalog` 与 `queryCatalog`（首屏直降 1,401 KB raw / 160 KB br，减少 1 次大 JSON 解析）。
  - **拼音分包与索引纯搜索聚焦按需加载**（`src/chunk-loader198.js`、`src/features.js`）：移除首屏 `requestIdleCallback` 预热 `/chunks/pinyin.js` 与 `init()` 立即请求 `/api/pinyin`，改为在任意 `<input type="search">` 首次聚焦或输入时并发加载并自动刷新当前搜索结果（首屏直降 431 KB raw / 178 KB br）。
- 验证：
  - 冷启动首屏总负载从 28 请求 / 10,391.6 KB raw / 2,282.2 KB br（q=5）降至 **24 请求 / 6,360.0 KB raw（-38.8%）/ 1,649.9 KB br（-27.7%）**。
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`、`tests/first-load-budget.mjs`、`tests/ui-audit-fixes-browser.mjs`、`tests/performance104-browser.mjs`、`tests/tools91-browser.mjs`、`tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/render-visual.mjs` 及全量单测全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上首屏行为。
- 已知限制：
  - `/app.js` 按需分包（U-5 PR-B）与阻塞渲染 `/app.css` 拆分（U-5 PR-C）按分阶段治理计划后续单独提交；自托管 `deploy/standalone/Caddyfile` 保持 `encode zstd gzip`（官方 Caddy 镜像不含 `br` 模块，Cloudflare 边缘已自动启用 Brotli）。

# v321 · 前端字体修复与交互及错误态加固（审计 U-1～U-4）

2026-12-14，基于 v320。处理审计报告 U-1、U-2、U-3、U-4。

- 变更：
  - **U-1 网页字体修复与门禁**（`src/assets/hind-*-latin.woff2`、`src/theme-assets.json`、`src/xverse.css`、`src/evolution.css`、`src/design-system114.css`、`src/render-fonts.css`、`src/render-runtime-shim.js`、`src/share-export.js`、`scripts/compose.mjs`、`src/server.js`、`scripts/check-fonts.mjs`、`scripts/verify-release.mjs`、`scripts/dx-doctor.mjs`）：
    - `hind-bold-latin.ttf` / `hind-medium-latin.ttf` 各补回因历史文本换行转换丢失的 1 字节 `\r`（整文件 sfnt `checkSumAdjustment` 还原为 `0xb1b0afba`），无损转为 WOFF2（合计 30,036 B），保持 `/theme/hind-bold` 与 `/theme/hind-medium` 路径不变并升级查询串 `?v=xvx321` 击穿旧缓存。
    - 移除 2 个损坏且全站从未加载成功的 620 KB 日文 WOFF（`noto-jp-400.woff` / `noto-jp-900.woff`），改用系统日文字体栈（`'Hiragino Sans','Yu Gothic','Noto Sans JP',…`），渲染节点与 Canvas 导图继续使用系统预装 `fonts-noto-cjk` 与修复后的 `Hind`；`/qq-bot/render` 同步注入 `RENDER_FONTS_CSS`，与香港渲染壳字体一致。
    - 新增零依赖字体二进制完整性校验脚本 `scripts/check-fonts.mjs`（校验 sfnt 表校验和、WOFF zlib 流与 WOFF2 Brotli 流），并接入 `verify-release.mjs`（Gate 4）与 `dx:doctor`。
  - **U-2 工具箱打开滚到底部修复**（`src/evolution.js`）：`#openToolboxBtn` 改为 `()=>openToolboxDialog(false)`，不再把点击事件对象当作 `editShortcuts` 传入；`openToolboxDialog` 内部改为严格判断 `editShortcuts===true`，非编辑模式下重置滚动到顶部。
  - **U-3 简洁皮肤分段控件选中态与对比度修复**（`src/clean-ui174.css`、`src/core-polish198.css`）：将 `#resetBtn` 拆出 `:is()` 选择器避免抬高特异性盖过选中态，补齐 `.del-seg223` 与 `span` 选中文字色；隔离 `core-polish198.css` 街机暗色主题规则对深色简洁皮肤的串扰；简洁皮肤白字强调色由 `#228be6`（3.55:1）调整为 `#1971c2`（4.90:1），深色文字强调改用 `--cu-accent-text`（零净增 `!important`）。
  - **U-4 接口失败、断网提示与懒加载取消**（`src/features.js`、`src/social-media100.js`、`src/page.html`、`src/core-polish198.css`、`src/chunk-loader198.js`、`src/evolution.js`）：
    - 启动曲库失败时切入 `boot-failed` 状态，共用原有隐藏规则收起依赖数据的进度条、筛选、列表、分页与同步按钮（零新增 `!important`），刷新侧栏占位文案，提供友好中文提示与「重试」恢复。
    - 新增统一 `friendlyErrorMessage()` 并在 `api()` 与 `SocialMedia100.request()` 中捕获网络/5xx/429 异常转为中文提示（保留 `AbortError` 与服务端已有中文业务错误），消除排行榜等页面直接展示 `Failed to fetch`。
    - 为工具箱与首页快捷栏的异步懒加载工具增加 `aria-busy="true"`、`disabled` 与「加载中…」标识，支持加载期间按 `Esc` 优先取消加载而不关工具箱、关闭工具箱同步取消挂起打开以杜绝幽灵弹窗，加载失败时给出中文提示。
- 验证：
  - 新增 `tests/font-integrity.mjs` 与 `tests/ui-audit-fixes-browser.mjs`（覆盖 WOFF2 完整性、浏览器零 OTS 报错、工具箱顶/底打开、简洁浅/深色 3 组分段控件 >= 4.5:1 对比度、曲库 503 隐藏与 6 视口无溢出重试恢复、断网排行榜中文提示、懒加载 `aria-busy` 与 `Esc` 取消无幽灵弹窗）。
  - 三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（`cssImportant` / `cssNotIdHack` / `frontendOverrides` 净增量均为 0）全部通过；全部核心单测、判定器自测、`v264-todo-dialog-stack-browser` 及 7 项 Chromium 渲染验证（`render-visual` 8 用例 MAE 均为 0、`render-compat` 13 种图片全通过）全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz`、`/api/build` 及线上 `/theme/hind-bold` WOFF2 响应。
- 已知限制：
  - 历史文档中的 `art-font-jp-400` / `art-font-jp-900` 已停用并移除，全站日文字形统一由设备或渲染节点系统字体（`Hiragino Sans` / `Yu Gothic` / `Noto Sans CJK JP`）承担。

# v320 · 站内R2分桶刷新内存隔离与0成绩样本兜底

2026-12-14，基于 v319。

- 变更：
  - `refreshCommunityBuckets227()` 不再在同一次 Worker 调用内联运行 `backfillSamplesRatingB30()`，避免加载完整国服曲库与 80 桶 R2 Gzip 快照叠加触发 Cloudflare Worker 128 MB 内存峰值；存量回填已全量完成（1,025/1,025），后续增量仅在对账定时任务中执行。
  - `computeMixedB50Sample()` 对 `scores` 为空（0 谱面）的样本沿用 `player.rating` 兜底写入 `rating_b30`，`backfillSamplesRatingB30()` 跳过 0 成绩样本，防止空档案重复触发曲库扫描。
- 验证：
  - 三端构建、`validate`、`dx:doctor`、`verify-release`、`debt-check`、`community-mixed-best`、`stats-trophies109`、`qqbot132` 全部通过。
- 部署：
  - 合并进 `main` 后由 Auto Deploy Production 自动部署，核验双域名 `/healthz`、`/api/build` 与 `/api/community`（`X-Community-Source: r2-buckets`）。
- 已知限制：无。

# v319 · 站内统计、同分段对比与QQ同分段改用国服统一混合B30（方案A）

2026-12-14，基于 v318。

- 变更：
  - 数据模型与迁移：新增 `drizzle/0020_samples_rating_b30.sql`（及 `samples_version_rating_b30` 索引），在 `samples` 表无损新增 `rating_b30` 列；保留 `samples.rating`（混合 B50）与 `sample_charts.in_best` 原封不动，每日站内拟合定数算法（`FITTED_DAILY_SQL221`、`SITE_BANDS`、`frontierR`）零改动。
  - 统一国服混合 B30：`computeMixedB50Sample()` 与 `updateSample()` 对全部玩家（国服落雪 / 水鱼 / 直连、日服 JSON、RinNET / ShiroNet 私服卡号）统一使用国服 X-VERSE-X（`cn:24500`）曲库与国服定数计算前 30 首均值写入 `samples.rating_b30`，拉开高端局区分度并保证跨服同分段公平；新增 `backfillSamplesRatingB30()` 无损回填存量样本并在定时/对账流程自动补齐。
  - 站内统计（`/api/community`、`/api/v1/community` 与 R2 预聚合桶）：`src/community-server109.js` 按 `COALESCE(s.rating_b30, s.rating)` 分桶与筛选，R2 快照写入 `scale: 'cn_b30'` 自动隔离旧 B50 桶，`read_cache99` 与 Edge Cache 键同步隔离；前端站内统计页与 `/api-docs` 明确标注「国服混合 B30」。
  - 网页「同分段数据对比」与 QQ 机器人同分段各种率（方案 A）：本站同分段（`loadGapRadarLocal106` / `qq185ResolvePlayerBand`）无论玩家来源统一按国服混合 B30 `±0.05`（不足 3 人自动放宽 `±0.15 / ±0.50`）排布；站外 ChuniSupport / chunirec 对齐继续沿用原校准公式（混合 B50 + 0.10），保持零漂移。
- 验证：
  - 新增 `tests/community-mixed-best.mjs`：覆盖国服 LXNS / 日服 JSON / ShiroNet 私服卡号统一国服混合 B30 一致性、`samples.rating`（混合 B50）不变、无损回填、旧 B50 R2 桶拒绝与新 `cn_b30` R2/D1 全口径等价、QQ 机器人 `同分段` / `同分段 日服` / `同分段 合并` 方案 A 校验，以及前端 `loadGapRadarLocal106` VM 实测。
  - 三端构建（`build:cloudflare` + `package:selfhost`）、`validate`、`dx:doctor`、`verify-release`、`debt-check` 全部通过；`dx:test:unit` 全部 136 项纯 Node 单元测试（含 `community-mixed-best`、`api-golden`、`v106_samples`、`stats-trophies109`、`v221-fitted-refresh`、`qqbot132`、`v220-partner-napcat`、`v221-qq-sync`、`v153-leaderboard-dedupe`、`v265-stats-ssot`、`auth-hardening`、`read-cache99` 等）及 `v227` Part 1（R2/SQL 100% 一致性）全部通过。
- 部署：
  - 线上 D1（`deepchuni-v71`）无损执行 `0020_samples_rating_b30` 加列与建索引；推送 `main` 由 Auto Deploy Production 自动发布；随后对存量样本执行全量 `rating_b30` 回填并刷新 R2 预聚合桶，核验双域名 `/healthz`、`/api/build` 与 `/api/community`。
- 已知限制：
  - 极少数仅游玩过纯日服独占曲且国服曲库 0 游玩记录的私服/JSON 样本，`rating_b30` 为 `NULL` 时将回退至 `samples.rating`。

# v318 · 账号与令牌安全加固

2026-12-14，基于 v317。处理审计报告 W-S1（含 S3、S4）、W-S2、W-S5。

- 变更：
  - 找回密码（`POST /api/auth/reset-password`）：之前把好友码、资料里自填的 QQ 号或 QQ 绑定 subject 也当作身份凭据，手动录分写入的好友码 `manual` 就能重置任意用过手动录分的账号并自动登录。现在只接受原密码；用户不存在与凭据错误返回同一 401 文案，不再能据此枚举用户名；成功后仍清空该用户全部会话。重置表单的「验证信息」改为「原密码」，并说明忘记原密码时用落雪登录或联系管理员重置。
  - 个人 API 密钥（`dc_api_`）与直连同步密钥（`dc_sync_`）的签名：之前在没有 `SESSION_SECRET` / `TOKEN_SECRET` 时回退到源码里公开的固定字符串，任何人都能为已知用户伪造。现在优先使用 32 位以上的 `SESSION_SECRET` / `TOKEN_SECRET`，否则从必须配置的 `DATA_KEY` 派生，两者都没有时返回 503，不再回退。`SESSION_SECRET` 写入两份 `.env.example`，由 `verify-release` 与 `dx:doctor` 校验键存在，自建实例与 `dx` 运行时会传入它。
  - 主文档及所有带通用安全头的响应加上 `X-Frame-Options: DENY` 与 CSP `frame-ancestors 'none'`，不能再被其他站点嵌入。
- 验证：
  - 新增 `tests/auth-hardening.mjs`：`manual`、自填 QQ、QQ subject 与旧字段 `friendCode`/`qq` 均不能重置；未知用户与错误凭据响应一致；重置后旧会话失效；用旧公开字符串伪造的 `dc_api_`、`dc_sync_` 被拒；`SESSION_SECRET` 轮换使旧密钥失效、过短时回退 `DATA_KEY`；无任何密钥时返回 503；主文档带 `X-Frame-Options: DENY` 与 `frame-ancestors 'none'`。
  - `tests/admin74.mjs` 中两条断言原本锁定的是漏洞行为（QQ 号可重置普通账号返回 200、管理员返回 403），改为两者都返回 401。`tests/v228-loadmore-and-openapi.mjs` 的测试密钥加长到 32 位以上。
  - 三端构建与 `verify-release` 通过；`dx:test --unit` 140 项通过，并行负载下超时的 5 项单独重跑通过；`account93-browser`、`api-golden` 单独运行通过；`debt-check` 通过。重置表单在 320×568、375×812、812×375、768×1024、1024×768、1440×900 下无横向溢出、说明两行。
- 部署：合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz` 与 `/api/build`。
- 已知限制：
  - 生产此前若没有配置 `SESSION_SECRET` / `TOKEN_SECRET`，已签发的 API 密钥与直连同步密钥会全部失效（它们是用公开字符串签的，必须作废），用户需在账号中心重新生成。
  - 忘记原密码且未绑定落雪的用户只能联系管理员重置；落雪登录后仍需原密码才能修改密码。完整的「忘记密码」通道（重新完成一次 OAuth 再放行改密）未做。

# v317 · CSS 收敛第二批：把 upgrade16/17/18/22 中可证明安全的 33 条覆盖声明折回原规则

2026-12-13，基于 v316。

- 变更：
  - #72 CSS 收敛第二批第一组：把 `upgrade16.css`、`upgrade17.css`、`upgrade18.css`、`upgrade22.css` 中 33 条覆盖声明折回最早出现同一选择器的原规则（目标在 `base.css`、`xverse.css`、`refactor.css`、`player-polish.css`、`upgrade16.css`、`upgrade22.css`），删掉因此变空的 11 个后置规则块，以及原规则里被折回声明完全覆盖的 3 条死声明。页面最终样式不变。
  - 只移动能证明不改变层叠结果的声明：选择器与 `@media` / `@supports` 条件按 Chromium 解析后的文本匹配；对每条被移动的声明，凡是设置了重叠展开属性、重要性相同、可能命中同一元素且特异性相同（含伪元素）的其他声明，它们的先后顺序在移动前后保持一致。不满足的 113 条候选留在原处。不改变任何声明的重要性，也不改动 `:not(#_)`。
  - `app.css`：1,655,964 → 1,655,656 字节（−308），gzip −9 后 258,627 → 258,597 字节；`cssImportant`、`cssNotIdHack` 不变（18,905 / 11,182）。
- 验证：
  - 层叠顺序核对：Chromium 解析改动前后的 `app.css`，按（展开属性、重要性、层、伪元素、特异性）分组，去掉总被同条件同选择器后续声明覆盖的条目后逐组比较，13,957 组全部一致。强行移动全部 146 条候选时有 177 组不同，说明该核对能发现顺序问题。
  - `npm run dx:style-golden`（本地冒烟，84 个状态）全部一致；CI `style-golden` 完整档结果见 PR。
  - `npm run dx:fingerprint`：只有 `worker:CSS` 与随之变化的 HTML 资源版本号。`node scripts/debt-check.mjs` 通过。
- 部署：合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz` 与 `/api/build`。
- 已知限制：后置层大多用提高特异性的不同选择器覆盖（`body …`、`html:root …`、`:not(#_)`），这类覆盖不在本批范围内，同选择器折叠的收益因此很小。`debt-check` 报告「新写了 44 处 `!important`」是按行统计的假象：折回的声明保留原有重要性，`!important` 总数不变。

# v316 · v316

2026-12-13，基于 v315。

- 变更：
- 验证：
- 部署：
- 已知限制：

# v315 · v315

2026-12-13，基于 v314。

- 变更：
- 验证：
- 部署：
- 已知限制：

# v316 · 分数列表与定数表新增乐曲种类/乐曲版本复选筛选，并重构手机与电脑端紧凑布局

2026-12-13，基于 v315。

- 变更：
  - **分数列表与定数表新增「乐曲种类」「乐曲版本」多选筛选**（`src/level-export99.js`、`src/share-export.js`、`src/core-polish198.css`）：
    - `levelExportSelection99()`、`constTableSelection126()` 与 `shareExportModel()` 支持 `genres`（7 种规范曲种，兼容中/日服标签）与 `songVersions`（按曲库实际收录版本倒序多选，含 ULT 归属乐曲收录版本）复选联合过滤，并自动将当前筛选摘要同步到预览徽章、导出 PNG 副标题、空结果提示与文件名。
    - 采用原生 Top-Layer `[popover="auto"]` 复选浮层（含全选 / 反选 / 清空 / 完成与一键清空 `×`）：桌面端在支持 CSS Anchor Positioning 时贴合按钮展开并自动边缘翻转，移动端自动切换为触控友好的底部抽屉（`72dvh`），兼容无原生 `popover` 浏览器回退与深色主题。
  - **重构手机端与电脑端分数列表、定数表控件排版**（`src/polish164.css`、`src/core-polish198.css`、`src/share-export.js`）：
    - 统一桌面端首行 4 列基础范围（修复分数列表「曲库 + 含删除曲」此前独占整行的问题），第 2 行以等高行内条承接「种类」「版本」（分数列表并列「谱面范围」与按需显示的「页码」），底部开关与操作按钮保持单行紧凑且总高度更精简；零新增 `!important`（并顺带消减 6 处冗余 `!important`）。
    - 移动端（`<= 760px`）采用完全对称的 2 列控件网格（首行「曲库+含删除曲 | 定数版本」、次行「乐曲等级 | 按定数范围」、第 3 行「种类 | 版本」复选触发条、底栏开关与 2 列全宽操作按钮），彻底消除孤项、异常换行与水平溢出。
- 验证：
  - 扩充 `tests/v143-level-export-filters.mjs` 覆盖分数列表与定数表的乐曲种类/版本多选与联合筛选；更新 `tests/v209-fitted-sheets-we-meta-qq-drift.mjs` 定数表桌面控件高度上限。
  - 三端构建产物 SHA-256 一致、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（`cssImportant` 净下降）及 Playwright 桌面端（浅/深色）+ 移动端（`390×844`）交互与视觉验收通过。

# v315 · 修复 QQ 机器人拟合定数表缓存未随 12.10 更新刷新与账号中心删除曲勾选框错位

2026-12-13，基于 v314。

- 变更：
  - **修复 QQ 机器人拟合定数表 / 定数表 / 版本曲目表旧图永不失效导致缺失 12.10 新曲（如 `OUTRAGE`）**（`src/domain.js`、`src/render-registry.js`、`src/qqbot149.js`、`src/partner-api.js`、`src/server.js`、`src/qqbot132.js`、`src/qqbot-render150.js`、`src/render-runtime-shim.js`、`services/render-node/local-assets.mjs`、`services/render-node/asset-sync.mjs`）：
    - 线上 `fit-hyb-cn-15-all.jpg` 自 `2026/12/6` 首次渲染入 R2 后，`qq149Render()` 对定数表与版本曲目表仅查 `head()` 未校验数据版本，叠加 `servePublicEdgeR2()` 忽略 `?v=` 参数（7 天 Edge 缓存）、`liveFittedConstants188` 变量名拼写错误导致 `fittedRev` 恒为空、以及 `buildRenderCacheRevToken` 与香港渲染端 `/api/catalog/query` 缓存缺少定时解锁周期 `releaseEpoch`，造成 `2026-12-10` 解锁新曲与每日拟合定数刷新后仍持续返回旧图。
    - 新增 `fittedConstantsRevToken188()` 与 `qq150PublicRevTag(spec)`，将 `renderRevision`、R2 曲库 manifest、`releaseEpoch(region)` 与实时拟合定数版本一并写入 R2 `customMetadata.rev` 及图片链接 `?v=<rev>`；`servePublicEdgeR2` 按 `?v=` 隔离 Cloudflare Edge Cache；香港渲染端 `local-assets.mjs`、`render-runtime-shim.js`、`qqbot-render150.js` 与 `asset-sync.mjs` 同步按 `releaseEpoch` 与拟合内容哈希隔离缓存。
  - **修复账号中心「默认包含删除曲（网页 & QQ 机器人同步）」复选框错位**（`src/core-polish198.css`）：
    - 将规则作用域提升为 `#siteAccountDialog #siteAccountBody label.account-pref-del313`（零新增 `!important`），覆盖 `#siteAccountBody label/input` 通用全宽样式，保持 44px 触控行高、原生 `accent-color`、键盘 `:focus-visible` 与深色主题一致。
- 验证：
  - 扩充 `tests/qqbot132.mjs`、`tests/v209-qq-fitted-and-drift.mjs`、`tests/render-service.mjs` 校验旧 `rev` 缓存失效、`?v=` 链接与 `scheduleEpoch` 切换。
  - 三端构建产物 SHA-256 一致、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（0 新增 `!important`）与本地 Playwright 视觉验收通过。

# v314 · 删除 app.css 中被同选择器后置规则完全覆盖的 1,438 条死声明

2026-12-13，基于 v313。#72 CSS 收敛第一批，页面最终样式不变。

- 变更：
  - 删除 36 个核心 CSS 文件中的 1,438 条死声明，其中 318 个规则块因此变空，整块删除。判定条件：同一产物（`app.css`）内，后面有选择器文本完全相同、`@media` / `@supports` 上下文相同、属性相同的声明，且其优先级不低于前者（后者带 `!important`，或两者都不带）。
  - 保守处理：同一规则块内的重复属性（如 `100vh` / `100dvh` 回退写法）不删；后者的值用到前缀写法或较新特性（`-webkit-`、`dvh`、`color-mix()`、`env()`、`min()` / `max()` / `clamp()`、`conic-gradient()`、`lh` / `vi` / `vb` 单位等）时保留前者（25 处）；`social100.css` / `social101.css` 也被管理后台加载，只按这两个文件内部的后置规则判定。14 个按需加载的主题 CSS 内部没有此类死声明，未改动。
  - `app.css`：1,681,573 → 1,641,979 字节（−39.6 KB），gzip −9 后 263,602 → 256,831 字节（−6.8 KB）。`cssImportant` 19,136 → 18,923，`cssNotIdHack` 11,192 → 11,182。
- 验证：
  - `npm run dx:style-golden`（本地冒烟，84 个状态、65,103 个元素）全部一致；CI `style-golden` 完整档结果见 PR。
  - 在 Chromium 中用 `CSSStyleSheet.replaceSync` 解析改动前（v313 `d6149a5`）与改动后的 `app.css` 与后台 CSS，逐个（上下文、选择器、展开后的属性）比较最终生效的声明，全部一致。
  - `npm run dx:fingerprint`：只有 `worker:CSS` 变化，以及随之变化的 HTML 资源版本号（`cssRevision`、`interfaceRevision`）。`node scripts/debt-check.mjs` 通过。
- 部署：合并进 `main` 后由 Auto Deploy Production 自动部署，核验 `/healthz` 与 `/api/build`。
- 已知限制：判定器在 Chromium 中运行，测不出其他浏览器的回退效果，所以带前缀或新特性的后置声明一律保留了前者。`debt-check` 报告「新写了 195 处 `!important`」是按行统计的假象：这些行只是删掉了其中的死声明，行内原有的 `!important` 没有新增。

# v313 · 修复 fb 曲师/谱师分表、达成率三源混合、手机端待打清单与许愿箱大图布局、Wordle EARLY/LATE 提示及双端默认含删除曲

2026-12-13，基于 v312。

- 变更：
  - **修复 `fb` 曲师/谱师自定义分表解析与合作方转发正则**（`src/qqbot132.js`、`src/features107.js`、`docs/PARTNER_NAPCAT_API.md`）：
    - 补齐无空格连写与带负号分表命令解析（`fbsskr30`、`fb100号30`、`fb -100号30`、`fb 不死鸟30`），放宽 `combo` 免 `@` 闲聊误拦并支持 `sskrb30` 与 `sskr30 紫` / `100号30 mas` 尾部曲数提取；同步补齐 `docs/PARTNER_NAPCAT_API.md` 中 NoneBot 插件 `BARE_HINT` 缺失的 `fb` / `分表` / `自定义分表` / `默认含删除曲` / `传分` / `同步` 转发规则。
  - **修复手机端待打清单溢出与许愿箱大图预览关闭按钮错位**（`src/todo264.css`、`src/social-media100.js`、`src/social100.css`）：
    - 为 `#todoPickerHost166` 指定 `grid-template-columns: minmax(0, 1fr)` 并约束添加面板与卡片子项 `min-width: 0`，彻底修复超长曲师名撑破 `390px` 视口并将 `MAS`/`ULT` 挤出屏幕的问题；手机端「备注」与「＋ 加入清单」按 DOM 顺序并排对齐（移除 `order` 重排）。
    - 重构许愿箱大图预览弹窗 `dialog.social-zoom100`：改为独立顶部操作栏 `.social-zoom-bar100` + `.social-zoom-stage100`，取消关闭按钮的通用 `.btn` 类与 `position: fixed`，避免手机端被全局 `dialog .btn` 拉伸至全宽并偏移遮挡大图，同时增加 `closedby="any"` 与 `overscroll-behavior: contain`。
  - **优化 Wordle 版本早/晚方向提示**（`src/games-guess151.js`、`src/arcade-hud151.css`、`src/qqbot132.js`）：
    - 网页 ChuniWordle 版本列改为醒目的 `早·EARLY`（猜早了，目标更晚）/ `晚·LATE`（猜晚了，目标更早）色块徽章并在表格上方常驻图例；QQ 机器人 Wordle 与曲绘/看谱猜歌同步改为 `EARLY(早了·目标更晚)` / `LATE(晚了·目标更早)`。
  - **新增网页与 QQ 机器人同步的「默认包含删除曲」偏好及导出快捷勾选**（`src/server.js`、`src/features105.js`、`src/refactor.js`、`src/features.js`、`src/features107.js`、`src/share-export.js`、`src/core-polish198.css`、`src/qqbot132.js`）：
    - `PUT /api/account/preferences` 支持 `defaultIncludeDeleted`，网页端范围栏「含删除曲」、自定义分表顶部快捷「含删除曲」及账号中心「默认包含删除曲（网页 & QQ 机器人同步）」全部联动并跨刷新持久化。
    - 导出弹窗（`src/share-export.js`）为**分数列表（`level`）**与**分表/自定义分表（`b50`）**补齐与定数表/OP 相同的「曲库 + 含删除曲」快捷勾选项，并让 `computeComboB50Rows107` 遵守导出弹窗独立曲库参数。
    - QQ 机器人新增 `默认含删除曲 开/关`（别名 `含删除曲 开/关`）云端同步命令，单次查分可用 `含删除曲`（自动保留当前区服而非硬切 `jp_all`）或 `不含删除曲` 临时覆盖。
  - **修复 QQ 机器人达成率榜默认混合遗漏 ChuniSupport**（`src/qqbot132.js`）：
    - `sss / sssp / aj / ajc / fc / ssp / ss / s` 达成率榜默认从「站内 + chunirec」升级为三源合算 **`站内+rec+support`**（站内 + chunirec + ChuniSupport），与网页端混合统计和拟合定数口径保持一致，避免 `E.V.E`、`Dark Falchion`、`Re:Still` 等 chunirec 停更后的新曲仅剩几十个站内样本；保留 `cs`/`support`、`cr`/`rec`、`仅站内`、`仅站外` 单源指定及 `sp`/同分段 ChuniSupport 专属逻辑。
- 验证：
  - 新增/扩充 `tests/qqbot132.mjs` 与 `tests/v220-partner-napcat.mjs` 回归用例（覆盖 `fb sskr30`/`fb 100号30`/`fbsskr30`、Wordle `EARLY/LATE`、`默认含删除曲 开/关`、`b50 含删除曲` 保区服与全局防机器人互触守卫）。
  - Playwright 实机浏览器（`390×844` 移动 + `1440×900` 桌面）实测并截图验收：待打清单 `scrollOverflow=0`、4 难度按钮无溢出、许愿箱大图关闭按钮 74px 贴右上且零重叠、Wordle 显示 `早·EARLY`/`晚·LATE`、分数列表/自定义分表导出与主面板均具备快捷「含删除曲」勾选且刷新持久化；通过三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（0 警告）及全部核心单测。
- 部署：推送至 `main` 由 Auto Deploy Production 自动部署（含香港渲染包同步，因 `src/features107.js` 与 `src/share-export.js` 变更）并核验双域名 `/api/build` 与 `/healthz`。
- 已知限制：无数据库结构变更；若合作方 NapCat/NoneBot 插件开启 `DEEPCHUNI_FORWARD_ALL_GROUP=false`，需按最新 `docs/PARTNER_NAPCAT_API.md` 更新插件本地 `BARE_HINT` 放行 `fb`/`分表` 免 `@` 转发。

# v312 · 精简 QQ 机器人查分与定数表附文仅输出曲库与版本，全面避免群内机器人互触

2026-12-13，基于 v311。

- 变更：
  - **统一净化 QQ 机器人发图附文（官方 Bot 与 NapCat 合作方网关共用）**（`src/qqbot149.js`、`src/qqbot132.js`）：
    - 重写 `qq149Caption` 并新增 `qq149ScopeCaption`：B50 / B30 / 混合分表 / 自定义分表 / 定数表 / 拟合定数表 / 分数列表 / OP / 分类 OP / 查歌 / 谱面 / 版本曲目 / 版本称号进度等发图回复的附带文案均仅输出「曲库 · 版本」（如 `日服 · MATE`、`国服 · 中二节奏2027`、`日服 · ORIGIN`、`已删除曲 · 历史档案`），不再带 `B50`、`分表`、`定数表`、`分数列表`、`我的 OP`、`查歌`、`谱面` 等容易触发群内其他音游/查分机器人的关键词；长图私聊模式群内短提示同步移除内嵌指令词。
    - 猜歌小游戏（曲绘猜歌 / 看谱猜歌）发图附文开头改为 `视野 xx%` / `实谱 x 小节`，去掉 `曲绘猜歌` / `看谱猜歌` 前缀，避免触发其他猜歌插件。
  - **全面净化文字类回复开头关键词**（`src/qqbot132.js`、`src/qqbot-v231.js`）：
    - 定数查歌（`ds 14.8`）、随机抽曲（`随机 14`）、达成率排行（`sssp` / `aj` / `fc`）、多曲匹配列表及查分文字兜底全部统一改为「曲库 · 版本」开头；账号绑定结果与传分错误提示加上 `✅` / `⚠️` 前缀，避免触发群内其他机器人的 `绑定` / `随机` / `定数表` / `传分` 指令。
- 验证：
  - 更新 `tests/qqbot132.mjs` 与 `tests/v220-partner-napcat.mjs`：在保留并增强所有指令解析与 `spec` 路由断言的基础上，新增全局防互触守卫断言（校验全量 150+ 条 QQ 回复均不以跨机器人触发词开头）。
  - 通过 `tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v209-qq-fitted-and-drift.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`tests/v223-r2-cg-ui-admin.mjs`、`tests/render-release-manifest.mjs`、`tests/render-perf-optimizations.mjs` 及三端构建、`verify-release.mjs`、`dx:doctor`、`debt-check.mjs`（0 警告）。
- 部署：推送至 `main` 由 Auto Deploy Production 自动部署并核验双域名 `/api/build` 与 `/healthz`。
- 已知限制：无数据库结构变更，无 Canvas 模板变更（无需重建香港渲染镜像）。

# v311 · 管理后台别名审计曲库切换为日服全曲库（含 X-VERSE-X / MATE、WE 与日服删曲）

2026-12-13，基于 v310。

- 变更：
  - **管理后台「别名审计」全面切换为日服全曲库**（`src/alias-audit222.js`、`src/r2-catalog223.js`、`src/admin-ops222.js`）：
    - `buildAuditSongsCatalog222` 改为异步加载日服全量曲库（`queryCatalogFor('jp_all', latestJpVersion, env)`，自动跟随 `HISTORY_SNAPSHOTS` 中最高日服版本如 `25000 MATE` 并联动 `ensureLiveCatalogData223` / `releaseEpoch('jp')`），覆盖 2,064 首日服曲目（含 X-VERSE-X / MATE 新曲、WORLD'S END 与日服删曲），取代原 1,765 首停留在 X-VERSE 的国服静态曲库。
    - 乐曲别名列表/增删改、曲师/谱师/马甲关联曲数统计均按日服全曲库口径计算；归并日服删曲中的中文曲风别名至日服标准曲风名，精简等级筛选为标准等级（`16–1`）与 `WE`，并在 R2 曲库热更新时自动清空审计索引缓存。
    - 后台别名审计页首张 KPI 标题明确标注为「日服曲库总曲目（含 WE / 删曲）」。
- 验证：
  - 新增 `tests/admin-alias-audit-jp-catalog.mjs`，验证 `catalogRegion === 'jp'`、日服曲库 `2064` 首、版本筛选含 `25000 MATE` / `24500 X-VERSE-X`、曲风归并去重、等级筛选精简、对日服独占 MATE 曲目 `#3088` 新增别名并实时同步 `/api/aliases`、删曲标记准确以及管理后台浏览器 UI 渲染与筛选无错。
  - 通过 `tests/admin-alias-audit-jp-catalog.mjs`、`tests/v222-filters-growth-admin-aliases.mjs`、`tests/v223-r2-cg-ui-admin.mjs` 及全部 6 个 CI 核心纯 Node 单测。
  - 三端构建（`build` / `build:cloudflare` / `package:selfhost`）、`verify-release.mjs`、`dx:doctor` 与 `debt-check.mjs`（零新增结构债务）全部通过。
- 部署：推送至 `main` 由 Auto Deploy Production 自动部署并核验双域名 `/api/build` 与 `/healthz`。
- 已知限制：无数据库结构变更。

# v310 · 排行榜玩家展示数据来源标记，并移除绑定页 ShiroNet 外链

2026-12-13，基于 v309。

- 变更：
  - **全站排行榜与管理后台展示玩家数据来源标记**（`src/server.js`、`src/features107.js`、`src/features107.css`、`src/design-system114.css`、`src/theme-origin164.css`、`src/theme-star142.css`、`src/admin73.js`）：
    - `publishedLeaderboard` 对全部 5 个榜单（总 OP、OP%、Rating、角色等级、单曲）及 `myStatus.entry` 透出 `sourceOrigin`，`characterLeaderboard130` 补齐快照 `sourceOrigin`，管理后台榜单透视与不参与排名列表同步显示来源徽章；匿名玩家仅保留来源种类标记，不泄露任何个人身份信息。
    - 前端复现并扩展 `.lb-prov-pill107` 样式体系，清晰区隔 `落雪` / `水鱼` / `直连` / `RinNET` / `ShiroNet` / `JSON` / `CSV` 七类数据来源，适配亮色主题、暗色主题（PARADISE LOST / ORIGIN / STAR 暗色无底板行与金属底板行分离配色）及简洁版暗色模式；移除既有规则中的 1 处 `!important` 与 6 处 `:not(#` hack，360px 以下超窄屏优雅换行防裁剪。
  - **移除绑定弹窗底部「打开 ShiroNet」外链**（`src/page.html`）：
    - 在「密钥 / 卡号导入」底部快捷链接栏中保留落雪查分器与水鱼查分器链接，移除 ShiroNet 外链。
- 验证：
  - 新增 `tests/leaderboard-source-badges-browser.mjs`，完整验证 5 个榜单 API 与前端 DOM、全部 7 种数据源标签、匿名行隐私边界、3 套明暗主题配色、6 组视口（320×568 至 1440×900）零溢出零裁剪以及绑定弹窗无 ShiroNet 外链。
  - 通过 `tests/leaderboard-source-badges-browser.mjs`、`tests/leaderboard108-browser.mjs`、`tests/v153-leaderboard-dedupe.mjs`、`tests/leaderboard-refresh135.mjs`、`tests/unlock-board-ui-browser.mjs`、`tests/shironet-private-card-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs` 及 6 个 CI 核心纯 Node 单测。
  - 三端构建（`build` / `build:cloudflare` / `package:selfhost`）、`verify-release.mjs`、`dx:doctor` 与 `debt-check.mjs`（结构债务净下降，0 警告）全部通过；桌面 1440×900（亮色 / PARADISE LOST / 简洁暗色）与手机 375px / 320px 截图人工核验无误。
- 部署：推送至 `main` 由 Auto Deploy Production 自动部署并核验双域名 `/api/build` 与 `/healthz`。
- 已知限制：无数据库结构变更。线上存量 OP / OP% / Rating / 单曲榜快照已内置 `sourceOrigin` 可立即展示来源标记；角色等级榜快照将在下一个整点自动刷新后完整展示来源标记。

# v309 · 新增私服卡号直连统一入口（RinNET / ShiroNet）、后台私服卡号分类与单曲榜纳入

2026-12-13，基于 v308。

- 变更：
  - **统一绑定入口「私服卡号直连」（可选 RinNET / ShiroNet）**（`src/page.html`、`src/app.js`、`src/features.js`、`src/interface93.css`、`src/lxns79.js`、`src/refactor.js`、`src/core-polish198.css`、`src/penguin-dressup244.js`）：
    - 将原绑定弹窗第二项按钮升级为「私服卡号直连（RinNET / ShiroNet）」，选中后在下方紧凑展开 `RinNET / ShiroNet` 二选一目标私服切换条（支持 X-VERSE-X / MATE / PARADISE LOST 与简洁版明暗双模式，320px–1440px 6 组视口零溢出，不新增 `!important` 或 `:not(#_)`）。
    - 前端档案卡片、账号中心、站内统计说明与显示超越之力标签统一标识为「私服卡号 · RinNET」与「私服卡号 · ShiroNet」，并新增 `prov-shironet` 徽章样式。
  - **接入 ShiroNet 标准 ARTEMiS 只读卡号直连同步**（`src/rinnet-server.js`、`src/server.js`、`src/growth79-server.js`、`src/domain.js`、`src/score-server.js`、`.env.example`、`deploy/standalone/.env.example`）：
    - 实现纯只读 `PowerOn`（`Pragma: DFI` + Base64/zlib）、标准 SEGA/ARTEMiS `AimeDB`（TCP `22345` + 11 字节 Keychip + AES-128-ECB）与 `ChuniServlet`（`Content-Encoding: deflate` + `User-Agent: <Endpoint>#<uid>`）边缘 TCP 直连（绕开 Workers `fetch` 直连 IP 限制与非标 DFI 响应头冲突）；Keychip 严格从 `SHIRONET_KEYCHIP` 环境变量读取不入库。
    - 遵循 ShiroNet 服主建议，默认按最高支持版本顺序（`255 → 250 → 245 → 240`）读取玩家资料与全量成绩、称号、角色与企鹅 7 部位装扮，高版本为空时平滑回退旧版；二次一键同步复用 `knownUserId`（`shiro-<uid>`）跳过 AimeDB 往返，过滤未游玩 0 分占位并严格解析布尔灯。
  - **统一「私服卡号」种类标记与单曲排行榜 / 后台统计打通**（`src/server.js`、`deploy/cloudflare/admin-console.mjs`、`src/admin73.js`、`src/admin73.css`）：
    - RinNET 与 ShiroNet 均归类为「私服卡号」种类：两者均可直接纳入「单曲排行榜」（支持同卡号去重及与国服源多源共存）并按日服 MATE 25000 口径独立纳入站内统计样本，同时严格隔离于国服总 OP / OP% / Rating / 角色等级榜之外。
    - 管理后台概览、用户筛选标签、分段统计与用户列表徽章统一提供「私服卡号」分类（`provider=private_card` 一键筛选全部 RinNET + ShiroNet 玩家，并展示 `私服卡号 · RinNET` / `私服卡号 · ShiroNet` 标识，同时修正 `nonSampleReason108` 对私服卡号与 JSON 档案的归属误报）。
- 验证：
  - 新增 `tests/shironet-private-card-browser.mjs` 覆盖 ShiroNet DFI/AimeDB/deflate、`255 → 240` 回退、404 快速失败、6 视口 × 3 主题零溢出、单曲排行榜纳入与国服总榜隔离、二次同步跳过 AimeDB 及后台 `private_card` 聚合筛选；同步更新并增强 `tests/rinnet-bind-and-sync-browser.mjs`。
  - 通过 `tests/shironet-private-card-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs`、`tests/munet-rinnet-trophy-tierlist-browser.mjs`、`tests/penguin-avatar-tierlist-rinnet-browser.mjs`、`tests/v153-leaderboard-dedupe.mjs`、`tests/leaderboard-refresh135.mjs`、`tests/v265-stats-ssot.mjs`、`tests/audit127.mjs`、`tests/leaderboard108-browser.mjs`、`tests/unlock-board-ui-browser.mjs`、6 个 CI 核心纯 Node 单测与 4 个判定器自测。
  - 三端构建（`build` / `build:cloudflare` / `package:selfhost`）、`verify-release.mjs`、`dx:doctor` 与 `debt-check.mjs`（零新增结构债务）全部通过；桌面 1440×900（亮/暗主题）与手机 390×844 截图人工核验无溢出截断。
- 部署：已配置 Cloudflare Worker 生产 Secret `SHIRONET_KEYCHIP` / `SHIRONET_HOST`，推送至 `main` 由 Auto Deploy Production 自动部署并核验双域名 `/api/build` 与 `/healthz`。
- 已知限制：无数据库结构变更。ShiroNet 生产同步依赖 Cloudflare Worker Secret `SHIRONET_KEYCHIP`（可选 `SHIRONET_HOST`，默认 `aime.shiroaura.top`）。

# v308 · 排行榜严格按整点 / 0 点刷新，保存资料不再中途重建快照

2026-12-13，基于 v307。

- 变更：
  - **排行榜不再在小时中途重建**（`src/server.js`，v287 / v304 引入）：保存资料时，头像或昵称变化、非同步数据源修改 OP 锁定，都会删除全站整点快照并清空当前实例的内存缓存，下一次请求按实时数据重建 OP、OP%、Rating、角色等级榜，看起来榜单一直在刷新；且只清了处理请求的那个实例的内存缓存，不同请求可能在新旧榜之间来回跳。现在删掉这两处清除，四个主榜只在每小时整点、单曲榜只在每天 00:00（UTC+8）刷新，资料改动在下一轮计入（与“将于下一轮刷新时计入”的提示一致）。匿名模式与退出排行榜仍即时生效（读取时应用，不在快照里）。
  - **快照时间显示整点**（`src/server.js`）：快照时间原取生成时刻，整点后首次访问才生成时会显示 01:07 之类；现在取本轮起点（整点或 00:00）。
- 验证：
  - `unlock-board-ui-browser` 改为按整点规则断言：锁谱后同一小时内榜单 OP 与快照时间不变、快照时间为整点，到下一小时才重算（原断言为立即重算）。
  - `leaderboard-refresh135`、`unlock-board-ui-browser`、`leaderboard108-browser`、`profile-leaderboard130-browser` 通过；三端构建与 `verify-release` 通过；`npm test`、`debt-check`、`dx:doctor` 见 PR。
- 部署：合并后由 Auto Deploy Production 自动部署。
- 已知限制：无数据库改动。修改头像、昵称或锁谱后，排行榜最多要等到下一个整点才更新。

# v307 · 支持 RinNET 玩家参与单曲排行榜并自动重同步修复存量 RinNET 玩家数据与刷新排行榜

2026-12-13，基于 v306。

- 变更：
  - **允许 RinNET 卡号绑定玩家参与单曲排行榜（保持国服总榜隔离与多源账号共存）**（`src/server.js`、`src/growth79-server.js`、`src/rinnet-server.js`、`src/app.js`）：
    - 绑定或同步 RinNET 卡号时同步写入 `leaderboard_charts107` 与 `leaderboard_indexed107`，`getLeaderboardRoster136` 将 `rinnet` 纳入单曲排行榜候选池（支持 `rinnet:rin-<uid>` 同卡号去重及装备角色立绘/等级提取），使 RinNET 玩家在全部国服及日服曲目的「单曲排行榜」中正常展示排名、分数、称号与底板。
    - 国服总 OP 榜、百分比榜、Rating 榜与角色等级榜继续严格通过 `LEADERBOARD_VERIFIED_PROVIDERS`（落雪 / 水鱼 / 直连）隔离；同时对同一账号下同时绑定了国服数据源与 RinNET 的玩家做了多源保护——当主页当前切换在 RinNET 标签时，单曲榜优先展示其 RinNET 成绩，而国服总 OP / Rating 榜仍自动保留其国服数据源排名不被挤下榜（反之一键切回国服标签时，仅在 RinNET 游玩的日服独占曲单曲榜仍可回退展示其 RinNET 成绩）。
  - **存量 RinNET 绑定玩家全量自动重同步清洗与排行榜即时刷新**（`src/server.js`）：
    - 新增幂等维护任务 `runRinnetBatchResyncAndRefreshLb307`（D1 锁 `maint:rinnet-resync-v307`）及管理端接口 `POST /api/admin/console/resync-rinnet`：上线后自动对库内全部已绑定 RinNET 的玩家重新拉取最新成绩，一键清除此前 `"false"` 字符串布尔值导致的误判 `ALL JUSTICE` 与未游玩 0 分占位记录，重建 `leaderboard_charts107` 索引，并立即清空 `leaderboard_snapshots108` 缓存重算刷新全部排行榜快照。
- 验证：
  - `npm run build`、`npm run build:cloudflare`、`npm run package:selfhost`、`npm run dx:doctor` 三端 SHA-256 一致性校验与 `node scripts/debt-check.mjs` 全部通过。
  - `tests/munet-rinnet-trophy-tierlist-browser.mjs`、`tests/v153-leaderboard-dedupe.mjs`、`tests/audit127.mjs`、`tests/leaderboard-refresh135.mjs`、`tests/leaderboard108-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs`、`tests/penguin-avatar-tierlist-rinnet-browser.mjs` 全部通过。
- 部署：Cloudflare Workers 生产环境（`--keep-vars`）与 GitHub `main` 同步发布，并触发线上全部存量 RinNET 玩家重同步与全榜即时刷新。
- 已知限制：无数据库结构变更。

# v306 · 修复 RinNET 同步全曲 AJ 异常与提速、版本称号无框贴边特效、梯度表删除与日服 16 级筛选及 MuNET JSON 全量导入兼容

2026-12-13，基于 v305。

- 变更：
  - **修复 RinNET 直连同步将全部已玩曲误判为 ALL JUSTICE 及 0 分解禁占位膨胀，并大幅加速二次同步**（`src/rinnet-server.js`、`src/growth79-server.js`、`src/score-server.js`、`src/server.js`、`tools/deepchuni-cloud-proxy/rinnet.go`）：
    - ARTEMiS `GetUserMusicApi` 返回的 `isAllJustice`、`isFullCombo`、`isValid` 等字段可能为字符串 `"false"` / `"true"`，此前 JS 直接取真值导致 `"false"` 被当成 `true`（所有曲目被标为 `ALL JUSTICE`），且未游玩的 `scoreMax=0` 全解禁占位记录（约 5,000+ 条）一并写入档案；现统一通过 `rinBool305` 严格解析布尔值并增加 `score >= 1,000,000` 的 AJ 物理下界校验，同时过滤 `scoreMax=0` 且 `playCount=0`、`isSuccess=0` 的未游玩占位记录（既有受影响用户点击一次「同步成绩」即可自动清洗恢复真实 FC / AJ / AJC 统计）。
    - 二次点击「同步成绩」时直接复用已绑定 `rin-<uid>` 跳过 `AimeDB (:22345)` TCP 查卡往返，请求携带 `Accept-Encoding: gzip, deflate`，`source_trophies109` 改为增量差集 `ON CONFLICT DO NOTHING`（无新增称号时零行写入）并在边缘环境将 `GetUserItemApi`、成长快照与样本刷新移入 `ctx.waitUntil` 后台执行，同时消除同步链路中重复的 `SELECT * FROM sources` 大字段读取与角色目录冗余名称字段。
  - **去除全部 63 款版本图片称号周围的矩形方框底晕，改为纯透明切边轮廓贴边特效**（`src/refactor.js`、`src/features107.css`、`src/design-system114.css`、`src/penguin-dressup244.css`、`src/polish164.css`）：
    - 移除 `.ver-fx-aura108` 的矩形/椭圆渐变背景层与 `.trophy-stack297` / `.trophy-slot297` / `.encyc-trophy-img-wrap167` 的 `overflow: hidden` 矩形裁切（此前移动端与多称号槽位会将模糊底晕硬裁成紫色/金色方框），覆盖从 `ORIGIN` 到 `VERSE` / `X-VERSE` / `X-VERSE-X` 的全部 63 张 `Spirit` / `Tribute` / `Legend` 版本称号，特效仅通过 PNG 透明通道 `drop-shadow` 贴合锯齿切边描边与 `mask-image` 内掩膜流光呈现。
  - **修复梯度表谱面左上角 `×` 无法可靠删除的问题，补齐日服 `16` 级筛选并重做快捷导入栏样式**（`src/tierlist-bingo151.js`、`src/arcade-hud151.css`）：
    - 梯度表卡片设置 `draggable="true"` 时，点击左上角 `.tl151-del`（`×`）若伴随数像素鼠标微移会触发 HTML5 拖拽并吞掉 `click` 事件（甚至将谱面落回原行）；现于按下 `×` 时临时锁定父卡片拖拽、拦截 `dragstart` 并归一化旧草稿 `key`，确保无论精确点击或微移点击均可立即移除谱面。
    - 等级列表新增 `16` / `16+` 及按曲库实际等级的动态降序排列；切换至「日服曲库」时即使当前停留在默认 `MASTER` 难度，下拉框顶部也会直接列出 `等级 · 16 (ULT · 1)`，选中后自动联动切至 `ULTIMA` 一键导入 `Melodiniq` `16.0`。统一重构候补曲池头部与快捷导入筛选栏的选择器、按钮高度、圆角与主操作按钮视觉层级。
  - **完整兼容 MuNET 存档导出 JSON（`SDHD` 格式）并 100% 保留原有 JSON 格式解析**（`src/json-import.js`、`src/import-review.js`、`src/server.js`、`src/domain.js`、`src/csv-import.js`）：
    - 在完全保留原有 DeepChuni / 落雪 / 原生数组 / CHUNILIB JSON 解析契约的前提下，补齐 MuNET `FullDataTransfer/ExportJson`（`gameId: "SDHD"`）中 `userData`（`playerRating`、`overPowerPoint` / `overPowerRate` 同步超越之力、`playCount`、`lastPlayDate`、`charaIllustId`、`trophyId` / `Sub1` / `Sub2` 三槽称号、`classEmblemBase/Medal`、企鹅换装部件）、`userItemList` 拥有称号、`userCharacterList` 角色等级、`userPlaylogList` 最近游玩记录（按时间倒序取最新 50 条）及 `>=8000` WORLD'S END 成绩的一体化导入。
- 验证：
  - `npm run build`、`npm run build:cloudflare`、`npm run package:selfhost`、`npm run dx:doctor` 三端运行时 SHA-256 一致性校验与 `node scripts/debt-check.mjs` 全部通过（`!important` 总数较基线进一步下降）。
  - `tests/munet-rinnet-trophy-tierlist-browser.mjs`、`tests/penguin-avatar-tierlist-rinnet-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs`、`tests/triple-trophy-home-penguin-browser.mjs`、`tests/v181-sync-reliability-and-instant-theme-browser.mjs`、`tests/v244-avatars-trophies-penguin.mjs`、`tests/import45.mjs`、`tests/upgrade35.mjs`、`tests/v105_features.mjs`、`tests/v106_samples.mjs`、`tests/v142-worlds-end.mjs`、`tests/v152-chunilib-import.mjs`、`tests/trophy-color-integrity.mjs` 全部通过，覆盖 320×568、375×812、812×375、768×1024、1024×768、1440×900 多视口零溢出校验。
- 部署：Cloudflare Workers 生产环境（`--keep-vars`）与 GitHub `main` 同步发布；腾讯云 `deepchuni-cloud-proxy` 同步更新 0 分占位过滤。
- 已知限制：MuNET 私服机台 KeyChip 采用账号白名单隔离且 Portal `/api/v3` 需玩家登录态或开发者 OAuth/ApiKey 鉴权，无法像 RinNET 一样仅凭 20 位卡号裸查他人数据，现阶段通过 MuNET Portal 导出 JSON 一键全量导入。

# v305 · 修复首屏浏览器栏颜色、慢加载时企鹅装扮报错与保存资料时排行榜被误刷新

2026-12-13，基于 v304。

- 变更：
  - **首屏浏览器栏颜色**（`src/server.js`）：服务端首屏按主题替换 `<meta name="theme-color">` 时仍在找旧默认值 `#fbc900`，而 `page.html` 已改为 `#eef4ff`，替换从未生效，首屏地址栏颜色要等脚本加载后才变对。现在不论默认值是什么都会替换；服务端色表里 X-VERSE-X 的旧值 `#fbc900`、简洁皮肤的 `#0b1120`/`#f8fafc` 一并改成与页面脚本（`theme-boot181.js`）一致的 `#eef4ff`、`#1a1b1e`/`#ffffff`，否则替换生效后首屏会先闪一下旧颜色。
  - **慢加载时企鹅装扮报错**（`src/penguin-dressup244.js`，v303 引入）：页面加载 800 ms 后会检查是否佩戴了企鹅头像，此时若玩家档案还没载入（`current` 为空），`preferences()` 会抛出 `Cannot read properties of null (reading 'preferences')`，企鹅头像缓存也就不会刷新。现在先确认档案已载入。保存企鹅装扮时同样加了这道判断。
  - **保存资料时排行榜被误刷新**（`src/server.js`，v304 引入）：v304 在头像或昵称变化时清空排行榜快照，但判断“变化”时拿的是存储值。从没选过头像的档案存储值为空，于是每次保存资料都会清空快照、重算整张榜。现在与实际显示的头像（默认头像）比较。
- 验证：
  - 测试改动：恢复运行 `v181`（首屏主题色，新增 X-VERSE-X 与简洁皮肤深浅两色的首屏颜色断言）与 `v244`（企鹅装扮）；`trophy-color-integrity` 的 vm 沙箱补上 Worker 全局对象（v304 起 `src/rinnet-server.js` 加载时就会用到 `TextEncoder`）。
  - `v181`、`v244`（连跑 3 次）、`leaderboard108`、`visits97`、`v137`、`trophy-color-integrity` 本地全部通过。其中 `leaderboard108`、`trophy-color-integrity` 在 v304 的 CI 全量测试中失败，`visits97` 曾因上面的企鹅报错失败过。
  - `node scripts/debt-check.mjs` 通过；`npm test` 的排除项从 11 降到 9。
- 部署：合并后由 Auto Deploy Production 自动部署。
- 已知限制：无数据库改动。`legacy-constants119`、`v159` 仍因曲库数据缺口排除（#60），`v145` 等所有者处理 #56。

# v304 · 修复换装企鹅设为玩家头像、梯度表国服/日服与等级/难度快捷导入及 RinNET 海外边缘直连提速

2026-12-12，基于 v303。

- 变更：
  - **修复换装企鹅无法真正设为玩家头像的问题并优化半身头像取景**（`src/server.js`、`src/avatar-server.js`、`src/penguin-dressup244.js`、`src/refactor.js`、`src/avatars.js`、`src/app.js`、`src/render-runtime-shim.js`、`src/core-polish198.css`）：
    - 修复服务端 `PATCH /api/sources/:id/preferences` 仅按静态角色表 `AVATAR_CATALOG` 校验 `avatar` 导致保存 `custom-penguin-244` 时抛出 `400 头像选项无效` 的根因；同步修复切回常规角色时服务端未清空旧 `avatarData` 的问题，并在切换头像时即时刷新排行榜快照缓存。
    - 升级 `makeSquarePenguinAvatar304` `256×256` 企鹅头像合成：自动检测头饰/冠羽顶边做半身特写取景（配柔和天蓝径向背景），并在不支持 WebP 编码的 iOS Safari / WebKit 浏览器自动回退高画质 JPEG（`< 20 KB`）确保绝不超限；将企鹅设为头像时自动关闭 `autoSyncAvatar` 防止下次同步成绩被角色头像覆盖。
    - 在「编辑资料」弹窗新增一键「企鹅头像」按钮（窄屏自适应 `2×2` 栅格零溢出），与「企鹅换装 → 设为头像与看板」「我的企鹅 → 设为头像与看板」「角色库 → 我的换装企鹅」四处入口全面打通。
  - **梯度表「快捷导入歌曲」新增国服/日服曲库切换及独立难度、等级筛选**（`src/tierlist-bingo151.js`、`src/arcade-hud151.css`）：
    - 在梯度表候补曲池顶部新增独立的「国服曲库 / 日服曲库」切换、「难度筛选」（`MASTER` / `ULTIMA` / `MAS + ULT` / `EXPERT` / `ADVANCED` / `BASIC` / `全部难度`）与「等级筛选」（`15+` 至 `1` 全等级及 `全部等级`，实时显示当前区服与难度下的谱面数量），支持一键导入全部匹配谱面（取消旧版固定 60 张截断与锁死 `MAS/ULT` 的限制）；下方单曲搜索联想同步跟随所选国服/日服曲库，开启「叠加个人成绩」时支持跨档案解析日服曲目分数。
  - **彻底解决 RinNET 卡号同步慢与晚高峰高失败率问题**（`src/rinnet-server.js`、`src/features.js`、`tools/deepchuni-cloud-proxy/rinnet.go`）：
    - 根因定位：RinNET 服务器（`ea.naominet.live`）位于海外且单接口响应仅 `0.1–0.5s`，旧链路从海外 Cloudflare Workers 绕行国内腾讯云 `8080` 端口再出境访问 RinNET 并回传 `~550 KB` 未压缩 JSON，晚高峰跨境 TCP 丢包与限速导致频繁触发 `28s` 超时失败。
    - 新增 Cloudflare Workers 海外边缘直连引擎（`PowerOn` 10 分钟内存缓存 + `cloudflare:sockets` 直连 AimeDB `22345` 硬件加速 `AES-128-ECB` + 5 路精简 `ChuniServlet` 并发拉取，剔除姓名框/地图图标/语音/段位 4 路未用请求），海外同区直连总耗时降至 **`0.4–0.9s`**；同时保留并升级腾讯云中转回退链路（新增 `gzip` 压缩将回传体积缩小 13 倍至 `~40 KB`、复用 Keep-Alive 连接池并支持套接字自动重试），双链路互备大幅提升成功率。
- 验证：
  - 新增 `tests/penguin-avatar-tierlist-rinnet-browser.mjs`（覆盖绑定档案下四处入口将换装企鹅设为玩家头像、刷新持久化、切回常规角色清空 `avatarData`、梯度表国服/日服切换与独立难度/等级筛选导入、320px–1440px 零横向溢出及 RinNET 直连与 gzip 中转回退双链路校验），连同 `tests/triple-trophy-home-penguin-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 已更新腾讯云云端代理（`129.204.76.64:8080`）gzip/连接池二进制、配置 Cloudflare Workers 加密密钥 `RINNET_KEYCHIP` 并执行 `--keep-vars` 生产部署，核验 `origin/main` 无冲突后推送 GitHub `main`，双域名线上验收一致。
- 已知限制：
  - 无 D1 表结构迁移，无新增限制。

# v303 · 全面校准全 823 件企鹅装扮贴图、冠羽显隐与主页展台联动

2026-12-12，基于 v302。

- 变更：
  - **全量巡检并亚像素级校准企鹅素体与全 7 大部位 823 件装扮图层**（`src/penguin-dressup244.js`、`src/penguin-dressup244.css`、`src/avatar-server.js`、`src/direct-sync224.js`、R2 `public-assets/penguin-v244/base/{hair,hand_r,hand_l}`）：
    - 逐项比对国服/国际服/日服 CHUNITHM-NET 官方 `contents.css` 14 层坐标与全 823 件 HDD 原图及选装图标：从 `CHU_UI_Common_Avatar_body_00.png` 亚像素校准重切无损 WebP 素体 `base/hair`（`92×156`，几何中心误差降至 `0.05px`）、`base/hand_r` 与 `base/hand_l`（`72×144`，误差 `0.21px`）并上传 R2，统一刷新素体缓存版本 `?v=303` 与本地合成缓存键 `chuni-penguin-render303`。
    - 修正 `3200101 ノーマル(シルバー)` 与 `3200201 ノーマル(ゴールド)` 的冠羽叠加问题：核实全部 219 件 `HEAD` 贴图后确认仅 `1200001 ノーマル` 使用独立 `.pg244-hair` 层（`3200101` / `3200201` / `2200013` / `2200017` 均在头饰贴图内自带专属银色/金色/橙色冠羽，其余 214 件头饰隐藏冠羽），彻底消除银色默认头饰背后透出橙色重影冠羽的问题。
    - 加固前景层 `.pg244-front` 与 Canvas `z111` 双端尺寸一致性：显式锁定 DOM `272×294`（`top:30px;left:0`）与 `2x` Canvas `544×588`（`0,60`），消除弹性盒自适应缩放歧义；直连名称匹配补充国服 `T恤「…」` → `Tシャツ「…」` 精确归一化。
  - **主页「你的虚拟形象」与换装保存/头像缓存实时联动**（`src/refactor.js`、`src/penguin-dressup244.js`）：
    - 修复主页 `#homeVirtualAvatar297` 固定传入 `current?.penguin?.outfit` 导致已直连账号在「企鹅换装」手动保存新穿搭后主页展台不更新的问题：改为按 `syncedAt` / `readAt` 时间戳自动选取最新穿搭（手动保存或最新直连同步），并在点击「保存装扮」时即时热刷新主页「你的虚拟形象」舞台与已装备的 `256×256` 企鹅方形头像（旧缓存访问时自动自愈重绘）。
- 验证：
  - 全 7 部位（`HEAD 219` / `FACE 61` / `FRONT 15` / `BACK 60` / `SKIN 4` / `WEAR` / `ITEM`）合成图集与官方选装图标逐项比对一致，8 套跨部位穿搭 DOM 舞台与 `2x` Canvas 导出像素级一致；`tests/triple-trophy-home-penguin-browser.mjs`、`tests/v247-cf-split-penguin-sync.mjs`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 已上传校准后的 `hair` / `hand_r` / `hand_l` 无损 WebP 至 Cloudflare R2 `public-assets/penguin-v244/base/`（`?v=303` 已在线生效），同步推送 GitHub `main` 并完成 Cloudflare Workers `--keep-vars` 生产部署，双域名核验一致。
- 已知限制：
  - 无 D1 表结构迁移，无新增限制。

# v302 · 修复窗口在手机与桌面宽度间切换后查询工具丢失、页面报错

2026-12-12，基于 v301。

- 变更：
  - 修复成绩页和 OP 页在窗口宽度跨过手机 / 桌面分界后（平板旋转、桌面窗口拉窄再拉宽），曲库、定数版本等查询工具（`#constantTools`）被一起删掉的问题（`src/interface102.js` 的 `unwrapOpTopControls108`）。
    - 以前：手机宽度时这些控件会被别的代码移进顶部工具条 `#opTopControls108`；切回桌面宽度时拆掉工具条，只把设置折叠区和筛选按钮移回原处，其余控件随工具条一起被删。之后再切换页面，`render()` 读取 `#constantTools.hidden` 报 `TypeError`，页面不再刷新。
    - 现在：拆工具条前把里面剩下的控件全部放回原位置。
- 验证：
  - `tests/v147-filter-drawer-browser.mjs` 与 `tests/interface102-browser.mjs` 原本在 CI 上一直失败，修复后本地通过。两者都会在手机与桌面宽度之间切换后再操作页面。
  - `npm run dx:fingerprint`：只有 `src/interface102.js` 新增的两行，以及随之变化的资源版本号；`renderRevision` 不变。
- 部署：合并进 `main` 后由 Auto Deploy Production 自动部署；渲染器不变，不会重新发布。
- 已知限制：无。

# v301 · 恢复移动端版本称号流光特效、校准企鹅装扮像素对齐与修复 RinNET 称号颜色

2026-12-12，基于 v300。

- 变更：
  - **恢复手机端版本图片称号完整特殊特效**（`src/design-system114.css`）：
    - 恢复移动端主页与版本进度页中 `Spirit of ...`、`Tribute of ...` 与 `Legend of ...` 版本图片称号的完整流光扫光（`.ver-fx-sweep108`）、星芒（`.ver-fx-sparks108`）、呼吸光晕（`.ver-fx-aura108`）与金色/冰晶发光轮廓（包括三称号并列装备场景），仅在「编辑资料」弹窗内保持静态轻量预览，兼顾完整视觉特效与上滑不丢底、换称号零卡顿。
  - **像素级校准企鹅装扮贴图对齐与默认冠羽显隐规则**（`src/penguin-dressup244.js`、`src/avatar-server.js`、R2 `public-assets/penguin-v244/base/face`）：
    - 对照官方 CHUNITHM-NET 真实素体层 `CHU_UI_Avatar_Tex_Face.png`（`58×64`）与机台实机画面，从 HDD 高清原图重建 `2x`（`116×128`）`base/face` 贴图并更新至 R2（补齐额头金饰并精确修正眼睛与鸟喙 10–12px 纵向偏移，使地雷系妆容下唇色与鸟喙严丝合缝重合），刷新缓存版本号 `?v=301` 与本地渲染缓存键。
    - 修正默认橙色三羽冠毛（`.pg244-hair`）显隐逻辑：仅在佩戴默认头饰（`1200001 ノーマル` / `3200101 ノーマル(シルバー)` / `3200201 ノーマル(ゴールド)`）时显示，佩戴假发、王冠、帽子等自定义头饰时自动隐藏，与街机实机完全一致。
  - **全量核查并修复 RinNET 同步玩家的称号颜色与全视图目录自愈**（`src/rinnet-server.js`、`src/server.js`、`src/score-server.js`、`src/trophies109.js`、生产 D1 数据修复）：
    - 全盘扫描生产 D1 全部 912 条有正目录 ID 称号的数据源，定位出 `v299` 目录修正前同步入库的 3 条 RinNET 档案（`#10567 CHUNITHM Mate` → `platina`、`#10508 Over the Rainbow †Mate†` → `platina`、`#10351 英雄の証` → `gold` `aj-exp` 曾被旧目录错存为 `rainbow`），已完成 D1 `payload` 与 `summary_meta` 原地订正并刷新排行榜小时快照缓存。
    - 同步加固 `adminProfileCard87`（管理后台资料卡改用全量 9,600+ 称号目录并自动自愈）、`listSources`（账号数据源列表）、`handleLeaderboardAPI107`（排行榜）、`sourceSummaryMetaJSON`、`normalizeRinnetPayload`（补齐 `group` / `art` 字段与 `id=0` 支持）及前端 `resolveTrophySlot109`（即时自愈浏览器本地缓存旧色）。
- 验证：
  - `tests/trophy-color-integrity.mjs`（含 RinNET `#10567` / `#10508` / `#10351` 与前端本地缓存自愈单测）、`tests/triple-trophy-home-penguin-browser.mjs`（含移动端三称号下 Tribute 流光/星芒/光晕开启断言及企鹅假发隐藏默认冠羽、`v=301` 面部贴图断言）、`tests/admin87.mjs`、`tests/admin87-browser.mjs`、`tests/leaderboard108-browser.mjs`、`tests/v277-mobile-scroll-browser.mjs`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 已上传校准后的 `116×128` 企鹅面部素体至 Cloudflare R2 `public-assets/penguin-v244/base/face` 并订正 D1 中 3 条历史 RinNET 称号颜色记录；核验 `origin/main` 无冲突后推送 GitHub `main` 并完成 Cloudflare Workers `--keep-vars` 部署，双域名核验一致。
- 已知限制：
  - 无 D1 表结构迁移，无新增限制。

# v300 · 直连三称号与乐曲AJ颜色精准提取、自动装备、上滑白底修复及流畅度优化

2026-12-12，基于 v299。

- 变更：
  - **补齐 CHUNITHM-NET 全量 15 类称号背景映射并根治乐曲 AJ 白金/金称号变白**（`tools/deepchuni-cloud-proxy/parser.go`、`src/direct-sync224.js`、`src/trophies109.js`、`src/trophy-server109.js`、`src/score-server.js`、`src/server.js`）：
    - 经核验国服/国际服/日服 CHUNITHM-NET 官方 `contents.css`，补齐 `honor_bg_master` / `honor_block_master` → `platina`（全量 1,973 条 MASTER AJ 乐曲称号，如 `Just You`）、`honor_bg_expert` / `honor_block_expert` → `gold`（全量 1,973 条 EXPERT AJ 乐曲称号）、`honor_bg_phoenix_g/p/r` → `gold/platina/rainbow`、`honor_bg_maimai` → `rainbow` 与 `honor_block_sp` → `image`。
    - 升级 `reconcileTrophyWithCatalog299`，结合玩家自身乐曲 AJ 成绩自动修复历史已入库的负 ID `normal` 乐曲 AJ 称号，并自动过滤历史误入库存的说明文字与负 ID 重复项。
  - **修复直连图片称号跨页匹配、消除 `NEW COMER` 覆盖主槽并默认自动装备三称号**（`tools/deepchuni-cloud-proxy/parser.go`、`scraper.go`、`src/score-server.js`、`src/server.js`、`src/refactor.js`）：
    - 修复 `/mobile/collection/trophy/` 手风琴结构（相邻 `.honor_block_*` 横幅与 `.honor_get_block` 表单兄弟节点）配对解析：从 `.honor_block_*` 提取真实标题、底色与哈希图片 `ImgKey`，从相邻 `.honor_get_block` 提取真实 `idx`（如 `#8773 Tribute of AMAZON`），不再将解锁条件 `.honor_get_text` 误识为称号名；移除 `collection/` 与 `setMain/` 对主页槽位的二次提取，彻底杜绝库存首项 `NEW COMER`（`idx=0`）覆盖主称号槽。
    - 新增 `autoSyncTrophy`（默认开启，可在「编辑资料」按需关闭）：直连/源站同步出佩戴称号时自动清理旧手动槽位覆盖并即刻装备全部 3 个同步称号，无需手动点击「沿用源站」。
  - **修复手机端从下往上滑时主页名牌卡上半截金底丢失变白及消除个人主页/称号选择卡顿**（`src/possession.css`、`src/arcade-hud141.css`、`src/design-system114.css`、`src/performance85.js`、`src/features107.css`、`src/trophy-picker109.js`、`src/trophies109.js`、`src/refactor.js`）：
    - 移除 `.player-home.compact-profile` 的 `contain: paint` + `transform: translateZ(0)` 强制离屏瓦片隔离，避免 `.player-home` 在上滑重入视口时被 `IntersectionObserver` 中途改写类名，收紧移动端底板流光伪元素尺寸与金底白光不透明度，并为移动端与编辑资料预览补齐全部版本图片称号（Spirit / Tribute / Legend）的 GPU 模糊/多重阴影/遮罩层预算，彻底修复移动端从下往上滑时名牌卡顶部 256px 合成瓦片变白丢底的问题。
    - 为 `normalizeOwnedTrophies109` 增加 `WeakMap` 目录索引缓存，在编辑资料未展开称号抽屉时跳过预渲染千级隐藏 `<option>`，为 `setupTrophyPicker109` 增加 `enrichedList` 记忆化、按需同步 `<select>`、已拥有称号请求缓存与列表 `content-visibility: auto`，彻底消除打开编辑资料及点击切换称号时的主线程卡顿。
- 验证：
  - Go 云代理 `go vet` + `go test -v`（含真实三槽 `Tribute of AMAZON` + `honor_bg_platina` + `honor_bg_master` `Just You` 与手风琴兄弟节点交叉解析单测）全部通过；`tests/trophy-color-integrity.mjs`、`tests/triple-trophy-home-penguin-browser.mjs`、`tests/v277-mobile-scroll-browser.mjs`、`tests/priority95-browser.mjs`、`npm run dx:ui`（60 视图状态 × 三主题 0 错误 0 警告）、`npm run dx:test -- --unit`（128/128）、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 腾讯云云代理（`129.204.76.64:8080`）重新编译热更新并验证 `active`；三端构建一致，核查 `origin/main` 无冲突后推送 GitHub `main` 并完成 Cloudflare Workers `--keep-vars` 生产部署，双域名 `/api/build` 核验一致。
- 已知限制：
  - 无 D1 数据库迁移；此前已同步入库但主称号槽曾被旧版代理写为 `NEW COMER` 的直连档案，重新执行一次直连同步即可自动识别并装备完整三称号（历史 `Just You` 等乐曲 AJ 称号刷新即自动恢复白金/金色）。

# v299 · 称号颜色体系全量修正、HTML 实体清理、直连三称号解析修复与编辑资料防溢出

2026-12-12，基于 v298。

- 变更：
  - **根治全站称号颜色误判（全量 2,416 条目录修复 + 同步与读取自愈 + 防呆机制）**（`src/trophy-catalog109.json`、`src/trophy-guide158.json`、`src/trophies109.js`、`src/trophy-server109.js`、`src/score-server.js`、`src/server.js`、`src/domain.js`、`src/direct-sync224.js`、`tools/deepchuni-cloud-proxy/parser.go`）：
    - 经与落雪官方称号表（5,669 条 100% 匹配，0 差异）及 MATE HDD `Trophy.xml` 原始 `rare_type` 逐条核验，定位并彻底修复 v244 导入时的 `rare_type` 错位缺陷（`2=silver` 错标为 `gold`、`3=gold` 错标为 `platina`、`4=EXPERT AJ gold` / `5=platina` / `6=MASTER AJ platina` 错标为 `rainbow`、`13=角色150级 platina` / `14=角色200级 rainbow` 错标为 `ultima`、`8=ULTIMA AJ` 部分错标为 `image`）：全量修正 `src/trophy-catalog109.json` 中 **2,416 条颜色与 1,035 条 AJ 分组**，并同步修复 `src/trophy-guide158.json` 中 12 条同源错位稀有度。
    - 修复 `normalizeOwnedTrophies109` 跨颜色兜底覆盖源站真实色与同名多色塌缩合并问题；新增 `reconcileTrophyWithCatalog299` 在读取已存偏好与主页档案时按权威目录 ID 自动自愈历史脏色（无需重新同步即刻生效）；收紧 `resolveTrophyColor108` 缺失颜色时的兜底正则（不再因曲名/台词含「神/虹/極」误判为虹）；云代理与服务端优先精确解析官方 `honor_bg_*` 背景图名。
  - **全量清理 JSON 数据集未解码 HTML 实体**（`src/trophy-guide158.json`、`src/song-intel158.json`、`src/chunithm-stories139.json`、`src/avatar-catalog.json`）：
    - 彻底解码全部 137 处残留 HTML 实体（如 `FREQ&#8212;&#8212;フリケンシーバースト` → `FREQ——フリケンシーバースト`、`&#9825;`/`&#9829;`、`&#91;`/`&#93;`、`&nbsp;`、`&quot;` 等，并清除不可见 bidi 控制符），新增全局回归测试确保所有 `src/*.json` 永久零残留。
  - **修复直连自动同步三称号**（`tools/deepchuni-cloud-proxy/parser.go`、`scraper.go`、`parser_test.go`、`src/direct-sync224.js`）：
    - 修复云代理原选择器命中外层 `.player_honor_box` 导致仅提取 1 个称号、以及 `/mobile/collection/trophy/` 库存项覆盖主页三称号的缺陷；完善 `saveDirectSource224` 合并逻辑，刷新主页三槽时不残留已卸下的副称号。
  - **三称号严格等宽等高、移除跑马灯播放/暂停按钮与修复编辑资料横向滑动**（`src/refactor.js`、`src/design-system114.css`、`src/features107.css`、`src/arcade-hud141.css`、`src/penguin-dressup244.css`、`src/core-polish198.css`）：
    - 取消副槽缩小样式，统一三枚称号的宽度、高度与字号（无论文案长短均严格等大）。
    - 移除过长称号滚动条右侧的 `▶`/`❚❚` 播放暂停按钮及多余右侧留白，恢复居中对称的平滑跑马灯。
    - 为 `#profileEditor`（`.pe238-wrap`、`.pe238-card`、`.pe238-trophy-prev`、`.trophy-preview-stage108`、`.trophy-stack297`、`.trophy-inventory109`）全链条补齐 `minmax(0,1fr)`、`min-width:0` 与 `overflow:hidden`，彻底根治编辑资料选超长称号时页面左右滑动的问题。
- 验证：
  - 新增 `tests/trophy-color-integrity.mjs`（校验目录颜色/AJ 分组、全量 JSON 零 HTML 实体、`normalizeOwnedTrophies109` 不跨色不塌缩且支持历史 ID 自愈、`resolveTrophyColor108` 不误判）。
  - 腾讯云 Go 云代理 `go vet` + 7/7 `go test` 通过并上线运行；`tests/triple-trophy-home-penguin-browser.mjs`（含超长称号三槽等大、零暂停按钮、375×812 & 320×568 编辑资料弹窗零横向溢出）、`tests/priority95-browser.mjs`、`tests/api-golden.mjs`、`npm run dx:test -- --unit`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 腾讯云云代理已热更新运行；已通过 `scripts/sync-r2-catalog223.mjs` 同步更新 R2 `catalog-data/`（`trophy-catalog109`、`trophy-guide158`、`song-intel158`）；已完成三端构建、GitHub `main` 脱敏推送与 Cloudflare Workers `--keep-vars` 生产部署，双域名核验一致。
- 已知限制：
  - 无 D1 迁移，无新增限制。

# v298 · 直连自动同步三称号、虚拟形象舞台升级、文字称号紧凑比例与浓厚金底调色

2026-12-12，基于 v297。

- 变更：
  - **DeepChuni 直连自动同步全部三称号**（`tools/deepchuni-cloud-proxy/parser.go`、`parser_test.go`、`src/direct-sync224.js`）：
    - 云端微信直连代理（Go）与服务端 HTML 解析器均升级为按 DOM 顺序完整提取 CHUNITHM-NET 最多 3 个已装备称号（主称号 `trophy` + 副称号 1 `trophySub1` + 副称号 2 `trophySub2`），并在读取称号库存页时同步按 `ImgKey` 补全 3 个槽位里的图片版称号。
  - **主页「你的虚拟形象」企鹅展台视觉升级**（`src/penguin-dressup244.css`）：
    - 去除原淡米黄色背景，升级为贴合 DeepChuni 三主题的通透光晕舞台（XVX 冰蓝柔紫微光 + 细腻点阵与脚底投影圈；MATE 清爽天青柔白；PARADISE LOST / 暗色模式星海极光聚光）。
  - **文字称号精巧化与金底浓厚金属质感重调**（`src/features107.css`、`src/penguin-dressup244.css`、`src/possession.css`、`src/design-system114.css`、`src/arcade-hud141.css`、`src/clean-ui174.css`）：
    - 对照官方 CHUNITHM-NET 比例，保持版本图片称号完整视觉规格不变，将按颜色区分的文字称号收紧为更协调的扁平精致条状（桌面端主槽 `34px` / 副槽 `30px`、移动端主槽 `30px` / 副槽 `26px`，堆叠间距 `3px`），修复移动端 `@media` 规则覆盖副槽变量的问题。
    - 加深加浓金底底板（`.possession-gold`）金属鎏金渐变与描边（常规、低动效及 Clean 主题同步更新），更贴合官方 CHUNITHM-NET 金底质感。
- 验证：
  - Go 云代理 `go vet` + 7/7 `go test`（含新增 `TestEquippedThreeTrophies`）通过并上线腾讯云 `129.204.76.64:8080`。
  - `tests/triple-trophy-home-penguin-browser.mjs`（含新增直连三称号自动解析验收）、`tests/priority95-browser.mjs`、`tests/recent-plays-lxns-writeback-browser.mjs`、`tests/api-golden.mjs`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 腾讯云云代理已更新重启运行；已完成三端构建一致核验、GitHub `main` 脱敏推送与 Cloudflare Workers `--keep-vars` 生产部署，双域名核验一致。
- 已知限制：
  - 无 D1 迁移，无新增限制。

# v297 · 三称号自适应装备、主页你的虚拟形象企鹅展台与最近游玩界面精简

2026-12-12，基于 v296。

- 变更：
  - **模仿 CHUNITHM-NET 新增三称号装备与 0/1/2/3 自适应高度**（`src/trophies109.js`、`src/trophy-server109.js`、`src/server.js`、`src/rinnet-server.js`、`src/refactor.js`、`src/trophy-picker109.js`、`src/features107.css`、`src/penguin-dressup244.css`）：
    - 后端偏好与校验新增 `trophySub1Id`/`trophySub1Display`、`trophySub2Id`/`trophySub2Display`，支持与主称号一致的已拥有/达成校验及显式清空（`0` = 不佩戴，`null` = 沿用源站）；RinNET 同步自动解析 `trophyIdSub1`/`trophyIdSub2` 副称号。
    - 主页名片 `.top-trophy` 升级为自适应堆叠（`.trophy-stack297`）：**0 称号**自动收起称号区（无多余空白）、**1 称号**保持原版紧凑单行高度、**2/3 称号**采用主称号 + 紧凑副称号纵向堆叠，按实际佩戴数量平滑伸缩高度。
    - 「编辑资料」新增 **主称号 / 副称号 1 / 副称号 2** 三槽快速切换栏、实时多称号堆叠预览与「清空此槽 / 沿用源站」按钮。
  - **个人主页新增「你的虚拟形象」企鹅展台与显示开关**（`src/penguin-dressup244.js`、`src/refactor.js`、`src/server.js`、`src/penguin-dressup244.css`）：
    - 在个人主页名片下方、「下一步目标」上方新增「你的虚拟形象」卡片（`#homeVirtualAvatar297`），直接展示当前已装备的 CHUNITHM-NET 14 图层企鹅形象；点击企鹅或卡片标题自动跳转至 **收藏品进度 → 我的角色 → 我的企鹅**。
    - 在「编辑资料 → 目标 OP 与隐私显示」新增「主页显示虚拟形象」开关（`preferences.showHomePenguin`，默认开启）；关闭并保存后主页不再渲染虚拟形象卡片，名片下方直接展示「下一步目标」，与原布局完全一致。
  - **精简「最近游玩」界面**（`src/refactor-domain.js`）：移除「最近游玩」列表上方的 `DeepChuni 直连游玩记录，按实际游玩时间倒序……` 等标注文字，该区域不显示任何冗余提示。
- 验证：
  - 新增 Playwright 浏览器回归测试 `tests/triple-trophy-home-penguin-browser.mjs`：PASS（实测 3/2/1/0 称号自适应高度 `395px > 360px > 327px > 265px`、3 槽切换/清空/持久化、主页虚拟形象开关/跳转「我的企鹅」、3 主题 × 6 视口零溢出及「最近游玩」无标注）。
  - `tests/priority95-browser.mjs`、`tests/recent-plays-lxns-writeback-browser.mjs`、`tests/rinnet-bind-and-sync-browser.mjs`、`tests/api-golden.mjs`、`npm run dx:test -- --unit`（127/127）、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 已完成三端构建一致核验、GitHub `main` 脱敏同步推送与 Cloudflare Workers `--keep-vars` 生产部署，双域名核验一致。
- 已知限制：
  - 无 D1 迁移；旧档案首次开启未设置副称号时保持 1 称号紧凑显示，可在「编辑资料」随时追加或清空。

# v296 · 修复桌面端主页按钮重叠与不等宽问题、RinNET 云中转 TCP 直连及全部 RinNET/JSON 数据源纳入站内统计

2026-12-12，基于 v295。

- 变更：
  - **修复桌面端个人主页卡片底栏按钮重叠与尺寸不一致**（`src/interface95.css`、`src/interface69.css`、`src/design-system114.css`）：
    - 移除原 `.profile-actions` 第一列 `minmax(185px, max-content)` 导致长状态文案（如 `B30 30/30 · N20 20/20（MATE） · 3 张谱面缺少定数，未计入 OP`）撑宽「编辑资料」按钮并向左覆盖「下一档 / 还需 OP」文字的问题；
    - 全视口统一将 `.profile-actions` 改为等宽两列 `repeat(2, minmax(0, 1fr))` 且按钮满宽（`width: 100%`），确保「编辑资料」与「同步成绩」在桌面与移动端尺寸完全一致；
    - 宽屏（`>=1081px`）`.profile-bottom` 采用 `minmax(0, 1fr) clamp(350px, 50%, 440px)` 隔离左右两列，中等屏（`761px–1080px`）自动上下分行，彻底杜绝按钮与左侧文字重叠。
  - **全部 RinNET 与 JSON 数据源纳入站内统计**（`src/score-server.js`、`src/server.js`、`deploy/cloudflare/admin-console.mjs`、`src/rinnet-server.js`、`src/app.js`、`src/features.js`）：
    - `sourceSampleEligible` 纳入 `rinnet`（与 `json` 一致返回 `1`）；`computeMixedB50Sample` 为 `rinnet` 使用日服 MATE 25000 定数拟合 Rating 分段并过滤有效谱面（`>= 950,000`），写入与主站一致的 `samples.version` 队列。
    - `rinnet`（按卡号对应 ID 独立键 `:rinnet:<friend_code>`）与 `json`（无冲突好友码按档案 ID 独立键 `:json-src:<id>`）均作为独立样本长期保留，不再在用户切换活动数据源或同步落雪/水鱼时被删除；`reconcileStaleDuplicateSamples153`、定时刷新 `refreshCommunityBucketsScheduled227` 与后台 `backfill-samples` 均自动回填全库未撤回的 RinNET 与 JSON 数据源。RinNET 仍严格不参与国服机台排行榜。
  - **管理后台新增 RinNET 分类筛选、统计与徽章样式**（`src/admin73.js`、`src/admin73.css`、`deploy/cloudflare/admin-console.mjs`）：用户管理筛选栏新增「RinNET」独立分类标签与人数统计，Rating 分段拆解与概览绑定统计同步计入 RinNET（`MATE B50` 口径），补齐 `.admin-prov-badge107.prov-rinnet` 胶囊徽章样式。
  - **Cloudflare Workers → 腾讯云 RinNET 中转改用 `cloudflare:sockets` TCP 直连**（`deploy/cloudflare/workflow-entry.mjs`、`src/rinnet-server.js`、`tools/deepchuni-cloud-proxy/rinnet.go`）：绕过 Workers `fetch()` 禁裸 IP 与腾讯云 HTTP Host 备案拦截，直接经 `proxy.deepchuni.xyz:8080` 以 `Host: localhost` 稳定拉取 RinNET 数据（Cloudflare Worker Secret `RINNET_BRIDGE_URL` 同步切至 `http://proxy.deepchuni.xyz:8080/internal/rinnet/read`）。
- 验证：
  - `tests/rinnet-bind-and-sync-browser.mjs`：PASS（新增 6 视口 `1440×900` / `1280×800` / `1024×768` / `768×1024` / `375×812` / `320×568` 主页按钮等宽等高与零重叠断言，以及 RinNET + JSON 多源同时保留站内统计断言）。
  - `tests/priority95-browser.mjs`、`tests/v106_samples.mjs`、`tests/v153-leaderboard-dedupe.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`、`tests/api-golden.mjs`、`npm run dx:test -- --unit`、`npm run dx:doctor` 与 `node scripts/debt-check.mjs` 全部通过。
- 部署：
  - 腾讯云云端代理（`129.204.76.64:8080`）已上线定长响应 `writeRinJSON`；Cloudflare Workers 已更新 `RINNET_BRIDGE_URL` 并 `--keep-vars` 部署上线，同步推送 GitHub `main` 并触发站内样本回填。
- 已知限制：
  - 无新增限制，无 D1 迁移。

# v295 · RinNET 卡号只读同步与绑定方式按钮化改造

2026-12-12，基于 v294。

- 变更：
  - **新增 RinNET 私服 20 位 Aime 卡号只读导入与一键刷新**：
    - 在腾讯云云端代理（`tools/deepchuni-cloud-proxy/rinnet.go`、`proxy.go`、`deepchuni-cloud-proxy.service`）新增 HMAC-SHA256 鉴权的只读接口 `/internal/rinnet/read`，通过 `PowerOn` + AimeDB TCP `22345` + 并发 `ChuniServlet` 只读接口（支持 zlib 自动解压）一次性拉取 6 难度成绩（含 WE）、全部已拥有称号、全部角色真实等级、立绘头像、7 部位企鹅装扮、玩家等级/转生、OP/OP%、Rating、段位与最近 30 条记录；Keychip 与桥接密钥仅保存在服务器 `/etc/deepchuni-cloud-proxy.env`（`0600`）与 Cloudflare Workers Secrets（`RINNET_BRIDGE_URL`、`RINNET_BRIDGE_SECRET`），零密钥入库。
    - 新增 `src/rinnet-server.js` 并接入 `src/server.js`、`src/growth79-server.js`、`src/score-server.js`、`src/domain.js`：20 位卡号加密保存至用户账号的 `sources.credentials`，选择 RinNET 档案或将其设为快捷同步优先源后，点击顶部/主页「同步成绩」或档案「同步」即可直接一键刷新，无需再次输入卡号；同步时自动落库全量称号（`source_trophies109`）、全角色真实等级、企鹅穿搭、同步 OP/OP% 与日服 MATE 自动计算底板。
    - **严格隔离**：RinNET 数据源标记 `source_tag = 'other'`、`sample_eligible = 0`，不写入 `leaderboard_charts107`，不参与国服排行榜、跨源底板校验与群体样本统计。
  - **绑定弹窗「密钥 / 卡号导入」按钮化改造**（`src/page.html`、`src/app.js`、`src/features.js`、`src/lxns79.js`、`src/refactor.js`、`src/interface93.css`、`src/core-polish198.css`）：
    - 移除 `<select id="authMode">` 下拉框以及「已有落雪 OAuth Access Token」「落雪开发者 API 密钥」两种导入入口（含 `#friendFields`），改为 3 枚可直点的分段按钮，顺序固定为 **落雪个人 API → RinNET 卡号 → 水鱼 Token**。
    - 切至「RinNET 卡号」时输入框自动切换为可见明文与数字键盘，支持带短横线粘贴，并覆盖 XVX / MATE / PARADISE LOST 三主题与 6 组横竖屏视口适配。
- 验证：
  - Go 云代理 `go vet` + 6/6 `go test` 通过，并已上线腾讯云实测真卡 1.2s 返回全量数据（1,635 谱 / 2,461 角色 / 8,560 称号 / 30 最近游玩）。
  - 新增 Playwright 端到端测试 `tests/rinnet-bind-and-sync-browser.mjs` 通过（覆盖按钮顺序、下拉框与废弃方式移除、6 视口零溢出、RinNET 绑定、已保存卡号一键同步、全角色/称号落库与国服榜隔离）；更新 `tests/upgrade40.mjs` 适配按钮结构并通过；`npm run dx:test -- --unit` 全量单元测试、`tests/recent-plays-lxns-writeback-browser.mjs`、`tests/api-golden.mjs`、`node scripts/debt-check.mjs` 与 `npm run dx:doctor` 全部通过。
- 部署：
  - 腾讯云云端代理（`129.204.76.64:8080`）已上线含 `/internal/rinnet/read` 的新二进制并配置环境密钥；Cloudflare Workers 已配置 `RINNET_BRIDGE_URL` / `RINNET_BRIDGE_SECRET` 并执行 `--keep-vars` 生产部署，同步推送 GitHub `main`。
- 已知限制：
  - RinNET 上游 `GetUserPlaylogApi` 返回 404，因此「最近游玩」使用 `GetUserRecentRatingApi` 提供的最近 30 条记录（不含游玩时间戳与连击灯）；RinNET 个人底板由全曲成绩按日服 MATE 口径自动计算。无 D1 迁移。

# v294 · 乐曲成绩最近游玩（支持同谱面重复记录）、落雪与直连游玩记录读取及直连写回落雪查分器

2026-12-12。

- **「乐曲成绩」新增固定入口「最近游玩」（位于「删除曲目」右侧）**：分段栏顺序固定为 `全部成绩 | B50 | 删除曲目 | 最近游玩`，不再因当前档案暂无缓存而隐藏入口；切入「最近游玩」自动收起冗余的 OP / 删除曲筛选面板，首屏直接展示按游玩时间倒序排列的最近 50 次游玩与搜索栏。全面修复旧版卡片按 `id:level_index` 查表导致同曲同谱面重复游玩时被后者覆盖的问题（改由渲染行索引 `data-row-index` + `__sliceRows` 精确绑定），允许同一曲目同一谱面多次出现并准确展示各次游玩分数、游玩时间/Track 徽章与独立详情弹窗。
- **落雪 `recent` 读取补强**：针对落雪个人 / OAuth 接口未提供 `/api/v0/user/chunithm/player/recents` 的实际情况，在 `src/lxns79-server.js` 中补齐自动回退至开发者接口 `GET /api/v0/chunithm/player/{friend_code}/recents`（附带更宽裕的超时与 `allow_third_party_fetch_scores` 关闭提示），完整保留同曲同谱面重复记录、`WORLD'S END` 信息与 `AJC` 判定。
- **DeepChuni 直连新增游玩记录（`playlog`）解析**：在服务端 `src/direct-sync224.js`、前端书签脚本 `src/features.js`、云端代理 `tools/deepchuni-cloud-proxy/`（`parser.go`/`scraper.go`）及本机同步器 `tools/deepchuni-sync/collector.js` 中同步接入 `/mobile/record/playlog/` 抓取与解析，按国服 `+08:00` / 日·国际服 `+09:00` 规范化 `play_time` 与 Track 序号并完整保存至直连档案 `recents`。
- **直连成绩写回落雪查分器（含开关与安全校验）**：在「绑定数据源 → DeepChuni 直连」中新增「同步到落雪查分器」选项开关（云端持久化至用户偏好 `syncWriteLxns`）；支持落雪个人 API 密钥直接写回，并为 OAuth 用户新增增量 `write_player` 授权流程（`/api/oauth/lxns/start` `write: true`，老用户只读授权零影响、按需一键补授权）。写回时严格校验「仅国服 + 好友码一致」防串号，自动推回最佳成绩（`POST /api/v0/user/chunithm/player/scores`）及可用的 `playerData` / `playlog` 原始页面（`POST /api/v0/user/chunithm/player/html`），失败不阻塞直连入库。
- 新增无版本号端到端回归测试 `tests/recent-plays-lxns-writeback-browser.mjs`，无 D1 迁移。详见 [v294 更新日志](docs/archive/update-logs/UPDATE_LOG_v294.md)。

# v293 · API 金样本判定器

2026-12-12。

- 新增判定器 `npm run dx:api-golden`（`scripts/api-golden.mjs`，请求脚本 `scripts/api-golden-scenario.mjs`）：对基准提交与工作区的 Worker，各在全新内存数据库上依次发送同一组 96 个请求（公开接口、页面、鉴权、注册登录、落雪数据源、成绩、待打、反馈、排行榜、`/api/v1`），逐字段比较状态码、全部响应头、响应体和对外请求；每一步写明预期状态码，测试要求全部吻合。时间冻结、随机数按种子生成、不出网，同一份代码两次运行完全一致。后端路由拆分前必须先有它（#40 第 3 项）。站点功能不变，无 D1 迁移。详见 [v293 更新日志](docs/archive/update-logs/UPDATE_LOG_v293.md)。

# v292 · 乐曲成绩高密度横向甲板紧凑卡片重构

2026-12-12。

- 重构「乐曲成绩 / B50 / 最近游玩」（`#cards .scorecard`）为街机横向甲板紧凑卡片布局：将原横切卡片的顶部色带改为左侧 4px 满高纵向难度发光脊，消除旧版 `#1 / OLD 30` 独占空白顶栏与曲名双行预留死高，左侧 `68×68` 曲绘贯通信息区四行（`#序号 / B50分组 + 难度胶囊与定数` → `单行粗体曲名` → `曲师副标题` → `流光分数 + 原生比例 S–SSS+ 评级贴图`），底栏全宽贯通单行对齐 `FC / AJ / AJC`（恢复 `AJC` 呼吸发光）与 `FULL CHAIN` 官方贴图及右侧放大版炫彩 Rating / OP 读数；移动端同屏容量由 3 首歌翻倍提升至 6～7 首歌，桌面端由 9 首提升至 18～21 首歌，平板与横屏（`620px–1120px`）自动适配双列。
- 修正暗色主题下卡片序号徽章（`.record-place`）米黄贴纸底突兀问题并收紧 `【该难度谱面不计入OP】` 标签高度；原位清理历史冗余覆盖，全仓 `!important` 再降 111 处（`19252 → 19141`）、`:not(#` 再降 12 处（`11181 → 11169`）。
- 新增无版本号浏览器回归测试 `tests/scorecard-compact-browser.mjs`（覆盖紧凑密度、`FC/AJ/AJC + FULL CHAIN` 全视口单行不折行、炫彩分数/Rating 渐变与官方 `132:24` 贴图比例、6 套明暗主题 WCAG 对比度及 6 组横竖屏视口零溢出）。无 D1 迁移。详见 [v292 更新日志](docs/archive/update-logs/UPDATE_LOG_v292.md)。

# v291 · debt-ratchet 运行时读取 PR 标签

2026-12-12。

- CI 的 `debt-ratchet` job 改为在运行时通过 API 读取 PR 当前的标签（新增 `pull-requests: read` 权限），不再读取事件载荷中的标签。给 PR 加上或去掉 `debt-baseline-raise` 后，在 Actions 中重跑该 job 即可生效；标签查询失败时 job 失败（#35）。站点功能不变，无 D1 迁移。详见 [v291 更新日志](docs/archive/update-logs/UPDATE_LOG_v291.md)。

# v290 · 文档与门禁实现同步

2026-12-12。

- `docs/ENGINEERING.md` 第 5 节补上前端覆盖层计数实际使用的 `no-class-assign`；`CONTRIBUTING.md` 的提交前自检清单增加 `node scripts/debt-check.mjs`；`scripts/debt-check.mjs` 头注释去掉仓库中并不存在的 “local hooks”（#37）。只改文档和注释，站点功能不变，无 D1 迁移。详见 [v290 更新日志](docs/archive/update-logs/UPDATE_LOG_v290.md)。

# v289 · 计算器紧凑化全新重构与暗色主题及顶栏绑定按钮对比度修复

2026-12-12。

- 全面重构计算器（`#calculatorPage`）工作台布局：新增顶部紧凑标题栏（实时显示当前定数表与 SSS+/SSS 封顶口径徽章，并将「谱面物量与容错」「补 OP 建议」「定数变化」快捷入口上移至顶栏右侧）、曲目检索与一键分数预设胶囊条（`AJC` / `SSS+` / `SSS` / `SS+` / `SS` / `S`），单谱 OP 与单曲 Rating 采用卡片头内联实时读数＋单行紧凑输入栅格，目标差分反查与目标角色等级压缩纵向空白并统一数值列右对齐排版，1440×900 首屏即可完整呈现检索、双核心计算器与目标容错矩阵，100% 保留原有功能与契约。
- 彻底修复全暗色主题（`PARADISE LOST` / `STAR` / `ORIGIN` / `Clean UI Dark`）及移动端 / 低动效模式（`.mobile-render104` / `.lowmotion`）下计算器与顶栏【绑定数据源】（`#quickBindTopBtn226`）按钮可见性问题：清除 `#quickBindTopBtn226` 白色底配荧光薄荷绿字（约 1.4:1）的低对比度样式，移除 `.calc-search-panel` 继承 `.panel` 白底与 `performance104.css` 浅色渐变覆盖，统一建立五套明暗语义表面与文字色阶，补齐 `field-visibility.css` 顶层 `html[data-clean-scheme="dark"]` 覆盖及虹限企鹅像暗色高亮渐变。
- 新增无版本号浏览器对比度与多视口回归测试 `tests/calculator-contrast-browser.mjs`（校验 6 套明暗主题下顶栏【绑定数据源】与计算器 25 项元素的 WCAG 对比度均 ≥ 4.5:1，及 6 组横竖屏视口零溢出）；结构债务进一步下降（`cssImportant` -87、`cssNotIdHack` -32），无 D1 迁移。详见 [v289 更新日志](docs/archive/update-logs/UPDATE_LOG_v289.md)。

# v288 · 门禁与版本脚本的 git 读取错误处理

2026-12-12。

- 结构债务门禁 `scripts/debt-check.mjs`：只有基准提交中确实没有该文件时才跳过对比，其他 git 读取错误按配置错误报出（退出码 3），不再静默跳过“新增测试排除项”和“基线上调”检查；基准没有 `tests/suite.json` 时，当前所有排除项都按新增处理；基准中的基线不是 JSON 对象时报错（#36）。
- 版本脚本 `scripts/bump-version.mjs` 改用 `git cat-file blob` 读取 `origin/main:VERSION.json`；解析 `origin/main` 出现“不存在”以外的错误，或其 `VERSION.json` 读不到时，报错退出、不改任何文件，避免退回本地版本号而撞号（#39）。
- 新增 `tests/bump-version.mjs`，`tests/debt-check.mjs` 增加 3 个场景。站点功能不变（构建只有版本号变化），无 D1 迁移。详见 [v288 更新日志](docs/archive/update-logs/UPDATE_LOG_v288.md)。

# v287 · 未解禁全量解锁与重算联动、底板切换修复及侧栏与排行榜滑屏优化

2026-12-12。

- 全体玩家历史保存的未解禁曲目与单谱面排除列表统一重置为全解禁状态（云端 `sources.preferences` 与本地缓存同步生效）。
- 恢复手动未解禁重算联动：在「未解禁谱面管理」中勾选未解禁曲目或单难度谱面后，主页与各视图的「玩家 OP」及「理论 OP」同步排除并重算；落雪 / 直连账号排行榜保持采用原样同步超越之力状态不受影响，无同步超越之力的数据源（如水鱼）则按未解禁设置同步重算榜单 OP 与 OP%。
- 修复手动切换底板（如金底切银底、无底板）不生效的问题：直连、落雪、水鱼、本地导入与演示档案均按已解锁最高底板放开低档位手动佩戴并持久化。
- 重做 OP 排行榜「总 OP / OP%」一键分段胶囊切换器；精简并替换侧边栏原顶部孤立时间框与底部 2×4 头像快捷格为「SSS+ / AJ / 已游」成绩速览、档案切换 / B50 快捷入口及角色看板信息标签；优化顶栏页签、定数选择器与主页「下一步目标」卡片排版防折行。
- 消除排行榜、分类夹与统计表快速滑动时的白块闪屏与强制回流卡顿（移除列表卡片与表格行 `content-visibility: auto`、桌面统计页 `backdrop-filter: blur` 及滑动中同步跑马灯测量）。无 D1 迁移。详见 [v287 更新日志](docs/archive/update-logs/UPDATE_LOG_v287.md)。

# v286 · 构建产物指纹判定器

2026-12-12。

- 新增判定器 `npm run dx:fingerprint`（`scripts/build-fingerprint.mjs`）：组装基准提交与当前工作区（或另一提交）的构建产物，逐段比较并说明差异来源，供纯搬移、纯合并类重构使用（#40 第 1 项）。
- `composeInMemory()` 额外返回渲染包文件。站点功能不变（构建只有版本号变化），无 D1 迁移。详见 [v286 更新日志](docs/archive/update-logs/UPDATE_LOG_v286.md)。

# v285 · 结构债务门禁与工程规则

2026-12-11。

- 新增 `docs/ENGINEERING.md`：架构事实、对外契约、写代码规则、验证命令与审查清单，人和各 AI 工具共用；`AGENTS.md` 增加一行指向它。
- 新增结构债务门禁 `scripts/debt-check.mjs`、基线 `scripts/debt-baseline.json` 与自测 `tests/debt-check.mjs`，CI 增加 `debt-ratchet` job。基线 335 / 19366 / 11233 / 34 / 59。
- 开发依赖新增 `eslint` 10.16.0（仅门禁使用）。站点功能不变（构建只有版本号变化），无 D1 迁移。详见 [v285 更新日志](docs/archive/update-logs/UPDATE_LOG_v285.md)。

# v284 · 同分段等级筛选移除 WE 选项

2026-12-11。

- 「统计数据 → 同分段数据对比」的等级下拉菜单排除 WORLD'S END 谱面，只从常规谱面提取等级。详见 [v284 更新日志](docs/archive/update-logs/UPDATE_LOG_v284.md)。

# v283 · 浏览器测试排查与三处界面修复

2026-12-11。

- 修复日服历史定数版本混入之后版本 WORLD'S END 谱面的问题。
- OP 页进度条只保留一层流光（v104 的去重规则此前未生效）。
- 手机端每日 Wordle / 看谱猜歌答案区：「复制无剧透战绩」单独一行，「查看谱面」与「再来一局」并排。
- 收起新手引导等操作后，主页「下一步目标」不再消失。
- 22 个长期失败的浏览器测试按 v214–v281 的界面与规则变化更新，完整测试 181/181 通过。无 D1 迁移。

详见 [v283 更新日志](docs/archive/update-logs/UPDATE_LOG_v283.md)。

# v282 · 许愿箱与公告发布预览

2026-12-11。

- 许愿箱和后台公告编辑器新增「预览」。预览复用正式卡片，展示标题、正文、发言名义和实际缩略图，支持点击查看大图并逐层返回编辑。
- 新上传的缩略图最长边提高到 768 像素，按图像复杂度调整编码，并维持单张 128 KiB 的缩略图大小上限。尺寸合适的旧公告图片可直接使用压缩大图作清晰预览。
- 发布前预览在本地完成，打开预览不提交内容或上传附件。

详见 [v282 更新日志](docs/archive/update-logs/UPDATE_LOG_v282.md)。

# v281 · 排行榜采用同步 OP 与底板，压缩排序栏

2026-12-11。

- 总 OP、OP% 两种排行各自按落雪或直连的同步值排序和展示。缺少某项同步值时，该项沿用计算值。
- OP、Rating、单曲和角色等级榜使用同步底板，缺失时采用站内计算底板。个人佩戴偏好只作用于个人页面。后台与公开 OP 榜共用快照。
- 排序选择移到刷新快照右侧，与左边标注同高。榜单缓存已换代，无 D1 迁移。

详见 [v281 更新日志](docs/archive/update-logs/UPDATE_LOG_v281.md)。

# v280 · 国际服 MATE 曲库校准与日服 MATE PLUS 占位

2026-12-11。

- 国际服按 SEGA 官方在库名单更新至 MATE（25000）。补齐 29 首普通曲，将 54 首官方已下架曲移入删除曲。上线曲库共 1,591 首、6,470 张常规谱面（含 106 张 ULTIMA），另有 61 张 WORLD'S END。
- 国际服的 ULTIMA 和 WORLD'S END 按官方名单独立筛选。每日拟合使用同一份已核验的区服曲库。旧 R2 快照不能盖过已核验的新版国际服名单。
- 日服「收录版本」新增 MATE PLUS 空分类。仍使用 MATE 定数，等待导入 MATE PLUS 曲目和定数。无 D1 迁移。

详见 [v280 更新日志](docs/archive/update-logs/UPDATE_LOG_v280.md)。

# v279 · OP% 榜按同步显示超越之力百分比排名

2026-12-11。（无 D1 迁移；基于合作方 v278 `09c5325`。）

- **OP% 榜改用同步百分比**：按 OP% 排序时，优先使用落雪 / 直连同步的「显示超越之力」OP%（`summary_meta.synced.opPct`）排序并显示，不再使用站内重算百分比排名。高重算百分比但低同步百分比的玩家会按同步值重新排序。
- **无同步值时回退计算值**：水鱼、文件导入或旧摘要没有同步 OP% 时，继续使用站内计算 OP%，并在榜上标注「计算 OP%」；有同步值的标注「同步 OP%」，悬停说明来源。
- **总 OP 榜不变**：仍按站内计算的总 OP 排序，显示同步底板与 OP / OP%。
- **缓存失效**：榜单缓存前缀升到 `lb:v12`，发布后旧快照自动失效重建；同步更新 `leaderboard-refresh135` 的缓存键断言。无 D1 迁移。

验证：新增 `tests/v279-op-pct-synced-browser.mjs`（同步百分比排序、无同步回退、6 视口 UI）；`v267-synced-op.mjs`、`v276-op-ranking-browser.mjs`、`v277-mobile-scroll-browser.mjs`、`score67.mjs`、`leaderboard-refresh135.mjs`、v80/v81/v83/v84/v85 通过；三端构建、`validate`、`verify-release`、`dx:doctor`、leaderboard UI 巡检通过。

# v278 · 过时测试排查：26 项更新、3 处真问题修复

2026-12-11。（无 D1 迁移；基于 v277 `9695330`，合并了协作者的 v276/v277。）

- **修复：网站上调低的成绩修正会被下次同步静默清除**（v231 起）。QQ 机器人「传分」与网站成绩修正共用 `_scoreOverrides`，v231 的自动清理只要上游分数高于修正值就删除，网站上有意调低的修正（如上游数据有误）在下一次同步时就会消失。现在网站修正会记录修正时的同步分数 `base`；同步时只有上游在 `base` 之后确实更新、且达到或超过修正值才清理（`src/score-server.js`、`src/qqbot-v231.js`）。QQ 传分与旧数据没有 `base`，行为不变。
- **修复：320–370px 手机登录后顶部标题行溢出**，「同步成绩」按钮超出屏幕右侧（标题 + 主题徽标 + 绑定数据源 + 同步成绩约 345px）。窄屏且两个按钮都显示时隐藏装饰性的主题徽标（顶部 Logo 已标明版本），游客与 375px 以上不变（`src/evolution.css`）。
- **修复：旧「全理论值」演示预设的 WORLD'S END 成绩不是理论值**。基础分已是 1,010,000 + AJC 的预设，WE 也按理论值生成（`src/refactor-domain.js`）。
- **文档更正**：`docs/GAME_RULES.md` 群体样本资格改为 v258 起的实际规则（除手动传分与 CSV 外全部纳入，含部分记录、开发者模式、各标签 JSON 与日服 JSON；同玩家只留最近同步的来源）。原文仍写着已废止的「非部分记录、手台与跨区来源不进入」。
- **26 个过时测试改为当前行为**，每处注明对应版本：缓存头（v222）、顶栏毛玻璃移除（v101）、场景 `contain`（v164）、进度条动画（v104）、样本放宽与自动补样（v258）、管理员需 ID+用户名（v222）、引导卡与访客内容（v197/v226）、标签改名、页脚法律声明（v197）、底板超出改为降到已解锁（不再 403）、头像库扩充（v244，改为对照目录自身 `meta`）、定时任务（`workflow-entry.mjs`）、WE 演示成绩（v142）、默认空筛选（v238）、luna blu ULTIMA 已在国服上线（改为自动选取真正日服独占的谱面）、v222 筛选分组、v228/v234 绑定列表、`FULL_CHAIN_ORDER`（v265）等。`v85` 的 OP 速度测试改为测量生产实际走的缓存路径；`standalone48` 启动超时放宽到 30 秒（55 MB 运行时）。
- **2 个测试因数据缺口暂列排除**（`tests/suite.json` 写明原因）：`legacy-constants119`，日服历史快照 20000–21500 中 23 首已删除曲的 `release_date` 晚于其版本截止日（v258 补齐时写入，同见 `src/deleted-songs-jp.json`，例如 うまぴょい伝説 只存在于 NEW 却标 2024-02-08）；`v159-encyclopedia`，曲 723「GO」（13500 快照）缺少百科条目。两者都需要核实来源后补数据。

验证：单元测试全部通过（原 28 个已知失败清零，其中 2 个按数据缺口排除）；改动涉及的浏览器测试 v80/v81/v83/v84/v85 与 v276/v277 通过；320/360/375/390/430/768/1440 登录后顶部无溢出。

已知限制：本机首次跑全部浏览器测试时另有 22 个失败（多数同样是过时断言），尚未排查。

# v277 · 修复移动端整页横向滑动

2026-12-11。约束手机和平板页面视口的横向滚动与回弹，范围覆盖横屏。表格等独立滚动区域仍可横向浏览。详见 [v277 更新日志](docs/archive/update-logs/UPDATE_LOG_v277.md)。

# v276 · OP 排行榜排序与站内统计完善

2026-12-11。OP 榜支持总 OP 与计算 OP% 切换，站内统计可打开乐曲详情。每日拟合纳入当前国服已上线且有有效站内样本的新谱。后台成绩搜索新增别名、拼音、曲师和谱师，许愿箱等身份头像使用大头资源。详见 [v276 更新日志](docs/archive/update-logs/UPDATE_LOG_v276.md)。

# v275 · 构建生成文件不再纳入 Git

2026-12-11。（无 D1 迁移，不改网站功能；基于 v274 `7d4cac0`。）

- **停止跟踪构建生成的文件**（38 个）：根目录 `build-info.json`；`deploy/cloudflare/` 的 `admin.mjs`、`admin-assets.mjs`、`admin-score-domain.mjs`、`admin-song-names.mjs`、`build-report.json`；`deploy/standalone/` 由 `package:selfhost` 复制或生成的 `CHANGELOG.md`、`build-info.json`、`ART-SOURCES.md`、`admin*.mjs`、`db.mjs`、`drizzle/`、`social-bucket100.mjs`、`jacket-assets90.mjs`。以前每次构建都会改动这些文件，每个 PR 都带着它们，多人合并时容易冲突。
- **`.gitignore` 是生成文件的唯一清单**：CI 新增检查，任何被跟踪的文件只要匹配 `.gitignore` 就失败（`git ls-files -ci --exclude-standard`）。AGENTS.md 的构建产物规则改为引用它。
- **自托管打包不再依赖 `build:cloudflare`**：`package:selfhost` 自己生成后台资源（`prepare-admin73.mjs`），新克隆的仓库按 README 方式 B（`npm run build && npm run package:selfhost`）即可打包。`deploy/standalone/README.md` 改写为当前说明（原为 v150）。

验证：在新克隆的仓库中按 README 方式 B 与 Cloudflare 构建分别打包，构建后 `git status` 无任何改动；`dx:doctor`、`verify-release` 通过；单元测试失败项与基线相同。

已知限制：`deploy/cloudflare/` 下还有若干历史一次性验收文件（`*-verification.json`、`deployed-site.jpg`、`v73-preupdate-backup.json` 等），不是构建生成的，本次未动。

# v274 · 仓库历史遗留清理：排除测试、docs 归档、旧脚本

2026-12-11。（无 D1 迁移，不改 `src/` 与运行时行为；基于 v273 `dcf6f4c`。）

- **排除测试逐个复核**：`tests/suite.json` 的 93 个排除项逐个单独运行。启用 30 个（20 个直接通过，10 个修正过时的路径、浏览器通道或断言后通过），删除 31 个（正式站一次性验收、依赖手动开发服务器的 v48–v55 截图验收、已被后续版本取代或断言已废弃规则的测试），保留 32 个并逐条写明理由（15 个需 Microsoft Edge，6 个由 CI `render-verify` 运行，11 个写明具体失败点）。`npm test` 由 149 组增至 179 组；`package.json` 删除指向已删测试的 4 个 `test:*-browser` 命令。
- **docs 根目录归档**：77 → 41 项。一次性验收、升级说明与截图移入 `docs/archive/acceptance/`，`handoff/v66`、`handoff-v47` 移入 `docs/archive/handovers/`，v51/v143 报告移入 `docs/archive/reports/`，并更新所有引用。
- **scripts 清理**：删除 32 个旧打包脚本 `package76.py`–`package126.py`、`package-release-v71.py`（现行为 `package-selfhost.mjs`），以及 4 个确认无引用、写死贡献者本机路径或已被取代的一次性脚本；其余带版本后缀的脚本仍被引用或是数据生成工具，保留。
- 测试复核发现一处真实回归：SSR 的 theme-color 替换与 `src/page.html` 默认值不一致，主题色从未按 Cookie 生效（`v181` 保持排除并写明，待单独修复）。

完整清单见 `docs/archive/update-logs/UPDATE_LOG_v274.md`。

# v273 · 仓库版本管理收尾：部署记录、验收目录、迁移单一来源

2026-12-10。（无 D1 迁移，未改动生产数据库；基于 v272 `219a2e0`。v265 计划「批 3b 仓库版本管理」收尾。）

- **部署记录由工作流生成**：Auto Deploy Production 在冒烟检查通过后生成部署记录（版本、提交、Worker 版本 ID、时间、run id 与各修订号），写进运行的 Summary 并上传 artifact `deployment-record-<run id>-<attempt>`（保留 90 天）。`DEPLOYMENT_STATUS.json` 移出仓库根目录、冻结为 `docs/archive/DEPLOYMENT_STATUS_v272.json`，并补记 v271（Worker `6e42744b-30c6-4e2f-bd25-2467739bde67`）与 v272（Worker `8ddbcca4-7bfa-4879-be67-0ccdced2cf0b`）。查看方法见 `docs/DEPLOYMENT_RECORDS.md`。之前每次部署都要改同一个跟踪文件，并行 PR 会冲突。
- **测试不再改写 `docs/validation/`**：89 个测试与脚本（含 `npm test`、`dx-test --write-report`、`verify-release`）的报告改写到已忽略的 `.work/validation/`。`docs/validation/` 的 683 个历史验收记录原地保留、不再被改写，因此不需要移动，也不用改写 256 个文档里的链接。
- **迁移只手写 `drizzle/` 一套**：生产 D1 用的是 `deploy/cloudflare/migrations/`（wrangler 默认目录，`d1_migrations` 按文件名记录；部署工作流不执行迁移）。其中 `0001_admin_audit` 没有对应的 drizzle 文件，`0010_v107_admin` 的 D1 版去掉了重复的 `ADD COLUMN`，另有 4 个只差注释与格式，所以已执行的 17 个文件不从 drizzle 重新生成，而是原样移到 `drizzle/d1-applied/` 冻结。`npm run build:cloudflare` 通过 `scripts/d1-migrations.mjs` 把它们和之后新增的 drizzle 迁移（顺延 D1 编号、去掉分隔行）生成到 `deploy/cloudflare/migrations/`，该目录改为已忽略。今后新增表结构只写一个 drizzle 文件。

# v272 · 主页显示超越之力与直连 NET 底板

2026-12-10。（无 D1 迁移；基于 v271 `ab6d5e4`。）

- **主页「显示超越之力」**：原来的「NET 同步 · 117984.84 OP · 99.37% · 铂底」改为与 NET 主页相同的「显示超越之力：117984.84 (99.37%)」，作为「玩家 OP」下方的第二行放进同一个框里，字体字号与「玩家 OP」一致。落雪同步的账号同样显示落雪给出的数值。悬停显示来源与最终游玩时间。
- **主页「玩家 OP」不考虑解禁条件**：改为 当前 OP / 国服全部已上线谱面的理论 OP，不受解禁条件和手动「未解禁」排除影响（原来排除的谱面同时从分子分母去掉）。右侧大号百分比与「下一档 / 还需」随之计算。分类 OP、排行榜、底板判定等其他统计不变。
- **直连账号的主页底板 = NET 底板**：直连同步取到 NET 底板时，主页右上角底板、配色与资料卡直接采用 NET 底板，不再被计算底板封顶，也不受个人底板偏好影响。NET 底板未知时仍按原规则。
- 手机宽度 ≥ 361px 时两行都保持「标签：数值」单行；≤ 360px 沿用原来的标签在上、数值在下。

验证：`tests/v267-synced-op.mjs` 新增直连 NET 底板选择与「玩家 OP 不计锁定」断言；本地 dx:dev 在 320×568、360×740、375×812、390×844、812×375、768×1024、1024×768、1440×900 下无横向溢出、文字不截断、两行不与百分比重叠，清爽 / PARADISE LOST / MATE 主题同样通过。

已知限制：「玩家 OP」与 NET 主页理论上一致，但站内定数或曲库与 NET 不同时仍可能有小差异，以「显示超越之力」为准。

# v271 · 国服 NET 底板按资料框背景识别

2026-12-10。（无 D1 迁移；基于 v270 `6fa9e1e`。）

- **修复：直连同步的 NET 底板**。v270 存下的 NET 主页样本显示，底板是玩家资料框 `box_playerprofile` 的背景图 `images/profile_<档位>.png`。v269 / v270 的旧正则匹配到的是称号背景 `honor_bg_platina`，那是称号稀有度，不是底板。
  - 网站与云代理都改为只读资料框背景：`profile_normal` = 无底板，`profile_silver` / `profile_gold` / `profile_platina` / `profile_rainbow` 对应银 / 金 / 铂 / 虹。识别不出的文件名（如以后新增的档位）记为未知，主页与排行榜改用计算底板。
  - 已核对：国服铂底（玩家 NET 主页 `profile_platina.png`，超越之力 117,984.84 / 99.37%）。其余档位按日服 / 国际服 NET 官方图片同名推断（见 `docs/possession54-reference/SOURCES.md`），尚未在国服账号上逐一核对。
  - NET 底板重新用于同步值：`player.net.board` 带来源标记 `boardSource: 'profile'`，`syncedPlayerStats` 只采用带此标记的值，v269 / v270 期间误存的底板不会生效。
- **移除诊断**：不再保存 `meta.netHomeSample268` 与 `meta.netBoardMatch270`；已存的旧字段在玩家下次直连同步时被覆盖。
- 记录 v268–v270 的生产部署（见各版更新日志）。

验证：`tests/v267-synced-op.mjs` 以真实国服 NET 主页结构断言五种背景图（含称号背景干扰）、未知底板、旧数据不被采用；代理新增 `TestBoardFromProfileBackground`。

已知限制：代理不随 Cloudflare 自动部署；不重新部署代理也可以，网站会用代理转发的主页 HTML 自行识别底板。银 / 金 / 虹在国服的写法未逐一核对。

# v270 · 国服 NET 底板误判：暂不采用 NET 底板，记录匹配位置

2026-12-10。（无 D1 迁移；基于 v269 `c8a23af`。）

- **修复：国服 NET 底板误判**。直连代理按 v269 部署后，NET 同步取到了超越之力（117,779.40，99.27%）和最终游玩时间，但底板被识别成「铂」，而玩家 NET 主页实际是无底板（新曲上线后掉了，落雪的铂底是 4 天前的旧数据）。底板正则 `player_data_right…(rainbow|platina|gold|silver)` / `rating_(…)` 在国服页面上匹配到了别的东西。
  - 在写准之前，直连的 NET 底板一律记为未知：解析结果不写入 `player.net.board` 和 `player.rating_possession`，`syncedPlayerStats` 也忽略已存的 NET 底板。主页和排行榜改用计算底板；NET 同步的 OP 与 OP% 照常显示。
  - 诊断改为每次直连同步都保存 NET 主页玩家块（`meta.netHomeSample268`），并记录底板正则匹配到的那段文字（`meta.netBoardMatch270`），仅数据源本人可见，用于写准底板解析；写准后移除。
- 文档：`docs/GAME_RULES.md` 注明直连 NET 底板暂不采用。

验证：`tests/v267-synced-op.mjs` 新增误判场景断言（底板不被采用、匹配位置与样本已保存），并把直连同步底板改为断言为未知。

已知限制：需要玩家再直连同步一次，才能拿到样本、写准底板；在此之前直连玩家的底板显示计算值。

# v269 · 直连代理转发 NET 主页，取得 NET 超越之力与底板诊断

2026-12-10。（无 D1 迁移；基于 v268 `1ea4e56`。）

- **修复：微信直连（云代理）同步取不到 NET 超越之力**。v268 修了网站的主页解析器，但微信直连走的是独立的 Go 代理（`tools/deepchuni-cloud-proxy`，部署在 `proxy.deepchuni.xyz`）。它自己解析玩家信息，只把结果传给网站，不传主页 HTML，所以网站解析器根本没拿到页面，`player.net` 和诊断样本都是空的。
  - 代理现在把 NET 主页（去掉脚本、样式和注释，最多 256 KiB）作为 `html.home` 一并传给网站。网站用同一套解析器（`parseChunithmHomeHtml224`）取超越之力、OP% 和最后游玩时间；底板识别不出时存下诊断样本（`meta.netHomeSample268`）。玩家名、等级等仍以代理解析结果为准。
- **新增 CI**：`.github/workflows/cloud-proxy.yml` 在改动代理代码的 PR 上运行 `go vet`、`go test` 并编译 Linux 二进制。

验证：代理新增 `TestHomeHTMLForSite`（去脚本、保留玩家块、256 KiB 上限、UTF-8 完整）；`tests/v267-synced-op.mjs` 新增代理格式载荷（`player` + `html.home`）解析出 `player.net` 的断言。

已知限制：代理不随 Cloudflare 自动部署，需要在腾讯云服务器上重新编译、安装并重启 `deepchuni-cloud-proxy.service`（步骤见 `tools/deepchuni-cloud-proxy/README.md`）。部署后再次直连同步，才能拿到诊断样本、写准底板解析。电脑端同步工具 `tools/deepchuni-sync` 未改。

# v268 · 国服 NET 主页超越之力解析，主页显示 NET 同步值

2026-12-10。（无 D1 迁移；基于 v267 `00417db`。）

- **修复：国服 NET 主页的超越之力没有解析**。v267 只认日服的 `player_overpower_text` class，国服 NET 主页用的是文字标签（「显示超越之力 117266.96 (98.84%)」「最终游玩时间 2026/12/10 18:24」），所以直连同步没存下 NET 的 OP，主页也不显示同步行。现在 class 找不到时按可见文字匹配，同时支持中日英标签。
- **修复：NET 底板未识别时不再记为「无底板」**。国服 NET 主页里没有可解析的底板 class；之前取到 OP 却取不到底板时，同步底板会被记成「无」，排行榜会显示错。现在记为未知，排行榜改用计算底板。
- **临时诊断**：直连同步没识别出底板时，把 NET 主页玩家信息块（去掉脚本和样式，最多 12 KB）存进该数据源的 `meta.netHomeSample268`，仅数据源本人可见，用于按真实页面写准底板解析；识别成功后不再保存。
- 直连玩家需在部署后重新同步一次，主页才会显示「NET 同步」一行。

验证：`tests/v267-synced-op.mjs` 新增国服 NET 主页文字格式、底板未知回退计算值、诊断样本去脚本三组断言。

已知限制：国服 NET 主页的真实 HTML 未直接取得，解析按用户提供的截图文字编写；部署后用真实同步核对。

# v267 · 同步底板 / OP 与站内计算值并存，排行榜按计算 OP 排序、显示同步值

2026-12-10。（无 D1 迁移；基于 v266 `1f4dab9`，PR #14 合并为 `2e6dad9`，生产 Worker `87869bb4-df39-4e6b-8240-bc63b2631ad9`，回滚 v266 `b8e709c5-1d00-46d1-8f63-fb510222412f`；已全量重算 931 个数据源。）

- **同步值与计算值并存**：落雪和直连同步来的底板、OP、OP% 原样保存为「同步值」（`summary_meta.synced`，由 `syncedPlayerStats` 统一提取）；本站按当前国服曲库重算的为「计算值」。水鱼和文件导入只有计算值。
  - 落雪：读取已存玩家资料中的 `rating_possession`、`over_power`、`over_power_progress`。现有落雪数据无需重新同步，全量重算时补写。`over_power_progress` 已用真实账号核对为百分比（99.39 对应 116,767.13 OP），与 `docs/account-setup.md` 一致；官方文档示例的 0.01 不代表小数。
  - 直连：新增解析 NET 主页 `.player_overpower_text`（如 `16000.12 (95.30%)`）与最后游玩日期，连同 NET 底板原样存入 `player.net`。原 `rating_possession` 仍会被提升为站内核验底板，`net` 不受影响。直连玩家需重新同步一次才有同步 OP。
- **主页**：站内计算的「玩家 OP」下方新增一行同步值，例如「落雪 同步 · 116767.13 OP · 99.39% · 铂底」，单行显示、超长省略，悬停说明更新时机。
- **排行榜**：仍按本站计算的总 OP 排序；有同步值的玩家显示同步的底板、OP、OP%（主动装备更低底板时显示更低者），无同步值时显示计算值。同步 OP% 较高的玩家可能排在较低者之后，卡片悬停提示说明。管理后台快照增加 `opSource` 与 `computedOp`。
- **文档**：`docs/GAME_RULES.md` 新增「同步值与计算值」，改写「排行榜」，删除「上游底板与本地核验取较低者」；AGENTS.md 数据规则同步。

验证：新增 `tests/v267-synced-op.mjs`（落雪 / 直连提取、OP% 单位、NET 主页 OP 解析、排行榜显示与排序字段、重算补写同步值）。

已知限制：直连玩家要重新同步后才有同步 OP；在此之前直连只显示计算值，排行榜底板仍按原规则。

# v266 · 暂不区分解禁：所有国服谱面计入统计，解禁规则改为开关

2026-12-10。（无 D1 迁移；基于 v265 `9c6781a`，PR #13 合并为 `1f4dab9`，生产 Worker `b8e709c5-1d00-46d1-8f63-fb510222412f`。）

- **背景**：v265 上线后对生产数据全量重算时，因代码把全部 ULTIMA 视为通常解禁，725 个数据源中只剩 1 个保有底板；重算在第 725 个处停止。经讨论，暂不区分是否解禁，后续再定解禁规则。
- **统计口径**：所有已上线的国服曲目和谱面（含地图 / 连扉曲、全部 ULTIMA）都计入 OP、OP% 与底板；只有未到上线时间的内容不计入。由 `src/domain.js` 的 `CONDITIONAL_UNLOCK_ENABLED`（当前 `false`）控制，`withNationalAvailability` 在开关关闭时去掉曲库中所有解禁类锁定标记（含 `catalog-24000.json` 内的 VERSE 地图曲），只保留上线前的锁定。
- **解禁规则保留**：开关打开后，国服全部 ULTIMA 按谱面条件解禁（分数超过 950,000 才计入），地图 / 连扉曲按整首条件解禁，MASTER 无需解禁。两种模式都有测试。
- **文档**：`docs/GAME_RULES.md` 新增「解禁」「排行榜」两节；AGENTS.md 数据规则同步。并入 v265 部署记录（原 PR #12）。

验证：`tests/v266-ultima-unlock.mjs`（开关关 / 开两种模式）、v180 / v258 / v259 在开关两种状态下均通过；构建与 `dx:doctor` 通过。

已知限制：开关关闭时，未打过全部 ULTIMA 与地图曲的玩家都不满足底板条件，重算后多数数据源为「无底板」。排行榜不读取个人手动解禁 / 排除设置。

# v265 · 统计口径复核：规则单一来源、FULL CHAIN 三档、国际服 MATE、曲库定时发布

2026-12-10。（无 D1 迁移；基于 v264 `7925fa4`，PR #11 合并为 `9c6781a`，生产 Worker `a91bedab-7edd-46fd-a14f-1f2ec0e2ad5b`，回滚 v264 `8dc31b78-e186-4214-866d-36461b7d4246`。）统计与计算专项复核：按 wikiwiki 与 SEGA 公告核实规则（汇总于新的 `docs/GAME_RULES.md`），修复错误数字，把重复实现收敛到 `src/domain.js`。

- **规则单一来源**：版本表、区服配置（`REGION_PROFILES`）、底板规则、OP% 分档、评级表（`GRADE_TABLE` / `gradeOf`）、理论 OP（`chartMaxOp`）各只保留一处定义，其余调用处改为引用。
- **OP% 颜色**：改为官方 70 / 80 / 90 / 95 分档（白 / 银 / 金 / 铂 / 虹），原为自定义的 90 / 95 / 97.5 / 99 / 99.6。主页 OP% 数字仍按底板配色。
- **国际服**：改用 MATE（25000）规则，NEW 20 为 MATE 曲，底板使用 MATE 放宽阈值（原按 X-VERSE-X 计算）。
- **FULL CHAIN**：统一为 金 < 铂 < 虹 三档（落雪 `fullchain2` = 金，`fullchain` = 铂，`fullchainrainbow` = 虹，虹仅日服 MATE PLUS）。修复直连同步排序与 QQ「传分」映射中的金 / 铂颠倒。
- **Open API**：`/me/b50` 原来返回空列表，现返回 bests / newBests；拟合定数原来读取失效的字段，现已生效；`clear` 原来把 `"failed"` 当作通关，现返回原始值并新增 `cleared`；`/me/op` 的非默认定数版本改与网页同一口径。
- **排行榜 OP**：服务器计算国服 OP 时与主页使用同一判定（默认锁定谱面超过 950,000 自动解禁），新增 `cnOpMaxBase`，使排行榜分母与当前曲库一致。
- **社区与样本**：社区统计 `band` 参数快 / 慢路径统一为 0.5 档；国服样本谱面表排除删除曲与未上线谱面。
- **QQ**：群排行与群单曲排行遵守网页隐私设置（关闭的玩家跳过，匿名显示为「匿名玩家」，自报来源加 `*`）并排除部分数据；传分预览保留用户手动排除 / 解禁设置。
- **评级标签**：分享导出、成绩排名、Bingo 改用统一评级表（原来 975,000 以下全标 A+、900,000 以下全标 B）。
- **曲库定时发布**：国服 / 国际服更新写入 `src/releases.json`（构建时注入）。国服公告日 07:00（UTC+8）、国际服 07:00（JST）上线，日服导入即生效。管理员可用 `?asOf=` 预览。每小时定时任务检测到上线后，分批重算全部数据源的 OP、OP%、Rating 与底板，再重建排行榜。新增 `npm run catalog:update` 与 `docs/CATALOG_UPDATE.md`。
- **清理**：「OP 构成」只保留一条判定路径；年度报告改为截断取整；删除已过期的国服 1.40 预览域名分支。
- **版本管理**：`VERSION.json` 为唯一手改来源，`npm run version:bump` 自动顺延版本号并同步 `VERSION.txt`、`package.json`（原停在 164.0.0）和日志模板，`dx:doctor` 校验 `package.json`。AGENTS.md 中历次基线移入 `docs/archive/BASELINES.md`。测试改为自动发现 `tests/*.mjs`，排除项及原因记录在 `tests/suite.json`，新纳入 v180 / v258 / v259 / v265。旧规则文档移入 `docs/archive/rules/`。

验证：`npm run build`、`build:cloudflare`、`package:selfhost`、`dx:doctor` 通过（三端 SHA-256 一致）。单元测试 73 / 101 通过；失败的 28 项与 v264 基线相同，jackets90 是并行时超时，单独运行通过。新增 `tests/v265-stats-ssot.mjs`。浏览器核对分类 OP 分档，以及 320×568、375×812、812×375、768×1024、1024×768、1440×900 无横向溢出。

已知限制：otoge-db 国际服数据尚未收录 MATE 曲目（最新新增停在 2026-10-08），国际服 NEW 20 暂时可能为空。MATE PLUS 与「虹（極）」底板只预留，未启用。群体质量统计 `fittedB50QualityStats189` 仍按 50 格计算，与样本分档的已填充平均不同，属于两个指标。生产 D1 全量重算待确认后执行。

# v264 · 待打清单升级为出勤攻坚工作台（筛选排序/置顶标签/批量管理/荐曲抽屉/战果回放与撤销）

2026-12-10。（无 D1 迁移，基于合作方 v263 `fc57b9f`，经 PR 合并后由 GitHub Actions 自动部署）：(1) **口径修复**：FC/AJ/AJC 目标按分数+点灯双条件判断（缺灯显示「还差 AJ 点灯」）；汇总改为同曲最高普通难度去重的真实净 OP；批量加入上限 12→30（宾果 25 格完整入库）；上限改为未完成 100 / 总计 200；补齐 `jp_all` 与国际服曲库兜底。(2) **备注与战果**：卡片展示并行内编辑备注/#标签，自动识别宾果/劲敌/沙盒来源；已完成项显示达成日期与基线→达成分，「升级 SSS+/AJ/AJC」一键以达成分为新基线移回待打；清理已完成与单条/批量删除撤销。(3) **工作台**：添加栏默认收起为一行；清单搜索、难度筛选、7 种排序；☆ 置顶、快捷标签与标签筛选、差寸/已达标徽章；批量改目标/打标签/完成/删除（新增 `POST /api/todos/bulk`）；已达标一键核销；✨ 荐曲抽屉（补寸/推 Rating/补 OP/差点点灯/N20）；🎲 1 币 3 曲；看谱直达；工具栏（送入 B50 沙盒、打卡图 PNG、复制文本、JSON 导入导出）。新增 `src/todo264.css` 与 `tests/v264-todo-queue-upgrade.mjs`。(4) **菜单层级与多比例适配**：清单与工具箱打开的子弹窗改为叠放，关闭 / 返回 / Esc 只退回一级（谱面查看不再强制关闭猜歌大厅、乐曲情报、工具箱）；清单内 Esc 由内到外逐层收起；难度筛选改为 BAS–ULT 多选按钮；修复 320px 文字截断、手机横屏首屏被控件占满与首页长曲名横向溢出；`AGENTS.md` 新增菜单层级与多比例设备适配规范，新增 `tests/v264-todo-dialog-stack-browser.mjs`。详见 `docs/archive/update-logs/UPDATE_LOG_v264.md`。

# v263 · 修复删除曲只减分母未减分子：全量重算 920 个数据源 OP

2026-12-10。（无 D1 迁移，生产 Worker `75b24cc8-67fc-419e-97ee-048917365f29`，回滚 v262 `8b079e69-0edc-4d0e-8685-53edba97bf1f`，三端 SHA-256 `bff3abf68cf9aea7a3f1c0706adfd6354e3b114ef60c8312bfbe896c19ea98c8`）：(1) **问题**：`テトリス`（2823，紫谱 14.2）删除后理论总 OP 分母减少 86.0，但 700 个删除前同步的数据源分子仍包含该曲实际 OP，v262 只修了分母，导致排行榜绝对 OP 仍偏高、OP% 被错误抬高；(2) **修复**：新增管理员维护接口 `POST /api/admin/console/op/repair`，按批重算 `cnOp` / `cnOpMax` / `cnOpPct` / `cnRating` / `earnedBoard`；已全量重算 920 个落雪/水鱼/直连数据源，删除曲同时从分子与分母移除，并重建排行榜快照；(3) **结果**：Rayix 117,329.63 → 117,243.63（-86.00，OP% 99.86%）、Koroyo 116,969.68 → 116,883.96（-85.72，OP% 99.56%，虹底）、nyto21 115,981.27 → 115,895.77（-85.51，OP% 98.72%，金底）、2759983778（AOI）115,053.27 不变（删除后同步，分子已正确，金底）；从未游玩删除曲的玩家分子不变、分母减少 86，OP% 正确上升约 0.073 个百分点。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs` 覆盖「删除曲加入成绩集后分子分母均不变」，`tests/v180-...`、`tests/v258-...`、`verify-release.mjs` 全部通过。详见 [v263 更新日志](docs/archive/update-logs/UPDATE_LOG_v263.md) 与 [v263 交接](docs/archive/handovers/HANDOVER_v263.md)。

# v262 · 修复全站底板被错误撤销（含 2759983778 金底、Koroyo 虹底）

2026-12-10。（无 D1 迁移，生产 Worker `8b079e69-0edc-4d0e-8685-53edba97bf1f`，回滚 v261 `2141caf6-3493-49ac-a531-1c22d160e65c`，三端 SHA-256 `393eddab0710ce99419ab24033014abd5695b5da8a37a2862126b818742d147e`）：(1) **根因**：`ensureCnStandardCatalog107()` 计算了 `maxOp` 却未写入谱面行，`selectPlayerOPCharts()` 跳过全部谱面导致 `cnOpMax=0 → cnOpPct=null`，`computeEarnedPossessionBoard108()` 因此把所有账号实测底板判为 `none`，并被 `verify-board` 落库、排行榜钳制，造成 2759983778、Koroyo 等 11 个数据源底板被错误撤销；(2) **修复**：谱面行补回 `maxOp`，CN 理论总 OP 恢复（12.10 锁定期间 `117,397`）；`earnedBoard` 仅在 `maxOp>0` 且数据完整时写入；`lxns` 不再覆盖上游 `rating_possession`；`direct`/`fish` 只向上补全；partial/CSV/开发者令牌等不完整数据不能证明也不能撤销底板，`computeUserEarnedBoard259()` 返回未知并保留原值；排行榜在上游底板为 none 时采用实测结果；前端校验键升级为 `chuni-board-verify262:`；(3) **存量修复**：清理全部 11 个错误 `earnedBoard=none` 并重建整点排行榜快照，2759983778 按真实成绩恢复金底（1,494 张紫/黑谱全部 ≥1,001,844，OP 98.00%），Koroyo 恢复虹底（最低 1,007,500，OP 99.63%）。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs` 覆盖理论 OP、完整虹底、partial 不撤销与 lxns 上游保护，`tests/v180-...`、`tests/v258-...`、`verify-release.mjs` 全部通过。详见 [v262 更新日志](docs/archive/update-logs/UPDATE_LOG_v262.md) 与 [v262 交接](docs/archive/handovers/HANDOVER_v262.md)。

# v261 · 修复底板选择后被静默改回「无底板」、直连与落雪底板不一致

2026-12-10。（无 D1 迁移，生产 Worker `2141caf6-3493-49ac-a531-1c22d160e65c`，回滚 v260 `57533def-8dd1-4ee7-aab3-246637de8fed`，三端 SHA-256 `830e888c73e87dfb778b47599b2c02dc6c090a3d8e45b568bb76f95b16f43785`）：(1) 新增 `computeUserEarnedBoard259()`，底板校验改为合并账号全部已绑定数据源成绩（按谱面取最高分），`verify-board` 与 `preferences` PATCH 共用同一结果，彻底修复「编辑弹窗可选金底、保存后被钳制成无底板」；(2) 前端在登录校验后记录服务端认证底板并即时重绘，选择项与实际可保存档位一致，校验缓存键升级为 `chuni-board-verify261:` 强制重新校验；(3) 直连与落雪使用同一合并口径，修复同账号两源底板显示不一致（直连抓取不完整时不再单独撤销底板）。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs`，`tests/v180-...`、`tests/v258-...`、`verify-release.mjs` 全部通过。详见 [v261 更新日志](docs/archive/update-logs/UPDATE_LOG_v261.md) 与 [v261 交接](docs/archive/handovers/HANDOVER_v261.md)。

# v260 · 修复切换称号误报「底板尚未解锁」与手动解禁 12.10 新谱面无法保存

2026-12-10。（无 D1 迁移，生产 Worker `57533def-8dd1-4ee7-aab3-246637de8fed`，回滚 v259 `769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`，三端 SHA-256 `67d04ba07bfb2e630ac42bb941eb197e6617ebbcea71419651c260475b7f258c`）：(1) **称号保存不再被底板校验阻断**（`src/server.js`）：`POST /api/sources/:id/preferences` 在缺少 `board` 时沿用旧值、高于服务端实测上限时自动向下钳制而非 `403`，仅非法底板名报错；局部保存同时保留未提供的头像 / 自定义头像 / 已装备称号，未变更称号跳过归属复检，修复装备 `Tribute of AMAZON` 等称号时提示「该底板尚未解锁」；(2) **手动勾选未解禁谱面可正常保存**（`src/server.js`）：`validateOPExclusions` 曲库白名单并入运行时国服曲库（含 Ver.CN1.40 新曲与 ULT），并按曲库纪元失效缓存，修复 `2870` 等新曲报「不在已收录曲库」；未知曲目仍拒绝；(3) `src/refactor.js` 在曲库纪元变更时清空底板校验缓存。扩展 `tests/v259-cn1210-lock-and-board-verify.mjs` 覆盖上述回归，`tests/v180-...`、`tests/v258-...`、`verify-release.mjs` 全部通过。详见 [v260 更新日志](docs/archive/update-logs/UPDATE_LOG_v260.md) 与 [v260 交接](docs/archive/handovers/HANDOVER_v260.md)。

# v259 · 国服 Ver.CN1.40 全部内容锁定至 12.10 07:00 自动解禁、底板改为按真实紫/黑谱评级校验并同步排行榜

2026-12-09。（无 D1 迁移，生产 Worker `769de8e6-fb5f-47fa-b80c-c2fdf1bdf937`，回滚 v258 `ee073489-e620-4ee5-9641-13edd9c2e159`，三端 SHA-256 `21fdcc57d4267bac30267887df433bcd20dfc1c6d2edc5c535c690787228b235`）：(1) **国服 12.10 内容全部硬锁**（`src/domain.js`、`src/server.js`）：新增 `unlockAt = 2026-12-10 07:00 +08:00`，解锁前 15 首新曲与 10 张新 ULTIMA（含 `luna blu` 76:4）全部标记 `defaultLocked`，不进入个人 OP 分子分母与底板判定；到点自动解禁 5 首通常解禁曲与全部 ULT，10 首地图/连扉曲维持游戏内解禁（`>950,000` 自动或手动）；曲库缓存纪元附带 `@locked`，整点全链路缓存自动重建；(2) **底板按真实成绩校验**（`src/growth79-server.js`、`src/server.js`、`src/refactor.js`、`src/refactor-domain.js`）：新增 `POST /api/sources/:id/verify-board`，玩家每次上线重算底板（除 OP% / Rating 外强制校验全部计分紫/黑谱是否达到对应评级，未游玩新谱直接撤销），落库 `summary_meta.earnedBoard` 并在排行榜 `resolveLeaderboardBoard108` 中作为上限，旧的高底板偏好向下钳制而非归零，落雪/水鱼/直连统一校正上游滞后 `rating_possession`；(3) 排行榜快照已清空并即时重建一次。新增 `tests/v259-cn1210-lock-and-board-verify.mjs`，同步更新 `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v258-cn140-dates-trophies-samples-card.mjs`。详见 [v259 更新日志](docs/archive/update-logs/UPDATE_LOG_v259.md) 与 [v259 交接](docs/archive/handovers/HANDOVER_v259.md)。

# v258 · 国服 Ver.CN1.40 立刻更新、全曲库上线时间 100% 补齐、63 张官方 HDD 版本称号替换、日服 X-VERSE-X 进度、群体样本放宽与制作名片去配件上限

2026-12-09。（无 D1 迁移，生产 Worker `ee073489-e620-4ee5-9641-13edd9c2e159`，三端 SHA-256 `91dcfe104691fbc399ad9db5bc2aa487b6e10246e6526c5929bcb72ea93bdd4c`，R2 曲库清单 `rev=a54b69a385a0cb25`）：(1) **国服 Ver.CN1.40（2026-12-10）立刻上线**：对照官方公众号与落雪最新曲库合入 15 首新普通曲、3 首新 WE（`8308`/`8309`/`8310`）与 10 张新 ULTIMA（含解封 `76 luna blu` ULT），将 `2823 テトリス` 移入国服删曲（`cnDeletedIds=66`）；明确区分 5 首直玩曲与 10 首默认未解禁曲（同步 `>950,000` 自动解禁或手动勾选解禁），今日即刻生效并保留 `2026-12-10` 真实日期；(2) **全曲库上线时间 100% 补齐**：基于 ChuniSupport / Zetaraku / otoge-db / reiwa 与 Wiki 22 代追加日表补全 `history-snapshots.json`（全 22 代 `11,137` 条）与 `deleted-songs-jp.json`（`282` 条）全部缺失 `release_date`，彻底消除 `cg` 查歌卡日期横杠；(3) **官方 HDD 版本称号贴图与日服 X-VERSE-X 进度**：精确裁剪替换全部 63 张官方 `608×74` RGBA 版本称号贴图（含 `9715..9717` 与 `10510..10512` 映射，`themeURL` 升至 `?v=258`），在日服曲库版本进度与 QQ 机器人 `版本称号` 中开放 `X-VERSE-X`（24500）；(4) **群体样本规则放宽**：纳入全部 `json`（含 `hand`/`other` 标签）及非手动/非 CSV 数据源，仅拦截手动传分、`csv` 与重复账号，并完成生产 D1 11 个存量 JSON 源资格回填与自动补样；(5) **去除「制作名片」50 配件上限**：前后端与 `/api/account/profile-card` 全面移除 50 图层截断（云端容量升至 `512 KB` / 请求体 `600 KB`）。新增 `tests/v258-cn140-dates-trophies-samples-card.mjs`。详见 [v258 更新日志](docs/archive/update-logs/UPDATE_LOG_v258.md)。

# v257 · 升级「出勤宾果」工坊（推鸟/鸟加/AJ/理论/OP/Rating/补寸专图、多维筛选排除、黑名单、盘位与多比例响应重构）

2026-12-09。全面重构「互动工坊 → 出勤宾果」模块（无 D1 迁移）：(1) **12 种专图模式与快捷切换**（`src/tierlist-bingo151.js`）：新增推鸟 (SSS)、推鸟加 (SSS+)、推 AJ、推理论值 (AJC)、推 OP 值（遵循同曲最高普通难度 OP 规则，支持综合净增/开荒消倒挂/高分尾差/专消倒挂 4 种子侧重并精确计算预计 `+OP`）、推 Rating / B50 与补寸攻坚专图；(2) **多维筛选、排除与黑名单**：支持 `BAS–WE` 难度多选/排除、定数区间、游玩状态、乐曲种类（仅含/排除）、版本范围（含新曲池 N20）、排除已达成/同曲不重复/排除未解禁/包含删曲/换一批保留锁定格、奇数盘中心格规则、实时候选池计数及持久化单曲排除黑名单；(3) **交互与实用工具升级**（`src/tierlist-bingo151.js`、`src/arcade-core151.js`）：点击格子展开详情操作栏（实时分差/预计 `+OP`/打卡/锁定/按条件换曲/一键拉黑并换曲/自定义编辑含 `99AJ` 与 `OP` 目标/加待打/看谱/曲目详情），新增本地 6 盘位存取、补齐 JSON 导入、整盘未完成一键加待打与升级版高清海报 PNG（圆角卡/难度色带/进度条/BINGO 金线）；(4) **多比例响应与全主题适配**（`src/arcade-hud151.css`）：桌面三区域 Studio 布局 + 宽屏放大、窄屏/手机单栏可折叠筛选抽屉，彻底避免窄屏侧栏溢出遮盖 KPI、胶囊条挤压与复选框字号放大，兼容暗色主题与极简清爽皮肤。新增 `tests/bingo-studio-browser.mjs`。详见 [v257 更新日志](docs/archive/update-logs/UPDATE_LOG_v257.md)。

# v256 · 修复直连与合并源缓存命中读完整 payload 及扩容香港不可变素材缓存至 1.5 GiB / 30 天

2026-12-09。基于 `v255` 香港生产 `traceId` 实测收尾剩余高收益瓶颈（无 D1 迁移，继续暂缓合并 PR #4）：(1) **彻底消灭 `direct` 直连与合并源在个人图片缓存命中时读取完整 `s.payload`**（`src/qqbot132.js`）：在 `qq132Player(..., { metaOnly: true })` 中识别所有参与源均属 `lxns`/`fish`/`direct` 且 `source_tag='cn_arcade'` 的纯国服街机场景（`_allCnArcade`），免除回退全量读盘；对未标注 `jsonCatalog` 的 `json`/`csv` 或混合合并源按 `(sourceId, synced_at, mergeSig)` 在 isolate 内存中缓存 `detectedJp189`，避免重复拉取数 MB `sources.payload`；(2) **扩大香港本地不可变素材 LRU 容量与保留期**（`services/render-node/asset-sync.mjs`、`local-assets.mjs`）：结合全量 `4,318` 张高清谱面约 `2.24 GiB`（10 谱采样均值 `531 KB`）与香港剩余 `16 GiB` 磁盘空间评估，放弃高带宽占用的全量预同步，将磁盘 LRU 上限由 `512 MiB` 升至 `1,536 MiB`、不可变素材 TTL 由 `7` 天延至 `30` 天，稳定容纳全库曲绘（`42 MiB`）与约 `2,800` 张热门高清谱面；(3) 补齐 `direct` + `lxns` 合并源零 `s.payload` 回归断言（`tests/v255-e2e-perf-trace-artifact.mjs`）。详见 [v256 更新日志](docs/archive/update-logs/UPDATE_LOG_v256.md)。

# v255 · 全链路单图延迟系统性性能优化与统一 `traceId` 性能追踪（覆盖全部 13 类出图）

2026-12-09。以香港 2C4G 生产实测基线（覆盖全部 13 类渲染类型与缓存命中/未命中/冷热素材/回收冷启场景）为依据，系统性治理单图端到端响应延迟（不降画质、不破隐私/安全边界，暂缓合并 PR #4）：(1) **全链路统一 `traceId` 与单调时钟分阶段观测**（`src/server.js`、`src/partner-api.js`、`src/qqbot149.js`、`src/render-client.js`、`src/qqbot-render150.js`、`services/render-node/{server,browser-pool,local-assets}.mjs`）：贯通 NoneBot → Cloudflare Worker → 香港 Chromium 渲染服务，区分独占/包含耗时记录 `init`/`authDedupe`/`cmd`/`cacheCheck`/`buildData`/`renderRpc`/`r2Put`/`bodyRead`/`snapshot`/`queue`/`pageReady`/`assetSync`/`chromiumRender`（`catalog`/`prepare`/`draw`/`encode`）/`ipcDecode` 与素材命中统计，绝不记录用户隐私或凭据；(2) **消除香港渲染器 ↔ Cloudflare/R2 ↔ 香港 NoneBot 双程成品图公网发夹传输与同步 R2 阻塞**：渲染服务新增纯内存有界 `MemoryArtifactStore`（48 MiB 上限、60–90s TTL、零落盘、排空清空）与 `X-Render-Response-Mode: artifact-ref` 模式及 `/v1/artifacts/:id`（`X-Artifact-Token` 严格拒绝任何代理转发头仅限本机回环访问，Worker 侧用 HMAC 鉴权在 `ctx.waitUntil` 延迟异步回填 R2，零竞争 12 Mbps QQ 上行），兼容全部既有官方与远端合作方调用；(3) **Worker 侧 D1 与请求体瘦身**：`qq132Player(..., { metaOnly: true })` 与 `qq232LoadSourceMeta` 令个人类出图在缓存命中路径彻底免读数 MB `sources.payload`（`memoizedSourceQueries=0`），未命中路径仅读 1 次并经 `qq255CompactScores` 裁剪 + `CompressionStream('gzip')` 压缩后发送（900 KB → ~45 KB），`song-chart` 跳过无用 `jpCat` 与 `recentConstants`；(4) **香港渲染器与 13 类绘图专项优化**：修复 `AssetSyncer` 每次写盘触发全量 `readdir+stat` 的 $O(N^2)$ 淘汰风暴，为 `LocalAssetServer` 新增 64 MiB RAM LRU、并发请求合并、`Cache-Control: immutable`、`game-chartle` 安全共享谱面缓存与启动目录/曲绘清单预热；`ChromiumRenderPool` 空闲回收后立即后台预热消灭 1.6s 冷启税并跳过同版本冗余 `__dcRenderSyncAssets` CDP 往返；`song-chart`/`song` 素材并行加载、`game-chartle` 记忆化 `chartle-crops151`、`op`/`category` 复用已算 `rows`；(5) **CPU 调度策略**：`ops/hk-renderer/updater.py` 实测 1.0/1.5/2.0 核后升级为 `--cpus 2.0 --cpu-shares 256`，空闲单图可充分利用 2 核同时保障 NapCat/NoneBot 4× 调度优先级。新增 `tests/v255-e2e-perf-trace-artifact.mjs`，无 D1 迁移。详见 [v255 更新日志](docs/archive/update-logs/UPDATE_LOG_v255.md)。

# v254 · 彻底移除 Playwright 默认 `--disable-dev-shm-usage` 根治 `/tmp` 128 MiB 暴涨与 `Target crashed`

2026-12-09。在 `v253` 上线香港实测验收中，新增的 `/readyz` 磁盘遥测直接捕捉到真实生产诱因：连续 4 次无缓存出图即令 `/tmp` 从 `25 MiB` 暴涨至 `80 MiB / 128 MiB`（`+55 MiB`）而 `/dev/shm` 仍为 `0 / 256 MiB`。追查 `playwright-core/lib/coreBundle.js` 证实 Playwright 在默认 `chromiumSwitches` 中隐式强制注入 `--disable-dev-shm-usage`，仅从 `args` 中移除无法生效。(1) **`services/render-node/browser-pool.mjs`**：在 Linux `/dev/shm` 可写且 `>= 128 MiB` 时显式传入 `ignoreDefaultArgs: ['--disable-dev-shm-usage']`，通过检查 `browser.process().spawnargs` 实证生效并在 `/readyz` 与启动日志暴露 `devShmActive`；同步收紧 `/dev/shm`（`< 80 MiB` 可用或 `>= 65%`）与 `/tmp`（`< 40 MiB` 可用或 `>= 68%`）安全回收阈值，确保任何长图突发均有充足共享内存余量且不提高容器限额；(2) **`tests/render-crash-recovery.mjs` 与 `.github/workflows/deploy-prod.yml`**：新增 `spawnargs` 与 `devShmActive` 断言，并将生产发布验收扩展至连续 8 次无缓存短/长图连发（含 388 谱 `LV 13+` 定数表、`LV 14+`、`LV 14`、`LV 15`、双版本曲目与神秘主题），强制校验 `devShmActive=true`、`tmpUsedMb < 64` 与零崩溃。无 D1 迁移，详见 [v254 更新日志](docs/archive/update-logs/UPDATE_LOG_v254.md)。

# v253 · 修复香港常驻 Chromium 渲染进程崩溃与失效页复用故障（/dev/shm 启用、崩溃检测自愈与资源释放）

2026-12-09。根治 `v252` 香港生产渲染服务在成功出图后出现 `Target crashed` 并持续返回 HTTP 500 `RENDER_EXECUTION_FAILED` 的稳定性故障（不提高容器 CPU/RAM/`/tmp`/`/dev/shm` 上限，对 NapCat/NoneBot 零影响）：(1) **根因修复：启用已分配的 256 MiB `/dev/shm` 并禁用冗余 `/tmp` 磁盘缓存**（`services/render-node/browser-pool.mjs`）：原硬编码 `--disable-dev-shm-usage` 导致 256 MiB `/dev/shm` 完全闲置（0/256 MiB），将 Chromium 全部共享内存段、Playwright 配置与 HTTP 磁盘缓存挤入 128 MiB `/tmp` tmpfs，长图高像素渲染期间易触发 tmpfs `SIGBUS`（无 cgroup OOM 且 `memory.events` 全为 0）；现动态检测 Linux `/dev/shm` 可写且 `>= 128 MiB` 时自动启用 `/dev/shm`，并增加 `--disk-cache-size=1`、`--media-cache-size=1`、`--disable-gpu-shader-disk-cache`、`--disable-breakpad`、`--disable-crash-reporter` 等加固参数防止 `/tmp` 膨胀；(2) **完善页面/浏览器生命周期、崩溃检测与自动恢复**（`services/render-node/browser-pool.mjs`、`services/render-node/server.mjs`）：订阅 `page.on('crash')`、`page.on('close')`、`page.on('console')`、`browser.process()` 退出码与受限脱敏 `stderr` 环形缓存；显式跟踪 `pageHealthy`/`pageCrashed` 使 `/readyz` 与 `ensurePageReady()` 绝不复用失效页；扩展致命错误分类（覆盖 `Target crashed`/`Page crashed`/`Browser has been closed` 等）并增加非致命异常后的主动页面存活探针；崩溃时执行带超时与 `SIGKILL` 兜底的完整浏览器重启，在剩余预算内自动透明重试 1 次，空闲崩溃后台主动自愈；按 cgroup v2 `memory.current`、进程树 RSS、`/tmp` 与 `/dev/shm` 占用执行健康回收；(3) **Canvas 与页面缓存资源释放**（`src/qqbot-render150.js`、`src/render-runtime-shim.js`、`src/share-export.js`、`src/profile-card-art.js`）：为 `qq152BrowserSongChart` 补齐 `fitCanvasPixels197` 像素上限并释放临时画布，释放 `mystery` 图层、`drawCardCustomBackdrop236`、`qq164GrayscaleCanvas` 及 `qq150EncodeJpeg` 画布显存，收紧精简渲染页内目录缓存上限（16/8 → 4）；(4) **诊断验收与回归测试**（`src/qqbot149.js`、`src/server.js`、`.github/workflows/{ci,deploy-prod}.yml`、`tests/render-crash-recovery.mjs`）：新增 `/api/qq-bot/diag?render=1&nocache=1` 无缓存真图探测并在生产发布冒烟中强制执行多类短/长图真渲染与资源遥测校验，新增全链路真实 `Page.crash` 故障恢复回归测试（确认日志零隐私/凭据泄露）。无 D1 迁移，详见 [v253 更新日志](docs/archive/update-logs/UPDATE_LOG_v253.md)。

# v252 · 香港常驻 Chromium 独立渲染体系、Scheme A 零 R2 密钥同步、全自动 CI/CD 与 5 项 Worker 请求链路优化

2026-12-09。(1) **同仓独立 Chromium 渲染体系与统一注册表**（`src/render-registry.js`、`src/render-shell.html`、`src/render-fonts.css`、`src/render-runtime-shim.js`、`services/render-node/`）：复用现有 Canvas 2D 引擎构建精简渲染壳与 5 层 12 Mbps 低带宽 Docker 镜像（整包压缩 `397.84 MiB`，普通模板修改增量仅 `232.8 KB`），自动计算 `renderRevision`（与 `protocolVersion` 解耦），落地单常驻 Chromium + 有界队列 + 超时/断连取消传播 + `current`/`previous` 双快照增量热同步，并在香港 2C/4GB 服务器完成 `CHROMIUM_SANDBOX=1` 非 root 全加固实测（13/13 类、12/12 主题、8/8 像素级 MAE=0、25 连发 P50 `1.47s`、峰值内存 `768.7 MiB / 1.5 GiB`、自动切换与失败回滚全绿，NapCat/NoneBot 零影响）；(2) **Scheme A 零 R2 密钥代理与自动化 CI/CD**（`src/render-client.js`、`scripts/release-manifest.mjs`、`scripts/deploy-renderer-coord.mjs`、`ops/hk-renderer/updater.py`、`.github/workflows/{ci,deploy-prod}.yml`）：新增 HMAC 鉴权白名单资源与签名发布清单接口，HK 宿主机与 CI 无需任何 R2 密钥即可实现自动发布、门禁与失败双端回滚；配置 `RENDER_SERVICE_URL` 后直切 HK 渲染且不回退 Browser Rendering；(3) **5 项独立 Worker 请求链路优化**（`src/server.js`、`src/qqbot149.js`、`src/qqbot132.js`、`src/constant-history143-server.js`）：按需数据初始化、D1 源查询去重、落雪别名热路径异步解耦、近 3 代轻量历史定数索引、公共图 Edge Cache 与 `usr-` 个人图 `private` 缓存隔离。修复 `tests/qqbot149-render-browser.mjs` 历史断言并新增 6 项渲染与性能测试，沉淀 `docs/RENDERER_OPERATIONS.md`。无 D1 迁移，详见 [v252 更新日志](docs/archive/update-logs/UPDATE_LOG_v252.md)。

# v251 · 修复外部统计受浏览器 4 小时 HTTP 磁盘缓存污染导致旧版客户端仍搜不出 MATE 曲

2026-12-09。修复 `v250` 上线后老访问端因 Cloudflare 区域默认 `max-age=14400`（4 小时）浏览器磁盘缓存将旧 `v249` 的 512 谱 `/api/community/chunisupport?band=all` 响应直接写入新版 IndexedDB 导致仍搜不出 MATE 曲的问题：`src/community.js` 为 `ensureSupportBand108()` 附加 `&v=<appRevision>-<YYYY-MM-DD>`（按发版修订号与北京时间日期每日自动失效，同步对接每日 00:00 Workflow 刷新）、为 `ensureChunirec108()` 附加 `?v=<appRevision>`，并在 `src/features105.js` 中扩展 `isStaticPath` 兼容带 `?v=` 的外部统计静态缓存键。生产 Worker `5935d1de-3f21-4daf-a95a-481fbec86095`，三端 SHA-256 `91f6a16f49870520b68988dd59583f6c393ea6d7740bb88dcf9123b0ad77fa3f`，无 D1 迁移。详见 [v251 更新日志](docs/archive/update-logs/UPDATE_LOG_v251.md)。

# v250 · 修复外部统计搜不出 MATE 曲目（全量 82 首补齐、跨曲库元信息与别名拼音检索）

2026-12-09。(1) **更新 ChuniSupport 曲目映射**（`src/chunisupport-map.json`）：同步 `static.chunisupport.net/v1/songs.json` 至全量 `1,711` 首日服 MATE 曲（`6,958` 张谱面，补齐 `3078 星界のプレアデス` 等 9 首 11 月下旬新增 MATE 曲，修复单曲实时接口 404 与缺失定数）；(2) **服务端合并 MATE/日服扩展快照并附带曲目元信息**（`src/server.js`、`src/chunisupport-refresh130.js`）：`embeddedChunisupportSnapshot108()` 合并已内置的 `CHUNISUPPORT_EXTRA221`（覆盖率 `512 → 793` 张谱面，覆盖 `82/82` 全部 MATE 曲的 MAS/ULT 及 EXP ≥ 12，同步将每日自动刷新配额槽扩至 `10` 槽），`chunisupportBand107()` 从 `25000` 日服曲库缓存附带 `title/level/artist/note_designer` 并在 ETag 加入谱面数与版本号确保立即失效；(3) **前端国/日服全链路检索与点开详情**（`src/community.js`）：支持使用服务端元信息避免国服曲库下回退为 `曲目 #ID`，补齐 `searchMatch` 兜底对象的 `id` 字段使别名/拼音搜索在国服曲库下对 MATE 曲同样生效，并在国服曲库下点击 MATE 外部统计曲目时按需拉取日服曲库直开详情弹窗。新增端到端测试 `tests/v250-external-mate-search.mjs`。生产 Worker `af3296d3-bccf-4b6a-a17c-81465d47f21e`，三端 SHA-256 `3d43b70920fb0fce14ba7ecfaabd825ffd4fbad3e728984370383c064f2ef814`，无 D1 迁移。详见 [v250 更新日志](docs/archive/update-logs/UPDATE_LOG_v250.md)。

# v249 · 修复企鹅换装「保存装扮」及「同步企鹅装扮」开关未实际写入云端

2026-12-09。修复 `src/penguin-dressup244.js` 与 `src/features.js` 两处误以 3 参数形式调用前台 2 参数 `api(path, options)` 导致实际发出 `GET /api/account/preferences` 而未保存且被旧云端偏好覆盖的问题，改为标准 `api('/api/account/preferences', { method: 'PUT', body: JSON.stringify(...) })` 并移除静默吞错；在 `tests/v245-avatar-perf-penguin-sync.mjs` 补充登录态保存与刷新持久化端到端断言。生产 Worker `d1a137ae-47d6-4cc8-bd1c-b4b80b1d2ce5`，三端 SHA-256 `874c1436cf2001c48f5f6e0f4e04b927a9dbdd70b5dd523edd0d26645166f0d6`，无 D1 迁移。详见 [v249 更新日志](docs/archive/update-logs/UPDATE_LOG_v249.md)。

# v248 · QQ 机器人 Browser Run 无头浏览器保活时间由 5 分钟调整为 10 秒

2026-12-08。将 `src/qqbot149.js` 中 `QQ199_BROWSER_KEEP_ALIVE_MS` 由 `300_000`（5 分钟）降至 `10_000`（10 秒）、热复用窗口 `QQ199_BROWSER_REUSE_WINDOW_MS` 调整为 `9_000`（9 秒），并为 `puppeteer.launch` 增加参数兼容回退兜底，显著减少分散出图后的云端无头浏览器空转计费时长。生产 Worker `503903d4-ad66-4a52-ad5b-ba0348a2e0f1`，三端 SHA-256 `d3b5ede1b4b3b463b6e8653b75ecdea74025fad0c67fa77a70eaed3ef34d9df8`，无 D1 迁移。详见 [v248 更新日志](docs/archive/update-logs/UPDATE_LOG_v248.md)。

# v247 · 修复 Cloudflare 拆包生产环境企鹅字典为空、补齐国服 6 部位中文标题与 avatarCustomise 抓取路由

2026-12-08。(1) **修复 Cloudflare 拆包生产环境企鹅装扮 0 匹配**（`src/direct-sync224.js`）：修正 `getR2RuntimeAsset223` 函数名并新增异步 `ensurePenguinWardrobeLookup245(env, request)`，按 `R2 运行时缓存 → env.ASSETS.fetch('/_bundled/<assetKey>') → R2 catalog-data/penguin-wardrobe244.json.gz → b64` 四级加载 823 件企鹅装扮与 8×8 视觉指纹，彻底解决生产拆包后 `b64` 被移除导致字典为空的问题。(2) **修复云代理与直连脚本企鹅页面抓取及国服 6 部位识别**（`tools/deepchuni-cloud-proxy/{parser.go,scraper.go}`、`tools/deepchuni-sync/collector.js`、`src/features.js`）：新增 `collection/avatarCustomise/` 路径探测并修正兜底循环仅在 `Parts > 0` 时跳出；补齐国服中文标题 **`面孔` / `背部饰物` / `前面饰物`** 与 6 项官方顺序兜底。已现场编译重启腾讯云代理服务器 `129.204.76.64` 生效。新增直接验证 Cloudflare 拆包产物 `deploy/cloudflare/app.mjs` 的回归测试 `tests/v247-cf-split-penguin-sync.mjs`。生产 Worker `7b400ca5-12a6-449c-a664-b7d5a23b721d`，三端 SHA-256 `d1e0d22ff96e45a29dea748e4b980569efefa4ee1c771667b74b396d0a21cc1f`，无 D1 迁移。详见 [v247 更新日志](docs/archive/update-logs/UPDATE_LOG_v247.md)。

# v246 · 云代理热更新与企鹅 8×8 视觉指纹跨语言精准识别、根除手机滑屏闪屏及「获取方式」按钮小卡片

2026-12-08。(1) **修复手机免证书微信直连企鹅装扮未同步 + 跨语言 8×8 视觉指纹精准识别**（`src/penguin-wardrobe244.json`、`src/direct-sync224.js`、`tools/deepchuni-cloud-proxy/{parser.go,scraper.go}`、`tools/deepchuni-sync/collector.js`）：为全量 `823` 件官方企鹅贴图生成精确 8×8 Box-Average 预乘 RGBA 视觉指纹并同步 R2（`rev=5fa5a2450c585d84`）；云代理与 `collector.js` 并发提取首页 `.avatar_group` 7 层图层指纹上传，服务端在 ID/名称未命中或华立中文译名场景下自动按 L1 像素距离精确还原全部 7 部位装备 ID；已现场编译重启腾讯云代理服务器 `129.204.76.64`（`proxy.deepchuni.xyz:8080`）生效。(2) **彻底根除手机滑动角色库卡顿闪屏**（`src/interface85.css`、`src/avatars.css`、`src/avatars.js`）：清除旧 `src/interface85.css` 隐藏的 `.avatar-library-card { content-visibility: auto }` 并强制 `visible`；弹窗高度由 `dvh` 改为稳定 `svh`、强制 100% 实色不透明背景、内部滚动区独立 GPU 层、打开时不自动聚焦搜索框防弹键盘，并精简「全部篇章」零截断。(3) **角色库「获取方式」按钮 + 弹窗内小卡片**（`src/avatars.js`、`src/avatars.css`）：将卡片多行获取文字改为统一「获取方式」按钮，点击在角色库内弹出获取方式小卡片，关闭或按 ESC 仅关小卡片并精确停留在原滚动位置不退回主页。生产 Worker `797305cd-2248-404d-a53e-d2b9df7fbc51`，三端 SHA-256 `87592fae4037fdc60a321955b3a05c39837d49ead0b1a88608d8c10ceb753538`，无 D1 迁移。详见 [v246 更新日志](docs/archive/update-logs/UPDATE_LOG_v246.md)。

# v245 · 根治角色库闪屏与卡顿、修复企鹅默认围巾兜帽与鞋套更名、我的角色/我的企鹅双栏切换及直连同步企鹅装扮

2026-12-08。(1) **彻底解决打开角色库闪屏与卡成 PPT**（`src/avatars.js`、`src/avatars.css`、`src/avatar-domain.js`）：「全部系列」下延迟加载篇章下拉选项消灭 352.5 ms 同步布局尖峰；锁定 `#mascotGallery` 稳定高度（`min(88dvh,780px)`）配独立内部滚动区与底部固定分页、去 `transition: all`、复用 DOM 骨架与渲染签名跳过无变化重建；改用单例 `Intl.Collator('ja',{numeric:true})` 且无搜索词跳过 3,304 项全量 `NFKC`；打开期间行内暂停背景动画避免整页样式失效。4× CPU 降频冷开由 `1,203 ms` 降至 `151–182 ms`、热重开 `34.3 ms`（真实 CPU `< 9 ms`）且零闪屏。(2) **修复默认企鹅未戴围巾兜帽 + 肤色更名为鞋套**（`src/penguin-dressup244.js`、`src/penguin-wardrobe244.json`）：恢复渲染默认服装 `1100001`（围巾）与头饰 `1200001`（兜帽），同步更新 R2 目录并将 `肤色` 统一改名为 `鞋套`（`rev=5c0e04484c8405b9`）。(3) **「我的角色」新增左右双栏「我的角色 / 我的企鹅」**（`src/features107.js`、`src/penguin-dressup244.js`、`src/penguin-dressup244.css`）：在收藏品进度顶栏紧下方增加等宽双栏切换，新增专属「我的企鹅」展示舞台与 7 部位点击直达换装卡片，390px 零溢出。(4) **直连全链路读取企鹅装扮 + 默认开启同步选项**（`src/direct-sync224.js`、`src/server.js`、`src/page.html`、`src/features.js`、`tools/deepchuni-sync/collector.js`、`tools/deepchuni-cloud-proxy/`）：在直连卡片新增默认开启的「同步企鹅装扮」复选框（零 D1 迁移复用 `users.preferences_json.syncPenguinOutfit`），解析 CHUNITHM-NET 企鹅 7 部位并自动同步至「我的企鹅」。新增 `tests/v245-avatar-perf-penguin-sync.mjs`，生产 Worker `9b2b0bde-cfe6-4c1f-a037-1cf9d14243b6`，三端 SHA-256 `635b0798d68e69e2346610b59c1e9b3465dcfc7c06cf026692320062f9fc94ad`，无 D1 迁移。详见 [v245 更新日志](docs/archive/update-logs/UPDATE_LOG_v245.md)。

# v244 · 10/8 后新角色称号全量补齐、全角色获取方式、R2 角色全量迁移与清理、角色库防卡顿修复及 CHUNITHM-NET 同款企鹅换装

2026-12-08。(1) **导入全量 MATE HDD 资源并补齐 2026-10-08 至 12-08 新增角色与称号**：导入 `3,251` 套高清角色（全身/半身/头像）与 `8,216` 条称号，并检索下载 10/8 后官方新增的 30 名角色（`Mate ep. SHADE` マガミ/ハギノ/アカネ様、エイリィ・紅牙・ストレジア、MUSIC DIVER レイラ、`P丸様。` 联动 3 名、`ゲーセン少女と異文化交流` 联动 11 名、`maimai` 2 名、`オンゲキ Chapter7` 9 名）及对应联动任务/角色称号，全站角色库扩至 **`3,304` 名**、基础称号 **`8,239` 条**、称号图鉴 **`2,309` 条**，同步 R2 `catalog-data/`（`rev=e2946a6a2e503f29`）。(2) **R2 旧角色清理与全量三规格 WebP 上传**（`src/avatar-server.js`、`src/server.js`）：批量上传 `11,494` 个 WebP 对象至 R2（`avatars-full-v244/`、`avatars-mid-v244/`、`avatars-head-v244/` 与 `penguin-v244/`，0 失败），零停机上线验证后清理 `5,379` 个旧角色对象（完整保留大肥鹅与压缩包外角色 20 个），大幅降低 SEGA/落雪官网回源请求。(3) **彻底修复角色库翻页与滚动卡顿 + 全角色补齐获取条件与方式**（`src/avatars.js`、`src/avatar-domain.js`、`src/avatars.css`、`src/features107.js`）：列表改用 `512×512` 半身 WebP（`?mid=1`）、移除网格每卡同步 `getImageData` 像素扫描、增加预建搜索索引与筛选缓存、单事件委托与 `contain: layout style paint`（连续翻页均耗 `89.3 ms`）；全库 `3,304 / 3,304`（100%）角色补齐中文「获取条件与方式」(`obtain`) 并支持按获取方式搜索。(4) **工具箱新增「企鹅换装」并接入「我的角色」**（`src/penguin-dressup244.js`、`src/penguin-dressup244.css`、`src/penguin-wardrobe244.json`）：按官方 CHUNITHM-NET `contents.css` 精确还原 272×330（Canvas 2× `544×660`）14 层叠放与 7 大部位 823 件企鹅装扮，支持云端/本地保存（零 D1 迁移）、随机搭配、导出 PNG 及在「我的角色」与「角色库」中选择装扮「我的换装企鹅」并设为主页看板与头像。新增 `tests/v244-avatars-trophies-penguin.mjs`，生产 Worker `5553afbe-878a-4617-ab1a-bd991eb4fe05`，三端 SHA-256 `6071945960c4bd5309d96d293aef7cb2df0d19368f54322dcc42db232e59280a`，无 D1 迁移。详见 [v244 更新日志](docs/archive/update-logs/UPDATE_LOG_v244.md)。

# v243 · 管理后台 QQ 机器人 NapCat 24 小时在线状态与指令调用量联动监控

2026-12-08。(1) **合作方轻量状态上报端点**（`src/partner-api.js`、`src/server.js`、`docs/PARTNER_NAPCAT_API.md`）：新增 `POST /api/partner/v1/status`，复用现有 `PARTNER_BOTS`/后台密钥鉴权与 D1 存储（零 D1 迁移），跳过曲库与拟合定数加载，独立每 Bot `12 次/分` 限流与 `4 KiB` 限制；仅在 NapCat 明确返回 `online=false` 时认定 QQ 离线，将 `good=false`、探测失败与 OneBot 断连记为 `unknown` 并保留 `reason`，服务端心跳超时（默认 `5` 分钟）独立判定 `stale`（失联）；保持旧版合作方插件兼容。(2) **跨实例原子聚合、乱序保护与过期清理**（`src/telemetry222.js`）：状态记录以 `qq_bot_contexts149` 行版本号做 CAS 原子更新并按 `observedAt` 拦截乱序/过旧上报（超前时间戳钳位至 `serverNow` 防后续正常心跳被锁死），按 `[prevAt + staleMs, eventTs)` 精确标记跨槽静默、槽首槽尾、首次接入与当前未结束时段，部分异常不误标整段离线；合作方已执行指令（含群聊与私聊）按单 Bot 半小时原子计数并区分启用前无数据与真实零调用；按槽位/小时节流物理清理过期 `tel222:pc30:*` 与 `tel222:pstat:*` 记录（保护 `tel222:pc30:meta`）。(3) **后台紧凑联动双图卡片与密钥表状态徽章**（`src/admin-ops222.js`、`src/admin73.css`）：在后台「QQ 机器人」页新增支持多 Bot 切换的 48 列半小时共享时间轴联动图（指令调用柱状图 + 在线状态色块 + 固定详情条，桌面悬停/点击锁定与移动 390px 点击锁定零溢出，严格 CSP），并在 API 密钥表同步展示在线状态徽章。新增 `tests/v243-partner-monitor.mjs`，无 D1 迁移。详见 [v243 更新日志](docs/archive/update-logs/UPDATE_LOG_v243.md)。

# v242 · 导出限定「神秘」主题全面重绘（无遮挡咆哮龙虎吐息对波、贯通全图双镭射眼与四圣兽随机入卡）

2026-12-08。(1) **大红大蓝高饱和页游豪奢重绘与去多余文字标注**（`src/share-export.js`）：升级背景、区块牌匾与 24K 鎏金双色宝石框，彻底清除无用文字贴纸与标语。(2) **无遮挡咆哮龙虎细长吐息对波 + 双镭射眼贯通全图**（`src/share-export.js`、`src/qqbot-render150.js`）：精准锚定龙虎张嘴獠牙外缘拉开对波走廊，龙脸与虎脸完整清晰露出不被吐息遮挡；龙口赤红吐息与虎口电蓝吐息细长明显对撞；四枚眼瞳发射四道独立贯通全图底边的红蓝镭射眼激光（不对波、半透明穿透不挡字）。(3) **四圣兽（青龙 / 白虎 / 朱雀 / 玄武）高清图集随机入卡与分数清晰度保护**（`src/assets/theme45/art-mystery-fourbeasts.webp`、`src/theme-assets.json`、`src/share-export.js`、`src/profile-card-art.js`、`src/qqbot-render150.js`）：新增 `/theme/art-mystery-fourbeasts` 在 B50、我的 OP、分数列表与定数表成绩卡中随机呈现四圣兽纯图（无文字标注），压实贴图透明度并为神秘主题 B50 分数/Rating 加浅色描边保证分数文字清晰可读。(4) **QQ 帮助图缓存升级至 `qqbot-help/v242/`**（`src/qqbot149.js`）。生产 Worker `3861c7e7-3525-4e2e-b16b-6c2cf16ec26d`，三端 SHA-256 `b323f2efe001eb25a11e518bddeef39f38ce026d94530b98b1a817d22f8de6bd`，无 D1 迁移。详见 [v242 更新日志](docs/archive/update-logs/UPDATE_LOG_v242.md)。

# v241 · 极简清爽皮肤重构为落雪（Mantine AppShell）左侧菜单布局、去除角色卡片干扰并融合 v240 页脚

2026-12-08。(1) **彻底移除极简皮肤中的角色立绘卡片与移动端空框**（`src/clean-ui174.css`、`src/core-polish198.css`）：隐藏 `#sidebar > .mascot-panel` 与旧护照框并加首屏零闪烁守卫，主页焦点直达玩家资料卡。(2) **落雪同款左侧快速定位菜单栏与移动滑出抽屉**（`src/clean-ui174.js`、`src/clean-ui174.css`、`src/refactor.js`）：采用无克隆、零 `MutationObserver` 的单骨架迁移，桌面端呈现 `56px` 顶栏（含一键浅/深色切换图标）+ 固定 `256px` 左侧导航栏（8 个主页面带 Tabler 图标 + 6 项高频工具直达 + 底部 `切换玩家 / 许愿箱 / 帮助文档` 与色彩/主题切换）；移动端采用单行 `54px` 顶栏 + `☰` 滑出侧栏抽屉，点击导航项自动收起；切回街机 11 主题时完整无损复原 DOM。(3) **聚焦页面层级并清除深色残留**（`src/clean-ui174.css`）：顶条转为当前页标题 + 右侧同步操作单行，合并曲库/定数与删除曲筛选条，清除深色模式下 `#recordsTools` / `#achievementConsole` 残留霓虹边，并完整保留 `v240` 单层公共页脚。新增 `tests/v241-lxns-clean-skin.mjs`，生产 Worker `2d67516f-8dfb-47fd-82d6-df31d7e1ad3e`，三端 SHA-256 `17af46342b8d393594835345af4a9c70a9465d35fb3cc0ed7a18e6ffc07d9e9e`，无 D1 迁移。详见 [v241 更新日志](docs/archive/update-logs/UPDATE_LOG_v241.md)。

# v240 · 公共页脚

2026-12-08。公共页脚改为与上方卡片对齐的单层卡片，站名和 QQ 群文字同排时按基线对齐。保留现有入口及成绩分页。详见 [v240 更新日志](docs/archive/update-logs/UPDATE_LOG_v240.md)。

# v239 · 极简清爽皮肤（落雪 / Mantine 风格重绘）、开关排版修复、站内外统计卡片统一（补齐 FC/AJ 与条件 S+ 3×3）及 OP/底板调研报告

2026-12-08。(1) **修复「极简清爽皮肤」开关桌面/移动端错位**（`src/core-polish198.css`、`src/clean-ui174.js`）：将 `.toolbox-exp-panel174` / `.clean-switch-control174` / `.clean-switch-slider174` 样式从懒加载的 `clean-ui174.css` 迁入首屏核心 CSS，统一渲染自定义滑动开关（消除原生 `<input switch>` 浏览器差异），在全部 11 套街机主题及极简皮肤下桌面端与移动端均保持左文右开关单行对齐、0 溢出。(2) **重构极简清爽皮肤为落雪（Mantine）扁平轻量风格**（`src/clean-ui174.css`、`src/clean-ui174.js`、`src/theme-boot181.js`）：浅色采用 `#f8f9fa` 画布 + `#ffffff` 卡片 + `#e9ecef` 1px 细边框 + Mantine 蓝 `#228be6` 点缀；深色采用 `#1a1b1e` 画布 + `#25262b` 卡片 + `#373a40` 边框；导航改为下划线式标签、顶栏收紧至 48px、工作区顶栏去盒化单行、侧栏收窄至 244px，去除主页嵌套框与厚重阴影，完整保留 5 档静态底板配色与全主题高对比度。(3) **站内统计与外部数据卡片全面统一并补齐 FC/AJ 与 S+**（`src/features.js`、`src/community.js`、`src/core-polish198.css`）：外部数据（`混合统计 / ChuniSupport / chunirec`）与站内统计共用一致的卡片形态、底部彩色评级分布条与 3 列 KPI（含中位数/数据来源）；站内与外部数据均补齐 `AJ以上`、`FC以上` 数量、达成率与进度条，桌面端表格新增 `FC以上` 列及 `AJ/FC 达成率` 排序；修复 `ChuniSupport` 原先截断 `S` 级的问题；`ChuniSupport` 与站内统计显示完整 9 格 3×3（含 `S+`），无 `S+` 数据的 `混合统计` 与 `chunirec` 自动省略 `S+` 并在第 3 行以对称等宽 `AJ以上 + FC以上` 填满 3 行结构。(4) **新增 CHUNITHM 底板 / OP 标准调研与社区推荐方案报告**（`docs/research/OP_POSSESSION_BENCHMARKS_AND_RECOMMENDATION.md`）：完整收录国服 96 位玩家 D1 实证基线、日/韩/台/国际服标准对照、60Hz 与 120Hz 框体差异、数学推荐模型与全部参考来源链接。新增 `tests/v239-clean-skin-and-stats-cards.mjs`，生产 Worker `cbe31520-4544-493c-8369-003ba9e5f3fd`（回滚 v238 `c8e7bb74-4c90-492f-9138-97c78cd49069`），三端 SHA-256 `cb067f6e813585ae3b5ff0750d62c5d39d89f20997c07048942b62c120a44ea5`，无 D1 迁移。

# v238 · 首屏骨架屏防闪烁、编辑资料/角色库/待打/通知/成长/管理员全面紧凑无卡顿、解除源保留历史、年报补全同步与小游戏及 CI 跨平台一致性修复

2026-12-08。(1) **平滑首屏加载骨架屏**（`src/page.html`、`src/core-polish198.css`）：在首字节内联样式与高优先级规则下彻底隐藏 `body.app-loading` 期间泄露的 `#searchRow`、`#dataHealth`、`.record-end` 等未就绪元素，用玩家护照骨架屏替代生硬白框并在就绪后 `160ms` 平滑淡入。(2) **编辑资料卡（`#profileEditor`）重排与零卡顿优化**（`src/refactor.js`、`src/core-polish198.css`）：改为 4 组紧凑卡片 + 吸底保存栏，头像居左、昵称与「角色库 / 上传头像 / 保存」居右（移除原生丑陋文件选择框），底板改为 5 枚可点胶囊 + 静态零动画预览，称号列表默认折叠按需展开彻底消除滑动掉帧。(3) **全局多弹窗紧凑去换行**（`src/avatars.js`、`src/avatars.css`、`src/features105.js`、`src/polish164.css`、`src/lxns79.js`、`src/social100.css`、`src/core-polish198.css`）：角色库首屏免滑即可见 6 名角色，底部分页改为单行并新增「自定义每页条数（12/24/48/96）+ 页码直跳输入」；待打清单 4/5 难度（含 ULT）均强制单行等宽排布；通知中心消除标题与标签间 `-22px` 悬空留白；账号中心「站点管理员」4 快捷入口收口为单行；成长记录与战报折线图起止点与快照行消除多余折行并压缩卡片高度。(4) **解除数据源保留历史同步记录 & 年报补全**（`src/growth79-server.js`、`src/server.js`、`src/open-api228.js`、`src/annual231.js`、`src/features.js`、`src/arcade-core151.js`、`src/games-guess151.js`、`src/games-chartle151.js`）：解除或撤销数据源前自动将 `source_snapshots` 归档至零迁移账号级账本 `growth_arch238:<userId>`，成长记录与 `/api/v1/me/growth` 跨源合并展示永不丢失；年报账本新增不同数据源同步快照明细/累计增量统计（`syncStats`/`syncLog`）及每日三联/无尽小游戏游玩、通关与最高连胜统计（`minigames`）。(5) **默认筛选与工具箱入口**（`src/app.js`、`src/refactor.js`、`src/evolution.js`、`src/features107.js`）：乐曲成绩与分类 OP 每次进入默认全不选筛选 +「OP 构成」不继承旧筛选；工具箱「混合 B50」更名为「自定义分表」并直达 B50 自动展开组合筛选。(6) **CI 跨平台构建哈希一致性与发布冒烟重试**（`scripts/compose.mjs`、`.github/workflows/deploy-prod.yml`）：`compose.mjs` 统一 CRLF→LF 消除 Windows/Ubuntu `appRevision` 偏差，GitHub Actions `Post-deploy Smoke Check` 增加最多 10 次轮询重试。新增 `tests/v238-ux-compact-growth-annual.mjs`，三端 SHA-256 `1b54f20f738d045be296deb5bab32add206b055e71868ebf154484e4aaaca748`，无 D1 迁移。

# v237 · 顶部按钮右对齐、直连源一键拉起微信同步引导、名片工坊单屏紧凑重排

2026-12-08。(1) **顶部「绑定数据源 / 同步成绩」右对齐修复**（`src/core-polish198.css`）：修复移动端 `.workspace-heading > #appearanceBtn + #quickBindTopBtn226` 选择器优先级覆盖 `margin-left: auto` 导致按钮偏向左侧不对称的问题，两枚按钮现统一贴右且等高（`32px`，实测右距 `2px`）。(2) **直连源点击「同步成绩」直达微信链接引导**（`src/refactor.js`、`src/lxns79.js`、`src/core-polish198.css`）：新增 `isCurrentDirectSource237` / `openDirectSyncGuide237`，当当前激活数据源为「直连」时，点击顶栏「同步成绩」、主页「直连更新」或账号中心直连按钮均自动打开绑定弹窗、高亮并平滑定位到「手机免证书微信直连 · 生成微信链接」区域并自动聚焦生成按钮。(3) **名片工坊高度减半、单屏高效排版**（`src/profile-card-maker.js`、`src/profile-card-maker.css`）：合并顶栏为单行（`横幅/海报` + 状态 + 计数）、6 标签收口为单行、移除冗余背景下拉框、桌面主题改自适应双行无截断 / 移动端改为单行横向滑动条、「显示完整档案」收为单行、「套用到导图」由 5 张通栏卡片改为紧凑胶囊两行并与底部 `保存并同步 / 保存 PNG` 合并为统一操作区。390px 手机端弹窗总高由 ~1,480px 压降至 `709px`（零翻页、全屏一镜到底），桌面端 `721px`，`320 / 390 / 1440px` 全视口 0 溢出。新增 `tests/v237-topbar-direct-card.mjs`，三端 SHA-256 `661f23458cf0dd2663e23f969180e7c245227f79e5c27c5e0c4b74f8617b37b0`，无 D1 迁移。

# v236 · 名片工坊全景导图同款重绘、多图按需套用与网页/QQ 机器人云端同步

2026-12-08。全面重构「制作名片」（`src/profile-card-art.js`、`src/profile-card-maker.js`、`src/profile-card-maker.css`）并打通全站个人成绩导图与 QQ 机器人出图：(1) **导图同款横幅默认形态与双比例画布**：制作名片默认改为与成绩导出顶部卡片 1:1 对齐的 `1600 × 360` 全景横幅（默认「沿用底板」完整保留官方银/金/香槟白金/虹底板及 MYSTERY 鎏金框），同时支持一键切换 `1280 × 720` 16:9 海报名片；横幅模式下顶部通栏全景画布、下方双列编辑工坊，移动端吸顶实时预览，`1440 / 390 / 320px` 零横向溢出。(2) **前景/底纹双层叠放**：任意文字、角色立绘与 SEGA 官方配件支持设置「前景 · 卡片上方」或「底纹 · 信息下方」，实现立绘融入铭牌后方且不遮挡文字的高级构图。(3) **按需勾选套用到成绩导图与云端同步（零 D1 迁移）**：新增 `GET/PUT/DELETE /api/account/profile-card`（复用 `qq_bot_contexts149` 前缀 `pcard236:`，无表结构变更）并注入 `/api/session`，支持自由勾选将定制名片套用到 `分表 / B50`、`分数列表`、`我的 OP`、`版本称号进度`、`出勤战报`（网页导出弹窗顶栏同步提供「定制名片」快速开关与「编辑名片」直达入口）。(4) **QQ 机器人实时同步生效与缓存自动失效**：`qq232BuildRenderData` 自动附带用户云端名片、`qq232CacheKey` 纳入名片时间戳与套用目标指纹，网页保存后 QQ 机器人查询 `b50 / fb / fs / op / 版本称号` 即刻展示同一张定制名片。新增 `tests/v236-custom-card-export.mjs`，三端 SHA-256 `e00c8d807558594ba50a32fd143c45c20e2bfff96bd8dd353b8679c40792a51d`，无 D1 迁移。

# v235 · 导出图片白金底改回官方香槟白金，与白银彻底区分

2026-12-07。修复导出图片（个人名片 / OP 报告 / B50 / QQ 导图共用 Canvas）中白金底被冰蓝月光高光冲淡、视觉上与白银底板过于接近的问题：`SHARE_BOARD_STYLES108.platina` 恢复为官方白金香槟配色（象牙白顶 + 淡香槟渐变 + `#d4b970` 香槟金边框），移除 `shareCanvasBoard` 的冰蓝月光叠层，改为暖香槟珍珠高光；共享 `SHARE_BOARD_STYLES108`，网页导出与 QQ 导图同步生效。实测 Canvas 平均色：白金 `[253,244,217]`，白银 `[205,236,251]`，色差 59.7。新增 `tests/v235-platinum-board.mjs`，无 D1 迁移。

# v234 · 修复 Cloudflare 上的 QQ 导图入口

2026-12-07。Cloudflare 静态拆包之后，主页和 QQ 专用出图页统一读取 HTML 静态资源。QQ 渲染页继续并行加载应用与渲染脚本，并按构建版本复用浏览器页面。增加生产打包形态的回归校验。v233 的侧身龙虎与红蓝对波随本次发布。

# v233 · 神秘主题左右对峙与红蓝激光重画

2026-12-07。重画为朝左咆哮的侧身虎，与龙在面板两侧正面对峙。两边从嘴部喷射更粗的红蓝激光，追加分叉电弧、亮边和双色冲击波。沿用紧凑版式，QQ 神秘帮助图使用新缓存。详见 [更新日志](docs/archive/update-logs/UPDATE_LOG_v233.md)。

# v232 · 神秘主题龙虎对波与 QQ 导图提速

2026-12-07。神秘主题的龙虎拉开距离、张嘴对射红蓝激光，光束在玩家面板中间交汇。金箔、火光、金币和龙虎浮雕进入数据卡、分组标题与进度条周围，装饰与标题、页脚共用原有空间。网页导出和 QQ 图片使用同一套画法。QQ 导图并行加载渲染资源、注入所需数据、复用浏览器会话与页面，并按数据版本与档案指纹缓存图片。详见 [更新日志](docs/archive/update-logs/UPDATE_LOG_v232.md) 与 [交接文档](docs/archive/handovers/HANDOVER_v232.md)。

# v231 · QQ 机器人特征反查与本地传分、直连改名与独立使用手册、待打清单按 Rating 反推与对齐精修、年度玩家成长轨迹埋点及图鉴加载更多防跳闪根治

2026-12-07。(1) **称号查询与乐曲情报「加载更多」乱跳/滑屏乱闪根治**（`src/encyclopedia158.css`、`src/polish164.css`、`src/encyclopedia158.js`）：移除折叠以下卡片与 `overflow-anchor: none` 冲突的 `content-visibility: auto; contain-intrinsic-size: auto none auto 82px`（改用 `contain: layout style`），容器恢复 `overflow-anchor: auto`（仅对 `.encyc-loadmore158` 按钮禁锚定），锁定称号图槽固定 `44px` 高度并去掉 `loading="lazy"` 与逐卡 `drop-shadow`；移除点击后的 `btn.blur()` 与 `requestAnimationFrame` 回写，改为同步首张可见卡锚点补偿，桌面 `1440×900` 与移动 `390×844` 连续加载及回滑位移均为 `0px`。(2) **待打清单 UI 精修与按单曲 Rating 反推目标分**（`src/app.js`、`src/features105.js`、`src/polish164.css`）：恢复添加器难度行（`.todo-diff-bar164`）上下垂直间距；将行内自定义编辑区 `<select>` / `<input>` / `保存` / `取消` 统一锁定为同高 `32px` 与一致圆角边框；新增 `minScoreForTargetRating231` 二分精确反推引擎，添加与编辑下拉框均支持选择预设单曲 Rating（`17.00 虹极` / `16.50` / `16.00 虹分` / `15.25 白金`）或自定义单曲 RT，实时换算最低所需分数并以标准 `score` 目标入库，对超定数上限目标明确拦截。(3) **「原生直连」全站改名为「直连」并新增独立直连手册 `/docs/direct-sync`**（`src/direct-sync224.js`、`src/direct-sync-docs231.js`、`src/page.html`、`src/core-polish198.css`、`src/server.js` 等）：全站用户可见文案统一改名（保留 `provider='direct'` 内部标识）；新增严格 CSP 独立手册 `/docs/direct-sync`（外链 `/docs/direct-sync.js`，零内联脚本，3 步上手、方式对比表、UA 自动匹配 5 平台分流配置、微信打开避坑与 FAQ），绑定弹窗直连卡顶栏新增「使用手册 ↗」入口。(4) **QQ 机器人 `cg` 特征反查与 `传分 / update / 撤销传分`**（`src/qqbot-v231.js`、`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/growth79-server.js`、`src/fish-oauth77.js`、`src/direct-sync224.js`）：`cg` 二阶段支持按 `物量 + 歌曲种类`、`物量 + 难度/等级`、`歌曲种类 + 等级`、`物量 + 种类 + 等级` 及 BPM/定数区间免记歌名反查（支持翻页，不干扰原歌名/编号/别名精准匹配）；新增 `传分 / update`（如 `传分 祈 mas 1010000 ajc 白金fch`、`update 混沌 mas 1000000 fc`）与 `撤销传分 / undo`，写入个人 `sources.preferences._scoreOverrides`（零污染全站榜与样本，防低分误覆盖，即时计算单曲 RT / B50 变化、自动核销匹配待打清单，并在下次上游同步达到更高分时自动清理覆盖），同步升级 QQ 帮助长图（`qqbot-help/v231/`）。(5) **玩家年度成长与活跃轨迹采集账本（年报底座）**（`src/annual231.js`、`src/server.js`、`src/features.js`、`src/open-api228.js`）：零 D1 迁移复用 `qq_bot_contexts149`（`annual231:<北京年份>:<userId>`，单户有界 <10KB、5 年 TTL），低频被动聚合登录玩家点击次数、活跃日/24 小时节律、深夜/早鸟时刻、高频查看曲目、常用主题、QQ 指令、同步/传分成长突破与待打完成记录，提供 `POST /api/annual/beacon`、`GET /api/annual/summary` 与 Open API `GET /api/v1/me/annual`。新增 `tests/v231-all-features.mjs`，无 D1 迁移，已部署生产 Worker `a21636f1-a416-4d7b-91ce-16a5996dc6f9`（回滚 v230 `c3c7d5fb-d0ed-4405-85cb-4e65765b7f4e`），三端 SHA-256 `c70a6d35826a95921ffc485fdbe683b403c4f9bd2bcc5f5b32a32eac5c9c4d96`。

# v230 · 开放 API 文档（/api-docs）与全部文档入口双端紧凑排版重构

2026-12-07。彻底修复开放 API 文档页（`/api-docs`）及主站文档入口的乱换行、挤窄折行与裁切问题：(1) **API 文档页排版重构**（`src/open-api228.js`）：移除导致路径列在桌面/手机被压成 48–90px 竖条逐字折行的 `word-break: break-all`，桌面端路径列与权限列单行不折行、宽屏 920px 零横向滚动；窄屏容器基于 CSS `@container (inline-size < 680px)` 自动转为结构化接口卡片并注入字段标签（`参数 / 权限 / 说明`），修复移动网格 `minmax(0, 1fr)` 防止横向溢出；精简左侧 9 项目录全部单行无折行，手机端改为单行横向胶囊条并压缩顶栏至 51px（零省略号）；`Base URL` 与 `Rate Limit` 改为独立栅格分行排版，`POST /api/v1/me/todos` JSON 示例支持按逗号整洁换行。(2) **主站文档入口修复**（`src/interface85.css`、`src/features.js`、`src/core-polish198.css`）：修复移动端页脚 `.footer-actions` 强行不换行导致「使用说明」右侧被裁切的问题，改为居中平衡两行（3+2，0 溢出）；账号中心「开放 API 与个人密钥」卡改用高优先级 `#siteAccountDialog` 样式，彻底修复标题折行、`API 文档 ↗` 按钮被拉宽并带下划线、复选框独立居中悬空及「轮换/吊销」按钮纵向堆叠的问题，适配暗色主题。新增 `tests/v230-apidocs-layout.mjs`（1440×900 与 390×844 双端全绿），无 D1 迁移。

# v229 · 原生直连用户纳入全部站内排行榜与样本统计

2026-12-07。修复原生直连（`provider='direct'`）玩家无法进入 OP / Rating / 角色榜的问题：此前榜单资格集合仅包含 `lxns` / `fish`，直连档案虽已同步成绩、角色等级与样本，却在榜单聚合阶段被过滤。现将 `direct` 加入 `LEADERBOARD_VERIFIED_PROVIDERS`，与落雪 / 水鱼共用同一套真实玩家身份识别（CHUNITHM-NET 好友码）、跨源去重、榜单隐私与样本口径；直连用户的 OP / Rating / 角色榜、单曲榜与站内群体样本统计均按原有规则参与；线上 6 个活跃直连源已验证入榜（OP/Rating 848→854、角色 838→844）。新增 `tests/v229-direct-leaderboard.mjs`（直连用户 OP / Rating / 角色三榜与群体样本均命中），无 D1 迁移。

# v228 · 称号/乐曲情报「加载更多」滚动锁定与增量追加、公开与个人认证 Open API v1 及交互式 API 文档

2026-12-07。(1) **「加载更多」不再弹回顶部**（`src/encyclopedia158.js`、`src/encyclopedia158.css`、`src/refactor.js`）：称号查询与乐曲情报改为仅增量追加新卡片（`insertAdjacentHTML('beforeend')`）并原位更新按钮文字，不再整块重写列表与按钮；滚动容器 `.trophy-scroll158` / `.intel-list-pane158` 改用 `overflow-anchor: none` 锁定视口，配合点击前后恢复 `scrollTop`、弹窗与页面滚动位置，消除 `content-visibility` 重新布局时浏览器滚动锚定造成的跳位；未解禁谱面管理 `opLockLoadMore108` 同步保持滚动位置。实测桌面 1440×900 与手机 390×844 连续两次加载更多滚动位移均为 `0px`（称号 80→180→280、乐曲情报 61→141）。(2) **Open API v1 与个人 API Key 认证**（`src/open-api228.js`、`src/open-api-docs228.js`、`src/server.js`、`src/features.js`、`src/core-polish198.css`、`docs/OPEN_API.md`）：新增 `/api/v1/*` 统一 REST JSON API，提供 17 个公开资源端点（曲库/单曲/别名/拟合定数/全 22 代定数变迁/删除曲/段位/地图/称号/角色/剧情/站内统计/ChuniSupport/Chunirec/排行榜/公开展柜）与发现入口、OpenAPI 3.1 规范；个人接口覆盖账号资料、数据源、成绩、B50、OP、最近游玩、称号、角色、成长与待打清单读写，使用 `dc_api_` HMAC 个人密钥与 5 个只读 Scope + 可选 `todos:write`，支持账号中心一键生成/轮换/吊销、旧密钥即时失效；密钥元数据复用 `qq_bot_contexts149`（零 D1 迁移），公开 60 次/分、个人 120 次/分限流与全接口 CORS，拟合定数接口输出全量 2,651 条两位小数 `site/ext/hyb` 与 `src` 来源掩码；新增严格 CSP 的 `/api-docs` 交互文档与调试器（零内联脚本、30 条规范路径）及 `docs/OPEN_API.md`。新增 `tests/v228-loadmore-and-openapi.mjs`（公开 18 端点、个人认证与 Scope 拦截、密钥轮换/吊销、390/1440 双视口零跳位全绿），无 D1 迁移。

# v227 · 页面零闪烁与滚动性能优化、站内统计数据 R2 预聚合加速及角色剧情全库分章修复

2026-12-07。(1) **页面防闪烁与滚动性能优化（零视觉降级）**（`src/performance104.css`、`src/performance101.css`、`src/interface85.css`、`src/arcade-hud141.css`、`src/features107.css`、`src/evolution.css`、`src/theme-xvx203.css`、`src/theme-*142.css`、`src/theme-*164.css`、`src/performance85.js`、`src/motion89.js`、`src/refactor.js`）：消除桌面吸顶导航/工具条 `backdrop-filter` 帧缓冲回读与 `X-VERSE-X` 全屏固定背景层 `filter` 引发的滑动闪烁和 113–183ms 掉帧尖峰；释放 8 套拆分主题全屏背景层与资料卡光刃的常驻 `will-change`；将乐曲成绩页仍在主线程运行的 `prism-flow68` / `prism-light68` 与主页称号 `trophyPrismFlow108`（`background-position` 重绘）全部升级为纯 GPU 合成器光效（`prism-wash-gpu85` / `trophyGpuSheen227`）；去掉列表曲目 Rank 徽章的逐张 `filter: drop-shadow` 离屏渲染；将离屏（`.offscreen85`）与新增全局被动滑动守卫（`body.is-scrolling227`）由会触发动画归零跳闪的 `animation: none` 改为平滑原地暂停的 `animation-play-state: paused`；修复 `performance85.js` 渲染瞬间先加 `.offscreen85` 导致的 1–2 帧闪动、`motion89.js` 滑动期间反复拆建 SSS/SSS+ 文字流光图层以及 `refactor.js` 响应移动端地址栏显隐纯高度 `resize` 反复重建称号跑马灯的问题；恢复折叠以下长列表（`.scorecard:nth-child(n+13)` 等）的 `content-visibility: auto` + `contain-intrinsic-size: auto ...`（附 `@supports not` 回退）。实测 `X-VERSE-X` 移动端滚动 P95 从 `24.1–84.8ms` 降至 `6.2–8.1ms`，桌面端滚动 0 掉帧。(2) **站内统计数据（`/api/community`）R2 半步精确边界预聚合分桶与非阻塞后台刷新**（`src/community-server109.js`、`src/server.js`、`deploy/cloudflare/workflow-entry.mjs`、`src/features.js`）：此前缓存未命中或任一玩家同步后均会因 `SUM(submitted_at)` 签名失效而在 D1 实时聚合约 79 万行 `sample_charts`（冷查 1.6s–4.3s）；现改为按 `0.1` 精确边界半步分桶（如 `16.50` 与 `(16.50, 16.60)` 分离，77 个分桶约 12.8 万行，单块查询不超限）压缩写入 R2（`statistics/community/buckets-v227-<ver>.json.gz` 与 `latest.json.gz`），Worker 读取后常驻内存 L1 缓存（5 分钟）并在数毫秒内完成任意 `0.1` 步长 Rating 区间 / 段位 / 全量精确合并（零 D1 扫描、与实时 SQL 100% 数值一致）；接入整点 Cron（`0 * * * *`）与 15 分钟非阻塞 `ctx.waitUntil` 后台刷新，延长 Edge 缓存至 `s-maxage=300, stale-while-revalidate=1800`，自定义两位小数兜底查询同步升级为 10 分钟时间窗缓存签名防抖动。(3) **拉尔瓦剧情分章与全 405 篇角色剧情结构排查修复**（`src/chunithm-stories139.json`）：将 `拉尔瓦`（`metaverse/Cross-the-Verse/larva`）原第 5 章内粘连的 `EPISODE6 胜利的突破口`、`EPISODE7 最糟糕，却也是最好的时机`、`EPISODE8 少女的梦坠入大地` 完整拆分为独立第 6/7/8 章并同步索引 `epCount: 5 → 8`；全库扫描一并修复知云云雀第 6 章标题损坏 `<ruby>` HTML 标签、拔示巴/Metaverse异体第 8 章文末空「后日谈」残留标题，以及明坂芹菜 / 月铃白奈多章标题与导语粘连问题。新增 `tests/v227-perf-community-stories.mjs`，无 D1 迁移。

# v226 · 手机免证书微信云端代理方案 B 上线、方案 A 主页与 HSTS 证书修复、分类搜索称号装备器、白金/金与 15.25 Rating 视觉修复及后台原生直连与重复源诊断

2026-12-06。(1) **手机免证书微信云端直连代理方案 B（腾讯云广州轻量服务器 `129.204.76.64` / `proxy.deepchuni.xyz:8080` + 后端一次性票据 + 移动端卡片）**（`tools/deepchuni-cloud-proxy/`、`src/direct-sync224.js`、`src/page.html`、`src/features.js`、`src/core-polish198.css`）：在用户腾讯云广州 Ubuntu 24.04 LTS 轻量服务器独立部署开源 Go 服务 `deepchuni-cloud-proxy`（`systemd` 常驻），采用免 HTTPS 解密 / 免装根证书的 HTTP 入口劫持 + OAuth 回调捕获架构（仅放行 `open.weixin.qq.com:443` 透传、禁止开放代理，拦截 `http://tgk-wcaime.wahlap.com/dc?k=<ticket>` 后于腾讯云大陆 IP 自动完成登录并同源抓取主页资料、好友码、全 6 难度成绩、全角色真实等级与全量称号直推回 DeepChuni）；后端零迁移复用 `qq_bot_contexts149` 新增 10 分钟一次性票据接口 `POST /api/direct-sync/cloud-ticket` 与原子消费换取 15 分钟短期推送令牌接口 `POST /api/direct-sync/cloud-redeem`（兼容 `mode:'direct-cloud226'`）；绑定弹窗升级为「手机免证书微信直连」主卡（一键生成微信链接、复制代理地址 `proxy.deepchuni.xyz:8080`、复制 Clash / 小火箭分流规则）与可折叠方案 A 区。(2) **修复方案 A 个人主页读取与 Windows HSTS 证书信任问题**（`tools/deepchuni-sync/cert*.go`、`proxy.go`、`main.go`、`collector.js`、`prompt.html`、`src/direct-sync224.js`）：CA 升级为 RSA-2048 + `SubjectKeyId`、自定义 90 天叶证书签发器补全 SAN `DNSNames` + `AuthorityKeyId` + 完整证书链、Windows 根证书库改为按确切 SHA-1 指纹核验并自动清理同名旧 CA、上游代理禁止回环（`tr.Proxy = nil`）并提示首次装证后重启 PC 微信彻底根治 `NET::ERR_CERT_AUTHORITY_INVALID` / HSTS 拦截；采集器与解析器修复主页 HTML 首包透传（`/_deepchuni_home`）、转生数 `reborn_count` 持久化、`_01.png` Rating 数字图、`.player_name_in` 昵称优先级、行内 `style` 称号底色与 `equippedCharacterHint`。(3) **ULT 称号粗体修复、白金/金称号强区分、15.25–15.99 白金 Rating 上色与两级分类搜索称号装备器**（`src/features107.css`、`src/polish164.css`、`src/evolution.css`、`src/design-system114.css`、`src/clean-ui174.css`、`src/theme-origin164.css`、`src/theme-star142.css`、`src/player-polish.css`、`src/share-export.js`、`src/encyclopedia158.js`、`src/trophy-picker109.js`）：移除 `font-synthesis: none` 恢复 Android/Windows 下 ULT 称号标准黑体粗字重；将白金称号严格按 CHUNITHM 官方 `honor_bg_platina.png` 还原为高光奶白象牙顶 + 极浅淡香槟底 + 纯白斜光带（`#ffffff→#ffffe2` / `#ffeaa0→#fff3c0`，边框 `#d4b970`），金色称号按官方 `honor_bg_gold.png` 还原为亮金黄顶 + 浓郁深琥珀橘金底（`#fff98a→#ffde26` / `#dc9414→#c97b08`，边框 `#9c5900`），在主页/排行/图鉴/后台/Canvas 导图及装备器色块六处全面对齐并拉开清晰区分度；修复 `src/design-system114.css` 将 `15.25–15.99`（`.rating-platinum`）覆盖为黑灰无色的问题，改为明亮香槟白金金属渐变（深色主题自动切换高光珠光白金，并补齐 `@media (forced-colors: active)` 回退）；个人资料编辑器的「佩戴称号」淘汰扁平长下拉框，升级为与称号查询一致的「先按颜色（含计数）→ 再按官方图鉴分类 → IME 安全实时搜索 + 紧凑视觉铭牌列表 + 实时预览」装备器。(4) **后台原生直连标记与「无 ≥950,000 分有效定数谱面」重复源误报修复**（`src/admin73.js`、`src/admin73.css`、`deploy/cloudflare/admin-console.mjs`、`src/score-server.js`、`src/server.js`）：后台全面补齐 `provider='direct'` 的「原生直连」青绿徽章、筛选标签、概览统计、Rating 分段、CN B50 指标与角色头像提取（不再归为「未绑定」）；群体样本未入池诊断改为对照已入池玩家好友码/账号归属，精准区分「数据源已计入（同账号/好友码已由 @xxx 入池）」「数据源冲突（与 @xxx 重复，仅保留单份有效样本）」与真正无 ≥950,000 分谱面。(5) **Clash/小火箭订阅端点、方案 B 图片称号识别与数据源切换/绑定紧凑重构**（`tools/deepchuni-cloud-proxy/proxy.go`、`parser.go`、`scraper.go`、`src/direct-sync224.js`、`src/trophies109.js`、`src/lxns79.js`、`src/refactor.js`、`src/features.js`、`src/page.html`、`src/core-polish198.css`）：新增 `/api/direct-sync/clash.yaml` 与 `/api/direct-sync/shadowrocket.conf` 及 Clash `CONNECT :80` 隧道支持；修复版本图片称号（如 `Tribute of AMAZON`）佩戴识别与同名不同色称号精准匹配；账号中心数据源卡片「查看」改为「选择 / ✓ 已选择」并压缩为紧凑三列单行操作栏（单卡高度由 ~520px 压至 172px，补齐「原生直连」标签）；编辑资料卡「已绑定数据源」升级为点击即切交互卡；首页顶栏与名片上方新增醒目紧凑的一行快捷切源与「＋ 绑定数据源」入口。无 D1 迁移。

# v225 · 原生直连扒分修复：真实页面逐页采集、图片分数、全量称号与 0 分成绩

2026-12-06。修复 v224 原生直连“提示同步完成但 0 成绩 / 0 角色 / 1 称号”的问题。根因不是 EdgeOne，而是 v224 在微信主页之后改用独立 HTTP 客户端盲抓：只判断响应超过 200 字节、未验证是否成绩页；角色等级读不到默认 1；称号为空时回退主页佩戴称号；最终部分入库仍回报成功。v225 改为在已登录的微信 CHUNITHM-NET 页面内注入 `collector.js`，同源逐页读取 BASIC～ULTIMA、WORLD'S END、角色、称号、名牌版、地图头像与系统语音；代理仅 MITM `chunithm.wahlap.com`，强制 identity 解压并移除 CSP 以注入采集脚本，支持 `_t` CSRF。修复 POST `send* ` 后必须 GET 对应难度页、称号列表改用 `collection/trophy/`、分数图片数字解析与 0 分有效成绩保留。服务端新增逐页完整性 `incomplete`、自动模式 0 成绩拒绝入库、角色等级未知不再伪造 1、收藏品合并与同步摘要。真实微信页面只读检查：成绩 1,810 条 + 10 条 0 分 = 1,820 条，角色 688，称号 1,065，名牌版 79，地图头像 18，异常 0。新增 `tests/v225-direct-collector.mjs`，与 `tests/v224-direct-sync.mjs` 全部通过。另修复 ULTIMA 称号字体：普通 ULTIMA 不再误套用 ALL JUSTICE ULTIMA 的深红白字牌，改回官方香槟白中心 + 纯黑日本语粗体；ALL JUSTICE ULTIMA 保留深红白字专用牌。无 D1 迁移。详见 `docs/validation/v225/direct-sync-check.json`。

# v224 · DeepChuni 原生直连扒分方案 A（免落雪/水鱼）、全角色真实等级与全量称号拥有对比及一键装备

2026-12-06。(1) **DeepChuni 原生直连扒分后端与 CHUNITHM-NET 全页面 HTML 解析器**（`src/direct-sync224.js`、`src/server.js`、`src/growth79-server.js`、`scripts/compose.mjs`）：零 D1 迁移新增 `/api/direct-sync/status`、`/api/direct-sync/token`（HMAC 可轮换 `dc_sync_...` 密钥，吊销即刻生效）、`/api/direct-sync/verify` 与 `/api/direct-sync/push`（支持结构化 JSON、原始 CHUNITHM-NET HTML 及网页多文件直导）；支持解析主页资料（昵称/Rating/等级/段位/装备称号与角色）、好友码、全 6 难度成绩（常规 5 难度 + WORLD'S END，优先按隐藏表单 `idx` 精确匹配杜绝重名撞车）、**全部已拥有角色及每个角色的真实等级（`1..200`）** 与 **全部已拥有称号（自动持久化至 `source_trophies109`）**，无缝接入现有成长快照、单曲榜、群体样本与 QQ 机器人体系。(2) **开源 Go 本机 MITM 同步器 `tools/deepchuni-sync/` + GitHub Actions 自动编译发版**（`.github/workflows/build-direct-sync.yml`）：仅对 `chunithm.wahlap.com:443` 开启本机 MITM（复刻 PC 微信完整 Cookie/Header 与本机家宽 IP，天然通过腾讯云 EdgeOne，其余微信/网页流量全透传），自动生成并安装本机独立 CA 证书、自动启停并回滚系统代理、微信内嵌实时进度条，10 步全量抓取 6 难度 + 全角色真实等级 + 全称号直推 DeepChuni。(3) **前端直连绑定卡片、角色切换真实等级联动与称号图鉴三态拥有对比及一键装备**（`src/page.html`、`src/features.js`、`src/refactor.js`、`src/features107.js`、`src/encyclopedia158.js`、`src/core-polish198.css`）：绑定弹窗新增「DeepChuni 原生直连扒分」卡片（密钥生成/复制、本机同步器下载、CHUNITHM-NET HTML 多文件直导、日/国际服同源直推脚本）；主页与「我的角色」切换至任意已拥有角色时直接展示该角色真实等级（告别非装备角色全显示 Lv.1）；称号图鉴升级为「全部 / ✓ 已拥有 / 未拥有」三态对比与持有统计，已拥有卡片支持直接一键「装备」，个人主页编辑资料开放装备全部已扒取的已拥有称号（含活动/限定称号）。无 D1 迁移，已部署生产 Worker `7b40098c-258b-492c-ab0b-3ee93a799fc7`（回滚 `30a4fced-c326-46be-8964-d1b0065a1704`），三端 SHA-256 `4201225dc4c89856005f57df269a004c200851459f25c6c5640225faa086d255`，并同步推送 GitHub。

# v223 · 乐曲数据全量 R2 热更新、QQ 删除曲查歌与「是什么歌」、折叠筛选与 4-Tab 乐曲详情、全 22 代一体定数轨及后台统计精化

2026-12-06。(1) **乐曲曲库/情报/谱面索引/别名全量 R2 热加载**（`src/r2-catalog223.js`、`scripts/sync-r2-catalog223.mjs`、`src/server.js`、`src/telemetry222.js`、`deploy/cloudflare/admin-console.mjs`、`src/admin-ops222.js`）：将 16 份曲库、日服扩展、历史定数、删曲、谱面索引、谱面定数、情报、称号、曲绘映射与别名数据集压缩上传至 R2 `catalog-data/*.json.gz` 与 `catalog-data/manifest.json`（`rev=aeb628d8dd4017a9`），Worker 运行时自动热加载（60s 清单校验、仅重拉哈希变更分片、失败零降级回退内置表）；后台新增 `GET /api/admin/console/catalog/r2` 与 `POST /api/admin/console/catalog/reload` 及 Cloudflare 面板「曲库数据热加载（R2）」一键刷新卡片，以后只需 `node scripts/sync-r2-catalog223.mjs` 即可更新全量曲库与情报，无需改动 D1 或重新部署 Worker。(2) **QQ 机器人 `cg` 支持删除曲查询 + 新增「xxxx是什么歌」指令**（`src/qqbot132.js`、`src/qqbot149.js`、`src/server.js`）：`cg` / `查歌` / `查谱` / `cf` 全量覆盖日服与国服删除曲（标注 `[已删除曲]` 并补齐定数兜底）；新增自然语言指令 `xxxx是什么歌`（如 `混沌是什么歌`），群聊免 `@` 与 `@` 均直达 `cg` 查歌。(3) **折叠式简洁谱面筛选与 4-Tab 扁平乐曲详情 + 全 22 代一体定数变迁轨**（`src/page.html`、`src/app.js`、`src/features.js`、`src/chunk-loader198.js`、`src/constant-history143.js`、`src/constant-history143.css`、`src/core-polish198.css`、`src/encyclopedia158.css`、`src/clean-ui174.css`、`src/theme-air164.css`）：筛选抽屉收敛为 4 组多开折叠卡（`乐曲等级` 4 列网格、`收录版本`、`乐曲种类`、`细定数·评级·分数·OP`）+ 实时命中谱面数胶囊 + 左右严格对齐粘性顶栏 + 修复移动嵌套滚动盒吞滑动；乐曲详情弹窗（`#detailDialog`）升级为 CHUNITHM 街机双层氛围设计（100% 不透明主题色底板 + 顶部主题棱镜光带 + 一体化曲绘柔焦舞台头图 + 下半区约 13% 极淡当前主题官图底纹 + 主题联动棱镜 4-Tab 分段栏 + 官方难度色不截断切换条 + 删去无意义分差进度条升级为 4 列单行街机评级徽章卡，手机端 100% 全宽贴底抽屉）；谱面筛选将「游玩状态 + 3 态删除曲（不含 / 含删曲 / 仅删曲）」及「单谱 OP 达成率 + OP 倒挂」各自并排合入同一行，彻底消除冗余换行；「谱面定数变迁」取消新框/旧框/全代三态切换，全 22 代（`ORI → MATE`）整合至单条连续横向 SVG 轨道（含双纪元底色、`PL | NEW` 分界虚线与清晰变迁胶囊）。(4) **后台实时流量图例/静态资源细化与 QQ 群聊/指令/长图渲染持久化统计**（`src/telemetry222.js`、`src/admin-ops222.js`、`src/admin73.css`、`src/qqbot149.js`、`src/partner-api.js`、`deploy/cloudflare/admin-console.mjs`）：实时流量补全 `静态资源 / 曲绘`（`#94a3b8`）图例、占比条与「含静态资源/曲绘」开关及中文路由说明，消除无图例灰柱；修复 QQ「长图渲染与耗时」长期为 `0` 的问题，零 D1 迁移复用 `qq_bot_contexts149` 按小时持久化近 7 天分群调用频次表、全指令分布统计、绑定用户明细及 Browser Rendering / R2 命中与平均/P95 渲染耗时。无 D1 迁移，已部署生产 Worker `30a4fced-c326-46be-8964-d1b0065a1704`（回滚 `10a0263b-e9fb-4129-9087-fba8c9a500a5`），三端 SHA-256 `8234e816420618255d893acd2a0ba9b2938cddba5331c1ee31c88193fe9699fb`，并同步推送 GitHub。

# v222 · 落雪同款筛选与智能翻页、合并成长战报与游戏主题战报长图、后台实时监控/别名审计/多管理员/公告名义与 QQ 密钥管理

2026-12-06。(1) **乐曲成绩落雪同款双行筛选与智能翻页**（`src/index.html`、`src/app.js`、`src/features.js`、`src/core-polish198.css`）：新增 `FULL COMBO`（无 / FC / AJ / AJC）与 `FULL CHAIN`（无 / 铂 / 金）双行胶囊多选筛选并与筛选条件标签联动；翻页栏升级为支持 `每页 24 / 48 / 96 / 200 / 全部显示` 切换、直接输入页码自动跳转（回车/失焦）、首末页直达及长列表 `content-visibility: auto` 渲染优化。(2) **合并成长记录与出勤战报 + 可缩放时间轴 + 11 主题游戏战报长图**（`src/features.js`、`src/insights198.js`、`src/server.js`、`src/core-polish198.css`）：将工具箱原「成长记录」与「今日出勤战报」合二为一，打开即见成长趋势曲线与全部同步历史，横轴支持真实时间比例/等距切换、预设范围（7 天/30 天/90 天/全部）、放大/缩小/平移与滚轮缩放；每次历史同步快照均支持一键生成对应战报（新增 `GET /api/sources/:id/growth?kind=report&snapshot=<id>`）；彻底重做 1080px 战报海报 Canvas 渲染，支持全 11 套 CHUNITHM 官方主题视觉风格、官方 SEGA 评级/点灯印章与清晰层次排版。(3) **后台三大监控面板 + 全量乐曲/曲师/谱师/马甲别名审计**（`src/telemetry222.js`、`src/alias-audit222.js`、`src/admin-ops222.js`、`src/admin73.html`、`src/admin73.js`、`src/admin73.css`、`deploy/cloudflare/admin-console.mjs`）：零 D1 迁移新增「实时流量（60m/24h 图表、热门路由、实时请求流）」「QQ 机器人（连通性/Token 一键探活、活跃群/绑定/渲染耗时/R2 缓存消耗）」「Cloudflare 监控（边缘压力指数、延迟/P95、丢包率、D1/R2 延迟与压力诊断）」「别名审计（覆盖全部乐曲及曲师/谱师/马甲群组，支持按别名/拼音/曲师/谱师快搜、按等级/种类/版本筛选、增删改即时生效于 `/api/aliases`）」。(4) **多管理员、账号中心快捷入口、公告发布名义、后台导航重排与 QQ API 密钥管理**（`src/social100-server.js`、`src/admin-social100.js`、`src/social-shared100.js`、`src/partner-api.js`、`src/qqbot132.js`、`src/server.js`、`deploy/cloudflare/admin-console.mjs`）：通过 `EXTRA_ADMIN_USERS` 支持多管理员协作；账号中心为管理员展示快捷入口卡片（直达 `/admin` 及用户/公告/QQ/别名页）；公告发布与编辑支持选择 4 种名义（大肥鹅默认 / 管理员原名 / Avatar 仓库 / 自定义上传 256×256 头像至 R2）；后台导航将「用户管理」提至第 2 栏、「实时房间」右移至操作记录左侧；QQ 机器人控制面板新增授权 API 密钥创建、查看/复制（自动展示现有环境变量密钥及全部后台签发 AES-GCM 加密密钥）、编辑群白名单/私聊权限、启停、轮换与删除，即时生效于 `POST /api/partner/v1/event`。无 D1 迁移，已部署生产 Worker `10a0263b-e9fb-4129-9087-fba8c9a500a5`（回滚 `0a15bda3-4848-425f-861e-63dd174bd1d3`），三端 SHA-256 `9fbb87d179807227f0df08c3042a8df54ffbd5930386a1f70bae5ad8e0393f96`，并同步推送 GitHub。

# v221 修订 · QQ 拟合定数表补齐 WORLD'S END，支持 MAS+ULT+WE 混合

2026-12-06。修复 QQ 机器人 `拟合ds` 对 WORLD'S END 的处理：此前 WE（difficulty 5）在无头渲染层被 0–4 难度过滤，`拟合ds we` 只返回用法，`拟合ds 15 we` 会静默退化为 MAS+ULT。现新增独立 WE 拟合定数表（国服 52 张 / 日服 71 张），支持 `拟合ds we`、`拟合ds we 15`、`拟合ds we 15.0-15.2`、`拟合ds we 站内/站外/混合`；并允许 `mas+ult+we` 混合查询，将 WE 行按拟合定数 0.1 分桶合并进现有定数表。实测 `拟合ds 15.0-16.0 mas+ult+we 日服` 共 240 张：MAS 173 / ULT 28 / WE 39，WE 39 张完整显示曲绘、WE 属性（如 狂☆5）与拟合定数值。同步清理 R2 旧图：`qqbot-constants/fitted-v221/` 1 个、`qqbot/` 12 个，避免命中旧表。已部署 `0a15bda3-4848-425f-861e-63dd174bd1d3`，三端 SHA-256 `89d64407c0dfdac9b3a4c9e4207f1e196758498ac98d6ace25a1e9ff4c0e78bd`，无 D1 迁移。回归 `tests/v209-qq-fitted-and-drift.mjs` + `tests/v221-*` 2/2。详见 `docs/validation/v221/qq-we-fitted-check.json`。

# v221 · 拟合定数引擎重构：每日无状态重算 + R2 熔断发布

2026-12-06。将拟合定数从一次性静态表改为“在线每日重算 + 线下冻结”的 v221 架构：删除曲/历史 WORLD'S END 线下冻结为 `src/fitted-deleted-frozen221.json`（286 删除曲 + 88 历史 WE，共 374 条），`src/fitted-model221.js` 以纯 JS 1:1 复刻 v188 分层 Samejima IRT（PAVA、分段 MLE、校准、收缩、精度加权 hyb），每日 `0 17 * * *` UTC（UTC+8 01:00）只重算 2,277 张在库谱，输出 2,651 条全三元组 `[site,ext,hyb]` 与 `src` 位掩码（`1=HAS_SITE`、`2=HAS_EXT`、`4=OFFICIAL_FALLBACK`）。每日 D1 单条只读 SQL 预分桶为 19 个 `SITE_BANDS` 并只取 10 个整型字段，68,470 行 / 10.9 MB 降至 53,428 行 / 4.45 MB，单次 heapUsed 55.1 MB；删除曲 `n>=10` 的 `hyb` 对最后已知官方 MAE 降至 0.107（旧 v208 0.232）。R2 使用 `statistics/fitted-constants/latest.json.gz` / `prev.json.gz`：先备份 prev 再写 latest，发布前执行总谱面数 ≥2500、在库 ≥95%、0 重叠、0 标量、0 NaN、值域/`src` 全合法及 374 条冻结条目字节级不变等 fail-closed 断言；chunisupport 读取失败时保留静态/上一版 `ext`，不降级 v206。新增 `statistics/chunirec/snapshot.json.gz`（3,383 行 / 160,376 B）与 `/api/fitted-constants`（max-age=600）；前端 DOM ready 异步拉取并静默回退内置表，Worker 在 QQ/社区/目录/公开接口/页面请求前统一 `ensureLiveFittedConstants188(env)`。QQ 拟合定数整图缓存前缀升至 `qqbot-constants/fitted-v221/`，避免命中 `fitted-v209/` 旧图导致“拟合定数没变”。4 处消费端按 `src` 区分“站内+站外 / 仅站外 / 站内实测(删除曲) / 官方兜底”，`src=5` 不再误判 extOnly。无 D1 迁移。部署 Version ID `442b9924-03d1-4e38-b1c2-32c978641ebf`（回滚 `6b5eff15-3062-4a93-add8-7d80e398c520`），本地三端 SHA-256 `7aec4bd04868dacd0d7e8443d8e4173df04843a85db7af0f1c4660c889ef7233`；8 组拟合验收 + 4 组定向测试全绿。详见 `docs/validation/v221/fitted-online-check.json` 与 `audit/fitted-constants-v221/03-validation/PHASE2_PREDEPLOY_FIX_REPORT.md`。

# v221 · QQ 机器人「同步」指令 + 每日清理 24 小时前的动态图

2026-12-05。QQ 机器人新增 `同步` / `同步成绩` / `刷新` / `sync` 指令：默认刷新当前数据源，`同步 2` 刷新指定编号，`同步 全部` 刷新全部可同步数据源；文件导入（CSV/JSON）会提示重新导入。命令复用网页同一 `syncSource79` 引擎，包含 OAuth 续期、并发锁、成绩快照、单曲榜、群体样本、待打清单与自动解禁，并回复 Rating / OP / 新增 / 更新条数。群聊免 `@` 常用词与帮助图同步更新（`qqbot-help/v221a/`）。每日 04:00（UTC+8）Cron 清理 `qqbot/` 下超过 24 小时的动态图片。未改动拟合定数每日重算与 `src/fitted-constants188.json`，拟合表仍为 v208 2,651 条；无 D1 迁移。修复群聊免 `@` 发「切源 水鱼 / 数据源 / 合并源 1+2」无响应：`qq195AllowBareGroup` 原先只放行「切换数据源 / 选择数据源 / 合并数据源 / 多源合并」，现补齐「切源 / 选源 / 换源 / 合并源 / 合源 / 多源」与「数据源」。详见 [v221 更新日志](UPDATE_LOG_v221.md)。

# v220 · 新增 NapCat / NoneBot 合作方机器人网关（复用官方机器人全部命令与出图）

2026-12-05。新增 `POST /api/partner/v1/event` 合作方网关：NapCat + NoneBot 机器人只需把群/私聊消息转发到该接口，即可复用官方机器人的全部命令解析、账号绑定、猜歌/群榜/群设置与 Canvas 长图渲染；返回 `{reply:[{type:"text"|"image"}]}`，图片由现有渲染器生成并写入 R2。使用 `PARTNER_BOTS` Secret 按 botId 鉴权，支持群白名单、每人/每群限流、消息去重，不落聊天正文。绑定仍走网站 `/qq-bot` 的 8 位码。无 D1 迁移。详见 [v220 更新日志](UPDATE_LOG_v220.md) 与 [合作方 API 文档](docs/PARTNER_NAPCAT_API.md)。

# v219 · 「今日出勤战报」MVP 改为单曲 Rating 最高的谱面

2026-12-05。战报 MVP（列表 ★ 与 1080px 长图 Spotlight）不再取「推新 Rating 增幅最大」的首项，改为取该次同步记录中**单曲 Rating 最高**的谱面；同 Rating 时按定数、分数降序。实时同步 diff 与云端最新快照两条路径口径一致。详见 [v219 更新日志](UPDATE_LOG_v219.md)。

# v218 · 出勤战报仅统计最近一次同步记录、修复工具箱重复称号查询/乐曲情报入口

2026-12-05。「今日出勤战报」改为从本站「最近一次同步记录」读取完整变化谱面（`/api/sources/:id/growth?kind=latest`），不再使用页面缓存 diff 或当前高光前 6 首兜底；战报列表、KPI 与 1080px 长图严格只包含该记录中的新增/变更谱面（首次基线不计新增）。同时修复工具箱「称号查询」「乐曲情报」各出现两次的问题（统一使用 `trophyGuide158` / `songIntel158` 懒加载入口，百科全书分片不再重复注册）。详见 [v218 更新日志](UPDATE_LOG_v218.md)。

# v217 · 历代定数档案署名与搜索筛选清晰度

2026-12-04。歌曲详情的「谱面定数变迁」在新框、旧框及全 22 代视图下共享「CHUNITHM 历代定数档案」链接。全站搜索框、数值输入与下拉框采用清晰的不透明底色、边框及聚焦提示，乐曲成绩和计算器的主搜索增加放大镜。详见 [v217 更新日志](UPDATE_LOG_v217.md)。

# v216 · 补全 CHUNITHM 全 22 代历史定数与轨迹、重构双纪元+里程碑+全代矩阵 UI，并实现全站 3,195 角色 100% 高清全身立绘覆盖

2026-12-04。(1) **全 22 代定数补全与全代轨迹纠偏**（`scripts/import-all-constants216.mjs`、`src/history-snapshots.json`、`src/domain.js`、`src/refactor-domain.js`、`src/qqbot132.js`、`src/qqbot149.js`）：参考 `unknnownnn003/chuni-const` 新增 `ORIGIN (10000)`、`PLUS (10500)`、`AIR (11000)`、`AIR PLUS (11500)`、`STAR (12000)`、`AMAZON (13000)`、`CRYSTAL (14000)`、`PARADISE (15000)` 全部 8 个历史版本定数；补齐 `STAR+`/`AMZ+` 全部 51 条未知定数、`#723 GO`、`LUMINOUS (22000)` 缺失 485 谱、`VERSE (23000)` 缺失 393 谱、`X-VERSE-X (24500)` 末期 14 谱并按 HDD 实测修正 9 处误差，全 22 代合计 81,364 谱（`10000–24500` 全部 21 代 0 未知）；全站定数版本下拉升级为 `<optgroup>` 三段分组，QQ 机器人全量支持 22 代；(2) **高效紧凑 22 代定数轨迹 UI**（`src/constant-history143-server.js`、`src/constant-history143.js`、`src/constant-history143.css`）：淘汰 22 列冗长横条，升级为「变迁里程碑条（自动合并同定数连续版本）+ 三态分段切换器（`新框 NEW–MATE` 独立 Y 轴 / `旧框 ORI–PL` 独立旧定标 Y 轴 / `全22代速查` 5×2+6×2 免滚动紧凑矩阵）」，全 11 主题与简洁暗色适配，桌面/390px/320px 零溢出；(3) **补齐全部 2,523 张官方 HDD 全身立绘，全站 3,195/3,195 角色 100% 覆盖**（`scripts/sync-hdd-fullbody216.py`、`src/avatar-catalog.json`、`src/avatar-server.js`、`src/server.js`、`src/avatars.js`、`src/app.js`）：将 `avatar-fullbody` 全部 2,523 张 `1080×1080` PNG 压缩为 269.3 MB 透明 WebP 上传至 R2 `public-assets/avatars-full-v216/`（与 `avatars-head-v2/` 官方 128×128 大头严格隔离），全库 0 遗漏。无 D1 迁移，已部署生产 Worker `01945a86-e52d-4600-8810-7e426af45e3f`。[更新日志](UPDATE_LOG_v216.md) · [交接与验证](HANDOVER_v216.md)

# v215 · 清空 OP 定数范围默认预填、紧凑重构「上榜设置」弹窗并替换桌面 Avatar 丑陋椭圆圈为街机立牌展台

2026-12-04。(1) 清空 OP 进度图「定数范围」输入框默认 `14.5 / 15.2` 保持空白，输入后即自动生成；(2) 重构「上榜设置」弹窗（`#leaderboardSettings`），以 42px 一体化 3 段分段器取代臃肿圆圈单选卡，整体高度由 ~490px 压缩至 `339px`（全 11 主题与暗色适配）；(3) 移除桌面端侧栏 Avatar 背后的倾斜椭圆形圆圈（`.partner-orbit`），升级为 CHUNITHM 街机棱镜角标 + 柔和斜光 + 亚克力立牌底部微光底座线。无 D1 迁移，已部署生产 Worker `397d3782-d51c-422c-ab90-9162bb48bf23`。[更新日志](UPDATE_LOG_v215.md) · [交接与验证](HANDOVER_v215.md)

# v214 · 重构「导出 OP 进度长图」为外露 7 维一键切换栏（0 省略号 + 定数范围醒目直达）

2026-12-04。针对 OP 导出弹窗分类藏在下拉框、移动端出现省略号的问题，将「报表类型」升级为顶部外露 7 维一键切换栏（`总览 / 按等级 / 按定数 / 按种类 / 按版本 / 单等级 / 定数范围`，桌面单行 7 列、手机 4×2 规整矩形且 `定数范围` 占 2 格），精简 `全部难度 / 计入 OP / 全谱面` 彻底消灭全部省略号，并将定数范围/指定等级整合进底栏左侧（桌面总高 `144px`，0 溢出）。无 D1 迁移，已部署生产 Worker `652aa919-8fd6-4554-beeb-9fba25c167a4`。[更新日志](UPDATE_LOG_v214.md) · [交接与验证](HANDOVER_v214.md)

# v213 · 支持导出指定定数范围内计入 OP 的进度长图与逐谱 OP 图（网页超紧凑零增行 + QQ `op 14.5-15.2` / `fs 14.5-15.2 op`）

2026-12-04。(1) 网页端「导出 OP 进度长图」新增「指定定数范围 OP（自定义）」模式（如 `14.5 – 15.2`），严格按「玩家 OP 构成」仅统计计入 OP 的代表谱面并输出 6 档总览与逐 0.1 细定数进度长图，同步收紧为桌面 3 列/移动 2 列零冗余换行排版；(2) 网页端「分数列表导出」在底栏零增行并入 `[☑ 仅计入 OP]`，可结合任意定数范围导出逐谱 OP 图（自动剔除同曲非 OP 代表谱面，头部与每段展示范围 OP% 及实得/上限 OP，单谱卡片标注 `OP`）；(3) QQ 机器人同步支持 `op 14.5-15.2`（含免 `@`）与 `fs 14.5-15.2 op`。无 D1 迁移，已部署生产 Worker `6ba23bfe-4335-466a-a1bb-892be9766dec`。[更新日志](UPDATE_LOG_v213.md) · [交接与验证](HANDOVER_v213.md)

# v212 · 从 CHUNITHM Story Wiki 补全 52 个觉醒/变身角色高清全身立绘（全站全身立绘增至 712 项）

2026-12-04。全量排查 `chunithmstory.miraheze.org`、`gamerch.com`、`wikiwiki.jp` 与 `fandom`，从 `chunithmstory.miraheze.org`（`static.wikitide.net`）精准匹配并升级 **52 个**原仅 128×128 大头的觉醒/变身角色为 `1080×1080` / `2160×2160` 高清透明全身立绘（如 `シズマ／コンチェルト・ヴァイセ`、`フィーネ／本気モード！`、`神殿騎士 アルマ`、`楽園の破壊者バテシバ`、`ミスラ・テルセーラ／楽園の救世主`、`リンネ／innocent freak`、`アストル／Crimson Fury` 等，全站全身立绘 `660 → 712`）；升级 `src/avatar-server.js` 独立 R2 命名空间 `public-assets/avatars-wiki-v212/` 与规范 `User-Agent`，实现图鉴全身立绘与主页/排行榜 `128×128` 官方大头头像完全分离（前端升至 `/api/avatars?v=212`）。无 D1 迁移，已部署生产 Worker `9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`。[更新日志](UPDATE_LOG_v212.md) · [交接与验证](HANDOVER_v212.md)

# v211 · 根治 Android Chrome 顶部地址栏触发的背景底图上下跳动、角色库彻底去重并按官方版本归类（3,195 项含 660 全身立绘）

2026-12-04。(1) 将 `.xvx-scene` 从 `top: 0` 改为 `top: auto; bottom: 0; height: 100lvh; background-position: center bottom;` 锚定手机物理屏幕底边，根治 Android Chrome 上下滑地址栏显隐时背景底图上下 56px 漂移；(2) 彻底去重角色库：将 184 个原有 `gameId: null` 的 SEGA 官方全身立绘（如 `七海 あおい＆高砂 瑞穂／バレンタインメモリー` → `#8970`）直接绑定 HDD `gameId`（既保留全身立绘又自动拥有官方大头头像），新增 3 位 MATE ep. V SEGA 官方全身立绘（`マガミ / ハギノ / アカネ様`，全身立绘总计 `660` 项），取消多余 `jp-limited / jp-new` 分类，将 1,552 个唯一新增 HDD 角色按实际首发版本归入现有官方系列，定版 **`3,195`** 项（`/api/avatars?v=211`）。无 D1 迁移，已部署生产 Worker `9c55d330-9aa3-4423-a156-458acf595e86`。[更新日志](UPDATE_LOG_v211.md) · [交接与验证](HANDOVER_v211.md)

# v210 · 修复全主题长列表滑动背景漂移、扩充 1,737 个日服限定与绝版联动角色（总计 3,377）及大头头像持久化

2026-12-04。(1) 修复全 11 套主题在「分类 OP / 乐曲成绩」上下滑动时背景板跟随滚动、缩放与漂移问题（`src/polish164.css` 锁死 `.xvx-scene` 为恒定 `100lvh` 固定层、去除 `filter` 离屏合成瓶颈与伪元素漂移动画，桌面/移动端滚动 `0px` 偏移）；(2) 扩充 **1,737** 个经 `200 OK` 实测核验的 CHUNITHM HDD 日服限定与绝版联动角色（含 `神尾 観鈴 #900`、AIR、魔法少女小圆、物语、命运石之门、进击的巨人、龙女仆、五等分、红烧天堂、彩绿 オンステージ！！ 绝版形态等，角色总库 `1,640 → 3,377`），均配备 `128×128` 官方大头头像并双写 R2 `public-assets/avatars-head-v2/`（主页头像、排行榜头像与全站导图无缝支持，前端升至 `/api/avatars?v=210`）。无 D1 迁移，已部署生产 Worker `e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`。[更新日志](UPDATE_LOG_v210.md) · [交接与验证](HANDOVER_v210.md)

# v209 · 网页与 QQ 上线紧凑拟合定数表/拟合分数列表、修复 QQ 曲库主题乱飘与 164 首 WE #8xxx 曲绘标题缺失

2026-12-04。(1) 网页端「导出定数表」与「导出分数列表」在底栏零增行加入 `[☑ 拟合定数]` 与 `混合/站内/站外` 下拉（按 0.1 分组、组内从左到右按小数点次位降序 `.x9→.x0`，卡片标注两位拟合定数，桌面/移动零冗余换行）；(2) QQ 机器人新增 `拟合ds / 拟合定数表 / ds 15 拟合 / 拟合fs / 拟合分数列表 / fs 14+ 拟合` 指令（支持免 `@` 与独立 R2 缓存 `qqbot-constants/fitted-v209/`，帮助图升至 `qqbot-help/v209/`）；(3) 根治 QQ `fs/fb/b50` 曲库与主题乱飘（修复 `detectedJp189` 误将 13 首仍在日服在库的国服删曲当日本独有、重构 `fb` 位置无关参数提取、修复 `shareExportModel` `options.region` 透传与无头渲染上下文隔离）；(4) 补全 164 首历史/水鱼 WE 元数据（`fitted-constants188.json` `wm` 映射），彻底修复 `WORLD'S END #8xxx` 标题、属性星级与原曲曲绘灰盘。无 D1 迁移，已部署生产 Worker `302db3e9-a430-4003-bfe7-b94fddbf9330`。[更新日志](UPDATE_LOG_v209.md) · [交接与验证](HANDOVER_v209.md)

# v208 · 基于站内 D1 真实分层玩家样本重算 107 张删除曲拟合定数（分档陈旧去偏 + 经验贝叶斯收缩）

2026-12-04。针对 `v206` 多数删除曲仅沿用官方定数的问题，在未开代理情况下直接基于 DeepChuni 站内生产 D1 `leaderboard_charts107` 关联 `samples.rating_band` 真实分层成绩（1,794 张锚定谱训练多阈值岭回归 + 分档陈旧成绩去偏 + `k=18` 经验贝叶斯收缩），升级全部 **107 张**有真实站内成绩的删除曲拟合定数（如 `2391:3 刃渡り2億センチ 14.60→15.03`、`2039:2 ]-[|/34<#! EXP 14.00→14.44`、`2039:3 MAS 14.90→14.77`、`2481:3 Love Cheat! 13.60→13.10`、`2464:3 Sad Creature 12.90→13.37`、`2173:3 怪物 12.50→12.83` 等），无样本旧框体删曲保留 PAVA 现代标尺平移，既有在库与 WE 条目零改动。无 D1 迁移，已部署生产 Worker `a311d85e-832d-4a3a-aba2-acd042556601`。[更新日志](UPDATE_LOG_v208.md) · [交接与验证](HANDOVER_v208.md)

# v207 · 修复 74 张国服谱面（含《創造》《祈》《DA'AT》《神鳴》）站内拟合缺失、还原 X-VERSE-X 恢宏单字母 X 水印并为演示档案补齐 WE 成绩

2026-12-04。(1) **修复 74 张国服在库谱面缺失「站内」拟合定数**（`src/fitted-constants188.json`）：排查确认 `v188` 打包时将 `站内===站外===混合` 精确相等的国服谱面折叠为单个标量导致 `extOnly: true`（误标「仅日服 · 站外统计」且缺站内读数），逐条核对站内表还原全部 74 张（含 `2461:3 《創造》 15.12`、`1086:3 祈 15.57`、`2241:3 DA'AT 15.60`、`2838:3 神鳴 15.46`、`219:3 玩具狂奏曲 15.44`、`2161:3 POTENTIAL 15.41`、`63:4 Gate of Fate ULT 15.19` 等）为标准 `[site, ext, hyb]` 三元组，严格保留 431 张真日服独有 `extOnly` 谱面；(2) **还原 X-VERSE-X 恢宏单字母 `X` 水印比例与偏移**（`src/theme-xvx203.css`）：恢复与 `MATE` `M` 完全一致的 `clamp(260px, 35vw, 460px)`、`right: -0.06em`、`top: -0.07em`、`rgba(14,165,233,0.145)`、`text-shadow: none`；(3) **演示档案全面补齐 WORLD'S END 游玩成绩**（`src/refactor-domain.js`、`src/refactor.js`、`src/evolution.js`）：为全部 8 档演示玩家生成贴合段位的 WE 成绩（国服 52 张 / 日服 71 张，不影响常规 OP 与 Rating），方便直接预览 WE 成绩、拟合定数与拟合 B50「终末」标签。无 D1 迁移，已部署生产 Worker `b84a77e3-e43e-4744-8aca-afa38a6315a2`。[更新日志](UPDATE_LOG_v207.md) · [交接与验证](HANDOVER_v207.md)

# v206 · 补全全部删除曲现代标尺拟合定数（2,651 条）、拟合 B50 自动纳入 WE（「终末」）与删除曲（「删曲」）并彻底统一 X-VERSE-X 亮色冰晶风格与标准 X 水印

2026-12-04（含 `v205` `69e39de3-a8fd-4132-b67f-38d9fc829ca0`）。(1) **X-VERSE-X 主题风格与全站其余 10 套官方主题彻底统一**（`src/theme-xvx203.css`）：去除深海军蓝按钮，改为与 `CRYSTAL / MATE / LUMINOUS / SUN / NEW` 一致的亮色冰晶青绿高光主按钮（深海蓝高对比字 `#0c2448`）与亮色磨砂 `X-VERSE-X` 徽章，`X` 水印位置、字号、色度与无投影风格严格对齐全站标准；(2) **全部 306 张历史/在库 WE 多级兜底拟合与拟合 B50 纳入「终末」标签**（`scripts/backfill-legacy-we-fitted204.mjs`、`src/fitted-constants188.json`、`src/domain.js`、`src/features107.js`、`src/app.js`、`src/chart-viewer151.js`、`src/share-export.js`）：拟合表新增紧凑 `wo`（290 键）/`wt`（295 键）索引实现 `id:5 → 原曲ID+属性 → 原曲ID → 曲名+属性 → 曲名 → 星级先验` 多级 100% 命中（覆盖 `Air [狂☆4] 15.25`、`Gate of Fate [改☆3] 15.12 / [敷☆4] 15.47`、`《本能》 ～ ReCoda [半☆3] 15.16` 等全部 306 张 WE），拟合 B50 自动纳入 WE 并展示专属紫玫「终末」徽章与独立占比段；(3) **补全全部 286 张删除曲现代标尺拟合定数并自动纳入拟合 B50（「删曲」标签）**（`scripts/backfill-deleted-fitted206.mjs`、`src/fitted-constants188.json`、`src/domain.js`、`src/features107.js`、`src/app.js`、`src/encyclopedia158.js`、`src/polish164.css`、`src/share-export.js`、`src/qqbot132.js`）：覆盖 282 首日服削除曲与国服/国际服删曲（132 张旧框体删曲按 1,602 对 PL→MATE PAVA 平移表校准至现代标尺，全表 `2,365 → 2,651`），网页与 QQ 拟合 B50 自动纳入删除曲并展示暖灰金「删曲」徽章与独立占比段，严格不打干货/水分标签。无 D1 迁移，已部署生产 Worker `4737f61a-852d-4530-a453-f4f4c713bf8c`。[更新日志](UPDATE_LOG_v206.md) · [交接与验证](HANDOVER_v206.md)

# v204 · 重做 X-VERSE-X「苍穹棱镜晶银」豪华主题、修复暗色主题每日挑战/顶栏/待打空状态、精简 B50 导出、拟合四档干货水分、分数列表官方贴图去留白及补全 88 张历史 WE 拟合定数

2026-12-04。(1) **X-VERSE-X「苍穹棱镜晶银」豪华街机主题重做**（`src/theme-xvx203.css`、`src/share-export.js`、`src/theme-assets.json`）：回归官方 XVX 蓝天云景主背景，去除偏粉底色与塑料感渐变按钮，统一双层晶边半透明卡片、加回倾斜蚀刻 `X` 水印标识并采用深蓝宝石珐琅金属主按钮；(2) **修复 `ORIGIN`、`PARADISE LOST`、`STAR` 暗色主题两处显示问题与待打清单空状态**（`src/arcade-hud151.css`、`src/theme-origin164.css`、`src/theme-star142.css`、`src/design-system114.css`）：小游戏「每日挑战」卡片与三项子卡全面暗色高对比适配，修复 `ORIGIN` 移动顶栏 `DeepChuni` / `ORIGIN` 徽章过暗与滚动透底，彻底消除待打清单空状态白底白字；(3) **精简「导出分表（B50）」弹窗**（`src/share-export.js`）：去除「版式模板」与多余选项，强制固定 `1920px · 5列经典`，仅保留上方主题风格 + 定数版本 + 分表方式；(4) **升级拟合定数四档高醒目标记**（`src/domain.js`、`src/app.js`、`src/features107.js`、`src/polish164.css`、`src/share-export.js`）：升级为 `干货`红（`≥+0.10`）/ `偏硬`黄（`+0.05~+0.09`）/ `偏水`绿（`-0.09~-0.05`）/ `水分`蓝（`≤-0.10`）与 5 段占比条，网页与导图口径一致；(5) **分数列表导出图改用官方评级与点灯贴图并去留白**（`src/level-export99.js`、`src/share-export.js`、`src/qqbot-render150.js`）：预载官方 SEGA 贴图并排布于曲绘正下方/分数正上方（彻底不挡人物面部），压实 `cardHeight: 216→198` 消除曲绘与分数间多余白行；(6) **补全 88 张水鱼/历史 WE 拟合定数并修复 QQ 查歌 WE 命中**（`scripts/backfill-legacy-we-fitted204.mjs`、`src/fitted-constants188.json`、`src/qqbot-render150.js`、`src/qqbot132.js`）：结合 15 份 Wayback chunirec 归档补全 `8087 Air (15.25)`、`8196 Gate of Fate (15.12)`、`8229 《本能》 ～ ReCoda (15.16)` 等 88 张历史 WE（WE 79→167，全表 2,277→2,365，既有条目零变动）并修复 QQ `cg` 查歌 WE 拟合定数 ID 传入。无 D1 迁移，已部署生产 Worker `914c0919-fd51-4712-bad7-5a7aafefdd0c`。[更新日志](UPDATE_LOG_v204.md) · [交接与验证](HANDOVER_v204.md)

# v203 · 移除「【虹极】」星标并居中对齐 Rating、全面重做 X-VERSE-X「棱镜苍穹」美术主题

2026-12-04。(1) **去掉 Rating 上方「【虹极】」旁的星星并居中对齐**（`src/app.js`、`src/design-system114.css`）：移除 `★1 / ★2 / ★3` 上标与字距偏移，双端实测 `【虹极】` 与下方 Rating 居中对齐（误差 `≤ 1.5px`）；(2) **全面重做 X-VERSE-X 美术主题**（`src/theme-xvx203.css`、`scripts/compose.mjs`、`src/theme-boot181.js`、`src/theme-controller.js`）：彻底移除旧版霓虹绿斜杠与旋转模糊绿球，保留柔化润色的官方蓝天水晶地平线背景与轻盈极光棱镜微光，以官方 Logo 的 **棱镜紫靛 × 水晶青 × 瓷白半透面板** 统一全站视觉并替换原芥末黄主按钮，不影响其余 10 套官方主题与极简皮肤。无 D1 迁移，已部署生产 Worker `008a358e-51ce-4173-b767-ee79d7887621`。[更新日志](UPDATE_LOG_v203.md) · [交接与验证](HANDOVER_v203.md)

# v202 · 修复小游戏切换按钮样式缺失、每日挑战精简紧凑排版与移动端答案揭晓卡溢出

2026-12-04。(1) **修复「单人猜歌 / 多人房间 实验」按钮未加载样式变默认灰框**（`src/polish164.css`）：将 `.games-mode-switch189` 样式并入首屏核心 `app.css`，打开小游戏立即正确渲染胶囊切换条；(2) **「每日全球同题三联 #1」改为「每日挑战」并压实排版**（`src/games-guess151.js`、`src/arcade-hud151.css`）：移除冗长英文标与 `#1`，手机端三项每日挑战收口为单行 3 列无省略号，大幅节省垂直空间；(3) **修复移动端答案揭晓卡片按钮溢出与左侧留白**（`src/games-guess151.js`、`src/games-chartle151.js`、`src/arcade-hud151.css`）：重构为顶部曲绘信息行 + 全宽战绩框 + 自适应换行按钮组，390px/320px 零溢出。无 D1 迁移，已部署生产 Worker `450f3329-04bf-46f6-8b77-0871d15b476e`。[更新日志](UPDATE_LOG_v202.md) · [交接与验证](HANDOVER_v202.md)

# v201 · 恢复经典 8 主标签菜单、排行榜去外露按钮收纳至工具箱、移除一念之差血压榜并清理个人展柜弹窗占位符与代码文案

2026-12-03。(1) **恢复经典 8 主标签菜单**（`src/page.html`、`src/refactor.js`、`src/features.js`、`src/evolution.js`）：改回 `个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度 / 统计数据 / 计算器 / 排行榜 / 小游戏`，移除 5 支柱、`#pillarSubnav200` 二级条与重复的 `#studioPage200` 工坊页，同步保留 `v200` 单骨架极简清爽皮肤、OP 导图修复与拆包性能优势；(2) **排行榜恢复纯粹布局、收纳「劲敌 1v1 踩头」「公开个人展柜」至工具箱并重排顺序**（`src/chunk-loader198.js`）：去除排行榜上方外露按钮，统一收纳于工具箱末尾（许愿箱前）；(3) **彻底移除「一念之差 · 血压榜」**（`src/chunk-loader198.js`、`src/insights198.js`）；(4) **清理个人展柜与劲敌弹窗全部输入框占位提示字并修正代码腔文字**（`src/insights198.js`、`src/server.js`、`src/clean-ui174.js`）：清空所有输入框 `placeholder`，将 `/u/{handle}`、`返回 404`、`@handle`、`（handle）` 等统一改为自然中文。无 D1 迁移，已部署生产 Worker `852d679e-f992-4613-92a8-07183ff73344`。[更新日志](UPDATE_LOG_v201.md) · [交接与验证](HANDOVER_v201.md)

# v200 · 第四阶段 P2 终章（8 标签→5 支柱 + 原生推分导图工坊 / 终结双 DOM 克隆改单骨架纯 CSS 双层换肤 / WCAG AA 对比度与 320px 验收 / 修复导出 OP 进度图 `qq150BrowserOpReport` 报错）

2026-12-03。完成四阶段演进路线图（`docs/plans/v197_v200_roadmap.md`）Phase 4 终章并同步修复线上「导出 OP 进度长图」`qq150BrowserOpReport is not defined` 报错：(1) **修复 OP 进度长图懒分包导出**（`src/qqbot-render150.js`、`src/chunk-loader198.js`、`src/share-export.js`）：显式导出 `globalThis.qq150BrowserOpReport` 并注册透明异步桩按需拉取 `/chunks/qqbot-render.js`，实测生成 `1440×1478` 高清 PNG；(2) **8 标签→5 支柱导航与原生工坊页**（`src/page.html`、`src/refactor.js`、`src/features.js`、`src/polish164.css`）：顶层 `<nav class="tabs">` 收口为 `总览与名片 / 曲库与成绩 / 推分与导图 / 社区与劲敌 / 游乐场`（`aria-current="page"` + 形状底线 + `forced-colors` 兼容），配合上下文子导航 `#pillarSubnav200` 与原生 4 组 30 工具「推分与导图工坊」`#studioPage200`，向下 100% 兼容既有 `goto()` 与工具箱；(3) **单骨架纯 CSS 极简皮肤**（`src/clean-ui174.js`、`src/clean-ui174.css`、`src/theme-boot181.js`、`src/theme-controller.js`、`src/server.js`）：彻底删除 `#cleanSidebar174` / `#cleanTopbar174` / `#cleanNavDrawer174` / `#cleanHomeHub174` 克隆骨架与全部 3 处 `MutationObserver` 同步循环，直接换肤同一语义 DOM 并通过 `<meta name="color-scheme">` + Cookie SSR + 跨标签页 `storage` 事件管理浅色/深色/跟随系统三态；(4) **排版、视口与全端对比度验收**（`src/app.js`、`src/polish164.css`、`tests/v200-five-pillars-single-skeleton-contrast.mjs`）：数字等宽 `tabular-nums`、`88dvh` 弹窗、日文曲名 `lang="ja"`，通过桌面 `1440×900`、移动 `390×844`、超窄 `320×568` 四套主题零溢出与 WCAG AA 对比度实测。无 D1 迁移，已部署生产 Worker `5b6e66b9-4e81-4e9e-aeb8-ff33ce15fb65`。[更新日志](UPDATE_LOG_v200.md) · [交接与验证](HANDOVER_v200.md)

# v199 · 第三阶段 P1 全面落地（主页战报收纳工具箱 / Durable Objects WS Hibernation 联机 / QQ 群战榜与踩头 / Browser 并发门控与 R2 7天清理 / 劲敌 1v1 散点图 / 默认关闭 `/u/{handle}` 展柜 / 1080px 竖版抗压缩 B50）

2026-12-03。按用户调整将「出勤战报」与「一念之差」收纳至工具箱置顶区，并完成四阶段路线图（`docs/plans/v197_v200_roadmap.md`）Phase 3 全部 5 项 P1 升级：(1) **Durable Objects + WebSocket Hibernation 实时联机**（`deploy/cloudflare/wrangler.jsonc`、`deploy/cloudflare/workflow-entry.mjs`、`src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`）：新增 `MP_ROOMS_DO`（`MpRoomDurableObject199`）与 `GET /api/mp/rooms/:code/ws`，通过 `acceptWebSocket()` + `setWebSocketAutoResponse('ping','pong')` 实现休眠零闲置时长计费、秒级状态推送与实时画笔转发，无 DO 时自动 `426` 降级 HTTP 轮询，同步修复严格模式 `arguments.callee` 懒分包加载缺陷；(2) **QQ 群生态与隐私开关**（`src/qqbot132.js`、`src/qqbot-render150.js`）：新增无损表 `qq_group_members199`，落地 `群榜` / `群op榜` / `群单曲` / `踩头 @群友` / `群猜歌榜`（UTC+8 周榜）与 `退群榜` / `入群榜` 隐私开关，帮助图升级至 `qqbot-help/v199/`；(3) **Browser Run 并发门控、CDP 会话复用与 R2 7 天清理**（`src/qqbot149.js`、`src/server.js`、`docs/plans/v199_satori_evaluation.md`）：实现 `≤8` 并发 FIFO 队列与 `connect`/`disconnect` 热复用、Cron 每 6 小时清理超 7 天 `qqbot/` 及旧版本缓存，并出具 Satori 轻卡可行性评估报告；(4) **劲敌 1v1 踩头对比**（`src/server.js`、`src/insights198.js`、`src/polish164.css`）：新增 `user_rivals199` 与 `/api/rivals*`（最多 10 位授权劲敌），提供自动缩放交互式 SVG 对角散点图、语义化险败复仇表与一键批量加前 5 首进待打；(5) **公开个人展柜 `/u/{handle}` 与竖版抗压缩 B50**（`src/server.js`、`src/insights198.js`、`src/share-export.js`）：新增默认关闭的 `user_showcase199` 与零内联 JS SSR 展柜页（动态 OG、3 首代表作置顶、B50 Top 10），分表导出保留经典 1920px 横版为默认并新增 `1080px · 2列大字` 竖版抗压缩社交模板。无损 D1 迁移 `0017_v199_social_group.sql` 已应用，已部署生产 Worker `6f14d229-1162-4ec6-a3f8-a289b0b507c4`。[更新日志](UPDATE_LOG_v199.md) · [交接与验证](HANDOVER_v199.md)

# v198 · 第二阶段 P1 全面落地（CSS 按主题拆包 + 103 Early Hints / ESM 懒加载分包 / sdvx.in R2 熔断与口径 Popover / 今日出勤战报 1080px 打卡图 / 血压榜与理想 B50 / 谱面座学工坊）

2026-12-03。按四阶段路线图（`docs/plans/v197_v200_roadmap.md`）交付 Phase 2 全部 6 项 P1 升级：(1) **CSS 按主题/功能物理剥离 + Cloudflare 103 Early Hints**（`scripts/compose.mjs`、`src/server.js`、`src/chunk-loader198.js`、`src/core-polish198.css`）：拆出 14 份 `/theme-css/*.css`（8 主题 + 简洁版 + 5 功能），首屏 `/app.css` gzip 由 `368.4 KB` 降至 `221.6 KB`（-39.8%），`GET /` 动态输出 `Link` 预加载头并零闪烁切主题；(2) **原生 ESM `import()` 动态拆包**（`scripts/compose.mjs`、`src/chunk-loader198.js`、`src/arcade-core151.js`、`src/qqbot-render150.js`）：拆出 8 份 `/chunks/*.js`（合计 842 KB，含 `pinyin`/`qqbot-render`/`arcade`/`mp`/`stories`/`encyclopedia`/`ch143`/`insights198`），首屏 `/app.js` 原始体积降至 `1,534 KB`（-26.8%），严格合规 `script-src 'self'` CSP；(3) **上游熔断兜底与首页 Rating / OP 透明口径卡**（`src/server.js`、`src/refactor.js`、`src/polish164.css`）：`sdvx.in` 图层代理接入 R2 `sdvxin-layers/` 懒缓存与 4 次失败 45s 熔断器，落雪/水鱼异常展示非阻塞只读兜底条，主页 Rating/OP 旁新增原生 `popover="auto"` 口径透明卡；(4) **今日出勤战报 Sync Diff 与 1080px 竖版手机打卡图**（`src/refactor.js`、`src/insights198.js`）：`syncCloud` 自动捕捉前后推新、MVP 与点灯变动，支持生成 1080px 高清竖版战报长图（兼容无官图录屏、15M 像素封顶与微信/QQ 长按保存）；(5) **「一念之差」血压榜与无失误理想 B50**（`src/insights198.js`、`src/features105.js`）：精准扫描寸止鸟加/寸止鸟/名刀断连/B50 守门员，按官方公式实算 3 种理想 B50 口径，支持一键批量加入待打清单并生成 1080px 自嘲对比图；(6) **谱面查看「座学工坊」升级**（`src/chart-viewer151.js`、`src/arcade-core151.js`、`src/arcade-hud151.css`）：保留真镜像与独立双指缩放，新增视口坐标书签、左右手/交差/擦键/拆手批注及 `#study=` base64url 分享导入闭环。无 D1 迁移，已部署生产 Worker `c40fac1e-3d56-4580-8d7b-22ff06421fc9`。[更新日志](UPDATE_LOG_v198.md) · [交接与验证](HANDOVER_v198.md)

# v197 · 第一阶段 P0 全面落地（QQ 群设置与日志刹车 / iOS Canvas 防崩 / 动态 OG 与 PWA / 每日同题三联 / 合规与无官图录屏 / 15 秒新手引导与免注册 B50 预览）

2026-12-03。按四阶段路线图（`docs/plans/v197_v200_roadmap.md`）交付 Phase 1 全部 6 项 P0 升级：(1) **QQ 机器人闲聊日志刹车与群设置**（`src/qqbot132.js`、`src/qqbot149.js`）：保留既有免 `@` 触发词不动，默认关闭闲聊忽略日志防高活群日志暴涨，新增群主/管理员 `群设置 猜歌 关/开` 与 `群设置 长图私聊 开/关`（非好友私聊失败自动回退群内发图）；(2) **iOS Canvas 15M 像素封顶与离屏显存回收**（`src/share-export.js`、`src/level-export99.js`、`src/profile-card-maker.js`）：导出总像素严格封顶 `≤14.8M px`、解码与关闭后自动清零 `width=height=0` 释放 VRAM、微信/QQ 内置浏览器改用 JPEG DataURL 稳定长按保存；(3) **动态 OG 与静态 PWA**（`src/server.js`、`src/page.html`、`src/features.js`）：新增 `/manifest.webmanifest`、静态白名单 `/sw.js` 与 `/?room=CODE` 公开/私密分级脱敏 OG 卡片；(4) **合规与预览隔离**（`src/server.js`、`src/domain.js`、`src/polish164.css`、`src/theme-boot181.js`）：`workers.dev` 12.10 未上线曲库预览锁定仅管理员可见并禁边缘缓存，页脚与全部导出长图补齐 SEGA 非官方版权声明，新增「无官图录屏模式」开关；(5) **Daily DeepChallenge 每日全球同题三联**（`src/arcade-core151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/arcade-hud151.css`）：每日 Wordle / 看谱猜歌 / 曲绘三联顶条 + 北京时间零点倒计时 + 7 日打卡日历 + 零剧透 Emoji 矩阵一键复制；(6) **15 秒新手引导与免注册只读 B50 预览**（`src/server.js`、`src/refactor-domain.js`、`src/app.js`、`src/refactor.js`）：新增零 D1 写入的 `POST /api/public/preview-b50`（支持水鱼用户名 / 落雪好友码只读预览）、个人主页 15 秒引导卡与原生 `<dialog>` 3 步国服传分速成指引。无 D1 迁移，已部署生产 Worker `d71ba045-ad64-4e93-b1a1-da91f0efeb1d`。[更新日志](UPDATE_LOG_v197.md) · [交接与验证](HANDOVER_v197.md)

# v196 · QQ 机器人全量群消息字段兼容增强与无前缀常用写法补齐

2026-12-03。针对 `GROUP_MESSAGE_CREATE` 全量群消息实网排查与增强（`src/qqbot132.js`）：补齐 `author.id` / `group_id` / `msg_elements[].text_element.content` 兜底与 `mentions[].is_you` 判定，补齐无前缀 `help`、`定数 <等级/定数>`、`分数 <等级>`、`cg/cf` 无空格连写及猜歌无空格筛选，并补充脱敏忽略日志便于实时追踪。无 D1 迁移，已部署生产 Worker `c112365b-dc48-4f10-9c11-29829e630daf`。[更新日志](UPDATE_LOG_v196.md) · [交接与验证](HANDOVER_v196.md)

# v195 · QQ 机器人接入 GROUP_MESSAGE_CREATE 支持群聊免 @（前缀直通 + 常用指令免前缀 + 猜歌局内免 @ + 双推去重）

2026-12-03。为 QQ 机器人「大肥鹅」正式接入开放平台 `GROUP_MESSAGE_CREATE`（群消息全量模式）免 `@` 支持（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`）：(1) 显式前缀（`/`、`／`、`.`、`。`、`!`、`！`）支持全量指令免 `@`；(2) 高置信 CHUNITHM 常用指令（`b50`、`混合b50`、`拟合b50`、`cg/查歌/查谱/查分`、`定数表/ds`、`分数列表/fs`、`sssp/aj`、`我的OP/op 14+`、`版本称号`、`看谱猜歌/wordle`、`绑定 <码>`）支持直接免前缀触发，同时屏蔽日常闲聊、单字符、`@他人`/`@全体` 与机器人自身消息防误触防循环；(3) 群内有活跃猜歌局时支持免 `@` 发 `猜 曲名`、`开 a`、`提示`、`换一段`、`放弃`、`高`/`低`/`相等`，无局或模式不符时静默不回复；(4) 内存 + D1 双层去重确保 `GROUP_AT_MESSAGE_CREATE` 与 `GROUP_MESSAGE_CREATE` 并发双推严格仅回复一次，R2 帮助图前缀升级至 `qqbot-help/v195/`。无 D1 迁移，已部署生产 Worker `f5d7163c-ab52-4c90-b689-458269880c1b`。[更新日志](UPDATE_LOG_v195.md) · [交接与验证](HANDOVER_v195.md)

# v194 · 看谱面猜歌上下滑动引导、联机房主自定义节奏与轮次、后台实时房间监控及全端「乐曲种类」更名

2026-12-03。(1) **看谱面猜歌上下滑动引导（单人 + 多人联机）**（`src/games-chartle151.js`、`src/arcade-hud151.css`、`src/mp-rooms189.js`、`src/mp-rooms189.css`）：在谱面视窗增加自动滚至起手位置、上下浮动方向提示胶囊、边缘滚动阴影、右侧竖向滚动进度条（现代 CSS `scroll-timeline` + `scroll-state()` + JS 降级）以及底部阅读百分比与 `↑ 顶部` / `↓ 起手` 快捷跳转栏，避免玩家漏看完整两小节或扩段谱面；(2) **联机房间房主自定义节奏与轮次（开局前与对局中随时可调）**（`src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`）：新增极速/标准/慢享快捷预设与自定义轮次（1–20）、线索间隔（4–30s）、首杀冲刺（5–30s）、揭晓停留（3–15s）及单轮上限（15–180s），对局中提供顶栏 `⏱ 节奏/轮次` 弹窗热修改并即时刷新计时器与系统播报，另增 `⚡ 下条线索` / `⚡ 给提示` 手动推进功能并优化移动端顶栏弹性折行；(3) **管理后台（`/admin`）新增实时联机房间监控**（`deploy/cloudflare/admin-console.mjs`、`src/admin73.html`、`src/admin73.js`、`src/admin73.css`）：零 D1 迁移新增 `GET /api/admin/console/mp-rooms` 与概览实时房数统计，后台新增「实时房间」专页与在线角标，完整展示总房数、公开/私密房数、房内/在线人数、成员列表与 CSP 安全 `<progress>` 实时对局进度（脱敏不含答案/token，切后台暂停轮询）；(4) **QQ 机器人与全部猜歌将「曲风」统一改为「乐曲种类」**（`src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`、`src/arcade-core151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/mp-rooms189-server.js`、`src/share-export.js`）：统一提示文案与帮助一图流（R2 缓存前缀升级至 `qqbot-help/v194/`），并向下兼容旧指令 `op 曲风`。无 D1 迁移，已部署生产 Worker `82371c45-754d-4868-937e-bd820c4d7efe`。[更新日志](UPDATE_LOG_v194.md) · [交接与验证](HANDOVER_v194.md)

# v193 · 多人房间匿名角色默认昵称直接展示完整角色名（移除【匿名】与角色#ID）

2026-12-03。修复排行榜匿名用户进入多人联机房间时因角色目录尚未预载而显示 `角色 #11300 【匿名】` 的问题（`src/mp-rooms189.js`、`src/mp-rooms189-server.js`）：不再拼接 `【匿名】` 标签，自动拉取角色目录水合完整官方角色名（如 `七海 あおい／夢の合わさる場所で`），将前后端昵称上限由 20 字放宽至 36 字，并自动清理旧缓存。无 D1 迁移，已部署生产 Worker `fe651311-ba78-4cd1-a527-8983f963df3d`。[更新日志](UPDATE_LOG_v193.md) · [交接与验证](HANDOVER_v193.md)

# v192 · 多人房间权限管理、排行榜同源头像/角色库上传、公开私密打勾随时切换与低耗成本防护

2026-12-03。(1) **移除房间名称占位提示字**，并将 **公开/私密改为打勾勾选**（默认公开），房主在建房后任意阶段（含对局中）均可实时勾选切换公开/私密；(2) **补齐房主权限与容错**：新增行内 **`踢出`** 与 **`交房主`**（`POST /api/mp/rooms/:code/kick` & `/transfer`）、房主退出前弹出 **交接房主选择框**（`#mp189HostLeaveDialog`，支持指定人交接或随机交接），以及房主离线超 **60 秒自动随机交接** 给在线玩家；(3) **默认昵称与头像严格对齐排行榜**：优先同步玩家在排行榜的昵称与头图（含自定义头像与匿名上榜口径），并支持自主改名、**`📤 上传头像`**（自动裁切压缩 `96×96`）或通过 **`🎭 角色库`** 选用完整官方 Avatar 虚拟形象；(4) **低耗成本防护与清房**：前端切后台自动暂停轮询、服务端升级主键范围查询 + 3 秒大厅缓存 + 80 间上限 + 45 分钟闲置回收，并清空存量旧房间。无 D1 迁移，已部署生产 Worker `9f8ff6aa-9d77-4fff-b3a3-75eefb45c875`。[更新日志](UPDATE_LOG_v192.md) · [交接与验证](HANDOVER_v192.md)

# v191 · 多人联机房间正式开放至主站 deepchuni.xyz 并明确标注实验功能提示

2026-12-03。放开多人联机房间小游戏至正式站点 **`https://deepchuni.xyz`**（手机国内直连可用，包含全部 5 大玩法、随时切玩法、独立抢答与防剧透聊天室、1:1 看谱面猜歌、昵称头像、自定义房名与公开/私密房及移动端极简高面积排版），同时在多人房间大厅顶部、创建区与房间顶栏明确标注 **「🧪 实验功能：处于实验测试阶段，可能存在延迟、偶发断连或其他不稳定问题」** 提示条（明暗主题自适应）。`2026-12-10` 国服曲库提前预览仍严格隔离于 `workers.dev` 不受影响。无 D1 迁移，已部署生产 Worker `6a829da6-8efd-4afe-8008-17b7f7ba5638`。[更新日志](UPDATE_LOG_v191.md) · [交接与验证](HANDOVER_v191.md)

# v190 · workers.dev 多人房间重磅升级（随时切玩法 / 抢答与聊天分离 / 看谱面猜歌 / 玩家头像 / 自定义房名与私密房 / 移动端高效率排版）

2026-12-03。针对 `https://deepchuni.qimusi.workers.dev` 实验性多人联机房间小游戏完成全面体验升级（主站 `https://deepchuni.xyz` 继续 100% 隐藏且 `/api/mp/*` 返回 `404`）：(1) **房主随时结束当前游戏并切换玩法**（`POST /api/mp/rooms/:code/next` `action:'lobby'` 放开至全状态），保留房间内全员并一键回到准备大厅选新玩法开局；(2) **彻底拆分「抢答框」与「房间聊天室」**（新增 `POST /api/mp/rooms/:code/chat`）：抢答猜错就地提示不刷屏聊天室，聊天室支持全阶段交流并内置对局防剧透拦截；(3) **新增第 5 玩法 🎼 看谱面猜歌（`chartle_race`）**：接入 `sdvx.in` 1:1 真实切片（含 MASTER/ULTIMA，零压扁）+ 每 12 秒逐步增段与 5 档线索 + 12 秒首杀冲刺；(4) **玩家昵称与头像展示**：支持 6 款官方萌宠/鲸鱼娘头像选择，全量展示于排行榜、聊天消息与领奖台；(5) **自定义房间名称与公开/私密房间**：默认公开，私密房严格隐藏于大厅且仅可凭房间号或 `?room=CODE` 分享链接进入，进房后清晰展示房间号、自定义房名与权限徽章；(6) **移动端极简高效率排版**：进房自动收起冗余外栏并将「聊天室 / 排行」收口为双标签页，360px 单屏高效容纳完整对局区且 0 溢出。无 D1 迁移，已部署生产 Worker `44662e09-6815-4fb4-9975-481371790244`。[更新日志](UPDATE_LOG_v190.md) · [交接与验证](HANDOVER_v190.md)

# v189 · 拟合 B50 上线「干货 / 水分」标签占比与较官方混合差值、修复日服玩家拟合 B50 曲库及 workers.dev 实验性多人房间小游戏

2026-12-03。(1) **拟合 B50 新增「干货 / 水分」标签、三段占比条与「较官方混合 B50 净差值」**（`src/domain.js`、`src/app.js`、`src/features107.js`、`src/share-export.js`、`src/polish164.css`）：以 `±0.10` 区分 `干货`（`≥+0.10` 红金标）、`标准`（无标保持清爽）与 `水分`（`≤-0.10` 水蓝标），网页自定义分表汇总条与高清 PNG / QQ 机器人长图第 4 格 KPI 同步展示三段占比色条及 `较官方混合B50` 净差值；(2) **修复日服玩家查拟合 B50 误用国服曲库**（`src/qqbot132.js`、`src/features107.js`）：多源合并含日服 JSON 时自动继承 `jp`/`jp_all` 曲库、支持 `拟合b50 mate` / `nhb50 mate` 切日服 MATE、含仅日服谱面成绩自动切换日服曲库（不截断 `25000` 谱面），默认采用全曲混合 50 首 + 混合拟合口径；(3) **实验性多人联机房间小游戏（严格仅限 `https://deepchuni.qimusi.workers.dev` 开放，主站 `https://deepchuni.xyz` 100% 隐藏且 `/api/mp/*` 返回 `404`）**（`src/mp-rooms189-server.js`、`src/mp-rooms189.js`、`src/mp-rooms189.css`、`src/arcade-core151.js`、`src/server.js`）：零 D1 迁移复用 `qq_bot_contexts149` 与 `rev` 增量轮询，支持创建公开/私密房间、6 位房间码与 `?room=CODE` 链接直达、最多 12 人同玩，内置 **🎨 你画我猜（3 选 1 挑曲 + 触摸/鼠标 12 色矢量实时画板 + 别名梗提示与防剧透）**、**🔍 曲绘抢答赛（12 秒首杀冲刺）**、**🔤 开字母竞速** 与 **⚡ 线索连环抢答** 4 大玩法及领奖台结算。无 D1 迁移，已部署生产 Worker `187bc24c-1caa-40cf-ab06-82c59ef7155d`。[更新日志](UPDATE_LOG_v189.md) · [交接与验证](HANDOVER_v189.md)

# v188 · 全端上线三版拟合定数（网站查看歌曲 + 自定义分表拟合 B50 + QQ 机器人原版风格查歌卡与拟合 B50）

2026-12-03。上线经 Samejima 多阈值 IRT 分层校准与经验贝叶斯收缩的 **3 版拟合定数（混合统计 / 站内统计 / 站外统计，覆盖全量 MAS / ULT / EXP ≥ 12 / WE 共 2,277 张谱面，国服缺失谱面严格仅采用站外数据）**（`src/fitted-constants188.json`、`src/domain.js`）：(1) **网站端【查看歌曲】弹窗**（`src/encyclopedia158.js`、`src/app.js`、`src/polish164.css`）：在谱面头部下方新增单行紧凑三版拟合定数条（如 `拟合定数 混合 15.21 +0.21 ｜ 站内 15.21 · 站外 15.20`，WE 标注等效拟合），全 11 套主题与简洁版浅/暗色自适应；(2) **网站端「自定义分表」新增拟合定数 B50**（`src/features107.js`、`src/share-export.js`、`src/evolution.js`）：新增 `拟合50(混合) / 拟合50(站内) / 拟合50(站外)` 快捷预设、`定数口径` 下拉与指令解析（支持与流派/难度/成就/曲数 B1–B200 自由叠加及 WE 拟合），卡片显示精确两位拟合定数、偏差角标与「拟合 RT」，同步支持高清 PNG 分表导出；(3) **QQ 机器人原版风格 `cg` 查歌卡与拟合 B50 长图**（`src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`）：严格沿用原版 `cg` 查歌总览卡视觉，在难度胶囊底部左侧空位零加高内嵌三版拟合定数；新增 `拟合b50 / nhb50 / nhb30 / 拟合b200 / fb 拟合`（支持附加 `站内 / 站外 / 混合` 与区服/主题参数），帮助图缓存前缀升级至 `qqbot-help/v188/`。无 D1 迁移，已部署生产 Worker `a77d5e9b-2b9f-40f1-b8ed-4ba074214ad6`。[更新日志](UPDATE_LOG_v188.md) · [交接与验证](HANDOVER_v188.md)

# v187 · QQ 达成率行内人数改为 `xx/xx人` 精简展示、定数范围输入框留空并重构定数表导出紧凑排版

2026-12-02。(1) **QQ 机器人达成率人数精简为 `达成/总人数`**（`src/qqbot132.js`）：全部达成率排行（`sss / sssp / aj / ajc / fc / ssp / ss / sp / s`）每行人数统一改为 `xx/xx人`（如 `33.0%（6895/20893人）`），站内+站外合并口径仅在顶部标题表述一次，不再在每行尾部重复追加 `，站内 xxx`；(2) **移除分数列表与定数表导出弹窗「按定数范围」输入框占位字并隐藏数字微调箭头**（`src/share-export.js` / `src/polish164.css`）：两个输入框默认完全留空（不再显示灰色 `15.0` / `15.2` 占位提示），并修复聚焦输入后直接点击「清空」因 `blur`/`change` 触发预览区重排导致点击被吞的问题；(3) **重构定数表导出选项区紧凑排版（桌面端 + 移动端）**：桌面端 4 项条件（`曲库+含删除曲`、`定数版本`、`乐曲等级`、`按定数范围`）收为单行 4 列，下方单行收口「叠加个人成绩与点灯」与「重新生成 / 保存 PNG」（选项区高度由 ~285px 压至 `107px`，减少超 60% 空间）；移动端收为对称 2×2 网格 + 单行底部动作条（390px 高度 `157px`，0 溢出，320px 自动平滑折行无留白）。无 D1 迁移，已部署生产 Worker `e4d77726-3db5-466f-9c7a-a999ef17c137`。[更新日志](UPDATE_LOG_v187.md) · [交接与验证](HANDOVER_v187.md)

# v186 · 修复 QQ 机器人「同分段」达成率口径，严格对齐网站拟合 B50 与 ±0.05 同段区间

2026-12-02。修正 `v185` QQ 机器人达成率「同分段」分段算法，与网站「同分段数据对比（站内对比）」完全一致：(1) 个人 `同分段` 优先基于当前生效数据源实算 **拟合混合 B50（Unified All-Song Mixed B50，国服 XVX / 日服 MATE）**，取 **`±0.05`** 区间（如拟合 `16.50` 匹配站内 `16.45–16.55`），仅在该区间站内样本不足 3 人时按网站同款规则自动放宽至 `±0.15` / `±0.50` 并在标题明确标注；(2) 默认保持 **仅站内同分段**，额外加 **`合并`** 或 **`日服 / jp / 仅站外 / cs`** 时按网站同款 `拟合 B50 + 0.1` 校准映射至日服 ChuniSupport 对应分段（手动指定如 `分段16.50` 同样按 `±0.05` 取站内 `16.45–16.55`、`r16.40-16.60` 按显式区间查询）。无 D1 迁移，已部署生产 Worker `814a2d6e-7373-4dd4-9762-16b3496e0b8a`。[更新日志](UPDATE_LOG_v186.md) · [交接与验证](HANDOVER_v186.md)

# v185 · QQ 机器人达成率新增「同分段」查询（默认仅站内同分段，可选合并或日服同分段）

2026-12-02。为 QQ 机器人全部达成率排行指令（`sss / sssp / aj / ajc / fc / ssp / ss / sp / s`）新增 **0.1 Rating 分段「同分段」查询**：(1) 支持已绑定玩家发送 `sssp 14.9 同分段` / `aj 15 同分段` / `sssp14.9同分段` 自动匹配本人 0.1 分段（优先复用 `samples.rating` 拟合段位），也支持无需绑定直接指定任意单分段或分段区间（如 `分段17.2`、`17.2段`、`r17.0-17.2`）；(2) **同分段默认仅查站内同分段**（`17.2段 仅站内`）；需要合算站内+日服 ChuniSupport 同分段可额外加 **`合并`**（或 `站内站外`），需要仅查日服 ChuniSupport 同分段可额外加 **`日服 / jp / 仅站外 / cs`**（ChuniSupport 分段覆盖 `15.0–17.7+`，多段区间自动池化累加），继续兼容难度自选与升序参数。无 D1 迁移，已部署生产 Worker `829ac8ec-82b6-4d7e-94d2-bfcc5aa1f039`。[更新日志](UPDATE_LOG_v185.md) · [交接与验证](HANDOVER_v185.md)

# v184 · QQ 机器人查询达成率改为默认全难度并支持自选难度筛选

2026-12-02。将 QQ 机器人全部达成率排行指令（`sss / sssp / aj / ajc / fc / ssp / ss / sp / s`）的默认统计范围由仅 `MASTER` 升级为 **全难度（BAS–ULT）**，每行自动标注谱面难度徽章（如 `[MAS]` / `[ULT]` / `[EXP 14.2]`）；用户仍可自由附加单难度或多难度筛选（如 `sssp 14.9 mas`、`sssp 15 ult`、`sss 14.5-14.9 mas+ult`、`aj 14 红+紫`）。无 D1 迁移，已部署生产 Worker `8244d3f3-c431-4ab8-ae6e-7af580fbcb2a`。[更新日志](UPDATE_LOG_v184.md) · [交接与验证](HANDOVER_v184.md)

# v183 · 导出面板「按定数范围」置顶第 4 格直达 & QQ 机器人分数列表/定数表支持小数定数范围出图

2026-12-02。(1) **导出面板「按定数范围」移至显眼第 4 格**：在「分数列表导出」（紧邻「谱面范围：全部歌曲」右侧）与「定数表导出」（紧邻「乐曲等级」右侧）的 2×2 控制网格第 4 格常驻展示 `按定数范围` `[15.0] – [15.2]` 输入框；默认留空沿用所选乐曲等级，填写任一端即自动按定数范围生成长图并高亮边框/显示「清空」按钮，切回乐曲等级或点「清空」一键恢复，390px 手机端对齐零溢出；(2) **QQ 机器人分数列表与定数表支持具体小数定数范围出长图**：`src/qqbot132.js`、`src/qqbot149.js` 与 `src/qqbot-render150.js` 新增 `qq183ParseConstRange`，支持 `fs 15.0-15.2`、`fs 15.0`、`分数列表 14.8-15.1 已游玩`、`ds 15.0-15.2`、`定数表 15.0-15.2 mas+ult`、`定数表 15.0` 及连写如 `ds15.0-15.2日服` / `fs15.0-15.2已游玩` 直接输出高清长图（跨度上限 3.0 / 600 谱安全保护；单小数 `ds 14.8` 保留原文字定数查歌兼容）。无 D1 迁移，已部署生产 Worker `c372d649-830f-45eb-a64b-70983ff849d9`。[更新日志](UPDATE_LOG_v183.md) · [交接与验证](HANDOVER_v183.md)

# v182 · workers.dev 12.10 国服曲库隔离预览、定数变迁图直接左右拖动、导出自定义小数定数范围与 QQ 达成率站内+站外合并统计

2026-12-02。(1) **`https://deepchuni.qimusi.workers.dev` 提前隔离预览 2026-12-10 国服曲库**：新增主机感知定时预览（`effectiveCnScheduleNow182`），在 12.10 07:00 之前仅于 `deepchuni.qimusi.workers.dev` 提前生效 15 首新曲（含 10 首默认未解禁与 `>950,000` 自动解禁）、10 张旧曲 ULTIMA（含解封 `luna blu` ULT）及下架《テトリス》移入删除曲，并在顶栏标注「12.10 曲库预览」；主站 `https://deepchuni.xyz` 与全服排行榜/社区样本严格保持现行基线零影响，缓存与定数历史按纪元完全隔离；(2) **谱面定数变迁图支持鼠标直接左右拖动 & 滚轮横向滚动**：`src/constant-history143.js` 与 `src/constant-history143.css` 新增指针拖拽平移（`grab` / `grabbing`）、滚轮横向滚动并隐藏底部笨重滚动条，打开详情时 `requestAnimationFrame` 自动定位至最新代数；(3) **分数列表与定数表导出支持自定义小数定数范围**：`src/level-export99.js`、`src/share-export.js` 与 `src/polish164.css` 在「乐曲等级」下拉框新增「自定义定数范围…」，支持自由填写区间（如 `15.0–15.2` 或单定数 `14.8`，自动归一化正反序、单图上限 600 谱安全保护），完整兼容难度多选、仅已游玩、叠加个人成绩、三区服、含删除曲与全 11 套主题；(4) **QQ 机器人查询各种达成率新增站内统计（默认合并站内站外）**：`src/qqbot132.js` 在 `sss / sssp / aj / ajc / fc / ssp / ss / sp / s` 排行中接入站内玩家样本 `communityStats109`，默认采用**合并站内+站外**池化加权统计（行内标注站内样本人数），并支持发送 `仅站内 / 站内 / 本站`、`仅站外 / 站外 / 外部` 或 `合并 / 站内站外` 自由切换（含无空格连写如 `sssp15.0站内`）。无 D1 迁移，已部署生产 Worker `4c35e523-464f-45cd-9284-2ce7b498b215`。[更新日志](UPDATE_LOG_v182.md) · [交接与验证](HANDOVER_v182.md)

# v181 · 根治一键同步偶发失效（超长锁残留/超时/自愈重试）与首屏零延迟主题直出（消除 XVX 闪屏）

2026-12-02。(1) **根治一键同步经常失效**：基于生产 `source_health` 排查全部三类高频故障并全链路修复——将落雪 GET 成绩接口超时由 6.5s/14s/2次提升至 **15s/30s/3次**、落雪与水鱼 OAuth Token 刷新超时提升至 **20s**，并在 `refreshPending` 增加 60s 过期自愈（防止 Worker 异常中止导致 OAuth 永久卡死）；将同步锁 `fishSourceLock` 时长由 90s 缩至 **35s**，在 `UPDATE sources` 写库时原子释放 `refreshing_until=NULL` 并同步置 `source_health='ready'`，后置快照/单曲榜/样本/待打清单改为 `Promise.all` 并行执行，彻底根治同步写完后锁残留导致 `SOURCE_BUSY` 的问题；`source79Failure` 不再让并发 `SOURCE_BUSY` 覆盖健康状态；前端 `api()` 透传 `status`/`code`，`syncCloud` 对 `SOURCE_BUSY`（自动等待后台同步完成后拉取最新）与 502/网络波动自动重试 1 次，简洁版顶栏同步按钮直连 `triggerGlobalSync181`；(2) **根治进入页面先停留在 XVX 主题几秒再切换**：新增 <1.5 KB 阻塞预渲染脚本 `src/theme-boot181.js`（`/theme-boot.js?v=<hash>`，`script-src 'self'` 严格合规，`immutable` 缓存），在 `<body>` 首次绘制前同步读取 `localStorage` 立即应用 11 套主题 / 简洁版明暗模式 / 品牌 Logo / `theme-color`；服务端 `GET /` 零查询读取 `chuni_art_theme` / `chuni_ui_style` / `chuni_clean_scheme` Cookie 在 HTML 首字节直接注入 `data-art-theme` 与对应主题 Logo；`src/theme-controller.js` 解析即刻执行 `applyVisualTheme()` 不再等待全部接口完成。无 D1 迁移，已部署生产 Worker `1811301d-f11d-4699-bda2-12c2c1332140`。[更新日志](UPDATE_LOG_v181.md) · [交接与验证](HANDOVER_v181.md)

# v180 · 国服 2026-12-10 Ver.CN1.40 定时自动更新曲库、解禁曲默认未解禁与 >95万 自动解禁、QQ 猜歌防丢局与 ULTIMA 实谱支持

2026-12-02。(1) **国服 2026-12-10 07:00（北京时间）定时自动生效曲库**：在 `src/domain.js` 与 `src/server.js` 新增可复用的定时曲库合并机制 `CN_SCHEDULED_RELEASES180`，到 `2026-12-10 07:00+08:00` 自动从站内 24500/25000 快照并入 **15 首新曲**（5 首直玩 + 10 首地图/连扉解禁曲，自动映射国服曲风名并去重兼容落雪后续更新）与 **10 张旧曲 ULTIMA 新谱面**（同步解除 `luna blu` `76:4` 屏蔽）、将移除曲《テトリス》（`2823`）移出国服常规库并归入国服删除曲；同步打通全链路缓存跨点失效（Worker 内存、Edge Cache、ETag、IndexedDB、`constant-history143-server.js` 与 `fish-records77.js`），12.10 前保持现状零变动，到点零延迟自动切换；(2) **需解禁曲目默认勾选【未解禁】与同步 >950,000 自动解禁**：10 首需要跑图/连扉解禁的新曲（`VERSE ep. AMAZON` 3 首、连扉 `OUTRAGE`、`东方Project` 3 首、`剧场版世界计划` 2 首、`なみぐる` 1 首）默认勾选整曲未解禁（仅国服作用域，排除于个人 OP 分子分母，不影响全服 OP 排行榜统一分母）；当玩家同步/导入成绩中包含该曲任一常规难度 **`score > 950,000`** 时自动解禁整曲并清理旧排除项，得分 `≤ 950,000` 保持未解禁；未解禁管理弹窗 `#opLocksDialog` 与云端 `preferences` 新增 `opUnlockedSongs` / `opUnlockedCharts` 支持手动提前解禁与清空全部未解禁，同时保留玩家对已有高分曲（如拼车）的手动锁定；(3) **QQ 机器人互动猜歌修复与 ULTIMA 黑谱实谱支持**：修复群内猜歌 15 分钟过短超时及新开局静默覆盖导致上一局答案丢失的问题（活跃时长延至 **2 小时**，24 小时内超时或被新局覆盖均自动公布上一局正确答案）；`看谱猜歌` 全面接入 115 张 `sdvx.in` 高清 ULTIMA 黑谱实谱（默认池与 `看谱猜歌 15` / `看谱猜歌 14+` 等均包含 MAS+ULT，`看谱猜歌 ult` / `看谱猜歌 ult15` 专猜黑谱，海报与线索/定数对比自动标注 `ULT`），其余猜歌筛选同步支持匹配曲目 ULTIMA 等级/定数。无 D1 迁移，已部署生产 Worker `2faf303d-c675-4c8d-9bc0-1b166feabbaa`。[更新日志](UPDATE_LOG_v180.md) · [交接与验证](HANDOVER_v180.md)

# v179 · 通知栏全链路提速、公告栏专属置顶位与后台一键置顶管理

2026-12-02。(1) **通知栏读取大幅提速**：服务端新增跨模块共享 L1 公告列表缓存 `publicAnnouncementsCache179`（15s TTL，写操作即时失效；访客 0 次 D1 查询，登录用户改为 `Promise.all` 并行索引查询）；前端新增 `localStorage` SWR 秒开缓存（500ms 延迟下冷刷新首开仅 10.1ms）、空闲预热、经典/简洁通知铃铛悬停/聚焦/触碰预取、打开通知中心并行预取另一标签页以及公告详情 90s 内存缓存；(2) **公告栏新增 1 个专属置顶位**：通知中心「公告通知」顶部增设独立置顶槽 `.notice-pinned-slot179` 与琥珀金「置顶」徽章（完整适配经典 11 套明暗主题与简洁版浅/暗模式），详情页同步标注「置顶」；(3) **后台管理系统新增公告置顶功能**：零 D1 迁移复用 `feedbacks.status='pinned'` 实现原子单置顶位，`PATCH /api/admin/console/social/posts/:id/pin` 与公告新建/编辑弹窗均支持一键「置顶 / 取消置顶」（置顶新公告自动替换原置顶，拦截草稿置顶）。无 D1 迁移，已部署生产 Worker `793a3720-bbd0-434b-93a8-83ef06cbbd9a`。[更新日志](UPDATE_LOG_v179.md) · [交接与验证](HANDOVER_v179.md)

# v178 · 简洁版通知中心与移动端许愿箱补齐、320px 适配与视觉细节修复、搜索分隔与删除曲 JSON 预热修复

2026-12-02。(1) **简洁版界面补齐关键入口**：顶栏常驻通知中心铃铛 `#cleanTopNotif174` 与实时同步的红色未读角标 `#cleanTopNotifDot178`（桌面与移动端均可用），左侧栏与移动抽屉补齐「许愿箱」入口，并去除主页快捷区重复的第 3 个「全部工具箱」；(2) **320px 窄屏与视觉细节修复**：修复 320px 窄屏下简洁顶栏右侧按钮裁切及主页卡片 OP 数值碰撞，移除页脚隐藏 Logo 后残留的孤立竖线 `|`，提升暗色白金底铅笔图标 `.op-edit-pen107` 对比度并清除残留阴影；(3) **内核边角缺陷修复**：`src/search104.js` 改用 `\u0000` 字段分隔消除跨字段误匹配；`src/json-import.js` 在含删除曲自动切换 `jp_all` 时提前预热 `jp_all:25000` 目录缓存；(4) **回归测试同步**：同步更新 11 条滞后历史测试并补全 `v178` 专项断言。无 D1 迁移，已部署生产 Worker `093c8d0a-8ec4-41f5-8e16-f86c4edadc40`。[更新日志](UPDATE_LOG_v178.md) · [交接与验证](HANDOVER_v178.md)

# v177 · 暗色排行榜文字可读性根治、简洁模式恢复经典版 Rating 配色与全曲库 1,993 首乐曲 BPM/谱师/物量四源全面纠错

2026-12-01。(1) **根治简洁暗色模式排行榜看不清问题**：覆写旧版亮板深字规则（`src/features107.css:3041` / `src/design-system114.css:6497`）在暗色简洁模式下的穿透，将全站排行榜（OP / Rating / 单曲 / 角色等级）与个人排名横幅在全部 5 档底板上的玩家昵称、主数值统一改为高对比度纯白 `#ffffff` + 轻投影，副文案提亮为 `#e2e8f0`，并将排名块、等级徽章、角色名胶囊、单曲 SSS/SSS+/AJC 色阶与评级胶囊统一适配暗色高对比样式；(2) **主页与全站 Rating 颜色按经典版还原**：移除简洁暗色模式下把 `17.37` / `[虹极]` 覆写为单调紫色的错误规则，浅色模式完整沿用经典版 `xverse` Rating 配色，暗色模式在全部底板（含银/金/白金/虹底与排行榜）上完整还原经典暗夜版 CHUNITHM 官方流光彩虹/白金/金/银/铜/紫/红/橙/绿全梯度配色；(3) **全曲库 1,993 首乐曲信息四源交叉核查与全面修正**（`scripts/repair-song-metadata177.mjs`，交叉比对官方 SEGA `music.json`、CHUNITHM Wiki、otoge-db、Zetaraku 与 SDVX.in）：修正国服 `src/catalog-24000.json` 因水鱼源读取 `.c2s` 前奏慢速段导致的 **92 首常规曲 + 4 首 WE 曲** 严重偏低/错误 BPM（含 `Ascension to Heaven` `100→200`、`赤壁、大炎上！！` `120→200`、`六兆年と一夜物語` `78→186`、`Aleph-0` `125→250`、`Aragami` `98→196`、`Halcyon` `95→191`、`ANU` `110→240`、`DA'AT` `111→222`、`ΩΩPARTS` `120→205`、`ENDYMION` `220→440`、`macrocosmos` `300→42`、`Forsaken Tale` `209→221`、`Don't Fight The Music` `195→200` 等），同步修复日服与历史 14 版快照中的错误/缺失 BPM（`ゴーストルール` `137→210`、`妖怪ですから` `120→180`、`ふたりのスタートボタン` `0→181`、`Amusing Flavor` `0→270` 及 8 首删除曲，全库 0 缺失 BPM）；修复 `鳥の詩` MAS 谱师错写成定数 `"11.3"`、6 首 `【...】` 截断谱师与 7 张 `"?"` 占位谱师（跨快照共 52 处）；修正国服 3 张物量偏差（`sølips` ADV `1205→1201`、`迷星叫` EXP `1500→1497`、`ゆりかご` BAS `341→340`）、补全 `Zitronectar` EXP 物量 `1206` 与删除曲库 288 张缺失物量/谱师的 EXP/MAS/ULT 谱面，并同步更新 `src/chartle-slices151.json`。无 D1 迁移，已部署生产 Worker `66b37e3a-56e8-468c-8691-d2e8cb4542e8`。[更新日志](UPDATE_LOG_v177.md) · [交接与验证](HANDOVER_v177.md)

# v176 · 简洁版界面版本称号牌特效简化与 4 档静态底板色彩增强

2026-12-01。(1) **简化简洁模式版本称号牌与称号条特效**：彻底移除简洁模式下 `Spirit` / `Tribute` / `Legend` 版本称号牌的刺眼多层霓虹 `drop-shadow` 外光晕、闪烁彩虹轮廓动画（`verLegendContour108`）以及极光/扫光/星芒/星轨/星尘/色散叠加层，在主页、收藏品进度与资料预览中干净呈现官方原版牌面（仅保留极克制的单层中性立体投影，运行动画 `0` 个）；同步简化排行榜版本称号胶囊与文本称号牌外发光及资料预览底框，视觉更克制耐看；(2) **增强简洁模式 4 档静态底板显色度（浅色 + 暗色双模式）**：在不破坏静态无动效前提下，提高银底（清澈冰银蓝）、金底（暖润丝缎金）、白金底（香槟珠光 + 冰蓝双段）与虹底（柔彩棱镜全色谱）在浅色与暗色简洁模式下的色彩饱和度、边框清晰度并适度调低内层卡片遮罩不透明度，同时强化彩色底板顶部与排行榜副文案的高对比度可读性；全站 25 屏暗色对比度审计仍保持 **0 项异常**，11 套经典主题零改动。无 D1 迁移，已部署生产 Worker `901ce3bb-d602-4b41-82f3-42ae2193c960`。[更新日志](UPDATE_LOG_v176.md) · [交接与验证](HANDOVER_v176.md)

# v175 · 简洁版界面性能深度优化（移动端滚动提速 6 倍、零后台动画）与全站 25 屏暗色模式对比度清零

2026-12-01。(1) **根治简洁版界面卡顿**：移除 `:root` 上触发全文档失效的否定 `:not(:has(...))` 令牌规则，改为单属性快速匹配并覆写全部 28 个 `--ds-* / --glass-* / --ui-*` 共享令牌；简洁模式自动桥接 `lowmotion` 低动效通道并关闭标题走马灯/扫光等全部残留动画（运行动画 `0` 个），主列由全页 `flex-direction: column` 改为 1-pass `block` 布局；桌面侧栏与移动端抽屉改为按视口懒加载（移动端立减 335 个冗余 DOM/SVG 节点），同步修复抽屉首次打开被 `IntersectionObserver` 提前关闭的竞态；`MutationObserver` 改为 `requestAnimationFrame` 合帧 + 状态 diff 记忆化（样式重算次数降低 61%，4× CPU 限速移动端 12 帧滚动由经典版 `867ms` / `v174` `364ms` 降至 **`127ms–141ms`**，提速 6.1 倍）；(2) **全站 9 视图 + 16 弹窗暗色模式看不清问题彻底清零**：暗色简洁模式桥接深色底层主题并覆写全部中性暗色令牌，彻底修复个人主页「下一步目标」（`.insight-goal` 白底白字）、乐曲成绩与 B50 卡片（`article.scorecard`）、分类 OP 子轨（`.subrail`）、收藏品曲目卡（`button.title-song`）、工具箱、待打清单、推分/补 OP 建议、导图、谱面查看、乐曲情报、称号查询、随机抽曲、定数变化、名片制作、谱面详情与许愿箱等全部 25 个界面的浅色渐变穿透与深字/白字撞底问题，自动化对比度扫描全部 **0 项异常**。无 D1 迁移，已部署生产 Worker `25a270c5-2ca6-4106-bd24-f68c1d3c6710`。[更新日志](UPDATE_LOG_v175.md) · [交接与验证](HANDOVER_v175.md)

# v174 · 实验性「简洁版界面」（全新静态柔和底板 + 鲸鱼娘标识 + 左侧分组导航 + 首页功能入口矩阵 + 工具箱低显眼切换入口）

2026-12-01。(1) **工具箱底部低显眼实验性开关**：默认完全保持原有 11 套经典主题零改动；仅在「工具箱」弹窗最底部虚线分隔的「实验性」区域提供「简洁版界面」开关（采用原生 `<input type="checkbox" switch>` + 降级开关实现，严格遵循 `script-src 'self'` CSP），简洁模式内左下角可随时一键「返回经典界面」无损切回，亦支持 `?ui=clean` / `?ui=classic` 链接预览与多标签同步；(2) **参考落雪（LXNS）工作台的清晰导航与首页入口矩阵**：桌面端重构为 252px 固定左侧栏（鲸鱼娘品牌图标 `/theme/avatar-blue-whale-reference` + 紧凑玩家卡 + 「主要视图 8 项 / 常用功能 8 项」分组导航 + 底部固定 `浅色 / 深色 / 自动` 色彩模式切换与返回经典按钮），移动端采用原生 `<dialog>` + CSS Scroll Snap 左滑抽屉与顶部 54px 极简工具栏；主页新增 4×2「常用功能入口」卡片矩阵与扩展快捷条，所有核心页面与工具均可在 1 次点击内直达；(3) **保留柔和静态底板颜色与浅/深双色全页面适配**：个人主页名片与排行榜行在简洁模式下仍完整保留无底/银底/金底/白金底/虹底 5 档底板色彩，但大幅调淡为低饱和度柔和静面质感并彻底关闭扫光、旋转光环与背景装饰动效；全 8 个主视图、筛选面板、成就控制台、统计表格与弹窗均完成浅色/深色高对比度重写，桌面 1440px 与移动端 390px 零横向溢出。无 D1 迁移，已部署生产 Worker `14ed9ebe-f301-4589-9f98-12cdd17310d6`。[更新日志](UPDATE_LOG_v174.md) · [交接与验证](HANDOVER_v174.md)

# v173 · 全曲库别名 3 倍扩容（日服/国服未上线曲 + maimai DX 联动热门别名）与全端智能别名检索提速

2026-12-01。(1) **全曲库别名与拼音大扩容**：内置别名由 `974 首 / 1,888 条` 跃升至 **`1,688 首 / 5,600 条`**（接近 3 倍），拼音/首字母索引由 `464 首` 扩至 **`1,843 首`**（含全部中文别名拼音与英文缩写）；(2) **maimai DX 跨游热门别名精准导入**：基于 LXNS / YuzuChaN / Lingrottin 多源共识严格按曲名+曲师交叉匹配 `650` 首共有曲，为 `606` 首引入 `1,898` 条干净热门别名（剔除舞萌谱面黑话、群梗、低俗词与 ID 撞车词）；(3) **日服独有曲与低别名高辨识度补全**：通过 `data/curated-aliases173.json` 与幂等脚本 `scripts/build-aliases173.mjs` 将 297 首日服独有/国服未上线曲及全部 ≥14.5 高难曲的 0 别名全部清零（100% 覆盖），并自动传播至对应 `8xxx` WORLD'S END；(4) **网页与 QQ 机器人检索全面升级**：共享 `searchNorm173`（NFKC + 260+ 简繁/日文汉字折叠 + 平片假名互通 + 标点宽松剥离）、空格多词 AND、别名拼音直搜、`Math.max` 综合评分与 QQ 10 档排序、修复 `aliasIndex` 合并缓存失效与「乐曲情报/称号查询」别名搜索缺失，并在自动补全/待打清单/计算器与歌曲详情页新增命中/常用别名胶囊展示。无 D1 迁移，已部署生产 Worker `cb02a366-2048-4127-86b4-db40e25f2b1b`。[更新日志](UPDATE_LOG_v173.md) · [交接与验证](HANDOVER_v173.md)

# v172 · 虹底 OP% 彩虹渐变、排行榜方案 D、QQ 猜歌限定范围与统一查歌揭晓卡、高低擂台隐藏右侧定数及 Wordle 去「特征」

2026-12-01。(1) **虹底 OP 百分比重构**：个人主页虹底 `.compact-op strong` 改为连续无缝宝石棱镜彩虹渐变（含 `%` 符号），虹底点缀色与 Canvas B50 OP KPI 同步升级去蓝紫；(2) **排行榜全 5 档应用方案 D「流光月铂」**：全 4 类排行榜、个人排名横幅与后台玩家卡同步提亮为珍珠奶白香槟白金、月光冰露银、蜂蜜鎏金与星梦极光虹，暗夜三主题保持无底板深色玻璃与亮板深字高对比；(3) **QQ 机器人猜歌限定范围**：5 大互动猜歌全部支持叠加限定等级/多等级/等级区间/定数区间/上下界/多曲风/全 22 代版本（日服独有版本自动切日服）/区服/黑谱与无空格中文连写；(4) **统一查歌图揭晓 + 看谱猜歌紧凑防刷屏**：曲绘猜歌、看谱猜歌、Wordle 及开字母猜中统一发送 `查歌` 同款乐曲总览卡（`1280×700`），看谱猜歌游玩阶段 4/6/8 小节横向拆列保持 1:1 比例防刷屏，升级帮助图至 `qqbot-help/v172/`；(5) **高低擂台隐藏右侧定数（网页 + QQ）**：作答中隐藏右侧基准曲数值（显示 `基准曲 · ?`），答对不泄露新右侧数值，答错或放弃后双边揭晓；(6) **Wordle 去除「特征」列**：表格收口为 8 列。无 D1 迁移，已部署生产 Worker `cdca87e2-c2b6-4c7a-803c-b7ad5c2405dd`。[更新日志](UPDATE_LOG_v172.md) · [交接与验证](HANDOVER_v172.md)

# v171 · 待打清单毫秒级乐观响应重构与个人/导图 5 档底板全面提亮（白金底「流光月铂」）

2026-12-01。(1) **待打清单根治 2–3 秒卡顿**：前端全部操作（加入清单、达成/重开、行内改目标、删除、一键推荐、B50 沙盒转入）重构为 0ms 乐观更新 + 有序单链后台同步（带临时 ID 映射、防旧响应覆盖与失败自动回滚），消除每次操作后多余的 `GET /api/todos`，冷打开不再阻塞弹窗；后端 `POST /api/todos` 合并统计查询并支持 `env.DB.batch` 批量写入；修复 `courseRowsForVersion105` 引发的 `getTodoSongCatalog166` 缓存穿透。模拟 600ms 延迟下添加/改目标/删除均降至 0.4ms–1.9ms；(2) **全 5 块个人底板与 Canvas 导图重构**（无底板采用方案 A「晶曜冰铂」，银/金/白金/虹采用方案 D「流光月铂」，彻底消除旧版白金底昏暗土黄与暗棕斜切影；排行榜底板颜色按要求保持现状）。无 D1 迁移，已部署生产 Worker `02c555d4-2378-49ad-b7f9-541110066921`。[更新日志](UPDATE_LOG_v171.md) · [交接与验证](HANDOVER_v171.md)

# v170 · 纯白底普通称号、官方 CHUNITHM-NET 样式 ULTIMA 称号与相关称号按稀有度升序排序

2026-12-01。(1) 全站（主页、称号预览、排行榜、称号查询、查看乐曲、后台）与全部 Canvas 导出长图统一将普通称号改为纯白底 `#ffffff` + 深黑字，消除原有蓝紫青渐变带来的虹色误导；(2) 参考官方 CHUNITHM-NET 究极称号重构全端与 Canvas 的 ULTIMA 称号牌（深炭黑外框、左右镜像斜角黑红切面双翼、纯白至香槟暖金中心与纯黑文字，暗夜三主题同步保持黑字清晰可读）；(3) 「查看乐曲 / 乐曲情报」底部相关称号按颜色高级程度由低到高排序（普通 → 铜 → 银 → 金 → 白金 → 虹 → ULTIMA → 特殊/专框），上方为普通称号、下方为高级称号。无 D1 迁移，已部署生产 Worker `61dac7e3-a03e-4783-94e0-090cb29a9dcb`。[更新日志](UPDATE_LOG_v170.md) · [交接与验证](HANDOVER_v170.md)

# v169 · 高低擂台 4 档猜测难度（仅 MAS/ULT）、查看谱面去精选、Wordle 简洁提示与 QQ 机器人 5 大互动猜歌小游戏

2026-12-01。(1) 高低擂台严格限定仅对比 `MAS` 与 `ULT` 谱面（曲绘右上标注紫标 `MAS`/黑红标 `ULT`），新增 4 档猜测难度「好猜（≥14.5 热门）/ 标准（≥13.0）/ 偏难（定数差 ≤1.0 窄窗）/ 地狱（≤13.5 冷门 + 定数差 ≤0.6）」，全控件 390px 单行零换行零省略；(2)「查看谱面」移除精选快捷行；(3) Wordle 输入框去除曲目示例，精简为 `输入曲名 / 别名 / 拼音`；(4) QQ 机器人零迁移新增群内/私聊 5 大互动猜歌小游戏（无需绑定、群内共享进度）：`猜歌`（曲绘切片高清海报）、`看谱猜歌`（1:1 原比例 `sdvx.in` 实谱海报）、`开字母`、`wordle`、`高低擂台`（及 `小游戏` 菜单），支持 `猜` / `开` / `高` / `相等` / `低` / `提示` / `换一段` / `放弃`，帮助一图流升级至 `qqbot-help/v169/`。无 D1 迁移，已部署生产 Worker `d13ae0ba-3e71-4a63-b1f8-168c535280ed`。[更新日志](UPDATE_LOG_v169.md) · [交接与验证](HANDOVER_v169.md)

# v168 · 高低擂台三按钮、看谱猜歌 1:1 无压缩实谱、单行紧凑排版收口与称号查询已获得/未获得标记

2026-12-01。(1) 高低擂台改为单行「高 / 相等 / 低」三按钮并严格判定相等；(2) 修复看谱猜歌谱面图片纵向高度被压缩问题，严格按 `sdvx.in` 原图 1:1 比例绘制并通过滚动区查看多小节；(3) 看谱猜歌「猜错默认（揭露情报 / 扩展谱面 +2）」与「收藏品进度 → 我的角色」4 按钮（选择角色 / 升级计算 / 角色故事 / 刷新角色）均锁定单行不换行；(4) 核查落雪（LXNS）CHUNITHM 接口确认其仅提供当前佩戴称号 `player.trophy`、不提供全量持有称号列表，「称号查询」同步接入云端 `/api/sources/:id/trophies` 清单，具备完整个人清单时准确标注「已获得 / 未获得」及「仅未获得」筛选，仅佩戴单称号时不误标未获得。无 D1 迁移，已部署生产 Worker `deaf5a25-60ec-483d-ae92-35a8257dbbea`。[更新日志](UPDATE_LOG_v168.md) · [交接与验证](HANDOVER_v168.md)

# v167 · 主导航新增【小游戏】与单行左右滑动、主页同款称号牌展示、角色升级按钮强化及 QQ `b30` 修复

2026-12-01。(1) 主菜单栏新增第 8 项【小游戏】（全页内嵌猜歌大厅全部 5 玩法，右上提供梯度表/出勤宾果入口且支持谱面查看器一键返回），并将主导航栏改为全视口单行横向平滑滚动（不再分两行显示）；(2) 「收藏品进度 → 我的角色」计算器跳转按钮升级为醒目的青靛高亮「角色升级计算 →」按钮；(3) 乐曲情报、查看歌曲底部相关称号与称号查询统一改为个人主页同款金属/宝石称号牌及官方版本贴图展示（完整适配 11 套明暗主题）；(4) 修复 QQ 机器人 `b30` 及其组合写法（`b30` / `/b30` / `b30日服` / `b30mate` / `b302026` / `b30 MAS` / `old30` 等），修复 `parseComboCommand107` 字母 `s` 误命中 `mas` 与导出层 `customLimit` 强制校验，确保严格输出 30 曲。无 D1 迁移，已部署生产 Worker `b0b80e84-6334-4072-ac6e-b61900e20cad`。[更新日志](UPDATE_LOG_v167.md) · [交接与验证](HANDOVER_v167.md)

# v166 · 全链路性能优化加速（统计数据 / 待打清单 / 后台管理 / 资源缓存）与版本称号导图对齐分数列表风格

2026-12-01。(1) **统计数据与全站访问加速**：压缩 `read_cache99` 群体键由 ~50KB 至 ~140 字节、去除 `json_valid(payload)` 并引入按 `generation` 校验的 L1 预序列化缓存 + Cloudflare `caches.default` 边缘缓存与 `ETag`/`304`（覆盖 `/api/community`、`/api/community/chunirec`、`/api/community/chunisupport`、`/api/catalog/query`），为 `/theme/*` 与 `/asset/*` 补齐 `ETag`/`304`，前端增加 90 秒站内统计缓存与预计算排序键（线上默认站内统计由 7,136ms 冷 / 1,074ms 热降至 ~305ms）；(2) **待打清单彻底去卡顿**：新增 O(1)/O(K log K) 逐位一致 B50 差值引擎 `prepareFastB50Delta166`（50 曲实测 `349ms → 3.4ms`，提速 102.6x）、`rowByKey105` O(1) 索引、拆分选曲区与列表区局部渲染、预归一化检索防抖及即时打开后台刷新；(3) **后台管理全面提速**：服务端新增 20 秒 `adminDatasetCache166`（写操作自动失效）、修复 `ensureAdminData107` 阻塞、`health-audit`/`audit`/`wish-comments` 并行化、`/api/admin/samples` 复用缓存、`sampleChartCounts99` L1 缓存及前端 25 秒 GET 视图缓存；(4) **版本称号进度图对齐「分数列表」风格**：`qq164BrowserVersionTrophy` 完整复刻旗舰版分数列表的顶部品牌条、1600px 底板玩家头卡（所查版本称号达标点亮/未达标灰度）、5 格 KPI、52px 横向渐变等级分节条（按等级 LV 分组）与 7 列曲绘成绩卡。无 D1 迁移，已部署生产 Worker `aef8299b-9d69-4b64-bfb6-760058919590`。[更新日志](UPDATE_LOG_v166.md) · [交接与验证](HANDOVER_v166.md)

# v165 · 修复次级页面设置栏露出与导出图弹窗紧凑同行排版

2026-12-01。(1) 修复顶部成绩设置栏（`#v105ScopeBar`）在「收藏品进度 / 统计数据 / 计算器 / 排行榜」页面意外露出的问题，全视口严格仅在「个人主页 / 乐曲成绩 / 分类 OP」展示；(2) 重排「导出定数表 / 导出 OP 进度长图」弹窗，将「曲库」下拉框与「含删除曲」复选胶囊合入同一水平行并等高对齐，同步收紧弹窗间距与移动端 2 列控件布局。无 D1 迁移，已部署生产 Worker `296d8a13-1fc4-4ac3-9f20-0efba5f863a9` 并通过双域名实测。[更新日志](UPDATE_LOG_v165.md) · [交接与验证](HANDOVER_v165.md)

# v164 · 11 项体验与功能全面升级、QQ 版本称号进度图、三区服精准删曲与 11 套官方主题（重做 SUN、新增 AIR / ORIGIN）

2026-12-01。(1) 我的角色新增「等级进度（`Alt+L`）」快捷跳转计算器；(2) 待打清单升级为带曲绘的纯曲名检索 + 独立难度按钮、显示歌曲分类、行内快改目标且详情关闭自动回到待打清单；(3) 全站排行榜移除 `【落雪】/【水鱼】` 来源角标；(4) 修复猜歌大厅 MATE 独有曲显示「未游玩」；(5) 谱面查看器新增一键返回原弹窗按钮；(6) 彻底移除看谱猜歌离线矢量模拟谱面，修复 `chartle-crops151.json` 键名并 100% 使用 `sdvx.in` 高清实谱截图；(7) 看谱猜歌新增每轮默认提示模式切换及手动「扩展谱面（+2小节）/ 揭露歌曲情报 / 换一段 2 小节」；(8) QQ 机器人新增按等级分组的「版本称号」进度导图（顶部称号牌按达标点亮或灰度显示）并升级帮助一图流至 `qqbot-help/v164/`；(9) 美化等级分数列表 PNG 导出，升级 OP 导图进度条分档至 `99.5` 虹极 / `99` 虹 / `97.5` 白金 / `95` 金 / 银灰并去除档位颜色文字；(10) 曲库拆分为国服 / 日服 / 国际服 + 独立「含删除曲」复选框（国服精准 65 首、国际服 1,616 在库 + 57 首真实删除曲，排除日服独占误标），新增「含导入/手动」与「仅落雪/水鱼」成绩来源筛选；(11) 移除页脚 `↗` 箭头并统一排版，全面重做 `SUN` 主题并基于官方历史素材新增 `AIR`（浅色折纸晴空）与 `ORIGIN`（暗色初代鎏金）共 11 套官方主题。无 D1 迁移，已部署生产 Worker `0800c18a-82a1-446d-aea7-c43fd6334b7a` 并通过双域名验收。[更新日志](UPDATE_LOG_v164.md) · [交接与验证](HANDOVER_v164.md)

# v163 · 开放单曲榜与调整《星界のプレアデス》查看入口

2026-11-28。单曲榜接受默认档案中的有效成绩，支持同步与 CSV／JSON 导入，日服曲也能用导入成绩上榜。按现有隐私设置展示，已验证数据源跨账号去重沿用最近一次符合条件的同步记录。OP、Rating、角色等级榜使用落雪或水鱼。歌曲详情可查《星界のプレアデス》ULT 的 15.6 定数与 2,500 物量，高清谱面入口提供 EXP、MAS。已部署生产 Worker `61791f89-8926-4759-b001-a5b461d666db`，四类榜单已刷新。[交接与验证](HANDOVER_v163.md)

# v162 · 更新日服谱面与修复 QQ 查谱

2026-11-28。日服 MATE 与 SEGA 11 月 26 日在库名单对齐，收录 1,711 首普通曲、6,958 张普通谱面和 71 张 WORLD'S END。补录《星界のプレアデス》先行解禁的 ULT 15.6，保留 MAS 13.0，补充 EXP／MAS／ULT 谱师、物量、双语情报和红／紫高清谱面。ULT 暂通过完整实机视频查看，绿／黄／红的精确定数待确认。《狂命》《OUTRAGE》等日服曲可直接用 QQ「查谱」调用。沿用现有界面样式，无 D1 迁移。已部署生产 Worker `6e78103b-e1f8-4d8d-8bf8-77d2bc9d305e`，双域名线上验证通过。[来源与验证](HANDOVER_v162.md)

# v161 · 日服 CHUNITHM MATE 曲库更新（2026/11/26 新增 9 曲、3 张 WE 曲绘与 2 处定数核准）

2026-11-28。同步更新日服 CHUNITHM MATE（25000）在库曲目与多源核证定数：(1) 新增 2026/11/26 上线的 9 首新曲（`PEACE BREAKER` 15.3、`Blur ℃ircuit` 15.1、`EVERYTHING I CAN LAYER` 15.3、`星界のプレアデス` MAS 13.0 / ULT 15+ 15.6、`The Cursed Doll` 13.6、`oboro` 13.7、`Glitter-Glitter` 13.0、`Zitronectar` 14.7、`Earthly Light` 14.8），在库总曲数升至 1,711 首（6,958 张谱面，0 未知定数）；(2) 按 OTOGE DB / MATE 作者表 / dp4p 三源交叉核证更新 `SQUAD-Phvntom-` EXP（13.0 → 13.3）与 `Linked Tune` EXP（10.5 → 10.7），补齐 5 处缺失谱师/物量字段；(3) 拉取并打包全部 9 首新曲及 3 张新 `WORLD'S END` 谱面（`8333 アージェントシンメトリー [両]`、`8334 Aleph-0 [両]`、`8335 サドマミホリック [両]`）共 12 张官方 SEGA 曲绘（全库 1,996 张），同步更新 `sdvxin` 谱面索引、全站公开检索词典与「乐曲情报」（全库 2,000 首索引 / 2,093 个详情 ID，9 首新曲均配齐 wikiwiki 中日双语情报），并仅对 MATE（25000）定数表/版本曲目图升级 R2 缓存前缀至 `v161/` 以即时反映新曲。无 D1 迁移。

# v160 · 乐曲情报新增相关称号

2026-11-27。乐曲情报与「查看歌曲」底部新增相关称号及获取条件，保留单曲彩蛋、多曲组合、联机与特殊条件记录，排除常规红、紫、黑谱同名 AJ 称号以及全版本制霸类 `Spirit / Tribute / Legend of ...` 称号（称号查询总图鉴仍完整保留）。修复历史日服曲库漏连，并合并相关称号脚注、写法变体。站内移除外部曲目导览快捷链接、名称及相关链接数据。[交接与验证](HANDOVER_v160.md)

# v159 · 补全乐曲情报并整理角色称号

2026-11-27。乐曲情报浏览从 1,700 条增至 1,991 条，覆盖 2,084 个详情 ID，补充曲目背景、曲名典故、联动收录与创作信息。白金与虹分类移出各 602 条角色同名称号，在白金分类提供一条可按角色名查证的获取说明。移除黑色筛选；特殊分类保留 61 条图鉴记录。已通过全库一致性检查和移动端 Chrome 流程验证，并发布至 Cloudflare。部分曲目的资料使用公开 Wiki 快照。[版本交接、来源及验证](HANDOVER_v159.md)

# v158 · 查看歌曲紧凑重构（官方评级色阶、2+2/2+3 难度网格、顶部防换行、底部中日双语乐曲情报）与工具箱「称号查询 / 乐曲情报」

2026-11-27。(1) **全局弹窗关闭按钮防换行根治**：统一升级 `dialog > .dialoghead` 为 `minmax(0, 1fr) auto` 网格布局并锁定关闭按钮 `white-space: nowrap; word-break: keep-all; inline-size: max-content`，彻底修复长曲名（如《混沌を越えし我らが神聖なる調律主を讃えよ》）在移动端导致右上角「关闭」折成两行的问题；(2) **「查看歌曲」紧凑重构与官方评级色阶**：将原 6 格稀疏详情卡重排为对称紧凑双层数据面板（上排 `58%/42%` 居中分数与官方色阶评级——`SSS+` 彩色虹光渐变、`SSS` 白金色金属渐变、`SS+/SS` 金橙、`S+/S` 银蓝/金属银、`AAA–A` 绯红、`BBB–B` 钴蓝，完整适配 9 套明暗主题；下排 `0.78fr / 1.54fr / 0.90fr / 0.78fr` 保证 `OVER POWER` 全视口零省略完整显示），同曲所有难度改为 6 列等分网格（4 难度 `2+2`、含 ULTIMA 5 难度 `2+3`，精简 `AJC/AJ/FC` 缩写），点灯徽章内嵌曲头、操作条与目标分差收紧，大幅提升单屏信息密度；(3) **工具箱优化与「称号查询 / 乐曲情报」上线**：去除工具箱卡片多余灰色分类标签、仅保留固定项「快捷」徽标并取消全名与说明截断省略号；新增「称号查询」（聚合 LXNS 5,620 条与 wikiwiki 5 页称号图鉴，严格四层过滤排除单曲红谱 AJ 金、白谱 AJ 白金、黑谱 AJ 黑常规谱面称号，保留 3,468 条全系列/彩蛋/段位/联机/绝版称号并支持按稀有度、分类、国服可拿、搜索及曲目直达查看详情）；新增全曲「乐曲情报」（按 `id % 20` 静态分片按需加载，整合 wikiwiki 日文原条、RemyWiki 与官方地图/课题曲资料，支持工具箱独立双栏/折叠浏览，并在「查看歌曲」最底部以「上方中文 + 下方小字引号原文」展示，无 D1 迁移）。

# v157 · 原创曲跳转角色故事、全端混合 B50 查询与 QQ 机器人多数据源切换/合并

2026-11-27。(1) **原创曲直达对应角色故事**：在歌曲详情弹窗（`#detailDialog`）与高清谱面查看器（`#chartViewerDialog152`）为原创曲自动匹配对应的 CHUNITHM 官方角色与剧情译文（融合 `chunithm-stories139.json` 曲目索引、`maps.json` 课题曲角色关联及 Remix/变体曲名智能归一化，覆盖 95%+ 原创曲），展示角色头像、世界观与章节数，支持一键关闭详情并精准跳转至该角色剧情正文及关联角色切换；(2) **混合 B50 全端直达查询**：QQ 机器人新增原生全曲混合 B50/B30/自定义曲数指令（`混合b50` / `混合b50 mate` / `b 混合` / `b50 混合 mate` / `b50混合` / `hb50` / `m50` / `混合b30` / `混合b40` / `混合b200` 等，不拆 Old 30 / New 20、按选定定数全曲混合计算 Rating，解决国服查 MATE 定数 NEW 20 空白问题），网页端同步在 B50 摘要条新增「查全曲混合 B50 / 返回官方 B50」一键切换并在工具箱新增「混合 B50」直达入口；(3) **QQ 机器人数据源查看、切换、选择与多源合并**：零 D1 迁移复用 `users.preferences_json.qqBotSource`，支持 `数据源`（查看序号/类型/成绩数与当前模式）、`切源 2` / `切换数据源 水鱼` / `选择数据源 落雪`（持久切单源）、`合并数据源` / `合并数据源 1+2` / `合并数据源 落雪+水鱼` / `合并数据源 补全` / `合并数据源 关闭`（支持全源或指定多源按「取最优」或「主源补全」策略合并，覆盖全部图片与文字查分指令）以及单次临时参数 `源:水鱼` / `源:合并` / `源:1+2`；同步在 `/qq-bot` 网页端上线 CSP 安全的数据源与合并设置面板，升级帮助一图流 R2 缓存前缀至 `qqbot-help/v157/`。

# v156 · 修复 STAR 主题名片白字、恢复经典导出图风格、QQ 机器人自定义 B20–B200 与达成率日服曲库支持

2026-11-27。(1) 修复 `STAR`（同步加固 `PARADISE LOST`）主题下个人主页金属/虹底板名片昵称因 `.feature-page h2` 全局白字覆盖导致的白色不可见问题，显式保证亮色金属底板（银/金/白金/虹）上的玩家昵称与信息使用高对比深色墨水，无底板暗色卡保持星光白字；(2) 完整保留网站 UI 的 `v155` 视觉收敛改进，并将全部 Canvas 导出图片（B50/自定义分表、分数列表、定数表、个人名片、我的 OP/分类 OP 报表、QQ 单曲总览卡、版本曲目图与帮助一图流）恢复为经典的街机鲜明风格（含 7px 棱镜边框、亮色金属/虹底板、立体渐变 OP 进度条与彩色列头，保留英文单词不断词优化与 `draft.theme` 同步修复），升级帮助与版本图 R2 缓存前缀至 `qqbot-help/v156/`、`qqbot-version/v156/`；(3) QQ 机器人与自定义分表新增任意曲数分表指令（`b20` / `b30` / `b40` / `b100` / `b200` 及 `b 40` / `fb AJ200` 等，最高支持 `B200`，超限友好提示，完整保留 `b` / `b50` / `b 2026` 官方分表口径）；(4) QQ 机器人全部达成率排行（`sss` / `sssp` / `aj` / `ajc` / `fc` / `ssp` / `ss` / `sp` / `s`）完整支持国服与日服曲库切换：默认国服曲库搭配国服定数（中二节奏2027），提及「日服 / 日服曲库 / jp / 日服+删除曲」自动切换至日服曲库搭配日服定数（MATE，或指定日服版本），支持连写与前后置参数写法。

# v155 · 全站 UI 与 7 类导出长图深度去 Slop 视觉重构（9 主题暗夜统一、布局再平衡与排版精修）

2026-11-27。全面应用 Unslop 视觉工程规范重构网站全部用户可见界面与全部 7 类 Canvas 导出图片，完整保留 9 大官方 CHUNITHM 主题壁纸与街机灵魂：(1) 新增权威终层样式 `src/unslop155.css`（基于 `color-mix(in oklab, ...)` 中性微着色与 4px 间距/嵌套圆角体系），压实双顶栏、统一导航/分段控件单主色高亮（去除彩虹底线与紫蓝硬编码渐变）、清除许愿箱紫粉渐变/工具箱突兀黄底（新增安静分类标签并保留 2 列结构）/排行榜突兀深蓝徽标与暗夜主题霓虹绿边框溢光、平衡计算器双列+通栏反查布局消除大块留白、补全名片制作工坊全部 9 套主题色标并精修 `/qq-bot` 独立终端页样式；(2) 重构全部 7 类 Canvas 导图引擎——为 `shareBoardSpec108` 新增 `PARADISE LOST` / `STAR` 暗夜适配金属/虹底板彻底消除暗夜 B50/分数列表/名片/OP 导图顶部刺眼白块；加大 B50 卡片呼吸感并优化层级间距；修复定数表与版本曲目图英文单词腰斩断行并统一单主色条；修复分数列表灯牌偏移；为名片默认视图新增 4 格成就摘要条消除底部 40% 空洞；收敛我的 OP/分类 OP 次级卡片为单色高对比阶梯与极简小圆点芯片以突出顶部 Hero OP；升级 QQ 单曲总览卡为高对比深岩建筑行并去除厚重描边水印；重构 QQ 帮助一图流去除蓝紫/紫粉渐变列头并升级缓存前缀至 `qqbot-help/v155/` 与 `qqbot-version/v155/`。

# v154 · QQ 机器人 1 步绑定（支持跨群 union_openid 与 100% 旧绑定保留）及站内统计 MAX 率排序

2026-11-27。(1) 升级 QQ 机器人绑定为 1 步极简流程：登录 `/qq-bot` 自动生成 8 位一次性绑定码并支持一键复制「绑定 XXXXXXXX」（含外部同源 `/qq-bot/client.js`，严格遵循 `script-src 'self'` CSP），在 QQ 群 `@大肥鹅` 或私聊发送即原子核销并完成关联，同步兼容旧版 12 位临时码流程；(2) 新增 `author.union_openid` 跨群/私聊统一身份识别（当 QQ 平台下发时支持一次绑定全群/私聊互通），并保留 `qq_bot_links132` 全部既有会话记录且在命中旧绑定时静默双写升级，确保已绑定用户零掉线、无 D1 迁移；同步更新 `help` 指令一图流缓存前缀至 `qqbot-help/v154/`；(3) 为「统计数据 -> 站内统计」（及「外部数据」）增加「MAX 率」排序，桌面端表头评级按钮与移动端排序下拉框同步支持。

# v153 · 排行榜及群体样本按数据源去重

2026-11-27。多个账号绑定同一落雪好友码或水鱼账号时，OP、Rating、单曲、角色等级榜与后台榜单只计入有效记录中最后一次同步的成绩。站内群体样本只计一份，沿用档案资格及退出设置。见 [更新日志](UPDATE_LOG_v153.md)。

# v151 · 中二节奏2027/2026 定数重构、游乐场与 EXP-WE 谱面工坊、网页与 QQ 6 档 OP 导图及 UI 视觉层次精简

2026-11-26（已发布 Cloudflare 版本 `958679fc-8f25-407f-823c-852fbf0f952a`，回滚基线 `ccf1bc57-0a2a-42b4-b2e9-f5b56b7646ee`）。接续 `v150` 完成六大板块升级、移动端细节收口与工具箱统一归整：(1) 新增 `中二节奏2027`（24527，默认首项，XVX 定数 + XV/XVX 新曲池）与 `中二节奏2026`（23026，第二项，VERSE 定数 + LMNP/VERSE 新曲池），并将 `X-VERSE` / `X-VERSE-X` 改为与日服一致的单版本划分与计算，全站及各类分表/定数表/分数列表导出同步生效；(2) 上线站内「指令速查」弹窗（无滚动 3 等分胶囊 + 精简紧凑卡片）并精简 QQ 机器人与自定义分表指令（兼容旧全称、支持无空格连写与主题后缀），QQ 分数列表支持「仅已游玩 / 全部谱面」双口径筛选，支持特定等级细定数 OP 与显式可选全谱面模式；(3) 彻底重做「我的 OP / 分类 OP」1440px 导图引擎——严格统计 LV 10–15+（日服含 LV 16）、接入 9 主题与玩家底板/称号、实现网站同款 6 档金属/宝石渐变 OP 色阶与 3D 晶面高光进度条并根除元素重叠，同时完整接入网页端导出弹窗；(4) 上线纯前端零 D1 写入的「谱面工坊 & 互动工具」（sdvx.in 风格仅 EXP/MAS/ULT/WE 谱面查看、4 合 1 猜歌大厅、自定义梯度表 Tier List 与 5×5 智能出勤宾果；隐藏「看谱猜歌」前台入口），并将全部 6 项新增工具统一收纳进重排后的宽松极简双列「推分与工具箱」（全端严格 2 列一行、固定顶栏、移除主页与顶栏多余入口条）；(5) 精简全站 UI 视觉噪点并完整保留核心立体视觉，收口移动端排版（乐曲成绩「分数列表 / 导出定数表 / 导出 OP 图」三钮同行等宽等高、「候补曲」移入 B50 分表下拉框、B50「自定义分表」压实收窄、重做「OP 倒挂」水晶切换按钮）。全量回归 136/136（新增 `tests/v151-arcade-charts-commands-browser.mjs`），三端一致 SHA-256 `3ee99aaa8d937df40265cc23218abc04a7b22f9238c08d7803476404bb9412c9`，无 D1 迁移，双域名线上验活通过。详见 [v151 更新日志](UPDATE_LOG_v151.md)。

# v150 · QQ 机器人完整长图与通用指令

2026-11-26。统一 QQ 图片指令一次返回完整长图，修复 B50 选版与个人成绩出图链路。群聊、私聊和站内面板均使用通用指令，help 提供参数示例。已上线。见 [v150 更新日志](UPDATE_LOG_v150.md)。

# v149 · QQ 机器人图片查分 + 裸页数续翻

2026-11-26 12:20 (`v149` 修订 2，发布 Cloudflare 版本 `7e0bd3b0-5420-4f2e-8a41-586f4df510c3`)：**个人查分 500 根因修复、定数表实色去点灯、JPEG 瘦身、AJC 率**：(1) 渲染数据接口误查 `sources.meta` 列，D1 报 `no such column` 导致全部分数列表/B50/OP 图片返回兜底文字，改为只取 `id,payload,preferences`；(2) 定数表 `overlayScores:false` 不再叠加个人灯牌，新增 `shareExportSolidTheme108` 与 `model.solid` 让底板/定数柱/曲绘格不透明，主题背景 100% 绘制；(3) 机器人出图统一 JPEG(0.92)，分数列表 7.7→1.6 MB、B50 4.8→1.0 MB、定数表 7.1→1.6 MB；(4) 新增 `AJC率` 指令与 `/AJC率15` 面板预设；(5) 发图失败提示带具体原因（上传/渲染/超时）。全量回归 135/135。

2026-11-25 (`v149`，发布 Cloudflare 版本 `5b2bfb3e-b8ce-4da9-b5a6-e87e819993c8`，回滚 `0a4de09a-bf79-4e66-8eff-948cd65a67f8`)：**QQ 机器人图片查分 + 裸页数续翻**（三端运行时 SHA-256 `bd2059d0fc1d84951708a5620cf49b9d0bec82ab8bd532425ee94272f719e7f1`）：(1) `分数列表`、`定数表`、`B50 / 分表` 默认返回站内 Canvas 同款渲染 PNG，含曲绘、底板、评级与灯牌，分页 60/81/50 条；(2) 自定义分表复用 `parseComboCommand107`，支持 AJ50、纯鸟、名刀、1JUSTICE30、柠檬、低难度 OP 倒挂等快捷指令；(3) 新增 `src/qqbot149.js`，通过 Cloudflare Browser Run + 5 分钟 HMAC 令牌复用站内渲染函数，PNG 写入私有 R2 并经 `GET /api/qq-bot/image/:hash` 公开只读；(4) QQ 富媒体上传（URL 直传）+`msg_type:7` 图片消息 + 文本页码提示，新增 `qq_bot_contexts149` 支持裸 `N页` 续翻（24 小时有效）；(5) 新增 `tests/qqbot149-render-browser.mjs`，三类图片实际产出 4.8–8.1 MB PNG；`qqbot132` 覆盖图片消息、上传、续页与账号隔离。构建、`validate-artifact`、`verify-release` 均 PASS，全量回归 135/135，生产 Browser Run 诊断返回 `{ok:true}`。

2026-11-26 (`v149` 修订，发布 Cloudflare 版本 `473ca2fe-fd1c-43be-98a0-a0a51dddce75`)：**QQ 图片查分修复 + OP 图片 + 定数表预渲染**（三端运行时 SHA-256 `e8676e81c8ed9e8bb41e523b7b8cdea8edf0788806542a1a12e748c989a961d7`）：(1) 修复所有图片指令不出图的根因——`page.waitForFunction` 用了 Playwright 参数签名，Cloudflare Puppeteer 抛 `null.polling`；改为 Puppeteer 签名后实测出图；(2) 修复个人查分 `sourceId` 为空——`qq132Player` 的 SQL 未取 `s.id`，导致分数列表/ B50 / OP 取不到成绩源；(3) 发图失败不再静默丢弃，降级为文字提示；(4) `我的OP`、`等级OP`、`分类OP` 改为 PNG 报表（总 OP/MAX/百分比 + 分组 OP 条，每页 8 组）；(5) 定数表预渲染 326 组 / 1050 页 JPEG（约 1.3 GB）存 R2 `qqbot-constants/`，机器人优先读缓存、未命中回退实时渲染；(6) 定数表按版本自动套主题（CRYSTAL→crystal、MATE→mate 等），历史版本强制日服曲库；(7) 重写 help 文案，给出图片指令完整格式与版本名；同步 `docs/deployment/QQ149_PANEL.md`。全量回归 135/135；生产实测定数表 1.6 MB（预渲染命中）、OP 0.6 MB、分类OP 1.2 MB。# v148 · 恢复手机谱面筛选排版

2026-11-25。恢复 v146 原有的筛选栏布局、间距和配色，修复底部露出背景和滚动穿透。全量回归 134/134，双域名上线验证通过。见 [v148 更新日志](UPDATE_LOG_v148.md)。

# v147 · 移动端筛选弹层遮挡与滚动隔离

2026-11-25。修复乐曲成绩和分类 OP 在移动端的筛选底部露缝、背景透出与滚动穿透。完善完成按钮文字对比度、关闭后的焦点与滚动恢复。134 组回归通过并已上线，双域名核验通过。见 [v147 更新日志](UPDATE_LOG_v147.md)。

# v146 · 自定义分表右上角总 Rating 联动分表均值与低难度更高 OP 快捷筛选及快捷键

2026-11-25。接续 `v145` 完成 2 项实用功能升级：(1) 导出「自定义分表 / 混合 B30/B50」时，顶部右上角总 Rating 由玩家官方 B50 Rating 改为当前自定义分表的精确 Rating 值，同步联动档位色、评级标签与 `自定义分表 RATING / 混合分表 RATING` 标题（官方 B50、个人名片、分数列表与定数表不受影响）；(2) 新增跨普通难度（`BAS~ULT`）的「低难度谱面 OP 更高」O(N) 倒挂检测与全场景快速入口——「全部成绩」搜索栏右侧新增一键按钮「⚡ 低难度OP更高」、筛选面板新增复选框与可移除条件芯片、全局新增 **`Alt + I`** 快捷键（自动切入全部成绩并临时放宽难度筛选、关闭自动还原），并在「自定义分表」接入 `低难度 OP 更高` 快捷预设与指令解析。133/133 组回归全通过（新增 `tests/v146-custom-rating-op-inversion-browser.mjs`），三端一致 SHA-256 `bb83b6cbdbb1afa9e7457c93c2af2415eb04adb0ea701d6c0c014a9b63bee906`，已发布 `f70cadfa-9b0b-40c1-b46c-851a857189cc`（回滚 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，无 D1 迁移）。详见 [v146 更新日志](UPDATE_LOG_v146.md)。

# v145 · 桌面端名片 760px 居中定宽与称号水平/垂直双轴居中修复

2026-11-25。接续 `v144` 修复桌面端个人主页名片视觉与对齐问题：(1) 撤销 `v142` 的 `max-width: none !important;` 覆盖，在 `>=761px` 恢复 `#profilePage .player-home.compact-profile` 为 `max-width: 760px; margin-inline: auto;` 的经典街机居中比例，消除宽屏下 `1140px–1280px` 过度拉伸留白；(2) 在 `>=961px` 将 `.profile-top` 定位于左右顶角并为 `.top-trophy` 建立对称中央安全通道（`padding: 2px 92px; margin: 0 auto 12px`），使版本图称号、文字称号板与终焉理论称号同步实现水平 `0.0px` 与垂直顶底差 `<= 1.0px` 双轴居中且与左右角标零遮挡（移动端/平板端保持原堆叠布局不变）。132/132 组回归全绿（新增 `tests/v145-desktop-profile-centering-browser.mjs`），三端一致 SHA-256 `e21f39704b7f22bafbef6474b3d05600e673c058d2a2cadd965dd133ee604f30`，已发布 `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`（回滚 `24b70aef-e848-4809-b7d1-f25bf7159e73`，无 D1 迁移）。详见 [v145 更新日志](UPDATE_LOG_v145.md)。

# v144 · 移动端 4+3 非滚动主导航防空栏修复、分数列表导出空下拉框清除与底板双刃流光 + 360° 能量环框升级

2026-11-25。接续 `v143` 完成 4 项精准修复与体验升级：(1) 移动端（`<=760px`）主导航 `nav.tabs` 重构为 12 列 `4+3` 两行非滚动网格（`overflow: visible`），彻底根除 Android Chromium 合成滚动层裁剪置空问题，7 个主页面一屏直达；(2) 修复 `body #shareExportDialog .export-field108 { display: flex !important; }` 覆盖 `[hidden]` 导致的单等级导出空「预览与保存」下拉框，改名「分页页码」且仅在「全部等级」多页（`pageCount > 1`）时按需展示；(3) 主页名片与底板预览上线 **棱镜极光双刃扫光（FX 1）+ 360° 环绕流光能量边框（FX 4）** 纯 GPU 动效组合，并清除旧样式 `interface67.css` / `interface68.css` 残留的 `!important` 彻底解决中轴亮线静止问题（白金色保持原样不变，`body.lowmotion` / `prefers-reduced-motion` 下 0 运行动画，离屏/隐藏自动暂停）；(4) 谱面详情「谱面定数变迁」折线图不再区分新框/旧框时期，直接合并为单一完整的 **14 代连贯轨迹（`STAR+` ~ `MATE`）** 并默认自动滚动对齐最新世代。131/131 组回归通过（新增 `tests/v144-nav-export-boardfx-browser.mjs`），三端一致 SHA-256 `ecd7bf01936d27f24c469226d97f4261f241d49528a669e545670c484afe384d`，已发布 `24b70aef-e848-4809-b7d1-f25bf7159e73`（回滚 `8b861014-40a5-498b-8ec0-b73f70ff2471`，无 D1 迁移）。详见 [v144 更新日志](UPDATE_LOG_v144.md)。

# v143 · 谱面全代定数折线图、1,709 条历史定数补齐、50 谱师/269 曲师全别名搜索、ALL AJC/SSS+ 尊荣铭牌与全站流畅度优化

2026-11-25。接续 `v142` 完成 12 项功能、数据与视觉性能升级：(1) 谱面详情页新增双纪元「谱面定数变迁」SVG 折线图（`GET /api/chart/constant-history` 14 代 O(1) 索引，分新框 `NEW~MATE` 10 代与旧框 `STAR+~PL` 4 代，缺测断线、升降标差、桌面 600px 零裁切、移动横向滑动、9 主题适配）；(2) 纯 HTTP 多源交叉核证补齐 7 个历史版本共 **1,709 条**缺失定数（10,015 条已知谱面 0 分歧，`14500/20000/20500/21000/21500` 全部达成 100.0%，`12500` 达 98.65%、`13500` 达 99.13%）；(3) 上线 **50 组谱师（179 单谱覆写）+ 269 组曲师（12 合名单元、55 短词词界护盾与互斥屏蔽）**全量别名搜索引擎（`src/creator-search103.js`）；(4) `ALL AJC`（曜金虹晕双星芒）与 `ALL SSS+`（冰晶全息棱镜）铭牌升级顶级尊荣特效（保留 `award-shine85` 与 `lowmotion` 0 动画契约）；(5) 9 套官方主题全线配置专属水印 `X / M / LMN / SUN / NEW / PL / CRYS / AMZ / STAR`；(6) 分数列表导出新增「全部歌曲 / 仅已游玩」及五色多选难度筛选，定数变化对照表移除「13+ 高难」并升级等级 + 多选难度筛选；(7) 移除故事典藏独立「站点原创 · 大肥鹅」页签并将其 6 章整合进「特别收录与联动角色」；(8) 演示档案「企鹅神」更名为「全理论值」并升级 `❖ 終焉・全譜面理論制覇 ❖` 称号框，全 8 演示多视口零折行零截断；(9) 修复桌面与移动滚动卡顿（`.scorecard { contain: layout paint }`、移动关闭 6 新主题 1080p 动画层、`rAF` 离屏暂停）及电脑端「统计数据」标签栏右侧溢出。130/130 组回归全绿（新增 `tests/v143-level-export-filters.mjs` 与 `tests/v143-constant-history.mjs`），三端一致 SHA-256 `9b182f2d267b590e2b37156d0719a32443c277fd899129afbf9414aea7870d45`（293 静态资产，1,984 曲绘），已发布 `8b861014-40a5-498b-8ec0-b73f70ff2471`（回滚 `be102377-ee2d-43ce-b934-045f4f1b6742`，无 D1 迁移）。详见 [v143 更新日志](UPDATE_LOG_v143.md)。

# v142 · OP 控制台旗舰立体视觉、六大历代主题与历史定数、WORLD'S END 全栈支持、全站桌面排版与暗紫/白块清零及 Cloudflare 成本优化

2026-11-25。接续 `v141` 完成八大板块交付：(1) **OP 控制台与分类 OP 旗舰立体视觉重塑**：主进度条加厚至 2.4× 对比副条（总览 `28px`/`24px`、分类卡 `22px`/`19px` vs 副条 `11px`/`10px`）配 3D 圆柱水晶高光与能量辉光；恢复双框斜切铸造立体成就铭牌（桌面 `50px`/移动 `44px`，全视口保留副标题）；升级内嵌玻璃副舱与桌面单列宽幅分类卡；移除评级分布 `S+` 项（合并计入 `S` 保持总数守恒）并将「未达 S / 未游玩」并入第 6 格（移动严整 `3×2`、桌面 `6×1`）。(2) **新增 6 大官方历代主题（共 9 主题）**：从 Wayback 抓取原版素材归档至 `releases/CHUNITHM_*_Assets/`，合成 `LUMINOUS`、`SUN`、`NEW`、`CRYSTAL`、`AMAZON`、`STAR`（红丝绒剧场暗夜系）共 30 件标准 WebP 与 6 份独立 CSS（`src/theme-*142.css`），全站 9 主题按 `xvx-mate-lmn-sun-new-pl-crys-amz-star` 排序并同步接入切换器、账号偏好漫游、PNG 导出 `3×3` 九宫格画布、名片制作器与 `/qq-bot`。(3) **新增三版早期历史定数与自动切主题**：新增 `STAR PLUS (12500)`、`AMAZON PLUS (13500)`、`CRYSTAL PLUS (14500)`（合计 6,690 条交叉核证定数、1,250 条未知 `null`，100% ID 匹配、`.7` 进位）；`auto` 模式下切换任意定数版本自动联动对应世代官方主题。(4) **`WORLD'S END`（WE）全栈支持**：打通落雪 / 水鱼 / CSV / JSON 四源 WE 成绩与汉字/星级读取；筛选器新增默认不勾选的 `WORLD'S END` 且严格不计入 OP / Rating / B50 / 称号；纯 WE 筛选与分类卡隐藏 OP 主进度条；段位进度打通 WE 课题曲（`difficulty: 5`）按 ID 或曲名+汉字精准匹配。(5) **许愿箱去序号/排版修复与 `PARADISE LOST` 暗紫/白块清零**：移除 `#4/#2/#1` 序号，修复 `.social-post-head100 > div` 挤压折行与弹窗吸顶，彻底清零许愿箱正文 `#3d304e`、评论计数浅紫块、展开评论区白块及全站 20+ 处漏网暗紫字与白块。(6) **电脑端全站布局统一、故事典藏左栏修复与工具箱 3 列美化**：根治 `#storyArchiveDialog139` 左栏溢出截半与纵向塌陷；锁定 `#versionPage` 4 收藏品按钮坐标；拉回 `↓ 降序` 按钮并统一 6 大页面工具栏；`#toolboxDialog` 桌面端升级 3 列立体玻璃工具卡 + 内嵌快捷 Dock。(7) **单曲排行榜改为每日 `00:00`（UTC+8）刷新**：`SONG_LEADERBOARD_REFRESH_HOUR=0`，前后端文案与回归同步。(8) **Cloudflare 2026-12-01 计费调研与 P0+P1 成本优化**：产出 `docs/CLOUDFLARE_COST_AUDIT_2026.md` 与 `docs/CLOUDFLARE_OPTIMIZATION_REPORT_v142.md`；关闭全量 `invocation_logs`（`head_sampling_rate: 0.1`、`traces: false`、`limits.cpu_ms: 10000`），释放 `/_jackets/*` 与 `/_bundled/*` 走免费无限 Static Assets，公告轮询退避至 45s（缓存 30s + 发布即刻失效）、访问心跳放宽至 5 分钟；执行生产 D1 迁移 `0015_cf_cost_opt142.sql`（3 树同步 `0017_cf_cost_opt142.sql`）删冗余索引 `idx_lb_charts107`、建低分局部索引 `idx_sample_charts_low_score142`、零变更跳过重写并压缩历史快照，D1 体积当场由 `475.10 MB` 降至 `449.90 MB`（bookmark `000005c9-00000035-0000512e-ae501ac40c992df80985d68e630b9397`）。128/128 组回归全绿（新增 `tests/v142-worlds-end.mjs` 与 `tests/v142-grand-visual-hierarchy-browser.mjs`），三端一致 SHA-256 `b46a3d77f847f005876681e8f21e98b9e4d04dd27a27c34035f1164181a74c91`（293 静态资产），已发布 `be102377-ee2d-43ce-b934-045f4f1b6742`（回滚 `fcf905c9-9867-46a6-9f4c-576568a08a78`）。详见 [v142 更新日志](UPDATE_LOG_v142.md)。

# v141 · 手机端新增角色故事缓存毒化根治与全站三主题 SEGA 官方街机 HUD 视觉重构

2026-11-25。彻底根治手机端老用户看不见 `v140` 新增角色故事（`七海 あおい／夢の合わさる場所で` 11 话与大肥鹅 6 章）的缓存毒化 Bug：解决 `src/features105.js` `buildRev105()` 困于私有 IIFE 导致 `src/story-archive139.js` 回退 `/asset/chunithm-story-index?v=139` 并被 7 天强缓存与 IndexedDB 永久锁死的问题，实施四重修复（`scripts/compose.mjs` 注入 `chunithm-stories139.json` 内容哈希 `storyRevision` 至 `CLIENT_ASSET_REVS141`、`src/server.js` `/asset/chunithm-stor*` 按版本返回 `immutable` / `no-store`、`src/features105.js` 暴露 `window.buildRev105` 与 `_fresh` 强刷、`src/story-archive139.js` 陈旧索引自愈重拉 + 显式报错重试按钮 + `paintSeq` 竞态防护）。新建 `src/arcade-hud141.css` 实施全站三主题 SEGA 官方街机 HUD 视觉重构：重塑 `#achievementConsole` 6 档 `.op-pct-tone128` 渐变（零描边无阴影）、`8px` 圆角内嵌磨砂 `.op-next-goal` 槽与 `.op-scope-comparison`；修复 `.award-plaque > span` 泥土黄 `#b69a50` 污染及桌面 `max-width: 126px` 铭牌裁切；`.gem-bar` 升级 `10%` 刻度棱镜切角光轨（保留既有动效与 `lowmotion` 契约）；评级与达成升级水晶数据磁贴（移动端评级 `3 列 × 2 行`、等级卡高度由 `~585px` 压实至 `~370px`，桌面 `#categoryCards.composite-groups` 双栏网格并修复 `.rail-empty` 右飘收缩）；`X-VERSE-X` 与 `PARADISE LOST` 移动端启用官方竖屏原图，`MATE` 确立柠檬黄/电光青/珊瑚蜜桃/深绀色系与顶嵌 3px 斜纹并全站去冷紫，`PARADISE LOST` 清零低对比暗紫与残留浅白块，同步优化 `#storyArchiveDialog139` 移动端搜索筛选同行网格与三主题 `lowmotion` 静态晶瓷。126/126 组回归一次性全绿（新增 `tests/v141-arcade-hud-stories-browser.mjs`），三端一致 SHA-256 `0e03027db28c9787ee21bbc69cae8b8f2a3d4aab4cad1a71be43c8f7288d556a`，已发布 `fcf905c9-9867-46a6-9f4c-576568a08a78`（回滚 `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`），无 D1 迁移。详见 [v141 更新日志](UPDATE_LOG_v141.md)。

# v140 · 全身立绘防断腿与无损脊柱居中、CHUNITHM 官方角色故事 100% 全量精译补全、大肥鹅原创《深海查分志》、故事弹窗移动端叠字修复及 OP%/SSS/工具箱精修

2026-11-25。修复【我的角色】`.net-chara-stage137` 与故事舞台 `.story-chara-artbox139` 竖版全身立绘（如 `七海 あおい／夢の合わさる場所で`）底部断腿裁切并新增无损视觉脊柱居中引擎 `alignFullBodyCharacter140`（`sessionStorage` 缓存 + `::before` 衬底解耦）。抓取并精译补齐全部 181 篇缺失的独立官方角色故事（新增 1,596 话，归档于 `docs/stories-supplement/`），官方故事库由 `223` 篇扩展至 `404` 篇（657 名官方角色中 620 名拥有完整中文故事，`label_id !== "99"` 缺口归 0，含 `七海 葵` 11 话及 80 项跨卡/异名映射），继续通过 `env.ASSETS` 静态分片按需加载。修复大肥鹅无 `gameId` 误匹配 SEGA 官方企鹅十周年档案页的 Bug，并新增作者署名 `DeepChuni` 的 6 章原创轻小说《深海查分志》（独立存于 `siteOriginals` 与 `deepchuni-original` 分片，与官方 11 大世界观/657 角色严格隔离）。修复 `#storyArchiveDialog139` 移动端章节头吸顶叠字与 `.story-wv-rail139` 高度压缩；清除全站 `.op-pct-tone128` 与 `.score-sss` 空心棕边描边，单曲榜 `SSS` 升级香槟瑰紫极光渐变配 `.lb-grade-pill139` 珠光微胶囊，`#toolboxDialog` 还原全视口紧凑 2 列一行展示全部 16 项工具；同步补齐 `v139` 文档记录与 `docs/DEV_TOOLKIT.md`。125/125 组回归通过，已发布 `bfbbfaf2-bf59-419c-8e14-64e859e2fd84`（回滚 `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5`）并通过双域名验收。详见 [v140 更新日志](UPDATE_LOG_v140.md)。

# v139 · 全站街机美学重构、CHUNITHM 全世界观与角色故事移植、我的角色居中放大与选人、双主题可读性修复、全链路提速及外部对比升级

2026-11-24。重构 B50 模拟沙盒、QQ 机器人绑定页、工具箱与排行榜视觉体系，清扫全站无用装饰性 Emoji 并移除【我的角色】落雪接口冗余提示。【我的角色】单卡改为严格水平居中并大幅放大完整全身立绘，新增【选择角色】与【角色故事】。完整移植 CHUNITHM 11 大世界观、657 名官方角色档案与 223 篇多章节中文故事至【我的角色】与【工具箱】（按需加载分片）。修复 `PARADISE LOST` 紫色字看不清问题并提升 `X-VERSE-X` / `PARADISE LOST` 协调感。优化排行榜 SQL、静态缓存、内置 974 首全量别名与前端重算链路；外部数据对比改为匹配 `拟合 Rating + 0.1` 对应分段并隐藏计算细节与分段选择器。124/124 组回归通过，已发布 `0ce5c747-108f-4413-bd2a-26b9ecd0e1d5` 并通过双域名验收。详见 [v139 更新日志](UPDATE_LOG_v139.md)。

# v138 · 名片与排行榜专属大头头像、落雪单装备角色归整与同分段数据对比科学平衡校准

2026-11-24。名片头像与排行榜头像应用官方 CHUNITHM-NET 大头头像，无大头头像的全身立绘自动将头与脸部置于偏中间位置；收藏品进度【我的角色】与 Avatar 列表保持完整展示全身立绘。核实落雪接口仅提供当前装备角色等级后，落雪源在【我的角色】仅保留当前装备角色并持久化刷新结果。【同分段数据对比】外部对比切换为同段中位数 + 分段自适应校准（支持手动切档）+ IQR/百分位对称强弱判定。123/123 组回归通过，已发布 `a2a061e6-67bf-4056-959a-9b7336076436` 并通过双域名验收。详见 [v138 更新日志](UPDATE_LOG_v138.md)。

# v137 · PL 榜单底板字色修复、四大排行榜统一、同分段数据对比与 CHUNITHM-NET 我的角色

2026-11-24。修复 `PARADISE LOST` 主题下角色等级榜有色金属底板角色名白字不可读问题，统一 OP、Rating、单曲、角色等级四榜视觉排版与移动端单行四宫格切换栏。「同分强弱雷达」更名为「同分段数据对比」，完成全站 648 名用户成绩与外部同分段数据偏差定量审计。收藏品进度新增 CHUNITHM-NET 风格「我的角色」（7 档等级颜色背景、官方方形角色框、落雪角色同步与 JSON `userCharacterList` 导入、一键算升级）。已发布 `e57a7684-615a-46b7-b16d-bf6868d676a3` 并通过双域名验收。详见 [v137 更新日志](UPDATE_LOG_v137.md)。

# v136 · 排行榜分时刷新

2026-11-24。OP、Rating、角色等级三个主榜改为每小时整点刷新，单曲榜每天北京时间 04:00 刷新。详见 [v136 更新日志](UPDATE_LOG_v136.md)。

# v135 · 榜单 04:00 刷新与移动端页脚

2026-11-24。排行榜日切移至北京时间 04:00，定时生成 OP、Rating、角色等级和默认单曲榜。移动端页脚四个入口同排显示。详见 [v135 更新日志](UPDATE_LOG_v135.md)。

# v134 · 修复 QQ 群里没有回复

2026-11-24。改用 Cloudflare Workers 支持的重定向模式，保留对重定向的拒绝。区分 QQ 凭证与回复阶段的错误，给暂时不可用的官方地址提供备用地址。详见 [v134 更新日志](UPDATE_LOG_v134.md)。

# v133 · 大肥鹅菜单与快捷指令

群聊和私聊各配置 10 条快捷指令，私聊底部增加 5 个菜单。发布支持 QQ 无空格指令的服务端，分别保存并核对群聊 @ 和私聊消息订阅。详见 [更新日志](UPDATE_LOG_v133.md)。

# v132 · 大肥鹅接入 DeepChuni

2026-11-23。大肥鹅改用 DeepChuni 的 QQ 群聊回调。新增查歌、定数表、鸟率和个人成绩等群指令，个人查询采用站内登录与 QQ 会话双向确认。QQ 管理后台显示在线。详见 [v132 更新日志](UPDATE_LOG_v132.md)。

# v131 · 角色等级榜昵称与头像

2026-11-23。角色等级榜补充玩家显示昵称和装备角色头像，沿用上榜隐私设置。已发布 `5f6a239f-550e-47a7-a858-9ae1d5c8c300`，通过双域名和正式站移动端验收。见 [v131 更新日志](UPDATE_LOG_v131.md)。

# v130 · 资料保存、角色等级榜与 ChuniSupport 每日更新

2026-11-23。修复低阶底板和自动段位保存。外部曲名改为打开站内谱面详情，移除统计摘要与推分提示。新增角色等级榜，ChuniSupport 聚合统计每天北京时间零点开始更新。已发布 `12ae4419-b2f6-499f-935b-c8f71adb7ab1`。见 [v130 更新日志](UPDATE_LOG_v130.md)。

# v129 · 同分雷达统计修正与全等级分数列表

2026-11-23。外部雷达使用同一 Rating 档的 ChuniSupport 算术均分和累计评级达成率，只有 chunirec BEST 数据时单独标注统计口径。本站和外部偏弱列表均从 975,000 分起比较。分数列表支持全部等级跨定数按分数升序或降序导出，并按张保存 PNG。已发布 `16af8487-7095-4225-8a4c-03f310510c69`，通过双域名版本核验和正式站移动端验收。详见 [v129 更新日志](UPDATE_LOG_v129.md)。

# v128 · 移动端页面性能与三主题视觉统一

2026-11-22。以 v127 为基线。站内和站外统计复用谱面索引及排序结果，「显示全部」按需追加。分类 OP 保留已展开的范围比较，收藏品页复用成绩快照；成绩列表和排行榜缩小动效更新范围。三主题统一标题、分段按钮与卡片层级，并修复窄屏排序按钮溢出。114/114 组本地回归通过，七个主页面的 63 组主题和宽度组合均通过检查。已发布 `258e0ba8-26c0-4a7d-991b-ab91a9ae65d8` 并通过双域名正式站验收。[对照测试与截图](UPDATE_LOG_v128.md)。

# v127 · 数值与界面审计

本地 v127 源码及构建接续 v126。跨服底板判定、排行榜显示、站外累计评级及推分建议等变更详见 [v127 更新日志](UPDATE_LOG_v127_preview.md)。

# v126 · SEGA 官方名片贴图与透明角色、定数表图片导出与分数列表美化、统计数据重构及真实 B50 合并外部雷达

2026-11-22。制作名片全面切换为 `chunithm.sega.jp/profile-maker/card/` 77 枚官方贴图（14 枚无文字官方音符 + 31 对战段位 + 12 高清段位 + 20 气泡），并将默认企鹅及名片内所有角色改为全透明去白底。乐曲成绩新增按等级与全 11 个定数版本导出高清定数表 PNG（支持国服/日服/删除曲与可选成绩叠加），同步全面美化「导出分数列表」成图排版。系统重构「统计数据」三主题通透玻璃视觉（消除大白板），ChuniSupport 快照扩充至 512 张并修复混合统计排序以高亮显示 ChuniSupport 平均分；同分强弱雷达升级为「外部数据同分段对比」，合并 ChuniSupport 与 chunirec 数据并严格采用真实官方 B50（Old 30 + New 20）分段对比。112/112 组全量回归与双域名正式站实测通过，已发布 `7793e776-eacb-499b-9c73-21527901bd57`。详见 [UPDATE_LOG_v126.md](UPDATE_LOG_v126.md)。

# v125 · Cloudflare Workers 子域名调整

2026-11-22。Cloudflare 账号的 Workers 子域名改为 `qimusi.workers.dev`。DeepChuni 的默认访问地址为 `https://deepchuni.qimusi.workers.dev/`。已验证新地址与正式站 `https://deepchuni.xyz/` 都返回 HTTP 200，旧地址的公共 DNS 记录已失效。本次通过 Cloudflare 控制台生效。

# v125 · 主页名片排版重绘与段位放大居中、制作名片工作室系统重构及收藏品进度「地图奖励」子栏

2026-11-22。重新设计主页名片视觉层级：修正 1:1 方形头像、引入左右柔和竖向分割线与磨砂 OP 数值带、收紧 OP% 间距并实现移动端下一档左右对称；消除等宽首位 `1` 视觉偏左问题使官方段位图标相对 Rating 精确居中（`0.00px` 偏移）并再次放大（桌面 `36px` / 移动 `33px`）。系统性重构「制作名片」工作室：移动端吸顶画布、桌面 `1140px` 双栏工作台、图标分段导航、色点/主题卡/配件芯片、3×3 十字方向键与居中/复制/归零/上下移图层管理、三主题暗色适配，并全面重绘 1280×720 名片成图与金属/街机风格贴纸。在【收藏品进度】新增独立子栏「地图奖励」呈现历代地图奖励与课题曲成绩。112/112 组回归与正式站实测通过，已发布 `81b73d31-94ea-4c5b-ba7d-ee086b13aa11`。详见 [UPDATE_LOG_v125.md](UPDATE_LOG_v125.md)。

# v124 · 多图层名片与收藏品进度

2026-11-22。名片编辑器升级为 50 个元素，支持完整变形操作、草稿和分享。分表主题同排，收藏品进度移除段位预测，统一八个演示主页名称。112/112 组回归通过，已发布 `bc91403c-0d15-457e-b518-013a652e1402` 并通过正式站验收。详见 [UPDATE_LOG_v124.md](UPDATE_LOG_v124.md)。

# v123 · 自制名片与隐私遮罩对齐

2026-11-22。好友码与等级统一六点遮罩，显隐按钮紧随圆点对齐。工具箱新增制作名片，可换主题、加角色和签名、移动摆放和保存 PNG。112/112 组回归通过，已发布 `b4e522d1-2db3-4cc6-94e9-503081bb65bc` 并通过正式站验收。详见 [UPDATE_LOG_v123.md](UPDATE_LOG_v123.md)。

# v122 · 主页 Rating 排版与段位降序

2026-11-22。主页 Rating 档位移至数值上方，段位徽标移至数值下方居中并放大。定数版本由 MATE 排到 PARADISE LOST。段位列表与图标筛选从无限段排至 1 段。多尺寸浏览器验收、三端构建校验及 111/111 组回归通过。已发布 `44a37eae-f132-4fda-a21e-fd01f8f4a290` 并通过正式站验收。详见 [UPDATE_LOG_v122.md](UPDATE_LOG_v122.md)。

# v121 · 版本进度选中称号遮挡修复、主页名片去横线与等级/段位同行等高排版

2026-11-22。收束筛选胶囊样式避免误染版本进度选中称号卡片动效层（彻底修复点选版本称号变暗遮挡及下方横幅扫光错位）；去除个人主页名片「编辑资料」「同步成绩」按钮上方横细线与 `PARADISE LOST` 金属底板「下一档 OP」行白条；适当缩小主页玩家等级尺寸，将 SEGA 官方段位图标放至与玩家等级及眼睛开关同一行不换行，并锁定显示/隐藏等级两种状态下的名片高度完全一致（`0.00px` 高度变化）。111/111 组回归与线上验收通过，已发布 `acb41481-b25e-451f-96ae-e2114cfcadd3`。详见 [UPDATE_LOG_v121.md](UPDATE_LOG_v121.md)。

# v120 · PARADISE LOST 暗色可读性/公式/15虹、紧凑高冲击 B50 导出、企鹅计算器与官方段位图标

2026-11-22。修复 `PARADISE LOST` 暗色主题下排行榜无底板行与 25+ ID 弹窗文字不可见/白底问题及 `OVER POWER` 控制台双层重叠 `PL` 水印；切换 `PARADISE LOST`（`15500`）时启用官方单曲 Rating 公式（SSS `1,007,500` 封顶 `+2.00`、`<800,000` 为 `0`、0.01 截断）与 `15.00+` 经典街机虹色【虹】；重构导出分表为紧凑高重点卡片布局（放大封面/分数/原生 1:1 SEGA 评级与点灯徽章/Rating 并收窄间距）；角色等级计算器新增普通企鹅与虹企鹅突破数量；个人主页、资料编辑与导出名片接入 SEGA 官方分层段位+缎带图标，并在「版本进度」新增「段位进度」视图与 6 档段位图标总览。111/111 组回归与线上验收通过，已发布 `3adb5b8d-1ae1-48d6-82cc-426692ff05f8`。详见 [UPDATE_LOG_v120.md](UPDATE_LOG_v120.md)。

# v119 · PARADISE LOST 至 SUN PLUS 历史定数与曲库

2026-11-22。增加 PARADISE LOST、NEW、NEW PLUS、SUN、SUN PLUS 五个定数版本。成绩、分类 OP 和导出均使用该版本的曲目及谱面。各版官方存档、更新补录、可用定数与待核实谱面均有逐版记录。111 组回归及正式站验收通过，已发布 `391cb756-2cb2-4b48-9046-b78638e79c00`。详见 [UPDATE_LOG_v119.md](UPDATE_LOG_v119.md)。

# v118 · PARADISE LOST 旗舰黑曜石深色主题重构（全面消除大白背景卡片）

2026-11-22。将 `PARADISE LOST` 主题全面升级为烟熏黑曜石通透玻璃 × 霓虹翡翠/皇家紫/荧光青黄深色视觉体系，彻底消除 OVER POWER 控制台、分类 OP 折叠卡（含单枚 `PL` 水印与暗黑金属铭牌）、统计数据桌面表/移动卡、同分强弱雷达、B50 成绩卡、桌面侧边栏、筛选面板、计算器、版本进度、无底板排行榜、页脚与全部 15+ 弹窗（含导出工坊）的大白底板；完整保留原生 `银/金/白金/虹` 金属底板质感并同步适配 `动效 OFF` 静态黑曜石模式与 `PARADISE LOST` 深色 PNG 海报导出。18 场景全量白块扫描 **0 white slabs**、109/109 组回归通过，已发布 `a924789b-19f3-4ffa-99cd-a5717ed504d3`。详见 [UPDATE_LOG_v118.md](UPDATE_LOG_v118.md)。

# v117 · CHUNITHM PARADISE LOST 官方完整素材包 & 第三大主题装备

2026-11-22。通过 Wayback Machine 完整追溯并整理 SEGA `chunithm.sega.jp` 官方 PARADISE LOST 运行期（2021-08-27 等快照）的 81 项原始美术素材与 2 套可离线运行的 Lively Wallpaper / Wallpaper Engine 动态 HTML 壁纸，输出完整目录 `releases/CHUNITHM_PARADISE_LOST_Assets/` 与归档 `releases/CHUNITHM_PARADISE_LOST_Assets_2026-11-22.zip`。同步将 **`PARADISE LOST`** 装备为 DeepChuni 第三大官方视觉主题（工具栏/外观设置与云端偏好同步、桌面/移动原比例分层背景与 GPU 墨渍/飞线动效、黑曜石顶栏与霓虹 Logo、翡翠紫高对比激活态、全站 `动效 OFF` 零动画静态晶感以及 PNG 分表/名片/分数列表导出第三主题海报）。109/109 组回归通过，已发布 `4ed429f8-dc8d-4f4e-ab03-0693242bddc4`。详见 [UPDATE_LOG_v117.md](UPDATE_LOG_v117.md)。

# v116 · 动效 OFF 全站静态晶感美化、全站按钮激活态修复与大体积 JSON 导入修复

2026-11-21。全面重构全站关闭动效（`body.lowmotion` 与 `prefers-reduced-motion: reduce`）显示效果，彻底消除五档玩家主页凝固白光斜杠、版本图片称号白色扫光漂白、分类 OP 进度条与铭牌白斑及排行榜静止扫光，升级双主题静态晶瓷面板并修复长文字称号省略号截断；修复基础按钮选择器权重过高导致同分强弱雷达及全站 12 处分段/开关按钮选中形态消失的问题，为双主题建立高对比激活胶囊；修复 `>= 500 KB` CHUNITHM JSON 在 Web Worker 导入时报错 `equippedCharacterLevel is not defined` 的问题并完整保留原生导出的转生数与装备角色等级。109/109 组回归通过，已发布 `88f45df5-db7f-4029-ae0d-390995ac5368`。详见 [UPDATE_LOG_v116.md](UPDATE_LOG_v116.md)。

# v115 · 去除外观 Emoji、修复后台移动端资料卡、全面美化后台与匿名用户/多维查询升级

2026-11-21。去除设置面板与账号中心「外观」按钮 Emoji；彻底修复 `/admin` 移动端玩家详情弹窗「关闭」竖排与玩家名/称号竖排挤压问题；采用 Light Arcade Crystal 视觉语言系统性美化后台管理系统；在后台全面展示与透视匿名用户（列表匿名胶囊与快筛、详情页匿名角色对照卡、新增「榜单与匿名」实名透视栏目覆盖 OP/Rating 榜 Top 100 与匿名心愿/评论）；新增多维高级筛选工作台（隐私/底板/样本状态/活跃度/Rating 区间/谱面数/QQ/CSV 导出）及样本、审计日志、成绩弹窗筛选。109/109 组回归通过，已发布 `28123d56-9d04-4db0-88ce-22900c55523e`。详见 [UPDATE_LOG_v115.md](UPDATE_LOG_v115.md)。

# v114 · 全站视觉系统重构、B50 历史定数与截至筛选、自定义分表折叠及交互修复

2026-11-21。引入统一 Light Arcade Crystal 双主题设计令牌层 `src/design-system114.css`，彻底清除 MATE 主题残留冷紫，修复评级徽章拉伸、桌面名片摘要截断、版本进度选中套娃白框、手机计算器 7 位输入截断、手机外部数据下拉裁切与单源空白条。B50 工具栏新增双端定数版本切换器 `#b50ConstantVersion114` 并在官方/混合/自定义分表及导出 PNG 全链路强制执行历史版本曲目截至（如选择 `LMNP` 自动切至 LMNP 定数与旧版 B30 并严格排除 `> 22500` 新曲）。自定义分表 9 枚快捷预设折叠入「多维组合」抽屉，默认保持单行清爽。修复「仅看纯国服」切换冲突与 `id = 0` 乐曲手工录分拦截。109/109 组回归通过，已发布 `4c2019a7-b118-4f9e-b483-709a86dd9df7`。详见 [UPDATE_LOG_v114.md](UPDATE_LOG_v114.md)。

# v113 · 个人名片紧凑布局

2026-11-21。「上次读取」移至同步按钮下方，与分表摘要共用一行。「编辑资料」增加默认关闭的「显示角色等级」开关，按玩家档案保存。109 组回归通过，已部署。详见 [UPDATE_LOG_v113.md](UPDATE_LOG_v113.md)。

# v112 · 公告自动更新、统计提速与角色等级

2026-11-21。页面打开时检查新公告并自动更新未读角标。站外统计精简两段概述与结果来源列，站内统计合并样本筛选和缓存读取。分类 OP 在视口附近运行进度条和铭牌动效。个人主页读取装备角色 RANK，计算器支持目标等级、歌曲或 PC 游玩量及各档经验票。109 组回归通过，已发布 `0b3f334c-3cdf-4c83-bb9a-53f12f5c9fba`。详见 [UPDATE_LOG_v112.md](UPDATE_LOG_v112.md)。

# v111 · 通知中心提速与改版

2026-11-21。通知面板改用紧凑列表、醒目的未读角标及双主题配色。公告列表只显示标题、发布者和时间，公告统一署名「大肥鹅」。短时复用最近浏览的通知页，打开讨论后在后台同步已读状态。108 组回归通过，已发布 `dd88e6bc-e655-482d-bc4f-64e3df93dc2b`。详见 [UPDATE_LOG_v111.md](UPDATE_LOG_v111.md)。

# v110 · 主页等级快捷隐私与移动端排版

2026-11-21：主页等级按 Lv.、百级星星、本级数字排列，新增眼睛按钮在主页、榜单和导出中同步隐藏等级。移除主页 OP 区上方分隔线及称号导入入口。OP 榜只显示 OP 数值与百分比。站内统计移除 AAA，移动端谱面分布采用三列三行。上榜设置弹窗使用紧凑页头和双主题卡片样式。108 组回归通过，已发布 `491d8e37-13c4-405f-8605-9da63c18aa55`。详见 [UPDATE_LOG_v110.md](UPDATE_LOG_v110.md)。

# v109 · 统计提速、同步档案归属与称号收藏

2026-11-21：站内统计按实际样本集合复用缓存，分类 OP 与排行榜减少重复渲染。落雪和水鱼统一为国服档案，文件导入保留归属选择。ChuniSupport 的 431 张未确认定数由 DeepChuni 定数覆盖。新增已拥有称号的分类、检索和佩戴，支持导入个人称号清单。随 v109 上线 v108 的等级徽章、上榜隐私与累计达成率。108/108 组回归与线上验收通过。发布版本为 `6db27de2-4818-4e40-a576-5f64c60db80e`。详见 [UPDATE_LOG_v109.md](UPDATE_LOG_v109.md)。

# v108 · 上榜隐私、等级徽章与累计达成率

2026-11-21：将鲸鱼企鹅更名为「大肥鹅」，重绘个人名片与榜单的等级和百级星徽，支持账号级隐藏等级。新增公开、匿名和不参与排名三种方式，匿名保留底板，支持固定或随机角色。精简榜单成绩及数据源信息。站内统计按有效样本显示 MAX 至 AAA 的累计达成率，增加 SSS+、SSS、SS+、SS 排序。外部数据支持独立选择混合统计、ChuniSupport 和 chunirec。详见 [UPDATE_LOG_v108.md](UPDATE_LOG_v108.md)。

# v107 · 日服 MATE 完整曲库、282 首历史删除曲、B50 自定义分表、国/日服段位与地图、社区通知重构及后台 0.1 分段管理系统

2026-11-20 (`v107.24`，发布 Cloudflare 版本 `096ffbda-26a9-4b9f-bb36-03e52b622f46`)：**外部数据新增全分段并默认启用 + 移动端筛栏两行不换行**（三端运行时 SHA-256 `8bf03dff932eec237dd64c2b79e155d0ae8987d05ac431403c4b8e105a73bdca`）：(1) `Rating 分段` 新增「全分段」并设为默认，服务端 `GET /api/community/chunisupport?band=all` 直接取快照内 `ALL` 聚合（304 首，覆盖全部 Rating 玩家），仍保留 15.0–17.7 逐 0.1 分段；(2) 全分段下 chunirec 数据源改用全部 6,595 首谱面的全段 `players/counts`，合并池由 304 首扩至 6,598 首，玩家数排序在全分段下改用 chunirec 全段人数参与比较，chunirec-only 行不再重复标注「全段」；(3) 移动端（≤1023px）筛栏固定两行且不换行：第一行 数据源 / 分段 / 难度 / 等级，第二行 搜索 / 每页条数 / 排序 / 升降序，桌面端保持原单行布局并继续用表头排序（排序列与方向按钮仅移动端可见）；(4) 窄屏选项文案精简为 `合并 / 仅 rec / 仅 support`、`25/页 · 50/页 · 100/页 · 全部`，避免 360px 下被原生箭头遮挡；摘要追加「support 覆盖 304 首」；(5) `tests/chunisupport107.mjs` 增加 `band=all` 断言，`tests/community86-browser.mjs` 增加默认全分段与两行不换行断言。构建、`validate-artifact`、`verify-release` 均 PASS；全量回归 105/105；线上 1440/390/360 零横向溢出、零 pageerror。

2026-11-20 (`v107.23`，发布 Cloudflare 版本 `4ab338c0-66ab-4772-a1e7-95a722b48b36`)：**外部数据改为与站内统计同款表格 + chunirec/chunisupport 合并**（三端运行时 SHA-256 `5b4627bca9e1ebcacd040a2f3b6e11162607cb7ecca66db9d24da436b8077aff`）：(1) 外部数据不再使用 KPI 卡、分布卡和「常用谱面」快捷按钮，改为与站内统计一致的筛选栏 + 表格（桌面）/卡片（移动端），列为曲目 / 难度等级 / 玩家数 / 平均分 / 评级分布 / AJ以上 / 来源；(2) 默认合并 chunirec（归档）与 chunisupport（实时），新增「数据源」筛选：合并 / 仅 chunirec / 仅 chunisupport；Rating 分段取玩家当前分段，支持 15.0–17.7 逐 0.1 分段；(3) 新增 chunisupport 本地快照 `src/chunisupport-snapshot.json`（chunirec 各分段 BEST 并集 304 首，由 `scripts/fetch-chunisupport-snapshot.mjs` 生成），服务端新增 `GET /api/community/chunisupport?band=16.5` 返回该分段聚合行，保留原 `songId` 单谱接口；(4) 合并行以 chunisupport 分段数据优先，chunirec-only 行的玩家数/评级分布标注「全段」，摘要显示快照日期；(5) 更新 `community86-browser`、`tools91-browser`、`v106_samples-browser`、`v83_features`、`v85_performance`、`creator-search103-browser` 到新 DOM，新增 `chunisupport107` 分段接口断言。构建/三端校验 PASS；全量回归 105/105。

2026-11-20 (`v107.22`，发布 Cloudflare 版本 `a4b7ad75-d702-45fa-967b-0d541d6ab411`)：**统计数据页重构 + chunisupport 实时谱面统计**（三端运行时 SHA-256 `327abf9168f5818d5942618982c3fc8ca2c438798d68cd4cbab8b0af571f027d`）：(1) 主导航「群体样本」更名「统计数据」；页内「chunirec 统计」更名「外部数据」，「本站样本」更名「站内统计」，相关样本状态文案同步改为「站内样本/站内统计」；(2) 外部数据新增 `chunisupport 实时` / `chunirec 归档` 双来源，默认展示 chunisupport；chunirec 保留为归档并标注停止更新；(3) 新增 `GET /api/community/chunisupport?songId=&difficulty=`，以 `official_idx` 映射 1,702 首曲目的 16 位 chunisupport ID，代理其谱面分段统计（各 Rating 分段的玩家数、平均分、中位数、评级/灯牌/通关分布），服务端内存缓存 1 小时并限制冷查询 30 次/分钟；配置可选 `CHUNISUPPORT_TOKEN` 时走官方 `/v1`，否则回退公开前端接口；(4) 前端新增谱面搜索、难度筛选、分段表、KPI 卡与三组分布条，默认高亮玩家当前 Rating 分段，390/360/1440 零横向溢出；(5) 新增 `tests/chunisupport107.mjs`（ID/难度映射、归一化、缓存、Token 分支），并修正 `community86-browser`、`tools91-browser` 因默认视图变化所需的归档入口点击。构建、`validate-artifact`、`verify-release` 均 PASS；全量回归 105/105 全绿，同时修复 24 组历史过期测试（过期期望、测试桩缺依赖/迁移、默认视图入口、布局阈值），未改动运行体行为。

2026-11-20 (`v107.21`)：修复排行榜在用户退出登录与重新登录时「我的排名」状态错乱/串数据的缓存污染 Bug，发布 Cloudflare 版本 `3b5044b1-3a3c-4b19-b4f3-60878a152a45`（三端运行时 SHA-256 `bb8df19f13d264a0e43f0c7cfb70320aaa005dd8bf2979a8788d9d57eab4c668`）：(1) 将 `src/server.js` 中 `/api/leaderboard` 的响应头由 `public/private, max-age=300` 改为 `'Cache-Control': 'private, no-store, no-cache, must-revalidate'` 与 `'Vary': 'Cookie'`（防止浏览器 HTTP 缓存和 Cloudflare CDN 边缘节点在 300 秒内将已登录响应返回给退出后的访客，或将访客 `status: 'guest'` 响应返回给刚登录的用户）；(2) 在 `src/features107.js` 中引入会话归属签名 `lbOwnerKey108()`（绑定 `siteUser.id` 与当前激活数据源 `sourceId`）及数据一致性校验 `isLbDataCoherent108()`（拒绝将 `status === 'guest'` 写入已登录用户缓存，或将已登录排名写入访客缓存），升级 `sessionStorage` 前缀至 `chuni_lb_v6_` 自动清除历史污染项，并在 `render()` 中监听登录/登出/切换数据源状态变化以实时刷新排行榜。

2026-11-19 (`v107.15`)：完成称号样式回退与滚动优化、底板晋升自动同步修复（解决 `danger` 升虹底后仍显示白金底的问题）及「柠檬」谱师马甲补全，发布 Cloudflare 版本 `375963cf-a45d-47cc-8494-22c4179e4038`（三端运行时 SHA-256 `243dc9e76b0cde92dd0dd5e189677562670a815f5605a18053f63d8d47848ea6`）：(1) 将主页与编辑资料中的官方版本图片称号（`Spirit / Tribute / Legend of ...`）恢复为原本简洁的 `<img class="trophy-img">` 原生横幅贴图样式（移除暗晶金属外框与左右翼饰），同时完整保留 `v107.14` 的称号保存刷新持久化修复（`prefSig108`）；(2) 为其他普通文字称号（`.net-title-plate` 及排行榜 `.lb-trophy-tag107`）新增智能溢出检测与平滑滚动（Marquee）效果（`updateTrophyMarquee108`：短称号保持居中静止，过长无法完整显示的称号自动平滑往返滚动展示完整文字）；(3) 修复玩家在低阶底板时期保存过未解禁谱面/资料（写入旧 `preferences.board`，如 `danger` 的 `"platina"`）后，同步新成绩升上虹底时底板未自动晋升且在排行榜被旧 `prefBoard` 降级覆盖的 Bug（在 `resolveSyncedAvatarPreferences` 中增加底板晋升自动更新，并将排行榜 `resolveLeaderboardBoard108` 改为直接采用真实最高解锁底板，同步修正线上 `danger` 底板为 `rainbow` 并刷新排行榜缓存）；(4) 补全「柠檬」谱师马甲映射（纳入 `Lemon`、`レモン`、`MONSTER`，使搜索「柠檬」可搜出《Acid God》（酸神）、《Exitium》、《Makear》、《Ultimate Force》等全部马甲谱面）。

2026-11-19 (`v107.14`)：修复版本称号保存后刷新网页回退的 Bug 并升级主页称号美术风格，发布 Cloudflare 版本 `48a5768b-716a-4fdf-8699-5717cafcaefb`（三端运行时 SHA-256 `1ea3a57baafac09a6b5b2efe7ab18e0d266f96e4fc7aaa6740111a5fb58d15ad`）：(1) 为 `GET /api/sources/:id` HTTP ETag、`listSources` 元数据及 IndexedDB `cachedSource` 缓存键补齐确定性偏好指纹 `prefSig108`，并修复 `invalidateSource` 异步事务等待与跨源/跨曲库称号解锁校验，彻底根除保存版本称号后刷新页面命中旧 304 响应导致称号回退为「沿用源站称号 / 不佩戴」的问题；(2) 美化主页称号显示美术风格，官方版本图片称号（`Spirit / Tribute / Legend`）配备分档暗晶金属展台与左右菱形翼饰（`.home-trophy-banner108`，严格保持 `280×40` 原始长宽比），CHUNITHM-NET 文字称号升级为宽幅双层斜切金属街机铭牌与左右宝石徽标，并在编辑资料弹窗内新增 `#trophyPreview108` 实时称号预览舞台。

2026-11-19 (`v107.13`)：追更精修导出名片视觉与重构【设置未解禁谱面】并发布 Cloudflare 版本 `76cb3db3-e12f-4b26-a78a-47fe47b7101f`（三端运行时 SHA-256 `ba8a3c102f11363b8ff1a9ebd53a4cb9affec7e2f838f8e9a0c0433cf3c3b048`）：(1) 导出分表/名片/分数列表将玩家称号移至名片区内并显著放大（官方图片称号 `66px` 高、CHUNITHM-NET 文字称号牌 `54px` 高并配双层金属高光边框）；(2) 完整同步并装备玩家主页五档底板状态（对照 `possession.css` 透映虹/白金/金/银/默认斜切光面底板，移除遮挡白块，新增顶部底板状态胶囊、Rating 下方官方底板徽标、分组横幅同色饰条及弹窗已装备底板提示）；(3) 全面美化【设置未解禁谱面】（`#opLocksDialog` 双主题工坊风格、实时 OP 上限预览卡、曲绘卡片、官方色难度开关与「全部/已设未解禁/含未游玩」筛选），并接入全站 `searchMatch` 完整支持拼音、别名、曲师与谱师检索。

2026-11-19 (`v107.12`)：全面重构与美化导出分表功能并发布 Cloudflare 版本 `85efcda8-53bc-4fc1-bb1f-23d275a009bc`（三端运行时 SHA-256 `6ddab534658fa0176679d80bba54b65d28b050deddebf5b230c96cefcde2872c`）：(1) 强制统一 B50 及全部自定义分表（含 `1JUSTICE30` 等）为 **5 曲/行** `1920px` 高清排版，移除「图片尺寸」下拉选项并内置移动端画布安全缩放防崩溃保护；(2) 新增「海报主题风格」可视化双主题选择器，为 **`✦ X-VERSE-X`（苍穹晶界）** 与 **`⚡ MATE`（暖阳电音）** 分别设计多图层官方美术合成方案（完整官标、羽化天空/波普射线背景、XVX 棱镜激光与晶格球、MATE 顶底霓虹斜纹丝带与 3D 闪电星星边饰，同时覆盖分表、宽幅个人名片与分数列表）；(3) 全面升级头部玩家通行证（五档官方底板、称号、4 格精准截断均值 KPI 条）、分组最高/底线/组均横幅与 5 列曲目卡片（`112×112` 曲绘、金银铜排名角标、英文词边界智能 2 行换行、彩虹/香槟分数、官方原比例 SEGA 评级与点灯印章、`1J` 微标）；(4) 重构 `#shareExportDialog` 弹窗工坊 UI、实时切换预览进度条与画廊预览区，360/390/1440px 零横向溢出。

2026-11-19 (`v107.11`)：追更修复 5 项体验细节并发布 Cloudflare 版本 `afb7f617-16e6-46b7-908d-0217e3e843a9`（三端运行时 SHA-256 `c07388340e81604ccd477ca2ee7ae0d9df63d42abab4e950cbd36fb04b3f8e25`）：(1) 排行榜底板新增现行国服门槛校核 `resolveLeaderboardBoard108`（修复更新前未重同步导致的 `#17 98.84%` 错显白金底与 `#37 97.37%` 错显金底，Top 100 异常底板清零）；(2) MATE 主题排行榜明确区分冷灰白「无底板」与金属香槟光纹「白金底」；(3) MATE 主题「分类 OP」细分等级卡片（`.composite-folder`）去除大白块与 XVX 叠层，改为通透暖金桃色 MATE 玻璃与 `'M'` 水印；(4) 删除日服/日服+删除曲「乐曲成绩」顶端「查询删除曲成绩」按钮并迁入 `#filterPanel`（`#deletedFilterGroup108`）；(5) 将「乐曲成绩」的「设置」栏移回「全部成绩 / B50 / 候补曲」上方，移动端与「筛选谱面」共用 `#opTopControls108` 同行等高样式，与「分类 OP」操作逻辑完全统一。

2026-11-19 (`v107.10`)：完成 7 项视觉、性能与功能升级并完成远程 D1 `0010_v107_lb_cache.sql` 迁移与上线发布（Cloudflare 版本 `0e95d923-ea09-41bd-ac5f-6227970a50fe`，三端运行时 SHA-256 `bef517d9b12350eb715c866a8d22d685c9f60bcf79686368340ca8d46156d7a8`）：(1) 基于官方 MATE `_sp` 分层素材合成为高清移动背景 `art-mate-mobile.webp`，强化 MATE 移动视觉、渐变标识胶囊与彩虹顶栏底边；(2) 修复 MATE 主题及移动端滚动时顶栏透底与计算器面板盖顶遮挡问题（锁定完全不透明吸顶 `z-index: 200`）；(3) 排行榜为上榜行与【我的排名】横幅按玩家真实拥有底板呈现静态官方渐变底板（虹/白金/金/银/默认，零动画），并切换为每日 `00:00 (UTC+8)` 刷新缓存（D1 `leaderboard_snapshots108` + Worker 内存二级缓存 + 前端当日缓存，暖缓存响应降至 `204ms`）；(4) 自定义分表新增 `💧 1JUSTICE30`（仅在已 AJ 谱面中按物量精确整数反推 1 JUSTICE，支持预设、下拉与快捷指令）；(5) 补齐「个人主页」右上角一键同步，全站 7 大主标签位置完全统一；(6) 分类 OP 移动端「筛选谱面」按钮并入与「设置」栏同行等高布局（`#opTopControls108`）；(7) 同分强弱雷达「别人高分我偏弱 / 我的超常优势」统一为对称 `.radar-card108` 卡片、状态胶囊与 4 格指标矩阵。

2026-11-19：追加上线三大更新并完成线上 D1 迁移与全量回填：(1) **全站「🏆 排行榜」**（OP / Rating / 单曲 Top 100、竞赛并列排名、个人排名横幅与谱面详情一键直达），统一基于源站原始同步成绩 `payload.scores` 计算并自动忽略站内本地 `_scoreOverrides`（修改/删除任意国服或非国服谱面均不影响以真实原始成绩进榜，且杜绝改分刷榜），补齐水鱼 OAuth 与落雪注册的单曲索引同步，修复窄屏/移动端排行榜行卡片挤压、标签竖向折行与称号硬截断问题并完善 MATE 主题适配；(2) **自定义目标 OP 档位**（主页点击内联编辑与资料卡弹窗双入口，达成后自动回退至下一 `0.01%`）；(3) **自定义 B50 分表重构**（移除冗余模拟项、统一按单曲 Rating 降序排列、支持 `1–200` 首自定义与 `30首`/`50首` 切换，且超过 `50` 首时列表自动启用翻页）。已发布 Cloudflare 版本 `01b0ca6c-dccb-48b9-ba3f-37923f928abb`（最新修复移动端「筛选谱面」按钮 0 条件时显示空白紫色方块的问题，并重构双端 `#filterPanel` 紧凑排版——消除芯片双重内边距、合并分组单行表头、等级 6 列矩阵与 5 难度单行满铺，移动端筛选面板高度由 `~1830px` 压缩至 `789px`、桌面端压缩至 `423px`；前序已统一全部非主页标签右上角「同步成绩」按钮显示与位置、将 `chunirec 统计` 双按钮改为透明无白底单行并去除 `同分段 BEST` 括号内容、在 `乐曲成绩` 与 `分类 OP` 主筛选区新增随国服/日服动态切换名称的 7 大「乐曲风格」筛选并统一混合快照风格归类、上线分类 OP 独立目标百分比自定义、编辑资料「💾 保存头像」与「同步成绩时自动同步头像（默认开）」开关，并移除热门谱面快捷条与排行榜冗余描述、强制 4/5 难度含 ULT 全单行、紧凑重构【我的排名】横幅及修复主页目标 OP 白条与双主题手机端 Toast 对比度；三端运行时 SHA-256 `38f0288548cdffdae62f4bb4584fcbadfeefc741ef13d9351cff0a327f662e0b`），远程 D1 完成 `leaderboard_charts107` / `leaderboard_indexed107` 建表与 `376 / 376` 源、`380,874` 条单曲索引全量回填（OP/Rating 榜 `359` 人入榜）。

2026-11-18：接续 `v105` 完成 `v106`–`v107` 全量升级及线上后续精修：更新日服 `MATE (25000)` 现存 `1,702` 首曲目定数（`0` 未知），补齐全部 `282` 首官方历史删除曲（`143` 新框 + `139` 旧框 `id: 0..808`）并内置全量 `1,984` 张本地 WebP 曲绘与最新 `chunirec` 快照（`6,595` 张全谱面统计 + 抓取合并 `chunirec.net/stat/best` `15.0`～`17.7` 共 `1,593` 条同分段 BEST 数据）；新增三档曲库切换（`国服` / `日服` / `日服+删除曲`）、`🗑️ 查询删除曲成绩` 按钮并修复 JSON 导入删除曲及 `id: 0` 保留；上线 B50 专属 `🎯 自定义分表`（含 `✨ AJ50` 等 11 项预设、命令行筛选、推分模拟与 PNG 导出）；段位认定新增 `国服现行`（40 段位）与 `MATE`（30 段位）并修正 Random 段位三曲等级递进；新增 `🗺️ 地图奖励与课题曲` 浏览器并升级四大工具箱弹窗；完善本站样本池单一激活源自动入池、`<950k` 过滤、自主撤回、默认上界提至 `17.7`，统一按全曲混合 B50（国服 XVX / 日服 MATE，对玩家隐藏）拟合匹配并升级同分强弱雷达「chunirec 同分段对比」与 `chunirec 统计`「同分段 BEST」浏览；修复手机 Safari 编辑成绩保存报错；修复新注册用户站内公告红点并重构「通知中心 / 许愿箱」排版；升级后台管理系统支持访问次数计数、JSON 按 `MATE (25000)` 与落雪/水鱼按现行国服 `B30+N20` 计算 Rating（修复 `even233` 等陈旧上传被误分至 `17.4`）、按 `0.1` 分段统计筛选、玩家详情资料卡展示 **`拟合 B50`**，以及 `/admin` 并行加载与 D1 查询性能大幅优化（已发布 Cloudflare 版本 `10edce2c-3dbf-42aa-902d-4da73ac42e47`，三端运行时 SHA-256 `af3cac27ca6e61a53e3d92b3be2eab1942266046746b6b096c0c8d41e2d9bfc7`）。详见 [UPDATE_LOG_v107.md](UPDATE_LOG_v107.md) 与 [HANDOVER_v107.md](HANDOVER_v107.md)。

# v105 · 单曲截断 Rating 修复、段位/待打/沙盒与架构拆分

2026-11-17：统一按官方单曲 0.01 向下截断口径重算全站 B30/N20 Rating（修复 `16.82` 误算为 `16.83` 等偏差），修正 `14–14+` 等级边界、`fullchain > fullchain2` 排序、公共样本防污染与独立部署后台会话鉴权；上线段位认定（X-VERSE-X 30 / VERSE 60 / LUMINOUS 50，修复超界与称号曲目收起、补充 `WORLD'S END` 狂/割/嘘/蔵等标注及 `8xxx` WE ID 匹配、支持 Random 曲池内抽曲）、云端待打清单、B50 推分沙盒、工具箱「段位随机曲目」、移动端三页统一折叠对齐（第一/二行形式统一）及同水准样本雷达（含重构超常优势谱），拆分外置 `/app.css` 并将 1595 项非内嵌美术资源迁入 R2 `public-assets/`。完成 D1 `0008_v105.sql` 远程迁移（原 234 账号/229 数据源/26 样本/34999 样本谱面完整保留），101/101 组全量回归及线上只读验收通过，已发布 Cloudflare 版本 `0d73a406-a446-48f0-b87f-39ed2c3c72f8`。详见 [UPDATE_LOG_v105.md](UPDATE_LOG_v105.md)。

# v104 · 查分与动效性能优化

2026-11-16：减少OP和搜索重复计算、DOM替换与同步布局；保留香槟白金/彩虹文字动效、可见进度流光/底板，全部手机减轻透明叠绘。新增缓存/规则对照和网页性能交互检查；99/99组回归及正式站验收通过，已发布5644399b-1b53-4800-827d-b724f82fff2a。无迁移、重导入、R2修改或磁盘删除。见UPDATE_LOG_v104.md。

# v103 · 曲师谱师检索与曲绘导出

2026-11-16：新增曲师/谱师和sskr、天津红牛、桃子猫、企鹅、柠檬等别名检索，按具体难度匹配；导出FC绿、AJ黄、AJC粉；修复大批次曲绘20秒截止漏载，补本站缩略图清单、解码/重试/取消和准确缺失提示。保留原OP/Rating、手机布局及数据。专项通过，97/97组回归及正式站验收通过，已发布9f08aa79-48d7-4de6-8550-f9b16f14e359。见UPDATE_LOG_v103.md。

# v102 · 筛选工具行与分数列表

2026-11-16：修复手机乐曲成绩/分类OP筛选入口与内容叠加；“导出等级成绩”统一改为“分数列表”并加入工具箱与可选首页快捷项；等级卡片可直接生成对应等级的完整分层分数列表，13+只导出13+。保留全部谱面、独立版本和原OP构成/动效/社区权限。专项通过，94/94组回归及正式站验收通过，已发布2514453d-f613-427d-8ff5-842861aed554。见UPDATE_LOG_v102.md。

# 变更记录

## v101 2026-11-16

- 修复手机分页1 / 1换行，统一SVG评论图标/计数/展开收起，整理评论空态和输入区。
- OP构成改按实际玩家OP贡献统计灯、评级和进度；非贡献谱面分页前稳定置后，保留有效紫谱倒挂和独立理论上限，原筛选入口、全谱面与B50保持。
- 清理低动效残留，暂停并恢复观察器，修复滚动高度与吸顶；QQ/微信手机减少背景合成开销，保留可见游戏动效。
- 93/93回归与正式站验收通过，已发布deepchuni.xyz（302bac85-31ae-4751-acbf-4f96aebc5053）。原账号、成绩、样本和社区内容保留，无新迁移/R2变更；QQ为UA模拟验证。详见UPDATE_LOG_v101.md。

## v100 2026-11-16

- 右上角铃铛未读红点，公告/个人互动两类通知、单条/全部已读和定向定位；游客须登录后发布、回复、点赞、上传。
- 评论默认折叠计数，支持回复与点赞；私密心愿本人和管理员双向交流；管理员实名/匿名回复均有服务端标签。
- 后台公告草稿/发布/编辑/撤回/删除，公告支持点赞、评论和配图；全Avatar匿名选择保留。
- 公告/心愿/评论支持9张压缩图及缩略图，存于私有R2，D1只存元信息，私密图校验权限，删除清理对象。
- 90/90回归与正式R2读写清理验收通过，已发布deepchuni.xyz（7cf6ecb7-48f3-4491-8597-9ca5bd9aec86）。原115账号/114源/16样本/25649谱面/5心愿及Secrets保持。详见UPDATE_LOG_v100.md。

## v99 2026-11-16

- 复用持久派生统计，减少群体聚合和后台样本COUNT；样本/谱面/源成绩变化时同事务清缓存，防止回填旧结果，后台用户源数据合并汇总。
- 新增按等级全谱面PNG，按定数分层、分数降序，支持定数版本、未玩/未知组、预览下载和手机长图尺寸保护。
- 补OP按未FC/未AJ/已AJ与低分加权随机；推Rating结合目标评级达成率（1008→SSS、10065→SS+），保留收益及手动排序。
- 88/88回归、六宽度浏览器与正式站验收通过，已部署deepchuni.xyz（a0365581-2a02-4ccd-a76e-f0aec5b03041）。原110账号/109源/15样本/23283谱面保持；暖缓存实测1读行。见UPDATE_LOG_v99.md。

## 独立宣传资料：v4封面与完整归档 · 2026-11-15

- 按用户最新确认，宣传视频以现存v4为准，本轮未重渲染。核对其111秒/1080p/60fps及原验收文件哈希保持一致。
- 新增四款突出主题的1920×1080封面PNG/JPG、对比预览、320px小图及八条标题，使用v4真实网页素材，原封面保留。交付 `outputs/DeepChuni_v4_封面与标题备选.zip`。
- 完整归档原始美术ZIP及476个成员、音乐、用户原话与整理要求、v1～v4全工程/原始帧、QQ推广、v98安全源码包与新封面，附来源/大小/SHA-256和逐文件验证。12张早期用户手机截图未找到，单列清单；视频实际素材均收录。详见UPDATE_LOG_宣传素材归档_20261115.md。网站仍v98，无部署或数据库变更。

## 独立素材：横屏宣传视频 v3 · 2026-11-15

- 分表取消剪辑放大/平移，重新录制六段完整手机视图内快速实际滚动，每段展示21～22张成绩卡；涵盖三版官方B50、OLD30、混合B30和混合B50。
- OP进度之后新增第二部分主题切换，实录X-VERSE-X/MATE；检索改为老头、铁锭、suanshen、shuiniu，左侧仅概述曲名/别名/拼音。补充名片底板成就与进阶说明，计算器左侧只介绍功能，右侧保留J219。
- 保持119秒/1080p/30fps与Linked Tune纯音乐。3570帧完整音视频解码、真实滚动/统一比例/原生特效/四组检索/音轨来源和浏览器播放/拖动/下载通过。交付 `outputs/DeepChuni-v3.mp4`，详见 `outputs/DeepChuni_promo_landscape_v3_20261115/UPDATE_LOG_video_v3.md`；网站仍v98，无部署或数据变更。

## 独立素材：横屏宣传视频 v2 · 2026-11-15

- 宣传片修订为119秒纯音乐版，只使用用户提供的Linked Tune，移除旁白、建站初衷、乐曲筛选和许愿箱介绍。
- OP总览固定完整录屏、等级向下滚动、无底板至虹底五档原生特效；新增三版B50/总体B30/B50/OLD30＋NEW20及三组真实搜索，计算器改为J219。
- 3570帧完整解码、原生动效变化、音轨来源、搜索/版本/计算器核验通过；本机播放、拖动及下载实测通过。交付 `outputs/DeepChuni-v2.mp4` 与v2完整工程，详见 `outputs/DeepChuni_promo_landscape_v2_20261115/UPDATE_LOG_video_v2.md`。网站仍v98，无部署或数据库变更。

## 独立素材：横屏宣传视频 v1 · 2026-11-15

- 交付 1 分 52 秒、1080p / 30 fps 完整宣传片，按用户分镜六模块顺序，使用 v98 真实手机网页截图与 X-VERSE-X 素材，附中文旁白、字幕、原创配乐、封面及完整工程。
- 35 张手机截图、30 个剪辑镜头、3360 帧完整解码与音轨/章节/截图哈希核验通过。Rating 分段字幕对应本站自愿样本，演示档案与真实群体统计区分。
- 交付目录 `outputs/DeepChuni_promo_landscape_20261115`，记录见其中 `UPDATE_LOG_video_v1.md`。本轮不部署网站，站点仍为 v98，无玩家数据或数据库变更。

## v98 2026-11-15

- 后台最近绑定数据源改为最近同步，更新列表、排序和详情，采用实际synced_at，排除手动成绩编辑。
- 最近访问与单源绑定/同步记录保留。84/84组回归及正式站验收通过，已发布deepchuni.xyz（8fff974b-863e-4e72-a5f5-f9a6018664b5），无新迁移，原数据保留。详见UPDATE_LOG_v98.md。


## v97 2026-11-15

- 后台最近登录改为最近访问，原会话打开网站、切回和前台一分钟更新，隐藏/访客不报，登录次数保持原义。
- 用户详情新增最近绑定数据源时间，保留绑定/同步各自时间；历史访问及未知绑定不伪造。
- 迁移前私有恢复点已存，新增可空访问列与索引，84组回归验证通过（初跑83组及单组渲染等待复查），正式站验收通过。已发布deepchuni.xyz（0d4e9d6d-3c29-4d57-95e2-db2f7d3ca1f5），保留现有数据。详见UPDATE_LOG_v97.md。


## v96 2026-11-15

- 页脚DeepChuni名称右侧加入QQ交流群：1129249044，手机窄屏适配。
- 许愿箱匿名角色从固定9项扩展至完整1640项，默认随机，可搜索选择固定角色、恢复随机，支持匿名评论并使用独立提交入口。
- 新增“我的心愿”查看本人公开/私有及旧留言，作者可删除本人心愿/评论，服务端校验归属与同源，删除心愿清理关联互动。
- 82/82组回归、12组本地双主题布局、正式站6组匿名UI/群号及只读API验收通过。已发布deepchuni.xyz（2776bd0e-aeeb-49ab-9e92-afcc86ea8dca），无迁移或重导入，保留现有账号/成绩/心愿。详见UPDATE_LOG_v96.md。


## v95 2026-11-14

- 修复后台群体样本列表404，恢复用户/版本/Rating/谱面数/提交时间，点击用户可查看资料卡，权限与原样本保持。
- 账号中心新增快捷同步优先数据源，复用编辑资料设置并自动保存；主页优先源提示移到快捷同步下方，与读取时间同行对齐。
- 修复手机补OP/推Rating/换一批按钮互相覆盖，含放大字体检查，排序与随机功能保持。
- 80/80组回归、48组按钮/字号布局、正式站12组推荐与只读后台验收通过。已发布deepchuni.xyz（82a96145-6fda-422d-a99a-ded45b059302），无迁移，80账号/78源/13样本保持。详见UPDATE_LOG_v95.md。


## v94 2026-11-14

- 账号中心、登录、注册与首次落雪注册统一使用用户附件同款Whalpen图标，复用既有WebP，固定尺寸与圆角。
- 删除指定页脚说明，保留站名与入口；使用说明移除开发/API文档链接，保留功能介绍。
- 78/78组回归、双主题四宽度正式站图标/说明检查通过。已发布deepchuni.xyz（11b4672d-f340-4df3-882b-b512338976d8），无迁移，原78账号/75源/13样本保留，v93登录优化保持。详见UPDATE_LOG_v94.md。


## v93 2026-11-14

- 落雪一键登录取消入口元数据等待、独立登录队列、公钥缓存和安全GET重试；已验证旧身份/自有档案先登录，后台同步失败保留旧数据与设置。首次绑定仍完整校验，令牌POST不重放。
- 统一账号中心、登录/注册、绑定与推分卡片美术；QQ提示简化，双源按钮改一键绑定，数据源按一键登录/API密钥/文件导入排列。
- 推Rating/补OP设置默认折叠，打开首屏直接看谱面；保留排序、分页、加权随机和原计算/动效。
- 78/78组回归及正式站验收通过。授权启动此次实测242/173ms，原测1985ms，属于入口样本而非完整授权保证。已发布deepchuni.xyz（a17e06c2-09a5-4063-854b-3946124d39a6），无迁移，78账号/75源/13样本保留。详见UPDATE_LOG_v93.md。


## v92 2026-11-14

- 站内名称、标签、导出及授权返回页统一为DeepChuni | 深度查分，当前项目介绍同步名称。
- 访客打开/刷新和退出登录默认虹底，登录账号偏好保持。
- 两处演示入口改为八项：虹、白金、金、银、无底板虹极、无底板刚上虹、15.8玩家、企鹅神，描述简短；新样本实际重算17.10/16.00/15.80，无底板由原规则判定。
- 76/76组回归最终通过，旧11项断言已同步并单组复查；正式站验收通过，已发布deepchuni.xyz（bb647f61-ded6-43c9-b277-098b5afca435）。无迁移，原78账号/75源/13样本保留。详见UPDATE_LOG_v92.md。


## v91 2026-11-14

- SSS数字改为白金底板同组香槟色，保留2.4秒流光、屏外暂停；SSS+浓彩和开关不变。
- 推Rating/补OP新增收益、目标分差、定数、分数、曲名等确定排序和方向切换，保留随机、分页与筛选；详情补封面。
- 目标分数改为谱面自动带物量/手填物量的自定目标与各评级赤J、Attack、Miss独立上限，保留其他反查。
- chunirec新增别名/完整拼音/首字母搜索及1737曲名映射；本站样本条从固定150px改为格子全宽，比例不变。
- 75/75组回归、22种排序、12种布局和正式站验收通过，已发布deepchuni.xyz（fe9888a1-ece6-4c5f-9876-a5c57668c808）。无迁移，原78账号/75源/13样本保留。详见UPDATE_LOG_v91.md。


## v90 2026-11-14

- 常用曲库1,738张曲绘转为本站静态WebP，最大边256px，总字节数减少81.42%；支持内容哈希、ETag/304与长缓存，保留未知编号原外站兜底。
- 不计入OP标注保持不透明实底白字，只淡化曲目和成绩内容；六宽度双主题最低对比度7.59:1，无溢出。
- Cloudflare/开发/Node独立运行均支持随包曲绘；素材完整性、深滚动、断开外站、文件路径边界及原功能回归73/73通过。
- 已发布deepchuni.xyz（257988ac-7ed9-4048-a0a9-cda3823ee483），正式站曲绘/标注/构建/后台验收通过。原78账号/75源/13样本保留，无迁移。详见UPDATE_LOG_v90.md。


## v89 2026-11-14

- 手机设置的曲库、定数版本、美术固定同行，B50应用筛选另起一行；六宽度双主题、全部成绩/B50共24种组合通过。
- 分类OP颜色流动由7.5秒缩短到1.5秒，增加1.15秒移动高光；总览、FC/AJ、评级条统一增强，宽度和数值不变。
- SSS数字恢复白金2.4秒流光、SSS+恢复彩虹1.8秒流光；仅视口附近运行，保留屏外暂停、动效开关与系统减少动态。
- 71/71组回归、专项真实位移和正式站验收通过，已发布deepchuni.xyz（53c1374c-a60a-4dfa-b08f-cc89f629bab6）。原78账号/75源/13样本保留，无迁移。详见UPDATE_LOG_v89.md。


## v88 2026-11-14

- 恢复分类小卡片 v86 右上角 X，总览移除重复 X 并使用同样定位；原动效与屏外优化保留。
- 版本称号未完成全部四难度要求时灰色，MASTER 确认单独标记；实际达成才恢复原色，选择卡片与详情一致。
- 手机成绩主区保留视图、一个分表范围与导出，合并重复按钮，次要选项收进设置；定数/美术/显示/筛选、工具、录入和 CSV 均保留，修复来回切换页面的控件恢复。
- 70/70组回归、六宽度双主题及七种称号状态通过，已发布deepchuni.xyz（11809338-5e6e-4f0e-a878-dfb78b6e9bb2）。原78账号/75源/13样本保留，无迁移。详见UPDATE_LOG_v88.md。


## v87 2026-11-14

- 后台按最近登录/注册/最近绑定全局排序，点击用户直接看统一规则的资料卡；新增可空绑定时间记录，旧记录明确未知，普通同步不更改时间。独立 Node 包同步采用现代后台。
- 好友码默认隐藏，统一描边按钮，切换不换行不改变卡片高度。重做个人名片与分表图片，修复本地图片预览策略及快速重新打开窗口的取消问题。
- B50 专属“导出分表”按钮，独立选择六版定数和 OLD+NEW/混合B30/混合B50；16档淡彩、17档浓彩，覆盖玩家/单谱/导出。压缩手机成绩顶部控件，统一 OP 总览/分类的 X 水印。
- 69/69组回归、六宽度导出/布局及正式站只读验收通过，已发布 deepchuni.xyz（a87d1e95-7a52-4d16-9f57-39c691361bac）。兼容迁移0004_admin87已执行，原78账号/75源/13样本保留；无快照重导入。详见 UPDATE_LOG_v87.md。


## v86 2026-11-13

- 手机与平板群体统计改为完整宽度卡片：直接显示均分、B50、游玩样本、六项评级/标记数量和分数区间；chunirec八项达成率与人数同屏展示，避免固定曲名遮住数字。
- 680～1023px双列卡片、1024px以上保留表格；新增手机排序方向控件，筛选/搜索/分页/CSV和统计口径保持。长曲名及大字号换行，不裁切数字。
- 66/66组回归、九宽度双主题专项通过。发布deepchuni.xyz（888410d0-1459-461c-a472-91aa8e919517）；原71账号/67源/12样本保持，无数据库迁移。详见UPDATE_LOG_v86.md。

## v85 2026-11-13

- 保留用户提供的v85性能与体验修复：减少嵌套模糊、视口动画暂停、OP曲目索引/推荐缓存、并行启动、版本脚本强缓存、工具箱防卡顿、筛选难度五色和桌面页脚。
- 原65组验证及Cloudflare发布fcf18b9a-00c8-422e-8592-9657f96e2cce，完整细节见UPDATE_LOG_v85.md、UPDATE_LOG_v84_to_v85.md。v86继续沿用，原包保留。

## v84 2026-11-13

- 落雪首次登录改为授权后填写用户名、密码、显示名，再自动登录并绑定成绩。用户/身份/成绩源/会话/票据同一事务落库；重名可重填，重复提交、来源、浏览器与账号隔离保留。
- 首页快捷栏增加“＋”直接设置三个快捷位，320px 仍单行；保留工具箱与原有持久化。
- 修复手机端重复称号索引、成绩/B50/OP/Rating计算、逐谱面DOM筛选和重复格式化热点；保留全部42个动画关键帧。4倍CPU减速三轮中位数：六次渲染耗时降低81.9%，返回主页降低91.8%，冷启动降低27.6%；仅为模拟环境实测。
- 64组回归、五尺寸注册/快捷/改分、既有七尺寸页面及五尺寸落雪/水鱼流程通过。Cloudflare版本5c683f2f-faf8-4735-9fe1-60dafbfcce1b已发布；原69账号/65源/12样本保持，无迁移、无快照重导入。详见UPDATE_LOG_v84.md。

## v80–v83 2026-11-13

- 快捷同步优先源和角色ID自动匹配头像；双主题磨砂玻璃、紧凑单行顶栏/版本控制、B50均分拆分展示。
- 首页三个自定义快捷位和九工具弹窗，群体样本说明折叠、首屏直达数据、页脚防裁切。原始逐版说明见UPDATE_LOG_v80.md至UPDATE_LOG_v83.md，完整阶段说明见UPDATE_LOG_v79_to_v83.md。

## v79 2026-11-13

- 落雪只读OAuth绑定与OIDC登录，稳定身份关联、原档案偏好保留，首次登录可设置本站密码。
- 后台开发者密钥支持好友码/QQ快捷查分，查询不绑定身份、不入样本，未知分数保留。
- 统一落雪/水鱼来源状态与重新授权，新增OP/Rating快照、变化分页、落雪趋势/热力图/单谱历史及收藏品进度。
- 数据库队列、只读退避重试、加密轮换及中断保护；58组回归与五尺寸通过。迁移前后原69账号/66源/12样本保持，已发布deepchuni.xyz，本人真实授权与1841条同步通过，快照/趋势/热力图实看通过；首次状态与输入空格已修复。见UPDATE_LOG_v79.md。

## v78 2026-11-13

- 修复新账号原生授权表单发送 Origin:null 被拒绝，以及后续水鱼授权跳转被 CSP 拦截；页面来源策略改为 same-origin，仅添加官方授权域白名单。
- 保留严格同源校验、只读权限、GET 预览和回调保护；新增不手动补 Origin 的注册与三入口原生表单测试。
- 57组回归、五尺寸15次原生提交及正式站新账号四入口通过；已发布deepchuni.xyz，测试账号清理，原库与Secrets保留。没有数据库迁移，旧站未改。详见UPDATE_LOG_v78.md。

## v77 2026-11-13

- 新增水鱼账号授权入口，使用中二只读权限、PKCE S256、一次性浏览器会话绑定和RS256身份校验。
- 授权返回自动打开本人数据源，旧Import-Token与同用户源ID/偏好保持；加密保存令牌，跨请求同步锁与续期先持久化。
- 56组回归、五尺寸与正式域验收通过；本人授权与同步成功，1309条全识别，28条历史成绩保留。修复GET预览/重复回调及Cloudflare请求兼容，最终状态详见UPDATE_LOG_v77.md。无新数据库迁移，保留原库与Secrets。

## v76 2026-11-12

- Avatar 按系列统一浏览，移除素材来源筛选；彩绿 SD 使用官方姓名，Whalpen 独立默认类，保留 1640 个稳定 ID。
- 顶栏与标签统一 DeepChuni | 深度推分；简化功能说明、账号导入、工具和 Avatar 对话。
- 无底板恢复同款斜切流光与粒子，低动态开关有效。
- 意见箱更名许愿箱：公开心愿支持账号点赞/取消、评论/自删/分页；私密与匿名保留，后台可管理评论并记录审计。
- 线上库先备份恢复核验，再仅新增互动表和索引。54/54 组回归、五尺寸浏览器与正式域手机实际流程通过；测试数据已清理。
- 已发布 deepchuni.xyz，版本 f1eb0bed-ed22-4486-9b9d-192a0ad4e2d3；69账号/65成绩源/12样本保持，旧站未改。完整包与日志见 UPDATE_LOG_v76.md。

## 介绍视频样片 v1 2026-11-12

- 新增独立 5 秒 1080P／30 fps MP4，展示演示主页、OP 评级分布和企鹅神档案，配有动画转场与原创合成音效。
- 150 帧与音视频完整解码核验通过；基于现有已验证演示截图制作，不是生产站录屏。网站版本及线上部署不变。
- 视频、封面、制作脚本及更新日志见 outputs/video-demo-v1。

## v74 2026-11-12

- 管理员2759983778可用原账号密码登录/admin，已登录玩家会话可快捷进入；账号面板新增管理入口，备用令牌折叠保留。
- 服务端绑定唯一ID与用户名，普通、过期、错ID会话拒绝；保护管理员账号不被删除，管理员找回密码仅接受原密码验证。
- 52组回归与手机/桌面SSO流程通过，已发布deepchuni；目标账号密码未改，无数据库迁移。详见UPDATE_LOG_v74.md。

## v73 2026-11-12

- 完成WorkBuddy专用迁移弹窗、不可关闭的顶部常驻条及新站直达入口，注明原账号密码可用；用户选择自行发布，旧站未改动，提供专用补丁。
- 已上线deepchuni独立管理后台：搜索分页、用户资料、会话、临时密码、档案成绩分页/修订/删除/恢复、样本、反馈、备份与持久审计。
- 51组回归及手机/桌面、正式域后台验收通过。先备份再新增审计表，66账号/61数据源/10样本保持；原ChatGPT站未改。详见UPDATE_LOG_v73.md。

## v72 2026-11-12

- 修复手机HTTP入口无法保存Secure会话但仍提示“已登录”：强制HTTPS，并核对实际会话与登录账号一致。
- 成功后自动关闭弹窗、切到本人档案；会话丢失明确报错，未绑定会员不显示演示数据。
- 50组回归、5种屏幕登录专项及deepchuni.xyz正式站触屏模式验证通过；已部署，沿用现有数据库/密钥，无数据迁移。详见UPDATE_LOG_v72.md。

## v71 Cloudflare 完整数据迁移 2026-11-12

- 部署至deepchuni.xyz：Worker＋D1＋静态素材＋Secrets，保留66账号、61数据源、11样本及原密钥。
- 增强后台适配Worker，完整备份改为SQL与密钥ZIP；远端逐值比对、登录与备份恢复通过。
- 公开DNS/HTTPS有效，电脑代理虚拟DNS连接问题已记录；旧站快照后数据不自动同步，未验证第三方OAuth新回调。详见UPDATE_LOG_v71_CLOUDFLARE.md。

## v71 2026-11-12

- 修复玩家OP先后顺序：先筛选/分组原始谱面，再在范围内同曲取最高实际OP和独立理论上限。切MASTER保留仍有合格谱面的整曲，替换红谱代表；分组独立，总体OP仍累加。
- 范围对照列出换谱、实际OP和上限差，恢复主页范围后完全一致；新增1曲换1曲、上限87→93/差6的回归。
- 企鹅神蓝紫/白金雷电、光环和粒子，保持曲绘位置、紧凑名片、按钮和减少动态。
- XV290空缺补录：289档案确认＋群青EXP10.1明示历史参考；原已知与其他版本保持，完整来源/哈希随包。
- 50组回归、七尺寸界面和雷电/数据专项；无新迁移。原ChatGPT站发布与完整包，WorkBuddy未操作。详见UPDATE_LOG_v71.md。
- 原站发布成功：托管版本57、修订d52870d16b2603ef，线上构建、脚本与定数查询核对通过；修正前v71包核对哈希后备份保留。

## v70 2026-11-12

- 解释主页全普通难度与 MASTER＋ULTIMA 筛选的 OP 差异；新增可展开范围对照和一键恢复主页口径，保留代表先选后筛规则。
- 推 Rating 单谱与收益以两位 0.01 档位计算展示，移除微小总收益行；EWBO 17.04→17.05 显示 +0.01，零收益不加正号。
- 全候选池加权无重复抽选，提高高收益概率；OP 随机、主页混合加权；新增换一批，分页／搜索／样本补齐保持本批顺序。
- 47 组回归、7 屏幕浏览器及专项范围／推荐交互；固定种子 10000 次双曲抽选高收益胜出 8820 次。
- 无新增迁移。原 ChatGPT 站发布与同构建完整包；WorkBuddy 未操作，实际状态见 DEPLOYMENT_STATUS.json。详见 UPDATE_LOG_v70.md。


## v69 2026-11-12

- 国服 XV／XVX 的 NEW 20 统一混合两版新曲，定数与 Rating 随所选历史表切换；VERSE 改用 LMNP＋VERSE。主页、B50、建议、导出及账单共用规则。
- 修复被重复国服数据占用的 XV 历史表，导入维护者冻结档案和对应作者表；国服共有谱面验证 42 项差异，並行天涯 MASTER 15.2／15.1。未知定数明确保留，不借其他版本冒充。
- 国服可用曲库独立于历史定数，包括快速首屏；保留未上线谱面排除。
- 企鹅神完整曲绘右侧居中并修复百分比对比度；分类 OP 加入 X-VERSE-X 画面与青紫切面；恢复完整双层金属铭牌、副标题及星饰。
- 手机名片动作和状态并排，390px 黄金巡回 398→325px、企鹅神 372→315px；保留原底板和流动彩条动效。
- 46 组回归、7 尺寸浏览器和专门布局／运动测试通过；无新增数据库迁移。发布及线上核对另记 DEPLOYMENT_STATUS.json；WorkBuddy 未操作。详见 UPDATE_LOG_v69.md。

## v68 2026-11-12

- 恢复原 NET 底板动效；底板选项仅无/银/金/白金/虹；下一档 OP 去框并融入卡片字色。
- AJ/SSS 淡彩、AJC/SSS+ 浓彩、FC 金色，1.8–2.3 秒流动；修复旧背景 shorthand 冻结动画，验证减少动态。
- 移除版本进度 X-VERSE-X，统一剩余图片；保留六版历史定数。
- 样本 Rating 双输入默认 16.5–17.5，精确范围且兼容旧 band。
- 随机池缓存、筛选快照、O(k) 无重复抽样，仅重绘结果；修复小额收益计算提前舍入，给定案例 +0.0028 / +0.000056。
- 增加兼容迁移 0003_feedback，为旧 ChatGPT 站补齐意见箱表；保留原账号和环境。
- 45 组回归、7 尺寸和专门运动测试；发布 ChatGPT 原站，结果另记；WorkBuddy 用户自行部署。详情见 UPDATE_LOG_v68.md。



## v67 2026-11-12

- 以用户提供的 v66 完整包为基线，统一工具箱、两类群体样本、成绩卡与分类 OP 的美术和操作控件。
- SSS 淡彩虹、SSS+ 浓彩虹；主/副轨紧凑；手机评级两列；AJC/AJ/FC 同尺寸同轴，数字字重与等宽排版强化。
- Rating 全曲浏览、补 OP 全列表，20/50/100 分页、搜索、跳页；补 OP 实际初值 10/16，保留等级写法。
- 详情点分数可改分、改标、删除与恢复；所属数据源保存显式修正，支持降低成绩，刷新/同步/重启保留，原子版本避免覆盖。主页、B50、分类、版本、建议及导出统一重算；真实样本仍读取原始成绩。
- 下一档 OP 差额信息块、主页动作边框、7 秒往返底板金属折射，验证 OFF/系统减少动态效果。
- 按长期要求恢复 v66 遗漏的日服 X-VERSE-X 进度；国服到 VERSE 和六版历史定数维持。
- 整理 v66 交接文档和校验信息，补当前需求/进度/部署与完整更新日志；修复通用 Docker 漏复制后台模块，移除硬编码管理凭据；无新数据库迁移。
- 验证：44 组测试及 7 种屏幕浏览器验收；部署：交付包完成，原 WorkBuddy 尚未发布，提供 app.mjs 专用升级包，保留原增强后台和账号库。
- 详情：UPDATE_LOG_v67.md；限制：未执行 Docker 镜像构建，远程素材与未知来源字段仍受原数据约束。



## v66 2026-11-11

### 1. 用户诉求
- **诉求 1：个人主页增加隐藏好友码功能**：资料卡编辑偏好中增加开关 `hideFriendCode`，并在主页好友码处脱敏显示为 `******`，且可点击切换查看。
- **诉求 2：补 OP 建议定数输入框并排展示**：补 OP 建议弹窗中的“最低定数”与“最高定数”并排放在同一行，不要换行成两行。
- **诉求 3：补 OP 建议加入等级匹配**：输入框允许输入等级（如 `14+`、`14`、`13+` 等）并自动转换为定数边界（最高 `14+` 为 `14.9`，最低 `14+` 为 `14.5`；纯整数如 `14` 为 `14.0~14.4`；支持纯小数）。
- **诉求 4：主页与 OP 构成展示“距离下一个 0.01 还有 xxx OP”**：在个人主页资料卡与 OP 构成大框中，精确显示距离下一个 0.01% 还需要的具体 OP 增量。
- **诉求 5：评级进度条颜色重构**：将评级进度条中的 SSS 改为“淡彩色”，SSS+ 改为“绚烂彩色”。
- **诉求 6：交付纪律持续遵守**：每次交付完整包均完整包含用户诉求、实际解决问题、较上次更新改变的内容对比。

### 2. 实际解决问题
- **解决 1：好友码隐私脱敏与一键揭示交互**：
  - `src/server.js` 的 `PATCH /api/sources/:id/preferences` 白名单新增 `hideFriendCode` 持久化支持；
  - `src/refactor.js` 的资料卡编辑中增加“在个人主页隐藏好友码”勾选框；
  - 主页开启隐藏后展示 `好友码 ******`，配备 `👁️` 快捷切换按钮，点击无刷新临时明文查看或重新隐藏。
- **解决 2：补 OP 建议输入框并排强制保持**：
  - `src/evolution.js` 与 `src/evolution.css` 中重构 `.advice-range-inputs` 为 `inline-flex` + `flex-wrap: nowrap`，配合波浪号 `～` 连接，桌面端与移动端均平整并排。
- **解决 3：等级符号模糊匹配与智能定数转换**：
  - 输入框改为 `<input type="text">` 支持字符输入；
  - 实现 `parseAdviceConstBound(val, isMax)` 引擎：`14+` 自动判定下限 14.5 / 上限 14.9，`14` 自动判定 14.0 / 14.4，小数保留原生精度；
  - 状态栏实时动态展示生效的定数范围提示。
- **解决 4：千分位 OP 差额高精度测算**：
  - 引入 `calcNext001Gap(op, max)` 函数，精确换算当前 OP 与下一个 0.01% 目标点的差额；
  - 在主页与 OP 构成大框中分别输出 `距下一个 0.01% 还有 xxx OP`，满分自动提示“已达理论上限”。
- **解决 5：评级进度条双阶彩虹材质渲染**：
  - `src/app.js` 的 `rankSegments` 中 SSS 赋类名 `soft-rainbow sss`，SSS+ 赋类名 `vibrant-rainbow prismatic sssp`；
  - `src/progress.css` 中精细调配 SSS 淡彩色（马卡龙柔和渐变与珠光微光）与 SSS+ 绚烂彩色（高饱和霓虹激光彩虹与动态棱镜扫光动画）。

### 3. 和上次更新（v65）改变的内容对比
- **好友码安全机制**：v65 为固定明文展示；v66 支持持久化偏好开关脱敏为 `******` 且支持 👁️/🔒 原地切换。
- **补 OP 建议交互**：v65 为换行两行且仅限纯数字输入；v66 实现同一行并排（最低 [ ] ～ 最高 [ ]）并支持 `14+` 等级智能识别。
- **推分进度指示**：v65 仅提供当前总 OP 与百分比；v66 增加千分位“距下一个 0.01% 还需 xxx OP”，推分账单一目了然。
- **进度条视觉体验**：v65 中 SSS 与 SS+ 同为偏黄色系；v66 将 SSS 升格为清新柔美淡彩色，SSS+ 升级为激光绚烂霓虹彩虹，梯队感更加显著。



## v65 2026-11-11

### 1. 用户诉求
- **诉求 1：主页称号视觉放大**：主页名片中的玩家称号太小、不协调，要求显著放大，与头像、Rating 等视觉元素协调匹配。
- **诉求 2：默认激活【OP构成】选项**：在过滤筛选栏中，默认选中【OP构成】（`player`）而不是【全谱面分数OP】（`total`）。
- **诉求 3：成绩卡片顶部标注防遮挡**：在查看谱面列表时，倒挂标红提示（如 `★ 紫超黑`）以及 `【该难度谱面不计入OP】` 被卡片左上角序号（`#71`、`#120`）遮挡文字，要求排版互不重叠。
- **诉求 4：主页称号水平像素级居中**：主页玩家名片中的文字称号（如 `◆ 当たり待ち ◆`）与官方图片称号（如 `TRIBUTE OF AMAZON`）严重偏向左侧，要求彻底居中对齐。
- **诉求 5：社区样本隐私与噪声过滤**：采纳反馈建议，治理单人冷门成绩泄露玩家个人分数及低分乱打（3.5 万分）拉低整体均分的问题。
- **诉求 6：意见箱匿名头像破图修复**：公开意见板中部分匿名角色（如“御形 响花 (匿名)”）左侧头像显示为破图图标，要求彻底修复。
- **诉求 7：交付文档规范化**：每次交付完整包均须完整包含：用户诉求、实际解决问题、和上次更新改变的内容对比。

### 2. 实际解决问题
- **解决 1：称号尺寸放大与质感增强**：
  - 解除原有硬编码死卡限制，官方图片称号高度上限从 28px 提升至 50px（移动端 44px），最大宽度自适应至 min(92%, 580px) 并保留原始高宽比与柔光投影；
  - 官方文字称号（`net-title-plate`）桌面端字号提升至 15.5px，内嵌宝石增至 13px，移动端保持 14px，视觉大气舒展。
- **解决 2：默认选项初始化为【OP构成】**：
  - `page.html` 单选框初始属性改为 `value="player" checked`；
  - `app.js` 与 `refactor.js` 状态初始化及重置逻辑同步改为 `'player'`。
- **解决 3：成绩卡片顶栏标签防遮挡弹性重构**：
  - 重构 `refactor.js` 的 `renderCards`，向卡片注入统一的 `.scorecard-badge-row` 容器；
  - 将序号 `#placeNum`、分组标签与倒挂/不计入OP提示转为同层 flex 节点，废除绝对定位重叠，文字清晰无遮挡。
- **解决 4：主页称号绝对居中与盒模型重构**：
  - 定位并解除了 `evolution.css` 中 `.equipped-trophy` 的 `max-width: 420px !important` 限制；
  - 清理了 `upgrade18.css` 和 `possession.css` 中写死的固定左右 margin；
  - 容器统一声明为 `width: 100% !important; margin: 4px auto 10px !important; display: flex !important; justify-content: center !important;`；
  - 经 Edge CDP 实机探测，桌面端与移动端水平中轴中心点偏差均为 **0.000px**。
- **解决 5：社区样本噪声与隐私防御**：
  - `server.js` 中 `/api/community` 的聚合 SQL 门槛由 `HAVING COUNT(*)>=1` 改为 `HAVING COUNT(*)>=3`，过滤极端噪点，杜绝单人成绩曝光。
- **解决 6：意见箱匿名头像破图根治**：
  - 校对 `anonPool` 角色池中的素材 ID 为真实内置资源（如御形响花校准为 `irodori-sd-04`，月铃白奈校准为 `irodori-sd-08`）；
  - 在服务端 `/theme/` 加入历史别名自动转换与 404 兜底保护，未知 ID 优雅降级回退到经典企鹅；
  - 在前端 `evolution.js` 注入别名映射与 `onerror` 降级保护，存量与增量数据均不再破图。

### 3. 和上次更新（v64）改变的内容（文件对比）
- `src/evolution.css`: 解除 420px 限制，重构称号居中放大样式，新增 `.scorecard-badge-row` 弹性容器；
- `src/possession.css`: 修复 `.top-trophy` 的 margin 为 auto，末尾追加绝对居中全局兜底规则；
- `src/upgrade18.css`: 清理桌面端与移动端写死固定 margin（`-3px 100px 2px` / `-3px 65px 2px`）；
- `src/player-polish.css`: 放宽称号 max-height 硬限制；
- `src/page.html`: 单选框 `name="opAggregation"` 默认 checked 改为 `player`；
- `src/app.js`: 默认 `opAggregation` 初始值与重置默认值改为 `'player'`；
- `src/refactor.js`: 卡片顶栏标签结构重构为 flex badge row；
- `src/server.js`: `/api/community` SQL 条件更新为 `HAVING COUNT(*)>=3`；修正意见箱 `anonPool` 素材 ID，增加别名转换与 404 降级；
- `src/evolution.js`: 意见箱公开意见列表加入头像别名映射与 `onerror` 降级保护；
- `package_v65_all.py`: 新增 v65 自动化全量打包分发流水线，支持内置更新日志文档。

---

## v64 2026-11-11

- **OP 构成与全谱面分数 OP 分区**：重构 OP 汇算与展示逻辑，支持【OP构成】与【全谱面分数OP】双模式切换；
- **紫超黑 / 红超紫倒挂标红与说明**：在 OP 构成视图中高亮提示低难度 OP 超过高难度 OP 的谱面，提示针对性推分；
- **全曲不计入 OP 谱面标灰标识**：在 OP 构成下点入详细分类时，将未计入 OP 的非最高难度谱面标灰并附加说明；
- **社区自愿样本全量筛选与搜索支持**：取消 300 条分页上限，支持按曲名/拼音/别名全量搜索与多维过滤；
- **移动端参与样本排版重构**：调整自愿参与统计确认弹窗与按钮在 390×844 视口下的视觉层次。

---

## v52 2026-11-10

- **国服理财产品（升定数）专项支持**：针对国服玩家提前评估日服（X-VERSE-X / MATE）定数上调谱面（如《宿星審判》15.4 -> 15.5）以谋求推分入表红利的核心诉求，重构跨版本变动账单（`openVersionImpact`）。即使新版本含未明定数，仍基于已知定数曲目准确计算 OP 与 Rating 变动（不再显示 `—`）；新增「📈 仅看升定数（理财专区）」、「📉 降定数」、「🔥 13+ 高难」等筛选维度，自动标注入表推分净赚增益标签。
- **移动端视觉与布局重构**：移除移动端 `@media(max-width:760px)` 下对 `.sidebar` 的无情隐藏，重构为轻巧美观的横向 Avatar 陪伴卡片，完整保留角色立绘、台词气泡、快速切换轮盘及收藏库入口；全面适配 390×844 视口，零溢出零截断。
- **海量 Avatar 官方玩梗互动引擎**：融入官方 WORLD'S END 谱面整活（嘘/跳/避/止/招/敷）、机台自嘲、1007499 悲剧与中二企鹅社畜梗。实现六大页面切换专属台词（共 30 条场景化台词）与连戳递进狂暴机制（正常/疑惑 -> 调侃手速 -> 暴躁警告 -> 判定线崩溃 -> 破防求饶 -> 终极摆烂装死）。
- **计算器联想搜索与双向跳转**：计算器新增曲名/拼音/ID 联想搜索面板（`#calcSongSearch`），一键自动带入定数与个人当前成绩；乐曲详情卡片新增「🧮 算这首」按钮，实现从成绩详情一键直跳预载计算器。
- **容错计算器首选防空白**：修复谱面物量与容错弹窗在打开或筛选时默认显示“没有匹配谱面”的问题，默认自动激活首选谱面，并支持从曲目详情直接传参定位。
- **访客免登录手动录入**：解除未登录状态下点击手动录入强制弹出账号注册的限制，访客与演示模式可将自定义成绩直接保存在本机当前会话中测算，登录后可同步至云端。
- **底板选择器锁态与解锁条件提示**：资料卡底板下拉菜单全面列明默认无底板、银底（全曲 S）、金底（全曲 S+）、白金底（全曲 SS+）与虹底（全曲 SSS+），未解锁项以清晰锁标与说明呈现，切换时即时预览。
- **美术控制冲突消解**：将顶部栏「背景」统一更名为「视觉微调」，消除与查询栏「美术主题（X-VERSE-X / MATE）」的命名歧义。
- **AJC 与理论值高光质感**：为 ALL JUSTICE CRITICAL 徽章增加流光呼吸灯脉冲滤镜（`.mark-ajc`），1,010,000 理论值分数赋予彩虹金属渐变样式（`.score-ajc`）。
- **分享长图容错与移动端长表格横向滚动**：封面资源加载失败时优雅降级为黑胶唱片艺术占位符；社区与版本长表格新增 `-webkit-overflow-scrolling: touch` 顺滑横向滑动容器。

## v51 2026-11-10

- 修复旧 tier 阴影在整体 OP 上形成多余矩形框；增强条内渐变色，连续往返单程 6–8 秒，保留减少动效设置。
- 补齐日服 X-VERSE / X-VERSE-X 的 Spirit、Tribute、Legend 六张图，裁切自可追溯的公开游戏图像；不伪造官方数字 ID 或领取状态。
- 删除 AI 版 Q 版 UNI 的目录、内置资源和可选入口；旧偏好自动回落到官方 UNI。
- 新增第十一位个人演示「企鹅神 · 全理论值」，全谱 1,010,000 / AJC，使用 Verse X 原版曲绘和暗色金边资料卡，数值仍使用统一公式。
- 保留原十位演示、地区范围、历史定数、真实群体统计和数据库兼容；新增素材来源、回归与手机验收记录。

## v50 2026-11-10

- 移除进度段缩放揭示、短程扫光及循环位置跳变，清理旧的背景高优先级覆盖。
- 采用 12–16 秒单程的平滑渐变往返与原位柔光；FC/AJ/AJC 保留不同色彩层次。
- 验证两个循环边界、进度几何稳定、七档宽度、关闭动效和系统减少动态效果。
- 不修改成绩计算、角色数据、账号权限、数据库或访问范围。

## v49 2026-11-10

- 完整合并 SEGA 官网 657 项角色立绘与 1434 个公开游戏角色 ID，共 1640 项（含原有素材）。
- 新增搜索、素材/系列/篇章筛选、排序、本机收藏、分页、懒加载与图片重试。
- 资料卡与陪伴角色共用角色库，服务端校验同步扩充；保留旧头像和账号归属限制。
- 修正官方图片通用二进制 MIME 和下载格式；图片缓存有界，失败不缓存；无数据库迁移。
- 完整回归与七档宽度浏览器检查，详情见 docs/validation/v49/。

## v48 2026-11-10

- 基于 v47 原包接续，保存原始归档、需求资料和永久项目说明。
- 日服 X-VERSE / X-VERSE-X 版本进度、10 位个人演示玩家、移除模拟群体已完成。
- 新增版本按日服完整快照和 S／SSS／AJ 条件计算四难度进度；不捏造官方称号 ID／贴图，暂不提供新增称号装备。
- 旧演示 ID 与手动底板选择迁移；真实账号、数据结构和计算公式保留。
- Windows／Linux 共用 Node 构建脚本，修正 Windows 开发数据库路径。
- 34 组自动测试与三页面七档宽度浏览器检查通过，附完整日志、截图与独立启动验证。
- 国服版本进度止于 VERSE，六版历史定数选择保留。

## v47 导入基线

原包 BUILD_INFO.json 标记 32 个测试脚本、10 位模拟群体玩家和 8 档个人演示。历史说明位于 README 与 docs/，不得据此假设当前环境全部可用。
