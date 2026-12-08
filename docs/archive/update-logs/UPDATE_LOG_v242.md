# DeepChuni v242 更新日志（导出限定「神秘」主题全面重绘：无遮挡咆哮龙虎吐息对波、双镭射眼贯通全图与四圣兽随机入卡）

日期：2026-12-08  
基线：`v241`（`20994cf`）  
生产部署：Cloudflare Worker `3861c7e7-3525-4e2e-b16b-6c2cf16ec26d`（回滚基线 v241 `2d67516f-8dfb-47fd-82d6-df31d7e1ad3e`）  
三端一致性 SHA-256：`b323f2efe001eb25a11e518bddeef39f38ce026d94530b98b1a817d22f8de6bd`  
D1 迁移：无

## 核心变更

1. **导出限定「神秘」主题高饱和红蓝金撞色与视觉重绘**（`src/share-export.js`）
   - 背景与区块牌匾全面升级为高饱和红蓝撞色 + 放射圣光射线 + 竖向荧光光柱 + 底部烈焰 + 24K 鎏金双层铆钉宝石边框 + 交叉神兵与元宝金币，保留全部网页与 QQ 机器人导出图紧凑尺寸，彻底移除无用文字标签/口号贴纸（无 `VIP15`、`一刀999`、`爆` 等多余文字标注）。
2. **龙虎张大嘴无遮挡咆哮吐息对波 + 贯通全图双镭射眼**（`src/share-export.js`、`src/qqbot-render150.js`）
   - 按龙虎张嘴獠牙外缘精准锚定位置并拉开对波走廊，龙与虎完整露脸、獠牙与怒目零遮挡；
   - 龙口喷射细长灼红吐息、虎口喷射细长电蓝吐息，在中轴高能碰撞；
   - 从龙与虎四枚眼瞳直出四道独立贯通全图的红蓝细长镭射激光（不对波、直接穿透整张长图至底边，并通过半透明叠加层避免遮挡下方卡片数字）。
3. **四圣兽（青龙 / 白虎 / 朱雀 / 玄武）高清图集随机入卡与分数清晰度保护**（`src/assets/theme45/art-mystery-fourbeasts.webp`、`src/theme-assets.json`、`src/share-export.js`、`src/profile-card-art.js`、`src/qqbot-render150.js`）
   - 新增 CC0 授权高清油画风四圣兽羽化图集 `/theme/art-mystery-fourbeasts`（`768×768`，266 KB），在 B50 分表、我的 OP、分数列表与定数表下方成绩卡片中按位置哈希随机出现（纯图无文字标注）；
   - 合理控制卡片四圣兽透明度与右下角锚位，并为神秘主题 B50 分数与单曲 Rating 添加浅米白轮廓描边，确保分数文字清晰无遮挡。
4. **QQ 机器人神秘主题帮助图缓存更新**（`src/qqbot149.js`、`tests/v232-speed-and-mystery.mjs`）
   - 帮助图前缀升级至 `qqbot-help/v242/`，线上首次请求自动生成新版神秘主题帮助图。

## 验证与部署结果

- 三端构建与校验：`node scripts/build.mjs` / `build-cloudflare.mjs` / `package-selfhost.mjs` / `verify-release.mjs` 全部通过（SHA-256 `b323f2efe001eb25a11e518bddeef39f38ce026d94530b98b1a817d22f8de6bd`，365 静态资源，0 私有文件）。
- 回归测试：`tests/v232-speed-and-mystery.mjs`（紧凑 OP `1440×1478` 连续红蓝对波 `180/177` 列，OP/B50/分数列表/定数表/帮助图实图目检通过）、`tests/v241-lxns-clean-skin.mjs`、`tests/v239-clean-skin-and-stats-cards.mjs`、`tests/v236-custom-card-export.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs` 全绿。
- 双域名线上验收（`docs/validation/v242/online-check.json`）：`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev` 均返回 `version: v242`、`/theme/art-mystery-fourbeasts` `200 OK`（`272,520` 字节）。
