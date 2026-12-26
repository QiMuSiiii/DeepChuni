# DeepChuni × NapCat / NoneBot 合作方机器人完整接入文档

> 适用对象：使用 **NapCat + NoneBot2（OneBot 11）** 的 QQ 机器人开发者。
> 目标：不注册官方 QQ 机器人、不维护第二套查分/出图逻辑，直接复用 DeepChuni 官方「大肥鹅」的全部命令、绑定、猜歌、群榜、群设置与图片渲染。
>
> 文档版本：v220 · 2026-12-05
> 站方接口：`https://deepchuni.xyz/api/partner/v1/event`

---

## 目录

1. [整体架构](#1-整体架构)
2. [你能得到什么](#2-你能得到什么)
3. [准备工作](#3-准备工作)
4. [5 分钟快速接通](#4-5-分钟快速接通)
5. [API 详细说明](#5-api-详细说明)
6. [OneBot 事件字段映射](#6-onebot-事件字段映射)
7. [完整 NoneBot 插件示例](#7-完整-nonebot-插件示例)
8. [账号绑定](#8-账号绑定)
9. [支持的命令](#9-支持的命令)
10. [图片与长图](#10-图片与长图)
11. [群设置与猜歌](#11-群设置与猜歌)
12. [错误码与排查](#12-错误码与排查)
13. [安全与隐私](#13-安全与隐私)
14. [部署与运维](#14-部署与运维)
15. [联调验收清单](#15-联调验收清单)
16. [常见问题](#16-常见问题)
17. [更新记录](#17-更新记录)

---

## 1. 整体架构

```text
QQ 群 / 私聊
   │
   ▼
NapCat（登录你的 QQ 号，OneBot 11）
   │  WebSocket / HTTP
   ▼
NoneBot2（你的服务器）
   │  你的插件把消息整理成 JSON
   │  HTTPS POST（只出站，不需要公网入站）
   ▼
DeepChuni Worker
   ├─ 鉴权（PARTNER_BOTS token）
   ├─ 复用官方命令解析 / 绑定 / 猜歌 / 群榜 / 群设置
   ├─ 复用官方 Canvas 渲染器出图
   └─ 图片写入 R2，返回公开 URL
   │
   ▼
{ "reply": [ {"type":"text"}, {"type":"image","url":"..."} ] }
   │
   ▼
NoneBot 用 NapCat 发回群 / 私聊
```

关键点：

- DeepChuni **不会主动连接**你的 NapCat，也不会向你的服务器推送消息。
- 你的 NoneBot 是主动方；只需要能出站访问 `https://deepchuni.xyz`。
- 不需要开放 80/443 入站，不需要公网 IP，不需要官方 QQ 机器人 AppID。
- 命令解析、绑定、出图都在 DeepChuni 完成；你的插件只做“转发消息 + 发送回复”。

---

## 2. 你能得到什么

| 能力 | 说明 |
| :--- | :--- |
| 全部官方命令 | `b50` / `fb` / `fs` / `cg` / 定数表 / OP / 版本称号 / 达成率 / 随机曲 等 |
| 账号绑定 | 网站 `/qq-bot` 生成 8 位码，群内发送 `绑定 XXXXXXXX` 即可 |
| 个人成绩 | 绑定后 `b50` / `fb 1j200` / `我的OP` / 数据源 等全部可用 |
| 图片出图 | 与官方机器人同一套 Canvas：主题、曲绘、评级/点灯贴图、1080px 长图 |
| 猜歌小游戏 | 曲绘猜歌 / 看谱猜歌 / 开字母 / Wordle / 高低擂台 |
| 群生态 | 群榜 / 群 OP 榜 / 群单曲 / 踩头 @群友 / 群猜歌榜 |
| 群设置 | 群主/管理员开关猜歌、长图私聊 |
| 多群使用 | 一个 botId 可在多个群使用；状态按群隔离 |
| 多机器人 | 站方可在 `PARTNER_BOTS` 里加多个 botId，共用同一套接口 |

---

## 3. 准备工作

### 3.1 你需要的环境

- Python 3.10+
- NoneBot2
- `nonebot-adapter-onebot`（OneBot 11）
- `httpx`
- 已登录的 NapCat，NoneBot 能连上它的 WS/HTTP
- 服务器能出站访问 `https://deepchuni.xyz`（不要用 `workers.dev`，国内不稳）

### 3.2 站方提供给你的参数

| 参数 | 示例 | 说明 |
| :--- | :--- | :--- |
| 接口地址 | `https://deepchuni.xyz/api/partner/v1/event` | 固定 |
| `botId` | `napcat` | 站方分配，不要改 |
| `token` | `dcnapcat_...` | **私密**，只放服务端环境变量 |

> token 等同于密码。不要发群、不要截图、不要提交到 Git 仓库。泄露后联系站方轮换。

### 3.3 不需要的东西

- 不需要官方 QQ 机器人 AppID / AppSecret
- 不需要 QQ 开放平台回调地址
- 不需要公网域名 / 端口映射
- 不需要自己实现查分、定数、Canvas、R2

---

## 4. 5 分钟快速接通

### 第 1 步：配置环境变量

在 NoneBot 的 `.env` 或 `.env.prod`：

```dotenv
DEEPCHUNI_PARTNER_URL=https://deepchuni.xyz/api/partner/v1/event
DEEPCHUNI_PARTNER_BOT_ID=napcat
DEEPCHUNI_PARTNER_TOKEN=dcnapcat_你的token
```

### 第 2 步：放入插件

把第 7 节的插件代码放到：

```text
nonebot_plugin_deepchuni/
  __init__.py
  api.py
  config.py
```

### 第 3 步：启动 NoneBot + NapCat

确保 NapCat 已登录，NoneBot 能收到群/私聊消息。

### 第 4 步：私聊测试

给机器人发：

```text
状态
```

应回复：

```text
大肥鹅已连接 DeepChuni · v220
```

### 第 5 步：群里测试

```text
@机器人 帮助
```

应收到高清指令长图。

### 第 6 步：绑定

用户打开 `https://deepchuni.xyz/qq-bot` 登录，复制 8 位码，在群里发：

```text
@机器人 绑定 ABCD2345
```

绑定成功后：

```text
@机器人 b50
@机器人 fb 1j200
```

均应收到图片。

---

## 5. API 详细说明

### 5.1 请求

```http
POST https://deepchuni.xyz/api/partner/v1/event
Authorization: Bearer <token>
Content-Type: application/json
User-Agent: DeepChuni-NoneBot/1.0
```

### 5.2 请求体字段

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `botId` | string | 是 | 站方分配，例如 `napcat` |
| `messageType` | string | 是 | `group` 或 `private` |
| `groupId` | string | 群聊必填 | QQ 群号 |
| `userId` | string | 是 | 发送者 QQ 号 |
| `messageId` | string | 建议 | OneBot `message_id`，用于去重；缺失时自动生成 |
| `message` | string | 是 | **去掉 @机器人 的纯文本**，最长 500 字 |
| `atMe` | boolean | 群聊建议 | 是否 @ 了机器人；`false` 按免 @ 模式解析 |
| `role` | string | 建议 | `owner` / `admin` / `member`，群设置权限用 |
| `mentions` | array | 可选 | 被 @ 的群友：`{ "userId": "123", "nickname": "昵称" }` |

### 5.3 群聊请求示例

```json
{
  "botId": "napcat",
  "messageType": "group",
  "groupId": "123456789",
  "userId": "987654321",
  "messageId": "1234567890",
  "message": "fb 1j200",
  "atMe": true,
  "role": "member",
  "mentions": [
    { "userId": "111111", "nickname": "群友A" }
  ]
}
```

### 5.4 私聊请求示例

```json
{
  "botId": "napcat",
  "messageType": "private",
  "userId": "987654321",
  "messageId": "1234567891",
  "message": "b50"
}
```

### 5.5 成功响应

```json
{
  "reply": [
    { "type": "text", "text": "B50 分表 · 国服 · 中二节奏2027" },
    { "type": "image", "url": "https://deepchuni.xyz/api/qq-bot/image/<sha256>.png" }
  ],
  "botId": "napcat"
}
```

### 5.6 空响应

以下情况返回空数组，插件应保持静默：

```json
{ "reply": [], "botId": "napcat", "reason": "ignored" }
```

- 文本没有匹配到任何命令；
- 群聊未 @ 且不是免 @ 命令；
- 同一条 `messageId` 已处理过（去重）；
- 该群已关闭猜歌，且消息是猜歌相关。

### 5.7 错误响应

```json
{ "error": "合作方 token 无效" }
```

| HTTP | 含义 | 处理 |
| :--- | :--- | :--- |
| 400 | 请求体字段缺失/格式错误 | 检查 `userId` / `groupId` / JSON |
| 401 | `botId` 未配置或 token 错误 | 核对站方给的 token |
| 403 | 该群未授权 / 私聊被关闭 | 联系站方加群白名单 |
| 413 | 请求体超过 32KB | 缩短消息 |
| 429 | 频率过高 | 降低调用频率，稍后重试 |
| 503 | 服务暂时不可用 | 稍后重试 |

> 业务错误（例如“请先绑定”“该谱面未游玩”）通常返回 `200` + `reply` 文本，按普通回复发送即可。

### 5.8 状态心跳上报（可选：`POST /api/partner/v1/status`）

合作方插件可按周期（推荐 `120` 秒）及状态变化时向轻量端点上报 NapCat QQ 登录状态，供管理后台「QQ 机器人」页展示在线状态与 24 小时历史；不接入不影响 `/api/partner/v1/event` 任何业务。

```http
POST https://deepchuni.xyz/api/partner/v1/status
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "botId": "napcat",
  "status": "online",
  "reason": "ok",
  "observedAt": 1765200000000,
  "intervalSec": 120
}
```

- `botId`（必填）：与 `/api/partner/v1/event` 相同。
- `status`（必填）：仅允许 `online` | `offline` | `unknown`：
  - `online`：OneBot `get_status` 明确返回 `online === true` 且 `good !== false`；
  - `offline`：**仅**当 `get_status` 明确返回 `online === false`（QQ 明确未登录）时上报；
  - `unknown`：`good === false`（且 `online !== false`）、`get_status` 超时/报错、OneBot 断连（建议 10 秒防抖）等无法确认 QQ 未登录的异常均上报 `unknown`，并通过 `reason` 区分原因；
  - 服务端会在超时（默认 `5` 分钟，即 `max(300s, 2.5 × intervalSec)`）未收到心跳时独立判定「失联（`stale`）」。
- `reason`（可选）：`ok` | `qq_offline` | `service_not_good` | `onebot_disconnected` | `probe_failed` | `other`。
- `observedAt`（可选，Unix 毫秒时间戳）：用于服务端乱序保护，早于已保存最新状态的事件返回 `200` + `{"ok":true,"accepted":false,"ignored":"out_of_order"}` 且不会覆盖新状态。
- `intervalSec`（可选，默认 `120`，范围 `30–600`）：预期心跳间隔秒数。
- 限流与体积：单请求上限 `4 KiB`，单 `botId` 上限 `12 次/分钟`（独立于业务指令限流，不计入指令调用量）。

---

## 6. OneBot 事件字段映射

以 `nonebot-adapter-onebot` v11 为例：

| API 字段 | OneBot 来源 | 说明 |
| :--- | :--- | :--- |
| `messageType` | `event.message_type` | `group` / `private` |
| `groupId` | `event.group_id` | 仅群聊 |
| `userId` | `event.user_id` | 发送者 QQ |
| `messageId` | `event.message_id` | 原样转字符串 |
| `message` | `event.get_plaintext().strip()` | 已去掉 @ 段 |
| `atMe` | `event.is_tome()` | 群聊是否 @ 机器人 |
| `role` | `event.sender.role` | 仅群聊；`owner` / `admin` / `member` |
| `mentions` | 遍历 `event.get_message()` 的 `at` 段 | 排除 `all` 和机器人自己 |

### 6.1 为什么要传 `messageId`

服务端用 `botId + 群/私聊 + messageId` 做去重。NapCat / OneBot 可能因重连、双推导致同一消息重复上报；带上 `messageId` 可以保证只回复一次。

### 6.2 群聊免 @

- `atMe = true`：按 `@机器人` 模式解析，所有命令都可用。
- `atMe = false`：服务端走免 @ 模式，只响应高置信命令（`b50`、`查歌`、`定数`、`猜歌` 等），普通闲聊静默。
- 如果你的群消息量大，建议只在 `atMe=true` 或文本命中常用命令时才调用接口，降低请求量。

### 6.3 @ 群友

`踩头 @群友` 需要把被 @ 的群友放进 `mentions`：

```python
mentions = [
    {"userId": str(seg.data["qq"]), "nickname": ""}
    for seg in event.get_message()
    if seg.type == "at" and str(seg.data.get("qq", "")).isdigit()
]
```

服务端会用群成员表解析对方；对方需要先绑定并至少发过一条命令。

---

## 7. 完整 NoneBot 插件示例

### 7.1 环境变量

在 NoneBot 的 `.env` 或 `.env.prod`：

```dotenv
DEEPCHUNI_PARTNER_URL=https://deepchuni.xyz/api/partner/v1/event
DEEPCHUNI_PARTNER_BOT_ID=napcat
DEEPCHUNI_PARTNER_TOKEN=dcnapcat_你的token
DEEPCHUNI_FORWARD_ALL_GROUP=false
```

`DEEPCHUNI_FORWARD_ALL_GROUP`：

- `false`：群聊只在 @机器人 或文本命中常用命令时才请求接口，节省请求量；
- `true`：群内所有文本都转发，支持最完整的免 @ 体验，但请求量更大。

### 7.2 `api.py`

```python
import os
import httpx
from nonebot.log import logger

API = os.getenv("DEEPCHUNI_PARTNER_URL", "https://deepchuni.xyz/api/partner/v1/event")
TOKEN = os.getenv("DEEPCHUNI_PARTNER_TOKEN", "")
BOT_ID = os.getenv("DEEPCHUNI_PARTNER_BOT_ID", "napcat")

client = httpx.AsyncClient(
    timeout=httpx.Timeout(15.0, connect=5.0),
    headers={
        "Content-Type": "application/json",
        "User-Agent": "DeepChuni-NoneBot/1.0 (+https://deepchuni.xyz)",
    },
)

async def dispatch(payload: dict) -> list[dict]:
    if not TOKEN:
        logger.error("DEEPCHUNI_PARTNER_TOKEN is empty")
        return []
    try:
        resp = await client.post(
            API,
            json=payload,
            headers={"Authorization": f"Bearer {TOKEN}"},
        )
    except httpx.TimeoutException:
        logger.warning("DeepChuni partner timeout")
        return []
    except httpx.HTTPError as e:
        logger.warning(f"DeepChuni partner network error: {e}")
        return []

    if resp.status_code == 401:
        logger.error("DeepChuni partner token invalid")
        return []
    if resp.status_code == 403:
        logger.warning("DeepChuni partner group not allowed")
        return []
    if resp.status_code == 429:
        logger.warning("DeepChuni partner rate limited")
        return []
    if resp.status_code != 200:
        logger.warning(f"DeepChuni partner HTTP {resp.status_code}")
        return []

    try:
        data = resp.json()
    except Exception:
        return []
    return data.get("reply", [])
```

> 生产环境请从环境变量读取 `API`、`TOKEN`、`BOT_ID`，不要写死在代码里。

### 7.3 `__init__.py`

```python
import os
import re
from nonebot import on_message
from nonebot.adapters.onebot.v11 import MessageEvent, MessageSegment

from .api import BOT_ID, dispatch

FORWARD_ALL_GROUP = os.getenv("DEEPCHUNI_FORWARD_ALL_GROUP", "false").lower() == "true"

matcher = on_message(priority=99, block=False)

# 免 @ 模式下，只转发看起来像命令的文本，降低请求量
BARE_HINT = re.compile(
    r"^(?:"
    r"b\d{1,3}|old\s*b?30|o30|"
    r"(?:混合|拟合|全曲混合).*|"
    r"(?:自定义分表|分表|fb)(?:\s+\S|(?=[-\dA-Z\u4e00-\u9fff\u3040-\u30ff]))|"
    r"(?:查歌|搜歌|查谱|查分|cg|cf)\s*\S|"
    r"(?:定数表|定数|ds)\s*\S|"
    r"(?:分数列表|分数|fs)\s*\S|"
    r"(?:我的op|op\s|等级op|分类op)|"
    r"(?:sssp|sss|ajc|aj|fc|ssp|ss|sp|s)\s*\S|"
    r"(?:随机|sj)\s*\S|"
    r"(?:版本称号|版本曲目|版本|vt|legend|tribute|spirit)\s*\S|"
    r"(?:猜歌|看谱猜歌|wordle|开字母|高低擂台|猜|开|提示|换一段|放弃)|"
    r"(?:群设置|群榜|群op榜|群单曲|课题排行榜|课题排行|课题榜|踩头|绑定|绑定状态|签到$|打卡$|同步|刷新|sync|传分|录入|update|撤销传分|数据源|合并数据源|默认含删除曲|默认删除曲|含删除曲)"
    r")",
    re.I,
)

def build_payload(event: MessageEvent) -> dict:
    is_group = event.message_type == "group"
    payload = {
        "botId": BOT_ID,
        "messageType": "group" if is_group else "private",
        "userId": str(event.user_id),
        "messageId": str(event.message_id),
        "message": event.get_plaintext().strip(),
        "atMe": bool(is_group and event.is_tome()),
        "role": getattr(event.sender, "role", "") if is_group else "",
        "mentions": [
            {"userId": str(seg.data["qq"]), "nickname": ""}
            for seg in event.get_message()
            if seg.type == "at" and str(seg.data.get("qq", "")).isdigit()
        ],
    }
    if is_group:
        payload["groupId"] = str(event.group_id)
    return payload

@matcher.handle()
async def _(event: MessageEvent):
    text = event.get_plaintext().strip()
    if not text:
        return

    is_group = event.message_type == "group"
    if is_group and not event.is_tome() and not FORWARD_ALL_GROUP:
        if not BARE_HINT.match(text):
            return

    payload = build_payload(event)
    if not payload.get("message"):
        return

    replies = await dispatch(payload)
    for seg in replies:
        if seg.get("type") == "text" and seg.get("text"):
            await matcher.send(seg["text"])
        elif seg.get("type") == "image" and seg.get("url"):
            await matcher.send(MessageSegment.image(seg["url"]))
```

> `block=False` 让其他插件仍可响应；如果你的机器人只做 DeepChuni，可改 `block=True`。

### 7.4 `bot.py` 中加载插件

```python
import nonebot
from nonebot.adapters.onebot.v11 import Adapter

nonebot.init()
driver = nonebot.get_driver()
driver.register_adapter(Adapter)
nonebot.load_plugin("nonebot_plugin_deepchuni")
nonebot.run()
```

### 7.5 可选：使用 NoneBot 配置系统

如果你更习惯 NoneBot 的 `get_plugin_config`，可以定义：

```python
from pydantic import BaseModel

class Config(BaseModel):
    deepchuni_partner_url: str = "https://deepchuni.xyz/api/partner/v1/event"
    deepchuni_partner_bot_id: str = "napcat"
    deepchuni_partner_token: str = ""
    deepchuni_forward_all_group: bool = False
```

但上面的示例直接读环境变量，已经可以独立运行；两者选一种即可。

```python
import nonebot
from nonebot.adapters.onebot.v11 import Adapter

nonebot.init()
driver = nonebot.get_driver()
driver.register_adapter(Adapter)
nonebot.load_plugin("nonebot_plugin_deepchuni")
nonebot.run()
```

### 7.6 NapCat 配置

- NapCat 正常登录 QQ；
- NoneBot 的 OneBot 11 适配器连接到 NapCat 的 WS/HTTP；
- 确保群消息与私聊消息都能收到；
- 无需改 NapCat 的公网/回调设置。

---

## 8. 账号绑定

### 8.1 用户操作

1. 打开 `https://deepchuni.xyz/qq-bot`；
2. 登录 DeepChuni 账号；
3. 页面显示 8 位绑定指令，例如：

```text
绑定 ABCD2345
```

4. 在群里 @机器人 发送，或私聊发送；
5. 收到「绑定成功」后即可使用个人命令。

### 8.2 说明

- 绑定码 10 分钟内有效，只能使用一次；
- 绑定的是 `napcat:<QQ号>` 身份，跨群/私聊互通；
- 解绑：发送 `解绑`，或在 `/qq-bot` 页面逐条解除；
- 查看：发送 `绑定状态`；`/qq-bot` 页面列出每条绑定的机器人、群号或私聊、QQ 号与时间。
- 绑定成功后，账号中心「关联 QQ 号码」显示该 QQ 号（只读，网页不能填写）。官方机器人不提供 QQ 号，只显示「已绑定」。
- 记录绑定详情之前绑定的用户无需重绑：曾在旧版账号中心填过的 QQ 号若与绑定吻合会直接显示，否则在机器人里发任意指令后自动补全。

### 8.3 不需要插件额外代码

插件把 `绑定 ABCD2345` 当普通消息转发即可，服务端复用官方绑定逻辑。

---

## 9. 支持的命令

与官方「大肥鹅」一致，常用如下：

### 9.1 成绩与分表

| 指令 | 说明 |
| :--- | :--- |
| `b50` | 官方 B50 |
| `b30` / `old30` | 旧版 B30 |
| `混合b50` / `m50` | 全曲混合 B50 |
| `拟合b50` / `nhb50` | 拟合定数 B50 |
| `fb 1j200` / `分表 ...` | 自定义分表 |
| `fs 14+` / `分数列表 14+` | 分数列表长图 |
| `定数表 14+` / `ds 15.0-15.2` | 定数表长图 |
| `我的OP` / `op 14+` / `分类OP 定数` | OP 统计 |
| `sssp` / `sss` / `ajc` / `aj` / `fc` / `ssp` / `ss` / `sp` / `s` | 达成率排行 |
| `版本称号 origin` / `版本曲目 verse` | 版本称号/曲目 |
| `随机 14+` | 随机曲 |

### 9.2 查询

| 指令 | 说明 |
| :--- | :--- |
| `查歌 曲名` / `cg 曲名` | 查歌 |
| `查谱 曲名` / `cf 曲名 难度` | 查单谱成绩 |
| `定数 14+` | 定数查歌 |

### 9.3 群与社交

| 指令 | 说明 |
| :--- | :--- |
| `群榜` / `群op榜` / `群单曲` | 群内榜单 |
| `踩头 @群友` | 群内 1v1 对比 |
| `群猜歌榜` | 本周猜歌榜 |
| `课题榜` / `课题榜 2` / `课题榜 课题名` | 进行中课题的通关排名图：全部课题各前 10 名，或单个课题前 50 名。群聊、私聊都能用，不用绑定 |
| `群设置` | 查看本群设置 |
| `群设置 猜歌 关/开` | 群主/管理员 |
| `群设置 长图私聊 开/关` | 群主/管理员 |

### 9.4 小游戏

| 指令 | 说明 |
| :--- | :--- |
| `猜歌` / `曲绘猜歌` | 曲绘猜歌 |
| `看谱猜歌` / `chartle` | 看谱猜歌 |
| `开字母` / `letters` | 字母猜歌 |
| `wordle` | 属性猜歌 |
| `高低擂台` / `hl` | 高低擂台 |
| `提示` / `换一段` / `放弃` | 局内操作 |

完整列表以 `帮助` 长图为准。

---

## 10. 图片与长图

### 10.1 返回形式

图片命令返回：

```json
{
  "reply": [
    { "type": "text", "text": "B50 分表 · ..." },
    { "type": "image", "url": "https://deepchuni.xyz/api/qq-bot/image/<sha256>.png" }
  ]
}
```

- `text` 是标题/说明，可发可不发；
- `image.url` 是公开 HTTPS，直接用 `MessageSegment.image(url)`；
- 图片由 DeepChuni 官方渲染器生成，主题/排版与官方机器人一致。

### 10.2 长图类型

- B50 / 混合 B50 / 拟合 B50
- 分数列表 / 定数表
- OP / 分类 OP
- 版本称号 / 版本曲目
- 猜歌曲绘 / 看谱猜歌
- 帮助一图流

### 10.3 长图私聊

官方机器人的「长图私聊防刷屏」需要插件自己实现：收到 `image` 后，用 NapCat 私聊发送给 `userId`，群里只发一句提示。合作方网关不会代发私聊。

---

## 11. 群设置与猜歌

- `群设置` 读取 `role`：
  - `owner` / `admin` 可修改；
  - `member` 只能查看。
- 设置按 `botId + 群号` 隔离，不影响官方机器人。
- 猜歌状态存于 DeepChuni D1，按群隔离。
- 群榜/踩头依赖 `qq_group_members199`：对方需要先绑定，并在群内至少发过一条命令。

---

## 12. 错误码与排查

| 现象 | 原因 | 处理 |
| :--- | :--- | :--- |
| `401` | token / botId 不对 | 核对站方给的 token；确认 `botId=napcat` |
| `403` | 群不在白名单 / 私聊关闭 | 联系站方加群号 |
| `429` | 触发限流 | 降低频率；每人 30/分、每群 120/分 |
| `400` | 缺 `userId` / `groupId` / JSON 错 | 检查请求体 |
| `200` + `reply:[]` | 没匹配命令 / 重复消息 / 无回复（通过 `reason`: `ignored` / `deduped` / `empty_result` 区分） | 换命令；确认 `messageId` 不重复 |
| `200` + “长图生成失败” | 渲染暂时失败 | 稍后重试；持续失败联系站方 |
| 图片 URL 404 | 图片已过期/被清理 | 重新执行命令生成 |
| 绑定码无效 | 过期/已用/格式错 | 重新打开 `/qq-bot` 获取新码 |
| 群设置无权限 | `role` 不是 owner/admin | 插件传入真实 `sender.role` |
| 踩头找不到群友 | 对方未绑定/未发言 | 对方先绑定并发一条命令 |

### 12.1 自检 curl

```bash
curl -sS https://deepchuni.xyz/api/partner/v1/event \
  -H "Authorization: Bearer $DEEPCHUNI_PARTNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "botId":"napcat",
    "messageType":"private",
    "userId":"10001",
    "messageId":"selftest-1",
    "message":"状态"
  }'
```

期望：

```json
{"reply":[{"type":"text","text":"大肥鹅已连接 DeepChuni · v220"}],"botId":"napcat"}
```

### 12.2 帮助图自检

```bash
curl -sS https://deepchuni.xyz/api/partner/v1/event \
  -H "Authorization: Bearer $DEEPCHUNI_PARTNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "botId":"napcat",
    "messageType":"private",
    "userId":"10001",
    "messageId":"selftest-2",
    "message":"帮助"
  }'
```

应返回 `help-image` URL。

---

## 13. 安全与隐私

- token 只放服务端环境变量，不写前端、不写仓库、不发群；
- 不要在日志里打印完整 token；
- 不要保存用户密码、Cookie、完整 B50/聊天记录；
- 只传命令文本，不传图片/文件；
- 使用 HTTPS；
- 建议站方配置 `allowGroups` 限制可用群；
- token 泄露立即联系站方轮换；
- 遵守 SEGA / 第三方的素材与数据使用声明，保留非官方说明。

---

## 14. 部署与运维

### 14.1 网络

- 只需要出站 HTTPS 到 `deepchuni.xyz`；
- 不需要公网入站；
- 如果服务器在国内，优先用 `deepchuni.xyz`，不要用 `workers.dev`。

### 14.2 超时与重试

- 超时建议 15 秒；
- 网络错误可重试 1 次；
- 不要对 `401/403/429` 盲目重试；
- 图片 URL 可直接交给 NapCat，不需要下载后再上传。

### 14.3 日志

建议只记录：

```text
command / status / latency / groupId hash
```

不要记录完整消息、token、B50 明细。

### 14.4 多机器人

如果以后有第二个 NapCat 机器人，站方在 `PARTNER_BOTS` 增加一个 `botId` 即可；你的插件换 `botId/token` 就行，不需要改接口。

---

## 15. 联调验收清单

- [ ] `状态` 返回 `v220`
- [ ] `帮助` 返回图片且能打开
- [ ] 私聊 `绑定 XXXXXXXX` 成功
- [ ] 群聊 @机器人 `绑定 XXXXXXXX` 成功
- [ ] `b50` 返回图片
- [ ] `fb 1j200` 返回图片
- [ ] `查歌 曲名` 返回结果
- [ ] `定数 14+` 返回结果
- [ ] 群主 `群设置 猜歌 关` 生效
- [ ] 普通成员 `群设置` 可查看
- [ ] 相同 `messageId` 第二次不重复回复
- [ ] 错误 token 返回 401
- [ ] 高频请求返回 429
- [ ] 官方 QQ 机器人群 @ / 图片回复不受影响

---

## 16. 常见问题

### Q1：这是官方 QQ 机器人吗？

不是。你的机器人仍然是 NapCat + NoneBot；DeepChuni 只提供 HTTP 接口。官方机器人链路仍然独立运行。

### Q2：需要注册 QQ 开放平台机器人吗？

不需要。只有走官方机器人托管才需要 AppID/Secret；本方案不需要。

### Q3：会被腾讯风控吗？

NapCat 属于非官方协议，风险由你的部署侧承担；DeepChuni 不参与 QQ 登录，也不控制风控。建议控制频率、避免营销/骚扰行为。

### Q4：能出和官方机器人一样的图吗？

能。命令解析和 Canvas 渲染都复用官方代码，主题、曲绘、评级/点灯贴图一致。

### Q5：能绑定账号吗？

能。网站 `/qq-bot` 的 8 位码直接可用，绑定后 `b50` / `fb` / `我的OP` 等个人命令全部可用。

### Q6：能猜歌/群榜吗？

能。猜歌房间、群设置、群榜都按 `botId + 群号` 隔离；对方需要先绑定并发言。

### Q7：能私聊发长图吗？

接口返回图片 URL；私聊发送需要你的插件自己实现（NapCat 支持私聊发图）。

### Q8：多个群共用一个机器人吗？

可以。一个 `botId` 可以在多个群使用，状态按群隔离。

### Q9：多个机器人呢？

站方在 `PARTNER_BOTS` 增加 `botId`，每个机器人独立 token；共用同一套接口。

### Q10：接口挂了怎么办？

联系站方；官方机器人不受影响。站方可回滚上一版 Worker。

---

## 17. 更新记录

| 版本 | 日期 | 内容 |
| :--- | :--- | :--- |
| v220 | 2026-12-05 | 新增 NapCat/NoneBot 合作方网关，复用官方全部命令、绑定、猜歌、群榜、群设置与 Canvas 出图 |

---

## 附：站方配置参考（不发给合作方）

Cloudflare Secret `PARTNER_BOTS`：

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
- 由站方所有者用 `npx wrangler secret put PARTNER_BOTS --config deploy/cloudflare/wrangler.prod.jsonc` 更新。不要在本地对生产运行 `wrangler deploy`（见 `AGENTS.md`）。
- 合作方接口：`POST /api/partner/v1/event`
- 官方机器人接口保持不变：`/api/qq-bot/webhook`、`/api/qq-bot/webhook/<AppID>`
