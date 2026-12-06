# v145 · 桌面端名片居中定宽（760px）与称号水平/垂直双轴居中修复

2026-11-25。接续 `v144`，完成 2 项桌面端个人主页名片视觉与排版修复：(1) **修复桌面端名片过长问题**：撤销 `v142` 引入的 `#profilePage .player-home.compact-profile { max-width: none !important; }`，在 `>=761px` 恢复 `width: 100%; max-width: 760px; margin-left: auto; margin-right: auto;` 的经典紧凑居中比例，消除宽屏下 `1140px–1280px` 过度拉伸导致的头像区与 Rating 区大段留白；(2) **修复桌面端称号不居中问题**：在 `>=961px` 桌面端将 `.profile-top`（`CHUNITHM` / 演示标签与底板档位徽章）精准定位于名片左上/右上角（`top: 10px; left: 16px; right: 16px`），让 `.top-trophy` 在名片顶栏中同时实现 **水平 `0.0px` 绝对居中** 与 **垂直居中（顶/底间距均衡 `15px` vs `14px`，垂直偏差由 `32.4px` 降至 `<= 1.0px`）**，并通过对称安全留白（`padding: 2px 92px`）确保全部 4 类称号（版本图称号 `.ver-trophy-fx108`、纯图称号、CHUNITHM-NET 文字称号板 `.net-title-plate`、终焉理论称号 `.theory-seal-sovereign143`）与左右角标始终保持充足间距且零碰撞；移动端（`<=760px`）与平板端（`768px`）保持原堆叠排版零回归。三端运行时字节级一致（SHA-256 `e21f39704b7f22bafbef6474b3d05600e673c058d2a2cadd965dd133ee604f30`，`43,357,394` 字节，293 静态资产，1,984 曲绘），**`132 / 132`** 组回归全绿（新增 `tests/v145-desktop-profile-centering-browser.mjs`），已使用 `--keep-vars` 直接发布至 Cloudflare 生产环境（Worker Version ID `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，回滚基线 `24b70aef-e848-4809-b7d1-f25bf7159e73`，无 D1 迁移）。

## 1. 修复桌面端主页名片过长
- **变更前**：`src/arcade-hud141.css` 在 `@media (min-width: 961px)` 下对 `#profilePage .player-home.compact-profile` 设置了 `max-width: none !important;`，导致 `1440px` / `1920px` 桌面端名片横向拉宽至 `1140px–1280px`，白底玩家信息区与 OP 数值条中间出现大段空旷留白。
- **变更后**（`src/arcade-hud141.css` 第 11E 节与第 16 节）：
  - 在 `@media (min-width: 761px)` 与 `@media (min-width: 961px)` 统一恢复 `width: 100% !important; max-width: 760px !important; margin-left: auto !important; margin-right: auto !important;`，名片在主栏中保持水平 `0.0px` 居中与经典街机卡比例。

## 2. 修复桌面端称号水平/垂直双轴不居中
- **变更前**：`.profile-top`（左上角 `CHUNITHM`、右上角 `金底` 等小标签）独占一整行 `22.4px` 高度，将 `.top-trophy` 整体向下推挤，导致名片顶边至称号上方留白 `43.4px`，而称号下方至玩家白框仅 `11.0px`（垂直偏移 `+32.4px`），在宽屏金属底板上显得明显下沉不居中。
- **变更后**（`src/arcade-hud141.css` Section 16）：
  - 在 `@media (min-width: 961px)` 将 `#profilePage .player-home.compact-profile > .profile-top` 定位于左右顶角（`position: absolute; top: 10px; left: 16px; right: 16px; z-index: 4; pointer-events: none`）。
  - `#profilePage .player-home.compact-profile > .top-trophy` 采用对称内边距（`padding: 2px 92px; margin: 0 auto 12px`），并将版本图称号（`.ver-trophy-fx108.ver-fx-plate`）、纯图称号、文字称号板（`.net-title-plate`）与终焉理论称号（`.theory-seal-sovereign143`）统一约束在对称中央通道（`max-width: min(100%, 520px); margin: 0 auto`）。
  - 实测 `1024px / 1440px / 1920px` 全部 3 类称号均达成：卡片宽 `760px`、卡片居中偏移 `0.0px`、称号水平偏移 `0.0px`、称号顶底垂直差 `<= 1.0px`（`15px` vs `14px`）、距左右角标净距 `>= 35px` 零遮挡；`390px` 移动端维持原有上下堆叠结构不变。

## 3. 构建、全量测试与生产验收
- **三端构建一致**：SHA-256 `e21f39704b7f22bafbef6474b3d05600e673c058d2a2cadd965dd133ee604f30`（`43,357,394` 字节，Cloudflare Worker `8,354,817` 字节 / gzip `3,797,614` 字节，293 静态资产，1,984 曲绘；`appRevision: "37fb5a20646c403c"`、`cssRevision: "608c283905898026"`、`storyRevision: "5a1a3945a93bd16b"`、`interfaceRevision: "b0cef4423a778efe"`，见 `docs/validation/v145/build-verification.json`）。
- **回归测试**：全部 **`132 / 132`** 组回归测试一次性全绿（新增 `tests/v145-desktop-profile-centering-browser.mjs`，见 `docs/validation/v145/test-results.json`）。
- **生产部署与线上核验**：已使用 `--keep-vars` 发布至 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（Worker Version ID `f70f11cd-215d-40d6-9c9e-23f8e926f2cc`，回滚基线 `24b70aef-e848-4809-b7d1-f25bf7159e73`，无 D1 迁移），双域名 `/api/build`、`/healthz` 与桌面/移动实机布局核验通过（见 `docs/validation/v145/online-check.json`）。
- **已知限制**：维持 `v144` 说明不变。
