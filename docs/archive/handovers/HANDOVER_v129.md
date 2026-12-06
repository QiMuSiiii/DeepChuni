# DeepChuni v129 交接

2026-11-23。从 v128 接续。v129 已发布至 DeepChuni 的两个 Cloudflare 域名，Worker 版本 `16af8487-7095-4225-8a4c-03f310510c69`。发布前实际在线版本为 v128 的 `b1a6fac2-1406-434f-89b7-e15861b3a8ef`，可作为回退版本。见 [双域名验收](docs/validation/v129/online-check.json) 与 [移动端正式站验收](docs/validation/v129/online-browser.json)。

- `src/features105.js` 使用 ChuniSupport 同档的算术均分与累计评级率。没有足够的 ChuniSupport 样本时，采用可用的 chunirec BEST 入选均分，并明确标注来源。`src/merge-domain.js` 为本站和外部雷达共用 975,000 分的偏弱下限。
- `src/level-export99.js` 先跨等级排序，再按每张最多 384 谱面生成图。`src/share-export.js` 为通用分数列表提供模式、页码选择和单张保存。单等级入口继续按定数分组。
- 专项回归包括公开快照的 ZegalltA 复现、累计达成率、BEST 回退、分数下限两侧的边界、每张图的排序及移动端 PNG 下载。见 [验证记录](docs/validation/v129/) 与 [构建说明](docs/deployment/STANDALONE_v129.md)。本批无数据库迁移。
