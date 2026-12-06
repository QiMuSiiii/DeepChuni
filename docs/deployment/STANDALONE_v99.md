# DeepChuni v99 Node独立部署

使用完整包deploy/standalone，Node>=22.13。运行`node server.mjs`，首次建空库并依序执行Drizzle迁移。已有v98服务升级会自动增加0008_read_cache99派生缓存表、索引与触发器，不改动原表数据。

升级前停止旧服务，私有备份data/chuni.sqlite与配套data/encryption.key（或原DATA_KEY）、运行文件和环境配置。保留原data目录与密钥；不得以空库覆盖旧库。沿用PUBLIC_ORIGIN、落雪/水鱼授权配置、ADMIN_TOKEN与已绑定管理员ID。

正式服务置于HTTPS反向代理之后，仅可信代理启用TRUST_PROXY=1。保留完整public/_jackets、jacket-assets90.mjs及其余随包文件。PORT可配置，默认3000。

等级图片在浏览器中生成，无需服务器图像依赖。派生缓存最多24条，样本/谱面/参与样本源数据改变会在同事务内失效，重启后可复用；不存储会话或密钥。

回滚可恢复旧运行文件并保留新增缓存结构。数据库和原密钥必须配套保存；原用户日常新增数据不应被旧备份覆盖。Docker镜像未单独构建。
