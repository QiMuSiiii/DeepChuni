# DeepChuni v195 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v194 → **v195**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `f5d7163c-ab52-4c90-b689-458269880c1b`（回滚基线 v194 `82371c45-754d-4868-937e-bd820c4d7efe`）
- **三端一致 SHA-256**：`bcf9d394ac10d787a36f7a8b99ad838083bf5edc49d093764d3b615b73823cac`
- **数据库迁移**：无 D1 迁移

## 更新内容

1. **QQ 机器人正式支持群聊免 `@`（接入 `GROUP_MESSAGE_CREATE` 群消息全量模式）**（`src/qqbot132.js`、`src/qqbot149.js`、`src/qqbot-render150.js`）：
   - Webhook 入口同时支持 `GROUP_AT_MESSAGE_CREATE`、`GROUP_MESSAGE_CREATE` 与 `C2C_MESSAGE_CREATE`，未开启全量权限的群 100% 保持原 `@大肥鹅` 行为不变；
   - **三层安全路由与防误触机制**：
     - **显式前缀（全量解锁）**：带 `/`、`／`、`.`、`。`、`!`、`！` 任一前缀（如 `/b50`、`.cg 狂命`、`!帮助`、`。看谱猜歌`）可直接触发所有指令；
     - **无前缀直发（高置信白名单）**：支持 `b50`、`混合b50`、`拟合b50`、`cg 曲名`、`查歌 曲名`、`查谱 曲名`、`定数表 15`、`ds 14.8`、`fs 14+`、`sssp 15`、`我的OP`、`op 14+`、`版本称号 verse`、`看谱猜歌`、`wordle`、`绑定 <8位码>` 等明确指令直接免 `@` 触发；同时严格屏蔽空消息、单字母、日常闲聊误触（如 `版本更新了`、`分数好低`、`aj了！`、`查歌怎么用`）、`@他人` / `@全体成员` 以及机器人自身消息防死循环；
     - **猜歌局内免 `@` 互动**：仅当当前群存在活跃猜歌局时，允许免 `@` 直接发 `猜 曲名`、`开 a`、`提示`、`换一段`、`放弃`、`高`/`低`/`相等`；无进行中猜歌局或模式不匹配时完全静默不刷屏、不产生多余 D1 写入；
   - **双层原子去重**：新增内存级去重缓存 `qq195SeenMsgIds` 叠加 D1 `qq_bot_receipts132` 主键去重，即使开放平台对同一条 `@` 消息同时推送 `GROUP_AT_MESSAGE_CREATE` 与 `GROUP_MESSAGE_CREATE` 也严格只回复一次；
   - 同步更新 `/qq-bot` 引导文案与帮助一图流提示（R2 缓存前缀升级至 `qqbot-help/v195/`）。

## 验证结果

- `node tests/qqbot132.mjs`（新增 `GROUP_MESSAGE_CREATE` 前缀触发、无前缀白名单、30+ 日常闲聊/防循环拦截、猜歌局内/局外静默行为及 AT+全量同 `msg_id` 并发双推去重测试）：全部通过
- `node tests/v180-scheduled-cn-and-autounlock.mjs` 与 `node tests/v188-fitted-constants-b50-cg.mjs`：全部通过
- `node scripts/verify-release.mjs` 与 `npm run dx:online`：`[OK]`
- 线上双域名与 `/qq-bot` 实时核验记录见 `docs/validation/v195/online-check.json`。
