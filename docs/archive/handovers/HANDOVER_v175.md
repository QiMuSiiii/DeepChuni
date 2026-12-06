# DeepChuni v175 交接与验证记录

- **版本**：`v175`（2026-12-01，基线 `v174`）
- **生产 Cloudflare Worker Version ID**：`25a270c5-2ca6-4106-bd24-f68c1d3c6710`
- **回滚版本（`v174`）**：`14ed9ebe-f301-4589-9f98-12cdd17310d6`
- **三端一致 SHA-256**：`02896c256b32b39723e14807c549c0fd4f0ad064a8b333056129191164297400`
- **数据库迁移**：无
- **线上验证证据**：`docs/validation/v175/online-check.json`

## 关键实现要点
1. **主题与低动效桥接（`src/clean-ui174.js` `syncCleanThemeBridge`）**：
   - 进入简洁模式时记录原 `lowmotion` 状态并启用 `body.classList.add('lowmotion')`；同时将 `data-art-theme` 临时桥接为 `paradiselost`（暗色）或 `xvx`（浅色），不修改 `localStorage['chuni-art-theme']`，并隐藏简洁模式下的 `美术` 下拉控件。
   - 切回经典界面时立刻恢复原 `lowmotion` 并调用原始 `applyVisualTheme()` 还原用户原主题，零残留。
2. **懒加载与 rAF 合帧**：
   - 仅桌面视口（`min-width: 1024px`）挂载 `#cleanSidebar174`，移动端仅在点击菜单按钮时挂载 `#cleanNavDrawer174` 并通过 `drawerHasOpened` 防止初始 `IntersectionObserver` 回调提前关闭抽屉。
   - `MutationObserver` 与 `render()` 钩子统一走 `scheduleSyncCleanChrome()` 合帧 + `lastSyncKey` diff 去重。
3. **25 屏暗色零缺陷与 6.1× 滚动提速**：
   - `src/clean-ui174.css` 统一覆写 28 个 `--ds-* / --glass-* / --ui-*` 底层变量，显式覆盖 `.insight-goal`、`.scorecard`、`.subrail`、`button.title-song`、`.btn.gold` 与全部 16 个业务弹窗。
   - `tests/v174-clean-ui-browser.mjs` 已纳入暗色 `.insight-goal`、`.scorecard`、`.btn.gold`、`lowmotion` 与旧顶栏隐藏断言。
