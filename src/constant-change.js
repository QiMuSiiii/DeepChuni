// 「定数变化」弹窗：换用另一个版本的定数后，玩家的 B30 和打过的谱面受什么影响。
// 按需分包 constant-change，与 constant-change-domain.js 一起加载。
(function(){
const PAGE_SIZE=60,MISSING_LIMIT=80;
const DIFF_SHORT=['BAS','ADV','EXP','MAS','ULT'];
const DIFF_FILTERS=[['','全部难度'],['3,4','MAS＋ULT'],['2,3,4','EXP 以上'],['4','ULTIMA'],['3','MASTER'],['2','EXPERT'],['1','ADVANCED'],['0','BASIC']];
let requestId=0;

const label=v=>gameVersionLabel(v);
const constant=c=>Number(c).toFixed(1);
const arrow=(a,b,strong)=>a===b?a:`${a} → ${strong?`<b>${b}</b>`:b}`;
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

const changeText=list=>{if(!list.length)return '没有谱面改定数';const up=list.filter(r=>r.delta>0).length,down=list.filter(r=>r.delta<0).length;return `${list.length} 张改了定数：${[up&&`升 ${up} 张`,down&&`降 ${down} 张`].filter(Boolean).join('，')}`;};

function missingHtml(songs,version){
 if(!songs.length)return '';
 const names=songs.slice(0,MISSING_LIMIT).map(s=>`<li${songTitleLangAttr200(s.title)}>${esc(s.title)}${s.partial?`（${s.diffs.map(d=>DIFF_SHORT[d]).join(' / ')}）`:''}</li>`).join('');
 return `<details class="ccg-missing"><summary>只在 ${esc(label(version))} 有定数：${songs.length} 首，未参与比较</summary><ul>${names}</ul>${songs.length>MISSING_LIMIT?`<div>仅列出前 ${MISSING_LIMIT} 首</div>`:''}</details>`;
}

function rowHtml(r,openable,last){
 const played=Number.isFinite(r.ratingFrom)&&Number.isFinite(r.ratingTo);
 const tag=openable?'button':'div';
 return `<li><${tag} class="ccg-row"${openable?` type="button" data-chart="${r.key}"`:''}>
  <img src="/jacket/${r.id}?v=90" width="40" height="40" loading="lazy" decoding="async" alt="">
  <span class="ccg-song"><b${songTitleLangAttr200(r.title)}>${esc(r.title)}</b><small><i class="ccg-diff diff-${r.level_index}">${DIFF_SHORT[r.level_index]} ${esc(r.level||'')}</i>${r.score===null?(r.played?'分数未知':'未游玩'):r.score.toLocaleString()}</small></span>
  <span class="ccg-constant"><span>${arrow(constant(r.from),constant(r.to),true)}</span>${r.delta?deltaHtml(r.delta,1):''}</span>
  <span class="ccg-rating">${played?`<small>Rating</small><span>${arrow(fixed(r.ratingFrom),fixed(r.ratingTo))}</span>`:''}</span>
  <span class="ccg-last">${last}</span>
 </${tag}></li>`;
}
const listHead=last=>`<div class="ccg-head" aria-hidden="true"><span>曲目</span><span>定数</span><span>单曲 Rating</span><span>${last}</span></div>`;
const summaryHtml=(headline,details)=>`<section class="ccg-summary"><div class="ccg-headline">${headline}</div>${details}</section>`;

const rankHtml=r=>r.rankFrom===null?`<b>进 B30</b> #${r.rankTo}`:r.rankTo===null?`#${r.rankFrom} → <b>掉出 B30</b>`:arrow('#'+r.rankFrom,'#'+r.rankTo);

// 两种 B30 的展示相同，只是选谱面的范围不同。没改定数的谱面也可能因为别的谱面升降而进出 B30，算在「有变化的」里。
function renderB30(host,{from,to,rows},note,openChart,state){
 const a=opFixed(from,4),b=opFixed(to,4),affected=rows.filter(r=>r.delta||r.rankFrom===null||r.rankTo===null);
 host.innerHTML=summaryHtml(changeText(rows.filter(r=>r.delta)),`<div class="ccg-mean">B30 均分 <span>${arrow(a,b)}</span>${deltaHtml(b-a,4)}</div><div class="ccg-note">${note}</div>`)
  +`<div class="ccg-filters"><div class="ccg-scope" role="group" aria-label="列出的谱面"><button type="button" data-list="changed"${affected.length?'':' disabled'}>有变化的 ${affected.length}</button><button type="button" data-list="full">完整 B30</button></div></div>
 ${listHead('B30 排名')}<ul class="ccg-list"></ul>`;
 const draw=()=>{
  const full=state.fullB30||!affected.length;
  host.querySelectorAll('[data-list]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.list==='full')===full)));
  host.querySelector('.ccg-list').innerHTML=(full?rows:affected).map(r=>rowHtml(r,openChart.has(r.key),rankHtml(r))).join('');
 };
 host.querySelectorAll('[data-list]').forEach(b=>{b.onclick=()=>{state.fullB30=b.dataset.list==='full';draw();};});
 draw();
}

function renderSongs(host,result,openChart){
 const changes=[...result.changes].sort((a,b)=>b.to-a.to||Math.abs(b.delta)-Math.abs(a.delta)||a.id-b.id||a.level_index-b.level_index);
 if(!changes.length){host.innerHTML='<div class="ccg-empty">两个版本的定数完全相同</div>';return;}
 const played=changes.filter(r=>r.played).length;
 const levels=[...new Set(changes.map(r=>String(r.level||'')).filter(Boolean))].sort((a,b)=>parseFloat(b)-parseFloat(a)||b.length-a.length);
 const filter={scope:played?'played':'all',direction:'',level:'',diffs:'',limit:PAGE_SIZE};
 const option=(value,text)=>`<option value="${esc(value)}">${esc(text)}</option>`;
 host.innerHTML=`${summaryHtml(changeText(changes),'')}
 <div class="ccg-filters">
  <div class="ccg-scope" role="group" aria-label="谱面范围">
   <button type="button" data-scope="played"${played?'':' disabled'}>打过的 ${played}</button><button type="button" data-scope="all">全部 ${changes.length}</button>
  </div>
  <select data-filter="direction" aria-label="升降">${option('','升和降')}${option('up','只看升')}${option('down','只看降')}</select>
  <select data-filter="level" aria-label="等级">${option('','全部等级')}${levels.map(l=>option(l,'Lv. '+l)).join('')}</select>
  <select data-filter="diffs" aria-label="难度">${DIFF_FILTERS.map(([v,t])=>option(v,t)).join('')}</select>
 </div>
 ${listHead('玩家 OP')}
 <ul class="ccg-list"></ul>
 <button type="button" class="ccg-more" hidden></button>`;
 const list=host.querySelector('.ccg-list'),head=host.querySelector('.ccg-head'),more=host.querySelector('.ccg-more');
 const opHtml=r=>r.opDelta!==null&&signed(r.opDelta,3)?`<small>OP</small>${deltaHtml(r.opDelta,3)}`:'';
 const draw=()=>{
  const diffs=filter.diffs&&filter.diffs.split(',').map(Number);
  const hits=changes.filter(r=>(filter.scope==='all'||r.played)&&(!filter.direction||(r.delta>0)===(filter.direction==='up'))&&(!filter.level||r.level===filter.level)&&(!diffs||diffs.includes(r.level_index)));
  host.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===filter.scope)));
  list.innerHTML=hits.slice(0,filter.limit).map(r=>rowHtml(r,openChart.has(r.key),opHtml(r))).join('')||'<li class="ccg-empty">没有符合条件的谱面</li>';
  head.hidden=!hits.length;
  more.hidden=hits.length<=filter.limit;
  more.textContent=`再显示 ${Math.min(PAGE_SIZE,hits.length-filter.limit)} 张（剩余 ${hits.length-filter.limit}）`;
 };
 const change=patch=>{Object.assign(filter,{limit:PAGE_SIZE},patch);draw();};
 host.querySelectorAll('[data-scope]').forEach(b=>{b.onclick=()=>change({scope:b.dataset.scope});});
 host.querySelectorAll('[data-filter]').forEach(s=>{s.onchange=()=>change({[s.dataset.filter]:s.value});});
 more.onclick=()=>{filter.limit+=PAGE_SIZE;draw();};
 draw();
}

// 三种看法：两种 B30 口径和歌曲列表。没有成绩时只有歌曲列表。
function renderResult(host,result,scopes,openChart,state){
 const {before,after}=scopes,scored=result.allB30.from!==null;
 // 目标版本的新曲在原版本里都还没有时，原版本的歌换代后全部算旧曲。
 const nextGeneration=!after.legacy&&!before.legacy&&Math.min(...after.newVersions)>before.version;
 const views=[
  scored&&['all','全部 B30',panel=>renderB30(panel,result.allB30,'不分新旧曲取前 30 张'+(nextGeneration?'，换代后按这个算':''),openChart,state)],
  scored&&result.versionB30&&['version','版本 B30',panel=>renderB30(panel,result.versionB30,`只算旧曲，不含 ${esc(before.newLabel)} 的新曲`,openChart,state)],
  ['songs','歌曲列表',panel=>renderSongs(panel,result,openChart)]
 ].filter(Boolean);
 host.innerHTML=`${views.length>1?`<div class="ccg-views" role="group" aria-label="查看方式">${views.map(([id,name])=>`<button type="button" data-view="${id}">${name}</button>`).join('')}</div>`:''}
 <div class="ccg-panel"></div>
 ${missingHtml(result.onlyBefore,before.selectedVersion)}${missingHtml(result.onlyAfter,after.selectedVersion)}`;
 const panel=host.querySelector('.ccg-panel');
 const show=id=>{
  const [current,,render]=views.find(v=>v[0]===id)||views[0];
  host.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===current)));
  render(panel);
  host.closest('.ccg-body').scrollTop=0;
 };
 host.querySelectorAll('[data-view]').forEach(b=>{b.onclick=()=>show(state.view=b.dataset.view);});
 panel.onclick=e=>{const b=e.target.closest('[data-chart]');if(b)openChart.open(b.dataset.chart);};
 show(state.view);
}

async function openVersionImpact(){
 const dialog=insightDialog('versionImpactDialog','定数变化'),body=dialog.querySelector('.insight-body');
 body.classList.add('ccg-body');
 const options=constantVersionOptionsHtml216();
 body.innerHTML=`<div class="ccg-versions"><select data-version="before" aria-label="原版本">${options}</select><span aria-hidden="true">→</span><select data-version="after" aria-label="目标版本">${options}</select></div>
 <div class="ccg-result"><div class="ccg-empty">正在比较…</div></div>`;
 const before=body.querySelector('[data-version="before"]'),after=body.querySelector('[data-version="after"]');
 const host=body.querySelector('.ccg-result');
 const state={view:'all',fullB30:false};
 [before.value,after.value]=defaultVersions().map(String);
 const compare=async()=>{
  const id=++requestId,region=libraryRegion,context=analysisContextKey(),scopes={before:ratingScope(region,Number(before.value)),after:ratingScope(region,Number(after.value))};
  const stale=()=>id!==requestId||!dialog.open;
  host.setAttribute('aria-busy','true');
  try{
   const [a,b]=await Promise.all([fetchQueryCatalog(region,scopes.before.selectedVersion),fetchQueryCatalog(region,scopes.after.selectedVersion)]);
   if(stale())return;
   if(context!==analysisContextKey())return compare();
   const result=compareVersionImpact(a,b,effectiveScores(),preferences(),scopes.before);
   const charts=new Map(analysisRows().map(r=>[chartKey(r),r]));
   renderResult(host,result,scopes,{has:k=>charts.has(k),open:k=>detail(charts.get(k))},state);
  }catch(error){
   console.error(error);
   if(stale())return;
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
