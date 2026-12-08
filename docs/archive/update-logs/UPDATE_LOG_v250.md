# DeepChuni v250 更新日志（修复外部统计搜不出 MATE 曲目）

日期：2026-12-09  
基线：`v249`（`7fe2080`）  
生产 Worker：`af3296d3-bccf-4b6a-a17c-81465d47f21e`（回滚 v249 `d1a137ae-47d6-4cc8-bd1c-b4b80b1d2ce5`）  
三端 SHA-256：`3d43b70920fb0fce14ba7ecfaabd825ffd4fbad3e728984370383c064f2ef814`  
D1 迁移：无

## 问题根因

1. **chunirec 源站尚未收录 MATE 曲目**：实测 `https://chunirec.net/stat/records/{mas,ult,exp}` 目前仍不包含 CHUNITHM MATE 新增曲目。
2. **ChuniSupport 外部统计快照遗漏 MATE 曲与最新映射**：
   - `src/chunisupport-snapshot.json` 最初仅基于旧版 chunirec BEST 表采集了 512 张谱面（含 0 首 MATE 曲）；
   - v221 虽已内置包含全部 82 首 MATE 曲的 `src/chunisupport-extra221.json`（281 张谱面），但此前仅被拟合定数模块读取，未接入 `src/server.js` 的 `embeddedChunisupportSnapshot108()` / `chunisupportBand107()`；
   - `src/chunisupport-map.json` 停留在 `2026-11-20`（1,702 首），缺失 `3078 星界のプレアデス`、`3018 PEACE BREAKER`、`3076~3084` 共 9 首 MATE 曲映射。
3. **前端在国服曲库下缺少日服独有曲元信息与检索 `id`**：
   - `src/community.js` 在默认国服曲库下查不到日服独有曲时退化为 `曲目 #ID`，且 `searchMatch` 兜底对象漏传 `id`，导致别名与拼音检索失效。

## 核心改动

- **同步 ChuniSupport 映射至全量 1,711 首 / 6,958 谱**（`src/chunisupport-map.json`）：100% 覆盖日服 `25000` MATE 全部 82 首新曲及确认定数。
- **服务端合并 `CHUNISUPPORT_EXTRA221` 并附带曲目元信息**（`src/server.js`、`src/chunisupport-refresh130.js`）：
  - `embeddedChunisupportSnapshot108()` 合并 `CHUNISUPPORT_EXTRA221`，外部统计 ChuniSupport 谱面池由 `512 → 793` 张，覆盖全部 `82/82` 首 MATE 曲（含全部 MAS/ULT 及 EXP ≥ 12），每日自动刷新配额槽扩至 `10` 批保持持续更新；
  - `chunisupportBand107()` 缓存并附带 `25000` 日服曲库 `title / level / artist / note_designer`，并在 `/api/community/chunisupport` ETag 加入谱面数与版本号，避免旧缓存残留。
- **前端跨曲库检索与详情直开**（`src/community.js`）：
  - `joinedExternalRows()` 优先采用服务端曲目元信息与按曲名跨源归并；
  - `externalRows108()` 为 `searchMatch` 兜底对象补齐 `id: r.id`，使别名/拼音搜索在国服曲库下同样可搜出 MATE 曲；
  - `renderExternalTable108()` 支持在国服曲库下点击 MATE 曲目时按需加载日服 `25000` 曲库直开歌曲详情弹窗。

## 验证结果

- `tests/v250-external-mate-search.mjs`：通过（`793` 谱 / `82/82` MATE 全覆盖，国/日服曲库曲名与拼音检索及详情弹窗全绿）。
- `tests/chunisupport107.mjs`、`tests/chunisupport-refresh130.mjs`、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/v228-loadmore-and-openapi.mjs`、`tests/v221-fitted-refresh.mjs`、`tests/radar-export129.mjs`、`tests/profile-leaderboard130-browser.mjs`：全部通过。
- 双域名线上验收（`docs/validation/v250/online-check.json`）：`deepchuni.xyz` 与 `deepchuni.qimusi.workers.dev` 均返回 `v250`、`793` 张谱面、`82/82` 首 MATE 曲、`3078:4 星界のプレアデス (15.6)`、`3069:3 狂命 (15.2)` 及单曲接口 HTTP 200。

## 已知说明

- 若用户在外部统计中手动将数据源切至纯 `chunirec`，因 `chunirec.net` 源站自身尚未发布 MATE 曲统计，需使用默认的 `混合统计` 或 `ChuniSupport` 查看 MATE 曲目。
