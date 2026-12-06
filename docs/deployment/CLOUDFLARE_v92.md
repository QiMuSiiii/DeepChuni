# DeepChuni | 深度查分 v92 部署与回滚

正式站 https://deepchuni.xyz，后台 /admin。发布版本 `bb647f61-ded6-43c9-b277-098b5afca435`，前端 `04c2858be195e0ba`，界面 `a8d53a7d8a714f6b`，运行程序SHA-256 `6b6dbe7ba3b8f20fc2d63f2dd4c36a85252eae08f8aa012190b827d87376575f`。

## 更新现有站点

核对/api/build和原D1绑定，私有保存Time Travel恢复点。保留原Secrets、授权配置、域名和用户数据。本版无数据库迁移，不导入旧快照。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Node >=22.13；浏览器检查需Playwright与Chrome，可用PLAYWRIGHT_MODULE指定。76组回归。完整包在项目根运行；Cloudflare专用包从包根使用wrangler.jsonc，无需重新构建。

程序与public/_jackets曲绘同时发布，保留ASSETS绑定。普通构建不需要Python、下载素材或重新生成v91搜索映射。

## 验收

未登录刷新：标题和品牌应为DeepChuni | 深度查分，默认虹底。检查八项依次虹底、白金底、金底、银底、无底板虹极、无底板刚上虹玩家、15.8玩家、企鹅神。三种无底板演示默认曲库显示17.10/16.00/15.80，描述简短，切换不写入真实账号。确认账户面板列表一致，登录真实账号仍使用其原资料。后台应显示v92，原建议/计算器/曲绘和动效可用。

本次前后账号/源/样本/样本谱面为78/75/13/20997。私有恢复点不入发行包。

## 回滚

回滚Worker到v91：`fe9888a1-ece6-4c5f-9876-a5c57668c808`。保留D1、Secrets和域名，不整库恢复撤销发布后的玩家操作。

新站基础表/管理员/Secrets继续参考CLOUDFLARE_v87.md；Node见STANDALONE_v92.md，曲绘维护见JACKETS_v90.md，容错与搜索映射维护见v91文档。不要重新注册OAuth应用或更换Client ID；外部平台应用展示名需在该平台单独管理。
