export const LEVEL_CHIPS=['','<=9+','10','10+','11','11+','12','12+','13','13+','14','14+','15','15+','16'];
export function levelFromBase(b){
  if(!Number.isFinite(b))return '';
  const floor=Math.floor(b);
  return String(floor)+(floor>=7&&b-floor>=.5-1e-9?'+':'');
}
export function levelRank(lv){
  const m=/^(\d{1,2})(\+?)$/.exec(String(lv).trim());
  return m?Number(m[1])*10+(m[2]?5:0):-1;
}
export function matchesLevel(lv,filter){
  if(!filter)return true;
  if(filter==='<=9+'){const value=rank(lv);return value>0&&value<=95}
  return String(lv).trim()===filter;
}

// Skip quoted brackets and escaped quotes without decoding the boot payload.
function arrayAt(html,start,end){
  if(start<0||html[start]!=='[')throw Error('Missing array');
  let depth=0,quoted=false;
  for(let i=start;i<end;i++){
    const c=html[i];
    if(quoted&&c==='\\'){i++;continue}
    if(c==='"')quoted=!quoted;
    if(quoted)continue;
    if(c==='[')depth++;
    if(c===']'&&!--depth)return JSON.parse(html.slice(start,i+1));
  }
  throw Error('Incomplete array');
}
export function extractStudioCatalogFromHtml(html){
  try{
    const boot=html.search(/<script\b[^>]*\bid=["']animator-boot-data["'][^>]*>/i);
    if(boot<0)return null;
    const end=html.indexOf('</script>',boot),index=html.indexOf('"catalogIndex"',boot);
    if(index<0||index>=end)return null;
    const start=html.indexOf('[',index);
    if(start<0||!/^"catalogIndex"\s*:\s*$/.test(html.slice(index,start)))return null;
    const rows=arrayAt(html,start,end);
    const extra=/for\s*\(\s*const\s*\[\s*id\s*,\s*lv\s*,\s*b\s*,\s*c\s*\]\s*of\s*(?=\[)/g;
    extra.lastIndex=end;
    if(!extra.exec(html)||!rows.length)return null;
    const masters=new Map(rows.filter(t=>+t.d===3).map(t=>[String(t.id),t]));
    for(const [id,lv,b,c] of arrayAt(html,extra.lastIndex,html.length)){
      const {t,ar,wo,aliases}=masters.get(String(id))??{};
      rows.push({id,d:2,lv,b,c,t,ar,wo,aliases});
    }
    const tracks=new Map();
    for(const row of rows){
      const id=+row.id,d=+row.d,chartKey=id+'-'+d;
      if(!Number.isInteger(id)||id<1||id>999999||![2,3,4].includes(d)||!row.t)continue;
      const base=row.b!=null&&Number.isFinite(+row.b)?+row.b:null;
      if(!tracks.has(chartKey))tracks.set(chartKey,{id,d,chartKey,title:row.t,artist:row.ar??'',designer:row.ds??'',
        base,lv:String(row.lv||levelFromBase(base)),total:row.c,weOrigin:+row.wo||null,aliases:row.aliases??[],catalogSource:'studio'});
    }
    return tracks.size?[...tracks.values()]:null;
  }catch{return null}
}
function normalize(s){
  return String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
}
export function searchIndex(t){
  return normalize([t.id,t.chartKey,t.title,t.artist,t.designer,t.lv,t.base,...(t.aliases??[])].join(' '));
}
export function mergeCatalog(builtinTracks,studioTracks,savedItems=[]){
  const merged=new Map(),saved=new Map(),fallback=new Map();
  for(const item of savedItems){
    saved.set(item.chartKey,item);
    const key=item.songId+'-'+item.diff;
    if(!fallback.has(key)||item.updatedAt>fallback.get(key).updatedAt)fallback.set(key,item);
  }
  for(const t of studioTracks??[])merged.set(t.id+'-'+t.d,{...t,catalogSource:'studio'});
  for(const {id,d,lv,title,total,n,geometry} of builtinTracks){
    const key=id+'-'+d;
    merged.set(key,{artist:'',designer:'',aliases:[],base:null,weOrigin:null,...merged.get(key),
      id,d,lv,title,total,n,geometry,catalogSource:'builtin'});
  }
  return Array.from(merged,([chartKey,t])=>{
    const item=saved.get(chartKey)??fallback.get(chartKey);
    return {...t,chartKey,searchIndex:searchIndex({...t,chartKey}),
      ...(item?.geometrySha256&&!t.geometry&&!t.geometrySha256?{geometrySha256:item.geometrySha256}:{}),
      saved:item?{...item.stats,updatedAt:item.updatedAt}:null,savedChartKey:item?.chartKey??null};
  });
}
const byId=(a,b)=>a.id-b.id||a.d-b.d;
const ranks=new Map();
function rank(lv){
  if(!ranks.has(lv))ranks.set(lv,levelRank(lv));
  return ranks.get(lv);
}
const byLevel=(a,b)=>rank(a.lv)-rank(b.lv);
// Completion is a union of verified note IDs for this geometry. Saved section
// counts, the chart's combo (track.total), and rounded percentages cannot prove it.
const unknown={state:'unknown'};
function status(reviewed,total,expected){
  if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(reviewed)||reviewed<0||reviewed>total||
    (expected!=null&&total!==expected))return unknown;
  return {state:reviewed===total?'complete':'unfinished',reviewed,total};
}
export function catalogProgress(data,{local=false}={}){
  const rows=new Map(),available=data?.ok===true&&Array.isArray(data.items);
  if(available)for(const row of data.items){
    if(typeof row?.chartKey==='string')rows.set(row.chartKey,row);
  }
  return t=>{
    const geometry=t.geometrySha256??t.geometry;
    const expected=t.labelTotal??t.n;
    const row=rows.get(t.chartKey);
    if(row){
      if(!geometry||row.geometrySha256!==geometry)return unknown;
      return status(row.reviewed,row.total,expected);
    }
    // Older local servers expose exact counts alongside saved projects only.
    if(local&&t.saved&&(!t.savedChartKey||t.savedChartKey===t.chartKey))
      return status(t.saved.verifiedCount,t.saved.totalNotes,expected);
    if(!available||(!local&&!geometry)||t.saved)return unknown;
    return expected==null?{state:'unfinished',reviewed:0}:status(0,expected,expected);
  };
}
const bucket=t=>t.progress?.state==='unfinished'?(rank(t.lv)>=100?0:1):t.progress?.state==='complete'?3:2;
const sorts={
  priority:(a,b)=>bucket(a)-bucket(b),
  id_asc:byId,
  lv_desc:(a,b)=>byLevel(b,a)||(b.base??-1)-(a.base??-1),
  lv_asc:(a,b)=>byLevel(a,b)||(a.base??99)-(b.base??99),
  base_desc:(a,b)=>(b.base??-1)-(a.base??-1)||byLevel(b,a),
  base_asc:(a,b)=>(a.base??99)-(b.base??99)||byLevel(a,b),
  saved_first:(a,b)=>Number(!!b.saved)-Number(!!a.saved)||(b.saved?.verifiedRatio??0)-(a.saved?.verifiedRatio??0)
};
export function filterAndSortCatalog(items,{query='',diff=0,level='',source='all',sort='id_asc',completion='',ranking=null}={}){
  const tokens=ranking?[]:normalize(query).trim().split(/\s+/).filter(Boolean);
  // Keep exact matches and aliases in the host search engine's original order.
  const compare=ranking&&(sort==='priority'||sort==='id_asc')?(a,b)=>ranking.get(a.chartKey)-ranking.get(b.chartKey):
    sort==='priority'&&tokens.length?byId:sorts[sort]??byId;
  return items.filter(t=>(!+diff||t.d===+diff)&&(source!=='builtin'||t.catalogSource==='builtin')&&
    (source!=='saved'||t.saved)&&matchesLevel(t.lv,level)&&
    (!completion||(t.progress?.state??'unknown')===completion)&&(!ranking||ranking.has(t.chartKey))&&
    tokens.every(token=>(t.searchIndex??searchIndex(t)).includes(token))).sort((a,b)=>compare(a,b)||byId(a,b));
}
