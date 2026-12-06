# v79 落雪接入与部署

正式站 https://deepchuni.xyz ，回调 https://deepchuni.xyz/oauth/lxns/callback 。

## 环境配置

- LXNS_CLIENT_ID：自己的落雪OAuth应用ID，普通环境变量。
- LXNS_CLIENT_SECRET：如使用机密客户端，将应用密钥配置为服务端Secret。
- LXNS_DEVELOPER_TOKEN：自己的落雪开发者API密钥，仅服务端Secret，用于好友查分。
- PUBLIC_ORIGIN：本站规范HTTPS地址。
- 沿用现有 DATA_KEY、D1、ADMIN_TOKEN、FISH_*、管理员绑定与其他配置。

应用权限为 openid profile read_player，不需要 write_player、read_user_token 或 email。回调与注册值精确一致；原已有账号先在已登录状态下绑定，之后可使用落雪登录。

## 数据库

独立Node通过local-db迁移日志自动应用drizzle/0005_lxns_growth.sql。
Cloudflare使用deploy/cloudflare/migrations/0003_lxns_growth.sql。执行前记录Time Travel恢复点并检查表结构。原0001/0002为IF NOT EXISTS兼容补登记；不要重新导入旧用户备份。

本次迁移为新增表和users密码登录标志，默认1保留已有账号原密码。新建外部登录账号的随机密码不可用于登录，需用户自己设置本站密码。

## 构建发布

node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs

Cloudflare沿用wrangler.jsonc，配置Secrets后使用 --keep-vars 发布。独立部署设置自己的应用凭据和PUBLIC_ORIGIN；发行包不含运营者实际密钥与真实用户库。

## 验收

先运行完整回归与五尺寸浏览器测试，再验证正式域的规范回调、原生POST、PKCE、只读权限、取消授权和匿名登录入口。本人同意授权后，核对自动选中档案、刷新保持、手动同步和历史功能。隔离夹具成功不能当作真人授权证据。

## 回滚

仅回滚程序，保留现有数据库与Secrets；新增字段和表与v78兼容。OAuth新身份用户无法通过旧版落雪入口登录，因此回滚后应尽快恢复v79；不要删除账号或重导入旧快照。数据库恢复只在明确需要时使用私有恢复点，整库恢复会回退该时间点后的新写入。

## 数据边界

好友查询不是身份认证；样本仍需要本人主动同意。源站历史只读且受权限约束，OP快照从成功同步/导入后建立，固定国服XVX定数。未提供的历史、分数或完成标记不推断。授权中断要求重新授权，不能重放可能已轮换的刷新令牌。

## 最终发布

2026-11-13，Cloudflare 3fdbc07f-814b-4b24-ba84-1d02851eb7f5。58组回归、五尺寸、正式站原生绑定/匿名登录入口、好友查询和收藏品目录通过；本人真实授权/同步1841条（0未知）、OP快照、Rating趋势和热力图检查通过。全部测试账号已清理。构建与运行程序哈希见DEPLOYMENT_STATUS.json。
