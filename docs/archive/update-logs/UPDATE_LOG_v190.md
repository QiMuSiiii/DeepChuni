# DeepChuni v190 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v189 → **v190**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `44662e09-6815-4fb4-9975-481371790244`（回滚基线 v189 `187bc24c-1caa-40cf-ab06-82c59ef7155d`）
- **三端一致 SHA-256**：`8ea274582e2e6f22152d2faa1587bd4724ff3ae2fb9fbfa47f8c07eddbc4b6fe`
- **数据库迁移**：无 D1 迁移（继续零迁移复用 `qq_bot_contexts149`）

## 核心升级（`https://deepchuni.qimusi.workers.dev` 多人联机房间实验版）

1. **房主随时结束当前游戏并切换其他玩法**：
   - `POST /api/mp/rooms/:code/next`（`action: 'lobby'`）放开至全部状态（`lobby / picking / playing / reveal / finished`），房主点击顶栏「结束/切玩法」即可立即中止当前对局返回准备大厅，保留房间内全部成员并直接重选玩法开局。
2. **「抢答提交区」与「房间聊天室」彻底分离 + 防剧透**：
   - 拆分为独立「抢答提交区」（`POST /api/mp/rooms/:code/guess`）与「房间聊天室」（`POST /api/mp/rooms/:code/chat`）；
   - 抢答猜错仅在抢答区就地提示，不再污染聊天室也不触发冗余 D1 写入；聊天室全阶段可自由交流，对局期间若包含未猜出曲名/别名关键词会自动拦截防剧透并引导至抢答框。
3. **新增第 5 种联机玩法：🎼 看谱面猜歌（`chartle_race`）**：
   - 接入 `sdvxin-charts151` 与 `chartle-crops151` 真实 1:1 比例 `sdvx.in` 实谱切片（支持 MASTER 与 ULTIMA，绝不纵向压扁），每 12 秒自动扩增 1→2→3 组实谱切片并掉落 5 档线索（难度 / 版本曲风 / 定数 BPM 物量 / 曲师谱师 / 曲名长度与别名提示），首杀触发 12 秒全员冲刺。
4. **玩家昵称与头像全链路展示**：
   - 大厅顶栏新增 6 款官方萌宠/鲸鱼娘头像选择（已登录自动优先沿用当前玩家头像），头像与昵称同步显示在玩家排行榜、聊天消息行与结算领奖台。
5. **自定义房间名 + 公开/私密房间（默认公开）**：
   - 创建房间支持自定义房间名称（最多 24 字，留空自动命名）与房间权限切换（默认 🌐 公开房间）；
   - 私密房间严格不出现在公开房间大厅列表，仅可凭 6 位房间码或 `?room=CODE` 分享链接进入，访问分享链接时大厅顶部弹出专属邀请进房卡片；进房后顶栏清晰展示房间码、自定义房名与公开/私密徽章。
6. **移动端极致紧凑高效率排版**：
   - 进入房间后在移动端（`≤ 820px`）自动收起冗余页面外框、演示栏与重复顶栏，主舞台与画布/实谱切片横向全宽铺开，将「聊天室 / 排行」合并为底部双标签页，360px 窄屏单屏即可同览房间顶栏、对局舞台、抢答区与聊天/排行，零横向溢出。

## 验证与隔离结果

- `node tests/v190-mp-upgrades.mjs`：通过（覆盖全 5 玩法、房主随时切玩法、抢答/聊天分离与防剧透、公开/私密隔离、头像昵称、桌面 1440px 与手机 360px 视觉与 0 溢出实测）
- `node tests/v189-dry-water-jp-multiplayer.mjs` 与近期 10 套回归测试（`dx-test --recent 10`）：全部通过
- `node scripts/verify-release.mjs`：三端一致性与校验全部通过
- 线上双域名核验（`docs/validation/v190/online-check.json`）：
  - `https://deepchuni.xyz/api/build` → `200`（`v190`），`https://deepchuni.xyz/api/mp/rooms` → `404`（主站 100% 隔离）
  - `https://deepchuni.qimusi.workers.dev/api/build` → `200`（`v190`），`https://deepchuni.qimusi.workers.dev/api/mp/rooms` → `200`
