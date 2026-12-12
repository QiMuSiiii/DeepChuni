# v294 更新日志 · 乐曲成绩最近游玩（支持同谱面重复记录）、落雪与直连游玩记录读取及直连写回落雪查分器

日期：2026-12-12，基线：v293（`fff4b84`）

## 变更

1. **「乐曲成绩」新增「最近游玩」固定分段标签（位于「删除曲目」右侧）**
   - `src/refactor.js`、`src/features107.js`：将分段栏顺序固定为 `全部成绩 | B50 | 删除曲目 | 最近游玩`，且不再在无缓存时隐藏「最近游玩」；切入「最近游玩」时自动隐藏 OP / 未游玩 / 删除曲等非必要筛选面板，首屏直接展示最近游玩列表与搜索框。
   - `src/app.js`、`src/refactor.js`、`src/features.js`、`src/evolution.js`、`src/features105.js`、`src/features107.js`、`src/unslop155.css`：彻底修复旧版以 `id:level_index` 映射卡片导致同曲同谱面重复记录串分/错位的问题，改为按渲染切片数组 `cardsRoot.__sliceRows[rowIndex]` 精确绑定；同一曲目同一谱面可多次出现，每张卡片准确显示当次游玩分数、游玩时间与 `T1–T4` 轨次徽章，点击打开对应单次游玩的独立详情。
2. **落雪 `recent` 读取补强**
   - `src/lxns79-server.js`、`src/growth79-server.js`、`src/refactor-domain.js`：由于落雪个人 / OAuth 接口无 `/api/v0/user/chunithm/player/recents`，读取失败时自动使用站点开发者令牌回退调用 `GET /api/v0/chunithm/player/{friend_code}/recents`（并将超时提升至 5s/6s），保留全部重复游玩条目与 `WORLD'S END` / `AJC` 信息；若玩家在落雪侧关闭第三方读取则标记 `third_party_disabled` 并给出清晰指引。
3. **DeepChuni 直连读取游玩记录（`playlog`）**
   - `src/direct-sync224.js`：新增 `parseDirectPlayTime224`、`parseChunithmPlaylogHtml224` 与 `normalizeDirectRecents224`（不按谱面去重，保留最多 50 条最近游玩，兼容 HTML 上传、书签脚本、本机同步器与云端代理结构化 JSON），落库至 `payload.recents` 与 `meta.recentsStatus`。
   - `src/features.js`、`tools/deepchuni-cloud-proxy/parser.go`、`tools/deepchuni-cloud-proxy/scraper.go`、`tools/deepchuni-sync/collector.js`：同步增加 `/mobile/record/playlog/` 与 `/mobile/home/playerData/` 抓取与解析。
4. **直连成绩写回落雪查分器（设置开关 + 增量 `write_player` OAuth 授权）**
   - `src/lxns79-server.js`、`src/server.js`、`src/direct-sync224.js`：支持 `/api/oauth/lxns/start` 传入 `write: true` 发起包含 `write_player` 的增量授权（保留默认登录/只读授权最小权限，不影响老用户与既有 OAuth 契约）；新增 `lxnsWriteBackStatusForUser` 与 `lxnsWriteBackDirectSync`，在直连同步开启 `syncWriteLxns` 后自动校验「国服 (`region==='cn'`) + 好友码一致」防串号，随后将成绩写回落雪（`POST /api/v0/user/chunithm/player/scores`）并附带写回 `playerData` / `playlog` HTML（`POST /api/v0/user/chunithm/player/html`）；写回失败不阻塞直连本地保存。
   - `src/page.html`、`src/features.js`、`src/core-polish198.css`：在「绑定数据源 → DeepChuni 直连」中增加「同步到落雪查分器」勾选框与状态提示条（已就绪 / 一键补授权落雪写入权限）。

## 验证

- `npm run build:cloudflare && npm run package:selfhost && node scripts/verify-release.mjs`：通过（三端 SHA-256 一致：`8e35f2b93c33f0100b961f5bc67d677f1b0fd9946ebf920cb24cba8b779d5edb`，1996 张曲绘一致，无 D1 新迁移）。
- `node scripts/debt-check.mjs`：通过（`versionedFiles` 335、`cssImportant` 19141、`cssNotIdHack` 11169、`testExclusions` 34、`frontendOverrides` 59，结构债务零增加）。
- `npm run dx:doctor`：通过（`appRev=bf8b8ce619e8f35d`，`cssRev=f4217d88a1ba3ced`）。
- 自动化测试：126/126 单元测试（含 `lxns79.mjs`、`auth93.mjs`、`upgrade16.mjs`、`api-golden.mjs`）全部通过；新增端到端浏览器回归测试 `tests/recent-plays-lxns-writeback-browser.mjs` 及 `tests/scorecard-compact-browser.mjs` 全部通过（涵盖 6 组横竖屏视口零溢出、同谱面重复记录独立点击详情、落雪开发者回退与 `write_player` 防串号校验）。

## 部署

- 双端同步部署：GitHub `QiMuSiiii/DeepChuni` `main` + Cloudflare Workers 生产环境（`--keep-vars`）。无 D1 迁移。

## 已知限制

- `tools/deepchuni-cloud-proxy/` 与 `tools/deepchuni-sync/` 的源码已同步更新游玩记录抓取逻辑；线上 `proxy.deepchuni.xyz` 宿主机需重新编译重启 Go 服务后，手机微信直连才会抓取 `playlog` 与 `playerData` HTML（更新前手机直连已可立即通过服务端 JSON 接口将全部最佳成绩写回落雪）。
- 落雪 OAuth 写入功能需确保落雪开发者后台已开启「写入玩家数据」权限；若落雪用户此前仅授予了只读权限，需在直连设置中点击一次「授权落雪写入权限」完成增量升级（个人 API 密钥绑定用户无需重授权）。
