# DeepChuni v197 交接文档

- **当前上线版本**：`v197`（2026-12-03）
- **生产 Worker Version ID**：`d71ba045-ad64-4e93-b1a1-da91f0efeb1d`
- **回滚版本 ID**：`c112365b-dc48-4f10-9c11-29829e630daf`（`v196`）
- **三端运行文件 SHA-256**：`0957f4755a51d4e672d5cb43c59cc26b154391009849a560ac316a8bbffe381b`
- **路线图参考**：`docs/plans/v197_v200_roadmap.md`（本版完成 Phase 1 `v197` 全部 6 项 P0 交付）

## 本版关键改动文件
- QQ 机器人：`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`
- 导图与 VRAM：`src/share-export.js`、`src/level-export99.js`、`src/profile-card-maker.js`
- 服务端与 PWA / OG / 预览隔离 / 免注册 B50：`src/server.js`、`src/domain.js`
- 每日同题三联与复制交互：`src/arcade-core151.js`、`src/games-chartle151.js`、`src/games-guess151.js`、`src/arcade-hud151.css`
- 15 秒引导卡、免注册预览与无官图录屏模式：`src/page.html`、`src/theme-boot181.js`、`src/features.js`、`src/refactor-domain.js`、`src/app.js`、`src/refactor.js`、`src/polish164.css`
- 自动化测试：`tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`

## 后续阶段规划（按 `docs/plans/v197_v200_roadmap.md`）
- **Phase 2 (`v198`)**：核心查分与练图深度升级（5 维技能雷达与谱面画像、智能练图歌单/待打清单一键派发、单曲成长曲线与复盘、全站快捷键 `Ctrl+K` / 全局搜索跳转）。
- **Phase 3 (`v199`)**：联机与 QQ 生态架构升级（Durable Objects + WebSocket Hibernation 零轮询联机房、QQ 群战榜与 `@` 踩头、Browser Rendering 并发门控与 R2 7 天清理、公开名片 `/u/{handle}` 隐私开关与竖版抗压 B50 社交图）。
- **Phase 4 (`v200`)**：8 标签 → 5 支柱导航收口与双皮肤纯 CSS 解耦（街机 11 主题 / 极简清爽双皮肤单 DOM 骨架）。
