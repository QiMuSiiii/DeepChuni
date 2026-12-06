# DeepChuni v204 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v203 → **v204**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `914c0919-fd51-4712-bad7-5a7aafefdd0c`（回滚基线 v203 `008a358e-51ce-4173-b767-ee79d7887621`）
- **三端一致 SHA-256**：`8f4e04d601b6c6970db2bb6346a70e1835954512365a0c292b0a3e1bffe070ac`
- **数据库迁移**：无 D1 迁移

## 变更内容（全部 8 项）

1. **X-VERSE-X「苍穹棱镜晶银」豪华街机主题重做**（`src/theme-xvx203.css`、`src/share-export.js`、`src/theme-assets.json`）：
   - 回归官方 `X-VERSE-X` 天空蓝白水晶地平线主背景（`art-xvx-pc` / `art-xvx-mobile`），去除偏粉底色与廉价感紫青渐变按钮，替换为**深蓝宝石珐琅金属主按钮**、**双层晶边半透明玻璃卡片**与晶白星环光束；
   - 严格保持与全站其余 10 套官方主题一致的半透明卡片层级，并**完整加回倾斜蚀刻 `X` 水印标识**（覆盖个人 OP 控制台与分类 OP 卡片），主题名称与 Logo 保持 `X-VERSE-X` 不变。
2. **修复 `ORIGIN`、`PARADISE LOST`、`STAR` 暗色主题两处显示问题**（`src/arcade-hud151.css`、`src/theme-origin164.css`、`src/theme-star142.css`、`src/design-system114.css`）：
   - 修复小游戏页「每日挑战」卡片及 3 张挑战子卡在暗色主题下回退为浅白底配白字不可读的问题，全面适配为各暗色主题对应的高对比暗色玻璃卡片；
   - 提升 `ORIGIN` / `STAR` / `PARADISE LOST` 顶栏 `DeepChuni` 标题与版本徽章选择器优先级并加固移动端顶栏不透底，彻底解决 `ORIGIN` 手机端 `DeepChuni` 与 `ORIGIN` 徽章融入背景的问题。
3. **修复「待打清单 To-Do」弹窗暗色空状态白底白字**（`src/design-system114.css`、`src/theme-origin164.css`、`src/theme-star142.css`）：
   - 为 `PARADISE LOST`、`ORIGIN`、`STAR` 补齐全局及弹窗 `.empty` 暗色表面、虚线主题描边与高对比浅字，根治空清单提示纯白底不可读。
4. **精简「导出分表（B50）」弹窗设置项**（`src/share-export.js`）：
   - 移除「版式模板」下拉框与多余勾选控件，**强制固定输出 `1920px · 5列经典` 横版高清分表**，设置区仅保留**上方主题风格 + 定数版本 + 分表方式**。
5. **拟合定数「干货 / 偏硬 / 偏水 / 水分」四档高醒目标记升级**（`src/domain.js`、`src/app.js`、`src/features107.js`、`src/polish164.css`、`src/share-export.js`）：
   - 在原 `±0.10` 基础上新增 `±0.05` 两档并全面加强饱和度与对比度：
     - `≥ +0.10`：**干货**（红 `#dc2626`）
     - `+0.05 ~ +0.09`：**偏硬**（黄 `#facc15`）
     - `-0.09 ~ -0.05`：**偏水**（绿 `#22c55e`）
     - `≤ -0.10`：**水分**（水蓝 `#0284c7`）
   - 网页成绩卡、自定义分表 5 段汇总占比条与高清 B50 导出长图口径完全统一。
6. **分数列表导出图接入官方 SEGA 评级与点灯贴图且不挡角色人脸**（`src/level-export99.js`、`src/share-export.js`、`src/qqbot-render150.js`）：
   - 为分数列表导出预载并绘制官方 SEGA 评级（`music_rank_*`）与点灯（`music_icon_*`）贴图，并排布于**曲绘正下方、分数正上方单行紧贴双列**，彻底避免遮挡曲绘人物面部；同步适配 QQ 版本称号进度图。
7. **消除分数列表导出图曲绘与分数之间偏大的空白行**（`src/level-export99.js`、`src/qqbot-render150.js`）：
   - 重构卡片纵向几何（`cardHeight: 216 → 198`），贴图行与居中大号分数紧贴曲绘底部，LV 15 长图总高由 `5556px` 压实至 `5196px`，紧凑清晰零冗余留白。
8. **排查并补齐 88 张水鱼/历史 WE 谱面拟合定数 & 修复 QQ 查歌 WE 查找**（`scripts/backfill-legacy-we-fitted204.mjs`、`src/fitted-constants188.json`、`src/qqbot-render150.js`、`src/qqbot132.js`）：
   - 根因：(1) `v188` 拟合表仅收录 79 张当前在库 WE，未涵盖水鱼与历史快照中仍可查/同步的 88 张已删除/历史 WE（如 `8087 [狂]Air`、`8196 [改]Gate of Fate`、`8229 [半]《本能》 ～ ReCoda`）；(2) QQ `cg` 查歌卡对 WE 分支误传原曲 ID 而非 `8xxx` WE ID；
   - 修复：结合 15 份 Wayback chunirec 历史多阈值归档（覆盖 85/88 张）与 79 张在库 WE 标尺校准补全全部 88 张历史 WE 拟合定数（如 `Air [狂☆4] 15.25`、`Gate of Fate [改☆3] 15.12`、`《本能》 ～ ReCoda [半☆3] 15.16`、`End Time [狂☆5] 15.79`、`Love & Justice [狂☆5] 15.76`、`Aleph-0 [避☆5] 15.51`），WE 总覆盖由 `79 → 167`（全表 `2,277 → 2,365`，既有 2,277 项零改动），并修复 QQ 查歌 WE 拟合定数 ID 命中。

## 验证结果

- `tests/v204-visual-theme-export-fixes.mjs`（覆盖全部 8 项：X-VERSE-X 桌面/移动实机与 `X` 水印、ORIGIN/PL/STAR 暗色每日挑战+顶栏+待打空状态、拟合 B50 四档网页与 1920px 导图、精简 B50 弹窗、分数列表 LV 15 曲绘下方官方贴图与紧凑度、88 张历史 WE 拟合定数）全部通过并完成全套截图目视复检；
- 回归套件 `tests/v203-xvx-theme-and-rating-center.mjs`、`tests/v201-classic-8tabs-cleanup.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、`tests/qqbot132.mjs` 全部通过；
- 三端构建校验 `verify-release.mjs` 与双域名线上核验 `docs/validation/v204/online-check.json` 全部通过。
