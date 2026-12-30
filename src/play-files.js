function playExportCard(data){
 const code=data?.userData?.accessCode;
 return typeof code==='string'&&/^\d{20}$/.test(code)?code:null;
}

// MuNET rows can also carry a nested user object. Copy only affected branches.
function playFileClean(value){
 if(!value||typeof value!=='object')return value;
 let clean=value;
 for(const key of Object.keys(value)){
  if(key==='accessCode'||key==='aimeCardId'||key==='aimeCard'){
   if(clean===value)clean={...value};
   delete clean[key];
  }else if(value[key]&&typeof value[key]==='object'){
   const child=playFileClean(value[key]);
   if(child===value[key])continue;
   if(clean===value)clean=Array.isArray(value)?value.slice():{...value};
   clean[key]=child;
  }
 }
 return clean;
}

function playExportShape(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const tables=data.tables;
 const shiro=data.format==='shironet.chunithm'||(!data.format&&(Array.isArray(tables?.chuni_score_best)||Array.isArray(tables?.chuni_score_playlog)));
 const profile=shiro?tables?.chuni_profile_data?.[0]:data.userData;
 const userData=profile&&typeof profile==='object'&&!Array.isArray(profile)?{...profile}:{};
 const mu=Object.hasOwn(userData,'aimeCardId')||Object.hasOwn(userData,'aimeCard');
 const rin=Object.hasOwn(userData,'accessCode');
 if(!shiro&&!mu&&!rin&&!Array.isArray(data.userMusicDetailList)&&!Array.isArray(data.userPlaylogList))return null;
 const server=shiro?'shironet':mu?'munet':rin?'rinnet':null;
 const list=rows=>Array.isArray(rows)?rows:[];
 return {format:server||'chusan',server,data:playFileClean({
  userData,
  userMusicDetailList:list(shiro?tables?.chuni_score_best:data.userMusicDetailList),
  userPlaylogList:list(shiro?tables?.chuni_score_playlog:data.userPlaylogList),
  userCharacterList:list(shiro?tables?.chuni_item_character:data.userCharacterList),
  userItemList:list(shiro?tables?.chuni_item_item:data.userItemList)
 })};
}

function playFileInt(value,max=Number.MAX_SAFE_INTEGER){
 if(typeof value==='string'){
  value=value.trim();
  if(!/^\d+$/.test(value))return null;
  value=Number(value);
 }
 return Number.isSafeInteger(value)&&value>=0&&value<=max?value:null;
}

// Parse the clock before applying the offset. Date.parse can roll Feb 30 into March.
function playFileTime(raw,latest,field,sortNumber){
 if(typeof raw!=='string')return null;
 const m=/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d+))?)?(Z|([+-])(\d\d):?(\d\d))?$/i.exec(raw.trim());
 if(!m)return null;
 const month=+m[2],day=+m[3],h=+m[4],min=+m[5],sec=+(m[6]||0);
 if(month<1||month>12||day<1||day>31||h>23||min>59||sec>59)return null;
 if(field==='playDate'&&!h&&!min&&!sec)return null;
 const ms=m[7]?Number(m[7].slice(0,3).padEnd(3,'0')):0;
 const clock=Date.UTC(+m[1],month-1,day,h,min,sec,ms);
 if(day>28&&new Date(clock).getUTCDate()!==day)return null;
 let offset=field==='csv'?0:540;
 if(m[9]){
  const hours=+m[10],minutes=+m[11];
  if(hours>23||minutes>59)return null;
  offset=(m[9]==='-'?-1:1)*(hours*60+minutes);
 }else if(m[8]&&field==='userPlayDate'){
  // A trailing Z often labels a JST clock. Only a play's own epoch can override it.
  const epoch=playFileInt(sortNumber,4100000000);
  if(epoch>=1400000000&&Math.abs(clock-epoch*1000)<Math.abs(clock-offset*60000-epoch*1000))offset=0;
 }
 const t=clock-offset*60000;
 return t>=Date.UTC(2015,0,1)&&t<=latest?t:null;
}

function playFileColumns(rows,play){
 // Stable grouping keeps file order within a minute. Only tied groups need a map.
 const stamp=play?row=>Math.floor(row.t/60000):row=>row.t;
 rows.sort((a,b)=>stamp(a)-stamp(b));
 const kept=[];
 for(let i=0;i<rows.length;){
  const time=stamp(rows[i]);
  let end=i+1;
  while(end<rows.length&&stamp(rows[end])===time)end++;
  if(end===i+1){kept.push(rows[i++]);continue;}
  const seen=new Map();
  for(;i<end;i++){
   const row=rows[i];
   let key=row.id+':'+row.lv+':'+row.sc;
   if(!play)key+=':'+row.fc+':'+row.ch;
   const prev=seen.get(key);
   if(!prev){
    seen.set(key,row);
    kept.push(row);
   }else if(play){
    prev.fc=Math.max(prev.fc,row.fc);
    prev.ch=Math.max(prev.ch,row.ch);
    prev.cl||=row.cl;
    prev.tr||=row.tr;
    prev.nr??=row.nr;
   }
  }
 }
 if(play)kept.sort((a,b)=>a.t-b.t);
 const columns={},keys=['t','id','lv','sc','fc','ch'];
 if(play)keys.push('cl','tr','nr');
 for(const key of keys)columns[key]=kept.map(row=>row[key]??0);
 return columns;
}

function playFileHistory(format,server){
 const latest=Date.now()+86400000;
 const plays=[],marks=[];
 const counts={},names={},dropped={time:0,chart:0,score:0};
 const stats={rows:0,plays:0,marks:0,merged:0,dropped};
 const add=(row,mark=false)=>{
  stats.rows++;
  if(row.id==null||row.lv==null)dropped.chart++;
  else if(row.sc==null)dropped.score++;
  else if(row.t==null)dropped.time++;
  else (mark?marks:plays).push(row);
 };
 const finish=(zone,lastPlay=null)=>{
  const playCols=playFileColumns(plays,true),markCols=playFileColumns(marks,false);
  stats.plays=playCols.t.length;
  stats.marks=markCols.t.length;
  stats.merged=plays.length-stats.plays+marks.length-stats.marks;
  if(stats.plays)lastPlay=Math.max(lastPlay,playCols.t.at(-1));
  return {format,server,zone,lastPlay,plays:playCols,marks:markCols,counts,names,stats};
 };
 return {latest,counts,names,add,finish};
}

// The game version a play names, as 2.27.00: the newest known one up to it. Private servers update on days of their own.
function playFileVersion(rom){
 const m=/^(\d{1,2})\.(\d\d)(?:\.|$)/.exec(typeof rom==='string'?rom:''),n=m?m[1]*10000+m[2]*100:0;
 return CONSTANT_VERSIONS.findLast(v=>!v.baseVersion&&v.version<=n&&n-v.version<500)?.version||0;
}
function playHistoryFromExport({format,server,data}){
 const {latest,counts,add,finish}=playFileHistory(format,server);
 for(const row of data.userMusicDetailList||[]){
  const id=playFileInt(row?.musicId),lv=playFileInt(row?.level,5),n=playFileInt(row?.playCount);
  if(id!=null&&lv!=null&&n>0)counts[id+':'+lv]=n;
 }
 const chains=[null,'fullchain','fullchain2','fullchainrainbow'],ran=[];
 for(const row of data.userPlaylogList||[]){
  const id=playFileInt(row?.musicId),lv=playFileInt(row?.level,5),sc=playFileInt(row?.score,1010000);
  const raw=row?.userPlayDate;
  const field=raw==null||(typeof raw==='string'&&!raw.trim())?'playDate':'userPlayDate';
  const t=playFileTime(row?.[field],latest,field,row?.sortNumber);
  const aj=sdhdJsonBool305(row?.isAllJustice);
  const fc=sc===1010000?3:aj&&sc>=1000000?2:aj||sdhdJsonBool305(row?.isFullCombo)?1:0;
  const ch=chainRank(chains[playFileInt(row?.fullChainKind??row?.fullChain,3)]);
  const cl=row?.isClear==null?0:sdhdJsonBool305(row.isClear)?2:1;
  const tr=playFileInt(row?.track,20)||0;
  const nr=row?.isNewRecord==null?null:Number(sdhdJsonBool305(row.isNewRecord));
  add({t,id,lv,sc,fc,ch,cl,tr,nr});
  const version=playFileVersion(row?.romVersion);
  if(t!=null&&version)ran.push([t,version]);
 }
 const versions=risingVersions(ran);
 return {...finish('fixed',playFileTime(data.userData?.lastPlayDate,latest,'lastPlayDate')),...(versions.length?{versions}:{})};
}

function playHistoryFromCSV({headers,table}){
 const idCol=headers.indexOf('id'),lvCol=headers.indexOf('level_index'),scCol=headers.indexOf('score');
 const playCol=headers.indexOf('play_time'),uploadCol=headers.indexOf('upload_time');
 if(idCol<0||lvCol<0||scCol<0||(playCol<0&&uploadCol<0))return null;
 const nameCol=headers.indexOf('song_name'),fcCol=headers.indexOf('full_combo'),chCol=headers.indexOf('full_chain'),clCol=headers.indexOf('clear');
 const clears=['failed','clear','hard','brave','absolute','catastrophy'];
 const {latest,names,add,finish}=playFileHistory('lxns','cn'),typed=headers.indexOf('manual');
 const zoned=/(?:Z|[+-]\d\d:?\d\d)$/i;
 let zone=null;
 const text=value=>typeof value==='string'?value.trim():'';
 for(const row of table){
  const cells=row?.cells||[];
  // Typed in by hand: neither played nor uploaded at that time.
  if(typed>=0&&text(cells[typed])==='1')continue;
  const play=text(cells[playCol]),upload=text(cells[uploadCol]);
  if(zone!=='utc'&&(play||upload)){
   zone=(play&&!zoned.test(play))||(upload&&!zoned.test(upload))?'utc':'fixed';
  }
  const t=playFileTime(play||upload,latest,'csv');
  const id=playFileInt(cells[idCol]),lv=playFileInt(cells[lvCol],5);
  let raw=cells[scCol];
  if(typeof raw==='string'&&raw.includes(',')&&/^\d{1,3}(,\d{3})+$/.test(raw.trim()))raw=raw.replace(/,/g,'');
  const sc=playFileInt(raw,1010000);
  const combo=CSV_COMBOS.indexOf(text(cells[fcCol]).toLowerCase())+1;
  const fc=sc===1010000?3:combo===2&&sc<1000000?1:combo;
  const ch=chainRank(text(cells[chCol]).toLowerCase());
  const cl=clears.indexOf(text(cells[clCol]).toLowerCase())+1;
  if(id!=null&&lv!=null&&sc!=null&&t!=null&&!names[id]){
   const name=text(cells[nameCol]).slice(0,160);
   if(name)names[id]=name;
  }
  add({t,id,lv,sc,fc,ch,cl,tr:0,nr:0},!play);
 }
 return finish(zone||'utc');
}
