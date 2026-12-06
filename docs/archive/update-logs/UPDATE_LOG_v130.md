# DeepChuni v130 · 资料保存、角色等级榜与外部数据更新

2026-11-23。从 v129 接续。

- 保存资料时读取当前底板选择，切换即时预览。资料同步会保留已手动佩戴的可用低阶底板。段位和缎带都切回「自动」时，清除先前手动设置并恢复数据源的段位标识。
- 外部数据表的曲名直接打开站内「查看谱面」。未匹配到站内曲库的条目保留曲名。移除站内统计样本摘要和推 Rating／补 OP 顶部的曲库提示条。
- 新增角色等级排行榜。读取默认绑定数据源中已同步的装备角色，已有档案可直接使用存过的角色等级。角色名、角色等级和底板使用既有榜单样式。相同等级可并列，并继承「不参与排名」设置。榜单不会返回玩家昵称、头像、Rating 或 OP。
- ChuniSupport 每日北京时间 00:00 由 Cloudflare 工作流启动。官方接口按谱面查询，当前覆盖 512 张，按每批最多 128 张、批次间隔 16 分钟执行。使用私有 R2 储存完整聚合快照。无法取得的数据沿用上一份快照，覆盖不足时继续提供上一份完整数据。

118 组回归通过，覆盖底板和默认段位重新载入、角色榜返回字段、站内谱面弹窗、ChuniSupport 分批额度和快照保留。三份构建源运行文件一致。本批无数据库迁移。[回归结果](docs/validation/v130/test-results.json) · [构建与刷新说明](docs/deployment/CLOUDFLARE_v130.md)。

已发布至 `deepchuni.xyz` 和 `deepchuni.qimusi.workers.dev`，Worker 版本 `12ae4419-b2f6-499f-935b-c8f71adb7ab1`。已重建 OP、Rating、角色等级榜和核验谱面的单曲榜。首次线上验收时，OP 和 Rating 榜各有 502 人，角色等级榜有 495 人。正式站移动端核对 320、390 像素宽度的四个标签和角色榜布局。见 [双域名与榜单验收](docs/validation/v130/online-check.json)、[移动端验收](docs/validation/v130/online-browser.json) 与 [凌晨调度记录](docs/validation/v130/chunisupport-schedule.json)。

北京时间 17:51 首次正式刷新完成，四批共 512 张谱面全部更新。两个正式域名已读取到同一份新快照。见 [工作流执行结果](docs/validation/v130/chunisupport-first-refresh.json) 和 [线上数据验收](docs/validation/v131/chunisupport-online.json)。
