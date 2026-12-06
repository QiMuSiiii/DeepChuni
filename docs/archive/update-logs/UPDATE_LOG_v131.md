# DeepChuni v131 · 角色等级榜补充昵称与头像

2026-11-23。从 v130 接续。角色等级榜显示与其余榜单一致的玩家昵称，并按默认数据源的装备角色 ID 显示角色头像。角色名位于昵称下方，等级与底板沿用原来的样式。匿名玩家继续显示匿名昵称，退出排名的玩家从榜单排除。角色等级榜返回昵称和角色头像的公开字段。

更新排行榜缓存结构以让新增字段即时生效。Cloudflare 的 ChuniSupport 定时刷新配置沿用 v130。本批无数据库迁移。

已发布 Worker 版本 `5f6a239f-550e-47a7-a858-9ae1d5c8c300`。两个域名的运行版本和静态脚本指纹一致。角色等级榜刷新后仍有 495 人，前 100 名都能匹配装备角色头像。正式站移动端 320、390 像素布局检查通过，首屏 8 张头像全部加载。118 组回归通过，包含公开昵称、匿名昵称与退出排名验证。见 [全量回归](docs/validation/v131/test-results.json)、[双域名与榜单验收](docs/validation/v131/online-check.json) 和 [移动端验收](docs/validation/v131/online-browser.json)。

北京时间 17:51 首次 ChuniSupport 线上刷新完成，512 张谱面已全部更新，两个域名均已提供新数据。Cloudflare 已登记北京时间每日 00:00 的调度。见 [线上刷新验收](docs/validation/v131/chunisupport-online.json) 与 [调度核对](docs/validation/v131/chunisupport-schedule.json)。
