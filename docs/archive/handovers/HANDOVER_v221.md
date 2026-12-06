# v221 交接记录

- **线上版本**：`v221`（2026-12-05）
- **生产 Worker**：`6b5eff15-3062-4a93-add8-7d80e398c520`
- **回滚**：`v220` `9c7ded48-5462-4506-ac48-a4ba4bcadfa2`
- **三端 SHA-256**：`0874d6eb19b5118a2407eed03b56e8595751ee8370b5e0da25c3469a65d79faa`
- **D1 迁移**：无

## 变更文件

- `src/qqbot132.js`：新增 `同步` / `同步成绩` / `刷新` / `sync` 指令、`qqSyncHandle()`、`qqSyncMetrics()`、群聊免 `@` 规则、帮助文案；`qq132Command` 增加 `ctx` 参数；补齐 `qq195AllowBareGroup` 的 `切源 / 选源 / 换源 / 合并源 / 合源 / 多源 / 数据源`。
- `src/qqbot149.js`：帮助图缓存前缀升级到 `qqbot-help/v221a/`。
- `src/qqbot-render150.js`：帮助图 `切源 / 同步` 行。
- `deploy/cloudflare/workflow-entry.mjs`：每日 `0 20 * * *`（04:00 UTC+8）清理 24 小时动态图；移除小时级清理。
- `deploy/cloudflare/wrangler.jsonc`：新增 `0 20 * * *` Cron。

## 未改动

- `src/fitted-constants188.json`：仍为 v208 2,651 条。
- 拟合定数每日重算代码与运行时表：未接入本版。
- 无 D1 迁移。

## 测试

- `tests/v221-qq-sync.mjs`：PASS
- `tests/qqbot132.mjs`：PASS
- `tests/v204-visual-theme-export-fixes.mjs`：PASS
- `node scripts/dx-doctor.mjs --dry-compose`：PASS
- `node scripts/verify-release.mjs`：PASS
- 线上：`/api/build` v221；合作方 `同步` 返回未绑定提示；帮助图 200 JPEG。

## 已知限制

- `同步 全部` 顺序执行，耗时随数据源数量增加。
- 合作方网关的长耗时同步可能受 HTTP 超时影响；官方机器人为推荐路径。
- 拟合定数三套口径与每日重算仍待审计，未在本版启用。

## 审计包

- `audit/fitted-constants-v221/`（80 文件完整版）
- `audit/fitted-constants-v221-10/`（10 文件 Gemini 版）
