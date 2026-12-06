# DeepChuni v198 更新日志（第二阶段 P1 · 性能拆包、上游容错与深度分析练图全量上线）

**发布日期**：2026-12-03  
**版本基线**：`v197` → **`v198`**  
**生产 Worker 版本 ID**：`c40fac1e-3d56-4580-8d7b-22ff06421fc9`（回滚基线 `v197`：`d71ba045-ad64-4e93-b1a1-da91f0efeb1d`）  
**三端运行时 SHA-256**：`b3cb9bf3a774776b0e455142c667e7287ada036af07ff7587499413dd8f4f06d`（`worker/index.js` = `dist/server/index.js` = `deploy/standalone/app.mjs`）  
**D1 迁移**：无（零破坏性迁移，全量保留既有用户、成绩源、样本、待打清单与 QQ 绑定关系）

---

## 本次变更内容（Phase 2 全部 6 项交付）

### 1. P1-1 · CSS 按主题/功能物理剥离与 Cloudflare 103 Early Hints
- **改动前**：首屏单文件 `/app.css` 体积 `2,209.3 KB`（`368.4 KB` gzip），即使访问默认主题也要下载另外 8 套官方主题、简洁版皮肤与小游戏/百科/资料卡定制器全部样式。
- **改动后**（`scripts/compose.mjs`、`src/server.js`、`src/chunk-loader198.js`、`src/theme-controller.js`、`src/clean-ui174.js`、`src/core-polish198.css`）：
  - 提取公共核心微调规则至 `src/core-polish198.css` 确保首屏 0 视觉回归，同时将 8 套非默认官方主题（`luminous / sun / new / crystal / amazon / star / air / origin`）、简洁版皮肤（`clean`）与 5 个低频重功能样式（`arcade / mp / encyclopedia / pcm / ch143`）物理剥离至 `/theme-css/<name>.css?v=<hash>`（共 14 份，自动托管至 Cloudflare Static Assets）。
  - 首屏核心 `/app.css` 降至 **`1,388.3 KB` 原始 / `221.6 KB` gzip**（**gzip 体积直降 39.8%**）。
  - `GET /` 按用户 Cookie 自动仅注入当前生效主题或简洁版 CSS，并输出 Cloudflare **103 Early Hints `Link` 预加载头**（严格限定 2–3 项首屏关键资源）。
  - 切换主题时先后台加载新样式表、就绪后再替换旧 `<link id="artThemeCss198">`，杜绝 FOUC 闪烁。

### 2. P1-2 · 原生 ESM `import()` 动态拆包（严格合规 `script-src 'self'` CSP）
- **改动前**：首屏单文件 `/app.js` 体积 `2,095.4 KB`，包含仅小游戏/百科/拼音兜底/QQ 渲染页才用到的代码。
- **改动后**（`scripts/compose.mjs`、`src/chunk-loader198.js`、`src/arcade-core151.js`、`src/encyclopedia158.js`、`src/story-archive139.js`、`src/qqbot-render150.js`、`src/server.js`）：
  - 拆出 8 个原生 ESM 懒加载分包 `/chunks/<name>.js?v=<hash>`：`pinyin`（315 KB）、`qqbot-render`（113 KB）、`arcade`（168 KB）、`mp`（85 KB）、`stories`（50 KB）、`encyclopedia`（44 KB）、`ch143`（18 KB）以及全新 `insights198`（49 KB），总计剥离 `842 KB` 原始 JS。
  - 首屏核心 `/app.js` 降至 **`1,534.0 KB` 原始 / `482.4 KB` gzip**（**-26.8% 原始体积**）；`/sw.js` 静态白名单同步放行 `/theme-css/*` 与 `/chunks/*`。
  - `window.qq150BrowserRender` 挂接透明异步代理桩，`/qq-bot/render` 页面零竞态自动拉起 `qqbot-render` 分包，不影响 Cloudflare Browser Rendering 出图。

### 3. P1-3 · 上游熔断兜底与首页 Rating / OP 口径透明说明卡
- **`sdvx.in` R2 懒回源 + 内存熔断器**（`src/server.js`）：`/api/chart-layer/*` 与 `/api/games/chartle/layer` 先读 R2 `sdvxin-layers/...`，回源成功后异步回写 R2；连续 4 次 5xx/超时自动开启 45 秒熔断快速返回 `503`，保护 Worker 延迟与上游连接池。
- **落雪 / 水鱼上游异常只读兜底条**（`src/refactor.js`、`src/polish164.css`）：`syncCloud` 捕获上游失败时在个人主页顶部渲染非阻塞提示条 `#upstreamDegradedBanner198`，保留本地既有缓存成绩可正常查 B50/OP/出图，并提供一键「重试同步 / 重新授权」。
- **Rating & 玩家 OP `?` 透明口径卡**（`src/refactor.js`、`src/polish164.css`）：在 Rating 与玩家 OP 旁新增极简 `?` 按钮，采用原生 `popover="auto"` + `popovertarget`（含不支持浏览器降级）与 `<details>` 折叠说明，按当前版本与定数口径实时解释 B30+N20 分段、PARADISE LOST 封顶差异与主页同曲取最高 OP 规则。

### 4. P1-4 · 今日出勤战报（Sync Diff）与 1080px 竖版手机打卡图
- **同步差值捕捉**（`src/refactor.js`）：每次 `syncCloud` 成功时按官方精确公式对比前后分数与点灯，自动记录 Rating 变化、OP 变化、PB 曲数、新点亮 FC/AJ/AJC、今日 MVP 曲目并持久化至 `localStorage`，在个人主页展示金色 `#attendanceDiffPill198` 入口与常驻「出勤战报」卡片。
- **1080px 竖版手机打卡图**（`src/insights198.js` 懒加载）：支持展示实时 Sync Diff、云端成长快照对比及一键「预览模拟推新效果」，生成 `1080px` 宽高清暗色战报打卡图（兼容 `fitCanvasPixels197` 15M 像素封顶、`releaseCanvasVram197` 显存回收、微信/QQ 长按保存、无官图录屏模式与 SEGA 非官方声明）。

### 5. P1-5 · 「一念之差」血压榜与无失误理想 B50 模拟器
- **高精度扫描与模拟**（`src/insights198.js` 懒加载、`src/features105.js`）：
  - 扫描全部已游玩普通谱面，精准归类 **寸止鸟加**（`1,008,500–1,008,999`）、**寸止鸟**（`1,007,000–1,007,499`）、**名刀/断连**（`1,009,750–1,009,999` 准理论或 `≥1,007,500` 未 AJ）与 **B50 守门员**。
  - 直接复用官方 `rating()`、`power()`、`profileRating()`、`calculateOP()` 实时模拟 3 种口径（「全部寸止拉回」「仅补收益 Top 5」「现役 B50 全鸟加」），给出精确理想 B50 Rating 与 OP 增量。
  - 支持单曲 / **一键批量将前 5 首加入待打清单**（复用 `DeepChuni105.addTodoBatch` → `POST /api/todos`），并支持导出 **1080px 竖版血压榜自嘲对比图**。

### 6. P1-6 · 谱面查看「座学工坊」升级
- **坐标书签与拆手批注**（`src/chart-viewer151.js`、`src/arcade-hud151.css`）：保留真按列镜像 `buildMirroredSheetCanvas152` 与独立双指缩放不变，新增视口归一化坐标 `(rx, ry, rz)` 书签采集与平滑跳转，支持 `左手 / 右手 / 交差 / 擦键 / 拆手 / 反手 / 常规` 标记及拆手批注持久化至 `localStorage`（`chuni-study198`）。
- **`#study=` URL Hash 零后端分享**（`src/chart-viewer151.js`、`src/arcade-core151.js`）：UTF-8 安全 base64url 编码当前曲目、镜像开关与书签列表，搭配声明式 `command="--copy"` 一键复制按钮；访问 `#study=...` 直链自动打开谱面查看器、跳转至首条书签并展示「保存到我的本地笔记」导入横幅。

---

## 验证结果
- **构建与三端一致**：`scripts/build.mjs`、`scripts/prepare-cloudflare.mjs`、`scripts/package-selfhost.mjs`、`scripts/verify-release.mjs` 全通过（SHA-256 `b3cb9bf3a774776b0e455142c667e7287ada036af07ff7587499413dd8f4f06d`）。
- **自动化与回归测试**：
  - `tests/v198-perf-breaker-insights-study.mjs`：通过（拆包体积、103 Early Hints、`sdvx.in` R2+熔断、原生 Popover、动态切 STAR 主题 CSS、上游降级横幅、出勤战报 1080px 出图、血压榜理想 B50 与批量待打、座学 `#study=` 闭环、`/qq-bot/render` 懒分包及 11 张桌面/移动端实机截图审查）。
  - `tests/qqbot132.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v197-p0-polish-daily-onboarding.mjs`：全通过（零回归）。
- **线上双域名验活**：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均已核验 `v198`、`Link` Early Hints、`/theme-css/*`、`/chunks/*` 与 `/sw.js`，详见 `docs/validation/v198/online-check.json`。

## 已知限制
- 今日出勤战报 Sync Diff 仅在本次浏览器或云端快照有前后对比数据时呈现真实差值；新访客或首次同步前默认提供档案概览与「模拟推新效果」预览模式。
- `sdvx.in` 熔断状态为 Worker 单实例内存态（45s 窗口），跨节点独立自愈，不引入额外 D1 读写消耗。
