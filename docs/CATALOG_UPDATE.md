# 曲库更新手册（国服 / 国际服 / 日服）

所有曲库更新使用同一个入口 `scripts/catalog-update.mjs`。不加 `--write` 时只比对和报告差异，不改任何文件。

## 生效时间

| 区服 | 生效时间 | 实现 |
|---|---|---|
| 国服 | 公告日期 07:00（UTC+8） | `src/releases.json` 中的 `cn` 条目，可提前录入 |
| 国际服 | 公告日期 07:00（JST，即 UTC+8 06:00） | `src/releases.json` 中的 `intl` 条目 |
| 日服 | 无法与官方同步，导入数据后立即生效 | 不需要发布条目 |

时间规则写在 `src/domain.js` 的 `REGION_PROFILES.*.release` 中，由 `regionReleaseTime` / `releaseVisible` / `activeReleases` / `releaseEpoch` 计算。不要在其他文件里另写 07:00 判断。

## 发布条目（`src/releases.json`）

```json
{
  "region": "cn",
  "id": "cn-2026-12-10",
  "title": "Ver.CN1.40",
  "date": "2026-12-10",
  "visibleFrom": "2026-12-09T00:00:00+08:00",
  "addSongs": [{"id": 2870}, {"id": 2866, "defaultLocked": true, "lockReason": "VERSE ep. AMAZON 课题曲解禁"}],
  "addCharts": [{"id": 76, "difficulty": 4}],
  "removeSongs": [2823]
}
```

- `visibleFrom`（可选）：从这个时间起，新内容出现在曲库中，但在 `date` 当天 07:00 前不计入 OP、Rating 和底板。
- `defaultLocked`：地图或连扉解禁的曲目。玩家任一普通难度分数超过 950,000 后自动解禁，也可以在「未解禁谱面管理」中手动设置。必须写 `lockReason`。
- `removeSongs`：从 `date` 起移入删除曲。分子和分母同时扣除。
- 构建时 `scripts/compose.mjs` 会把这个文件注入 `src/domain.js`。修改后需要构建并部署。

## 国服流程（重点）

1. 公告发布后，按官方曲目列表在 `src/releases.json` 中添加条目（新曲、旧曲新增 ULTIMA、删除曲、需要解禁的曲目）。新曲数据来自日服存档；国服未公开的定数留空，不借用其他版本的值。
2. 检查条目：
   ```bash
   node scripts/catalog-update.mjs --check
   ```
3. 落雪更新国服曲目接口后，比对并写入：
   ```bash
   node scripts/catalog-update.mjs --region cn --from lxns-song-list.json
   node scripts/catalog-update.mjs --region cn --from lxns-song-list.json --write
   ```
   如果更新前还没有发布条目，加 `--date YYYY-MM-DD`，脚本会追加一条草稿，再手动补上 `title` 和解禁原因。
4. 运行 `npm run build` 和曲库相关测试，提 PR 由 CI 跑完整回归。CI 通过并取得授权后，把数据同步到 R2（`node scripts/sync-r2-catalog223.mjs`，会直接更新线上曲库），再合并 PR 自动部署。
5. 到点后的处理是自动的：每小时的定时任务（UTC 整点，国服 07:00 对应 23:00 UTC）检测到 `releaseEpoch` 变化后（部署后首次运行只记录当前纪元，不改数据），分批重算所有已验证数据源的 `cnOp / cnOpMax / cnOpPct / cnRating / earnedBoard`（`recomputeAfterRelease265`），然后重建排行榜。进度记录在 R2 `ops/release-recompute265.json`。也可以用 `POST /api/admin/console/op/repair` 手动分批重算。

## 国际服

```bash
node scripts/catalog-update.mjs --region intl --from https://chunithm.sega.com/assets/data/music.json --version 25000 --date 2026-10-22
node scripts/catalog-update.mjs --region intl --from https://chunithm.sega.com/assets/data/music.json --version 25000 --date 2026-10-22 --write
```

以 SEGA 国际服官网的 `music.json` 为在库依据。命令核对游戏版本、常规谱面等级和 WORLD'S END 标签，将普通曲、ULTIMA 和 WORLD'S END 名单写入 `src/region-availability164.json`。遇到档案缺曲或等级不符时先核实谱面资料。定数仍来自已核实的同版档案。

`--version` 使用对应的日版定数档案编号，`--date` 使用国际服公告的最近加歌日期。省略参数时沿用已记录的版本和日期。发布后，旧 R2 名单不能覆盖核验日期更新的内置国际服快照。

## 日服

MATE PLUS 同一版本内只新增普通曲或给旧曲追加 ULTIMA 时，使用公告的实装日期。目录内放 [SEGA 曲目表](https://chunithm.sega.jp/storage/json/music.json) 保存为 `official-music.json`，以及 [ChuniSupport 曲目数据](https://static.chunisupport.net/v1/songs.json) 保存为 `support.json`。

```bash
node scripts/catalog-update.mjs --region jp --from .work/jp-20261224 --date 2026-12-24
node scripts/catalog-update.mjs --region jp --from .work/jp-20261224 --date 2026-12-24 --write
```

先核对差异，特别是旧曲追加 ULTIMA 的日期需查官方公告。此模式只更新 25500 定数档案及来源清单，遇到删曲、等级变更或 WE 变动会中止。另行补齐曲绘、别名、乐曲情报和站外统计映射。缺少依据的物量、谱师或定数留空。

旧版 MATE 刷新流程用于复核已有曲目，不能导入新增曲目。

```bash
node scripts/catalog-update.mjs --region jp --from .work/<dir>
```

目录内放 `official-music.json`（SEGA 官方）、`otoge-music.json`（otoge-db）和 `songs11.json`。由 `scripts/refresh-mate162.mjs` 执行刷新。

日服默认定数档案已升级至 MATE PLUS（25500），包含全曲库定数变更与 MATE PLUS 新曲。

## 管理员预览

管理员可以在只读曲库接口上加 `?asOf=<ISO 时间>` 查看某个时刻的曲库，例如 `/api/catalog/query?region=cn&constantVersion=24527&asOf=2026-12-10T07:00:00%2B08:00`。预览结果不缓存，也不会写入数据或排行榜。
