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

2026-12-10T12:18:19Z 经 PR 合并（`6fa9e1e`），GitHub Actions 自动部署成功（run 48543638452）：生产 Worker `54ee2861-073a-4a57-b044-3921c4e5c9c2`，回滚目标 `f42dfef5-310a-4016-a7e1-1fb6ffa36a0b`。两个域名 `/healthz` 正常、`/api/build` 为 v270。同一提交在 2026-12-10T12:29:57Z 又被手动触发部署一次（workflow_dispatch，run 48545745261），当前 Worker `9d21dc82-c0bc-4757-ac2d-9cd5c431d41b`。

## 已知限制

需要玩家再直连同步一次，才能拿到样本、写准底板；在此之前直连玩家的底板显示计算值。
