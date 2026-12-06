# DeepChuni v96 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台/admin。发布 `2776bd0e-aeeb-49ab-9e92-afcc86ea8dca`；前端 `4d9b7486fc92107a`，界面 `5d7c2e8fcc08dd0c`。主程序SHA-256 `598aaa455755b320b8aeb1f3befd16e8f609d7ab4210c0b274117c38fd9375b5`。

## 升级

先核对/api/build，私有保存D1 Time Travel恢复点。保留原DB、ASSETS、Secrets、域名、授权应用和回调。v96复用已有feedbacks/feedback_comments/feedback_likes字段与级联关系，没有新迁移，不重导入快照。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包从项目根运行；Cloudflare包已构建，从包根使用wrangler.jsonc部署。Node >=22.13，浏览器验证需Chrome/Playwright，可通过PLAYWRIGHT_MODULE指定，共82组回归。主程序、管理模块和public资源一并更新。

## 关键行为

- /api/build应为v96；页脚显示QQ交流群：1129249044。
- 匿名角色默认全目录随机，明确选择时提交anon_avatar_id，服务端校验目录并生成角色名；不接收自定义名字或任意图片URL作为匿名身份。
- 匿名评论POST /api/feedbacks/:id/comments/anonymous，强制虚拟角色；实名评论继续使用原/comments入口。旧版本缺少新入口时请求失败，避免匿名选择降级为实名。
- GET /api/feedbacks?mine=1必须登录，仅返回本人公开/私有心愿；DELETE /api/feedbacks/:id只允许作者，原评论删除同样校验归属。心愿删除级联移除其评论和点赞。
- 角色选择是按账号隔离的浏览器偏好，不改资料卡头像。每条心愿/评论保存发布时角色；旧访客留言没有账号归属，不能按显示名认领。

正式站已验证6组匿名UI、群号、完整目录、匿名边界及只读后台；发帖和删除在隔离账号测试。正式验证没有真实用户写入或删除。最终发布后的账号/源/样本/谱面为82/81/13/20997，心愿/评论/点赞为4/0/3。

## 回滚

Worker回滚至v95 `82a96145-6fda-422d-a99a-ded45b059302`，保留D1、Secrets和域名，不整库恢复撤销玩家日常操作。数据库结构无需回退。回滚后刷新页面加载v95前端；新增匿名评论入口会返回不支持，不自动转为实名。已存的匿名角色快照仍保留。

新站基础部署参考CLOUDFLARE_v87.md、LXNS_v79.md、FISH_v77.md；Node独立运行见STANDALONE_v96.md。
