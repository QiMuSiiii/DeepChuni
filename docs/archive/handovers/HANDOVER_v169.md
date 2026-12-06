# DeepChuni v169 交接与验证记录

- 版本：`v169`（2026-12-01）
- 生产 Worker：`d13ae0ba-3e71-4a63-b1f8-168c535280ed`（启动 18 ms，上传 10697.56 KiB / gzip 4062.47 KiB）
- 回滚基线：`v168`（`deaf5a25-60ec-483d-ae92-35a8257dbbea`）
- 三端一致 SHA-256：`431b5838799b07aef4d1f1d021bb6d3dfed2139d4442e60412b775a92d3315a0`
- 数据库迁移：无（复用 `qq_bot_contexts149` 保存 `game:g:<groupId>` / `game:d:<senderId>` 互动局状态，15 分钟 TTL）
- 线上验活记录：`docs/validation/v169/online-check.json`

## 改动清单
1. `src/games-guess151.js` + `src/polish164.css`：
   - Wordle 输入框 placeholder 清理为 `输入曲名 / 别名 / 拼音`。
   - 高低擂台重构为严格 MAS（3）/ ULT（4）双难度谱面池（`hlEntriesFor169`、`hlPickNextFor169`），曲绘角落显示 `MAS`/`ULT` 标签，新增 4 档猜测难度（`好猜`/`标准`/`偏难`/`地狱`）及单行零换行样式。
2. `src/chart-viewer151.js`：移除 `quickPicks`、`.cv151-quick-row` 精选快捷行及 `[data-cv-quick]` 点击处理。
3. `src/qqbot132.js` + `src/qqbot149.js` + `src/qqbot-render150.js` + `src/server.js` + `src/arcade-core151.js`：
   - 新增 QQ 机器人 5 大群内/私聊互动猜歌小游戏（`小游戏` / `猜歌` / `看谱猜歌` / `开字母` / `wordle` / `高低擂台` 与 `猜` / `开` / `高` / `相等` / `低` / `提示` / `换一段` / `放弃`）。
   - 新增 Studio 海报渲染器 `qq169BrowserGameLens`（曲绘猜歌游玩/揭晓）与 `qq169BrowserGameChartle`（1:1 无压缩 `sdvx.in` 实谱游玩/揭晓），并在 `qq150BrowserRender` 中前置返回跳过目录加载提速。
   - 升级帮助一图流缓存前缀至 `qqbot-help/v169/`，同步更新帮助卡片与 `/qq-bot` 及站内指令速查文案。
4. `tests/qqbot132.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`：补充全量自动化断言与视觉截图校验。
