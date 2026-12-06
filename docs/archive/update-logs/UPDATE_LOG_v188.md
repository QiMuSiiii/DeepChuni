# DeepChuni v188 更新日志

日期：2026-12-03

## 核心更新
1. **三版拟合定数引擎接入全端**（`src/fitted-constants188.json`、`src/domain.js`、`scripts/compose.mjs`）：
   - 完整收录 `MAS`（1,711）、`ULT`（114）、`EXP Lv.12+`（373）与 `WE`（79）共 **2,277** 张谱面的 **混合统计 / 站内统计 / 站外统计** 三版精确两位拟合定数（国服未收录谱面严格采用站外数据），零 D1 读开销同步查询。
2. **网站端【查看歌曲】弹窗内嵌三版拟合定数**（`src/encyclopedia158.js`、`src/app.js`、`src/polish164.css`）：
   - 在谱面头部下方新增单行紧凑拟合定数条（如 `拟合定数 混合 15.21 +0.21 ｜ 站内 15.21 · 站外 15.20`，WE 标注 `WE 等效拟合`），支持全部 11 套经典主题与简洁版浅/暗色；从拟合 B50 点击进入时仍正确保留并展示官方原定数。
3. **网站端与导出器「自定义分表」新增拟合定数 B50**（`src/features107.js`、`src/share-export.js`、`src/evolution.js`、`src/arcade-core151.js`）：
   - 自定义分表快捷预设新增 **`拟合50(混合)` / `拟合50(站内)` / `拟合50(站外)`**（随 30/50 首及 1–200 首自动联动），筛选网格新增 **`定数口径`** 下拉（支持与流派、难度、成就、含 NEW 及 WE 自由组合），命令行支持 `拟合50` / `拟合站内50` / `拟合站外30` / `东方拟合50`；
   - 网页卡片与导出的高清 B50 长图均以精确两位拟合定数、红/绿偏差角标、拟合单曲 Rating 与拟合 B50 均值清晰展示。
4. **QQ 机器人原版风格 `cg` 查歌卡 + 拟合定数 B50**（`src/qqbot132.js`、`src/qqbot-render150.js`、`src/qqbot149.js`）：
   - `cg 曲名` 总览卡 **100% 沿用原版视觉风格**，在 `EXP ≥ 12 / MAS / ULT / WE` 难度胶囊底部左侧空位零加高内嵌 `拟合 15.21 +0.21 站内15.21 / 站外15.20`；
   - 新增 **`拟合b50` / `nhb50` / `nhb30` / `拟合b200` / `fb 拟合`** 等全套快捷指令，默认使用混合统计，附加 `站内` / `站外` 切换口径，并兼容 `日服` / `国服` / `主题:` / `源:` 等全部参数；帮助图缓存升级至 `qqbot-help/v188/`。

## 验证与部署
- 通过 `tests/v188-fitted-constants-b50-cg.mjs`、`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`verify-release.mjs` 与 `dx-doctor --dry-compose --online`，并完成 4 组实机渲染图核验；
- 三端一致 SHA-256：`efd47351f99cdce2d43c2e4a1881ae9f252e5e02daca687d33c08f93a4dfcf2c`（无 D1 迁移），已部署生产 Worker `a77d5e9b-2b9f-40f1-b8ed-4ba074214ad6`（回滚 `v187`：`e4d77726-3db5-466f-9c7a-a999ef17c137`）。
