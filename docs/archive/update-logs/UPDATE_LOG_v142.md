# v142 · OP 控制台旗舰立体视觉、六大历代主题与历史定数、WORLD'S END 全栈支持、全站桌面排版与暗紫/白块清零及 Cloudflare 成本优化

2026-11-25。接续 `v141`，完成 8 项系统性功能与视觉/架构升级：(1) 重塑 OP 控制台与分类 OP 旗舰立体视觉层次并收敛评级分布为 6 格守恒栅格；(2) 新增 6 大 CHUNITHM 官方历代主题（全站共 9 主题）并配套 30 件标准 WebP 与 6 份独立 CSS；(3) 新增 `STAR PLUS (12500)`、`AMAZON PLUS (13500)`、`CRYSTAL PLUS (14500)` 历史定数与 `auto` 自动主题联动；(4) 实现 `WORLD'S END`（WE）四源读取、独立筛选、纯 WE 视图隔离与段位课题曲精准匹配；(5) 移除许愿箱序号、修复作者栏折行与弹窗吸顶并彻底清零 `PARADISE LOST` 全站 20+ 处漏网暗紫字与白块；(6) 统一电脑端全站工具栏/收藏品坐标、修复故事典藏左栏截断与塌陷并升级 3 列立体玻璃工具箱；(7) 将单曲排行榜刷新时间调整为每日 `00:00`（UTC+8）；(8) 完成 Cloudflare 2026-12-01 计费深度调研与 P0+P1 全套成本优化并执行生产 D1 迁移 `0015_cf_cost_opt142.sql`。三端运行时字节级一致（SHA-256 `b46a3d77f847f005876681e8f21e98b9e4d04dd27a27c34035f1164181a74c91`，`43,087,142` 字节，293 静态资产），全量回归 **`128 / 128`** 组全绿通过，已发布 Cloudflare 生产 Worker Version `be102377-ee2d-43ce-b934-045f4f1b6742`（回滚基线 `fcf905c9-9867-46a6-9f4c-576568a08a78`）。

## 1. OP 控制台与分类 OP 旗舰立体视觉重塑
- **变更前**：`v141` 进度条与铭牌趋于扁平化，主/副进度条体量接近、视觉重心分散；桌面端分类 OP 卡片在双栏下信息偏挤；评级分布保留独立的 `S+` 格并将「未达 S / 未游玩」外溢至额外行，移动端评级分布需多行排布。
- **变更后**：
  - **2.4× 明确主次进度轨**：主进度条翻倍加厚（总览 `28px` / `24px`、分类卡 `22px` / `19px`，对比副条 `11px` / `10px`），配 3D 圆柱水晶高光与能量辉光；保留既有 `prism-wash-gpu85` 与 `body.lowmotion` 静瓷契约。
  - **双框斜切铸造立体成就铭牌**：恢复双框斜切铸造金属质感（桌面 `50px` / 移动 `44px`），全视口完整保留副标题不裁切。
  - **内嵌玻璃副舱与桌面单列宽幅分类卡**：将次级统计区收束进内嵌玻璃副舱，桌面端分类 OP 卡片恢复单列宽幅排布以完整展开进度光轨与统计磁贴。
  - **6 格评级分布守恒栅格**：移除评级分布中的 `S+` 项并将其计入 `S` 保持谱面总数严格守恒，同时将「未达 S / 未游玩」（`.rail-empty`）并入第 6 格——移动端严整 `3 列 × 2 行` 只占两行，桌面端 `6 列 × 1 行` 一行全览。

## 2. 新增 6 大 CHUNITHM 官方历代主题（全站 9 主题）
- **变更前**：站点仅提供 `X-VERSE-X`、`MATE`、`PARADISE LOST` 三套视觉主题。
- **变更后**：
  - 依照官方视觉指南从 Wayback Machine 追溯抓取各代 SEGA 官网原版素材，分类归档至 `releases/CHUNITHM_LUMINOUS_Assets/`、`releases/CHUNITHM_SUN_Assets/`、`releases/CHUNITHM_NEW_Assets/`、`releases/CHUNITHM_CRYSTAL_Assets/`、`releases/CHUNITHM_AMAZON_Assets/`、`releases/CHUNITHM_STAR_Assets/`。
  - 合成 **`LUMINOUS`**、**`SUN`**、**`NEW`**、**`CRYSTAL`**、**`AMAZON`**、**`STAR`**（好莱坞红丝绒红毯剧场暗夜系）共 **30 件标准化 WebP** 美术资源与 **6 份独立主题样式表**（`src/theme-luminous142.css`、`src/theme-sun142.css`、`src/theme-new142.css`、`src/theme-crystal142.css`、`src/theme-amazon142.css`、`src/theme-star142.css`）。
  - 全站 9 主题精确排序为 **`xvx` → `mate` → `luminous` → `sun` → `new` → `paradiselost` → `crystal` → `amazon` → `star`**（`xvx-mate-lmn-sun-new-pl-crys-amz-star`），全面接入工具栏/外观主题切换器、账号偏好云端漫游、PNG 导出 `3×3` 九宫格画布、名片制作器与 `/qq-bot` 绑定页。

## 3. 新增三版早期历史定数与 `auto` 自动主题联动
- **变更前**：历史定数版本最远仅覆盖至 `PARADISE LOST (15500)`，切换历史定数版本时需手动更换视觉主题。
- **变更后**：
  - 新增 **`STAR PLUS (12500)`**（520 曲 / 2,080 谱面，1,529 条已知定数 / 551 条未知）、**`AMAZON PLUS (13500)`**（662 曲 / 2,648 谱面，1,952 条已知定数 / 696 条未知）、**`CRYSTAL PLUS (14500)`**（803 曲 / 3,212 谱面，3,209 条已知定数 / 3 条未知），合计新增 **6,690 条核证定数**与 **1,250 条显式未知标记**。
  - 数据源自 Wayback SEGA 官方 `common.json`、`MAX-eipi`、`@RKS49019722` 与 CHUNITHM Wiki 交叉核证（100% 曲目 ID 匹配、0 条失配、`.7` 进位口径一致，未知定数严格标为 `null` 不得借用邻版冒充，审计记录见 `docs/validation/v142/legacy-archive-audit.json` 与 `docs/constant-archives/legacy-matches142.json`）。
  - 在主题设置为 `auto` 模式下，切换任意定数版本将自动联动切换至对应世代的官方视觉主题。

## 4. `WORLD'S END`（WE）全栈支持与严格数值隔离
- **变更前**：落雪 / 水鱼 / CSV / JSON 成绩导入会丢弃或忽略 `WORLD'S END`（`difficulty: 5`）记录，筛选器不支持浏览 WE 谱面，段位进度中含 WE 课题曲时无法匹配真实成绩。
- **变更后**：
  - **四源全量读取**：打通落雪（LXNS）、水鱼（Diving-Fish）、CSV 与 CHUNITHM 原生 JSON 四大来源的 WE 成绩及汉字标签 / 星级（如 `狂★5`、`招☆2`、`光☆4`）读取与入库，屏蔽掩码或非法伪造 ID（如 `< 8000` 的非目录 WE 项）。
  - **独立筛选与严格计算隔离**：筛选器新增 **`WORLD'S END`** 难度芯片（默认不勾选），WE 谱面严格不计入个人总 OP、分类 OP、Rating、B50 与版本称号达成判定。
  - **纯 WE 视图隐藏 OP 主轨**：在仅勾选 WE 的筛选结果及纯 WE 分类卡中不展示 OP 主进度条，避免无 OP 上限的谱面出现误导进度显示。
  - **段位进度 WE 课题曲匹配**：打通段位进度对 WE 课题曲（`difficulty: 5`）按曲目 ID 或「曲名 + 汉字」的精准匹配，准确展示真实分数、评级与弱项提示。

## 5. 许愿箱去序号、排版修复与 `PARADISE LOST` 全站暗紫/白块清零
- **变更前**：许愿箱条目带有 `#4/#2/#1` 序号，`.social-post-head100 > div` 挤压作者信息栏至约 50% 宽度导致匿名用户与时间戳异常折行，且弹窗页头吸顶存在遮挡；`PARADISE LOST` 暗色主题在许愿箱正文（`#3d304e`）、评论计数浅紫块、展开评论区白块及外部统计表、头像库、详情页、抽曲筛选、未读铃铛等 20+ 处仍存在漏网暗紫文字或残留浅白块。
- **变更后**：
  - 移除许愿箱卡片 `#4/#2/#1` 序号，修复 `.social-post-head100 > div` 布局挤压，消除匿名时间戳折行与弹窗吸顶异常。
  - 逐项清零 `PARADISE LOST` 全站 20+ 处暗紫字与浅白块（涵盖许愿箱正文/评论计数/展开评论区、外部统计表、头像库、谱面详情页、随机抽曲筛选、未读通知铃铛等），全站深色表面统一为高对比曜石玻璃与亮色字墨。

## 6. 电脑端全站布局统一、故事典藏左栏修复与工具箱 3 列立体升级
- **变更前**：`#storyArchiveDialog139` 左栏角色列表在桌面端发生横向溢出并被右栏截半，且特定视口下出现纵向塌陷；`#versionPage` 四个收藏品子页签按钮切换时存在位移抖动；多页工具栏（排行榜、分类 OP、乐曲成绩、统计数据、计算器、我的角色）排版不统一且排序 `↓ 降序` 按钮被甩至行尾；`#toolboxDialog` 桌面端为普通 2 列平铺列表。
- **变更后**：
  - 根治 `#storyArchiveDialog139` 左栏溢出截半与纵向塌陷，确保角色名册、筛选与右栏阅读舞台严整分栏、零遮挡。
  - 锁定 `#versionPage` 4 个收藏品切换按钮坐标，跨子页切换零位移。
  - 拉回被甩飞的 `↓ 降序` 排序按钮，统一排行榜、分类 OP、乐曲成绩、统计数据、计算器与我的角色 6 大板块的工具栏高度与对齐规范。
  - 将 `#toolboxDialog` 桌面端升格为 **3 列立体玻璃工具卡 + 内嵌快捷 Dock**，强化高频工具直达效率与视觉层次。

## 7. 单曲排行榜刷新时间改为每日 `00:00`（UTC+8）
- **变更前**：单曲排行榜每日北京时间 `04:00` 刷新（`SONG_LEADERBOARD_REFRESH_HOUR=4`）。
- **变更后**：将 `src/server.js` 中的 `SONG_LEADERBOARD_REFRESH_HOUR` 调整为 `0`（每日北京时间 `00:00` 刷新），前后端提示文案、日切边界计算与定时任务回归用例全部同步更新。

## 8. Cloudflare 2026-12-01 计费深度调研与 P0+P1 全套成本优化
- **变更前**：Cloudflare 账号面临 2026-12-01 Observability 切换为按未压缩容量（GB）计费的新规；`wrangler.jsonc` 开启 100% 全量 `invocation_logs` 且设置 `run_worker_first: true` 导致全部静态曲绘/分片穿透 Worker 计费；公告轮询固定 7 秒且服务端/边缘缓存 TTL 仅 4 秒引发 100% 穿透（24h 产生 12,009 次 D1 查询）；访问心跳每 60 秒写库；D1 存在冗余前缀索引 `idx_lb_charts107`、`sample_charts WHERE score < 950000` 全表扫描（占 24h 读行 47.1%）、零变更同步仍触发 `read_cache99` 清空以及 `source_snapshots` 长期囤积 60 份明文 `records` JSON（库体已达 `475.10 MB`）。
- **变更后**：
  - 产出完整审计与优化报告：`docs/CLOUDFLARE_COST_AUDIT_2026.md` 与 `docs/CLOUDFLARE_OPTIMIZATION_REPORT_v142.md`。
  - **Observability 止血与静态直出（`deploy/cloudflare/wrangler.jsonc`、`deploy/cloudflare/public/_headers`）**：关闭全量 `invocation_logs`（`head_sampling_rate: 0.1`、`traces.enabled: false`、`limits.cpu_ms: 10000`）；释放 `/_jackets/*`、`/_bundled/*`、`/favicon.ico` 走免费无限 Cloudflare Static Assets 直出并附带长缓存安全头。
  - **轮询与心跳退避（`src/social100.js`、`src/social100-server.js`、`src/visits97.js`）**：公告轮询稳态退避至 `45s`（服务端/边缘缓存升至 `30s` + 管理端发/改/删公告主动失效零延迟），背景通知轮询放宽至 `180s` 且仅登录态执行；访问心跳首跳确认后放宽至 `5 分钟`稳态。
  - **D1 索引、缓存与快照治理（3 树同步迁移 `deploy/cloudflare/migrations/0015_cf_cost_opt142.sql`、`drizzle/0017_cf_cost_opt142.sql`、`deploy/standalone/drizzle/0017_cf_cost_opt142.sql`）**：删除 100% 冗余前缀索引 `idx_lb_charts107`、新增部分覆盖索引 `idx_sample_charts_low_score142`、精准化 `source_rating_cache99` 触发器、零变动同步跳过 `samples` 与 `sample_charts` 重写、压缩历史 `source_snapshots.records` 并控制单源保留上限；线上生产 D1 执行迁移后体积当场由 **`475.10 MB` 降至 `449.90 MB`**（Time Travel bookmark `000005c9-00000035-0000512e-ae501ac40c992df80985d68e630b9397`）。

## 9. 构建、全量测试、D1 迁移、部署状态与已知限制
- **三端构建字节级一致**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs` 完全一致，SHA-256 `b46a3d77f847f005876681e8f21e98b9e4d04dd27a27c34035f1164181a74c91`（`43,087,142` 字节，293 静态资产；`appRevision: "9a6d1303de83d9ee"`、`cssRevision: "ba8692aa7a8cfff5"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "1c5fe3c410ca4366"`，见 `docs/validation/v142/build-verification.json`）。
- **全量回归测试**：全部 **`128 / 128`** 组自动化与浏览器回归测试一次性全绿通过（新增 `tests/v142-worlds-end.mjs` 与 `tests/v142-grand-visual-hierarchy-browser.mjs`，覆盖四源 WE 解析与严格 OP/Rating/B50 隔离、段位 WE 课题曲匹配、9 主题渲染与 `PARADISE LOST` 暗紫/白块清零、主/副进度条 2.4× 层次、6 格评级栅格、立体铭牌、故事典藏左栏与 3 列工具箱布局，见 `docs/validation/v142/test-results.json`）。
- **D1 生产迁移与部署状态**：已在生产库 `deepchuni-v71` 完成 `0015_cf_cost_opt142.sql` 迁移（体积 `475.10 MB → 449.90 MB`，bookmark `000005c9-00000035-0000512e-ae501ac40c992df80985d68e630b9397`），并使用 `--keep-vars` 正式发布至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Cloudflare Worker Version ID `be102377-ee2d-43ce-b934-045f4f1b6742`，回滚基线 `fcf905c9-9867-46a6-9f4c-576568a08a78`）。
- **已知限制**：
  - `STAR PLUS (12500)`、`AMAZON PLUS (13500)`、`CRYSTAL PLUS (14500)` 中共 1,250 条历史早期谱面定数在公开存档中尚未查证精确值，均严格保持为 `null`（未知），不借用其他版本定数冒充。
  - `WORLD'S END` 谱面因游戏本体机制不具备定数与 OP/Rating 贡献，继续严格排除在个人 OP、分类 OP、Rating、B50 与版本称号统计之外。
  - 其余第三方 OAuth、外部数据源可用性与历史定数说明维持不变。
