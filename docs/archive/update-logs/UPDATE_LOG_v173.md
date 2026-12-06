# DeepChuni v173 更新日志

- **发布日期**：2026-12-01
- **基线版本**：v172 (`cdca87e2-c2b6-4c7a-803c-b7ad5c2405dd`)
- **生产 Worker Version ID**：`cb02a366-2048-4127-86b4-db40e25f2b1b`
- **三端运行包 SHA-256**：`0d459702356aeead30b2c900a91e5a53fdf4efd505fc473ff2dabe1792546073`
- **数据库迁移**：无 D1 结构迁移（零破坏、零停机）

---

## 本次变更内容

### 1. 曲库别名大幅扩充（含日服 / 国服未上线曲 + maimai DX 联动热门别名 + 低别名高辨识度补全）
- **扩充前 vs 扩充后**：
  - 覆盖曲目：`974` 首 → **`1,688` 首**（`+714` 首）
  - 别名总条数：`1,888` 条 → **`5,600` 条**（接近 **3 倍**，已覆盖曲目均配 **3.32** 个别名）
  - 日服独有 / 国服未上线曲（297 首）：**0 别名曲目由 126 首清零至 0 首（100% 覆盖）**，`3+` 别名曲目达 `160` 首
  - 高难 Boss 曲（定数 ≥ 14.5，454 首）：**0 别名曲目清零（100% 覆盖）**，`3+` 别名曲目达 `369` 首
  - 拼音/首字母索引（`src/pinyin.json`）：`464` 首 → **`1,843` 首**（**4 倍**），同时覆盖简体汉字曲名、全部中文别名拼音/首字母及英文多词缩写
- **maimai DX 曲库跨游戏精准匹配与热门别名导入**：
  - 拉取并交叉比对落雪 LXNS maimai DX 曲库/别名、YuzuChaN 舞萌热门别名库、Lingrottin 别名库及全量日服 maimai DX 曲库，严格按标准化曲名 + 曲师等价校验匹配 **650 首共有曲目**（排除同名异曲如 `ALIVE` / `Flower` 与 Remix 误匹配）。
  - 通过多源共识 + 排序权重为 **606 首** 曲目引入 **1,898 条** 热门干净别名（如 `B.B.K.K.B.K.K.` 的 `汉堡王`/`bass kick`/`bbkk`、`Altale` 的 `阿泰尔`/`机器人钓鱼`、`Oshama Scramble!` 的 `牛奶猫`、`バレリーコ` 的 `芭蕾舞者`、`アスノヨゾラ哨戒班` 的 `哨戒班`/`烧鸡班` 等），同时过滤舞萌专用谱面黑话（`白谱`/`紫谱`/`标谱`/`标*`/`DX*`/`绝赞`/`滑星`）、群聊刷屏梗、低俗词与纯数字曲目 ID 撞车词。
- **日服独有 / 国服未上线曲 & 低别名公认高辨识度别名补全**：
  - 新增可复现的整理配置 `data/curated-aliases173.json`、`data/aliases-base.json` 与幂等构建脚本 `scripts/build-aliases173.mjs`，覆盖 488 首日服 MATE/X-VERSE-X/VERSE 独有曲、高难 Boss 曲、国服经典曲与高人气删除曲（如 `PANDORA PARADOXXX` → `潘多拉`/`潘多拉悖论`/`ppp`、`μ3` → `u3`/`缪3`、`DESTRUCTION 3,2,1` → `毁灭321`/`豆荚`、`スパイダーダンス` → `蜘蛛舞`、`星界のプレアデス` → `星界昴宿`、`天天天国地獄国` → `天天天国`、`千本桜` → `千本樱`、`Marigold` → `金盏花`/`万寿菊`、`Xevel` → `白王`/`泽维尔`、`Opfer` → `祭品` 等）。
  - 自动将基础曲别名同步传播至对应 `8xxx` WORLD'S END 曲目（`+72` 首）。

### 2. 全端别名搜索提速与智能匹配升级（网页端 + QQ 机器人）
- **统一搜索引擎归一化 `searchNorm173`（网页 + Worker/QQ 共用）**：
  - 在 `src/domain.js` 新增 `searchNorm173`（保留 `normalizedAliasText` 兼容 `CHUNIREC_SONG_IDS91`），统一支持全半角 NFKC、大小写忽略、260+ 常见繁体/日文新字体汉字转简体（输入 `千本樱`/`苍空`/`最终鬼畜妹`/`轮回` 直接命中原曲）、片假名↔平假名折叠与标点符号宽松剥离。
- **别名拼音直搜 + 多关键词空格组合（AND）+ 精准排序**：
  - 支持直接输入中文别名拼音或首字母（如 `panduola` → `PANDORA PARADOXXX`、`waishen` → `Tru'nembra`、`guzheguang` → `Fracture Ray`）以及空格多词组合（如 `山茶花 黑魔法`、`山茶花 元宇宙`）。
  - 修复前端 `aliasIndex` 加载时覆盖 `BUILTIN_JP_ALIASES` 以及 `songDirCache152` / `todoSongCatalogCache166` 未感知别名刷新的缓存问题（改为去重合并 + `aliasVersion173` 失效机制）。
  - 重构 `scoreSongQuery151`（小游戏/查谱自动补全）、`todoSongTitleFastMatch166`（待打清单）、`setupCalculatorSongAutocomplete`（计算器）、`sbSearch105`/`ccSearch105`（沙盒/自定义段位）与 `qq132Search`（QQ 机器人 10 档精确排序）：改为 `Math.max` 综合评分，避免标题子串或曲师命中压过精确别名，精确别名稳定跃居首位。
  - 修复 `encyclopedia158.js`（乐曲情报 & 称号查询）原 `buildSongAliasMap158()` 未读取浏览器 `aliasIndex`/`pinyinData` 的缺陷，现在在乐曲情报与称号查询中也可直接搜 `阿泰尔`/`潘多拉` 等别名与拼音。
- **命中别名可视化提示**：
  - 小游戏自动补全（防抖从 80ms 降至 40ms）、待打清单选曲列表、计算器选曲列表统一通过 `bestMatchedAlias173` 优先展示**当前命中的别名胶囊**。
  - 乐曲详情弹窗新增紧凑的「常用别名」胶囊行（适配 11 套明暗主题与 390px 移动端折行）。

---

## 验证与线上核验

- **三端构建与产物核验**：`build.mjs`、`build-cloudflare.mjs`、`package-selfhost.mjs`、`validate-artifact.mjs`、`verify-release.mjs` 全部通过，三端 SHA-256 一致（`0d459702356aeead30b2c900a91e5a53fdf4efd505fc473ff2dabe1792546073`，压缩后体积 3.92 MiB）。
- **自动化回归测试**：
  - `tests/qqbot132.mjs` 全部通过（新增 14 项 `v173` maimai 联动别名、日服独有曲别名、中文别名拼音、简繁折叠与多词组合查歌断言）。
  - `tests/v151-arcade-charts-commands-browser.mjs` 全部通过。
  - `tests/v164-mega-upgrade-browser.mjs` 全部通过。
  - `v173` 真实浏览器 E2E 与 `1440×900` / `390×844` 明暗双主题截图验收全部通过（乐曲成绩、日服 MATE 搜索、歌曲详情常用别名、Wordle 自动补全、待打清单、乐曲情报、计算器）。
- **线上双域名验活**：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均返回 `v173`，`/api/aliases?fast=1` 返回 `1,688` 首 / `5,600` 条别名，`/api/pinyin` 返回 `1,843` 首，记录详见 `docs/validation/v173/online-check.json`。
