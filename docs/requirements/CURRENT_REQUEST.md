# 当前需求记录（v276）

- 基于 GitHub 最新正式版本交接，增加 OP 总分／百分比排序、站内统计谱面详情、按区服活跃曲库每日拟合、后台成绩多字段搜索与身份大头头像。验证后同步 GitHub 和 Cloudflare。[v276 更新日志](../archive/update-logs/UPDATE_LOG_v276.md)

# 当前需求记录（v220 · 已交付上线）

- **日期**：2026-12-05
- **需求**：把官方 QQ 机器人的全部功能通过 NapCat + NoneBot 合作方网关提供，支持文字与图片出图。
- **交付状态**：已完成并部署 `v220`（无 D1 迁移）。详见 [v220 更新日志](../../UPDATE_LOG_v220.md)、[v220 交接](../../HANDOVER_v220.md) 与 [合作方 API](../PARTNER_NAPCAT_API.md)。

# 当前需求记录（v216 · 已交付上线）

- **日期**：2026-12-04
- **需求**：(1) 参考 `https://github.com/unknnownnn003/chuni-const` 补全全部歌曲全部 22 个版本定数（新增 `para / crys / amz / star / air+ / air / ori+ / ori`），更新全代定数轨迹并补全所有缺失定数；(2) 设计高效简洁的 22 代定数展示 UI（避免冗长一长条）；(3) 将 `avatar-fullbody` 中全部 2,523 张高清全身立绘补充入库并部署上线。
- **交付状态**：已通过全量专项与回归验收、`verify-release.mjs` 三端校验与双域名实测并部署上线 `v216`（生产 Worker `01945a86-e52d-4600-8810-7e426af45e3f`，三端 SHA-256 `e4d149271028eebd7ed0688ebff33c029f711d6aee9796786c2a5b0d0935dd82`，无 D1 迁移）。详见 [v216 更新日志](../../UPDATE_LOG_v216.md) 与 [v216 交接](../../HANDOVER_v216.md)。
