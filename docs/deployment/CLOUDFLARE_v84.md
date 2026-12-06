# DeepChuni v84 部署与回滚

## 当前站点升级

沿用 deepchuni Worker、deepchuni-v71 D1 和现有 Secrets。**v84 没有数据库结构迁移，不导入任何旧快照，不覆盖账号库。** 发布前在 Cloudflare Time Travel 保存恢复点，路径只在私有工作目录记录，发行包不含真实用户数据库及密钥。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

安装依赖后运行测试；浏览器测试使用 Playwright 与本机 Chrome。必要时将 PLAYWRIGHT_MODULE 指向本机 Playwright 的安装目录。

## 从完整包独立部署

基础 Node/HTTPS 部署见 deploy/standalone/README.md。Cloudflare 包从自己的账号创建 D1，替换 wrangler.jsonc 中的账号、数据库、域名、管理员唯一 ID；全新库按 migrations 顺序初始化。已有生产库只核对迁移记录，不能重新灌入历史数据。

设置自己的 DATA_KEY、ADMIN_TOKEN、LXNS_CLIENT_SECRET、LXNS_DEVELOPER_TOKEN、FISH_CLIENT_SECRET 等服务端 Secrets；LXNS_CLIENT_ID、FISH_CLIENT_ID、PUBLIC_ORIGIN 为公开配置。密钥不能写入公开文件。落雪只申请 openid profile read_player，回调必须与登记一致，例如 https://deepchuni.xyz/oauth/lxns/callback。水鱼配置沿用 docs/deployment/LXNS_v79.md、对应 v77 文档。

## 首次落雪登录的变化

已绑定身份登录原本站账号。尚未关联的身份授权成功后，只将短期授权信息加密暂存在 external_auth_states；浏览器显示注册表单。填写用户名、密码、显示名后读取成绩，同一个事务完成账号、身份、成绩源、登录会话及授权票据消耗。任一步写入失败全部回滚；用户名冲突可重填。不会再自动建立随机用户名/无密码的新账号。

原来已经存在的无密码 OAuth 账号仍可落雪登录，并保留设置本站密码入口。已有本站账号应先登录再绑定，不通过填写同名用户名合并身份。未完成注册可刷新恢复，过期后重新授权；点击“已有账号，前往登录”会取消当前注册授权。

## 发布后验证

检查 /api/build、带修订号的 app.js、五尺寸快捷栏和注册入口；核对账号与数据源总数。新的注册流程使用隔离落雪签名/成绩夹具完成真实浏览器验证，正式站不冒充或新建真实落雪身份。本人的历史真实授权证据保留在 v79 文档，本次不将夹具当作真人授权结果。

## 回滚

首选只回滚 Worker 至 v83：1ccc2aa6-8ceb-4071-9970-4dda3ff47cc9，保留 D1 和 Secrets。也可使用保留的 v83 完整包构建并发布。v84 注册成功的账号有正常密码，回滚后仍能正常登录。未完成的注册应重新发起；不要恢复整库去回滚网页版本，否则会丢失恢复点之后的用户写入。

## 性能复测

tests/performance84-browser.mjs 支持默认 current 或参数 baseline。比较旧版时，先将旧包中的 worker/index.js 解压为单独的 .mjs 文件，将 PROFILE_BASELINE 设置为其绝对路径，再运行 baseline。默认三轮、390×844、4 倍 CPU 减速；同一台机器和同一流程比较中位数，详见 docs/validation/v84/performance-summary.json。浏览器模拟不代表真机 GPU 或移动网络性能。
