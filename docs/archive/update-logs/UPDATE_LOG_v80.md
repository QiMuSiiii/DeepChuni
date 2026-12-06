# DeepChuni | 深度推分 v80 更新日志

日期：2026-11-13
基线版本：v79（`CHUNI_RECORD_v79_complete.zip`）

## 更新摘要

1. **全站文案与操作引导自然化润色**
   - 重新梳理 `src/page.html`、`src/app.js`、`src/features.js`、`src/avatars.js` 与 `src/theme-controller.js` 中的操作说明、绑定提示、弹窗说明与空状态反馈，消除生硬直译与碎片化提示。
   - 统一站点品牌后缀与图标说明为 `DeepChuni | 深度推分`（含双主题 Logo `alt` 文本），保持既有入口按钮文案（如账号中心水鱼授权入口）与核心交互习惯兼容。

2. **顶部导航栏磨砂玻璃视觉美化（双主题适配）**
   - 新增 `src/interface80.css` 并合入 `scripts/compose.mjs` 构建流程，移除 `body > header > .head` 的纯白实体底盒（设为主体透明）。
   - 为 `body > header` 应用渐变半透明磨砂玻璃（`backdrop-filter: blur(22px) saturate(...)`），针对 `X-VERSE-X` 清爽天穹与 `MATE` 暖阳气泡两套视觉主题分别调校高光边线与按键通透度，桌面端与移动端均与背景自然融通。

3. **编辑资料绑定信息展示与快捷同步优先数据源**
   - 在 `src/server.js` 中扩展 `GET /api/session`（新增 `quickSyncSourceId` 及每个源的 `syncable`、`quickSyncPriority`、`displayName`、`avatar`、`characterId`、`characterMatch` 字段），并新增 `POST /api/account/quick-sync` 接口（校验登录态、同源 `Origin` 与跨账号隔离，禁止对纯文件导入的 `csv`/`json` 源设置优先同步），通过现有 `sources.preferences.quickSyncPriority` 持久化，无需数据库结构迁移。
   - 在资料编辑弹窗（`#profileEditor`）中新增「已绑定数据源信息」（`#profileBoundInfo`）与「快捷同步优先数据源」（`#quickSyncSourceSelect`），可直观查看各绑定档案的更新状态与角色联动详情。
   - 主页同步按钮（`#homeSync`）与全局同步按钮（`#globalSync`）在存在已指定的优先数据源时显示「⚡ 快捷同步」并在主页展示优先源徽标；触发一键同步后优先刷新指定数据源并自动切换其档案与成绩视图。

4. **落雪 / 水鱼角色 ID 自动匹配头像与看板 Avatar**
   - 在 `src/score-server.js` 中基于 `src/avatar-catalog.json`（1640 项角色资产，1434 项带唯一整型 `gameId`）实现精确匹配工具 `applySyncedAvatarPreference`（默认吉祥物为 `avatar-blue-whale-reference` / Whalpen）。
   - 扩展 `src/fish-records77.js`（提取 `character?.id` / `character_id` / `chara_id`），并打通 `src/fish-oauth77.js`、`src/growth79-server.js`、`src/json-import.js` 与 `src/server.js` 的绑定、同步及导入写入流程。
   - 同步时若数据源返回了游戏角色 ID 且匹配到角色库中对应角色，将自动切换站内头像与看板 Avatar，同时清除自定义上传头像覆盖（`avatarData`）；未返回角色 ID 或未命中角色库时，保留用户既有头像选择（初次绑定则使用默认 `Whalpen`）。

## 回归与验证

- **单元与 Worker/DB 集成回归（`node scripts/test.mjs`）**：**59 / 59** 组测试全部通过（含新增 `tests/v80_features.mjs`，覆盖 `POST /api/account/quick-sync` 鉴权与导入源拒绝、落雪/水鱼角色 ID 匹配与 `avatarData` 清理、未匹配保留自定义/初次默认 `Whalpen`、以及快捷同步优先级读写），记录见 `docs/validation/v80/test-results.json`。
- **Chromium 无头浏览器与多视口视觉验收**：
  - `tests/v80_features.mjs` 在 `1440x900`（桌面）与 `390x844`（移动）下完整验证 `X-VERSE-X` 与 `MATE` 双主题的顶部磨砂玻璃样式、`#editProfile` 绑定源展示、快捷同步优先切换、文案更新及零脚本/控制台/本地 HTTP 错误，验收截图位于 `docs/validation/v80/`。
  - `tests/interface71-browser.mjs`（7 视口）、`tests/lxns79-browser.mjs`（5 视口）与 `tests/fish77-browser.mjs`（5 视口）全部回归通过。
- **构建产物一致性校验（`node scripts/verify-release.mjs`）**：`worker/index.js`、`dist/server/index.js` 与 `deploy/standalone/app.mjs` 字节完全一致（SHA256 `5e180bb89a5b7e0b6579de1c48427f925b844b90028b0fcf89763ee101aa2a7f`）。

## 发布与使用说明

- 线上正式站已发布：`https://deepchuni.xyz`（Cloudflare Worker `deepchuni`，Version ID `6edb6643-4259-4aff-9244-cad0a2f92c7f`），使用 `--keep-vars` 保留既有机密环境变量与 D1 数据库（无需新增表结构迁移）。
- 线上只读验收结果（`docs/validation/v80/production-results.json`）：`/api/build` 返回 `v80`、`/app.js` 哈希与本地构建一致、`/api/session` 鉴权就绪，桌面端 `X-VERSE-X`（1440×900）与移动端 `MATE`（390×844）顶部磨砂玻璃样式正常且零横向溢出、零应用脚本错误。
- 完整工程包：`releases/CHUNI_RECORD_v80_complete.zip`
- Cloudflare Worker 部署包：`releases/CHUNI_RECORD_v80_cloudflare.zip`
- 校验文件：`releases/SHA256SUMS_v80.txt`
- 说明：发行包不包含线上用户数据库、运营者 `ADMIN_TOKEN`、加密主密钥或第三方 OAuth 密钥。
