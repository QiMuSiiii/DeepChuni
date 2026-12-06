# DeepChuni v191 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v190 → **v191**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `6a829da6-8efd-4afe-8008-17b7f7ba5638`（回滚基线 v190 `44662e09-6815-4fb4-9975-481371790244`）
- **三端一致 SHA-256**：`37215a2950f2f4dcb64d901fd9d71b529be9a7978e8a2688806d6da5c2ae1820`
- **数据库迁移**：无 D1 迁移

## 变更内容

1. **正式主站 `https://deepchuni.xyz` 全面开放多人联机房间小游戏**（`src/domain.js`）：
   - 放开 `isMultiplayerGamesEnabled189()` 域名限制，正式站点 `https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`（含移动端直连，无需代理）均可在「小游戏 → 多人房间」体验全部 5 大联机玩法（🎨 你画我猜 / 🎼 看谱面猜歌 / 🔍 曲绘抢答赛 / 🔤 开字母竞速 / ⚡ 线索连环抢答）。
   - **重要隔离保持不变**：`2026-12-10` 国服定时更新曲库提前预览（`CN_PREVIEW_HOSTS182`）仍严格仅限 `workers.dev`，主站 `deepchuni.xyz` 曲库与榜单不受影响。
2. **明确标注「实验功能」与稳定性提示**（`src/mp-rooms189.js`、`src/mp-rooms189.css`）：
   - 多人房间大厅顶部新增醒目但紧凑的实验提示条（浅/暗全主题自适应）：`🧪 实验功能：多人联机房间处于实验测试阶段，可能存在延迟、偶发断连或其他不稳定问题，欢迎通过许愿箱反馈。`
   - 保留模式切换「多人房间 实验」徽标，同步在创建区标题与房间顶栏内标注 `🧪 实验功能 · 可能不稳定` / `🧪 实验`。

## 验证与上线核验

- `node tests/v190-mp-upgrades.mjs`、`node tests/v189-dry-water-jp-multiplayer.mjs`、`node tests/v182-preview-drag-constrange-rates.mjs`：全部通过（确认 `deepchuni.xyz` 开放多人房且 12.10 曲库预览严格隔离）
- `node scripts/verify-release.mjs` 与 `node scripts/dx-doctor.mjs --dry-compose --online`：`[OK]`
- 线上双域名核验（`docs/validation/v191/online-check.json`）：
  - `https://deepchuni.xyz/api/build` → `200`（`v191`），`https://deepchuni.xyz/api/mp/rooms` → `200`
  - `https://deepchuni.qimusi.workers.dev/api/build` → `200`（`v191`），`/api/mp/rooms` → `200`
