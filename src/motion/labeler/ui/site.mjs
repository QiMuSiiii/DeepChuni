// Optional same-origin DeepChuni integration. No local label file is uploaded.
import {validateLabelDocument,statistics,fields} from '../core/schema.mjs';
import {alignPrefilledAirHands} from '../core/note-edits.mjs';

export const siteMode=typeof location!=='undefined'&&location.pathname.startsWith('/motion/');
const $=id=>document.getElementById(id);
const post=(type,data={})=>{if(parent!==window)parent.postMessage({type,...data},location.origin)};
const url=(name,c)=>'/api/motion-labels/'+name+'?'+new URLSearchParams({chartKey:c.chartKey,geometrySha256:c.geometrySha256});
const takeFields=(n,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(n,k)&&n[k]!==undefined).map(k=>[k,n[k]]));
const labels=[...fields,'verified','source','ambiguous','comment','primaryFinger'];
const anchors=['id','ms','x','zCm','deckV','interp','groupId','verified','comment'];
const chosen=n=>n.verified||n.ambiguous||n.source==='human_edited'||n.source==='human_confirmed'||n.comment;
// Reference provenance is kept outside the editable document. It survives
// undo without leaking into the viewer's export, review count or draft.
export const sharedNote=(s,n)=>!!s.sharedNotes?.has(n.noteId)&&n.source==='model_prefill'&&!chosen(n);
const privacy='保存的手法会匿名共享，备注不公开。';
const empty=measure=>({measure,notes:[],wristAnchors:{L:[],R:[]}});
const packed=obj=>JSON.stringify(obj);

// The server replaces whole measures. An imported project can contain
// accepted prefill rows without promoting them to verified training labels.
// Keep only those previous rows, so resetting an authored edit still removes it.
export function partition(doc,starts,{includeAll=false,acceptedPrefills,sharedAnchors}={}){
  const parts=new Map();
  const get=m=>{if(!parts.has(m))parts.set(m,empty(m));return parts.get(m)};
  for(const n of doc.notes)if(includeAll||chosen(n)||acceptedPrefills?.has(n.noteId)){
    get(n.measureIndex+1).notes.push(takeFields(n,['noteId','kind','ms','endMs',...labels]));
  }
  for(const side of ['L','R'])for(const a of doc.wristAnchors[side]){
    if(!includeAll&&sharedAnchors?.has(a.id)&&sharedAnchors.get(a.id)===packed(takeFields(a,anchors)))continue;
    const m=Math.min(starts.length-1,Math.max(1,starts.findLastIndex(t=>t<=a.ms)+1));
    get(m).wristAnchors[side].push(takeFields(a,anchors));
  }
  // Freeze the comparison point even while the user keeps editing nested
  // relay and AIR fields during an in-flight save.
  return structuredClone(parts);
}

export function restoreDraft(doc,parts,parsed,{tapAirSameHand=true,protectedNotes}={}){
  const byId=new Map(doc.notes.map(n=>[n.noteId,n]));
  const acceptedPrefills=new Set();
  for(const m of parts){
    for(const patch of m.notes){
      const n=byId.get(patch.noteId);
      if(!n||n.measureIndex+1!==m.measure||n.kind!==patch.kind)throw Error('云端标记与当前谱面不一致');
      // A saved prefill is an explicit part of this project. Align only the
      // unsaved attached arrows generated on this device.
      if(!chosen(patch))acceptedPrefills.add(n.noteId);
      for(const key of ['primaryFinger','holdBodyPosture','slidePosition','ignoreHoldBody','ignoreAirMotion'])delete n[key];
      Object.assign(n,structuredClone(takeFields(patch,labels)));
      if(n.slideRelays.length){
        n.slideRelays[0].startMs=n.ms;
        n.slideRelays.at(-1).endMs=n.endMs;
      }
    }
    for(const h of ['L','R'])doc.wristAnchors[h].push(...structuredClone(m.wristAnchors?.[h]??[]));
  }
  validateLabelDocument(doc,parsed);
  if(parts.length&&tapAirSameHand)alignPrefilledAirHands(doc.notes,undefined,undefined,
    protectedNotes?.size?new Set([...acceptedPrefills,...protectedNotes.keys()]):acceptedPrefills);
  doc.stats=statistics(doc);
  return acceptedPrefills;
}

// Shared actions are playback context, never a draft owned by the viewer.
// Validate on a copy so a stale reference cannot partially replace the local
// prefill. A saved personal row takes precedence even when not yet verified.
export function publishedReference(doc,parts,own,parsed){
  const originals=new Map(),sharedAnchors=new Map();
  if(!Array.isArray(parts))throw Error('已发布手法数据不完整');
  if(!parts.length)return {doc,originals,sharedAnchors};
  const personal=new Set(own.flatMap(m=>m.notes.map(n=>n.noteId)));
  const anchorIds=new Set(),times={L:new Set(),R:new Set()};
  for(const m of [...own,doc])for(const side of ['L','R'])for(const a of m.wristAnchors?.[side]??[]){
    anchorIds.add(a.id);times[side].add(a.ms);
  }
  for(const n of doc.notes)if(chosen(n))personal.add(n.noteId);
  const clean=parts.map(m=>{
    const row=empty(m.measure);
    for(const p of m.notes){
      if(personal.has(p.noteId))continue;
      const n=takeFields(p,['noteId','kind',...labels]);
      n.comment='';
      if(!n.fingers?.includes(n.primaryFinger))delete n.primaryFinger;
      n.slideRelays=(n.slideRelays??[]).map(r=>takeFields(r,
        ['startMs','endMs','hand','primitive','subPrimitive','fingers','row','handoffMode','ignoreMotion']));
      if(n.airAction)n.airAction=takeFields(n.airAction,['motion','dir','peakCm','targetX','tailMotion']);
      row.notes.push(n);
      originals.set(n.noteId,{source:n.source,verified:n.verified,ambiguous:n.ambiguous});
    }
    for(const h of ['L','R'])for(const a of m.wristAnchors?.[h]??[]){
      if(anchorIds.has(a.id)||times[h].has(a.ms))continue;
      const copy={...takeFields(a,anchors),comment:'',verified:false};
      row.wristAnchors[h].push(copy);
      sharedAnchors.set(copy.id,packed(takeFields(copy,anchors)));
    }
    return row;
  });
  const next=structuredClone(doc);
  restoreDraft(next,clean,parsed,{tapAirSameHand:false});
  for(const n of next.notes)if(originals.has(n.noteId)){
    Object.assign(n,{verified:false,source:'model_prefill',ambiguous:false});
  }
  next.stats=statistics(next);
  return {doc:next,originals,sharedAnchors};
}

// Hybrid synthesis uses provenance to decide between authored strokes and
// solver contacts. Preserve that decision without counting anyone else's
// confirmations in the editor, exported labels or the viewer's saved draft.
export function playbackDocument(doc,originals,acceptedPrefills){
  const reviewedSolver=n=>n.source==='solver_prefill'&&n.verified;
  if(!originals?.size&&!acceptedPrefills?.size&&!doc.notes.some(reviewedSolver))return doc;
  return {...doc,notes:doc.notes.map(n=>{
    const ref=originals?.get(n.noteId);
    const shared=ref&&!chosen(n)&&n.source==='model_prefill';
    const row=shared?{...n,...ref}:n;
    // Reviewing an unchanged solver stroke records progress only. Hybrid
    // synthesis would otherwise interpret the checkmark as a new gesture.
    if(reviewedSolver(row))return {...row,verified:false};
    // Some catalog packets no longer ship the model used by the author.
    // Activate the saved proposal (including relay choices) only on the
    // playback copy. Accepted solver strokes still use solver contacts.
    if((shared||acceptedPrefills?.has(n.noteId))&&row.source==='model_prefill'&&
       doc.prefill.modelVersion!=='v4_r1_hybrid')return {...row,verified:true};
    return row;
  })};
}

export function changes(before,after){
  return [...new Set([...before.keys(),...after.keys()])].sort((a,b)=>a-b)
    .filter(i=>packed(before.get(i))!==packed(after.get(i))).map(i=>after.get(i)??empty(i));
}

export function batches(parts){
  const list=[];let count=0,size=0,rows=[];
  for(const item of parts){
    const bytes=new TextEncoder().encode(packed(item)).length+1;
    if(bytes>250*1024||item.notes.length>768)throw Error('第 '+item.measure+' 小节内容超过保存上限，请精简接力或备注');
    if(count+item.notes.length>768||size+bytes>250*1024||rows.length>=32){
      list.push(rows);rows=[];size=count=0;
    }
    rows.push(item);count+=item.notes.length;size+=bytes;
  }
  if(rows.length)list.push(rows);
  return list;
}
async function json(path,init){
  const res=await fetch(path,{credentials:'same-origin',cache:'no-store',...init});
  const body=await res.json().catch(()=>null);
  if(!res.ok||!body||body.ok===false){
    const message=res.status===409?'标记已被其他页面修改或登录状态变化。请先导出备份，再重新打开谱面。':
      res.status===401?'请先登录 DeepChuni，再打开工作台保存。':body?.message||body?.error?.message||body?.error||'无法读取标记，请稍后重试';
    throw Object.assign(Error(message),{status:res.status});
  }
  return body;
}
let library,packet;
export function warmPacket(key){
  if(!siteMode||!/^\d{1,6}-[234]$/.test(key))return;
  packet={key,task:json('/motion/data/'+key+'.json',{cache:'default'}).catch(()=>null)};
}
export async function siteRequest(path){
  if(path==='/api/catalog'){
    library??=await json('/motion/catalog.json');
    return {tracks:library.tracks,version:library.model,studioCatalog:{available:true,builtinCount:17}};
  }
  if(path==='/api/labels')return {items:[]};
  const match=path.match(/^\/api\/chart\/(?:studio|catalog)\/(\d+)\/([234])$/);
  if(!match)throw Error('请从站内曲库选择谱面');
  const key=match[1]+'-'+match[2];
  const meta=library.tracks.find(t=>t.chartKey===key);
  const hot=packet?.key===key?packet.task:null;
  packet=null;
  let data=await hot;
  if(!data||data.geometrySha256!==meta?.geometrySha256)data=await json('/motion/data/'+key+'.json');
  if(!meta||data.chartKey!==key)throw Error('谱面版本已变更，请刷新');
  const {chartText,geometrySha256,chartTextSha256,measureStartsMs,predictions,decisions,templates}=data;
  const input={...meta,chartText,geometrySha256,chartTextSha256,sourceKind:'studio',measureStartsMs};
  if(predictions)Object.assign(input,{predictions:{full:predictions},modelVersion:library.solverVersion});
  if(decisions){
    // The public chart packet stores final discrete choices, not confidences.
    input.solverVersion=input.modelVersion??'neutral-raw';input.modelVersion=library.model;
    input.hybridPrefill={chartKey:key,geometrySha256,chartTextSha256,model:library.model,weights:library.weights,
      rows:decisions.map(i=>i?[...templates[i],false]:[null,null,null,true])};
  }
  return input;
}
export async function rankedSearch(query,tracks){
  if(!siteMode||parent===window||typeof parent.deepChuniMotionSearch!=='function')return null;
  return new Map((await parent.deepChuniMotionSearch(query,tracks)).map((key,i)=>[key,i]));
}

export function siteWorkspace(s,api,{save,isDirty,toast,retry}){
  if(!siteMode)return null;
  document.body.classList.add('site-edit');
  for(const el of document.querySelectorAll('#results ~ *,#source,#quickUpload,#reload,#mode'))
    if(el.id!=='loadError')el.style.display='none';
  for(const el of document.querySelectorAll('#export option[value]:not([value=""]):not([value=json]),#sort option[value="saved_first"]'))el.remove();
  $('mode').value='full';
  $('mode').closest('.row').hidden=true;
  $('library').querySelector('strong').textContent='选择谱面';
  const progress=$('sharedProgress'),strip=$('sectionStrip');
  progress.hidden=false;
  const retryButton=$('sharedRetry');
  if(retryButton)retryButton.onclick=()=>retry?.();
  const dialog=$('leavePrompt');
  let current,active=-1,previous,dirty=false,saveQueue=null;
  const update=()=>{
    if(!current)return;
    const mine=current.baseline;
    for(const el of strip.children){
      const m=+el.dataset.m;
      const state=mine.has(m)?'mine':current.coverage.has(m)?'shared':'none';
      el.dataset.state=state;
      el.title='第 '+m+' 小节 · '+({mine:'我已保存',shared:'其他玩家已标',none:'还没有标记'})[state];
      el.setAttribute('aria-label',el.title);
    }
    const solver=$('preview').value==='solver_only';
    const origin=solver?'仅原求解器':current.origin;
    $('sharedTotal').textContent='已标 '+current.coverage.size+'/'+strip.children.length+
      (origin?' · '+origin:'');
    $('sharedTotal').title=solver?'当前仅显示原求解器，切换到混合预览可查看标记。':current.detail;
    $('origin').textContent=solver||current.failed?origin:
      current.origin?(mine.size?'个人 + 共享':'共享手法'):mine.size?'个人标记':current.prefill;
    $('origin').title=$('sharedTotal').title||'优先使用个人标记，其次为共享手法，剩余音符使用预填。';
    if(retryButton){
      retryButton.hidden=!current.failed;
      $('sharedTotal').hidden=current.failed;
    }
    $('save').title=current.ownerId?privacy+'管理员可查看账号与修改记录。':'登录后可保存。游客可导出本地工程。';
  };
  const sharedRows=c=>json(url('shared',c),{signal:AbortSignal.timeout(12000)});
  function prepare(c){
    if(!c?.geometrySha256||!c.chartKey)return null;
    return {key:c.chartKey,hash:c.geometrySha256,task:Promise.all([
      json(url('coverage',c)),json(url('draft',c)).catch(e=>{if(e.status===401)return null;throw e}),
      sharedRows(c).catch(()=>null)
    ]).catch(error=>({error}))};
  }
  async function open(ctx,source,planned,valid=()=>true){
    if(saveQueue)throw Error('请等待当前保存完成');
    const c=ctx.doc.chart;
    const plan=planned?.key===c.chartKey&&planned.hash===c.geometrySha256?planned:prepare(c);
    const result=await plan.task;
    if(result.error)throw result.error;
    const [coverage,own,shared]=result;
    const mine=own?.measures??[];
    let reference,origin='',detail='';
    // Retry one failed or invalid response. Keep the user's draft even
    // if a shared row cannot be applied to this revision of the chart.
    for(let i=0;i<2&&!reference;i++){
      try{
        const data=i?await sharedRows(c):shared;
        reference=publishedReference(ctx.doc,data?.measures,mine,ctx.parsed);
      }catch{/* The fallback below is displayed until the next successful load. */}
    }
    if(!valid())return false;
    const failed=!reference;
    if(failed){
      reference=publishedReference(ctx.doc,[],mine,ctx.parsed);
      origin='共享未载入';detail='共享手法未载入，当前使用个人标记和预填。点击「重新载入」重试。';
      toast?.(detail);
    }else if(reference.originals.size||reference.sharedAnchors.size){
      origin='已发布手法';
      detail='已载入 '+reference.originals.size+' 个共享动作，优先使用个人标记。共享动作不计入我的核验。';
    }
    const {doc,originals,sharedAnchors}=reference;
    const acceptedPrefills=restoreDraft(doc,mine,ctx.parsed,{...s.view,protectedNotes:originals});
    ctx.doc=doc;
    ctx.sharedNotes=originals;
    // Link protection includes the public rows. Persistence never does.
    ctx.acceptedPrefills=originals.size?new Set([...acceptedPrefills,...originals.keys()]):acceptedPrefills;
    current={chart:c,starts:source.measureStartsMs,coverage:new Set(coverage.measures),
      prefill:doc.prefill.modelVersion==='v4_r1_hybrid'?'V4-R1':'原预填',
      ownerId:own?.ownerId,revision:own?.revision??0,acceptedPrefills,originals,sharedAnchors,origin,detail,failed,
      baseline:partition(doc,source.measureStartsMs,{acceptedPrefills,sharedAnchors})};
    active=-1;
    strip.replaceChildren(...ctx.pc.measures.map((part,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=i+1;b.dataset.m=i+1;
      b.onclick=()=>{
        const ids=s.doc.notes.filter(n=>n.measureIndex===i).map(n=>n.eventIndex);
        api.seek(ids.length?s.doc.notes[ids[0]].ms:part.startMs);
        api.select(ids,true);
      };
      return b;
    }));
    if($('preview').value==='solver_only')$('preview').value='hybrid';
    update();
    return current.revision>0;
  }
  async function refresh(){
    if(!current||document.hidden)return;
    const ref=current;
    try{
      const data=await json(url('coverage',ref.chart));
      if(ref===current){ref.coverage=new Set(data.measures);update()}
    }catch{/* Retain last visible coverage on a temporary disconnection. */}
  }
  window.addEventListener('focus',refresh);setInterval(refresh,60000);
  function position(m){
    if(active===m)return;
    strip.children[active]?.removeAttribute('aria-current');
    active=m;
    const el=strip.children[m];
    if(!el)return;
    el.setAttribute('aria-current','true');
    if(el.offsetLeft<strip.scrollLeft||el.offsetLeft+el.offsetWidth>strip.scrollLeft+strip.clientWidth)
      strip.scrollLeft=Math.max(0,el.offsetLeft-strip.clientWidth*.3);
  }
  function notify(value){
    value=value||!!saveQueue;
    if(previous===value)return;
    previous=dirty=value;post('motion-dirty',{dirty});
  }
  function reviewNotice(measures){
    if(!current?.ownerId)return '游客可核验并导出本地工程，登录后可保存到站内。';
    let shared=0;
    for(const m of measures)if(current.coverage.has(m)&&!current.baseline.has(m))shared++;
    return (shared?'其中 '+shared+' 个小节已有他人标记。':'')+
      privacy+'只更新个人草稿，不覆盖他人的草稿。';
  }
  async function write(ref,doc,explicit){
    if(ref!==current)throw Error('谱面已经切换，请重新打开后保存。');
    const {chartKey,geometrySha256}=ref.chart;
    const next=partition(doc,ref.starts,ref);
    const modified=changes(ref.baseline,next);
    const groups=batches(modified);
    if(!groups.length){
      if(!explicit||!ref.revision)return {message:'没有新的标记',saved:!!ref.revision};
      groups.push([]); // Explicit save of an existing project, no new contribution.
    }
    const saveId=crypto.randomUUID();
    for(const measures of groups){
      const requestId=crypto.randomUUID();
      const payload={chartKey,geometrySha256,ownerId:ref.ownerId,baseRevision:ref.revision,saveId,requestId,measures};
      const request=()=>json('/api/motion-labels/draft',{method:'PUT',headers:{'Content-Type':'application/json'},body:packed(payload)});
      // A reply may be lost after the transaction committed. Retry the same
      // request ID once for transport failures only, never a server refusal.
      const data=await request().catch(e=>{if(e.status||e.name==='AbortError')throw e;return request()});
      ref.revision=data.revision;
      for(const section of measures)for(const note of section.notes){
        // A batch confirmation keeps the original imported prefill eligible
        // for undo after saving. An authored replacement still supersedes it.
        if(chosen(note)&&note.source!=='human_confirmed'&&ref.acceptedPrefills.delete(note.noteId))
          s.acceptedPrefills?.delete(note.noteId);
      }
      for(const {measure:m} of measures)if(next.has(m))ref.baseline.set(m,next.get(m));else ref.baseline.delete(m);
      if(Array.isArray(data.measures))ref.coverage=new Set(data.measures);
      update();
    }
    return {message:modified.length?'已保存 '+modified.length+' 个小节':'已保存，手法无变化'};
  }
  async function persist(doc,{explicit=false}={}){
    if(!current?.ownerId)throw Error('请先登录 DeepChuni。游客可用导出保存本地工程。');
    // Freeze each click now, but compare against the preceding successful
    // revision only when it is our turn. A failed write cancels its followers.
    const ref=current;
    const snapshot=saveQueue?structuredClone({notes:doc.notes,wristAnchors:doc.wristAnchors}):doc;
    const task=saveQueue?saveQueue.then(()=>write(ref,snapshot,explicit)):write(ref,snapshot,explicit);
    saveQueue=task;
    notify(true); // The parent may close a clean editor without asking first.
    try{return await task}
    finally{
      if(saveQueue===task){
        saveQueue=null;
        notify(!!isDirty?.());
      }
    }
  }
  async function confirmExit(){
    if(saveQueue){toast('请等待当前保存完成');return false}
    if(!isDirty())return true;
    if(dialog.open)return false;
    $('leaveMsg').textContent=current?.ownerId?'仅上传你改过的小节。'+privacy+'管理员可查看账号与修改记录。':'游客未登录，可先取消退出并将工程导出到本机。';
    $('saveExit').disabled=!current?.ownerId;
    dialog.returnValue='cancel';dialog.showModal();
    const choice=await new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true}));
    if(choice==='discard')return true;
    if(choice!=='save')return false;
    try{await save();return !saveQueue&&!isDirty()}catch(e){toast(e.message);return false}
  }
  window.addEventListener('message',async event=>{
    if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='motion-exit')return;
    if(await confirmExit()){notify(false);post('motion-close')}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('focus-stage')){
      e.preventDefault();e.stopImmediatePropagation();post('motion-request-exit');
    }
  },true);
  post('motion-ready');
  return {prepare,open,position,persist,notify,confirmExit,reviewNotice,update,
    get saving(){return !!saveQueue},
    playback:doc=>playbackDocument(doc,current?.originals,current?.acceptedPrefills),
    get origin(){return current?.origin},get detail(){return current?.detail}};
}
