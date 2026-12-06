# DeepChuni v212 交接记录

- **线上版本**：`v212`（2026-12-04）
- **生产 Worker**：`9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`（回滚：`v211` `9c55d330-9aa3-4423-a156-458acf595e86`）
- **三端 SHA-256**：`5737b9bd3d8bec1f0229ebc15406ea871f7875cd5ef138e9f78749e6f86dbb96`
- **D1 迁移**：无

## 变更文件

- `scripts/enrich-wiki-fullbody212.mjs` & `src/avatar-catalog.json`：从 `chunithmstory.miraheze.org`（`static.wikitide.net`）精准匹配并升级 52 个原仅大头的觉醒/变身角色为 `1080×1080` / `2160×2160` 高清全身立绘（全站全身立绘 `660 → 712`），保留落雪 128×128 官方大头头像。
- `src/avatar-server.js`、`src/avatars.js`：白名单新增 `static.wikitide.net` 与规范 `User-Agent`，独立 R2 路径 `public-assets/avatars-wiki-v212/` 与大头 `avatars-head-v2/` 彻底隔离；客户端升至 `/api/avatars?v=212`。
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`docs/validation/v212/online-check.json`：实测验证 Wiki 全身 `1080×1080` 与大头 `128×128` 双链路与线上核验记录。
