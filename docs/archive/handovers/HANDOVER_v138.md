# DeepChuni v138 交接

2026-11-24。接续 `v137` 完成三项核心诉求并直发生产环境（Worker Version `a2a061e6-67bf-4056-959a-9b7336076436`，三端一致 SHA-256 `2da045f0460649d8cffc5c6b6f180a62f5098a4f27a007917c51c9d73278aecc`，123/123 全量回归通过，无 D1 迁移）：

1. **名片与排行榜专属大头头像 + 无大头全身立绘头脸居中（【我的角色】与 Avatar 列表完整展示全身）**：
   - 严格限定大头头像（`/theme/:id?head=1`，优先官方 CHUNITHM-NET 方形大头头像 `character/<gameId>.png`，次选 SEGA 官网缩略图）及无大头全身立绘的头脸居中算法（`analyzeAvatarHead138` / `avatarHeadCropRect138`）仅作用于**名片头像**（主页名片、侧栏通行证、编辑资料预览、导出名片/分表/分数列表）与**排行榜头像**（四榜行、我的排名横幅、上榜设置预览）；
   - **收藏品进度 →【我的角色】**（`object-fit: contain`）与 **Avatar 角色库列表**完整展示全身立绘。
2. **落雪数据源【我的角色】仅保留当前装备角色**：确认落雪 API 仅在 `player.character` 提供当前装备角色等级、不提供其他持有角色等级；落雪/水鱼源在【我的角色】仅保留当前装备角色并清理旧无等级缓存，修复点击「刷新装备角色」后最新角色与等级持久化回写 D1（原生 JSON `userCharacterList` 仍完整展示多角色等级）。
3. **【同分段数据对比】外部对比科学平衡校准**：改用 ChuniSupport 同段中位数（消除 `<950k` 左偏长尾拖拽）+ 国服 `16.5+` 新曲池受限校准与重度下埋自适应微调（配 `#radarExtBandSel138` 手动档位切换器）+ 基于 IQR 与同段百分位排位的对称强弱筛选，全分段强弱输出均衡且零重叠。

[更新日志](UPDATE_LOG_v138.md) · [构建核验](docs/validation/v138/build-verification.json) · [线上验证](docs/validation/v138/online-check.json)
