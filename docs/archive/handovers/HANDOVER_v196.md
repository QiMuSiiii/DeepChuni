# DeepChuni v196 交接记录

- **线上版本**：`v196`（2026-12-03）
- **生产 Worker**：`c112365b-dc48-4f10-9c11-29829e630daf`（回滚：`v195` `f5d7163c-ab52-4c90-b689-458269880c1b`）
- **三端 SHA-256**：`31ac5cc9d58d1ba9aa71ce06bb8e202ba1594c817421b38c4df35e187903ccd1`
- **D1 迁移**：无

## 变更文件

- `src/qqbot132.js`：补齐 `GROUP_MESSAGE_CREATE` 的 `author.id` / `group_id` / `msg_elements` / `mentions.is_you` 兼容，补充无前缀 `help`、`定数 <等级>`、`分数 <等级>`、`cg/cf` 无空格连写及猜歌无空格筛选，并输出脱敏诊断日志。
- `tests/qqbot132.mjs`：补充上述全量群消息兼容与无空格连写断言。
