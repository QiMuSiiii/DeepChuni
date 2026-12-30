'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)], esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIFF=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"],COLORS=['#39ab6d','#e9a82d','#e65a67','#9b50cd','#272530','#0ea5e9'];
const RANKS=[['sssp',1009000,'SSS+','#d8a2e9'],['sss',1007500,'SSS','#f0c64e'],['ssp',1005000,'SS+','#e5a25b'],['ss',1000000,'SS','#de8062'],['sp',990000,'S+','#a5c0e5'],['s',975000,'S','#70b6da'],['aaa',950000,'AAA','#96b5ae'],['aa',925000,'AA','#9aacb9'],['a',900000,'A','#99a2b6'],['bbb',800000,'BBB','#969eb0'],['bb',700000,'BB','#8c94a7'],['b',600000,'B','#868fa1'],['c',500000,'C','#7d8799'],['d',0,'D','#77808f']];
let catalog,charts=[],rows=[],list=[],tab='all',page=1,current=null,officialBests=null,bestKeys=new Map(),accounts=read('chuni-accounts',[]),demo=false,full=true;
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function save(){try{localStorage.setItem('chuni-accounts',JSON.stringify(accounts.filter(a=>!a.sourceId&&!a.previewOnly)));localStorage.setItem('chuni-active',current?.previewOnly?'':(current?.key||''))}catch{toast('浏览器空间不足，成绩仅在本次页面保留')}}
let timer;function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',4500)}
// Quantize each chart to .005 OP first; truncate the aggregate only for display.
function opFixed(n,p=2){if(!Number.isFinite(n))return '—';const scale=10**p;return (Math.trunc(n*scale+Math.sign(n)*1e-7)/scale).toFixed(p)}
function calcNext001Gap(op,max){if(!Number.isFinite(op)||!Number.isFinite(max)||max<=0)return null;const pct=(op/max)*100;if(pct>=100-1e-7)return{achieved:true,gap:0,nextPct:'100.00'};const curBasis=Math.floor(pct*100+1e-7),nextPct=(curBasis+1)/100,nextTargetOp=(nextPct/100)*max,gap=Math.max(0,nextTargetOp-op);return{achieved:false,nextPct:nextPct.toFixed(2),gap:opFixed(gap,3)};}
function sumOP(values){let total=0,correction=0;for(const value of values){const next=value-correction,updated=total+next;correction=(updated-total)-next;total=updated;}return total;}
function fixed(n,p=2){return (Math.floor((Number(n)||0)*10**p+1e-7)/10**p).toFixed(p)}
function ratingUnits(v){return Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0}
function ratingFloor(v){return Number.isFinite(v)?ratingUnits(v)/100:null}
function ratingVersion120(version){if(version!=null&&Number.isFinite(Number(version)))return Number(version);return typeof constantVersion!=='undefined'&&Number.isFinite(Number(constantVersion))?Number(constantVersion):24527;}
function isParadiseLostRating120(version){const v=ratingVersion120(version);return v>0&&v<20000;}
function ratingCapBonus120(version){return isParadiseLostRating120(version)?2:2.15;}
function ratingCapScore120(version){return isParadiseLostRating120(version)?1007500:1009000;}
function ratingRawParadiseLost120(c,s){if(!Number.isFinite(c)||!Number.isFinite(s)||s<800000)return 0;if(s>=1007500)return c+2;if(s>=1005000)return c+1.5+(s-1005000)/5000;if(s>=1000000)return c+1+(s-1000000)/10000;if(s>=975000)return c+(s-975000)/25000;if(s>=925000)return c-3+(s-925000)*3/50000;if(s>=900000)return c-5+(s-900000)/12500;return (c-5)/2*(1+(s-800000)/100000);}
function rating(c,s,version){if(!Number.isFinite(c))return null;if(isParadiseLostRating120(version)){const raw=ratingRawParadiseLost120(c,s);return Math.max(0,Math.floor(raw*100+1e-7)/100);}let n=0;if(s>=1009000)n=c+2.15;else if(s>=1007500)n=c+2+(s-1007500)/10000;else if(s>=1005000)n=c+1.5+(s-1005000)/5000;else if(s>=1000000)n=c+1+(s-1000000)/10000;else if(s>=975000)n=c+(s-975000)/25000;else if(s>=900000)n=c-5+(s-900000)/15000;else if(s>=800000)n=(c-5)/2*(1+(s-800000)/100000);else if(s>=500000)n=(s-500000)/300000*((c-5)/2);return Math.max(0,n)}
function minScoreForTargetRating231(c,targetRt,version){
 const cNum=Number(c),rtNum=Number(targetRt);
 const target100=Math.round(rtNum*100);
 if(!Number.isFinite(cNum)||cNum<=0||!Number.isFinite(rtNum)||target100<=0){return {ok:false,reason:'invalid',maxRt:0,minScore:null};}
 const rt100=s=>ratingUnits(rating(cNum,s,version));
 const max100=rt100(1010000);
 if(target100>max100){return {ok:false,reason:'unreachable',maxRt:max100/100,minScore:null};}
 let lo=0,hi=1010000;
 while(lo<hi){const mid=(lo+hi)>>>1;if(rt100(mid)>=target100)hi=mid;else lo=mid+1;}
 return {ok:true,minScore:lo,achievedRt:rt100(lo)/100,maxRt:max100/100};
}
function power(c,s,fc){
 if(!Number.isFinite(c)||!Number.isInteger(s)||s<0||s>1010000)return null;
 // Below S, the observed game calculation truncates the play rating first.
 if(s<975000)return Math.floor(rating(c,s,24500)*100+1e-7)/20;
 // Integer units prevent binary float errors at score and display boundaries.
 // S: +.0002/point; SS: +.0005; SS+: +.001; SSS onward: +.0015.
 let units=Math.round(c*50000);
 if(s>=1007500)units+=100000+(s-1007500)*15;
 else if(s>=1005000)units+=75000+(s-1005000)*10;
 else if(s>=1000000)units+=50000+(s-1000000)*5;
 else units+=(s-975000)*2;
 units+=s===1010000?12500:fc==='fullcombo'?5000:['alljustice','alljusticecritical'].includes(fc)?10000:0;
 // calc_op2: floor(raw / .005) * .005, before per-song selection or summation.
 // units are ten-thousandths; 50 units are exactly .005 OP.
 return Math.floor(units/50)/200;
}
const RATING_TIERS=[
 {min:17,id:'extreme',label:'虹极 · RAINBOW EXTREME'},
 {min:16,id:'rainbow',label:'虹 · RAINBOW'},
 {min:15.25,id:'platinum',label:'白金 · PLATINUM'},
 {min:14.5,id:'gold',label:'金 · GOLD'},
 {min:13.25,id:'silver',label:'银 · SILVER'},
 {min:12,id:'bronze',label:'铜 · BRONZE'},
 {min:10,id:'purple',label:'紫 · PURPLE'},
 {min:7,id:'red',label:'红 · RED'},
 {min:4,id:'orange',label:'橙 · ORANGE'},
 {min:0,id:'green',label:'绿 · GREEN'}
];
const RATING_TIERS_PARADISE_LOST=[
 {min:15,id:'rainbow',legacyPL:true,label:'虹 · RAINBOW'},
 {min:14.5,id:'platinum',legacyPL:true,label:'白金 · PLATINUM'},
 {min:14,id:'gold',legacyPL:true,label:'金 · GOLD'},
 {min:13,id:'silver',legacyPL:true,label:'银 · SILVER'},
 {min:12,id:'bronze',legacyPL:true,label:'铜 · BRONZE'},
 {min:10,id:'purple',legacyPL:true,label:'紫 · PURPLE'},
 {min:7,id:'red',legacyPL:true,label:'红 · RED'},
 {min:4,id:'orange',legacyPL:true,label:'橙 · ORANGE'},
 {min:0,id:'green',legacyPL:true,label:'绿 · GREEN'}
];
function ratingTiersForVersion120(version){
 const v=ratingVersion120(version);
 return v>0&&v<20000?RATING_TIERS_PARADISE_LOST:RATING_TIERS;
}
function ratingStarSublabel127(value,version){
 if(isParadiseLostRating120(version))return null;
 const n=Number(value);if(!Number.isFinite(n)||n<17)return null;
 if(n>=17.5)return {stars:3,badge:'★3',text:'虹极★3',title:'虹极★3 · RAINBOW EXTREME ★★★ (17.50+)'};
 if(n>=17.25)return {stars:2,badge:'★2',text:'虹极★2',title:'虹极★2 · RAINBOW EXTREME ★★ (17.25–17.49)'};
 return {stars:1,badge:'★1',text:'虹极★1',title:'虹极★1 · RAINBOW EXTREME ★ (17.00–17.24)'};
}
function ratingTier(value,version){
 const tiers=ratingTiersForVersion120(version);
 const base=Number.isFinite(Number(value))&&value!==null?tiers.find(t=>Number(value)>=t.min)||tiers.at(-1):{id:'unknown',label:'未知'};
 const star=base.id==='extreme'?ratingStarSublabel127(value,version):null;
 return star?{...base,stars:star.stars,starText:star.text,label:star.title}:base;
}
function ratingLabel(value,version){return {extreme:'虹极',rainbow:'虹',platinum:'白金',gold:'金',silver:'银',bronze:'铜',purple:'紫',red:'红',orange:'橙',green:'绿'}[ratingTier(value,version).id]||'未定';}
function ratingMarkup(value,label=false,version){
 const t=ratingTier(value,version),pl=t.legacyPL?' rating-pl':'';
 const tierLabel=label&&value!=null?`<span class="rating-label rating-label-${t.id}${pl}">【${ratingLabel(value,version)}】</span>`:'';
 return tierLabel+`<b class="rating-tone rating-${t.id}${pl}" title="${esc(t.label)}">${value==null?'—':fixed(value)}</b>`;
}
const CLASS_EMBLEM_NAMES120=['无','CLASS Ⅰ','CLASS Ⅱ','CLASS Ⅲ','CLASS Ⅳ','CLASS Ⅴ','CLASS ∞'];
function normalizeClassEmblem120(raw){
 if(!raw||typeof raw!=='object')return {base:0,medal:0};
 const clamp=v=>{const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=6?n:0;};
 return {base:clamp(raw.base??raw.classEmblemBase??raw.class_emblem_base),medal:clamp(raw.medal??raw.classEmblemMedal??raw.class_emblem_medal)};
}
function playerClassEmblem120(player,pref){
 const synced=normalizeClassEmblem120(player?.class_emblem||{base:player?.classEmblemBase??player?.class_band,medal:player?.classEmblemMedal??player?.class_medal});
 const custom=pref?.classEmblem&&typeof pref.classEmblem==='object'?pref.classEmblem:null;
 const resolve=(field,fallback)=>{
  if(!custom||custom[field]===undefined||custom[field]===null||custom[field]===''||custom[field]==='auto')return fallback;
  const n=Number(custom[field]);return Number.isInteger(n)&&n>=0&&n<=6?n:fallback;
 };
 return {base:resolve('base',synced.base),medal:resolve('medal',synced.medal)};
}
function classEmblemMarkup120(emblem,cls=''){
 const e=normalizeClassEmblem120(emblem);
 if(!e.base&&!e.medal)return '';
 const label=[e.base?'缎带 '+CLASS_EMBLEM_NAMES120[e.base]:'',e.medal?'段位 '+CLASS_EMBLEM_NAMES120[e.medal]:''].filter(Boolean).join(' · ');
 return `<span class="class-emblem-badge120${cls?' '+cls:''}" title="${esc(label)}" role="img" aria-label="${esc(label)}">${e.base?`<img class="ce-layer ce-base" src="/theme/class-emblem-base-${e.base}" width="94" height="46" alt="${esc(CLASS_EMBLEM_NAMES120[e.base])} 缎带" decoding="async">`:''}${e.medal?`<img class="ce-layer ce-medal" src="/theme/class-emblem-medal-${e.medal}" width="94" height="46" alt="${esc(CLASS_EMBLEM_NAMES120[e.medal])} 段位" decoding="async">`:''}</span>`;
}
function scoreTone(r){return r.score===null?'score-unknown':['sssp','sss','ssp','ss'].includes(rankOf(r))?'score-'+rankOf(r):'score-normal';}
function rankOf(r){if(r.score==null)return r.rank||'';return RANKS.find(x=>r.score>=x[1])?.[0]||'d'}
function key(r){return `${r.id}:${r.level_index}`}
function aj(r){return ['alljustice','alljusticecritical'].includes(r.full_combo)}function fc(r){return aj(r)||r.full_combo==='fullcombo'}
const chartsMemo139=new WeakMap();
// Catalog content dated `date` is shown for the library region (CN/intl 07:00 local, JP on import).
function eligible(date,region='cn'){return releaseVisible(date,region);}
function catalogBaseRegion(source){return source?.meta?.baseRegion||parseLibraryRegion164(source?.meta?.libraryRegion||'cn').base;}
function chartsForCatalog(source){
 if(source&&typeof source==='object'){
  const bucket=Math.floor(Date.now()/300000),hit=chartsMemo139.get(source);
  if(hit&&hit.bucket===bucket)return hit.charts;
  const reg=catalogBaseRegion(source),built=source.songs.filter(s=>!s.disabled&&eligible(s.release_date,reg)).flatMap(s=>s.difficulties.filter(d=>d.difficulty<5&&eligible(d.release_date,reg)).map(d=>({id:s.id,title:s.title,artist:s.artist,genre:s.genre,songVersion:s.version,chartVersion:d.version||s.version,version:d.version||s.version,bpm:s.bpm,notes:d.notes,note_designer:d.note_designer,aliases:[],level_index:d.difficulty,level:d.level,constant:d.level_value,constantEvidenceType:d.constantEvidenceType||null,maxOp:chartMaxOp(d.level_value),unlocked:d.unlocked,is_locked:d.is_locked,defaultLocked:Boolean(s.defaultLocked||d.defaultLocked),defaultLockScope:d.defaultLockScope||s.defaultLockScope||null,defaultLockReason:d.defaultLockReason||s.defaultLockReason||'',jacket:d.origin_id||s.id,deleted:Boolean(s.deleted||d.deleted),lastVersion:s.lastVersion||s.version,releaseVersion:s.releaseVersion||''})));
  chartsMemo139.set(source,{bucket,charts:built});
  return built;
 }
 return [];
}
function makeCharts(){charts=chartsForCatalog(catalog);}
function parseAppWEMeta142(rawLevel,rawKanji=null,rawStar=null){
 if(typeof parseWELevelMeta142==='function')return parseWELevelMeta142(rawLevel,rawKanji,rawStar);
 let kanji=typeof rawKanji==='string'?rawKanji.trim().slice(0,8):'';
 const rawStarNum=rawStar===null||rawStar===undefined||rawStar===''?NaN:Number(rawStar);
 let star=Number.isInteger(rawStarNum)&&rawStarNum>=1&&rawStarNum<=5?rawStarNum:null;
 const lv=typeof rawLevel==='string'?rawLevel.trim().slice(0,24):'';
 if(lv&&lv!=='0'&&lv!=='-'){
  const mNum=lv.match(/^([^\s☆★*0-9]+)\s*[☆★*]?\s*([1-5])$/);
  if(mNum){if(!kanji)kanji=mNum[1];if(star==null)star=Number(mNum[2]);}
  else{
   const mStars=lv.match(/^([^\s☆★*]+)\s*([☆★*]{1,5})$/);
   if(mStars){if(!kanji)kanji=mStars[1];if(star==null)star=mStars[2].length;}
   else if(!kanji&&lv!=='?'&&!/^\d+\+?$/.test(lv)&&lv.length<=4)kanji=lv;
  }
 }
 return {kanji:kanji||null,star,level:kanji?(star?`${kanji}☆${star}`:kanji):(star?`☆${star}`:(lv&&lv!=='0'&&lv!=='-'?lv:'WE'))};
}
function buildWERows142(regularCharts,scores,includeCatalogWE=true,source=catalog){
 const normT=t=>String(t||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 const stripPre=t=>{const s=String(t||'').trim();const m=s.match(/^(?:【([^】]{1,3})】|\[([^\]]{1,3})\])\s*(.+)$/);return m?{kanji:m[1]||m[2],title:m[3].trim()}:{kanji:null,title:s};};
 const weScores=(scores||[]).filter(r=>r&&Number(r.level_index)===5);
 const jpWE=Array.isArray(source?.worldsEndSongs)?source.worldsEndSongs:null;
 const weCatalogMap=new Map();
 const snapshotEdition=source?.meta?.source==='snapshot'?Number(source.meta.version)||null:null,laterWE=new Set();
 const collectCatWE=(songs)=>{
  for(const s of songs||[]){
   if(s.disabled||!eligible(s.release_date,catalogBaseRegion(source)))continue;
   const d=(s.difficulties||[]).find(x=>x.difficulty===5&&eligible(x.release_date,catalogBaseRegion(source)));
   if(!d||weCatalogMap.has(Number(s.id)))continue;
   // A historical snapshot has no WE list of its own; never borrow later WE from the current catalog.
   if(snapshotEdition&&Number(d.version??s.version??0)>snapshotEdition){laterWE.add(Number(s.id));continue;}
   const meta=parseAppWEMeta142(d.level,d.kanji,d.star);
   weCatalogMap.set(Number(s.id),{id:Number(s.id),title:s.title,artist:s.artist||'',genre:s.genre||'',songVersion:s.version??null,chartVersion:d.version??s.version??null,version:d.version??s.version??null,bpm:s.bpm??null,notes:d.notes??null,note_designer:d.note_designer||'',aliases:[],level_index:5,level:meta.level,kanji:meta.kanji,star:meta.star,origin_id:d.origin_id??null,constant:null,constantEvidenceType:null,maxOp:null,unlocked:d.unlocked,is_locked:d.is_locked,jacket:s.jacket||d.origin_id||Number(s.id),deleted:Boolean(s.deleted||d.deleted),lastVersion:s.lastVersion||s.version||null,releaseVersion:s.releaseVersion||'',isWE:true});
  }
 };
 if(includeCatalogWE||weScores.length){
  if(jpWE)collectCatWE(jpWE);
  else{
   collectCatWE(source?.songs);
   if(typeof baseCatalog==='object'&&baseCatalog!==source){collectCatWE(baseCatalog?.worldsEndSongs);collectCatWE(baseCatalog?.songs);}
  }
 }
 if(!weScores.length&&!weCatalogMap.size)return [];
 const normalByTitle=new Map();
 const indexNormal=(item)=>{
  if(!item||Number(item.id)>=8000||!item.title)return;
  const k=normT(item.title);
  if(k&&!normalByTitle.has(k))normalByTitle.set(k,item);
 };
 for(const c of regularCharts||[])indexNormal(c);
 if(typeof catalog==='object'&&Array.isArray(catalog?.songs))for(const s of catalog.songs)indexNormal(s);
 if(typeof baseCatalog==='object'&&Array.isArray(baseCatalog?.songs)&&baseCatalog!==catalog)for(const s of baseCatalog.songs)indexNormal(s);
 const courseWeMap=typeof window!=='undefined'&&window.__coursesWeById142 instanceof Map?window.__coursesWeById142:null;
 const scoreMap=new Map(weScores.map(r=>[Number(r.id),r]));
 const out=[],emitted=new Set();
 const attachScore=(base,r)=>{
  const score=r&&Number.isFinite(r.score)?r.score:null;
  const rLv=r?.level&&r.level!=='0'&&r.level!=='WE'?r.level:base.level;
  const parsed=r?parseAppWEMeta142(rLv,r.kanji??r.we_kanji??base.kanji,r.star??r.we_star??base.star):{kanji:base.kanji,star:base.star,level:base.level};
  return {...base,level:parsed.level,kanji:parsed.kanji,star:parsed.star,constant:null,maxOp:null,opLocked:false,isWE:true,...(r?{manual:!!r.manual,corrected:!!r.corrected,play_time:r.play_time||base.play_time||null,full_combo:score===1010000?'alljusticecritical':['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:null,full_chain:isFullChain(r.full_chain)?r.full_chain:null,clear:r.clear,rank:score!==null?(RANKS.find(x=>score>=x[1])?.[0]||'d'):r.rank}:{}),score,played:!!r,rating:null,op:null};
 };
 if(includeCatalogWE){
  for(const [id,catChart] of weCatalogMap){
   const baseMatch=normalByTitle.get(normT(catChart.title));
   const enriched=baseMatch&&catChart.jacket===id&&!catChart.origin_id?{...catChart,jacket:baseMatch.jacket||baseMatch.id,origin_id:baseMatch.id}:catChart;
   out.push(attachScore(enriched,scoreMap.get(id)||null));
   emitted.add(id);
  }
 }
 for(const [id,r] of scoreMap){
  if(emitted.has(id))continue;
  const catChart=weCatalogMap.get(id);
  if(catChart){
   const baseMatch=normalByTitle.get(normT(catChart.title));
   const enriched=baseMatch&&catChart.jacket===id&&!catChart.origin_id?{...catChart,jacket:baseMatch.jacket||baseMatch.id,origin_id:baseMatch.id}:catChart;
   out.push(attachScore(enriched,r));
   emitted.add(id);
   continue;
  }
  const cMeta=courseWeMap?.get(id)||null;
  const wMeta209=typeof fittedWeMeta209==='function'?fittedWeMeta209(id):null;
  const rawTitle=String(r.song_name||r.title||cMeta?.title||wMeta209?.title||'').trim();
  const stripped=stripPre(rawTitle);
  const title=stripped.title||rawTitle||wMeta209?.title||("WORLD'S END #"+id);
  const rawLv=(r.level&&r.level!=='0'&&r.level!=='WE')?r.level:(cMeta?.level||wMeta209?.level||'');
  const meta=parseAppWEMeta142(rawLv,r.kanji??r.we_kanji??stripped.kanji??cMeta?.kanji??wMeta209?.kanji,r.star??r.we_star??cMeta?.star??wMeta209?.star);
  const baseMatch=normalByTitle.get(normT(title));
  const resolvedOriginId=r.origin_id||wMeta209?.origin_id||baseMatch?.id||null;
  const jacketId=r.origin_id||wMeta209?.origin_id||baseMatch?.jacket||baseMatch?.id||id;
  // Historical snapshot: drop WE scores for charts released after that edition.
  if(snapshotEdition&&(laterWE.has(id)||Number(baseMatch?.chartVersion??baseMatch?.version??0)>snapshotEdition))continue;
  out.push(attachScore({id,title,artist:r.artist||baseMatch?.artist||'',genre:r.genre||baseMatch?.genre||'',songVersion:baseMatch?.songVersion??baseMatch?.version??null,chartVersion:baseMatch?.chartVersion??baseMatch?.version??null,version:baseMatch?.version??null,bpm:baseMatch?.bpm??null,notes:null,note_designer:'',aliases:[],level_index:5,level:meta.level,kanji:meta.kanji,star:meta.star,origin_id:resolvedOriginId,constant:null,constantEvidenceType:null,maxOp:null,jacket:jacketId,deleted:false,lastVersion:null,releaseVersion:'',isWE:true},r));
  emitted.add(id);
 }
 return out;
}
function rowsForCharts(chartList,scores,preferences,version,source){
 const map=new Map((scores||[]).map(r=>[key(r),r])),opLocks={opExcludedSongs:new Set(preferences?.opExcludedSongs||[]),opExcludedCharts:new Set(preferences?.opExcludedCharts||[]),opUnlockedSongs:new Set(preferences?.opUnlockedSongs||[]),opUnlockedCharts:new Set(preferences?.opUnlockedCharts||[])},playedCtx=typeof buildPlayedOPContext180==='function'?buildPlayedOPContext180(scores):null;
 const regular=chartList.map(c=>{
  let r=map.get(key(c));
  const score=r&&Number.isFinite(r.score)?r.score:null;
  if(c.level_index===5){
   const rLv=r?.level&&r.level!=='0'&&r.level!=='WE'?r.level:c.level;
   const meta=parseAppWEMeta142(rLv,r?.kanji??r?.we_kanji??c.kanji,r?.star??r?.we_star??c.star);
   return {...c,level:meta.level,kanji:meta.kanji,star:meta.star,constant:null,maxOp:null,opLocked:false,isWE:true,...(r?{manual:!!r.manual,corrected:!!r.corrected,play_time:r.play_time||null,full_combo:score===1010000?'alljusticecritical':['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:null,full_chain:isFullChain(r.full_chain)?r.full_chain:null,clear:r.clear,rank:score!==null?(RANKS.find(x=>score>=x[1])?.[0]||'d'):r.rank}:{}),score,played:!!r,rating:null,op:null};
  }
  return {...c,opLocked:chartOPLocked(c,r,opLocks,playedCtx),...(r?{manual:!!r.manual,corrected:!!r.corrected,full_combo:score===1010000?'alljusticecritical':['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:null,full_chain:isFullChain(r.full_chain)?r.full_chain:null,clear:r.clear,rank:score!==null?(RANKS.find(x=>score>=x[1])?.[0]||'d'):r.rank}:{}),score,played:!!r,rating:score===null?null:rating(c.constant,score,version),op:score===null?(r?null:0):power(c.constant,score,score===1010000?'alljusticecritical':r.full_combo)};
 });
 const isSingleRegular=chartList.length<=1&&!chartList.some(c=>c.level_index===5);
 if(isSingleRegular)return regular;
 const existingWE=new Set(regular.filter(r=>r.level_index===5).map(r=>Number(r.id)));
 const earlyHist=typeof isEarlyHistoricalConstant==='function'&&version!=null&&isEarlyHistoricalConstant(version);
 const weRows=buildWERows142(regular,scores,!earlyHist,source).filter(r=>!existingWE.has(Number(r.id)));
 return weRows.length?regular.concat(weRows):regular;
}
function setRowsBase(){rows=rowsForCharts(charts,current?.scores||[],current?.preferences||read('chuni-profile:'+current?.key,{}),catalog?.meta?.version);officialBests=current?.bests||null;bestKeys=new Map();if(officialBests){for(const [k,label]of [['bests','B30'],['new_bests','N20']])for(const r of officialBests[k]||[])bestKeys.set(key(r),label)}else{const cutoff=Math.floor(Math.max(...catalog.versions.map(v=>v.version))/1000)*1000;for(const [test,n,label]of [[r=>r.version<cutoff,30,'B30'],[r=>r.version>=cutoff,20,'N20']])rows.filter(r=>r.level_index<5&&r.played&&r.score!=null&&Number.isFinite(r.rating)&&test(r)).sort((a,b)=>b.rating-a.rating||b.score-a.score).slice(0,n).forEach(r=>bestKeys.set(key(r),label))}}
function chip(value,label,group,color){return `<label class="chip ${color?'diff':''}${group==='diff'&&String(value)==='5'?' diff-we142':''}" style="${color?'--d:'+color:''}"><input type="checkbox" data-group="${group}" value="${esc(value)}"><span>${esc(label)}</span></label>`}
function genreFilterRegion108(){return typeof libraryRegion==='string'?libraryRegion:(catalog?.meta?.libraryRegion||'cn');}
function renderGenreFilterChips108(preserveChecked=true,force=false){
 const box=$('#genreFilters');if(!box||typeof CANONICAL_GENRES108==='undefined')return;
 const reg=genreFilterRegion108();
 if(!force&&box.dataset.genreRegion108===reg&&box.children.length===CANONICAL_GENRES108.length)return;
 const prev=preserveChecked?selected('genre'):[];
 box.dataset.genreRegion108=reg;
 box.innerHTML=CANONICAL_GENRES108.map(g=>chip(g.id,reg==='cn'?g.cn:g.jp,'genre')).join('');
 $$('[data-group="genre"]').forEach(el=>{if(preserveChecked)el.checked=prev.includes(el.value);el.onchange=()=>{page=1;render()};});
}
function setupFilters(){$('#diffFilters').innerHTML=DIFF.map((d,i)=>chip(i,d,'diff',COLORS[i])).join('');$('#levelFilters').innerHTML=[...new Set(charts.map(c=>c.level))].sort((a,b)=>parseFloat(a)-parseFloat(b)||(a.includes('+')?1:-1)).map(l=>chip(l,'LV'+l,'level')).join('');$('#versionFilters').innerHTML=catalog.versions.map(v=>chip(v.version,versionLabel(v),'version')).join('');renderGenreFilterChips108(false,true);setDefaultDifficulties();$$('[data-group]').forEach(el=>el.onchange=()=>{page=1;render()});$$('[data-clear]').forEach(el=>el.onclick=()=>{$$(`[data-group="${el.dataset.clear}"]`).forEach(e=>e.checked=false);page=1;render()})}
function defaultCategory(){return {diff:[],level:[],version:[],genre:[],status:'all'};}
function filterState(){return {diff:selected('diff'),level:selected('level'),version:selected('version'),genre:selected('genre'),status:playStatus()};}
function isPersonalScope(f){return f.status==='all'&&!f.level.length&&!f.version.length&&!f.genre.length&&!f.diff.includes('5')&&(!f.diff.length||f.diff.length===5||(f.diff.length===2&&f.diff.includes('3')&&f.diff.includes('4')));}
function isWEOnlyFilter142(f=filterState(),cohort=null){if(f&&Array.isArray(f.diff)&&f.diff.length===1&&f.diff[0]==='5')return true;if(Array.isArray(cohort)&&cohort.length>0&&cohort.every(r=>r.level_index===5))return true;return false;}
function setDefaultDifficulties(){$$('[data-group="diff"]').forEach(el=>el.checked=defaultCategory().diff.includes(el.value));}
function selected(group){return $$(`[data-group="${group}"]:checked`).map(x=>x.value)}
let savedDiffsBeforeOpInv146=null;
function syncOpInversionUI146(){
 const chk=$('#opInversionOnly146'),btn=$('#quickOpInversionBtn146'),cntEl=$('#opInversionCount146');
 const active=Boolean(chk?.checked);
 const songCount=typeof lowerDiffHigherOPIndex146==='function'&&Array.isArray(rows)?lowerDiffHigherOPIndex146(rows).size:0;
 if(cntEl)cntEl.textContent=songCount>0?`（${songCount} 曲）`:'（0 曲）';
 if(btn){
  const showQuick=(tab==='all'||tab==='records')&&(typeof recordsView==='undefined'||recordsView==='all');
  btn.hidden=!showQuick;
  btn.classList.remove('gold');
  btn.classList.toggle('is-active146',active);
  btn.classList.toggle('has-hits151',songCount>0);
  btn.setAttribute('aria-pressed',String(active));
  btn.setAttribute('aria-label',`OP 倒挂（${songCount} 曲），快捷键 Alt+I`);
  const badgeHtml=`<span class="op-inv-count151">${songCount}</span>`;
  const iconHtml='<svg class="op-inv-ico151" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 6.5h10M11.5 3.5l3 3-3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 13.5h-10M8.5 10.5l-3 3 3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const nextHtml=`${iconHtml}<span class="op-inv-label151">OP 倒挂</span>${badgeHtml}<kbd class="op-inv-kbd151" aria-hidden="true">Alt+I</kbd>`;
  if(btn.dataset.renderSig151!==`${songCount}:${active}`){
   btn.dataset.renderSig151=`${songCount}:${active}`;
   btn.innerHTML=nextHtml;
  }
 }
}
function toggleOpInversionQuick146(forceState,fromShortcut=false){
 const chk=$('#opInversionOnly146');
 if(!chk)return;
 const next=typeof forceState==='boolean'?forceState:!chk.checked;
 chk.checked=next;
 if(next){
  if(savedDiffsBeforeOpInv146===null)savedDiffsBeforeOpInv146=selected('diff');
  $$('[data-group="diff"]').forEach(el=>{el.checked=false;});
  const allStatus=$('[name="playStatus"][value="all"]');
  if(allStatus)allStatus.checked=true;
  tab='records';
  if(typeof recordsView!=='undefined')recordsView='all';
  goalKeys=null;
  document.body.classList.remove('filter-open');
  if($('#mobileFilterBtn'))$('#mobileFilterBtn').setAttribute('aria-expanded','false');
 }else if(Array.isArray(savedDiffsBeforeOpInv146)){
  const restore=savedDiffsBeforeOpInv146;
  savedDiffsBeforeOpInv146=null;
  $$('[data-group="diff"]').forEach(el=>{el.checked=restore.includes(el.value);});
 }
 page=1;
 syncOpInversionUI146();
 render();
 if(fromShortcut){
  const songCount=typeof lowerDiffHigherOPIndex146==='function'&&Array.isArray(rows)?lowerDiffHigherOPIndex146(rows).size:0;
  toast(next?`已筛出 OP 倒挂歌曲（${songCount} 曲）`:'已关闭 OP 倒挂筛选');
 }
}
function listFilter(r){const min=Number($('#rankFilter').value),combo=$('#comboFilter').value,fcOnly127=Boolean($('#fullChainOnly127')?.checked),opInvOnly146=Boolean($('#opInversionOnly146')?.checked),fcSel222=selected('fc222'),fchSel222=selected('fch222'),q=$('#searchInput').value.trim().toLowerCase();if(min&&(r.score==null?!(RANKS.find(x=>x[0]===r.rank)?.[1]>=min):r.score<min))return false;if(fcSel222.length){const curFc=r.full_combo||'none';if(!fcSel222.includes(curFc))return false;}if(fchSel222.length){const curFch=r.full_chain||'none';if(!fchSel222.includes(curFch))return false;}if(combo==='fc'&&!fc(r)||combo==='fc_only'&&r.full_combo!=='fullcombo'||combo==='aj'&&!aj(r)||combo==='aj_only'&&r.full_combo!=='alljustice'||combo==='ajc'&&r.full_combo!=='alljusticecritical'||combo==='no_aj'&&aj(r)||combo==='fh'&&!isFullChain(r.full_chain)||combo==='fh_plat'&&r.full_chain!=='fullchain'||combo==='fh_gold'&&r.full_chain!=='fullchain2'||combo==='none'&&fc(r))return false;if(fcOnly127&&!isFullChain(r.full_chain))return false;if(opInvOnly146){const inv=typeof lowerDiffHigherOPInfo146==='function'?lowerDiffHigherOPInfo146(r,rows):null;if(!inv||(r.level_index!==inv.lowChart.level_index&&r.level_index!==inv.highChart.level_index))return false;}if(q&&!searchMatch(r,q))return false;for(const [id,field,dir]of [['minScore','score',1],['maxScore','score',-1],['minOp','pct',1],['maxOp','pct',-1]]){const val=$('#'+id).value;if(val!==''){const v=field==='pct'?(r.op===null?null:100*r.op/r.maxOp):r.score;if(v===null||dir*(v-Number(val))<0)return false}}return true}
function playStatus(){return $('[name="playStatus"]:checked')?.value||'all'}
function versionLabel(v){return v?.version===10000?'ORIGIN':(v?.title||'未知版本').replace('CHUNITHM ','')}
function matchesCategory(r,f){return (!f.diff.length||f.diff.includes(String(r.level_index)))&&(!f.level.length||f.level.includes(r.level))&&(!f.version.length||f.version.includes(String(r.songVersion??r.version)))&&(typeof matchesGenreFilter108==='function'?matchesGenreFilter108(r.genre,f.genre):(!f.genre.length||f.genre.includes(r.genre)))&&(f.status==='all'||(f.status==='played'?r.played:!r.played))}
function structural(){const f=filterState(),allowWE=f.diff.includes('5');return rows.filter(r=>(isPlayerOPChart(r)||(allowWE&&r.level_index===5&&!r.unmatched))&&matchesCategory(r,f))}
const ALL_CHARTS_SCOPE='全部等级 · 全部难度 · 全部版本';
function labelScope(){const names=[],lev=selected('level'),dif=selected('diff'),gen=selected('genre'),ver=selected('version');if(lev.length)names.push(lev.map(l=>'LV'+l).join(' / '));if(dif.length)names.push(dif.map(i=>DIFF[i]).join(' + '));if(ver.length)names.push(ver.map(v=>versionLabel(catalog.versions.find(x=>String(x.version)===v))).join(' + '));if(gen.length)names.push(gen.map(g=>typeof genreDisplayLabel108==='function'?genreDisplayLabel108(g):g).join(' + '));if(!names.length)names.push(ALL_CHARTS_SCOPE);if(playStatus()!=='all')names.push(playStatus()==='played'?'已游玩':'未游玩');return names.join(' · ')}
let opAggregation='player';
let scoreSortDirection=read('chuni-score-direction','desc');if(!['asc','desc'].includes(scoreSortDirection))scoreSortDirection='desc';
function playerOPSelected(){return opAggregation!=='total';}
function selectedOPScope(){return playerOPSelected();}
function opEligible(cohort){return cohort.filter(isPlayerOPChart);}
function calculateOP(cohort,personal=false){
 personal=!!personal;
 if(personal){
  const {earned,maximum,unknownConstants,lockedCharts,missing}=selectPlayerOPCharts(cohort);
  const op=sumOP([...earned.values()].map(r=>r.op)),max=sumOP([...maximum.values()].map(r=>r.maxOp));
  return {op,max,missing,pct:max?op/max*100:0,opSongs:maximum.size,personal:true,unknownConstants,lockedCharts};
 }
 const groups=new Map();let unknownConstants=0,lockedCharts=0;
 for(const r of cohort){
  if(!isPlayerOPChart(r))continue;
  if(r.opLocked){lockedCharts++;continue;}
  if(!Number.isFinite(r.maxOp)||r.maxOp<=0){unknownConstants++;continue;}
  const id=personal?String(r.id):key(r);
  if(!groups.has(id))groups.set(id,{op:0,max:0,missing:false});
  const item=groups.get(id);
  item.op=Math.max(item.op,Number.isFinite(r.op)?r.op:0);
  item.max=Math.max(item.max,r.maxOp??0);
  item.missing ||= !Number.isFinite(r.op);
 }
 let missing=false;const values=[...groups.values()],op=sumOP(values.map(item=>item.op)),max=sumOP(values.map(item=>item.max));
 for(const item of values)missing ||= item.missing;
 return {op,max,missing,pct:max?op/max*100:0,opSongs:groups.size,personal,unknownConstants,lockedCharts};
}
function calculateProgress(cohort,personal=false){const n=cohort.length,played=cohort.filter(r=>r.played).length;const counts=Object.fromEntries(RANKS.map(r=>[r[0],0]));for(const r of cohort)if(r.played&&Object.hasOwn(counts,rankOf(r)))counts[rankOf(r)]++;const ac=cohort.filter(aj).length,cc=cohort.filter(fc).length,ajc=cohort.filter(r=>r.full_combo==='alljusticecritical').length,rankFill=counts.sssp+counts.sss+counts.ssp+counts.ss+counts.sp+counts.s;const opStats=calculateOP(cohort,personal);return{n,played,counts,ac,cc,ajc,rankFill,...opStats,unplayed:n-played,unknownRank:played-Object.values(counts).reduce((a,b)=>a+b,0),rankFinish:n&&counts.sssp===n?'rainbow':n&&counts.sssp+counts.sss===n?'champagne':n&&counts.sssp+counts.sss+counts.ssp===n?'gold':n&&counts.sssp+counts.sss+counts.ssp+counts.ss===n?'silver':n&&rankFill===n?'bronze':'',comboFinish:n&&ajc===n?'rainbow':n&&ac===n?'champagne':n&&cc===n?'gold':''}}
function gemSegment(count,total,style,title){if(!count||!total)return '';return `<i class="${style}" data-count="${count}" style="width:${count/total*100}%" title="${esc(title)} · ${count} 谱面"></i>`}
function rankSegments(s){return gemSegment(s.counts.sssp,s.n,'vibrant-rainbow prismatic sssp','SSS+')+gemSegment(s.counts.sss,s.n,'soft-rainbow sss','SSS')+gemSegment(s.counts.ssp,s.n,'gold','SS+')+gemSegment(s.counts.ss,s.n,'silver','SS')+gemSegment(s.counts.sp,s.n,'bronze','S+')+gemSegment(s.counts.s,s.n,'bronze bronze-soft','S')}
function comboSegments(s){return gemSegment(s.ajc,s.n,'rainbow prismatic','AJC')+gemSegment(s.ac-s.ajc,s.n,'champagne prismatic','仅 AJ')+gemSegment(s.cc-s.ac,s.n,'gold','仅 FC')}
function gemBar(html,filled,label,extra=''){return `<div class="gem-bar ${extra}" data-filled="${fixed(filled,4)}" role="img" aria-label="${esc(label)}">${html}</div>`}
function progressPlates(s){
 const rankBanner={rainbow:'ALL SSS+',champagne:'ALL SSS',gold:'ALL SS+',silver:'ALL SS',bronze:'ALL S'}[s.rankFinish]||'';
 const comboBanner={rainbow:'ALL AJC',champagne:'ALL AJ',gold:'ALL FC'}[s.comboFinish]||'';
 const banner=(text,finish)=>text?`<strong class="achievement-banner banner-${finish}"><span>✦</span> ${text} <span>✦</span></strong>`:'';
 const z=n=>n?'':' data-zero="1"';
 return `<div class="subrail ${s.comboFinish?'rail-complete finish-'+s.comboFinish:''}" data-gauge="combo" role="group" aria-label="FC / AJ / AJC 达成进度"><div class="rail-heading"><div class="rail-legend"><span${z(s.ajc)}>${asset('music_icon','alljusticecritical','markimg','AJC')}<b>${s.ajc}</b></span><span${z(s.ac-s.ajc)}>${asset('music_icon','alljustice','markimg','AJ')}<small>仅 AJ</small><b>${s.ac-s.ajc}</b></span><span${z(s.cc-s.ac)}>${asset('music_icon','fullcombo','markimg','FC')}<small>仅 FC</small><b>${s.cc-s.ac}</b></span><span class="rail-empty"${z(s.n-s.cc)}>未 FC / 未游玩 <b>${s.n-s.cc}</b></span></div>${banner(comboBanner,s.comboFinish)}</div><div class="rail-track">${gemBar(comboSegments(s),s.n?s.cc/s.n*100:0,`FC 达成 ${s.cc} / ${s.n}；AJC ${s.ajc}，仅 AJ ${s.ac-s.ajc}，仅 FC ${s.cc-s.ac}，未 FC ${s.n-s.cc}`)}</div></div><div class="subrail ${s.rankFinish?'rail-complete finish-'+s.rankFinish:''}" data-gauge="rank" role="group" aria-label="评级达成进度"><div class="rail-heading"><div class="rail-legend">${['sssp','sss','ssp','ss','s'].map(k=>{const cnt=k==='s'?s.counts.s+s.counts.sp:s.counts[k];return `<span${k==='s'?' title="S / S+（含 S+ 合并计入）"':''}${z(cnt)}>${asset('music_rank',k,'rankimg',k.toUpperCase().replace('P','+'))}<b>${cnt}</b></span>`;}).join('')}<span class="rail-empty"${z(s.n-s.rankFill)}><span>未达 S / 未游玩</span><b>${s.n-s.rankFill}</b></span></div>${banner(rankBanner,s.rankFinish)}</div><div class="rail-track">${gemBar(rankSegments(s),s.n?s.rankFill/s.n*100:0,`S 及以上 ${s.rankFill} / ${s.n}；SSS+ ${s.counts.sssp}，SSS ${s.counts.sss}，SS+ ${s.counts.ssp}，SS ${s.counts.ss}，S+ ${s.counts.sp}，S ${s.counts.s}`)}</div></div>`;
}
function opVisualClass(pct){return pct>=99?'rainbow prismatic':pct>=95?'champagne prismatic':'gold';}
function opPctTier128(pct,count=1){return count?opPctTier(pct):'white';}
// Collapsible records chrome: the records-page OVER POWER console and the desktop filter panel
// fold into one summary row by default; the open state is remembered per device.
const PANEL_OPEN_KEYS={op:'chuni-op-console-open',filter:'chuni-filter-panel-open'};
function panelOpenPref(key){try{return localStorage.getItem(key)==='1'}catch{return false}}
function setPanelOpenPref(key,open){try{localStorage.setItem(key,open?'1':'0')}catch{}}
function syncOpConsoleCollapse(){
 const consoleEl=$('#achievementConsole');if(!consoleEl?.classList||typeof document.querySelectorAll!=='function')return;
 const open=panelOpenPref(PANEL_OPEN_KEYS.op);consoleEl.classList.toggle('is-compact',!open);
 for(const b of document.querySelectorAll('[data-op-console-toggle]')){b.setAttribute('aria-expanded',String(open));b.textContent=open?'收起':'展开详情';}
}
function opConsoleToggleButton(){return '<button type="button" class="textbtn panel-collapse-toggle" data-op-console-toggle aria-controls="achievementConsole"></button>';}
// The expanded console's 收起 is where 展开详情 was, so a second tap on the same spot folds it back.
function mountOpConsoleToggle(){
 const host=$('#achievementConsole');if(typeof host?.insertAdjacentHTML!=='function'||$('#opConsoleToggle'))return;
 host.insertAdjacentHTML('afterbegin',opConsoleToggleButton());const btn=host.firstElementChild;btn.id='opConsoleToggle';btn.onclick=toggleOpConsole;
}
function renderOpSummaryRow(s,weOnly=false){
 const consoleEl=$('#achievementConsole');if(typeof consoleEl?.after!=='function'||typeof document.createElement!=='function')return;
 let row=$('#opSummaryRow');
 if(!row){row=document.createElement('div');row.id='opSummaryRow';row.className='op-summary-row';row.setAttribute('role','group');row.setAttribute('aria-label','OVER POWER 摘要');}
 if(row.previousElementSibling!==consoleEl)consoleEl.after(row);
 if(weOnly){
  row.dataset.opTier='we';
  row.innerHTML=`<span class="op-summary-label">WORLD'S END</span><span class="op-summary-meta">不计入 OP / Rating · 已游玩 <b>${s.played.toLocaleString()}</b> / ${s.n.toLocaleString()}</span>${opConsoleToggleButton()}`;
 }else{
  // Same tone and gem bar as the expanded console, so folding does not change the look.
  const tone=opPctTier128(s.pct,s.n);row.dataset.opTier=tone;const pct=s.unknownConstants&&!s.max?'—':opFixed(s.pct),tier=s.pct>=99?4:s.pct>=95?3:1,cls=tier>=4?'rainbow prismatic':tier===3?'champagne prismatic':'gold';
  row.innerHTML=`<span class="op-summary-label">OVER POWER</span><strong class="op-summary-pct op-pct-tone128 op-tone-${tone}" data-op-tier="${tone}">${pct}<span>%</span></strong><span class="op-summary-track op-main-track" aria-hidden="true">${gemBar(gemSegment(Math.min(s.op,s.max),s.max,cls,'OVER POWER'),Math.min(100,s.pct),'OVER POWER '+opFixed(s.pct)+'%')}</span><span class="op-summary-meta">OP <b>${opFixed(s.op)}</b><span class="op-summary-max"> / ${opFixed(s.max)}</span></span><span class="op-summary-marks"><span>AJC <b>${s.ajc}</b></span><span>AJ以上 <b>${s.ac}</b></span><span>FC以上 <b>${s.cc}</b></span></span>${opConsoleToggleButton()}`;
 }
 for(const b of row.querySelectorAll('[data-op-console-toggle]'))b.onclick=toggleOpConsole;
 mountOpConsoleToggle();
 syncOpConsoleCollapse();
}
function toggleOpConsole(event){
 const open=!panelOpenPref(PANEL_OPEN_KEYS.op);
 const hadFocus=event?.currentTarget===document.activeElement;
 setPanelOpenPref(PANEL_OPEN_KEYS.op,open);
 syncOpConsoleCollapse();
 if(hadFocus)$(open?'#opConsoleToggle':'#opSummaryRow [data-op-console-toggle]')?.focus({preventScroll:true});
}
function initCollapsiblePanels(){
 if(typeof document==='undefined'||typeof document.createElement!=='function')return;
 const consoleEl=$('#achievementConsole');
 if(typeof consoleEl?.insertAdjacentHTML==='function'&&!$('#opConsoleToggle')){mountOpConsoleToggle();syncOpConsoleCollapse();}
 const panel=$('#filterPanel'),actions=$('#filterPanel .filter-head-actions223');
 if(panel?.classList&&typeof actions?.append==='function'&&!$('#filterCollapseBtn')){
  const btn=document.createElement('button');btn.type='button';btn.id='filterCollapseBtn';btn.className='textbtn panel-collapse-toggle';btn.setAttribute('aria-controls','filterPanel');
  // The fold only applies ≥761px (mobile keeps its own drawer); while folded, everything below the
  // head row except the active-condition chips is hidden and inert.
  const desktopMq=typeof matchMedia==='function'?matchMedia('(min-width: 761px)'):null;
  const sync=()=>{const open=panelOpenPref(PANEL_OPEN_KEYS.filter);panel.classList.toggle('is-collapsed',!open);btn.setAttribute('aria-expanded',String(open));btn.textContent=open?'收起':'展开筛选';
   const fold=!open&&!!desktopMq?.matches;for(const child of panel.children){if(!child.contains(actions)&&child.id!=='conditionChips')child.inert=fold;}};
  btn.onclick=()=>{setPanelOpenPref(PANEL_OPEN_KEYS.filter,!panelOpenPref(PANEL_OPEN_KEYS.filter));sync();};
  desktopMq?.addEventListener?.('change',sync);
  actions.append(btn);sync();
 }
}
function renderOverview(s,opts={}){
 const isWEOnly=Boolean(opts?.weOnly||s?.weOnly);
 const consoleEl=$('#achievementConsole');
 if(consoleEl?.classList)consoleEl.classList.toggle('is-we-no-op142',isWEOnly);
 if(isWEOnly){
  if(consoleEl){consoleEl.dataset.tier='1';consoleEl.dataset.opTier='we';}
  $('#overview').className='op-main tier-1 is-we-no-op142';
  $('#overview').innerHTML=`<div class="op-main-heading we-overview-heading142"><div class="op-heading-copy"><div class="op-label we-label142">WORLD'S END</div><div class="op-classification"><span class="op-mode we-mode-badge142">不计入 OP / Rating</span><span class="op-scope">${esc(labelScope())}</span></div></div><div class="we-overview-summary142"><b>${s.played.toLocaleString()}</b><small>/ ${s.n.toLocaleString()} 已游玩</small></div></div><div class="op-main-meta we-main-meta142"><span>共 <b>${s.n.toLocaleString()}</b> 张 WORLD'S END 谱面 · <b>${s.played.toLocaleString()}</b> 已游玩</span><span>仅统计达成标记与评级分布，不计入个人 OP 与 Rating</span></div>`;
  renderOpSummaryRow(s,true);
  return;
 }
 const tier=s.pct>=100-1e-7&&s.n?5:s.pct>=99?4:s.pct>=95?3:s.pct>=90?2:1;const opTone=opPctTier128(s.pct,s.n);const stage=['','START','PROGRESS','PROGRESS','PROGRESS','COMPLETE'][tier];if(consoleEl){consoleEl.dataset.tier=tier;consoleEl.dataset.opTier=opTone;}$('#overview').className='op-main tier-'+tier;const cls=tier>=4?'rainbow prismatic':tier===3?'champagne prismatic':'gold';const ovGapText=nextOPGapMarkup(s.op,s.max,'category');$('#overview').innerHTML=`<div class="op-main-heading"><div class="op-heading-copy"><div class="op-label">OVER POWER</div><div class="op-classification"><span class="op-mode">${s.personal?'玩家 OP · 同曲取最高':'全谱面 OP · 谱面累加'}</span><small class="op-mode-tip">${s.personal?'每首歌只算 OP 最高的一张谱面':'筛选出的每张谱面都计入'}</small><span class="op-scope">${[labelScope()===ALL_CHARTS_SCOPE?'':esc(labelScope()),s.unknownConstants?'仅计已知定数':''].filter(Boolean).join(' · ')}</span></div></div><div class="op-result"><strong class="op-pct-tone128 op-tone-${opTone}" data-op-tier="${opTone}">${s.missing&&!s.unknownConstants?'≥ ':''}${s.unknownConstants&&!s.max?'—':opFixed(s.pct)}<span>%</span></strong><small>${stage}</small></div></div><div class="op-main-track">${gemBar(gemSegment(Math.min(s.op,s.max),s.max,cls,'OVER POWER'),Math.min(100,s.pct),'OVER POWER '+opFixed(s.pct)+'%')}</div><div class="op-main-meta"><span>OP <b>${opFixed(s.op)}</b><i>/ ${opFixed(s.max,4)}</i>${s.missing?' · 已知数据下限':''}</span><span>${s.personal?s.opSongs.toLocaleString()+' 曲 · ':''}${s.n.toLocaleString()} 谱面 · ${s.played.toLocaleString()} 已游玩</span>${ovGapText}</div>`;if(typeof bindTargetOPInlineEditor107==='function'&&s?.max>0)bindTargetOPInlineEditor107($('#overview .op-main-meta'),s.op,s.max,'category');
 renderOpSummaryRow(s,false);
}

function renderCategories(cohort){const dimension=$('#categoryBy').value,groups=new Map();for(const r of cohort){const value=String(dimension==='diff'?r.level_index:dimension==='version'?(r.songVersion??r.version):dimension==='genre'?(typeof normalizeGenreKey108==='function'?normalizeGenreKey108(r.genre):r.genre):dimension==='status'?(r.played?'played':'unplayed'):r.level);if(!groups.has(value))groups.set(value,[]);groups.get(value).push(r)}let entries=[...groups];entries.sort(([a],[b])=>dimension==='level'?parseFloat(b)-parseFloat(a)||Number(b.includes('+'))-Number(a.includes('+')):dimension==='diff'?Number(a)-Number(b):dimension==='version'?Number(b)-Number(a):dimension==='genre'&&typeof genreOrderIndex108==='function'?genreOrderIndex108(a)-genreOrderIndex108(b):a.localeCompare(b));$('#categoryCards').innerHTML=entries.map(([value,group])=>{const isWEGroup=(dimension==='diff'&&value==='5')||(group.length>0&&group.every(r=>r.level_index===5));const s=calculateProgress(isWEGroup?group:opEligible(group),false),label=dimension==='level'?(isWEGroup?value:'LV '+value):dimension==='diff'?DIFF[value]:dimension==='version'?(value==='null'?"WORLD'S END":versionLabel(catalog.versions.find(v=>String(v.version)===value))):dimension==='genre'?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(value):value):dimension==='status'?(value==='played'?'已游玩':'未游玩'):value;return `<button class="categorycard ${isWEGroup?'is-we-no-op142 ':''}${s.rankFinish||s.comboFinish?'folder-complete':''}" data-folder="${esc(value)}" aria-label="查看分类 ${esc(label)}"><div class="categoryhead"><b>${esc(label)}<small>${s.n} 谱面 · ${s.played} 已游玩</small></b>${isWEGroup?'<strong><small>不计 OP</small></strong>':`<strong><small>OP </small>${s.missing?'≥':''}${fixed(s.pct)}<small>%</small></strong>`}</div>${isWEGroup?'':`<div class="minigauge"><span>OP</span>${gemBar(gemSegment(Math.min(s.op,s.max),s.max,s.pct>=99?'rainbow':s.pct>=95?'champagne':'gold','OP'),s.pct,'OP '+fixed(s.pct)+'%')}</div>`}<div class="minigauge secondary-mini" role="group" aria-label="FC / AJ 进度">${gemBar(comboSegments(s),s.n?s.cc/s.n*100:0,'FC '+s.cc+' / '+s.n)}</div><div class="minigauge secondary-mini" role="group" aria-label="评级进度">${gemBar(rankSegments(s),s.n?s.rankFill/s.n*100:0,'S 以上 '+s.rankFill+' / '+s.n)}</div><div class="categoryfooter"><span>AJC ${s.ajc} · AJ以上 ${s.ac} · FC以上 ${s.cc}</span><em>查看分类 →</em></div></button>`}).join('')||'<div class="empty"><b>没有符合条件的分类</b>请调整等级、难度、版本或游玩状态。</div>';$$('[data-folder]').forEach(button=>button.onclick=()=>{const value=button.dataset.folder;if(dimension==='status')$(`[name="playStatus"][value="${value}"]`).checked=true;else{$$(`[data-group="${dimension}"]`).forEach(el=>el.checked=el.value===value)}tab='all';page=1;render();$('#overview').scrollIntoView({block:'start'})})}
function renderBase(skipCards=false,skipOverview=false,rankingOwnsList=false){const cohort=rankingOwnsList&&skipOverview?null:structural();if(!skipOverview){const f=filterState(),weOnly=isWEOnlyFilter142(f,cohort),progPool=weOnly?cohort.filter(r=>r.level_index===5).filter(listFilter):opEligible(cohort).filter(listFilter);const s=calculateProgress(progPool,weOnly?false:playerOPSelected());renderOverview(s,{weOnly});$('#progress').innerHTML=progressPlates(s);$('#stats').innerHTML=[['谱面数',s.n,'当前分类'],['SSS & ABOVE',s.counts.sss+s.counts.sssp,'谱面'],['FULL COMBO',s.cc,'含 AJ / AJC'],['ALL JUSTICE',s.ac,'含 AJC']].map(([l,v,e])=>`<div class="stat"><small>${l}</small><b>${v.toLocaleString()}<em>${e}</em></b></div>`).join('');$('#scopeNote').textContent=(weOnly?'WORLD\'S END 谱面不计入个人 OP 与 Rating，仅统计达成标记与评级分布。':s.personal?'玩家 OP 按同曲全难度取最高值。':'全谱面 OP：所选谱面的 OP 合计；进度包含当前分类'+(playStatus()==='all'?'的全部谱面。':playStatus()==='played'?'中已游玩的谱面。':'中未游玩的谱面。'))+'低于 S 的评级条留空，未 FC 的达成条留空。'+(s.missing?'部分成绩未知，OP 显示已知数据下限。':'')+'评级、标记、分数和搜索条件同样计入上方统计。';$('#filterSummary').innerHTML=`<b>当前分类</b>　${esc(labelScope())}　<span>共 <b>${s.n.toLocaleString()}</b> 谱面</span>`;const fhc223=$('#filterHeadCount223');if(fhc223)fhc223.textContent=`${s.n.toLocaleString()} 谱`;$$('[data-clear]').forEach(el=>el.classList.toggle('active',!selected(el.dataset.clear).length));}
if(!rankingOwnsList){list=(tab==='b50'?(b50Filtered?cohort:rows).filter(r=>bestKeys.has(key(r))&&(!b50Filtered||listFilter(r))):tab==='selection'?selectionRows():tab==='recents'?recentRows():cohort.filter(listFilter));const sort=$('#sortSelect').value;if(tab!=='recents'){const cmp=(a,b)=>compareScoreRows(a,b,sort,scoreSortDirection);if(typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(list,$('#searchInput')?.value,cmp);else list.sort(cmp);}$('#listTitle').innerHTML=`${tab==='b50'?'Best 50':tab==='selection'?'Selection 10 · 候补曲':tab==='recents'?'最近游玩':tab==='op'?'OVER POWER 列表':'成绩列表'}<small>${list.length.toLocaleString()} 条${tab==='b50'?' · '+(officialBests?'落雪 B30 + N20':'本地计算 B30 + N20'):''}</small>`;}$('#opTools').hidden=!['op','calculator'].includes(tab);$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if($('#rankFilter')&&!$('#rankFilter').value)$('#rankFilter').value='0';const rankOpt108=$('#rankFilter')?.value&&$('#rankFilter').value!=='0'?$('#rankFilter').selectedOptions?.[0]:null,comboOpt108=$('#comboFilter')?.value?$('#comboFilter').selectedOptions?.[0]:null,fcChain127=$('#fullChainOnly127')?.checked,opInv146=$('#opInversionOnly146')?.checked,fcSel222=selected('fc222'),fchSel222=selected('fch222');syncOpInversionUI146();const fcLabelMap222={none:'无',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'},fchLabelMap222={none:'无',fullchain:'铂',fullchain2:'金'};$('#selectedFilters').innerHTML=(labelScope()===ALL_CHARTS_SCOPE?'':`<span>${esc(labelScope())}</span>`)+(fcSel222.length?`<span>FULL COMBO: ${esc(fcSel222.map(v=>fcLabelMap222[v]||v).join(' / '))}</span>`:'')+(fchSel222.length?`<span>FULL CHAIN: ${esc(fchSel222.map(v=>fchLabelMap222[v]||v).join(' / '))}</span>`:'')+(rankOpt108?`<span>${esc(rankOpt108.text)}</span>`:'')+(comboOpt108?`<span>${esc(comboOpt108.text)}</span>`:'')+(fcChain127?'<span>仅 FULL CHAIN</span>':'')+(opInv146?'<span>OP 倒挂</span>':'');const categories=['categories','profile','community','compare','leaderboard'].includes(tab);$('#categoryExplorer').hidden=tab!=='categories';for(const id of ['listHeader','searchRow','selectedFilters','cards','pagination'])$('#'+id).hidden=categories;if(!skipCards){if(tab==='categories')renderCategories(cohort);else if(!categories)renderCards();}}
function asset(kind,name,cls,alt){return `<img class="${cls}" src="/asset/${kind}_${encodeURIComponent(name)}" alt="${esc(alt||name)}" ${kind==='music_rank'||kind==='music_icon'?'width="132" height="24" ':''}decoding="async" loading="lazy">`}
function songTitleLangAttr200(title){return /[\u3040-\u30ff\u4e00-\u9fff]/.test(String(title||''))?' lang="ja"':'';}
function scorecardMarkup(r,i,prefix=''){
 const isWE=r.level_index===5;
 const isFit188=Boolean(r.fittedMode&&Number.isFinite(r.constant));
 const fitTier189=isFit188&&!isWE&&!r.deleted&&typeof fittedDeltaTier189==='function'?fittedDeltaTier189(r.fittedDelta):'std';
 const fitMeta204=fitTier189!=='std'&&(typeof fittedDeltaBadgeMeta204==='function'?fittedDeltaBadgeMeta204(r.fittedDelta):{dry:{label:'干货',cls:'is-dry'},firm:{label:'偏硬',cls:'is-firm'},soft:{label:'偏水',cls:'is-soft'},water:{label:'水分',cls:'is-water'}}[fitTier189]);
 const fitDeltaHtml188=isFit188&&isWE
  ?`<i class="chart-constant-delta188 is-we205">终末 ${esc(r.level||'WE')}</i>`
  :(isFit188&&r.deleted
   ?`<i class="chart-constant-delta188 is-del206">删曲</i>`
   :(isFit188&&Number.isFinite(r.fittedDelta)&&fitMeta204
    ?`<i class="chart-constant-delta188 ${fitTier189==='dry'?'is-up ':''}${fitMeta204.cls}">${fitMeta204.label} ${r.fittedDelta>0?'+':''}${r.fittedDelta.toFixed(2)}</i>`
    :''));
 const levelMarkup=isWE
  ?(isFit188?`<small class="chart-constant">${r.constant.toFixed(2)}</small>${fitDeltaHtml188}`:esc(r.level||'WE'))
  :`${esc(r.level)} <small class="chart-constant">${isFit188?r.constant.toFixed(2):(r.constant?.toFixed(1)??'—')}</small>${fitDeltaHtml188}`;
 const bottomMetric=isWE&&!isFit188
  ?`<span class="we-card-meta142">${prefix}WORLD'S END · 不计 OP</span>`
  :`${prefix||(tab==='op'?'OP ':isFit188?'拟合 RT ':'RATING ')}${tab==='op'?`<b>${r.op===null?'未知':fixed(r.op/r.maxOp*100)+'%'}</b>`:ratingMarkup(r.rating)}`;
 return `<article class="scorecard${isWE?' is-we-card142':''}" style="--d:${COLORS[r.level_index]||COLORS[5]}" data-key="${key(r)}" data-row-index="${i}" tabindex="0" role="button" aria-label="${esc(r.title)} 详情"><div class="cardtop"></div><div class="cardmain"><img class="jacket" width="72" height="72" loading="${i<3?'eager':'lazy'}" fetchpriority="${i<3?'high':'auto'}" decoding="async" src="/jacket/${r.jacket||r.id}?v=90" alt=""><div class="songinfo"><h4 class="songtitle"${songTitleLangAttr200(r.title)} title="${esc(r.title)}">${esc(r.title)}</h4><div class="songmeta"${songTitleLangAttr200(r.artist)}>${esc(r.artist)}</div><div class="diffline"><span class="diffname">${DIFF[r.level_index]||"WORLD'S END"}</span><span class="level">${levelMarkup}</span></div></div></div><div class="scoreline"><strong class="scorevalue ${scoreTone(r)} ${r.score===1010000?'score-ajc':''}">${r.score!==null?r.score.toLocaleString('en-US'):r.played?'分数未知':'未游玩'}</strong>${r.played&&rankOf(r)?asset('music_rank',rankOf(r),'rankimg',rankOf(r).toUpperCase().replace('P','+')):''}</div><div class="cardbottom"><div class="marks">${r.corrected?'<span class="manual-score-mark">本站修正</span>':r.manual?'<span class="manual-score-mark">手动</span>':''}${r.full_combo?asset('music_icon',r.full_combo,'markimg'+(r.full_combo==='alljusticecritical'?' mark-ajc':'')):''}${r.full_chain?asset('music_icon',r.full_chain,'markimg','FULL CHAIN'):''}</div><span>${bottomMetric}</span></div></article>`;
}
let recordPageSize222=(()=>{const saved=read('chuni-record-page-size222',24);return [24,48,96,200,'all'].includes(saved)?saved:24;})();
let renderCardsToken222=0,pageJumpTimer222=null;
function renderCards(){
 const isB50=typeof bestRecordsView==='function'&&bestRecordsView();
 const showAll=!isB50&&recordPageSize222==='all';
 const size=isB50?50:(showAll?Math.max(1,list.length):(Number(recordPageSize222)||24));
 const total=Math.max(1,Math.ceil(list.length/size));
 page=Math.max(1,Math.min(page,total));
 const startIdx=(page-1)*size;
 const sliceRows=list.slice(startIdx,startIdx+size);
 const cardsRoot=$('#cards');
 const batchToken=++renderCardsToken222;
 cardsRoot.__sliceRows=sliceRows;
 cardsRoot.__rowMap85=new Map(sliceRows.map(r=>[key(r),r]));
 cardsRoot.classList.toggle('is-long-list222',sliceRows.length>48);
 const isRecentsEmpty=tab==='recents'||(tab==='records'&&typeof recordsView!=='undefined'&&recordsView==='recents');
 if(!sliceRows.length){
  cardsRoot.innerHTML=isRecentsEmpty
   ?'<div class="empty"><b>暂无最近游玩记录</b>使用落雪同步或 DeepChuni 直连同步后，这里将按时间倒序展示历史游玩记录（允许同曲同谱面重复出现）。</div>'
   :globalThis.searchDataPending198&&$('#searchInput')?.value.trim()
    ?'<div class="empty"><b>正在准备拼音与别名搜索</b>准备好后会自动更新结果。</div>'
    :'<div class="empty"><b>没有符合条件的谱面</b>调整筛选条件，或重置后重新查询。</div>';
 }else if(sliceRows.length<=96){
  cardsRoot.innerHTML=sliceRows.map((r,i)=>scorecardMarkup(r,i)).join('');
 }else{
  const firstBatch=48;
  cardsRoot.innerHTML=sliceRows.slice(0,firstBatch).map((r,i)=>scorecardMarkup(r,i)).join('');
  let cursor=firstBatch;
  const appendNext=()=>{
   if(batchToken!==renderCardsToken222||!cardsRoot.isConnected)return;
   const end=Math.min(sliceRows.length,cursor+80);
   let chunkHtml='';
   for(let i=cursor;i<end;i++)chunkHtml+=scorecardMarkup(sliceRows[i],i);
   cardsRoot.insertAdjacentHTML('beforeend',chunkHtml);
   cursor=end;
   if(cursor<sliceRows.length){
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(appendNext);
    else setTimeout(appendNext,0);
   }else if(typeof renderEvolutionCardMetrics==='function'){
    try{renderEvolutionCardMetrics();}catch{}
   }
  };
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(appendNext);
  else setTimeout(appendNext,0);
 }
 const pager=$('#pagination');
 if(isB50&&total<=1){
  pager.innerHTML='';
 }else if(!list.length){
  pager.innerHTML='';
 }else{
  const sizeOptions=[[24,'24 条/页'],[48,'48 条/页'],[96,'96 条/页'],[200,'200 条/页'],['all',`全部显示 (${list.length})`]];
  const navHtml=total>1
   ?`<div class="pager-nav222"><button type="button" class="btn small pager-edge222" id="firstPage222" title="首页" aria-label="首页" ${page<=1?'disabled':''}>«</button><button type="button" class="btn small" id="prevPage" ${page<=1?'disabled':''}>上一页</button><label class="page-counter page-jump222" aria-label="第 ${page} 页，共 ${total} 页，可输入页码自动跳转"><span class="page-jump-prefix222">第</span><input type="number" id="pageJumpInput222" class="page-jump-input222" min="1" max="${total}" value="${page}" inputmode="numeric" aria-label="跳转到第几页"><b>${String(page).padStart(2,'0')}</b><small>/ ${String(total).padStart(2,'0')} 页</small></label><button type="button" class="btn small" id="nextPage" ${page>=total?'disabled':''}>下一页</button><button type="button" class="btn small pager-edge222" id="lastPage222" title="末页" aria-label="末页" ${page>=total?'disabled':''}>»</button></div>`
   :`<div class="pager-summary222">共 <b>${list.length.toLocaleString()}</b> 张谱面${showAll?' · 已全部展开':''}</div>`;
  const sizeHtml=!isB50
   ?`<label class="pager-size222"><span>显示</span><select id="pageSizeSelect222" class="select pager-size-select222" aria-label="每页显示数量">${sizeOptions.map(([val,lbl])=>`<option value="${val}"${String(recordPageSize222)===String(val)?' selected':''}>${lbl}</option>`).join('')}</select></label>`
   :'';
  pager.innerHTML=`<div class="pager-bar222">${navHtml}${sizeHtml}</div>`;
  const jumpTo=(target,scroll=true)=>{
   const clamped=Math.max(1,Math.min(total,Math.floor(Number(target)||1)));
   if(clamped===page&&!scroll)return;
   page=clamped;
   renderCards();
   if(scroll)$('#listTitle')?.scrollIntoView({block:'start'});
  };
  if($('#firstPage222'))$('#firstPage222').onclick=()=>jumpTo(1);
  if($('#prevPage'))$('#prevPage').onclick=()=>jumpTo(page-1);
  if($('#nextPage'))$('#nextPage').onclick=()=>jumpTo(page+1);
  if($('#lastPage222'))$('#lastPage222').onclick=()=>jumpTo(total);
  const jumpInput=$('#pageJumpInput222');
  if(jumpInput){
   const applyJump=(immediate=false)=>{
    clearTimeout(pageJumpTimer222);
    const raw=String(jumpInput.value||'').trim();
    if(!raw)return;
    const n=Math.floor(Number(raw));
    if(!Number.isFinite(n)||n<1)return;
    const clamped=Math.max(1,Math.min(total,n));
    if(clamped===page){if(immediate&&String(clamped)!==raw)jumpInput.value=String(clamped);return;}
    if(immediate){jumpTo(clamped);return;}
    pageJumpTimer222=setTimeout(()=>{jumpTo(clamped);},380);
   };
   jumpInput.addEventListener('input',()=>applyJump(false));
   jumpInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyJump(true);}});
   jumpInput.addEventListener('blur',()=>applyJump(true));
  }
  const sizeSelect=$('#pageSizeSelect222');
  if(sizeSelect){
   sizeSelect.onchange=()=>{
    const prevSize=size;
    const raw=sizeSelect.value;
    recordPageSize222=raw==='all'?'all':([24,48,96,200].includes(Number(raw))?Number(raw):24);
    try{localStorage.setItem('chuni-record-page-size222',JSON.stringify(recordPageSize222));}catch{}
    if(recordPageSize222==='all'){page=1;}
    else{page=Math.max(1,Math.floor(((page-1)*prevSize)/recordPageSize222)+1);}
    renderCards();
    $('#listTitle')?.scrollIntoView({block:'start'});
   };
  }
 }
 if(!cardsRoot.dataset.delegated85){cardsRoot.dataset.delegated85='1';cardsRoot.addEventListener('click',e=>{const card=e.target?.closest?.('.scorecard');if(!card)return;const idx=Number(card.dataset.rowIndex);const r=(Number.isInteger(idx)&&cardsRoot.__sliceRows?.[idx])||cardsRoot.__rowMap85?.get(card.dataset.key)||(typeof list!=='undefined'&&list.find(x=>key(x)===card.dataset.key))||rows.find(x=>key(x)===card.dataset.key);if(r)detail(r);});cardsRoot.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const card=e.target?.closest?.('.scorecard');if(card)card.click();});}
}
function reset(renderNow=true){opAggregation='player';try{localStorage.setItem('chuni-op-mode',JSON.stringify('player'));}catch{}$$('[data-group]').forEach(e=>e.checked=false);setDefaultDifficulties();$('#rankFilter').value='0';$('#comboFilter').value='';if($('#fullChainOnly127'))$('#fullChainOnly127').checked=false;if($('#opInversionOnly146'))$('#opInversionOnly146').checked=false;savedDiffsBeforeOpInv146=null;for(const id of ['minScore','maxScore','minOp','maxOp','searchInput','minConstant','maxConstant'])$('#'+id).value='';$('[name="playStatus"][value="all"]').checked=true;if(typeof applyOPModeUI==='function')applyOPModeUI();syncOpInversionUI146();page=1;if(renderNow)render()}
function show(id){const openDlg=el=>{if(typeof DialogStack!=='undefined')DialogStack.open(el);else el.showModal();};if(id==='bindDialog'&&!siteUser){renderAccountCenter();openDlg($('#siteAccountDialog'));toast('请先登录本站账号，再绑定数据源');return}if(id==='bindDialog'&&typeof updateAuthModeUI==='function')updateAuthModeUI();openDlg($('#'+id))}
function detailBase(r){const isWE=r.level_index===5;const officialConst188=Number.isFinite(r.origConstant)?r.origConstant:r.constant;const songVer=r.songVersion??r.version;const verText=catalog?.versions?.find(v=>v.version===songVer)?.title||songVer||(isWE?"WORLD'S END":'');const genreText=r.genre?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(r.genre):r.genre):'';const cells=isWE?[['分数',r.score===null?(r.played?'未知':'未游玩'):r.score.toLocaleString(),'scorevalue '+scoreTone(r)+(r.score===1010000?' score-ajc':'')],['评级',r.played?RANKS.find(x=>x[0]===rankOf(r))?.[2]||'未知':'—'],['属性',r.level||'WE'],['OP / Rating','不计入']]:[['分数',r.score===null?(r.played?'未知':'未游玩'):r.score.toLocaleString(),'scorevalue '+scoreTone(r)+(r.score===1010000?' score-ajc':'')],['评级',r.played?RANKS.find(x=>x[0]===rankOf(r))?.[2]||'未知':'—'],['Rating',r.rating===null?'—':fixed(r.rating),'rating-tone rating-'+ratingTier(r.rating).id+(ratingTier(r.rating).legacyPL?' rating-pl':'')],['OVER POWER',r.op===null||!Number.isFinite(r.maxOp)?'未知':fixed(r.op)+' / '+fixed(r.maxOp)],['OP 达成率',r.op===null||!Number.isFinite(r.maxOp)?'未知':fixed(r.op/r.maxOp*100)+'%'],['距理论 OP',r.op===null||!Number.isFinite(r.maxOp)?'未知':fixed(r.maxOp-r.op)]];$('#detailTitle').textContent=r.title;if(/[\u3040-\u30ff\u4e00-\u9fff]/.test(String(r.title||'')))$('#detailTitle').setAttribute('lang','ja');else $('#detailTitle').removeAttribute('lang');$('#detailBody').innerHTML=`<div class="detail-chart-head91"><img class="jacket detail-jacket91" src="/jacket/${Number(r.jacket||r.id)}?v=90" width="92" height="92" decoding="async" alt="${esc(r.title)} 曲绘"><p><span${songTitleLangAttr200(r.artist)}>${esc(r.artist||'')}</span> · ${DIFF[r.level_index]||"WORLD'S END"} ${esc(r.level||'')} · ${isWE?'不计定数 / OP / Rating':'定数 '+(officialConst188??'未知')}<br>${esc(verText)}${genreText?' / '+esc(genreText):''}</p></div><div class="detailgrid">${cells.map(([k,v,cls])=>`<div><small>${k}</small><b class="${cls||''}">${esc(v)}</b></div>`).join('')}</div><p>${r.full_combo?asset('music_icon',r.full_combo,'markimg'+(r.full_combo==='alljusticecritical'?' mark-ajc':'')):''} ${r.full_chain?asset('music_icon',r.full_chain,'markimg'):''}</p><div class="detail-actions" style="margin:12px 0 6px;display:flex;gap:8px;flex-wrap:wrap"${isWE?' hidden':''}><button type="button" class="btn" id="detailToCalcBtn" title="载入计算器">计算器</button><button type="button" class="btn" id="detailToLbBtn107" title="查看该谱面排行榜">排行榜</button></div>`;if($('#detailToCalcBtn'))$('#detailToCalcBtn').onclick=()=>{window.__detailReturnTo164=null;window.__detailSuppressReturn164=true;if($('#detailDialog').open)$('#detailDialog').close();gotoCalculatorWithChart(r);};if($('#detailToLbBtn107'))$('#detailToLbBtn107').onclick=()=>{window.__detailReturnTo164=null;window.__detailSuppressReturn164=true;if($('#detailDialog').open)$('#detailDialog').close();if(typeof openSongLeaderboard107==='function')openSongLeaderboard107(r.id,r.level_index);};window.__detailCurrentRow164=r;show('detailDialog')}
function gotoCalculatorWithChart(r){
 if(typeof constantVersion!=='undefined'&&isEarlyHistoricalConstant(constantVersion)){
  r=analysisRows().find(chart=>key(chart)===key(r));
  if(!r){toast('当前历史曲库未收录该谱面');return;}
 }
 for(const id of ['detailDialog','recommendDialog','tolerancePicker'])if($('#'+id)?.open)$('#'+id).close();
 tab='calculator';goalKeys=null;page=1;document.body.classList.remove('filter-open');render();
 setTimeout(()=>{
  if(typeof selectCalculatorChart91==='function')selectCalculatorChart91(r);
  const constant=Number.isFinite(r.constant)?r.constant.toFixed(1):'';
  if($('#calcConstant'))$('#calcConstant').value=constant;
  if($('#calcScore'))$('#calcScore').value=r.score??1007500;
  if($('#calcCombo'))$('#calcCombo').value=r.full_combo==='fullcombo'?'fullcombo':['alljustice','alljusticecritical'].includes(r.full_combo)?'alljustice':'';
  if($('#calcSongSearch'))$('#calcSongSearch').value=r.title+' ['+DIFF[r.level_index]+']';
  if($('#calcSongSelectedInfo'))$('#calcSongSelectedInfo').textContent='已载入：'+r.title+' · '+DIFF[r.level_index]+' '+r.level+' (定数 '+(constant||'—')+')';
  if(typeof opCalculator==='function')opCalculator();
  if(typeof calculator==='function')calculator();
  if(typeof ratingCalculator==='function')ratingCalculator();
  $('#calculatorPage')?.scrollIntoView({behavior:'smooth'});
 },60);
}
function demoAccountBase(){const scores=charts.filter((c,i)=>i%13!==0).map((c,i)=>{const h=(c.id*17+c.level_index*113)%100;let score=h<15?1010000:h<35?1009500+(h*19%500):h<60?1007500+(h*31%1500):h<72?1005000+(h*43%2500):h<84?1000000+(h*43%5000):h<90?990000+(h*71%10000):h<96?975000+(h*83%15000):950000+(h*73%25000);const combo=score===1010000?'alljusticecritical':score>=1009500&&h<35?'alljustice':score>=1000000&&h<65?'fullcombo':null;return{id:c.id,level_index:c.level_index,score,full_combo:combo,full_chain:h%8===0?'fullchain':null}});return{key:'demo',player:{name:'CHUNI PLAYER',rating:16.25},scores,time:Date.now()}}
function calculator(){const c=Number($('#calcConstant').value),s=Number($('#calcScore').value);if(!$('#calcConstant').value.trim()||!$('#calcScore').value.trim()||!Number.isFinite(c)||c<1||c>17||!Number.isInteger(s)||s<0||s>1010000){$('#calcResult').textContent='请输入有效定数和分数';return}let op=power(c,s,$('#calcCombo').value),m=chartMaxOp(c);$('#calcResult').innerHTML=opFixed(op)+' <span class="calculator-result-detail">满分 '+opFixed(m)+' · 达成 '+opFixed(op/m*100)+'%</span>'}
const LXNS_SCORE_CSV_HEADER='id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time';
const LXNS_CSV_CLEARS=['catastrophy','absolute','brave','hard','clear','failed'];
function lxnsCsvCell(v){const s=String(v??'');return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function formatLxnsCsvNumber(v){if(v==null||v==='')return '';const n=Number(v);return Number.isFinite(n)?String(n):'';}
function formatLxnsCsvTime(v){
 if(v==null||v==='')return '';
 if(typeof v==='number'&&Number.isFinite(v))v=new Date(v).toISOString();
 const s=String(v).trim();
 if(!s)return '';
 if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s))return s;
 if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s))return s+':00';
 const t=Date.parse(s);
 if(!Number.isFinite(t))return '';
 const d=new Date(t),p=n=>String(n).padStart(2,'0');
 return d.getUTCFullYear()+'-'+p(d.getUTCMonth()+1)+'-'+p(d.getUTCDate())+' '+p(d.getUTCHours())+':'+p(d.getUTCMinutes())+':'+p(d.getUTCSeconds());
}
function lxnsCsvClear(r){
 const c=String(r?.clear||'').trim().toLowerCase();
 if(LXNS_CSV_CLEARS.includes(c))return c;
 return Number(r?.score)>=800000?'clear':'failed';
}
// The last column is only there for scores typed in by hand, so an ordinary file is the one LXNS writes.
function serializeLxnsScoreCSV(rows){
 const typed=(rows||[]).some(r=>r?.manual);
 const body=(rows||[]).filter(r=>r&&Number.isInteger(Number(r.score))).map(r=>{
  const score=Number(r.score);
  return [r.id,r.song_name??r.title??'',r.level??'',r.level_index,score,formatLxnsCsvNumber(r.rating),formatLxnsCsvNumber(r.over_power??r.op),lxnsCsvClear({...r,score}),r.full_combo||'',r.full_chain||'',r.rank||rankOf({score}),formatLxnsCsvTime(r.upload_time),formatLxnsCsvTime(r.play_time),...(typed?[r.manual?1:'']:[])].map(lxnsCsvCell).join(',');
 });
 return [LXNS_SCORE_CSV_HEADER+(typed?',manual':''),...body].join('\n')+'\n';
}
function recordsLxnsScoreCSVRows(scoreList=list,payload=current){
 const srcByKey=new Map((Array.isArray(payload?.scores)?payload.scores:[]).map(s=>[s.id+':'+s.level_index,s]));
 const fallbackUpload=payload?.player?.upload_time||payload?.meta?.playerUploadedAt||'';
 return (scoreList||[]).filter(r=>r.played&&Number.isInteger(r.score)).map(r=>{
  const src=srcByKey.get(r.id+':'+r.level_index)||{},scoreChanged=Number.isInteger(src.score)&&src.score!==r.score;
  const storedRating=src.rating==null||src.rating===''?NaN:Number(src.rating),storedOp=src.over_power==null||src.over_power===''?NaN:Number(src.over_power);
  return {id:r.id,song_name:r.title||src.song_name||'',level:r.level||src.level||'',level_index:r.level_index,score:r.score,rating:!scoreChanged&&Number.isFinite(storedRating)?storedRating:r.rating,over_power:!scoreChanged&&Number.isFinite(storedOp)?storedOp:r.op,clear:r.clear||src.clear,full_combo:r.full_combo,full_chain:r.full_chain,rank:rankOf(r),upload_time:src.upload_time||r.upload_time||fallbackUpload,play_time:r.play_time||src.play_time||'',...(r.manual||r.corrected||src.entered?{manual:true}:{})};
 });
}
function exportCSV(){
 const rows=recordsLxnsScoreCSVRows();
 if(!rows.length){toast('没有可导出的成绩');return;}
 const csv=serializeLxnsScoreCSV(rows),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='CHUNI_RECORD_'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('已导出当前筛选的 '+rows.length+' 条记录');
}

const AVATARS=[{"id": "avatar-blue-whale-reference", "name": "大肥鹅", "detail": "DeepChuni 吉祥物"}, {"id": "character-2410", "name": "混沌 · 调律主", "detail": "オメガ・クィントゥス · SEGA 官方立绘"}, {"id": "character-7750", "name": "Rebellion · 不动绝音", "detail": "不動 絶音 · SEGA 官方立绘"}, {"id": "character-7751", "name": "不动绝音 · 觉醒", "detail": "不動 絶音／漢の咆哮 · 游戏角色原图"}, {"id": "character-11780", "name": "雪男 · エイハヴ", "detail": "エイハヴ · SEGA 官方立绘"}, {"id": "character-11781", "name": "エイハヴ／命の理を破りし者", "detail": "エイハヴ／命の理を破りし者 · 游戏角色原图"}, {"id": "character-11460", "name": "蕾娜 · レナ", "detail": "レナ・イシュメイル · SEGA 官方立绘"}, {"id": "character-11461", "name": "正統なる大地の後継者 レナ", "detail": "正統なる大地の後継者 レナ · 游戏角色原图"}, {"id": "character-11790", "name": "不来方 とあ", "detail": "不来方 とあ · SEGA 官方立绘"}, {"id": "character-14420", "name": "觉醒者巴西安", "detail": "覚醒者バシアン · SEGA 官方立绘"}, {"id": "character-14380", "name": "ロト・トゥエルヴ", "detail": "ロト・トゥエルヴ · SEGA 官方立绘"}, {"id": "character-3280", "name": "スカイフェザー", "detail": "スカイフェザー · SEGA 官方立绘"}, {"id": "character-480", "name": "明坂 芹菜", "detail": "明坂 芹菜 · SEGA 官方立绘"}, {"id": "character-490", "name": "御形 アリシアナ", "detail": "御形 アリシアナ · SEGA 官方立绘"}, {"id": "character-500", "name": "天王洲 なずな", "detail": "天王洲 なずな · SEGA 官方立绘"}, {"id": "character-520", "name": "小仏 凪", "detail": "小仏 凪 · SEGA 官方立绘"}, {"id": "character-510", "name": "箱部 なる", "detail": "箱部 なる · SEGA 官方立绘"}, {"id": "irodori-sd-03", "name": "明坂 芹菜", "detail": "SD 插画"}, {"id": "irodori-sd-04", "name": "御形 アリシアナ", "detail": "SD 插画"}, {"id": "irodori-sd-05", "name": "天王洲 なずな", "detail": "SD 插画"}, {"id": "irodori-sd-06", "name": "小仏 凪", "detail": "SD 插画"}, {"id": "irodori-sd-07", "name": "箱部 なる", "detail": "SD 插画"}, {"id": "irodori-sd-08", "name": "月鈴 白奈", "detail": "SD 插画"}, {"id": "irodori-sd-09", "name": "月鈴 那知", "detail": "SD 插画"}, {"id": "mascot-0", "name": "中二企鹅", "detail": "经典造型"}, {"id": "mascot-4600", "name": "小二企鹅", "detail": "ショウニペンギン"}, {"id": "penguin-regeneration", "name": "Re:Generation", "detail": "Re:Generation · SEGA 官方立绘"}, {"id": "avatar-verse-x-god", "name": "Verse X · 企鹅神", "detail": "Verse X 曲绘 · 原版企鹅神"}, {"id": "mascot-2370", "name": "Sound Parade", "detail": "サウンドパレード！！"}, {"id": "mascot-4590", "name": "Messiah", "detail": "メシア"}, {"id": "mascot-7760", "name": "Lovely Heart", "detail": "ラブリーハート"}, {"id": "mascot-10300", "name": "Conductor", "detail": "コンダクター"}, {"id": "mascot-11660", "name": "Boku no Relation", "detail": "ボクノリレイション"}, {"id": "mascot-11690", "name": "8bit 双企鹅", "detail": "像素风组合"}, {"id": "mascot-18590", "name": "ゆっくり企鹅", "detail": "ゆっくりペンギン"}, {"id": "uni-character", "name": "UNI", "detail": "官方立绘"}, {"id": "navi", "name": "Navi", "detail": "官方导航机器人"}];
function themeURL(id){return '/theme/'+encodeURIComponent(id)+'?v=258'}
function themeMidURL(id){return '/theme/'+encodeURIComponent(id)+'?v=244&mid=1'}
function themeHeadURL(id){return '/theme/'+encodeURIComponent(id)+'?v=244&head=1'}
function headAvatarSrc138(url){
 if(!url||typeof url!=='string')return url||'';
 if(url.startsWith('data:')||url.startsWith('/api/leaderboard/avatar/')||url.startsWith('/game-art/character/'))return url;
 if(url.startsWith('/theme/')&&!url.includes('head=1'))return url+(url.includes('?')?'&head=1':'?head=1');
 return url;
}
const BUNDLED_HEAD_SPECS138={
 'uni-character':{cx:0.578,cy:0.165,sideFracW:0.34},
 'penguin-regeneration':{cx:0.50,cy:0.305,sideFracW:0.44},
 'navi':{cx:0.50,cy:0.448,sideFracW:0.80},
 'irodori-sd-03':{cx:0.49,cy:0.40,sideFracW:0.72},
 'irodori-sd-04':{cx:0.51,cy:0.41,sideFracW:0.72},
 'irodori-sd-05':{cx:0.50,cy:0.41,sideFracW:0.72},
 'irodori-sd-06':{cx:0.50,cy:0.41,sideFracW:0.72},
 'irodori-sd-07':{cx:0.50,cy:0.41,sideFracW:0.72},
 'irodori-sd-08':{cx:0.50,cy:0.41,sideFracW:0.72},
 'irodori-sd-09':{cx:0.50,cy:0.41,sideFracW:0.72}
};
function buildAvatarCropResult138(nw,nh,cxNorm,cyNorm,sidePx,targetY=0.48){
 const side=Math.max(24,Math.min(Math.max(nw,nh),sidePx));
 const fit=Math.min(1/nw,1/nh),dw=nw*fit,dh=nh*fit,dx=(1-dw)/2,dy=(1-dh)/2;
 const hx=dx+cxNorm*dw,fy=dy+cyNorm*dh;
 const scale=Math.max(1.18,Math.min(3.4,1/Math.max(0.08,side*fit)));
 const tx=(0.50-hx)*100;
 const ty=(0.50-fy+(targetY-0.50)/scale)*100;
 const cw=Math.min(nw,side),ch=Math.min(nh,side);
 const sx=Math.max(0,Math.min(nw-cw,cxNorm*nw-cw*0.50));
 const sy=Math.max(0,Math.min(nh-ch,cyNorm*nh-ch*targetY));
 return {fullBody:true,scale,tx,ty,crop:{sx,sy,sw:cw,sh:ch}};
}
const avatarHeadAnalysisCache138=new Map();
try{const savedCrops139=JSON.parse(sessionStorage.getItem('chuni-head-crop139')||'{}');for(const [k,v] of Object.entries(savedCrops139))avatarHeadAnalysisCache138.set(k,v);}catch{}
function persistAvatarHeadCrop139(key,res){
 avatarHeadAnalysisCache138.set(key,res);
 try{if(avatarHeadAnalysisCache138.size<=240)sessionStorage.setItem('chuni-head-crop139',JSON.stringify(Object.fromEntries(avatarHeadAnalysisCache138)));}catch{}
 return res;
}
function analyzeAvatarHead138(img){
 if(!img||!img.complete||!(img.naturalWidth>0&&img.naturalHeight>0))return null;
 const key=img.currentSrc||img.getAttribute('src')||'';
 if(!key||key.startsWith('data:image/')||key.startsWith('/api/leaderboard/avatar/'))return {fullBody:false};
 if(avatarHeadAnalysisCache138.has(key))return avatarHeadAnalysisCache138.get(key);
 let pathPart=key;
 try{pathPart=new URL(key,location.origin).pathname;}catch{}
 const nw=img.naturalWidth,nh=img.naturalHeight;
 if(pathPart.startsWith('/game-art/character/')||/\/theme\/(?:avatar-blue-whale-reference|avatar-verse-x-god|mascot-18590)$/.test(pathPart)||(nw===nh&&nw<=200)){
  const res={fullBody:false};avatarHeadAnalysisCache138.set(key,res);return res;
 }
 const themeIdMatch=pathPart.match(/^\/theme\/([^/?#]+)$/);
 const bundledId=themeIdMatch?decodeURIComponent(themeIdMatch[1]):'';
 const curated=BUNDLED_HEAD_SPECS138[bundledId];
 if(curated){
  const res=buildAvatarCropResult138(nw,nh,curated.cx,curated.cy,nw*curated.sideFracW,0.48);
  avatarHeadAnalysisCache138.set(key,res);return res;
 }
 const S=64;
 try{
  const cv=document.createElement('canvas');cv.width=S;cv.height=S;
  const cx=cv.getContext('2d',{willReadFrequently:true});
  const fit=Math.min(S/nw,S/nh),dw=nw*fit,dh=nh*fit,dx=(S-dw)/2,dy=(S-dh)/2;
  cx.clearRect(0,0,S,S);cx.drawImage(img,dx,dy,dw,dh);
  const d=cx.getImageData(0,0,S,S).data;
  const pxAt=(x,y)=>{const o=(y*S+x)*4;return [d[o],d[o+1],d[o+2],d[o+3]];};
  const corners=[pxAt(1,1),pxAt(S-2,1),pxAt(1,S-2),pxAt(S-2,S-2)];
  const transparentCorners=corners.filter(c=>c[3]<28).length;
  const whiteCorners=corners.filter(c=>c[3]>=220&&c[0]>=242&&c[1]>=242&&c[2]>=242).length;
  const darkCorners=corners.filter(c=>c[3]>=220&&c[0]<=18&&c[1]<=18&&c[2]<=18).length;
  if(transparentCorners<2&&whiteCorners<2&&darkCorners<2){
   if(nh>nw*1.16){
    const res=buildAvatarCropResult138(nw,nh,0.50,0.22,nw*0.56,0.48);
    avatarHeadAnalysisCache138.set(key,res);return res;
   }
   const res={fullBody:false};avatarHeadAnalysisCache138.set(key,res);return res;
  }
  const isFg=(r,g,b,a)=>transparentCorners>=2?(a>=28):whiteCorners>=2?(a>=28&&!(r>=244&&g>=244&&b>=244)):(a>=28&&!(r<=18&&g<=18&&b<=18));
  let minX=S,maxX=-1,minY=S,maxY=-1;
  for(let y=0;y<S;y++){
   for(let x=0;x<S;x++){
    const o=(y*S+x)*4;
    if(isFg(d[o],d[o+1],d[o+2],d[o+3])){
     if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    }
   }
  }
  if(maxX<minX||maxY<minY){const res={fullBody:false};avatarHeadAnalysisCache138.set(key,res);return res;}
  const charW=maxX-minX+1,charH=maxY-minY+1,aspect=charH/Math.max(1,charW);
  const isHeadshot=charW>=42&&charH>=44&&aspect<=1.20&&nh<=nw*1.15;
  if(isHeadshot){const res={fullBody:false};avatarHeadAnalysisCache138.set(key,res);return res;}
  const bandTop=Math.min(maxY,Math.round(minY+charH*0.03));
  const bandBot=Math.min(maxY,Math.round(minY+charH*0.26));
  const colMass=new Float64Array(S);
  for(let y=bandTop;y<=bandBot;y++){
   for(let x=minX;x<=maxX;x++){
    const o=(y*S+x)*4;
    if(isFg(d[o],d[o+1],d[o+2],d[o+3]))colMass[x]+=1;
   }
  }
  const winW=Math.max(12,Math.min(charW,Math.round(S*0.36)));
  let bestSum=-1,bestCenter=(minX+maxX)/2;
  for(let start=minX;start<=Math.max(minX,maxX-winW+1);start++){
   let s=0,ws=0;
   for(let x=start;x<Math.min(S,start+winW);x++){s+=colMass[x];ws+=colMass[x]*(x+0.5);}
   if(s>bestSum){bestSum=s;bestCenter=s>0?ws/s:start+winW*0.5;}
  }
  const headX=Math.max(minX+charW*0.18,Math.min(maxX-charW*0.18,bestCenter));
  const faceY=minY+charH*0.185;
  const win=Math.max(18,Math.min(48,charH*0.38));
  const cxNorm=Math.max(0.1,Math.min(0.9,(headX-dx)/Math.max(1,dw)));
  const cyNorm=Math.max(0.06,Math.min(0.85,(faceY-dy)/Math.max(1,dh)));
  const res=buildAvatarCropResult138(nw,nh,cxNorm,cyNorm,win/fit,0.48);
  return persistAvatarHeadCrop139(key,res);
 }catch{return {fullBody:false};}
}
function frameAvatarHead138(img){
 if(!img||!(img instanceof HTMLImageElement))return;
 const apply=()=>{
  const info=analyzeAvatarHead138(img);
  if(!info)return;
  if(info.fullBody){
   img.classList.add('is-head-framed138');
   img.style.setProperty('object-fit','contain','important');
   img.style.setProperty('object-position','50% 50%','important');
   img.style.setProperty('transform-origin','50% 50%','important');
   img.style.setProperty('transform',`scale(${info.scale.toFixed(3)}) translate(${info.tx.toFixed(2)}%, ${info.ty.toFixed(2)}%)`,'important');
  }else{
   img.classList.remove('is-head-framed138');
   img.style.removeProperty('object-fit');
   img.style.removeProperty('object-position');
   img.style.removeProperty('transform-origin');
   img.style.removeProperty('transform');
  }
 };
 if(img.complete&&img.naturalWidth>0)apply();
}
function avatarHeadCropRect138(img){
 const info=analyzeAvatarHead138(img);
 return info?.fullBody&&info.crop?info.crop:null;
}
document.addEventListener?.('load',e=>{
 const el=e.target;
 if(el instanceof HTMLImageElement&&el.classList.contains('avatar-head138'))frameAvatarHead138(el);
},true);
function selectPartner(id){
 if(id==='uni-chibi')id='uni-character';
 if(id==='custom-penguin-244'&&typeof window.getPenguinPreviewDataUrl244==='function'){
  const pUrl=window.getPenguinPreviewDataUrl244();
  $('#partnerArt').src=pUrl||themeURL('mascot-0');
  $('#partnerArt').alt='我的企鹅';
  $('#partnerName').textContent='我的企鹅';
  try{localStorage.setItem('chuni-partner','custom-penguin-244')}catch{}
  $$('[data-partner]').forEach(b=>b.classList.toggle('active',false));
  return;
 }
 const partner=AVATARS.find(p=>p.id===id)||AVATARS.find(p=>p.id==='avatar-blue-whale-reference');$('#partnerArt').src=themeURL(partner.id);$('#partnerArt').alt=partner.name;$('#partnerName').textContent=partner.name;try{localStorage.setItem('chuni-partner',partner.id)}catch{}$$('[data-partner]').forEach(b=>b.classList.toggle('active',b.dataset.partner===partner.id));
}
function setupPartners(){const currentId=localStorage.getItem('chuni-partner')||'avatar-blue-whale-reference';const picker=$('#partnerPicker');if(picker){picker.innerHTML=AVATARS.slice(0,8).map(p=>`<button data-partner="${p.id}" title="${esc(p.name)}" aria-label="选择 ${esc(p.name)}"><img src="${themeURL(p.id)}" loading="lazy" decoding="async" width="37" height="37" alt=""></button>`).join('');$$('#partnerPicker [data-partner]').forEach(b=>b.onclick=async()=>{if(!current){toast('玩家数据正在读取');return}const p={...preferences(),avatar:b.dataset.partner,avatarData:null};b.disabled=true;try{await persistPreferences(p);if(b.closest('dialog'))$('#mascotGallery').close();toast('头像已更新')}catch(e){toast('保存失败：'+e.message)}finally{b.disabled=false}});}selectPartner(currentId);$('#mascotGalleryBtn').onclick=()=>openAvatarLibrary();const mt=$('#mascotTopBtn');if(mt)mt.onclick=()=>openAvatarLibrary();if($('#sidebarB50Btn'))$('#sidebarB50Btn').onclick=()=>{tab='records';recordsView='b50';page=1;render();};}
const AUTH_TIPS={personal:'绑定落雪：登录落雪查分器（maimai.lxns.net）→ 进入「个人资料 / 开发者设置」复制个人 API 密钥并粘贴至下方，即可同步全部中二成绩与角色信息。',rinnet:'',shironet:'',munet:'',fish:'绑定水鱼：登录水鱼查分器（diving-fish.com）→ 在「编辑个人资料」页生成 Import-Token 并粘贴至下方，即可拉取 Best 成绩；也推荐直接使用上方的「一键绑定水鱼成绩」。'};
const TOKEN_LABELS={personal:'落雪个人 API 密钥',rinnet:'RinNET 20 位 Aime 卡号',shironet:'ShiroNet 20 位 Aime 卡号',munet:'MuNET 20 位 Aime 卡号',fish:'水鱼 Import-Token'};
const TOKEN_PLACEHOLDERS={personal:'粘贴落雪个人 API 密钥',rinnet:'输入 20 位 RinNET 卡号（可含短横线）',shironet:'输入 20 位 ShiroNet 卡号（可含短横线）',munet:'输入 20 位 MuNET 卡号（可含短横线）',fish:'粘贴水鱼 Import-Token'};
const BIND_BTN_LABELS={personal:'绑定并同步',rinnet:'绑定并同步',shironet:'绑定并同步',munet:'绑定并同步',fish:'绑定并同步'};
let activePrivateServer='rinnet';
// The way the player last opened stays open; a mode chosen elsewhere opens the form it belongs to.
function openBindMethod(id){const el=$('#bindDialog [data-bind-method="'+id+'"]');if(el)el.open=true;}
function updateAuthModeUI(nextMode){if(typeof nextMode==='string')openBindMethod('key');const modeEl=$('#authMode');if(nextMode==='private')nextMode=activePrivateServer;if(typeof nextMode==='string'&&['personal','rinnet','shironet','munet','fish'].includes(nextMode)&&modeEl)modeEl.value=nextMode;const mode=['personal','rinnet','shironet','munet','fish'].includes(modeEl?.value)?modeEl.value:'personal';if(modeEl)modeEl.value=mode;const isPriv=mode==='rinnet'||mode==='shironet'||mode==='munet';if(isPriv)activePrivateServer=mode;const topKey=isPriv?'private':mode;$$('#bindModeBtns [data-bind-mode]').forEach(btn=>{const active=btn.dataset.bindMode===topKey;btn.classList.toggle('is-active',active);btn.setAttribute('aria-checked',active?'true':'false');});const privRow=$('#privateServerRow');if(privRow){privRow.hidden=!isPriv;$$('#privateServerRow [data-private-server]').forEach(pill=>{const active=isPriv&&pill.dataset.privateServer===mode;pill.classList.toggle('is-active',active);pill.setAttribute('aria-checked',active?'true':'false');});}const tip=$('#bindAuthTip');if(tip){const tipText = Object.hasOwn(AUTH_TIPS, mode) ? AUTH_TIPS[mode] : AUTH_TIPS.personal;tip.textContent = tipText;tip.hidden = !tipText;}const lbl=$('#tokenInputLabel');if(lbl)lbl.textContent=TOKEN_LABELS[mode]||'访问密钥';const input=$('#tokenInput');if(input){input.placeholder=TOKEN_PLACEHOLDERS[mode]||'粘贴所选数据源的密钥';input.type=isPriv?'text':'password';input.inputMode=isPriv?'numeric':'text';}const btn=$('#connectBtn');if(btn&&!btn.disabled)btn.textContent=BIND_BTN_LABELS[mode]||'绑定并同步';if(typeof nextMode==='string'&&$('#bindError'))$('#bindError').textContent='';}
$('#bindBtn').onclick=()=>{updateAuthModeUI();show('bindDialog')};$('#bindForm').onsubmit=bind;$$('#bindModeBtns [data-bind-mode]').forEach(btn=>btn.onclick=()=>{updateAuthModeUI(btn.dataset.bindMode);$('#tokenInput')?.focus();});$$('#privateServerRow [data-private-server]').forEach(pill=>pill.onclick=()=>{updateAuthModeUI(pill.dataset.privateServer);$('#tokenInput')?.focus();});$('#accountsBtn').onclick=()=>{accountsList();show('accountsDialog')};$('#addAccountBtn').onclick=()=>{updateAuthModeUI();show('bindDialog')};$('#demoBtn').onclick=()=>{activate(demoAccount());$('#accountsDialog').close()};$$('.close').forEach(e=>e.onclick=()=>e.closest('dialog').close());$('#helpBtn').onclick=()=>show('helpDialog');$('#resetBtn').onclick=()=>reset();$('#categoryBy').onchange=()=>renderCategories(structural());$$('[name="playStatus"]').forEach(el=>el.onchange=()=>{page=1;render()});$$('[data-tab]').forEach(e=>e.onclick=()=>{tab=e.dataset.tab;page=1;render()});for(const id of ['rankFilter','comboFilter','minScore','maxScore','minOp','maxOp','sortSelect'])$('#'+id).onchange=()=>{page=1;render()};if($('#fullChainOnly127'))$('#fullChainOnly127').onchange=()=>{page=1;render()};if($('#opInversionOnly146'))$('#opInversionOnly146').onchange=()=>{toggleOpInversionQuick146($('#opInversionOnly146').checked,false)};if($('#quickOpInversionBtn146'))$('#quickOpInversionBtn146').onclick=()=>{toggleOpInversionQuick146(undefined,false)};document.addEventListener('keydown',e=>{if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;if(String(e.key||'').toLowerCase()!=='i')return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;if(document.querySelector('dialog[open]'))return;e.preventDefault();toggleOpInversionQuick146(undefined,true);});let searchTimer;$('#searchInput').oninput=()=>{clearTimeout(searchTimer);const input=$('#searchInput'),query=input.value,timer=searchTimer=setTimeout(async()=>{if(query.trim())await searchReady104();if(timer!==searchTimer||input.value!==query)return;page=1;render();if(query.trim()&&globalThis.searchDataPending198&&list.length)$('#listTitle small')?.append(' · 拼音搜索加载中')},180)};$('#exportBtn').onclick=exportCSV;for(const id of ['calcConstant','calcScore','calcCombo'])$('#'+id).oninput=calculator;let low=read('chuni-motion',false)||matchMedia('(prefers-reduced-motion: reduce)').matches;function motion(){document.body.classList.toggle('lowmotion',low);$('#motionBtn').textContent=low?'动效关':'动效开';$('#motionBtn').title=low?'开启动效':'关闭动效';localStorage.setItem('chuni-motion',JSON.stringify(low))}motion();$('#motionBtn').onclick=()=>{low=!low;motion()};$('#importBtn').onclick=()=>$('#importFile').click();$('#importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;const button=$('#importBtn'),status=$('#fileImportStatus');button.disabled=true;button.textContent='正在识别并导入…';status.hidden=true;try{await importScoreFile(file)}catch(err){status.textContent=err.message;status.hidden=false}finally{e.target.value='';button.disabled=false;button.textContent='导入 CSV / JSON'}};setupPartners();

initCollapsiblePanels();

document.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement&&e.target.classList.contains("jacket")&&!e.target.src.endsWith("/theme/jacket-placeholder"))e.target.src="/theme/jacket-placeholder"},true);
