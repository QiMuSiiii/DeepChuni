# DeepChuni v243 更新日志（管理后台 QQ 机器人 NapCat 24 小时在线状态与指令调用量监控）

日期：2026-12-08  
基线：`v242`（`d297efc`）  
部署状态：待合入 PR 与插件侧联调后发布（尚未部署）  
D1 迁移：无

## 核心变更

1. **轻量合作方状态上报端点 `POST /api/partner/v1/status`**（`src/partner-api.js`、`src/server.js`、`docs/PARTNER_NAPCAT_API.md`）
   - 复用现有 `PARTNER_BOTS` / 后台托管密钥鉴权与 D1 存储，独立于 `/api/partner/v1/event` 路由（跳过 R2 曲库与拟合定数加载、不计入指令调用量、独立 `12 次/分` 单 Bot 限流与 `4 KiB` 体积上限）。
   - 仅当 NapCat 明确返回 `online=false` 时认定 `offline`（`qq_offline`）；`good=false`（`service_not_good`）、OneBot 断连（`onebot_disconnected`）、探测失败（`probe_failed`）统一记为 `unknown` 并保留异常原因；心跳超时（默认 `5` 分钟，按 `max(300s, 2.5 × intervalSec)`）由服务端独立判定 `stale`（失联）。
   - 保持旧版合作方插件兼容，未上报状态的 Bot 展示为「未知 · 未接入状态上报」。

2. **跨实例原子聚合、乱序/超前保护与过期清理**（`src/telemetry222.js`）
   - `recordPartnerStatus242`：零 D1 迁移复用 `qq_bot_contexts149`（`tel222:pstat:<botId>`），以 `page` 为单调版本号做 CAS 原子更新防并发覆写；按 `observedAt` 拦截乱序与超 10 分钟过旧事件，且将超前时间戳钳位至 `serverNow` 防止后续正常心跳被锁死。
   - 历史 48 个半小时时段按 `[prevAt + staleMs, eventTs)` 精确处理跨槽静默、槽首槽尾、首次接入与当前未结束时段延用；部分时段异常标记为「部分异常」且不按采样次数推算精确掉线时长，不误标为整段离线。
   - `enqueuePartnerCmd30_242`：在服务端实际进入业务执行的合作方指令路径（含群聊与私聊，排除未匹配闲聊与重复消息）按单 Bot 半小时单 SQL 原子递增（`tel222:pc30:<botId>:<slot30>`），通过 `tel222:pc30:meta` 区分统计启用前「无数据」与真实 `0` 次调用。
   - 节流物理清理过期 `tel222:pc30:*`（按半小时槽切换）与 `tel222:pstat:*`（按小时）记录，显式保护 `tel222:pc30:meta` 永不被误删。

3. **管理后台紧凑联动双图卡片与密钥表状态徽章**（`src/admin-ops222.js`、`src/admin73.css`）
   - 在后台「QQ 机器人」页 KPI 下方新增紧凑单卡片「NapCat 运行监控（近 24 小时 · 半小时）」，支持按合作方 Bot ID 切换、展示当前登录状态与最近上报时间、固定联动详情条及 48 列上下同轴单 SVG（指令调用量柱状图 + 在线状态色块 + 共享时间轴），支持桌面悬停/点击锁定与移动端点击锁定，严格合规 CSP 且零横向溢出。
   - API 密钥管理表「状态 / 调用」列同步展示各 Bot 实时在线状态徽章与最近上报时间。

## 验证结果

- `tests/v243-partner-monitor.mjs`：通过（协议校验、超前 `observedAt` 防锁死、过期记录物理清理、边界聚合、旧版兼容、Playwright 1440px/390px 交互与零控制台报错）。
- 回归测试：`tests/v220-partner-napcat.mjs`、`tests/qqbot132.mjs`、`tests/v221-qq-sync.mjs` 全绿。
- 三端构建与校验：`npm run build:cloudflare`、`npm run package:selfhost`、`scripts/dx-doctor.mjs --dry-compose`、`scripts/verify-release.mjs` 校验通过。
