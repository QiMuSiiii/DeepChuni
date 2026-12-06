# v77 水鱼账号授权部署

正式站： https://deepchuni.xyz 。回调： https://deepchuni.xyz/oauth/fish/callback 。

## 应用设置

在水鱼开发者控制台使用已审核的 DeepChuni 应用，部署形态为由运营者自行运行的服务端网站，支持授权码流程与 PKCE。

本站请求 `openid profile chunithm.records.read`；这些权限与用户提供的审核截图相符。`prober.records.read` 是舞萌成绩权限，不能代替中二权限。

- Cloudflare Worker 普通配置：`FISH_CLIENT_ID`。
- Cloudflare Secret：`FISH_CLIENT_SECRET`。
- 沿用既有 `DATA_KEY`、`ADMIN_TOKEN`、D1、管理员唯一 ID 与其他服务配置，不重新生成。
- 本次没有新增数据库表，使用既有 oauth_states 与 sources；不要重新导入旧备份。

应用 ID 可公开，应用密钥和玩家 access/refresh token 不可放入前端或发行包。不要把生产应用密钥随自托管包分发。

## 构建与发布

`node scripts/build-cloudflare.mjs`，然后通过 `deploy/cloudflare/wrangler.jsonc` 发布，保留既有 Vars 与 Secrets。

独立 Node 部署使用环境变量 `FISH_CLIENT_ID`、`FISH_CLIENT_SECRET`；PUBLIC_ORIGIN 必须设置为自己的正式域名，并在自己的水鱼应用登记精确的 `/oauth/fish/callback`。构建后用 `node scripts/package-selfhost.mjs` 同步程序。

## 验证顺序

1. 发布前备份 D1，私有恢复执行完整性检查；记录仅统计值，不发布用户数据。
2. 检查 /api/build、前端脚本哈希、/api/session 的 fishOAuthReady。
3. 使用临时本站账号核对授权入口、PKCE、中二权限与回调，不把虚构授权码当作成功。
4. 账号本人登录本站，在账号面板选择“绑定水鱼成绩”，于水鱼网站完成授权。
5. 检查返回本人档案、真实成绩同步、刷新保持；随后验证手动同步。账号本人授权之前，不记录“真实授权成功”。

## 回滚与恢复

回滚应用版本不会改写现有数据库。已经转换为 fish-oauth 的数据源在旧 v76 上无法同步，但缓存成绩仍在；应恢复 v77 或让用户重新用个人 Import-Token 绑定，而不是删除数据源或导入旧数据库。

新格式的令牌加密仍依赖原 DATA_KEY，必须保留。遇到授权撤销、更新应用或刷新中断时，让用户重新授权；不要反复使用可能已经轮换的旧 refresh token。

正式发布记录与验收状态见根 DEPLOYMENT_STATUS.json、UPDATE_LOG_v77.md 和 docs/validation/v77。

## 最终发布与真人验收

2026-11-13 已发布 Worker 3cfb9223-3ca1-4791-87c5-a3a871d111a0。56组回归、五尺寸和正式域验收通过；本人已完成水鱼授权及同步，1309条全部保存，28条历史记录不计当前进度，0条未匹配或掩码。详见 docs/validation/v77/real-authorization.json。GET只展示安全入口，授权由同源POST明确发起；重复回调不二次换码。
