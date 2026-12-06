# DeepChuni v216 交接记录

- **线上版本**：`v216`（2026-12-04）
- **生产 Worker**：`01945a86-e52d-4600-8810-7e426af45e3f`（回滚：`v215` `397d3782-d51c-422c-ab90-9162bb48bf23`）
- **三端 SHA-256**：`e4d149271028eebd7ed0688ebff33c029f711d6aee9796786c2a5b0d0935dd82`
- **D1 迁移**：无

## 变更文件

- `scripts/import-all-constants216.mjs`、`src/history-snapshots.json`、`docs/validation/v216/constants-import-audit.json`：参考 `unknnownnn003/chuni-const` 新增 `10000–15000` 全部 8 个历史版本定数（`ORI / ORI+ / AIR / AIR+ / STAR / AMZ / CRYS / PARA`），补齐 `12500/13500` 全部 51 条未知定数、`#723 GO`、`22000` 485 谱、`23000` 393 谱与 `24500` 末期 14 谱；全 22 版合计 81,364 谱（`10000–24500` 全部 0 未知）。
- `src/domain.js`、`src/refactor-domain.js`、`src/refactor.js`、`src/interface87.js`、`src/share-export.js`、`src/evolution.js`、`src/qqbot132.js`、`src/qqbot149.js`：全端接入全部 22 个定数版本（`CONSTANT_VERSIONS` 扩至 24 项，所有 `<select>` 升级为 `<optgroup>` 三段分组；QQ 机器人补齐全 22 代别名与常量表正则）。
- `src/constant-history143-server.js`、`src/constant-history143.js`、`src/constant-history143.css`：服务端扩展为全 22 代 O(1) 索引（旧框 12 代 + 新框 10 代）；前端重构为「变迁里程碑条 + 三态分段切换器（新框折线 / 旧框折线 / 全22代免滚动紧凑矩阵）」，全 11 主题与简洁暗色适配，桌面/390px/320px 零溢出。
- `scripts/sync-hdd-fullbody216.py`、`src/avatar-catalog.json`、`src/avatar-server.js`、`src/server.js`、`src/avatars.js`、`src/app.js`、`docs/validation/v216/avatar-fullbody-audit.json`：将 `avatar-fullbody` 全部 2,523 张 `1080×1080` HDD 官方全身立绘转码为透明 WebP（269.3 MB）持久化上传至 R2 `public-assets/avatars-full-v216/`，全站 **3,195 / 3,195（100%）** 角色拥有高清全身立绘且与 `avatars-head-v2/` 官方 128×128 大头严格分离。
- `tests/v216-all22-constants-and-fullbody.mjs`、`tests/v143-constant-history.mjs`、`tests/v144-nav-export-boardfx-browser.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`tests/data71.mjs`、`tests/history.mjs`、`tests/version48.mjs`、`tests/progress15.mjs`、`tests/interface87-browser.mjs`、`docs/validation/v216/online-check.json`：完整验证与双域名线上核验记录。
