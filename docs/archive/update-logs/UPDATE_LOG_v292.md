# v292 更新日志 · 乐曲成绩高密度横向甲板紧凑卡片重构

日期：2026-12-12，基线：v291（PR #45 `7bd9b32`）

## 变更

- **乐曲成绩 / B50 / 最近游玩紧凑横向甲板卡片重构（`src/unslop155.css`、`src/design-system114.css`、`src/evolution.css`、`src/interface67.css`、`src/interface90.css`、`src/upgrade17.css`）**：
  - **高信息密度与同屏容量翻倍**：消除旧版 `.scorecard-badge-row` 独占 `36px` 空白顶栏、`.cardtop` 横向割裂卡片及 `.songtitle` 双行强制预留死高，单卡高度由 `~240px` 精简至 `~112px–122px`。手机竖屏（`390×844`）同屏完整显示由 3 首歌提升至 6～7 首歌；桌面宽屏（`1440×900`）同屏可见由 9 首歌提升至 18～21 首歌；平板与手机横屏（`620px–1120px`）自动适配双列栅格。
  - **左侧纵向难度灯脊 ＋ 曲绘主视觉**：`.cardtop` 改为左侧 4px 满高纵向难度色带（Clean UI 维持原有左边框风格），左侧 `68×68`（窄屏与 iPad 竖屏侧栏并排模式自适应 `60×60`）圆角曲绘贯通主信息四行（顶行 `[#序号] [OLD 30 / NEW 20]` 与右侧 `[MASTER] 15+ 15.7` 难度胶囊同处一行；出现 `★ 紫超黑` 或 `【该难度谱面不计入OP】` 等长标签时自动拆行防挤压 → 单行粗体曲名 → 曲师副标题 → 炫彩分数与官方评级贴图）。
  - **炫彩动效与官方原生贴图完整保留并放大**：100% 保留 `AJC / SSS+` 炫彩流光、`SSS` 香槟金流光、`SS+ / SS` 金银渐变分数动效与全档位炫彩 Rating 配色；移除 `src/interface67.css` 对 `.markimg` 的 `object-fit: fill` 锁死与 `animation: none` 屏蔽，恢复 `FC / AJ / AJC`（含 `AJC` 呼吸发光）与 `FULL CHAIN`（金 / 铂）官方 `132:24` 原生宽高比零拉伸显示。
  - **全宽遥测底栏与 `FULL CHAIN` 单行零折行对齐**：`.cardbottom` 贯通曲绘下方整卡宽度，确保同时拥有 `FC/AJ/AJC` 与 `FULL CHAIN` 两枚横板贴图及右侧 `RATING` 读数时，在 `320px`、`375px`、`768×1024`（含左侧栏双列）、`812×375`、`1024×768`、`1440×900` 全视口下均稳定保持单行水平对齐，带 FCH 与不带 FCH 卡片等高无跳变。
  - **暗色主题细节与结构债务清理**：暗色主题下 `.record-place` 序号徽章改为通透深色胶囊；严格遵守 `docs/ENGINEERING.md` 原位修改规范，零新增文件、新写规则 0 处 `!important` / 0 处 `:not(#_)`，全仓 `!important` 净减 111 处（`19252 → 19141`），`:not(#` 净减 12 处（`11181 → 11169`）。
- **自动化回归测试**：
  - 新增无版本号 Playwright 测试 `tests/scorecard-compact-browser.mjs`，实测校验紧凑卡片高度、纵向难度脊、曲绘尺寸、`132:24` 贴图比例、`AJC` 脉冲发光、`Lamp + FULL CHAIN + Rating` 六视口单行不折行、长标签防重叠，以及 6 套明暗主题（`paradiselost` / `star` / `origin` / `clean-dark` / `xvx` / `mate`）下卡片文本 WCAG 对比度 `≥ 4.5:1`。

## 验证

- `node scripts/debt-check.mjs`：通过（5 项指标均未增，2 项继续下降；单行压缩文件删减旧 `!important` 触发的行 diff 提示已核验无新增 `!important`）。
- `node scripts/build-fingerprint.mjs --base origin/main`：仅 `[worker:CSS]` 与派生 HTML 资源版本号变化，`[worker:APP]`、`[worker:ASSETS]`、服务端与渲染包指纹 100% 一致。
- `npm run build:cloudflare` + `npm run package:selfhost` + `node scripts/verify-release.mjs` + `npm run dx:doctor`：三端运行时 SHA-256 完全一致。
- `npm run dx:ui`：60/60 状态 0 错误、0 警告。
- 测试：`node scripts/dx-test.mjs --unit` 126/126 全部通过；浏览器回归套件 `scorecard-compact-browser`、`calculator-contrast-browser`、`jackets90-browser`、`interface87-browser`、`interface88-browser`、`v142-grand-visual-hierarchy-browser`、`unlock-board-ui-browser` 全部通过。

## 部署

- GitHub `QiMuSiiii/DeepChuni` `main` 脱敏同步推送 + Cloudflare Workers 生产部署（`--keep-vars`），无 D1 数据库迁移。

## 已知限制

- 排除项 `legacy-constants119`、`v159-encyclopedia` 仍待可核实历史数据源，不在本次改动范围。
