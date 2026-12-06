# DEEPCHUNI v73 管理后台部署与使用

正式入口：https://deepchuni.xyz/admin 。以现有Cloudflare Secrets中的ADMIN_TOKEN登录，不使用普通玩家账号密码。管理令牌不包含在发行包。原有玩家DATA_KEY、账号密码哈希及数据源密文保持，不重新生成密钥。

## 已部署资源

Worker deepchuni；D1 deepchuni-v71（DB）；ASSETS公开资源；DATA_KEY及ADMIN_TOKEN为Secrets。部署版本与验证见CLOUDFLARE_v73.json和docs/validation/v73。

新增审计表SQL：deploy/cloudflare/migrations/0001_admin_audit.sql。它独立于原四份玩家数据库迁移，不删除或覆盖用户数据。更新前私有完整备份已恢复核验，验证摘要deploy/cloudflare/v73-preupdate-backup.json。实际SQL及密钥不打包。

## 后续构建与发布

1. 使用Node >=22.13；依赖安装使用deploy/cloudflare/tooling/package-lock.json中的Wrangler版本。
2. 运行node scripts/build-cloudflare.mjs，生成玩家运行文件、静态资源、新后台资产与共享成绩规则模块。
3. 更新已有站点时保留原D1绑定与Secrets。首次安装到新账号时先创建空D1，应用原drizzle四份迁移，再执行新增审计SQL，最后设置自己的Secrets；不要把原账号的数据库ID直接用于另一个账号。
4. 使用Wrangler按deploy/cloudflare/wrangler.jsonc部署。已有站点升级不需要重跑用户数据导入，也不需要重新上传Secret。
5. 测试node tests/admin73.mjs；浏览器tests/admin73-browser.mjs。正式站测试脚本仅使用临时用户，依赖私有令牌，不能把私有测试配置加入发行包。

## 管理操作

用户页支持搜索、分页和资料编辑；联系方式QQ不会自动授予QQ登录身份。会话注销只使目标用户重新登录。重置密码前需要输入用户名确认，新密码仅在结果框中展示，关闭后清除；管理员应安全交付给本人。

成绩列表展示有效成绩与被修订删除的记录；删除/恢复只影响对应源的那张谱面。修订使用expectedRevision，409代表档案已变化，应刷新列表后重新确认。数据源原成绩不被覆盖，后续同步仍保留显式修订。

删号、解绑、撤回样本和删除反馈属于管理操作，应先下载备份并确认目标。后台不会把真实用户数据库放在静态资源目录。

## 备份和回滚

完整备份ZIP包含chuni.sql、encryption.key、manifest.json及说明，含用户密码哈希与绑定密文，必须私有保存。审计表自动包含在备份中。SQL应恢复到新的空数据库，不应直接覆盖运行中的当前数据库。恢复后核对完整性、账号/源/样本数，并使用配套原密钥。

应用回滚可使用已保留的v72 Cloudflare部署版本d8a227c0-9624-47d6-b1b0-920acee6653d。新增审计表与旧程序兼容，回滚应用不需要删除审计表。数据库回滚仅在确有需要时单独安排，不能把较早快照覆盖后续真实写入。

WorkBuddy补丁WORKBUDDY_v73_migration_notice.zip为独立交付，用户选择自行发布；不应将本Cloudflare后台包覆盖WorkBuddy原server/admin。
