# DeepChuni v89 Node 独立部署

使用完整包中的 deploy/standalone。Node >=22.13，内置 SQLite，无需另装数据库；同步外部查分器和部分素材仍需联网。首次启动自动创建空库并依序执行随包 drizzle 迁移。已有 v88 的服务本轮没有新增迁移；从更早版本升级仍会应用缺失的 0006_admin87。

## 升级现有服务

先停止旧服务，私有备份 data/chuni.sqlite、配套 data/encryption.key（或原 DATA_KEY）、运行文件和部署环境配置。更新程序时保留 data 目录及原密钥；不要把空库覆盖到旧库。启动后检查 /api/build 为 v89。

## 配置与启动

```powershell
$env:PORT='3000'
$env:PUBLIC_ORIGIN='https://你的域名'
node server.mjs
```

正式服务应在受信任 HTTPS 反向代理后运行，并只在该情形启用 TRUST_PROXY=1。Cloudflare/Node 两种部署的授权回调和同源要求相同，保留原 PUBLIC_ORIGIN 与落雪/水鱼配置，详见 LXNS_v79.md、FISH_v77.md。

后台需配置私有 ADMIN_TOKEN。希望用本站原账号密码登录后台时，另外设置 ADMIN_USER_ID 为实际管理员账号唯一ID、ADMIN_USERNAME 为该用户名，勿只凭公开QQ号授权。管理员首次注册和绑定由运营者在自己的空库完成，不从发行包获取真实生产库。当前现代后台支持排序、只读资料卡及已有成绩修订等功能。

DATA_KEY 未配置时，首次启动会在私有 data/encryption.key 生成；之后必须与数据库配套保存。不要把 data、环境配置或密钥发布为静态资源。

回归已验证独立服务冷启动、重启、现代后台令牌登录和排序；Docker本轮未另行构建。旧绑定时间无可靠记录，升级后保留“历史未记录”。
