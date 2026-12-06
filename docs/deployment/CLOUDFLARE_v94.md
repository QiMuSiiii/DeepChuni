# DeepChuni v94 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台 /admin。发布 `11b4672d-f340-4df3-882b-b512338976d8`；前端 `426fc55c775b27ce`，界面 `81ea544d875375d8`，运行程序SHA-256 `c1ecd59f46248fd6cfccae6ef58d422040a4260589ae5e23a83520002c2de354`。

## 已有站点升级

先核对/api/build，私有保存D1 Time Travel恢复点，保留原D1、Secrets、授权应用、域名与回调。v94无新增迁移，不重导入快照。整个程序和public目录一同更新，ASSETS绑定保持。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包在项目根运行；Cloudflare专用包已构建，从包根使用wrangler.jsonc部署。Node >=22.13，浏览器检查需Chrome/Playwright，可指定PLAYWRIGHT_MODULE。共78组回归。

Whalpen通过既有/theme/avatar-blue-whale-reference提供，附件与既有资源哈希相同；无需新增素材下载或数据库改动。继续保留public/_jackets的1,738张轻量曲绘。v93的登录后台同步、公钥缓存、队列和安全要求保持，详见CLOUDFLARE_v93.md。

## 验收

/api/build应为v94。账号中心、登录、普通注册与首次落雪注册显示Whalpen圆角图标。页脚仅保留站名及操作入口，指定文字已删；使用说明仍可打开，开发/API文档链接已移除。确认各宽度显示、图标加载和原登录正常。

本次正式站验收为匿名UI、图片哈希与只读后台，未进行生产玩家写入或新授权码兑换。前后账号/源/样本/谱面为78/75/13/20997。

## 回滚

回滚Worker到v93 `a17e06c2-09a5-4063-854b-3946124d39a6`。保留D1、Secrets及域名，不整库恢复撤销发布后玩家操作。没有需要回退的数据库结构。

新站基础部署继续参考CLOUDFLARE_v87.md、LXNS_v79.md与FISH_v77.md；Node独立运行见STANDALONE_v94.md。
