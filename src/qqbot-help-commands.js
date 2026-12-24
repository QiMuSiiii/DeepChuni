// 大肥鹅指令说明的唯一数据源：前面几个数组是 /qq-bot 网页（qqbot132.js）的完整说明，QQ_HELP_SHEET 是 QQ「help」一图流（qqbot-render150.js）的精简版面。
// 改指令用法或描述只改这里，并确认 qq132Parse 实际支持。
const QQ_HELP_PUBLIC_CMDS=[
 {cmd:'ds 14+ / ds 15 拟合',alias:'定数表 / 拟合定数表',
  desc:'按等级或定数范围出定数表，默认按定数分组；加「拟合」用拟合定数，加「不分组」整表按定数连排',
  ex:'ds 14+  ｜  ds 15.0-15.2  ｜  ds 15 拟合  ｜  ds 14+ 不分组  ｜  ds 13 jp pl'},
 {cmd:'cg 曲名 / 特征反查',alias:'查歌 / 歌',
  desc:'支持歌名/别名/编号，或按物量+种类+等级反查（如 cg 2000 原创 紫14 / cg 472 绿3）',
  ex:'cg 曲名  ｜  cg 2000 原创  ｜  cg 472 绿3  ｜  cg 原创 紫14  ｜  cg 2339'},
 {cmd:'cg 曲名 MAS',alias:'查歌 + 难度',
  desc:'曲名后加 EXP / MAS / ULT / WE 直接返回 sdvx 风格高清详细谱面图',
  ex:'查歌 曲名 MAS  ｜  cg 曲名 EXP  ｜  查歌 曲名 ULT'},
 {cmd:'查歌 origin',alias:'查歌 版本名 / 版本',
  desc:'按等级分类列出指定版本的全部曲目长图（含定数与 ULT 标注）',
  ex:'查歌 origin  ｜  查歌 crystal plus  ｜  查歌 x-verse  ｜  查歌 origin ULT'},
 {cmd:'鸟率 / B30采用率',alias:'sss / sssp',
  desc:'鸟率默认国服，可切换日服或国际服。B30采用率按站内分段总人数计算',
  ex:'sssp 14.9 mas+ult  ｜  sss 15 日服  ｜  B30采用率 15  ｜  B30采用率 14+ 同分段'},
 {cmd:'aj 14.8',alias:'AJ率 / AJC率 / FC率',
  desc:'查 AJ / AJC / FC / SS+ / SS / S+ 达成率，支持日服/国际服与 asc 升序查最难',
  ex:'aj 14.8  ｜  aj 15.5 日服  ｜  ajc 15.2 jp  ｜  aj 14.8 cs asc 2页'},
 {cmd:'sj 14 / 随机企鹅',alias:'随机抽曲 / 随企鹅 / 企鹅换装',
  desc:'sj 按等级/难度随机抽曲；发送「随机企鹅」7 部位全随机装扮官方中二企鹅并出图',
  ex:'sj 14+  ｜  sj 14 mas+ult  ｜  随机企鹅  ｜  随机企鹅 主题:神秘'},
 {cmd:'猜歌 / 看谱猜歌 / 小游戏',alias:'支持限定范围 · 统一查歌卡揭晓',
  desc:'曲绘/实谱/开字母/Wordle/高低擂台，可限定等级/定数/乐曲种类/版本/区服/黑谱（猜中发查歌图）',
  ex:'猜歌 原创 14+  ｜  看谱猜歌 东方 14.0-14.9  ｜  开字母 luminous 日服  ｜  高低擂台 偏难'}
];
const QQ_HELP_PERSONAL_CMDS=[
 {cmd:'b / 混合b50 / b200',alias:'成绩分表 · B50 / 混合 / 自定义曲数',
  desc:'b 为官方 B30+N20；混合b50 / b 混合 mate 不分新旧曲；b20–b200 自定义曲数',
  ex:'b  ｜  混合b50 mate  ｜  b 混合  ｜  b40  ｜  b200 jp mate'},
 {cmd:'fb AJ50',alias:'分表 / 自定义成绩分表',
  desc:'按谱师/条件生成自定义分表长图（支持 寸/名刀/1J/倒挂/升序 与最高 200 首）',
  ex:'fb AJ50  ｜  fb 小鸟游20 升序  ｜  fb 323  ｜  fb 纯鸟  ｜  fb 倒挂'},
 {cmd:'fs 12+ / fs 14+ 不分组',alias:'分数列表 · 定数表叠加我的成绩',
  desc:'用法同 ds，并叠加我的成绩；支持 已游玩 / 升序 / 不分组 / 拟合 / 仅计入op',
  ex:'fs 12+ 已游玩  ｜  fs 15.0-15.2  ｜  fs 14+ 不分组 升序  ｜  fs 15 拟合 站内'},
 {cmd:'版本称号 origin',alias:'称号进度 / legend / tribute / spirit',
  desc:'按等级分类查版本称号进度；玩家称号自动换为所查称号（达成点亮 / 未达成灰显）',
  ex:'版本称号 origin  ｜  legend verse  ｜  tribute sun+  ｜  spirit 失乐园 全难度'},
 {cmd:'op',alias:'我的OP / 等级OP',
  desc:'查个人总 OP 或单等级细定数 OP（99.5虹极/99虹/97.5白金/95金，加全谱切全谱面）',
  ex:'op  ｜  op 14+  ｜  op 14+ mas+ult  ｜  op 14+ 全谱  ｜  op 国际服'},
 {cmd:'op 乐曲种类',alias:'分类OP 等级/乐曲种类/版本',
  desc:'按等级、乐曲种类、收录版本或细定数维度汇总全分类 OP 进度长图',
  ex:'op 等级  ｜  op 乐曲种类  ｜  op 版本  ｜  分类OP 定数  ｜  op 版本 全谱'},
 {cmd:'cf 曲名',alias:'查分 / 分',
  desc:'查询单曲各难度个人最高分、当前定数与 FC / AJ / AJC 标记',
  ex:'cf 曲名  ｜  cf 曲名 MAS  ｜  cf 曲名 mas+ult  ｜  查分 2339'},
 {cmd:'传分 / 同步 / 切源',alias:'update / 撤销传分 / sync / 数据源',
  desc:'传分本地记录成绩（支持 ajc/aj/fc/白金fch，不污染榜单）；同步刷新当前源；切源切换档案',
  ex:'传分 祈 mas 1010000 ajc 白金fch  ｜  update 混沌 mas 1000000 fc  ｜  同步  ｜  切源 水鱼'}
];
const QQ_HELP_PARAM_CARDS=[
 {
  title:'三区服曲库、含删除曲与版本参数',
  lines:[
   ['三区曲库','国服(cn) · 日服(jp) · 国际服(intl)'],
   ['含删除曲','cn_all / jp_all / intl_all（或加 含删除曲）'],
   ['国服专版','2027（中二节奏2027 · 默认） · 2026'],
   ['日服新代','mate（日服默认） · xvx · xv · vrs · lmn+'],
   ['混合/切源','混合b50 / b 混合 mate · 源:水鱼 / 源:合并']
  ]
 },
 {
  title:'版本称号、多难度筛选与排序开关',
  lines:[
   ['称号档位','Legend(全AJ) · Tribute(全SSS) · Spirit(全S)'],
   ['单难度词','BAS绿 · ADV黄 · EXP红 · MAS紫 · ULT黑 · WE终'],
   ['多难度法','mas+ult · 紫+黑 · 紫黑 · 红紫 · 全难度'],
   ['游玩筛选','已游玩（仅看打过的谱） · 全部（含未游玩）'],
   ['排序口径','asc 升序 · 不分组 · 全谱 · cs(支持站) · 2页']
  ]
 },
 {
  title:'11 大官方历代主题 + 导出限定「神秘」金榜',
  lines:[
   ['使用方式','任意图片指令末尾加  主题:<名称>'],
   ['炫亮新代','xvx · mate · luminous · sun（全新）· new'],
   ['清新历代','crystal（水晶）· amazon（翠绿）· air（晴空）'],
   ['暗夜殿堂','paradiselost · star（星夜）· origin（无印）'],
   ['限定彩蛋','主题:神秘（24K 鎏金龙虎金榜 · 仅出图可用）']
  ]
 }
];
// 群聊与账号指令。
const QQ_HELP_GROUP_CMDS=[
 {cmd:'群榜 / 群op榜',alias:'群内战榜 / 群rating榜 / 群op',
  desc:'本群已绑定成员的 Rating / OP 排行；绑定的群友在群里发过查分指令即自动上榜',
  ex:'群榜  ｜  群op榜  ｜  群榜 jp'},
 {cmd:'退群榜 / 入群榜',alias:'退出群榜 / 加入群榜',
  desc:'退出后不出现在本群排行与踩头对比，随时可重新加入',
  ex:'退群榜  ｜  入群榜'},
 {cmd:'群单曲 曲名',alias:'群内单曲 / 群曲榜',
  desc:'本群成员在指定曲目上的成绩排行，可加难度',
  ex:'群单曲 曲名  ｜  群单曲 曲名 黑'},
 {cmd:'踩头 @群友',alias:'对比 / pk',
  desc:'与群友逐谱对比成绩，可加等级；也可用群友昵称代替 @',
  ex:'踩头 @群友  ｜  踩头 @群友 14+  ｜  踩头 昵称 14+'},
 {cmd:'群猜歌榜',alias:'群猜歌周榜 / 猜歌周榜',
  desc:'本群本周猜歌小游戏排行',
  ex:'群猜歌榜'},
 {cmd:'群设置',alias:'大肥鹅群设置',
  desc:'查看本群设置；群主或管理员可开关群内猜歌与长图私聊',
  ex:'群设置  ｜  群设置 猜歌 关  ｜  群设置 长图私聊 开'},
 {cmd:'签到 / 打卡',alias:'每日签到',
  desc:'完成网站「活动与商店」的每日签到，随机获得企鹅币，群聊私聊均可；与网站共用每天一次的机会',
  ex:'签到  ｜  打卡'},
 {cmd:'绑定状态 / 解绑',alias:'账号管理',
  desc:'查看当前 QQ 是否已绑定，或解除当前 QQ 的绑定',
  ex:'绑定状态  ｜  解绑'}
];
// QQ「help」一图流的版面：先写想做什么，再给一条能直接照抄的指令。完整写法与别名在 /qq-bot 网页（上面的数组）。
// 每条指令开头的触发词画成色块；also 是第一条指令的同义触发词，画在旁边的色块里，写哪个都一样。
// ‹› 圈出的部分在图上带下划线，表示可以换成自己的内容。
// 每个触发词都必须能被 qq132Parse 识别，并且在群里不 @ 也能触发（tests/help-sheet.mjs 逐条校验）。
// 只放「第一步」指令：机器人回复里会告诉用户的后续指令（如传分后的「撤销传分」、退群榜后的「入群榜」）不放进来。
// 改动文字后按 scripts/subset-help-font.mjs 开头的说明重新裁剪字库。
// 顺序按新用户的使用过程排：不绑定就能用的在前，其次是绑定后最常用的，进阶功能靠后。
const QQ_HELP_SHEET={
 title:'大肥鹅指令表',
 hint:{group:'在群里直接发，没反应就先 @大肥鹅',direct:'直接把指令发给我就行'},
 howto:{
  title:'指令怎么写',
  parts:[['查歌','两种写法，选一个','cg'],['‹怒槌›','换成你要的歌'],['‹MAS›','难度，可不写']],
  note:['例：cg 怒槌 MAS','每部分空一格，带下划线的换成你自己的']
 },
 footer:'更多写法看 deepchuni.xyz/qq-bot',
 sections:[
  {title:'查歌',note:'不用绑定，现在就能发',rows:[
   {goal:'查一首歌',tip:'看定数、物量、收录版本，写别名也行',cmds:['查歌 ‹怒槌›'],also:['cg']},
   {goal:'看谱面图',tip:'歌名后面写难度：EXP、MAS、ULT、WE',cmds:['查歌 ‹怒槌› ‹MAS›'],also:['cg']},
   {goal:'忘了歌名',tip:'写记得的物量、分类、等级',cmds:['查歌 ‹2000› ‹原创› ‹紫14›'],also:['cg']},
   {goal:'看一个版本有哪些歌',cmds:['查歌 ‹origin›'],also:['cg']},
   {goal:'随机抽一首',cmds:['随机 ‹14+›'],also:['sj']}
  ]},
  {title:'我的成绩',note:'要先绑定',strip:['第一次用先绑定','打开 deepchuni.xyz/qq-bot，把绑定指令复制给我'],rows:[
   {goal:'我的 B50',tip:'改数字能看更多首，加「混合」不分新旧曲',cmds:['b50','b100','混合b50']},
   {goal:'我一首歌的成绩',cmds:['查分 ‹怒槌›'],also:['cf']},
   {goal:'刷新成绩',tip:'有几个数据源时，用切源换一个',cmds:['同步','切源 ‹水鱼›'],also:['刷新']},
   {goal:'我在一个等级打得怎样',tip:'加「已游玩」只看打过的',cmds:['分数 ‹14+›','fs ‹14+› 已游玩'],also:['fs']},
   {goal:'我的 OP 进度',tip:'可以按等级、版本、乐曲种类看',cmds:['我的OP','op ‹14+›','op ‹版本›']},
   {goal:'版本称号还差多少',cmds:['版本称号 ‹origin›'],also:['vt']},
   {goal:'按条件挑成绩',tip:'AJ、谱师名、寸、倒挂都可以写',cmds:['分表 ‹AJ50›','fb ‹小鸟游20›'],also:['fb']},
   {goal:'自己补一条成绩',tip:'只记在自己这里，不进榜单',cmds:['传分 ‹怒槌› ‹mas› ‹1010000›'],also:['update']}
  ]},
  {title:'定数和难度',note:'不用绑定',rows:[
   {goal:'看定数表',tip:'写等级，或者写一段定数',cmds:['定数 ‹14+›','ds ‹15.0-15.2›'],also:['ds']},
   {goal:'哪些谱容易 SSS+',tip:'SSS 写 sss，AJC 写 ajc，FC 写 fc',cmds:['鸟加率 ‹14.9›','aj ‹14.8›'],also:['sssp']},
   {goal:'大家的 B30 里都有什么',cmds:['B30采用率 ‹15›'],also:['采用率']},
   {goal:'看拟合定数',tip:'按大家的实际成绩推算出的定数',cmds:['定数 ‹15› 拟合'],also:['ds']}
  ]},
  {title:'玩一玩',note:'不用绑定，签到除外',strip:['怎么答题','发「猜 歌名」。要线索发「提示」，不玩了发「放弃」'],grid:true,rows:[
   {goal:'看曲绘猜歌',cmds:['猜歌'],also:['猜曲绘']},
   {goal:'看谱面猜歌',cmds:['看谱猜歌'],also:['chartle']},
   {goal:'翻字母猜歌',cmds:['开字母'],also:['字母猜歌']},
   {goal:'按属性线索猜歌',cmds:['wordle'],also:['属性猜歌']},
   {goal:'比哪首定数更高',cmds:['高低擂台']},
   {goal:'只猜一部分歌',cmds:['猜歌 ‹原创› ‹14+›']},
   {goal:'每天领企鹅币',cmds:['签到'],also:['打卡']},
   {goal:'给企鹅随机换装',cmds:['随机企鹅'],also:['企鹅换装']},
   {goal:'本周猜歌排行',cmds:['群猜歌榜']}
  ]},
  {title:'和群友一起',note:'在群里发，绑定后才会上榜',grid:true,rows:[
   {goal:'本群 Rating 排行',cmds:['群榜'],also:['内战榜']},
   {goal:'本群 OP 排行',cmds:['群op榜'],also:['群op']},
   {goal:'本群单曲排行',cmds:['群单曲 ‹怒槌›']},
   {goal:'和群友比成绩',cmds:['踩头 ‹@群友›'],also:['pk']},
   {goal:'不想上榜',cmds:['退群榜']},
   {goal:'管理员开关功能',cmds:['群设置']}
  ]},
  {title:'还可以加在后面',note:'前面空一格，可以加好几个',suffix:true,rows:[
   {goal:'换区服',tip:'国服、日服、国际服，也能连删除曲一起看',cmds:['ds 14+ ‹日服›','ds 14+ ‹含删除曲›']},
   {goal:'换版本',tip:'2026、mate、xvx、verse、lmn+',cmds:['b50 ‹mate›']},
   {goal:'只看几个难度',tip:'紫 MAS、黑 ULT、红 EXP，用加号连起来',cmds:['op 14+ ‹mas+ult›']},
   {goal:'换图片主题',tip:'xvx、mate、luminous、sun、new、paradiselost、crystal、amazon、star、air、origin、神秘',cmds:['b50 ‹主题:air›']}
  ]}
 ]
};
