// DeepChuni v231 · Player Annual Activity & Growth Ledger (Year-End Report Collector)
// Zero D1 migration: stores bounded (<10 KB/user/year) JSON in `qq_bot_contexts149`
// under key `annual231:<bjYear>:<userId>` with 5-year retention.

const ANNUAL231_PREFIX='annual231:';
const ANNUAL231_RETENTION_MS=5*365*86400*1000;
const ANNUAL231_THROTTLE_MAP=new Map();

// Hundredths, truncated toward zero like every Rating/OP display on the site.
function annualUnits231(v){const n=Number(v);return Number.isFinite(n)?Math.trunc(n*100+Math.sign(n)*1e-7):0;}
function annual231BjParts(tsMs=Date.now()){
 const d=new Date(tsMs+8*3600*1000);
 const year=d.getUTCFullYear();
 const month=String(d.getUTCMonth()+1).padStart(2,'0');
 const day=String(d.getUTCDate()).padStart(2,'0');
 const hour=d.getUTCHours();
 const min=d.getUTCMinutes();
 return {year,month,mmdd:`${month}-${day}`,hour,min,sec:Math.floor(tsMs/1000)};
}

function annual231EmptyDoc(year,nowSec){
 return {
  v:1,
  year,
  u:nowSec,
  firstAt:nowSec,
  lastAt:nowSec,
  act:{
   pv:0,
   clk:0,
   hr:new Array(24).fill(0),
   day:{},
   tabs:{},
   feats:{},
   moments:[]
  },
  songs:{},
  theme:{},
  qq:{total:0,cmds:{}},
  mile:{
   rtStart:null,
   rtMax:null,
   rtCur:null,
   opMax:null,
   rtM:{},
   bigPush:[],
   todosDone:0,
   syncs:{lxns:0,fish:0,direct:0,file:0,manual:0},
   syncLog:[],
   syncStats:{totalSnapshots:0,totalUpdatedCharts:0,totalOpGain100:0,maxSingleOpGain100:0,maxSingleUpdated:0},
   lateNight:null,
   earlyBird:null
  },
  games:{
   dailyPlays:0,
   dailyWins:0,
   dailyDays:{},
   endlessPlays:0,
   endlessWins:0,
   endlessBestStreak:0,
   byMode:{}
  }
 };
}

function annual231NormalizeDoc(raw,year,nowSec){
 const base=annual231EmptyDoc(year,nowSec);
 if(!raw||typeof raw!=='object')return base;
 const d={
  ...base,
  ...raw,
  year,
  act:{
   ...base.act,
   ...(raw.act&&typeof raw.act==='object'?raw.act:{})
  },
  songs:{...(raw.songs&&typeof raw.songs==='object'?raw.songs:{})},
  theme:{...(raw.theme&&typeof raw.theme==='object'?raw.theme:{})},
  qq:{
   total:Number(raw.qq?.total)||0,
   cmds:{...(raw.qq?.cmds&&typeof raw.qq.cmds==='object'?raw.qq.cmds:{})}
  },
  mile:{
   ...base.mile,
   ...(raw.mile&&typeof raw.mile==='object'?raw.mile:{}),
   rtM:{...(raw.mile?.rtM&&typeof raw.mile.rtM==='object'?raw.mile.rtM:{})},
   syncs:{...base.mile.syncs,...(raw.mile?.syncs&&typeof raw.mile.syncs==='object'?raw.mile.syncs:{})},
   syncLog:Array.isArray(raw.mile?.syncLog)?raw.mile.syncLog.slice(-30):[],
   syncStats:{...base.mile.syncStats,...(raw.mile?.syncStats&&typeof raw.mile.syncStats==='object'?raw.mile.syncStats:{})},
   bigPush:Array.isArray(raw.mile?.bigPush)?raw.mile.bigPush.slice(0,5):[]
  },
  games:{
   ...base.games,
   ...(raw.games&&typeof raw.games==='object'?raw.games:{}),
   dailyDays:{...(raw.games?.dailyDays&&typeof raw.games.dailyDays==='object'?raw.games.dailyDays:{})},
   byMode:{...(raw.games?.byMode&&typeof raw.games.byMode==='object'?raw.games.byMode:{})}
  }
 };
 if(!Array.isArray(d.act.hr)||d.act.hr.length!==24)d.act.hr=new Array(24).fill(0);
 if(!d.act.day||typeof d.act.day!=='object')d.act.day={};
 if(!d.act.tabs||typeof d.act.tabs!=='object')d.act.tabs={};
 if(!d.act.feats||typeof d.act.feats!=='object')d.act.feats={};
 if(!Array.isArray(d.act.moments))d.act.moments=[];
 return d;
}

function annual231PruneDoc(doc){
 // Keep top 40 songs if > 60
 const songEntries=Object.entries(doc.songs||{});
 if(songEntries.length>60){
  songEntries.sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0));
  doc.songs=Object.fromEntries(songEntries.slice(0,40));
 }
 // Keep top 24 feature counters if > 32
 const featEntries=Object.entries(doc.act.feats||{});
 if(featEntries.length>32){
  featEntries.sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0));
  doc.act.feats=Object.fromEntries(featEntries.slice(0,24));
 }
 // Keep top 24 QQ commands if > 32
 const qqEntries=Object.entries(doc.qq.cmds||{});
 if(qqEntries.length>32){
  qqEntries.sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0));
  doc.qq.cmds=Object.fromEntries(qqEntries.slice(0,24));
 }
 // Ring buffer max 48 timestamped moments
 if(doc.act.moments.length>48){
  doc.act.moments=doc.act.moments.slice(-48);
 }
 // Cap bigPush to top 5 breakthroughs
 if(doc.mile.bigPush.length>5){
  doc.mile.bigPush.sort((a,b)=>(Number(b[4])||0)-(Number(a[4])||0)||((Number(b[3])||0)-(Number(b[2])||0))-((Number(a[3])||0)-(Number(a[2])||0)));
  doc.mile.bigPush=doc.mile.bigPush.slice(0,5);
 }
 if(Array.isArray(doc.mile.syncLog)&&doc.mile.syncLog.length>30){
  doc.mile.syncLog=doc.mile.syncLog.slice(-30);
 }
 return doc;
}

async function annual231Read(env,userId,year){
 if(!env?.DB||!userId)return null;
 const key=`${ANNUAL231_PREFIX}${year}:${userId}`;
 const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first().catch(()=>null);
 if(!row?.spec)return null;
 try{return JSON.parse(row.spec);}catch{return null;}
}

// A sync, its snapshot, the page's beacon and the QQ bot can all write the same record at once. Each write only
// replaces the text it was made from; when another one came first, the change is made again on top of that one.
async function annual231Update(env,userId,bj,change){
 if(!env?.DB||!userId)return false;
 const key=`${ANNUAL231_PREFIX}${bj.year}:${userId}`;
 try{
  for(let attempt=0;attempt<8;attempt++){
   if(attempt)await new Promise(resolve=>setTimeout(resolve,Math.random()*30*attempt));
   const held=(await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first())?.spec??null;
   let raw=null;try{raw=JSON.parse(held);}catch{}
   const doc=annual231NormalizeDoc(raw,bj.year,bj.sec);
   doc.u=doc.lastAt=bj.sec;
   change(doc);
   annual231PruneDoc(doc);
   if((await annual231Put(env,key,held,JSON.stringify(doc)).run()).meta.changes)return true;
  }
  console.warn('annual231.update_conflict');
 }catch(e){console.warn('annual231.update_failed',e?.message||e);}
 return false;
}
// Writes only while the stored text is still `held` (null: nothing stored yet).
function annual231Put(env,key,held,spec){
 return env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at WHERE qq_bot_contexts149.spec IS ?')
  .bind(key,spec,Date.now()+ANNUAL231_RETENTION_MS,held);
}

function annual231TrackTimeMilestones(doc,tsMs,label){
 const bj=annual231BjParts(tsMs);
 if(bj.hour>=0&&bj.hour<=4){
  const score=bj.hour*60+bj.min;
  const prev=doc.mile.lateNight;
  const prevScore=prev?(Number(prev.hr)*60+Number(prev.min)):-1;
  if(!prev||score>=prevScore){
   doc.mile.lateNight={t:bj.sec,hr:bj.hour,min:bj.min,mmdd:bj.mmdd,label:String(label||'夜间活跃').slice(0,48)};
  }
 }else if(bj.hour>=5&&bj.hour<=7){
  const score=bj.hour*60+bj.min;
  const prev=doc.mile.earlyBird;
  const prevScore=prev?(Number(prev.hr)*60+Number(prev.min)):9999;
  if(!prev||score<=prevScore){
   doc.mile.earlyBird={t:bj.sec,hr:bj.hour,min:bj.min,mmdd:bj.mmdd,label:String(label||'清晨出勤').slice(0,48)};
  }
 }
}

async function annual231MergeClientBeacon(env,userId,payload){
 if(!env?.DB||!userId||!payload||typeof payload!=='object')return false;
 const nowMs=Date.now();
 const bj=annual231BjParts(nowMs);
 const pv=Math.min(5,Math.max(0,Math.trunc(Number(payload.pv)||0)));
 const clk=Math.min(300,Math.max(0,Math.trunc(Number(payload.clk)||0)));
 const momentsIn=Array.isArray(payload.moments)?payload.moments.slice(0,12):[];
 const songsIn=payload.songs&&typeof payload.songs==='object'?Object.entries(payload.songs).slice(0,15):[];
 const tabsIn=payload.tabs&&typeof payload.tabs==='object'?Object.entries(payload.tabs).slice(0,12):[];
 const featsIn=payload.feats&&typeof payload.feats==='object'?Object.entries(payload.feats).slice(0,16):[];
 const gamesIn=Array.isArray(payload.games)?payload.games.slice(0,12):[];
 const themeKey=typeof payload.theme==='string'?payload.theme.trim().slice(0,24):'';

 if(!pv&&!clk&&!songsIn.length&&!tabsIn.length&&!featsIn.length&&!momentsIn.length&&!gamesIn.length&&!themeKey)return false;

 // Soft 45s throttle per user unless page visit, minigame completion, or notable moments exist
 const lastWrite=ANNUAL231_THROTTLE_MAP.get(userId)||0;
 if(nowMs-lastWrite<45000&&!pv&&!momentsIn.length&&!gamesIn.length&&clk<25)return false;
 ANNUAL231_THROTTLE_MAP.set(userId,nowMs);
 if(ANNUAL231_THROTTLE_MAP.size>800){
  for(const [k,v] of ANNUAL231_THROTTLE_MAP){if(nowMs-v>120000)ANNUAL231_THROTTLE_MAP.delete(k);}
 }

 return annual231Update(env,userId,bj,doc=>{
  if(!doc.firstAt||bj.sec<doc.firstAt)doc.firstAt=bj.sec;

  doc.act.pv+=pv;
  doc.act.clk+=clk;
  const bump=Math.max(pv,clk,1);
  doc.act.hr[bj.hour]=(Number(doc.act.hr[bj.hour])||0)+bump;
  doc.act.day[bj.mmdd]=(Number(doc.act.day[bj.mmdd])||0)+bump;

  for(const [k,v] of tabsIn){
   const key=String(k||'').trim().slice(0,24);
   const n=Math.min(100,Math.max(0,Math.trunc(Number(v)||0)));
   if(key&&n>0)doc.act.tabs[key]=(Number(doc.act.tabs[key])||0)+n;
  }
  for(const [k,v] of featsIn){
   const key=String(k||'').trim().slice(0,32);
   const n=Math.min(100,Math.max(0,Math.trunc(Number(v)||0)));
   if(key&&n>0)doc.act.feats[key]=(Number(doc.act.feats[key])||0)+n;
  }
  for(const [sid,v] of songsIn){
   const idNum=Number(sid);
   const n=Math.min(50,Math.max(0,Math.trunc(Number(v)||0)));
   if(Number.isInteger(idNum)&&idNum>0&&n>0){
    doc.songs[String(idNum)]=(Number(doc.songs[String(idNum)])||0)+n;
   }
  }
  if(themeKey&&/^[a-z0-9_-]{1,24}$/i.test(themeKey)){
   doc.theme[themeKey]=(Number(doc.theme[themeKey])||0)+1;
  }
  const ALLOWED_GAME_MODES238=new Set(['wordle','chartle','lens','letters','hl','mp']);
  for(const g of gamesIn){
   if(!g||typeof g!=='object')continue;
   const kind=ALLOWED_GAME_MODES238.has(String(g.kind||''))?String(g.kind):'';
   if(!kind)continue;
   const isDaily=g.mode==='daily';
   const won=Boolean(g.won);
   const streak=Math.min(999,Math.max(0,Math.trunc(Number(g.streak)||0)));
   const rec=doc.games.byMode[kind]||{p:0,w:0,best:0};
   rec.p=(Number(rec.p)||0)+1;
   if(won)rec.w=(Number(rec.w)||0)+1;
   if(streak>(Number(rec.best)||0))rec.best=streak;
   doc.games.byMode[kind]=rec;
   if(isDaily){
    doc.games.dailyPlays=(Number(doc.games.dailyPlays)||0)+1;
    if(won)doc.games.dailyWins=(Number(doc.games.dailyWins)||0)+1;
    const dk=typeof g.dateKey==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(g.dateKey)?g.dateKey.slice(5):bj.mmdd;
    const prevMask=Number(doc.games.dailyDays[dk])||0;
    const bit=kind==='wordle'?1:kind==='chartle'?2:kind==='lens'?4:0;
    doc.games.dailyDays[dk]=prevMask|(won?bit:0);
   }else{
    doc.games.endlessPlays=(Number(doc.games.endlessPlays)||0)+1;
    if(won)doc.games.endlessWins=(Number(doc.games.endlessWins)||0)+1;
    if(streak>(Number(doc.games.endlessBestStreak)||0))doc.games.endlessBestStreak=streak;
   }
  }

  let latestMomentLabel='';
  for(const m of momentsIn){
   if(!m||typeof m!=='object')continue;
   const tSec=Math.trunc(Number(m.t)||bj.sec);
   const k=String(m.k||'click').trim().slice(0,24);
   const l=String(m.l||'').trim().slice(0,48);
   if(!k)continue;
   doc.act.moments.push({t:tSec>1e12?Math.floor(tSec/1000):tSec,k,l});
   if(l)latestMomentLabel=l;
  }
  annual231TrackTimeMilestones(doc,nowMs,latestMomentLabel||(pv?'打开 DeepChuni':'站内互动'));

 });
}

async function annual231RecordSync(env,userId,{provider='lxns',summaryMeta=null,prevScores=[],nextScores=[],todosDone=0}={}){
 if(!env?.DB||!userId)return;
 const nowMs=Date.now();
 const bj=annual231BjParts(nowMs);
 await annual231Update(env,userId,bj,doc=>{
  doc.act.hr[bj.hour]=(Number(doc.act.hr[bj.hour])||0)+1;
  doc.act.day[bj.mmdd]=(Number(doc.act.day[bj.mmdd])||0)+1;

  const pKey=['lxns','fish','direct','manual'].includes(provider)?provider:'file';
  doc.mile.syncs[pKey]=(Number(doc.mile.syncs[pKey])||0)+1;
  if(Number(todosDone)>0)doc.mile.todosDone=(Number(doc.mile.todosDone)||0)+Math.trunc(Number(todosDone));

  const sm=(()=>{try{return typeof summaryMeta==='string'?JSON.parse(summaryMeta||'{}'):(summaryMeta||{});}catch{return {};}})();
  const rtVal=Number(sm?.cnRating??sm?.rating);
  if(Number.isFinite(rtVal)&&rtVal>0){
   const rt100=Math.round(rtVal*100);
   if(!doc.mile.rtStart)doc.mile.rtStart=[rt100,bj.sec];
   if(!doc.mile.rtMax||rt100>doc.mile.rtMax[0])doc.mile.rtMax=[rt100,bj.sec];
   doc.mile.rtCur=[rt100,bj.sec];
   if(!doc.mile.rtM[bj.month]||rt100>doc.mile.rtM[bj.month])doc.mile.rtM[bj.month]=rt100;
  }
  const opPct=Number(sm?.cnOpPct);
  if(Number.isFinite(opPct)&&opPct>0){
   const op100=annualUnits231(opPct);
   if(!doc.mile.opMax||op100>doc.mile.opMax[0])doc.mile.opMax=[op100,bj.sec];
  }

  // Detect biggest single-song breakthroughs vs previous scores
  if(Array.isArray(prevScores)&&prevScores.length&&Array.isArray(nextScores)&&nextScores.length){
   const prevMap=new Map();
   for(const r of prevScores){
    if(!r)continue;
    const k=`${Number(r.id)}:${Number(r.level_index)}`;
    prevMap.set(k,Number(r.score)||0);
   }
   const constMap=new Map();
   for(const s of (typeof CATALOG==='object'&&Array.isArray(CATALOG?.songs)?CATALOG.songs:[])){
    for(const c of (s.difficulties||[])){
     const cv=Number(c.level_value??c.constant);
     if(Number.isFinite(cv))constMap.set(`${Number(s.id)}:${Number(c.difficulty??c.level_index)}`,cv);
    }
   }
   const pushes=[];
   for(const r of nextScores){
    if(!r||!Number.isInteger(r.score))continue;
    const sid=Number(r.id),d=Number(r.level_index);
    const k=`${sid}:${d}`;
    const oldSc=prevMap.get(k);
    if(oldSc==null||r.score<=oldSc)continue;
    const cv=constMap.get(k);
    const rtD=Number.isFinite(cv)&&typeof rating==='function'?annualUnits231(rating(cv,r.score,24527)-rating(cv,oldSc,24527)):0;
    if(rtD>=10||r.score-oldSc>=5000){
     pushes.push([sid,d,oldSc,r.score,rtD,bj.sec]);
    }
   }
   if(pushes.length){
    pushes.sort((a,b)=>b[4]-a[4]||(b[3]-b[2])-(a[3]-a[2]));
    doc.mile.bigPush.push(...pushes.slice(0,3));
   }
  }
  annual231TrackTimeMilestones(doc,nowMs,`同步成绩 (${pKey})`);
 });
}

async function annual231RecordSnapshot238(env,userId,{provider='lxns',op=null,opPct=null,rating=null,opDelta=0,updatedCharts=0,baseline=false}={}){
 if(!env?.DB||!userId)return;
 const nowMs=Date.now();
 const bj=annual231BjParts(nowMs);
 await annual231Update(env,userId,bj,doc=>{
  const pKey=['lxns','fish','direct','manual'].includes(provider)?provider:'file';
  const op100=annualUnits231(op);
  const rt100=annualUnits231(rating);
  const opDelta100=annualUnits231(opDelta);
  const upd=Math.max(0,Math.trunc(Number(updatedCharts)||0));
  if(rt100>0){
   if(!doc.mile.rtStart)doc.mile.rtStart=[rt100,bj.sec];
   if(!doc.mile.rtMax||rt100>doc.mile.rtMax[0])doc.mile.rtMax=[rt100,bj.sec];
   doc.mile.rtCur=[rt100,bj.sec];
   if(!doc.mile.rtM[bj.month]||rt100>doc.mile.rtM[bj.month])doc.mile.rtM[bj.month]=rt100;
  }
  if(Number.isFinite(Number(opPct))&&Number(opPct)>0){
   const pct100=annualUnits231(opPct);
   if(!doc.mile.opMax||pct100>doc.mile.opMax[0])doc.mile.opMax=[pct100,bj.sec];
  }
  const st=doc.mile.syncStats||{};
  st.totalSnapshots=(Number(st.totalSnapshots)||0)+1;
  if(!baseline){
   st.totalUpdatedCharts=(Number(st.totalUpdatedCharts)||0)+upd;
   if(opDelta100>0){
    st.totalOpGain100=(Number(st.totalOpGain100)||0)+opDelta100;
    if(opDelta100>(Number(st.maxSingleOpGain100)||0))st.maxSingleOpGain100=opDelta100;
   }
   if(upd>(Number(st.maxSingleUpdated)||0))st.maxSingleUpdated=upd;
  }
  doc.mile.syncStats=st;
  doc.mile.syncLog.push([bj.sec,pKey,op100,rt100,upd,opDelta100]);
 });
}

async function annual231RecordScorePush(env,userId,{provider='manual',songId=0,diff=3,oldScore=0,newScore=0,rtDelta100=0,todosDone=0}={}){
 if(!env?.DB||!userId)return;
 const nowMs=Date.now();
 const bj=annual231BjParts(nowMs);
 await annual231Update(env,userId,bj,doc=>{
  doc.act.hr[bj.hour]=(Number(doc.act.hr[bj.hour])||0)+1;
  doc.act.day[bj.mmdd]=(Number(doc.act.day[bj.mmdd])||0)+1;
  doc.mile.syncs[provider]=(Number(doc.mile.syncs[provider])||0)+1;
  if(Number(todosDone)>0)doc.mile.todosDone=(Number(doc.mile.todosDone)||0)+Math.trunc(Number(todosDone));
  if(Number(songId)>0){
   doc.songs[String(songId)]=(Number(doc.songs[String(songId)])||0)+1;
   if(newScore>oldScore&&(rtDelta100>=5||newScore-oldScore>=3000)){
    doc.mile.bigPush.push([Number(songId),Number(diff),Number(oldScore),Number(newScore),Number(rtDelta100),bj.sec]);
   }
  }
  annual231TrackTimeMilestones(doc,nowMs,'QQ 机器人传分');
 });
}

async function annual231RecordQqCommand(env,userId,cmdName,songId=null){
 if(!env?.DB||!userId||!cmdName)return;
 const nowMs=Date.now();
 const bj=annual231BjParts(nowMs);
 await annual231Update(env,userId,bj,doc=>{
  doc.qq.total=(Number(doc.qq.total)||0)+1;
  const ck=String(cmdName).slice(0,24);
  doc.qq.cmds[ck]=(Number(doc.qq.cmds[ck])||0)+1;
  doc.act.hr[bj.hour]=(Number(doc.act.hr[bj.hour])||0)+1;
  doc.act.day[bj.mmdd]=(Number(doc.act.day[bj.mmdd])||0)+1;
  if(Number.isInteger(Number(songId))&&Number(songId)>0){
   doc.songs[String(songId)]=(Number(doc.songs[String(songId)])||0)+1;
  }
  annual231TrackTimeMilestones(doc,nowMs,`QQ 机器人 ${ck}`);
 });
}

function annual231BuildSummaryView(doc){
 const dayEntries=Object.entries(doc.act?.day||{}).filter(([,v])=>Number(v)>0).sort((a,b)=>a[0].localeCompare(b[0]));
 const activeDays=dayEntries.length;
 let busiestDay=null;
 for(const [d,c] of dayEntries){
  if(!busiestDay||Number(c)>busiestDay.actions)busiestDay={date:`${doc.year}-${d}`,actions:Number(c)};
 }
 // Compute longest consecutive day streak
 let longestStreak=0,curStreak=0,prevDayNum=null;
 for(const [mmdd] of dayEntries){
  const [m,d]=mmdd.split('-').map(Number);
  const dayNum=Math.floor(Date.UTC(doc.year,m-1,d)/86400000);
  if(prevDayNum!==null&&dayNum===prevDayNum+1)curStreak++;
  else curStreak=1;
  if(curStreak>longestStreak)longestStreak=curStreak;
  prevDayNum=dayNum;
 }
 const hr=Array.isArray(doc.act?.hr)?doc.act.hr:new Array(24).fill(0);
 let peakHour=0,peakHourCount=-1;
 for(let i=0;i<24;i++){if((Number(hr[i])||0)>peakHourCount){peakHourCount=Number(hr[i])||0;peakHour=i;}}
 const topSongs=Object.entries(doc.songs||{}).sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0)).slice(0,10).map(([id,count])=>({songId:Number(id),count:Number(count)}));
 const topThemeEntry=Object.entries(doc.theme||{}).sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0))[0]||null;
 const topQqEntry=Object.entries(doc.qq?.cmds||{}).sort((a,b)=>(Number(b[1])||0)-(Number(a[1])||0))[0]||null;
 const rtStart=doc.mile?.rtStart?doc.mile.rtStart[0]/100:null;
 const rtMax=doc.mile?.rtMax?doc.mile.rtMax[0]/100:null;
 const rtCur=doc.mile?.rtCur?doc.mile.rtCur[0]/100:null;
 return {
  year:doc.year,
  firstAt:doc.firstAt,
  lastAt:doc.lastAt,
  totalVisits:Number(doc.act?.pv)||0,
  totalClicks:Number(doc.act?.clk)||0,
  activeDays,
  longestStreak,
  busiestDay,
  peakHour:peakHourCount>0?peakHour:null,
  hourDistribution:hr,
  tabClicks:doc.act?.tabs||{},
  featureClicks:doc.act?.feats||{},
  topSongs,
  favoriteTheme:topThemeEntry?{theme:topThemeEntry[0],count:Number(topThemeEntry[1])}:null,
  qqTotalCommands:Number(doc.qq?.total)||0,
  favoriteQqCommand:topQqEntry?{cmd:topQqEntry[0],count:Number(topQqEntry[1])}:null,
  ratingJourney:{
   start:rtStart,
   peak:rtMax,
   current:rtCur,
   delta:(rtStart!=null&&rtCur!=null)?Math.round((rtCur-rtStart)*100)/100:null,
   monthlyPeak:Object.fromEntries(Object.entries(doc.mile?.rtM||{}).map(([m,v])=>[m,Number(v)/100]))
  },
  peakOpPct:doc.mile?.opMax?doc.mile.opMax[0]/100:null,
  syncCounts:doc.mile?.syncs||{},
  syncStats:{
   totalSnapshots:Number(doc.mile?.syncStats?.totalSnapshots)||0,
   totalUpdatedCharts:Number(doc.mile?.syncStats?.totalUpdatedCharts)||0,
   totalOpGain:Math.round((Number(doc.mile?.syncStats?.totalOpGain100)||0))/100,
   maxSingleOpGain:Math.round((Number(doc.mile?.syncStats?.maxSingleOpGain100)||0))/100,
   maxSingleUpdated:Number(doc.mile?.syncStats?.maxSingleUpdated)||0
  },
  syncLog:(doc.mile?.syncLog||[]).map(([ts,provider,op100,rt100,updatedCharts,opDelta100])=>({ts,provider,op:op100/100,rating:rt100/100,updatedCharts,opDelta:opDelta100/100})),
  minigames:{
   dailyPlays:Number(doc.games?.dailyPlays)||0,
   dailyWins:Number(doc.games?.dailyWins)||0,
   dailyActiveDays:Object.keys(doc.games?.dailyDays||{}).length,
   dailyTripleDays:Object.values(doc.games?.dailyDays||{}).filter(m=>(Number(m)&7)===7).length,
   endlessPlays:Number(doc.games?.endlessPlays)||0,
   endlessWins:Number(doc.games?.endlessWins)||0,
   endlessBestStreak:Number(doc.games?.endlessBestStreak)||0,
   byMode:doc.games?.byMode||{}
  },
  todosCompleted:Number(doc.mile?.todosDone)||0,
  lateNightMoment:doc.mile?.lateNight||null,
  earlyBirdMoment:doc.mile?.earlyBird||null,
  topBreakthroughs:(doc.mile?.bigPush||[]).map(([songId,diff,oldScore,newScore,rtDelta100,ts])=>({songId,diff,oldScore,newScore,rtDelta:rtDelta100/100,ts})),
  recentMoments:(doc.act?.moments||[]).slice(-20)
 };
}

// ---- One source's year, for the annual report ----
// Where the record starts, and every dated change after it, so the report can tell what a source held at any moment and
// two sources that received the same plays are never added up. The changes are already in source_snapshots, which keeps
// the newest 30 of a source. Older ones are added to `annual_source:<year>:<sourceId>` before they are removed.
// A chart is stored as [score, mark, time, score, mark, time, score, mark, …]: at the start, then after each change.
const ANNUAL_SOURCE_PREFIX='annual_source:',ANNUAL_SOURCE_LIVE=30;
const ANNUAL_MARKS=[null,'fullcombo','alljustice','alljusticecritical'];
function annual231Year(value){const now=annual231BjParts().year,year=Number(value)||now;return year>=2024&&year<=2035?year:now;}
const annualSnapshotYear=row=>annual231BjParts(Number(row.recorded_at)).year;
// `follows`: the scores before this snapshot are known. If not, the record starts with the scores after it.
function annualSourceAdd(rec,row,year,follows){
 let summary={},changes=[];try{summary=JSON.parse(row.summary||'{}');changes=JSON.parse(row.changes||'[]');}catch{}
 const time=Number(row.recorded_at),{month}=annual231BjParts(time),rating=annualUnits231(summary.rating),region=summary.region||rec?.region||'cn';
 if(rec)follows=true;
 else rec={v:1,since:follows?Date.UTC(year,0,1)-288e5:time,syncs:0,region,rating:{},scores:{}};
 // Ratings of two regions are different scales.
 if(rec.region!==region)Object.assign(rec,{region,rating:{}});
 if(rating>0)rec.rating[month]=Math.max(rating,rec.rating[month]||0);
 rec.until=time;rec.last=Number(row.id);rec.syncs++;
 const state=(score,mark)=>[Number.isInteger(score)?score:null,Math.max(0,ANNUAL_MARKS.indexOf(mark??null))];
 if(follows)for(const c of changes)(rec.scores[c.id+':'+c.level_index]??=state(c.before,c.beforeMark)).push(time,...state(c.after,c.afterMark));
 return rec;
}
// Adds the snapshots of `year` that the record does not have yet; `rows` are in the order they were taken.
function annualSourceFold(rec,rows,year,follows){
 for(const row of rows){
  const at=annualSnapshotYear(row);
  if(at===year&&!(rec&&Number(row.id)<=rec.last))rec=annualSourceAdd(rec,row,year,follows);
  if(at<=year)follows=true;
 }
 return rec;
}
async function annualSourceHeld(env,sourceId,year){
 const key=y=>ANNUAL_SOURCE_PREFIX+y+':'+sourceId;
 const rows=(await env.DB.prepare('SELECT qq_id,spec FROM qq_bot_contexts149 WHERE qq_id IN (?,?)').bind(key(year),key(year-1)).all()).results||[];
 const spec=rows.find(r=>r.qq_id===key(year))?.spec??null;
 return {key:key(year),spec,rec:spec?JSON.parse(spec):null,follows:rows.some(r=>r.qq_id===key(year-1))};
}
async function annualSourceRecord(env,sourceId,year){
 // Snapshots first: one that moves into the record between the two reads is then seen twice, not missed.
 const live=(await env.DB.prepare('SELECT id,recorded_at,summary,changes FROM source_snapshots WHERE source_id=? ORDER BY id').bind(sourceId).all()).results||[],held=await annualSourceHeld(env,sourceId,year);
 return annualSourceFold(held.rec,live,year,held.follows);
}
// Statements that move the oldest snapshots into the record, leaving room for the one about to be added. A snapshot
// is only removed together with the record that contains it; when another sync got there first, both stay as they are.
async function annualSourceTrim(env,sourceId){
 const rows=((await env.DB.prepare('SELECT id,recorded_at,summary,changes FROM source_snapshots WHERE source_id=? ORDER BY id DESC LIMIT -1 OFFSET ?').bind(sourceId,ANNUAL_SOURCE_LIVE-1).all()).results||[]).reverse(),ops=[];
 for(const year of new Set(rows.map(annualSnapshotYear))){
  const held=await annualSourceHeld(env,sourceId,year),rec=annualSourceFold(held.rec,rows,year,held.follows),spec=JSON.stringify(rec);
  // D1 stores at most 2 MB in one value. A record that large, which play alone does not reach, keeps its snapshots instead.
  if(spec.length>15e5)continue;
  const mine=rows.filter(row=>annualSnapshotYear(row)===year).map(row=>Number(row.id));
  ops.push(annual231Put(env,held.key,held.spec,spec),
   env.DB.prepare('DELETE FROM source_snapshots WHERE source_id=? AND id BETWEEN ? AND ? AND EXISTS(SELECT 1 FROM qq_bot_contexts149 WHERE qq_id=? AND spec=?)').bind(sourceId,mine[0],mine.at(-1),held.key,spec));
 }
 return ops;
}
// Everything that is left goes into the record: the source is about to be removed.
async function annualSourceSettle(env,sourceId){
 const rows=(await env.DB.prepare('SELECT id,recorded_at,summary,changes FROM source_snapshots WHERE source_id=? ORDER BY id').bind(sourceId).all()).results||[],ops=[],years=new Set();
 for(const year of new Set(rows.map(annualSnapshotYear))){
  const held=await annualSourceHeld(env,sourceId,year),spec=JSON.stringify(annualSourceFold(held.rec,rows,year,held.follows));
  if(spec.length>15e5)continue;
  years.add(year);ops.push(annual231Put(env,held.key,held.spec,spec));
 }
 return {ops,years};
}
// Two records of one account and year, the source having been removed and bound again in between.
function annualSourceJoin(a,b){
 if(a.last>b.last)[a,b]=[b,a];
 const rating=a.region===b.region?{...a.rating}:{},scores={...a.scores};
 for(const [month,value] of Object.entries(b.rating))rating[month]=Math.max(value,rating[month]||0);
 for(const [chart,steps] of Object.entries(b.scores))scores[chart]=scores[chart]?[...scores[chart],...steps.slice(2)]:steps;
 return {...b,since:Math.min(a.since,b.since),syncs:a.syncs+b.syncs,rating,scores};
}
// The records of removed sources continue in the one that took their place. `puts` must all succeed before `drops`.
async function annualSourceMove(env,from,to){
 const puts=[],drops=[],keys=[...from,to].flatMap(id=>annualKeys(ANNUAL_SOURCE_PREFIX,id));
 const held=new Map(((await env.DB.prepare('SELECT qq_id,spec FROM qq_bot_contexts149 WHERE qq_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys)).all()).results||[]).map(r=>[r.qq_id,r.spec]));
 for(const id of from)annualKeys(ANNUAL_SOURCE_PREFIX,id).forEach((key,i)=>{
  const target=annualKeys(ANNUAL_SOURCE_PREFIX,to)[i],old=held.get(key),now=held.get(target)??null;
  if(!old)return;
  const spec=now?JSON.stringify(annualSourceJoin(JSON.parse(old),JSON.parse(now))):old;
  if(spec.length>15e5)return;
  held.set(target,spec);puts.push(annual231Put(env,target,now,spec));
  drops.push(env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(key));
 });
 return {puts,drops};
}
// The records of one source, or of an account together with all of its sources. Runs before those rows are deleted.
const annualKeys=(prefix,id)=>{const keys=[];for(let y=2024;y<=annual231BjParts().year;y++)keys.push(prefix+y+':'+id);return keys;};
const annualForget=(env,keys)=>env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys));
const annualForgetSource=(env,sourceId)=>annualForget(env,annualKeys(ANNUAL_SOURCE_PREFIX,sourceId));
async function annualForgetUser(env,userId){
 const sources=(await env.DB.prepare('SELECT id FROM sources WHERE user_id=?').bind(userId).all()).results||[];
 return annualForget(env,[...annualKeys(ANNUAL231_PREFIX,userId),...sources.flatMap(s=>annualKeys(ANNUAL_SOURCE_PREFIX,s.id))]);
}
// The account's own record adds up all of its sources. It says something about one source only while that is the
// only one the account has had, and is then worth keeping where it reaches further back than the snapshots do.
async function annualSourceOlder(env,source,year,since){
 const doc=await annual231Read(env,source.user_id,year),mile=doc?.mile,start=Number(mile?.rtStart?.[1])*1000;
 if(!(start>0)||start<Number(source.bound_at||0)||start>since-864e5)return null;
 const [others,archive]=await Promise.all([env.DB.prepare("SELECT COUNT(*) AS n FROM sources WHERE user_id=? AND id!=? AND provider!='manual'").bind(source.user_id,source.id).first(),readUserGrowthArchive238(source.user_id,env)]);
 if(others?.n||archive.length)return null;
 const own=['lxns','fish','direct'].includes(source.provider)?source.provider:'file',counts=mile.syncs||{};
 if(['lxns','fish','direct','file'].some(k=>k!==own&&counts[k]>0))return null;
 return {since:start,opGain:(Number(mile.syncStats?.totalOpGain100)||0)/100,rating:annualHundredths(mile.rtM),gains:counts.manual>0?[]:(mile.bigPush||[]).map(([id,diff,before,after])=>[id,diff,before,after])};
}
const annualHundredths=months=>Object.fromEntries(Object.entries(months||{}).map(([m,v])=>[Number(m),v/100]));
// How often each chart was played that year. Plays that several of the sources report count once.
async function annualPlays(env,userId,sources,year){
 const start=Date.UTC(year,0,1)-288e5,end=Date.UTC(year+1,0,1)-288e5,counts=new Map(),scope=historyScope(sources,await historyReadImports(env,userId));
 await ensurePlaylogsSchema(env);
 const sync=await historySyncRows(env,'user_id=? AND source_id IN (SELECT value FROM json_each(?)) AND played_at_ms>=? AND played_at_ms<?',[userId,JSON.stringify(sources.map(s=>s.id)),start,end]);
 const {total}=await historyMerge(env,scope,sync,{start,end,visit(id,lv){const key=id+':'+lv;if(!counts.has(key))counts.set(key,[id,lv,0]);counts.get(key)[2]++;}});
 return {plays:[...counts.values()].sort((a,b)=>b[2]-a[2]||a[0]-b[0]||a[1]-b[1]).slice(0,300),playTotal:total,imported:scope.files.length>0};
}
async function annualSourceView(env,source,year){
 const rec=await annualSourceRecord(env,source.id,year),older=await annualSourceOlder(env,source,year,rec?.since??Infinity);
 const {plays,playTotal,imported}=await annualPlays(env,source.user_id,[source],year);
 return {kind:'annual',year,older,plays,playTotal,imported,record:rec&&{since:rec.since,until:rec.until,syncs:rec.syncs,region:rec.region,rating:annualHundredths(rec.rating),
  scores:Object.entries(rec.scores).map(([key,[score,mark,...later]])=>{
   const steps=[];for(let i=0;i<later.length;i+=3)steps.push([later[i],later[i+1],ANNUAL_MARKS[later[i+2]]]);
   return [...key.split(':').map(Number),score,ANNUAL_MARKS[mark],steps];
  })}};
}

async function handleAnnualRoutes231(request,env,u,ctx,path,method){
 if(path==='/api/annual/beacon'&&method==='POST'){
  const user=await session(request,env,false).catch(()=>null);
  if(!user?.id)return new Response(null,{status:204});
  let rawText='';
  try{rawText=await request.text();}catch{return new Response(null,{status:204});}
  if(!rawText||rawText.length>12000)return new Response(null,{status:204});
  let data=null;
  try{data=JSON.parse(rawText);}catch{return new Response(null,{status:204});}
  const job=annual231MergeClientBeacon(env,user.id,data).catch(()=>{});
  if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
  else await job;
  return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
 }
 if(path==='/api/annual/summary'&&method==='GET'){
  const user=await session(request,env);
  const bj=annual231BjParts(),year=annual231Year(u.searchParams.get('year'));
  const raw=await annual231Read(env,user.id,year);
  const doc=annual231NormalizeDoc(raw,year,bj.sec);
  return json({ok:true,year,hasData:Boolean(raw),summary:annual231BuildSummaryView(doc)},200,{'Cache-Control':'no-store'});
 }
 return null;
}
