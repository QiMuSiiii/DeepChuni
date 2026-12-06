# v78 水鱼原生授权修复部署

正式站：https://deepchuni.xyz 。Cloudflare 版本：`34590905-ac2b-4bbb-b209-25084ff5ef95`。

在 v77 的既有配置上发布程序即可。保留 D1、DATA_KEY、FISH_CLIENT_ID、FISH_CLIENT_SECRET、管理员绑定及其他 Secrets；无数据库迁移，不导入旧快照。

构建：`node scripts/build-cloudflare.mjs`。发布：使用现有 wrangler.jsonc 和 --keep-vars。独立 Node 包已同步同一运行程序。

主页和独立授权页须保留 Referrer-Policy:same-origin，CSP form-action 精确允许本站与 https://auth.diving-fish.com。不要通过接受 Origin:null 绕过校验。回调和 JSON 的 no-referrer 保持。

57组回归、五尺寸原生表单、正式域新账号四入口均通过。正式站验证仅进入水鱼登录页并取消，没有代替真实用户同意授权或读取成绩。测试账号已清理，71账号/66源/12样本前后不变。

完整说明见 UPDATE_LOG_v78.md、docs/validation/v78 与 DEPLOYMENT_STATUS.json。回滚仅回滚程序，保留现有数据库和 Secrets。
