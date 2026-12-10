# v271 更新日志 · 国服 NET 底板按资料框背景识别

日期：2026-12-10，基线：v270（`6fa9e1e`）

## 变更

- **NET 底板识别**：CHUNITHM-NET 把底板画成玩家资料框 `box_playerprofile` 的背景图 `images/profile_<档位>.png`。网站（`parseChunithmHomeHtml224`）和云代理（`reBoardPoss`）都改为只认这张图：`normal` = 无底板，`silver` / `gold` / `platina` / `rainbow` = 银 / 金 / 铂 / 虹；其他文件名记为未知。
  - 旧规则 `player_data_right…(rainbow|platina|gold|silver)` 匹配到了紧随其后的称号背景 `honor_bg_platina.png`（称号稀有度），所以 v269 把无底板的账号识别成铂底。
  - 依据：v270 保存的国服 NET 主页样本（玩家资料框 `profile_platina.png`，玩家确认当前为铂底）；日服 / 国际服 NET 同名官方图片 `profile_normal/silver/gold/platina/rainbow.png`（`docs/possession54-reference/SOURCES.md`、`src/profile-assets.json`）。
- **同步值采用 NET 底板**：`player.net.board` 加 `boardSource: 'profile'`；`syncedPlayerStats` 只采用带此标记的 NET 底板，v269 / v270 期间存下的值不生效。主页同步行与排行榜显示 NET 底板，识别不出时用计算底板。
- **移除诊断**：删除 `netHomeSample268()` 与 `meta.netHomeSample268` / `meta.netBoardMatch270`。
- **部署记录**：补记 v268–v270 部署（`DEPLOYMENT_STATUS.json` 与各版更新日志）。

## 验证

- `tests/v267-synced-op.mjs`：五种背景图（资料框内带铂称号背景与 Rating 数字图干扰）解析出对应底板、`boardSource`、同步值；只有称号背景时底板未知；无来源标记的旧 NET 底板不被采用。
- `tools/deepchuni-cloud-proxy/parser_test.go`：新增 `TestBoardFromProfileBackground`（本机无 Go，由 cloud-proxy CI 运行）。
- 构建、`dx:doctor`、单元测试见 PR。

## 部署

合并后由 GitHub Actions 自动部署网站。代理改动需在服务器手动部署；不部署也不影响网站识别（网站读取代理转发的主页 HTML）。

## 已知限制

- 银 / 金 / 虹的国服写法按日服 / 国际服同名图片推断，未在国服账号上逐一核对；遇到不认识的文件名时显示计算底板，不会显示错的档位。
- 已存的直连数据要等玩家下次直连同步后才有 NET 底板。
