# DeepChuni v100 · 独立Node部署

使用发行包 `deploy/standalone/` 及其README原有HTTPS/环境配置。账号库仍在本地SQLite，启动时按随包Drizzle日志自动执行 `0009_social100.sql`，旧库升级前先停止写入并备份数据库、原DATA_KEY或encryption.key。

新增私有图片适配器 `social-bucket100.mjs`，无需接入云R2即可独立运行。图片目录为进程工作目录下的 `data/social-images/`，不可作为public目录映射。所有读取继续经过站内权限检查，键限制为 `social100/{uuid}/full`、`/thumb`，不接受任意文件路径。

原始单张≤10MiB，浏览器压缩图及缩略图，单条最多9张；容量保护默认5GiB，可通过 `SOCIAL_IMAGE_STORAGE_LIMIT_BYTES` 调整。HTTP接收限制已为图片入口单独适配，其他接口保持原限制。

备份需同时保存SQLite、原密钥和 `data/social-images/`。数据库备份ZIP本身不含图片文件；迁移至Cloudflare时把该目录对应对象键上传至私有R2桶并绑定SOCIAL_IMAGES，元数据与对象必须配套，禁止把私人图片混入公开资源或安全发行包。

管理员身份仍由原ADMIN_USER_ID和ADMIN_USERNAME绑定，管理员可在许愿箱回复私密心愿，并管理公告。通知前台每60秒检查，离开前台暂停；匿名角色来自随包Avatar目录。测试覆盖见 `docs/validation/v100/`，此版不更改原OP/Rating规则、源账号密码或密钥。
