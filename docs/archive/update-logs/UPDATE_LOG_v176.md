# DeepChuni 更新日志 v176

- **发布日期**：2026-12-01
- **基线版本**：`v175` → **`v176`**
- **部署状态**：已无损部署 Cloudflare Workers 生产环境（`--keep-vars`，无 D1 迁移）
  - Worker Version ID：`901ce3bb-d602-4b41-82f3-42ae2193c960`
  - 回滚基线（`v175`）：`25a270c5-2ca6-4106-bd24-f68c1d3c6710`
  - 三端构建 SHA-256：`b8f0bd190e733f40512bf0c7fa29ed8cab6890811a1db5aa0860ff3266373128`
  - 在线地址：`https://deepchuni.xyz` / `https://deepchuni.qimusi.workers.dev`

## 主要变更

### 1. 简化简洁版界面版本称号牌与称号条特效
- **变更前**：`v175` 简洁模式下，`src/features107.css` 中对 `Spirit`、`Tribute`、`Legend` 版本称号牌贴图的 `!important` 强霓虹多层 `drop-shadow` 与 `verLegendContour108` 彩虹闪烁轮廓动画仍在生效，视觉过于刺眼；排行榜版本称号胶囊与文本称号牌也保留较强外发光。
- **变更后**（`src/clean-ui174.css`）：
  - 彻底隐藏 `.ver-trophy-fx108` 全部叠加装饰层（`.ver-fx-aura108` / `.ver-fx-sweep108` / `.ver-fx-sparks108` / `.ver-fx-pulse108` / `.ver-fx-orbit108` / `.ver-fx-dust108` / `.ver-fx-chroma108`）；
  - 覆盖个人主页（`.top-trophy`）、收藏品进度（`#versionPage`）及资料预览（`.trophy-preview-stage108`）中全部版本称号牌图片的 `animation` 与 `filter`，仅保留克制的单层中性立体投影（浅色 `drop-shadow(0 1px 2px rgba(15, 23, 42, 0.22))`，暗色 `drop-shadow(0 2px 4px rgba(0, 0, 0, 0.44))`），完整清晰呈现官方原版牌面；
  - 同步收敛排行榜版本称号胶囊（`.lb-trophy-tag107.ver-fx-{spirit,tribute,legend}`）为柔和静态色带，移除文本称号牌（`.net-title-plate`）刺眼外光晕并统一资料预览底框样式。

### 2. 增强简洁版界面 4 档静态底板色彩（浅色 + 暗色双模式）
- **变更前**：`v174` / `v175` 的简洁模式底板颜色过淡（接近纯白/深灰背景），叠加高不透明度内层卡片遮罩后银底、金底、白金底与虹底辨识度不足。
- **变更后**（`src/clean-ui174.css`）：
  - 显著提高 **银底（冰银蓝）**、**金底（暖润丝缎金）**、**白金底（香槟珠光 + 冰蓝双段）** 与 **虹底（柔彩棱镜全色谱）** 的静态渐变饱和度与 `1.5px` 边框辨识度，保持 **100% 静态零扫光/零旋转动效**；
  - 适度降低内层卡片遮罩透明度（浅色 `0.62 / 0.56`，暗色 `0.36 / 0.44`），使底板色调自然透出整个名片；同步覆盖排行榜行（`.lb-row107`）与个人排名横幅（`.lb-my-banner107`）；
  - 为彩色底板顶部元信息与暗色副文案增设高对比度文字保护色，确保所有文字清晰锐利。

## 验证结果
- **视觉实测**：Playwright 渲染浅色 / 暗色两套下的收藏品进度页、4 档彩色底板（银/金/白金/虹）及移动端 `390×844` 主页截图并逐张人工目视复检通过。
- **对比度与性能审计**：9 视图 + 16 弹窗共 25 屏暗色模式对比度审计 **0 项异常**；页面运行中 Web 动画 **0 个**；移动端 4× CPU 限速 12 帧滚动 `189ms`（经典版 `768ms`，提速 4.1 倍）。
- **回归测试**：`tests/v174-clean-ui-browser.mjs`（新增 `v176` 版本称号牌简化断言）、`tests/qqbot132.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs` 与 `scripts/verify-release.mjs` 全部通过。
- **经典模式影响**：全部改动严格限定于 `[data-ui-style="clean"]`，原有 11 套经典主题零改动、零回归。
