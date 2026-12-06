# DeepChuni v212 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v211 → **v212**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `9ddbc8d7-106c-448c-ad6a-4f53bb64f0af`（回滚基线 v211 `9c55d330-9aa3-4423-a156-458acf595e86`）
- **三端一致 SHA-256**：`5737b9bd3d8bec1f0229ebc15406ea871f7875cd5ef138e9f78749e6f86dbb96`
- **数据库迁移**：无 D1 迁移

## 变更内容

- **检索公开 CHUNITHM Wiki（`chunithmstory.miraheze.org` / `static.wikitide.net`）并为 52 个原仅大头头像的觉醒/变身角色实装高清全身立绘**（`scripts/enrich-wiki-fullbody212.mjs`、`src/avatar-catalog.json`、`src/avatar-server.js`、`src/avatars.js`）：
  - 全量拉取并核验 `chunithmstory.miraheze.org` 1,447 张图库资源，精准匹配并升级 **52 个**原仅 128×128 大头的觉醒/变身角色为 **`1080×1080` / `2160×2160` 高清透明全身立绘**（如 `シズマ／コンチェルト・ヴァイセ`、`フィーネ／本気モード！`、`神殿騎士 アルマ`、`憤怒のグスタフ`、`楽園の破壊者バテシバ`、`閃光の射手 ヨナ`、`ミスラ・テルセーラ／ピースメーカー`、`ミスラ・テルセーラ／楽園の救世主`、`エヴァ・ドミナンスXII／調和の機神`、`ロト・トゥエルヴ／アヒトフェルの剣`、`リンネ／innocent freak`、`アストル／Crimson Fury`、`ミカ・ドミナンスⅢ／英傑大戦` 等），全站高清全身立绘增至 **`712`** 项；
  - `src/avatar-server.js` 开放 `static.wikitide.net` 白名单与标准 `User-Agent`，为 Wiki 全身立绘分配独立 R2 命名空间 `public-assets/avatars-wiki-v212/<id>`，与大头头像 `public-assets/avatars-head-v2/<id>`（落雪 `128×128`）完全分离互不覆盖，前端升级至 `/api/avatars?v=212`；
  - 同步排查了 `wikiwiki.jp`（Cloudflare 403 拦截）、`gamerch.com/chunithm`（联动角色页均无立绘，实测 `0` 张）、`chunithm.fandom.com`（连接超时）与 `assets2.lxns.net`（仅提供 128×128 大头），确认绝版版权联动角色（如 `神尾 観鈴 #900`、小圆、物语、命运石之门等）在公开 Wiki 均无官方全身立绘，继续保留完整大头头像供主页/排行榜/导图选用。

## 验证结果
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上实测见 `docs/validation/v212/online-check.json`（`/theme/character-21` 返回 **`1080×1080`** 全身 PNG，`/theme/character-21?v=138&head=1` 返回 **`128×128`** 官方大头头像，并已批量预热写入生产 R2）。
