# DeepChuni v232 交接

2026 年 12 月 7 日

线上核对起点为 v231，GitHub main 起点为 `1cb602e`。本次接续 v231 已上线源码及 Antigravity 保存在本地的 v232 导出主题和 QQ 导图改动。

## 源码与素材

- `src/share-export.js` 提供共享红蓝光束、龙虎图层、鎏金卡和页脚。光束锚定立绘嘴部，立绘底缘渐淡，主要统计文字从上层绘制。
- `src/level-export99.js` 与 `src/qqbot-render150.js` 复用共享画法。名片与成长战报分别从 `src/profile-card-art.js` 和 `src/insights198.js` 接入。
- `src/assets/theme45/art-mystery-beasts.webp` 是本次新生成的透明立绘图集。左半张嘴的鎏金龙，右半张嘴的鎏金虎，各自有夸张爪子、红珐琅和镜面高光。没有文字、外框或背景。用户给的两张图用作整体风格参考。

## 发布与验证

两个生产域名均核验到 v232 构建和相同的龙虎图集。Worker 版本为 `7b0a9048-1055-4a4d-976a-af01d9f9f16c`，前一版本为 v231。数据库迁移为零。随后的侧身虎与光束修改进入 v233，同步到 GitHub 的源码以最终版本为准。详见 [线上校验](../../validation/v232/online-check.json)。

版式测试使用演示档案及本地 QQ 模拟环境。`tests/v232-speed-and-mystery.mjs` 同时核对实际 JPEG 中长距离光束的两种颜色、导图尺寸、移动端预览及帮助缓存。实测时长仅代表本地热页。
