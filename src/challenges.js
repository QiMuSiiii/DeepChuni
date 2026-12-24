// DeepChuni Dev-Only Player Challenge Hub & Play Proof Screenshot Upload (lazy chunk: challenges)
(function(){
'use strict';

const CH_DIFFS=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const CH_LAMPS={'':'不限',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const CH_SUB_LABELS={pending:'人工审核中',approved:'人工审核通过',rejected:'已驳回'};

const chState={
 filter:'all',
 data:null,
 loading:false
};

function chEsc(s){
 return typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function chFmtTime(ts){
 if(!ts)return '';
 try{return new Date(Number(ts)).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});}
 catch{return '';}
}

function chSongReqBadgesHtml(s){
 const badges=[];
 if(s?.minScore!=null&&s.minScore!==''&&Number.isFinite(Number(s.minScore))){
  badges.push(`<span class="ch-song-req is-score">≥ ${Number(s.minScore).toLocaleString('en-US')}</span>`);
 }
 const lamp=s?.minLamp?String(s.minLamp).trim().toLowerCase():'';
 if(lamp){
  const lampCls=lamp==='fullcombo'?' is-fc':lamp==='alljustice'?' is-aj':lamp==='alljusticecritical'?' is-ajc':'';
  badges.push(`<span class="ch-song-req is-lamp${lampCls}">${chEsc(CH_LAMPS[lamp]||lamp)}</span>`);
 }
 return badges.join('');
}

function chTierConditionParts(t,songs=[]){
 const parts=[];
 if(t.minTotalScore!=null&&t.minTotalScore!=='')parts.push({kind:'general',text:'总分 ≥ '+Number(t.minTotalScore).toLocaleString('en-US')});
 if(t.minPerSongScore!=null&&t.minPerSongScore!=='')parts.push({kind:'general',text:'单曲 ≥ '+Number(t.minPerSongScore).toLocaleString('en-US')});
 const tierLamp=t.minLamp?String(t.minLamp).trim().toLowerCase():'';
 if(tierLamp)parts.push({kind:'general',text:'全曲 '+(CH_LAMPS[tierLamp]||tierLamp)});
 const rawRules=t.songRules;
 const ruleEntries=Array.isArray(rawRules)
  ?rawRules.map(sr=>[sr&&sr.songId!=null?sr.songId+':'+sr.difficulty:'',sr])
  :(rawRules&&typeof rawRules==='object'?Object.entries(rawRules):[]);
 if(ruleEntries.length){
  const diffsById=new Map();
  for(const s of (songs||[])){
   const sid=String(s.id);
   if(!diffsById.has(sid))diffsById.set(sid,new Set());
   diffsById.get(sid).add(Number(s.difficulty));
  }
  const byKey=new Map();
  for(const s of (songs||[])){
   const key=s.id+':'+s.difficulty;
   const multiDiff=(diffsById.get(String(s.id))?.size||0)>1;
   const diffTxt=s.diffName||CH_DIFFS[Number(s.difficulty)]||'DIFF';
   byKey.set(key,multiDiff?`${s.title} (${diffTxt})`:s.title);
  }
  for(const [key,sr] of ruleEntries){
   if(!sr||typeof sr!=='object')continue;
   const sp=[];
   if(sr.minScore!=null&&sr.minScore!==''&&Number.isFinite(Number(sr.minScore))){
    sp.push('≥ '+Number(sr.minScore).toLocaleString('en-US'));
   }
   const srLamp=sr.minLamp?String(sr.minLamp).trim().toLowerCase():'';
   if(srLamp)sp.push(CH_LAMPS[srLamp]||srLamp);
   if(!sp.length)continue;
   const fallbackId=sr.songId!=null?sr.songId:String(key||'').split(':')[0];
   const label=byKey.get(key)||sr.title||(fallbackId?('#'+fallbackId):String(key||''));
   const req=sp.join(' ');
   parts.push({kind:'song',label,req,text:label+' '+req});
  }
 }
 return parts;
}

function chTierConditionText(t,songs=[]){
 const parts=chTierConditionParts(t,songs);
 return parts.length?parts.map(p=>p.text).join(' · '):'连续完成指定曲目';
}

function chTierConditionHtml(t,songs=[]){
 const parts=chTierConditionParts(t,songs);
 if(!parts.length)return '<span class="ch-tier-rule">连续完成指定曲目</span>';
 return parts.map(p=>{
  if(p.kind==='song'){
   return `<span class="ch-tier-rule is-song-rule">${chEsc(p.label)} <span class="ch-tier-rule-req">${chEsc(p.req)}</span></span>`;
  }
  return `<span class="ch-tier-rule">${chEsc(p.text)}</span>`;
 }).join('<span class="ch-tier-sep" aria-hidden="true"> · </span>');
}

async function chFetchJson(url,method='GET',payload=undefined){
 const res=await fetch(url,{
  method,
  credentials:'same-origin',
  cache:'no-store',
  headers:payload!==undefined?{'Content-Type':'application/json'}:{},
  ...(payload!==undefined?{body:JSON.stringify(payload)}:{})
 });
 let data={};
 try{data=await res.json();}catch{}
 if(!res.ok)throw new Error(data?.error||'请求失败，请稍后重试');
 return data;
}

const blobToBase64=blob=>new Promise((resolve,reject)=>{
 const r=new FileReader();
 r.onload=()=>resolve(String(r.result||'').split(',')[1]||'');
 r.onerror=()=>reject(new Error('无法读取图片'));
 r.readAsDataURL(blob);
});

async function encodeCanvasBlob(canvas,quality){
 const tryType=(mime,q)=>new Promise(res=>canvas.toBlob(b=>res(b),mime,q));
 let blob=await tryType('image/webp',quality);
 if(!blob||blob.type!=='image/webp')blob=await tryType('image/jpeg',quality);
 if(!blob)blob=await tryType('image/png');
 if(!blob)throw new Error('图片压缩失败');
 return blob;
}

async function compressProofFile(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
  throw new Error('请选择 JPG、PNG 或 WebP 格式的截图');
 }
 if(file.size>10*1024*1024)throw new Error('原始图片不能超过 10MB');
 let sourceImg=null,needRevoke=false,objUrl='';
 if(typeof createImageBitmap==='function'){
  try{sourceImg=await createImageBitmap(file);}catch{sourceImg=null;}
 }
 if(!sourceImg){
  objUrl=URL.createObjectURL(file);needRevoke=true;
  sourceImg=await new Promise((resolve,reject)=>{
   const img=new Image();
   img.onload=()=>resolve(img);
   img.onerror=()=>reject(new Error('无法解码图片，请重新选择'));
   img.src=objUrl;
  });
 }
 try{
  const w=sourceImg.width||sourceImg.naturalWidth,h=sourceImg.height||sourceImg.naturalHeight;
  if(!w||!h)throw new Error('图片尺寸无效');
  const scale=Math.min(1,1920/Math.max(w,h));
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(w*scale));
  cv.height=Math.max(1,Math.round(h*scale));
  const ctx=cv.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(sourceImg,0,0,cv.width,cv.height);
  let fullBlob=null;
  for(const q of [0.88,0.78,0.64,0.48]){
   fullBlob=await encodeCanvasBlob(cv,q);
   if(fullBlob.size<=2*1024*1024)break;
  }
  if(!fullBlob||fullBlob.size>2*1024*1024)throw new Error('压缩后图片仍超过 2MB，请缩小后重试');
  const th=document.createElement('canvas');
  const thCtx=th.getContext('2d');
  let thumbBlob=null;
  for(const edge of [640,480,320,220]){
   const ts=Math.min(1,edge/Math.max(cv.width,cv.height));
   th.width=Math.max(1,Math.round(cv.width*ts));
   th.height=Math.max(1,Math.round(cv.height*ts));
   thCtx.imageSmoothingQuality='high';
   thCtx.drawImage(cv,0,0,th.width,th.height);
   thumbBlob=await encodeCanvasBlob(th,0.8);
   if(thumbBlob.size<=150*1024)break;
  }
  if(!thumbBlob||thumbBlob.size>160*1024)throw new Error('缩略图过大，请更换图片');
  return {
   payload:{
    data:await blobToBase64(fullBlob),
    mime:fullBlob.type,
    thumbnail:await blobToBase64(thumbBlob),
    thumbMime:thumbBlob.type,
    sourceSize:file.size
   },
   previewUrl:URL.createObjectURL(thumbBlob)
  };
 }finally{
  if(typeof sourceImg?.close==='function')try{sourceImg.close();}catch{}
  if(needRevoke&&objUrl)URL.revokeObjectURL(objUrl);
 }
}

function openProofLightbox(url){
 const dlg=insightDialog('challengeZoomDialog','游玩截图预览');
 const body=dlg.querySelector('.insight-body');
 body.innerHTML=`<div class="ch-zoom-stage"><img src="${chEsc(url)}" alt="游玩结算截图"></div>`;
}

function openProofUploadDialog(ch,onSubmitted){
 if(!chState.data?.loggedIn){
  if(typeof toast==='function')toast('请先登录账号后再上传游玩截图');
  return;
 }
 const dlg=insightDialog('challengeUploadDialog','上传游玩截图 · 人工审核');
 const body=dlg.querySelector('.insight-body');
 const entries=[];
 let busy=false;
 const tierOptions=(ch.tiers||[]).map(t=>`<option value="${chEsc(t.id)}">${chEsc(t.name)} · ${chEsc(chTierConditionText(t,ch.songs))}（奖励：${chEsc(t.reward)}）</option>`).join('');
 const songNames=(ch.songs||[]).map(s=>`${s.title} [${s.diffName||CH_DIFFS[s.difficulty]||''}]`).join(' / ');
 body.innerHTML=`<form class="ch-upload-form" id="chProofForm">
  <div class="ch-upload-summary"><b>${chEsc(ch.title)}</b><br><small>指定曲目（连续完成 · 顺序不限）：${chEsc(songNames)}</small></div>
  <label class="ch-upload-field"><span>申请目标档位</span><select id="chProofTierSelect">${tierOptions}</select></label>
  <div class="ch-upload-field">
   <span>游玩结算截图（1–4 张）</span>
   <div class="ch-drop-bar">
    <span class="ch-drop-hint">支持 JPG / PNG / WebP，单张原图 ≤ 10MB</span>
    <label class="btn small ch-pick-label">＋ 选择图片<input type="file" id="chProofFileInput" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
   </div>
   <div class="ch-preview-grid" id="chProofPreviewGrid"></div>
  </div>
  <label class="ch-upload-field"><span>补充说明（选填）</span><textarea id="chProofNoteInput" rows="2" maxlength="300" placeholder="例如：已连续打完 3 首但 Recent 未刷新 / 使用线下机台拍摄结算图"></textarea></label>
  <p class="ch-upload-err" id="chProofErr" role="alert"></p>
  <div class="ch-upload-actions">
   <button type="button" class="btn small" id="chProofCancelBtn">取消</button>
   <button type="submit" class="btn small gold" id="chProofSubmitBtn">提交人工审核</button>
  </div>
 </form>`;

 const grid=body.querySelector('#chProofPreviewGrid');
 const fileInput=body.querySelector('#chProofFileInput');
 const errEl=body.querySelector('#chProofErr');
 const submitBtn=body.querySelector('#chProofSubmitBtn');
 const cancelBtn=body.querySelector('#chProofCancelBtn');
 const form=body.querySelector('#chProofForm');

 const cleanupPreviews=()=>{
  for(const e of entries)if(e.previewUrl)URL.revokeObjectURL(e.previewUrl);
  entries.length=0;
 };
 dlg.addEventListener('close',cleanupPreviews,{once:true});
 cancelBtn.onclick=()=>dlg.close();

 const paintPreviews=()=>{
  grid.innerHTML=entries.map((e,idx)=>`<div class="ch-preview-item"><img src="${chEsc(e.previewUrl)}" alt="待上传游玩截图"><button type="button" class="ch-preview-rm" data-rm="${idx}" ${busy?'disabled':''} aria-label="移除图片">×</button></div>`).join('');
  grid.querySelectorAll('[data-rm]').forEach(btn=>{
   btn.onclick=()=>{
    const [removed]=entries.splice(Number(btn.dataset.rm),1);
    if(removed?.previewUrl)URL.revokeObjectURL(removed.previewUrl);
    paintPreviews();
   };
  });
 };

 fileInput.onchange=async()=>{
  if(busy)return;
  const files=[...(fileInput.files||[])];
  fileInput.value='';
  if(!files.length)return;
  errEl.textContent='';
  if(entries.length+files.length>4){errEl.textContent='每次最多上传 4 张截图';return;}
  busy=true;fileInput.disabled=true;submitBtn.disabled=true;paintPreviews();
  try{
   for(const f of files){
    const item=await compressProofFile(f);
    entries.push(item);
    paintPreviews();
   }
  }catch(err){
   errEl.textContent=err.message||'图片处理失败';
  }finally{
   busy=false;fileInput.disabled=false;submitBtn.disabled=false;paintPreviews();
  }
 };

 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  if(!entries.length){errEl.textContent='请至少选择 1 张游玩结算截图';return;}
  busy=true;fileInput.disabled=true;submitBtn.disabled=true;errEl.textContent='';
  try{
   const uploadedIds=[];
   for(let i=0;i<entries.length;i++){
    const entry=entries[i];
    if(!entry.uploadedId){
     submitBtn.textContent=`上传中 (${i+1}/${entries.length})…`;
     const saved=await chFetchJson('/api/challenges/proof-image','POST',entry.payload);
     entry.uploadedId=saved.id;
    }
    uploadedIds.push(entry.uploadedId);
   }
   submitBtn.textContent='提交审核中…';
   await chFetchJson('/api/challenges/'+encodeURIComponent(ch.id)+'/submissions','POST',{
    targetTierId:body.querySelector('#chProofTierSelect').value,
    note:body.querySelector('#chProofNoteInput').value.trim(),
    imageIds:uploadedIds
   });
   if(typeof toast==='function')toast('游玩截图已提交，等待管理员人工审核');
   dlg.close();
   if(typeof onSubmitted==='function')await onSubmitted();
  }catch(err){
   errEl.textContent=err.message||'提交失败，请重试';
   submitBtn.textContent='提交人工审核';
  }finally{
   busy=false;fileInput.disabled=false;submitBtn.disabled=false;paintPreviews();
  }
 };
}

function renderChallengesDialogBody(dlg){
 const body=dlg.querySelector('.insight-body');
 if(!body)return;
 if(chState.loading&&!chState.data){
  body.innerHTML='<p class="ch-empty">正在读取挑战课题…</p>';
  return;
 }
 const data=chState.data||{challenges:[],summary:{total:0,activeCount:0,clearedByMe:0,pendingByMe:0},loggedIn:false};
 const sum=data.summary||{};
 if(typeof window.__updateHomeChallengeBadge==='function'){
  window.__updateHomeChallengeBadge(sum);
 }
 const filtered=(data.challenges||[]).filter(ch=>{
  if(chState.filter==='cleared')return Boolean(ch.myCompletion);
  if(chState.filter==='todo')return !ch.myCompletion&&ch.status==='active';
  return true;
 });

 const toolbarHtml=`<div class="ch-toolbar">
  <div class="ch-toolbar-left">
   <span class="ch-stat-pill">进行中 <b>${sum.activeCount||0}</b></span>
   <span class="ch-stat-pill is-done">已达成 <b>${sum.clearedByMe||0}</b></span>
   ${sum.pendingByMe?`<span class="ch-stat-pill is-pending">待审核 <b>${sum.pendingByMe}</b></span>`:''}
  </div>
  <div class="ch-toolbar-right">
   <div class="ch-filter-group" role="tablist" aria-label="课题筛选">
    ${[['all','全部'],['todo','未达成'],['cleared','已达成']].map(([k,lbl])=>`<button type="button" class="ch-filter-btn${chState.filter===k?' is-active':''}" role="tab" aria-selected="${chState.filter===k}" data-ch-filter="${k}">${lbl}</button>`).join('')}
   </div>
   <button type="button" class="btn small ch-toolbar-btn" id="chCheckRecentBtn">检测 Recent</button>
   <button type="button" class="btn small ch-toolbar-btn" id="chRefreshBtn">刷新</button>
  </div>
 </div>`;

 let listHtml='';
 if(!filtered.length){
  listHtml=`<p class="ch-empty">${(data.challenges||[]).length?'当前筛选条件下暂无课题':'暂未发布挑战课题，敬请期待管理员发布第一期课题。'}</p>`;
 }else{
  listHtml='<div class="ch-list">'+filtered.map(ch=>{
   const comp=ch.myCompletion;
   const subs=ch.mySubmissions||[];
   const hasPending=subs.some(s=>s.status==='pending');
   const songsHtml=(ch.songs||[]).map(s=>`<div class="ch-song-item"><img src="${chEsc(s.jacket||('/jacket/'+s.id+'?v=90'))}" alt="" width="38" height="38" loading="lazy"><div class="ch-song-info"><span class="ch-song-name" title="${chEsc(s.title)}">${chEsc(s.title)}</span><div class="ch-song-meta"><span class="ch-song-diff diff-${s.difficulty}">${chEsc(s.diffName||CH_DIFFS[s.difficulty]||'DIFF')} ${chEsc(s.level||'')}${s.constant!=null?' · '+Number(s.constant).toFixed(1):''}</span>${chSongReqBadgesHtml(s)}</div></div></div>`).join('');
   const tiersHtml=(ch.tiers||[]).map(t=>{
    const hit=comp&&comp.tierId===t.id;
    return `<div class="ch-tier-row${hit?' is-hit':''}">
     <span class="ch-tier-name">${chEsc(t.name)}</span>
     <span class="ch-tier-cond">${chTierConditionHtml(t,ch.songs)}</span>
     <span class="ch-tier-reward">${hit?'✓ ':''}奖励：${chEsc(t.reward)}</span>
    </div>`;
   }).join('');
   const statusBadges=[];
   if(ch.status==='paused')statusBadges.push('<span class="ch-badge is-paused">已暂停</span>');
   if(comp){
    statusBadges.push(`<span class="ch-badge is-cleared">✓ 已达成 · ${chEsc(comp.tierName)}</span>`);
   }else if(hasPending){
    statusBadges.push('<span class="ch-badge is-pending">人工审核中</span>');
   }
   statusBadges.push(`<span class="ch-badge is-count">${ch.clearedCount||0} 人达成</span>`);
   const compStrip=comp
    ?`<div class="ch-comp-strip"><span>✓ ${comp.verifiedBy==='manual_admin'?'管理员人工审核通过':'Recent 连续记录自动通过'}${comp.totalScore!=null?' · 连打总分 <b>'+Number(comp.totalScore).toLocaleString('en-US')+'</b>':''}</span><b>已获奖励：${chEsc(comp.reward)}</b></div>`
    :'';
   const subsHtml=subs.length
    ?'<div class="ch-subs-strip">'+subs.slice(0,2).map(s=>`<div class="ch-sub-row">
      <div class="ch-sub-meta">
       <span class="ch-badge is-${s.status==='approved'?'cleared':s.status==='rejected'?'rejected':'pending'}">${chEsc(CH_SUB_LABELS[s.status]||s.status)}</span>
       <span>档位：${chEsc(s.targetTierName)}</span>
       <span>${chEsc(chFmtTime(s.createdAt))}</span>
       ${s.reviewNote?`<span>审核反馈：${chEsc(s.reviewNote)}</span>`:''}
      </div>
      <div class="ch-sub-thumbs">${(s.images||[]).map(img=>`<button type="button" class="ch-thumb-btn" data-ch-preview="${chEsc(img.url)}" aria-label="查看已上传游玩截图"><img src="${chEsc(img.thumbUrl)}" alt="截图缩略图" loading="lazy"></button>`).join('')}</div>
     </div>`).join('')+'</div>'
    :'';
   const canUpload=ch.status==='active';
   const maxTierId=ch.tiers?.length?ch.tiers[ch.tiers.length-1].id:null;
   const reachedTopTier=Boolean(comp&&maxTierId&&comp.tierId===maxTierId);
   return `<article class="ch-card${comp?' is-cleared':''}" data-challenge-id="${chEsc(ch.id)}">
    <div class="ch-card-head">
     <div class="ch-card-title-group">
      <h3 class="ch-card-title">${chEsc(ch.title)}</h3>
      <span class="ch-badge is-rule">连续 ${ch.songs.length} 首 · 顺序不限</span>
     </div>
     <div class="ch-card-title-group">${statusBadges.join('')}</div>
    </div>
    ${ch.description?`<div class="ch-card-desc${window.DeepRichText?.isRichStored(ch.description)?' is-rich rte-body':''}">${window.DeepRichText?DeepRichText.renderHtml(ch.description):chEsc(ch.description)}</div>`:''}
    <div class="ch-songs-grid">${songsHtml}</div>
    <div class="ch-tiers">${tiersHtml}</div>
    ${compStrip}
    ${subsHtml}
    <div class="ch-card-foot">
     <span class="ch-foot-hint">同步成绩后自动检查最近游玩；如未识别可上传游玩截图人工审核</span>
     ${!canUpload?'<span class="ch-badge is-paused">暂不可提交</span>':reachedTopTier?'<span class="ch-badge is-cleared">✓ 已达成最高档</span>':`<button type="button" class="btn small ch-upload-trigger" data-ch-upload="${chEsc(ch.id)}">${comp?'补充截图冲更高档':'上传游玩截图'}</button>`}
    </div>
   </article>`;
  }).join('')+'</div>';
 }

 body.innerHTML=toolbarHtml+listHtml;
 window.DeepRichText?.paint(body);
 body.querySelectorAll('[data-ch-filter]').forEach(btn=>{
  btn.onclick=()=>{
   chState.filter=btn.dataset.chFilter||'all';
   renderChallengesDialogBody(dlg);
  };
 });
 const refreshBtn=body.querySelector('#chRefreshBtn');
 if(refreshBtn)refreshBtn.onclick=()=>reloadChallengesDialog(dlg);
 const checkBtn=body.querySelector('#chCheckRecentBtn');
 if(checkBtn){
  checkBtn.onclick=async()=>{
   if(!data.loggedIn){if(typeof toast==='function')toast('请先登录后再检测 Recent 游玩记录');return;}
   checkBtn.disabled=true;
   checkBtn.textContent='检测中…';
   try{
    const res=await chFetchJson('/api/challenges/check','POST',{});
    if(res.completedChallenges?.length){
     const names=res.completedChallenges.map(x=>`${x.title}（${x.tierName}）`).join('、');
     if(typeof toast==='function')toast('挑战课题达成：'+names);
     await reloadChallengesDialog(dlg);
    }else if(!res.totalRecents){
     if(typeof toast==='function')toast('当前档案暂无最近游玩（Recent）记录，请先同步或上传截图人工审核');
    }else{
     if(typeof toast==='function')toast(`已检查 ${res.totalRecents} 条 Recent 记录，暂未发现新的达标连续游玩`);
    }
   }catch(err){
    if(typeof toast==='function')toast(err.message||'检测失败，请重试');
   }finally{
    if(checkBtn.isConnected){checkBtn.disabled=false;checkBtn.textContent='检测 Recent';}
   }
  };
 }
 body.querySelectorAll('[data-ch-upload]').forEach(btn=>{
  btn.onclick=()=>{
   const ch=(data.challenges||[]).find(c=>c.id===btn.dataset.chUpload);
   if(ch)openProofUploadDialog(ch,()=>reloadChallengesDialog(dlg));
  };
 });
 body.querySelectorAll('[data-ch-preview]').forEach(btn=>{
  btn.onclick=()=>openProofLightbox(btn.dataset.chPreview);
 });
}

async function reloadChallengesDialog(dlg){
 chState.loading=true;
 if(!chState.data)renderChallengesDialogBody(dlg);
 try{
  chState.data=await chFetchJson('/api/challenges','GET');
 }catch(err){
  const body=dlg.querySelector('.insight-body');
  if(body)body.innerHTML=`<p class="ch-empty">${chEsc(err.message||'读取挑战课题失败')}</p>`;
  chState.loading=false;
  return;
 }
 chState.loading=false;
 renderChallengesDialogBody(dlg);
}

window.openChallengesDialog=async function(){
 if(typeof activityEconomyOn==='function'&&!activityEconomyOn())return;
 const dlg=insightDialog('challengesDialog','挑战课题');
 await reloadChallengesDialog(dlg);
 return dlg;
};
})();
