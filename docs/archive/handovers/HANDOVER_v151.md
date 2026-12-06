# DeepChuni v151 交接文档

- **版本**：`v151`（2026-11-26，承接 `v150`）
- **三端一致性 SHA-256**：`3ee99aaa8d937df40265cc23218abc04a7b22f9238c08d7803476404bb9412c9`
- **构建产物**：`worker/index.js`、`dist/server/index.js`、`deploy/standalone/app.mjs`（8,378,404 B / gzip 3,805,170 B，295 项静态资源，1,984 张曲绘，0 私有文件）
- **数据库变更**：无 D1 迁移（全部游乐场模块、梯度表、宾果、谱面查看、指令速查与网页 OP 导图 0 D1 写入）
- **线上部署状态**：已部署上线 Cloudflare Worker Version ID `958679fc-8f25-407f-823c-852fbf0f952a`（回滚基线 `ccf1bc57-0a2a-42b4-b2e9-f5b56b7646ee`），`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 双域名核验通过。
- **用户常驻发布约定**：今后所有改动在完成三端构建、全量测试与视觉核查后，无需再次询问，直接执行 `npx wrangler deploy --keep-vars` 部署上线。

## 新增与主要修改文件
- **定数版本规则**：`src/domain.js`、`src/refactor-domain.js`、`src/server.js`、`src/refactor.js`、`src/app.js`、`src/merge-domain.js`、`src/features105.js`、`src/share-export.js`、`src/interface87.js`、`src/evolution.js`、`src/insights-domain.js`、`src/level-export99.js`、`src/page.html`。
- **QQ 机器人精简指令、分数列表双口径与 6 档 OP 重做**：`src/qqbot132.js`、`src/qqbot149.js`（缓存前缀升至 `qqbot-constants/full-v151/`，指定主题自动跳过默认缓存）、`src/qqbot-render150.js`（6 档金属/宝石渐变 OP 数字 + 3D 晶面进度条 + LV 10–15+/16 严格过滤 + 9 主题适配 + 自动加载玩家称号）。
- **游乐场、谱面工坊与指令速查**：
  - 静态索引资产：`src/sdvxin-charts151.json`、`src/chartle-slices151.json`（生成脚本：`scripts/fetch-sdvxin-index151.mjs`、`scripts/build-chartle-slices151.mjs`）
  - 前端模块：`src/arcade-core151.js`、`src/chart-viewer151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/tierlist-bingo151.js`、`src/arcade-hud151.css`
  - 构建集成：`scripts/compose.mjs`、`scripts/test.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`

## 运维与后续注意事项
1. **生产发布务必带 `--keep-vars`**：`npx wrangler deploy --keep-vars`，禁止覆盖线上环境变量与密钥。
2. **QQ 定数表 R2 缓存前缀已升级为 `qqbot-constants/full-v151/`**：上线后旧 `v150` 缓存不会污染新 `中二节奏2027` / `中二节奏2026` / 日服同款 `XV`/`XVX` 定数表，首次查询自动渲染写入缓存；如需批量预热可运行预渲染脚本。
3. **关键回归红线**：
   - `nav.tabs` 保持 7 个标签；`.footer-actions` 保持 4 个子项单行；`#toolboxDialog` 桌面与移动端统一 2 列一行（390px 高度 `< 580px`、零 Emoji、包含全部 6 项新增工具且隐藏「看谱猜歌」）；
   - 个人主页与桌面顶栏不挂载额外游乐场入口条，全部新增互动/导图/速查工具统一收敛于工具箱及上下文直达位；
   - 谱面查看严格仅包含 `EXP / MAS / ULT / WE`。
