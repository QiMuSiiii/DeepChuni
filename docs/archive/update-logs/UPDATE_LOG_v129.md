# DeepChuni v129 · 雷达统计口径与全等级分数列表

2026-11-23。从 v128 接续。

- 外部同分雷达曾将 ChuniSupport 的中位数作为均分，并把全体玩家的评级率混入同分段。现在优先采用 ChuniSupport 同一 Rating 档的算术均分和累计评级达成率。仅有 chunirec BEST 数据时注明「BEST 入选均分」，未提供的同段评级率显示「—」。
- 截图中的 ZegalltA MASTER 可用 16.8 档快照复现。ChuniSupport 在该档的均分为 996,450，中位数为 996,972，SSS 及 SSS+ 达成率均为 0%。旧页面中的 40% 来自 chunirec 的全体玩家。
- 本站和外部雷达的偏弱列表从 975,000 分起比较，975,000 本身计入。
- 「导出分数列表」的乐曲等级下拉增加「全部等级 · 分数降序」与「全部等级 · 分数升序」。同一曲库和定数版本内的普通谱面跨等级统一排序，未游玩谱面列在末尾。全等级模式每张 PNG 最多包含 384 张谱面，可按页预览及保存。单等级按定数分组的分数列表继续使用原入口。

116 组回归均已验证。全量运行首轮通过 115 组，旧版 OP 测试因百分比标签增加样式属性导致误报，调整断言后单独复测通过。390 像素宽的 Chrome 验证了两种排序、换页与实际 PNG 下载。见 [全量运行](docs/validation/v129/test-results.json)、[补充复测](docs/validation/v129/test-retests.json) 和 [移动端验证](docs/validation/v129/radar-export-browser.json)。

Cloudflare 构建和独立版已生成，三份运行文件一致。产物入口、`/api/build`、1,984 张静态曲绘一致性和数据库迁移文件检查通过。SHA-256 `0c46c8b0ac2d63717f215917600df4e98034e10b702036a891eceab7a893f1d4`。见 [发行校验](docs/validation/v129/build-verification.json)。

2026-11-23 已发布到 `deepchuni.xyz` 与 `deepchuni.qimusi.workers.dev`，Worker 版本 `16af8487-7095-4225-8a4c-03f310510c69`。双域名的版本、首页及静态文件指纹检查通过。正式站 390 像素宽的 Chrome 演示档案验证了外部雷达、偏弱分数下限、两种全等级排序和换页下载 PNG。部署沿用生产 D1 和私有 R2 绑定，无数据库迁移。见 [正式站版本核验](docs/validation/v129/online-check.json) 与 [正式站浏览器验收](docs/validation/v129/online-browser.json)。
