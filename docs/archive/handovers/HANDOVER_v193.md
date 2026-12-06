# DeepChuni v193 交接记录

- **线上版本**：`v193`（2026-12-03）
- **生产 Worker**：`fe651311-ba78-4cd1-a527-8983f963df3d`（回滚：`v192` `9f8ff6aa-9d77-4fff-b3a3-75eefb45c875`）
- **三端 SHA-256**：`10c6a2b4d6dd6bb9fed91dee1399b39631d5280978d44520bda815109bb98465`
- **D1 迁移**：无

## 变更文件

- `src/mp-rooms189.js`：移除匿名模式默认昵称的 `【匿名】` 后缀，自动通过 `ensureAvatarCatalogue()` 异步补全完整角色名（如 `七海 あおい／夢の合わさる場所で`），自动清理历史 `角色 #xxx` / `【匿名】` 缓存，昵称上限升至 36 字。
- `src/mp-rooms189-server.js`：将建房/进房/聊天昵称上限放宽至 36 字。
- `tests/v192-mp-host-controls-avatar-public.mjs`：新增真实登录 Cookie + 匿名角色 `character-11300` 自动水合完整角色名验证。
- 线上核验记录见 `docs/validation/v193/online-check.json`。
