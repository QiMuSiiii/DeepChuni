# DeepChuni v167 更新日志

发布日期：2026-12-01  
生产 Worker：`b0b80e84-6334-4072-ac6e-b61900e20cad`（回滚基线 `v166` `aef8299b-9d69-4b64-bfb6-760058919590`）  
三端一致 SHA-256：`bc460f12e07d4cd49d38b53c04012731a736aceda0deb8af19909c8ff59f1621`  
数据库迁移：无 D1 迁移

## 本次变更（变更前 → 变更后）

1. **主菜单新增【小游戏】（内嵌猜歌大厅）+ 单行左右滑动导航栏**（`src/page.html`、`src/refactor.js`、`src/arcade-core151.js`、`src/polish164.css`）
   - **变更前**：猜歌大厅仅在工具箱弹窗中打开，手机端主导航栏强制 2 行网格（4+3）排布。
   - **变更后**：主导航栏新增第 8 项「**小游戏**」，全页内嵌猜歌大厅全部 5 个玩法（Wordle / 看谱猜歌 / 曲绘 / 开字母 / 高低擂台），右上角保留「梯度表」「出勤宾果」快捷入口，且谱面查看器支持一键返回当前玩法局；导航栏全视口改为**单行横向平滑滚动**（隐藏滚动条、自动居中激活项、绝不折成两行），并保持设置栏在「小游戏」页隐藏。
2. **「收藏品进度 → 我的角色」计算器跳转按钮醒目升级**（`src/features107.js`、`src/polish164.css`）
   - **变更前**：「等级进度」为浅色描边按钮，视觉权重偏弱。
   - **变更后**：升级为青靛渐变高亮按钮「**角色升级计算 →**」（快捷键 `Alt+L` 保留），在全部 11 套明暗主题下均清晰醒目，与右侧金色「角色故事」视觉平衡。
3. **乐曲情报、查看歌曲底部与称号查询统一采用「主页称号牌样式」**（`src/encyclopedia158.js`、`src/polish164.css`）
   - **变更前**：相关称号与称号查询仅用纯黑文字配灰色小标签展示，稀有度不够直观。
   - **变更后**：复刻个人主页 `.net-title-plate` 金属/宝石质感横幅称号牌（普通极光珍珠、铜、冰晶银、24K 流金、香槟白金、全息虹、黑红 ULTIMA、特殊紫金），版本专框称号直接展示官方称号贴图（CSP 安全降级回退，60fps 零卡顿），同步适配全部 11 套明暗主题。
4. **修复 QQ 机器人 `b30` 输出 B50 及组合写法问题**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/share-export.js`、`src/features107.js`）
   - **根因与修复**：
     - `parseComboCommand107` 原对成就词 `s` 用子串匹配，导致 `MAS b30` / `BAS b30` 误命中 `mas` 中的字母 `s`；且 `b 30` 中间空格未兼容；现已改为拉丁缩写词边界匹配并支持 `b\s*(\d+)`；
     - `qq132Parse` 新增零宽字符清洗与连写参数解析（完整支持 `b30`、`/b30`、`b 30`、`b30日服`、`b30mate`、`b302026`、`b30 MAS`、`b30紫`、`b30主题:xxx`、`b30源:xxx` 与 `old30` / `o30` / `旧30`）；
     - `qq150BrowserRender` 与 `shareExportSelection` 新增显式 `customLimit` 与 `old30` 独立渲染通道，无论从 `combo` 还是 `b50` 路径传入 `sheetCount: 30` 均严格输出 30 张谱面，杜绝回退 B50。

## 验证结果与部署状态

- 三端构建校验通过（SHA-256 `bc460f12e07d4cd49d38b53c04012731a736aceda0deb8af19909c8ff59f1621`）。
- 回归通过：`qqbot132`、`v159-encyclopedia`、`v159-encyclopedia-browser`、`v160-song-trophies`、`v144-nav-export-boardfx-browser`、`v151-arcade-charts-commands-browser`、`v107_features-browser`、`v164-mega-upgrade-browser` 全部通过；已逐张复核 390px 手机端截图（单行导航 + 小游戏全页、醒目升级计算按钮、乐曲情报银牌称号、称号查询官方贴图与流金称号牌）。
- 线上双域名核验通过：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均返回 `v167`（`/healthz 200`），线上 390px 实测单行 8 标签横向可滑、小游戏 5 玩法正常、`b30` 与 `MAS b30` 均严格输出 30 曲、零页面报错。详见 `docs/validation/v167/online-check.json`。

## 已知限制

- 无新增限制。
