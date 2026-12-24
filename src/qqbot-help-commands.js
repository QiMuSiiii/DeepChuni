// 大肥鹅指令说明的唯一数据源：QQ「help」一图流（qqbot-render150.js）与 /qq-bot 网页（qqbot132.js）共用。
// 先写想做什么（goal），再给能直接照抄的指令（cmds）。每条指令开头的触发词画成色块；also 是第一条指令的同义触发词，写哪个都一样。
// ‹› 圈出的部分带下划线，表示可以换成自己的内容。suffix 表示重点在后半句，不画触发词色块。
// words（其他同义触发词）、info（详细说明）、ex（更多例子）只在网页显示；third / wide 是图上占三分之一行或整行。
// 指令都必须能被 qq132Parse 识别，并且在群里不 @ 也能触发；必须先 @ 的写进 mention（tests/help-sheet.mjs 逐条校验）。
// 图上只放「第一步」指令：机器人回复里会告诉用户的后续指令（如传分后的「撤销传分」、退群榜后的「入群榜」）只写在 info / ex。
// 改动图上的文字后按 scripts/subset-help-font.mjs 开头的说明重新裁剪字库。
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
  {id:'song',title:'查歌',note:'不用绑定，现在就能发',rows:[
   {goal:'查一首歌',tip:'看定数、物量、收录版本',cmds:['查歌 ‹怒槌›'],also:['cg'],
    words:['搜歌'],info:'写曲名、别名或曲目编号都行。',ex:['cg 2339']},
   {goal:'看谱面图',tip:'写 EXP、MAS、ULT 或 WE',cmds:['查歌 ‹怒槌› ‹MAS›'],also:['cg'],
    words:['查谱'],ex:['cg 怒槌 EXP']},
   {goal:'忘了歌名',tip:'写记得的物量、分类、等级',cmds:['查歌 ‹2000› ‹原创› ‹紫14›'],also:['cg'],
    ex:['cg 2000 原创','cg 472 绿3','cg 原创 紫14']},
   {goal:'看一个版本有哪些歌',tip:'如 sun、verse',cmds:['查歌 ‹origin›'],also:['cg'],
    words:['版本曲目'],info:'按等级列出全部曲目，标出定数和 ULT。',ex:['查歌 crystal plus','查歌 x-verse','查歌 origin ULT']},
   {goal:'随机抽一首',cmds:['随机 ‹14+›'],also:['sj'],ex:['sj 14 mas+ult']},
   {goal:'直接问也行',cmds:['‹怒槌›是什么歌'],suffix:true}
  ]},
  {id:'score',title:'我的成绩',note:'要先绑定',strip:['第一次用先绑定','打开 deepchuni.xyz/qq-bot，把绑定指令复制给我'],rows:[
   {goal:'我的 B50',tip:'改数字看更多首，最多 200',cmds:['b50','b100'],info:'b50 是官方的 B30 + N20。',ex:['b40','b200 jp mate']},
   {goal:'换个算法排 B50',tip:'不分新旧曲，或按拟合定数',cmds:['混合b50','拟合b50'],
    info:'「混合b50」也能写 hb50，「拟合b50」也能写 nhb50。',ex:['混合b50 mate','拟合b50 站内']},
   {goal:'我一首歌的成绩',tip:'各难度的最高分',cmds:['查分 ‹怒槌›'],also:['cf'],ex:['cf 怒槌 MAS','cf 怒槌 mas+ult','查分 2339']},
   {goal:'我一个等级的成绩',tip:'加「已游玩」只看打过的',cmds:['分数 ‹14+›','fs ‹14+› 已游玩'],also:['fs'],words:['分数列表'],
    info:'用法和定数表一样，多显示你的成绩。加「全部」连没打过的一起看。',ex:['fs 15.0-15.2','fs 14+ 不分组 升序','fs 14+ 仅计入op']},
   {goal:'按拟合定数看成绩',cmds:['拟合分数 ‹14+›'],also:['拟合fs'],ex:['fs 15 拟合 站内']},
   {goal:'只看旧曲 30 首',cmds:['旧30'],also:['old30']},
   {goal:'按条件挑成绩',tip:'AJ、谱师名、寸、倒挂都行',cmds:['分表 ‹AJ50›','fb ‹小鸟游20›'],also:['fb'],words:['自定义分表'],
    info:'还支持名刀、1J、纯鸟和升序，最多 200 首。',ex:['fb 小鸟游20 升序','fb 323','fb 纯鸟','fb 倒挂']},
   {goal:'版本称号进度',tip:'也能写 legend、tribute、spirit',cmds:['版本称号 ‹origin›'],also:['vt'],words:['称号进度','牌子进度'],
    info:'只看一种就把「版本称号」换成 legend、tribute 或 spirit。legend 要全 AJ，tribute 要全 SSS，spirit 要全 S。达成的点亮，没达成的变灰。',ex:['legend verse','tribute sun+','spirit 失乐园 全难度']},
   {goal:'我的 OP 进度',tip:'写等级只看这个等级',cmds:['我的OP','op ‹14+›'],
    info:'进度条颜色：99.5 虹极、99 虹、97.5 白金、95 金。',ex:['op 14+ mas+ult','op 国际服']},
   {goal:'分类看 OP',tip:'也可以写等级、定数',cmds:['op ‹版本›','op ‹乐曲种类›'],words:['分类OP'],ex:['op 等级','分类OP 定数','op 版本 全谱']},
   {goal:'刷新成绩',cmds:['同步'],also:['刷新'],words:['sync'],info:'只刷新当前数据源；加「全部」刷新所有数据源。',ex:['同步 2','同步 全部']},
   {goal:'换数据源，合并成绩',cmds:['数据源','合并数据源'],info:'发「数据源」查看编号，再用「切源」换。只想这一次换，就在指令后面加「源:水鱼」。',
    ex:['切源 水鱼','切源 2','合并数据源 1+2','取消合并','b50 源:水鱼','b50 源:合并']},
   {goal:'自己补一条成绩',tip:'只记在自己这里，不进榜单',cmds:['传分 ‹怒槌› ‹mas› ‹1010000›'],also:['update'],
    info:'分数后面可以加 fc、aj、ajc、金fch、白金fch。',ex:['传分 祈 mas 1010000 ajc 白金fch','撤销传分 祈 mas']},
   {goal:'查看或解除绑定',tip:'群里解绑要 @大肥鹅',cmds:['绑定状态','解绑'],mention:['解绑']}
  ]},
  {id:'const',title:'定数和难度',note:'不用绑定，同分段除外',rows:[
   {goal:'看定数表',tip:'写等级，或者写一段定数',cmds:['定数 ‹14+›','ds ‹15.0-15.2›'],also:['ds'],words:['定数表'],ex:['ds 14.8','ds 14+ 不分组','ds 13 jp pl']},
   {goal:'看拟合定数',tip:'按大家的成绩推算',cmds:['定数 ‹15› 拟合'],also:['ds'],words:['拟合ds'],ex:['ds 15 拟合 站内']},
   {goal:'哪些谱容易 SSS+',tip:'也能查 sss、ss+、ss、s+',cmds:['鸟加率 ‹14.9›'],also:['sssp'],
    info:'默认国服，可以换日服、国际服。加「仅站内」「仅站外」分开看数据来源。sss 也能写「鸟率」，S 要写「s率」。',ex:['sssp 14.9 mas+ult','sss 15 日服','ss+ 14.9']},
   {goal:'哪些谱容易 AJ',tip:'也能查 ajc、fc',cmds:['AJ率 ‹14.8›'],also:['aj'],info:'加 asc 从最难的排起，图太长时加「2页」翻页。',ex:['aj 15.5 日服','ajc 15.2 jp','aj 14.8 cs asc 2页']},
   {goal:'大家的 B30 里都有什么',cmds:['B30采用率 ‹15›'],also:['采用率'],info:'按站内这个分段的总人数计算。',ex:['B30采用率 14+ 同分段']},
   {goal:'只和同分段的人比',tip:'要先绑定',cmds:['sssp ‹14.9› 同分段'],ex:['aj 14.8 同分段']}
  ]},
  {id:'play',title:'玩一玩',note:'不用绑定，签到除外',strip:['怎么答题','发「猜 歌名」。要线索发「提示」，不玩了发「放弃」'],cols:3,rows:[
   {goal:'看曲绘猜歌',cmds:['猜歌'],also:['猜曲绘'],info:'发「提示」放大视野。'},
   {goal:'看谱面猜歌',cmds:['看谱猜歌'],also:['chartle'],info:'发「提示」加 2 小节，发「换一段」重抽。',ex:['看谱猜歌 东方 14.0-14.9']},
   {goal:'翻字母猜歌',cmds:['开字母'],also:['字母猜歌'],info:'发「开 a」翻开一个字母，发「猜 1 歌名」作答。'},
   {goal:'按属性线索猜歌',cmds:['wordle'],also:['属性猜歌'],info:'共 8 轮，每轮给 6 条属性线索。'},
   {goal:'比哪首定数更高',cmds:['高低擂台'],info:'发「高」「相等」「低」。也能比物量、BPM、年代。',ex:['高低擂台 物量','高低擂台 偏难']},
   {goal:'只猜一部分歌',cmds:['猜歌 ‹原创› ‹14+›'],info:'等级、定数、乐曲种类、版本、区服、黑谱都能写，几种玩法通用。'},
   {goal:'看全部玩法',cmds:['小游戏']},
   {goal:'每天领企鹅币',cmds:['签到'],also:['打卡'],info:'要先绑定。数额随机，和网站「活动与商店」共用每天一次的机会。'},
   {goal:'给企鹅随机换装',cmds:['随机企鹅'],also:['企鹅换装'],ex:['随机企鹅 主题:神秘']}
  ]},
  {id:'group',title:'和群友一起',note:'在群里发，绑定后才会上榜',cols:3,rows:[
   {goal:'本群 Rating、OP 排行',cmds:['群榜','群op榜'],info:'绑定的群友在群里发过查分指令就会上榜。',ex:['群榜 jp']},
   {goal:'本群单曲排行',cmds:['群单曲 ‹怒槌›'],words:['群曲榜'],ex:['群单曲 怒槌 黑']},
   {goal:'和群友比成绩',cmds:['踩头 ‹@群友›'],also:['pk'],info:'也可以写群友昵称，后面能加等级。',ex:['踩头 @群友 14+','踩头 昵称 14+']},
   {goal:'本周猜歌排行',cmds:['群猜歌榜'],words:['猜歌周榜']},
   {goal:'不想上榜',cmds:['退群榜'],info:'退出后也不会出现在踩头里，随时可以重新加入。',ex:['入群榜']},
   {goal:'管理员开关功能',cmds:['群设置'],info:'群主或管理员可以开关猜歌、长图私聊。',ex:['群设置 猜歌 关','群设置 长图私聊 开']}
  ]},
  {id:'extra',title:'还可以加在后面',note:'前面空一格，可以加好几个',suffix:true,rows:[
   {goal:'换区服',tip:'国服、日服、国际服',cmds:['ds 14+ ‹日服›'],info:'也能写 cn、jp、intl。'},
   {goal:'换版本',tip:'2026、mate、xvx、verse、lmn+',cmds:['b50 ‹mate›'],info:'国服默认 2027，日服默认 mate。'},
   {goal:'只看几个难度',tip:'紫 MAS、黑 ULT、红 EXP',cmds:['op 14+ ‹mas+ult›'],info:'还有绿 BAS、黄 ADV。用加号连起来，也能连写颜色，如「紫黑」。'},
   {goal:'连删除曲一起看',tip:'后一条发一次就一直有效',cmds:['ds 14+ ‹含删除曲›','‹默认含删除曲 开›'],info:'也能写 cn_all、jp_all、intl_all。',ex:['默认含删除曲 关']},
   {goal:'从低到高排',cmds:['fs 14+ ‹升序›'],info:'也能写 asc。',third:true},
   {goal:'OP 算上全部谱面',cmds:['op 14+ ‹全谱›'],third:true},
   {goal:'不按定数分组',cmds:['ds 14+ ‹不分组›'],third:true},
   {goal:'换图片主题',tip:'xvx、mate、luminous、sun、new、paradiselost、crystal、amazon、star、air、origin、神秘',cmds:['b50 ‹主题:air›'],wide:true}
  ]}
 ]
};
// 拆开一条指令：trigger 是触发词，args 是其余部分（slot 为可替换的内容）。
function qqHelpSplit(cmd,suffix=false){
 const trigger=suffix?'':cmd.match(/^[^ ‹]+/)?.[0]||'',rest=cmd.slice(trigger.length);
 const args=rest.trim().split(/(‹[^›]+›)/).filter(Boolean).map(part=>part.startsWith('‹')?{text:part.slice(1,-1),slot:true}:{text:part,slot:false});
 return {trigger,args};
}
const qqHelpPlain=cmd=>cmd.replace(/[‹›]/g,'');
