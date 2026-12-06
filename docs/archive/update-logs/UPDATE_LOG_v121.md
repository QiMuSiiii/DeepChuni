# DeepChuni v121 更新日志

发布日期：2026-11-22  
基线版本：`v120`（`3adb5b8d-1ae1-48d6-82cc-426692ff05f8`）  
线上版本：`v121`（Cloudflare Version ID `acb41481-b25e-451f-96ae-e2114cfcadd3`）  
三端运行产物 SHA-256：`6b25cdb411b0bf64c1dcb51365b15308af189513d8a8d58884890f61c9dc2ee0`  
前端构建指纹：`appRevision=178b3d95783238df` · `cssRevision=ed2020496112a6e0` · `interfaceRevision=1a06625af6fe4191`

---

## 一、核心修复摘要

### 1. 版本进度选中称号卡片变透明/遮挡与扫光错位修复（`src/design-system114.css`）
- **根因排查**：`body[data-art-theme="paradiselost"] .selected span:not(...)`（以及 `mate` 同款筛选胶囊选择器）原本仅针对 `#selectedFilters.selected > span` 编写，因缺少容器限定而误命中 `#versionPage .trophy-card.selected` 内部的动效叠加层 `<span class="ver-trophy-fx108">` 与 `<span class="ver-fx-sweep108">`（`z-index: 3`），在选中版本称号卡片后给称号贴图盖上一层深色边框遮罩，导致图片称号看似消失。
- **精准修复**：
  - 将 `mate` 与 `paradiselost` 下的筛选胶囊样式严格收束至 `#selectedFilters.selected > span`。
  - 显式清零 `#versionPage .trophy-card.selected` 内部所有 `.ver-trophy-fx108` / `.ver-fx-sweep108` 等动效子层的多余背景色与边框。
  - 修复 `.selected-title .trophy-sticker` 沿用历史 `width: 190px; object-position: right center` 导致下方所选版本横幅扫光遮罩（`mask-position: center`）向左错位形成灰块的问题，改为 `width: auto; max-width: 100%; object-position: center`，使扫光严格贴合称号本体。
  - 同步增强 `PARADISE LOST` 主题下版本进度页标签、汇总文案、卡片计数与谱面子项的暗色可读对比度。

### 2. 个人主页名片移除「编辑资料 / 同步成绩」上方横细线与底板泛白条
- 新增高优先级规则清除 `src/features.css` 遗留在 `.player-home.compact-profile .profile-actions` 上的 `border-top: 1px solid #bfa8d340`，彻底去除「编辑资料」与「同步成绩」按钮上方的横细线（`computed border-top-width === 0px`）。
- 将 `PARADISE LOST` 主题下金属底板（`银/金/白金/虹`）名片中的 `.op-next-goal` 改为透明无边框，消除「下一档 OP」行背后多余的半透明白条，与 `X-VERSE-X` 金属质感保持一致。

### 3. 主页玩家等级紧凑化、段位同行对齐与隐藏/显示等高不换行
- **同行紧凑排列**：将 `.home-level-cluster120` 锁定为单行不换行（`flex-wrap: nowrap`），`.home-level-row` 左对齐，官方 SEGA 段位标识（`.home-class-emblem120`，严格保持 `94:46` 原生比例）紧贴眼睛切换按钮置于玩家等级同一水平行。
- **适当缩小等级与段位尺寸**：
  - 桌面端：等级行定高 `26px`、`.player-level-badge` `24px`（星标 `17px`、字号 `12.5px`）、眼睛按钮 `22×22px`、段位图标高 `26px`。
  - 移动端（`<= 760px`）：等级行定高 `23px`、`.player-level-badge` `21px`（星标 `15px`、字号 `11.5px`）、眼睛按钮 `20×20px`、段位图标高 `22px`（`<= 360px` 超窄屏 `19px`）。
- **隐藏/显示绝对等高（`0.00px` 高度抖动）**：为隐藏态占位胶囊 `.home-level-mask` 锁定与 `.player-level-badge` 完全一致的固定高度（桌面 `24px` / 移动 `21px`），无论切换显示还是隐藏玩家等级，整行元素均不换行且名片高度完全不变。

---

## 二、验收与回归记录
- Playwright 多视口实测（已登录金底 `AOI☆R7KU` + `PARADISE LOST`）：
  - **版本进度选中 `Tribute`**：卡片及下方 `Tribute of VERSE` 横幅均 `fxBg = rgba(0, 0, 0, 0)`、`sweepBorder = 0px`，称号清晰无遮挡、无错位灰框。
  - **个人主页名片**：`actionsBorderTop = 0px`，等级徽章、眼睛按钮、SEGA 官方 `CLASS Ⅴ` 图标中心 Y 坐标完全一致（单行对齐），无横向溢出（`scrollOverflow = 0`）：
    - `390×844` 移动端：显示等级名片高 **`344.9px`** === 隐藏等级名片高 **`344.9px`**（`Δ = 0.00px`）。
    - `360×800` 窄屏移动：显示等级 **`337.3px`** === 隐藏等级 **`337.3px`**（`Δ = 0.00px`）。
    - `1440×900` 桌面端：显示等级 **`342.4px`** === 隐藏等级 **`342.4px`**（`Δ = 0.00px`）。
- 全量回归测试：**111/111 组全部通过**（`node scripts/test.mjs`）。
- 三端构建校验：`worker/index.js`、`deploy/cloudflare/_worker.js`、`dist/server/index.js` 三端 SHA-256 完全一致（`6b25cdb411b0bf64c1dcb51365b15308af189513d8a8d58884890f61c9dc2ee0`，172 资源，0 隐私文件）。
- 线上核验：`https://deepchuni.xyz/api/build`（`v121`）、`https://deepchuni.xyz/`、`https://deepchuni.xyz/app.css?v=ed2020496112a6e0` 均返回 `HTTP 200`，规则已生效。
