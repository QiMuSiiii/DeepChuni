let trophyCatalogCache299={ref:null,profRef:null,list:null,byId:null,byNameList:null,explainSet:null};
let songIdsByTitleCache300={ref:null,map:null};
function songIdsByNormalizedTitle300(){
 const ref=typeof CATALOG==='object'?CATALOG?.songs:null;
 if(!Array.isArray(ref))return null;
 if(!songIdsByTitleCache300.map||songIdsByTitleCache300.ref!==ref){
  const m=new Map();
  for(const s of ref){
   if(!s||s.title==null)continue;
   const nk=String(s.title).normalize('NFKC').trim();
   if(!m.has(nk))m.set(nk,[]);
   m.get(nk).push(Number(s.id));
  }
  songIdsByTitleCache300={ref,map:m};
 }
 return songIdsByTitleCache300.map;
}
function ensureOwnedTrophyCatalogCache299(){
 const ref=typeof OWNED_TROPHY_CATALOG109==='undefined'?null:OWNED_TROPHY_CATALOG109;
 const profRef=typeof PROFILE_TROPHIES==='undefined'?null:PROFILE_TROPHIES?.trophies;
 if(!trophyCatalogCache299.list||trophyCatalogCache299.ref!==ref||trophyCatalogCache299.profRef!==profRef){
  const list=[...(Array.isArray(ref)?ref:[]),...(Array.isArray(profRef)?profRef:[])];
  const byId=new Map(),byNameList=new Map();
  for(const t of list){
   if(!t)continue;
   if(Number.isSafeInteger(Number(t.id)))byId.set(Number(t.id),t);
   if(Number.isSafeInteger(t.legacyId))byId.set(t.legacyId,t);
   if(t.name!=null){
    const nk=String(t.name).normalize('NFKC').trim();
    if(!byNameList.has(nk))byNameList.set(nk,[]);
    const candidates=byNameList.get(nk);
    // Regional titles appear in both the collection catalog and the progress rules.
    if(!candidates.some(c=>c.id===t.id))candidates.push(t);
   }
  }
  trophyCatalogCache299={ref,profRef,list,byId,byNameList};
 }
 return trophyCatalogCache299;
}
function ownedTrophyCatalog109(){
 return ensureOwnedTrophyCatalogCache299().list;
}
function ownedTrophyCatalogById299(){
 return ensureOwnedTrophyCatalogCache299().byId;
}
function reconcileTrophyWithCatalog299(t,scores=null){
 if(!t||typeof t!=='object')return t;
 const cache=ensureOwnedTrophyCatalogCache299();
 const id=Number(t.id);
 if(Number.isSafeInteger(id)&&id>=0){
  const cat=cache.byId.get(id);
  if(!cat)return t;
  const color=cat.color||t.color||'normal';
  const group=cat.group||trophyGroup109({...cat,name:cat.name||t.name,color});
  return {...t,id:cat.id,name:cat.name||t.name,color,group,...(cat.art?{art:cat.art}:{})};
 }
 // Heal legacy negative-ID 'normal' trophies caused by unrecognized honor_bg_master / honor_bg_expert frames
 if((!t.color||t.color==='normal')&&typeof t.name==='string'&&t.name.trim()){
  const nk=t.name.normalize('NFKC').trim();
  const cands=cache.byNameList.get(nk);
  if(cands&&cands.length&&!cands.some(c=>(c.color||'normal')==='normal')){
   let picked=cands.length===1?cands[0]:null;
   if(!picked&&cands.every(c=>c.group==='aj-exp'||c.group==='aj-mas'||c.group==='aj-ult')){
    if(Array.isArray(scores)&&scores.length){
     const sids=songIdsByNormalizedTitle300()?.get(nk)||[];
     if(sids.length){
      const sidSet=new Set(sids);
      const hasAjDiff=new Set();
      for(const sc of scores){
       if(!sc||!sidSet.has(Number(sc.id)))continue;
       if(sc.full_combo==='alljustice'||sc.full_combo==='alljusticecritical'||Number(sc.score)===1010000){
        hasAjDiff.add(Number(sc.level_index));
       }
      }
      for(const [diff,grp] of [[4,'aj-ult'],[3,'aj-mas'],[2,'aj-exp']]){
       if(hasAjDiff.has(diff)){
        const hit=cands.find(c=>c.group===grp);
        if(hit){picked=hit;break;}
       }
      }
     }
    }
   }
   if(picked){
    const color=picked.color||'normal';
    const group=picked.group||trophyGroup109({...picked,name:picked.name,color});
    return {id:picked.id,name:picked.name,color,group,...(picked.art?{art:picked.art}:{})};
   }
  }
 }
 return t;
}
async function sourceOwnedTrophies109(source,payload,env){
 if(source?.user_id&&typeof loadUserOwnedTrophies==='function'){
  return loadUserOwnedTrophies(env,source.user_id,{currentSource:source,currentPayload:payload});
 }
 const inventory=await env.DB.prepare('SELECT trophy FROM source_trophies109 WHERE source_id=?').bind(source.id).all();
 const p=payload.player||{},scores=Array.isArray(payload?.scores)?payload.scores:null;
 const cache=ensureOwnedTrophyCatalogCache299();
 const invParsed=[];
 const positiveNames=new Set();
 for(const row of (inventory.results||[])){
  try{
   const obj=JSON.parse(row.trophy);
   if(obj&&Number(obj.id)>=0&&typeof obj.name==='string')positiveNames.add(obj.name.normalize('NFKC').trim());
   invParsed.push(obj);
  }catch{}
 }
 const cleanedInv=invParsed.filter(obj=>{
  if(!obj||Number(obj.id)>=0||obj.color!=='normal'||typeof obj.name!=='string')return true;
  const nk=obj.name.normalize('NFKC').trim();
  if(nk==='デフォルト称号 セットすると、称号を付け替えられます')return false;
  const cands=cache.byNameList.get(nk);
  if(positiveNames.has(nk)&&cands&&!cands.some(c=>(c.color||'normal')==='normal'))return false;
  return true;
 });
 const pref=sourcePreferenceData(source,scores);
 return normalizeOwnedTrophies109([
  ...titleList109(payload),...titleList109(p),
  reconcileTrophyWithCatalog299(p.trophy,scores),
  reconcileTrophyWithCatalog299(p.trophySub1,scores),
  reconcileTrophyWithCatalog299(p.trophySub2,scores),
  pref.trophyDisplay,pref.trophySub1Display,pref.trophySub2Display,
  ...cleanedInv
 ],cache.list);
}
async function sourceTrophyInventory109(request,source,env){
 const payload=JSON.parse(source.payload||'{}');
 if(request.method==='GET')return json({trophies:await sourceOwnedTrophies109(source,payload,env)});
 const input=await body(request,2_000_000);
 if(!Array.isArray(input?.trophies)||input.trophies.length>8000)throw new AppError('请上传不超过 8,000 条的个人称号清单');
 const titles=normalizeOwnedTrophies109(input.trophies,ownedTrophyCatalog109());
 if(!titles.length)throw new AppError('这份清单里没有可识别的称号');
 await env.DB.prepare(`INSERT INTO source_trophies109(source_id,trophy_id,trophy)
  SELECT ?,json_extract(value,'$.id'),value FROM json_each(?) WHERE 1
  ON CONFLICT(source_id,trophy_id) DO UPDATE SET trophy=excluded.trophy`)
  .bind(source.id,JSON.stringify(titles)).run();
 if(source?.user_id&&typeof upsertUserTrophies==='function'){
  await upsertUserTrophies(env,source.user_id,titles,{scores:payload.scores});
 }
 return json({trophies:await sourceOwnedTrophies109(source,payload,env),imported:titles.length});
}
