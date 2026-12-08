# DeepChuni v241 更新日志

2026-12-08（基于 GitHub `main` `v240` `be0c49e`，无 D1 迁移）

## 极简清爽皮肤（落雪 / Mantine AppShell 风格全面重构）

- **彻底移除顶部与侧边角色卡片**：在极简清爽皮肤（`[data-ui-style="clean"]`）下全面隐藏 `#sidebar > .mascot-panel` 与旧侧栏护照卡（并在首屏核心 CSS `src/core-polish198.css` 加首字节零闪烁守卫），彻底消除移动端顶部角色占位空框与桌面端大块立绘干扰。
- **新增落雪同款左侧导航栏与移动端滑出抽屉**：
  - 桌面端（`≥1024px`）采用全宽 `56px` 顶栏 + 固定 `256px` 左侧菜单栏（将真实 `nav.tabs` 无克隆、零 `MutationObserver` 迁入侧栏），8 个主页面（`个人主页 / 乐曲成绩 / 分类 OP / 收藏品进度 / 统计数据 / 计算器 / 排行榜 / 小游戏`）配 Tabler 线条图标与 Mantine 浅蓝高亮，下方直达 6 项高频工具（`自定义分表 / 推 Rating 建议 / 补 OP 建议 / 待打清单 / 导出成绩图 / 全部工具箱`），底部固定 `切换玩家 / 许愿箱 / 帮助文档`、`浅色 / 深色 / 自动` 与 `切回街机主题`。
  - 移动端（`≤1023px`）顶栏收口为单行 `54px`（`☰` 抽屉按钮 + 图标 + `DeepChuni` + 铃铛 + 浅/深切换图标 + 账号，零省略号、零双行堆叠）；点击 `☰` 滑出左侧导航抽屉，点选任意页面/工具自动关闭并平滑跳转。
  - 切回经典街机 11 主题时完整无损还原 `nav.tabs`、`#skinQuickBar200`、角色立绘卡与品牌标题。
- **页面层级简洁、重点突出**：`.workspace-heading` 升级为单行当前页面标题 + 右侧绑定/同步操作；合并桌面端曲库/定数与删除曲/来源条为一体化工具条；移除深色模式下 `#recordsTools` / `#achievementConsole` 残留霓虹边框；保留并融合 `v240` 公共单层页脚优化。

## 验证与部署

- 新增 `tests/v241-lxns-clean-skin.mjs`（桌面 `1440×900`、移动 `390×844`、超窄 `320×680` 明暗双色与抽屉开关/切回经典全量校验，0 溢出、0 报错）。
- 通过 `v239 / v238 / v237 / v227 / qqbot132 / v220 / v221` 全套回归、`verify-release.mjs` 与 `dx-doctor.mjs --dry-compose`。
- 已部署至 Cloudflare 生产环境（Worker `2d67516f-8dfb-47fd-82d6-df31d7e1ad3e`，三端 SHA-256 `17af46342b8d393594835345af4a9c70a9465d35fb3cc0ed7a18e6ffc07d9e9e`），双域名实测通过。详见 `docs/validation/v241/online-check.json`。
