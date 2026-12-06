# DeepChuni v99 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，沿用deepchuni Worker、deepchuni-v71 D1及现有Secrets。已正式发布，版本a0365581-2a02-4ccd-a76e-f0aec5b03041，88/88组回归及线上验收通过。前端2767ee4306cf863a，界面6e5b559828a32c45。

发布前保存原站/api/build、数据汇总及私有Time Travel恢复点。先验证迁移0006_read_cache99.sql，再应用到原D1；此迁移仅增加派生缓存表、样本source_id索引与失效触发器。不得重导入快照或删除原数据。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file deploy/cloudflare/migrations/0006_read_cache99.sql
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

正式验收须包含构建版本、原数据数量、触发器、群体统计暖缓存、后台样本计数与用户排序，以及手机完整等级图预览/下载。线上只读验收，不为测试修改真实成绩、主动同步或撤回真实样本。

回滚Worker至v98 8fff974b-863e-4e72-a5f5-f9a6018664b5，保留原D1及Secrets。新增缓存结构与旧程序兼容，可保留；原用户日常新增数据不能用旧整库备份覆盖。新安装或独立Node部署会自动执行随包Drizzle迁移0008_read_cache99。

已验收：公开统计暖缓存实测1读行；110账号/109源/15样本/23283谱面/5心愿保持，等级图片演示预览下载与后台只读验证通过。恢复点私有留存，生产日志中的恢复凭据已脱敏。
