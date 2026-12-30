CREATE TABLE IF NOT EXISTS collectible_series (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  preset_keys TEXT NOT NULL DEFAULT '[]'
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS collectible_series_members (
  item_id TEXT PRIMARY KEY REFERENCES dev_collectible_items(id) ON DELETE CASCADE,
  series_id TEXT REFERENCES collectible_series(id) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_collectible_series_members ON collectible_series_members(series_id);
--> statement-breakpoint
-- Exact type/name or dedicated artwork keys from the two shop packs, site titles and Christmas rewards.
-- Existing items need no rewrite. Explicit assignments (including NULL) take precedence.
INSERT OR IGNORE INTO collectible_series(id,name,preset_keys) VALUES
  ('shop-cg-1','大肥鹅的日常','["site_trophy:今天也是肥肥的一天","site_trophy:本鹅正在努力","site_trophy:鹅仍未知道那天的定数","avatar:大肥鹅·证件照","avatar:大肥鹅·宕机中","avatar_frame:南极特快","profile_badge:鹅","tone:shop-cg-01","tone:shop-cg-02","tone:shop-cg-03"]'),
  ('shop-cg-2','机厅常驻人口','["site_trophy:打完这把就走","site_trophy:真的是最后一把","site_trophy:机厅已经关门了","avatar:排卡幽灵","avatar_frame:请在黄线外等候","profile_badge:排卡中","profile_badge:常驻民","tone:shop-cg-04","tone:shop-cg-05","tone:shop-cg-06"]'),
  ('shop-cg-3','判定事故现场','["site_trophy:罪魁祸首只有一个","site_trophy:1,008,999","site_trophy:1,009,999","avatar:看见结算后的我","avatar_frame:MISS × 1","profile_badge:差一分","profile_badge:痛","tone:shop-cg-07","tone:shop-cg-08","tone:shop-cg-09"]'),
  ('shop-cg-4','OVER POWER 研究所','["site_trophy:一点也是爱","site_trophy:为了那 0.01%","site_trophy:小数点后的世界","avatar:OP 会计师","avatar_frame:OVER POWER","profile_badge:+0.001","profile_badge:倒挂","tone:shop-cg-10","tone:shop-cg-11","tone:shop-cg-12"]'),
  ('shop-cg-5','推分玄学协会','["site_trophy:今日宜出勤","site_trophy:电子木鱼保佑我","site_trophy:诸神请赐我一次正义","avatar:御神鹅","avatar_frame:ALL JUSTICE 御守","profile_badge:大吉","profile_badge:大凶","tone:shop-cg-13","tone:shop-cg-14","tone:shop-cg-15"]'),
  ('shop-cg-6','赛博街机厅','["site_trophy:INSERT COIN","site_trophy:CONTINUE？","site_trophy:CREDIT 99","avatar:像素企鹅 8-BIT","avatar_frame:NEON DISTRICT","profile_badge:1P","profile_badge:2P","tone:shop-cg-16","tone:shop-cg-17","tone:shop-cg-18"]'),
  ('shop-cg-7','浪漫主义者','["site_trophy:黄昏时分的练习曲","site_trophy:月亮也在听","site_trophy:星河落在指尖","avatar:月球来信","avatar_frame:星轨","profile_badge:月见","profile_badge:晚安","tone:shop-cg-19","tone:shop-cg-20","tone:shop-cg-21"]'),
  ('shop-cg-8','深海查分志','["site_trophy:潜入蓝色的彼端","site_trophy:鲸落之处","site_trophy:深度，无法测量","avatar:深海探测员","avatar_frame:亚特兰蒂斯","profile_badge:潜水员","profile_badge:11034m","tone:shop-cg-22","tone:shop-cg-23","tone:shop-cg-24"]'),
  ('shop-cg-9','土味传奇至尊版','["site_trophy:一刀999","site_trophy:是兄弟就来推分","site_trophy:至尊無上·神話再臨","avatar:大肥鹅·沙城城主","avatar_frame:VIP15 至尊会员","profile_badge:氪佬","profile_badge:战力爆表","tone:shop-cg-25","tone:shop-cg-26","tone:shop-cg-27"]'),
  ('shop-cg-10','企鹅资本主义','["site_trophy:理性消费","site_trophy:我有自己的消费观","site_trophy:这就是我攒钱的意义","avatar:企鹅银行行长","avatar_frame:黑金无限卡","profile_badge:有钱","profile_badge:没钱","tone:shop-cg-28","tone:shop-cg-29","tone:shop-cg-30"]'),
  ('shop-gm-1','滑条与空中力学','["site_trophy:AIR 是最好的拉伸","site_trophy:这段用蹭的也能过","site_trophy:物理引擎，启动！","avatar:抬手健身鹅","avatar:疯狂蹭键鹅","avatar_frame:红外感应区","profile_badge:AIR ↑","tone:shop-gm-01","tone:shop-gm-02","tone:shop-gm-03"]'),
  ('shop-gm-2','手套与手台生态','["site_trophy:五块钱一双的含金量","site_trophy:手套起球但手感正好","site_trophy:丝滑如冰的触控条","avatar:劳保手套大师","avatar_frame:针织手套边","profile_badge:劳保","profile_badge:耳机","tone:shop-gm-04","tone:shop-gm-05","tone:shop-gm-06"]'),
  ('shop-gm-3','B50 与定数炼金','["site_trophy:地板守门员","site_trophy:新曲框救我一命","site_trophy:拟合定数说这曲很水","avatar:B50 炼金鹅","avatar_frame:BEST 50 黄金框","profile_badge:#30","profile_badge:N20","tone:shop-gm-07","tone:shop-gm-08","tone:shop-gm-09"]'),
  ('shop-gm-4','谱面配置受害者','["site_trophy:左手不知道右手在干嘛","site_trophy:又是突然变速！","site_trophy:16 分交互永动机","avatar:变速眩晕鹅","avatar_frame:BPM 过山车","profile_badge:纵连","profile_badge:变速","tone:shop-gm-10","tone:shop-gm-11","tone:shop-gm-12"]'),
  ('shop-gm-5','黑谱禁区与 WE','["site_trophy:欢迎来到黑谱区","site_trophy:紫谱只是热身","site_trophy:WORLD''S END 观测者","avatar:黑谱魔王鹅","avatar_frame:ULTIMA 封印阵","profile_badge:ULT","profile_badge:狂☆5","tone:shop-gm-13","tone:shop-gm-14","tone:shop-gm-15"]'),
  ('shop-gm-6','CLASS 段位战场','["site_trophy:血条还剩最后一滴","site_trophy:挑战状，我收下了","site_trophy:CLASS ∞ 突破者","avatar:段位勇者鹅","avatar_frame:课题生命槽","profile_badge:∞","profile_badge:LIFE 1","tone:shop-gm-16","tone:shop-gm-17","tone:shop-gm-18"]'),
  ('shop-gm-7','地图跑图与羁绊','["site_trophy:差一格就解禁了","site_trophy:多倍票已就位","site_trophy:看板推到满级为止","avatar:跑图背包鹅","avatar_frame:地图终点格","profile_badge:×5","profile_badge:推","tone:shop-gm-19","tone:shop-gm-20","tone:shop-gm-21"]'),
  ('shop-gm-8','历代版本巡礼','["site_trophy:从初代一直打到现在","site_trophy:暗夜极光 · 失乐园","site_trophy:苍穹晶界 · 跨世代巡礼","avatar:时光旅者鹅","avatar_frame:苍穹五色棱镜","profile_badge:XVX","profile_badge:MATE","tone:shop-gm-22","tone:shop-gm-23","tone:shop-gm-24"]'),
  ('shop-gm-9','牌子与理论猎人','["site_trophy:紫谱已确认，低难明天清","site_trophy:版本牌子收集癖","site_trophy:1,010,000 理论值猎手","avatar:理论值王冠鹅","avatar_frame:圣光理论值框","profile_badge:AJC","profile_badge:紫✓","tone:shop-gm-25","tone:shop-gm-26","tone:shop-gm-27"]'),
  ('shop-gm-10','店内联机与查分群','["site_trophy:来一局店内联机吗","site_trophy:看谱猜歌 3 秒出答案","site_trophy:四人同心 · FULL CHAIN","avatar:查分群群友鹅","avatar_frame:铂金全连接环","profile_badge:联机","profile_badge:链","tone:shop-gm-28","tone:shop-gm-29","tone:shop-gm-30"]'),
  ('title-first','创站纪念','["site_trophy:最初的合奏","site_trophy:黑胶首发","site_trophy:星海领航员","site_trophy:前排应援团","site_trophy:千人同频"]'),
  ('title-feat','常驻成绩','["site_trophy:第一次上虹","site_trophy:只差半个百分点","site_trophy:一百首都没断","site_trophy:百曲皆准","site_trophy:一分不让","site_trophy:这一页全亮了","site_trophy:毕业证到手"]'),
  ('title-scene','隐藏彩蛋','["site_trophy:好久不见","site_trophy:深海打捞成功","site_trophy:终于想起密码了","site_trophy:再给我一分","site_trophy:刚好一百万","site_trophy:全连去哪了","site_trophy:最后亿把","site_trophy:月亮替我签到","site_trophy:回文选手"]'),
  ('title-role','特别身份','["site_trophy:深海施工队","site_trophy:抢先按下 START","site_trophy:谱面校对员","site_trophy:逮到一只","site_trophy:终场主角"]'),
  ('quest-class','低难度 AJ 挑战','["site_trophy:全准见习生","site_trophy:课后留下来练习","site_trophy:判定线优等生","site_trophy:全准在望","site_trophy:还差最后一科","site_trophy:三科全优毕业生"]'),
  ('quest-peak','三峰纵走','["site_trophy:山脚集合","site_trophy:循迹而上","site_trophy:越过雪线","site_trophy:云海之上","site_trophy:顶峰在望","site_trophy:群峰之巅"]'),
  ('quest-idol','同角色三曲','["site_trophy:路过的听众","site_trophy:应援席报到","site_trophy:前排为你亮灯","site_trophy:这一场绝不缺席","site_trophy:安可声再响一次","site_trophy:三场只为你"]'),
  ('quest-suite','正统三部曲','["site_trophy:序曲响起","site_trophy:幕间不散场","site_trophy:终章的听众","site_trophy:全曲演奏完毕","site_trophy:最后一次返场","site_trophy:三幕终焉"]'),
  ('quest-mirror','同曲三谱','["site_trophy:熟悉的旋律","site_trophy:好像哪里不对","site_trophy:又见面了","site_trophy:一首歌的三种读法","site_trophy:镜中还有一面","site_trophy:三面皆通透"]'),
  ('quest-author','作曲家专场','["site_trophy:初识这段旋律","site_trophy:听出你的笔迹","site_trophy:前奏就认出来了","site_trophy:每一首都在歌单里","site_trophy:写到最后一小节","site_trophy:你的旋律我全都记得"]'),
  ('quest-era','版本段位挑战','["site_trophy:投币入场","site_trophy:熟悉的选曲界面","site_trophy:那年的老对手","site_trophy:当年的课题过了","site_trophy:再续最后一局","site_trophy:这一代的见证者"]'),
  ('quest-moon','月色组曲','["site_trophy:今夜有月","site_trophy:弯月同行","site_trophy:月光落在肩上","site_trophy:一轮明月照深海","site_trophy:月光照亮两岸","site_trophy:海上月满人间"]'),
  ('xmas-prism-snow','圣诞限定 · 星穹雪晶','["site_trophy:初雪降落时","site_trophy:橱窗里的雪花球","site_trophy:冰晶折射的圣夜","site_trophy:星穹降雪时刻","site_trophy:琉璃雪殿的回响","site_trophy:圣夜星穹·万晶同辉","tone:xmas-prism-snow-1","tone:xmas-prism-snow-2","tone:xmas-prism-snow-3","tone:xmas-prism-snow-4","tone:xmas-prism-snow-5","tone:xmas-prism-snow-6"]'),
  ('xmas-rosegold-bell','圣诞限定 · 瑰金圣钟','["site_trophy:晚风里的铃铛","site_trophy:金色丝带系礼盒","site_trophy:烛火映照圣堂","site_trophy:瑰金星盘报佳音","site_trophy:子夜十二声圣钟","site_trophy:伯利恒星·圣颂终章","tone:xmas-rosegold-bell-1","tone:xmas-rosegold-bell-2","tone:xmas-rosegold-bell-3","tone:xmas-rosegold-bell-4","tone:xmas-rosegold-bell-5","tone:xmas-rosegold-bell-6"]'),
  ('xmas-mithril-pine','圣诞限定 · 秘银冬松','["site_trophy:踏雪入冬林","site_trophy:松枝上的银霜","site_trophy:寒夜极渊松影","site_trophy:秘银雪脊行者","site_trophy:冻星划破极夜","site_trophy:冬至秘银·霜刃绝巅","tone:xmas-mithril-pine-1","tone:xmas-mithril-pine-2","tone:xmas-mithril-pine-3","tone:xmas-mithril-pine-4","tone:xmas-mithril-pine-5","tone:xmas-mithril-pine-6"]'),
  ('xmas-crimson-holly','圣诞限定 · 绯曜碎晶','["site_trophy:炉火边的新乐谱","site_trophy:绯红冬青绕门环","site_trophy:炽夜红绒华尔兹","site_trophy:绯曜碎晶狂想曲","site_trophy:红莲圣夜终幕前","site_trophy:绯曜圣夜·烬火称王","tone:xmas-crimson-holly-1","tone:xmas-crimson-holly-2","tone:xmas-crimson-holly-3","tone:xmas-crimson-holly-4","tone:xmas-crimson-holly-5","tone:xmas-crimson-holly-6"]'),
  ('xmas-aurora-sleigh','圣诞限定 · 极光圣翼','["site_trophy:极夜初现微光","site_trophy:驯鹿踏过星轨","site_trophy:极光漫过雪原","site_trophy:圣夜流光之翼","site_trophy:全息极夜协奏曲","site_trophy:极光圣翼·圣夜传说","tone:xmas-aurora-sleigh-1","tone:xmas-aurora-sleigh-2","tone:xmas-aurora-sleigh-3","tone:xmas-aurora-sleigh-4","tone:xmas-aurora-sleigh-5","tone:xmas-aurora-sleigh-6"]');
