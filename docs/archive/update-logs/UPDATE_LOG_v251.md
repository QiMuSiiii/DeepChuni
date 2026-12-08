# DeepChuni v251 更新日志（根治外部统计受 4 小时浏览器磁盘缓存污染）

日期：2026-12-09  
基线：`v250`（`74ac151`）  
生产 Worker：`5935d1de-3f21-4daf-a95a-481fbec86095`（回滚 v250 `af3296d3-bccf-4b6a-a17c-81465d47f21e`）  
三端 SHA-256：`91f6a16f49870520b68988dd59583f6c393ea6d7740bb88dcf9123b0ad77fa3f`  
D1 迁移：无

## 问题根因

- 实测 Cloudflare 区域级 Browser Cache TTL 将 `/api/community/chunisupport?band=all` 响应头重写为 `Cache-Control: public, max-age=14400`（4 小时）。
- 发版 `v250` 前访问过外部统计的老手机浏览器，刷新页面拿到新版 `app.js` 后，因请求 URL `/api/community/chunisupport?band=all` 不含版本号，Chrome 直接从本地 4 小时 HTTP 磁盘缓存返回旧 `v249` 的 512 谱 JSON，并被 `src/features105.js` 持久化写进新版 IndexedDB，导致发版后仍搜不出《狂命》等 MATE 曲。

## 核心改动

- **`src/community.js`**：`ensureSupportBand108()` 附加 `&v=<appRevision>-<YYYY-MM-DD>`（按发版修订号即时失效 + 按北京时间自然日自动衔接每日 00:00 Workflow 刷新）；`ensureChunirec108()` 附加 `?v=<appRevision>`。
- **`src/features105.js`**：更新 `isStaticPath` 匹配 `/api/community/chunirec` 带 `?v=` 参数的路径。
- **`tests/v250-external-mate-search.mjs`**：新增对 `/api/community/chunisupport` 携带 `v=<rev>-<YYYY-MM-DD>` 缓存穿透参数的断言。

## 验证结果

- `tests/v250-external-mate-search.mjs`、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/chunisupport107.mjs`、`scripts/verify-release.mjs` 与 `scripts/dx-doctor.mjs --dry-compose` 全绿。
- 线上真实手机视口浏览器访问 `https://deepchuni.xyz/` 实测请求 `/api/community/chunisupport?band=all&v=b8a60d5ef003e357-2026-12-09`，搜索 `狂命` 即刻返回 `MAS 15 (15.2)` 与 `EXP 13+ (13.5)` 两条记录（见 `docs/validation/v251/online-check.json`）。
