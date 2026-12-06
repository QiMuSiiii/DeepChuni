# DeepChuni v128 交接

2026-11-22。从本地 v127 接续。v126 交接介绍了名片素材、分表导出和站外统计重构。v127 的更新日志及运行文件确认了跨服底板、站外累计评级、推分工具与 PARADISE LOST 窄屏导航的后续修改。使用旧的 v126 根目录部署记录判断当前源码会漏掉这些变更。

## 代码入口

- 站外统计在 `src/community.js`。当前档案谱面和曲库对象决定索引是否可复用。更换统计来源或分段后重新合并数据，改变排序或筛选后重新计算视图。搜索期间会重新匹配后来加载的别名。
- 站内统计在 `src/features.js`。统计响应及档案曲库变更时重建统计列表。站内、站外的全部模式共用按 40 条追加的渲染方法，按钮也可通过键盘操作。CSV 使用完整数据集。
- 分类 OP、版本称号与排行榜称号滚动测量分别见 `src/refactor.js` 和 `src/features107.js`。保留独立计算理论上限的原有规则。实时可改的谱面行走即时称号判定路径；已派生的成绩快照才复用判定。
- 在 `src/design-system114.css` 末尾维护本批三主题标题、控件及手机面板样式。可见特效、降低动态效果与可视范围监听分别见 `src/performance85.js`、`src/motion89.js` 与主题控制器。

## 验证与发布

本地回归、延迟与滚动测试、三主题截图见 `docs/validation/v128/`。按 [独立部署说明](docs/deployment/STANDALONE_v128.md) 可重建发布文件。性能对照使用真实 v127 构建作为基线，其 SHA-256 为 `4408c745c0e5b72c2b87d9205aef972c11cc1e4134c6241300577e9f739f4ab2`。将该文件路径赋给 `DEEPCHUNI_BASELINE_RUNTIME`，运行 `node tests/experience128-browser.mjs --compare` 可复测。

本次已生成 Cloudflare 和独立运行文件，并已发布至正式站 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Version ID `258e0ba8-26c0-4a7d-991b-ab91a9ae65d8`，三端 SHA-256 `3ca2561f048ee5ad649f29db35b2b4402dd92be5f932c6811f97365b1f261741`）。浏览器测试使用本机 Chrome 和线上生产环境核验，手机 QQ 与 Android WebView 真机帧率仍可按需补测。
