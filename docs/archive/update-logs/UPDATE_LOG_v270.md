# v270 更新日志 · 核对国服 NET 同步值，移除临时诊断样本

日期：2026-12-10，基线：v269

## 变更

- **修复：国服 NET 底板误判**。直连代理按 v269 部署后，NET 同步取到了超越之力（117,779.40，99.27%）和最终游玩时间，但底板被识别成「铂」，而玩家 NET 主页实际是无底板（新曲上线后掉了，落雪的铂底是 4 天前的旧数据）。底板正则 `player_data_right…(rainbow|platina|gold|silver)` / `rating_(…)` 在国服页面上匹配到了别的东西。
  - 在写准之前，直连的 NET 底板一律记为未知：解析结果不写入 `player.net.board` 和 `player.rating_possession`，`syncedPlayerStats` 也忽略已存的 NET 底板。主页和排行榜改用计算底板；NET 同步的 OP 与 OP% 照常显示。
  - 诊断改为每次直连同步都保存 NET 主页玩家块（`meta.netHomeSample268`），并记录底板正则匹配到的那段文字（`meta.netBoardMatch270`），仅数据源本人可见，用于写准底板解析；写准后移除。
- 文档：`docs/GAME_RULES.md` 注明直连 NET 底板暂不采用。

## 验证

`tests/v267-synced-op.mjs` 新增误判场景断言（底板不被采用、匹配位置与样本已保存），并把直连同步底板改为断言为未知。

## 部署

合并后由 GitHub Actions 自动部署；代理无改动。

## 已知限制

需要玩家再直连同步一次，才能拿到样本、写准底板；在此之前直连玩家的底板显示计算值。
