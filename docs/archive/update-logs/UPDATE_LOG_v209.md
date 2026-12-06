# DeepChuni v209 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v208 → **v209**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `302db3e9-a430-4003-bfe7-b94fddbf9330`（回滚基线 v208 `a311d85e-832d-4a3a-aba2-acd042556601`）
- **三端一致 SHA-256**：`15bcb6e5c902e5ee27f6c8666fe661d13abeeab8f9404cfca2327d85658cce4f`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **网页端「导出定数表」与「导出分数列表」新增紧凑「拟合定数」导出**（`src/level-export99.js`、`src/share-export.js`、`src/polish164.css`）：
   - 两个导出弹窗均在底栏左侧无增行嵌入 `[☑ 拟合定数]` 与联动口径下拉（`混合 / 站内 / 站外`），并顺手压实分数列表弹窗 4 列顶部控件与单行难度栏（桌面定数表控件总高保持 `107px`，分数列表压至 `158px`，桌面/移动均 0 横向溢出、无冗余换行）；
   - 勾选拟合定数后，按 **0.1 分一组**（如 `15.4 → 15.0`），每组内**从左到右按小数点第二位降序**（`.x9 → .x0`）排列，并在每张卡片/曲绘角标展示精确两位拟合定数与干货/偏硬/偏水/水分/删曲色边。
2. **QQ 机器人新增「拟合定数表」与「拟合分数列表」并接入独立 R2 缓存**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/server.js`）：
   - 支持 `拟合ds 15` / `拟合定数表 14+` / `ds 15 拟合` / `ds 15.0-15.2 拟合` / `nhds 15 站内` 与 `拟合fs 14+` / `拟合分数列表 15` / `fs 14+ 拟合 站外 已游玩` / `nhfs 15.0-15.2`（均支持群聊免 `@`）；
   - 与网页共享同一 0.1 分组 + 小数点次位降序排版，公共拟合定数表走独立缓存前缀 `qqbot-constants/fitted-v209/`，同步更新帮助图 `qqbot-help/v209/` 与 `/qq-bot` 指令说明。
3. **修复 QQ 机器人 `fs` / `fb` / `b50` 曲库与主题乱飘问题**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/share-export.js`）：
   - 根治 `detectedJp189` 将国服独有删曲（13 首仍在日服在库的删曲，如 `#515` 等）误判为日服独有曲，导致纯国服落雪/水鱼玩家被静默切到 `日服 · MATE` 及主题随之从 `X-VERSE-X` 跳变到 `MATE` 的问题：纯国服单源（`lxns`/`fish`）永不自动漂移至日服，且排除全部 65 首 `cnDeletedIds` 并提高非国服源判定阈值至 `≥3` 首；
   - 重写 `fb` / `拟合b50` 的位置无关参数提取，修复 `fb 日服 AJ50`、`fb AJ50 2026`、`fb 拟合 WE` 等写法误吞条件或错切曲库；
   - 修复 `shareExportModel` 在 `b50`/`level` 模式下忽略 `options.region` 的问题，并在无头渲染会话中补齐 `createBrowserContext` / `createIncognitoBrowserContext` 隔离与显式锁定 `artTheme` / `catalog`。
4. **修复 164 首历史/水鱼 WORLD'S END 曲目显示为 `WORLD'S END #8xxx` 与灰色黑胶盘**（`scripts/build-we-meta209.mjs`、`src/fitted-constants188.json`、`src/domain.js`、`src/app.js`、`src/features105.js`）：
   - 在 `src/fitted-constants188.json` 内置精简 `wm` 元数据映射（5.8 KB，164 首 WE 的完整曲名、汉字属性、星级与原曲 ID），`#8231 裏表ラバーズ [招☆3]`、`#8256 The Metaverse [光☆3]`、`#8242 Love & Justice [狂☆5]`、`#8108 G e n g a o z o [狂☆5]`、`#8273 怒槌 [嘘☆4]` 等全部还原真实标题、星级与原曲高清曲绘。

## 验证结果
- `tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v209-qq-fitted-and-drift.mjs`、`tests/qqbot132.mjs`、`tests/v204-visual-theme-export-fixes.mjs`、`tests/v203-xvx-theme-and-rating-center.mjs`、`tests/v189-dry-water-jp-multiplayer.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上核验见 `docs/validation/v209/online-check.json`。
