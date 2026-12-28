// The website and personal bot queries share this view. Never use it for leaderboard selection.
function personalSourceChoice(prefs,sources,fallbackId){
 const saved=prefs?.personalSource||prefs?.qqBotSource||{},ids=sources.map(s=>s.id);
 const primary=[saved.sourceId,prefs?.viewSource,fallbackId,...ids].find(id=>ids.includes(id));
 const mode=['best','primary_fill'].includes(saved.mode||prefs?.mergeStrategy)?saved.mode||prefs.mergeStrategy:'single';
 const plan=saved.plan,all=[...ids,'manual'];
 // Old QQ selections had an implicit primary and an empty list meant all bound sources.
 const legacy=saved.sourceIds?.length>=2?saved.sourceIds:ids;
 const previous=plan?.order||[primary,...legacy];
 const order=[...new Set([...previous,...all])].filter(id=>all.includes(id));
 const enabled=order.filter(id=>plan?plan.enabled.includes(id):previous.includes(id)||(!saved.mode&&!prefs?.mergeStrategy));
 if(!enabled.length&&primary)enabled.push(primary);
 const sourceId=mode==='single'?primary:enabled.find(id=>id!=='manual')||primary;
 return {mode,sourceId,sourceIds:mode==='single'?[]:enabled,manualOnly:saved.manualOnly===true,
  plan:{order,enabled,mode:(plan?.mode||mode)==='primary_fill'?'primary_fill':'best'}};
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
