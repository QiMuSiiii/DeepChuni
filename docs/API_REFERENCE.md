# DeepChuni HTTP API Reference

本文档面向 **移动端 App 开发者、第三方客户端以及仓库协作者**，汇总 DeepChuni 的公开只读 API、用户认证接口与机器人合作方网关。

- 线上基址：`https://deepchuni.xyz`
- 本地开发基址：`http://127.0.0.1:5173`（通过 `npm run dx:dev` 启动）
- 所有 API 均返回 `application/json; charset=utf-8`（明确标明图片/HTML 的路由除外）。

---

## 1. 公开只读接口（无需登录，适合 App / 外部客户端）

### 系统与版本
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/healthz` | 健康检查，返回 `{ "status": "ok" }` |
| `GET` | `/api/build` | 返回当前线上版本、`appRevision`、`cssRevision` 及各分包哈希 |

### 曲库、定数与资源目录
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/api/catalog` | 获取主曲库（支持版本/区域参数），含曲目元数据与难度定数 |
| `GET` | `/api/catalog/query` | 按关键词、等级、定数范围、难度、分类筛选曲目 |
| `GET` | `/api/catalog/fish-charts` | 获取水鱼谱面 ID 映射索引 |
| `GET` | `/api/aliases` | 获取曲目社区别名表 |
| `GET` | `/api/pinyin` | 获取曲名拼音索引 |
| `GET` | `/api/deleted-songs` | 获取历史删曲目录 |
| `GET` | `/api/courses` | 获取段位认定（Course）列表 |
| `GET` | `/api/maps` | 获取地图（Map）数据 |
| `GET` | `/api/jackets/manifest` | 获取曲绘缩略图清单（对应 `/_jackets/<asset>.webp`） |
| `GET` | `/api/avatars` | 获取 3,195 项官方角色头像/全身立绘目录 |
| `GET` | `/api/profile-trophies` | 获取玩家称号目录与稀有度样式 |

### 拟合定数、历史变迁与群体统计
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/api/fitted-constants` | 获取最新三口径（混合 / 站内 / 站外）拟合定数（优先返回每日 R2 最新快照，自动回退内嵌基线） |
| `GET` | `/api/chart/constant-history?songId=<id>&diff=<0..4>` | 查询单张谱面横跨 22 代的定数变迁历史 |
| `GET` | `/api/leaderboard?type=<op\|rating\|character\|song>` | 获取站内排行榜（多源去重，自动脱敏匿名上榜玩家） |
| `GET` | `/api/community` | 获取站内群体统计概览与达成率 |
| `GET` | `/api/community/chunisupport` | 获取日服 ChuniSupport 外部群体统计快照 |
| `GET` | `/api/community/chunirec` | 获取 chunirec 外部群体统计快照 |

### 免注册预览与公开个人展柜
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `POST` | `/api/public/preview-b50` | 游客免注册只读 B50 预览（零数据库写入，支持落雪好友码或水鱼用户名，带速率限制） |
| `GET` | `/u/{handle}` | 玩家主动开启后的公开 SSR 个人展柜页面（默认关闭，未开启返回 `404`） |
| `GET` | `/api/public/*` | 公开展柜数据与免登录公共查询端点 |

### 多人联机房（实验功能）
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/api/mp/rooms` | 获取当前公开联机房间列表（带短期缓存） |
| `POST` | `/api/mp/rooms` | 创建多人联机房（支持你画我猜 / 曲绘抢答 / 开字母 / 线索抢答 / 看谱猜歌） |
| `GET` / `POST` | `/api/mp/rooms/:code/...` | 房间状态轮询、加入/发言/抢答/房主控制，及 Cloudflare Durable Objects WebSocket 升级通道 |

---

## 2. 用户会话、同步与个人数据接口（需登录 Cookie）

| 分组 | 主要路径 | 说明 |
| :--- | :--- | :--- |
| **认证与会话** | `GET /api/session`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/reset-password` | 账号会话管理（HttpOnly Cookie） |
| **第三方 OAuth** | `/api/oauth/lxns/start`, `/api/oauth/fish/start`, `/api/oauth/qq/start` 及对应 `/oauth/*/callback` | 落雪、水鱼、QQ 网站登录授权 |
| **账号与偏好** | `/api/account`, `/api/account/preferences`, `/api/account/active-source`, `/api/account/leaderboard`, `/api/showcase/settings` | 个人资料、主题/皮肤偏好、上榜与匿名设置、公开展柜开关 |
| **成绩源与同步** | `GET/POST /api/sources`, `POST /api/sync`, `POST /api/account/quick-sync`, `GET /api/sources/:id/growth` | 绑定/切换成绩源、一键同步；成长记录：`kind=snapshots`（`digest=1` 附代表谱面与点灯数，再加 `changes=1` 附变化明细；`line` 为所属数据源）、`kind=latest`、`kind=report&snapshot=`、`kind=report&from=&to=`（合并连续几次同步，两端须同一数据源、同一区服）、`kind=activity`（各数据源每日游玩与更新数，`sources=` 另给出这些来源去重后的 `all`；`day=&sources=` 列出当天的游玩） |
| **手动与导入** | `POST /api/import/csv`, `POST /api/import/file`, `/api/manual-scores`, `/api/todos` | CSV/JSON 导入、手动录入与待打清单 |
| **劲敌对比** | `/api/rivals` | 劲敌列表管理与 1v1 成绩对比数据 |

---

## 3. QQ 机器人与合作方网关

| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `POST` | `/api/qq-bot/webhook` / `/api/qq-bot/webhook/<AppID>` | 腾讯官方 QQ 机器人 Webhook 回调（支持多 AppID 隔离与 Ed25519 验签） |
| `GET` | `/qq-bot` | 1 步 QQ 账号绑定页面 |
| `POST` | `/api/partner/v1/event` | **NapCat / NoneBot 合作方机器人标准网关**（Bearer Token 鉴权、群白名单、限流、去重，直接复用全套查分、拟合定数、猜歌、群榜与 Canvas 长图）。完整字段定义、事件映射与 Python 插件代码请直接查阅 **[docs/PARTNER_NAPCAT_API.md](PARTNER_NAPCAT_API.md)** |

---

## 4. 对接约定与注意事项

1. **缓存友好**：曲库（`/api/catalog`）、头像目录（`/api/avatars`）与曲绘（`/_jackets/*.webp`）体积较大且带版本号，客户端请结合 `/api/build` 返回的修订号做本地持久化缓存。
2. **隐私边界**：公开接口不暴露任何未授权玩家的个人成绩、邮箱、OAuth Token 或私有成绩源；开启公开展柜 `/u/{handle}` 必须由玩家主动授权。
3. **非官方数据声明**：客户端展示曲绘、角色立绘与第三方统计数据时，请保留 © SEGA 与对应社区数据源署名。
