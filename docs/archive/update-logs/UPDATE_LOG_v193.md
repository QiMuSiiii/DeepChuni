# DeepChuni v193 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v192 → **v193**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `fe651311-ba78-4cd1-a527-8983f963df3d`（回滚基线 v192 `9f8ff6aa-9d77-4fff-b3a3-75eefb45c875`）
- **三端一致 SHA-256**：`10c6a2b4d6dd6bb9fed91dee1399b39631d5280978d44520bda815109bb98465`
- **数据库迁移**：无 D1 迁移

## 修复内容

1. **多人房间默认昵称直接展示完整角色名，移除 `【匿名】` 标签与 `角色 #ID` 占位回退**（`src/mp-rooms189.js`、`src/mp-rooms189-server.js`）：
   - 排行榜处于匿名模式时，进房默认昵称不再拼接 `【匿名】`，直接自动异步拉取 `/api/avatars?v=76` 解析完整角色名（如 `character-11300` 自动填充为 `七海 あおい／夢の合わさる場所で`）；
   - 将客户端与服务端玩家昵称长度上限由 `20` 字扩展至 `36` 字，避免长角色名被截断；
   - 自动清理旧版 `localStorage` 中可能残留的 `角色 #xxx` 或含 `【匿名】` 的缓存昵称，刷新即可生效。

## 验证结果

- `node tests/v192-mp-host-controls-avatar-public.mjs`（新增真实登录态匿名角色 `character-11300` 端到端断言，确认精确展示 `七海 あおい／夢の合わさる場所で` 且不含 `【匿名】`）与 `node tests/v190-mp-upgrades.mjs`：全部通过
- `node scripts/verify-release.mjs` 与 `node scripts/dx-doctor.mjs --dry-compose --online`：`[OK]`
- 线上双域名核验（`docs/validation/v193/online-check.json`）：`deepchuni.xyz` 与 `deepchuni.qimusi.workers.dev` 均返回 `200`（`v193`）。
