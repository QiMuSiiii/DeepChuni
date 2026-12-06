# DeepChuni 更新日志 v117（CHUNITHM PARADISE LOST 完整官方素材包 & 第三大官方主题装备）

- **版本**：`v117`
- **日期**：`2026-11-22`
- **基线版本**：`v116`（回滚版本 ID：`88f45df5-db7f-4029-ae0d-390995ac5368`）
- **三端运行时 SHA-256**：`a42fe49f7ba160ef6177cf4003e9aacde26ae5b5fc16423916e05e944d62b18d`
- **构建指纹**：`appRevision = 43c5cbfd38876a3e`，`cssRevision = 9ce9f49da486e883`，`interfaceRevision = 267343ba0f11c1bc`
- **数据库与 R2**：零 Schema 迁移、零生产数据写入、原有 D1/R2/Secrets 完全保留

---

## 一、CHUNITHM PARADISE LOST 官方网页完整素材包（81 件原生素材 + 2 套离线动态壁纸）

参考 Bilibili 教程（`https://b23.tv/A5Nv8pJ` / `获取Chunithm/Maimai DX网页背景的个人方法`），通过 Internet Archive Wayback Machine 追溯 SEGA `chunithm.sega.jp` 官方站点在 **PARADISE LOST 运行期（2021-05-13 ~ 2021-11-03，`20210827083535` 等快照）** 的完整 CSS / JS / HTML 与静态资产，整理并校验打包输出至：

- 解压目录：`releases/CHUNITHM_PARADISE_LOST_Assets/`
- 压缩归档：`releases/CHUNITHM_PARADISE_LOST_Assets_2026-11-22.zip`（`5,315,147` 字节，90 项文件，SHA-256 `492c4e54624f1f92724c5e9258bfa72744e5386040ae1f38abffb2d3e74b6795`）

### 素材包目录构成
1. **`01_backgrounds/`（10 件核心官方动态背景层）**：
   - `pc_bg.jpg`（`800×800` 无缝循环平铺暗色故障涂鸦底图，含薄荷绿/品红电光粒子）
   - `pc_bg_red.png`（`1400×200` 右上翡翠薄荷斜切条纹）、`pc_bg_blue.png`（`1400×198` 左下皇家紫斜切条纹）
   - `sp_bg_red.png`（`800×148`）、`sp_bg_blue.png`（`800×148`）移动端斜切条纹
   - `pc_ink1.png`（翡翠绿）、`pc_ink2.png`（洋红紫）、`pc_ink3.png`（钴蓝）`400×400` 透明墨渍喷溅层
   - `pc_line1.png`（洋红）、`pc_line2.png`（翡翠绿）`1000×1600` 20 帧动态涂鸦飞线雪碧图
2. **`02_logos_icons/`（7 件）**：`logo_pc.png`（`482×272` 官方 PARADISE LOST 透明 Logo）、`logo_sp.png`、`footer_logo.png`、`sega_logo.png`、`favicon.png`、`touchIcon.png`、`ogimage.jpg`（`1200×630` 官方主视觉）。
3. **`03_characters_keyvisual/`（7 件）**：官网 5 位主角全透明分层原尺寸 PNG（`pc_chara1.png` ~ `pc_chara5.png`）、移动端角色合集 `sp_chara.png`（`800×989`）及企鹅 DJ 贴纸 `navi_penguin.png`。
4. **`04_ui_decorations/`（57 件）**：全局导航条、暗色斜纹页脚（`2666×312`）、标题装饰条、九宫格内容盒、PAGE TOP 企鹅按钮、新曲/资讯/SNS 卡片及 `root.css` 内联精灵图。
5. **`05_wallpaper_html/`（2 套即拖即用离线动态壁纸）**：
   - `index.html`：纯背景动态版（100% 还原官方 6 组墨渍扩散 + 8 组 20 帧涂鸦飞线动画），可直接拖入 **Lively Wallpaper (WebView2)** 或 **Wallpaper Engine** 离线运行。
   - `wallpaper_with_keyvisual.html`：含官方 5 人主视觉立绘与主 Logo 的动态桌面壁纸版。
6. **`06_source_css_js/`、`MANIFEST.json`、`README.md`**：归档原站源码、81 项资产尺寸与 SHA-256 清单及 Lively Wallpaper 使用指南。

---

## 二、DeepChuni 装备第三大官方主题：`PARADISE LOST`

### 1. 官方原比例 WebP 主题资产入库
在 `src/assets/theme45/` 生成并注册 5 张高压缩比 WebP 资产（`src/theme-assets.json` + `src/assets/theme45/SOURCES.txt`），Worker Gzip 仅微增至 `2.56 MiB`：
- `art-paradiselost-pc.webp`（`1920×1080`）：无缝暗色故障底图 + 右上翡翠斜纹 + 左下皇家紫斜纹 + 边缘微墨渍。
- `art-paradiselost-mobile.webp`（`750×1334`）：适配移动端竖屏与 `sp_bg_red/blue` 原始比例的完整场景。
- `art-paradiselost-ink.webp`（`1920×1080` RGBA）与 `art-paradiselost-lines.webp`（`1920×1080` RGBA）：桌面端 GPU 合成动态墨渍与喷漆飞线叠层。
- `art-paradiselost-logo.webp`（`482×272` RGBA）：原比例官方 `CHUNITHM PARADISE LOST` 站点 Logo。

### 2. 全站主题切换、云端偏好漫游与统一视觉体系
- **`src/theme-controller.js` & `src/features105.js`**：美术主题选项扩充为 `自动` / `X-VERSE-X` / `MATE` / `PARADISE LOST`（值 `paradiselost`），支持工具栏、外观设置弹窗双入口即时切换与账号云端偏好同步，同步刷新顶栏与页脚官方 Logo。
- **`src/evolution.css`**：为 `body[data-art-theme="paradiselost"]` 接入桌面/移动端分层背景与低开销 GPU 动效（`art-pl-ink`、`art-pl-lines`），并在 `lowmotion` / `prefers-reduced-motion: reduce` / `mobile-render104` 下自动零动画停用。
- **`src/design-system114.css`**：
  - **暗夜故障黑曜石顶栏**：`body[data-art-theme="paradiselost"] > header` 采用黑曜石磨砂玻璃 + 霓虹薄荷底边，修复旧版 `xverse.css` 的 `.brand > img { mix-blend-mode: multiply }` 在深色顶栏压暗 Logo 的问题（切为 `normal` 并配霓虹微光），使 PARADISE LOST Logo 鲜明亮眼。
  - **高可读薄荷晶瓷卡片 × 翡翠紫霓虹控件**：在暗色故障背景之上采用高清晰薄荷晶瓷 L1/L2 面板与深青墨字体，全部主/次分页与开关激活态（B50、同分强弱雷达、排行榜、纯国服开关等）采用翡翠绿 → 皇家紫渐变高对比胶囊；工作区主标题 `DeepChuni`、`PARADISE LOST` 徽标与列表顶栏自动切换暗底亮字高可读样式。
  - **`动效 OFF` 静态晶感全量适配**：修复 `performance101.css` 的 `:is(body>header, #constantTools)` ID 权重抢占顶栏的问题（使用 `:not(#_)` 提权）并暂停 `lowmotion` 下 `.net-title-plate` 的虹光帧动画，实测 `动效 OFF` 保持 **0 个运行动画**、**0 `backdrop-filter`** 与实心黑曜石静态顶栏。

### 3. PNG 海报导出新增 `PARADISE LOST` 第三主题
- **`src/share-export.js`、`src/level-export99.js`、`src/features107.css`**：导出弹窗顶部升级为三主题可视卡片选择器（`X-VERSE-X` / `MATE` / `PARADISE LOST`），支持 B50、自定义分表、个人名片与分数列表直接渲染暗夜故障底图 + 墨渍飞线 + 官方 PARADISE LOST Logo + 翡翠/紫/酸柠黄霓虹饰条的高清 PNG 海报。

---

## 三、验证与上线记录

- **三端一致性校验**：`compose.mjs` / `build-cloudflare.mjs` / `package-selfhost.mjs` / `validate-artifact.mjs` / `verify-release.mjs` 全部 PASS，三端 SHA-256 完全一致。
- **Playwright 视觉与功能专项验收**：桌面端（`1440×900`）与移动端（`390×844`）覆盖个人主页（动效 ON / OFF）、B50、分类 OP、同分强弱雷达、计算器、导出弹窗与实测导出 `1920×2594` `PARADISE LOST` PNG 海报，以及 2 套离线 HTML 动态壁纸全部截图目视通过，零横向溢出、零 `pageerror`、`lowmotion` 运行动画数 = `0`。
- **全量回归测试**：`node scripts/test.mjs` — **109 / 109 组 PASS**（含 `tests/evolution45.mjs` 新增 `paradiselost` 主题解析断言）。
- **线上部署**：Cloudflare Worker `deepchuni` 部署成功（版本 ID：`4ed429f8-dc8d-4f4e-ab03-0693242bddc4`，线上 `https://deepchuni.xyz/api/build` 及全部 5 张 `/theme/art-paradiselost-*` 资产均实测 HTTP 200）。
