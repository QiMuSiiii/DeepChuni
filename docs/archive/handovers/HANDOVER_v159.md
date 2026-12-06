# v159 乐曲情报与称号查询交接

## 版本和入口

接手时两端生产返回 v158。v159 通过原有工具箱「乐曲情报」「称号查询」以及乐曲成绩的「查看歌曲」提供本次数据。生产 Worker 为 `a6fc1c93-30c3-4f55-ab7f-49f5576c6f4d`，回滚版本为 v158 的 `e4526302-95aa-41a2-b686-5647262a1e6a`。本次仅发布应用和只读静态数据，未运行 D1 迁移。

## 乐曲数据

v158 有 1,700 条索引。旧生成流程漏读了 gzip 格式的历史曲库。v159 合并国服、历代快照与日服删除曲，建立 1,991 条索引，按 ID 提供 2,084 份详情。同曲另有普通版时，WE 可以按自身 ID 打开情报，浏览索引中只列普通版。新数据仍分成 20 份按需加载。

230 个 ID 使用既有 Wiki 逐页正文缓存。其余 1,854 个使用 FDShijing 公开归档的 CHUNITHM Wiki 资料。搜索目录和详情都能追溯到具体的来源页面。单独记录了 152 个经过复核的 Wiki 页面映射。使用区分大小写的曲名匹配，避免 DJ YOSHITAKA 的《FLOWER》与 ASTERISM 的《Flower》串条。中文节录按来源详略呈现，RemyWiki 补曲师、词作者、游戏版时长等资料。Wiki 标明的日服追加日期和曲库的收录日期在界面区分显示。后续 Wiki 的编辑需再次同步。

数据生成入口为 `scripts/build-song-intel158.mjs`、`scripts/rules/songIntelSources159.mjs` 和 `scripts/build-trophies158.mjs`。线上常规构建直接使用 `src/song-intel158.json` 和 `src/trophy-guide158.json`。重新采集时，Wiki 本地快照沿用 v158 的 `.work/wikiwiki-*`，RemyWiki 为 `.work/remywiki_songs158.json`。以下两项放到 `.work/baobao159/`。

| 文件 | 公开来源 | 本次 SHA-256 |
| --- | --- | --- |
| chuni_extra.json | [固定版本的曲目档案](https://raw.githubusercontent.com/Baobao-owo/Baobao-owo.github.io/8562d340d05c647e2e08fd1d31845fe5a5de0adf/source/_data/chuni_extra.json) | b8a0161ad3c9ecafbd24872fa553bbe98f1be3fb6377583a71c983113072e1df |
| published-list.json | [FDShijing 公开页面索引](https://baobao-owo.github.io/chuni-songs.json) | 7b4bb1cb3dd419a01556e1de829365404e166ac4944fb8d56e4192e6d5479efb |

## 称号数据

查询目录由 3,468 条整理为 2,264 条。生成时同时核对称号名、角色名、等级、原文条件和稀有度，移出 602 条 150 级白金、602 条 200 级虹色角色同名称号。「人生のパートナー」「真・神推し」以及彩绿 Phoenix Dress 另有取得条件，均保留。

白金分类中只有一条规则说明，可搜索角色名查看本资料确认的奖励。不同立绘分别计算。官方列出的例外及后续新增角色以世嘉公告为准。黑色筛选已移除。特殊分类显示 61 条现有图鉴记录，包括音击联动、KoP 大赛和开发团队称号，Phoenix Dress 以一条系列说明收录。版本制霸仍在原有专框分类。玩家已拥有称号和装备数据独立于本图鉴。[世嘉角色称号公告](https://info-chunithm.sega.jp/8226/) · [Wiki 特殊称号分类](https://wikiwiki.jp/chunithmwiki/称号一覧上部)

## 验证与部署

通过 `node tests/v159-encyclopedia.mjs` 核对全曲库 ID、分片、同名曲、角色奖励和等级通用称号。通过 `node tests/v159-encyclopedia-browser.mjs` 验证 390 × 844 Chrome 中的白金角色搜索、虹色与特殊分类，以及从乐曲情报跳转到成绩详情。

生产主域名通过同一组 Chrome 操作复测（追加参数 `--production`）。主域名与 workers.dev 各自的版本信息、称号表、乐曲索引和全部 20 份详情与本地核对一致。

本次样式版本与 v158 一致，为 `d091ad3923148d5b`。三个运行产物的 SHA-256 为 `c704b9c670860ae1cef3a8fa257a2efdbc0963492a0bc82af72b34b6be601d53`。发布使用现有 Cloudflare 配置及 `--keep-vars`。[构建校验](docs/validation/v159/build-verification.json) · [双域名数据校验](docs/validation/v159/online-check.json)
