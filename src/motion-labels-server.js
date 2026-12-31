// A player's draft consists of independently replaceable measures. A revision
// belongs to a user, chart and geometry. Only the edit log owns the revision.
const motionLabels = (() => {
 const kinds={
  PALM_JOIN:['join','palm','beat'],
  SWEEP_BLADE:['flick','palm_flick','sweep','glide','brush'],
  LOCKED_RUB:['rub_protect','rub_ex','rub_sustain'],
  INDEP_PRESS:['press','counter','fixed_brace'],
  CLOTH_AIR:['air_wave','air_hold','cloth','air_dip']
 };
 const chartPattern=/^[1-9]\d{0,5}-[234]$/,geometryPattern=/^[0-9a-f]{64}$/;
 const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
 // Reviewed publications only. Each list is the exact sequence of edit
 // UUIDs from revision 1 through the approved import, never a live draft.
 const publishedMotionEdits={
  '1014-3':[
    '5ded9263-db05-46cf-b6b7-520f98249420',
    'ed99bdb8-6af5-409b-997a-6860144c9db2',
    'b844aae0-85cf-4593-950f-d5a6dbe7b147',
    '445e85c4-1985-49eb-ab25-2cd308136302'
  ],
  '3-2':[
    'ed11fff2-c512-4e92-9f9e-5b03d69c6118',
    '420395e5-e5e1-4939-bebc-e3f9c437b31a',
    'cd776e75-fd40-494b-bd38-224f646eb0aa'
  ],
  '317-3':[
    '85439960-41e3-43ff-a706-51865d1d83d3',
    'e33c572c-f0c6-4d86-a6bd-6f46dd5e8db4',
    '53eb2eaa-5625-4b05-b2ad-8eae76d052c7',
    'f52a3bd6-4000-4004-b2f9-ae341fbb5e84'
  ],
  '710-3':[
    'de0b35da-11a7-425e-938e-6d2fd55f65bc',
    '0b9f3807-b995-48ca-92dd-34d67468fba8',
    'c2e610c1-14f3-411e-8de4-1199c60efd90'
  ],
  '971-3':[
    '103343d5-97f9-4c5a-a0ca-644db81dbda0',
    '69382da0-1d11-4a73-927e-70970718e9e9',
    'dce69237-b743-41d0-ba13-a02d0eca1846',
    '2a35d253-ae71-4aa6-ab73-f84da19e1193',
    'b48a2d81-487e-480a-af77-e0a38aea3128',
    'c68180cc-49ab-44d4-a691-4b83bbf4af5b',
    'e0e9b337-b9eb-4db7-8597-ecd87974f958',
    '5b5bef93-5ba5-4fb1-bebe-057f49846866',
    '406c0b4d-2381-4770-86bc-db71aefc78c7',
    '1a593b1c-5c2e-45c8-9fd8-14e1514ff696',
    'dce38b91-50b9-40bb-b93e-33cb9d42f7d4'
  ],
  '999-3':[
    'ee2052ac-6c59-4b82-ab05-8535cfbc9184',
    '4599afcb-7d0c-4cb7-9380-8315ebc8d02e',
    'c41bc8fa-8574-4fd5-ba63-2ac0fb3695a6',
    '374a5b18-7bdc-4b17-9846-0538aed35f19',
    '0201e954-adad-4eae-b7bc-9b35b827c475',
    '1a966693-9649-4c9c-a4a0-51d52da31984',
    'e3c3f406-c3ab-44d2-b724-593e5c090efd',
    'a4ca3304-d7e8-4ac1-b38a-cf0da4363480',
    'a30673f4-188a-43ca-abd9-959fdb788fb0',
    '6069dd3e-731e-4085-a8a1-747344493f70',
    'de3a20ef-4c77-4f0a-bcf9-b01cc98d0481',
    'e0d7a8d4-9b98-4267-a6ea-c07b1d767cd2',
    '352b0cbe-7a16-4946-929c-1e9424bfdce4'
  ],
  '918-3':[
    '0d0379e4-18fd-4245-b400-60a9bff9c926',
    'b64f43bd-6d90-483b-9ca8-8a92cc06a361',
    '1a2b6e77-9cc8-440c-9e8d-2cb7031e4013',
    '67c3dad1-1008-4ddd-8c5a-238f03509e3d',
    'cec9e8cf-2d51-4211-bcec-5fd638072ff0',
    '0e54fef2-cdeb-4175-b8e1-beb6c09f83c8',
    '5fd5119c-ceeb-47ce-bd3d-ce01b6a2995a',
    '234354c4-aa8a-4615-a4d7-70e67d2b767e',
    'da8462b5-a554-41b2-a2ed-7d3400221d71',
    '75b41542-34ad-4a14-80c4-5f761dbff672',
    '5ce3d435-5807-4b7f-a5c3-7ebc38653f92',
    'a360c472-24da-46c5-aa8b-ef0475f0adc6',
    '4d660873-c25a-4309-a767-decc7460f8e9',
    '2ab86e6c-0b1a-4120-be13-0ee52a40cbd1'
  ]
 };
 const requestLimit=256*1024,chartLimit=4*1024*1024,editLimit=1500*1024;
 function check(test,message='标注字段无效',status=400,code='INVALID'){
  if(!test)throw new AppError(message,status,code);
 }
 function fields(o,names){
  check(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>names.includes(k)),'存在未知标注字段');
 }
 function number(n,lo,hi){
  check(Number.isFinite(n)&&n>=lo&&n<=hi);
  return n;
 }
 function integer(n,lo,hi){
  check(Number.isSafeInteger(n));
  return number(n,lo,hi);
 }
 function flag(v){
  check(typeof v==='boolean');
  return v;
 }
 function pick(v,options){
  check(options.includes(v));
  return v;
 }
 function identifier(s){
  check(typeof s==='string'&&/^[\w.:-]{1,128}$/.test(s));
  return s;
 }
 function comment(v=''){
  check(typeof v==='string'&&v.length<=300&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v),'备注最多 300 字');
  return v;
 }
 function identity(chartKey,geometrySha256){
  check(typeof chartKey==='string'&&chartPattern.test(chartKey)&&typeof geometrySha256==='string'&&geometryPattern.test(geometrySha256),'谱面标识无效');
  return [chartKey,geometrySha256];
 }
 function stroke(n){
  const hand=pick(n.hand,['L','R','BOTH']);
  check(typeof n.primitive==='string'&&Object.hasOwn(kinds,n.primitive),'手法无效');
  const subPrimitive=pick(n.subPrimitive,kinds[n.primitive]);
  const fingers=n.fingers;
  check(Array.isArray(fingers)&&fingers.length>=1&&fingers.length<=10&&
    fingers.every((f,i)=>typeof f==='string'&&/^[LR][1-5]$/.test(f)&&(!i||f>fingers[i-1])&&(hand==='BOTH'||hand===f[0]))&&
    (hand!=='BOTH'||fingers[0][0]!==fingers.at(-1)[0]),'手别和指号不匹配');
  return {hand,primitive:n.primitive,subPrimitive,fingers,row:pick(n.row??'auto',['upper','lower','both','auto'])};
 }
 const sameTime=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<=.01;
 function relays(rows,n,kind,start,end){
  check(Array.isArray(rows)&&rows.length<=128,'接力段过多');
  if(!rows.length)return [];
  check(['slide','hold','airhold','airslide'].includes(kind)&&end>start,'该音符不能分段');
  let previous=start;
  const segments=rows.map((r,i)=>{
   fields(r,['startMs','endMs','hand','fingers','primitive','subPrimitive','row','handoffMode','ignoreMotion']);
   const labels=stroke(r);
   check(i||n.hand===labels.hand&&JSON.stringify(n.fingers)===JSON.stringify(labels.fingers),'接力首段与起手不一致');
   check(sameTime(r.startMs,previous)&&Number.isFinite(r.endMs)&&r.endMs>previous,'接力时间不连续');
   const segment={startMs:previous,endMs:r.endMs,...labels,handoffMode:pick(r.handoffMode,i?['overlap_relay','jump_relay','both_hold']:[null])};
   if(Object.hasOwn(r,'ignoreMotion'))segment.ignoreMotion=flag(r.ignoreMotion);
   previous=r.endMs;
   return segment;
  });
  check(sameTime(previous,end)&&segments.at(-1).startMs<end,'接力终点不一致');
  segments.at(-1).endMs=end;
  return segments;
 }
 function air(value,kind){
  if(value==null)return null;
  fields(value,['motion','dir','peakCm','targetX','tailMotion']);
  const out={
   motion:pick(value.motion,['raise','hold','lower','wave','dip','air_dip']),
   dir:pick(value.dir??null,[null,'up','down','upleft','upright','downleft','downright','left','right']),
   peakCm:number(value.peakCm,0,40),
   targetX:value.targetX==null?null:number(value.targetX,0,16)
  };
  if(value.tailMotion!=null){
   check(kind==='airhold','只有 AIR-HOLD 支持尾动作');
   out.tailMotion=pick(value.tailMotion,['auto','hold','lower']);
  }
  return out;
 }
 function note(n,measure,chart){
  fields(n,['noteId','ms','endMs','kind','hand','primitive','subPrimitive','fingers','verified','ambiguous','row','contactX','crossIntent',
    'gestureGroupId','slideRelays','airAction','ignoreAirMotion','holdBodyPosture','ignoreHoldBody','slidePosition','primaryFinger','comment','source']);
  const ref=chart.notes.get(n.noteId);
  check(ref&&ref[1]===measure,'音符不在此小节');
  const [noteId,,ms,kind,endMs]=ref;
  check((n.ms===undefined||sameTime(n.ms,ms))&&(n.endMs===undefined||sameTime(n.endMs,endMs))&&
    (n.kind===undefined||n.kind===kind),'音符与谱面不匹配');
  const label=stroke(n);
  const verified=flag(n.verified),ambiguous=flag(n.ambiguous??false);
  check(!verified||!ambiguous,'模糊标记不能同时核验');
  const result={
   noteId,ms,kind,endMs,...label,verified,ambiguous,
   source:pick(n.source??'human_edited',['solver_prefill','model_prefill','human_edited','human_confirmed']),
   contactX:n.contactX==null?null:number(n.contactX,0,16),
   crossIntent:pick(n.crossIntent??'auto',['none','auto','L_over_R','R_over_L']),
   gestureGroupId:n.gestureGroupId==null?null:identifier(n.gestureGroupId),
   slideRelays:relays(n.slideRelays??[],label,kind,ms,endMs),airAction:air(n.airAction,kind),
   comment:comment(n.comment)
  };
  // Keep automatic positions sparse so old notes and explicit resets compare equally.
  if(n.slidePosition!=null){
   check(kind==='slide'&&result.contactX===null,'仅滑条支持条内位置，不能同时指定横向 X');
   result.slidePosition=number(n.slidePosition,0,1);
  }
  if(n.holdBodyPosture!=null){
   check(['hold','slide'].includes(kind)&&endMs>ms&&(label.primitive==='INDEP_PRESS'||label.subPrimitive==='join'),'指接转掌标记无效');
   result.holdBodyPosture=pick(n.holdBodyPosture,['palm','wide_palm']);
  }
  if(Object.hasOwn(n,'ignoreHoldBody')){
   check(kind==='hold'&&n.ignoreHoldBody===true,'仅 HOLD 可标记忽略条身，关闭时请移除此字段');
   result.ignoreHoldBody=true;
  }
  if(Object.hasOwn(n,'ignoreAirMotion')){
   // Match schema.airborne against the versioned chart, independently of the chosen gesture.
   check(['air','airhold','airslide','airaction','crush'].includes(kind)&&n.ignoreAirMotion===true,
     '仅空中音符可标记借挥，关闭时请移除此字段');
   result.ignoreAirMotion=true;
  }
  if(n.primaryFinger!=null)result.primaryFinger=pick(n.primaryFinger,label.fingers);
  return result;
 }
 function anchors(input,measure,chart){
  const result={L:[],R:[]};
  if(input==null)return result;
  fields(input,['L','R']);
  for(const side of ['L','R']){
   const list=input[side]??[];
   check(Array.isArray(list)&&list.length<=16,'腕轨锚点过多');
   result[side]=list.map(a=>{
    fields(a,['id','ms','x','zCm','deckV','interp','groupId','verified','comment']);
    const starts=chart.starts;
    const ms=number(a.ms,0,starts.at(-1));
    check(ms>=starts[measure-1]&&(measure===starts.length-1||ms<starts[measure]),'锚点不在此小节');
    return {id:identifier(a.id),ms,x:number(a.x,0,16),zCm:number(a.zCm,0,40),deckV:number(a.deckV,0,1),
      interp:pick(a.interp,['pchip','linear','hold']),groupId:a.groupId==null?null:identifier(a.groupId),
      verified:flag(a.verified),comment:comment(a.comment)};
   }).sort((a,b)=>a.ms-b.ms);
  }
  check(result.L.length+result.R.length<=16,'每小节最多 16 个腕轨锚点');
  return result;
 }
 function sections(rows,chart){
  check(Array.isArray(rows)&&rows.length>=1&&rows.length<=32,'请选择 1–32 小节');
  const seen=new Set();
  let count=0;
  return rows.map(row=>{
   fields(row,['measure','notes','wristAnchors']);
   const measure=integer(row.measure,1,chart.starts.length-1);
   check(!seen.has(measure),'小节重复');
   seen.add(measure);
   check(Array.isArray(row.notes)&&(count+=row.notes.length)<=768,'每次最多 768 个音符');
   const notes=row.notes.map(n=>note(n,measure,chart)).sort((a,b)=>a.noteId-b.noteId);
   check(notes.every((n,i)=>!i||notes[i-1].noteId!==n.noteId),'音符重复');
   return {measure,notes,wristAnchors:anchors(row.wristAnchors,measure,chart)};
  }).sort((a,b)=>a.measure-b.measure);
 }
 async function geometry(request,env,key){
  const [chartKey,digest]=key;
  let chart;
  try{
   // No user cookies or caller-supplied URLs are forwarded to static assets.
   const path=new URL('/motion/data/'+chartKey+'.json',request.url);
   const response=await env.ASSETS.fetch(new Request(path));
   check(response.status!==404,'谱面不存在',404,'CHART_NOT_FOUND');
   if(response.ok)chart=await response.json();
  }catch(e){if(e instanceof AppError)throw e;}
  const starts=chart?.measureStartsMs;
  check(chart?.chartKey===chartKey&&Array.isArray(starts)&&starts.length>1&&
    starts.every((ms,i)=>Number.isFinite(ms)&&(!i||ms>=starts[i-1]))&&
    Array.isArray(chart.notes),'谱面数据暂不可用',503,'CHART_UNAVAILABLE');
  check(digest===chart.geometrySha256,'谱面版本已更新，请重新载入',409,'CHART_CHANGED');
  const notes=new Map(chart.notes.map(row=>[row[0],row]));
  return {notes,starts,title:typeof chart.title==='string'?chart.title.slice(0,180):chartKey};
 }
 function difference(before,after,reference,changes){
  const old=new Map((before||[]).map(v=>[v[reference],v]));
  const now=new Map((after||[]).map(v=>[v[reference],v]));
  for(const id of new Set([...old.keys(),...now.keys()])){
   const a=old.get(id)??null,b=now.get(id)??null;
   if(JSON.stringify(a)!==JSON.stringify(b))changes(a,b,b??a);
  }
 }
 async function coverage(db,key){
  const {results}=await db.prepare('SELECT DISTINCT measure FROM motion_label_sections WHERE chart_key=? AND geometry_sha256=? ORDER BY measure').bind(...key).all();
  return results.map(row=>row.measure);
 }
 // Cache only the anonymous result. A successful write invalidates the local
 // entry immediately. Other isolates see the change within the short TTL.
 const progressCache=new WeakMap();
 async function progress(request,env,db,params){
  check(request.method==='GET','不支持此操作',405);
  check(!params.size,'进度查询不接受参数');
  const cached=progressCache.get(db);
  if(cached?.assets===env.ASSETS&&cached?.until>Date.now())return json({ok:true,items:cached.items});
  // The database holds only notes validated against the versioned packet.
  // Count the union of current drafts, never history, anchors or whole sections.
  // Match labeler/core/schema.mjs verified(): false overrides human provenance.
  const {results}=await db.prepare(`SELECT s.chart_key AS chartKey,s.geometry_sha256 AS geometrySha256,
      count(DISTINCT json_extract(n.value,'$.noteId')) AS reviewed
    FROM motion_label_sections AS s CROSS JOIN json_each(s.payload_json,'$.notes') AS n
    WHERE n.type='object' AND json_type(n.value,'$.noteId')='integer'
      AND coalesce(json_type(n.value,'$.ambiguous'),'false')='false'
      AND (json_type(n.value,'$.verified')='true' OR
        (json_type(n.value,'$.verified') IS NULL AND json_extract(n.value,'$.source') IN ('human_edited','human_confirmed')))
    GROUP BY s.chart_key,s.geometry_sha256`).all();
  const items=[];
  if(results.length){
   let tracks;
   try{
    const response=await env.ASSETS.fetch(new Request(new URL('/motion/catalog.json',request.url)));
    if(response.ok)tracks=(await response.json()).tracks;
   }catch{}
   check(Array.isArray(tracks)&&tracks.length&&tracks.every(t=>Number.isSafeInteger(t?.labelTotal)&&t.labelTotal>0),
    '谱面目录暂不可用',503,'CATALOG_UNAVAILABLE');
   const byKey=new Map(tracks.map(t=>[t.chartKey,t]));
   for(const {chartKey,geometrySha256,reviewed} of results){
    const track=byKey.get(chartKey);
    if(!track||track.geometrySha256!==geometrySha256||reviewed>track.labelTotal)continue;
    items.push({chartKey,geometrySha256,reviewed,total:track.labelTotal});
   }
  }
  // Don't repopulate a stale entry if a save completed during the read.
  if(progressCache.get(db)===cached)progressCache.set(db,{assets:env.ASSETS,until:Date.now()+15000,items});
  return json({ok:true,items});
 }
 async function catalog(request,env,db,params){
  check(request.method==='GET','不支持此操作',405);
  check(params.size===1&&params.has('charts'),'谱面列表无效');
  const items=params.get('charts').split(',');
  check(items.length<=80,'每次最多查询 80 张谱面');
  const keys=items.map(s=>{
   const [chart,digest,...extra]=s.split('.');
   check(!extra.length,'谱面标识无效');
   return identity(chart,digest);
  });
  check(new Set(keys.map(([chart])=>chart)).size===keys.length,'谱面重复');
  const user=await session(request,env,false),owner=user?.id??null;
  // Seek into motion_sections_coverage for the requested versions only.
  // The two sets can overlap. Never reveal how many players saved a measure.
  const {results}=await db.prepare(`SELECT s.chart_key AS chartKey,s.geometry_sha256 AS geometrySha256,
    count(DISTINCT CASE WHEN s.user_id IS ? THEN s.measure END) AS mine,
    count(DISTINCT CASE WHEN s.user_id IS NOT ? THEN s.measure END) AS others
    FROM json_each(?) AS requested CROSS JOIN motion_label_sections AS s
    WHERE s.chart_key=json_extract(requested.value,'$[0]') AND s.geometry_sha256=json_extract(requested.value,'$[1]')
    GROUP BY s.chart_key,s.geometry_sha256`).bind(owner,owner,JSON.stringify(keys)).all();
  return json({ok:true,signedIn:!!user,items:results});
 }
 async function draft(db,scope,selected=null){
  // A single read observes one consistent revision, even if every section was cleared.
  const sql=`SELECT head.revision, section.payload_json FROM (
    SELECT coalesce(max(revision),0) AS revision FROM motion_label_edits
    WHERE user_id=? AND chart_key=? AND geometry_sha256=?
   ) AS head LEFT JOIN motion_label_sections AS section
     ON section.user_id=? AND section.chart_key=? AND section.geometry_sha256=?
     ${selected?'AND section.measure IN (SELECT value FROM json_each(?))':''}
     ORDER BY section.measure`;
  const {results}=await db.prepare(sql).bind(...scope,...scope,...(selected?[JSON.stringify(selected)]:[])).all();
  return {revision:results[0].revision,measures:results.filter(row=>row.payload_json).map(row=>JSON.parse(row.payload_json))};
 }
 function publishedMeasures(rows,chart){
  const sections=new Map(),groups=new Map(),ids=new Set();
  function alias(id){
   if(id==null)return null;
   if(!groups.has(id))groups.set(id,'shared-group-'+groups.size);
   return groups.get(id);
  }
  function apply(change,anchor){
   const {measure,before,after}=change;
   integer(measure,1,chart.starts.length-1);
   if(!sections.has(measure))sections.set(measure,{notes:new Map(),L:new Map(),R:new Map()});
   const section=sections.get(measure);
   const map=anchor?section[pick(change.hand,['L','R'])]:section.notes;
   const field=anchor?'id':'noteId',id=change[field];
   check(JSON.stringify(map.get(id)??null)===JSON.stringify(before));
   if(after===null)check(map.delete(id));
   else{
    check(after[field]===id);
    map.set(id,after);
   }
  }
  for(const [i,row] of rows.entries()){
   check(row.ordinal===i&&row.revision===i+1&&row.owner===rows[0].owner);
   const {changes,anchorChanges}=JSON.parse(row.changes_json);
   check(Array.isArray(changes)&&Array.isArray(anchorChanges)&&changes.length+anchorChanges.length>0);
   for(const change of changes)apply(change,false);
   for(const change of anchorChanges)apply(change,true);
  }
  const measures=[];
  for(const [measure,section] of sections){
   if(!section.notes.size&&!section.L.size&&!section.R.size)continue;
   // Rebuild every nested field through the same allowlists as a save.
   // Omit free text, and preserve grouping without exposing personal ids.
   const notes=Array.from(section.notes.values(),raw=>{
    const {comment,gestureGroupId,...out}=note(raw,measure,chart);
    return {...out,gestureGroupId:alias(gestureGroupId)};
   }).sort((a,b)=>a.noteId-b.noteId);
   const wristAnchors=anchors({L:[...section.L.values()],R:[...section.R.values()]},measure,chart);
   for(const h of ['L','R']){
    const times=new Set();
    wristAnchors[h]=wristAnchors[h].map(({comment,id,groupId,...out})=>{
     check(!ids.has(id)&&!times.has(out.ms));
     ids.add(id);times.add(out.ms);
     return {...out,id:'shared-anchor-'+ids.size,groupId:alias(groupId)};
    });
   }
   measures.push({measure,notes,wristAnchors});
  }
  check(measures.length);
  return measures.sort((a,b)=>a.measure-b.measure);
 }
 async function shared(request,env,db,params){
  check(request.method==='GET','不支持此操作',405);
  check(params.size===2&&params.has('chartKey')&&params.has('geometrySha256'),'谱面标识无效');
  const key=identity(params.get('chartKey'),params.get('geometrySha256'));
  const edits=publishedMotionEdits[key[0]];
  if(!edits)return json({ok:true,measures:[]});
  const chart=await geometry(request,env,key);
  const unavailable=()=>new AppError('已发布手法暂不可用',503,'PUBLICATION_UNAVAILABLE');
  if(!Array.isArray(edits)||!edits.length||new Set(edits).size!==edits.length||
    !edits.every(id=>typeof id==='string'&&uuid.test(id)))throw unavailable();
  const {results}=await db.prepare(`SELECT approved.key AS ordinal,e.user_id AS owner,e.revision,e.changes_json
    FROM json_each(?) AS approved CROSS JOIN motion_label_edits AS e
    WHERE e.id=approved.value AND e.chart_key=? AND e.geometry_sha256=?
    ORDER BY e.revision`).bind(JSON.stringify(edits),...key).all();
  if(results.length!==edits.length)throw unavailable();
  try{return json({ok:true,measures:publishedMeasures(results,chart)});}
  catch{throw unavailable();}
 }
 async function save(request,env,db,user){
  check(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()==='application/json','仅支持 JSON',415);
  const data=await body(request,requestLimit);
  fields(data,['chartKey','geometrySha256','ownerId','requestId','baseRevision','measures']);
  check(data.ownerId===user.id,'账号已切换，请重新载入',409,'OWNER_CHANGED');
  const key=identity(data.chartKey,data.geometrySha256);
  const [chartKey,geometrySha256]=key,scope=[user.id,...key];
  const {requestId}=data;
  check(typeof requestId==='string'&&uuid.test(requestId),'请求标识无效');
  const base=integer(data.baseRevision,0,Number.MAX_SAFE_INTEGER-1);
  const chart=await geometry(request,env,key);
  const incoming=sections(data.measures,chart);
  const requestHash=await hash(JSON.stringify([scope,base,incoming]));
  const prior=()=>db.prepare('SELECT request_hash,revision FROM motion_label_edits WHERE user_id=? AND request_id=?')
   .bind(user.id,requestId).first();
  async function success(revision,flags={}){
   return json({ok:true,ownerId:user.id,revision,...flags,measures:await coverage(db,key)});
  }
  function replay(row){
   check(row.request_hash===requestHash,'请求标识已用于其他修改',409,'REQUEST_CONFLICT');
   return success(row.revision,{replayed:true});
  }
  const ids=incoming.map(s=>s.measure);
  const [existing,current]=await Promise.all([prior(),draft(db,scope,ids)]);
  if(existing)return replay(existing);
  if(current.revision!==base){
   const concurrent=await prior();
   if(concurrent)return replay(concurrent);
   throw new AppError('草稿版本已变化，请重新载入后核对',409,'REVISION_CONFLICT');
  }
  const changed=[],changes=[],anchorChanges=[],old=new Map(current.measures.map(s=>[s.measure,s]));
  const anchorIds=new Set();
  for(const next of incoming){
   const {measure}=next,prev=old.get(measure),count=changes.length+anchorChanges.length;
   difference(prev?.notes,next.notes,'noteId',(before,after,n)=>{
    changes.push({measure,noteId:n.noteId,kind:n.kind,ms:n.ms,before,after});
   });
   for(const hand of ['L','R']){
    const times=new Set();
    for(const a of next.wristAnchors[hand]){
     check(!times.has(a.ms)&&!anchorIds.has(a.id),'重复的腕轨锚点');
     times.add(a.ms);anchorIds.add(a.id);
    }
    difference(prev?.wristAnchors[hand],next.wristAnchors[hand],'id',(before,after,a)=>{
     anchorChanges.push({measure,hand,id:a.id,ms:a.ms,before,after});
    });
   }
   if(count!==changes.length+anchorChanges.length)changed.push(next);
  }
  if(!changed.length)return success(base,{noChange:true});

  const rest=await db.prepare(`SELECT payload_bytes,anchor_ids FROM motion_label_sections
    WHERE user_id=? AND chart_key=? AND geometry_sha256=? AND measure NOT IN (SELECT value FROM json_each(?))`)
    .bind(...scope,JSON.stringify(ids)).all();
  let bytes=0;
  for(const row of rest.results){
   bytes+=row.payload_bytes;
   if(anchorIds.size)check(!JSON.parse(row.anchor_ids).some(id=>anchorIds.has(id)),'锚点已存在于其他小节');
  }
  for(const next of incoming)bytes+=encoder.encode(JSON.stringify(next)).byteLength;
  const diff=JSON.stringify({changes,anchorChanges});
  check(bytes<=chartLimit,'该谱草稿已超过容量上限',413);
  check(encoder.encode(diff).byteLength<=editLimit,'本次变更过大，请分段保存',413);

  // In one transaction only the winning request creates its random edit id.
  // Every subsequent write is gated by that id, including clears. Retrying
  // the same request never reapplies it over a later revision.
  const id=crypto.randomUUID(),time=Date.now();
  const writes=[db.prepare(`INSERT INTO motion_label_edits
    (id,user_id,chart_key,chart_title,geometry_sha256,revision,request_id,request_hash,created_at,measures_json,note_count,anchor_count,changes_json)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?
    WHERE (SELECT coalesce(max(revision),0) FROM motion_label_edits WHERE user_id=? AND chart_key=? AND geometry_sha256=?)=?
      AND (SELECT count(*) FROM motion_label_edits WHERE user_id=? AND created_at>?)<180
    ON CONFLICT DO NOTHING`).bind(id,user.id,chartKey,chart.title,geometrySha256,base+1,requestId,requestHash,time,
     JSON.stringify(changed.map(s=>s.measure)),changes.length,anchorChanges.length,diff,...scope,base,user.id,time-60000)];
  for(const section of changed){
   const anchorKeys=[...section.wristAnchors.L,...section.wristAnchors.R].map(a=>a.id);
   if(!section.notes.length&&!anchorKeys.length){
    writes.push(db.prepare(`DELETE FROM motion_label_sections WHERE user_id=? AND chart_key=? AND geometry_sha256=? AND measure=?
      AND EXISTS(SELECT 1 FROM motion_label_edits WHERE id=?)`).bind(...scope,section.measure,id));
   }else{
    const payload=JSON.stringify(section);
    writes.push(db.prepare(`INSERT INTO motion_label_sections(user_id,chart_key,geometry_sha256,measure,payload_json,payload_bytes,anchor_ids)
      SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM motion_label_edits WHERE id=?)
      ON CONFLICT(user_id,chart_key,geometry_sha256,measure) DO UPDATE SET
        payload_json=excluded.payload_json,payload_bytes=excluded.payload_bytes,anchor_ids=excluded.anchor_ids`)
     .bind(...scope,section.measure,payload,encoder.encode(payload).byteLength,JSON.stringify(anchorKeys),id));
   }
  }
  const [log]=await db.batch(writes);
  if(log.meta.changes){
   progressCache.set(db,{until:0});
   return success(base+1);
  }
  const already=await prior();
  if(already)return replay(already);
  const head=await db.prepare('SELECT coalesce(max(revision),0) AS revision FROM motion_label_edits WHERE user_id=? AND chart_key=? AND geometry_sha256=?')
   .bind(...scope).first();
  check(head.revision===base,'草稿已变化，请重新载入后核对',409,'REVISION_CONFLICT');
  throw new AppError('保存频率过高，请稍后再试',429,'RATE_LIMIT');
 }
 async function player(request,env,url){
  // Reuse the same public release gate as the chart viewer. This endpoint
  // exposes no account, key or bucket data, including on unconfigured hosts.
  if(url.pathname==='/api/motion-labels/preview'){
   check(request.method==='GET','不支持此操作',405);
   return json({ok:true,version:await visibleChartKit(env,false)});
  }
  const db=requireDB(env),isDraft=url.pathname==='/api/motion-labels/draft';
  if(url.pathname==='/api/motion-labels/shared')return shared(request,env,db,url.searchParams);
  if(url.pathname==='/api/motion-labels/progress')return progress(request,env,db,url.searchParams);
  if(url.pathname==='/api/motion-labels/catalog')return catalog(request,env,db,url.searchParams);
  check(isDraft||url.pathname==='/api/motion-labels/coverage','接口不存在',404,'NOT_FOUND');
  const user=isDraft?await session(request,env):null;
  if(isDraft&&request.method==='PUT')return save(request,env,db,user);
  check(request.method==='GET','不支持此操作',405);
  const key=identity(url.searchParams.get('chartKey'),url.searchParams.get('geometrySha256'));
  if(!isDraft)return json({ok:true,measures:await coverage(db,key)});
  return json({ok:true,ownerId:user.id,...await draft(db,[user.id,...key])});
 }
 function adminRow(r){
  return {id:r.id,userId:r.user_id,username:r.username,displayName:r.display_name,
    chartKey:r.chart_key,chartTitle:r.chart_title,geometrySha256:r.geometry_sha256,
    revision:r.revision,createdAt:r.created_at,measures:JSON.parse(r.measures_json),
    noteCount:r.note_count,anchorCount:r.anchor_count};
 }
 async function admin(request,env){
  const url=new URL(request.url),params=url.searchParams;
  const base='/api/admin/console/motion-labels',detail=url.pathname!==base;
  check(request.method==='GET','不支持此操作',405);
  const db=requireDB(env);
  const select=`SELECT h.id,h.user_id,h.chart_key,h.chart_title,h.geometry_sha256,h.revision,
   h.created_at,h.measures_json,h.note_count,h.anchor_count,u.username,u.display_name
   ${detail?',h.changes_json':''} FROM motion_label_edits h JOIN users u ON u.id=h.user_id`;
  if(detail){
   const id=url.pathname.slice(base.length+1);
   check(uuid.test(id),'历史记录不存在',404);
   const row=await db.prepare(select+' WHERE h.id=?').bind(id).first();
   check(row,'历史记录不存在',404);
   return json({ok:true,item:{...adminRow(row),...JSON.parse(row.changes_json)}});
  }
  const conditions=[],bindings=[];
  function add(sql,...args){conditions.push(sql);bindings.push(...args);}
  function numeric(name,min,max,def=null){
   const value=params.get(name);
   if(!value)return def;
   check(/^\d{1,16}$/.test(value),'筛选参数无效');
   return integer(Number(value),min,max);
  }
  const limit=numeric('limit',1,50,30),from=numeric('from',0,Number.MAX_SAFE_INTEGER),to=numeric('to',0,Number.MAX_SAFE_INTEGER);
  check(from==null||to==null||from<=to,'起止时间无效');
  if(from!=null)add('h.created_at>=?',from);
  if(to!=null)add('h.created_at<=?',to);
  const user=params.get('user')?.trim();
  if(user){
   check(user.length<=96,'用户筛选内容过长');
   add('(h.user_id=? OR instr(lower(u.username),lower(?))>0 OR instr(lower(u.display_name),lower(?))>0)',user,user,user);
  }
  const key=params.get('chartKey');
  if(key){check(chartPattern.test(key),'谱面标识无效');add('h.chart_key=?',key);}
  const measure=numeric('measure',1,1000000);
  if(measure!=null)add('EXISTS(SELECT 1 FROM json_each(h.measures_json) WHERE value=?)',measure);
  const cursor=params.get('cursor');
  if(cursor){
   const [ms,id,...extra]=cursor.split(':');
   check(!extra.length&&/^\d{1,16}$/.test(ms)&&uuid.test(id),'分页参数无效');
   add('(h.created_at,h.id)<(?,?)',integer(Number(ms),0,Number.MAX_SAFE_INTEGER),id);
  }
  const where=conditions.length?' WHERE '+conditions.join(' AND '):'';
  const {results}=await db.prepare(select+where+' ORDER BY h.created_at DESC,h.id DESC LIMIT ?').bind(...bindings,limit+1).all();
  const items=results.slice(0,limit).map(adminRow),last=items.at(-1);
  return json({ok:true,items,nextCursor:results.length>limit?last.createdAt+':'+last.id:null});
 }
 return {player,admin};
})();

function motionLabelsAPI(request,env,url){
 return motionLabels.player(request,env,url);
}
// Registered only in the admin host after its authenticated-account/token gate.
export function motionLabelsAdminAPI(request,env){
 return motionLabels.admin(request,env);
}
