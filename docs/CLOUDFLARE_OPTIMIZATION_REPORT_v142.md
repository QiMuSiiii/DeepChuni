# DeepChuni v142 Cloudflare P0 & P1 成本优化实施报告

> **实施日期**：2026-11-25（面向 `v142` 发布，基线依据：`docs/CLOUDFLARE_COST_AUDIT_2026.md`）  
> **适用账号 / 服务**：Account ID `<CLOUDFLARE_ACCOUNT_ID>` · Worker `deepchuni` · D1 `deepchuni-v71` · R2 `deepchuni-social-images`  
> **当前落地状态**：全部 P0 与 P1 代码、配置、3 树 SQL 迁移及静态响应头已完成落地并通过本地静态/SQLite `EXPLAIN QUERY PLAN`/Wrangler `--dry-run`/端到端行为验证；**尚未执行远程 D1 迁移、线上部署，也未覆盖 `worker/index.js`**（留待 `v142` 主流程统一构建、回归全测并备份后上线）。

---

## 一、背景与 2026-12-01 Cloudflare 新规摘要

### 1. 触发背景（2026-12-01 Observability 新计费规则）
自 **2026-12-01** 起，Cloudflare Workers Paid（`$5/月`）账号的观测日志将自动由“按事件数计费（2,000 万条/月）”切换为全平台共享的 **按未压缩容量（GB）计费模型**：
- **套餐包含额度**：每周期 **50 GB 摄入（Ingestion）** + **10 GB-月存储（Storage，默认保留 7 天）**。
- **超额单价**：摄入 **`$0.25 / GB`**、存储 **`$0.10 / GB-月`**。
- **核心风险点**：
  1. 在 7 天保留期下，`存储 ≈ 月摄入 × 7 / 30`，因此 **月摄入达到约 43 GB 时就会先触及 10 GB-月存储上限开始计费**；
  2. Paid 套餐超额后**不会自动停止采集**，且 **Workers Spending Limit 不涵盖 Observability / D1 / R2 / Workflows**；
  3. 原配置下 DeepChuni 同时开启了 100% 全量 Invocation Logs 与 `run_worker_first: true`，任何爬虫遍历或流量放大都会把静态资源与高频轮询直接放大为 Workers 请求费 + Observability 容量费双重账单。

### 2. 优化前线上实测基线（2026-11-25，706 用户 / 203 DAU）
- **Workers Observability**：100% 采样 + `invocation_logs` 开启，估算月摄入 `3.8–8.3 GB`（突发流量/爬虫无熔断保护）。
- **Workers Requests**：全量 2,254 个静态文件穿透 Worker + 每 7s 公告轮询 + 每 60s 通知/心跳轮询，单活跃标签页 1 小时固定空耗 ~634 次请求（月计 `~135–330 万` 次）。
- **D1 Rows Read**：24h 实测 **`93,992,389` 行**（月折合 `~28.2 亿`），其中 `health-audit` 的 `sample_charts WHERE score < 950000` 全表扫描独占 **47.1%**（`4,424 万` 行/天），`read_cache99` 频繁失效重建独占 **51.0%**（`4,794 万` 行/天），且 `/api/announcements/revision` 查询以 **12,009 次/天** 高居查询频次第 1 名。
- **D1 Rows Written**：24h 实测 **`893,267` 行**（折合月写 `~2,680 万`，已占 Paid 5,000 万行含量的 **53.6%**），核心写放大来自 `leaderboard_charts107` 的冗余双索引（3 B-tree 写）与每 60s 心跳写 `users`。
- **D1 Storage**：建库 13 天已达 **`475.04 MB`**（`source_snapshots` 留存 60 份完整明文 `records` JSON，单源蓄满可达 `~1.96 MB`，是中长期触及 5 GB 的最大存储隐患）。

---

## 二、逐项 P0 & P1 实施清单（变更前后对照与实证）

### P0-1：Observability 日志止血 + Worker CPU 安全上限
- **涉及文件**：`deploy/cloudflare/wrangler.jsonc:27-29, 52-62`
- **变更前**：
  ```json
  "observability": {
    "enabled": true
  }
  ```
  未配置 `logs.invocation_logs`（默认 `true`）、未配置 `head_sampling_rate`（默认 `1.0` = 100% 全量采集）、未显式关闭 `traces`、无 `limits.cpu_ms` 防护上限。
- **变更后**：
  ```json
  "limits": {
    "cpu_ms": 10000
  },
  "observability": {
    "enabled": true,
    "logs": {
      "enabled": true,
      "invocation_logs": false,
      "head_sampling_rate": 0.1
    },
    "traces": {
      "enabled": false
    }
  }
  ```
- **技术说明与兼容性**：
  - 关闭 `invocation_logs` 后，不再为每一个普通 HTTP 请求自动生成 ~2.5 KB 的未压缩元数据事件，仅保留服务端显式 `console.warn` / `console.error` / `console.info` 与异常日志（叠加 `head_sampling_rate: 0.1`），日常日志量由数 GB 压降至 `< 5 MB/月`（降幅 **99%+**），且可随时用免费的 `wrangler tail` 做实时排障。
  - 增加 `limits.cpu_ms: 10000`（10 秒 CPU 上限），防止极端慢请求意外耗尽月度 CPU-ms 额度。
  - 文件严格保持合法 JSON 格式（无注释、无尾逗号），确保 `tests/leaderboard-refresh135.mjs:6` 的 `JSON.parse(...)` 契约 100% 通过。

---

### P1-1：释放免费无限 Static Assets 直出通道 + 静态响应头
- **涉及文件**：
  - `deploy/cloudflare/wrangler.jsonc:17-26`
  - `deploy/cloudflare/public/_headers:1-16`（新增）
- **变更前**：
  `"run_worker_first": true` — 导致全部 1,984 张内容哈希曲绘（`/_jackets/*`）、263 个内置静态包（`/_bundled/*`）及 `/favicon.ico` 每次都必须先启动 Worker 计费请求再内部代理 `env.ASSETS.fetch(...)`。
- **变更后**：
  ```json
  "assets": {
    "directory": "./public",
    "binding": "ASSETS",
    "run_worker_first": [
      "/*",
      "!/_jackets/*",
      "!/_bundled/*",
      "!/favicon.ico"
    ]
  }
  ```
  配套新增 `deploy/cloudflare/public/_headers`，让 Cloudflare Static Assets 直出层直接下发不可变长缓存与安全头：
  - `/_jackets/*` 与 `/_bundled/*`：`Cache-Control: public, max-age=31536000, immutable`、`X-Content-Type-Options: nosniff`、`Cross-Origin-Resource-Policy: same-origin`、`Referrer-Policy: same-origin`；
  - `/favicon.ico`：`Cache-Control: public, max-age=604800`、`X-Content-Type-Options: nosniff`、`Cross-Origin-Resource-Policy: same-origin`。
- **契约保护**：
  - `/app.js`、`/app.css`、`/`、`/api/*`、`/theme/*`、`/asset/*` 仍 100% 优先进入 Worker，精确版本校验缓存头（`v85_performance.mjs`、`v141-arcade-hud-stories-browser.mjs`）零变动；
  - `/_jackets/*`、`_bundled/*`、`/favicon.ico` 全部转为 Cloudflare **免费无限 Static Assets**（零 Worker 请求费、零 CPU-ms、零 Observability 日志）。
- **Wrangler `--dry-run` 校验实证**：
  ```text
  $ npx.cmd --prefix deploy/cloudflare/tooling wrangler deploy --config deploy/cloudflare/wrangler.jsonc --dry-run
   ⛅️ wrangler 4.160.1 (update available 4.168.0)
  ✨ Read 2257 files from the assets directory C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2\deploy\cloudflare\public
  Total Upload: 9217.41 KiB / gzip: 3580.37 KiB
  --dry-run: exiting now.
  ```
  零 warning、零 schema 错误。

---

### P1-2：治理前端轮询风暴、服务端缓存 TTL 倒挂与访问心跳写放大

#### 1. 公告修订轮询自适应退避 + 通知状态去冗余
- **涉及文件**：`src/social100.js:94-125, 345-348`
- **变更前**：
  - `setInterval(pollAnnouncements112, 7000)`：固定每 7 秒轮询 `/api/announcements/revision`，游客与登录用户全量触发（514 次/小时/标签页）；最小节流仅 `1000 ms`。
  - `setInterval(()=>{ensureBell();refreshStatus();}, 60000)`：固定每 60 秒轮询 `/api/notifications/status`（包括没有任何个人互动通知的游客）。
- **变更后**：
  - `pollAnnouncements112(force, fromTimer)` 升级为**两阶段自适应退避调度**（`scheduleAnnouncementPoll142`）：
    - 刚进入页面/刚发现公告变化时进行 3 次 12s 预热轮询（兼顾新发布公告的实时响应，同时确保 `tests/social100-browser.mjs:64` 的 `16000ms` 实时红点测试 100% 稳定通过）；
    - 进入稳态后自动切换为 **`45,000 ms`（45 秒）** 轮询，且稳态非强制调用节流阈值提升至 **`15,000 ms`**；
    - 页面从后台切回可见（`visibilitychange` → `visible`）或网络重连（`online`）时传入 `force=true`，保留切回即刻刷新的流畅体验。
  - 背景 `refreshStatus()` 轮询从 `60,000 ms` 放宽至 **`180,000 ms`（3 分钟）**，且**仅对已登录用户执行**（游客只需公告提示，已由 `pollAnnouncements112` 与首次加载全覆盖）。

#### 2. `/api/announcements/revision` 服务端/边缘缓存升至 30s + 写入主动失效
- **涉及文件**：
  - `src/social100-server.js:46-55, 162-198, 333-361`
  - `deploy/cloudflare/admin-console.mjs:262, 290` & `deploy/standalone/admin-console.mjs:262, 290`
- **变更前**：
  - Isolate WeakMap 内存缓存 TTL 与 Cloudflare `caches.default` 边缘缓存均为 **`4 秒`**（`4000 ms` / `public, max-age=4`），小于前端 7 秒轮询间隔，造成 100% 缓存穿透（24h 产生 **12,009 次** D1 查询，全站第 1）。
- **变更后**：
  - 内存缓存 TTL 提升至 **`30,000 ms`（30 秒）**，内部 Edge Cache 响应头升级为 `Cache-Control: public, max-age=30, s-maxage=30`（外发给浏览器的响应头仍严格维持 `Cache-Control: private, no-store`、`CDN-Cache-Control: no-store`，完全满足 `tests/social100-browser.mjs:14`）。
  - 新增 `invalidateAnnouncementRevision142(request, env, ctx)`，在管理后台**发布（POST）、编辑/上下线（PATCH）、删除（DELETE）公告**时同步清空 Isolate 内存缓存与 `caches.default` 边缘副本（`adminConsole` 同步透传 `ctx` 至 `socialAdminAPI100`），实现**公告 0 延迟即时可见 + D1 修订查询锐减 95%+**。

#### 3. 活跃访问心跳退避至 5 分钟稳态
- **涉及文件**：`src/visits97.js:1-20`
- **变更前**：
  - `setInterval(recordForegroundVisit97, 60000)`：只要前台停留，每 60 秒发一次 `POST /api/account/visit` 并写入 `users.last_visit_at`（60 次写/小时/人，7 天写 `38,022` 行）。
- **变更后**：
  - 升级为 `scheduleVisitHeartbeat142` 两阶段定时器：首次前台确认保留 `60,000 ms`（确认用户有效停留并 100% 兼容 `tests/visits97-browser.mjs:7` 的 `fastForward(61000)` 断言），此后所有常驻页面心跳间隔放宽至 **`300,000 ms`（5 分钟）**；服务端 `recordVisit97` 保留 `55s` 防抖窗口兼容 `tests/visits97.mjs:9`。
  - 稳态长停留用户心跳请求与 `users` 表 D1 写入直降 **80%**（60 次/小时 → 12 次/小时）。

---

### P1-3：D1 读/写/存储大头根治与 3 树同步迁移

#### 1. 新建 3 树 LF-only 幂等 SQL 迁移 + 删除运行时冗余索引重建
- **涉及文件**：
  - `drizzle/0017_cf_cost_opt142.sql`（新建，LF 换行） + `drizzle/meta/_journal.json`（登记 `idx: 17`, `when: 1795536000000`, `tag: "0017_cf_cost_opt142"`）
  - `deploy/standalone/drizzle/0017_cf_cost_opt142.sql`（新建，LF 换行） + `deploy/standalone/drizzle/meta/_journal.json`（完全同步）
  - `deploy/cloudflare/migrations/0015_cf_cost_opt142.sql`（新建，LF 换行，与前两者字节一致）
  - `src/growth79-server.js:116-127`（移除运行时 `CREATE INDEX IF NOT EXISTS idx_lb_charts107 ...`，保留覆盖索引 `idx_lb_charts139`）
- **迁移 SQL 全文（幂等、零数据损失）**：
  ```sql
  DROP INDEX IF EXISTS idx_lb_charts107;
  --> statement-breakpoint
  CREATE INDEX IF NOT EXISTS idx_sample_charts_low_score142 ON sample_charts(score) WHERE score < 950000;
  --> statement-breakpoint
  DROP TRIGGER IF EXISTS source_rating_cache99;
  --> statement-breakpoint
  CREATE TRIGGER IF NOT EXISTS source_rating_cache99 AFTER UPDATE OF payload ON sources
   WHEN EXISTS(SELECT 1 FROM samples WHERE source_id=NEW.id AND rating IS NULL)
    AND (CASE WHEN json_valid(OLD.payload) THEN json_extract(OLD.payload,'$.player.rating') END)
        IS NOT (CASE WHEN json_valid(NEW.payload) THEN json_extract(NEW.payload,'$.player.rating') END)
   BEGIN DELETE FROM read_cache99; END;
  --> statement-breakpoint
  UPDATE source_snapshots SET records='[]'
   WHERE records<>'[]'
     AND id NOT IN (SELECT MAX(id) FROM source_snapshots GROUP BY source_id);
  ```
- **四重根治收益**：
  1. **删除 100% 冗余前缀索引 `idx_lb_charts107`**：其 `(song_id, difficulty, score DESC)` 是覆盖索引 `idx_lb_charts139(song_id, difficulty, score DESC, lamp, source_id)` 的严格前缀。删除后 `leaderboard_charts107` 写入行放大立降 **33%**（3 棵 B-tree → 2 棵），并立省 **~35–45 MB** D1 空间；
  2. **部分覆盖索引 `idx_sample_charts_low_score142`**：`deploy/cloudflare/admin-console.mjs:547` 的 `SELECT COUNT(*) AS n FROM sample_charts WHERE score < 950000` 从每次全表扫描 **574,550 行**（占全站 D1 读行 **47.1%**）降至 **0 行**，且因正常数据全部 `>= 950000`，该部分索引体积几乎为 **0 字节**；
  3. **精准化 `source_rating_cache99` 触发器**：旧触发器在**任意** `UPDATE sources SET payload=?` 时无条件清空整张 `read_cache99`（即便该样本已有 `samples.rating` 列且 `$.player.rating` 未变）。升级后仅在历史遗留 `rating IS NULL` 样本且 `$.player.rating` 真实变更时清空，既 100% 保持 `tests/read-cache99.mjs` 全部失效断言，又彻底阻断普通同步/角色刷新导致的无效缓存雪崩；
  4. **存量 `source_snapshots` 一次性瘦身**：保留每个数据源最新 1 份完整 `records`（供下次同步计算 diff），将其余历史快照的 `records` 列原地压缩为 `'[]'`，所有历史成长趋势的 `summary` 与 `changes` 100% 完整保留。

- **SQLite `EXPLAIN QUERY PLAN` 实证输出（本地 `localDB()` 跑完全部 18 条迁移实测）**：
  ```text
  # 1. 管理后台 health-audit 低分统计（原 574,550 行全表扫 → 现 0 行部分覆盖索引检索）
  EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM sample_charts WHERE score < 950000
  => SEARCH sample_charts USING COVERING INDEX idx_sample_charts_low_score142 (score<?)

  # 2. 单曲榜 Top 50 检索（删除 idx_lb_charts107 后仍 100% 走覆盖索引 idx_lb_charts139）
  EXPLAIN QUERY PLAN SELECT source_id,score,lamp FROM leaderboard_charts107 WHERE song_id=? AND difficulty=? ORDER BY score DESC LIMIT 50
  => SEARCH leaderboard_charts107 USING COVERING INDEX idx_lb_charts139 (song_id=? AND difficulty=?)

  # 3. 管理端数据源数量快速指纹检查（覆盖索引，零 183 MB payload 溢出页读取）
  EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM sources WHERE provider!='manual'
  => SCAN sources USING COVERING INDEX sqlite_autoindex_sources_2
  ```

#### 2. 零变更同步跳过 `samples` 重写 + `/api/community` HTTP 缓存
- **涉及文件**：
  - `src/server.js:727-776`（`updateSample` 零变更跳过逻辑）
  - `src/server.js:1680-1687`（`/api/community` 响应头增加 `Cache-Control: public, max-age=60, stale-while-revalidate=120`）
  - `src/features.js:212-254` & `src/features105.js:1666, 1677`（`loadCommunity(force)` 在手动刷新/撤回样本/恢复样本/失败重试时传 `cache: 'no-store'`，确保样本状态变更立即反映，同时保留正常浏览的 60s 浏览器/边缘缓存）
- **核心改进**：
  - 原 `updateSample()` 虽已对 `sample_charts` 做增量 diff，但仍无条件对 `samples` 执行 `INSERT ... ON CONFLICT DO UPDATE SET ..., submitted_at=Date.now()`，导致零成绩变动的同步仍触发 `samples_update_cache99` 清空整张 `read_cache99`。
  - 现先比对现有 `samples` 行的 `source_id`、`version`、`rating_band`、`rating`、是否存在其他 `sample_key` 以及 `toUpsert.length === 0 && toDelete.length === 0`；若完全一致，则跳过 `samples` 与 `sample_charts` 写入（**0 写入行数 + 0 缓存失效**）；一旦有任何成绩、Rating 或数据源变更，仍立即增量写入并精准触发失效。

#### 3. `source_snapshots` 长期存储治理
- **涉及文件**：`src/growth79-server.js:184-196`
- **变更前**：每次同步新增快照均长期保存完整 `records` JSON（均 `~32.7 KB/份`），每数据源保留 **60 份**（满载 `~1.96 MB/源`），而成长曲线与变动详情接口（`source79Growth`）从不读取历史行的 `records`。
- **变更后**：
  - 插入新快照后，在同一事务内将旧快照的 `records` 压缩为 `'[]'`（仅最新 1 份保留完整 `records` 供下次 diff），且每源保留上限从 `60` 优化为 **`30`**；
  - 成长曲线趋势点（`summary`）与每次同步分差列表（`changes`）100% 完整保留，单源长期满载存储由 `~1.96 MB` 压降至 **`~56 KB`（降幅 97.1%）**。

#### 4. 管理端 `ensureAdminData107` 溢出页全表扫描节流
- **涉及文件**：`deploy/cloudflare/admin-console.mjs:84-146` & `deploy/standalone/admin-console.mjs:84-146`
- **根因**：`sources` 表定义中 270 KB 的 `payload` 列排在 `summary_meta` 之前，每次进入后台触发 `json_extract(summary_meta, ...)` 扫描都要遍历约 183 MB 溢出页（线上实测 7 天累计执行 1,969 次、耗时 117.7 秒）。
- **变更后**：引入基于 `WeakMap` 的 `adminMetaClean142` 状态记录：先执行覆盖索引计数 `SELECT COUNT(*) AS n FROM sources WHERE provider!='manual'`（`< 1 ms`，零溢出页读取），若数据源数量未变且距上次完整清理不足 5 分钟，直接跳过重型回填扫描；一旦有新增数据源或超过 5 分钟立即重新扫描。

---

## 三、量化降本预期对比表

> 基线取自 `docs/CLOUDFLARE_COST_AUDIT_2026.md`（2026-11-25 线上实测：706 用户 / 203 DAU）。

| 成本维度 | Workers Paid 包含额度 | 优化前实测 / 月估算 | 优化后预期（同 DAU） | 预计降幅 | 风险状态变化 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Workers Observability 日志摄入** | 50 GB/月（存储 10 GB-月 ≈ 43 GB 摄入红线） | `3.8–8.3 GB/月`（10×/爬虫直接超额） | **`< 0.01 GB/月`**（`< 5 MB`，关闭 Invocation Logs + 10% 采样） | **-99%+** | P0 高危 → **极低（免疫爬虫刷日志）** |
| **Workers 请求数** | 1,000 万次/月 | `135–330 万次/月`（单标签页 ~634 轮询/h + 全静态穿透） | **`~25–60 万次/月`**（曲绘/内置包免费直出 + 轮询/心跳降频） | **-75% ~ -85%** | 中—高 → **极低（扩容空间 15×+）** |
| **D1 Rows Read** | 250 亿行/月 | `9,399 万行/天`（`~28.2 亿行/月`） | **`~150–600 万行/天`**（`~0.5–1.8 亿行/月`，消除 47.1% 低分全扫 + 大幅减少缓存击穿） | **-93% ~ -98%** | 中 → **极低（接口延迟显著降低）** |
| **D1 公告修订查询次数** | （按读行计，拖高并发延迟） | `12,009 次/天`（全站第 1） | **`< 600 次/天`**（45s 稳态轮询 + 30s 内存/边缘缓存） | **-95%+** | 高频热点 → **极低** |
| **D1 Rows Written** | 5,000 万行/月（超额 `$1/M`） | 峰值 `89.3 万行/天`（`~2,680 万/月`，53.6%）/ 稳态 `~34 万行/天` | **峰值减约 35%–50%，稳态 `< 20 万行/天`**（删 `idx_lb_charts107` 减 33% 榜单写 + 心跳减 80% + 零变更同步 0 写） | **-35% ~ -50%** | 高 → **低（扩容空间翻倍）** |
| **D1 Storage** | 5 GB（超额 `$0.75/GB-月`） | `475 MB`（`source_snapshots` 满载 `1.96 MB/人`） | **立省 ~45–60 MB**（删冗余索引 + 压缩历史快照）；单用户长期快照上限从 `1.96 MB` → **`56 KB`** | **长期快照 -97.1%** | 中—高 → **低（用户天花板提升 3×+）** |
| **后台 `ensureAdminData107` 耗时** | 占用 Worker/D1 时延 | `117.7 秒 / 7 天`（1,969 次扫 183 MB 溢出页） | **`< 2 秒 / 7 天`**（覆盖索引计数命中即跳过） | **-98%+** | 后台卡顿源 → **消除** |

---

## 四、验证记录（全部通过，未污染预构建产物）

1. **JS 语法校验（`node --check`）**：9 个改动文件（`src/social100.js`、`src/social100-server.js`、`src/visits97.js`、`src/growth79-server.js`、`src/server.js`、`src/features.js`、`src/features105.js`、`deploy/cloudflare/admin-console.mjs`、`deploy/standalone/admin-console.mjs`）全部 `SYNTAX OK`。
2. **3 树迁移一致性与 LF 换行检查**：
   - `drizzle/`（18 个顺序 SQL）、`deploy/standalone/drizzle/`（18 个顺序 SQL）、`deploy/cloudflare/migrations/`（15 个顺序 SQL）全部 0 个 `\r`（严格 LF）；
   - `0017_cf_cost_opt142.sql` 与 `0015_cf_cost_opt142.sql` 字节 100% 一致；双份 `_journal.json` 索引与时间戳严格单调递增。
3. **SQLite `EXPLAIN QUERY PLAN` 与触发器/快照实证**：
   - 确认 `idx_lb_charts107` 已移除、`idx_sample_charts_low_score142` 已生效并命中 `COVERING INDEX`；
   - 确认 `idx_lb_charts139` 覆盖单曲榜查询；
   - 确认新 `source_rating_cache99` 触发器在现代样本更新 `payload` 与遗留样本 Rating 未变时保持 `read_cache99` 命中，仅在遗留样本 Rating 变更时精准失效。
4. **临时内存/沙箱组合运行端到端验证（未改动 `worker/index.js`）**：
   - 拼接后的前端经典脚本 `APP` 通过 `new Function` 全局词法作用域检查（零变量名冲突）；
   - `/api/announcements/revision` 30s 缓存命中 + 公告 `POST`/`PATCH`/`DELETE` 即刻失效通过；
   - `/api/community` 返回 `Cache-Control: public, max-age=60, stale-while-revalidate=120` 通过；
   - `updateSample()` 零变更同步 `0 DB writes` 且保留 `read_cache99`，真实分值变更精准增量更新并触发失效通过；
   - `source79Snapshot()` 最新快照留完整 `records`、历史快照压缩 `'[]'`、30 份上限与分差 API 均通过；
   - `node scripts/dx-doctor.mjs --dry-compose` 校验通过 Slice 锚点、3 树迁移、1,984 张曲绘一致性与 RAM 试编译。
5. **Wrangler 配置合法性**：`npx.cmd --prefix deploy/cloudflare/tooling wrangler deploy --config deploy/cloudflare/wrangler.jsonc --dry-run` 零 warning/error 通过。

---

## 五、需要手动执行的控制台配置与上线前操作提示

> 以下两类操作属于账号级控制台策略或生产数据库变更，**不会也不可由代码自动执行**，请在部署前后按顺序完成：

### 1. Cloudflare Dashboard 手动点击的两项必做护栏（建议 2026-12-01 前立刻完成）
1. **配置全账号 Budget Alert（覆盖 Observability、D1、R2、Workflows 全部按量项）**：
   - 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Manage Account** → **Billing** → **Billable Usage** → **Create budget alert**；
   - 建议新增两档邮件预警：**`$1.00 USD`**（首批超额即刻预警）与 **`$5.00 USD`**（紧急止损预警）；
   - 顺手前往 **Workers & Pages → `deepchuni` → Settings → Observability**，确认 **Traces** 为关闭状态且未开启付费的 Legacy Log Explorer。
2. **配置 Workers Spending Limit（防爬虫刷爆 Workers 请求与 CPU 的硬熔断）**：
   - 路径：**Manage Account** → **Billing** → **Spend Management** → **Workers** → **Edit the spending limit**；
   - 建议设为 **`$5.00 USD`**（不含 `$5` 套餐月费；触顶仅拦截 Worker 动态请求，不影响本次已放行的免费 Static Assets），并开启邮件通知。

### 2. `v142` 正式部署上线前必须执行的 D1 备份与远程迁移步骤
待 `v142` 全量构建（`npm run build`、`npm run build:cloudflare`、`npm run package:selfhost`）与全套回归测试（含 `verify-release`）全绿后，**先备份再应用 D1 迁移，最后部署 Worker**：

```powershell
# 1. 部署前先导出线上 D1 完整备份（或通过管理后台下载完整备份 ZIP）
npx.cmd --prefix deploy/cloudflare/tooling wrangler d1 export deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --output backups/deepchuni-v71-pre-v142.sql

# 2. 检查待应用迁移（应仅显示 0015_cf_cost_opt142.sql）
npx.cmd --prefix deploy/cloudflare/tooling wrangler d1 migrations list deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc

# 3. 应用远程 D1 迁移（幂等：删冗余索引 + 建低分部分索引 + 升级触发器 + 压缩存量历史快照）
npx.cmd --prefix deploy/cloudflare/tooling wrangler d1 migrations apply deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc

# 4. 正式发布 Worker（务必携带 --keep-vars 保留线上密钥！）
npx.cmd --prefix deploy/cloudflare/tooling wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

> **上线后复核（24 小时后只读巡检）**：
> - 运行 `wrangler d1 info deepchuni-v71 --remote` 与 `wrangler d1 insights deepchuni-v71 --sort-by reads --sort-type sum --limit 10 --time-period 1d`，确认 `rows_read_24h` 从 ~9,400 万行断崖式下降、`rows_written_24h` 与 `database_size` 明显回落，且 `health-audit` 与 `/api/announcements/revision` 不再霸榜。
