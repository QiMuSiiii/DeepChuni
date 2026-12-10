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
4. 运行 `npm run build`、`npm test`，把数据同步到 R2（`node scripts/sync-r2-catalog223.mjs`），然后部署。
5. 到点后的处理是自动的：每小时的定时任务（UTC 整点，国服 07:00 对应 23:00 UTC）检测到 `releaseEpoch` 变化后（部署后首次运行只记录当前纪元，不改数据），分批重算所有已验证数据源的 `cnOp / cnOpMax / cnOpPct / cnRating / earnedBoard`（`recomputeAfterRelease265`），然后重建排行榜。进度记录在 R2 `ops/release-recompute265.json`。也可以用 `POST /api/admin/console/op/repair` 手动分批重算。

## 国际服

```bash
node scripts/catalog-update.mjs --region intl --from music-ex-intl.json
node scripts/catalog-update.mjs --region intl --from music-ex-intl.json --write
```

数据源为 otoge-db `chunithm/data/music-ex-intl.json`，写入 `src/region-availability164.json`。需要提前录入的更新，在 `src/releases.json` 中添加 `"region": "intl"` 条目。

## 日服

```bash
node scripts/catalog-update.mjs --region jp --from .work/<dir>
```

目录内放 `official-music.json`（SEGA 官方）、`otoge-music.json`（otoge-db）和 `songs11.json`。由 `scripts/refresh-mate162.mjs` 执行刷新。

## 管理员预览

管理员可以在只读曲库接口上加 `?asOf=<ISO 时间>` 查看某个时刻的曲库，例如 `/api/catalog/query?region=cn&constantVersion=24527&asOf=2026-12-10T07:00:00%2B08:00`。预览结果不缓存，也不会写入数据或排行榜。
