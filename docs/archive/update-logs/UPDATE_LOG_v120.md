# DeepChuni v120 更新日志

发布日期：2026-11-22  
基线版本：`v119`（`391cb756-2cb2-4b48-9046-b78638e79c00`）  
线上版本：`v120`（Cloudflare Version ID `3adb5b8d-1ae1-48d6-82cc-426692ff05f8`）  
三端运行产物 SHA-256：`44c25c199dd763151fd295a8929087a0fffa8d96726e0b1be044adc89d0da2c3`  
前端构建指纹：`appRevision=178b3d95783238df` · `cssRevision=dd273413fe28ea36` · `interfaceRevision=18527b5ebbd0f642`

---

## 一、核心更新摘要

### 1. `PARADISE LOST` 暗色主题可读性、弹窗及重叠水印彻底修复
- **清除双层重叠 `PL` 水印**：修复 `OVER POWER` 控制台与分类 OP 折叠卡上 `.console-inner::after` 与 `.op-main::after` 同时生成两枚巨型 `PL` 水印叠在一起的问题，采用合规顶层伪元素选择器彻底移除冗余水印。
- **修复排行榜无底板行不可见文字**：修正 `.lb-row107.board-none` 的玩家名（`.lb-player-name-row107 b`）、非前三排名号框（`.lb-rank-box107`）、等级标签（`.lb-lv-tag107.player-level-badge`）、我的排名提示与表头刷新胶囊的暗色高对比配色，同时完整保留 `银/金/白金/虹` 金属底板行质感。
- **修复全部 ID 权重弹窗白底与隐形标题**：用 ID 提权规则覆盖 `#toolboxDialog`、`#siteAccountDialog`、`#bindDialog`、`#notificationsDialog100`、`#opLocksDialog`、`#recommendDialog`、`#feedbackDialog`、`#courseModeDialog105`、`#mapExplorerDialog107`、`#b50SandboxDialog105`、`#profileEditor`、`#shareExportDialog` 等 25+ 弹窗的暗色烟熏黑曜石面板与 `#f4fbfa` 亮白标题，同步修正计算器暗色 `<label>` 及段位摘要栏数字对比度。
- **修复导出工坊切换 `PARADISE LOST` 主题回退 `X-VERSE-X` 的 Bug**（`src/share-export.js`）。

### 2. `PARADISE LOST`（`15500`）官方单曲 Rating 公式与 15 虹配色
- **严格落实官方 PARADISE LOST 单曲 Rating 分段公式**（依据 `outputs/PARADISE_LOST_单曲Rating计算公式.txt`）：
  - `1,007,500 ～ 1,010,000`：**`c + 2.00`**（SSS 封顶，不适用 NEW+ 的 `+2.15`）
  - `1,005,000 ～ 1,007,499`：`c + 1.50 + (s - 1005000) / 5000`
  - `1,000,000 ～ 1,004,999`：`c + 1.00 + (s - 1000000) / 10000`
  - `975,000 ～ 999,999`：`c + (s - 975000) / 25000`
  - `925,000 ～ 974,999`：`c - 3.00 + (s - 925000) × 3 / 50000`
  - `900,000 ～ 924,999`：`c - 5.00 + (s - 900000) / 12500`
  - `800,000 ～ 899,999`：`(c - 5.00) / 2 × (1 + (s - 800000) / 100000)`
  - `0 ～ 799,999`：**`0`**
  - 结果按 `max(0, floor(r × 100) ÷ 100)` 向下截断至两位小数（16 项边界算例 100% 校验，如 `13.5 / 1,006,780 → 15.35`、`14.1 / 1,007,499 → 16.09`、`14.1 / 1,007,500 → 16.10`）。
  - 全链路覆盖：主页/列表/B30/计算器/目标反查/B50 沙盒/推分建议/版本定数变化对比及 PNG 分表导出；同时保证 `NEW+`（`>= 20000`）公式、国服排行榜及 OP 计算（`power`）完全不受影响。
- **PARADISE LOST 官方 9 档 Rating 颜色与阈值**：切换至 `15500 PARADISE LOST` 时，`15.00+` 显示经典高饱和街机虹色【虹】（无【虹极】），`14.50` 白金、`14.00` 金、`13.00` 银、`12.00` 铜、`10.00` 紫、`7.00` 红、`4.00` 橙、`0.00` 绿；美术模式为「自动」时也会在切至 `PARADISE LOST` 后自动切换为暗色主题。

### 3. 导出分表（B50 PNG）紧凑高冲击力排版升级
- 收窄外边距（`48 → 28px`）、卡片间距（`16 → 9px`）与分组栏高度，放大核心视觉要素：
  - **乐曲封面**：`112×112` → **`138×138px`**（面积 `+52%`），下方配 `138×24px` 醒目难度+定数胶囊。
  - **分数**：`25px` → **`34px` 900w**（`+36%`）。
  - **官方 SEGA 评级与点灯徽章**：由并排压缩重构为上下紧排，按 **1:1 原始像素分辨率（`132×24px`）**无损绘制（面积 `+92%`），右侧紧凑嵌排 `LV` 与 `1J / 削除 / FCn` 徽章。
  - **对应 Rating**：`23.5px` → **`35px` 900w**（`+49%`），并按实际数字宽度校准 5 色彩虹渐变起止点。
  - 头部名片区同步渲染官方 SEGA 分层段位标识（缎带 + 段位图标）。

### 4. 角色等级计算器新增「突破上限所需企鹅数量」
- 在 `#characterRankCalc112` 经验倍率表格上方新增 `.character-statue-summary120` 企鹅突破消耗卡片（支持「按目标等级」与「按游玩量」双模式）：
  - 精准核算 RANK 15 起每 5 级界限突破所需的 **普通企鹅（ペンギンスタチュウ）**（同时折算小企鹅 `×5` 与企鹅魂 `×100`）与 **虹企鹅（虹限スタチュウ）**（50→55 需 1、100→105 需 1、150→155 需 2；RANK 1→200 合计 `162` 普通企鹅 + `4` 虹企鹅）。

### 5. 个人主页官方 SEGA 段位标识图标 & 版本进度新增「段位进度」
- 引入 SEGA CHUNITHM-NET 全套 12 枚官方原生 `94×46px` 透明分层段位素材（`classemblem_base_01..06.png` 缎带 + `classemblem_medal_01..06.png` 段位），严格按 `94:46` 原比例叠加绘制。
- 支持从落雪同步数据（`player.class_emblem`）、原生 JSON 导入（`userData.classEmblemBase / classEmblemMedal`）、演示档案自动读取，并可在「编辑资料卡」中单独手动微调缎带与段位（自动同步 / 不显示 / `CLASS Ⅰ`～`∞`）并随档案持久化保存。
- 在 **个人主页** 名片等级旁直接展示官方段位+缎带分层图标，点击可直达 **版本进度 → 段位进度**。
- 在 **版本进度（`#versionPage`）** 顶部新增 `版本称号` / `段位进度` 切换栏；`段位进度` 视图提供 6 档官方 SEGA 段位图标总览卡片（`CLASS Ⅰ`～`∞` 稳过/可冲进度与当前段位徽标，支持点击按档位筛选）以及完整可交互段位评估列表。

---

## 二、验收与回归记录
- 数学公式校验：`PARADISE LOST` 16 组边界算例、10 档配色阈值、9 组企鹅数量（含 `1→200 = 162 普通 + 4 虹`）全部精确通过。
- Playwright 双视口（`390×844` / `1440×900`）WCAG 对比度、水印检查、Class Emblem 原比例检查与 B50 PNG 导出目视验收全部通过，零控制台/页面报错，水平溢出 `<= 1px`。
- 全量回归测试：**111/111 组全部通过**（`node scripts/test.mjs`）。
- 三端构建校验：`worker/index.js`、`deploy/cloudflare/_worker.js`、`dist/server/index.js` 三端 SHA-256 完全一致。
- 线上验证：`https://deepchuni.xyz/api/build`、`https://deepchuni.xyz/`、`/theme/class-emblem-base-1..6`、`/theme/class-emblem-medal-6`、`/api/catalog/query?region=jp&constantVersion=15500` 均返回 `HTTP 200`。
