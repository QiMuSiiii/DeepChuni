# DeepChuni Cloudflare 2026 计费风险与用量深度调研报告

> **审计日期**：2026-11-25（正式站已上线基线：`v141` / Worker `deepchuni`）  
> **审计性质**：严格只读审计（未修改任何源码、`wrangler.jsonc` 或线上配置，未执行任何写/改/部署操作）  
> **适用账号**：Account ID `<CLOUDFLARE_ACCOUNT_ID>`（已确认 **Workers Paid $5/月** 套餐 + **R2 已启用**）  
> **触发背景**：Cloudflare Dashboard → **Workers Observability → Events** 页面弹出提醒：「基于用量的定价自 2026 年 12 月 1 日起生效。超出您套餐包含范围的用量将从该日期开始计费。」

---

## 一、提醒溯源与核心结论

### 1. 为什么在 Events 页面弹出「2026 年 12 月 1 日起生效」？

经核实 Cloudflare 官方最新文档（[Cloudflare Observability Pricing](https://developers.cloudflare.com/observability/pricing/)，更新于 2026-11-11；[Workers Logs 文档](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)，更新于 2026-11-18；[Cloudflare 官方博客公告](https://blog.cloudflare.com/one-observability-platform/)）：

1. **计费模型切换（按事件数 → 按容量 GB）**：
   - **2026-11-30 及之前（旧规）**：Workers Logs 单独按事件数计费——Workers Paid 套餐每月包含 **2,000 万条日志事件**，超额按 **`$0.60 / 百万事件`** 收费（保留 7 天）。
   - **2026-12-01 起（新规，自动生效）**：Free、Pro、Business 账号**自动切换**为全平台统一的 **Cloudflare Observability 按容量（GB）计费模型**，所有观测产品（Workers Logs、Workers Traces、Cloudflare Traces、Containers logs、R2 Data Access Logs、AI Gateway logs、Issues）**共享同一个账号级额度池**：
     - **Paid 套餐包含额度**：每计费周期 **50 GB 摄入（Ingestion）** + **10 GB-月存储（Storage）**（默认保留 7 天）。
     - **Paid 套餐超额单价**：摄入 **`$0.25 / GB`**（按**未压缩**事件体量计算，含 Cloudflare 自动注入的 `$cloudflare` 请求/响应/地理/TLS 元数据）；存储 **`$0.10 / GB-月`**。
     - **关键差异（易踩坑）**：
       1. **存储比摄入更早触顶**：官方明确测算，在 7 天默认保留期下，平稳写入时 `存储 (GB-月) ≈ 月摄入 GB × 7 / 30 ≈ 0.233 × 月摄入 GB`。因此 **10 GB-月存储额度在月摄入约 `43 GB` 时就会率先用完并开始计费**，早于 50 GB 的摄入额度；且 12 月 1 日当天库中已有的前 7 天存量日志即开始计入存储。
       2. **Paid 套餐超额不会自动停止**：Free 套餐达到每日 0.5 GB 上限会自动停止采集不产生账单；**Paid 套餐达到上限后会继续采集并按量扣费**。
       3. **Workers 消费上限（Spending Limit）不管 Observability**：官方 [Spending limits 文档](https://developers.cloudflare.com/billing/manage/spend-management/) 明确说明，Workers Spending Limit **仅涵盖 Workers Requests 与 CPU Time**，无法阻断 Observability、D1、R2 或 Workflows 的超额费用。

### 2. DeepChuni 总体风险评级与核心结论

> **总体判断：短期安全（常态月账单大概率仍为 `$5.00` 基础费），中长期与突发流量存在明确超额隐患（中—高风险）。**

| 维度 | 当前实测/估算状态（2026-11-25，706 用户 / 203 DAU） | 2026-12-01 后即刻风险 | 增长 2–5 倍 / 爬虫突发风险 | 综合风险评级 |
| :--- | :--- | :--- | :--- | :--- |
| **Workers Observability (Logs/Events)** | 开启 100% 采样 + 静态资源全走 Worker；估算月摄入 `3.8–8.3 GB`（占 43 GB 存储临界点 `9%–19%`） | 低（正常流量在免费池内） | **极高**（爬虫/刷静态图或 5× 流量可直接超 43–50 GB，且无硬熔断） | **高（P0 必防）** |
| **D1 Rows Written & Storage** | 实测 `rows_written_24h = 893,267`（折合月写 `~2,680 万`，已占 5,000 万含量的 **53.6%**；单价 `$1.00/M`）；建库 13 天已占 **475 MB**（占 5 GB 的 **9.5%**） | **中—高**（最接近自然触线的付费项） | **极高**（用户翻倍或版本大促同步潮即可突破 5,000 万行写上限） | **高（P1 必改）** |
| **Workers Requests（受 `run_worker_first` 与 7s 轮询放大）** | 估算 `135 万–330 万请求/月`（占 1,000 万含量的 `13.5%–33%`） | 低 | **高**（Static Assets 本可免费无限，却被 `run_worker_first: true` 全部转为计费 Worker 请求） | **中—高** |
| **D1 Rows Read** | 实测 `rows_read_24h = 9,399 万行`（折合月读 `~28.2 亿`，占 250 亿含量的 **11.3%**），其中 **98.1%** 来自仅 3 条 SQL | 低（Paid 含 250 亿，余量足） | 中（管理端频繁自检 + 缓存击穿会导致高延迟与读量陡增） | **中** |
| **R2 (`deepchuni-social-images`)** | 用户图片仅 `12 张 / 1.20 MB`，加公共镜像资源预计 `< 0.3 GB`（免费含 10 GB-月 + 100 万 A 类 + 1,000 万 B 类） | 极低 | 低（`/api/social/images/:id` 无 Edge Cache，但当前体量极小） | **低** |
| **Workflows (`ChunisupportRefresh130`)** | 2026-08-10 已开始对 Steps/Storage 计费；实测每日仅 **10 步**（月计 `~300 步`，占 50 万含量的 **0.06%**） | 极低 | 极低 | **低** |
| **Cron Triggers (`0 * * * *`)** | 固定 `720 次/月`，每次刷新 3–4 个榜单快照 | 极低 | 极低 | **低** |

---

## 二、本项目已启用的全部 Cloudflare 服务资产盘点

### 1. 配置与绑定清单（来源：`deploy/cloudflare/wrangler.jsonc`）

| 绑定/配置项 | 具体配置值 | 源码/配置位置 | 当前状态与说明 |
| :--- | :--- | :--- | :--- |
| **Worker 主脚本** | `name: "deepchuni"`, `main: "workflow-entry.mjs"`，脚本 `7.98 MB`（gzip `3.53 MB`） | `deploy/cloudflare/wrangler.jsonc:2,5`、`build-report.json:4-5` | 绑定 `deepchuni.xyz`（Custom Domain）与 `deepchuni.qimusi.workers.dev` |
| **Static Assets** | `directory: "./public"`, `binding: "ASSETS"`, **`"run_worker_first": true`** | `deploy/cloudflare/wrangler.jsonc:17-21` | 本地构建目录实测 **2,254 个文件 / 57.72 MB**（`_jackets/` 1,984 文件 34.15 MB；`_bundled/` 263 文件 20.42 MB；根目录 7 文件 3.15 MB） |
| **Workers Observability** | **`"observability": { "enabled": true }`** | `deploy/cloudflare/wrangler.jsonc:44-46` | 未配置 `head_sampling_rate`（默认 `1.0` = **100% 全量采集**）；未禁用 `logs.invocation_logs`（默认 `true`）；未显式开启 `traces` |
| **D1 数据库** | `binding: "DB"`, `database_name: "deepchuni-v71"`, ID `<D1_DATABASE_ID>` | `deploy/cloudflare/wrangler.jsonc:29-35` | 位于 `APAC`（新加坡节点 `SIN`），建库于 `2026-11-12`，共 **36 张表**、**64 个索引**、**21 个触发器**，读副本已关闭 |
| **R2 对象存储** | `binding: "SOCIAL_IMAGES"`, `bucket_name: "deepchuni-social-images"` | `deploy/cloudflare/wrangler.jsonc:3` | 私有桶（未开公网访问）；存储社区用户图（`social100/`）、公共头像/奖杯/曲绘镜像（`public-assets/`）与 ChuniSupport 每日压缩快照（`statistics/chunisupport/`） |
| **Workflows** | `name: "deepchuni-chunisupport-refresh"`, `class_name: "ChunisupportRefresh130"`, `schedules: ["0 16 * * *"]` | `deploy/cloudflare/wrangler.jsonc:7-12`、`src/chunisupport-refresh130.js` | 每日 UTC 16:00（北京时间 00:00）抓取 512 张 ChuniSupport 谱面统计并写入 R2 |
| **Cron Triggers** | `triggers.crons: ["0 * * * *"]` | `deploy/cloudflare/wrangler.jsonc:6`、`deploy/cloudflare/workflow-entry.mjs:7-11` | 每小时整点触发（720 次/月），刷新 OP / Rating / 角色等级三主榜（北京时间 04:00 额外刷新默认单曲榜） |
| **未使用产品** | KV、Durable Objects、Queues、Hyperdrive、Vectorize、Containers、Logpush、Analytics Engine | 已核对 `wrangler.jsonc` 全文 | **均未绑定、零费用** |

### 2. 线上真实数据体量实测（2026-11-25 只读探查）

#### (1) D1 `deepchuni-v71` 核心遥测指标（来源：`wrangler d1 info deepchuni-v71`）

| 指标 | 实测数值 | 折合月估算（×30） | Paid 包含额度 | 当前占比 |
| :--- | ---: | ---: | ---: | ---: |
| **数据库体积 (`database_size`)** | **475.04 MB** (`475,037,696 B`) | 475 MB（仍在增长） | 5 GB | **9.5%** |
| **24h 读查询次数 (`read_queries_24h`)** | **37,863 次** | ~113.6 万次 | 不按次计费 | — |
| **24h 读取行数 (`rows_read_24h`)** | **93,992,389 行** | **~28.20 亿行** | 250 亿行/月 | **11.3%** |
| **24h 写查询次数 (`write_queries_24h`)** | **5,863 次** | ~17.6 万次 | 不按次计费 | — |
| **24h 写入行数 (`rows_written_24h`)** | **893,267 行** | **~2,680 万行** | 5,000 万行/月 | **53.6%** |

> **注**：当前线上注册用户 **706 人**，24 小时活跃登录用户 **203 人**，7 日活跃登录用户 **539 人**，累计访问 **3,271 次**。

#### (2) D1 核心数据表规模实测（来源：只读聚合 `SELECT COUNT(*)` / `SUM(LENGTH(...))`）

| 数据表 | 当前行数 | 主要文本/JSON 裸体积 | 索引与触发器说明 | 费用/扩容关注点 |
| :--- | ---: | ---: | :--- | :--- |
| `sources` | **678** | **182.98 MB**（均 ~270 KB/源） | 3 索引 + 2 触发器 | 占裸存储最大头；每次全量覆盖同步写 `payload` |
| `leaderboard_charts107` | **636,847** | 估算含索引 ~115–140 MB | **3 个 B-tree**（PK + `idx_lb_charts107` + **`idx_lb_charts139`**） | **核心写放大点**：`idx_lb_charts107` 为 100% 冗余前缀索引，每次写入多写 1 倍索引行 |
| `sample_charts` | **605,439** | 估算含索引 ~80–100 MB | PK（64 位 hex `sample_key`）+ **3 个缓存清空触发器** | **核心读/写热点**：无 `score` 索引导致 `health-audit` 每次全表扫 60 万行；每行变更均触发 `DELETE FROM read_cache99` |
| `source_snapshots` | **1,020** | **33.40 MB**（均 ~32.7 KB/条） | 1 索引；每源最多保留 **60 份**完整 `records` | **中长期存储炸弹**：706 用户蓄满 60 份将膨胀至 ~1.38 GB；2,500 用户蓄满可直逼 5 GB 上限 |
| `leaderboard_snapshots108` | **45** | **6.24 MB**（均 ~139 KB/条） | 2 索引 | 每小时整点新增/清理一次 |
| `users` | **706** | 71 KB | 4 索引（含 `users_last_visit97`、`users_visit_count107`） | 每 60s 心跳更新 `last_visit_at`，每次写 2+ 行 |
| `samples` | **654** | 极小 | 4 索引 + 3 触发器 | 每次更新清空 `read_cache99` |
| `sessions` / `identities` | **939** / **572** | 极小 | 2 索引 / 2 索引 | 正常 |
| `auth_attempts` | **3,155** | 极小 | PK | 每 20 次鉴权清理一次过期行 |
| `user_todos` / `source_health` / `admin_audit` | **311** / **644** / **158** | 极小 | 正常 | 正常 |
| `feedbacks` / `feedback_comments` / `notifications100` | **20** / **11** / **26** | ~24 KB | 正常 | 正常 |
| `social_images100` / `social_image_usage100` | **12** | **1.20 MB** (`1,204,536 B`) | 4 索引 + 3 触发器 | 对应 R2 私有用户图实际体量 |
| `qq_bot_links132` / `qq_bot_receipts132` | **2** / **20** | 极小 | 正常 | QQ 机器人刚上线，负载极低 |

#### (3) R2 与 Workflows 实测状态

- **R2 (`deepchuni-social-images`)**：当前本地 Wrangler OAuth Token 缺少 R2 读取权限（`wrangler r2 bucket info` 返回 `code: 10000` 鉴权错误，未做任何写入重试）。结合 D1 `social_image_usage100` 实测（用户私有图仅 **12 张 / 1.20 MB**）、`DEPLOYMENT_STATUS.json:76` 记录的公共资源镜像（`r2PublicAssetsUploaded: 1595`）及每日一份压缩快照 `statistics/chunisupport/latest.json.gz`（约几十 KB），总存储体量估计在 **150–300 MB** 之间，远低于 10 GB-月免费额度。
- **Workflows (`deepchuni-chunisupport-refresh`)**：通过 `wrangler workflows instances describe 0 16 * * *-1795536000000` 实测最近一次完整执行（2026-11-25 00:00:46 至 00:52:54，总墙钟耗时 52 分钟，成功）：
  - 实际步骤：`Load snapshot coverage` (1) + `Fetch batch 1~4` (4，每批 128 谱面，共 512 谱面) + `Wait for quota window 1~3` (3 次 16 分钟 `step.sleep`) + `Publish snapshot` (1) + `Clear staging files` (1) = **每次严格 10 步**。
  - 按每日 1 次计：**~300 步 / 月**（Workers Paid 包含 500,000 步/月，仅占 **0.06%**）。

---

## 三、逐项计费风险深度评估表

> 所有定价均核对自 2026 年 10–11 月 Cloudflare 官方文档，按风险从高到低排序。

| 风险等级 | Cloudflare 产品/指标 | 官方 Free 额度 | 官方 Workers Paid ($5/月) 包含额度 | 官方超额单价 | 本项目触发点与月用量测算公式 | 当前月用量估算 & 潜在账单 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **高 (P0)** | **Workers Observability (Logs / Traces / Events)**<br>*2026-12-01 新规生效*<br>([官方定价](https://developers.cloudflare.com/observability/pricing/)) | 0.5 GB/天（超限停采，不收费）；7 天保留 | **50 GB / 月**摄入<br>**10 GB-月 / 月**存储<br>（默认 7 天保留；~43 GB 摄入即先触存储线） | **+$0.25 / GB** 摄入<br>**+$0.10 / GB-月** 存储<br>（按**未压缩**体积计） | `wrangler.jsonc:44-46` 开启 `observability.enabled=true`（默认 100% 采样 + `invocation_logs=true`）。<br>公式：`月摄入 GB = 月总 Worker 请求数 × 采样率 × (1 + 平均每请求 console 日志条数) × 单条未压缩大小(~2.5 KB)`<br>`月存储 GB-月 ≈ 月摄入 GB × 7 / 30` | **当前（203 DAU）**：1.5M–3.3M 请求/月 × 2.5 KB ≈ **3.8–8.3 GB/月**（存储 0.9–1.9 GB-月）→ **`$0` 超额**<br>**10× 增长或爬虫（3,000 万请求）**：~75 GB 摄入 / 17.5 GB-月存储 → **`+$7.00/月`**（若被刷 1 亿次静态图 → **`+$69+/月`**） |
| **高 (P1)** | **D1 Rows Written**<br>([官方定价](https://developers.cloudflare.com/d1/platform/pricing/)) | 10 万行 / 天 | **5,000 万行 / 月** | **+$1.00 / 百万行** | `d1 info` 实测 `893,267 行/24h`（含近期全量/增量写入、索引写入与触发器）；`d1 insights` 1d 显示增量优化后稳态 Top15 为 `33.6 万行/天`（主要为 `leaderboard_charts107` 3 B-tree 写 + `sample_charts` 写 + `users` 每 60s 心跳写）。<br>公式：`月写入 = 每日新注册/同步写入 + 60s心跳写入 × 索引倍数 + 触发器写` | **按 24h 峰值外推**：~2,680 万行/月（占 **53.6%**）→ **`$0`**<br>**按稳态外推**：~1,000–1,300 万行/月（占 20%–26%）→ **`$0`**<br>**用户翻倍或版本更新集中同步（月 8,000 万写）**：**`+$30.00/月`** |
| **中—高 (P1)** | **D1 Storage**<br>([官方定价](https://developers.cloudflare.com/workers/platform/pricing/#d1)) | 5 GB 总量 | **5 GB / 月** | **+$0.75 / GB-月** | 建库仅 13 天已达 **475 MB**（706 用户 ≈ **0.67 MB/人**）；主要消耗为 `sources` (183 MB)、`leaderboard_charts107`+3索引 (~130 MB)、`sample_charts` (~90 MB)、`source_snapshots` (33 MB，上限 60 份/源)。<br>公式：`长期容量 ≈ 用户数 × (0.55 MB 基础 + 快照份数 × 0.033 MB)` | **当前**：475 MB（占 **9.5%**）→ **`$0`**<br>**增长至 3,000 活跃用户（每人累积 40 份快照）**：`3000 × 1.87 MB ≈ 5.6 GB` → 开始超额 |
| **中—高 (P1)** | **Workers Requests**<br>([官方定价](https://developers.cloudflare.com/workers/platform/pricing/#workers)) | 10 万次 / 天 | **1,000 万次 / 月** | **+$0.30 / 百万次** | 因 `run_worker_first: true`（`wrangler.jsonc:20`），所有 2,254 个静态文件请求均计费；叠加 7 秒公告轮询 + 60 秒双心跳。<br>公式：`月请求 ≈ (前端静态/曲绘请求 + 活跃人时 × 634 次轮询 + API 请求 + 720 Cron)` | **当前**：~135 万–330 万次/月（占 **13.5%–33%**）→ **`$0`**<br>**5× 流量（1,000 DAU）**：~1,200 万–1,800 万次/月 → **`+$0.60–$2.40/月`**（改造后可压回 200 万内） |
| **中** | **D1 Rows Read**<br>([官方定价](https://developers.cloudflare.com/workers/platform/pricing/#d1)) | 500 万行 / 天 | **250 亿行 / 月** | **+$0.001 / 百万行**（$1 / 十亿） | `d1 info` 实测 `9,399 万行/24h`（月约 **28.2 亿行**），但 **98.1%** 来自 3 条全表扫/缓存失效重建 SQL（详见第四节）。 | **当前**：28.2 亿行/月（占 **11.3%**）→ **`$0`**<br>即便增至 10×（280 亿行）超额仅 `+$3/月`，但会严重拖慢接口响应（单次 300–1,500 ms） |
| **低** | **Workers CPU Time**<br>([官方定价](https://developers.cloudflare.com/workers/platform/pricing/#workers)) | 10 ms / 次 | **3,000 万 CPU ms / 月** | **+$0.02 / 百万 CPU ms** | 静态资产透传 + 轻 API 通常 `< 1–3 ms/次`；仅密码 PBKDF2（100,000 次迭代，仅登录/注册）与榜单/曲库首次解压较高。 | **当前**：估算 300 万–800 万 CPU ms/月（占 10%–27%）→ **`$0`**；需在 `wrangler.jsonc` 加 `limits.cpu_ms` 防异常死循环 |
| **低** | **R2 存储与操作 (Class A / B)**<br>([官方定价](https://developers.cloudflare.com/r2/pricing/)) | 免费层全套餐通用：<br>10 GB-月存储<br>100 万 Class A<br>1,000 万 Class B<br>出站流量永久免费 | 同左（Free Tier 按月抵扣 Standard 存储） | 存储 `$0.015 / GB-月`<br>Class A `$4.50 / 百万`<br>Class B `$0.36 / 百万`<br>*（注意：向上取整到整百万/整 GB）* | `SOCIAL_IMAGES` 读写均带有 `caches.default` 边缘缓存（`avatar-server.js:45-52`、`server.js:1351-1356,1727-1729`）与内存缓存；仅 `/api/social/images/:id` 直接 `get()`（目前仅 12 张图）。Workflow 每日仅 5 PUT + 5 GET。 | **当前**：存储 `< 0.3 GB`（<3%），Class A `< 1,000/月`（<0.1%），Class B `< 5 万/月`（<0.5%）→ **`$0`** |
| **低** | **Workflows (`ChunisupportRefresh130`)**<br>*2026-08-10 起对 Steps/Storage 计费*<br>([官方定价](https://developers.cloudflare.com/workflows/reference/pricing/)) | 3,000 步 / 天<br>1 GB-月存储 | **50 万步 / 月**<br>**1 GB-月存储**<br>（请求与 CPU 共享 Workers 额度） | **+$0.80 / 10 万步**<br>**+$0.20 / GB-月** | 每日 1 次触发，每次实测执行 **10 步**（6 个 `step.do` + 3 个 `step.sleep` + 1 个清理），Paid 新建 Workflow 实例状态默认保留 7 天，单次状态 `< 50 KB`。 | **当前**：~300 步/月（占 **0.06%**），存储 `< 1 MB`（<0.1%）→ **`$0`** |
| **极低** | **Static Assets 存储与直出**<br>([官方定价](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)) | 免费无限请求 & 免费存储 | **免费无限请求 & 免费存储** | **`$0`** | 当前受 `run_worker_first: true` 阻断，**尚未享受到 Static Assets 免费直出红利**！改为选择性路由后即可立省绝大部分静态请求费与日志量。 | 改造前未能享受免费；改造后对应静态请求 `$0` |
| **极低** | **Cron Triggers (`0 * * * *`)** | 按 Workers 常规请求与 CPU 计费 | 共享 1,000 万请求 / 3,000 万 CPU ms | 无额外 Cron 费 | 每小时 1 次 = **720 次/月**（`workflow-entry.mjs:7-11`），每次写 1 条 `console.info` + 刷 3–4 个榜单快照。 | 720 次/月（占 0.007%）→ **`$0`** |

---

## 四、本项目代码层面的具体「隐形用量放大器」定位

通过逐行源码审计与 `wrangler d1 insights` 线上遥测交叉验证，精准定位出 **7 个代码/配置层面的用量放大器**：

### 放大器 #1：`run_worker_first: true` 使全部 2,254 个静态资源被迫穿透 Worker 并全量记日志（最核心架构放大器）
- **定位**：
  - `deploy/cloudflare/wrangler.jsonc:17-21`：`"assets": { "directory": "./public", "binding": "ASSETS", "run_worker_first": true }`
  - `deploy/cloudflare/entry.mjs:3-13` & `src/server.js:1346-1350, 1384, 1687-1721`
  - `scripts/prepare-cloudflare.mjs:10-18`（已把 `index.html`、`app.js`、`app.css`、263 个 `_bundled/*` 与 1,984 个 `_jackets/*.webp` 放入 `public/`，但仍用 Worker 代理 `env.ASSETS.fetch(...)` 返回）
- **放大效应**：
  - Cloudflare 官方明确规定：**Workers 在 CDN 边缘缓存之前运行**，且 `run_worker_first: true` 会让**每一个**静态文件（`/_jackets/*.webp`、`/app.js`、`/app.css`、`/favicon.*`）以及通过 Worker 路由映射的 `/jacket/:id`、`/theme/*`、`/asset/*` 全部消耗 **1 次 Worker 计费请求 + 1 条未压缩 ~2.5 KB 的 Observability Invocation Log**！
  - 单名新用户打开主页并浏览一页成绩/榜单，就会产生 **40–120+ 次**本可由 Static Assets 免费直出的 Worker 调用与日志事件；若微信/QQ 内置浏览器缓存被清，或遇到外部爬虫遍历 1,984 张曲绘与 1,640 个角色图，会直接引发请求数与 Observability GB 双重暴涨。

### 放大器 #2：Observability 开启 100% 全量采集且未关闭 `invocation_logs`
- **定位**：`deploy/cloudflare/wrangler.jsonc:44-46`：
  ```jsonc
  "observability": {
    "enabled": true
  }
  ```
- **放大效应**：
  - 省略 `head_sampling_rate` 默认等于 **`1`（100% 全量采样）**；省略 `logs.invocation_logs` 默认等于 **`true`**。
  - 经核查全仓库，服务端自定义的 `console.*` 极少（仅 `workflow-entry.mjs:10`、`qqbot132.js:85,103,107,151,185`、`fish-oauth77.js:10,12`、`lxns79-server.js:191,193`、`growth79-server.js:198`、`admin.mjs:602,604,810,845`），**99% 以上的 Observability 事件体量全部来自每一个 HTTP 请求自动生成的 Invocation Log**！
  - 2026-12-01 按 GB 计费生效后，即便代码里一行 `console.log` 都不打，100% 采样的 Invocation Logs（每条附带完整 HTTP 头、TLS、Colo、地理信息等约 2–4 KB 未压缩 JSON）也会在流量放大或遭遇刷量时迅速吃光 43 GB（存储临界）/ 50 GB（摄入临界）免费额度。

### 放大器 #3：前端 7 秒高频轮询 `/api/announcements/revision` + 4 秒服务端缓存倒挂（D1 高频第一大户）
- **定位**：
  - 前端轮询：`src/social100.js:330` — `setInterval(pollAnnouncements112, 7000);`（每 **7 秒**一次，**游客与登录用户均触发**，且 `cache: 'no-store'`）
  - 前端 60 秒双轮询：`src/social100.js:329`（每 60s 调 `/api/notifications/status`）+ `src/visits97.js:13`（每 60s `POST /api/account/visit`）
  - 服务端缓存倒挂：`src/social100-server.js:171, 183` — 内存缓存与 `caches.default` Edge Cache 的 TTL 仅设了 **4 秒 (`4000 ms` / `max-age=4`)**！
- **线上实测证据（`wrangler d1 insights --sort-by count --time-period 1d`）**：
  - 公告版本号 SQL 在 24 小时内被执行了 **12,009 次**，高居全站 D1 查询次数 **第 1 名**！
  - **根本原因**：`7 秒轮询周期 > 4 秒缓存 TTL`，意味着任何独立在线用户的每一次 7 秒轮询都会 **100% 错过 4 秒缓存**，必然穿透到 D1！
  - **复合叠加**：每 1 个前台停留的登录标签页，**1 小时固定空耗 ~634 次 Worker 请求 + ~634 条 Observability 日志**（514 次公告轮询 + 60 次通知状态 + 60 次访问心跳，含 60 次 D1 `users` 表写操作）。

### 放大器 #4：管理后台 `health-audit` 每次全表扫描 60 万行 `sample_charts`（吃掉全站 **47.1%** 的 D1 读取行数！）
- **定位**：
  - `deploy/cloudflare/admin-console.mjs:547`：`SELECT COUNT(*) AS n FROM sample_charts WHERE score < 950000`
  - 前端自动触发：`src/admin73.js:142`（每次切回或打开后台概览页自动并发请求 `/api/admin/console/health-audit`）
- **线上实测证据（`wrangler d1 insights`）**：
  - `sample_charts` 现有 **605,439 行**，主键为 `(sample_key, song_id, difficulty)`，**没有任何 `score` 索引**。
  - 过去 24 小时该单条 SQL 运行 **77 次**，平均每次扫描 **574,550 行**（耗时 312 ms），24h 累计读行 **44,240,375 行**（占全站 `93.99M` 读行的 **47.1%**！）；过去 7 天累计运行 **802 次**，读行 **3.41 亿行**，纯属无意义全表扫描（实际上 `0009` 迁移与写入端早已过滤掉 `< 950000` 的记录，结果几乎恒为 0）。

### 放大器 #5：`read_cache99` 触发器“全表一刀切清空”导致 43 万~57 万行聚合反复重建（吃掉全站 **51.0%** 的 D1 读取行数！）
- **定位**：
  - `deploy/cloudflare/migrations/0006_read_cache99.sql:11-25`：在 `samples`、`sample_charts`、`sources` 上建了 **7 个 `AFTER INSERT/UPDATE/DELETE` 触发器**，每次只要**任意一名用户同步一次成绩**，就执行 `DELETE FROM read_cache99;` 清空全站统计缓存！
  - 且 `charts_insert_cache99` / `charts_update_cache99` 是 **行级（FOR EACH ROW）触发器**，单次同步插入 1,000 张谱面就会执行 1,000 次 `DELETE FROM read_cache99`。
  - 重建点：`src/community-server109.js:25`（群体统计 `COMMUNITY_AGGREGATE112`）与 `src/read-cache99.js:40`（`sampleChartCounts99`）。
- **线上实测证据（`wrangler d1 insights` 24h）**：
  - `COMMUNITY_AGGREGATE112` 24h 重建 **62 次** × 均读 `432,212` 行 = **2,680 万行**（占全站 **28.5%**，平均单次查询耗时高达 **1,013 ms**！）。
  - `sampleChartCounts99` 24h 重建 **37 次** × 均读 `571,285` 行 = **2,114 万行**（占全站 **22.5%**，平均耗时 **743 ms**！）。
  - **放大量级**：放大器 #4 + #5 合计仅 **3 条 SQL**，就占去了全站 24 小时 **9,218 万 / 9,399 万 = 98.1%** 的 D1 读取行数！

### 放大器 #6：`leaderboard_charts107` 冗余双索引 + 同步写放大（占 D1 写入行数头号大户）
- **定位**：
  - `src/growth79-server.js:119-121`：
    - 主键：`PRIMARY KEY(source_id, song_id, difficulty)`
    - 索引 1：`idx_lb_charts107 ON leaderboard_charts107(song_id, difficulty, score DESC)`
    - 索引 2：`idx_lb_charts139 ON leaderboard_charts107(song_id, difficulty, score DESC, lamp, source_id)`
- **线上实测证据（`wrangler d1 insights` 24h & 7d）**：
  - `idx_lb_charts107` 的三列 `(song_id, difficulty, score DESC)` 是 `idx_lb_charts139` 的**严格前缀**，在 SQLite 查询优化器中 **100% 冗余**，却让每一条 `INSERT` / `UPDATE` / `DELETE` 都要多维护 1 棵 B-tree（每行变 3 次写操作，而非 2 次）！
  - 实测过去 24 小时仅 `leaderboard_charts107` UPSERT 写入 **223,756 行**（128 次运行，均写 1,748 行；加上 `sample_charts` 的 101,109 行与 `users` 60s 心跳的 5,211 行，构成写入绝对主力），且额外浪费约 **35–45 MB** D1 存储空间。

### 放大器 #7：`source_snapshots` 留存 60 份全量明文记录 + `ensureAdminData107` / `ensureLeaderboardDataBackfill107` 高频回填扫描
- **定位**：
  - `src/growth79-server.js:191-192`：每个数据源保留最多 **60 份**完整 `records` JSON（均 ~32.7 KB/份，当前 1,020 条已占 **33.4 MB**；且 `sources` 表 678 行裸 JSON 已占 **183 MB**）。
  - `deploy/cloudflare/admin-console.mjs:104` & `src/server.js:815,827`：管理端每次进入用户列表/详情页均执行 `ensureAdminData107` 扫描 `sources` 全表检查 `json_extract(summary_meta, ...)`（24h 运行 **193 次**，耗时 13.3 秒；7d 运行 **1,969 次**，耗时 117.7 秒！）。
  - `src/server.js:258` + `src/visits97.js:13`：每 60 秒心跳更新 `users.last_visit_at`（24h 写入 **2,558 次 / 5,211 行**，7d 写入 **15,114 次 / 38,022 行**），实际上统计日活/最近访问完全不需要 60 秒级 D1 写入精度（5–15 分钟写一次即可减负 80%–93%）。

---

## 五、立即可执行的零成本 / 低成本防护解决方案（分级 Checklist）

> **声明**：本报告仅提供方案设计与参考示例，**尚未修改任何源码或线上配置**，待你审阅确认后再决定是否实施。

### P0：2026 年 12 月 1 日前必做（5 分钟止血防意外账单）

无需重构业务代码，仅需 Dashboard 操作 + `wrangler.jsonc` 小幅配置即可将 12 月 1 日后产生意外高额账单的概率压至接近 0：

1. **【Dashboard 立即操作 · 2 分钟】核对当前 Observability 实际 GB 用量并设置双层告警**：
   - **查看预估费用**：进入 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Manage Account** → **Billing** → **Billable Usage**，查看当前周期 Workers Observability（以及 Workers / D1 / R2）的实际用量与预估费用。
   - **设置全账号 Budget Alert（覆盖 Observability、D1、R2、Workflows 等所有按量项！）**：
     - 路径：**Manage Account → Billing → Billable Usage → Create budget alert**（[官方文档](https://developers.cloudflare.com/billing/manage/budget-alerts/)）。
     - 建议配置两档邮件提醒：第一档 **`$1.00 USD`**（一旦任何产品出现 $1 超额立刻预警），第二档 **`$5.00 USD`**（紧急止损线）。
   - **设置 Workers Spending Limit（硬熔断防爬虫刷爆 Workers 请求/CPU）**：
     - 路径：**Manage Account → Billing → Spend Management → Workers → Edit the spending limit**（[官方文档](https://developers.cloudflare.com/billing/manage/spend-management/)）。
     - 建议设为 **`$5.00 USD`**（不含 $5 基础月费；注意达到后仅拦截 Worker 请求、不影响直出静态资源，建议同步配置邮件通知）。
   - **在 Workers → `deepchuni` → Settings → Observability 检查**：确认 **Traces** 保持关闭（`disabled`），确认未误开 **Log Explorer (Legacy)**（那个是 `$1/GB` 独立计费）。

2. **【`deploy/cloudflare/wrangler.jsonc` 配置止血 · 下次发版生效】关闭全量 Invocation Logs 或降至低采样率 + 加 CPU 上限**：
   - **方案 A（最省钱推荐 — 预计压降 Observability 日志体量 98%+）**：关闭自动的 `invocation_logs`（只保留代码里显式打的 `console.warn`/`console.error`/`console.info` 与未捕获异常），或对日志设置 5% 低采样率：
     ```jsonc
     // 参考方案 A1（推荐：零日常开销，错误/关键事件全保留，日常静态/轮询零日志）
     "observability": {
       "enabled": true,
       "logs": {
         "enabled": true,
         "invocation_logs": false,
         "head_sampling_rate": 1
       },
       "traces": {
         "enabled": false
       }
     },
     "limits": {
       "cpu_ms": 10000
     }
     ```
     - *说明*：关闭 `invocation_logs` 后，由于本项目仅在 QQ 机器人回调、每小时 Cron、第三方异常时输出少量 `console.*`，每月日志量将从 **数 GB 直接降至 `< 5 MB`**（不到免费池的 0.01%），彻底免疫爬虫刷静态图导致的 Observability 账单！需要排查单个线上请求时，可随时临时运行免费的 `wrangler tail` 实时日志。
   - **方案 B（若想保留少量请求统计采样）**：保持 `invocation_logs: true`，但将 `"head_sampling_rate": 0.05`（5% 采样，立降 **95%** 日志体量）。

---

### P1：代码层用量减负优化（压降 70%–95% 无效请求 / D1 读写 / 存储增长）

按投入产出比（ROI）从高到低排序，均为小改动高回报：

1. **【收益最高 · 压降 60%–80% Worker 请求】取消全站 `run_worker_first: true`，释放 Static Assets 免费直出**：
   - **现状问题**：`deploy/cloudflare/wrangler.jsonc:20` 设为 `true`，导致 `/_jackets/*.webp`、`/app.js`、`/app.css`、`/favicon.*` 全部穿透 Worker 计费。
   - **改造方案**：
     - 将 `run_worker_first` 改为**仅拦截动态与需要特殊路由的路径数组**（或配合负面规则 `!/` 放行静态目录）：
       ```jsonc
       "assets": {
         "directory": "./public",
         "binding": "ASSETS",
         "run_worker_first": [
           "/api/*",
           "/oauth/*",
           "/admin",
           "/admin/*",
           "/qq-bot",
           "/healthz",
           "/jacket/*",
           "/theme/*",
           "/asset/*",
           "/",
           "/index.html"
         ]
       }
       ```
       - 仅此一项即可让 `/_jackets/*.webp`、`/app.js`、`/app.css`（配合 `public/_headers` 设置 `Cache-Control` 与安全头）、`/favicon.*` **彻底绕过 Worker 走免费无限 Static Assets**！
     - **进阶红利（再省 50%+ Worker 请求）**：前端渲染曲绘时（`src/app.js:196`、`src/features105.js`、`src/features107.js`），对已在 `JACKET_THUMBS90` 中的 1,984 首曲目直接渲染 `/_jackets/<hash>.webp`（或利用已加载的 `/api/jackets/manifest`），仅缺失曲目回退 `/jacket/:id`。同理 `/theme/*` 静态内置素材也可直链 `/_bundled/<hash>`。如此 **95% 以上的图片/JS/CSS/字体请求都将变为 `$0` 请求 + `0` 日志**！

2. **【压降 85%+ 轮询请求与 D1 次数第 1 名】优化前端公告轮询与心跳频率 + 修复缓存 TTL 倒挂**：
   - **定位**：`src/social100.js:329-330`、`src/social100-server.js:171,183`、`src/visits97.js:13`、`src/server.js:258`。
   - **改造方案**：
     - 将 `/api/announcements/revision` 的前端轮询间隔从 **7 秒** 调整为 **60 秒**（或 45 秒；公告属于极低频运营通知，秒级轮询无业务必要），并将服务端内存/Edge Cache TTL 从 **4 秒** 提高至 **30 秒**（并支持在管理员发新公告时主动失效缓存）→ **该接口 Worker 请求直降 88%，D1 查询直降 95%+**。
     - 将 `/api/notifications/status` 轮询从 **60 秒** 调整为 **180–300 秒**（用户打开通知铃铛或刚互动时照旧即时刷新）；实际上未登录游客完全不需要每 60 秒轮询 `/api/notifications/status`（仅需公告版本号即可）。
     - 将 `visits97.js` 活跃心跳间隔与 `recordVisit97` 写库节流从 **60 秒** 放宽至 **5 分钟（300 秒）** → 活跃统计依然准确，**`users` 表心跳写入直降 80%**。

3. **【立省 98% D1 Rows Read】根治 3 条 D1 读行大户**：
   - **① 删除 `health-audit` 的 `score < 950000` 全表扫描**（`deploy/cloudflare/admin-console.mjs:547`）：
     - 将 `SELECT COUNT(*) FROM sample_charts WHERE score < 950000` 改为 `SELECT 1 FROM sample_charts WHERE score < 950000 LIMIT 1`（或加部分索引 `CREATE INDEX idx_sample_charts_low ON sample_charts(score) WHERE score < 950000`，因为正常数据为空，该部分索引体积几乎为 **0 字节**，扫描行数从 **574,550 行降至 0 行**！）。
     - 同步把后台概览页自动并发调 `health-audit` 改为**点击“运行自检”按钮按需触发**，立省 **4,424 万行/天** 读行！
   - **② 消除 `read_cache99` 触发器缓存风暴**（`deploy/cloudflare/migrations/0006_read_cache99.sql`）：
     - 群体统计本身允许 10–30 分钟延迟，不需要在每次单人同步写入 `sample_charts` 时用行级触发器清空整张 `read_cache99` 表！
     - 方案：移除 `charts_insert/update/delete_cache99` 与 `samples_*_cache99` 的全清触发器（改为依赖 `read_cache99.expires_at` 的 **15–30 分钟固定 TTL** 过期重建，或仅由管理员/每日定时重建），同时让 `sampleChartCounts99` 直接读 `samples` 表维护的冗余计数列（`chart_count`），不再 `GROUP BY` 扫描 60 万行 `sample_charts`。预计可将 D1 每日读取行数从 **9,400 万行压降至 `< 200 万行`（下降 ~98%）**！

4. **【立省 33% 榜单写入 & ~40 MB 空间】删除 `leaderboard_charts107` 冗余索引 + 压缩历史快照**：
   - **删除冗余索引**：通过新 D1 迁移执行 `DROP INDEX IF EXISTS idx_lb_charts107;` 并从 `src/growth79-server.js:120` 移除创建语句（`idx_lb_charts139(song_id, difficulty, score DESC, lamp, source_id)` 已完全覆盖原索引的所有查询）。单次新增/同步写入 `leaderboard_charts107` 的 D1 `rows_written` **立刻减少 33%**，且立省 ~35–45 MB D1 存储！
   - **控制 `source_snapshots` 长期存储膨胀**（`src/growth79-server.js:191-192`）：
     - 当前每数据源保留 60 份完整未压缩 `records` JSON（每份 ~33 KB），建议改为：仅保留最近 **15–20 份**完整 `records`（或只对最新 1 份存完整 `records` 用于计算下次 diff，更早的历史快照仅保留 `summary` + `changes` 增量列表！）。因为前端成长曲线接口（`src/growth79-server.js:243-249`）展示历史记录时**根本不读历史行的 `records` 列，只读 `summary` 与 `changes`**！此改造可使 `source_snapshots` 长期存储体积直降 **90%+**，将 D1 触及 5 GB 的用户容量天花板推高数倍！
   - **精简 `ensureAdminData107` 扫描**（`deploy/cloudflare/admin-console.mjs:104`）：将全表 `json_extract` 扫描改为仅在进程冷启动执行 1 次或移至手动“数据补全”按钮，避免每次点后台用户管理扫 678 行大 JSON。

5. **【低优先 · 防未来 R2 Class B 增长】为公开社交图片加 Edge Cache**：
   - **定位**：`src/social100-server.js:158-159`。当前无论公开还是私密图片都返回 `Cache-Control: private, no-store` 且直接 `env.SOCIAL_IMAGES.get(...)`。若未来心愿墙/公告贴图变多，可对 `r.is_public === 1` 的图片走 `caches.default` 缓存（如 `public, max-age=86400`），私密图片保持 `private, no-store`。

---

### P2：长期监控与成本安全护栏

1. **建立月度用量体检习惯（每月 1 日 / 账单日检查）**：
   - 在 Cloudflare Dashboard → **Billing → Billable Usage** 核对 4 项核心指标占比：
     1. Observability Ingestion（红线：`> 30 GB/月`，因为 43 GB 即触存储费）
     2. D1 Rows Written（红线：`> 3,500 万行/月`）与 D1 Storage（红线：`> 3.5 GB`）
     3. Workers Requests（红线：`> 700 万次/月`）
     4. R2 Class A/B Operations（红线：`> 70% 免费层`）
2. **用只读 CLI 定期定位慢/重 SQL**：
   - 每次重大版本发布后 24 小时，运行只读诊断命令检查是否引入新的全表扫描或写放大：
     - `npx --prefix deploy/cloudflare/tooling wrangler d1 info deepchuni-v71 --config deploy/cloudflare/wrangler.jsonc`
     - `npx --prefix deploy/cloudflare/tooling wrangler d1 insights deepchuni-v71 --config deploy/cloudflare/wrangler.jsonc --sort-by reads --sort-type sum --limit 10 --time-period 1d`
     - `npx --prefix deploy/cloudflare/tooling wrangler d1 insights deepchuni-v71 --config deploy/cloudflare/wrangler.jsonc --sort-by writes --sort-type sum --limit 10 --time-period 1d`
3. **WAF / Rate Limiting 防刷保护（零成本内置功能）**：
   - 在 Cloudflare Dashboard → `deepchuni.xyz` 域名 → **Security → WAF → Rate limiting rules**（Cloudflare Free 域名套餐已内置 1 条免费速率限制规则），为 `/api/*` 或异常高频 IP 设基础阈值（例如单 IP 每 10 秒超过 120 次请求直接拦截），防止恶意爬虫/CC 攻击同时刷爆 Workers 请求与 Observability 日志。

---

## 六、参考官方依据汇总（均于 2026-11-25 实证核对）

1. **Cloudflare Observability Pricing（2026-12-01 新规）**：`https://developers.cloudflare.com/observability/pricing/`（文档修订日：2026-11-11）
2. **Cloudflare 官方博客（8 Major Updates to Cloudflare Observability）**：`https://blog.cloudflare.com/one-observability-platform/`
3. **Workers Logs 配置与旧/新计费衔接**：`https://developers.cloudflare.com/workers/observability/logs/workers-logs/`（文档修订日：2026-11-18）
4. **Workers / D1 / R2 / Workflows / Durable Objects 平台定价总表**：`https://developers.cloudflare.com/workers/platform/pricing/`（文档修订日：2026-11-18）
5. **Workers Static Assets 计费与 `run_worker_first` 规则**：`https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/`（文档修订日：2026-11-12）
6. **Workflows 定价与 2026-08-10 Steps/Storage 计费公告**：`https://developers.cloudflare.com/workflows/reference/pricing/`（2026-11-04） & `https://developers.cloudflare.com/changelog/post/2026-07-07-workflows-billing-updates/`
7. **R2 定价与免费额度规则**：`https://developers.cloudflare.com/r2/pricing/`（文档修订日：2026-10-30）
8. **Cloudflare Spend Management（Spending Limits）与 Budget Alerts / Billable Usage**：`https://developers.cloudflare.com/billing/manage/spend-management/`、`https://developers.cloudflare.com/billing/manage/budget-alerts/`、`https://developers.cloudflare.com/billing/manage/billable-usage/`（文档修订日：2026-11-13）
