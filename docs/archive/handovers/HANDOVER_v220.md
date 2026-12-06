# DeepChuni v220 交接记录

- **线上版本**：`v220`（2026-12-05）
- **回滚基线**：`v219`（生产 Worker `38ebc0d8-317b-4b2e-b5e2-ed9c6b2ac5c7`）
- **D1 迁移**：无

## 变更文件

- `src/partner-api.js`（新增）：`POST /api/partner/v1/event` 合作方网关。按 `PARTNER_BOTS` 鉴权，构造与官方机器人兼容的内部事件，调用 `qq132Command`，复用 `qq149Render` 出图并上传 R2，返回文字/图片 URL；含限流、群白名单、消息去重。
- `src/qqbot149.js`：抽出 `qq149Caption(spec)`，`qq149Deliver` 与合作伙伴网关共用标题/说明文案。
- `src/server.js`：新增 `/api/partner/v1/event` 路由（在 CSRF originGuard 之前，使用 Bearer token）。
- `scripts/compose.mjs`：将 `partner-api.js` 排在 `qqbot149.js` 之后、`server.js` 之前拼接。
- `tests/v220-partner-napcat.mjs`：鉴权、帮助长图、去重、群 @、8 位码绑定、绑定后 B50 图片、`fb 1j200`、群设置回归。
- `docs/PARTNER_NAPCAT_API.md`：合作方接口文档。
- `docs/validation/v220/online-check.json`：线上核验。

## Cloudflare Secret

`PARTNER_BOTS`，格式：

```json
{
  "napcat": {
    "token": "<合作方私密 token>",
    "allowGroups": [],
    "allowPrivate": true
  }
}
```

- `allowGroups` 为空表示不限制群；建议上线后填入实际群号。
- token 只发给合作方，不写入仓库、文档或前端。
- 更新 secret 后重新 `wrangler deploy --keep-vars`。

## API 契约

```http
POST https://deepchuni.xyz/api/partner/v1/event
Authorization: Bearer <token>
Content-Type: application/json

{
  "botId": "napcat",
  "messageType": "group",
  "groupId": "123456789",
  "userId": "987654321",
  "messageId": "onebot-message-id",
  "message": "fb 1j200",
  "atMe": true,
  "role": "member",
  "mentions": [{"userId": "111", "nickname": "群友"}]
}
```

响应：

```json
{
  "reply": [
    {"type": "text", "text": "..."},
    {"type": "image", "url": "https://deepchuni.xyz/api/qq-bot/image/<sha256>.png"}
  ],
  "botId": "napcat"
}
```

无命令/重复消息返回 `{"reply":[]}`。

## 身份与绑定

- 内部 `unionOpenid = "napcat:" + QQ号`，`botAppId = botId`，`isPrimaryBot = false`。
- 网站 `/qq-bot` 生成 8 位码；用户在群里发 `绑定 XXXXXXXX`，网关复用官方 `qq132Binding` 完成绑定。
- 绑定后 `b50` / `fb` / `my OP` / 数据源 / 猜歌 / 群榜等全部可用。

## 验证

- `node tests/v220-partner-napcat.mjs` 全绿。
- `node scripts/verify-release.mjs` 三端一致。
- 线上双域名 `/api/build` 为 `v220`，详见 `docs/validation/v220/online-check.json`。

## 已知限制

- 合作方需主动轮询/调用；网关不主动推送，也不代发私聊长图。
- `allowGroups` 为空时默认允许所有群，建议按实际群号收紧。
- 群内踩头等依赖 `qq_group_members199` 的命令，需要对方先绑定并在群内发过至少一条命令以写入成员表。
