# DeepChuni v211 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v210 → **v211**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `9c55d330-9aa3-4423-a156-458acf595e86`（回滚基线 v210 `e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`）
- **三端一致 SHA-256**：`4e3b04ec5a9903f69fdc9c14df8aa574bb4bcf136ac9acfb65fc194693286240`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **真正根治手机端（Android Chrome）地址栏显隐导致的背景板上下跳动**（`src/polish164.css`）：
   - 经实机双图对比定位：此前 `.xvx-scene` 锚定在 `top: 0`，Android Chrome 上滑/下滑时顶部 56px 地址栏显隐会把视口顶边下推 56px，导致整张背景底图跟着下移/上移 56px；
   - 改为 **`top: auto; bottom: 0; height: 100lvh; background-position: center bottom;`** 锁死在物理屏幕底边，地址栏显隐仅像窗帘一样遮盖/露出背景顶部 56px，背景底图物理坐标 **`0px` 偏移**。
2. **彻底去重角色库、移除多余分类并按官方版本归类，同时补齐 MATE ep. V SEGA 官方全身立绘**（`scripts/sync-hdd-avatars211.mjs`、`src/avatar-catalog.json`、`src/avatars.js`）：
   - 将 **184** 个原有 `gameId: null` 的 SEGA 官方全身立绘（如 `七海 あおい＆高砂 瑞穂／バレンタインメモリー`、`CARD MAKER`、`X-VERSE`、`MATE` 等）直接按归一化名绑定对应 HDD `gameId`（如 `8970`），彻底消除 184+203 处重复条目，既保留 SEGA 高清全身立绘，又自动启用对应官方大头头像；
   - 补齐 3 位 SEGA 官网最新 MATE ep. V 全身立绘（`マガミ`、`ハギノ`、`アカネ様`，SEGA 全身立绘 `657 → 660` 项）；
   - 彻底移除 `日服限定 / 绝版联动角色`、`日服新版本角色` 两个自定义分类，全部 **1,552** 个新增 HDD 唯一角色按实际 debut 版本严格归入现有官方系列（`CHUNITHM～PARADISE +896`、`NEW +168`、`SUN +111`、`LUMINOUS +47`、`VERSE +78`、`X-VERSE +112`、`X-VERSE-X +94`、`彩绿 / イロドリミドリ +46`），角色总库去重定版为 **`3,195`** 项，前端缓存版本升至 `/api/avatars?v=211`。

## 验证结果
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上实测见 `docs/validation/v211/online-check.json`（`/api/avatars?v=211` 返回 `3,195` 项、SEGA 全身立绘 `660` 项）。
