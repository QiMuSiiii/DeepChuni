# DeepChuni v167 交接

2026-12-01，已部署生产 Worker `b0b80e84-6334-4072-ac6e-b61900e20cad`。回滚基线为 v166 `aef8299b-9d69-4b64-bfb6-760058919590`。三端 SHA-256 `bc460f12e07d4cd49d38b53c04012731a736aceda0deb8af19909c8ff59f1621`，无 D1 迁移。

## 核心改动摘要

- **主导航与【小游戏】页面**：`src/page.html`、`src/refactor.js`、`src/arcade-core151.js`、`src/polish164.css` 新增第 8 主标签「小游戏」（全页内嵌猜歌大厅 5 玩法 + 梯度表/出勤宾果快捷入口，谱面查看器一键返回），全视口将 `nav.tabs` 改为单行横向滑动样式（不再 2 行折叠）。
- **我的角色计算器按钮升级**：`#jumpMyCharaLevelCalcBtn164` 文案升级为「角色升级计算 →」并应用青靛高对比渐变按钮样式（11 主题适配）。
- **主页同款称号牌展示**：`src/encyclopedia158.js` + `src/polish164.css` 为乐曲情报、查看歌曲底部相关称号与称号查询统一渲染主页同款 `.net-title-plate` 金属/宝石称号牌与官方版本贴图（CSP 安全回退）。
- **QQ 机器人 `b30` 修复**：`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/share-export.js`、`src/features107.js` 修复 `parseComboCommand107` 字母 `s` 误匹配 `mas/bas`、支持连写/零宽字符/`old30` 并在导出层强制落盘 `customLimit` 严格输出 30 曲。

## 验证与线上记录

- 自动化与视觉验收全通过；线上双域名及 390px 实测记录于 [online-check.json](docs/validation/v167/online-check.json) 与 [v167 更新日志](UPDATE_LOG_v167.md)。
