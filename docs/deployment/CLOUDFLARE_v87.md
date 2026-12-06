# DeepChuni v87 部署与回滚

## 已发布结果

- 正式域 https://deepchuni.xyz，管理入口 /admin。
- Worker 版本 `a87d1e95-7a52-4d16-9f57-39c691361bac`，前端 `819ab0e67bc19235`，界面 `0fb9fe8f54d9defc`。
- 当前程序 SHA-256：`00c70f0c5d214d7149229b8a3fef6360f881c6aaf8f086990de79301ac105698`。
- 原有 D1、Secrets、域名和账号密码保留，未导入快照；迁移前后账号/源/样本/样本谱面为 78/75/13/20997。

## 构建与验证

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
```

测试需要 Node >=22.13、Playwright 和 Chrome。可用 PLAYWRIGHT_MODULE 指向本地安装。新回归 tests/admin87.mjs、tests/interface87-browser.mjs、tests/admin87-browser.mjs 使用隔离库和明确标注的测试玩家，不写入真实用户库。

## 从现有 v86 升级

1. 核对正式站 /api/build，确认没有其他人发布了更新。备份/恢复点只保存在私有位置，勿放入静态资源或源码发行包。
2. 使用 Cloudflare 官方 D1 Time Travel 保存恢复书签，只读记录用户和样本总数。参见 [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。
3. 检查迁移登记。已有 0001–0003 时，只新增执行 `0004_admin87.sql`：

```powershell
npx wrangler d1 migrations apply deepchuni-v71 --config deploy/cloudflare/wrangler.jsonc --remote
```

本次已在正式库执行成功，**同一个库不要手动重复运行 SQL 或重新导入快照**。迁移登记由官方工具管理，参见 [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)。新字段 sources.bound_at 可空，旧行不回填。触发器仅记录新建非 manual 数据源的时间；应用明确重新绑定时刷新，普通同步不刷新。

4. 发布并保留现有变量、数据库和 Secrets：

```powershell
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

5. 核对 /api/build、带修订的实际脚本、手机排版、PNG 预览下载、后台三种排序及资料卡；只读比较数据总数。

## 回滚

程序回滚至 v86：`888410d0-1459-461c-a472-91aa8e919517`。保留 D1、Secrets 和域名，新增可空字段/插入触发器与 v86 兼容。不要为程序回滚删除字段、重置迁移登记或恢复整库；整库恢复会撤销恢复点之后玩家的正常操作。v86 完整包仍保留在 releases。

## 新站部署与交付包

新 Cloudflare 账号需自行设置账号ID、D1、域名、管理员唯一ID及 Secrets，不能直接沿用正式站身份。Cloudflare migrations 是生产库续作脚本，不能单独用于空库建站：全新空库先依序执行完整包 drizzle/0000_accounts.sql、0001_identities.sql、0002_profile_preferences.sql、0003_feedback.sql（只含表结构），再应用 Cloudflare migrations/0001–0004。不要把 drizzle/0004–0006 与相同内容的 Cloudflare 迁移重复执行。已有正式库不得使用该初始化步骤。空库也可使用自动初始化的 Node 入口，见 STANDALONE_v87.md。

Cloudflare 专用包可从包根目录使用 wrangler.jsonc 执行相应命令；完整包从项目根目录使用 deploy/cloudflare/wrangler.jsonc。

69 组回归与正式站验收在 docs/validation/v87。发行包不带账号库、密钥、令牌和私有恢复点；不要在日志里打印 Secrets 或导出真实用户 payload 作为公开证据。
