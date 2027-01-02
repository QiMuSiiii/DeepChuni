# DeepChuni Open API v1 文档

DeepChuni 提供统一的公开与个人认证 REST JSON API（`/api/v1/*`），面向个人脚本、桌面小组件、QQ 机器人及第三方社区工具。

- **在线交互文档与调试器**：`https://deepchuni.xyz/api-docs`
- **OpenAPI 3.1 规范文件**：`https://deepchuni.xyz/api/v1/openapi.json`
- **接口发现入口**：`GET https://deepchuni.xyz/api/v1`
- **CORS**：全接口支持 `Access-Control-Allow-Origin: *`
- **限流策略（Rate Limit）**：
  - 公开接口：`60 次 / 分钟`（按 IP）
  - 个人认证接口：`120 次 / 分钟`（按个人 API Key）
  - 响应头均附带 `X-RateLimit-Limit`、`X-RateLimit-Remaining`、`X-RateLimit-Reset`

---

## 1. 认证方式（Personal Auth）

所有 `/api/v1/me/*` 个人接口均需要个人 API Key（格式：`dc_api_<payload>.<hmac_sig>`）。

### 获取与管理密钥
1. 登录 `https://deepchuni.xyz`，打开右上角 **「账号中心」**。
2. 在 **「开放 API 与个人密钥（Auth）」** 卡片中点击 **「生成 / 轮换密钥」**。
3. 密钥仅在生成当次完整展示一次；可随时一键 **轮换** 或 **吊销**，旧密钥立即失效。

### 请求头传入方式（二选一）
```http
Authorization: Bearer dc_api_你的个人密钥
```
或：
```http
X-API-Key: dc_api_你的个人密钥
```

### 权限范围（Scopes）
| Scope | 默认授予 | 说明 |
| :--- | :---: | :--- |
| `profile:read` | 是 | 读取账号基础信息与已绑定数据源列表（脱敏，不含任何落雪/水鱼 OAuth 凭据） |
| `scores:read` | 是 | 读取个人成绩列表、B50 精算、全曲 OP 汇总与最近游玩记录 |
| `collections:read` | 是 | 读取已拥有称号列表与已拥有角色真实等级（RANK） |
| `growth:read` | 是 | 读取同步成长快照与最近一次出勤变化明细 |
| `todos:read` | 是 | 读取个人待打谱面清单 |
| `todos:write` | 可选勾选 | 允许 `POST / DELETE /api/v1/me/todos` 新增、更新或删除待打谱面 |

### 统一错误响应
```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "需要个人 API Key，请通过 Authorization: Bearer dc_api_... 或 X-API-Key 请求头传入",
    "status": 401
  }
}
```

---

## 2. 公开资源接口（免认证）

### 2.1 曲库、定数与别名
| 方法 | 路径 | 主要参数 | 说明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/songs` | `region=cn\|jp\|cn_all\|jp_all`, `version=24527`, `genre`, `level`, `q`, `includeCharts=1\|0`, `limit`, `offset` | 全区乐曲与谱面目录（定数/物量/谱师/曲绘 URL） |
| `GET` | `/api/v1/songs/{id}` | `region=cn_all`, `version=24527`, `includeIntel=1\|0` | 单曲完整档案（谱面 + 拟合定数 + 别名 + 中日双语乐曲情报） |
| `GET` | `/api/v1/aliases` | `songId`, `q` | 乐曲别名与曲师/谱师马甲群组 |
| `GET` | `/api/v1/fitted-constants` | `songId`, `difficulty=0..5`, `limit`, `offset` | 每日 IRT 拟合定数（`site` / `ext` / `hyb` / `src`，含 WE 与删除曲） |
| `GET` | `/api/v1/constant-history` | `songId`, `difficulty=0..4` | 全 22 代（`ORIGIN` → `MATE`）官方定数变迁时间轴 |
| `GET` | `/api/v1/deleted-songs` | — | 历史删除曲目档案 |
| `GET` | `/api/v1/courses` | — | 官方段位（Course）曲目与血槽规则 |
| `GET` | `/api/v1/maps` | — | 官方地图（Map）格数与奖励进度 |

### 2.2 称号、角色与世界观剧情
| 方法 | 路径 | 主要参数 | 说明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/trophies` | `q`, `rarity`, `category`, `cnOnly=1`, `hideDisc=1`, `limit`, `offset` | 全量官方称号图鉴（中/日获取条件、稀有度、关联曲目） |
| `GET` | `/api/v1/characters` | `q`, `limit`, `offset` | 全量官方角色 / Avatar 目录与立绘/头像地址 |
| `GET` | `/api/v1/stories` | `worldview`, `q` | 11 大世界观与 405 篇角色故事典藏目录索引 |
| `GET` | `/api/v1/stories/{storyId}` | 如 `metaverse/Cross-the-Verse/larva` | 单篇角色完整设定卡与全部章节正文 |

### 2.3 群体统计、排行榜与公开展柜
| 方法 | 路径 | 主要参数 | 说明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/community` | `version=24000`, `ratingMin`, `ratingMax`, `band`, `format=compact\|full` | 站内群体谱面统计（R2 预聚合分桶加速，与实时 SQL 100% 一致） |
| `GET` | `/api/v1/external-stats/chunisupport` | `band=ALL\|15.0..17.7` | 站外 ChuniSupport 按段位谱面统计 |
| `GET` | `/api/v1/external-stats/chunirec` | — | 站外 Chunirec 统计快照 |
| `GET` | `/api/v1/leaderboard` | `type=op\|rating\|character\|song`, `limit` | 站内公开排行榜 |
| `GET` | `/api/v1/player/{handle}` | 玩家主动开启公开的 handle | 公开成绩展柜（未开启公开展柜的账号返回 404） |

### 2.4 公开静态图像资源
- 乐曲曲绘：`https://deepchuni.xyz/jacket/{songId}`
- 角色立绘：`https://deepchuni.xyz/theme/{avatarId}`（加 `?head=1` 获取头像裁剪版）
- 版本图片称号：`https://deepchuni.xyz/game-art/trophy/{trophyId}`

---

## 3. 个人认证接口（需要 API Key）

不传 `sourceId` 时，成绩、B50、OP 和成长记录与主站首页一致（数据源、合并方式和手动成绩都相同），返回的 `sourceId` 是首页的主来源。`recents`、`trophies`、`characters` 读取这个主来源。不传 `region`、`version` 时使用该档案在主站的区服和定数版本；如需查询特定数据源，先从 `GET /api/v1/me/sources` 获取 `id` 再通过 `?sourceId=...` 指定。

| 方法 | 路径 | 权限 Scope | 说明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/me` | `profile:read` | 当前账号资料、激活数据源摘要与密钥权限 |
| `GET` | `/api/v1/me/sources` | `profile:read` | 全部已绑定数据源（已脱敏，不含上游凭据） |
| `GET` | `/api/v1/me/scores` | `scores:read` | 个人谱面成绩列表（含定数、单曲 Rating、单曲 OP、评级、筛选与分页） |
| `GET` | `/api/v1/me/b50` | `scores:read` | B30 + N20（或旧框 B30）精算结果（支持 `?fitted=1` 拟合定数模式） |
| `GET` | `/api/v1/me/op` | `scores:read` | 玩家全曲 OP、理论上限 OP、OP %、已获所有权底板 |
| `GET` | `/api/v1/me/recents` | `scores:read` | 最近游玩记录 |
| `GET` | `/api/v1/me/trophies` | `collections:read` | 当前佩戴称号与全部已拥有称号列表 |
| `GET` | `/api/v1/me/characters` | `collections:read` | 当前装备角色与全部已拥有角色真实等级（RANK） |
| `GET` | `/api/v1/me/growth` | `growth:read` | 同步成长快照（`kind=snapshots`）与最近出勤变化（`kind=latest`） |
| `GET` | `/api/v1/me/todos` | `todos:read` | 获取个人待打清单 |
| `POST` | `/api/v1/me/todos` | `todos:write` | 新增或更新待打谱面（`{songId, difficulty, targetType, targetValue, note}`） |
| `DELETE` | `/api/v1/me/todos/{id}` | `todos:write` | 删除待打清单项 |

---

## 4. 调用示例

### cURL
```bash
# 公开接口：获取单曲 + 拟合定数 + 乐曲情报
curl "https://deepchuni.xyz/api/v1/songs/1045?includeIntel=1"

# 个人接口：获取个人 B50
curl -H "Authorization: Bearer dc_api_你的个人密钥" \
  "https://deepchuni.xyz/api/v1/me/b50?region=cn&version=24527"
```

### JavaScript
```js
const res = await fetch('https://deepchuni.xyz/api/v1/me/op', {
  headers: { Authorization: 'Bearer dc_api_你的个人密钥' }
});
const data = await res.json();
console.log(data.op, data.maxOp, data.opPercent);
```

### Python
```python
import requests

resp = requests.get(
    "https://deepchuni.xyz/api/v1/me/scores",
    headers={"X-API-Key": "dc_api_你的个人密钥"},
    params={"difficulty": 3, "minScore": 1007500, "limit": 50},
    timeout=10,
)
print(resp.json())
```
