CHUNI RECORD v47 — 完整部署包

群体样本新增「模拟群体」：10 位虚构玩家的聚合统计，支持 Rating 段、难度、等级、曲目搜索、升降序与分页，展示平均分、B50 采用率及 S／SS／SS+／SSS／SSS+／FC／AJ／MAX 率。模拟数据不写入真实统计，仅供未登录演示。个人档案选择器保留原有 8 档演示，v46 底板修复保留。

standalone/：可直接运行的 Node＋SQLite 服务器，要求 Node >=22.13，建议 Node24。
请先阅读 standalone/README.md。Docker 部署配置 PUBLIC_DOMAIN；已有反向代理使用 PUBLIC_ORIGIN。
本机预览运行 npm start；服务首次启动自动生成加密密钥，正式使用时须持久保存 data/ 目录。

source/：完整源码、内置曲库、版本定数、图片与字体素材、测试及构建脚本。
worker-build/：本次发布的 Worker 产物，托管部署需配置 D1 与环境变量。

账号数据库、访问密钥、私人导入文件和部署环境密钥不随项目分发。
落雪／水鱼同步需要服务器可访问相应 API；OAuth／QQ 登录需要自行申请并配置应用。
游戏美术素材版权归原作者／SEGA，来源见 source/docs/art-sources.md。
