# v74 管理员快捷登录

打开 https://deepchuni.xyz/admin ，使用账号2759983778和原玩家登录密码。若已在deepchuni.xyz登录此账号，可直接进入；账号面板也提供“进入管理后台”链接。

无需新设密码，日常无需填写令牌。备用令牌登录在折叠区域，沿用原ADMIN_TOKEN，仅供紧急维护。

Cloudflare绑定配置：ADMIN_USER_ID=424e58f5-ed69-41c0-8de7-a1dd760b2fd9，ADMIN_USERNAME=2759983778。两项均须与数据库真实账号一致。UUID不是登录凭据，不能仅凭这个值取得权限；服务端仍要求有效的随机会话Cookie与数据库校验。

新安装到其他数据库时，不应直接复用这份账号ID，应先核对该库真实管理员账号并由运营者明确设置。更改管理员配置不会修改密码，但会改变账号的管理权限。

构建：node scripts/build-cloudflare.mjs；按deploy/cloudflare/wrangler.jsonc发布，保留原D1与Secrets。无新增数据库迁移。管理接口、备份及审计继续沿用v73实现。

退出管理会终止当前设备的玩家会话；其他设备不受影响。管理员公开QQ/好友码不能用于密码找回。忘记原密码时应使用备用维护方式，而不应放宽管理权限验证。

验证见docs/validation/v74；真实管理员密码未被索取或重置。WorkBuddy公告仍由用户自行发布，不能用此后台包覆盖其平台入口。
