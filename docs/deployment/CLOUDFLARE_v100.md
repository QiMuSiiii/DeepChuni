# DeepChuni v100 · Cloudflare部署与恢复

正式站 https://deepchuni.xyz，Worker `deepchuni`，D1 `deepchuni-v71`，私有R2桶 `deepchuni-social-images`，绑定名 `SOCIAL_IMAGES`。保持原Secrets和自定义域。

已发布版本 `7cf6ecb7-48f3-4491-8597-9ca5bd9aec86`。构建：app `a13934ca4c7470fc`，interface `f6e54eb853ea51ac`。90/90回归及正式R2读写、权限、清理验收通过。部署前已私有保存Time Travel恢复点和数据校验摘要。

## 更新现有v99

1. 保留原库、密钥、恢复点；确认目标R2桶已经建立，公开访问禁用。不要开启r2.dev或公有域名。
2. 运行构建、独立包同步和测试，确认环境中已有所需授权。不要重新导入用户快照。
3. 对原D1 **仅执行一次** `migrations/0007_social100.sql`。它新增兼容字段、通知/评论点赞/图片元数据表、索引、计数触发器。重复执行ALTER TABLE会报重复列，不能在已应用时重跑。
4. 按配置绑定 `SOCIAL_IMAGES`，保留原DB、Secrets和vars发布。既有部署授权能绑定已存在的R2，不需要扩大账户授权或创建S3密钥。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file deploy/cloudflare/migrations/0007_social100.sql
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Cloudflare专用压缩包内运行时，配置文件位于包根目录，相应命令使用 `--config wrangler.jsonc`。全新安装按包中迁移顺序执行；原v99已有前6份Cloudflare迁移，不应重新执行。

可选环境变量 `SOCIAL_IMAGE_STORAGE_LIMIT_BYTES` 调整本站容量保护上限，默认5368709120（5GiB）。它不是Cloudflare套餐额度。每张保留压缩图和缩略图，9张/条，原始单张≤10MiB，服务端图≤2MiB、缩略图≤128KiB。

## 验收

核对 `/api/build`、原账号/源/样本/心愿数量，登录和游客权限，私密讨论仅本人/管理员访问。R2测试只创建未关联临时图片，验证本人/管理员读取、游客404、缩略图和删除，结束后确认计数恢复。禁止向真实账号推送虚假测试公告或评论。

正式验收保留115账号、114源、16样本、25649样本谱面、5心愿。部署期间不改密码/成绩，不开启样本共享或主动同步。

## 备份、回滚

后台SQL ZIP含图片元信息与恢复说明，R2对象不在ZIP内。另行保留/备份私有桶 `social100/` 前缀：每个图片UUID对应 `social100/{id}/full` 和 `/thumb`。恢复时保留原DATA_KEY、SQL、对象键并重新绑定SOCIAL_IMAGES。不能将私密图片当作公开静态资源发布。

R2删除不可由D1 Time Travel还原；需依靠独立对象备份。若只回滚程序，可恢复v99 `a0365581-2a02-4ccd-a76e-f0aec5b03041`，新增结构可保留，原有账号和成绩兼容。v99不展示新通知/图片且其写入不维护新计数，回滚期间应暂停社区写入，恢复v100前重核计数。不要用旧全库快照覆盖回滚期间正常新增的数据。恢复凭据仅私有保存，发行包不带真实库和密钥。
