const TROPHY_GROUPS109=[
 ['version','版本完美称号'],['aj-mas','全正义【MAS】'],['aj-ult','全正义【ULT】'],['aj-exp','全正义【EXP】'],
 ['rainbow','虹'],['platina','白金'],['gold','金'],['silver','银'],['normal','普通']
];

function trophyGroup109(trophy){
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

function resolveTrophySlot109(catalog,id,display,fallback){
 if(id===0)return null;
 if(id!=null){
  return (catalog.find(t=>Number(t.id)===Number(id))||
   (Number(display?.id)===Number(id)?display:null))||fallback||null;
 }
 return fallback||null;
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

function titleList109(document){
 if(Array.isArray(document))return document;
 if(!document||typeof document!=='object')return [];
 for(const value of [document.ownedTrophies,document.owned_trophies,document.trophies,document.userTrophyList]){
  if(Array.isArray(value))return value;
 }
 return document.data&&document.data!==document?titleList109(document.data):[];
}

function normalizeOwnedTrophies109(entries,catalog=[]){
 const normCol=c=>{const s=String(c||'').trim().toLowerCase();return s==='platinum'?'platina':s==='bronze'?'copper':s;};
 const VALID_COLS=new Set(['normal','copper','silver','gold','platina','rainbow','ultima','image']);
 const byId=new Map(catalog.map(t=>[Number(t.id),t])),byName=new Map(),byNameColors=new Map(),byNameColor=new Map(),byCompactColor=new Map();
 for(const t of catalog){
  const nk=t.name.normalize('NFKC').trim(),ck=nk.replace(/\s+/g,''),col=normCol(t.color||'normal');
  if(!byName.has(nk))byName.set(nk,t);
  if(!byNameColors.has(nk))byNameColors.set(nk,new Set());
  byNameColors.get(nk).add(col);
  if(!byNameColor.has(nk+'\0'+col))byNameColor.set(nk+'\0'+col,t);
  if(!byCompactColor.has(ck+'\0'+col))byCompactColor.set(ck+'\0'+col,t);
 }
 const titles=new Map();
 for(const entry of entries.slice(0,8000)){
  if(entry==null||entry.owned===false||entry.isOwned===false||entry.unlocked===false)continue;
  const rawId=typeof entry==='number'?entry:entry.id??entry.trophyId??entry.trophy_id;
  const id=Number(rawId),rawName=typeof entry==='string'?entry:entry.name??entry.title??entry.trophyName;
  const name=typeof rawName==='string'?rawName.replace(/[\p{Cc}]/gu,'').trim().slice(0,160):'';
  const entryColorRaw=normCol(entry.color||'');
  const hasExplicitColor=VALID_COLS.has(entryColorRaw);
  const nk=name.normalize('NFKC'),ck=nk.replace(/\s+/g,'');
  const byIdHit=Number.isSafeInteger(id)&&id>0?byId.get(id):null;
  let known=byIdHit||(hasExplicitColor&&(byNameColor.get(nk+'\0'+entryColorRaw)||byCompactColor.get(ck+'\0'+entryColorRaw)))||null;
  if(!known&&nk){
   const cand=byName.get(nk)||null;
   // Only fall back to name-only matching when source did NOT provide an explicit color
   // (or when a version image trophy was parsed as text-only normal). Never cross-color match!
   if(cand&&(!hasExplicitColor||(entryColorRaw==='normal'&&cand.color==='image'&&byNameColors.get(nk)?.size===1))){
    known=cand;
   }
  }
  if(!known&&!name)continue;
  const displayName=known?.name||name;
  const rawColor=normCol(known?.color||(hasExplicitColor?entryColorRaw:'normal'));
  const color=VALID_COLS.has(rawColor)?rawColor:'normal';
  let titleId=known?.id;
  if(titleId==null&&Number.isSafeInteger(id)&&id!==0&&Math.abs(id)<4294967296)titleId=id;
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
