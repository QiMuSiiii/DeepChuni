# DeepChuni v97 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台/admin。版本`0d4e9d6d-3c29-4d57-95e2-db2f7d3ca1f5`；前端`b35765d2487e1925`，界面`5a2fff37f86839fc`，主程序SHA-256 `fac10ba4b5b239c6921a48c77c30334109012718c30a5365c01b80aae086b178`。

## 升级既有站点

1. 核对/api/build与数据库结构，私有保存Time Travel恢复点。保留DB、ASSETS、Secrets、域名与授权配置。
2. 首次升级v97时，确认users没有last_visit_at，再执行迁移；已有该列不得重复ALTER。

```powershell
npx wrangler d1 execute deepchuni-v71 --remote --config deploy/cloudflare/wrangler.jsonc --file deploy/cloudflare/migrations/0005_visit97.sql
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

迁移只添加可空字段与索引，不回填访问历史。旧程序兼容新增列，先迁移再发布。Cloudflare专用包从包根使用wrangler.jsonc与migrations/0005_visit97.sql；不要重跑旧ALTER迁移或重导入快照。Node>=22.13，浏览器检查需Chrome/Playwright，可指定PLAYWRIGHT_MODULE。84组验证通过，包含旧异步渲染测试的单组复查记录。

## 验收

/api/build为v97。已登录用户打开网站读取/api/session即记录访问；POST /api/account/visit从会话判断本人，不接收指定用户。前台每分钟更新、隐藏停止，访问不会增加登录次数。后台用户默认按最近访问排序，详情显示最近访问与最近绑定数据源时间；旧访问未记录显示尚未记录。绑定时间独立于同步时间，历史未知保持未知。

正式站已完成只读后台/访客拒绝检查，实际登录/访问/计时在隔离账号验证，没有伪造真实用户活跃。发布后账号/源/样本/谱面为83/82/13/20997。访问元数据随真实用户行为更新。

## 回滚

回滚Worker至v96 `2776bd0e-aeeb-49ab-9e92-afcc86ea8dca`。保留last_visit_at、索引、D1和Secrets，不整库恢复，也不删除新列。旧程序忽略新增列；刷新页面后加载旧版界面。新站其他基础配置参考CLOUDFLARE_v87.md、LXNS_v79.md、FISH_v77.md。
