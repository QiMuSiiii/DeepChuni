# DeepChuni v113 更新日志

2026-11-21。基于线上 v112。

- 个人主页将「上次读取」放在同步按钮右下方，与左侧 B30／N20 摘要共用一行。窄屏摘要显示分表数量，快捷同步优先提示与读取时间同行并使用闪电图标。
- 装备角色 RANK 默认隐藏。可以在「编辑资料」中勾选「显示角色等级」并保存。设置随玩家档案保存，有角色等级数据时在名片显示。

## 验证与部署

- 109 组回归全部通过。隔离档案验证了默认隐藏、勾选显示、刷新后保留以及取消显示。两套主题各验证六种宽度，320px 宽度仍能显示完整读取时间。390px 的同一测试档案中，名片从 394px 缩至 350px。 [回归记录](docs/validation/v113/test-results.json) · [浏览器验证](docs/validation/v113/priority-browser.json)
- 已发布 `deepchuni.xyz`。Cloudflare 版本为 `25d14fc6-48a8-47e2-9b3b-5fda83397cd7`，正式站在 320px、390px、1440px 验证时间对齐和显示开关。 [线上验收](docs/validation/v113/online-check.json)
- 档案设置使用现有数据表与私有图片存储。 [Cloudflare 部署](docs/deployment/CLOUDFLARE_v113.md) · [独立部署](docs/deployment/STANDALONE_v113.md)
