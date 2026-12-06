# DeepChuni v179 更新日志

发布日期：2026-12-02  
生产 Worker：`793a3720-bbd0-434b-93a8-83ef06cbbd9a`（回滚基线 `v178`：`093c8d0a-8ec4-41f5-8e16-f86c4edadc40`）  
三端一致 SHA-256：`0a718b27f1c19212f62efaf47f456b4d2d088ae4e3724f56dd608f21e4a7ea8e`  
数据库迁移：无（零 D1 迁移，复用 `feedbacks.status = 'pinned'` 原子单置顶位）

## 本次变更（变更前 → 变更后）

### 1. 通知栏全链路提速（服务端 L1 缓存 + 前端 0ms SWR 秒开 + 智能预加载）
- **变更前**：首次打开通知中心、切换「公告通知 / 互动通知」页签或点开公告详情均需串行冷请求 D1（其中公告列表每次都要跑 CTE + `CROSS JOIN` + 相关子查询），耗时明显。
- **变更后**（`src/social100-server.js`、`src/social100.js`、`src/clean-ui174.js`）：
  - **服务端 Worker L1 跨模块共享缓存**：`publicAnnouncementsCache179` 与 `announcementRevisions112` 挂载于 `globalThis` 共享内存（15s TTL，后台新增/编辑/置顶/取消置顶/删除时立即同步失效），访客查询公告与状态实现 **0 次 D1 查询**；登录用户由 CTE 扫描改为 `Promise.all` 并行索引查询 `notification_state100` + 当前页 `announcement_reads100`。
  - **前端 0ms 秒开与三级预取**：接入 `localStorage` SWR 缓存（模拟 500ms 延迟下冷刷新首开仅 **10.1ms**）、首页加载空闲预热、悬停/聚焦/触碰经典与简洁版通知铃铛即时预取、打开通知栏并行预取另一标签页，以及公告详情 90s 内存缓存。

### 2. 公告栏新增专属「置顶位」（全端 11 主题 + 简洁版浅/暗适配）
- **变更前**：公告严格按发布时间倒序展示，重要长期公告会被后续更新公告顶下去。
- **变更后**（`src/social100-server.js`、`src/social100.js`、`src/social-shared100.js`、`src/social100.css`、`src/clean-ui174.css`）：
  - 通知中心「公告通知」顶部新增独立置顶槽 `.notice-pinned-slot179`，带醒目琥珀金「置顶」徽章、左侧金条高亮及与常规公告列表的虚线分隔；公告详情弹窗同步展示「置顶」徽章；全站仅保留 **1 个置顶位**，不挤占多条常规动态。

### 3. 后台管理系统新增「公告置顶 / 取消置顶」管理功能
- **变更前**：`/admin` 后台公告管理仅支持发布、编辑、保存草稿与删除。
- **变更后**（`src/social100-server.js`、`src/admin-social100.js`、`src/social-shared100.js`、`deploy/cloudflare/admin-assets.mjs`）：
  - 新增 `PATCH /api/admin/console/social/posts/:id/pin` 接口，并在 `POST /announcements` 与 `PATCH /posts/:id` 同步支持 `pinned` 字段；原子切换单一置顶位（置顶新公告自动替换原置顶），严格拦截草稿置顶与非公告置顶；
  - 后台「公告管理」列表每条已发布公告新增一键「置顶 / 取消置顶」按钮，置顶公告固定排在首位并带琥珀边框高亮；新建/编辑公告弹窗内同步提供「置顶到公告栏置顶位」勾选框。

## 验证结果
- 三端构建与后台资源校验通过，SHA-256 `0a718b27f1c19212f62efaf47f456b4d2d088ae4e3724f56dd608f21e4a7ea8e`。
- 自动化测试全通过：`tests/social100.mjs`（16/16 组，含单置顶位原子切换、草稿拦截、revision 同步失效）、`tests/social100-browser.mjs`（8 流程 6 视口）、新增 `tests/v179-notice-speed-and-pin-browser.mjs`（后台一键置顶 + 经典/简洁暗色置顶位 + 500ms 延迟下 10.1ms SWR 首开）；人工目视验收 3 张 QA 截图。
- 双域名线上验收（`https://deepchuni.xyz`、`https://deepchuni.qimusi.workers.dev`）均返回 `v179`，`/admin` 与 `/api/announcements?format=summary` 均正常工作（`docs/validation/v179/online-check.json`）。

## 已知限制
- 置顶位严格为单槽位（同时最多 1 条已发布公告处于置顶状态）；若将置顶中的公告撤回为草稿，系统会自动取消其置顶状态。
