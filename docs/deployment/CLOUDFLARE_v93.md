# DeepChuni v93 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台 /admin。本次发布 `a17e06c2-09a5-4063-854b-3946124d39a6`；前端 `7e60b15696a78566`，界面 `23c4fb3e5d3e340a`，运行程序SHA-256 `8ae5a6d76bb230dca0d8d582354a70c8f9cf613d0b618131d7a28548d8ec1c21`。

## 更新现有站点

先核对/api/build，私有保存D1 Time Travel恢复点；保留deepchuni-v71、原Secrets、Client ID、域名和回调。v93没有新增迁移，不重导入快照、不重新注册授权应用。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包在根目录运行以上步骤。Cloudflare专用包已构建，在包根使用wrangler.jsonc部署。保持ASSETS绑定与public目录，包含1,738张轻量曲绘。Node >=22.13；浏览器回归需Chrome/Playwright，可指定PLAYWRIGHT_MODULE。共78组回归。

## 授权更新

官方公开端点以2026-11-14核对结果固定在服务端；若上游将来迁移地址，先重新核对官方元数据再更新，不接受用户提供的兑换地址。只读权限仍为openid profile read_player。

Workers的ctx.waitUntil用于已验证旧账号后台同步。公钥使用Workers Cache API与内存，最长一小时，只缓存官方公开RSA公钥；缓存无令牌，签名与声明仍严格校验。新lxns-auth排队键使用既有upstream_limiter表，无新增结构。原Node环境无Cache API时退回内存公钥缓存。

GET /api/sources/<id>/sync-status只返回当前账号自有源的同步状态和时间，不返回成绩、密钥或其他账号信息。未登录401，其他账号404。新绑定/首次注册仍等待完整有效档案；旧账号后台失败保留原数据。令牌POST只尝试一次，不能重放消耗过的code或refresh token。

## 验收与范围

确认/api/build为v93、前端修订匹配。访客仍默认虹底；登录入口为落雪一键登录，连接失败留在卡片可重试。登录后账号QQ提示、双源绑定文案和绑定顺序应为新版。推Rating/补OP默认收起筛选，打开首屏能看到谱面；排序、分页与详情保持。验证实际所属账号后再允许后台同步。

本次正式站只验证匿名入口、UI、只读后台和授权启动，没有代替用户完成新一轮真人授权同意。完整登录/首次注册与故障通过隔离签名夹具验证。前后账号/源/样本/谱面：78/75/13/20997。

## 回滚

回滚Worker到v92 `bb647f61-ded6-43c9-b277-098b5afca435`。保留D1、Secrets和域名；不整库恢复撤销发布后玩家操作。无需回退结构，公开公钥缓存键不影响旧版。

新站基础配置沿用CLOUDFLARE_v87.md、LXNS_v79.md、FISH_v77.md；不要把本站现有账号库或密钥放进公开静态目录。Node部署见STANDALONE_v93.md。
