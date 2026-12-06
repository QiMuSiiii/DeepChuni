# DeepChuni | 深度查分 v97 Node 独立部署

使用完整包中的 deploy/standalone。Node >=22.13，使用内置 SQLite。首次启动创建空库并依序执行随包 drizzle 迁移；已有 v96 的服务本轮没有新增迁移，从更早版本升级仍会应用缺失的旧迁移。

## 升级现有服务

先停止旧服务，私有备份 data/chuni.sqlite、配套 data/encryption.key（或原 DATA_KEY）、运行文件及部署环境。更新时保留 data 和原密钥，不用空库覆盖旧库。

除 app.mjs、server.mjs、管理程序和 drizzle 外，保留随包 `jacket-assets90.mjs` 及完整 `public/_jackets/`。本版通过文件绑定读取1,738张轻量曲绘，资源目录相对于server.mjs解析。不能只替换主程序。随包 assets 已准备好，普通运行无需 Python、Pillow 或下载素材。

```powershell
$env:PORT='3000'
$env:PUBLIC_ORIGIN='https://你的域名'
node server.mjs
```

正式服务应置于受信任的 HTTPS 反向代理后，仅该场景启用 TRUST_PROXY=1。保留 PUBLIC_ORIGIN 和原落雪/水鱼配置，参见 LXNS_v79.md、FISH_v77.md。启动后 /api/build 应为v97；曲绘接口返回 image/webp、X-Jacket-Source: bundled。

后台使用私有 ADMIN_TOKEN；原账号快捷登录需配置实际 ADMIN_USER_ID、ADMIN_USERNAME，不能只凭公开QQ号授权。新站管理员需在自己的空库创建。DATA_KEY 未配置时首次启动生成私有 data/encryption.key，此后需与数据库配套保存。不要公开data、环境文件、密钥。

独立运行冷启动、重启、后台、静态曲绘和路径边界均有回归。同步外部成绩和未收录的新曲绘仍需联网。Docker本轮未另行构建。旧绑定时间没有可靠记录时保留“历史未记录”。


v91新增香槟SSS、建议排序/封面、按谱面或手动物量计算目标容错、chunirec别名/拼音搜索和样本条全宽显示。新增前端与曲名映射已包含在app.mjs，更新整个目录并保留data与原密钥即可，不需要新迁移。容错说明见TARGET-SCORE_v91.md。


v92统一站名与标签，访客默认虹底，八项演示按固定顺序排列并使用简短简介；三种无底板样本由实际分数重算Rating。更新整个程序目录并保留data/原密钥即可，无新迁移。真实账号偏好保持。


v93优化落雪入口、已验证旧账号先登录后后台同步、只读请求重试与公钥缓存；Node适配器提供waitUntil，Cache API不存在时只用内存公钥缓存。账号/绑定/推荐样式同步更新，筛选设置默认收起。保持整个目录、data和原DATA_KEY/授权配置，无新迁移；完整验证78组。外部授权服务不可用仍需稍后重新发起，不能重复兑换旧code。


v94更换账号与注册的Whalpen图标、精简页脚及使用说明链接。复用既有WebP，更新整个目录并保留data、原密钥和授权环境；无新迁移。v93登录优化保持，78组回归通过。


v95修复后台样本列表并支持点击资料卡，账号中心新增快捷同步优先源，主页提示同行对齐，手机推Rating/补OP/换一批不再重叠。更新整个目录，特别包含admin-console.mjs；保留data、原密钥与授权配置，无新迁移。80组回归通过。


v96在页脚加入QQ交流群，许愿箱采用全库随机/固定匿名角色，新增本人公开/私有心愿与删除。匿名评论使用独立入口防止旧服务误作实名；实名评论兼容。复用既有表结构，更新整个目录并保留data、原密钥和授权配置，无新迁移。82组回归通过。匿名角色选择按账号保存在当前浏览器，不改资料卡头像；外部Avatar图片仍可能依赖源站，Whalpen复用本站资源。


v97新增last_visit_at和排序索引。Node启动会通过迁移日志自动执行0007_visit97.sql，已有库保留账号/成绩/登录/绑定数据且不回填访问历史；再次启动不重复迁移。升级前私有备份data与原密钥，整目录更新（包含db.mjs、drizzle及后台模块）。前台访问心跳与绑定汇总同步支持。84组验证通过。
