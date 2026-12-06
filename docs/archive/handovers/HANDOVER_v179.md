# DeepChuni v179 交接与验收记录

- 版本：`v179`（2026-12-02，基于 `v178`）
- 生产 Worker：`793a3720-bbd0-434b-93a8-83ef06cbbd9a`（启动 32 ms，上传 10894.80 KiB / gzip 4143.56 KiB）
- 回滚基线：`v178`（`093c8d0a-8ec4-41f5-8e16-f86c4edadc40`）
- 三端一致 SHA-256：`0a718b27f1c19212f62efaf47f456b4d2d088ae4e3724f56dd608f21e4a7ea8e`
- 数据库迁移：无（复用 `feedbacks.status = 'pinned'` 表示公告置顶位，不改动表结构）
- 线上验活记录：`docs/validation/v179/online-check.json`

## 改动清单
1. `src/social100-server.js`：
   - 新增跨模块 `globalThis` 共享 L1 公告列表缓存 `publicAnnouncementsCache179`（15s TTL，写操作即时失效），访客公告摘要与状态 0 D1 查询，登录用户公告已读状态改为 `Promise.all` 并行索引查询；
   - `socialAnnouncementRevision112` 编码纳入 `pinnedId` 与总数，置顶变更立即可见；
   - `socialBoard100` 与 `socialAnnouncementSummaries100` 按 `CASE WHEN status='pinned' THEN 0 ELSE 1 END, announced_at DESC, id DESC` 排序并输出 `pinned: boolean`；
   - 新增 `PATCH /api/admin/console/social/posts/:id/pin` 原子单置顶位切换接口（拦截草稿与心愿），`POST /announcements` 与 `PATCH /posts/:id` 同步支持 `pinned` 参数。
2. `src/social100.js` + `src/clean-ui174.js`：
   - 新增 `localStorage` SWR 首屏秒开缓存（`chuni-notice-swr179:<owner>`）、空闲预热、经典/简洁铃铛悬停/聚焦/触碰预取、打开通知栏并行预取另一页签、公告详情 90s 内存缓存；
   - 通知中心公告列表渲染独立置顶槽 `.notice-pinned-slot179` 与 `.notice-pin-badge179`。
3. `src/social-shared100.js` + `src/admin-social100.js` + `src/social100.css` + `src/clean-ui174.css` + `deploy/{cloudflare,standalone}/admin-assets.mjs`：
   - 后台「公告管理」每条公告新增一键「置顶 / 取消置顶」按钮，新建/编辑公告弹窗新增置顶勾选框；详情页与管理列表统一显示「置顶」徽章与高亮框。
4. `tests/social100.mjs` + `tests/v179-notice-speed-and-pin-browser.mjs`：新增后端单置顶位单测与完整后台+玩家端 E2E / SWR 耗时测试。
