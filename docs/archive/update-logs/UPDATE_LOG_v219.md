# DeepChuni v219 更新日志

- **发布日期**：2026-12-05
- **线上版本**：`v219`
- **数据库迁移**：无（0 D1 迁移）

## 更新内容

### 「今日出勤战报」MVP 改为单曲 Rating 最高
- 变更前：MVP 取战报列表排序后的第一项，实际是「单曲 Rating 增幅最大 / OP 增幅最大」的谱面。
- 变更后：MVP 取最近一次同步记录中**单曲 Rating（`rating`）最高**的谱面；同 Rating 时按定数、分数降序。
- 同步覆盖：
  - 网页战报列表中的 `★` 标记改为标记真正的 MVP（不再固定第一项）；
  - 1080px 竖版打卡图顶部 Spotlight 使用同一 MVP；
  - 实时同步 diff（`captureSyncDiff198`）与云端最新快照（`buildAttendanceFromSnapshot198`）两条路径口径一致；
  - 模拟推新与概览模式同样按最高单曲 Rating 选择 MVP。

## 验证

- `tests/v219-attendance-mvp-latest-sync.mjs`：
  - 服务端 `kind=latest` 契约通过；
  - 8 张最新记录谱面完整进入战报；
  - 断言 `★` 标记对应 `rating(constant, score)` 最高的谱面（测试中为定数 14.5 的 `初音ミクの消失`，而非列表第一项）；
  - 1080px 长图正常生成；
  - 工具箱称号查询/乐曲情报仍各 1 条。
- `verify-release.mjs` 三端一致。

## 已知限制

- 无新增数据/迁移；战报仍只统计最近一次同步记录，首次基线不计新增。
