# DeepChuni v210 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v209 → **v210**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`（回滚基线 v209 `302db3e9-a430-4003-bfe7-b94fddbf9330`）
- **三端一致 SHA-256**：`0378db98129cdbbdfabc6d94b44b240095f281eaf843e2c8faed60aa1b28bf19`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **修复全 11 套主题在「分类 OP / 乐曲成绩」上下滑动时背景板跟随滚动与漂移的问题**（`src/polish164.css`）：
   - 将 `.xvx-scene` 固定层从随移动端地址栏伸缩的动态高度（`inset: 0`）升级为恒定大视口高度锁死（`top: 0; bottom: auto; height: 100vh; height: 100lvh; min-height: 100lvh;`），移除 `.xvx-scene` 上的 `filter` 离屏合成瓶颈以及 `.xvx-scene::before/::after` 漂浮位移动画，并在移动端以 `center top` 锚定（`SUN` 保持沙滩地平线底部锚定）配合 `html { overflow-x: clip; }`；
   - 经 Playwright 桌面 `1440×900` 与移动 `390×844` 跨 6 主题 × 2 长列表页面实测，滚动后背景 `top / height / background-position` 偏移全部为 **`0px`**。
2. **扩充全套 CHUNITHM HDD 日服限定与绝版联动角色（+1,737 项，总计 3,377 项）并同步大头头像双写 R2 持久化**（`scripts/sync-hdd-avatars210.mjs`、`src/avatar-catalog.json`、`src/avatar-server.js`、`src/avatars.js`）：
   - 整合全版本 CHUNITHM HDD 角色名录（涵盖 AIR `神尾 観鈴 #900 / 霧島 佳乃 #880 / 遠野 美凪＆みちる #860 / ポテト #930`、魔法少女小圆 `鹿目 まどか #730–733 / 暁美 ほむら`、物语系列、命运石之门、进击的巨人、小林家的龙女仆、灵能百分百、五等分的新娘、中二病也要谈恋爱、白色相簿2、女神异闻录4、红烧天堂、イロドリミドリ オンステージ！！ 绝版形态及 VERSE / X-VERSE / X-VERSE-X 日服限定角色等），逐一实测核验 `assets2.lxns.net/chunithm/character/<id>.png` 返回 `200 OK` 官方 `128×128` 方形大头头像后入库（`1,681` 项日文原名 + 英文别名 + 常用中文别名，零 404 坏图）；
   - 新增「日服限定 / 绝版联动角色」与「日服新版本角色」分类，支持在主页资料卡头像、排行榜头像（含匿名上榜）、B50/分数列表/OP 导图、自制名片、多人联机房与许愿箱全场景选用；
   - 升级 `src/avatar-server.js` 同步将 `game` 类角色官方大头头像双写持久化到 R2 `public-assets/avatars-head-v2/<id>` 与 `public-assets/avatars/<id>`，并升级客户端缓存版本 `/api/avatars?v=210`。

## 验证结果
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`tests/v209-fitted-sheets-we-meta-qq-drift.mjs`、`tests/v203-xvx-theme-and-rating-center.mjs` 与 `scripts/verify-release.mjs` 全部通过；
- 线上实测见 `docs/validation/v210/online-check.json`（含 `/api/avatars?v=210` 返回 `3,377` 项及 `/theme/character-900?v=138&head=1` `200 OK · headshot`）。
