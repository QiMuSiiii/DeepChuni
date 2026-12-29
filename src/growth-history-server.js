// How the best scores of each server grew, out of the imported files and the plays kept from removed sources.
// 成长记录 uses it for the time before the first sync. Nothing here changes a score.
//
// base: held from the start. The first upload of a file is stock, and so is a chart whose earlier plays are missing.
// events: every later play or upload that beat the score or the lamp so far, oldest first.
function historyProgress(docs){
 const base=new Map(),charts=new Map(),raise=(map,key,sc,fc)=>{
  const held=map.get(key);
  if(!held){map.set(key,[sc,fc]);return true;}
  if(sc<=held[0]&&fc<=held[1])return false;
  map.set(key,[Math.max(sc,held[0]),Math.max(fc,held[1])]);return true;
 };
 for(const doc of docs){
  const {plays,marks}=doc,stock=marks.t.length?marks.t[0]+600000:null,played=new Map(),best=new Map();
  for(let i=0;i<plays.t.length;i++){const key=plays.id[i]+':'+plays.lv[i];played.set(key,(played.get(key)||0)+1);}
  for(const c of [plays,marks])for(let i=0;i<c.t.length;i++){
   if(c.lv[i]>=5)continue;
   const key=c.id[i]+':'+c.lv[i];
   if(c===marks&&c.t[i]<=stock){raise(base,key,c.sc[i],c.fc[i]);continue;}
   const chart=charts.get(key)||{whole:false,rows:[]};charts.set(key,chart);
   chart.whole||=stock!==null||doc.counts[key]===played.get(key);
   if(raise(best,(c===marks?'m':'p')+key,c.sc[i],c.fc[i]))chart.rows.push([c.t[i],c.sc[i],c.fc[i]]);
  }
 }
 for(const [key,chart] of charts){
  chart.rows.sort((a,b)=>a[0]-b[0]);
  if(!chart.whole&&!base.has(key)){const [,sc,fc]=chart.rows[0];base.set(key,[sc,fc]);}
 }
 const held=new Map(base),events=[];
 for(const [key,chart] of charts){
  const [id,lv]=key.split(':').map(Number);
  for(const [t,sc,fc] of chart.rows)if(raise(held,key,sc,fc))events.push([t,id,lv,...held.get(key)]);
 }
 events.sort((a,b)=>a[0]-b[0]);
 return {start:Math.min(...docs.flatMap(d=>[d.plays.t[0],d.marks.t[0]]).filter(Number.isFinite)),base:[...base].map(([key,value])=>[...key.split(':').map(Number),...value]),events};
}
async function playHistoryProgress(env,userId){
 await ensurePlayHistorySchema(env);
 const rows=(await env.DB.prepare(`SELECT id,user_id,server,source_id,created_at FROM play_imports WHERE user_id=? ORDER BY created_at,id`).bind(userId).all()).results,groups={};
 for(const row of rows){
  try{(groups[row.server||row.source_id]??=[]).push(await readPlayImportDoc(env,row));}
  catch(error){console.warn('play import unreadable',row.id,error.message);}
 }
 return Object.fromEntries(Object.entries(groups).map(([key,docs])=>[key,historyProgress(docs)]));
}
