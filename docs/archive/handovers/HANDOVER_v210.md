# DeepChuni v210 交接记录

- **线上版本**：`v210`（2026-12-04）
- **生产 Worker**：`e4bdf729-0c7b-474c-b036-e2bf8ab4ebaf`（回滚：`v209` `302db3e9-a430-4003-bfe7-b94fddbf9330`）
- **三端 SHA-256**：`0378db98129cdbbdfabc6d94b44b240095f281eaf843e2c8faed60aa1b28bf19`
- **D1 迁移**：无

## 变更文件

- `src/polish164.css`：将全 11 套主题背景 `.xvx-scene` 锁死在 `height: 100lvh; top: 0; bottom: auto; filter: none;`，禁用伪元素漂浮位移动画并固定移动端锚点，根治「分类 OP / 乐曲成绩」上下滑动时背景跟随滑动与漂移。
- `scripts/sync-hdd-avatars210.mjs`、`src/avatar-catalog.json`、`src/avatar-server.js`、`src/avatars.js`：新增 **1,737** 个经 `200 OK` 实测核验的 CHUNITHM HDD 日服限定与绝版联动角色（含 `神尾 観鈴 #900`、魔法少女小圆、物语、命运石之门、进击的巨人、龙女仆等，角色总库 `1,640 → 3,377`），全库配备官方 `128×128` 大头头像并双写持久化至 R2 `public-assets/avatars-head-v2/`（主页头像、排行榜头像与导图通用），缓存版本升至 `/api/avatars?v=210`。
- `tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`docs/validation/v210/online-check.json`：多主题多视口滚动锁死 + 角色检索与大头头像 R2 持久化回归验证与线上核验记录。
