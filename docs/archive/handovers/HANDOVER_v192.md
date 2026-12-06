# DeepChuni v192 交接记录

- **线上版本**：`v192`（2026-12-03）
- **生产 Worker**：`9f8ff6aa-9d77-4fff-b3a3-75eefb45c875`（回滚：`v191` `6a829da6-8efd-4afe-8008-17b7f7ba5638`）
- **三端 SHA-256**：`44dbaf8ce8432b163ca2dec8129409c7310f754cf1b06c2446401e1581216245`
- **D1 迁移**：无

## 变更文件

- `src/mp-rooms189-server.js`：新增 `/kick` 与 `/transfer` 房主权限、`/leave` 支持 `nextHostId` 原子交接、60 秒房主离线随机自动交接（含 20 秒懒心跳更新且不递增 `rev`）、`/config` 放开任意阶段实时切换公开/私密与房名、`mp189Avatar` 支持 `/api/leaderboard/avatar/...` 与 `≤24KB` 上传图、主键范围查询 + 3 秒大厅缓存 + 80 房上限 + 45 分钟闲置回收。
- `src/mp-rooms189.js` & `src/mp-rooms189.css`：移除房名占位字、公开/私密复选框与房间顶栏实时勾选切换、排行榜同源默认昵称与头像（含匿名上榜口径）、Avatar 角色库与 `96×96` 本地上传头像、房主退出交接确认弹窗 `#mp189HostLeaveDialog`、行内 `交房主 / 踢出` 按钮及 `document.hidden` 切后台自动暂停轮询。
- `src/avatars.js`：新增 `'mp192'` 角色库选择模式。
- `tests/v192-mp-host-controls-avatar-public.mjs`：新增完整 API + 浏览器（1440px & 360px）回归测试。

## 线上核验

- 线上双域名核验记录见 `docs/validation/v192/online-check.json`；原存量房间已从生产 D1 清空。
