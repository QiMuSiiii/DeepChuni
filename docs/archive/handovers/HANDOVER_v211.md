# DeepChuni v211 交接记录

- **线上版本**：`v211`（2026-12-04）
- **生产 Worker**：`9c55d330-9aa3-4423-a156-458acf595e86`（回滚：`v210` `e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`）
- **三端 SHA-256**：`4e3b04ec5a9903f69fdc9c14df8aa574bb4bcf136ac9acfb65fc194693286240`
- **D1 迁移**：无

## 变更文件

- `src/polish164.css`：将 `.xvx-scene` 改为 `top: auto; bottom: 0; height: 100lvh; background-position: center bottom;` 锚定物理屏幕底边，根治 Android Chrome 地址栏显隐时背景底图上下 56px 漂移。
- `scripts/sync-hdd-avatars211.mjs`、`src/avatar-catalog.json`、`src/avatars.js`：彻底去重角色库（将 184 个 SEGA 全身立绘直接绑定对应 HDD `gameId` 如 `七海 あおい＆高砂 瑞穂／バレンタインメモリー -> 8970`，跳过 203 处重名）、新增 3 位 MATE ep. V SEGA 全身立绘（`マガミ / ハギノ / アカネ様`，共 `660` 项全身立绘）、取消多余 `jp-limited/jp-new` 分类改按官方版本归类，定版 **`3,195`** 项，前端升至 `/api/avatars?v=211`。
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`docs/validation/v211/online-check.json`：同步回归验证与线上核验记录。
