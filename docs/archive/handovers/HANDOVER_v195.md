# DeepChuni v195 交接记录

- **线上版本**：`v195`（2026-12-03）
- **生产 Worker**：`f5d7163c-ab52-4c90-b689-458269880c1b`（回滚：`v194` `82371c45-754d-4868-937e-bd820c4d7efe`）
- **三端 SHA-256**：`bcf9d394ac10d787a36f7a8b99ad838083bf5edc49d093764d3b615b73823cac`
- **D1 迁移**：无

## 变更文件

- `src/qqbot132.js`：接入 `GROUP_MESSAGE_CREATE` 群消息全量事件，新增 `qq195ParseGroupFull` / `qq195AllowBareGroup` / `qq195ClaimLocalMsg`，支持显式前缀（`/` `.` `!` 含全角）全指令免 `@`、高置信常用指令无前缀直发、活跃猜歌局免 `@` 猜/提示/放弃/高低判断（局外或错模式静默）、屏蔽 `@他人`/`@all` 与 `author.bot` 防循环，并与 `GROUP_AT_MESSAGE_CREATE` 严格按 `msg_id` 双层去重。
- `src/qqbot149.js`：帮助图 R2 缓存前缀升级至 `qqbot-help/v195/`。
- `src/qqbot-render150.js`：帮助一图流副标题补充免 `@` 触发说明。
- `tests/qqbot132.mjs`：新增完整 `v195` `GROUP_MESSAGE_CREATE` 测试套件（前缀、无前缀、30+ 噪声静默、猜歌局内外切换及并发双推去重）。
- 线上核验记录见 `docs/validation/v195/online-check.json`。
