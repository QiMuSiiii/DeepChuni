# DeepChuni v196 更新日志

- **发布日期**：2026-12-03
- **版本基线**：v195 → **v196**
- **生产部署**：Cloudflare Worker `deepchuni` Version ID `c112365b-dc48-4f10-9c11-29829e630daf`（回滚基线 v195 `f5d7163c-ab52-4c90-b689-458269880c1b`）
- **三端一致 SHA-256**：`31ac5cc9d58d1ba9aa71ce06bb8e202ba1594c817421b38c4df35e187903ccd1`
- **数据库迁移**：无 D1 迁移

## 修复内容

1. **增强 QQ 机器人 `GROUP_MESSAGE_CREATE` 全量群消息字段兼容与无前缀常用写法覆盖**（`src/qqbot132.js`）：
   - 发送者与群标识增加回退兼容：`group_openid || group_id`、`author.member_openid || author.id || author.user_openid`；
   - 文本提取增加 `msg_elements[].text_element.content` 兜底，避免全量事件富文本结构下 `content` 为空被误丢弃；
   - `@机器人` 判定补充支持官方全量事件 `mentions[].is_you === true`，并适当放宽消息/会话 ID 校验字符集；
   - 补齐无前缀白名单漏项：`help`、`定数 15` / `定数 14.8`、`分数 14+`、`cg狂命` / `cf狂命`（无空格连写）及 `看谱猜歌15` / `猜歌14+`（无空格连写），继续保持日常闲聊 100% 静默防误触；
   - 增加脱敏结构化忽略日志（不含正文与用户标识），便于实时定位未知事件或拦截原因。

## 验证结果

- `node tests/qqbot132.mjs`（新增 `help`、`定数 14.8`、`cg狂命`、`author.id + msg_elements`、`mentions.is_you` 测试）、`tests/v180-scheduled-cn-and-autounlock.mjs`、`tests/v188-fitted-constants-b50-cg.mjs`：全部通过
- `node scripts/verify-release.mjs` 与 `npm run dx:online`：`[OK]`。
