// ---- One profile per server ----
// A player looks at a server, at 综合 (all of them together), or at a file that belongs to no server yet. The website and
// personal bot queries share this choice. Never use it for leaderboard selection.
// prefs.serverView: {view, servers:{cn:{mode,order,off}}, all:{mode,order,off}, manual, asked, sig}
//  off: what the player left out. A source connected later takes part by itself.
//  manual: the server of entered scores that name none, as those from before servers came in do.
//  sig: the choice in the older fields it was saved with. Another one there was made since, by the bot or an older page.
var SERVER_MODES=['best','primary_fill'],NEW_USER_PREFERENCES='{"serverView":{}}';
function serverGroups(sources){
 const groups={};
 for(const s of [...sources].sort((a,b)=>(a.bound||0)-(b.bound||0))){
  const server=s.server!==undefined?s.server:sourceServer(s);
  (groups[server||'source:'+s.id]??=[]).push(s.id);
 }
 return groups;
}
// Entered scores without a server: the one in use when servers came in, 国服 where nothing says otherwise. Once settled it
// stays, also while nothing is bound there: they wait until it is bound again.
function manualHome(state,groups,primary){
 if(GAME_SERVERS.includes(state?.manual))return state.manual;
 const homes=GAME_SERVERS.filter(s=>groups[s]);
 return homes.find(s=>groups[s].includes(primary))||homes[0]||Object.keys(groups)[0]||'';
}
// The older choice of sources as a view, with exactly the same sources, order and mode.
function legacyServerView(prefs,sources,fallbackId){
 const saved=prefs?.personalSource||prefs?.qqBotSource||{},ids=sources.map(s=>s.id),groups=serverGroups(sources);
 const homeOf=id=>Object.keys(groups).find(k=>groups[k].includes(id));
 if(!ids.length)return {view:'',servers:{},manual:''};
 const primary=[saved.sourceId,prefs?.viewSource,fallbackId,...ids].find(id=>ids.includes(id));
 const mode=SERVER_MODES.includes(saved.mode||prefs?.mergeStrategy)?saved.mode||prefs.mergeStrategy:'single';
 // Old QQ selections had an implicit primary and an empty list meant all bound sources.
 const plan=saved.plan,all=[...ids,'manual'],previous=plan?.order||[primary,...(saved.sourceIds?.length>=2?saved.sourceIds:ids)];
 const order=[...new Set([...previous,...all])].filter(id=>all.includes(id));
 const enabled=order.filter(id=>plan?plan.enabled.includes(id):previous.includes(id)||(!saved.mode&&!prefs?.mergeStrategy));
 if(!enabled.length&&primary)enabled.push(primary);
 const state={view:homeOf(primary)||'',servers:{},all:{mode:(plan?.mode||mode)==='primary_fill'?'primary_fill':'best',order,off:order.filter(id=>!enabled.includes(id))},manual:manualHome(null,groups,primary)};
 if(saved.manualOnly){state.view=state.manual;state.servers[state.view]={mode:'best',order:[],off:[]};}
 else if(mode!=='single'){
  const homes=[...new Set(enabled.filter(id=>id!=='manual').map(homeOf))];
  // Entered scores alone still show the name and level of the chosen source.
  if(!homes.length){homes.push(homeOf(primary));order.sort((a,b)=>(b===primary)-(a===primary));}
  const [home]=homes,sole=Object.keys(groups).length===1||!home.startsWith('source:');
  if(homes.length===1&&sole&&(state.manual===home||!enabled.includes('manual'))){
   state.view=home;
   state.servers[home]={mode:state.all.mode,order:order.filter(id=>groups[home].includes(id)||id==='manual'),off:[...groups[home],'manual'].filter(id=>!enabled.includes(id))};
  }else state.view='all';
 }else if(state.view)state.servers[state.view]={mode:state.all.mode,order:plan?order.filter(id=>groups[state.view].includes(id)||id==='manual'):[primary],off:[...groups[state.view],'manual'].filter(id=>id!==primary)};
 if(!saved.manualOnly&&(mode==='single'||!enabled.includes('manual'))&&state.manual){
  const home=state.servers[state.manual]??={mode:'best',order:[],off:[]};
  if(!home.off.includes('manual'))home.off.push('manual');
 }
 // Left out because the old choice had no word on them, not because the player said so: `quiet`, until one is entered.
 if(plan?.enabled.includes('manual')!==false)for(const part of [...Object.values(state.servers),state.all])if(part.off.includes('manual'))part.quiet=true;
 return state;
}
// Someone who enters a score wants it to count: on its server and in 综合, unless entered scores were turned off there.
// Null when there is nothing to change.
function countEntered(state,server){
 const next=structuredClone(state),parts=[next.servers?.[server],next.all].filter(p=>p?.quiet);
 for(const part of parts){part.off=part.off.filter(id=>id!=='manual');delete part.quiet;}
 return parts.length?next:null;
}
function personalSourceSig(prefs){
 const s=prefs?.personalSource;
 return s?[s.mode,s.sourceId,...(s.sourceIds||[]),s.manualOnly?'manual':''].join('|'):'';
}
function serverViewState(prefs,sources,fallbackId){
 const own=prefs?.serverView;
 if(!own||typeof own!=='object')return legacyServerView(prefs,sources,fallbackId);
 if((own.sig||'')===personalSourceSig(prefs))return {view:'',servers:{},...own};
 return serverViewSince(own,legacyServerView(prefs,sources,fallbackId));
}
// A choice in the older fields decides about what it shows, and leaves the other servers as they were.
function serverViewSince(own,since){
 const {view,servers}=since;
 return {...own,view,servers:{...servers,...own.servers,...servers[view]?{[view]:servers[view]}:{}},...view==='all'?{all:since.all}:{}};
}
// {view, tabs, manual, mode, sourceId, sourceIds, plan}: the tabs to offer, and what the view is put together from, in order.
// sourceId gives name, level and friend code. mode is 'single' when one source stands alone.
function personalSourceChoice(prefs,sources,fallbackId,wanted){
 const groups=serverGroups(sources),state=serverViewState(prefs,sources,fallbackId);
 const servers=GAME_SERVERS.filter(s=>groups[s]),tabs=[...servers,...Object.keys(groups).filter(k=>k.startsWith('source:'))];
 const first=servers.includes('cn')?'cn':Object.keys(groups)[0]||'';
 if(tabs.length>1)tabs.push('all');
 const view=[wanted,state.view,first].find(v=>tabs.includes(v))||'',manual=manualHome(state,groups,groups[first]?.[0]);
 const saved=(view==='all'?state.all:state.servers?.[view])||{},own=view==='all'?Object.values(groups).flat():groups[view]||[],pool=GAME_SERVERS.includes(view)||[manual,'all'].includes(view)?[...own,'manual']:own;
 const off=saved.off||(view==='all'?Object.values(state.servers||{}).flatMap(s=>s.off||[]).filter(id=>id!=='manual'):[]);
 const order=[...new Set([...(saved.order||[]),...pool])].filter(id=>pool.includes(id));
 let enabled=order.filter(id=>!off.includes(id));
 if(!enabled.length)enabled=own.slice(0,1);
 const mode=saved.mode==='primary_fill'?'primary_fill':'best',real=enabled.filter(id=>id!=='manual');
 const sourceId=real[0]||order.find(id=>id!=='manual'),alone=enabled.length===1&&real.length===1;
 return {view,tabs,manual,mode:alone?'single':mode,sourceId,sourceIds:alone?[]:enabled,plan:{mode,order,enabled}};
}

// The entered scores a choice counts: those of the server it shows, or of every bound one for 综合.
function manualScoresOf({view,tabs,manual},records){
 if(!tabs.length)return records;
 const best=new Map();
 for(const r of records){
  const server=r.server||manual;
  if(view==='all'?!tabs.includes(server):server!==view)continue;
  const k=r.id+':'+r.level_index,held=best.get(k);
  best.set(k,held?mergeManualScores([held],[r])[0]:r);
 }
 return [...best.values()];
}

// The region the scores of a source were made in. Empty when a file does not say.
function sourceRegion(source){
 const provider=source?.provider||source?.mode;
 if(['lxns','fish'].includes(provider))return 'cn';
 if(['rinnet','munet','shironet'].includes(provider))return 'jp';
 const region=String(source?.jsonCatalog||source?.meta?.jsonCatalog||'').replace('_all','');
 return ['cn','intl','jp'].includes(region)?region:provider==='direct'?'cn':'';
}
// Scores of charts that the catalogue shown does not have. Songs deleted there have a setting of their own.
function scoresOutside(scores,catalog){
 const held=new Set([...catalog.songs,...catalog.deletedSongs||[]].flatMap(s=>(s.difficulties||[]).map(d=>s.id+':'+d.difficulty)));
 return scores.filter(r=>r.level_index>=0&&r.level_index<5&&Number.isFinite(r.score)&&!held.has(r.id+':'+r.level_index));
}

// What is stored for a view: the older fields say the same, for pages opened before and for the bot's own commands.
function serverViewFields(prefs,sources,fallbackId,state){
 const choice=personalSourceChoice({...prefs,serverView:{...state,sig:personalSourceSig(prefs)}},sources,fallbackId);
 const personalSource={mode:choice.mode,sourceId:choice.sourceId,manualOnly:false,sourceIds:choice.sourceIds,plan:choice.plan};
 return {choice,personalSource,serverView:{...state,manual:state.manual||choice.manual,sig:personalSourceSig({personalSource})}};
}

// Shared by the browser and server; explicit corrections always follow best-score merges.
function equippedCharacterLevel(player){
 const level=player?.character?.level;
 return Number.isSafeInteger(level)&&level>=1&&level<=200?level:null;
}

var CHARACTER_RANK_TIERS137=[
 {id:'holographic',min:100,label:'虹极',range:'100–200',frame:'profile-character-holographic'},
 {id:'rainbow',min:50,label:'虹',range:'50–99',frame:'profile-character-rainbow'},
 {id:'platina',min:25,label:'白金',range:'25–49',frame:'profile-character-platina'},
 {id:'gold',min:15,label:'金',range:'15–24',frame:'profile-character-gold'},
 {id:'silver',min:10,label:'银',range:'10–14',frame:'profile-character-silver'},
 {id:'copper',min:5,label:'铜',range:'5–9',frame:'profile-character-copper'},
 {id:'normal',min:1,label:'普通',range:'1–4',frame:'profile-character-normal'}
];
function characterRankTier137(level){
 const lv=Number(level);
 if(!Number.isFinite(lv)||lv<5)return 'normal';
 if(lv>=100)return 'holographic';
 if(lv>=50)return 'rainbow';
 if(lv>=25)return 'platina';
 if(lv>=15)return 'gold';
 if(lv>=10)return 'silver';
 return 'copper';
}
function characterRankTierMeta137(level){
 const id=characterRankTier137(level);
 return CHARACTER_RANK_TIERS137.find(t=>t.id===id)||CHARACTER_RANK_TIERS137[CHARACTER_RANK_TIERS137.length-1];
}
function normalizeOwnedCharacters137(entries,player=null){
 const byId=new Map();
 const put=(raw,isEquipped=false)=>{
  if(!raw||typeof raw!=='object')return;
  const rawId=raw.id??raw.characterId??raw.character_id??raw.chara_id;
  if(rawId===null||rawId===undefined||rawId==='')return;
  const id=Number(rawId);
  if(!Number.isSafeInteger(id)||id<0||id>=10000000)return;
  const rawLvVal=raw.level??raw.characterLevel??raw.rank;
  const hasRealLevel=rawLvVal!==null&&rawLvVal!==undefined&&rawLvVal!==''&&Number.isFinite(Number(rawLvVal))&&Number(rawLvVal)>=1;
  if(!hasRealLevel&&!isEquipped)return;
  const level=hasRealLevel?Math.min(200,Math.floor(Number(rawLvVal))):1;
  const rawName=typeof raw.name==='string'?raw.name.replace(/[\p{Cc}]/gu,'').trim().slice(0,100):'';
  const fav=Boolean(raw.is_favorite||raw.isFavorite||raw.fav);
  const prev=byId.get(id);
  if(!prev){
   const item={id,level};
   if(rawName)item.name=rawName;
   if(fav)item.fav=1;
   if(isEquipped)item.equipped=true;
   byId.set(id,item);
  }else{
   if(level>prev.level)prev.level=level;
   if(!prev.name&&rawName)prev.name=rawName;
   if(fav)prev.fav=1;
   if(isEquipped)prev.equipped=true;
  }
 };
 if(Array.isArray(entries)){
  for(let i=0;i<entries.length&&byId.size<4000;i++)put(entries[i],false);
 }
 const eqRaw=player?.character;
 if(eqRaw&&typeof eqRaw==='object')put(eqRaw,true);
 else if(Number.isSafeInteger(Number(player?.character_id??player?.chara_id))&&Number(player?.character_id??player?.chara_id)>=0){
  const eqLv=equippedCharacterLevel(player);
  if(eqLv!=null)put({id:Number(player?.character_id??player?.chara_id),level:eqLv},true);
 }
 return [...byId.values()].sort((a,b)=>(Number(Boolean(b.equipped))-Number(Boolean(a.equipped)))||(b.level-a.level)||(a.id-b.id));
}
function mergeOwnedCharacters137(before,after,player=null){
 return normalizeOwnedCharacters137([...(Array.isArray(before)?before:[]),...(Array.isArray(after)?after:[])],player);
}

function parseWELevelMeta142(rawLevel,rawKanji=null,rawStar=null){
 let kanji=typeof rawKanji==='string'?rawKanji.trim().slice(0,8):'';
 const rawStarNum=rawStar===null||rawStar===undefined||rawStar===''?NaN:Number(rawStar);
 let star=Number.isInteger(rawStarNum)&&rawStarNum>=1&&rawStarNum<=5?rawStarNum:null;
 const lv=typeof rawLevel==='string'?rawLevel.trim().slice(0,24):'';
 if(lv&&lv!=='0'&&lv!=='-'){
  const mNum=lv.match(/^([^\s☆★*0-9]+)\s*[☆★*]?\s*([1-5])$/);
  if(mNum){
   if(!kanji)kanji=mNum[1];
   if(star==null)star=Number(mNum[2]);
  }else{
   const mStars=lv.match(/^([^\s☆★*]+)\s*([☆★*]{1,5})$/);
   if(mStars){
    if(!kanji)kanji=mStars[1];
    if(star==null)star=mStars[2].length;
   }else if(!kanji&&lv!=='?'&&!/^\d+\+?$/.test(lv)&&lv.length<=4){
    kanji=lv;
   }
  }
 }
 const level=kanji?(star?`${kanji}☆${star}`:kanji):(star?`☆${star}`:(lv&&lv!=='0'&&lv!=='-'?lv:'WE'));
 return {kanji:kanji||null,star,level};
}

function applyScoreOverrides(scores,overrides={}){
 const map=new Map((scores||[]).map(r=>[r.id+':'+r.level_index,{...r}]));
 for(const [key,value] of Object.entries(overrides||{})){
  if(!/^\d+:[0-5]$/.test(key)||!value||typeof value!=='object')continue;
  if(value.deleted===true){map.delete(key);continue;}
  if(!Number.isInteger(value.score)||value.score<0||value.score>1010000)continue;
  const [id,level_index]=key.split(':').map(Number),previous=map.get(key)||{};
  map.set(key,{...previous,id,level_index,score:value.score,full_combo:value.score===1010000?'alljusticecritical':value.full_combo||null,full_chain:value.full_chain||null,manual:true,corrected:true});
 }
 return [...map.values()];
}
