// Pure CHUNITHM calculations. Values remain unrounded until display.
function chartKey(r){return `${r.id}:${r.level_index??r.difficulty}`;}
function canonicalConstantVersion151(version){
 const v=Number(version);
 if(v===24527)return 24500;
 if(v===23026)return 23000;
 return v;
}
// ── Game versions & per-server rules: single source of truth (verified 2026-12-10) ──
// label = short display name; code = compact tag; aliases = lower-case lookup keys.
// launched = first day in arcades: the Japanese launch, or the Chinese one for entries with baseVersion (their constants
// come from baseVersion, but 中二节奏2027 opened after the Japanese MATE). Checked on 2026-12-23: SEGA notices from
// AMAZON on and the official 中二节奏2026 video; ORIGIN–STAR PLUS notices are offline, 中二节奏2027 rests on song dates.
const CONSTANT_VERSIONS=[
 {version:10000,title:'CHUNITHM',label:'ORIGIN',code:'ORI',launched:'2015-07-16',aliases:['origin','ori','无印','無印','chunithm','初代','chuni']},
 {version:10500,title:'CHUNITHM PLUS',label:'ORIGIN PLUS',code:'ORI+',launched:'2016-02-04',aliases:['origin plus','origin+','ori+','chunithm plus','chuni+','无印+','無印+','chunithmplus','plus','originplus','chunithm+','无印plus','無印plus']},
 {version:11000,title:'CHUNITHM AIR',label:'AIR',code:'AIR',launched:'2016-08-25',aliases:['air']},
 {version:11500,title:'CHUNITHM AIR PLUS',label:'AIR PLUS',code:'AIR+',launched:'2017-02-09',aliases:['air plus','air+','airplus']},
 {version:12000,title:'CHUNITHM STAR',label:'STAR',code:'STAR',launched:'2017-08-24',aliases:['star']},
 {version:12500,title:'CHUNITHM STAR PLUS',label:'STAR PLUS',code:'STAR+',launched:'2018-03-08',aliases:['star plus','star+','starplus']},
 {version:13000,title:'CHUNITHM AMAZON',label:'AMAZON',code:'AMZ',launched:'2018-10-25',aliases:['amazon','amz','ama']},
 {version:13500,title:'CHUNITHM AMAZON PLUS',label:'AMAZON PLUS',code:'AMZ+',launched:'2019-04-11',aliases:['amazon plus','amazon+','amz+','ama+','amap','amazonplus']},
 {version:14000,title:'CHUNITHM CRYSTAL',label:'CRYSTAL',code:'CRYS',launched:'2019-10-24',aliases:['crystal','crys','cry','水晶']},
 {version:14500,title:'CHUNITHM CRYSTAL PLUS',label:'CRYSTAL PLUS',code:'CRYS+',launched:'2020-07-16',aliases:['crystal plus','crystal+','crys+','cry+','cryp','crystalplus','水晶+']},
 {version:15000,title:'CHUNITHM PARADISE',label:'PARADISE',code:'PARA',launched:'2021-01-21',aliases:['paradise','para','乐园']},
 {version:15500,title:'CHUNITHM PARADISE LOST',label:'PARADISE LOST',code:'PL',launched:'2021-05-13',aliases:['paradise lost','paradiselost','paradise+','pl','失乐园']},
 {version:20000,title:'CHUNITHM NEW',label:'NEW',code:'NEW',launched:'2021-11-04',aliases:['new']},
 {version:20500,title:'CHUNITHM NEW PLUS',label:'NEW PLUS',code:'NEW+',launched:'2022-04-14',aliases:['new plus','new+','newplus']},
 {version:21000,title:'CHUNITHM SUN',label:'SUN',code:'SUN',launched:'2022-10-13',aliases:['sun']},
 {version:21500,title:'CHUNITHM SUN PLUS',label:'SUN PLUS',code:'SUN+',launched:'2023-05-11',aliases:['sun plus','sun+','sunplus']},
 {version:22000,title:'CHUNITHM LUMINOUS',label:'LUMINOUS',code:'LMN',launched:'2023-12-14',aliases:['luminous','lmn']},
 {version:22500,title:'CHUNITHM LUMINOUS PLUS',label:'LUMINOUS PLUS',code:'LMN+',launched:'2024-06-20',aliases:['luminous plus','luminous+','luminousplus','lmn+','lmnp']},
 {version:23000,title:'CHUNITHM VERSE',label:'VERSE',code:'VERSE',launched:'2024-12-12',aliases:['verse','vrs']},
 {version:24000,title:'CHUNITHM X-VERSE',label:'X-VERSE',code:'XV',launched:'2025-07-16',aliases:['x-verse','xverse','xv']},
 {version:24500,title:'CHUNITHM X-VERSE-X',label:'X-VERSE-X',code:'XVX',launched:'2025-12-11',aliases:['x-verse-x','xversex','xvx']},
 {version:25000,title:'CHUNITHM MATE',label:'MATE',code:'MATE',launched:'2026-07-02',aliases:['mate']},
 {version:25500,title:'CHUNITHM MATE PLUS',label:'MATE PLUS',code:'MATE+',launched:'2026-12-10',aliases:['mate plus','mate+','mateplus']},
 {version:23026,title:'中二节奏2026',label:'中二节奏2026',code:'CN2026',launched:'2025-09-16',baseVersion:23000,aliases:['中二节奏2026','2026','cn2026']},
 {version:24527,title:'中二节奏2027',label:'中二节奏2027',code:'CN2027',launched:'2026-09-10',baseVersion:24500,aliases:['中二节奏2027','2027','cn2027']}
];
// The game version a private server names, as 2.27.00: the newest known one up to it. Private servers update on days of their own.
function gameVersionOf(rom){
 const m=/^(\d{1,2})\.(\d\d)(?:\.|$)/.exec(typeof rom==='string'?rom:''),n=m?m[1]*10000+m[2]*100:0;
 return CONSTANT_VERSIONS.findLast(v=>!v.baseVersion&&v.version<=n&&n-v.version<500)?.version||0;
}
// When each version was first seen, oldest first, out of [time, version] pairs in any order.
function risingVersions(seen){
 let last=0;
 return seen.toSorted((a,b)=>a[0]-b[0]||a[1]-b[1]).filter(([,version])=>version>last&&(last=version));
}
const RESERVED_GAME_VERSIONS=[];
const GAME_VERSION_BY_NUMBER=new Map(CONSTANT_VERSIONS.map(v=>[v.version,v]));
function gameVersionInfo(version){return GAME_VERSION_BY_NUMBER.get(Number(version))||null;}
function gameVersionLabel(version,fallback=''){const v=gameVersionInfo(version);return v?v.label:(fallback||String(version??''));}
function gameVersionCode(version,fallback=''){const v=gameVersionInfo(version);return v?v.code:(fallback||String(version??''));}
function findGameVersionByAlias(text){
 const t=String(text||'').trim().toLowerCase();
 if(!t)return null;
 return CONSTANT_VERSIONS.find(v=>v.label.toLowerCase()===t||v.code.toLowerCase()===t||v.aliases.includes(t))?.version??null;
}
// Current game version and rules per server. Possession thresholds: CN keeps the pre-MATE
// table (confirmed by the site owner); International runs CHUNITHM Mate (2026-10-22) and JP
// runs Mate (PLUS), both using the relaxed MATE table. Release timing: CN 07:00 UTC+8,
// International 07:00 JST; JP data cannot track the official rollout and applies on import.
// ── Where a score comes from: one short name for each source, the same everywhere ──
const SERVER_NAMES={cn:'国服',intl:'国际服',jp:'日服',rinnet:'RinNET',munet:'MuNET',shironet:'ShiroNet'};
// What a view that is a file by itself is called: the player's name in it says nothing between the names of servers.
const fileViewName=(name,files)=>files>1&&name?'文件 · '+name:'文件';
const SOURCE_NAMES={lxns:'落雪',fish:'水鱼',direct:'直连',rinnet:'RinNET',munet:'MuNET',shironet:'ShiroNet'};
// A file keeps the name of where it was exported and is marked as a file. `file`: an import, whatever its provider says.
function sourceMark({provider,server,file}={}){
 const fromFile=file===true||['csv','json','chusan'].includes(provider),known=SOURCE_NAMES[provider]||(fromFile?SERVER_NAMES[server]:'');
 return {name:known||(fromFile?'文件':'数据源'),file:fromFile&&!!known,title:fromFile?(known?`来自导入的 ${known} 文件`:'来自导入的文件'):`数据来源：${known||'未知'}`};
}
const REGION_PROFILES={
 cn:{base:'cn',label:'国服',defaultVersion:24527,possessionRules:'pre-mate',release:{time:'07:00:00',offset:'+08:00'}},
 intl:{base:'intl',label:'国际服',defaultVersion:25000,possessionRules:'mate',release:{time:'07:00:00',offset:'+09:00'}},
 jp:{base:'jp',label:'日服',defaultVersion:25500,possessionRules:'mate',release:null}
};
function regionProfile(region){return REGION_PROFILES[parseLibraryRegion164(region).base]||REGION_PROFILES.cn;}
function defaultConstantVersion(region){return regionProfile(region).defaultVersion;}
// Theoretical OP of one chart: AJC (1,010,000) = (constant + 3) × 5.
function chartMaxOp(constant){const c=Number(constant);return constant!=null&&Number.isFinite(c)?(c+3)*5:null;}
// Official OVER POWER % colour bands (CHUNITHM-NET / in-game folders): 白 <70, 銀 70, 金 80, 鉑 90, 虹 95.
function opPctTier(pct){if(!Number.isFinite(pct))return 'white';if(pct>=95)return 'rainbow';if(pct>=90)return 'platina';if(pct>=80)return 'gold';if(pct>=70)return 'silver';return 'white';}
// Score rank thresholds (single table for every renderer).
const GRADE_TABLE=[
 {id:'sssp',min:1009000,label:'SSS+'},{id:'sss',min:1007500,label:'SSS'},{id:'ssp',min:1005000,label:'SS+'},
 {id:'ss',min:1000000,label:'SS'},{id:'sp',min:990000,label:'S+'},{id:'s',min:975000,label:'S'},
 {id:'aaa',min:950000,label:'AAA'},{id:'aa',min:925000,label:'AA'},{id:'a',min:900000,label:'A'},
 {id:'bbb',min:800000,label:'BBB'},{id:'bb',min:700000,label:'BB'},{id:'b',min:600000,label:'B'},
 {id:'c',min:500000,label:'C'},{id:'d',min:0,label:'D'}
];
const GAME_SERVERS=['cn','intl','jp','rinnet','munet','shironet'];
function sourceServer(s){
 const provider=s?.provider||s?.mode;
 if(['rinnet','munet','shironet'].includes(provider))return provider;
 if(['lxns','fish'].includes(provider))return 'cn';
 const obj=value=>{try{return typeof value==='string'?JSON.parse(value):value;}catch{return null;}};
 if(provider==='direct'){
  const catalog=String(s.jsonCatalog||s.meta?.jsonCatalog||obj(s.summary_meta)?.jsonCatalog||'');
  return catalog.startsWith('jp')?'jp':catalog.startsWith('intl')?'intl':'cn';
 }
 if(provider==='csv'||provider==='json'){
  const server=s.server||obj(s.preferences)?._server;
  return GAME_SERVERS.includes(server)?server:null;
 }
 return null;
}

// FULL CHAIN tiers (no effect on Rating / OP). Identifiers follow LXNS and the CHUNITHM-NET icon
// names (LXNS FullChainType: fullchain = 铂, fullchain2 = 金). 虹 rainbow exists only on JP Mate PLUS
// (2026-12-10; own AJ while an equal/higher-difficulty partner also AJs), not on CN or International.
// LXNS has no rainbow value yet: 'fullchainrainbow' is reserved and only kept when a source states it.
const FULL_CHAIN_ORDER=['fullchain2','fullchain','fullchainrainbow'];
const FULL_CHAIN_LABELS={fullchain2:'金',fullchain:'铂',fullchainrainbow:'虹'};
function chainRank(value){return FULL_CHAIN_ORDER.indexOf(value)+1;}
function isFullChain(value){return FULL_CHAIN_ORDER.includes(value);}
function betterChain(a,b){return chainRank(b)>chainRank(a)?(b||null):(a||null);}
function gradeOf(score){const s=Number(score);if(!Number.isFinite(s))return null;return GRADE_TABLE.find(g=>s>=g.min)||GRADE_TABLE[GRADE_TABLE.length-1];}
function gradeLabel(score,fallback='—'){return gradeOf(score)?.label||fallback;}
function isEarlyHistoricalConstant(version){return [10000,10500,11000,11500,12000,12500,13000,13500,14000,14500,15000,15500,20000,20500,21000,21500].includes(canonicalConstantVersion151(version));}
// Constant table and NEW pool are separate:
// - 中二节奏2027 (24527): XVX constants (24500), NEW 20 = XV + XVX ([24000, 24500]), others = OLD 30.
// - 中二节奏2026 (23026): VERSE constants (23000), NEW 20 = LMNP + VERSE ([22500, 23000]), others = OLD 30.
// - X-VERSE (24000), X-VERSE-X (24500), VERSE (23000), MATE (25000), etc.: JP-style single-version NEW 20 & calculation.
function ratingScope(region,version=24527){
 const selected=Number(version);
 if(selected===24527)return {version:24500,selectedVersion:24527,newVersions:[24000,24500],legacy:false,newLabel:'XV＋XVX'};
 if(selected===23026)return {version:23000,selectedVersion:23026,newVersions:[22500,23000],legacy:false,newLabel:'LMNP＋VERSE'};
 const legacy=selected<23000;
 const newVersions=legacy?[]:[selected];
 return {version:selected,selectedVersion:selected,newVersions,legacy,newLabel:legacy?'':gameVersionCode(selected,'')};
}
// Old-song newly added ULTIMA charts follow the song's original version for B30/N20 pool membership.
function ratingPoolVersion127(r){
 const d=r?.level_index??r?.difficulty;
 return d===4?(r.songVersion??r.version??r.chartVersion):(r.chartVersion??r.version);
}
function bestSelection(all,official,version,newVersions){
 if(official&&Array.isArray(official.bests)&&Array.isArray(official.new_bests))return {bests:official.bests,new_bests:official.new_bests,selections:Array.isArray(official.selections)?official.selections:[],official:true};
 const selected=Number(version);
 if(!newVersions||!newVersions.length)newVersions=[selected];
 const floorUnits=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const sorted=all.filter(r=>r.played&&Number.isFinite(r.score)&&Number.isFinite(r.rating)&&(r.chartVersion??r.version)<=selected).sort((a,b)=>floorUnits(b.rating)-floorUnits(a.rating)||b.rating-a.rating||b.score-a.score);
 const legacy=selected<23000;
 const isNew=r=>newVersions.includes(ratingPoolVersion127(r));
 const old=legacy?sorted:sorted.filter(r=>!isNew(r)),fresh=legacy?[]:sorted.filter(isNew);
 const capBonus=typeof ratingCapBonus120==='function'?ratingCapBonus120(selected):(selected>0&&selected<20000?2:2.15);
 const capScore=typeof ratingCapScore120==='function'?ratingCapScore120(selected):(selected>0&&selected<20000?1007500:1009000);
 return {bests:old.slice(0,30),new_bests:fresh.slice(0,20),selections:old.slice(30).filter(r=>r.score<capScore&&floorUnits(r.constant+capBonus)>floorUnits(old[29]?.rating??0)).slice(0,10),official:false};
}
function profileRating(all,version,newVersions){
 const legacy=Number(version)<23000;
 const {bests,new_bests}=bestSelection(all,null,version,newVersions);
 // A legacy Recent 10 cannot be reconstructed from a best-score export.
 const count=bests.length+new_bests.length,denom=legacy?30:50;
 const floorUnits=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const totalUnits=[...bests,...new_bests].reduce((sum,r)=>sum+floorUnits(r.rating),0);
 const value=count?totalUnits/(denom*100):null;
 return {value,legacy,oldCount:bests.length,newCount:new_bests.length,totalUnits};
}
function nationalProfileRating(all,version=24527){const scope=ratingScope('cn',version);return profileRating(all,scope.version,scope.newVersions);}
function scoreToReach(constant,target,type='rating',combo='',version){
 if(!Number.isFinite(constant)||!Number.isFinite(target))return null;
 const fn=type==='op'?s=>power(constant,s,s===1010000?'alljusticecritical':combo):s=>rating(constant,s,version);
 if(target>fn(1010000)+1e-9)return null;
 let lo=0,hi=1010000;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(fn(mid)+1e-10>=target)hi=mid;else lo=mid+1;}return lo;
}
function trophyProgress(trophy,all){
 const map=all instanceof Map?all:new Map(all.map(r=>[chartKey(r),r]));let total=0,complete=0,unknown=0;const missing=[];
 const threshold={s:975000,sp:990000,ss:1000000,ssp:1005000,sss:1007500,sssp:1009000};
 for(const rule of trophy.required||[])for(const song of rule.songs||[])for(const difficulty of rule.difficulties||[]){
  const r=map.get(`${song.id}:${difficulty}`);total++;let success=false;
  if(rule.full_combo)success=rule.full_combo==='alljustice'?!!r&&aj(r):rule.full_combo==='fullcombo'?!!r&&fc(r):r?.full_combo===rule.full_combo;
  else if(rule.rank){const min=threshold[rule.rank];success=!!r&&(r.score==null?(threshold[r.rank]||0)>=min:r.score>=min);}
  if(success)complete++;else{if(r?.played&&r.score===null&&!r.rank)unknown++;missing.push({id:song.id,title:song.title,level_index:difficulty});}
 }
 return {total,complete,unknown,missing,achieved:total>0&&complete===total};
}
function normalizedAliasText(value){return String(value||'').normalize('NFKC').toLowerCase().replace(/[\s·・_\-]/g,'');}
const KANJI_SIMP173=(()=>{
 const pairs='櫻樱桜樱龍龙竜龙劍剑剣剑惡恶悪恶樂乐楽乐邊边辺边澤泽沢泽聲声夢梦愛爱戀恋國国發发発发髪发髮发變变変变點点極极終终體体審审紅红黒黑蒼苍藍蓝銀银鐵铁鉄铁風风雲云電电無无絕绝絶绝華华響响擊击撃击戰战戦战轉转転转輪轮迴回廻回歸归帰归飛飞鳥鸟雙双獨独雜杂雑杂亂乱滅灭壊坏壞坏聖圣靈灵霊灵東东亞亚亜亚實实実实時时間间開开關关関关門门問问題题聽听聴听見见觀观観观覺觉覚觉語语說说説说話话讀读読读詩诗戲戏戯戏劇剧畫画書书寫写眞真僞伪偽伪鏡镜鐘钟鈴铃鍵键鎖锁鋼钢銅铜飾饰顏颜顔颜頭头頸颈齒齿歯齿淚泪涙泪淵渊淺浅滿满満满漢汉溫温燈灯燒烧焼烧熱热燭烛煙烟爐炉爭争為为號号蟲虫螢萤蛍萤蟻蚁蝕蚀衛卫裝装裏里裡里複复制製規规視视親亲計计記记許许設设証证證证評评詞词試试誠诚誓誓誕诞誘诱調调談谈謀谋謎谜謙谦講讲謝谢謠谣謡谣護护譽誉讓让譲让讚赞讃赞貝贝負负財财貧贫貨货責责貴贵買买費费賀贺資资賞赏賢贤賣卖売卖質质賴赖頼赖賺赚賽赛贈赠贊赞贏赢跡迹躍跃軀躯車车軌轨軍军軟软輕轻軽轻較较載载輝辉輩辈輸输轟轰辭辞農农還还這这連连進进遊游運运過过達达違违遙遥遠远適适選选遺遗遼辽邁迈遷迁遲迟遅迟鄉乡郷乡鄰邻酔醉醜丑醫医釋释釈释長长閃闪閉闭閑闲閒闲閣阁閱阅閲阅閻阎闇暗隊队階阶際际隱隐隠隐隻只難难離离霧雾覇霸靜静頁页頂顶項项順顺須须預预頑顽頒颁頓顿領领頰颊頻频顆颗額额願愿顛颠類类顧顾顫颤顯显顕显颯飒颶飓飄飘飢饥飯饭飲饮飽饱養养餘余館馆馬马馭驭馳驰驅驱駆驱駐驻駕驾駒驹騎骑騙骗騷骚騒骚驗验験验驚惊驛驿駅驿驟骤鬥斗闘斗鬧闹鬱郁魚鱼鮮鲜鯨鲸鳴鸣鳳凤鴉鸦鴨鸭鴻鸿鴿鸽鵝鹅鶴鹤鷹鹰麗丽麥麦麵面黃黄黨党齊齐斉齐齋斋斎斋齡龄齢龄龜龟亀龟呪咒唄呗暁晓曉晓暦历曆历殘残気气氣气浄净淨净獣兽獸兽畳叠県县砕碎禮礼禪禅禍祸稱称穩稳競竞筆笔節节籃篮籠笼紋纹納纳純纯紙纸級级紛纷紡纺細细紳绅紹绍紺绀組组絆绊経经經经結结絞绞絡络給给統统絵绘繪绘絹绢継继繼继続续續续維维綱纲網网綴缀綻绽綜综綠绿緑绿緒绪線线締缔編编緩缓緯纬練练縁缘緣缘縄绳繩绳縛缚縦纵縱纵縫缝縮缩績绩繊纤纖纤織织繞绕繭茧罰罚羅罗義义聞闻聯联聰聪職职脈脉脳脑腦脑腳脚脫脱腸肠騰腾臓脏臟脏臨临興兴舉举舊旧艦舰艶艳艷艳葉叶蓮莲薔蔷薬药藥药蘇苏蘭兰処处處处虛虚衆众衝冲襲袭觸触訳译譯译訴诉詠咏詳详誇夸認认誤误誰谁論论諸诸諦谛議议嵐岚楓枫緋绯綺绮絢绚墮堕墜坠熾炽燼烬煉炼錬炼獄狱慟恸嘆叹嘯啸嗚呜喚唤啞哑啓启啟启喪丧厳严嚴严産产產产億亿僅仅僕仆従从從从倉仓儀仪們们価价價价優优會会傘伞偉伟伝传傳传傷伤倫伦傭佣俠侠侶侣偵侦側侧僑侨儉俭債债傾倾儲储児儿兒儿兌兑內内岡冈冊册決决況况凍冻淒凄準准涼凉減减湊凑凜凛幾几憑凭凱凯鑿凿劃划劉刘則则剛刚創创刪删別别剤剂劑剂剝剥勧劝勸劝辦办務务動动勵励勁劲労劳勞劳勢势勲勋勳勋勻匀匯汇區区協协単单單单盧卢卻却廠厂庁厅廳厅歴历歷历厲厉圧压壓压厭厌廁厕廂厢廈厦廚厨參参敘叙嘰叽嚇吓呂吕嗎吗噸吨吳吴吶呐嘔呕員员週周嘩哗喲哟囉啰噴喷噓嘘囑嘱囂嚣団团團团園园囲围圍围図图圖图円圆圓圆場场塊块堅坚壇坛塁垒壘垒墾垦墊垫牆墙増增夠够夾夹奪夺奮奋奨奖獎奖奧奥妝妆婦妇媽妈嫵妩嬌娇娯娱娛娱嬰婴孫孙學学寧宁寶宝寵宠憲宪寬宽賓宾寢寝対对對对尋寻導导壽寿將将爾尔塵尘堯尧盡尽層层屆届屬属屢屡嶼屿歳岁歲岁豈岂島岛巖岩嶺岭嶽岳峽峡峯峰巔巅幣币帥帅師师帳帐簾帘幟帜帯带帶带幀帧幫帮幹干並并広广廣广荘庄莊庄慶庆応应應应廟庙龐庞廃废廢废異异棄弃張张彌弥彎弯弾弹彈弹強强當当録录錄录徹彻徵征徑径禦御憶忆憂忧懐怀懷怀態态慫怂憐怜総总總总懇恳悩恼惱恼懸悬懼惧慘惨懲惩憊惫愜惬慚惭慣惯憤愤懾慑戶户撲扑執执掃扫揚扬擾扰撫抚拋抛報报擬拟攏拢揀拣擁拥攔拦擰拧撥拨択择擇择摯挚撾挝挾挟撓挠擋挡掙挣擠挤揮挥損损換换拠据據据擺摆揺摇搖摇攤摊撐撑擔担攢攒敵敌斂敛數数斬斩斷断曠旷晝昼晉晋曬晒暈晕暫暂朧胧術术機机殺杀権权權权條条來来楊杨構构槍枪標标棧栈棟栋欄栏樹树棲栖様样樣样検检檢检業业樓楼栄荣榮荣橫横歓欢歡欢歐欧慾欲殲歼殞陨殤伤殯殡毀毁畢毕氫氢汚污湯汤洶汹沒没滄沧溝沟滬沪潔洁灑洒窪洼濁浊測测済济濟济瀏浏渾浑濃浓塗涂湧涌濤涛漲涨漣涟渦涡滌涤潤润澗涧渋涩澀涩漸渐漁渔滲渗灣湾濕湿潰溃濺溅滯滞濾滤濫滥浜滨濱滨灘滩滾滚瀕濒災灾燦灿砲炮爍烁爛烂煩烦煥焕燜焖焔焰燻熏犠牺犧牺狀状猶犹狹狭獅狮猟猎獵猎貓猫獻献獲获瑪玛環环現现瑣琐瓊琼暢畅療疗瘋疯癡痴痺痹癱瘫癮瘾皚皑皺皱監监蓋盖盜盗盤盘睜睁矯矫鉱矿礦矿碼码磚砖礎础碩硕確确礙碍禱祷種种稅税積积穎颖窮穷竊窃竄窜窩窝窺窥簡简籌筹籍籍簽签粵粤係系繫系';
 const map=Object.create(null);
 for(let i=0;i+1<pairs.length;i+=2)map[pairs[i]]=pairs[i+1];
 return map;
})();
function searchNorm173(value){
 const folded=String(value??'').normalize('NFKC').toLowerCase()
  .replace(/[\u4e00-\u9fff]/g,ch=>KANJI_SIMP173[ch]||ch)
  .replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60));
 const stripped=folded.replace(/[\s\p{P}\p{S}]+/gu,'');
 return stripped||folded.replace(/\s+/g,'');
}
function searchTokens173(raw){
 return String(raw??'').trim().split(/[\s\u3000]+/).map(searchNorm173).filter(Boolean);
}
function bestMatchedAlias173(aliases,rawQuery,pinyinList){
 const list=Array.isArray(aliases)?aliases:[];
 if(!list.length)return '';
 const q=searchNorm173(rawQuery);
 if(!q)return list[0]||'';
 let best='',bestScore=0;
 for(const a of list){
  const an=searchNorm173(a);
  if(!an)continue;
  const sc=an===q?100:an.startsWith(q)?80:an.includes(q)?60:0;
  if(sc>bestScore){bestScore=sc;best=a;if(sc===100)break;}
 }
 if(best)return best;
 if(/^[a-z0-9]+$/i.test(q)&&Array.isArray(pinyinList)&&pinyinList.length&&globalThis.pinyinPro?.pinyin){
  for(const a of list){
   const simp=String(a||'').replace(/[\u4e00-\u9fff]/g,ch=>KANJI_SIMP173[ch]||ch);
   if(!/[\u4e00-\u9fff]/.test(simp))continue;
   const han=simp.replace(/[^\u4e00-\u9fff]+/g,' ').trim();
   if(!han)continue;
   const full=globalThis.pinyinPro.pinyin(han,{toneType:'none',nonZh:'removed'}).toLowerCase().replace(/[^a-z]+/g,'');
   const first=globalThis.pinyinPro.pinyin(han,{pattern:'first',toneType:'none',nonZh:'removed'}).toLowerCase().replace(/[^a-z]+/g,'');
   if(full===q||first===q||full.startsWith(q)||first.startsWith(q)||full.includes(q))return a;
  }
 }
 return list[0]||'';
}
function constantComparison(before,after,scores){
 const flatten=c=>new Map((c.songs||[]).flatMap(s=>(s.difficulties||[]).filter(d=>d.difficulty<5).map(d=>[`${s.id}:${d.difficulty}`,{id:s.id,title:s.title,difficulty:d.difficulty,constant:d.level_value,level:d.level}])));
 const old=flatten(before),latest=flatten(after),map=new Map(scores.map(r=>[chartKey(r),r])),bv=before?.meta?.version,av=after?.meta?.version;
 return [...new Set([...old.keys(),...latest.keys()])].map(k=>{const a=old.get(k),b=latest.get(k),score=map.get(k)?.score;return {key:k,...(b||a),before:a?.constant??null,after:b?.constant??null,delta:a&&b?b.constant-a.constant:null,score:score??null,ratingBefore:Number.isFinite(score)&&a?rating(a.constant,score,bv):null,ratingAfter:Number.isFinite(score)&&b?rating(b.constant,score,av):null,status:!a?'新增':!b?'移除':'保留'};}).filter(r=>r.before!==r.after);
}

// Unknown values stay last in both directions; comparisons never coerce null to zero.
function compareSortValues(a,b,direction='desc'){
 const valid=v=>v!==null&&v!==undefined&&(typeof v!=='number'||Number.isFinite(v));
 const av=valid(a),bv=valid(b);if(!av||!bv)return av?-1:bv?1:0;
 const delta=typeof a==='string'?(compareSortValues.collator ||= new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'})).compare(a,String(b)):a-b;
 return (direction==='asc'?1:-1)*delta;
}
function compareScoreRows(a,b,field,direction='desc'){
 const value=r=>field==='op_value'?(r.played===false||r.level_index===5||!Number.isFinite(r.op)?null:r.op):field==='op'?(Number.isFinite(r.op)&&Number.isFinite(r.maxOp)&&r.maxOp>0?r.op/r.maxOp:null):field==='level'?(Number.isFinite(parseFloat(r.level))?parseFloat(r.level)+(String(r.level).includes('+')?.5:0):null):r[field];
 return compareSortValues(value(a),value(b),direction)||compareSortValues(a.constant,b.constant,'desc')||(compareScoreRows.idCollator ||= new Intl.Collator('en',{numeric:true})).compare(String(a.id),String(b.id))||(b.level_index??0)-(a.level_index??0);
}

const AUTO_UNLOCK_MIN_SCORE180=950000;
// Catalog release schedule: data lives in src/releases.json (scripts/compose.mjs injects it
// here). CN / International releases go live at 07:00 local time on their date (REGION_PROFILES
// release); before that they may be visible from `visibleFrom` but stay hard-locked out of
// OP / Rating / boards. Japan has no fixed time: its data applies as soon as it is imported.
const RELEASE_SCHEDULE_DATA=/*@releases.json*/{releases:[]};
const MP_GAMES_PREVIEW_HOSTS189=new Set(['deepchuni.xyz','www.deepchuni.xyz','deepchuni.qimusi.workers.dev','127.0.0.1','localhost']);
function isMultiplayerGamesEnabled189(){
 return true;
}
// Go-live time of a catalog date in a region (ms). -Infinity = already live / no fixed time.
function regionReleaseTime(date,region='cn'){
 if(!date||typeof date!=='string')return -Infinity;
 const rel=regionProfile(region).release;
 if(!rel)return -Infinity;
 const t=Date.parse(date.slice(0,10)+'T'+rel.time+rel.offset);
 return Number.isFinite(t)?t:-Infinity;
}
const RELEASE_SCHEDULE=(RELEASE_SCHEDULE_DATA.releases||[]).map(r=>{
 const region=r.region||'cn',unlockAt=regionReleaseTime(r.date,region);
 const visible=r.visibleFrom?Date.parse(r.visibleFrom):NaN;
 return {...r,region,unlockAt,visibleAt:Number.isFinite(visible)?Math.min(visible,unlockAt):unlockAt};
});
function releaseNow(now){const t=Number(now);return now!=null&&Number.isFinite(t)?t:Date.now();}
// Releases whose content is in the catalog at `now` (possibly still before go-live).
function activeReleases(region='cn',now){
 const t=releaseNow(now),base=parseLibraryRegion164(region).base;
 return RELEASE_SCHEDULE.filter(r=>r.region===base&&t>=r.visibleAt);
}
function releaseLocked(rel,now){return Boolean(rel)&&Number.isFinite(rel.unlockAt)&&releaseNow(now)<rel.unlockAt;}
// Whether catalog content dated `date` is shown at `now` (scheduled content shows from visibleFrom).
function releaseVisible(date,region='cn',now){
 if(!date||typeof date!=='string')return true;
 const t=releaseNow(now),d=date.slice(0,10);
 if(activeReleases(region,t).some(r=>r.date===d))return true;
 return regionReleaseTime(d,region)<=t;
}
// Cache epoch: changes when a release enters the catalog and again when it goes live, so every
// cache layer (Worker / Edge / R2 / client) rebuilds at those moments.
function releaseEpoch(region='cn',now){
 const t=releaseNow(now),releases=activeReleases(region,t);
 return releases.map(r=>r.id).join('+')+(releases.some(r=>releaseLocked(r,t))?'@locked':'');
}
function releaseRemovedSongIds(region='cn',now){
 const out=new Set();
 for(const rel of activeReleases(region,now))for(const id of rel.removeSongs||[])out.add(Number(id));
 return out;
}
function releaseAddedCharts(region='cn',now){
 const out=new Set();
 for(const rel of activeReleases(region,now))for(const c of rel.addCharts||[])out.add(Number(c.id)+':'+Number(c.difficulty));
 return out;
}
// Conditional unlock rules (map / 连扉 songs, CN ULTIMA). Off for now by the owner's decision
// (2026-12-10): every CN song and chart counts toward OP, OP% and the possession board; only
// content that has not reached its go-live time stays out. Turn on to restore unlock handling.
const CONDITIONAL_UNLOCK_ENABLED=false;
function releasePendingReason(date){return '国服 '+date+' 07:00 更新上线';}
function isReleasePendingReason(reason){return /^国服 \d{4}-\d{2}-\d{2} 07:00 更新上线$/.test(String(reason||''));}
function cnDefaultLockedMeta180(now){
 const songs=new Map(),charts=new Map();
 const t=releaseNow(now);
 for(const rel of activeReleases('cn',t)){
  const isLocked=releaseLocked(rel,t);
  const reason=isLocked?releasePendingReason(rel.date):'需在游戏内解禁';
  for(const s of rel.addSongs||[]){
   if(isLocked||(CONDITIONAL_UNLOCK_ENABLED&&s.defaultLocked))songs.set(Number(s.id),{date:rel.date,reason:isLocked?reason:(s.lockReason||reason)});
  }
  for(const c of rel.addCharts||[]){
   if(isLocked||(CONDITIONAL_UNLOCK_ENABLED&&c.defaultLocked))charts.set(Number(c.id)+':'+Number(c.difficulty),{date:rel.date,reason:isLocked?reason:(c.lockReason||reason)});
  }
 }
 return {songs,charts};
}
function buildPlayedOPContext180(scores){
 const songs=new Set(),charts=new Set();
 for(const r of scores||[]){
  if(!r||!Number.isFinite(r.score)||r.score<=AUTO_UNLOCK_MIN_SCORE180)continue;
  const d=Number(r.level_index);
  if(!Number.isInteger(d)||d<0||d>4)continue;
  if(r.is_locked===true||r.unlocked===false)continue;
  const sid=Number(r.id);
  if(!Number.isSafeInteger(sid))continue;
  songs.add(sid);
  charts.add(sid+':'+d);
 }
 return {songs,charts};
}
function reconcileOPLocksOnScores180(previousScores,nextScores,preferences={},now=Date.now()){
 const prevCtx=buildPlayedOPContext180(previousScores);
 const nextCtx=buildPlayedOPContext180(nextScores);
 const isIncremental=Array.isArray(previousScores)&&previousScores.length>0;
 const meta=cnDefaultLockedMeta180(now);
 const exSongs=new Set((preferences?.opExcludedSongs||[]).map(Number).filter(Number.isSafeInteger));
 const exCharts=new Set((preferences?.opExcludedCharts||[]).filter(k=>typeof k==='string'&&/^\d{1,8}:[0-4]$/.test(k)));
 const unSongs=new Set((preferences?.opUnlockedSongs||[]).map(Number).filter(Number.isSafeInteger));
 const unCharts=new Set((preferences?.opUnlockedCharts||[]).filter(k=>typeof k==='string'&&/^\d{1,8}:[0-4]$/.test(k)));
 const autoUnlockedSongs=[],autoUnlockedCharts=[];
 let changed=false;
 for(const sid of meta.songs.keys()){
  if(nextCtx.songs.has(sid)&&!prevCtx.songs.has(sid)){
   const wasExplicit=exSongs.delete(sid);
   let removedChart=false;
   for(const k of [...exCharts]){if(k.startsWith(sid+':')){exCharts.delete(k);removedChart=true;}}
   if(wasExplicit||removedChart)changed=true;
   if((isIncremental&&!unSongs.has(sid))||wasExplicit||removedChart){
    if(!autoUnlockedSongs.includes(sid))autoUnlockedSongs.push(sid);
   }
  }
 }
 for(const ck of meta.charts.keys()){
  if(nextCtx.charts.has(ck)&&!prevCtx.charts.has(ck)){
   const wasExplicit=exCharts.delete(ck);
   if(wasExplicit)changed=true;
   if((isIncremental&&!unCharts.has(ck))||wasExplicit){
    if(!autoUnlockedCharts.includes(ck))autoUnlockedCharts.push(ck);
   }
  }
 }
 for(const sid of [...exSongs]){
  if(nextCtx.songs.has(sid)&&!prevCtx.songs.has(sid)){
   exSongs.delete(sid);
   for(const k of [...exCharts]){if(k.startsWith(sid+':'))exCharts.delete(k);}
   changed=true;
   if(!autoUnlockedSongs.includes(sid))autoUnlockedSongs.push(sid);
  }
 }
 for(const ck of [...exCharts]){
  if(nextCtx.charts.has(ck)&&!prevCtx.charts.has(ck)){
   exCharts.delete(ck);
   changed=true;
   if(!autoUnlockedCharts.includes(ck))autoUnlockedCharts.push(ck);
  }
 }
 const nextPreferences=changed?{...(preferences||{}),opExcludedSongs:[...exSongs],opExcludedCharts:[...exCharts]}:(preferences||{});
 return {preferences:nextPreferences,changed,autoUnlockedSongs,autoUnlockedCharts};
}

// Missing scores are not evidence of a locked chart. Only explicit states or catalog default locks count.
function chartOPLocked(chart,record,preferences={},playedContext=null){
 if(chart.unlocked===false||chart.is_locked===true||record?.unlocked===false||record?.is_locked===true)return true;
 // A ticket or multiplayer play does not establish permanent unlock status unless manually excluded or >950,000 auto-unlock applies.
 const contains=(list,value)=>list instanceof Set?list.has(value):Array.isArray(list)&&list.includes(value);
 const sid=Number(chart.id),ck=chartKey(chart);
 if(contains(preferences?.opExcludedSongs,sid)||contains(preferences?.opExcludedSongs,chart.id)||contains(preferences?.opExcludedCharts,ck))return true;
 if(chart.defaultLocked&&!preferences?.ignoreDefaultLock){
  if(contains(preferences?.opUnlockedSongs,sid)||contains(preferences?.opUnlockedSongs,chart.id)||contains(preferences?.opUnlockedCharts,ck))return false;
  if(record&&Number.isFinite(record.score)&&record.score>AUTO_UNLOCK_MIN_SCORE180&&record.is_locked!==true&&record.unlocked!==false)return false;
  if(chart.defaultLockScope==='chart'){
   if(playedContext?.charts?.has(ck))return false;
  }else{
   if(playedContext?.songs?.has(sid))return false;
  }
  return true;
 }
 return false;
}

function isPlayerOPChart(r){return !r.unmatched&&r.level_index>=0&&r.level_index<5;}

// Shared by the homepage, filtered player statistics and audit export.
// Numerator and denominator choose independently across all regular difficulties.
function selectPlayerOPCharts(cohort){
 const earned=new Map(),maximum=new Map(),unknownPlayed=new Map();let unknownConstants=0,lockedCharts=0,missing=false;
 for(const r of cohort){
  if(!isPlayerOPChart(r))continue;
  if(r.opLocked){lockedCharts++;continue;}
  if(!Number.isFinite(r.maxOp)||r.maxOp<=0){unknownConstants++;continue;}
  if(!Number.isFinite(r.op)||r.opMissing)missing=true;
  const id=String(r.id),old=earned.get(id),max=maximum.get(id),oldUnk=unknownPlayed.get(id);
  if(r.played&&!Number.isFinite(r.op)&&(!oldUnk||r.maxOp>oldUnk.maxOp||r.maxOp===oldUnk.maxOp&&r.level_index>oldUnk.level_index))unknownPlayed.set(id,r);
  if(Number.isFinite(r.op)&&(!old||r.op>old.op||r.op===old.op&&(r.maxOp>old.maxOp||r.maxOp===old.maxOp&&r.level_index>old.level_index)))earned.set(id,r);
  if(!max||r.maxOp>max.maxOp||r.maxOp===max.maxOp&&r.level_index>max.level_index)maximum.set(id,r);
 }
 return {earned,maximum,unknownPlayed,unknownConstants,lockedCharts,missing};
}
// Resolve within the supplied chart scope. Callers filter/group charts first;
// actual OP and theoretical maximum are then chosen independently in that scope.
function playerOPProgressRows(all){
 const eligible=all.filter(r=>isPlayerOPChart(r)&&!r.opLocked),{earned,maximum,unknownPlayed}=selectPlayerOPCharts(eligible),songs=new Map();
 for(const r of eligible){const id=String(r.id);if(!songs.has(id))songs.set(id,[]);songs.get(id).push(r);}
 return [...songs].map(([id,charts])=>{
  const win=earned.get(id),unk=unknownPlayed.get(id);
  const selected=(win&&win.op>0?win:unk||win)||maximum.get(id)||charts.slice().sort((a,b)=>b.level_index-a.level_index)[0];
  return {...selected,maxOp:maximum.get(id)?.maxOp??null,opMissing:charts.some(r=>Number.isFinite(r.maxOp)&&r.maxOp>0&&!Number.isFinite(r.op))};
 });
}
// OP composition follows the player's actual contributing chart before applying
// display filters. The theoretical maximum remains independent within the scope.
function playerOPContributionRows101(scope,all,representatives=null){
 const eligible=scope.filter(r=>isPlayerOPChart(r)&&!r.opLocked);
 const global=representatives||(typeof getRowsDerived104==='function'?getRowsDerived104(all).repBySong:new Map(playerOPProgressRows(all).map(r=>[String(r.id),r])));
 const {maximum}=selectPlayerOPCharts(eligible),bySong=new Map();
 for(const r of eligible){const id=String(r.id);if(!bySong.has(id))bySong.set(id,[]);bySong.get(id).push(r);}
 return eligible.filter(r=>{const chosen=global.get(String(r.id));return chosen&&chartKey(chosen)===chartKey(r);}).map(r=>({...r,maxOp:maximum.get(String(r.id))?.maxOp??null,opMissing:bySong.get(String(r.id)).some(x=>Number.isFinite(x.maxOp)&&x.maxOp>0&&!Number.isFinite(x.op))}));
}
function compareOPScope(stats,all){
 const full=typeof getRowsDerived104==='function'?getRowsDerived104(all).fullOP:calculateOP(all,true);
 return {full,same:!!stats.personal&&Math.abs(stats.op-full.op)<1e-7&&Math.abs(stats.max-full.max)<1e-7&&stats.opSongs===full.opSongs};
}
function opScopeBreakdown(stats,all,cohort){
 if(!stats.personal)return null;
 const {full,same}=compareOPScope(stats,all);if(same||full.max<=0)return null;
 const targetPct=Number(calcNext001Gap(full.op,full.max).nextPct),scoped=new Map(playerOPProgressRows(cohort).map(r=>[String(r.id),r])),changes=[];
 for(const home of (typeof getRowsDerived104==='function'?getRowsDerived104(all).progressRows:playerOPProgressRows(all))){
  if(!Number.isFinite(home.maxOp)||home.maxOp<=0)continue;
  const selected=scoped.get(String(home.id));
  if(!selected||chartKey(home)!==chartKey(selected)||Math.abs((home.op||0)-(selected.op||0))>1e-7||Math.abs(home.maxOp-selected.maxOp)>1e-7)changes.push({home,selected:selected||null,type:selected?'replaced':'omitted'});
 }
 return {targetPct,filteredGap:stats.max*targetPct/100-stats.op,opDelta:full.op-stats.op,maxDelta:full.max-stats.max,fullGap:full.max*targetPct/100-full.op,changes,replaced:changes.filter(r=>r.type==='replaced'),omitted:changes.filter(r=>r.type==='omitted')};
}
function opAuditEntries(cohort){
 const {earned,maximum}=selectPlayerOPCharts(cohort);
 return cohort.map(r=>({...r,selectedOP:earned.get(String(r.id))===r,selectedMax:maximum.get(String(r.id))===r,reason:r.unmatched?'不在当前版本曲库，未纳入OP':!isPlayerOPChart(r)?'非常规谱面，不计入玩家OP':r.opLocked?'未解禁，分子分母均排除':!Number.isFinite(r.maxOp)||r.maxOp<=0?'定数未知，分子分母均排除':!Number.isFinite(r.op)?'分数未知，显示已知下限':!r.played?'未游玩，按0 OP':earned.get(String(r.id))===r?'同曲最高已获OP':'同曲其他谱面OP更高或相同'}));
}

// Manual bests supplement a source without mutating or lowering its best records.
function mergeManualScores(source,manual){
 const map=new Map(source.map(r=>[chartKey(r),r]));
 const lamp=r=>({fullcombo:1,alljustice:2,alljusticecritical:3}[r.full_combo]||0);
 const chain=r=>chainRank(r.full_chain);
 for(const r of manual){
  const k=chartKey(r),old=map.get(k);
  if(!old||!Number.isFinite(old.score)||r.score>old.score||r.score===old.score&&lamp(r)>lamp(old)){
   const bestCombo=old&&lamp(old)>lamp(r)?old.full_combo:r.full_combo;
   const bestChain=old&&chain(old)>chain(r)?old.full_chain:r.full_chain;
   map.set(k,{...r,full_combo:bestCombo||null,full_chain:bestChain||null,manual:true});
  }else if(old&&(lamp(r)>lamp(old)||chain(r)>chain(old))){
   map.set(k,{...old,full_combo:lamp(r)>lamp(old)?r.full_combo:old.full_combo,full_chain:chain(r)>chain(old)?r.full_chain:old.full_chain});
  }
 }
 return [...map.values()];
}

const CANONICAL_GENRES108=[
 {id:'pops_anime',cn:'流行&动漫',jp:'POPS & ANIME',matches:['pops & anime','pops&anime','流行 & 动漫','流行&动漫']},
 {id:'niconico',cn:'niconico',jp:'niconico',matches:['niconico']},
 {id:'touhou',cn:'东方Project',jp:'東方Project',matches:['東方project','东方project']},
 {id:'variety',cn:'其他游戏',jp:'VARIETY',matches:['variety','其他游戏']},
 {id:'irodorimidori',cn:'彩绿',jp:'イロドリミドリ',matches:['イロドリミドリ','彩绿']},
 {id:'gekimai',cn:'音击舞萌',jp:'ゲキマイ',matches:['ゲキマイ','音击舞萌']},
 {id:'original',cn:'原创',jp:'ORIGINAL',matches:['original','原创']}
];
function normalizeGenreKey108(raw){
 const s=String(raw??'').trim();
 if(!s)return '';
 const low=s.toLowerCase();
 const found=CANONICAL_GENRES108.find(g=>g.id===low||g.matches.includes(low));
 return found?found.id:s;
}
function parseLibraryRegion164(region){
 const raw=String(region||'cn').trim().toLowerCase();
 if(raw==='cn_all')return {base:'cn',includeDeleted:true,key:'cn_all',label:'国服（含删除曲）'};
 if(raw==='jp_all')return {base:'jp',includeDeleted:true,key:'jp_all',label:'日服（含删除曲）'};
 if(raw==='intl_all')return {base:'intl',includeDeleted:true,key:'intl_all',label:'国际服（含删除曲）'};
 if(raw==='jp')return {base:'jp',includeDeleted:false,key:'jp',label:'日服'};
 if(raw==='intl')return {base:'intl',includeDeleted:false,key:'intl',label:'国际服'};
 return {base:'cn',includeDeleted:false,key:'cn',label:'国服'};
}
function composeLibraryRegion164(base,includeDeleted=false){
 const b=base==='jp'?'jp':base==='intl'?'intl':'cn';
 return includeDeleted?(b+'_all'):b;
}
function regionDisplayLabel164(region){
 return parseLibraryRegion164(region).label;
}
const VALID_LIBRARY_REGIONS=['cn','cn_all','jp','jp_all','intl','intl_all'];
function normalizeSavedLibraryRegion(raw){const s=raw==null?'':String(raw).trim().toLowerCase();return VALID_LIBRARY_REGIONS.includes(s)?s:null;}
function normalizeSavedConstantVersion(raw){const n=raw==null||raw===''?NaN:Number(raw);return Number.isInteger(n)&&CONSTANT_VERSIONS.some(v=>v.version===n)?n:null;}
// The region a file that belongs to no server was read with. Empty for everything else, and when the file does not say.
function fileRegion(source){
 const region=String(source?.jsonCatalog||'').replace('_all','');
 return ['csv','json'].includes(source?.provider)&&!source.server&&['cn','intl','jp'].includes(region)?region:'';
}
// server: where the player said a file is from. One that belongs to no server counts by the region it was read with, and
// as the Japanese version when it does not say.
function defaultCatalogForSourceProvider(provider,meta=null,includeDeleted=false,server=''){
 const p=String(provider||'').trim().toLowerCase(),r=String(meta?.jsonCatalog||meta?.meta?.jsonCatalog||meta?.meta?.region||'').trim().toLowerCase();
 const base=p==='lxns'||p==='fish'||!p||p==='demo'?'cn':p==='direct'?(r==='jp'||r==='jp_all'?'jp':r==='intl'||r==='intl_all'?'intl':'cn'):['cn','intl'].includes(server)?server:!server&&fileRegion({provider:p,jsonCatalog:r})||'jp';
 return {libraryRegion:composeLibraryRegion164(base,Boolean(includeDeleted||r.endsWith('_all'))),constantVersion:defaultConstantVersion(base)};
}
// What the data of a source says its server runs, from the payload or its summary: a file by its plays, a card by the account.
const gameVersionIn=data=>data?.gameVersion||data?.meta?.gameVersion||gameVersionOf(data?.meta?.romVersion)||0;
// For a card whose summary is from before it said so. Used in a query that names the sources `s`.
const GAME_VERSION_SQL=`CASE WHEN s.provider IN ('rinnet','munet','shironet') AND json_extract(s.summary_meta,'$.gameVersion') IS NULL THEN json_extract(s.payload,'$.meta.romVersion') END AS rom`;
const gameVersionOfRow=(row,data)=>gameVersionIn(data)||gameVersionOf(row.rom)||0;
// What a private server runs, by the newest version any of its sources has seen. Null when none of them tells.
function privateServerVersion(source,sources){
 if(!['rinnet','munet','shironet'].includes(source?.server))return null;
 return Math.max(0,...[source,...sources||[]].filter(s=>s.server===source.server).map(s=>s.gameVersion||0))||null;
}
function genreDisplayLabel108(rawOrKey,region){
 const k=normalizeGenreKey108(rawOrKey);
 const found=CANONICAL_GENRES108.find(g=>g.id===k);
 if(!found)return String(rawOrKey??'');
 const reg=parseLibraryRegion164(region||(typeof libraryRegion==='string'?libraryRegion:'cn')).base;
 return reg==='cn'?found.cn:found.jp;
}
function genreOrderIndex108(rawOrKey){
 const k=normalizeGenreKey108(rawOrKey);
 const idx=CANONICAL_GENRES108.findIndex(g=>g.id===k);
 return idx>=0?idx:999;
}
function matchesGenreFilter108(rowGenre,selectedGenres){
 if(!selectedGenres||!selectedGenres.length)return true;
 const rk=normalizeGenreKey108(rowGenre);
 return selectedGenres.some(g=>g===rk||normalizeGenreKey108(g)===rk);
}

// Canonical lamp ordering, possession board rules & trophy color resolution (shared by client & server).
function lampRank108(lamp){return {fullcombo:1,alljustice:2,alljusticecritical:3}[lamp]||0;}
function normalizePossessionBoard108(val){
 const v=String(val||'').trim().toLowerCase();
 if(v==='platinum')return 'platina';
 return ['none','silver','gold','platina','rainbow','kiwami'].includes(v)?v:'none';
}
// Possession board (レーティングポゼッション) thresholds. Every tier needs Rating >= 16.00 and every
// unlocked MASTER/ULTIMA chart played; OP% is truncated to 0.01 before comparison.
// pre-mate: gold S+ / platina SS / rainbow SSS. mate (Mate onward): each lowered one rank.
// Mate PLUS adds 虹(極) (kiwami) above rainbow in every region: OP >= 99.75% and all unlocked
// MASTER/ULTIMA charts >= SSS, with the same Rating and full-play preconditions as the lower tiers.
const POSSESSION_BOARD_ORDER127=['none','silver','gold','platina','rainbow','kiwami'];
const MANUAL_DISPLAY_BOARDS=[];
const POSSESSION_RULES={
 'pre-mate':{rating:16,silver:975000,gold:[97.5,990000],platina:[99,1000000],rainbow:[99.5,1007500],kiwami:[99.75,1007500]},
 mate:{rating:16,silver:975000,gold:[97.5,975000],platina:[99,990000],rainbow:[99.5,1000000],kiwami:[99.75,1007500]}
};
// rulesFor: a region ('cn' / 'intl' / 'jp' / '*_all') selects that server's current rules;
// a numeric constant version keeps the legacy behaviour (>= MATE uses the relaxed table).
function possessionRulesFor(rulesFor){
 if(typeof rulesFor==='string'&&!/^\d+$/.test(rulesFor))return POSSESSION_RULES[regionProfile(rulesFor).possessionRules]||POSSESSION_RULES['pre-mate'];
 return canonicalConstantVersion151(rulesFor??24527)>=25000?POSSESSION_RULES.mate:POSSESSION_RULES['pre-mate'];
}
function computeEarnedPossessionBoard108(rows,opPct,ratingValue,rulesFor='cn'){
 const relevant=(rows||[]).filter(r=>!r.opLocked&&!r.deleted&&(r.level_index===3||r.level_index===4)&&Number.isFinite(r.constant));
 const pct=opPct!=null&&Number.isFinite(Number(opPct))?Math.trunc(Number(opPct)*100+1e-7)/100:null;
 const rt=ratingValue!=null&&Number.isFinite(Number(ratingValue))?(typeof ratingFloor==='function'?ratingFloor(Number(ratingValue)):Math.floor(Math.max(0,Number(ratingValue))*100+1e-7)/100):null;
 const rules=possessionRulesFor(rulesFor);
 if(!relevant.length||pct==null||rt==null||rt<rules.rating||relevant.some(r=>!r.played||!Number.isInteger(r.score)))return 'none';
 const min=Math.min(...relevant.map(r=>r.score));
 for(const tier of ['kiwami','rainbow','platina','gold']){const [needPct,needScore]=rules[tier];if(pct>=needPct&&min>=needScore)return tier;}
 if(min>=rules.silver)return 'silver';
 return 'none';
}
const POSSESSION_BOARD_TIERS=[
 {id:'silver',name:'银底'},
 {id:'gold',name:'金底'},
 {id:'platina',name:'白金底'},
 {id:'rainbow',name:'虹底'}
];
function evaluatePossessionBoardProgress(rows,opPct,ratingValue,rulesFor='cn',opInfo=null){
 const relevant=(rows||[]).filter(r=>!r.opLocked&&!r.deleted&&(r.level_index===3||r.level_index===4)&&Number.isFinite(r.constant));
 const pct=opPct!=null&&Number.isFinite(Number(opPct))?Math.trunc(Number(opPct)*100+1e-7)/100:null;
 const rt=ratingValue!=null&&Number.isFinite(Number(ratingValue))?(typeof ratingFloor==='function'?ratingFloor(Number(ratingValue)):Math.floor(Math.max(0,Number(ratingValue))*100+1e-7)/100):null;
 const rules=possessionRulesFor(rulesFor);
 const ruleKey=rules===POSSESSION_RULES.mate?'mate':'pre-mate';
 const opCurrent=opInfo&&Number.isFinite(Number(opInfo.op))?Number(opInfo.op):null;
 const opMax=opInfo&&Number.isFinite(Number(opInfo.max))?Number(opInfo.max):null;
 const ratingMet=rt!=null&&rt>=rules.rating;
 let masTotal=0,ultTotal=0,playedCount=0;
 for(const r of relevant){
  if(r.level_index===3)masTotal++;else if(r.level_index===4)ultTotal++;
  if(r.played&&Number.isInteger(r.score))playedCount++;
 }
 const unplayedCount=relevant.length-playedCount;
 const tiers=POSSESSION_BOARD_TIERS.map(({id,name})=>{
  const needPct=id==='silver'?null:rules[id][0];
  const needScore=id==='silver'?rules.silver:rules[id][1];
  const needGrade=gradeLabel(needScore);
  const opPctMet=needPct==null||(pct!=null&&pct>=needPct);
  const opGap=needPct==null||opPctMet?0:(opCurrent!=null&&opMax!=null&&opMax>0?Math.max(0,opMax*needPct/100-opCurrent):null);
  let complete=0,masComplete=0,ultComplete=0;
  const entries=relevant.map(r=>{
   const played=Boolean(r.played&&Number.isInteger(r.score));
   const achieved=played&&r.score>=needScore;
   if(achieved){complete++;if(r.level_index===3)masComplete++;else if(r.level_index===4)ultComplete++;}
   return {...r,achieved,needScore,needGrade,gap:played?Math.max(0,needScore-r.score):needScore};
  });
  const total=relevant.length;
  const chartsMet=total>0&&complete===total;
  const achieved=ratingMet&&opPctMet&&chartsMet;
  return {
   id,name,needRating:rules.rating,needPct,needScore,needGrade,
   ratingMet,opPctMet,opGap,chartsMet,achieved,
   total,complete,missingCount:total-complete,unplayedCount,
   masTotal,masComplete,ultTotal,ultComplete,entries
  };
 });
 let earned='none';
 for(const tier of tiers)if(tier.achieved)earned=tier.id;
 // kiwami sits above the four official progression tiers. Report it as the earned board
 // without adding a fifth card to the 4-tier plate-progress layout.
 const kiwami=rules.kiwami;
 if(kiwami&&ratingMet&&relevant.length&&pct!=null&&pct>=kiwami[0]&&relevant.every(r=>r.played&&Number.isInteger(r.score)&&r.score>=kiwami[1]))earned='kiwami';
 return {ruleKey,rules,rating:rt,ratingMet,opPct:pct,op:opCurrent,opMax,total:relevant.length,masTotal,ultTotal,playedCount,unplayedCount,earned,tiers};
}
// Synced state: the board and OP exactly as CHUNITHM-NET (direct sync) or LXNS report them,
// untouched by site verification. NET only updates these after the player plays in-game.
// LXNS: rating_possession / over_power / over_power_progress / upload_time on the raw player.
// Direct: player.net {board, op, opPct, lastPlay} parsed from the NET home page.
// Other providers (diving-fish, file import) have no synced state and return null.
function normalizeSyncedOpPct(value){
 if(value==null||value==='')return null;
 const n=Number(value);
 if(!Number.isFinite(n)||n<0)return null;
 // Both are percentages (0-100). LXNS over_power_progress was checked on a real account
 // (2026-12-10: 99.39 next to over_power 116767.13), despite a 0.01-style docs example.
 return n<=100?n:null;
}
function syncedPlayerStats(provider,player){
 if(!player||typeof player!=='object')return null;
 let board=null,op=null,opPct=null,at=null;
 if(provider==='lxns'){
  board=player.rating_possession;op=player.over_power;opPct=normalizeSyncedOpPct(player.over_power_progress);at=player.upload_time||null;
 }else if(provider==='direct'){
  const net=player.net;
  if(!net||typeof net!=='object')return null;
  // Only boards read from the profile-box background (v271) are trusted; v269/v270 stored a misread or null.
  board=net.boardSource==='profile'?net.board:null;op=net.op;opPct=normalizeSyncedOpPct(net.opPct);at=net.lastPlay||null;
 }else if(provider==='rinnet'||provider==='shironet'||provider==='munet'||provider==='json'){
  const net=player.net;
  op=net?.op??player.over_power;opPct=normalizeSyncedOpPct(net?.opPct??player.over_power_progress);at=net?.lastPlay||null;
 }else return null;
 const opNum=Number(op);
 const out={board:board==null||board===''?null:normalizePossessionBoard108(board),op:Number.isFinite(opNum)&&opNum>0?opNum:null,opPct,at:at?String(at).slice(0,40):null};
 return out.board||out.op!=null?out:null;
}
const OP_LOCKS_RESET_EPOCH=287;
function normalizeStoredOpLocks(preferences){
 if(!preferences||typeof preferences!=='object')return {};
 if(preferences._opLocksEpoch===OP_LOCKS_RESET_EPOCH)return preferences;
 const {opExcludedSongs,opExcludedCharts,opUnlockedSongs,opUnlockedCharts,...rest}=preferences;
 return {...rest,_opLocksEpoch:OP_LOCKS_RESET_EPOCH,opExcludedSongs:[],opExcludedCharts:[]};
}
// v272: board a direct-sync (NET) account shows on its homepage: the NET board read from the profile-box
// background, as-is (not capped by the computed board). null when the account is not direct or NET gave none.
function netSyncedBoard272(account){
 const direct=account?.provider==='direct'||account?.meta?.provider==='DeepChuni 直连';
 const net=account?.player?.net;
 if(!direct||!net||net.boardSource!=='profile')return null;
 const b=String(net.board||'').toLowerCase();
 return POSSESSION_BOARD_ORDER127.includes(b)?b:null;
}
function syncedAccountBoard(account){
 const netBoard=netSyncedBoard272(account);
 if(netBoard)return netBoard;
 const isLxns=account?.provider==='lxns'||/落雪|LXNS/i.test(String(account?.meta?.provider||''));
 if(!isLxns)return null;
 const synced=syncedPlayerStats('lxns',account?.player);
 return synced?.board&&(synced.op!=null||synced.opPct!=null)?synced.board:null;
}
// v272: homepage 玩家 OP ignores unlock conditions and personal exclusions: every live chart counts.
function opRowsIgnoringUnlock272(rows){
 return (rows||[]).map(r=>r&&r.opLocked?{...r,opLocked:false}:r);
}
// Caps a claimed board (upstream rating_possession or a saved preference) by what the scores prove.
function capPossessionBoard(claimed,earned){
 const order=POSSESSION_BOARD_ORDER127,a=order.indexOf(normalizePossessionBoard108(claimed)),b=order.indexOf(normalizePossessionBoard108(earned));
 return order[Math.max(0,Math.min(a<0?0:a,b<0?0:b))];
}
// Board shown for a player: upstream claim capped by what the scores prove. Partial data cannot
// revoke a claim; with no upstream claim the earned board is used; a fresh server verification
// across all linked sources wins. Shared by the web app and the render bundle.
function resolveDisplayedBoard(upstream,earned,{partial=false,verified=null}={}){
 if(typeof verified==='string'&&POSSESSION_BOARD_ORDER127.includes(verified))return verified;
 const u=normalizePossessionBoard108(upstream),e=normalizePossessionBoard108(earned);
 if(partial&&e==='none')return u;
 // Upstream providers top out at rainbow, so a score-proven kiwami may exceed the upstream claim.
 if(e==='kiwami')return 'kiwami';
 if(u==='none')return e;
 return capPossessionBoard(u,e);
}
const PROGRESS_TITLE_VERSIONS=[24000,24500];
function isProgressTitleGoalId(id){
 if(typeof id!=='string')return false;
 const m=id.match(/^jp-progress-(\d+)-(spirit|tribute|legend)$/);
 return Boolean(m&&PROGRESS_TITLE_VERSIONS.includes(Number(m[1])));
}
function normalizeTitleGoalId(raw,trophies){
 if(raw==null||raw==='')return null;
 const s=String(raw).trim();
 if(isProgressTitleGoalId(s))return s;
 const n=Number(s);
 if(Number.isInteger(n)&&(!Array.isArray(trophies)||trophies.some(t=>Number(t.id)===n)))return n;
 return undefined;
}
function versionTrophyTier108(t){
 const name=typeof t==='string'?t:String(t?.name||'');
 if(/^Legend\s+of\s+/i.test(name))return 'legend';
 if(/^Tribute\s+of\s+/i.test(name))return 'tribute';
 if(/^Spirit\s+of\s+/i.test(name))return 'spirit';
 return '';
}
function resolveTrophyColor108(t){
 if(!t)return 'normal';
 const verTier=versionTrophyTier108(t);
 if(verTier==='legend')return 'rainbow';
 if(verTier==='tribute')return 'platina';
 if(verTier==='spirit')return 'silver';
 const rawColor=String(t.color||'').trim().toLowerCase();
 if(rawColor){
  if(rawColor==='platinum')return 'platina';
  if(rawColor==='bronze')return 'copper';
  if(rawColor==='image'||rawColor==='special')return 'rainbow';
  if(['rainbow','platina','gold','silver','copper','normal','ultima'].includes(rawColor))return rawColor;
 }
 const name=String(t.name||'');
 if(/300日/.test(name))return 'rainbow';
 if(/150日|200日|250日/.test(name))return 'platina';
 if(/100日/.test(name))return 'gold';
 if(/50日/.test(name))return 'silver';
 if(/30日/.test(name))return 'copper';
 if(/(?:理論値|\bAJC\b|神推し|虹レート|天下統一|一騎当千|全国[总総]?冠[军軍]|全曲.*ALL\s*JUSTICE)/i.test(name))return 'rainbow';
 if(/ALL JUSTICE|MASTER|SSS\+|Pop|What's up|Earth - 150days|Gratitude - 150days|Phecda - 150days|Emerald - 150days/.test(name))return 'platina';
 if(/SSS|RANK SSS|强者/.test(name))return 'gold';
 if(/SS|RANK SS|▽/.test(name))return 'silver';
 if(/\bS\b|RANK S/.test(name))return 'copper';
 return 'normal';
}
const LEADERBOARD_MODES=['public','anonymous','off'];
const LEADERBOARD_BOARD_TYPES=['op','rating','song','character','challenge'];
// 公开上榜时可单独隐藏的个人信息；匿名上榜等于全部隐藏（底板除外）。
const LEADERBOARD_HIDE_FIELDS=['hideName','hideAvatar','hideTrophy','hideLevel','hideBoard'];
function leaderboardPreferences(preferences){
 const saved=preferences?.leaderboard;
 const boards={};
 for(const type of LEADERBOARD_BOARD_TYPES){
  const mode=saved?.boards?.[type];
  if(LEADERBOARD_MODES.includes(mode))boards[type]=mode;
 }
 const pref={bestAcrossSources:saved?.bestAcrossSources===true,mode:LEADERBOARD_MODES.includes(saved?.mode)?saved.mode:'public',avatarId:saved?.avatarId||'avatar-blue-whale-reference',boards};
 for(const field of LEADERBOARD_HIDE_FIELDS)pref[field]=saved?.[field]===true;
 return pref;
}
// 某个榜单的实际上榜方式：单独设置优先，否则跟随默认 mode。
function leaderboardBoardMode(pref,type){
 return pref?.boards?.[type]||pref?.mode||'public';
}
let FITTED_CONSTANTS_LIVE188=null;
function fittedConstantsData188(){
 if(FITTED_CONSTANTS_LIVE188?.m)return FITTED_CONSTANTS_LIVE188;
 return typeof FITTED_CONSTANTS188==='object'&&FITTED_CONSTANTS188?FITTED_CONSTANTS188:null;
}
function fittedConstantsRevToken188(){
 const d=fittedConstantsData188();
 if(!d||typeof d!=='object')return '';
 const count=Number.isFinite(Number(d.count))?String(d.count):(d.m&&typeof d.m==='object'?String(Object.keys(d.m).length):'');
 return [d.updatedAt,d.date,d.v,count].filter(Boolean).join(':');
}
function applyFittedConstants188(payload){
 if(!payload?.m||!payload?.src||typeof payload.m!=='object'||typeof payload.src!=='object')return false;
 FITTED_CONSTANTS_LIVE188=payload;
 return true;
}
async function prefetchFittedConstants188(){
 try{
  if(typeof fetch!=='function')return false;
  const response=await fetch('/api/fitted-constants',{headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)return false;
  return applyFittedConstants188(await response.json());
 }catch{return false;}
}
async function ensureLiveFittedConstants188(env){
 try{
  if(typeof publicFittedConstants221!=='function')return false;
  return applyFittedConstants188(await publicFittedConstants221(env));
 }catch{return false;}
}
function fittedConstantFromHundredths188(raw,srcMask=null){
 let parsed=null,legacyScalar=false;
 if(typeof raw==='number'&&Number.isFinite(raw)){
  const v=Number((raw/100).toFixed(2));
  parsed={site:v,ext:v,hyb:v};legacyScalar=true;
 }else if(Array.isArray(raw)&&raw.length>=3){
  parsed={site:Number((raw[0]/100).toFixed(2)),ext:Number((raw[1]/100).toFixed(2)),hyb:Number((raw[2]/100).toFixed(2))};
 }
 if(!parsed)return null;
 const mask=Number.isInteger(srcMask)&&srcMask>=1&&srcMask<=7?srcMask:null;
 let hasSite,hasExt,isOfficialFallback;
 if(mask!=null){
  hasSite=Boolean(mask&1);
  hasExt=Boolean(mask&2);
  isOfficialFallback=Boolean(mask&4);
 }else if(legacyScalar){
  hasSite=false;hasExt=true;isOfficialFallback=false;
 }else{
  hasSite=true;hasExt=true;isOfficialFallback=false;
 }
 return {...parsed,src:mask,hasSite,hasExt,isOfficialFallback,extOnly:!hasSite&&hasExt,legacyScalar};
}
function fittedSourceLabel188(entry,short=false){
 if(!entry)return '';
 if(entry.hasSite&&entry.hasExt)return short?'站内+站外':'站内+站外实测';
 if(!entry.hasSite&&entry.hasExt)return short?'仅站外':'仅站外统计';
 if(entry.hasSite&&entry.isOfficialFallback)return short?'站内实测':'站内实测（站外官方兜底）';
 if(entry.isOfficialFallback)return short?'官方兜底':'官方兜底';
 return short?'站内':'站内统计';
}
const FITTED_WE_PRIOR_205=[12.2,13.0,13.8,14.5,15.1];
const FITTED_STAR_COEFF_188={1:0,2:0.5273525731920512,3:1.048467345066266,4:1.497978563683333,5:1.8965322378846787};
const FITTED_PRIOR_INTERCEPT_188=7.942240804070108;
const FITTED_PRIOR_BASE_188=0.3486779547919163;
function fittedNormTitle205(value){
 return String(value||'')
  .replace(/^[\[【][^\]】]{1,4}[\]】]\s*/,'')
  .replace(/^\[[^\]]{1,4}\]\s*/,'')
  .replace(/【.+?】$/,'')
  .replace(/`\[[^\]]+\]`/g,'')
  .replace(/[\s\u3000]+/g,'')
  .replace(/[’']/g,"'")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}~!]+/gu,'');
}
function fittedWeKanji205(rowMeta){
 const raw=rowMeta?.kanji??rowMeta?.we_kanji??null;
 if(raw){
  const text=String(raw).trim();
  const match=/^(.*?)☆\d+$/.exec(text);
  const kanji=(match?match[1]:text).trim();
  if(kanji)return kanji;
 }
 const match=/^([^\s☆★*0-9]{1,2})/.exec(String(rowMeta?.level||''));
 return match?match[1]:null;
}
function fittedWeStar205(rowMeta){
 const direct=Number(rowMeta?.star??rowMeta?.we_star);
 if(Number.isInteger(direct)&&direct>=1&&direct<=5)return direct;
 const match=/(?:☆|★)(\d)/.exec(String(rowMeta?.level||rowMeta?.kanji||''));
 if(match){
  const star=Number(match[1]);
  if(star>=1&&star<=5)return star;
 }
 return null;
}
function fittedWeMeta209(songId){
 const data=fittedConstantsData188();
 const wm=data?.wm||null;
 if(!wm)return null;
 const raw=wm[String(Number(songId))];
 if(!Array.isArray(raw)||!raw.length)return null;
 const title=String(raw[0]||'').trim();
 const kanji=String(raw[1]||'').trim();
 const star=Number(raw[2])>0?Number(raw[2]):null;
 const originId=Number(raw[3])>0?Number(raw[3]):null;
 const level=kanji&&star?(kanji+'☆'+star):(kanji||'WE');
 return {id:Number(songId),title,kanji:kanji||null,star,level,origin_id:originId};
}
function fittedConstantEntry188(songId,levelIndex,rowMeta){
 const data=fittedConstantsData188();
 const map=data?.m||null;
 if(!map)return null;
 const key=Number(songId)+':'+Number(levelIndex);
 const fast=map[key];
 if(fast!=null){
  const entry=fittedConstantFromHundredths188(fast,data?.src?.[key]);
  if(entry&&entry.src!=null&&!entry.hasSite&&Number(levelIndex)<5){
   const hasFrozenTable=typeof FITTED_DELETED_FROZEN221==='object'&&Boolean(FITTED_DELETED_FROZEN221?.m);
   const isFrozen=hasFrozenTable
    ?Object.hasOwn(FITTED_DELETED_FROZEN221.m,key)
    :Boolean(rowMeta?.deleted&&(data?.regions?!Object.hasOwn(data.regions,key):true));
   if(!isFrozen){
    const off=Number.isFinite(rowMeta?.origConstant)?Number(rowMeta.origConstant):Number.isFinite(rowMeta?.constant)?Number(rowMeta.constant):Number.isFinite(rowMeta?.level_value)?Number(rowMeta.level_value):null;
    if(Number.isFinite(off))return {...entry,site:Number(off)};
   }
  }
  return entry;
 }
 if(Number(levelIndex)!==5)return null;
 const wo=data?.wo||null,wt=data?.wt||null;
 const id=Number(songId);
 const kanji=fittedWeKanji205(rowMeta);
 const metaOrigin=Number(rowMeta?.origin_id??rowMeta?.originId);
 const originId=Number.isFinite(metaOrigin)&&metaOrigin>0?metaOrigin:(id>0&&id<8000?id:null);
 const pick=raw=>raw==null?null:fittedConstantFromHundredths188(raw);
 if(originId!=null&&wo){
  const byKanji=kanji?pick(wo[originId+':'+kanji]):null;
  if(byKanji)return byKanji;
  const byOrigin=pick(wo[String(originId)]);
  if(byOrigin)return byOrigin;
 }
 const title=fittedNormTitle205(rowMeta?.title??rowMeta?.song_name);
 if(title&&wt){
  const byKanji=kanji?pick(wt[title+':'+kanji]):null;
  if(byKanji)return byKanji;
  const byTitle=pick(wt[title]);
  if(byTitle)return byTitle;
 }
 const star=fittedWeStar205(rowMeta);
 if(star){
  let value=FITTED_WE_PRIOR_205[star-1];
  const baseRaw=originId!=null?map[originId+':3']:null;
  const baseHundredths=Array.isArray(baseRaw)&&baseRaw.length>=3?Number(baseRaw[2]):(typeof baseRaw==='number'?baseRaw:null);
  if(Number.isFinite(baseHundredths)){
   const basePrior=FITTED_PRIOR_INTERCEPT_188+(FITTED_STAR_COEFF_188[star]||0)+FITTED_PRIOR_BASE_188*(baseHundredths/100);
   value=(value+basePrior)/2;
  }
  value=Math.min(16.15,Math.max(11.80,value));
  return fittedConstantFromHundredths188(Math.round(value*100));
 }
 return null;
}
function fittedConstantValue188(songId,levelIndex,mode='hyb',rowMeta){
 const entry=fittedConstantEntry188(songId,levelIndex,rowMeta);
 if(!entry)return null;
 return mode==='site'?entry.site:mode==='ext'?entry.ext:entry.hyb;
}
function fittedModeLabel188(mode,short=false){
 if(mode==='site')return short?'站内':'站内统计';
 if(mode==='ext')return short?'站外':'站外统计';
 return short?'混合':'混合统计';
}
const FITTED_QUALITY_THRESHOLD189=0.10;
const FITTED_QUALITY_SOFT_THRESHOLD204=0.05;
function fittedDeltaTier189(delta){
 if(!Number.isFinite(delta))return 'std';
 if(delta>=FITTED_QUALITY_THRESHOLD189-1e-6)return 'dry';
 if(delta>=FITTED_QUALITY_SOFT_THRESHOLD204-1e-6)return 'firm';
 if(delta<=-FITTED_QUALITY_THRESHOLD189+1e-6)return 'water';
 if(delta<=-FITTED_QUALITY_SOFT_THRESHOLD204+1e-6)return 'soft';
 return 'std';
}
function fittedDeltaBadgeMeta204(delta){
 const tier=fittedDeltaTier189(delta);
 if(tier==='dry')return {tier,label:'干货',cls:'is-dry',short:'干'};
 if(tier==='firm')return {tier,label:'偏硬',cls:'is-firm',short:'硬'};
 if(tier==='soft')return {tier,label:'偏水',cls:'is-soft',short:'软'};
 if(tier==='water')return {tier,label:'水分',cls:'is-water',short:'水'};
 return {tier,label:'标准',cls:'is-std',short:'标'};
}
function fittedB50QualityStats189(fittedRows,officialPool,targetLimit=50,officialVersionCutoff=25500){
 // Deleted charts are bucketed apart: their origConstant is the last known
 // pre-deletion value (often old-cabinet scale), so a fitted delta is meaningless.
 const list=Array.isArray(fittedRows)?fittedRows:[];
 const total=list.length;
 let dry=0,firm=0,std=0,soft=0,water=0,we=0,del=0;
 for(const r of list){
  if(Number(r?.level_index)===5){we++;continue;}
  if(r?.deleted){del++;continue;}
  const t=fittedDeltaTier189(r?.fittedDelta);
  if(t==='dry')dry++;
  else if(t==='firm')firm++;
  else if(t==='soft')soft++;
  else if(t==='water')water++;
  else std++;
 }
 const pct=n=>total?Math.round(n/total*100):0;
 const dryPct=pct(dry),firmPct=pct(firm),softPct=pct(soft),waterPct=pct(water),wePct=pct(we),delPct=pct(del);
 const stdPct=total?Math.max(0,100-dryPct-firmPct-softPct-waterPct-wePct-delPct):0;
 const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):Math.floor(Math.max(0,Number(v)||0)*100+1e-7);
 const denom=Math.max(1,Number(targetLimit)||total||50);
 const fitMean=total?list.reduce((s,r)=>s+floorU(r.rating),0)/(denom*100):null;
 let officialMixedMean=null,netDiff=null;
 if(Array.isArray(officialPool)&&officialPool.length){
  const offCands=officialPool
   .filter(r=>!r.unmatched&&r.level_index>=0&&r.level_index<5&&r.played&&Number.isInteger(r.score)&&Number.isFinite(r.constant)&&((r.chartVersion??r.version)<=officialVersionCutoff))
   .map(r=>({r,rt:typeof rating==='function'?rating(r.constant,r.score):(Number.isFinite(r.rating)?r.rating:0)}))
   .sort((a,b)=>floorU(b.rt)-floorU(a.rt)||b.rt-a.rt||(b.r.score||0)-(a.r.score||0))
   .slice(0,denom);
  if(offCands.length){
   officialMixedMean=offCands.reduce((s,x)=>s+floorU(x.rt),0)/(denom*100);
   if(Number.isFinite(fitMean))netDiff=fitMean-officialMixedMean;
  }
 }
 return {total,dry,firm,std,soft,water,we,del,dryPct,firmPct,stdPct,softPct,waterPct,wePct,delPct,fitMean,officialMixedMean,netDiff};
}
let fittedPrefetchTask188=null;
function ensureLiveFittedConstantsClient188(){
 if(FITTED_CONSTANTS_LIVE188?.m||globalThis.__dcLeanRenderShell)return Promise.resolve(true);
 if(!fittedPrefetchTask188){
  fittedPrefetchTask188=prefetchFittedConstants188().then(ok=>{if(!ok)fittedPrefetchTask188=null;return ok;});
 }
 return fittedPrefetchTask188;
}
if(typeof window!=='undefined')window.ensureLiveFittedConstantsClient188=ensureLiveFittedConstantsClient188;
