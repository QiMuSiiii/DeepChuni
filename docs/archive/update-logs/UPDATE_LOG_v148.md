# v148 · 恢复手机谱面筛选排版

2026-11-25。接续 v147，将「乐曲成绩」和「分类 OP」的手机筛选栏恢复为 v146 的布局、按钮尺寸、间距和主题配色。修复开启筛选时底部露出页面，以及滑到面板边缘时背景跟着滚动的问题。关闭筛选或切换页面、桌面宽度后可继续滚动。

Chrome 手机仿真在 320px 和 390px 下核对了九套主题的原版布局与触摸滚动。全量回归 **134/134**。实体手机及 iOS Safari 待实测。

三端运行时核对一致，已部署 Cloudflare Worker `0a4de09a-bf79-4e66-8eff-948cd65a67f8`。正式域名和 Workers 域名通过版本、主页和健康检查，正式域名通过 Chrome 手机仿真验收。回滚版本为 v147 的 `ff66299e-9158-4d52-8ff2-5532a10ed80f`。无需 D1 迁移或 R2 操作。

[构建核对](docs/validation/v148/build-verification.json) · [回归记录](docs/validation/v148/test-results.json) · [线上验收](docs/validation/v148/online-check.json)
