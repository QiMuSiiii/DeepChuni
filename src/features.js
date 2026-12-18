// Account, profile and score tools. Composed after the original console.
let session79={},demoFieldPreview='normal',pinyinData={},qqReady=false,siteUser=null,cloudSources=[],oauthReady=false,fishReady=false,aliasIndex=new Map(),aliasVersion173=0,searchIndex=new Map(),b50Selection=null,b50Filtered=false,categoryTable=true,trophyData=[],trophyVersionName='',goalKeys=null,comparison=[],communityData=null,registerMode=false;
var chunirecData=null,communityMode='chunirec';
let pinyinDataTask=null;
function ensurePinyinData(){
 if(pinyinData&&Object.keys(pinyinData).length)return Promise.resolve(pinyinData);
 if(!pinyinDataTask)pinyinDataTask=api('/api/pinyin').then(p=>{
  pinyinData=p||{};aliasVersion173++;searchIndex.clear();
  if(typeof songDirCache152!=='undefined')songDirCache152={key:'',list:null};
  if(typeof todoSongCatalogCache166!=='undefined')todoSongCatalogCache166=null;
  if(typeof scheduleSearchWarm104==='function')scheduleSearchWarm104(true);
  if(typeof resetChunirecSearch91==='function')resetChunirecSearch91();
  if($('#searchInput')?.value?.trim())render();
  return pinyinData;
 }).catch(err=>{pinyinDataTask=null;throw err;});
 return pinyinDataTask;
}
if(typeof window!=='undefined')window.ensurePinyinData=ensurePinyinData;
const BUILTIN_JP_ALIASES=[{"id":2843,"aliases":["NO LIGHTS","nolights","no lights","无光","nl","郁P","鯖"]},{"id":2891,"aliases":["创","创世界","新世界","BlackY VS Yooh","chuang","创汝ら新世界へ歩む者なり"]},{"id":2846,"aliases":["trunembra","穴山大辅","外神","特鲁内姆布拉"]},{"id":2825,"aliases":["最终鬼畜妹","黑魔鬼畜妹","chroma鬼畜妹","鬼畜妹"]},{"id":3012,"aliases":["原口沙辅鬼畜妹","原口鬼畜妹","原口沙辅"]},{"id":2950,"aliases":["dominus grail","dominus","圣杯","xi圣杯"]},{"id":2831,"aliases":["chronos","时间神","柯罗诺斯","希腊字母"]},{"id":2826,"aliases":["nirv的心脏","nirv","心脏","nirvu"]},{"id":2820,"aliases":["绝区零","艾莲同人","燃火","燃起来了","moechakkafire","艾莲"]},{"id":2821,"aliases":["hai yorokonde","乐意至极","非常乐意","打鸣"]},{"id":2817,"aliases":["蔚蓝档案","ba","拔草","滑稽曲","unwelcome"]},{"id":2816,"aliases":["aoharu","碧蓝档案","青春"]},{"id":2887,"aliases":["电光刹歌","denkousakka","camellia","山茶花"]},{"id":2838,"aliases":["神鸣","kaminari","光吉猛修"]},{"id":2880,"aliases":["轮回玲々","轮回玲玲","rinreirei","suzu"]},{"id":2884,"aliases":["暴走P锤子","充气锤","picopico","暴走P"]},{"id":2869,"aliases":["outrage","愤怒","暴怒","USAO","Myosuke"]},{"id":2873,"aliases":["银河崩塌","gc","黑皇帝"]},{"id":3006,"aliases":["bbbb","马修","肌肉魔法使","光吉"]},{"id":3015,"aliases":["reunion","双剑","冰魔","ice vs morimori"]},{"id":3085,"aliases":["omakeno","附赠","音击","gc"]},{"id":3016,"aliases":["怪物猎人","怪猎","英雄之证","怪猎世界"]},{"id":3017,"aliases":["煌黑龙","怪物猎人煌黑龙","煌黑"]},{"id":3089,"aliases":["camellia","山茶花","冷冻","cryo"]},{"id":3030,"aliases":["企鹅之歌","左下角","暴走P企鹅"]},{"id":3014,"aliases":["零号车辆","seatrus","范式"]},{"id":3020,"aliases":["剿灭","siqlo"]},{"id":2949,"aliases":["verse x","企鹅神","神曲","朝比奈"]},{"id":2948,"aliases":["三角","triangle","yuta imai"]},{"id":2954,"aliases":["tp yuta","幻影危机"]},{"id":2565,"aliases":["宿星审判","宿星","sxsp","shuxing","审判"]},{"id":2824,"aliases":["鬓角","洗发水","ぬぬぬ"]},{"id":2893,"aliases":["gyumu","可爱史莱姆","噗妮露"]},{"id":2833,"aliases":["平行天涯","binghangtianya"]},{"id":2835,"aliases":["wing","6223"]},{"id":2847,"aliases":["没有学分","缺乏学分","daniganai"]},{"id":2832,"aliases":["toxic","有毒"]},{"id":2818,"aliases":["彩色画布","蔚蓝档案画布"]},{"id":2823,"aliases":["俄罗斯方块","tetris","柊マグネタイト"]},{"id":2829,"aliases":["白日梦","hitech ninja"]},{"id":2822,"aliases":["lavie","拉维"]},{"id":2840,"aliases":["牙医","我的牙医"]},{"id":2841,"aliases":["shoujo a","椎名もた"]},{"id":2839,"aliases":["猪雷","butathunder"]},{"id":2865,"aliases":["超天酱","立体主义","主播女孩"]},{"id":2864,"aliases":["超天酱","立体主义"]},{"id":2849,"aliases":["不时轻声说俄语的阿利亚同学","最闪耀的星","政宗君"]},{"id":2850,"aliases":["时雨羽衣","麦田里的羽衣"]},{"id":2851,"aliases":["船长","宝钟玛琳","幽灵船"]},{"id":2872,"aliases":["亡灵","死灵术","晓records"]},{"id":2875,"aliases":["世界计划","pjsekai","jin"]},{"id":2874,"aliases":["最初的未来","40mp"]},{"id":2871,"aliases":["偶像世界","a-one"]},{"id":2876,"aliases":["涡状银河","山本真央树"]},{"id":2881,"aliases":["hardsync","硬同步"]},{"id":2877,"aliases":["曲速","warp speed"]},{"id":2879,"aliases":["现象","laur","tia"]},{"id":2878,"aliases":["迷途故事","polysha"]},{"id":2882,"aliases":["淅淅沥沥","tp"]},{"id":2885,"aliases":["深黑","jet black"]},{"id":2883,"aliases":["最爱人生赛跑者","怪力熊"]},{"id":2886,"aliases":["宝藏花园","treasure garden"]},{"id":2890,"aliases":["吞噬者","devourer"]},{"id":2889,"aliases":["深蓝","deep blue"]},{"id":2892,"aliases":["万花筒","kaleidoscope"]},{"id":2888,"aliases":["超现实","tn-shi"]},{"id":2903,"aliases":["糖果饼干巧克力","candy cookie chocolate"]},{"id":2896,"aliases":["弓箭","米津玄师","bow and arrow"]},{"id":2915,"aliases":["连缀群星的射线","strahl"]},{"id":2898,"aliases":["killkiss","母鸡卡","mujica"]},{"id":2901,"aliases":["monitoring","监控"]},{"id":2910,"aliases":["诞生","birth","条形码"]},{"id":2918,"aliases":["无法控制的灰姑娘","cinderella"]},{"id":2908,"aliases":["音击","wakeup"]},{"id":2899,"aliases":["怪兽","kaiju","鱼韵"]},{"id":2897,"aliases":["母鸡卡","mujica","同名曲"]},{"id":2900,"aliases":["不破凑","彩虹社"]},{"id":2916,"aliases":["山冈晃","x68000"]},{"id":2909,"aliases":["星光特急","starlight limited"]},{"id":820,"aliases":["大桥的死斗","最终幻想","ff5","gilgamesh"]},{"id":2912,"aliases":["魔法照亮的安可","mimi"]},{"id":2906,"aliases":["天使领域","shiki"]},{"id":2911,"aliases":["小野美苗","伊藤美来"]},{"id":2917,"aliases":["回归","命运的恶作剧"]},{"id":2902,"aliases":["化物之花","化之花"]},{"id":2914,"aliases":["冒险之路","s-don"]},{"id":2907,"aliases":["aiae","yuyoyuppe"]},{"id":2904,"aliases":["终极品味","ultimate taste"]},{"id":2913,"aliases":["吉娜","zina","delutaya"]},{"id":2905,"aliases":["晨光","morningloom"]},{"id":2920,"aliases":["莲之空","lovelive","idome"]},{"id":2924,"aliases":["yababaina","不妙啊"]},{"id":2922,"aliases":["无责任集合体","masarada"]},{"id":2921,"aliases":["edelied","莲之空","高贵之歌"]},{"id":2923,"aliases":["笨蛋通信","baka"]},{"id":2929,"aliases":["女仆的心是操线人偶","森罗万象"]},{"id":2928,"aliases":["新世界","felt"]},{"id":2927,"aliases":["暴食之歌","jerico"]},{"id":2925,"aliases":["文文","雕叶棕","ayayaya"]},{"id":2926,"aliases":["天邪鬼","魂音泉"]},{"id":2932,"aliases":["极彩世界","sound piercer"]},{"id":2919,"aliases":["飞头蛮","rokurokubi","金子"]},{"id":2933,"aliases":["抱紧直到奢侈","keiuo"]},{"id":3003,"aliases":["恶役千金转生大叔","choose"]},{"id":2934,"aliases":["最后的求婚","last propose"]},{"id":2936,"aliases":["以太之风","oster project"]},{"id":2937,"aliases":["春色独白","qutabire"]},{"id":2939,"aliases":["向日葵","soleil"]},{"id":2935,"aliases":["天地之歌","dagashio"]},{"id":2943,"aliases":["魔法治愈","love shot"]},{"id":2941,"aliases":["happy days","狮子神"]},{"id":2944,"aliases":["柠檬蜜瓜饼干","tak"]},{"id":2942,"aliases":["行为","花铗kyo"]},{"id":2940,"aliases":["motto","更加"]},{"id":2938,"aliases":["酸甜","sakuzoyo","sobrem"]},{"id":2946,"aliases":["凉宫春日","追逐宿命"]},{"id":2945,"aliases":["无敌的幸福","sos团","凉宫春日"]},{"id":2947,"aliases":["多彩起跑线","凉宫春日"]},{"id":2955,"aliases":["未来叠句","萩原七七濑"]},{"id":2953,"aliases":["飞得更高","fly better"]},{"id":2951,"aliases":["粉彩尸体","pastel shitai"]},{"id":2952,"aliases":["彩祭奇迹","ponchi"]},{"id":2957,"aliases":["fumble","失误"]},{"id":2956,"aliases":["超大拖车","ultra trailer"]},{"id":2958,"aliases":["搞笑漫画日和","日和"]},{"id":2961,"aliases":["新星光","digital wing"]},{"id":2962,"aliases":["班巴德","banbird","mozell"]},{"id":2959,"aliases":["无双咆哮","warcry"]},{"id":2960,"aliases":["只有神知道","神知","a-one"]},{"id":2964,"aliases":["efx","avans"]},{"id":2963,"aliases":["结束","庭师"]},{"id":2965,"aliases":["薄明的质感","qualia"]},{"id":3002,"aliases":["泡沫请别离去","himehina"]},{"id":2982,"aliases":["爱我爱我爱我","aishite","kikuo"]},{"id":2981,"aliases":["花瓣与其关联声音","abaraya"]},{"id":2971,"aliases":["圣者之息","世阿弥","tatsh"]},{"id":3024,"aliases":["myukke","soma tone"]},{"id":3007,"aliases":["愿明天的我有福","nanawo akari"]},{"id":3021,"aliases":["通宵舞者","allnight dancer"]},{"id":3010,"aliases":["还没回复吗大叔体","大叔体"]},{"id":3023,"aliases":["夜光糖果","7mai"]},{"id":3019,"aliases":["蜜熊","honey bear"]},{"id":3029,"aliases":["啾打针","打针","namiguru"]},{"id":3022,"aliases":["我们会成为花朵","花美奈","彩绿"]},{"id":3011,"aliases":["心灵感应","telepathy","deco27"]},{"id":3027,"aliases":["白昼热演","nuyuri"]},{"id":3079,"aliases":["你好我的世界","hello my world"]},{"id":3028,"aliases":["绝对一生靠这个活下去","咖喱伯爵"]},{"id":3026,"aliases":["在阳光下欢闹","hinata"]},{"id":3009,"aliases":["大大大大大讨厌","amala"]},{"id":3088,"aliases":["爱尖叫","lovelive","aiscream"]},{"id":3005,"aliases":["快乐幸运查比","章鱼噼的原罪","ano"]},{"id":3013,"aliases":["连接的手与手","水濑祈"]},{"id":3025,"aliases":["快子","tachyon","chubay"]},{"id":3032,"aliases":["周防帕特拉","恶魔大天使"]},{"id":3034,"aliases":["海胆之歌","中二之歌"]},{"id":3031,"aliases":["小小兰兰","彩虹社"]},{"id":3033,"aliases":["海胆","uni","中二"]},{"id":242,"aliases":["破烂木偶重混","garakuta remix"]},{"id":3037,"aliases":["丝带","ribbon"]},{"id":3036,"aliases":["拉下帷幕走向游行"]},{"id":3035,"aliases":["心跳流星击","田村由香里"]},{"id":3040,"aliases":["eve","夏娃"]},{"id":3042,"aliases":["兔子萝卜","胡萝卜","蔚蓝档案兔女郎"]},{"id":3041,"aliases":["故障街","蔚蓝档案"]},{"id":3038,"aliases":["etia","不断向前"]},{"id":3061,"aliases":["猎狐","fox hunt"]},{"id":3060,"aliases":["蓬松星云","桃寝"]},{"id":3056,"aliases":["言语废都","松下"]},{"id":3063,"aliases":["生命脚本","原口沙辅","nanahira"]},{"id":3051,"aliases":["vr战士","jacky"]},{"id":3050,"aliases":["罪恶装备梅伊","guilty gear may"]},{"id":3048,"aliases":["罪恶装备索尔","sol badguy"]},{"id":3049,"aliases":["罪恶装备快乐混沌","chaos"]},{"id":3047,"aliases":["罪恶装备主题曲","smell of the game"]},{"id":3044,"aliases":["hommarju","ravebox"]},{"id":3043,"aliases":["棱镜理论"]},{"id":3045,"aliases":["无答之星"]},{"id":3086,"aliases":["巨像","colossus"]},{"id":3046,"aliases":["帝国混乱","blacklolita"]},{"id":3058,"aliases":["三木谷奈々","slave vvr"]},{"id":3057,"aliases":["文学部","心跳文学部","ddlc"]},{"id":3059,"aliases":["奇奇怪解","kikikaitai"]},{"id":3055,"aliases":["san值直葬","理智归零"]},{"id":3064,"aliases":["高压女孩","high voltage girl"]},{"id":3054,"aliases":["洗澡资料","洗澡profile"]},{"id":3052,"aliases":["杂鱼","zako","杂鱼妹"]},{"id":3062,"aliases":["征服挑战","conquest challenge"]}];for(const a of BUILTIN_JP_ALIASES){aliasIndex.set(Number(a.id),a.aliases);}

const safeDate=value=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString('zh-CN',{hour12:false}):'未提供';
const pretty=value=>Number.isFinite(value)?fixed(value):'—';
function friendlyErrorMessage(err,fallback='加载失败，请稍后重试'){
 if(err?.name==='AbortError')return err.message||'请求已取消';
 const raw=String(err?.message??err??'').trim();
 const status=Number(err?.status)||0;
 const offline=typeof navigator!=='undefined'&&navigator.onLine===false;
 if(offline||/Failed to fetch|NetworkError|Load failed|ERR_NETWORK|fetch failed|dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(raw))return '网络连接失败，请检查网络后重试';
 if(status===429)return /[一-鿿]/.test(raw)&&raw!=='读取失败'?raw:'请求太频繁，请稍等几秒再试';
 if(status>=500)return /[一-鿿]/.test(raw)&&raw!=='读取失败'&&raw!=='服务未返回有效数据，请稍后重试'?raw:'服务器暂时不可用，请稍后重试';
 if(!raw||/^https?:\/\//i.test(raw)||(/^[A-Za-z0-9_:\s.,()/-]+$/.test(raw)&&!/\d{3}/.test(raw)))return fallback;
 return raw;
}
if(typeof window!=='undefined')window.friendlyErrorMessage=friendlyErrorMessage;
async function api(path,options={}){
 let response;
 try{
  response=await fetch(path,{credentials:'same-origin',...(path==='/api/session'?{cache:'no-store'}:{}),...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
 }catch(e){
  if(e?.name==='AbortError')throw e;
  const err=Error(friendlyErrorMessage(e));err.code='NETWORK';err.cause=e;throw err;
 }
 let data;
 try{data=await response.json()}catch{
  const err=Error(friendlyErrorMessage({status:response.status,message:'服务未返回有效数据，请稍后重试'}));
  err.status=response.status;err.code='INVALID_JSON';throw err;
 }
 if(response.status===401&&!path.startsWith('/api/auth/'))handleSignedOut();
 if(!response.ok){
  const rawMsg=[data.stage,data.error].filter(Boolean).join('：');
  const err=Error(friendlyErrorMessage({status:response.status,message:rawMsg||'读取失败'},'读取失败，请稍后重试'));
  err.status=response.status;err.code=data.code||'';throw err;
 }
 return data;
}
function goto(view){if(view==='studio'){tab='profile';page=1;render();if(typeof openToolboxDialog==='function')openToolboxDialog();return;}if(view==='categories')view='op';if(view==='records'||view==='all')resetAllRecordsSort();if(view==='records')recordsView='all';if(view==='all'||view==='b50'){recordsView=view;view='records'}tab=view;page=1;render();document.querySelector('.tabs')?.scrollIntoView({block:'start',behavior:low?'auto':'smooth'});}
function setRows(){setRowsBase();b50Selection=bestSelection(rows,current?.bests,current?.meta?.version||catalog?.meta?.version||24000);officialBests=b50Selection.official?b50Selection:null;bestKeys=new Map();for(const [group,label]of [['bests','B30'],['new_bests','N20']])for(const r of b50Selection[group]){bestKeys.set(key(r),label);const i=rows.findIndex(x=>key(x)===key(r));if(i>=0&&Number.isFinite(r.score)&&!Number.isFinite(rows[i].score)){const chart=rows[i];rows[i]={...chart,...r,title:chart.title,constant:chart.constant,score:r.score,played:true,rating:rating(chart.constant,r.score),op:power(chart.constant,r.score,r.score===1010000?'alljusticecritical':r.full_combo),full_combo:r.score===1010000?'alljusticecritical':r.full_combo};}else if(i<0)rows.push({id:r.id,title:r.song_name||'曲目 #'+r.id,artist:'曲库未找到对应曲目',genre:'未找到对应曲目',version:null,level_index:r.level_index,level:r.level||'?',constant:null,jacket:r.id,maxOp:0,score:r.score??null,played:true,rating:r.rating??null,op:r.over_power??null,full_combo:r.full_combo,unmatched:true});}}

function demoAccount(){const a=demoAccountBase();const chartMap=new Map(charts.map(c=>[key(c),c]));const records=a.scores.map(r=>({...chartMap.get(key(r)),...r,played:true,rating:rating(chartMap.get(key(r)).constant,r.score)}));const computed=profileRating(records,catalog?.meta?.version||24000);a.player.rating=computed.value;a.player.rating_possession='normal';a.recents=a.scores.slice(-12).reverse();a.meta={provider:'演示数据',version:catalog?.meta?.version||24000,warnings:[]};return a;}
function activate(a){const previous=current?.key;if(previous&&previous!==a.key){$('#comparePage').innerHTML='';delete $('#comparePage').dataset.ready;$('#communityPage').innerHTML='';delete $('#communityPage').dataset.ready;communityData=null;}activateBase(a);$('#avatar').src=a.player.character?.id?'/game-art/character/'+Number(a.player.character.id):'/asset/penguin';renderHealth();renderHome();if(typeof siteUser!=='undefined'&&siteUser&&a?.sourceId&&session79?.activeSourceId!==a.sourceId){session79.activeSourceId=a.sourceId;api('/api/account/active-source',{method:'POST',body:JSON.stringify({sourceId:a.sourceId})}).then(res=>{if(res?.activeSourceId)session79.activeSourceId=res.activeSourceId;if(typeof updateCommunitySourceStatus==='function')updateCommunitySourceStatus();}).catch(()=>{});}}
function searchMatch(r,q){
 if(typeof musicSearchMatch104==='function')return musicSearchMatch104(r,q);
 const scoped=typeof creatorQuery103==='function'?creatorQuery103(q):null;
 if(scoped)return creatorSearchMatch103(r,scoped.value,scoped.role);
 const value=normalizedAliasText(q);if(!value)return true;
 const cacheKey=JSON.stringify([r.id,r.title,r.artist,r.aliases]);
 if(!searchIndex.has(cacheKey)){
  const all=[r.title,r.artist,r.id,...(r.aliases||[]),...(aliasIndex.get(Number(r.id))||[]),...(pinyinData[r.id]||[])].join(' ');let roman='';
  if(globalThis.pinyinPro?.pinyin)roman=globalThis.pinyinPro.pinyin(all,{toneType:'none'})+' '+globalThis.pinyinPro.pinyin(all,{pattern:'first',toneType:'none'});
  if(searchIndex.size>20000)searchIndex.clear();searchIndex.set(cacheKey,normalizedAliasText(all+' '+roman));
 }
 return searchIndex.get(cacheKey).includes(value)||(typeof creatorSearchMatch103==='function'?creatorSearchMatch103(r,q):normalizedAliasText(r.note_designer).includes(value));
}
function selectionRows(){const raw=b50Selection?.selections||[],ver=typeof constantVersion!=='undefined'?constantVersion:undefined;return raw.map(r=>{const c=rows.find(x=>key(x)===key(r));if(!c)return null;const fcVal=r.score===1010000?'alljusticecritical':r.full_combo;return {...c,...r,title:c.title,full_combo:fcVal,rating:Number.isFinite(r.score)?rating(c.constant,r.score,ver):c.rating,op:power(c.constant,r.score,fcVal)};}).filter(Boolean).filter(listFilter);}
function recentRows(){
 const historical=typeof constantVersion!=='undefined'&&isEarlyHistoricalConstant(constantVersion);
 const chartByKey=new Map(charts.map(c=>[key(c),c]));
 const rowByKey=typeof rows!=='undefined'&&Array.isArray(rows)?new Map(rows.map(c=>[key(c),c])):new Map();
 const deletedList=typeof getDeletedRows107==='function'?getDeletedRows107():[];
 const deletedByKey=new Map(deletedList.map(c=>[key(c),c]));
 return (current?.recents||[]).map((r,i)=>{
  if(!r||!Number.isInteger(Number(r.id))||!Number.isInteger(Number(r.level_index)))return null;
  const k=Number(r.id)+':'+Number(r.level_index);
  const base=chartByKey.get(k)||rowByKey.get(k)||deletedByKey.get(k)||{
   id:Number(r.id),
   jacket:Number(r.origin_id||r.id),
   title:String(r.song_name||r.title||('曲目 #'+r.id)),
   artist:String(r.artist||''),
   genre:String(r.genre||''),
   level_index:Number(r.level_index),
   level:String(r.level||(Number(r.level_index)===5?'WE':'—')),
   constant:null,
   maxOp:null,
   version:null,
   songVersion:null,
   chartVersion:null,
   unmatched:true
  };
  const sc=Number.isFinite(Number(r.score))?Math.round(Number(r.score)):null;
  const fcVal=sc===1010000?'alljusticecritical':(r.full_combo||null);
  const isWE=Number(base.level_index)===5;
  const effConst=Number.isFinite(base.constant)?base.constant:null;
  const rt=(isWE||sc===null||effConst===null)?null:rating(effConst,sc,typeof constantVersion!=='undefined'?constantVersion:undefined);
  const opVal=(isWE||sc===null||effConst===null)?null:power(effConst,sc,fcVal);
  return {
   ...base,
   ...r,
   id:base.id,
   level_index:base.level_index,
   title:base.title||r.song_name||r.title||('曲目 #'+base.id),
   artist:base.artist||r.artist||'',
   ...(historical?{constant:base.constant,level:base.level,songVersion:base.songVersion,chartVersion:base.chartVersion,version:base.version}:{constant:base.constant,level:base.level||r.level,maxOp:base.maxOp}),
   score:sc,
   full_combo:fcVal,
   full_chain:r.full_chain||null,
   clear:r.clear||null,
   play_time:r.play_time||null,
   played:true,
   manual:false,
   corrected:false,
   rating:rt,
   op:opVal,
   recentIndex:i
  };
 }).filter(Boolean).filter(r=>{const q=$('#searchInput')?.value?.trim();return !q||matchesSearch(r,q);});
}
const baseCategoryMatches=matchesCategory;
matchesCategory=function(r,f){const min=$('#minConstant')?.value,max=$('#maxConstant')?.value;return baseCategoryMatches(r,f)&&(!(min||max)||Number.isFinite(r.constant))&&(!min||r.constant>=Number(min))&&(!max||r.constant<=Number(max));};
const basePersonalScope=isPersonalScope;
isPersonalScope=function(f){return basePersonalScope(f)&&!$('#minConstant')?.value&&!$('#maxConstant')?.value;};
function renderHealth(){if(!catalog||!current)return;const m=catalog.meta||{},c=current.meta||{};const source={live:'在线曲库',memory:'缓存曲库',stale:'过期缓存',snapshot:'内置快照'}[m.source]||'曲库';const unknown=rows.filter(r=>r.played&&r.score===null).length;$('#dataHealth').innerHTML=`<span><b>${esc(c.provider||'落雪 LXNS')}</b> · ${esc(m.region||'国服')} · 数据版本 ${esc(m.version||'未提供')} · ${source} · 曲库读取 ${m.retrievedAt?safeDate(m.retrievedAt):(m.packagedAt||'未提供')}</span><span>${demo?'演示数据，非真实玩家':`读取 ${safeDate(c.readAt||new Date(current.time).toISOString())} · 源站上传 ${safeDate(c.playerUploadedAt||current.player.upload_time)}`}</span><span>${current.scores.length} 条最佳记录 · ${unknown} 条分数未知${unknown?'，OP仅为已知下限':''}${m.versionMismatch?' · ⚠ 快照版本与请求版本不同':''}</span>${(c.warnings||[]).filter(w=>!w.startsWith('最近游玩')).map(w=>`<span class="data-warning">${esc(w)}</span>`).join('')}`;if($('.online'))$('.online').textContent=m.source==='live'||m.source==='memory'?'LXNS · 在线数据':'LXNS · 快照模式';}
function renderTrophies(){const root=$('#trophyProgress');if(!root)return;if(!trophyData.length){root.innerHTML='<p class="note">称号资料暂时无法读取，请稍后重试。</p>';return;}root.innerHTML=['Legend','Tribute','Spirit'].map(tier=>{const trophy=trophyData.find(t=>t.name===tier+' of '+trophyVersionName);if(!trophy)return '';const p=trophyProgress(trophy,rows);return `<article class="trophy-card"><img src="/game-art/trophy/${Number(trophy.id)||0}" alt="${esc(trophy.name)}" loading="lazy"><b>${esc(tier.toUpperCase())}</b><span>${p.complete} / ${p.total} 条件谱面</span><div class="mini-track"><i style="width:${p.total?p.complete/p.total*100:0}%"></i></div><button class="textbtn" data-trophy="${trophy.id}">${p.achieved?'记录已满足要求':'查看未完成 '+p.missing.length+' 首谱面'}</button></article>`;}).join('');$$('[data-trophy]').forEach(el=>el.onclick=()=>{const t=trophyData.find(t=>String(t.id)===el.dataset.trophy);goalKeys=new Set(trophyProgress(t,rows).missing.map(key));reset(false);goto('all');});}
function renderMatrix(){const dimension=$('#categoryBy').value,groups=new Map();for(const r of structural()){const value=String(dimension==='diff'?r.level_index:dimension==='version'?r.version:dimension==='genre'?(typeof normalizeGenreKey108==='function'?normalizeGenreKey108(r.genre):r.genre):dimension==='status'?(r.played?'played':'unplayed'):r.level);if(!groups.has(value))groups.set(value,[]);groups.get(value).push(r);}const entries=[...groups].sort(([a],[b])=>dimension==='level'?parseFloat(b)-parseFloat(a):dimension==='genre'&&typeof genreOrderIndex108==='function'?genreOrderIndex108(a)-genreOrderIndex108(b):a.localeCompare(b));$('#categoryCards').innerHTML=`<div class="table-scroll"><table class="record-table"><thead><tr><th>分类</th><th>谱面</th><th>已游玩</th><th>SSS+</th><th>SSS以上</th><th>AJ以上</th><th>FC以上</th><th>分类OP</th><th>缺口</th></tr></thead><tbody>${entries.map(([v,g])=>{const s=calculateProgress(g),label=dimension==='diff'?DIFF[v]:dimension==='version'?versionLabel(catalog.versions.find(x=>String(x.version)===v)):dimension==='genre'?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(v):v):dimension==='status'?(v==='played'?'已游玩':'未游玩'):v;return `<tr><td><button class="textbtn" data-matrix="${esc(v)}">${esc(label)}</button></td><td>${s.n}</td><td>${s.played}</td><td>${s.counts.sssp}</td><td>${s.counts.sssp+s.counts.sss}</td><td>${s.ac}</td><td>${s.cc}</td><td>${s.missing?'≥':''}${fixed(s.pct)}%</td><td>未FC ${s.n-s.cc} / 未AJ ${s.n-s.ac}</td></tr>`;}).join('')}</tbody></table></div>`;$$('[data-matrix]').forEach(e=>e.onclick=()=>{const v=e.dataset.matrix;if(dimension==='status')$(`[name="playStatus"][value="${v}"]`).checked=true;else $$(`[data-group="${dimension}"]`).forEach(i=>i.checked=i.value===v);goto('all');});}
function updateFilterFoldSummaries223(){
 const syncGroup=(group,foldId,sumId,fallback)=>{
  const sumEl=$('#'+sumId),foldEl=$('#'+foldId);
  if(!sumEl)return;
  const checked=$$(`[data-group="${group}"]:checked`);
  if(!checked.length){
   sumEl.textContent=fallback;
   sumEl.classList.remove('is-active223');
   if(foldEl)foldEl.classList.remove('has-active223');
   return;
  }
  const labels=checked.map(i=>String(i.dataset.chipLabel||i.parentElement?.textContent||'').trim()).filter(Boolean);
  sumEl.textContent=labels.length<=3?labels.join(' · '):`${labels.slice(0,2).join(' · ')} 等${labels.length}项`;
  sumEl.classList.add('is-active223');
  if(foldEl)foldEl.classList.add('has-active223');
 };
 const hitPill223=$('#filterHeadCount223');
 if(hitPill223&&typeof list!=='undefined'&&Array.isArray(list))hitPill223.textContent=list.length.toLocaleString()+' 谱';
 syncGroup('level','foldLevel223','foldSummaryLevel223','全部');
 syncGroup('version','foldVersion223','foldSummaryVersion223','全部');
 syncGroup('genre','foldGenre223','foldSummaryGenre223','全部');
 const exSum=$('#foldSummaryExtra223'),exFold=$('#foldExtra223');
 if(exSum){
  const parts=[];
  const minC=$('#minConstant')?.value,maxC=$('#maxConstant')?.value;
  if(minC||maxC)parts.push(`定数 ${minC||'1'}–${maxC||'17'}`);
  const rk=$('#rankFilter');
  if(rk?.value&&rk.value!=='0')parts.push(rk.selectedOptions?.[0]?.text?.replace(/\s*及以上$/,'+')||rk.value);
  const minS=$('#minScore')?.value,maxS=$('#maxScore')?.value;
  if(minS||maxS)parts.push('分数区间');
  const minO=$('#minOp')?.value,maxO=$('#maxOp')?.value;
  if(minO||maxO)parts.push(`OP ${minO||'0'}%–${maxO||'100'}%`);
  if($('#opInversionOnly146')?.checked)parts.push('OP 倒挂');
  if($('#comboFilter')?.value)parts.push($('#comboFilter').selectedOptions?.[0]?.text||'标记');
  if($('#fullChainOnly127')?.checked)parts.push('FULL CHAIN');
  exSum.textContent=parts.length?(parts.length<=2?parts.join(' · '):`${parts[0]} 等${parts.length}项`):'不限';
  exSum.classList.toggle('is-active223',parts.length>0);
  if(exFold)exFold.classList.toggle('has-active223',parts.length>0);
 }
}
function renderFilterActions(){
 for(const group of ['level','diff','version','genre']){const container=$('#'+({level:'levelFilters',diff:'diffFilters',version:'versionFilters',genre:'genreFilters'}[group]));const host=container?.closest('.filtergroup,.filter-fold223')||container?.parentElement;if(container&&!host?.querySelector(`[data-group-tools="${group}"]`)){const box=document.createElement('div');box.dataset.groupTools=group;box.className='group-tools';box.innerHTML=`<button class="textbtn" data-all="${group}">全选</button><button class="textbtn" data-invert="${group}">反选</button>`;container.parentElement.append(box);}}
 $$('[data-all]').forEach(e=>e.onclick=()=>{$$(`[data-group="${e.dataset.all}"]`).forEach(i=>i.checked=true);goalKeys=null;render();});$$('[data-invert]').forEach(e=>e.onclick=()=>{$$(`[data-group="${e.dataset.invert}"]`).forEach(i=>i.checked=!i.checked);goalKeys=null;render();});
 updateFilterFoldSummaries223();
 let chips=$('#conditionChips');if(!chips){chips=document.createElement('div');chips.id='conditionChips';chips.className='selected';$('#filterSummary').before(chips);}
 const selectedInputs=$$('[data-group]:checked');chips.innerHTML=selectedInputs.map((i,n)=>`<button class="condition-chip" data-remove-condition="${n}">${esc(i.dataset.chipLabel||i.parentElement.textContent)} ×</button>`).join('')+(goalKeys?'<button class="condition-chip" id="clearGoal">移除称号目标 ×</button>':'');const extras=[];for(const [id,label]of Object.entries({minConstant:'定数 ≥',maxConstant:'定数 ≤',rankFilter:'最低评级',comboFilter:'达成标记',minScore:'分数 ≥',maxScore:'分数 ≤',minOp:'OP% ≥',maxOp:'OP% ≤',searchInput:'搜索'})){const el=$('#'+id);if(el.value&&el.value!=='0')extras.push(`<button class="condition-chip" data-remove-extra="${id}">${esc(label)} ${esc(el.selectedOptions?.[0]?.text||el.value)} ×</button>`)}if($('#fullChainOnly127')?.checked)extras.push('<button class="condition-chip" data-remove-fc127>仅看 FULL CHAIN ×</button>');if($('#opInversionOnly146')?.checked)extras.push('<button class="condition-chip" data-remove-opinv146>低难度 OP 更高 ×</button>');if(playStatus()!=='all')extras.push(`<button class="condition-chip" data-remove-status>${playStatus()==='played'?'已游玩':'未游玩'} ×</button>`);chips.insertAdjacentHTML('beforeend',extras.join(''));$$('[data-remove-extra]').forEach(el=>el.onclick=()=>{$('#'+el.dataset.removeExtra).value=el.dataset.removeExtra==='rankFilter'?'0':'';page=1;render()});if($('[data-remove-fc127]'))$('[data-remove-fc127]').onclick=()=>{if($('#fullChainOnly127'))$('#fullChainOnly127').checked=false;page=1;render()};if($('[data-remove-opinv146]'))$('[data-remove-opinv146]').onclick=()=>{if(typeof toggleOpInversionQuick146==='function')toggleOpInversionQuick146(false,false);else{if($('#opInversionOnly146'))$('#opInversionOnly146').checked=false;page=1;render();}};if($('[data-remove-status]'))$('[data-remove-status]').onclick=()=>{$('[name="playStatus"][value="all"]').checked=true;page=1;render()};$$('[data-remove-condition]').forEach(e=>e.onclick=()=>{selectedInputs[Number(e.dataset.removeCondition)].checked=false;render();});if($('#clearGoal'))$('#clearGoal').onclick=()=>{goalKeys=null;render();};const fcCount108=selectedInputs.length+extras.length+(goalKeys?1:0),fcEl108=$('#filterCount');if(fcEl108){fcEl108.textContent=fcCount108?String(fcCount108):'';fcEl108.hidden=!fcCount108;}
}
function detail(r){if(!r)return;detailBase(r);const related=rows.filter(x=>x.id===r.id);const ownBest=Math.max(...related.filter(x=>isPlayerOPChart(x)&&!x.opLocked).map(x=>x.op||0),0);const songAliases173=(aliasIndex.get(Number(r.id))||[]).slice(0,8);$('#detailBody').insertAdjacentHTML('beforeend',`<p class="note">${r.play_time?'本次游玩 '+safeDate(r.play_time):r.recentIndex!==undefined?'源站未提供本次游玩时间':''}${r.recentIndex!==undefined?' · 当前页为本次记录，不是最佳成绩':''}</p><div class="detail-extra"><span>BPM ${esc(r.bpm||'—')}</span><span>谱师 ${esc(r.note_designer||r.designer||'未提供')}</span><span>物量 ${esc(typeof r.notes==='number'?r.notes:r.notes?.total||'未提供')}</span><span>${isPlayerOPChart(r)&&!r.opLocked&&r.op===ownBest&&ownBest?'玩家 OP 入选谱面':'该曲可比较其他难度'}</span></div>${songAliases173.length?`<div class="detail-aliases173" aria-label="常用别名"><b>常用别名</b>${songAliases173.map(a=>`<span class="detail-alias-chip173">${esc(a)}</span>`).join('')}</div>`:''}<button class="btn" id="editManualChart">手动录入此谱面</button><h3>同曲所有难度</h3><div class="difficulty-records">${related.map(x=>`<button data-detail-key="${key(x)}" class="btn ${x.level_index===r.level_index?'gold':''}">${DIFF[x.level_index]} ${x.level}<br>${x.score===null?'未取得分数':x.score.toLocaleString()} · ${x.full_combo||'—'}</button>`).join('')}</div><h3>目标分差</h3><p>${[['SS',1000000],['SS+',1005000],['SSS',1007500],['SSS+',1009000]].map(([n,v])=>`${n} ${r.score===null?'未知':r.score>=v?'已达到':'还差 '+(v-r.score).toLocaleString()+' 分'}`).join(' · ')}</p><button class="btn" id="useInCalculator">用该谱面计算目标</button>`);$('#editManualChart').onclick=()=>{window.__detailReturnTo164=null;window.__detailSuppressReturn164=true;$('#detailDialog').close();manualScoreEditor(r);};$$('[data-detail-key]').forEach(e=>e.onclick=()=>{const row=rows.find(x=>key(x)===e.dataset.detailKey);window.__detailSuppressReturn164=true;$('#detailDialog').close();detail(row);});$('#useInCalculator').disabled=!Number.isFinite(r.constant);$('#useInCalculator').onclick=()=>{window.__detailReturnTo164=null;window.__detailSuppressReturn164=true;$('#calcConstant').value=r.constant;$('#calcScore').value=r.score??1009000;$('#detailDialog').close();$('#calcCombo').value=r.full_combo==='fullcombo'?'fullcombo':['alljustice','alljusticecritical'].includes(r.full_combo)?'alljustice':'';$('#ratingConstant').value=r.constant;$('#ratingScore').value=r.score??1009000;goto('calculator');calculator();ratingCalculator();};if(typeof mountConstantHistoryChart143==='function'&&Number(r.level_index)<5)mountConstantHistoryChart143($('#detailBody'),r);}
function accountsList(){const visible=accounts.filter(a=>canViewAccount(a,siteUser,cloudSources)&&!a.sourceId&&!a.empty);$('#accountList').innerHTML=siteUser?cloudSources.map(s=>`<div class="accountitem"><span>${esc(s.player.name)}<small>${esc(sourceProviderShort226(s))}${['csv','json'].includes(s.provider)?'':' · '+esc(s.friend_code)}</small></span><div><button class="btn small ${String(current?.sourceId)===String(s.id)?'is-selected226':'gold'}" data-cloud-view="${s.id}">${String(current?.sourceId)===String(s.id)?'✓ 已选择':'选择'}</button>${s.provider==='csv'||s.provider==='direct'?'':`<button class="textbtn" data-cloud-sync="${s.id}">同步</button>`}</div></div>`).join('')+visible.map(a=>`<div class="accountitem"><span>${esc(profilePlayerName(a))}<small>本账号离线导入</small></span><button class="btn small" data-local-view="${esc(a.key)}">选择</button></div>`).join(''):`<p>选择不同水平的演示玩家，查看资料卡、成绩与收藏品进度。</p><div class="demo-player-grid">${personalDemoPresets().map(d=>`<button class="btn demo-choice ${current?.demoId===d.id?'gold':''}" data-demo-choice="${d.id}">${esc(demoPresetLabel(d))}<small>${esc(d.description)}</small></button>`).join('')}</div>`;$$('[data-local-view]').forEach(b=>b.onclick=()=>{activate(visible.find(a=>a.key===b.dataset.localView));$('#accountsDialog').close()});$$('[data-demo-choice]').forEach(b=>b.onclick=()=>{if(siteUser)return;activate(demoAccount(b.dataset.demoChoice));$('#accountsDialog').close()});$('#demoBtn').hidden=!!siteUser;$('#addAccountBtn').textContent=siteUser?'＋ 绑定新数据源':'登录后绑定数据源';wireCloudButtons();}
let quickSyncSourceId=null;
function sourceProviderShort226(s){
 return s?.provider==='direct'?'直连':s?.provider==='rinnet'?'RinNET':s?.provider==='shironet'?'ShiroNet':s?.provider==='fish'?'水鱼':s?.provider==='lxns'?'落雪':['csv','json'].includes(s?.provider)?s.provider.toUpperCase():'数据源';
}
function sourceProviderLabel(s){
 if(s?.mode==='prod-snapshot'){
  const orig=s.provider==='direct'?'直连':s.provider==='rinnet'?'RinNET':s.provider==='shironet'?'ShiroNet':s.provider==='fish'?'水鱼':s.provider==='lxns'?'落雪':['csv','json'].includes(s.provider)?s.provider.toUpperCase():'档案';
  return '正式站只读快照 · '+orig;
 }
 return s?.provider==='direct'?'直连':s?.provider==='rinnet'?'私服卡号 · RinNET':s?.provider==='shironet'?'私服卡号 · ShiroNet':s?.provider==='fish'?(s.mode==='fish-oauth'?'水鱼 · 账号授权':'水鱼 · Import-Token'):['csv','json'].includes(s?.provider)?s.provider.toUpperCase()+' 导入':s?.mode==='oauth'?'落雪 · 账号授权':s?.mode==='developer'?'落雪 · 开发者查询':'落雪 · 个人 API 密钥';
}
function isSyncableSource(s){
 return Boolean(s&&s.mode!=='prod-snapshot'&&s.provider!=='manual'&&s.provider!=='direct'&&!['csv','json'].includes(s.provider)&&!['CSV 导入','JSON 导入','DeepChuni 直连'].includes(s.meta?.provider));
}
function preferredQuickSyncSource(){
 const syncable=cloudSources.filter(isSyncableSource);
 if(!siteUser||!syncable.length)return null;
 if(quickSyncSourceId){
  const pinned=syncable.find(s=>s.id===quickSyncSourceId);
  if(pinned)return {id:pinned.id,source:pinned,mode:'priority'};
 }
 if(current?.sourceId&&isSyncableSource(current)){
  const active=syncable.find(s=>s.id===current.sourceId)||current;
  return {id:active.id,source:active,mode:'current'};
 }
 return {id:syncable[0].id,source:syncable[0],mode:'fallback'};
}
async function setQuickSyncSource(sourceId){
 const res=await api('/api/account/quick-sync',{method:'POST',body:JSON.stringify({sourceId:sourceId||null})});
 quickSyncSourceId=res.quickSyncSourceId||null;
 await refreshSession();
 return quickSyncSourceId;
}
async function loadCloud(id){const data=await api('/api/sources/'+id);const account={...data,key:'cloud-'+id,time:Date.parse(data.meta.readAt)||Date.now()};accounts=accounts.filter(a=>a.key!==account.key);accounts.push(account);activate(account);return account;}
async function syncCloud(id){toast('正在读取数据源成绩…');try{const data=await api('/api/sources/'+id+'/sync',{method:'POST',body:'{}'});accounts=accounts.filter(a=>a.sourceId!==id);const a={...data,key:'cloud-'+id,time:Date.now()};accounts.push(a);activate(a);await refreshSession();toast('同步完成');}catch(e){toast(e.message);}}
function wireCloudButtons(){$$('[data-cloud-view]').forEach(e=>e.onclick=async()=>{try{await loadCloud(e.dataset.cloudView);e.closest('dialog')?.close();goto('profile');}catch(err){toast(err.message)}});$$('[data-cloud-sync]').forEach(e=>e.onclick=()=>syncCloud(e.dataset.cloudSync));$$('[data-source-delete]').forEach(e=>e.onclick=async()=>{try{await api('/api/sources/'+e.dataset.sourceDelete,{method:'DELETE'});accounts=accounts.filter(a=>a.sourceId!==e.dataset.sourceDelete);const wasCurrent=current.sourceId===e.dataset.sourceDelete;await refreshSession();if(wasCurrent)await selectSessionPlayer();renderAccountCenter();}catch(err){toast(err.message)}});}
async function refreshSession(){const s=await api('/api/session');session79=s;siteUser=s.user;window.__dcCloudProfileCard236=s.user?(s.profileCard||null):null;manualScores=s.user?s.manualScores||[]:[];cloudSources=s.sources||[];quickSyncSourceId=siteUser?(s.quickSyncSourceId||cloudSources.find(x=>x.quickSyncPriority)?.id||null):null;oauthReady=s.oauthReady;fishReady=!!s.fishOAuthReady;qqReady=s.qqReady;$('#siteAccountBtn').textContent=siteUser?siteUser.display_name:'登录 / 注册';if(s.devSite||document.documentElement.dataset.deepchuniDev){const brand=$('.brand');if(brand&&!$('#devSiteBadge')){const rev=String(s.devRevision||document.documentElement.dataset.deepchuniDev||'').slice(0,7);const pill=document.createElement('mark');pill.id='devSiteBadge';pill.className='dev-site-badge';pill.textContent='DEV';pill.title='DeepChuni 测试站'+(rev?' ('+rev+')':'')+' · 公开数据只读镜像自正式站，测试站内修改完全隔离，绝不影响正式站';brand.appendChild(pill);}}$('#oauthBind').innerHTML=siteUser?'<div class="auth-source-options">'+(oauthReady?oauth79Form('lxns',{id:'lxnsOAuthBind',label:'一键绑定落雪成绩'}):'')+(fishReady?oauth79Form('fish',{id:'fishOAuthBind',label:'一键绑定水鱼成绩'}):'')+(s.devHandoffRefresh?'<form action="/api/dev-handoff/start" method="post"><button type="submit" class="btn gold" id="bindDevHandoffBtn">从正式站导入只读成绩快照</button></form>':'')+'</div><p class="note">'+(s.devHandoffEnabled&&!oauthReady&&!fishReady?'正式站快照仅可在对应授权账号内刷新。测试站本地账号请先退出，再选择正式站授权登录。':'点击按钮前往源站完成只读授权，同意后会自动回到本站并刷新最新成绩与角色头像。')+'</p>':'<p class="note">请先登录本站账号，再进行只读授权读取你的中二成绩。</p>';applyAccessUI();if(current&&!canViewAccount(current,siteUser,cloudSources))activate(siteUser?emptyAccount():demoAccount());else if(current&&catalog)setRows();return s;}
let authMode='login';
async function completeAccountSignIn(result,message='已登录'){
 const expected=result?.user?.id,session=await refreshSession();
 if(!expected||session.user?.id!==expected)throw Error('登录会话未保存。请使用 '+location.origin+'，并允许本站 Cookie 后重试。');
 await selectSessionPlayer();
 if(siteUser?.id!==expected||!current||isDemo(current)||!canViewAccount(current,siteUser,cloudSources))throw Error('登录状态未能保持，请重新登录。');
 renderAccountCenter();
 const dialog=$('#siteAccountDialog');if(dialog.open)dialog.close();
 goto('profile');toast(message);
}
function renderAccountCenter(){const root=$('#siteAccountBody');
 if(!siteUser){
  if(authMode==='reset'){
   root.innerHTML=`<p><b>重置密码</b></p><p class="note">忘记原密码？绑定了落雪的账号可用落雪登录，其他账号请联系管理员重置。</p><form id="siteAuthForm"><label>用户名<input id="siteUsername" required autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" placeholder="3–24位字母、数字或下划线"></label><label>原密码<input id="siteResetCredential" type="password" required maxlength="128" autocomplete="current-password" placeholder="当前使用的密码"></label><label>新密码<input id="sitePassword" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="至少10位字母或数字"></label><label>确认新密码<input id="siteConfirmPassword" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="再次输入新密码"></label><p class="err" id="siteAuthError" role="alert"></p><button class="btn gold" id="authSubmit">重置并登录</button><div class="auth-switch-links"><button type="button" class="textbtn" id="backToLogin">← 返回登录</button><button type="button" class="textbtn" id="switchToRegister">还没有账号？注册</button></div></form>`;
   $('#backToLogin').onclick=()=>{authMode='login';renderAccountCenter();};
   $('#switchToRegister').onclick=()=>{authMode='register';renderAccountCenter();};
   $('#siteAuthForm').onsubmit=async e=>{
    e.preventDefault();
    const p1=$('#sitePassword').value,p2=$('#siteConfirmPassword').value;
    if(p1!==p2){$('#siteAuthError').textContent='两次输入的新密码不一致';return;}
    $('#authSubmit').disabled=true;
    try{
     const res=await api('/api/auth/reset-password',{method:'POST',body:JSON.stringify({username:$('#siteUsername').value,credential:$('#siteResetCredential').value,password:p1,confirmPassword:p2})});
     await completeAccountSignIn(res,res.message||'密码重置成功，已自动登录');
    }catch(err){$('#siteAuthError').textContent=err.message;}finally{if($('#authSubmit'))$('#authSubmit').disabled=false;}
   };
   return;
  }
  const isReg=authMode==='register';
  const devHandoffCard=session79?.devHandoffEnabled?'<section class="dev-handoff-card" aria-label="正式站账号授权登录"><div class="dev-handoff-head"><b>使用正式站账号授权登录</b><span>推荐 · 免重复注册与绑定</span></div><p class="note">经你在 deepchuni.xyz 明确同意后，单向导入你的成绩只读快照并签发独立测试站会话；不共享密码、令牌或管理员权限，测试站修改绝不影响正式站。</p><form action="/api/dev-handoff/start" method="post"><button type="submit" class="btn gold" id="devHandoffLoginBtn">使用正式站 DeepChuni 账号登录 ↗</button></form></section>':'';
  root.innerHTML=`${devHandoffCard}<p>登录后保存成绩、参与许愿箱讨论。第一次使用可以先注册。</p><form id="siteAuthForm"><label>用户名<input id="siteUsername" required autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" placeholder="3–24位字母、数字或下划线"></label><label>密码<input id="sitePassword" type="password" required minlength="10" maxlength="128" autocomplete="${isReg?'new-password':'current-password'}" placeholder="至少10位"></label>${isReg?'<label>显示名<input id="siteDisplayName" maxlength="32"></label>':''}<p class="err" id="siteAuthError" role="alert"></p><button class="btn gold" id="authSubmit">${isReg?'注册并登录':'登录'}</button><div class="auth-switch-links"><button type="button" class="textbtn" id="switchAuth">${isReg?'已有账号，返回登录':'还没有账号？注册'}</button><button type="button" class="textbtn" id="forgotAuth">忘记密码</button></div></form>`;
  $('#switchAuth').onclick=()=>{authMode=isReg?'login':'register';renderAccountCenter();};
  $('#forgotAuth').onclick=()=>{authMode='reset';renderAccountCenter();};
  $('#siteAuthForm').onsubmit=async e=>{e.preventDefault();const button=$('#authSubmit');if(button.disabled)return;button.disabled=true;try{const result=await api('/api/auth/'+(isReg?'register':'login'),{method:'POST',body:JSON.stringify({username:$('#siteUsername').value,password:$('#sitePassword').value,displayName:$('#siteDisplayName')?.value})});await completeAccountSignIn(result);}catch(err){const error=$('#siteAuthError');if(error)error.textContent=err.message;}finally{if($('#authSubmit'))$('#authSubmit').disabled=false;}};
  return;
 }
 root.innerHTML=`<p class="account-identity"><b>${esc(siteUser.display_name)}</b> @${esc(siteUser.username)}</p>${session79?.devHandoffRefresh?'<div class="dev-handoff-card dev-handoff-compact"><form action="/api/dev-handoff/start" method="post"><button type="submit" class="btn small gold" id="devHandoffRefreshBtn">从正式站刷新成绩快照 ↗</button></form><small class="note">测试站写入完全独立，不影响正式站与上游查分器。</small></div>':''}${fishReady?'<form action="/api/oauth/fish/start" method="post" data-fish-authorize><button class="btn gold" id="accountFishOAuth">一键绑定水鱼成绩</button></form>':''}<form id="accountSettings"><label>显示名<input id="accountDisplay" value="${esc(siteUser.display_name)}" maxlength="32" required></label><label>关联 QQ 号码<input id="accountQQ" value="${esc(siteUser.qq||'')}" inputmode="numeric" pattern="[1-9][0-9]{4,11}" placeholder="留空可解除关联"></label><small class="account-qq-hint93">qq账号可用于重置密码</small><button class="btn" type="submit">保存账号资料</button><span id="settingsStatus" role="status"></span></form><label class="checkbox-row account-pref-del313" title="开启后网页查分、分数列表、自定义分表与 QQ 机器人默认包含对应区服历史删除曲"><input type="checkbox" id="accountDefaultIncludeDeleted313"${(siteUser.preferences?.defaultIncludeDeleted===true||window.readDefaultIncludeDeleted313?.())?' checked':''}><span>默认包含删除曲（网页 &amp; QQ 机器人同步）</span></label>${qqReady?siteUser.qq_verified?'<button class="btn" id="unlinkQQ">解除QQ身份关联</button>':'<a class="btn gold" href="/api/oauth/qq/start" target="_top">QQ互联授权并绑定</a>':''}<h3>我的数据源</h3>${cloudSources.length?cloudSources.map(s=>`<div class="accountitem"><div><b>${esc(s.player.name)}</b><small>${esc(sourceProviderLabel(s))}${['csv','json'].includes(s.provider)||s.mode==='prod-snapshot'?'':' · '+esc(s.friend_code)}</small></div><div><button class="btn small" data-cloud-view="${s.id}">选择</button>${s.provider==='csv'||s.provider==='direct'||s.mode==='prod-snapshot'?'':`<button class="textbtn" data-cloud-sync="${s.id}">同步</button>`}<button class="textbtn" data-source-delete="${s.id}">解除</button></div></div>`).join(''):'<p>还没有绑定数据源。</p>'}<button class="btn gold" id="accountBind">＋ 绑定数据源 / 导入成绩</button><section class="account-openapi-card228" id="openApiCard228" aria-label="开放 API 与个人密钥"><div class="openapi-head228"><h4>开放 API 与个人密钥</h4><a class="btn small openapi-doc-link228" href="/api-docs" target="_blank" rel="noopener">API 文档 ↗</a></div><p class="note" id="openApiStatus228">正在读取个人 API Key 状态…</p><div class="openapi-secret-row228" id="openApiSecretRow228" hidden><input type="text" id="openApiSecretInput228" readonly aria-label="新签发的个人 API Key"><button type="button" class="btn small gold" id="openApiCopyBtn228">复制密钥</button></div><label class="openapi-scope-chk228"><input type="checkbox" id="openApiAllowTodoWrite228"><span>允许通过 API 增删待打清单（<code>todos:write</code>，默认仅只读）</span></label><div class="openapi-actions228"><button type="button" class="btn small gold" id="openApiIssueBtn228">生成个人密钥</button><button type="button" class="btn small" id="openApiRevokeBtn228" hidden>吊销密钥</button></div></section><div class="account-password-card"><div class="account-card-header"><h4>修改密码</h4><small>验证原密码并设置新密码；完成后自动登出其他设备</small></div><form id="passwordForm"><label>原密码<div class="pwd-input-wrap"><input name="oldPassword" id="oldPasswordInput" type="password" autocomplete="current-password" required maxlength="128" placeholder="当前密码"><button type="button" class="pwd-toggle-btn" data-pwd-toggle="oldPasswordInput" title="切换显示">显隐</button></div></label><label>新密码<div class="pwd-input-wrap"><input name="password" id="newPasswordInput" type="password" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="至少10位新密码"><button type="button" class="pwd-toggle-btn" data-pwd-toggle="newPasswordInput" title="切换显示">显隐</button></div></label><label>确认新密码<div class="pwd-input-wrap"><input name="confirmPassword" id="confirmPasswordInput" type="password" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="再次输入新密码"><button type="button" class="pwd-toggle-btn" data-pwd-toggle="confirmPasswordInput" title="切换显示">显隐</button></div></label><p class="err" id="passwordResetError" role="alert"></p><button class="btn gold" id="passwordSubmitBtn">确认重置并更新密码</button></form></div><details class="account-danger-card127"><summary><h4>注销账号与擦除云端数据</h4></summary><p class="note">注销将永久删除本站账号、全部数据源凭据、成绩快照、群体样本、排行榜记录及社区上传图片，不可恢复。</p><form id="deleteAccountForm127"><label>输入用户名 <b>${esc(siteUser.username)}</b> 确认<input id="deleteAccountUser127" required autocomplete="off" placeholder="${esc(siteUser.username)}"></label>${session79?.passwordLoginEnabled!==false?'<label>当前密码<input id="deleteAccountPwd127" type="password" required autocomplete="current-password" maxlength="128" placeholder="输入当前密码验证"></label>':''}<p class="err" id="deleteAccountErr127" role="alert"></p><button class="btn danger" id="deleteAccountBtn127" type="submit">永久注销并擦除全部数据</button></form></details><button class="textbtn" id="logoutAccount">退出登录</button>`;
 if(siteUser.admin_access)root.insertAdjacentHTML('afterbegin','<section class="account-admin-shortcut222" aria-label="管理员快捷入口"><div class="account-admin-head222"><span class="account-admin-badge222">站点管理员</span><a class="btn gold" href="/admin">进入管理后台 ↗</a></div><div class="account-admin-links222"><a class="btn small" href="/admin#users">用户管理</a><a class="btn small" href="/admin#announcements">公告发布</a><a class="btn small" href="/admin#qqbot">QQ 机器人</a><a class="btn small" href="/admin#aliases">别名审计</a></div></section>');
 $('#accountSettings').onsubmit=async e=>{e.preventDefault();try{const data=await api('/api/account',{method:'PATCH',body:JSON.stringify({displayName:$('#accountDisplay').value,qq:$('#accountQQ').value})});siteUser=data.user;$('#settingsStatus').textContent='已保存';$('#siteAccountBtn').textContent=siteUser.display_name;}catch(err){$('#settingsStatus').textContent=err.message;}};
 if($('#accountDefaultIncludeDeleted313'))$('#accountDefaultIncludeDeleted313').onchange=e=>{if(typeof window.setDefaultIncludeDeleted313==='function')window.setDefaultIncludeDeleted313(Boolean(e.target.checked),{notify:true,syncCloud:true});};
 $('#accountBind').onclick=()=>{$('#siteAccountDialog').close();show('bindDialog');};
 $('#logoutAccount').onclick=async()=>{await api('/api/auth/logout',{method:'POST',body:'{}'});handleSignedOut();await refreshSession();renderAccountCenter();toast('已退出登录，当前仅展示演示档案');};
 if($('#unlinkQQ'))$('#unlinkQQ').onclick=async()=>{try{await api('/api/account/qq',{method:'DELETE'});await refreshSession();renderAccountCenter();}catch(e){toast(e.message)}};
 $$('[data-pwd-toggle]').forEach(b=>{b.onclick=()=>{const input=$('#'+b.dataset.pwdToggle);if(input)input.type=input.type==='password'?'text':'password';};});
 $('#passwordForm').onsubmit=async e=>{
  e.preventDefault();
  const form=e.target,formData=new FormData(form),p1=formData.get('password'),p2=formData.get('confirmPassword');
  if(p1!==p2){$('#passwordResetError').textContent='两次输入的新密码不一致';return;}
  $('#passwordResetError').textContent='';$('#passwordSubmitBtn').disabled=true;
  try{
   const res=await api('/api/account/password',{method:'POST',body:JSON.stringify(Object.fromEntries(formData))});
   form.reset();toast(res.message||'密码已成功修改，其他设备已退出');
  }catch(err){$('#passwordResetError').textContent=err.message;}finally{if($('#passwordSubmitBtn'))$('#passwordSubmitBtn').disabled=false;}
 };
 if($('#deleteAccountForm127'))$('#deleteAccountForm127').onsubmit=async e=>{
  e.preventDefault();
  const btn=$('#deleteAccountBtn127'),errEl=$('#deleteAccountErr127');
  errEl.textContent='';btn.disabled=true;
  try{
   const res=await api('/api/account',{method:'DELETE',body:JSON.stringify({confirmUsername:$('#deleteAccountUser127').value.trim(),password:$('#deleteAccountPwd127')?.value||''})});
   handleSignedOut();await refreshSession();renderAccountCenter();$('#siteAccountDialog')?.close();toast(res.message||'账号及云端数据已永久注销');
  }catch(err){errEl.textContent=err.message;}finally{if(btn)btn.disabled=false;}
 };
  wireCloudButtons();
  wireOpenApiKeyCard228();
}
function wireOpenApiKeyCard228(){
 const card=$('#openApiCard228');if(!card||!siteUser)return;
 const statusEl=$('#openApiStatus228'),secretRow=$('#openApiSecretRow228'),secretInput=$('#openApiSecretInput228');
 const copyBtn=$('#openApiCopyBtn228'),issueBtn=$('#openApiIssueBtn228'),revokeBtn=$('#openApiRevokeBtn228'),todoChk=$('#openApiAllowTodoWrite228');
 const paintMeta=d=>{
  if(!statusEl)return;
  if(d?.hasKey){
   const scopeTxt=d.allowTodoWrite?'只读 + 待打写入':'仅只读（成绩 / B50 / OP / 收藏）';
   const usedTxt=d.lastUsedAt?' · 上次调用 '+new Date(d.lastUsedAt).toLocaleString('zh-CN'):'';
   statusEl.innerHTML=`当前密钥：<code>${esc(d.mask)}</code> · 权限：${esc(scopeTxt)}${esc(usedTxt)}`;
   if(issueBtn)issueBtn.textContent='轮换密钥';
   if(revokeBtn)revokeBtn.hidden=false;
   if(todoChk)todoChk.checked=Boolean(d.allowTodoWrite);
  }else{
   statusEl.textContent='公开接口免认证可用；签发个人密钥后可通过 Bearer 或 X-API-Key 读取个人数据。';
   if(issueBtn)issueBtn.textContent='生成个人密钥';
   if(revokeBtn)revokeBtn.hidden=true;
  }
 };
 api('/api/open-api/key').then(paintMeta).catch(()=>{if(statusEl)statusEl.textContent='暂无法读取 API Key 状态，请稍后重试。';});
 if(issueBtn)issueBtn.onclick=async()=>{
  issueBtn.disabled=true;
  try{
   const res=await api('/api/open-api/key',{method:'POST',body:JSON.stringify({allowTodoWrite:Boolean(todoChk?.checked)})});
   if(res?.apiKey&&secretInput&&secretRow){
    secretInput.value=res.apiKey;
    secretRow.hidden=false;
   }
   paintMeta({hasKey:true,mask:res?.meta?.mask,allowTodoWrite:Boolean(todoChk?.checked),lastUsedAt:null});
   toast('已签发新的个人 API Key（仅本次完整展示，请立即复制保存；旧密钥已自动失效）');
  }catch(err){toast(err?.message||'签发密钥失败');}finally{issueBtn.disabled=false;}
 };
 if(copyBtn)copyBtn.onclick=async()=>{
  const val=secretInput?.value||'';if(!val)return;
  try{await navigator.clipboard.writeText(val);toast('已复制个人 API Key');}catch{secretInput.select();document.execCommand?.('copy');toast('已选中密钥，请复制');}
 };
 if(revokeBtn)revokeBtn.onclick=async()=>{
  revokeBtn.disabled=true;
  try{
   await api('/api/open-api/key',{method:'DELETE'});
   if(secretRow)secretRow.hidden=true;
   if(secretInput)secretInput.value='';
   paintMeta({hasKey:false});
   toast('个人 API Key 已吊销失效');
  }catch(err){toast(err?.message||'吊销失败');}finally{revokeBtn.disabled=false;}
 };
}
async function bind(e){e.preventDefault();if(!siteUser){$('#bindDialog').close();show('bindDialog');return}const mode=$('#authMode')?.value||'personal',isPriv=mode==='rinnet'||mode==='shironet',privLabel=mode==='shironet'?'ShiroNet':'RinNET',button=$('#connectBtn');button.disabled=true;button.textContent=isPriv?`正在从 ${privLabel} 读取玩家与成绩…`:'正在读取玩家与成绩…';$('#bindError').textContent='';try{const input={mode,token:$('#tokenInput').value.trim(),lookup:$('#lookupMode')?.value||'friend',friend:$('#friendInput')?.value?.trim()||''};const data=await api('/api/sources',{method:'POST',body:JSON.stringify(input)});const a={...data,key:data.sourceId?'cloud-'+data.sourceId:String(data.player.friend_code||data.player.name),time:Date.now()};accounts=accounts.filter(x=>x.key!==a.key);accounts.push(a);$('#tokenInput').value='';await refreshSession();activate(a);$('#bindDialog').close();goto('profile');toast('已绑定 '+data.player.name+' · 已保存到账号');}catch(err){const em=String(err?.message||'绑定失败');const suffix=isPriv?((/卡号|超时|中转|繁忙|未配置/.test(em))?'。':`。请确认 20 位卡号正确且已在 ${privLabel} 游玩过。`):'。请检查所选数据源和密钥是否匹配。';$('#bindError').textContent=em.replace(/[。.]$/,'')+suffix;}finally{button.disabled=false;button.textContent=(typeof BIND_BTN_LABELS!=='undefined'&&BIND_BTN_LABELS[mode])||'绑定并同步';}}
async function init(){
 if(globalThis.location?.pathname==='/qq-bot/render')return;
 document.body.classList.remove('boot-failed');
 document.body.classList.add('app-loading');
 try{
  await Promise.resolve();
  const useSingleCnBoot=libraryRegion==='cn'&&Number(constantVersion)===24527&&typeof fetchQueryCatalog==='function';
  const preloadQuery=typeof fetchQueryCatalog==='function'?fetchQueryCatalog(libraryRegion,constantVersion).catch(err=>{if(useSingleCnBoot)throw err;return null;}):Promise.resolve(null);
  const fastCatTask=useSingleCnBoot?Promise.resolve(null):api('/api/catalog?fast=1');
  const [data,,trophiesRes,qData]=await Promise.all([fastCatTask,refreshSession(),api('/api/profile-trophies').catch(()=>null),preloadQuery]);
  const cnBaseFromQuery=useSingleCnBoot&&qData?{...qData,meta:{...qData.meta,version:Number(qData.meta?.availabilityVersion||24000),requestedVersion:Number(qData.meta?.availabilityVersion||24000)}}:null;
  catalog=useSingleCnBoot?cnBaseFromQuery:data;if(cnBaseFromQuery&&typeof baseCatalog!=='undefined')baseCatalog=cnBaseFromQuery;if(trophiesRes?.trophies)trophyData=trophiesRes.trophies;if(qData?.songs){queryCatalog=qData;queryBusy=false;queryError='';activeQueryKey=libraryRegion+':'+constantVersion;}
  makeCharts();setupFilters();tab='profile';calculator();if(!document.body.dataset.controlsReady){installFeatureControls();document.body.dataset.controlsReady='1';}
  const callbackSource=['fish','lxns','prod-snapshot'].includes(new URL(location.href).searchParams.get('linked'))?new URL(location.href).searchParams.get('source'):null;await selectSessionPlayer(callbackSource?'cloud-'+callbackSource:localStorage.getItem('chuni-active'));document.body.classList.remove('app-loading','boot-failed');
  const qqExport=new URL(location.href).searchParams,qqKind=qqExport.get('qqExport'),qqLevel=qqExport.get('level');
  if(['constants','scores'].includes(qqKind)&&/^\d{1,2}\+?$/.test(qqLevel||'')){
   if(qqKind==='scores'&&(!siteUser||current?.empty))toast('登录并选择已同步的档案后，即可导出分数列表。');
   else openShareExport(qqKind==='scores'?'level':'const-table',{
    level:qqLevel,lockLevel:qqKind==='scores',region:qqExport.get('region'),version:Number(qqExport.get('version'))
   }).catch(()=>toast('暂时无法打开导出，请从工具箱进入。'));
  }
  const loadLiveAliases222=(bust=false)=>api(bust?('/api/aliases?fast=1&_='+Date.now()):'/api/aliases?fast=1').then(d=>{aliasIndex.clear();for(const a of d.aliases||[]){const sid=Number(a.id||a.song_id),incoming=a.aliases||a.alias||[];if(!Number.isFinite(sid)||!incoming.length)continue;aliasIndex.set(sid,[...new Set(incoming)]);}if(d.creatorOverrides){if(typeof window!=='undefined')window.__dcPendingCreatorOverrides222=d.creatorOverrides;if(typeof applyCreatorAliasOverrides222==='function')applyCreatorAliasOverrides222(d.creatorOverrides);}aliasVersion173++;searchIndex.clear();if(typeof songDirCache152!=='undefined')songDirCache152={key:'',list:null};if(typeof todoSongCatalogCache166!=='undefined')todoSongCatalogCache166=null;if(typeof scheduleSearchWarm104==='function')scheduleSearchWarm104(true);if(typeof resetChunirecSearch91==='function')resetChunirecSearch91();if(bust&&typeof window.DeepChuni107?.isComboActive==='function'&&window.DeepChuni107.isComboActive())render();else if($('#searchInput')?.value?.trim())render();}).catch(()=>{});
  loadLiveAliases222(false);
  if(typeof window!=='undefined'&&!window.__dcAliasSyncWired222){window.__dcAliasSyncWired222=true;window.addEventListener('storage',e=>{if(e?.key==='dc-alias-rev222')loadLiveAliases222(true);});}
  await resumeLXNSRegistration84();const url=new URL(location.href);if(url.searchParams.has('authPending'))toast('账号授权正在完成，请稍后刷新查看成绩');if(url.searchParams.has('authError'))toast(url.searchParams.get('authError'));if(url.searchParams.get('dev_handoff')==='cancelled')toast('已取消正式站账号授权');if(url.searchParams.get('lxnsWriteReady')==='1'){try{localStorage.setItem('chuni-direct-sync-lxns',JSON.stringify(true));}catch{}toast('已获得落雪写入权限，并自动开启「直连同步写回落雪」');}else if(!(typeof resumeLXNSLogin93==='function'&&resumeLXNSLogin93(url))&&url.searchParams.has('linked'))toast(url.searchParams.get('linked')==='qq'?'QQ身份已验证并关联':url.searchParams.get('linked')==='fish'?'水鱼成绩已绑定，可以开始查分啦':url.searchParams.get('linked')==='prod-snapshot'?'已通过正式站授权登录测试站':'落雪数据源已绑定');if(url.searchParams.has('linked')||url.searchParams.has('authError')||url.searchParams.has('authPending')||url.searchParams.has('lxnsWriteReady')||url.searchParams.has('dev_handoff'))history.replaceState(null,'','/'+location.hash);
 }catch(e){
  const msg=friendlyErrorMessage(e,'暂时无法核实账号或读取曲库');
  document.body.classList.remove('app-loading');
  document.body.classList.add('boot-failed');
  if($('#playerName'))$('#playerName').textContent='暂无法读取';
  if($('#playerCode'))$('#playerCode').textContent='连接失败，请点击重试';
  if($('#playerRatingTier'))$('#playerRatingTier').textContent='—';
  $('#profilePage').hidden=false;
  $('#profilePage').innerHTML=`<div class="empty" role="alert"><b>暂时无法核实账号或读取曲库</b><p class="note">${esc(msg)}</p><button type="button" class="btn" id="retryInit">重试</button></div>`;
  $('#retryInit').onclick=ev=>{const b=ev.currentTarget;if(b){b.disabled=true;b.setAttribute('aria-busy','true');b.textContent='正在重试…';}init();};
  toast(msg);
 }
}
function downloadCSV(name,records){const text='\ufeff'+records.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+@\t\r-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
let localSamplePage=1,localSamplePageSize=50,localSampleDiff='all',localSampleLevel='',localSampleGenre='',localSampleSearch='',localSampleSort='b30_count',localSampleSortDir=-1;
const LOCAL_SAMPLE_GRADES=[['max','MAX'],['sssp','SSS+'],['sss','SSS'],['ssp','SS+'],['ss','SS'],['sp','S+'],['s','S']];
const LOCAL_SAMPLE_RATE_SORTS=[...LOCAL_SAMPLE_GRADES.slice(0,5).map(([id,label])=>['rate_'+id,id==='max'?'MAX 率':label+' 达成率']),['rate_aj','AJ 达成率'],['rate_fc','FC 达成率']];
function localSampleGradeTotals(sample){
 const sssp=Number(sample.sssp)||0;
 const sss=sssp+(Number(sample.sss)||0);
 const ssp=sss+(Number(sample.ssp)||0);
 const ss=ssp+(Number(sample.ss)||0);
 const sp=ss+(Number(sample.sp)||0);
 const aj=(Number(sample.aj_only)||0)+(Number(sample.ajc)||0);
 const fc=aj+(Number(sample.fc_only)||0);
 return {max:Number(sample.max_score)||0,sssp,sss,ssp,ss,sp,s:sp+(Number(sample.s)||0),aj,fc};
}
function sampleGradeRate(count,played){return played>0&&Number.isFinite(count)?count/played*100:null;}
function sampleGradeMarkup(label,count,played,extraClass='',slugOverride=''){
 const valid=count!=null&&Number.isFinite(Number(count));
 const num=valid?Number(count):null;
 const rate=valid?sampleGradeRate(num,played):null;
 const pct=rate===null?0:Math.max(0,Math.min(100,rate));
 const slug=slugOverride||String(label||'').toLowerCase().replace(/\+/g,'p');
 const cls='sample-rank-item sample-grade-rate'+(extraClass?' '+extraClass:'');
 return `<span class="${cls}" data-grade="${esc(slug)}" style="--grade-pct:${pct.toFixed(1)}%"><span>${label}</span><b>${valid?num.toLocaleString():'—'}<small>${rate===null?'—':fixed(rate)+'%'}</small></b></span>`;
}
function updateCommunitySourceStatus(){
  const box=$('#communityDataSourceNote'),hint=$('#communityFoldHint'),leaveBtn=$('#leaveCommunity'),restoreBtn=$('#restoreCommunity');
  if(!box)return;
  const meta=siteUser&&current?.sourceId?(cloudSources||[]).find(s=>String(s.id)===String(current.sourceId)):null;
  const tag=meta?.sourceTag||'cn_arcade';
  const eligible=Boolean(siteUser&&current?.sourceId&&meta&&meta.sampleEligible!==false&&!['csv','manual'].includes(meta.provider)&&meta.mode!=='csv'&&meta.mode!=='manual');
  const optedOut=Boolean(meta?.sampleOptedOut);
  if(leaveBtn)leaveBtn.hidden=true;
  if(restoreBtn)restoreBtn.hidden=true;
  if(!siteUser){
    box.innerHTML=`<div class="community-status-pill status-warn"><span class="pill-copy">当前未登录站点账号。登录并选用个人数据源（落雪 / 水鱼 / 直连 / JSON 等）后将自动纳入站内统计，可随时撤回。</span></div>`;
    if(hint)hint.textContent='未登录 · 查看说明';
  }else if(!current||!current.sourceId){
    box.innerHTML=`<div class="community-status-pill status-warn"><span class="pill-copy">当前为演示档案。切换到账号内个人数据源后自动纳入站内统计。</span></div>`;
    if(hint)hint.textContent='演示模式 · 查看说明';
  }else if(!eligible){
    box.innerHTML=`<div class="community-status-pill status-danger"><span class="pill-copy">当前数据源（${esc(current.player?.name||'')}）暂不计入站内统计（手动传分与 CSV 导入不纳入样本）。<button type="button" class="textbtn" id="communityHelpBind" style="font-weight:800;text-decoration:underline;margin-left:6px;display:inline;">管理数据源</button></span></div>`;
    const b=$('#communityHelpBind');if(b)b.onclick=()=>show('bindDialog');
    if(hint)hint.textContent='当前不计入 · 查看说明';
  }else if(optedOut){
    box.innerHTML=`<div class="community-status-pill status-warn"><span class="pill-copy">当前数据源 <strong>${esc(current.player?.name||'')}</strong> 已撤回站内样本，后续更新不再自动纳入，可随时恢复。</span></div>`;
    if(hint)hint.textContent='已主动撤回 · 可恢复';
    if(restoreBtn)restoreBtn.hidden=false;
  }else{
    box.innerHTML=`<div class="community-status-pill status-success"><span class="pill-copy">当前数据源 <strong>${esc(current.player?.name||'')}</strong> 已纳入站内统计（单谱低于 950,000 分不计入，更新成绩自动同步）。</span></div>`;
    if(hint)hint.textContent='已纳入 · 展开管理 / 撤回';
    if(leaveBtn)leaveBtn.hidden=false;
  }
}
function renderLocalCommunityPage(){const root=$('#localCommunityPanel')||$('#communityPage');if(!root.dataset.ready){root.dataset.ready='1';root.innerHTML=`<details class="community-participate-fold" id="communityParticipateFold"><summary><span class="fold-title">站内统计说明与样本管理</span><small id="communityFoldHint">查看说明 / 撤回样本</small></summary><div class="community-participate-card"><p class="note community-fold-note">自动汇总本站未撤回玩家的个人数据源（含全部私服卡号 RinNET / ShiroNet 与 JSON 档案）的实得成绩（仅单谱 ≥ 950,000 分计入；所有玩家统一按国服 X-VERSE-X 曲库与定数计算B30 分段以保证跨服公平），至少 3 个样本展示分布。</p><div class="community-participate-top"><div class="community-participate-tag">匿名聚合管理</div><div class="community-sample-actions"><button class="textbtn community-leave-btn" id="leaveCommunity" title="撤回当前数据源在样本库中的记录并停用自动纳入">撤回我的样本 ✕</button><button class="btn small gold" id="restoreCommunity" hidden>重新纳入样本</button></div></div><div id="communityDataSourceNote" class="community-datasource-note"></div></div></details><div class="local-community-filters external-filters108"><div class="community-b30-range"><strong>B30</strong><label class="community-band-label"><input id="sampleRatingMin" aria-label="B30 下界" type="number" min="0" max="30" step="0.01" value="16.5"></label><span class="rating-range-separator">～</span><label class="community-band-label"><input id="sampleRatingMax" aria-label="B30 上界" type="number" min="0" max="30" step="0.01" value="17.8"></label><button type="button" class="btn small" id="refreshCommunity">↻ 刷新</button></div><div id="communityFilterBox"></div></div><p id="communityLoadStatus" class="note" role="status" hidden></p><div id="communityResult" role="status">正在读取站内统计…</div>`;for(const id of ['sampleRatingMin','sampleRatingMax'])$('#'+id).onchange=queueCommunityRange;$('#refreshCommunity').onclick=()=>{localSamplePage=1;loadCommunity(true);};$('#restoreCommunity').onclick=async()=>{if(!siteUser||!current.sourceId){toast('请先登录并选择个人数据源');show('bindDialog');return;}try{await api('/api/sources/'+current.sourceId+'/sample',{method:'POST',body:'{}'});const meta=(cloudSources||[]).find(s=>String(s.id)===String(current.sourceId));if(meta)meta.sampleOptedOut=false;toast('已重新纳入站内样本，后续更新将自动同步');await loadCommunity(true);updateCommunitySourceStatus();if($('#siteAccountDialog')?.open)renderAccountCenter();}catch(err){toast(err.message)}};$('#leaveCommunity').onclick=async()=>{if(!siteUser||!current.sourceId){toast('请先选择账号内的数据源');return;}try{await api('/api/sources/'+current.sourceId+'/sample',{method:'DELETE'});const meta=(cloudSources||[]).find(s=>String(s.id)===String(current.sourceId));if(meta)meta.sampleOptedOut=true;toast('已撤回站内样本，后续更新成绩不再自动纳入');await loadCommunity(true);updateCommunitySourceStatus();if($('#siteAccountDialog')?.open)renderAccountCenter();}catch(err){toast(err.message)}};}
 updateCommunitySourceStatus();
 const scope=localCommunityScope();
 if(root.dataset.scope!==scope){
  localSamplePage=1;
  loadCommunity();
 }else if(communityData)showCommunity();
}
let localSampleCatalog=null;
function localCommunityScope(){
 return libraryRegion+':'+constantVersion+':'+(libraryRegion.startsWith('cn')?syncQueryCatalogEpoch180():'');
}
let communityRangeRequest=0,communityRangeTimer,communityRangeAbort;
function queueCommunityRange(){
 clearTimeout(communityRangeTimer);
 $('#localSampleExport').disabled=true;
 localSamplePage=1;
 communityRangeTimer=setTimeout(loadCommunity,240);
}
const localCommunityCache166=new Map();
async function loadCommunity(force=false,attempt=0){
 clearTimeout(communityRangeTimer);
 communityRangeAbort?.abort();
 const request=++communityRangeRequest,lo=$('#sampleRatingMin')?.value??'16.5',hi=$('#sampleRatingMax')?.value??'17.8',min=Number(lo),max=Number(hi);
 const status=$('#communityLoadStatus'),result=$('#communityResult');
 const panel=$('#localCommunityPanel'),scope=localCommunityScope();
 if(!status||!result)return;
 $('#localSampleExport').disabled=true;
 communityData=null;
 stopCommunityBatches(result);
 result.replaceChildren();
 $('#communityFilterBox').hidden=true;
 panel.dataset.scope=scope;
 status.hidden=false;
 if(!lo.trim()||!hi.trim()||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>30||min>max){
  status.textContent='请输入 0–30 之间的 B30 范围，且下界不高于上界。';
  result.removeAttribute('aria-busy');
  return;
 }
 // samples.version identifies the sync dataset. Display constants and region are a separate choice.
 const version=baseCatalog?.meta?.version||current?.meta?.version||24000;
 const cacheKey166=`${version}:${min}:${max}`;
 const cached=!force&&localCommunityCache166.get(cacheKey166);
 const reuse=cached&&cached.expires>Date.now();
 const controller=new AbortController();
 communityRangeAbort=controller;
 status.textContent=`正在读取B30 ${min}–${max} 的样本…`;
 result.setAttribute('aria-busy','true');
 try{
  const query=new URLSearchParams({version,ratingMin:min,ratingMax:max,format:'compact',adoption:'b30',...(force?{fresh:'1'}:{})});
  const [data,library]=await Promise.all([
   reuse?cached.data:api('/api/community?'+query,{signal:controller.signal,...(force?{cache:'no-store'}:{})}),
   fetchQueryCatalog(libraryRegion,constantVersion)
  ]);
  if(request!==communityRangeRequest||scope!==localCommunityScope()||!panel.isConnected)return;
  if(!reuse&&Array.isArray(data.columns)){
   const columns=data.columns;
   data.charts=data.charts.map(tuple=>{
    const row={};
    for(let i=0;i<columns.length;i++)row[columns[i]]=tuple[i];
    row.average=row.score_total/row.played;
    return row;
   });
  }
  // A pre-upgrade response can also be served by an older browser cache.
  // Keep real zeros. Never cache or export a partially backfilled B30 column.
  const pending=data.charts.some(row=>row.b30_count==null);
  if(pending){
   localCommunityCache166.delete(cacheKey166);
   status.textContent=attempt<6?'正在补算 B30 采用率，完成后自动更新…':'B30 采用率仍在补算，请稍后刷新。';
   if(attempt<6)communityRangeTimer=setTimeout(()=>{
    if(request===communityRangeRequest&&scope===localCommunityScope()&&panel.isConnected){
     loadCommunity(true,attempt+1);
    }
   },Math.min(30000,3000*2**attempt));
  }else if(!reuse){
   if(localCommunityCache166.size>=24)localCommunityCache166.delete(localCommunityCache166.keys().next().value);
   localCommunityCache166.set(cacheKey166,{expires:Date.now()+180000,data});
  }
  localSampleCatalog=library;
  communityData=data;status.hidden=!pending;showCommunity();
 }catch(error){
  if(request!==communityRangeRequest||error.name==='AbortError')return;
  status.textContent='这次统计读取失败。';
  const retry=document.createElement('button');retry.type='button';retry.className='btn small';retry.textContent='重试';retry.onclick=()=>loadCommunity(true);status.append(' ',retry);
  if(!communityData)result.textContent='暂时无法读取站内统计。';
 }finally{
  if(request===communityRangeRequest){communityRangeAbort=null;result.removeAttribute('aria-busy');}
 }
}

let communityView112;
const COMMUNITY_BATCH_SIZE=40;
function stopCommunityBatches(root){
 root.communityObserver?.disconnect();
 root.communityObserver=null;
}
function continueCommunityRows(root,rows,shown,markup){
 if(shown>=rows.length)return;
 const tbody=root.querySelector('tbody'),more=document.createElement('button');
 more.type='button';more.className='btn small external-more';
 const label=()=>{more.textContent='显示更多谱面（'+shown+' / '+rows.length+'）';};
 const append=()=>{
  if(!more.isConnected)return;
  const next=rows.slice(shown,shown+COMMUNITY_BATCH_SIZE);
  tbody.insertAdjacentHTML('beforeend',next.map(markup).join(''));
  shown+=next.length;
  if(shown===rows.length){stopCommunityBatches(root);more.remove();}
  else label();
 };
 label();more.onclick=append;root.append(more);
 if(typeof IntersectionObserver==='function'){
  root.communityObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))append();},{rootMargin:'400px 0px'});
  root.communityObserver.observe(more);
 }
}
function showCommunity(){
 const d=communityData,root=$('#communityResult'),filterBox=$('#communityFilterBox');if(!root||!d)return;
 if(d.sampleCount<d.minimum){
  stopCommunityBatches(root);
  communityView112=null;root.sampleRows=null;
  $('#localSampleExport').disabled=true;
  if(filterBox){filterBox.replaceChildren();delete filterBox.dataset.ready;}
  root.innerHTML=`<div class="empty"><b>当前 ${d.sampleCount} 个站内样本</b>达到 ${d.minimum} 人后展示谱面分布。</div>`;
  return;
 }
 if(!localSampleCatalog||$('#localCommunityPanel').dataset.scope!==localCommunityScope())return;
 const baseRows=chartsForCatalog(localSampleCatalog);
 filterBox.hidden=false;
 if(communityView112?.data!==d||communityView112.baseRows!==baseRows){
  const samples=new Map(d.charts.map(c=>[c.id+':'+c.difficulty,c]));
  const fullCohort=[];
  for(const row of baseRows){
   const sample=samples.get(key(row));
   if(!sample)continue;
   const genre=row.genre||row.category||'';
   fullCohort.push({...row,genre,category:genre,sample,gradeTotals:localSampleGradeTotals(sample)});
  }
  const availLevels=[...new Set(fullCohort.map(r=>r.level).filter(Boolean))].sort((a,b)=>(parseFloat(b)+(b.includes('+')?.5:0))-(parseFloat(a)+(a.includes('+')?.5:0)));
  const availGenres=[...new Set(fullCohort.map(r=>r.genre).filter(Boolean))];
  communityView112={data:d,baseRows,fullCohort,availLevels,availGenres};
  if(!availLevels.includes(localSampleLevel))localSampleLevel='';
  if(!availGenres.includes(localSampleGenre))localSampleGenre='';
  delete filterBox.dataset.ready;
 }
 const {fullCohort,availLevels,availGenres}=communityView112;
 if(filterBox&&!filterBox.dataset.ready){
  filterBox.dataset.ready='1';
  filterBox.innerHTML=`
   <div class="external-frow108 local-frow">
   <label>难度<select id="localSampleDiff"><option value="all">全部难度</option><option value="0">BASIC</option><option value="1">ADVANCED</option><option value="2">EXPERT</option><option value="3">MASTER</option><option value="4">ULTIMA</option></select></label>
   <label>等级<select id="localSampleLevel"><option value="">全部等级</option>${availLevels.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('')}</select></label>
   <label>分类<select id="localSampleGenre"><option value="">全部分类</option>${availGenres.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select></label>
   </div>
   <div class="external-frow108 external-frow-tools108">
   <label class="external-search108">搜索<input id="localSampleSearch" type="search" placeholder="关键词" title="曲名 / 曲师 / 谱师 / 别名 / 拼音" autocomplete="off" value="${esc(localSampleSearch)}"></label>
   <label>每页条数<select id="localSamplePageSize"><option value="20">20/页</option><option value="25">25/页</option><option value="50">50/页</option><option value="100">100/页</option><option value="all">全部</option></select></label>
   <label class="external-sort-field108">排序<select id="localSampleSort86">${[['b30_count','B30采用率'],['average','平均分'],['played','已游玩样本'],...LOCAL_SAMPLE_RATE_SORTS,['aj','AJ以上'],['fc','FC以上'],['high','最高分'],['low','最低分'],['level','难度等级'],['title','曲名']].map(([id,label])=>`<option value="${id}"${localSampleSort===id?' selected':''}>${label.replace(' 达成率','率').replace('已游玩样本','游玩数')}</option>`).join('')}</select></label><button type="button" class="btn small external-dir108" id="localSampleDirection86" aria-label="切换样本排序方向">${localSampleSortDir===1?'↑ 升序':'↓ 降序'}</button>
   </div>`;
  $('#localSampleDiff').value=localSampleDiff;
  $('#localSampleLevel').value=localSampleLevel;
  $('#localSampleGenre').value=localSampleGenre;
  $('#localSamplePageSize').value=String(localSamplePageSize);
  $('#localSampleDiff').onchange=e=>{localSampleDiff=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSampleLevel').onchange=e=>{localSampleLevel=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSampleGenre').onchange=e=>{localSampleGenre=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSamplePageSize').onchange=e=>{localSamplePageSize=e.target.value==='all'?'all':Number(e.target.value);localSamplePage=1;showCommunity();};
  let sTimer;
  $('#localSampleSearch').oninput=e=>{clearTimeout(sTimer);$('#localSampleExport').disabled=true;sTimer=setTimeout(()=>{localSampleSearch=e.target.value.trim().toLowerCase();localSamplePage=1;showCommunity();},150);};
  $('#localSampleExport').onclick=()=>exportLocalCommunity(communityView112.filtered);
 }
 const filterKey=JSON.stringify([localSampleDiff,localSampleLevel,localSampleGenre,localSampleSearch,localSampleSort,localSampleSortDir]);
 let filtered=communityView112.filtered;
 if(localSampleSearch||!filtered||communityView112.filterKey!==filterKey){
  filtered=fullCohort.filter(r=>{
   if(localSampleDiff!=='all'&&String(r.level_index)!==String(localSampleDiff))return false;
   if(localSampleLevel&&r.level!==localSampleLevel)return false;
   if(localSampleGenre&&r.genre!==localSampleGenre&&r.category!==localSampleGenre)return false;
   if(localSampleSearch){
    if(typeof searchMatch==='function'){
     if(!searchMatch(r,localSampleSearch))return false;
    }else{
     const q=localSampleSearch.toLowerCase(),t=String(r.title||'').toLowerCase();
     if(!t.includes(q))return false;
    }
   }
   return true;
  });
  filtered.sort((a,b)=>{
   if(localSampleSort.startsWith('rate_')){
    const grade=localSampleSort.slice(5);
    const ga=Number(a.gradeTotals[grade])||0,gb=Number(b.gradeTotals[grade])||0;
    const pa=Number(a.sample.played)||0,pb=Number(b.sample.played)||0;
    const diff=ga*pb-gb*pa;
    if(diff!==0)return diff*localSampleSortDir;
    if(ga!==gb)return (ga-gb)*localSampleSortDir;
    if(pa!==pb)return pb-pa;
    return (b.sample.average-a.sample.average);
   }
   if(localSampleSort==='title')return (a.title||'').localeCompare(b.title||'', 'zh-CN')*localSampleSortDir;
   if(localSampleSort==='level'){
    if(!Number.isFinite(a.constant)||!Number.isFinite(b.constant))return Number.isFinite(a.constant)?-1:Number.isFinite(b.constant)?1:0;
    return (a.constant-b.constant)*localSampleSortDir;
   }
   if(localSampleSort==='played')return (a.sample.played-b.sample.played)*localSampleSortDir;
   if(localSampleSort==='average')return (a.sample.average-b.sample.average)*localSampleSortDir;
   if(localSampleSort==='high')return (a.sample.high-b.sample.high)*localSampleSortDir;
   if(localSampleSort==='low')return (a.sample.low-b.sample.low)*localSampleSortDir;
   if(localSampleSort==='aj')return ((a.sample.aj_only+a.sample.ajc)-(b.sample.aj_only+b.sample.ajc))*localSampleSortDir;
   if(localSampleSort==='fc')return ((a.sample.fc_only+a.sample.aj_only+a.sample.ajc)-(b.sample.fc_only+b.sample.aj_only+b.sample.ajc))*localSampleSortDir;
   return ((a.sample.b30_count??-1)-(b.sample.b30_count??-1))*localSampleSortDir;
  });
  communityView112.filtered=filtered;
  communityView112.filterKey=filterKey;
 }
 $('#localSampleExport').disabled=!filtered.length||filtered.some(r=>r.sample.b30_count==null);
 $('#localSampleSort86').value=localSampleSort;
 $('#localSampleDirection86').textContent=localSampleSortDir===1?'↑ 升序':'↓ 降序';
 const pageSize=localSamplePageSize==='all'?Math.max(1,filtered.length):localSamplePageSize;
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
 if(localSamplePage>totalPages)localSamplePage=totalPages;
 if(localSamplePage<1)localSamplePage=1;
 if(root.sampleRows===filtered&&root.samplePage===localSamplePage&&root.sampleSize===localSamplePageSize&&root.querySelector('tbody'))return;
 stopCommunityBatches(root);
 const pageItems=localSamplePageSize==='all'?filtered.slice(0,COMMUNITY_BATCH_SIZE):filtered.slice((localSamplePage-1)*pageSize, localSamplePage*pageSize);
 const sortArrow=key=>localSampleSort===key?(localSampleSortDir===1?' ▲':' ▼'):'';
 const rowMarkup=r=>{
  const s=r.sample;
  const ajCnt=s.aj_only+s.ajc,fcCnt=s.fc_only+s.aj_only+s.ajc;
  const ajRate=sampleGradeRate(ajCnt,s.played),fcRate=sampleGradeRate(fcCnt,s.played);
  return `<tr data-sample-chart="${key(r)}" data-diff="${r.level_index}">
   <td class="sample-song"><button type="button" class="external-chart-detail" data-view-local-chart="${key(r)}">${esc(r.title)}</button></td>
   <td class="sample-chart"><span class="stat-diff stat-diff-${r.level_index}" aria-label="${DIFF[r.level_index]} ${esc(r.level)}"><span class="sample-diff-full">${DIFF[r.level_index]}</span><span class="sample-diff-short" aria-hidden="true">${['BAS','ADV','EXP','MAS','ULT'][r.level_index]}</span> ${esc(r.level)}</span>${Number.isFinite(r.constant)?`<small class="external-chart-constant109">${r.constant.toFixed(1)}</small>`:''}</td>
   <td class="sample-value" data-stat="played"><span class="community-cell-label">已游玩样本</span><span class="community-value">${s.played}/${d.sampleCount}</span></td>
   <td class="sample-value sample-avg126" data-stat="average"><span class="community-cell-label">平均分</span><b class="community-value is-has-avg126">${Math.round(s.average).toLocaleString()}</b></td>
   <td class="sample-value" data-stat="b30_count"><span class="community-cell-label">B30采用率</span><span class="community-value">${s.b30_count==null?'补算中':fixed(s.b30_count/d.sampleCount*100)+'%'}</span></td>
   <td class="sample-distribution"><div class="sample-rank-grid sample-cumulative-grades" data-grid-mode="9" aria-label="累计评级与点灯达成率">${LOCAL_SAMPLE_GRADES.map(([id,label])=>sampleGradeMarkup(label,r.gradeTotals[id],s.played)).join('')}${sampleGradeMarkup('AJ以上',ajCnt,s.played,'community-mobile-extra','aj')}${sampleGradeMarkup('FC以上',fcCnt,s.played,'community-mobile-extra','fc')}</div><div class="sample-ranks" aria-label="分档评级分布">${[[s.sssp,"#c496d5"],[s.sss,"#e0ce9b"],[s.ssp,"#d6ae57"],[s.ss,"#a9c6da"]].map(([n,c])=>`<i style="width:${s.played?n/s.played*100:0}%;background:${c}"></i>`).join('')}</div></td>
   <td class="sample-range"><span class="community-cell-label">最低～最高</span><span class="community-value">${s.low.toLocaleString()} ～ ${s.high.toLocaleString()}</span></td>
   <td class="sample-lamp-desktop"><b>${ajCnt.toLocaleString()}</b><small>${ajRate===null?'—':fixed(ajRate)+'%'}</small></td>
   <td class="sample-lamp-desktop"><b>${fcCnt.toLocaleString()}</b><small>${fcRate===null?'—':fixed(fcRate)+'%'}</small></td>
  </tr>`;
 };
 root.innerHTML=` <div class="table-scroll community-stat-scroll"><table class="record-table community-responsive-table community-local-table" aria-label="站内统计谱面统计"><thead><tr>
  <th><button class="stat-col-btn" data-sort-local="title">曲目${sortArrow('title')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="level">难度等级${sortArrow('level')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="played">已游玩样本${sortArrow('played')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="average">平均分${sortArrow('average')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="b30_count">B30采用率${sortArrow('b30_count')}</button></th>
  <th><span title="达到该评级及以上的人数 ÷ 该谱面的有效游玩样本数">评级达成率</span><div class="sample-grade-sorts">${LOCAL_SAMPLE_RATE_SORTS.map(([id,label])=>`<button type="button" class="stat-col-btn" data-sort-local="${id}" aria-label="按 ${label} 排序">${label.split(' ')[0]}${sortArrow(id)}</button>`).join('')}</div></th>
  <th><button class="stat-col-btn" data-sort-local="high">最低～最高${sortArrow('high')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="aj">AJ以上${sortArrow('aj')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="fc">FC以上${sortArrow('fc')}</button></th>
 </tr></thead><tbody>${pageItems.map(rowMarkup).join('')||'<tr><td class="community-empty" colspan="9">没有符合筛选条件的样本谱面</td></tr>'}</tbody></table></div>
 ${localSamplePageSize!=='all'&&totalPages>1?`<div class="local-sample-pagination"><button id="localSamplePrev" class="btn small" ${localSamplePage===1?'disabled':''}>上一页</button><span>第 ${localSamplePage} / ${totalPages} 页 · 共 ${filtered.length.toLocaleString()} 张谱面</span><button id="localSampleNext" class="btn small" ${localSamplePage===totalPages?'disabled':''}>下一页</button></div>`:''}`;
 root.sampleRows=filtered;root.samplePage=localSamplePage;root.sampleSize=localSamplePageSize;
 root.onclick=event=>{
  const button=event.target.closest('[data-view-local-chart]');
  if(!button)return;
  const row=communityView112?.fullCohort.find(chart=>key(chart)===button.dataset.viewLocalChart);
  if(row)detail(rowsForCharts([row],effectiveScores(),preferences(),localSampleCatalog.meta.version,localSampleCatalog)[0]);
 };
 if(localSamplePageSize==='all')continueCommunityRows(root,filtered,pageItems.length,rowMarkup);
 if($('#localSamplePrev'))$('#localSamplePrev').onclick=()=>{localSamplePage--;showCommunity();};
 if($('#localSampleNext'))$('#localSampleNext').onclick=()=>{localSamplePage++;showCommunity();};
 $('#localSampleSort86').onchange=e=>{localSampleSort=e.target.value;localSampleSortDir=localSampleSort==='title'?1:-1;localSamplePage=1;showCommunity();};
 $('#localSampleDirection86').onclick=()=>{localSampleSortDir=-localSampleSortDir;localSamplePage=1;showCommunity();};
 $$('[data-sort-local]').forEach(b=>{
  b.onclick=()=>{
   const k=b.dataset.sortLocal;
   if(localSampleSort===k)localSampleSortDir=-localSampleSortDir;
   else{localSampleSort=k;localSampleSortDir=k==='title'?1:-1;}
   localSamplePage=1;
   showCommunity();
  };
 });
}
function exportLocalCommunity(all){
 const headers=['曲目ID','曲目','难度','等级','定数','分类','已游玩样本','总样本数','平均分','最低分','最高分','B30采用数','B30采用率(%)','SSS+','SSS','SS+','SS','AJC','AJ','FC',...LOCAL_SAMPLE_GRADES.map(([,label])=>label+'累计达成率(%)')];
 const d=communityData;
 const rows=all.map(r=>{
  const s=r.sample;
  return [r.id,r.title,DIFF[r.level_index],r.level,r.constant??'',r.genre||r.category||'',s.played,d?.sampleCount||s.played,Math.round(s.average),s.low,s.high,s.b30_count,s.b30_count==null?'':(s.b30_count/d.sampleCount*100).toFixed(2),s.sssp,s.sss,s.ssp,s.ss,s.ajc,s.aj_only+s.ajc,s.fc_only+s.aj_only+s.ajc,...LOCAL_SAMPLE_GRADES.map(([id])=>sampleGradeRate(r.gradeTotals[id],s.played)?.toFixed(2)??'')];
 });
 downloadCommunityCsv('community-sample-stats.csv',headers,rows);
}
function downloadCommunityCsv(filename,headers,rows){
 const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const text='\ufeff'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function targetCalculate(){const c=Number($('#calcConstant').value),score=Number($('#calcScore').value),target=Number($('#targetValue').value),type=$('#targetType').value;let result='';if(!$('#targetValue').value.trim()||!Number.isFinite(target)||target<0){$('#targetResult').textContent='请填写有效目标';return;}const curVer=typeof constantVersion!=='undefined'?constantVersion:24500,isPL=typeof isParadiseLostRating120==='function'&&isParadiseLostRating120(curVer),capScore=isPL?1007500:1009000;if(type==='personal'){const isLegacy=Number(curVer)<23000,denom=isLegacy?30:50,desiredUnits=Math.floor(Math.max(0,target)*100+1e-7)*denom,floorUnits=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0),pool=isLegacy?(b50Selection?.bests||[]):[...(b50Selection?.bests||[]),...(b50Selection?.new_bests||[])],currentUnits=pool.reduce((n,r)=>n+floorUnits(Number.isFinite(r.rating)?r.rating:rows.find(x=>key(x)===key(r))?.rating),0),delta=Math.max(0,(desiredUnits-currentUnits)/100);result=`距离个人Rating ${fixed(target)}，${isLegacy?'旧版B30':'B50'}总贡献还需增加 ${fixed(delta,2)}（按单曲 0.01 向下取整）。请选择候补曲，逐个对照当前${isLegacy?'B30':'B30/N20'}末位；不把单曲Rating直接当个人Rating。`;}else{if(!Number.isFinite(c)||c<1||c>17||!Number.isInteger(score)||score<0||score>1010000){$('#targetResult').textContent='请先输入有效定数与当前分数';return;}const needed=type==='score'?Math.ceil(target):scoreToReach(c,target,type,$('#calcCombo').value,curVer);const neededRaw=needed===null?null:(isPL&&typeof ratingRawParadiseLost120==='function'?ratingRawParadiseLost120(c,needed):rating(c,needed,curVer));result=needed===null||needed>1010000?'该谱面无法达到此目标。':`需要 ${needed.toLocaleString()} 分；当前输入还差 ${Math.max(0,needed-score).toLocaleString()} 分。目标单曲Rating 计入 ${fixed(ratingFloor(rating(c,needed,curVer)),2)}（理论 ${fixed(neededRaw,4)}），单谱OP ${fixed(power(c,needed,needed===1010000?'alljusticecritical':$('#calcCombo').value))}。${needed>=capScore?(isPL?'PARADISE LOST 达到 SSS（1,007,500）单曲Rating即封顶 +2.00，继续提分仅影响OP。':'SSS+以上仍可提高OP，单曲Rating已封顶。'):''}`;}$('#targetResult').textContent=result;}
function installFeatureControls(){
 $('#siteAccountBtn').onclick=()=>{renderAccountCenter();show('siteAccountDialog');};
 let constTimer104;
 for(const id of ['minConstant','maxConstant'])$('#'+id).oninput=()=>{clearTimeout(constTimer104);constTimer104=setTimeout(()=>{page=1;render();},180);};
 $('#mobileFilterBtn').onclick=()=>{document.body.classList.add('filter-open');$('#mobileFilterBtn').setAttribute('aria-expanded','true');$('#filterPanel').hidden=false;if(typeof opAggregation!=='undefined'&&!['player','total'].includes(opAggregation)){opAggregation='player';try{localStorage.setItem('chuni-op-mode',JSON.stringify('player'));}catch{}if(typeof applyOPModeUI==='function')applyOPModeUI();}if(typeof render==='function')render();$('#closeFilters').focus({preventScroll:true});};$('#closeFilters').onclick=()=>{document.body.classList.remove('filter-open');$('#mobileFilterBtn').setAttribute('aria-expanded','false');$('#mobileFilterBtn').focus({preventScroll:true})};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('filter-open')){$('#closeFilters').click();}if(e.key==='Tab'&&document.body.classList.contains('filter-open')){const f=[...$('#filterPanel').querySelectorAll('button,input,select,summary')].filter(i=>i.getClientRects().length),first=f[0],last=f.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
 $('#appearanceBtn').onclick=()=>show('appearanceDialog');const scene=$('#sceneStrength'),panel=$('#panelStrength'),safeArtToggle197=$('#copyrightSafeToggle197');const clampPanel127=v=>Math.max(0.82,Math.min(1,Number.isFinite(Number(v))?Number(v):1));const applyCopyrightSafe197=on=>{const enabled=Boolean(on);if(enabled)document.documentElement.dataset.copyrightSafe='1';else delete document.documentElement.dataset.copyrightSafe;try{localStorage.setItem('chuni-copyright-safe',enabled?'1':'0');document.cookie='chuni_copyright_safe='+(enabled?'1':'0')+'; Path=/; Max-Age=31536000; SameSite=Lax';}catch{}if(safeArtToggle197)safeArtToggle197.checked=enabled;};const appearance=()=>{const pVal=clampPanel127(panel.value);panel.value=String(pVal);document.documentElement.style.setProperty('--scene-strength',scene.value);document.documentElement.style.setProperty('--panel-strength',String(pVal));localStorage.setItem('chuni-appearance',JSON.stringify({scene:scene.value,panel:String(pVal),version:2}));};const stored=read('chuni-appearance',{});scene.value=stored.version!==2&&Number(stored.scene)===.4?1:stored.scene??1;panel.value=String(clampPanel127(stored.panel??1));scene.oninput=panel.oninput=appearance;if(safeArtToggle197){let savedSafe=false;try{savedSafe=localStorage.getItem('chuni-copyright-safe')==='1';}catch{}applyCopyrightSafe197(savedSafe);safeArtToggle197.onchange=()=>{applyCopyrightSafe197(safeArtToggle197.checked);toast(safeArtToggle197.checked?'已开启无官图录屏模式（版权安全）':'已关闭无官图录屏模式');};}$('#appearanceReset').onclick=()=>{scene.value=1;panel.value=1;appearance();applyCopyrightSafe197(false);};appearance();if('serviceWorker' in navigator&&location.pathname!=='/qq-bot/render'){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});},{once:true});}
 const oldReset=$('#resetBtn').onclick;$('#resetBtn').onclick=()=>{goalKeys=null;$('#minConstant').value='';$('#maxConstant').value='';oldReset();};

// DeepChuni v224: Native Direct Sync UI (Token gen/copy + CHUNITHM-NET HTML multi-file upload + JP/Intl same-origin script)
let directSyncLastToken224='',directSyncLxnsStatusCache=null;
function renderDirectLxnsHint(enabled,info){
 const hint=$('#directSyncLxnsHint');
 if(!hint)return;
 if(!siteUser||(!enabled&&!info?.ready&&!info?.needsWriteAuth)){hint.hidden=true;hint.innerHTML='';return;}
 if(!enabled){hint.hidden=true;hint.innerHTML='';return;}
 hint.hidden=false;
 if(info?.ready){
  const via=info.mode==='personal'?'落雪个人密钥':'落雪 OAuth 写入授权';
  const who=info.playerName?`「${esc(info.playerName)}」`:'';
  hint.className='direct-lxns-hint is-ready';
  hint.innerHTML=`<span>✓ 已就绪（将通过${via}写回${who} · 仅国服且好友码一致时生效）</span>`;
  return;
 }
 hint.className='direct-lxns-hint is-warn';
 const msg=info?.needsWriteAuth
  ?'当前落雪 OAuth 仅含读取权限，需补授权「写入玩家数据」才可写回落雪。'
  :'尚未绑定落雪账号：点击右侧一键授权（含写入权限），或在下方填写落雪个人 API 密钥。';
 const btnLabel=info?.needsWriteAuth?'授权落雪写入权限 →':'一键授权落雪（含写入）→';
 hint.innerHTML=`<span>${msg}</span><button type="button" class="btn small gold direct-lxns-auth-btn" id="directLxnsAuthBtn">${btnLabel}</button>`;
 const authBtn=$('#directLxnsAuthBtn');
 if(authBtn){
  authBtn.onclick=async()=>{
   authBtn.disabled=true;
   authBtn.textContent='正在连接落雪…';
   try{
    const res=await api('/api/oauth/lxns/start',{method:'POST',headers:{Accept:'application/json'},body:JSON.stringify({intent:'link',write:true}),signal:AbortSignal.timeout(10000)});
    const target=new URL(res.authorizationUrl);
    if(target.origin!=='https://maimai.lxns.net'||target.pathname!=='/oauth/authorize'||target.username||target.password)throw Error('授权地址暂不可用，请重试');
    location.assign(target.href);
   }catch(err){
    toast(err?.message||'落雪授权发起失败，请重试');
    authBtn.disabled=false;
    authBtn.textContent=btnLabel;
   }
  };
 }
}
async function refreshDirectSyncUI224(){
 const st=$('#directSyncStatus224'),inp=$('#directSyncTokenInput224'),copyBtn=$('#directCopyTokenBtn224'),pgChk=$('#directSyncPenguinToggle245'),lxnsChk=$('#directSyncLxnsToggle');
 if(!st)return;
 if(!siteUser){
  st.textContent='请先登录 DeepChuni 账号后再生成直连密钥或上传 CHUNITHM-NET 网页。';
  if(inp)inp.value='';
  if(copyBtn)copyBtn.hidden=true;
  if(pgChk)pgChk.checked=read('chuni-direct-sync-penguin245',true)!==false;
  if(lxnsChk)lxnsChk.checked=read('chuni-direct-sync-lxns',false)===true;
  renderDirectLxnsHint(false,null);
  return;
 }
 try{
  const d=await api('/api/direct-sync/status');
  const srcTxt=d.source?`已直连档案：${d.source.playerName||'玩家'}（${d.source.scoreCount} 条成绩 · ${d.source.trophyCount} 个称号）`:'尚未推送直连档案';
  st.textContent=(d.hasToken?`当前密钥 ${d.tokenMask}（第 ${d.tokenRev} 版）· `:'尚未生成同步密钥 · ')+srcTxt;
  if(pgChk){
   const on=d.syncPenguinOutfit!==false;
   pgChk.checked=on;
   try{localStorage.setItem('chuni-direct-sync-penguin245',JSON.stringify(on));}catch{}
  }
  directSyncLxnsStatusCache=d.lxnsWriteBack||null;
  if(lxnsChk){
   const lxDisabled=Boolean(d.lxnsWriteBackDisabled||session79?.devSite);
   const lxOn=lxDisabled?false:Boolean(d.syncWriteLxns);
   lxnsChk.disabled=lxDisabled;
   lxnsChk.checked=lxOn;
   try{localStorage.setItem('chuni-direct-sync-lxns',JSON.stringify(lxOn));}catch{}
   if(lxDisabled){
    const hint=$('#directSyncLxnsHint');
    if(hint){hint.hidden=false;hint.className='direct-lxns-hint is-warn';hint.textContent='测试站已禁止写回落雪，直连成绩仅保存在测试库。';}
   }else{
    renderDirectLxnsHint(lxOn,directSyncLxnsStatusCache);
   }
  }
  if(directSyncLastToken224&&inp){inp.value=directSyncLastToken224;if(copyBtn)copyBtn.hidden=false;}
 }catch(err){st.textContent=err?.message||'直连状态读取失败';}
}
function buildDirectBookmarkletScript224(token){
 const endpoint=location.origin+'/api/direct-sync/push';
 const syncPg=$('#directSyncPenguinToggle245')?Boolean($('#directSyncPenguinToggle245').checked):(read('chuni-direct-sync-penguin245',true)!==false);
 const syncLx=$('#directSyncLxnsToggle')?Boolean($('#directSyncLxnsToggle').checked):(read('chuni-direct-sync-lxns',false)===true);
 return `(async()=>{const T=${JSON.stringify(token||'在此填入你的dc_sync密钥')},E=${JSON.stringify(endpoint)},SP=${syncPg},SL=${syncLx};const g=async u=>(await fetch(u,{credentials:'include'})).text();const p=async(u,b)=>(await fetch(u,{method:'POST',credentials:'include',headers:{'content-type':'application/x-www-form-urlencoded'},body:b})).text();const ck=(document.cookie.match(/(?:^|; )_t=([^;]+)/)||[])[1]||'';const home=await g('/mobile/home/');const playerData=await g('/mobile/home/playerData/').catch(()=>'');const friendCode=await g('/mobile/friend/userFriendCode/').catch(()=>'');const html={home,playerData,friendCode};for(const [k,sp,gp] of [['basic','sendBasic','basic'],['advanced','sendAdvanced','advanced'],['expert','sendExpert','expert'],['master','sendMaster','master'],['ultima','sendUltima','ultima']]){await p('/mobile/record/musicGenre/'+sp,'genre=99&token='+encodeURIComponent(ck));html[k]=await g('/mobile/record/musicGenre/'+gp);}html.worldsEnd=await g('/mobile/record/worldsEndList/').catch(()=>'');html.playlog=await g('/mobile/record/playlog/').catch(()=>'');html.characters=await g('/mobile/collection/characterList/').catch(()=>'');html.trophies=await g('/mobile/collection/trophy/').catch(()=>'');if(SP){for(const u of ['/mobile/collection/avatarCustomise/','/mobile/collection/avatarCustom/','/mobile/collection/customise/','/mobile/collection/avatar/']){const t=await g(u).catch(()=>'');if(t&&t.includes('avatar_parts_block')){html.avatarCustom=t;break;}}}const r=await fetch(E,{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+T},body:JSON.stringify({mode:'direct-bookmarklet',region:location.host.includes('wahlap')?'cn':location.host.includes('eng')?'intl':'jp',syncPenguinOutfit:SP,syncWriteLxns:SL,html})});const d=await r.json();alert(r.ok?'DeepChuni 直连同步成功：'+d.totalCharts+' 谱 / '+(d.recentsCount||0)+' 条最近游玩 / '+d.charactersCount+' 角色 / '+d.trophiesCount+' 称号'+(d.penguinSynced?' / 企鹅装扮已同步':'')+(d.lxnsWriteBack?.message?' / '+d.lxnsWriteBack.message:''):'同步失败：'+(d.error||r.status));})();`;
}
(function wireDirectSyncUI224(){
 const genBtn=$('#directGenTokenBtn224'),copyBtn=$('#directCopyTokenBtn224'),htmlBtn=$('#directHtmlBtn224'),fileInp=$('#directHtmlFiles224'),scriptBtn=$('#directCopyScriptBtn224'),resEl=$('#directSyncResult224');
 const cloudGenBtn=$('#directGenCloudBtn226'),cloudCopyBtn=$('#directCopyCloudBtn226'),cloudInp=$('#directCloudUrlInput226'),proxyCopyBtn=$('#directCopyProxyBtn226'),clashCopyBtn=$('#directCopyClashBtn226'),srCopyBtn=$('#directCopySrBtn226');
 const pgToggle=$('#directSyncPenguinToggle245');
 const lxnsToggle=$('#directSyncLxnsToggle');
 const topBindBtn226=$('#quickBindTopBtn226');
 if(topBindBtn226&&!topBindBtn226.dataset.wired226){
  topBindBtn226.dataset.wired226='1';
  topBindBtn226.onclick=()=>show('bindDialog');
 }
 if(!genBtn||genBtn.dataset.wired224)return;
 genBtn.dataset.wired224='1';
 if(lxnsToggle){
  lxnsToggle.checked=read('chuni-direct-sync-lxns',false)===true;
  lxnsToggle.onchange=async()=>{
   const on=Boolean(lxnsToggle.checked);
   try{localStorage.setItem('chuni-direct-sync-lxns',JSON.stringify(on));}catch{}
   renderDirectLxnsHint(on,directSyncLxnsStatusCache);
   if(siteUser){
    try{
     const r=await api('/api/account/preferences',{method:'PUT',body:JSON.stringify({syncWriteLxns:on})});
     if(r?.preferences)siteUser.preferences=r.preferences;
     toast(on?(directSyncLxnsStatusCache?.ready?'已开启直连自动写回落雪查分器':'已开启写回选项，请确认下方落雪写入授权'):'已关闭直连自动写回落雪查分器');
    }catch(err){toast(err?.message||'落雪写回选项保存失败');}
   }else{
    toast(on?'已开启直连写回落雪（登录后生效）':'已关闭直连写回落雪');
   }
  };
 }
 if(pgToggle){
  pgToggle.checked=read('chuni-direct-sync-penguin245',true)!==false;
  pgToggle.onchange=async()=>{
   const on=Boolean(pgToggle.checked);
   try{localStorage.setItem('chuni-direct-sync-penguin245',JSON.stringify(on));}catch{}
   if(siteUser){
    try{
     const r=await api('/api/account/preferences',{method:'PUT',body:JSON.stringify({syncPenguinOutfit:on})});
     if(r?.preferences)siteUser.preferences=r.preferences;
     toast(on?'已开启直连同步企鹅装扮':'已关闭直连同步企鹅装扮');
    }catch(err){toast(err?.message||'同步选项保存失败');}
   }else{
    toast(on?'已开启直连同步企鹅装扮（登录后同步至云端）':'已关闭直连同步企鹅装扮');
   }
  };
 }
 if(cloudGenBtn)cloudGenBtn.onclick=async()=>{
  if(!siteUser){toast('请先登录 DeepChuni 账号');return;}
  cloudGenBtn.disabled=true;
  try{
   const d=await api('/api/direct-sync/cloud-ticket',{method:'POST',body:'{}'});
   if(cloudInp)cloudInp.value=d.wechatUrl||'';
   if(cloudCopyBtn)cloudCopyBtn.hidden=!d.wechatUrl;
   if(d.wechatUrl){
    try{await navigator.clipboard.writeText(d.wechatUrl);toast('已生成并复制微信直连链接（10 分钟内有效），去微信点开即可！');}
    catch{toast('已生成微信直连链接，请点击复制并在微信中打开');}
   }
  }catch(err){toast(err?.message||'生成微信直连链接失败');}finally{cloudGenBtn.disabled=false;}
 };
 if(cloudCopyBtn)cloudCopyBtn.onclick=async()=>{
  const v=cloudInp?.value||'';
  if(!v)return;
  try{await navigator.clipboard.writeText(v);toast('已复制微信直连同步链接');}catch{toast('请手动选中复制');}
 };
 if(proxyCopyBtn)proxyCopyBtn.onclick=async()=>{
  try{await navigator.clipboard.writeText('proxy.deepchuni.xyz:8080');toast('已复制 Wi-Fi 代理地址 proxy.deepchuni.xyz:8080');}catch{toast('代理地址：proxy.deepchuni.xyz 端口 8080');}
 };
 if(clashCopyBtn)clashCopyBtn.onclick=async()=>{
  const url=location.origin+'/api/direct-sync/clash.yaml';
  try{await navigator.clipboard.writeText(url);toast('已复制 Clash 订阅链接，直接粘贴到 Clash「配置 → URL」保存即可！');}
  catch{toast('Clash 订阅链接：'+url);}
 };
 if(srCopyBtn)srCopyBtn.onclick=async()=>{
  const url=location.origin+'/api/direct-sync/shadowrocket.conf';
  try{await navigator.clipboard.writeText(url);toast('已复制小火箭/Surge 配置链接，可在「配置 → 从 URL 添加」导入');}
  catch{toast('小火箭/Surge 配置链接：'+url);}
 };
 genBtn.onclick=async()=>{
  if(!siteUser){toast('请先登录 DeepChuni 账号');return;}
  genBtn.disabled=true;
  try{
   const d=await api('/api/direct-sync/token',{method:'POST',body:'{}'});
   directSyncLastToken224=d.token||'';
   if($('#directSyncTokenInput224'))$('#directSyncTokenInput224').value=directSyncLastToken224;
   if(copyBtn)copyBtn.hidden=!directSyncLastToken224;
   await refreshDirectSyncUI224();
   toast('已生成新的 DeepChuni 直连同步密钥（旧密钥已自动作废）');
  }catch(err){toast(err?.message||'生成密钥失败');}finally{genBtn.disabled=false;}
 };
 if(copyBtn)copyBtn.onclick=async()=>{
  const v=$('#directSyncTokenInput224')?.value||'';
  if(!v)return;
  try{await navigator.clipboard.writeText(v);toast('已复制直连同步密钥');}catch{toast('请手动选中输入框复制');}
 };
 if(scriptBtn)scriptBtn.onclick=async()=>{
  let tok=directSyncLastToken224;
  if(!tok&&siteUser){
   try{const d=await api('/api/direct-sync/token',{method:'POST',body:'{}'});tok=d.token||'';directSyncLastToken224=tok;if($('#directSyncTokenInput224'))$('#directSyncTokenInput224').value=tok;if(copyBtn)copyBtn.hidden=false;await refreshDirectSyncUI224();}catch{}
  }
  const code=buildDirectBookmarkletScript224(tok);
  try{await navigator.clipboard.writeText(code);toast('已复制直推脚本！登录 CHUNITHM-NET 官网后按 F12 粘贴到控制台回车即可');}catch{toast('复制失败，请先生成密钥后重试');}
 };
 if(htmlBtn&&fileInp){
  htmlBtn.onclick=()=>{if(!siteUser){toast('请先登录 DeepChuni 账号');return;}fileInp.value='';fileInp.click();};
  fileInp.onchange=async()=>{
   const files=[...(fileInp.files||[])];
   if(!files.length)return;
   if(resEl){resEl.hidden=false;resEl.textContent=`正在解析并上传 ${files.length} 个 CHUNITHM-NET 网页…`;}
   htmlBtn.disabled=true;
   try{
    const htmlFiles=await Promise.all(files.slice(0,24).map(async f=>({name:f.name,content:await f.text()})));
    const reg=typeof libraryRegion==='string'&&libraryRegion.startsWith('jp')?'jp':'cn';
    const syncPg=pgToggle?Boolean(pgToggle.checked):true;
    const syncLx=lxnsToggle?Boolean(lxnsToggle.checked):false;
    const data=await api('/api/direct-sync/push',{method:'POST',body:JSON.stringify({mode:'direct-html',region:reg,syncPenguinOutfit:syncPg,syncWriteLxns:syncLx,htmlFiles})});
    if(typeof window.clearOwnedTrophyCache168==='function')window.clearOwnedTrophyCache168();
    if(typeof myCharaState137==='object'&&myCharaState137?.cache)myCharaState137.cache.clear();
    const a={...data,key:data.sourceId?'cloud-'+data.sourceId:'direct',time:Date.now()};
    accounts=accounts.filter(x=>x.key!==a.key);
    accounts.push(a);
    await refreshSession();
    activate(a);
    await refreshDirectSyncUI224();
    const pgHost=document.getElementById('myPenguinStageHost245');
    if(pgHost&&typeof window.renderMyPenguinStage245==='function')window.renderMyPenguinStage245(pgHost);
    const summary=`直连同步成功：${data.totalCharts} 条成绩（+${data.created} / 改${data.updated}）${data.recentsCount?` · ${data.recentsCount} 条最近游玩`:''} · ${data.charactersCount} 名角色 · ${data.trophiesCount} 个称号${data.penguinSynced?' · 企鹅装扮已同步':''}${data.lxnsWriteBack?.message?' · '+data.lxnsWriteBack.message:''}`;
    if(resEl){resEl.hidden=false;resEl.textContent=summary;}
    toast(summary);
   }catch(err){
    if(resEl){resEl.hidden=false;resEl.textContent='同步失败：'+(err?.message||'请确认上传的是 CHUNITHM-NET 页面');}
    toast(err?.message||'直连上传失败');
   }finally{htmlBtn.disabled=false;}
  };
 }
 const dlg=$('#bindDialog');
 if(dlg&&!dlg.dataset.directObs224){
  dlg.dataset.directObs224='1';
  new MutationObserver(()=>{if(dlg.open)refreshDirectSyncUI224();}).observe(dlg,{attributes:true,attributeFilter:['open']});
 }
})();
(function installAnnualTracker231(){
 if(window.__annualTracker231)return;
 window.__annualTracker231=true;
 const buf={pv:0,clk:0,tabs:{},feats:{},songs:{},moments:[],games:[],theme:''};
 let dirty=false,visitRecorded=false,lastFlushAt=0;
 const pushMoment=(k,l)=>{
  const nowSec=Math.floor(Date.now()/1000);
  if(buf.moments.length<12)buf.moments.push({t:nowSec,k:String(k).slice(0,24),l:String(l||'').slice(0,48)});
  dirty=true;
 };
 const bump=(obj,key)=>{if(!key)return;obj[key]=(obj[key]||0)+1;dirty=true;};
 const flush=(useBeacon=false)=>{
  if(!siteUser||!dirty)return;
  const payload={pv:buf.pv,clk:buf.clk,tabs:buf.tabs,feats:buf.feats,songs:buf.songs,moments:buf.moments,games:buf.games,theme:buf.theme};
  buf.pv=0;buf.clk=0;buf.tabs={};buf.feats={};buf.songs={};buf.moments=[];buf.games=[];buf.theme='';
  dirty=false;lastFlushAt=Date.now();
  const bodyStr=JSON.stringify(payload);
  if(useBeacon&&typeof navigator.sendBeacon==='function'){
   try{navigator.sendBeacon('/api/annual/beacon',new Blob([bodyStr],{type:'text/plain;charset=UTF-8'}));return;}catch{}
  }
  fetch('/api/annual/beacon',{method:'POST',headers:{'Content-Type':'application/json'},body:bodyStr,keepalive:true,credentials:'same-origin'}).catch(()=>{});
 };
 window.recordAnnualGame238=ev=>{
  if(!siteUser||!ev||typeof ev!=='object')return;
  if(!visitRecorded)markVisitIfLoggedIn();
  if(buf.games.length<12){
   buf.games.push({
    kind:String(ev.kind||''),
    mode:ev.mode==='daily'?'daily':'endless',
    won:Boolean(ev.won),
    streak:Math.max(0,Math.trunc(Number(ev.streak)||0)),
    dateKey:typeof ev.dateKey==='string'?ev.dateKey:''
   });
   pushMoment('game',(ev.mode==='daily'?'每日 ':'无尽 ')+String(ev.kind||'小游戏'));
   dirty=true;
   flush(false);
  }
 };
 const markVisitIfLoggedIn=()=>{
  if(!siteUser||visitRecorded)return;
  visitRecorded=true;
  buf.pv+=1;
  buf.theme=document.body?.dataset?.artTheme||document.documentElement?.dataset?.uiStyle||'xvx';
  pushMoment('visit','打开 DeepChuni');
 };
 setTimeout(markVisitIfLoggedIn,1200);
 document.addEventListener('click',e=>{
  if(!siteUser)return;
  if(!visitRecorded)markVisitIfLoggedIn();
  buf.clk=Math.min(300,buf.clk+1);
  dirty=true;
  const el=e.target&&e.target.closest?e.target.closest('button,a,[data-tab],[data-song-id],[data-detail-song],[data-todo-detail],.scorecard'):null;
  if(el){
   const tabKey=el.dataset?.tab;
   if(tabKey){bump(buf.tabs,tabKey);pushMoment('tab',tabKey);}
   const sid=Number(el.dataset?.songId||el.dataset?.detailSong||el.dataset?.id||(el.dataset?.todoDetail?el.dataset.todoDetail.split(':')[0]:0));
   if(Number.isInteger(sid)&&sid>0){
    bump(buf.songs,String(sid));
    const ttl=(el.querySelector?.('b,h4,.title')?.textContent||el.getAttribute('title')||'').trim().slice(0,36);
    pushMoment('song',ttl||('曲目 #'+sid));
   }
   const id=el.id||'';
   if(/^(globalSync|quickBindTopBtn226|toolboxBtn|siteAccountBtn|todoQueueBtn|todoQuickAddBtn105|exportB50Btn|exportOpBtn|trophyGuideBtn|songIntelBtn|storyArchiveBtn|themeSettingsBtn|themeQuickBtn)$/.test(id)){
    bump(buf.feats,id);
    pushMoment('feat',(el.textContent||id).trim().slice(0,32));
   }
  }
  const now=Date.now();
  if(buf.clk>=30&&now-lastFlushAt>=65000)flush(false);
 },{passive:true,capture:true});
 setInterval(()=>{if(siteUser&&dirty&&Date.now()-lastFlushAt>=180000)flush(false);},60000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush(true);});
 window.addEventListener('pagehide',()=>flush(true));
})();
 ($('#calculatorPage .calculator-grid')||$('#opTools')).insertAdjacentHTML('beforeend','<section class="calcpanel target-tools"><div class="calc-card-head"><h3>目标差分与反查</h3></div><div class="calc-target-bar"><div class="feature-controls"><label>目标类型<select id="targetType"><option value="score">目标分数（容错）</option><option value="rating">单曲Rating</option><option value="op">单谱OP值</option><option value="personal">个人Rating（B50）</option></select></label><label>目标值<input id="targetValue" type="number" min="0" step="0.01" value="1009000"></label></div><button class="btn gold calc-target-submit" id="targetCalculate" type="button">计算所需成绩</button></div><div id="targetResult" role="status"></div></section>');$('#targetCalculate').onclick=targetCalculate;$('#targetType').onchange=e=>{$('#targetValue').value=e.target.value==='score'?1009000:e.target.value==='op'?80:e.target.value==='personal'?17:16;};
 $$('[data-constant]').forEach(e=>e.onclick=()=>{const [a,b]=e.dataset.constant.split(',');$('#minConstant').value=a;$('#maxConstant').value=b;page=1;render()});$('#filterPanel').addEventListener('change',()=>{goalKeys=null;});
}
