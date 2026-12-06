# DeepChuni v107 · 日服 MATE 完整曲库、282 首历史删除曲、B50 自定义分表、国/日服段位与地图、社区通知重构及后台 0.1 分段管理系统

日期：2026-11-18。接续 `v105`（基线 `CHUNI_RECORD_v105_complete.zip` / Cloudflare 版本 `0d73a406-a446-48f0-b87f-39ed2c3c72f8`），包含 `v106` 至 `v107` 全部核心功能研发、曲库与定数体系扩充、UI/UX 深度打磨、社区通知修复与后台管理系统升级。

---

## 一、相对于 v105 的全部更新内容总览（6 大核心模块）

### 1. 日服最新 `MATE (25000)` 曲库 + 282 首完整历史删除曲 (`【削除曲】`) + 1,984 张全量本地 WebP 曲绘 + 最新 `chunirec` 统计
- **日服最新现存曲库 (`src/history-snapshots.json` · 版本 `25000` MATE)**：
  - 同步官方 `portal.naominet.live` 与 `wikiwiki.jp/chunithm` 最新数据，共收录 **`1,702` 首日服现存有效曲目**、**`6,921` 张已知精确谱面定数**（未知定数清零为 `0`），并同步更新 `src/jacket-index.json` 中 SEGA 官方曲绘哈希映射。
- **完整 282 首官方历史删除曲 (`src/deleted-songs-jp.json`)**：
  - 合入新框体（NEW ~ X-VERSE-X）**`143` 首删除曲** + 旧框体（初代 2015 ~ PARADISE LOST，`id: 0..808`）**`139` 首删除曲**（由 `tendokyu.github.io` 曲目索引与 `wikiwiki.jp/chunithm` 删除前最终定数交叉核验补齐），共计 **`282` 首官方历史删除曲**。
  - **删除曲计算与展示规则**：
    - 严格排除出 OverPower（OP）与 B50 / 最佳成绩分表（`selectPlayerOPCharts`、`bestSelection`、`profileRating` 均过滤 `song.deleted || d.deleted`）。
    - 等级与定数采用删除前最后存在的版本定数（`constantSourceVersion = song.lastVersion || song.version`）。
    - 在曲目与成绩列表中，删除曲统一置于常规曲目之后、分页之前，卡片添加醒目 **`【削除曲】`** 徽章并适度虚化显示内容（`.is-deleted-song107`）。
- **三档曲库切换 (`国服` / `日服` / `日服+删除曲`) + 一键查询删除曲成绩**：
  - 顶部曲库选择扩展为三档：`国服` (`cn`)、`日服` (`jp`，仅现存曲目)、`日服+删除曲` (`jp_all`，含全部 282 首删除曲)。
  - 在 `日服` 与 `日服+删除曲` 模式下，「乐曲成绩」工具栏新增 **`🗑️ 查询删除曲成绩 (X)`** 快捷开关按钮（`#quickDeletedScoresBtn107`），实时统计当前账号已游玩的删除曲谱面数，支持一键单独检视全部删除曲游玩记录与导出分数列表。
- **JSON 导入删除曲与 `musicId: 0`（《天体観測》）完整保留修复**：
  - 修复 `src/json-import.js`（`indexCatalogSongs` 与 `normalizeJSONRecords`）及 `src/server.js`（`cleanImportScores` 与 `importFileData`）：允许 `id >= 0`（修复 `id: 0` 《天体観測》此前被 `id < 1` 拦截的问题），并在 JSON 导入校验时将 `catalog.deletedSongs` 与 `DELETED_SONGS_JP.songs` 一并纳入匹配索引，确保日服导出 JSON 中的全部历史删除曲成绩 100% 完整导入与保留。
- **全量 `1,984` 张本地 WebP 曲绘与最新 `chunirec` 全服 / 同分段统计**：
  - 下载并转码全部新曲及历史删除曲封面（256px WebP），内置于 `src/assets/jackets90/` 与 `src/jacket-thumbs90.json`（由 `1,738` 张扩充至 **`1,984` 张**，覆盖率 100%）。
  - 更新 `src/chunirec-snapshot.json` 与 `src/chunirec-search91.json`（覆盖 **`6,595` 张谱面**的全服评级/点灯分布）；并通过 `scripts/fetch-chunirec-best.mjs` 抓取 `https://chunirec.net/stat/best?rc=150..177`（`15.0`～`17.7` 共 28 个 `0.1` 分段、总计 **`1,593` 条**热门 BEST 均分、评级与单曲 Rating 数据）合入 `bestStats` 字段。
  - 在「群体样本 → `chunirec 统计`」中保留默认全谱面达成率视图，并新增 **`同分段 BEST (15.0～17.6)`** 视图切换与分段选择器（支持与个人实得成绩对比差值及导出 CSV）。

---

### 2. B50 专属自定义多条件分表 (`🎯 自定义分表` · 支持指定曲目数 & 严格按 Rating 降序)
- **严格限定 B50 视图显示 & 完全去外部 Bot 命名**：
  - `🎯 自定义分表` 按钮与展开面板（`#comboQueryPanel107`）严格绑定 `recordsView === 'b50'`，切换至「全部谱面」或「删除曲成绩」时自动隐藏并收起；全站界面、注释与代码零外部机器人名称残留。
- **去除冗余状态与特殊模拟黑框，统一严格按单曲 Rating 降序排列**：
  - 移除面板底部的「特殊模拟（理想 B50 / 随机 50）」深色黑框卡片区域，移除「高准 / 牛逼 (NB)」与「越级 (<950,000)」两个筛选项。
  - 修复此前 `寸50`、`名刀50` 按分差排序的问题：**所有自定义分表（含 `🔥 寸`、`🗡️ 名刀`、`🦅 纯鸟`、`✨ AJ`、`👑 理论`、`🌸 东方`、`🎤 V家`、`🍋 柠檬` 及多维条件组合）全部统一严格按单曲 Rating 降序（同 Rating 按分数降序）排列**。
- **新增「分表曲目数」自定义输入与 `30首` / `50首` 快捷按钮（超 50 首自动翻页）**：
  - 顶部栏与展开面板中新增 **`30首`** / **`50首`** 一键切换按钮及 **`1～200` 首自定义曲目数输入框（`#comboLimitInput107`）**，同时支持指令尾缀识别（如 `东方30`、`寸30`、`AJ30`），列表截取、折算均值与「🖼️ 导出当前分表 PNG」均动态适配所选曲目数；当所选首数超过 `50` 首时，`renderCards()` 按每页 `50` 首自动显示 `#pagination` 翻页控件（标准 `≤50` 首保持无分页）。

---

### 3. 国服/日服段位认定 (`🎖️ 段位认定`)、段位随机抽曲 (`🎋 段位随机曲目`)、地图课题曲 (`🗺️ 地图奖励与课题曲`) 与工具箱升级
- **段位认定新增 `国服现行` (40 段位) 与 `MATE` (30 段位)**：
  - `src/courses.json` 在原有 `X-VERSE-X` (30)、`VERSE` (60)、`LUMINOUS` (50) 基础上，新增 **`国服现行` (`cn`，40 个段位，国服模式下默认选中)** 与 **`MATE` (`mate`，30 个段位，日服/日服+删除曲模式下默认选中)**，其中 `国服现行` 的 `CRITICAL EX CHALLENGE` 第 2 曲精确配置为 `ECHO` `EXPERT 9+` (`#376`)。
  - **随机段位真实等级递进与日服曲池修复**：修正全部随机段位（`CLASS Ⅰ~∞ Random`、`シビュラ精霊記 Random Set`、`Wall Panic!` 等）的三曲独立等级递进描述（如 `CLASS Ⅳ Random` 为 `Lv.12 → Lv.12+ → Lv.13`、`Wall Panic!` 为 `Lv.14 → Lv.14+ → Lv.15`），并在日服/MATE 模式下从日服曲库抽取随机谱面。
  - **自定义 3 曲模拟段位 (`#customCourseDialog105`) 排版重构**：曲目 1 / 曲目 2 / 曲目 3 采用清晰的 `110px + 1fr` 网格对齐，消除输入框与下拉框挤压。
- **新增地图奖励与课题曲浏览器 (`🗺️ 地图奖励与课题曲` · `src/maps.json` / `/api/maps`)**：
  - 收录 95 张地图课题曲与区域步数数据，支持按版本、地图类型、奖励类别检索。
  - 修复移动端卡片横向溢出（`.map-card-grid107` 自适应列宽）与展开详情时 Flexbox 纵向挤压问题（`.map-area-row107 { flex-shrink: 0 !important }`）。
- **工具箱精简与四大工具弹窗视觉密度升级**：
  - 从工具箱移除冗余的「收藏品进度」入口。
  - 全面升级 **`📊 定数变化 (#versionImpactDialog)`**、**`🎲 随机抽曲 (#randomSetDialog)`**（含难度彩色胶囊按钮 `.random-diff-pill107`）、**`🌱 成长记录 (#growth79Dialog)`**、**`📌 待打清单 To-Do (#todoQueueDialog105)`** 的 KPI 摘要卡与响应式网格排版。
  - 修复移动端 `#filterPanel` 展开时的不透明背景与阴影层级，彻底解决移动端筛选面板透底重影问题。

---

### 4. 本站群体样本池体系、同分强弱雷达与 Safari 成绩保存修复 (`v106` -> `v107`)
- **单一激活源自动入池与全曲混合 B50 统一拟合口径 (`computeMixedB50Sample`)**：
  - `users` 表新增 `active_source_id`，`sources` 表新增 `sample_opted_out`，`samples` 表新增 `rating REAL`。
  - 绑定或同步落雪 (`lxns`)、水鱼 (`fish`) 或导入 `json` 成绩时，自动以玩家当前激活源计算**全曲混合 B50 拟合 Rating**（不拆 B30/N20，取非删除普通谱面 Top 50 均值并按单谱向下取整：`国服数据源按 X-VERSE-X 24500 定数、日服 JSON 按 MATE 25000 定数`，未满 50 曲按实际谱面数计分），确保各数据源与跨版本口径完全统一；该拟合数字仅对后台管理员可见，前台玩家侧严格隐藏。
  - 「本站样本」筛选区间 `#sampleRatingMin`～`#sampleRatingMax` 按此统一拟合 B50 筛选，**默认 Rating 上界提升为 `17.7`**（`16.5`～`17.7`），并严格过滤 `< 950,000` 分低分谱面。
- **同分强弱雷达同口径匹配 & `chunirec 同分段对比` 联动 (`src/features105.js`)**：
  - **本站同分段**：改用与后端一致的全曲混合 B50（`effectiveRadarRating106` + `radarTargetCatalog108`）执行 `±0.05`（不足 3 人微扩窗）匹配，彻底隐藏 `.radar-band-note106` 与悬浮提示中的分段数字及区间范围。
  - **chunirec 同分段对比**：原「chunirec 全服对比」升级为 **`chunirec 同分段对比`**（`resolveChunirecBestBand108`），优先匹配玩家所在 `0.1` 分段 `chunirec.net/stat/best` 前 60 首热门 BEST 均分（显示同段热度 `#顺位`、同段均分与平均评级、同段单曲 Rating 与全服 SSS 率），并以全服统计数据补充覆盖全部难度/LV，严格保持强/弱两列表零重叠。
- **修复手机 Safari 编辑谱面成绩保存报错 (`src/app.js`)**：
  - 修复手机端 Safari 修改或删除谱面成绩后 `renderBase()` 重绘筛选栏时因 `#rankFilter` 空值触发 `TypeError: undefined is not an object (evaluating '$('#rankFilter').selectedOptions[0].text')` 的问题。
- **自主撤回/恢复与后台三栏样本分区**：
  - 玩家可在账号中心一键「从样本池撤回」或「重新加入样本统计」（`POST /api/sample/withdraw`、`POST /api/sample/opt-in`）。
  - 后台「群体样本」栏目升级为 **`已纳入样本` / `无法加入样本`（附具体原因徽章）/ `已撤回样本`** 三栏切换，保留拟合 Rating 显示并支持管理员一键分页重算重建全站样本池（`POST /api/admin/console/backfill-samples`）。

---

### 5. 新注册用户通知红点修复 +「🔔 通知中心 / 📬 许愿箱」视觉排版重构
- **修复新注册用户（及访客）看不到已发布站内公告红点的问题**：
  - 修复 `src/social100-server.js` 中 `socialNotificationStatus100` 与 `socialBoard100` 此前使用 `Math.max(u.created_at, n.announcement_before)` 过滤公告的问题（此前会导致新注册用户注册前发布的公告全部被判定为已读）。
  - 现在改为仅对比 `n.announcement_before` 与 `announcement_reads100`，新注册用户一完成注册（乃至未登录访客通过 `localStorage` 时间戳比对）即可在右上角通知铃铛看到脉冲红点与未读数量角标。
- **「🔔 通知与站内公告」与「📬 许愿箱」视觉升级**：
  - **公告通知卡片 (`.social-notification100.is-announcement107`)**：展示官方公告徽章、`NEW 未读` 胶囊、醒目公告标题、3 行正文摘要预览框、点赞/讨论统计与 `阅读全文与讨论 ↗` 按钮（支持整卡点击阅读并自动标为已读）。
  - **互动通知卡片 (`.social-notification100.is-interaction107`)**：结构化横排展示 `❤️ 收到点赞` / `💬 收到评论` / `↩️ 收到回复` 标签、触发用户与关联讨论标题。
  - **许愿箱 (`#feedbackDialog`)**：新增顶部社区引导横幅、三列响应式「✦ 排期与高赞焦点」卡片（`📅 已排期` / `✅ 已实现` / `🔥 热门心愿`）、帖子楼层号 `#ID`、玫瑰色已点赞状态，以及「写个心愿」中的卡片式「可见范围与发言身份」设置区。

---

### 6. 后台管理系统 (`/admin`) 深度升级
- **新增用户访问次数统计 (`users.visit_count`)**：
  - `users` 表新增 `visit_count INTEGER NOT NULL DEFAULT 0` 字段并回填存量用户数据；`recordVisit97` 在会话访问及跨时段活跃时自动累加 `visit_count`。
  - 后台「站点概览」新增 **「累计访问次数」** 统计卡（附 **24h 活跃人数 / 7 日活跃人数**）；「用户管理」列表与「用户资料」弹窗展示每位用户的累计访问次数，并支持按 **「访问次数」** 升降序排列。
- **JSON 数据源按日服 `MATE (25000)` 计算 B50 Rating (`computeMateB50Rating107`)**：
  - 当玩家数据源 `provider === 'json'` 时，自动调用日服最新 `MATE (25000)` 曲库定数与 `B30 (<25000) + N20 (===25000)` 规则计算其 **MATE B50 Rating**（并在 `source79Summary`、`adminProfileCard87`、`importFileData` 及后台 `ensureAdminData107` 中自动计算与回填至 `summary_meta.mateRating`）。
- **按 `0.1` Rating 分段统计与一键筛选 (`admin-bands-panel107`)**：
  - 在「用户管理」顶部新增 **「📊 玩家 Rating 分段统计（每 0.1 一段）」** 面板，按 `0.1` 步长（如 `17.30 ~ 17.39`、`17.20 ~ 17.29`、…、`16.00 ~ 16.09` 等）统计各分段人数、段位色彩进度条及各分段内 `❄️ 落雪 / 🐟 水鱼 / 📄 JSON` 的玩家构成，点击任意分段卡片即可一键筛选对应玩家。
- **落雪 / 水鱼现行官服 B50 重算 (`computeCnOfficialB50Rating107`) 与分段错分修复**：
  - 针对长期未重新同步上游的落雪/水鱼玩家（如 `even233` 仅保留 VERSE 期分数、X-VERSE N20 为 0 首导致落雪上游仍报 `17.4`），新增 `computeCnOfficialB50Rating107` 与 `sourceSummaryMetaWithRating108`，按国服 `24500` 定数重算现行官服 `B30 + N20` Rating 并缓存为 `summary_meta.cnRating`（经分批回填将 `even233` 精确修正至 **`10.49`** / `10.40 ~ 10.49` 分段，消除误导性的 `17.4` 分段）。
- **玩家详情页 / 资料卡新增展示「拟合 B50」 & 后台加载性能优化**：
  - `adminProfileCard87`、`GET /api/admin/user`、玩家资料卡（`#adminPlayerCard87` `.admin-card-fitted108`）与「绑定档案」表（`[data-source-fitted]`）新增展示与群体样本一致的 **`拟合 B50`**（`fittedRating`）。
  - **后台首屏与 D1 查询提速**：`signedIn()` 并行请求 `/session` 与 `/overview`、`view('overview')` 异步加载 `health-audit` 不阻塞首屏；`ensureAdminData107` 仅扫 `id` 检查待补全项、`buildAdminUsersDataset107` 改用 SQL `json_extract` 避免传输 Base64 头像并在内存中计算 `computeNonSampleFromMemory108`、`/api/admin/console/overview` 合并计数查询至 4 条轻量查询、`/api/admin/user` 全并行查询（线上 `/api/admin/users` 由 `875ms` 降至 `409ms`，`/api/admin/user` 由 `608ms` 降至 `156ms`）。
- **按 `落雪 / 水鱼 / JSON / 未绑定` 分类玩家 (`admin-prov-tabs107`)**：
  - 在「用户管理」顶部新增分类切换标签：**`👥 全部玩家`**、**`❄️ 落雪 LXNS`**、**`🐟 水鱼 Diving-Fish`**、**`📄 JSON 导入 (MATE B50)`**、**`⚪ 未绑定数据源`**，与 `0.1` Rating 分段面板及搜索/排序工具栏实时联动。

---

### 7. 自定义「距离目标 OP 档位（目标 OP%）」+ 全站「🏆 排行榜」系统
- **可自定义编辑「距离下一档 OP 百分比」（`calcTargetOPGap107` · `preferences.targetOpPct`）**：
  - **双入口编辑**：
    1. **个人主页卡片直点内联编辑**：在个人主页点击 `下一档 XX.XX% · 还需 X.XXX OP` 区域（`.profile-op-next`），直接展开内联输入框（`#inlineTargetOpInput107`），可输入任意目标 OP 百分比（如 `99.50`、`99.80`）或一键恢复 `下一0.01%`。
    2. **编辑资料弹窗入口**：在「编辑资料 (`#profileEditor`)」中新增「自定义目标 OP 达成率（%）」输入框（`#profileTargetOpPct107`），随档案偏好同步保存至云端与本地。
  - **智能自动回退规则**：当玩家设定值 `> 当前实际 OP 百分比` 时，显示 `目标 XX.XX% · 还需 Y.YYY OP`；若玩家未设置，或**玩家当前实际 OP 百分比已达到/超过设定值（`设定值 <= 实际 OP 百分比`）**，则自动回退显示默认的「距离下一个 `0.01%` 还需多少 OP」。
- **新增顶级栏目「🏆 排行榜」（位于「计算器」最右侧 · `GET /api/leaderboard`）**：
  - **三大子榜单**：**`🏆 OP 排行榜`**、**`🌈 Rating 排行榜`**、**`🎵 单曲排行榜`**（支持按曲名/别名/曲师/谱师/拼音/ID 联想搜索任意曲目 + 一键切换热门曲目 + 切换 `BASIC / ADVANCED / EXPERT / MASTER / ULTIMA` 难度，并支持从任意谱面详情弹窗点击「🏆 查看该谱面排行榜」一键直达）。
  - **多数据源一人一档规则**：若同一玩家绑定了多个数据源，统一按该玩家 **当前选中的激活数据源（`users.active_source_id`）** 计入排行榜。
  - **严格数据源准入与防手动改分过滤**：
    - **OP 排行榜 & Rating 排行榜**：仅统计落雪（`lxns`）与水鱼（`fish`）完整同步数据源（按国服现行 `X-VERSE-X 24500` 统一标准计算全曲玩家 OP 与官方 `B30+N20` Rating）；**文件导入（`json`/`csv`）、纯手工记录（`manual`）以及存在站内手动修改成绩（`preferences._scoreOverrides`）的用户一律排除不计入**。
    - **单曲排行榜**：允许任何形式数据源（`lxns`、`fish`、`json`、`csv`）按玩家当前选中激活源的原始成绩计入（通过 `leaderboard_charts107` 索引表实现毫秒级查询），同样排除站内手动修订成绩。
  - **Top 100 公示、同分并列与个人排名横幅（`.lb-my-banner107`）**：
    - 三个榜单均**只公示前 100 名玩家（Top 100）**，当分数与灯牌（`AJC > AJ > FC`）或 OP / Rating 完全相同时显示 **并列排名（如 `#1 并列`）**，下一名按实际人数顺延。
    - 榜单顶部常驻展示当前登录玩家自己的排名数与成绩（即使在 100 名之外也准确显示如 `第 125 名 · 位于前 100 名之外`；若因文件源或手动改分未计入 OP/Rating 榜，则明确展示原因并支持一键切往单曲榜）。
  - **2026-11-19 上线前精修、原始成绩防刷榜改造与全量回填**：
    - **原始成绩直算防刷榜（不再整号封禁本地改分用户）**：`computeCnStandardMetrics107` 与 `leaderboard_charts107` 全部直接基于落雪/水鱼/文件导入的**原始成绩 `payload.scores`** 计算，自动忽略 `preferences._scoreOverrides`；无论玩家在站内编辑或删除国服/日服谱面（如日服独占曲《Prismatic Theory》），均不影响以真实原始成绩进入 OP / Rating / 单曲排行榜，且无法通过本地改分抬高榜单成绩；`fishOAuthSync` 与 `lxns` 新注册流程同步补齐 `syncSourceLeaderboardCharts107`。
    - **窄屏/移动端与 MATE 主题卡片排版修复**：`.lb-row107` 改为 CSS Grid 布局并在 `≤720px` 下切换为双行卡片（第一行名次/头像/完整玩家信息，第二行虚线分隔展示灯牌+评级+分数与右对齐单曲 RT/OP），防止数据源标签与等级折行挤压、修复称号胶囊 `inline-block` 省略号截断、锁定 `.lb-main-val107.scorevalue` 字号与头像 `object-fit: contain` 原比例显示，并补齐 MATE 暖金主题适配与难度按钮高对比度样式。
    - **主页自定义目标 OP 白条 & 手机端 Toast 对比度修复**：移除 `.op-next-goal.is-custom-target107` 覆盖在金底/虹底资料卡上的不透明白条背景，恢复原生透明融合排版；修复移动端 `mobile-render104` / 低动效下 `#toast` 浅色底叠白字看不清的问题，统一改为高对比度深色胶囊（XVX 深靛紫 / MATE 深棕金 + 白色文字）。
    - **单曲榜与【我的排名】紧凑化**：移除单曲排行榜上方占屏过大的「热门谱面」快捷搜索条，难度切换栏改用单行等宽列网格（`grid-auto-flow: column`，移动端自动显示 `BAS / ADV / EXP / MAS / ULT` 紧凑缩写与等级/定数，含 `ULT` 在内的 4/5 个难度在 320–1440px 下全部严格单行不换行）；重构 `.lb-my-banner107`【我的排名】横幅（合并排名胶囊与头像/昵称/数据源同行不折行、底部分数与单曲 RT/OP 同行左右分布，390px 手机端高度由约 `230px` 压缩至 `93px`，桌面端单行 `65px`），并强化 `#toast#toast` 在 MATE 手机端的高对比度深棕金样式。
    - **分类 OP 目标独立自定义 + 保存用户头像 + 头像自动同步开关**：
      - `分类 OP`（`#overview`）支持点击下阶段 OP 差额行内自定义独立目标百分比（`preferences.categoryTargetOpPct`，与主页 `targetOpPct` 相互独立，达成/留空自动回退至下一 `0.01%`）。
      - 「编辑资料（`#profileEditor`）」新增 **`💾 保存头像`** 按钮（`downloadUserAvatar107`，支持一键下载当前同步角色立绘或本地上传裁剪后的头像原图）与 **`同步成绩时自动同步头像`** 开关（`preferences.autoSyncAvatar`，默认开启；关闭后同步落雪/水鱼成绩时保留用户手动选择或上传的头像不被覆盖）。
    - **顶部「同步成绩」按钮全页统一 + `chunirec 统计` 双按钮单行透明化 + 乐曲风格双语筛选提升**：
      - 解除「计算器」隐藏 `#globalSync` 的旧规则与「版本进度」移动端特异布局，统一 `乐曲成绩 / 分类 OP / 版本进度 / 群体样本 / 计算器 / 排行榜` 全部六个非主页标签在桌面端与移动端的 `#globalSync` 显示状态与右上角对齐坐标（像素级一致）。
      - `chunirec 统计` 视图切换按钮（`.chunirec-subtabs108`）去除白色卡片底框，双端强制单行并排，并将第二个按钮文案精简为 `同分段 BEST`（去除括号内分段区间）。
      - 在 `乐曲成绩` 与 `分类 OP` 筛选面板（`#filterPanel`）主区域新增第一级「乐曲风格」筛选行，并建立规范 7 大风格映射（`CANONICAL_GENRES108` / `normalizeGenreKey108` / `genreDisplayLabel108`）：国服显示 `流行&动漫 / niconico / 东方Project / 其他游戏 / 彩绿 / 音击舞萌 / 原创`，日服与日服+删除曲自动切换为 `POPS & ANIME / niconico / 東方Project / VARIETY / イロドリミドリ / ゲキマイ / ORIGINAL`，切换曲库时保留已勾选状态并自动合并快照内混杂的中/日原始风格名（`分类 OP` 按乐曲风格分组亦同步去重统一）。
    - **「筛选谱面」空角标修复 & 双端 `#filterPanel` 高密度紧凑排版重构**：
      - 修复无筛选条件时移动端 `#mobileFilterBtn #filterCount` 渲染为空白紫色方块的显示错误（`0` 条件时隐藏 `#filterCount`，有条件时以纯数字圆胶囊展示计数并适配 XVX/MATE 双主题，移除初始静态 `2` 闪烁）。
      - 消除 `.filterpanel .chip` 与 `.chip span` 历史叠加的双重内边距；移动端将每组「标题 + 全部按钮 + 全选/反选」合并为单行表头，`乐曲等级` 改用 6 列等宽矩阵、`谱面难度` 5 难度严格单行等宽排布、`游玩状态` 单行横排，移动端筛选面板总高度由约 `1,830px` 压缩至 `789px`（压缩 `57%`，单屏内几乎完整可见），桌面端总高度压缩至 `423px`。
    - **线上 D1 迁移与全量回填完成**：已发布 Cloudflare Worker 版本 `0e95d923-ea09-41bd-ac5f-6227970a50fe`（此前 `01b0ca6c-dccb-48b9-ba3f-37923f928abb`），在 `deepchuni-v71` 完成 `leaderboard_charts107` / `leaderboard_indexed107` / `leaderboard_snapshots108`（`0010_v107_lb_cache.sql`）建表与存量数据源回填（OP/Rating 榜 `364` 人入榜）。
    - **2026-11-19 下午 7 项综合体验升级 (`v107.10`)**：
      - **MATE 移动端官方视觉与美术重构 + 顶栏遮挡彻底修复**：基于官方 MATE `_sp` 分层素材合成为高清移动背景 `src/assets/theme45/art-mate-mobile.webp`（`/theme/art-mate-mobile?v=108`），同步强化 MATE 渐变标识胶囊、彩虹顶栏底边与轻透暖白卡片层次；移除 `performance104.css` 对 `body>header` 的半透明覆盖并将吸顶顶栏锁定为完全不透明 `z-index: 200`（同时下调 `.calc-search-panel` 层级），彻底消除 MATE 滚动时的顶栏透底与内容遮挡。
      - **排行榜静态底板 + 每日 00:00 (UTC+8) 定时刷新缓存**：为全站排行榜上榜行（`.lb-row107`）与【我的排名】横幅（`.lb-my-banner107`）按玩家真实拥有底板呈现静态官方渐变底板（`rainbow / platina / gold / silver / none`，零动画且保留本人高亮描边与高对比度数字）；新增 D1 快照表 `leaderboard_snapshots108` + Worker 内存二级缓存与前端当日缓存，三大榜单改为每日 `00:00 (Asia/Shanghai)` 统一刷新并展示 `🕒 每日 00:00 刷新` 提示，显著降低排行榜响应耗时（实测暖缓存由 `760ms` 降至 `204ms`）。
      - **自定义分表新增 `【1JUSTICE30】`**：新增 `isOneJusticeAJ108` 严格整数反推公式（`1010000 - Math.floor((10000 + N - 1) / N)`），仅在已 `ALL JUSTICE`（不含 AJC/FC）谱面中匹配恰好 `1 JUSTICE` 成绩；B50 自定义分表上线 `💧 1JUSTICE30` 快捷预设、下拉筛选与 `1JUSTICE30` / `1justice` / `1小` 快捷指令，按单曲 Rating 降序截取前 30 首。
      - **个人主页右上角补齐一键同步**：解除 `profile` 隐藏 `#globalSync` 的限制，使全站 7 大主标签（含「个人主页」）右上角一键同步按钮位置与样式完全统一。
      - **分类 OP 移动端「筛选谱面」按钮融合排版**：移除原孤立于 `OVER POWER` 卡片上方的 `#opFilterToolbar102` 单独行，改为与 `#recordsOptions88`（`▸ 设置 · 国服 · X-VERSE-X`）并排共享同一等高顶栏 `#opTopControls108`（展开设置时自动切为全宽不挤压）。
      - **同分强弱雷达「强 / 弱」视觉与内容完全统一**：统一 `本站同分段` 与 `chunirec 同分段对比` 下「📉 别人高分我偏弱」与「📈 我的超常优势」卡片模板（`.radar-card108`），双方均具备一致的语义左边框、状态差值胶囊（`.radar-badge108`）、难度/定数/个人分数行与统一 4 格指标矩阵（`.radar-metrics108`）。
    - **2026-11-19 追更精修 (`v107.11` · 版本 `afb7f617-16e6-46b7-908d-0217e3e843a9`)**：
      - **排行榜陈旧拥有底板按现行国服门槛校核 (`resolveLeaderboardBoard108`)**：针对周四曲库更新后未重新同步落雪导致 `rating_possession` 滞后于现行 `cnOpPct` 的账号（如 `#17 ｈｉｙｏｈｉｙｏ` `98.84%` 滞留 `platina`、`#37 －Ｔｉａｎ・２－` `97.37%` 滞留 `gold`），按官方标准（虹 `≥99.50%`、白金 `≥99.00%`、金 `≥97.50%`、银及以上 `Rating ≥ 16.00`）动态封顶校核并升级缓存前缀 `lb:v2:`，Top 100 异常底板清零。
      - **MATE 主题排行榜「无底板 vs 白金底」显著区分 & 分类 OP 细分等级卡片去白块**：`board-none` 在双主题均采用清爽冷灰白卡片，`board-platina` 强化香槟白金金属斜纹光束与金属铜金边框，彻底杜绝混淆；MATE 下 `.composite-folder` 移除 X-VERSE-X 蓝白叠加层与大白底块，改用通透暖金桃色 MATE 玻璃层、`'M'` 暗纹与珊瑚橘顶边。
      - **「查询删除曲成绩」迁入筛选器 + 「乐曲成绩」设置栏回归顶部统一布局**：删除「日服 / 日服+删除曲」下乐曲成绩顶部的 `#quickDeletedScoresBtn107`，在 `#filterPanel` 内新增仅日服可见的 `#deletedFilterGroup108`（`🗑️ 查询删除曲成绩 (X)`）；在 [page.html](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/page.html) 与 [interface102.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/interface102.js) 中将 `#constantTools` / `#recordsOptions88` 移回 `#recordsTools`（`全部成绩 / B50 / 候补曲`）上方，移动端与「筛选谱面」按钮共处 `#opTopControls108` 等高同行，与「分类 OP」保持完全一致的操作逻辑与视觉样式。
    - **2026-11-19 导出分表海报工坊重构 (`v107.12` · 版本 `85efcda8-53bc-4fc1-bb1f-23d275a009bc`)**：
      - **强制统一 5 曲/行 & 去除「图片尺寸」选项**：重构 `src/share-export.js` 与 `src/level-export99.js`，移除 `#shareExportSize` 下拉框，B50 与全部自定义分表（含 `1JUSTICE30`、全曲混合 B30/B50 等）强制统一按 **5 曲/行** 在 **`1920px` 高清画布** 渲染（保留移动端画布安全像素上限自动保护，杜绝长分表崩溃）；个人名片升级为 **`1600×940` 宽幅通行证** 并新增 AJC / AJ / FC / SSS+ 官方图标成就栏。
      - **新增「海报主题风格」双主题可视化选择（`X-VERSE-X` & `MATE`）**：导出弹窗内新增带渐变色预览卡片的主题选择器（`#shareExportThemeGroup108`，切换即自动实时重绘，同时作用于分表、个人名片与分数列表）：
        - **`✦ X-VERSE-X`（苍穹晶界 · 棱镜极光）**：合成官方天空云层羽化背景（`art-xvx-pc`）、右上角棱镜激光束（`art-xvx-corner`）、晶格地球暗纹（`art-xvx-globe`）、完整不透明官方 Logo 与通透紫冰玻璃卡片。
        - **`⚡ MATE`（暖阳电音 · 活力波普）**：合成官方波普射线背景（`art-mate-pc`）、顶底霓虹黄粉斜纹丝带（`art-mate-float`）、3D 闪电星星气泡边饰（`art-mate-bubbles`）、带柔光衬底的官方 MATE Logo 与暖金奶油波普卡片。
      - **单曲卡片与头部视觉美术全面升级**：单曲卡片采用 `352×168px` 精排布局（`112×112` 圆角曲绘、`#01/#02/#03` 金银铜角标、底部难度定数胶囊及黑谱 ULTIMA 绯红镶边、英文按词边界智能 2 行换行、AJC/SSS+ 彩虹与 SSS 香槟渐变分数、官方原比例 SEGA 评级/点灯印章、`1J` / `FCn` / `削除` 微标与单曲 Rating 渐变）；头部玩家通行证同步新版五档底板质感、官方称号框、4 格 KPI 摘要栏（含按单曲 0.01 截断精确计算的 `OLD 30` / `NEW 20` / 综合均值，未满额自定义分表同步展示实际均值与折算均值）及组均值/最高/底线分组横幅；同步美化 `#shareExportDialog` 弹窗交互、加载进度条与画廊预览舞台（360/390/1440px 零横向溢出）。
    - **2026-11-19 导出称号放大与底板装备 + 【未解禁谱面管理】全面美化与增强检索 (`v107.13` · 版本 `76cb3db3-e12f-4b26-a78a-47fe47b7101f`)**：
      - **导出称号移入名片区并大幅放大**：将官方称号原图与 CHUNITHM-NET 风格文字称号框由原顶部窄条移至玩家名片区（头像右侧、昵称与元数据下方），图片称号放大至 `66px` 高（宽至 `780px`）、文字称号牌放大至 `54px` 高并配 `23px` 粗体与双层高光金属描边，视觉重心更饱满醒目（同步覆盖 B50 分表、个人名片与分数列表）。
      - **玩家底板状态完整装备至导出分表**：严格对照站点 `possession.css` 重写 `SHARE_BOARD_STYLES108` 与 `shareCanvasBoard`，去除遮挡底板的纯白实心底块，让五档官方底板（`虹底 · 极光幻彩`、`白金底 · 香槟珠光`、`金底 · 阳光暖金`、`银底 · 冰蓝流光`、`无底板`）及斜切晶面光束直接透映整张玩家名片，配合顶部状态胶囊、Rating 下方官方底板徽章（`RAINBOW / PLATINA / GOLD / SILVER BOARD`）、白色防叠描边与分组横幅同色金属饰条，并在导出弹窗顶栏新增实时已装备底板胶囊（`.export-board-pill108`）。
      - **美化【设置未解禁谱面】(`#opLocksDialog`) 并接入全站拼音/别名/曲师/谱师搜索**：在 [refactor.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/refactor.js) 与 [features107.css](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/features107.css) 中将旧版朴素弹窗全面升级为双主题（XVX/MATE）工坊风格——吸顶渐变顶栏、实时 OP 与上限变化 KPI 预览卡、带曲绘/曲师/版本/高难谱师信息的曲目卡片、按官方难度配色的单谱面胶囊开关（含未游玩标识）及「全部曲目 / 🔒 已设未解禁 / ✨ 含未游玩」快捷筛选与分页加载；检索接入全站 `searchMatch`，完整支持曲名、全拼/首字母拼音、内置与玩家别名、曲师（含 `sskr` 与 `曲师:` 前缀）、谱师（含 `桃子猫` / `柠檬` / `企鹅` 与 `谱师:` 前缀）及曲目 ID。
    - **2026-11-19 版本称号刷新回退修复 + 主页称号美术风格升级 (`v107.14` · 版本 `48a5768b-716a-4fdf-8699-5717cafcaefb`)**：
      - **修复选择版本称号保存后刷新网页自动回退为「沿用源站称号 / 不佩戴」的 Bug**：定位并根治两层缓存不一致问题——(1) [server.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/server.js) 中 `GET /api/sources/:id` 原 ETag 仅包含 `synced_at / scoreRevision / source_tag / sample_opted_out` 而未纳入 `preferences` 指纹，导致 `PATCH /api/sources/:id/preferences` 保存版本称号后刷新页面时浏览器条件请求命中 `304 Not Modified` 并返回修改前 `trophyId: null` 的旧响应体；现引入确定性 `prefSig108(source.preferences)` 纳入 HTTP ETag、`listSources` 元数据及 `PATCH` 返回值；(2) [perf-cache105.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/perf-cache105.js) 与 [features105.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/features105.js) 中 IndexedDB `cachedSource` 缓存键同步纳入 `prefSig`，并令 `invalidateSource` 返回完整事务完成 Promise；(3) [refactor.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/refactor.js) 新增 `profileTrophyRows108()` 聚合有效成绩与跨源校验，确保任意曲库视图或刷新后已佩戴版本称号始终保持选中与展示。
      - **主页称号与编辑资料称号预览美术升级**：解除 `interface69.css` 对主页称号 `34px` 的高度压制，为官方版本图片称号（`Spirit / Tribute / Legend of ...`）打造带暗晶金属衬底、双层高光描边及左右菱形徽章翼饰（`◇ / ◈ / ✦`）的 `.home-trophy-banner108` 展台（严格保持官方 `280×40` 原始长宽比，在五档底板与 XVX/MATE 双主题下均清晰醒目）；将 CHUNITHM-NET 风格文字称号（`.net-title-plate`）升级为宽幅双层斜切金属街机铭牌（左右镶嵌立体菱形宝石徽标 `.net-title-gem`、顶部弧面玻璃高光与七档专属金属质感），并在「编辑资料」弹窗 `#equippedTrophy` 下方新增实时称号预览舞台 `#trophyPreview108`。
    - **2026-11-19 版本称号恢复原样式 + 普通长称号滚动效果 + 底板晋升自动同步修复 + 柠檬谱师马甲补全 (`v107.15` · 版本 `375963cf-a45d-47cc-8494-22c4179e4038`)**：
      - **版本称号恢复原样式 (`src/refactor.js` / `src/features107.css`)**：移除 `.home-trophy-banner108` 暗晶外框与 `.trophy-wing108` 左右菱形翼饰，将官方版本图片称号（`Spirit / Tribute / Legend of ...`）恢复为原本干净的 `<img class="trophy-img">` 原生贴图样式（同时完整保留 `v107.14` 的 `prefSig108` 刷新持久化修复）。
      - **普通文字称号超长自动平滑滚动（Marquee）(`src/refactor.js` / `src/features107.js` / `src/features107.css`)**：新增 `updateTrophyMarquee108` 动态溢出检测与 `@keyframes trophyTextMarquee108` 动画——当普通文字称号（主页 `.net-title-plate`、编辑资料预览 `#trophyPreview108` 及排行榜 `.lb-trophy-tag107`）能够完整放下时保持居中静止；当称号文字过长超出铭牌可视宽度时自动启用平滑往返滚动（首尾停顿 + 两侧边缘柔化渐变遮罩，鼠标悬停暂停），不再被 `...` 截断。
      - **修复升阶后旧 `preferences.board` 锁死底板问题（修复 `danger` 虹底显示）(`src/score-server.js` / `src/server.js`)**：针对玩家在白金底时期保存未解禁谱面（写入 `preferences.board: "platina"`）后，打上虹底（`99.50%+`，`rating_possession: "rainbow"`）同步成绩时未自动升级 `preferences.board` 且在排行榜被 `resolveLeaderboardBoard108` 降级为白金底的问题：(1) 在 `resolveSyncedAvatarPreferences` 中增加底板晋升自动同步（当源站 `rating_possession` 高于 `preferences.board` 时自动升级为新底板）；(2) 排行榜 `resolveLeaderboardBoard108` 直接采用玩家真实拥有的最高底板（`metaPoss` 结合现行国服门槛校核），不再被旧 `prefBoard` 覆盖；(3) 线上同步将 `danger`（`蛋` / `１ｓｔＳｔｏｒｙ`）底板修正为 `rainbow` 并刷新当日排行榜快照缓存。
      - **补全「柠檬」谱师马甲检索 (`src/creator-search103.js` / `src/features107.js`)**：在 `CREATOR_ALIASES103` 与 `EXTRA_DESIGNER_ALIASES107` 中为「柠檬」补齐 `Lemon`、`レモン`、`MONSTER` 马甲名义，搜索「柠檬」现可完整匹配《Acid God》（酸神，`Monster -FINAL JUDGMENT-`）、《Exitium》、《Makear》、《Ultimate Force》等全部柠檬马甲谱面。
    - **2026-11-20 全站数值/底板/OP/Rating 深度审计修复 + 炫彩流光称号重塑与去 `◆` 净化 (`v107.16` · 版本 `06ea8670-2356-436f-9ea2-85dff3d8d275`)**：
      - **修复致命数值 Bug #1（50 倍暴胀）— B50 模拟沙盒与待打清单 To-Do 收益误除以 100 而非 5000 (`src/features105.js`)**：`simulateB50WhatIf` 返回的 `deltaUnits` 为 B50 总和单位（单曲 0.01 单位之和 = B50 实际增幅的 50 倍），旧代码 `fmtRating4(sim.deltaUnits)` 仅除以 `100`，导致推高单曲 `+0.50`（实际 B50 涨 `+0.0100`）却在沙盒与待打清单中显示 `净变化 +0.50`；现新增 `fmtB50Delta108(sim)` 严格按 `deltaUnits / (denom * 100)`（兼容旧版 B30 除数 `30`）四位小数截断输出，并在沙盒同步展示精确 B50 净变化与总和增幅。
      - **修复致命数值 Bug #2 — 水鱼（Diving-Fish）玩家底板彻底锁死 & 大小写/`platinum` 归一化不一致 (`src/domain.js` / `src/fish-records77.js` / `src/growth79-server.js` / `src/score-server.js` / `src/server.js` / `src/refactor-domain.js` / `src/refactor.js`)**：抽出客户端/服务端共享的 `normalizePossessionBoard108` 与 `computeEarnedPossessionBoard108`；水鱼同步现实际按全解禁 MAS/ULT 最低评级、现行国服 OP% 与 Rating 核算真实底板（兑现“本站将根据已读取成绩为您计算展示”承诺，同时维持未验签 JSON/CSV 文件不可伪造底板的安全约束）；统一 `unlockedBoard`、`PATCH /preferences` 与 `resolveSyncedAvatarPreferences` 的 `platinum -> platina` 与大小写归一化，并通过 `_syncedBoard` + `boardManual` 同时支持升阶自动晋升、周四掉底自动封顶与主动选低阶底板保护。
      - **修复致命数值 Bug #3 — 周四更曲导致排行榜 OP% 倒挂与底板越权 (`src/growth79-server.js` / `src/server.js`)**：`ensureCnStandardCatalog107` 现追踪下一首未发售新曲的 `release_date`（`07:00+08:00`）自动失效缓存；`getDailyLeaderboardRoster108` 每日构建排行榜快照时强制以实时统一 `liveMaxOp` 重算全员 `cnOpPct` 再行排序与底板校核，并升级缓存版本键至 `lb:v3:`，彻底杜绝周四新曲上线后未同步玩家借旧小分母虚高 OP% 与越权保底板。
      - **修复其余 4 项隐蔽数值与边界 Bug**：(1) 曲目 `id = 0`（《天体観測》）此前在 `score-domain.js`（成绩修正）、`server.js`（未解禁排除）、`csv-import.js`（ID CSV 导入）及 `growth79-server.js`（单谱历史）中被 `id < 1` 静音拦截，现全部放通 `id >= 0`；(2) `growth79-server.js`、`server.js`、`fish-records77.js`、`insights-domain.js` 同分去重新增 `lampRank108` 比较（`AJC > AJ > FC`），杜绝同分丢灯导致的 `0.5 / 1.0 OP` 损失，同时补齐水鱼 `alljusticecritical`/`ajc` 识别；(3) 统一 `customBest` 与 `renderRankingList` 按单曲 `ratingUnits` 排序并用 `opFixed` 截断替代 `.toFixed` 四舍五入（覆盖 B50、自定义分表与排行榜展示）；(4) 补齐 `LV 16`（定数 `16.0–17.0`）在自定义分表指令正则、等级下拉与单曲/目标计算器中的边界支持，并修复 `targetCalculate` 旧版 B30 仍按 `×50` 计算的错误。
      - **去除普通称号全部 `◆` 符号 + 全面升级 7 档炫目流光称号配色 + 修复排行榜称号降级与双行换行事故 (`src/domain.js` / `src/server.js` / `src/refactor.js` / `src/features107.js` / `src/features107.css` / `src/share-export.js` / `src/admin73.js`)**：
        - 移除主页 `.net-title-plate`、编辑资料预览 `#trophyPreview108`、排行榜 `.lb-trophy-tag107`、导出分表 PNG（`shareCanvasTrophyPlate108`）与后台名片中的全部 `◆` 装饰符，保留 `v107.15` 干净原生官方版本图片称号（`<img class="trophy-img">`）与长文本平滑滚动（修复左侧首字轻微裁切）。
        - 服务端与前端统一使用 `resolveTrophyColor108` 解析称号色阶：修复此前排行榜将 `Legend of CRYSTAL` / `Legend of AIR` / `Tribute of CRYSTAL` / `Tribute of AMAZON` / `copper` / `ultima` 统统降级为灰白 `normal` 的问题（线上 `#1 Ｒａｙｉｘ`、`#2 ＣＯＣＯＡ．` 现已恢复炫彩 `rainbow`，`#17 ｈｉｙｏｈｉｙｏ`、`#30 ＡＯＩ☆Ｒ７ＫＵ` 恢复钻辉香槟 `platina`），并将 `.lb-trophy-tag107` 改为单行 `inline-flex`，彻底修复此前全榜每行 `◆` 独占首行、文字折到第二行的排版事故。
        - 全面重绘 7 档称号炫目色彩体系（虹·全息流彩极光、白金·钻辉香槟珠光、金·耀阳24K流金、银·苍蓝冰晶镀银、铜·烈焰玫瑰古铜、普通·极光晶贝光泽/MATE暖金珠光、ULTIMA·黑红霓虹鎏金），配微动流光 `@keyframes trophyPrismFlow108`（遵循动效关闭与 `prefers-reduced-motion`）、玻璃镜面高光与柔和外发光，并同步升级导出分表 PNG 称号牌视觉。
    - **2026-11-20 单曲排行榜称号颜色修复 + 版本称号流光特效（Scheme D 传说神域）+ 排行榜 60fps 视口按需动态底板 + 导出文案精简与高密度加宽榜单 (`v107.17` · 版本 `9f7c0572-33e3-4600-b367-5cabbfdb345d`)**：
      - **修复单曲排行榜版本称号丢失颜色的 Bug (`src/server.js` / `src/domain.js` / `src/features107.js`)**：将 [server.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/server.js#L709) 中遗留的旧版单曲榜缓存键 `lb:v2:song:...` 升级至 `lb:v3:song:...`，并在共享的 `resolveTrophyColor108` 与前端 `renderLbRow107` 中优先按 `versionTrophyTier108` 强制归位 `Legend -> rainbow`、`Tribute -> platina`、`Spirit -> silver`；线上 `Forsaken Tale MAS` 榜一 `Ｒａｙｉｘ`（`Legend of CRYSTAL`）已即时恢复炫彩彩虹色。
      - **版本称号专属炫酷流光特效 — 方案 D「传说神域」(`src/domain.js` / `src/refactor.js` / `src/features107.js` / `src/features107.css`)**：在个人主页、编辑资料预览、版本进度已达成卡片及全站三类排行榜同步上线三阶无框透明层特效（严守官方 `<img class="trophy-img">` 轮廓、零厚重黑框）：
        - **`Spirit of ...`**：冷冽冰晶银蓝斜向流光 + 柔和冰蓝光晕；
        - **`Tribute of ...`**：更耀眼显著的香槟白金双道高反差镜面扫光 + 暖白钻辉呼吸光晕 + 3 枚白金四角星芒闪耀；
        - **`Legend of ...`（Scheme D 传说神域）**：贴合原图轮廓的 360° 旋转全息彩虹棱镜能量环（中空透底）+ 全彩极光光晕 + 周期向外扩散彩虹冲击波 + 双频虹光激光斜扫 + 6 枚异步色彩四角星芒爆闪；排行榜胶囊同步配备霓虹光晕、虹彩激光扫光与双星芒点缀。
      - **排行榜四档底板 60fps 视口按需动态特效 (`src/features107.js` / `src/features107.css`)**：在 [features107.js](file:///C:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/features107.js) 新增基于 `IntersectionObserver`（`rootMargin: 80px 0px`）的 `observeLeaderboardFx108()` 与 `body.lowmotion` 监听器，仅对当前视口内可见的约 9–17 行开启 `.lb-fx-visible108`；纯 GPU 合成器属性（`transform: translate3d` + `opacity`，配合 `contain: layout style paint`）驱动银/金/白金/虹底板斜向晶面流光及虹底微星闪烁，无底板保持纯净静止，屏外行零动画开销；点击顶栏「动效 OFF」或系统减弱动态效果时即时归零静默。
      - **导出分表文案精简 (`src/share-export.js` / `src/level-export99.js`)**：彻底移除导出弹窗与导出 PNG 分表中的 `"苍穹晶界 · 棱镜极光"`、`"暖阳电音 · 活力波普"` 及冗长装饰副标（`个人名片工坊` → `导出个人名片`，底板胶囊精简为 `虹底 / 白金底 / 金底 / 银底 / 无底板`，主题卡片仅保留 `X-VERSE-X` / `MATE`）。
      - **排行榜高密度压缩与全宽加宽 (`src/features107.css` / `src/features107.js`)**：剥离 `#leaderboardPage.feature-page` 外层冗余双层嵌套留白与全页高斯模糊，移动端单行卡片宽度扩增至 `370px / 390px`（占比 `94.9%`），桌面端扩增至 `1110px`；移动端取消底部换行指标栏，改用紧凑 4 列单行布局（单曲榜右侧采用两行堆叠 `[AJC] 1,010,000` / `[SSS+] RT 17.85`），行高由约 `138px` 压缩至 **`53px`**，一屏手机可同时完整展示 **`13–14` 名玩家**（且在 `360px` / `390px` / `1440px` 双主题下全榜单零横向溢出）。
    - **2026-11-20 版本称号无框抠图贴合特效改造 + 排行榜 30 倍极速加载与 60fps 零卡顿滚动重构 (`v107.18` · 版本 `f30f560b-3951-49c7-8ebf-7e4a8cb238e2`)**：
      - **彻底去除版本称号矩形外框，改为纯透明抠图轮廓贴合特效 (`src/refactor.js` / `src/features107.css`)**：完全删除 `.ver-fx-ring108`、`.ver-fx-pulse108` 及 `.ver-fx-body108` 的矩形 `box-shadow` 边框，改为直接作用于抠图 `<img>` 的 alpha 轮廓霓虹 `drop-shadow` + 基于 `--ver-mask: url(...)` 透明通道遮罩的斜向扫光（光束仅滑过徽章实体像素、绝不溢出透明背景）+ 羽化无边极光底晕 + 自由漂浮四角星芒（`Tribute` 3 枚白金钻星、`Legend` 8 枚异步彩虹星芒）。
      - **根治排行榜点击等待数秒的问题（冷单曲榜由 `5,806ms` 降至 `190ms`、提速 30 倍；首页预热后点击 `16ms` 秒开）(`src/server.js` / `src/features107.js` / `src/refactor.js`)**：
        - **剔除 76.6 KB 内联 Base64 头像膨胀**：新增带 Cloudflare 边缘缓存与 `public, max-age=604800, immutable` 的独立头像接口 `GET /api/leaderboard/avatar/:sourceId?v=<sig>`，升级快照键至 `lb:v4:`，单次 Top 100 JSON 响应由 **`103 KB` 骤降至 `26 KB`（瘦身 75%）**；
        - **消除同步回填与建表阻塞**：将 `ensureLeaderboardDataBackfill107`（原每次冷单曲榜同步读取 25 个大 `payload` 导致 5.8 秒卡顿）与 D1 快照写入全部移入非阻塞 `ctx.waitUntil`，读取缓存命中时跳过多余 `CREATE TABLE` DDL，单曲冷建由 `5.8s` 压至 `~200ms`；
        - **前端零等待瞬开与防回流**：新增 `sessionStorage` 同日持久化缓存、首页空闲/悬停/触摸静默预加载 `prefetchLeaderboardOp108()`，并将 `updateTrophyMarquee108` 重构为单次 `rAF` 批量写-读-写（将 200 次同步强制回流降为 1 次）。
      - **根治排行榜滑动卡顿，实现原生级 60/120fps 顺滑体验 (`src/features107.css` / `src/features107.js`)**：移除 `.lb-container107` 整页 `backdrop-filter` 实时模糊；为 `.lb-row107` 启用 `content-visibility: auto; contain-intrinsic-size: auto 54px` 跳过屏外 85 行布局绘制；彻底清除榜内胶囊的 `box-shadow` / `background-position` 主线程重绘动画、`mix-blend-mode` 与 `filter: drop-shadow` 离屏缓冲；将长称号跑马灯限定在可视行内，并新增被动滚动监听器 `.lb-scrolling108` 在快速甩动列表期间瞬时暂停扫光动画、停滚 130ms 后无缝恢复。
    - **2026-11-20 桌面端/移动端主页称号按原比例大幅加宽放大 + 线上排行榜全量即时刷新 (`v107.19` · 版本 `3320d913-06bd-4c02-9949-e577ff6a2a2a`)**：
      - **修复版本称号与普通称号偏短偏小的比例问题 (`src/features107.css`)**：解除原先固定 `height: 34px`（仅渲染 `248–279px` 宽、不足原图 `608×74`/`880×100` 一半）的限制，改为宽度驱动配合 `height: auto`（零拉伸、`aspectErr = 0.000`）与 `mask-size: contain` 精确透明通道遮罩：桌面端版本称号放大至 **`560 × 68 px`**（翻倍放大、占名片宽 77%）、普通文字称号放大至 **`460–560 × 48 px`**；手机端（`390px`）版本称号放大至 **`339 × 41 px`**（占名片宽 99% 与下方白卡齐平）、普通文字称号加宽至 `326px × 42px`，编辑资料实时预览同步放大。
      - **清空并即时重建线上全站排行榜快照 (`src/features107.js` / D1 `leaderboard_snapshots108`)**：前端缓存键升级为 `chuni_lb_v5_`，生产库清空旧快照并立即重建 `2026-11-20 03:14` 最新 OP / Rating / 单曲榜数据。
    - **2026-11-20 Legend 版本称号无框八重特效全拉满（移除斜向扫光）(`v107.20` · 版本 `c39b543f-fac6-4385-9f22-ae77a24e2cf8`)**：
      - **Legend 官方抠图称号八重无框特效 (`src/refactor.js` / `src/features107.css`)**：移除原「双频彩虹棱镜斜扫」（`.ver-fx-sweep108`）以保持称号字样与原图纹理清晰通透，同时在个人主页、编辑资料预览及版本进度已达成贴纸中全量拉满其余 8 项纯无框抠图贴合特效——② 极光全彩色相底晕（`verLegendAuraHue108`）、③ 抠图轮廓三色动态霓虹光（`verLegendContour108`）、④ 8 枚异步多色爆闪四角星芒（`verSparkPop108`）、⑤ 10 粒上升彩虹微光星尘（`verLegendDustRise108`）、⑥ 抠图剪影能量冲击波（`verLegendCutoutPulse108`）、⑦ 青粉霓虹立体色散呼吸（`verLegendChromaCyan108` / `verLegendChromaPink108`）、⑧ 双色 3D 前后环绕流光星轨（`verLegendOrbitA108` / `verLegendOrbitB108`）、⑨ 轻盈失重悬浮呼吸（`verLegendFloat108`）；排行榜 `Legend` 胶囊同步移除斜向扫光并保留炫彩底色、外发光与双星芒，`Spirit` / `Tribute` 原有特效保持完整，动效关闭（`body.lowmotion`）与系统减弱动态效果下自动静默隐藏并降级为静态彩虹轮廓光。
    - **2026-11-20 修复排行榜登录/登出「我的排名」状态反转与缓存污染 Bug (`v107.21` · 版本 `3b5044b1-3a3c-4b19-b4f3-60878a152a45`)**：
      - **问题根因**：`v107.18` 为 `/api/leaderboard` 设置了 `Cache-Control: private/public, max-age=300` 且请求 URL 不含用户身份标识；当用户在 5 分钟内退出登录时，浏览器直接命中登录态的 HTTP 缓存并将旧用户的 `myStatus` 写入 `guest` 的 `sessionStorage`；反之，当访客态（或首页预加载 `siteUser` 尚未就绪时）请求触发了 `public, max-age=300` 缓存后，用户再登录时浏览器/CDN 直接返回了缓存的访客态响应（`status: 'guest'`），并将其写入了已登录用户的 `sessionStorage`，导致登录后反而一直提示「登录账号后查看排名」。
      - **修复方案 (`src/server.js` / `src/features107.js`)**：(1) `/api/leaderboard` 响应头改为 `Cache-Control: private, no-store, no-cache, must-revalidate` 与 `Vary: Cookie`（服务端仍由内存 + D1 快照毫秒级响应，杜绝浏览器与 CDN 跨会话串缓存）；(2) 前端请求附带 `_u: lbOwnerKey108()`（绑定 `userId@sourceId`）与 `{cache: 'no-store'}`，新增 `isLbDataCoherent108` 严格校验响应与当前登录态是否匹配，升级 `sessionStorage` 键前缀至 `chuni_lb_v6_` 清理历史污染缓存，并在 `render()` 中监听账号登录/登出/切换源实时重绘排行榜。



