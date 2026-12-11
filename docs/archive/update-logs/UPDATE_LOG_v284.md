# v284 更新日志 · 同分段等级筛选移除 WE 选项

日期：2026-12-11，基线：v283

## 变更

- 「同分段数据对比」从等级筛选选项中过滤 WORLD'S END（如「止☆1」「狂☆5」）。常规等级沿用原有排序和去重逻辑。

## 验证

- 浏览器回归通过，覆盖混合谱面数据、本站和外部数据标签页，以及六种视口的等级筛选。
- `v105_features`、`v106_samples`、`radar-export129`、三端构建、`validate`、`verify-release`、`dx:doctor` 通过。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。无 D1 迁移。

## 已知限制

- 本次范围为同分段数据对比的等级选项。
