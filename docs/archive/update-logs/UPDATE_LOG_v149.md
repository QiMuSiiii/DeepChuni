# v149 更新日志（2026-11-25）

## 需求

QQ 群机器人「大肥鹅」的分数列表、分表、定数表改为返回站内同款渲染 PNG；图片支持按页查看，用户第一次查询后只发「N页」即可续翻。

## 实现

### 1. 图片渲染链路
- 新增 `src/qqbot149.js`：HMAC 签名渲染令牌、Browser Run 无头浏览器渲染、QQ 富媒体上传与图片消息、按用户查询上下文。
- 浏览器端直接复用站内 `shareExportModel` / `shareExportRender` / `levelExportRender99` / `constTableExportRender126`，输出与网站「导出 PNG」一致的 1920px 长图（含曲绘、底板、评级/灯牌）。
- 每页条数：分数列表 60、定数表 81、B50/自定义分表 50；页眉写「第 N/M 页」。
- 图片存入私有 R2 `SOCIAL_IMAGES` 的 `qqbot/<sha256>.png`，通过 `GET /api/qq-bot/image/<hash>` 公开只读，QQ 富媒体上传用 URL 直传。

### 2. 新指令与翻页
- `分数列表 <等级>`、`定数表 <等级|版本>`、`B50`、`分表 <快捷指令>` 默认返回图片。
- 自定义分表复用站内 `parseComboCommand107`，支持 `AJ50`、`纯鸟`、`名刀`、`1JUSTICE30`、`柠檬14+鸟加`、`低难度OP更高` 等全部快捷指令。
- 裸发 `3页` / `下一页` 读取该 QQ 会话最近一次查询上下文续页（24 小时内有效），无需重复输入筛选条件。
- 原有 `定数查歌`、`鸟率`、`查歌`、`OP`、`分类OP`、`绑定` 等文字指令不变。

### 3. 配置与数据
- `deploy/cloudflare/wrangler.jsonc` 增加 `browser: {binding:"BROWSER"}`（Cloudflare Browser Run，Workers Paid 每月含 10 小时）。
- 新增 D1 表 `qq_bot_contexts149`（按 QQ 身份存最近查询 spec / 页码 / 总页数 / 过期时间），迁移 `0016_qqbot149.sql` 与 drizzle `0018_qqbot149.sql`。
- 新增 `src/qqbot149.js`、`tests/qqbot149-render-browser.mjs`；更新 `tests/qqbot132.mjs` 覆盖图片消息、上传、续页。
- 新增管理诊断端点 `GET /api/qq-bot/diag`（需 `X-Diag-Token` 对应 `QQ_BOT_DIAG_TOKEN` Secret），用于核验 Browser Run。

## 验证
- 三端 SHA-256 `bd2059d0fc1d84951708a5620cf49b9d0bec82ab8bd532425ee94272f719e7f1`。
- `wrangler deploy --dry-run --keep-vars` 确认 `env.BROWSER` 绑定可用。
- 浏览器渲染测试实际产出三类 PNG：分数列表 8.1 MB / 6 页、定数表 6.8 MB / 4 页、B50 4.8 MB / 1 页。
- QQ 专项测试覆盖验签、重试、去重、双向绑定、图片上传、`msg_type:7`、裸页数续页、账号隔离。
- 全量回归见 `docs/validation/v149/`（与 `scripts/test.mjs` 输出一致）。

## 发布

Cloudflare Version `5b2bfb3e-b8ce-4da9-b5a6-e87e819993c8`（回滚 `0a4de09a-bf79-4e66-8eff-948cd65a67f8`）。全量回归 135/135；生产 `/api/build` 与本地一致，Browser Run 诊断返回 `{ok:true,title:"DeepChuni | 深度查分"}`，诊断 Secret 已删除。快捷指令面板配置清单见 `docs/deployment/QQ149_PANEL.md`。


## 修订（2026-11-26 12:20）

### 1. 修复「分数列表 / B50 / OP 只出兜底文字」
- 根因：渲染数据接口的 SQL 取了不存在的列 `sources.meta`，D1 直接报 `no such column: meta`，接口 500 → 前端拿到非 200 抛「读取渲染数据失败」，所有个人图片指令失败。
- 修复：改为 `SELECT id,payload,preferences`；错误提示附带 HTTP 状态与响应片段，便于定位。

### 2. 定数表去掉透明观感与个人点灯
- `overlayScores:false`：定数表不再叠加任何玩家灯牌，页眉也不再出现「已叠加…个人点灯」。
- 新增 `shareExportSolidTheme108` 与 `model.solid`：定数表的底板、定数柱、曲绘格改为不透明实色，主题背景图按 100% 不透明绘制，不再有半透明玻璃感。仅机器人导出启用，站内导出保持原样。
- 预渲染脚本同步 `model.solid=true`，R2 中的日服定数表全部重出。

### 3. 输出改为 JPEG，体积降 4–5 倍
- 分数列表 7.7 MB → 1.6 MB，B50 4.8 MB → 1.0 MB，定数表 7.1 MB → 1.6 MB；避免 QQ 富媒体 URL 拉取超时，同时缩短渲染上传耗时。
- 仍保留 20 MB 硬性校验，超限提示缩小范围。

### 4. 新增 AJC 率
- `AJC率 15` / `AJC率 14+ MAS` / `/AJC率15`，数据口径与站内一致：ChuniSupport 取 `combo.ajc`，chunirec 取 `counts.max`，可与 `鸟率`、`鸟加率` 同样翻页。

## 边界

- 图片大小受 QQ 富媒体 20 MB 软限制；超限时提示缩小筛选范围。
- Browser Run 受 Cloudflare 套餐额度约束；Workers Paid 每月含 10 小时，本功能单次渲染约 5–15 秒。
- 单聊与群聊的富媒体上传接口不互通，代码按事件场景分别调用。
- 渲染数据通过 5 分钟 HMAC 令牌读取，令牌只绑定已登录绑定用户的成绩源。


## 修订（2026-11-26 凌晨）

- 根因修复：`page.waitForFunction` 参数签名错误导致全部图片渲染失败；`qq132Player` 未查 `s.id` 导致个人查询无成绩源。
- 发图失败改为文字兜底，不再静默丢弃。
- 新增 `我的OP` / `等级OP` / `分类OP` PNG 报表。
- 定数表预渲染 326 组 / 1050 页 JPEG 存 R2 `qqbot-constants/`，优先命中；未命中回退实时渲染。
- 定数表按版本自动主题；历史版本强制日服曲库。
- 重写 help；面板清单更新。
- Worker `473ca2fe-fd1c-43be-98a0-a0a51dddce75`，三端 SHA `e8676e81c8ed9e8bb41e523b7b8cdea8edf0788806542a1a12e748c989a961d7`，全量回归 135/135。
