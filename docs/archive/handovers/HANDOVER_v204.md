# DeepChuni v204 交接记录

- **线上版本**：`v204`（2026-12-04）
- **生产 Worker**：`914c0919-fd51-4712-bad7-5a7aafefdd0c`（回滚：`v203` `008a358e-51ce-4173-b767-ee79d7887621`）
- **三端 SHA-256**：`8f4e04d601b6c6970db2bb6346a70e1835954512365a0c292b0a3e1bffe070ac`
- **D1 迁移**：无

## 变更文件

- `src/theme-xvx203.css`、`src/theme-assets.json`、`src/assets/theme45/art-xverse-*.webp`、`src/share-export.js`：重构 X-VERSE-X 为「苍穹棱镜晶银」豪华街机水晶风格（保留官方 XVX 蓝天云景背景、统一双层晶边半透明卡片、加回倾斜蚀刻 `X` 水印、替换为深蓝宝石珐琅金属主按钮）。
- `src/arcade-hud151.css`、`src/theme-origin164.css`、`src/theme-star142.css`、`src/design-system114.css`：修复 `ORIGIN` / `PARADISE LOST` / `STAR` 暗色主题下「每日挑战」卡片白底白字、`ORIGIN` 移动顶栏文字过暗、以及待打清单 `#todoQueueDialog105 .empty` 纯白底白字问题。
- `src/domain.js`、`src/app.js`、`src/features107.js`、`src/polish164.css`、`src/share-export.js`：升级拟合定数为四档高醒目标记（`干货 ≥+0.10` 红、`偏硬 +0.05~+0.09` 黄、`偏水 -0.09~-0.05` 绿、`水分 ≤-0.10` 蓝）与 5 段占比条；精简导出分表（B50）弹窗强制 `1920px · 5列经典` 且仅保留主题风格 + 定数版本 + 分表方式。
- `src/level-export99.js`、`src/share-export.js`、`src/qqbot-render150.js`：分数列表导出图预载并绘制官方 SEGA 评级与点灯贴图，排布于曲绘正下方/分数正上方避免遮挡角色人脸，同步压实 `cardHeight: 216 → 198` 消除曲绘与分数间空白行。
- `scripts/backfill-legacy-we-fitted204.mjs`、`src/fitted-constants188.json`、`src/qqbot-render150.js`、`src/qqbot132.js`：补全水鱼/历史库 88 张缺失 WE 拟合定数（含 `8087 Air 15.25`、`8196 Gate of Fate 15.12`、`8229 本能 15.16`，WE `79 → 167`，全表 `2,277 → 2,365` 且既有条目零变动），并修复 QQ `cg` 查歌 WE 拟合定数 ID 命中缺陷。
- `tests/v204-visual-theme-export-fixes.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs`、`tests/v199-do-qqgroup-rival-showcase-vertical.mjs`：新增/同步自动化测试，线上核验见 `docs/validation/v204/online-check.json`。
