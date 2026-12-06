# v76 发布与独立部署

正式站：https://deepchuni.xyz 。后台：https://deepchuni.xyz/admin 。

## 发布流程

1. 基线：用户提供的 `CHUNI_RECORD_v75_complete.zip`，330 个源码、测试及脚本文件与工作区逐一核对一致。原包保存在 `backups/v75`。
2. 导出远端 D1 至私有 `.work/cloudflare-private/v76-pre-update.sql`，本地恢复，`integrity_check=ok`。备份 SHA-256 及无私密信息的统计见 `docs/validation/v76/database-before.json`。
3. 用该备份先执行 `drizzle/0004_wish_interactions.sql`：旧表数量保持，新增两张互动表及索引。
4. 向现有 D1 执行 `deploy/cloudflare/migrations/0002_wish_interactions.sql`，不重建、不导入旧快照、不更新原用户记录。
5. `node scripts/build-cloudflare.mjs` 构建根运行时与 Cloudflare 静态资源；`node scripts/package-selfhost.mjs` 同步独立部署程序。
6. `wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars` 发布到现有 `deepchuni` Worker。保持现有 D1、DATA_KEY、ADMIN_TOKEN、管理员唯一 ID 与其他 Secrets。
7. 核对线上 `/api/build` 与实际脚本 SHA-256；用临时账号在正式域手机视口验证密码登录、刷新保持、点赞与评论，并移除临时心愿和账号。

最终发布版本、脚本修订及验收结果见根目录 `DEPLOYMENT_STATUS.json` 与 `docs/validation/v76/production-results.json`。

## 验证前的数据统计

迁移前备份含 69 个账号、65 个数据源、12 份群体样本、19,821 条样本谱面、2 条反馈、9 条后台审计。

线上仍可接收真实用户正常操作，因此最终计数可能自然增加；不得为了使数量相等删除用户新数据。验证仅清理通过随机专用账号创建的测试内容，管理员操作会正常追加审计。

## 新部署 / 自托管

- 使用完整包中的 `src`、`scripts`、`worker`、`deploy/cloudflare` 与 `drizzle`。安装 Node.js，按现有项目文档准备数据库与必要 Secrets。
- 空库先运行原有 `drizzle/0000` 至 `0003`，再执行 `0004_wish_interactions.sql`。Cloudflare 管理审计使用 `deploy/cloudflare/migrations/0001_admin_audit.sql`。
- 已运行 v75 的库只需要新增互动表。不要将任何历史完整备份再次导入当前库。
- Node 自托管的 `deploy/standalone/db.mjs` 会依据 migration journal 自动执行缺少的迁移。
- 新数据库应重新绑定管理员真实账号，不可直接复用正式站管理员的唯一 ID。
- 程序包不包含真实用户数据库、密钥或令牌；生产备份应另行私下保存。

## 回滚

如需撤回应用版本，可回滚到上一个 Worker 发布记录；两张新增表不影响 v75 运行，不要为了应用回滚删除新互动数据。

数据库恢复只在确认损坏等必要场景下进行，先备份当前库，并评估备份时点之后的用户新数据。不能直接用迁移前快照覆盖一个仍在接收写入的现有库。

本次只更新 deepchuni，WorkBuddy 与 ChatGPT 旧站沿用原状态。

## 最终验收

已发布：Worker f1eb0bed-ed22-4486-9b9d-192a0ad4e2d3；appRevision b4ed8728b068c671。正式域手机登录与许愿箱互动通过，临时账号与心愿已清理，账号/成绩源/样本/原留言计数一致。
