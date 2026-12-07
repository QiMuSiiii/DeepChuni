# DeepChuni v233 交接

2026 年 12 月 7 日

以双域名已核验的 v232 为基线。继续用户第二、第三轮构图反馈，完成侧身虎和红蓝对波。

## 维护位置

- `src/assets/theme45/art-mystery-beasts.webp` 是 1056 × 528 的透明图集。左半沿用鎏金龙，右半使用新生成的朝左侧身虎。两张参考图提供鎏金、传奇页游和夸张浮雕风格。
- `src/share-export.js` 负责舞台光、激光层、嘴部坐标与爆闪。在生成图里调用同一套 Canvas 绘制函数。
- 图集线上入口为 `/theme/art-mystery-duel`。QQ 图板的构建修订参与指纹，神秘帮助图使用 v233 缓存键和带版本的 URL。

## 验证与部署

`tests/v232-speed-and-mystery.mjs` 覆盖红蓝激光、主题静态资源、与相同数据的 X-VERSE-X OP 等高、桌面与移动端导出、QQ 图板及缓存。生产 D1 无迁移。线上记录见 [核验文件](../../validation/v233/online-check.json)。
