# DeepChuni v215 交接记录

- **线上版本**：`v215`（2026-12-04）
- **生产 Worker**：`397d3782-d51c-422c-ab90-9162bb48bf23`（回滚：`v214` `652aa919-8fd6-4554-beeb-9fba25c167a4`）
- **三端 SHA-256**：`a39e67a3768fa5904f7053909c4e408266cfb4b8c110603a2ba6e7a890a79f21`
- **D1 迁移**：无

## 变更文件

- `src/share-export.js`：OP 进度图「定数范围」输入框默认留空（去除 `14.5` / `15.2`），留空提示不报错。
- `src/features107.js`、`src/polish164.css`：重构 `#leaderboardSettings` 上榜设置弹窗为一体化 3 段分段器与紧凑匿名角色条（弹窗高度 ~490px → `339px`，全主题明暗适配）；移除桌面端侧栏 `.partner-orbit` 倾斜椭圆形圆圈，替换为 CHUNITHM 街机棱镜角标 + 柔和斜光 + 亚克力立牌底部微光底座线。
- `docs/validation/v215/online-check.json`：线上核验记录。
