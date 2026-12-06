# DeepChuni v172 交接与验证记录

- 版本：`v172`（2026-12-01）
- 生产 Worker：`cdca87e2-c2b6-4c7a-803c-b7ad5c2405dd`（启动 21 ms，上传 10712.76 KiB / gzip 4066.22 KiB）
- 回滚基线：`v171`（`02c555d4-2378-49ad-b7f9-541110066921`）
- 三端一致 SHA-256：`f51b75352e6458c99738cd60493bd920668566834c76bf346896f66ffbc7558d`
- 数据库迁移：无
- 线上验活记录：`docs/validation/v172/online-check.json`

## 改动清单
1. **虹底 OP 百分比渐变升级**（`src/polish164.css`、`src/possession.css`、`src/share-export.js`）：将个人主页虹底 `.compact-op strong` 从纯蓝紫 `#7c3aed` 升级为连贯宝石棱镜彩虹渐变（`small` 继承无断层），虹底 `--board-accent` 改为 `#c8337c`，Canvas 虹底 `accent` 改为 `#d91c7c` 且 B50 OP KPI 使用彩虹渐变。
2. **排行榜方案 D 底板重构**（`src/features107.css`、`src/design-system114.css`、`src/admin73.css`）：全部排行榜行（`.lb-row107`）、个人排名横幅（`.lb-my-banner107`）与后台玩家卡/徽章的银/金/白金/虹/无底板统一升级为方案 D「流光月铂」（白金底 95%+ 珍珠奶白香槟 + 淡月蓝高光 `#dfc58a`），暗夜三主题保持无底板深色玻璃与彩色底板高对比深字。
3. **QQ 机器人猜歌范围限定 + 统一查歌图揭晓 + 看谱猜歌紧凑防刷屏**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`、`src/arcade-core151.js`）：
   - `qq169ParseGamePool` 支持等级/多等级/等级区间/定数区间/上下界/多曲风/全 22 代版本（日服专属版本自动切日服）/区服/删曲/ULT黑谱/中文连写；
   - `qq172SongRevealImage` 将曲绘猜歌、看谱猜歌、Wordle 与开字母猜中单曲全部统一至 `kind: 'song'` 查歌总览卡（`qqbot149.js` 新增 `contentOverride` 承载开字母多行剩余面板，帮助图缓存升至 `qqbot-help/v172/`）；
   - `qq169BrowserGameChartle` 将 4/6/8 小节横向拆分为并列 2 小节列保持 1:1 比例防刷屏；`qq150BrowserRender` 前置处理 `song`/`song-chart` 跳过无关全库加载。
4. **高低擂台右侧隐藏定数 + Wordle 移除「特征」列**（`src/games-guess151.js`、`src/polish164.css`、`src/arcade-hud151.css`、`src/qqbot132.js`）：网页与 QQ 高低擂台作答中均隐藏右侧数值（显示 `基准曲 · ?`），答对不泄露新右侧定数，答错/放弃双边揭晓；Wordle 移除 `traits` 与 `<th>特征</th>` 收口为 8 列。
5. **测试同步**（`tests/qqbot132.mjs`、`tests/v164-mega-upgrade-browser.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`）：补齐全部 `v172` 范围限定、统一查歌揭晓、隐藏定数、去「特征」、虹底 OP%、排行榜方案 D 与紧凑看谱猜歌断言。
