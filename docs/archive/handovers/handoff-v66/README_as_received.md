# CHUNITHM OVERPOWER CONSOLE v51

CHUNITHM／中二节奏成绩工具。前端为原生 JavaScript、HTML 与 CSS，后端为 fetch Worker；支持托管 D1 或随包提供的 Node＋SQLite 独立运行。

## 本次更新

- 去掉高 OP 区域的矩形框线；渐变色更鲜明，单程缩短至 6–8 秒，保持平滑往返和稳定进度宽度。
- 日服 X-VERSE、X-VERSE-X 六枚称号图已补齐，使用公开游戏图像的裁切；图片与来源均随包保存，未捏造官方编号。
- 删除 AI 版 Q 版 UNI；已有选择自动显示官方 UNI。
- 原十位演示玩家保留，新增「企鹅神 · 全理论值」：全谱面 1,010,000 / AJC，使用 Verse X 原版曲绘与专属暗色金边资料卡。所有数值按现有公式计算，不计入真实群体样本。
- 不修改数据库结构、玩家成绩和计算规则。详情见 docs/archive/acceptance/upgrade51.md。

### v50 继承修复

- 进度条移除短促扫光回跳和缩放展开，改为缓慢、连续的色彩往返和柔和微光。
- FC 金色、AJ 柔和彩色、AJC 虹彩分层保留；进度宽度稳定，关闭动效及系统减少动态效果正常生效。
- 本次不修改计算规则、角色库、账号数据和数据库迁移。详情见 docs/archive/acceptance/upgrade50.md。

### v49 继承功能

- Avatar 完整角色库：SEGA 官网 657 项立绘及公开资料库 1434 个游戏角色 ID，合并并保留原有素材后共 1640 项。
- 支持名称／别名／ID／画师搜索、素材来源／系列／篇章组合筛选、排序、本机收藏；手机分页与图片懒加载。
- 资料卡与陪伴角色使用同一目录，新增角色可保存到真实账号；旧头像与上传入口兼容。
- 新图片按需从已知源读取，修正官网二进制 MIME、失败重试和下载格式，不新增数据库迁移。

### v48 继承功能

- 版本进度新增国服／日服切换。国服仍到 VERSE；日服增加 X-VERSE、X-VERSE-X 的 Spirit／Tribute／Legend 进度与逐谱条件。
- 国服、日服保留现有六个历史定数选项；版本进度使用各地区完整曲库，选择旧定数不会让日服新版本曲目消失。
- 删除模拟群体的入口和聚合功能。群体样本仅保留 chunirec 公开统计、本站自愿样本。
- 个人演示替换为白菜起步、咕咕回归、红谱收藏家、紫谱修行、黑谱登山客、全连收集中、蓝海清单、黄金巡回、白金旅人、虹光企鹅。按成绩计算 Rating 和底板，旧演示选项自动映射到新玩家。
- 构建入口支持 Windows／Linux，开发预览修正 Windows 数据库路径；不新增数据库迁移。
- 永久项目指令保存在 AGENTS.md，当前任务、进度、变更与验证结果均已落盘。

### 继承功能

- 修复演示分数与 AJ 灯矛盾；演示按当前国服／日服曲库生成，日服独有歌曲也有相应成绩。
- 默认自动跟随所选曲库版本切换 X-VERSE-X／MATE 标志、背景和配色；支持手动选择，且不改变计算规则。
- JSON／落雪 CSV／水鱼 UTF-8、GBK CSV 共用一个文件导入入口；新增导入预览、云端保存、更新已有文件档案、冲突保护与撤销。
- 成绩卡片可切换 Rating／OP；新增玩家 OP 实际净收益建议、Rating 推分建议、定数变动账单、随机抽歌与三首课题。
- 单曲详情展示物量容错、可用键型明细及带样本量、日期的 chunirec 参考统计；列表可按公开 SSS+／AJ 率排序。
- 主页增加紧凑目标卡和默认折叠的制霸矩阵；新增个人名片与 B50 手机／高清 PNG 导出，可隐藏好友码。
- 修复重复序号、固定彩虹分类条、静态高光竖线；重做完整官方背景、移动端排版与导航提示。
- 修复开发预览默认端口和重启后加密密钥失效的问题。

## 计算口径

玩家 OP 在单曲所有普通难度（0–4）中取最高实际 OP，理论上限独立取最高。总体 OP 按谱面累加；WORLD'S END 不计入。单谱先向下量化到 0.005，汇总后截断显示。分类同曲取高先选全局代表再筛选，不递补落选谱面。

国服默认曲库＋X-VERSE-X 定数；国服 luna blu ULTIMA（76:4）默认未上线。主页 OP 跟随地区和定数表；国服主页 Rating 固定使用原生定数与 XV＋XVX 新曲池，日服跟随所选版本。旧版缺少 R10 时只提供 B30 参考。真实底板权限读取上游，不使用演示门槛冒充解锁。

## 运行与验证

要求 Node >=22.13，建议 Node24。项目没有需要另外安装的运行时 npm 依赖。

~~~bash
npm run build
npm run validate
npm test
npm run dev
~~~

开发默认端口5173，可用 PORT 或 --port 指定。测试前先构建；完整测试包含35个串行脚本。开发数据库和自动生成密钥在 .openai/，不随部署包分发。

~~~bash
node scripts/package-selfhost.mjs
~~~

上面的命令将当前 Worker 同步到 deploy/standalone/。从该目录运行 npm start，或配置 .env 后用 Docker Compose＋Caddy 上线。部署说明见 deploy/standalone/README.md。

## 数据与部署

- 账号需要 DB 绑定以及稳定的 DATA_KEY；独立版默认在 data/ 生成 SQLite 数据库和加密密钥，必须一起持久化和备份。
- 已有本站账号、密码、绑定凭据保留；本版本不要求新增数据库迁移。
- 生产使用 HTTPS，独立版配置 PUBLIC_ORIGIN；TRUST_PROXY 仅在可信代理隔离环境启用。
- 落雪 OAuth／QQ 身份绑定需要运营者登记应用并配置密钥。水鱼在线源使用 Import-Token。
- JSON 输入上限50,000,000 bytes，CSV12,000,000 bytes；只上传归一化成绩，不上传原始完整导出。服务器请求上限2.2MB，超大合并档案会在写入前拒绝。
- v44遗留的浏览器 JSON 档案仍可查看，在主页可以主动“将本机成绩保存到账号”。
- 曲绘与在线同步仍需访问外部公开源；内置曲库、定数和 chunirec 为带时间的快照。
- MATE及部分历史定数仍有缺失；未知数据不补零，不据此伪造完整版本收益。
- 原生 JSON 的 fullChain 数字尚无已确认映射，保留元数据；标准 fullchain（白金）优先于 fullchain2（金）。

新增两版版本进度以日服 MATE 曲库快照的曲目版本分组和公开 S／SSS／AJ 条件计算 BASIC–MASTER，不含 ULTIMA。上游目录尚未提供这六项的已核实官方称号 ID；v51 已加入公开游戏截图中裁出的六枚称号图，X-VERSE-X 照片素材的清晰度与原始贴图存在差别。本站不伪造官方编号或领取状态，这些记录暂不加入称号装备菜单。来源与提取记录见 docs/trophy51-sources.json。

详见 docs/archive/acceptance/upgrade51.md、docs/validation/v51/TEST_REPORT.md、docs/archive/acceptance/upgrade49.md、docs/validation/v49/TEST_REPORT.md、docs/archive/acceptance/upgrade48.md、docs/validation/v48/TEST_REPORT.md、DEVELOPMENT_PROGRESS.md 和 CHANGELOG.md。历史 docs 文档属于各次验收记录；遇到口径冲突，以用户最新要求、AGENTS.md、当前源码和实际验证为准。

游戏素材 © SEGA；字体保留各自许可证。此项目为非官方玩家工具，不隶属于 SEGA、落雪或 chunirec。

