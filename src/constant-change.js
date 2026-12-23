// 「定数变化」弹窗：换用另一个版本的定数后，玩家的 Rating、OP 和每张谱面怎么变。
// 按需分包 constant-change，与 constant-change-domain.js 一起加载。
(function(){
const PAGE_SIZE=60,MISSING_LIMIT=80;
const DIFF_SHORT=['BAS','ADV','EXP','MAS','ULT'];
const DIFF_FILTERS=[['','全部难度'],['3,4','MAS＋ULT'],['2,3,4','EXP 以上'],['4','ULTIMA'],['3','MASTER'],['2','EXPERT'],['1','ADVANCED'],['0','BASIC']];
let requestId=0;

const label=v=>gameVersionLabel(v);
const constant=c=>Number(c).toFixed(1);
const signed=(n,digits)=>{const text=n.toFixed(digits);return Number(text)===0?'':(n>0?'+':'−')+text.replace('-','');};
const tone=text=>!text?'is-same':text.startsWith('+')?'is-up':'is-down';
const deltaHtml=(n,digits)=>{const text=signed(n,digits);return `<em class="ccg-delta ${tone(text)}">${text||'不变'}</em>`;};

// 默认从当前定数版本比到最新版本；已经在最新版本时，与上一代比较。
function defaultVersions(){
 const latest=defaultConstantVersion('jp');
 if(constantVersion!==latest)return [constantVersion,latest];
 const line=CONSTANT_VERSIONS.filter(v=>!v.baseVersion).map(v=>v.version).sort((a,b)=>a-b);
 return [line[line.indexOf(latest)-1],latest];
}

// 打过的排在前面，其中计入 B50 的最先，再按定数变动的大小。
function sortedChanges(changes){
 const rank=r=>r.slotFrom||r.slotTo?0:r.played?1:2;
 return [...changes].sort((a,b)=>rank(a)-rank(b)||Math.abs(b.delta)-Math.abs(a.delta)||b.to-a.to||a.id-b.id||a.level_index-b.level_index);
}

function summaryHtml(result,scopes){
 const {from,to,target}=result,pool=from.rating.legacy?'B30 平均':'Rating';
 const stat=(name,value)=>`<div><dt>${name}</dt><dd>${value}</dd></div>`;
 const rating=result.ratingDelta===null?'':stat(pool,`<span>${fixed(from.rating.value)} → ${fixed(to.rating.value)}</span>${deltaHtml(result.ratingDelta,4)}`);
 const op=result.ratingDelta===null?'':stat('玩家 OP',deltaHtml(result.opDelta,3));
 return `<section class="ccg-summary"><dl class="ccg-stats">${rating}${op}${stat('理论 OP',deltaHtml(result.maxDelta,3))}</dl>${poolNoteHtml(result,scopes.after)}</section>`;
}

// 换代还会重新划分 B30 / N20，这和定数改动是两回事，单独说明。
function poolNoteHtml({from,to,target:{rating}},scope){
 if(rating.value===null||rating.value===to.rating.value)return '';
 const name=esc(label(scope.selectedVersion)),value=`<b>${fixed(rating.value)}</b>`;
 if(rating.legacy)return `<div class="ccg-note">按 ${name} 的旧规则只算 B30，平均 ${value}。</div>`;
 if(!rating.newCount&&from.rating.newCount)return `<div class="ccg-note">如果同时按 ${name} 重新划分新旧曲，N20 会清空，Rating 从 ${value} 重新累积。</div>`;
 return `<div class="ccg-note">如果同时按 ${name} 重新划分新旧曲，Rating 为 ${value}${rating.newCount<20?`，N20 只有 ${rating.newCount}/20 首`:''}。</div>`;
}

function missingHtml(charts,version,known){
 if(!charts.length)return '';
 const songs=new Map();
 for(const c of charts){const s=songs.get(c.id)||{title:c.title,diffs:[]};s.diffs.push(c.level_index);songs.set(c.id,s);}
 const total=new Map();
 for(const c of known)total.set(c.id,(total.get(c.id)||0)+1);
 const names=[...songs].slice(0,MISSING_LIMIT).map(([id,s])=>`<li${songTitleLangAttr200(s.title)}>${esc(s.title)}${s.diffs.length<total.get(id)?`（${s.diffs.map(d=>DIFF_SHORT[d]).join(' / ')}）`:''}</li>`).join('');
 return `<details class="ccg-missing"><summary>只在 ${esc(label(version))} 有定数：${songs.size} 首，未参与比较</summary><ul>${names}</ul>${songs.size>MISSING_LIMIT?`<div>仅列出前 ${MISSING_LIMIT} 首</div>`:''}</details>`;
}

function rowHtml(r,openable){
 const slot=r.slotFrom===r.slotTo?r.slotTo:r.slotTo?'进 '+r.slotTo:'掉出 '+r.slotFrom;
 const played=Number.isFinite(r.ratingFrom)&&Number.isFinite(r.ratingTo);
 const op=r.opDelta===null?'':signed(r.opDelta,3);
 const tag=openable?'button':'div';
 return `<li><${tag} class="ccg-row"${openable?` type="button" data-chart="${r.key}"`:''}>
  <img src="/jacket/${r.id}?v=90" width="40" height="40" loading="lazy" decoding="async" alt="">
  <span class="ccg-song"><b${songTitleLangAttr200(r.title)}>${esc(r.title)}</b><small><i class="ccg-diff diff-${r.level_index}">${DIFF_SHORT[r.level_index]} ${esc(r.level||'')}</i>${r.score===null?(r.played?'分数未知':'未游玩'):r.score.toLocaleString()}</small></span>
  <span class="ccg-constant"><span>${constant(r.from)} → <b>${constant(r.to)}</b></span>${deltaHtml(r.delta,1)}</span>
  <span class="ccg-rating">${played?`<small>Rating</small><span>${fixed(r.ratingFrom)} → ${fixed(r.ratingTo)}</span>${slot?`<i class="ccg-slot">${slot}</i>`:''}`:''}</span>
  <span class="ccg-op">${op?`<small>OP</small>${deltaHtml(r.opDelta,3)}`:''}</span>
 </${tag}></li>`;
}

function renderResult(host,result,scopes,openChart){
 const changes=sortedChanges(result.changes),played=changes.filter(r=>r.played).length;
 const levels=[...new Set(changes.map(r=>String(r.level||'')).filter(Boolean))].sort((a,b)=>parseFloat(b)-parseFloat(a)||b.length-a.length);
 const view={scope:played?'played':'all',direction:'',level:'',diffs:'',limit:PAGE_SIZE};
 const option=(value,text)=>`<option value="${esc(value)}">${esc(text)}</option>`;
 const missing=missingHtml(result.onlyBefore,scopes.before.selectedVersion,[...result.from.rows.values()].filter(r=>Number.isFinite(r.constant)))
  +missingHtml(result.onlyAfter,scopes.after.selectedVersion,[...result.target.rows.values()].filter(r=>Number.isFinite(r.constant)));
 if(!changes.length){
  host.innerHTML=summaryHtml(result,scopes)+'<div class="ccg-empty">两个版本的定数完全相同</div>'+missing;
  return;
 }
 host.innerHTML=`${summaryHtml(result,scopes)}
 <div class="ccg-filters">
  <div class="ccg-scope" role="group" aria-label="谱面范围">
   <button type="button" data-scope="played"${played?'':' disabled'}>打过的 ${played}</button><button type="button" data-scope="all">全部 ${changes.length}</button>
  </div>
  <select data-filter="direction" aria-label="升降">${option('','升和降')}${option('up','只看升')}${option('down','只看降')}</select>
  <select data-filter="level" aria-label="等级">${option('','全部等级')}${levels.map(l=>option(l,'Lv. '+l)).join('')}</select>
  <select data-filter="diffs" aria-label="难度">${DIFF_FILTERS.map(([v,t])=>option(v,t)).join('')}</select>
 </div>
 <div class="ccg-head" aria-hidden="true"><span>曲目</span><span>定数</span><span>单曲 Rating</span><span>玩家 OP</span></div>
 <ul class="ccg-list"></ul>
 <button type="button" class="ccg-more" hidden></button>
 ${missing}`;
 const list=host.querySelector('.ccg-list'),head=host.querySelector('.ccg-head'),more=host.querySelector('.ccg-more');
 const draw=()=>{
  const diffs=view.diffs&&view.diffs.split(',').map(Number);
  const hits=changes.filter(r=>(view.scope==='all'||r.played)&&(!view.direction||(r.delta>0)===(view.direction==='up'))&&(!view.level||r.level===view.level)&&(!diffs||diffs.includes(r.level_index)));
  host.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===view.scope)));
  list.innerHTML=hits.slice(0,view.limit).map(r=>rowHtml(r,openChart.has(r.key))).join('')||'<li class="ccg-empty">没有符合条件的谱面</li>';
  head.hidden=!hits.length;
  more.hidden=hits.length<=view.limit;
  more.textContent=`再显示 ${Math.min(PAGE_SIZE,hits.length-view.limit)} 张（剩余 ${hits.length-view.limit}）`;
 };
 const change=patch=>{Object.assign(view,{limit:PAGE_SIZE},patch);draw();};
 host.querySelectorAll('[data-scope]').forEach(b=>{b.onclick=()=>change({scope:b.dataset.scope});});
 host.querySelectorAll('[data-filter]').forEach(s=>{s.onchange=()=>change({[s.dataset.filter]:s.value});});
 more.onclick=()=>{view.limit+=PAGE_SIZE;draw();};
 list.onclick=e=>{const b=e.target.closest('[data-chart]');if(b)openChart.open(b.dataset.chart);};
 draw();
}

async function openVersionImpact(){
 const dialog=insightDialog('versionImpactDialog','定数变化'),body=dialog.querySelector('.insight-body');
 body.classList.add('ccg-body');
 const options=constantVersionOptionsHtml216();
 body.innerHTML=`<div class="ccg-toolbar">
  <div class="ccg-versions"><select data-version="before" aria-label="原版本">${options}</select><span aria-hidden="true">→</span><select data-version="after" aria-label="目标版本">${options}</select></div>
  <span class="ccg-status" role="status"></span>
 </div>
 <div class="ccg-result"></div>`;
 const before=body.querySelector('[data-version="before"]'),after=body.querySelector('[data-version="after"]');
 const status=body.querySelector('.ccg-status'),host=body.querySelector('.ccg-result');
 [before.value,after.value]=defaultVersions().map(String);
 const compare=async()=>{
  const id=++requestId,region=libraryRegion,context=analysisContextKey(),scopes={before:ratingScope(region,Number(before.value)),after:ratingScope(region,Number(after.value))};
  const stale=()=>id!==requestId||!dialog.open;
  status.textContent='正在比较…';host.setAttribute('aria-busy','true');
  try{
   const [a,b]=await Promise.all([fetchQueryCatalog(region,scopes.before.selectedVersion),fetchQueryCatalog(region,scopes.after.selectedVersion)]);
   if(stale())return;
   if(context!==analysisContextKey())return compare();
   const result=compareVersionImpact(a,b,effectiveScores(),preferences(),scopes);
   const charts=new Map(analysisRows().map(r=>[chartKey(r),r]));
   renderResult(host,result,scopes,{has:k=>charts.has(k),open:k=>detail(charts.get(k))});
   const up=result.changes.filter(r=>r.delta>0).length;
   status.textContent=`${regionDisplayLabel164(region)}曲库 · 升 ${up} 张 · 降 ${result.changes.length-up} 张`;
  }catch(error){
   console.error(error);
   if(stale())return;
   status.textContent='';
   host.innerHTML='<div class="ccg-empty" role="alert"><div></div><button type="button" class="ccg-more">重试</button></div>';
   host.querySelector('[role="alert"] > div').textContent=friendlyErrorMessage(error,'定数资料加载失败，请稍后重试');
   host.querySelector('button').onclick=compare;
  }finally{if(id===requestId)host.removeAttribute('aria-busy');}
 };
 before.onchange=after.onchange=compare;
 await compare();
}
window.openVersionImpact=openVersionImpact;
})();
