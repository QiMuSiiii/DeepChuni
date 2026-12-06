# v71 Cloudflare 完整数据迁移

2026-11-12，正式地址 https://deepchuni.xyz ，同一应用备用地址 https://deepchuni.deepchuni.example.workers.dev 。

## 数据与切换范围

以用户提供的 WorkBuddy/_chuni-backup/2026-11-12_v71-full 为迁移来源，备份时间16:34。66个账号、61个数据源、11份群体样本、17957条样本谱面、1条反馈、85条原会话均导入。密码哈希、盐、源成绩、绑定密文、偏好、登录统计和原加密密钥保留。新域名须重新登录，旧域名Cookie不会迁移。

原备份只读；未关闭或修改 WorkBuddy，未修改 ChatGPT 原站。它们与新站现在是独立数据库。16:34之后旧站新增的数据未包含在此次快照中，也不会自动同步；正式运营应统一使用新域名，避免两边继续写入。

## Cloudflare 资源

- 账号：<CLOUDFLARE_ACCOUNT_ID>；域：deepchuni.xyz。
- Worker：deepchuni；当前版本 d2ec6809-b1d3-4ad6-be54-6a1744219d45。
- D1：deepchuni-v71，ID <D1_DATABASE_ID>，绑定名DB，APAC。
- ASSETS：只存公开页面、脚本、游戏图片。DATA_KEY及原ADMIN_TOKEN放在Cloudflare Secrets，未放在公开文件和发行包。
- 名称服务器已核对为 david.ns.cloudflare.com / mina.ns.cloudflare.com，阿里云无须再次修改。Cloudflare域名已激活，自定义域名绑定成功。
- HTTPS证书校验通过，正式域首页及/api/build返回200，游戏构建仍为v71 / d52870d16b2603ef。

## 程序适配

scripts/prepare-cloudflare.mjs 将原v71内嵌素材拆为独立静态资源；全部153个图片路径与别名、页面和脚本逐字节对比通过。游戏规则和前端修订号保持。编译后服务程序gzip约1848 KiB。

增强后台保留账号、成绩查看、绑定管理、群体、反馈、登录统计等。入口适配为Worker Fetch，后台写接口验证同源Origin；未授权访问返回401。后台完整备份由本机SQLite文件改为ZIP中的chuni.sql、encryption.key、manifest.json和恢复说明。SQL可恢复为空SQLite或导入D1；不依赖Worker本机文件系统。

源码在deploy/cloudflare，构建脚本prepare-cloudflare.mjs和prepare-cloudflare-admin.mjs。部署工具版本记录在tooling/package-lock.json；安装依赖后运行wrangler deploy --config deploy/cloudflare/wrangler.jsonc。已有Secrets和D1绑定应保留，不重新生成密钥。首次数据迁移只能对新建空库执行，不能在现有库重复运行。

## 验证

- 原SQLite integrity_check=ok。迁移大字段分块，最大SQL约34KB；先本地重建逐值相等，再导入全新D1。
- 从远端D1重新导出并本地重建，10张业务表逐值与原备份相等（上线测试前）。
- 临时账号实际注册、密码登录、会话读取通过；仅该临时账号已删除，原用户仍66个。测试会产生正常鉴权限流日志。
- 线上后台统计、群体接口、会话和healthz返回200；未输出用户明细或密钥。
- 线上完整备份下载成功（约27.8MB），ZIP CRC正常，恢复后66账号/61数据源/11样本及原密钥一致，完整性正常。
- 正式域公开DNS返回Cloudflare地址，证书验证不绕过。当前电脑的代理DNS返回28.0.0.40虚拟地址，普通浏览器访问正式域暂未通过；指定公开DNS正确地址时正式域首页/API均200。Chrome已验证同一部署的workers.dev备用地址，截图deployed-site.jpg。未修改电脑代理配置。

验证JSON在deploy/cloudflare，敏感迁移SQL和测试备份仅在.gitignore覆盖的.work/cloudflare-private。不要发布该私有目录，也不要把整个用户数据包作为静态资源上传。

## 已知限制

本站仍受当前Cloudflare套餐配额约束；本轮未购买付费套餐。第三方OAuth若使用旧域回调地址，需要在相应服务商配置新回调并补齐对应Secrets；本次未取得第三方OAuth应用配置，未验证QQ/落雪OAuth回调。原账号密码登录及既有加密绑定数据已保留。
