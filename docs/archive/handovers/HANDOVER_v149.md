# DeepChuni | v149 交接：QQ 机器人图片查分

> 基线 v148（2026-11-25）。本文件只描述 v149 增量；完整工程背景见 `HANDOVER_v148.md`、`HANDOVER_v107.md` 与 `AGENTS.md`。
> 权威顺序：本文件 → `DEPLOYMENT_STATUS.json` → `src/`。

## 1. 本轮交付

QQ 机器人「大肥鹅」的 `分数列表`、`定数表`、`B50 / 分表` 改为直接返回与网站导出同款的 Canvas 渲染 PNG；支持按页查看，且首次查询后仅发 `N页` 即可续翻。

## 2. 关键文件

| 文件 | 作用 |
| :--- | :--- |
| `src/qqbot149.js` | 渲染令牌 HMAC、Browser Run 渲染、R2 存储、QQ 富媒体上传与消息、查询上下文 |
| `src/qqbot132.js` | 指令解析（`page` / `b50`）、图片回复调度、帮助文案 |
| `src/server.js` | `/api/qq-bot/render-data`、`/api/qq-bot/image/:hash`、`/api/qq-bot/diag` |
| `scripts/compose.mjs` | 将 `qqbot149.js` 拼入三端同构运行体 |
| `deploy/cloudflare/wrangler.jsonc` | `BROWSER` 绑定 |
| `deploy/cloudflare/migrations/0016_qqbot149.sql`、`drizzle/0018_qqbot149.sql` | `qq_bot_contexts149` 表 |
| `tests/qqbot132.mjs`、`tests/qqbot149-render-browser.mjs` | 图片回复与真实 PNG 渲染测试 |

## 3. 数据流

1. 群聊 @ 或私聊指令 → `qq132Webhook` 验签 → `qq132Command` 返回 `{__qq149Image, spec}`。
2. `qq132Handle` 调 `qq149Deliver`：`qq149Render` 生成 5 分钟 HMAC 令牌，Browser Run 打开站点页面，`qq149BrowserRender` 读取成绩源、设置 `current/queryCatalog`，复用站内渲染函数，返回 base64 PNG。
3. PNG 写入 R2 `qqbot/<sha256>.png` → `POST /v2/{groups|users}/{openid}/files`（`file_type:1, srv_send_msg:false, url`）→ `file_info` → `msg_type:7` 图片消息 + `msg_type:0` 页码说明。
4. 查询 spec 写入 `qq_bot_contexts149`；裸 `N页` 从该表读取并续页。

## 4. 运维

- 迁移：`npx wrangler d1 execute deepchuni-v71 --remote --file=migrations/0016_qqbot149.sql`（已执行）。
- 诊断：设置 Secret `QQ_BOT_DIAG_TOKEN` 后 `curl -H 'X-Diag-Token: <值>' https://deepchuni.xyz/api/qq-bot/diag`；返回 `{ok:true,title}` 表示 Browser Run 可用。
- 额度：Workers Paid 每月含 10 小时 Browser Run；单次渲染约 5–15 秒。
- 回滚：Worker 回滚到 v148 版本 `ff66299e-9158-4d52-8ff2-5532a10ed80f`；本轮新增表可保留（无写入兼容问题）。

## 5. 发布状态

- Worker Version `473ca2fe-fd1c-43be-98a0-a0a51dddce75`，回滚 `0a4de09a-bf79-4e66-8eff-948cd65a67f8`。
- 三端 SHA-256 `e8676e81c8ed9e8bb41e523b7b8cdea8edf0788806542a1a12e748c989a961d7`。
- 全量回归 135/135；生产 Browser Run 已实测可用，诊断 Secret 已删除。
- 定数表预渲染：`scripts/prebuild-constant-tables.mjs` 生成 326 组 / 1050 页 JPEG，`scripts/upload-qq-constants-r2.py` 上传 R2 `qqbot-constants/`；机器人优先读缓存。
- 图片修复：`waitForFunction` 改为 Puppeteer 参数签名；`qq132Player` 补 `s.id`；发图失败文字兜底。
- 群聊 / 私聊快捷指令面板清单：`docs/deployment/QQ149_PANEL.md`。
- 2026-11-26 修订 2（Worker `7e0bd3b0-5420-4f2e-8a41-586f4df510c3`）：修复 `sources.meta` 列不存在导致的渲染数据 500（分数列表/B50/OP 全挂）；定数表改公开实色（`overlayScores:false` + `model.solid`）；出图统一 JPEG，体积 1.0–1.7 MB；新增 `AJC率`。

## 6. 本次修订要点（2026-11-26 12:20）

1. **个人查分 500**：`/api/qq-bot/render-data` 的 SQL 写了不存在的 `sources.meta`，D1 报 `no such column: meta`；改为 `SELECT id,payload,preferences`。
2. **定数表观感**：关闭个人点灯叠加；底板/定数柱/曲绘格不透明；主题背景 100% 绘制。
3. **体积**：`toDataURL('image/jpeg',0.92)`，分数列表 7.7→1.6 MB、B50 4.8→1.0 MB、定数表 7.1→1.6 MB。
4. **AJC 率**：ChuniSupport 取 `combo.ajc`，chunirec 取 `counts.max`，支持分页与页数续发。

## 7. 已知边界

- QQ 图片软限 20 MB，超限会提示缩小范围；默认每页条数已按体积控制。
- 自定义分表快捷指令走站内 `parseComboCommand107`，与网页端一致；版本筛选通过定数版本参数控制。
- 私有 R2 内图片没有生命周期自动清理，后续可按需加 cron 清理 `qqbot/` 旧对象。
