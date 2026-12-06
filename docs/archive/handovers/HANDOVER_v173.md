# DeepChuni v173 交接与验收记录

- **日期**：2026-12-01
- **上线版本**：`v173`（基线 `v172`）
- **生产 Worker Version ID**：`cb02a366-2048-4127-86b4-db40e25f2b1b`
- **回滚目标（v172）**：`cdca87e2-c2b6-4c7a-803c-b7ad5c2405dd`
- **三端运行包 SHA-256**：`0d459702356aeead30b2c900a91e5a53fdf4efd505fc473ff2dabe1792546073`
- **D1 数据库迁移**：无（保留全部现有账号、数据源、样本、待打清单与 QQ 绑定）

## 核心改动文件

- **别名数据与幂等构建管线**：
  - `data/aliases-base.json`：保留 `v172` 原始基线别名（974 首 / 1,888 条），保证构建幂等可复现。
  - `data/curated-aliases173.json`：人工核验的 488 首高辨识度别名（覆盖全部 109 首原低别名日服独有曲、全部 ≥14.5 高难曲、150+ 国服低别名经典曲与 55+ 经典删曲）。
  - `scripts/build-aliases173.mjs`：合并 `aliases-base.json` + `curated-aliases173.json` + maimai DX 多源共识别名（LXNS / YuzuChaN / Lingrottin，严格按曲名+曲师校验与噪音/舞萌黑话/ID 碰撞过滤）+ 清洗后的 CHUNITHM 社区别名 + WORLD'S END 传播 + `pinyin-pro` 全库简繁曲名与中文别名拼音索引生成。
  - `src/aliases.json`：`1,688` 首 / `5,600` 条别名（112.6 KiB raw / 43.5 KiB gzip）。
  - `src/pinyin.json`：`1,843` 首拼音与首字母索引（115.9 KiB raw / 44.6 KiB gzip）。
- **网页与 QQ 机器人搜索引擎升级**：
  - `src/domain.js`：新增 `KANJI_SIMP173`、`searchNorm173`、`searchTokens173`、`bestMatchedAlias173`（保留 `normalizedAliasText` 兼容 `CHUNIREC_SONG_IDS91`）。
  - `src/search104.js`：接入 `searchNorm173`、空格多词 AND 与 `aliasVersion173` 索引刷新。
  - `src/features.js`：新增 `aliasVersion173`，`/api/aliases?fast=1` 改为去重合并而非覆盖 `BUILTIN_JP_ALIASES`，加载完成同步刷新全部前端搜索缓存，并在 `detail(r)` 展示「常用别名」胶囊行。
  - `src/arcade-core151.js`：`getSongDirectory151` 缓存键纳入 `aliasVersion173`，`scoreSongQuery151` 改为 `Math.max` 综合打分 + 多词 AND，`createSongAutocomplete151` 展示当前命中的最佳别名并缩短防抖至 40ms。
  - `src/features105.js`：升级待打清单（含命中别名胶囊与精准排序）、B50 沙盒与自定义段位搜歌。
  - `src/evolution.js`：升级计算器快捷搜歌的相关性排序与命中别名胶囊。
  - `src/encyclopedia158.js`：修复 `buildSongAliasMap158()` 未读取浏览器 `aliasIndex`/`pinyinData` 的缺陷，并按 `aliasVersion173` 刷新乐曲情报与称号查询索引。
  - `src/community.js`：外部数据搜索接入 `searchNorm173` 与多词 AND。
  - `src/qqbot132.js`：`qq132Norm` 接入 `searchNorm173`，`qq132Search` 升级为 10 档精确排序（ID > 精确曲名 > 精确别名 > 前缀 > 精确拼音 > 子串 > 多词/曲师，并按最高 MAS 定数决胜）。
  - `src/polish164.css`：新增 `.detail-aliases173`、`.detail-alias-chip173`、`.todo-alias-pill173`、`.calc-alias-pill173` 亮暗主题样式。
  - `tests/qqbot132.mjs`：新增 14 项 `v173` 别名与跨区服搜歌回归测试。

## 验收结果

- `npm.cmd run dx:doctor` + `scripts/verify-release.mjs`：三端 SHA-256 一致、1996 曲绘完整、0 私有文件泄露。
- `tests/qqbot132.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs`：全部通过。
- Playwright 真实浏览器 E2E 与桌面 `1440×900` / 移动 `390×844` 明暗双主题截图验收：全部通过，零横向溢出与裁切。
- 线上双域名验活：`docs/validation/v173/online-check.json`（`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均为 `v173`，`/api/aliases?fast=1` 返回 1,688 首 / 5,600 条别名）。

## 已知限制与后续维护

- 后续日服新曲发布后，只需在 `data/curated-aliases173.json` 追加高辨识度别名并重新执行 `node scripts/build-aliases173.mjs` 即可幂等更新 `src/aliases.json` 与 `src/pinyin.json`。
- 纯数字别名如与现有曲目 ID 撞车（如 `321` 为 `ERIS` ID），构建脚本会自动屏蔽以保证 ID 查歌优先级不被劫持。
