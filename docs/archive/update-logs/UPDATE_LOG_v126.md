# DeepChuni v126 更新日志

- **发布日期**：2026-11-22
- **基线版本**：`v125`（回滚版本 ID：`81b73d31-94ea-4c5b-ba7d-ee086b13aa11`）
- **正式站地址**：`https://deepchuni.xyz` / `https://deepchuni.qimusi.workers.dev`（`deepchuni.example.workers.dev` 已停用）
- **Cloudflare Worker Version ID**：`7793e776-eacb-499b-9c73-21527901bd57`
- **三端统一运行产物 SHA-256**：`5fc8477112d865b5be48946f655ed43ec5edd60f99f84360891c608afd9ccc7d`
- **静态资源与接口指纹**：`appRevision: 5dc9e120637c2d3e` · `cssRevision: 3ea24533edf502d7` · `interfaceRevision: fc7b3c28b734c770`
- **D1 数据库变更**：无迁移（零停机、用户与历史数据零改动）

---

## 一、制作名片：全面替换 SEGA 官方 Profile Maker 贴图 + 全角色透明去白底

1. **77 枚 SEGA 官方原图完整接入**：从 `https://chunithm.sega.jp/profile-maker/card/`（`parts.json`）拉取全部 **77 枚官方贴图素材**，转为无损感透明 WebP（`src/assets/profile-maker/pm-*.webp`）并注册进 `src/theme-assets.json` 自动分包托管于静态 CDN：
   - **14 枚官方音符贴纸（Notes）**：TAP / EX TAP / EX TAP 闪光 / HOLD / SLIDE / SLIDE 宽 / FLICK / AIR / AIR ↓ / AIR-HOLD 直 / AIR-HOLD 斜 / AIR-ACTION / AIR 连打 / DAMAGE —— **彻底移除全部自绘音符，不在音符上叠加任何 `TAP` / `HOLD` 等文字**。
   - **31 枚官方对战段位（Battle Rank）**：`D1–SS3`、`燦1–3`、`煌1–3`、`想1–3`、`魂 NEW / SUN / LUMINOUS / VERSE`。
   - **12 枚高清官方段位（Class Emblem）**：`Ⅰ–∞` 分层缎带与徽章原图。
   - **20 枚官方对话气泡（Balloon）**：圆角、椭圆、星芒、锯齿、云朵等全套官方气泡。
2. **配件面板升级为透明棋盘缩略图网格**（`src/profile-card-maker.js`、`src/profile-card-maker.css`）：4 列直观预览官方贴纸缩略图，单击选中、双击直接添加到画布，且切换「完整立绘 / 半身头像」可即时刷新当前选中角色图层。
3. **全角色彻底透明无白底**：
   - 清理默认企鹅立绘 `src/assets/avatar-blue-whale-reference.webp` 外部白底（保留企鹅腹部/裙摆内部白色，边缘 1px 柔化抗锯齿）。
   - 移除名片左上角玩家头像的实白底框，并对名片头像与所有添加的角色图层统一启用边缘种子泛洪透明化（`cardTransparentCharacterCanvas`，已透明素材原样零损保留）及纯透明半身裁切（`portrait` 模式零白底框）。

---

## 二、乐曲成绩：新增「导出定数表」+ 全面美化「导出分数列表」

1. **新增「导出定数表」功能**（`#exportConstantTable126`、`src/level-export99.js`、`src/share-export.js`、`src/interface87.js`）：
   - 支持在「乐曲成绩」工具栏一键打开，按 **任意曲库（国服 / 日服 / 日服+删除曲）× 任意定数版本（MATE 至 PARADISE LOST 共 11 个版本）× 乐曲等级（高到低排列）** 导出 `1920px` 高清定数表 PNG（无个人成绩也可直接使用）。
   - 采用经典日服定数表左栏定数柱 + 右侧 9 列大曲绘矩阵布局，内置清晰双行曲名、`ULT / EXP / ADV / BAS` 及删除曲角标，并支持可选勾选「叠加个人成绩与点灯」与三主题海报皮肤切换。
2. **「导出分数列表」视觉与排版全面美化**（`levelExportRender99`）：
   - 升级为 8 列高冲击力卡片网格（顶部难度色条、曲绘底部半透明深色玻璃曲名条、左上渐变评级角标、右下官方 `FC` / `AJ` / `AJC` 徽章、22.5px 醒目成绩数字）。
   - 重绘顶部玩家信息卡（透明头像、官方版本 Logo、SEGA 分层段位徽章与 5 项进度 KPI 磁贴）及定数分组进度标头。

---

## 三、统计数据板块系统性重构 & 真实 B50 外部同分段对比雷达

1. **视觉风格与操作逻辑重构**（`src/design-system114.css` 第 17 节）：
   - 彻底取消 `#communityPage` 巨大纯白底板与多层白框嵌套，升级为通透磨砂玻璃遥测界面，完整适配 `X-VERSE-X`（棱镜冰晶玻璃）、`MATE`（暖金琥珀玻璃）与 `PARADISE LOST`（深色烟熏黑曜石霓虹玻璃）三大主题。
   - 桌面端外部数据表格支持不透明主题着色粘性表头与首列、6 列纵向堆叠评级分布（零数字裁切）；移动端采用悬浮玻璃卡片 + 左侧难度色条 + 带微进度条的彩色累计评级磁贴（`MAX` / `SSS+` / `SSS` / `SS+` / `SS` / `S+`）。
2. **外部数据扩充与科学混合统计**（`src/chunisupport-snapshot.json`、`src/community.js`）：
   - 通过 ChuniSupport 公开接口将离线快照从 **304 张扩充至 512 张热门谱面**（补齐 `Oshama Scramble!`、`エンドマークに希望と涙を添えて`、`folern`、`FREEDOM DiVE`、`怒槌` 等高频谱面，同时完整保留原有 304 张数据）。
   - 修复旧版混合统计将 ChuniSupport 实时人数与 chunirec 十年累计人数混排、导致首页全是 `平均分 —` 及非当前曲库重复行的问题；现按多曲库统一主键合并，优先呈现拥有 **ChuniSupport 真实平均分**（悬停可看中位数）的活跃谱面，首页 50/50 均清晰高亮展示 ChuniSupport 平均分。
3. **同分强弱雷达升级为「外部数据同分段对比」**（`src/features105.js`）：
   - 将原 `chunirec 同分段对比` 升级更名为 **「外部数据同分段对比」**，并行拉取并合并 **`ChuniSupport` 分段统计 + `chunirec` 同分段 BEST 与全服数据**（卡片显示 `CS + CR` / `ChuniSupport` / `chunirec` 来源标签、同段均分、与均分差、同段样本/热度及同段 SSS 率，严格零重复零重叠）。
   - 切换「外部数据同分段对比」时，严格按照玩家的 **真实官方 B50 Rating（`Old 30 + New 20`，而非全曲拟合 B50）** 匹配对应 0.1 分段，并在顶部遥测条明确标注真实 B50 与匹配分段。

---

## 四、验收与线上校验

- **三端构建一致**：`verify-release.mjs` 与 `validate-artifact.mjs` 通过，三端 SHA-256 `5fc8477112d865b5be48946f655ed43ec5edd60f99f84360891c608afd9ccc7d`。
- **全量自动化回归**：**112/112 组测试全部通过**（含 `v85_performance`、`community86`、`community108`、`v106_samples`、`level-export99`、`export103`、`profile-card124`）。
- **目视与生产环境实测**：
  - Playwright 逐张检查了官方 SEGA 贴纸名片成图（全透明角色 + 无文字音符）、`X-VERSE-X LV 14+` 与 `PARADISE LOST LV 13+` 定数表成图、美化版 `LV 14+` 分数列表、三主题 390px / 1440px 统计数据及真实 B50 合并外部雷达。
  - 正式站 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均验证 `/api/build` 返回 `v126`、`/theme/pm-note-01` 返回 `200 image/webp`、`/api/community/chunisupport?band=all` 返回 `512` 张谱面，且 390px 移动端零报错零溢出。
