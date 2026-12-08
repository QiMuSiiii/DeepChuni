# DeepChuni v246 更新日志（云代理热更新 + 企鹅 8×8 视觉指纹跨语言精准识别、根除角色库滑屏闪屏与「获取方式」按钮小卡片）

日期：2026-12-08  
基线：`v245`（`cfb7905`）  
生产 Worker：`797305cd-2248-404d-a53e-d2b9df7fbc51`（回滚 v245 `9b2b0bde-cfe6-4c1f-a037-1cf9d14243b6`）  
腾讯云直连代理：`129.204.76.64`（`proxy.deepchuni.xyz:8080`）已现场编译重启生效  
三端 SHA-256：`87592fae4037fdc60a321955b3a05c39837d49ead0b1a88608d8c10ceb753538`  
D1 迁移：无

## 核心变更

1. **修复手机免证书微信直连企鹅装扮未同步 + 新增 8×8 视觉指纹跨语言精准匹配**
   - **定位根因**：腾讯云轻量服务器 `129.204.76.64` 原运行的 `deepchuni-cloud-proxy` 为旧版二进制未拉取企鹅页；同时华立国服存在中文界面译名与页面结构差异风险。
   - **跨语言 100% 精准识别**（`src/penguin-wardrobe244.json`、`src/direct-sync224.js`、`tools/deepchuni-cloud-proxy/{parser.go,scraper.go}`、`tools/deepchuni-sync/collector.js`）：
     - 为全部 `823` 件官方企鹅装扮贴图生成精确 8×8 Box-Average 预乘 RGBA 视觉指纹（`fp`，4-bit 量化 128 字节，玩家实装件零碰撞）并同步 R2 `catalog-data/`（`rev=5fa5a2450c585d84`）。
     - 云代理与 `collector.js` 在抓取 `/mobile/home/` 及 `/mobile/collection/avatarCustom/`（含 `customise`/`avatar` 兜底）时，直接并发读取首页 `.avatar_group` 7 层图层 PNG 计算同款 8×8 视觉指纹上传；服务端 `resolveDirectPenguin245` 优先 ID/名称匹配，未命中或遇中文译名时自动以 8×8 视觉指纹 L1 距离精确还原 7 部位装备 ID。
     - 已通过 SSH 将新版 `tools/deepchuni-cloud-proxy` 推至 `129.204.76.64` 通过 `go test`、编译安装并重启 `deepchuni-cloud-proxy.service` 生效。

2. **根除手机端滑动角色库卡顿与闪屏**（`src/interface85.css`、`src/avatars.css`、`src/avatars.js`）
   - 揪出并移除隐藏在旧样式 `src/interface85.css` 第 284 行的 `.avatar-library-card { content-visibility: auto; contain-intrinsic-size: auto 268px; }`（Android Chrome 滚动容器内卡片进出视口反复重建瓦片导致滑屏闪屏与掉帧的头号元凶），并在 `src/avatars.css` 强制 `content-visibility: visible!important`。
   - 将 `#mascotGallery` 高度单位从随地址栏动态变化的 `dvh` 改为稳定的 `svh`（`height: min(88svh, 780px)` / 移动端 `88svh`），强制 100% 实色不透明弹窗背景（亮色 `#ffffff`、暗色 `#181c28`）、移动端取消大范围阴影、内部滚动区启用 `transform: translateZ(0)` 独立 GPU 层，且打开时聚焦关闭按钮避免自动弹起手机输入法。
   - 精简未选系列时的篇章下拉文案为「全部篇章」，移动端零截断。

3. **角色库卡片「获取条件」改为「获取方式」按钮 + 弹窗内小卡片**（`src/avatars.js`、`src/avatars.css`）
   - 将原卡片底部的多行省略蓝字改为清爽统一的 **`获取方式`** 按钮。
   - 点击「获取方式」在 `#mascotGallery` 内部弹出小卡片（展示角色缩略图、名称、系列/篇章/编号/画师/收录日期与完整中文获取条件），点击「关闭」、外部遮罩或按 `ESC` 仅关闭该小卡片，**100% 停留在原角色库页码与精确滚动位置，绝不退回主页**。

## 验证结果

- 腾讯云代理 `go test -v ./...`：`TestEquippedTrophyAllFormats`、`TestPenguinAvatarParser` 全绿；服务 `active (running)`。
- `tests/v245-avatar-perf-penguin-sync.mjs`：通过（含中文乱译名 + 纯 8×8 视觉指纹 3 槽精准匹配、`contentVisibility !== 'auto'`、实色不透明背景、「获取方式」小卡片打开/关闭保持 `scrollTop=360` 且不退回主页、桌面/移动 390px 截图目检）。
- `tests/v244-avatars-trophies-penguin.mjs`、`dx:doctor`、`verify-release.mjs` 全绿，双域名线上验收见 `docs/validation/v246/online-check.json`。
