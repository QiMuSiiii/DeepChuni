# DeepChuni v119 更新日志

2026-11-22，接续 v118。

## 历史定数和曲库

「定数版本」和分表导出增加五版。乐曲成绩、分类 OP、旧版 B30、混合 B30／B50、分数列表和计算器的谱面搜索均使用所选档案。版本更换时，曲目和后来追加的难度会一并切换。国服以当前国服在库与该日服历史档案的交集计算。

| 版本 | 日服曲库截至 | 日服歌曲 | 可用定数 / 普通谱面 | 待核实 |
| --- | --- | ---: | ---: | ---: |
| PARADISE LOST | 2021-11-03 | 893 | 3,572 / 3,572 | 0 |
| NEW | 2022-04-13 | 1,022 | 4,088 / 4,102 | 14 |
| NEW PLUS | 2022-10-12 | 1,108 | 4,448 / 4,460 | 12 |
| SUN | 2023-05-10 | 1,207 | 4,639 / 4,868 | 229 |
| SUN PLUS | 2023-12-13 | 1,281 | 4,918 / 5,173 | 255 |

PARADISE LOST 用官方 2021-10-21 公告补齐最后三首追加曲，其中包括《ラグトレイン》。该版可查《The Metaverse》MASTER 的 14.1，切到 NEW 后为 15.4。NEW PLUS 有《SON OF SUN》原谱，ULTIMA 从 SUN 开始可查。全量日服表含当时在库但之后删除的歌曲。 [SEGA 版本年表](https://info-chunithm.sega.jp/5544/) · [PARADISE LOST 末批追加](https://info-chunithm.sega.jp/1019/)

510 条未核实记录都是等级 10／10+ 的 ADVANCED 或 EXPERT。仍可查成绩和等级，定数显示为未知，Rating 和 OP 计算使用已有定数。NEW 起低于等级 10 的常规定数采用该等级固定值，原始表里另有确切列值时优先采用。保留每条定数的来源类型。 [低等级定数规则](https://wikiwiki.jp/chunithmwiki/レーティング・OVER%20POWER)

## 来源和验证

版本清单来自 SEGA 存档，定数采用同版 Mainframe 原表、次版明确标注的旧版列、PARADISE LOST 定数表和匹配到同一谱面及等级的 LXNS 旧表。NEW 原先内置的 949 首落雪参考档案现由 1,022 首日服版末档案取代，原落雪文件仍保存在 v107 发行包。全量审核含原始文件摘要、补录 ID、身份匹配和待核实谱面明细。 [来源清单](docs/constant-archives/sources.json) · [档案核对](docs/validation/v119/legacy-archive-audit.json)

111 组回归通过。正式站应用版本和 JS／CSS 指纹与本地构建对应，五版日服曲库逐项对比通过，另核对了 PARADISE LOST 的国服和日服+删除曲两个入口。390px 移动端复查覆盖五版 B30、混合 B50、分类 OP、分数列表和计算器。

已部署到 `deepchuni.xyz`，Cloudflare 版本为 `391cb756-2cb2-4b48-9046-b78638e79c00`。发布内容为静态曲库与应用更新。 [回归结果](docs/validation/v119/test-results.json) · [线上接口验收](docs/validation/v119/online-check.json) · [线上移动端验收](docs/validation/v119/historical-production-browser.json) · [部署状态](DEPLOYMENT_STATUS.json)
