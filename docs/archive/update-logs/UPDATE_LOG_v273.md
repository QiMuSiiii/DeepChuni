# v273 更新日志 · 仓库版本管理收尾：部署记录、验收目录、迁移单一来源

日期：2026-12-10，基线：v272（`219a2e0`）。v265 计划「批 3b 仓库版本管理」的最后三项。不改网站功能，无 D1 迁移，未操作生产数据库。

## 变更

### 1. 部署记录由工作流生成

- 之前：每次部署后手动改根目录 `DEPLOYMENT_STATUS.json`（2,400 多行）。多人 PR 都要改它，容易冲突，也常漏记（v271、v272 就没记）。
- 方案比较：
  - 工作流把记录提交回 `main`：要给生产工作流开 `contents: write`，还会和随后的 PR 合并抢先后，不采用。
  - 写进 `/api/build`：提交 SHA 和 Worker 版本 ID 在部署时才确定，写进构建产物会让同一源码的三端构建结果不一致，不采用。
  - **采用**：工作流运行记录 + artifact。每次部署各自一份，不需要合并，因此不会冲突。
- 现在（`.github/workflows/deploy-prod.yml`）：
  - 「Deploy Worker」步骤从 wrangler 输出读取 `Current Version ID`；读不到只给警告，不让部署失败。
  - 冒烟检查通过后，新步骤「Write deployment record」生成 `deployment-record.json`，字段有 `version`、`commit`、`workerVersionId`、`deployedAt`、`runId`、`runAttempt`、`runUrl`、`event`、三个修订号和 `rendererRolledOut`。记录写进运行的 Summary，并作为 artifact `deployment-record-<run id>-<attempt>` 上传，保留 90 天。
  - 冒烟失败、自动回滚的部署不生成记录。
- 历史：`DEPLOYMENT_STATUS.json` 移到 `docs/archive/DEPLOYMENT_STATUS_v272.json` 冻结，补记 v271（Worker `6e42744b-30c6-4e2f-bd25-2467739bde67`，PR #19，合并于 13:46:03Z）和 v272（Worker `8ddbcca4-7bfa-4879-be67-0ccdced2cf0b`，PR #20，合并于 14:55:28Z）。这两次的 run id 和精确部署时间当时没记，记为 `null`。
- 新文档 `docs/DEPLOYMENT_RECORDS.md` 说明查看方法。`dx:doctor` 不再读取部署状态文件。AGENTS.md、DEV_TOOLKIT 的引用已同步。

### 2. 测试不再改写 `docs/validation/`

- 原因：89 个测试和脚本把报告写进 `docs/validation/v<版本>/`，其中很多会覆盖已跟踪的历史文件，所以每次跑测试后都要 `git checkout -- docs/validation`。例如单元测试会改写 v84、v93、v96、v99、v103 的结果；`npm test` 与 `verify-release` 还会每次新建当前版本目录。
- 现在：这些写入全部改到 `.work/validation/`（已被 `.gitignore` 的 `.work/` 忽略）。12 个原来依赖目录已存在、自己不建目录的测试，在文件开头补了建目录。`dx-test --write-report` 也改写到这里。
- `docs/validation/` 的 683 个历史验收记录原地保留，不再被改写。因为不再停止跟踪任何文件，所以没有文件需要移到 `docs/archive/`，也不用改写 256 个文档里的链接。唯一读取它的测试 `legacy-constants119` 仍读冻结的 v119 审计文件。

### 3. 迁移只手写 `drizzle/` 一套

- 核查结果：生产 D1 用的是 `deploy/cloudflare/migrations/`。模板 `wrangler.jsonc` 没有设 `migrations_dir`，wrangler 默认读配置文件旁的 `migrations/`；`d1_migrations` 表按文件名记录已执行的迁移。部署工作流不执行迁移，迁移由所有者手动 `wrangler d1 migrations apply`。`drizzle/` 供本地、测试和自托管 SQLite 使用（`scripts/local-db.mjs`，按 `_journal.json` 的 tag 记录）。
- 两套不能直接合并：D1 的 17 个文件对应 drizzle 0004–0019（编号差 2），但 `0001_admin_audit` 没有对应的 drizzle 文件，`0010_v107_admin` 的 D1 版去掉了重复的 `ADD COLUMN`，另有 4 个只差注释与格式。已执行的文件不能改名或改内容。
- 现在：
  - 保留 `drizzle/` 作为唯一手写来源。
  - D1 已执行的 17 个文件原样移到 `drizzle/d1-applied/` 冻结。
  - 新脚本 `scripts/d1-migrations.mjs` 在 `npm run build:cloudflare` 时生成 `deploy/cloudflare/migrations/`：复制已执行文件，再把基线 `0019_v199_social_group` 之后的 drizzle 迁移顺延 D1 编号（0020 → 0018），并去掉 `--> statement-breakpoint`。该目录改为已忽略。生成结果与原目录逐字节一致，wrangler 看到的文件名不变。
  - `package:selfhost` 复制 `drizzle/` 时跳过 `d1-applied/`。`dx:doctor` 与 `verify-release` 改为同时校验 `drizzle/d1-applied/` 与生成目录。读取 D1 迁移的 16 个测试改读 `drizzle/d1-applied/`。CONTRIBUTING 与 DEV_TOOLKIT 的迁移规范已改写。

## 验证

- 生成器：以临时副本加一条假的 `0020_test_x`，生成 `0018_test_x.sql`，分隔行已去掉、带来源注释；17 个已执行文件与 `drizzle/d1-applied/` 逐字节一致。
- 工作流记录脚本：本地用模拟的 GitHub 环境变量运行，生成的 JSON 与 Summary 表格正确；`Current Version ID` 解析对样例输出正确。工作流 YAML 解析通过。真实部署中的表现要等合并后第一次自动部署才能确认。
- 三端构建（`build`、`build:cloudflare`、`package:selfhost`）通过；生成的 `deploy/cloudflare/migrations/` 17 个文件与 v272 跟踪的原文件逐字节一致；`deploy/standalone/drizzle/` 不含 `d1-applied/`。
- `npm run dx:doctor`：OK（三端 SHA-256 一致，drizzle=20、d1=17，内存试编译与 `worker/index.js` 一致）。`node scripts/verify-release.mjs`：PASS，报告写到 `.work/validation/v273/`。
- `node scripts/dx-test.mjs --unit`：75/103，28 项失败，与已知基线数量相同。`jackets90` 单独重跑通过（高负载超时）；`accounts`、`audit127` 单独重跑仍失败，它们只依赖未改动的 `src/` 构建与 drizzle 主目录，属已有失败。改读 `drizzle/d1-applied/` 的测试（admin73/74/87/95、visits97、wishes76、v105_features、v194、v264）全部通过。
- 跑完测试后 `git status docs/validation` 为空。

## 部署

只提交到本地分支，未推送、未部署。合并后由 GitHub Actions 自动部署；部署后 Summary 中应出现第一份工作流生成的部署记录。

## 已知限制

- artifact 只保留 90 天，更早的记录在 Cloudflare 控制台 Deployments 中查看。
- 生产 D1 下次执行迁移前，需要先运行 `npm run build:cloudflare` 生成迁移目录。
- 新建一个空的 D1 仍不能只靠迁移目录完成建库（和以前一样，基础表在 drizzle 0000–0003）。
