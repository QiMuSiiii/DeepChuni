# DeepChuni v127 全面深度审计修复与发布日志

- **日期**：2026-11-22
- **基线版本**：`v126`（回滚基准 Version ID：`7793e776-eacb-499b-9c73-21527901bd57`）
- **线上正式版本**：`v127`（已于 2026-11-22 21:45 推广至 100% 生产流量）
  - **正式站地址**：`https://deepchuni.xyz`
  - **Workers 主域名**：`https://deepchuni.qimusi.workers.dev`
  - **预览测试地址**：`https://audit-v127-deepchuni.qimusi.workers.dev`
  - **Cloudflare Worker Version ID**：`7c8a5bf0-d93c-4cf5-9c93-6ff1a1ad563f`
  - **三端运行体 SHA-256**：`4408c745c0e5b72c2b87d9205aef972c11cc1e4134c6241300577e9f739f4ab2`
  - **回归验证**：`113/113` 组测试全部通过（含 `tests/audit127.mjs` 与三端发布门禁）+ 桌面 `1440×900` / 移动端 `390×844` 正式站冒烟验证零报错、零溢出。

---

## 一、本次 v127 落地修复清单（对照深度审计报告）

### 1. 核心数值、跨服口径与底板引擎
- **单谱 OP 计算器 AJC (+1.25) 与分灯互锁**：`src/page.html`、`src/app.js`、`src/features.js`、`src/evolution.js`、`src/score-editor.js`、`src/score-server.js`、`src/refactor.js`
  - `#calcCombo` 补全 `AJC (+1.25)`；`1,010,000` 自动锁定 AJC；`<1,010,000` 禁选 AJC；`<1,000,000` 禁选 AJ；`<500,000` 禁选 FC。
  - `power()` 与服务端校对同步引入 `effectiveComboForScore127()`，杜绝 `<1,000,000 + AJ` 误给 `+1.00` 及 `<500,000 + FC` 异常入库。
- **跨服底板门槛分叉 & 排行榜偏好解析**：`src/domain.js`、`src/refactor-domain.js`、`src/refactor.js`、`src/growth79-server.js`、`src/server.js`
  - `computeEarnedPossessionBoard108(rows, opPct, ratingValue, version)` 严格区分国服 XVX (`<25000`：银 S / 金 S+ / 铂 SS / 虹 SSS) 与日/国际服 MATE (`>=25000`：银 S / 金 S / 铂 S+ / 虹 SS)，并预留未来虹上新底板扩展位。
  - `resolveLeaderboardBoard108` 修正为尊重用户主动佩戴的更低档底板偏好，同时严格按 OP%/Rating 封顶防篡改。
- **B30 / N20 分池边界修正**：`src/domain.js`、`src/insights-domain.js`、`src/tools67.js`、`src/features107.js`、`src/growth79-server.js`、`src/page.html`
  - 国服 VERSE (`23000`) N20 修正为仅收 VERSE (`[23000]`)，不再混入 LMNP (`22500`)，同步修订《使用说明》。
  - 新增 `ratingPoolVersion127(r)`：旧曲新增的 ULTIMA (`level_index === 4`) 严格按乐曲本体初出版本 `songVersion` 归属 B30，杜绝污染 N20。
  - Selection 10 显式排除已达 Rating 封顶分数（`1,009,000` / PL `1,007,500`）的谱面；`selectionRows()` 传入当前 `constantVersion`。
- **Level 16、`17.00+` 星级、`1JUSTICE30` 与精度对齐**：`src/app.js`、`src/evolution.js`、`src/features107.js`、`src/random68.js`
  - 兼容 Lv.16（指令正则 `1[0-6]`、定数上限 `17`、随机抽曲 `15.0–16.5`、等级制霸矩阵动态显示 `16`）。
  - 新增 `17.00+` 虹极星级上标（`★1` 17.00–17.24 / `★2` 17.25–17.49 / `★3` 17.50+），保持 `ratingTier().id === 'extreme'` 兼容。
  - `isOneJusticeAJ108` 收紧物量上限至 `0 < N < 20000`（避开 `N >= 20000` 时 1J/2J 碰撞），并在自定义分表面板提示缺少物量元数据而被跳过的 AJ 谱面数。
  - `calcNext001Gap` 浮点容差与 `opFixed` 对齐至 `1e-7`。

### 2. 视觉对比度、移动端 GPU、无障碍与多维筛选
- **透明度滑块 WCAG 下限与浅色金属对比度**：`src/page.html`、`src/features.js`、`src/interface82.css`、`src/design-system114.css`
  - `#panelStrength` 下限锁定至 `0.82`（含旧 localStorage 自动钳制），移除 `interface82.css` 双重 alpha 相乘衰减。
  - 仅在浅色主题（X-VERSE-X / MATE）加深 `.score-sss / .score-ssp / .score-ss`、`.rating-platinum / .rating-gold / .rating-silver / .rating-rainbow` 与香槟金横幅字色至 WCAG AA/AAA，保持暗色 PARADISE LOST 高亮不变。
- **公开 DOM 细节统一**：去除首屏重复“等待数据”与隐藏的 `Verse X Re:Generation` 重名卡片，全部弹窗关闭按钮统一为 `关闭`，补齐数字列 `font-variant-numeric: tabular-nums`，窄屏 `<=430px` 排行榜紧凑徽章为昵称让出更多空间。
- **移动端 Legend GPU 压平、`-webkit-backdrop-filter` 与模糊上限**：`src/performance85.js`、`src/design-system114.css` 及全站 CSS
  - `.ver-trophy-fx108` 纳入 `IntersectionObserver` 离屏暂停；移动端 `<=760px` 压平 Legend 称号至 `<=2` 合成层并限制毛玻璃模糊半径 `<=8px`；补齐全部缺失的 `-webkit-backdrop-filter`。
- **称号跑马灯 WCAG 2.2.2 合规**：`src/refactor.js`、`src/design-system114.css`
  - 为滚动称号板新增显式键盘/触控可访问暂停/继续按钮（`❚❚ / ▶`）、`:focus / :hover` 自动暂停及 `contain: layout paint`。
- **微信 / QQ 长按存图兜底与移动端 `svh` 弹窗**：`src/share-export.js`、`src/profile-card-maker.js`、`src/design-system114.css`
  - 检测微信/QQ 内置浏览器时切换 DataURL 预览并弹出无滚动全屏长按保存浮层（常规桌面/Chrome 保持 `<a download>` 不变）。
  - 弹窗统一 `max-height: min(92vh, 92svh)` 与 `overscroll-behavior: contain`。
- **乐曲成绩多维筛选补全**：`src/page.html`、`src/app.js`、`src/random68.js`、`src/features.js`
  - 新增 `仅 FC（不含 AJ）`、`仅 AJ（不含 AJC）`、`未 AJ` 及独立 `仅看 FULL CHAIN` 复选框（含条件标签与重置联动）。

### 3. 工程构建、迁移去重与流式内存护栏
- **重复迁移 `0009` 清理与全量 LF 规范化**：`deploy/cloudflare/migrations/`、`drizzle/`、`deploy/standalone/drizzle/`
  - 去重 `0009_v107.sql` 重复 DDL 并重编为唯一递增序列 `0001..0013`；全部 `.sql` 统一 LF 换行。
- **`.env.example` 同步与自托管对齐**：同步根目录与 `deploy/standalone/.env.example`、`deploy/standalone/server.mjs`、`deploy/standalone/compose.yaml`、`package.json`（补齐 `PASSWORD_PEPPER`、`CHUNISUPPORT_TOKEN`、`ADMIN_USER_ID`、`ADMIN_USERNAME`、`SOCIAL_IMAGE_STORAGE_LIMIT_BYTES`）。
- **构建产物与发布门禁加固**：`scripts/prepare-cloudflare.mjs` 自动清理 `public/_bundled/` 孤儿文件；`scripts/verify-release.mjs` 增设迁移唯一递增/LF/Drizzle `_journal.json` 单调性、1,984 张曲绘三端一致性和 `.env.example` 契约三重门禁。
- **流式有界请求体读取**：`src/server.js` 新增 `readBoundedText127()`，基于 `ReadableStream` 逐块限流，拦截无 `Content-Length` 超大请求直返 `413`，防范 128 MB Isolate `Error 1102`。

### 4. 防刷榜、D1 写入降载、密码学与 PIPL 合规
- **物理空洞分拦截 & 单曲榜 Trust Tier 隔离**：`src/score-server.js`、`src/fish-records77.js`、`src/server.js`、`src/growth79-server.js`、`src/features107.js`
  - 拦截 `1010000 - floor((10000+N-1)/N) < score < 1010000` 数学不可达空洞分及非法 FC/AJ 标记。
  - 单曲榜与 OP/Rating 榜统一 Trust Tier（仅放行落雪/水鱼非残缺数据源，阻断本地 CSV/JSON 导入进榜），补齐 `userId ASC` 确定性平局排序、快照精确 UTC+8 时间戳与已验证来源角标（不暴露原始 `provider`/`userId`）。
  - 登出时通过 `idbCache105.clearAllSources()` 清理本地 `source:*` IndexedDB 缓存；`lbOwnerKey108()` 纳入 `syncedAt`；`GET /api/sources/:id` 补全 `Vary: Cookie`。
- **D1 写放大压降（80%–99% 写入节省）**：`src/growth79-server.js`、`src/server.js`
  - `syncSourceLeaderboardCharts107` 与 `updateSample` 改用增量差分比对 + `WHERE true ON CONFLICT DO UPDATE`，无变动重同步实现 **0 行谱面写入**与 **0 次缓存触发器触发**。
  - `recordVisit97` 写节流由 `1s` 提升至 `55s`、`visit_count` 统计窗口调整为 `30min`；`rateAuth` 新增 IP 无关按账号防爆破限流并定期清理过期 `auth_attempts`。
- **密码学与安全加固**：`src/server.js`、`src/admin73.html`、`deploy/*/admin-console.mjs`、`src/social100-server.js`、`README.md`、`docs/PROJECT_INTRODUCTION.md`
  - 保持 PBKDF2 严格 `100,000` 次迭代（兼容 CF Workers 硬上限），新增可选 `PASSWORD_PEPPER` HMAC-SHA256 (`p2$` 前缀) 与旧哈希无感升级。
  - 移除 `/admin` 登录页预填管理员账号，清理公开文档中硬编码管理员标识，`/api/admin/feedbacks` 改用恒定时间 `equal()`，后台写操作补齐 `Sec-Fetch-Site` 校验。
  - R2 图片响应新增 `Content-Security-Policy: default-src 'none'; sandbox`，JPEG 上传服务端自动剥离 APP1(EXIF/GPS)/APP2–15/COM 元数据。
- **PIPL 自助注销**：新增 `DELETE /api/account` 接口与账号中心“注销账号与擦除云端数据”折叠区，验证密码与用户名后级联彻底清除账号、会话、凭据、样本、待打清单及 R2 图片。

---

## 二、审计报告中已在 v126 验证具备的机制（回归保持正常）
- 单曲 Rating `<900,000` 完整分段与单曲 2 位向下截断（`ratingUnits`）、OP `S..SSS` 未截断插值 × 5 与 `.005` 量化、OP% 全局向下截断。
- 目标分数容错精确 `1 : 51 : 101` 整数推演、补 OP 影子遮蔽扣除与推 Rating B30/N20 双地板净收益。
- 纯 Canvas 2D 离屏海报引擎与 iOS `<=15.5M px` 面积限幅、客户端 50 MB CSV/JSON Web Worker 解析。
- 公开榜 `Cache-Control: private, no-store` + `Vary: Cookie`、PBKDF2 100,000 次迭代、R2 Magic Bytes/禁 SVG/2 MB/UUID Key/原子点赞。

---

## 三、预览第二轮反馈迭代（v127-audit-r3）
- **单谱 OP 计算器简化**：移除 `#calcCombo` 中的 `AJC (+1.25)` 下拉项与前端分灯互锁限制，恢复 `无 FC / FC / AJ` 自由选择（输入 `1,010,000` 分仍自动计入 `+1.25` 理论 OP；后端防刷榜校验保持完整）。
- **同分强弱雷达仅统计已游玩谱面**：`classifyLocalGapChart`（`src/merge-domain.js`）与 `computeChunirecGapRadar105`（`src/features105.js`）均严格跳过未游玩谱面，彻底移除「同段常打 · 未游玩」等未打卡片。
- **工具箱「推 Rating」与「补 OP」交互与视觉重构**：`src/insights-domain.js`、`src/tools67.js`、`src/design-system114.css`
  - 「推 Rating」严格只计入理论上可进入或提升当前 B50（B30 / N20）的谱面（`constant + capBonus > floor` 且 `singleGain >= 0.01`），按单谱面粒度保留同曲多难度候选，不再混入已封顶或定数不足的无效谱面。
  - 新增顶部 KPI 概览条（B30 / N20 末位线、理论可推谱面数；补 OP 显示当前玩家 OP、定数区间、可补谱面数）与一键直达的 **分池（B30/N20）+ 难度 + 等级** 快捷筛选胶囊，卡片全面升级为曲绘 + 官方难度色标 + 进度条 + 净收益徽章，完整适配 `X-VERSE-X` / `MATE` / `PARADISE LOST` 三主题与桌面/移动端。
- **PARADISE LOST 移动端导航与单曲榜文字可见性修复**：`src/design-system114.css`、`src/refactor.js`
  - 修复移动端横向滚动 `nav.tabs` 因 `contain: layout style` 与 `backdrop-filter` 叠加导致的 Chromium Android 合成层空白渲染问题，并在切页时自动将当前激活标签滚入可视区域。
  - 修复 `PARADISE LOST` 暗色主题下单曲排行榜选中曲名（`.lb-selected-song-info107 h4`）、曲师信息、搜索下拉与难度按钮的暗紫低对比度问题，统一提升为高对比浅色字色。
- **站外统计「混合统计」真实叠加合并**：`src/community.js`
  - 新增 `computeExternalRowMetrics127`：全分段「混合统计」时将 ChuniSupport 与 chunirec 的**总玩家数**、**各评级累计达成玩家数（MAX / SSS+ / SSS / SS+ / SS / S）**与 **AJ 以上人数**全部真实叠加（ChuniSupport 分桶先自上而下累计再与 chunirec 累计值相加，避免 `S+` 单源缺失导致比例失真）；**平均分严格仅采用 ChuniSupport 数值**（无 ChuniSupport 均分时显示 `—`，不回落至 chunirec）。

---

## 四、待用户验收后的正式上线步骤
待您在 `https://audit-v127-deepchuni.qimusi.workers.dev` 完成观察测试并确认无误后，可执行以下命令将版本 `7c8a5bf0-d93c-4cf5-9c93-6ff1a1ad563f` 推广至正式站 `deepchuni.xyz`（如需回滚，`v126` 版本 ID 为 `7793e776-eacb-499b-9c73-21527901bd57`）：
```powershell
Set-Location "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare"
npx.cmd wrangler versions deploy 31cf266f-eca0-4bb8-8a34-57a7721354da@100%
```
（可选）在 Cloudflare Secrets 配置 `PASSWORD_PEPPER` 后，用户下次登录会自动无缝升级为 `p2$` 加胡椒 HMAC 哈希。
