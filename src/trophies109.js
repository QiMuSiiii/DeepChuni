const TROPHY_GROUPS109=[
 /*@site-only*/ ['site','站内称号'],
 ['version','版本完美称号'],['aj-mas','全正义【MAS】'],['aj-ult','全正义【ULT】'],['aj-exp','全正义【EXP】'],
 ['rainbow','虹'],['platina','白金'],['gold','金'],['silver','银'],['normal','普通']
];

function trophyGroup109(trophy){
 /*@site-only*/ if(trophy?.group==='site'||trophy?.source==='site')return 'site';
 if(versionTrophyTier108(trophy)||trophy?.art||trophy?.color==='image')return 'version';
 const saved=trophy?.group;
 if(TROPHY_GROUPS109.some(([id])=>id===saved&&id!=='version'))return saved;
 const name=String(trophy?.name||'').normalize('NFKC'),color=resolveTrophyColor108(trophy);
 if(/全正[義义]|ALL[\s_-]*JUSTICE/i.test(name)){
  if(/\bULT(?:IMA)?\b/i.test(name))return 'aj-ult';
  if(/\bEXP(?:ERT)?\b/i.test(name))return 'aj-exp';
  if(/\bMAS(?:TER)?\b/i.test(name))return 'aj-mas';
 }
 return color==='ultima'?'aj-ult':TROPHY_GROUPS109.some(([id])=>id===color)?color:'normal';
}

function reconcileSlotTrophy301(byId,t){
 if(!t||typeof t!=='object')return t||null;
 const tid=Number(t.id);
 if(t.id!==null&&t.id!==undefined&&t.id!==''&&Number.isSafeInteger(tid)&&tid>=0){
  const hit=byId.get(tid);
  if(hit){
   const color=hit.color||t.color||'normal';
   return {...t,id:hit.id,name:hit.name||t.name,color,group:hit.group||trophyGroup109({...hit,name:hit.name||t.name,color}),...(hit.art?{art:hit.art}:{})};
  }
 }
 return t;
}

function resolveTrophySlot109(catalog,id,display,fallback){
 if(id===0)return null;
 const {byId}=getTrophyCatalogIndex300(catalog);
 if(id!=null){
  const hit=byId.get(Number(id))||(Number(display?.id)===Number(id)?reconcileSlotTrophy301(byId,display):null);
  return hit||reconcileSlotTrophy301(byId,fallback)||null;
 }
 return reconcileSlotTrophy301(byId,fallback)||null;
}

function selectedTrophy109(catalog,preferences,player){
 return resolveTrophySlot109(catalog,preferences?.trophyId,preferences?.trophyDisplay,player?.trophy);
}

function selectedTrophySlots297(catalog,preferences,player){
 return [
  resolveTrophySlot109(catalog,preferences?.trophyId,preferences?.trophyDisplay,player?.trophy),
  resolveTrophySlot109(catalog,preferences?.trophySub1Id,preferences?.trophySub1Display,player?.trophySub1),
  resolveTrophySlot109(catalog,preferences?.trophySub2Id,preferences?.trophySub2Display,player?.trophySub2)
 ];
}

function selectedTrophies297(catalog,preferences,player){
 return selectedTrophySlots297(catalog,preferences,player).filter(t=>t&&t.name);
}

const SITE_TROPHY_SLOT_KEYS=['site_trophy','site_trophy_sub1','site_trophy_sub2'];
function resolveCombinedTrophySlots(catalog,preferences,player,devEq){
 const gameSlots=selectedTrophySlots297(catalog,preferences,player);
 const draftDisplays=Array.isArray(preferences?.siteTrophyDisplays)?preferences.siteTrophyDisplays:null;
 return [0,1,2].map(idx=>{
  const siteItem=draftDisplays?draftDisplays[idx]:(devEq?.[SITE_TROPHY_SLOT_KEYS[idx]]||null);
  if(siteItem&&siteItem.name)return {kind:'site_trophy',item:siteItem,id:siteItem.id,name:siteItem.name};
  return gameSlots[idx]||null;
 });
}

function titleList109(document){
 if(Array.isArray(document))return document;
 if(!document||typeof document!=='object')return [];
 for(const value of [document.ownedTrophies,document.owned_trophies,document.trophies,document.userTrophyList]){
  if(Array.isArray(value))return value;
 }
 return document.data&&document.data!==document?titleList109(document.data):[];
}

const trophyCatalogIndexCache300=typeof WeakMap==='function'?new WeakMap():null;
function getTrophyCatalogIndex300(catalog){
 const normCol=c=>{const s=String(c||'').trim().toLowerCase();return s==='platinum'?'platina':s==='bronze'?'copper':s;};
 if(trophyCatalogIndexCache300&&Array.isArray(catalog)){
  const hit=trophyCatalogIndexCache300.get(catalog);
  if(hit&&hit.len===catalog.length)return hit;
 }
 const byId=new Map(),byName=new Map(),byNameList=new Map(),byNameColors=new Map(),byNameColor=new Map(),byCompactColor=new Map();
 for(const t of (Array.isArray(catalog)?catalog:[])){
  if(!t||t.name==null)continue;
  const idNum=Number(t.id);
  if(Number.isSafeInteger(idNum))byId.set(idNum,t);
  if(Number.isSafeInteger(t.legacyId))byId.set(t.legacyId,t);
  const nk=String(t.name).normalize('NFKC').trim(),ck=nk.replace(/\s+/g,''),col=normCol(t.color||'normal');
  if(!byName.has(nk))byName.set(nk,t);
  if(!byNameList.has(nk))byNameList.set(nk,[]);
  byNameList.get(nk).push(t);
  if(!byNameColors.has(nk))byNameColors.set(nk,new Set());
  byNameColors.get(nk).add(col);
  if(!byNameColor.has(nk+'\0'+col))byNameColor.set(nk+'\0'+col,t);
  if(!byCompactColor.has(ck+'\0'+col))byCompactColor.set(ck+'\0'+col,t);
 }
 const built={len:Array.isArray(catalog)?catalog.length:0,byId,byName,byNameList,byNameColors,byNameColor,byCompactColor};
 if(trophyCatalogIndexCache300&&Array.isArray(catalog))trophyCatalogIndexCache300.set(catalog,built);
 return built;
}

function normalizeOwnedTrophies109(entries,catalog=[]){
 const normCol=c=>{const s=String(c||'').trim().toLowerCase();return s==='platinum'?'platina':s==='bronze'?'copper':s;};
 const VALID_COLS=new Set(['normal','copper','silver','gold','platina','rainbow','ultima','image']);
 const {byId,byName,byNameColors,byNameColor,byCompactColor}=getTrophyCatalogIndex300(catalog);
 const titles=new Map();
 for(const entry of entries.slice(0,8000)){
  if(entry==null||entry.owned===false||entry.isOwned===false||entry.unlocked===false)continue;
  const rawId=typeof entry==='number'?entry:entry.id??entry.trophyId??entry.trophy_id;
  const hasNumericId=rawId!==null&&rawId!==undefined&&rawId!==''&&typeof rawId!=='boolean'&&Number.isSafeInteger(Number(rawId));
  const id=hasNumericId?Number(rawId):NaN;
  const rawName=typeof entry==='string'?entry:entry.name??entry.title??entry.trophyName;
  const name=typeof rawName==='string'?rawName.replace(/[\p{Cc}]/gu,'').trim().slice(0,160):'';
  const entryColorRaw=normCol(entry.color||'');
  const hasExplicitColor=VALID_COLS.has(entryColorRaw);
  const nk=name.normalize('NFKC'),ck=nk.replace(/\s+/g,'');
  const byIdHit=hasNumericId&&id>=0?byId.get(id):null;
  let known=byIdHit||(hasExplicitColor&&(byNameColor.get(nk+'\0'+entryColorRaw)||byCompactColor.get(ck+'\0'+entryColorRaw)))||null;
  if(!known&&nk){
   const cand=byName.get(nk)||null;
   // Fall back to name-only matching ONLY when source omitted color OR defaulted to 'normal'
   // while the catalog has a unique non-normal trophy of that exact name. Never cross-color match explicit non-normal colors!
   if(cand&&(!hasExplicitColor||(entryColorRaw==='normal'&&byNameColors.get(nk)?.size===1))){
    known=cand;
   }
  }
  if(!known&&!name)continue;
  const displayName=known?.name||name;
  const rawColor=normCol(known?.color||(hasExplicitColor?entryColorRaw:'normal'));
  const color=VALID_COLS.has(rawColor)?rawColor:'normal';
  let titleId=known?.id;
  if(titleId==null&&hasNumericId&&id!==0&&Math.abs(id)<4294967296)titleId=id;
  if(titleId==null){
   let hash=2166136261;
   for(const char of displayName+'\n'+color)hash=Math.imul(hash^char.codePointAt(0),16777619);
   titleId=-(1+(hash>>>0));
  }
  const title={id:titleId,name:displayName,color,group:trophyGroup109({...known,name:displayName,color,group:known?.group||entry.group})};
  if(known?.art)title.art=known.art;
  titles.set(titleId,title);
 }
 return [...titles.values()];
}
