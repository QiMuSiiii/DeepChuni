# DeepChuni v215 更新日志

- **发布日期**：2026-12-04
- **版本基线**：v214 → **v215**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `397d3782-d51c-422c-ab90-9162bb48bf23`（回滚基线 v214 `652aa919-8fd6-4554-beeb-9fba25c167a4`）
- **三端一致 SHA-256**：`a39e67a3768fa5904f7053909c4e408266cfb4b8c110603a2ba6e7a890a79f21`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **清空 OP 进度图「定数范围」输入框默认预填值**（`src/share-export.js`）：
   - 去掉 `#shareExportOpMin213` / `#shareExportOpMax213` 默认填入的 `14.5` / `15.2`，切到「定数范围」后保持干净留空，输入任意区间即自动生成，留空时展示平静提示而不报错。
2. **精简重构「上榜设置」弹窗**（`src/features107.js`、`src/polish164.css`）：
   - 将原先 3 个臃肿单选大卡片升级为现代 3 段一体化分段器（`公开上榜 / 匿名上榜 / 不参与排名`，高度由 ~76px 压缩至 `42px`，隐藏生硬原生态圆圈），收紧标题栏与匿名角色预览卡，弹窗整体高度由 ~490px 压缩至 **`339px`**（手机 390px 0 溢出，同步适配全部 11 套明暗主题与简洁版）。
3. **移除桌面端侧栏 Avatar 背后倾斜椭圆形圆圈并升级为街机立牌展台**（`src/polish164.css`）：
   - 彻底取消 `.partner-orbit` 的 `border-radius: 50%` 倾斜淡紫椭圆环，替换为随当前主题色调联动的 CHUNITHM 街机棱镜展台：四角极细街机准星角标 + 柔和斜向棱镜高光 + 角色脚底亚克力立牌微光底座线（全 11 套明暗主题与简洁暗色自动适配）。

## 验证结果
- 通过桌面 `1440px` 与移动 `390px` Playwright 实测与 `scripts/verify-release.mjs`；
- 线上实测见 `docs/validation/v215/online-check.json`。
