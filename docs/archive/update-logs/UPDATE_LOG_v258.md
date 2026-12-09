# DeepChuni v258 更新日志

- **版本**：`v258`（2026-12-09，基线 `v257` `f948242`，无 D1 迁移）
- **生产 Worker 版本**：`ee073489-e620-4ee5-9641-13edd9c2e159`
- **三端一致性 SHA-256**：`91dcfe104691fbc399ad9db5bc2aa487b6e10246e6526c5929bcb72ea93bdd4c`
- **R2 曲库清单修订**：`a54b69a385a0cb25`（已同步 `catalog-24000`、`deleted-songs-jp`、`region-availability164`、`history-snapshots`）

## 核心变更

1. **国服 Ver.CN1.40（2026-12-10）曲库立刻上线与解禁曲区分**
   - 对照公众号官方公告与落雪（LXNS）最新曲库接口，将 **15 首新普通曲 + 3 首新 WORLD'S END（`8308 M.L.V.G [跳☆4]`、`8309 ナイト・オブ・ナイツ [時☆3]`、`8310 MEGALOVANIA [避☆4]`）+ 10 张新 ULTIMA 黑谱（含解封 `76 luna blu` ULT）** 正式合入 `src/catalog-24000.json`（国服曲库总计 `1,483` 首：`1,428` 普通曲 + `55` WE），并将国服删曲 `2823 テトリス` 移入 `src/region-availability164.json` `cnDeletedIds`（`66` 首）。
   - 严格区分 **5 首直接游玩曲**（`2870 ソウルのピース`、`2852 オブソミート`、`2853 スーパーヒーロー`、`2862 スパイダーダンス`、`2895 夢と希望`，默认已解禁）与 **10 首需解禁课题/地图曲**（`2866 ナラク・オン・エア`、`2867 システム`、`2868 恋伯色`、`2869 OUTRAGE`、`2871 Idoratrize World`、`2872 Necromantic`、`2873 Galaxy Collapse`、`2874 はじまりの未来`、`2875 Worlders`、`2894 ずんだシェイキング`，默认 `defaultLocked: true`）；玩家同步或导入任一常规难度 `score > 950,000` 自动解禁，或在「未解禁谱面管理」手动勾选立即解禁。
   - 在 `src/domain.js`、`src/server.js`、`src/app.js`、`src/growth79-server.js` 提前激活 `cn-2026-12-10`（`effectiveAt = 2026-12-09 00:00+08:00`）并新增 `isCnScheduledDateActive253`，确保在保留官方 `release_date: '2026-12-10'` 显示的同时今日即刻生效。

2. **全曲库上线时间（`release_date`）100% 补齐，彻底消灭 `cg` 查歌卡横杠**
   - 交叉核验 ChuniSupport、Zetaraku、otoge-db、reiwa 及 CHUNITHM Wiki 全部 22 代 `楽曲一覧(追加日順)` 档案，全量补齐 `src/history-snapshots.json` 全 22 代（`10000`–`25000` 共补填 `11,137` 条）与 `src/deleted-songs-jp.json` 全 `282` 首日服删除曲的真实日服上线日期；同步更新 R2 `catalog-data/` 并为 `src/qqbot149.js` 查歌卡补充难度上线日期兜底。
   - 验证结果：国服 `1,483/1,483`、日服 22 代历史快照与现行 MATE `1,711/1,711`、删除曲库 `282/282` 均实现 **0 缺失上线日期**。

3. **替换全部 63 张官方 HDD 版本称号贴图 & 日服曲库版本进度开放 X-VERSE-X**
   - 从 `exported/01_称号/自定义图片称号/` 提取全部 **63 张**官方 HDD 称号贴图（精确裁剪顶层 `608×74` 全彩 RGBA 贴图并剥离底层 Unity 滤镜遮罩），高质量转为 WebP 替换 `src/assets/trophies/trophy-*.webp`（57 张）与 `src/assets/trophy-xverse*.webp`（X-VERSE `9715..9717` + X-VERSE-X `10510..10512` 共 6 张），在 `src/theme-assets.json` 补齐官方 ID 映射并将 `src/app.js` `themeURL` 版本号升至 `?v=258`。
   - `src/refactor-domain.js` 在日服曲库版本进度中开放 **`X-VERSE-X`（24500）**（国服保持至 `VERSE` 57 张，日服为 `63` 张）；`src/qqbot132.js` 同步支持 `版本称号 xvx` / `版本称号 x-verse-x`。

4. **放宽群体样本纳入口径（纳入全部 JSON 及非手动/非 CSV 数据源）**
   - 更新 `src/score-server.js` `sourceSampleEligible` 及 `src/server.js`、`src/features.js`、`src/features105.js`：除手动传分（`manual`）、`csv` 导入与重复账号/玩家去重外，全部数据源（含所有 `json` 数据源无论 `cn_arcade`/`hand`/`other` 归属标签、以及 `developer`/`partial` 数据源）均可自动纳入站内群体样本；保留用户主动撤回样本（`sample_opted_out`）与同玩家/同账号防重复去重机制。
   - `reconcileStaleDuplicateSamples153` 纳入 `direct` 去重并新增对存量合格未入样活跃源的自动回填；生产 D1 已将 11 个原受 `hand`/`other` 限制的存量 `json` 源同步更新为 `sample_eligible = 1`。

5. **去除「制作名片」配件数量上限**
   - 解除 `src/profile-card-art.js`（`PROFILE_CARD_LIMIT = Infinity`、移除 `.slice(0, 50)`）、`src/profile-card-maker.js`（解除添加/复制按钮数量禁用，计数胶囊改为 `N 项`）及 `src/server.js`（`sanitizeProfileCard236` 移除 `slice(0, 50)`，并将名片云端请求体上限提升至 `600 KB` / 序列化上限 `512 KB`）的 50 个配件数量限制。

## 验证与部署结果

- **构建与校验**：`build.mjs`、`build-cloudflare.mjs`、`validate-artifact.mjs`、`verify-release.mjs` 全部通过（三端 SHA-256 一致）。
- **自动化测试**：新增 `tests/v258-cn140-dates-trophies-samples-card.mjs` 并更新 `tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/version48.mjs`、`tests/v105_features.mjs`、`tests/qqbot132.mjs`、`tests/profile-card124-browser.mjs`、`tests/motion68-browser.mjs`、`tests/motion69-browser.mjs`；实跑 `v258`、`v180`、`version48`、`v105_features`、`qqbot132`、`render-perf-optimizations`、`v236-custom-card-export`、`bingo-studio-browser` 及真浏览器 62 配件/X-VERSE-X 608×74 贴图/Ver.CN1.40 验收全部通过。
- **线上部署**：Cloudflare Workers（`--keep-vars`）、R2 `catalog-data/`（`rev=a54b69a385a0cb25`）与 D1 存量 JSON 样本资格更新均已完成；推送 `main` 后将由 GitHub Actions 自动同步香港渲染节点静态贴图。
