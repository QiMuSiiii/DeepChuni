# v280 更新日志 · 国际服 MATE 曲库校准与日服 MATE PLUS 占位

日期：2026-12-11，基线：v279

## 变更

- 截至 2026-12-11，国际服官方最新大版本为 2026-10-22 上线的 MATE。本版核对全部官方在库条目，补齐 29 首缺曲，其中 27 首为 MATE 曲目，另两首为《ひつぎとふたご》和《トレジャーガーデン》。54 首已下架曲转入删除曲。
- 国际服当前 1,591 首普通曲、6,470 张常规谱面，其中 ULTIMA 106 张，另有 61 张 WORLD'S END。按官方难度名单筛选，复用已有谱面定数、物量与谱师记录。
- 日服「收录版本」添加 MATE PLUS（25500）空分类。日服仍按 MATE 档案计算 Rating 与 OP。
- 国际服此次更新经 SEGA [官方曲库](https://chunithm.sega.com/music/)与 [10 月 22 日更新公告](https://info-chunithm.sega.com/4356/)核验。日服版本见 [SEGA MATE PLUS 上线公告](https://www.sega.jp/topics/detail/261210_3/)。

## 验证

- 与官方 JSON 比对所有普通曲、ULTIMA 和 WORLD'S END，并运行曲库更新脚本和更新前后差异检查。
- 本地三端构建、`validate`、`verify-release`、`dx:doctor` 通过。
- 专项测试覆盖国际服完整曲库、R2 旧快照回退及日服空筛选，六种视口通过。

## 部署

- 发布以 GitHub `main` 的 Auto Deploy Production 记录为准。无 D1 迁移。

## 已知限制

- 官方公开在库数据提供显示等级与难度名单。内部定数沿用已核验的 MATE 档案。MATE PLUS 定数和新曲待后续导入。
