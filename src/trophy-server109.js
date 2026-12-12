let trophyCatalogByIdCache299={ref:null,profRef:null,map:null};
function ownedTrophyCatalogById299(){
 const ref=typeof OWNED_TROPHY_CATALOG109==='undefined'?null:OWNED_TROPHY_CATALOG109;
 const profRef=typeof PROFILE_TROPHIES==='undefined'?null:PROFILE_TROPHIES?.trophies;
 if(!trophyCatalogByIdCache299.map||trophyCatalogByIdCache299.ref!==ref||trophyCatalogByIdCache299.profRef!==profRef){
  const m=new Map();
  for(const t of ownedTrophyCatalog109())if(t&&Number.isSafeInteger(Number(t.id)))m.set(Number(t.id),t);
  trophyCatalogByIdCache299={ref,profRef,map:m};
 }
 return trophyCatalogByIdCache299.map;
}
function reconcileTrophyWithCatalog299(t){
 if(!t||typeof t!=='object')return t;
 const id=Number(t.id);
 if(!Number.isSafeInteger(id)||id<=0)return t;
 const cat=ownedTrophyCatalogById299().get(id);
 if(!cat)return t;
 const color=cat.color||t.color||'normal';
 const group=cat.group||trophyGroup109({...cat,name:cat.name||t.name,color});
 return {...t,name:cat.name||t.name,color,group,...(cat.art?{art:cat.art}:{})};
}
function ownedTrophyCatalog109(){
 return [...(typeof OWNED_TROPHY_CATALOG109==='undefined'?[]:OWNED_TROPHY_CATALOG109),...(PROFILE_TROPHIES.trophies||[])];
}
async function sourceOwnedTrophies109(source,payload,env){
 const inventory=await env.DB.prepare('SELECT trophy FROM source_trophies109 WHERE source_id=?').bind(source.id).all();
 const p=payload.player||{};
 return normalizeOwnedTrophies109([
  ...titleList109(payload),...titleList109(p),p.trophy,p.trophySub1,p.trophySub2,
  sourcePreferenceData(source).trophyDisplay,sourcePreferenceData(source).trophySub1Display,sourcePreferenceData(source).trophySub2Display,
  ...inventory.results.map(row=>JSON.parse(row.trophy))
 ],ownedTrophyCatalog109());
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
 return json({trophies:await sourceOwnedTrophies109(source,payload,env),imported:titles.length});
}
