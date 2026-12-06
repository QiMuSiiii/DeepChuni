# DeepChuni v220 更新日志

- **发布日期**：2026-12-05
- **线上版本**：`v220`
- **数据库迁移**：无（0 D1 迁移）

## 更新内容

### 新增 NapCat / NoneBot 合作方机器人网关
新增 `POST /api/partner/v1/event`，让合作方的 NapCat + NoneBot 机器人直接复用官方机器人能力，无需把渲染代码或密钥交给对方。

- **复用全部官方功能**：命令解析、`b50` / `fb` / `fs` / `cg` / `ds` / OP / 版本称号 / 猜歌 / 群榜 / 群设置 / 绑定 / 数据源等，全部走 `qq132Command` 同一套逻辑。
- **复用全部出图**：`qq149Render` + 现有 Canvas/主题/曲绘/评级贴图；图片写入 R2 后返回 URL，合作方直接用 NapCat 发送。
- **身份与绑定**：以 `napcat:<QQ号>` 作为稳定 union 身份，网站 `/qq-bot` 的 8 位码可直接完成绑定；群聊/私聊、跨群互通与官方机器人一致。
- **群状态**：猜歌房间、群设置、群榜等按 `botId` 前缀隔离，不污染官方机器人数据。
- **鉴权**：Cloudflare Secret `PARTNER_BOTS`（JSON，按 `botId` 配置 token/群白名单/私聊开关）。
- **防滥用**：每人 30 次/分钟、每群 120 次/分钟；`qq_bot_receipts132` 按消息 ID 去重；不落聊天正文。
- **响应**：`{ "reply": [{"type":"text","text":"..."},{"type":"image","url":"..."}] }`；无命令时返回空数组，插件保持静默。

### 兼容性
- 官方 QQ 机器人主链路零改动；新增 `src/partner-api.js`，在 `compose.mjs` 中排在 `qqbot149.js` 之后、`server.js` 之前。
- `qq149Deliver` 的图片标题/说明抽成 `qq149Caption`，官方机器人与合作方网关共用，避免两套文案分叉。

## 验证

- `tests/v220-partner-napcat.mjs` 全绿：
  - 无效 token / 未知 bot / 缺 userId 均正确拒绝；
  - `状态` 文字、`帮助` 长图、群 @ 长图；
  - 相同 OneBot `messageId` 第二次返回空回复（去重）；
  - 网站 8 位码绑定成功，绑定后 `b50` 出图；
  - `fb 1j200` 有回复；
  - 群主 `群设置 猜歌 关` 生效，普通成员可查看。
- `verify-release.mjs` 三端一致。

## 已知限制

- 合作方网关是 HTTP 拉取模式：他的 NoneBot 需要主动调用，DeepChuni 不会主动连他的 NapCat。
- 群白名单为空时默认允许所有群；建议上线后按群号收紧。
- 合作方长图与官方机器人使用同一渲染器，但“长图私聊防刷屏”需要插件自行把 `imageUrl` 私聊发送；网关暂不代为私聊。
