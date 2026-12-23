// 「定数变化」弹窗：换用另一个版本的定数后，玩家的 B30 和打过的谱面受什么影响。
// 按需分包 constant-change，与 constant-change-domain.js 一起加载。
(function(){
const PAGE_SIZE=60;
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

// 只在一个版本有定数的谱面按说法分组；摘要、标签和筛选用同一套文字。
const LABEL_TONE={'已删除':'is-down','日服已删':'is-down','新增':'is-up','重新收录':'is-up'};
const oneSided=r=>r.from===null||r.to===null;
const labelGroups=(list,relation)=>{const groups=new Map();for(const r of list)if(oneSided(r)){const name=inclusionLabel(r,relation);groups.set(name,[...(groups.get(name)||[]),r]);}return groups;};
const statusHtml=(r,relation)=>{if(!oneSided(r))return r.delta?deltaHtml(r.delta,1):'';const name=inclusionLabel(r,relation);return `<em class="ccg-delta ${LABEL_TONE[name]||'is-same'}">${name}</em>`;};
// 从旧版本看到新版本才说「改了、升、降」，否则只说两边哪个高。
const changeText=(list,{order,to})=>{
 const changed=list.filter(r=>r.delta),up=changed.filter(r=>r.delta>0).length,down=changed.length-up;
 if(!changed.length)return [order>0?'没有谱面改定数':'定数都相同'];
 return order>0?[`${changed.length} 张改了定数：${[up&&`升 ${up} 张`,down&&`降 ${down} 张`].filter(Boolean).join('，')}`]
  :[`${changed.length} 张定数不同`,to+[up&&`更高 ${up} 张`,down&&`更低 ${down} 张`].filter(Boolean).join('，')];
};
const groupsHtml=(groups,songs)=>groups.size?`<div class="ccg-groups">${[...groups].map(([name,list])=>`<span>${name} <b>${list.length}</b> 张${songs?`<i>（${new Set(list.map(r=>r.id)).size} 首）</i>`:''}</span>`).join('')}</div>`:'';
const summaryHtml=(list,relation,{groups=labelGroups(list,relation),songs=false,details=''}={})=>`<section class="ccg-summary"><div class="ccg-headline">${changeText(list,relation).map(t=>`<span>${t}</span>`).join('')}</div>${groupsHtml(groups,songs)}${details}</section>`;

function rowHtml(r,relation,openable,last){
 const tag=openable?'button':'div',a=r.from??r.to,b=r.to??r.from,ratingA=r.ratingFrom??r.ratingTo,ratingB=r.ratingTo??r.ratingFrom;
 return `<li><${tag} class="ccg-row"${openable?` type="button" data-chart="${r.key}"`:''}>
  <img src="/jacket/${r.id}?v=90" width="40" height="40" loading="lazy" decoding="async" alt="">
  <span class="ccg-song"><b${songTitleLangAttr200(r.title)}>${esc(r.title)}</b><small><i class="ccg-diff diff-${r.level_index}">${DIFF_SHORT[r.level_index]} ${esc(r.level||'')}</i>${r.score===null?(r.played?'分数未知':'未游玩'):r.score.toLocaleString()}</small></span>
  <span class="ccg-constant"><span>${arrow(constant(a),constant(b),true)}</span>${statusHtml(r,relation)}</span>
  <span class="ccg-rating">${Number.isFinite(ratingA)?`<small>Rating</small><span>${arrow(fixed(ratingA),fixed(ratingB))}</span>`:''}</span>
  <span class="ccg-last">${last}</span>
 </${tag}></li>`;
}
const listHead=last=>`<div class="ccg-head" aria-hidden="true"><span>曲目</span><span>定数</span><span>单曲 Rating</span><span>${last}</span></div>`;
const rankHtml=r=>r.rankFrom===null?`<b>进 B30</b> #${r.rankTo}`:r.rankTo===null?`#${r.rankFrom} → <b>掉出 B30</b>`:arrow('#'+r.rankFrom,'#'+r.rankTo);

// 左右对照的一格。同一张谱面在两边用同一种底色：升、进榜为绿，降、掉出为红。
function cellHtml(r,relation,side,openable){
 const tag=openable?'button':'div',rank=side==='from'?r.rankFrom:r.rankTo,moved=r.delta&&r.rankFrom&&r.rankTo?r.rankFrom-r.rankTo:0;
 const label=r.rankTo===null&&r.to===null&&r.toStatus!=='missing'?inclusionLabel(r,relation):'';
 const mark=r.rankTo===null?(!label?'掉出':LABEL_TONE[label]==='is-down'?'已删':'未收'):side==='from'?'':r.rankFrom===null?'进榜':moved?(moved>0?'↑':'↓')+Math.abs(moved):'';
 const tone=r.rankTo===null||(r.rankFrom!==null&&r.delta<0)?'is-down':r.rankFrom===null||r.delta>0?'is-up':'';
 return `<li><${tag} class="ccg-cell ${tone}"${openable?` type="button" data-chart="${r.key}"`:''}>
  <span class="ccg-rank">${rank}${mark?`<em${label?` title="${label}"`:''}>${mark}</em>`:''}</span>
  <img src="/jacket/${r.id}?v=90" width="32" height="32" loading="lazy" decoding="async" alt="">
  <span class="ccg-cell-song"><b${songTitleLangAttr200(r.title)}>${esc(r.title)}</b><small><i class="ccg-diff diff-${r.level_index}"><span>${DIFF_SHORT[r.level_index]} </span>${constant(side==='from'?r.from:r.to??r.from)}</i>${fixed(side==='from'?r.ratingFrom:r.ratingTo)}</small></span>
 </${tag}></li>`;
}

// 两种 B30 的展示相同，只是选谱面的范围不同。没改定数的谱面也可能因为别的谱面升降或删除而进出 B30。
function renderB30(host,{from,to,rows},note,scopes,relation,openChart){
 const a=opFixed(from,4),b=opFixed(to,4),affected=rows.filter(r=>r.delta||oneSided(r)||r.rankFrom===null||r.rankTo===null);
 const side=(name,list,key)=>`<section><h3>${esc(label(name))}</h3><ol>${list.map(r=>cellHtml(r,relation,key,openChart.has(r.key))).join('')}</ol></section>`;
 host.innerHTML=summaryHtml(rows,relation,{details:`<div class="ccg-mean">B30 均分 <span>${arrow(a,b)}</span>${deltaHtml(b-a,4)}</div><div class="ccg-note">${note}</div>`})
  +(affected.length?`${listHead('B30 排名')}<ul class="ccg-list">${affected.map(r=>rowHtml(r,relation,openChart.has(r.key),rankHtml(r))).join('')}</ul>`:'')
  +`<div class="ccg-compare">${side(scopes.before.selectedVersion,rows.filter(r=>r.rankFrom!==null).sort((x,y)=>x.rankFrom-y.rankFrom),'from')}${side(scopes.after.selectedVersion,rows.filter(r=>r.rankTo!==null),'to')}</div>`;
}

function renderSongs(host,result,relation,openChart){
 const changes=[...result.changes].sort((a,b)=>(b.to??b.from)-(a.to??a.from)||Math.abs(b.delta)-Math.abs(a.delta)||a.id-b.id||a.level_index-b.level_index);
 if(!changes.length){host.innerHTML='<div class="ccg-empty">两个版本的曲目和定数完全相同</div>';return;}
 const played=changes.filter(r=>r.played).length,groups=labelGroups(changes,relation);
 const kinds=new Map([[relation.order>0?'定数升':relation.to+'更高',changes.filter(r=>r.delta>0)],[relation.order>0?'定数降':relation.to+'更低',changes.filter(r=>r.delta<0)],...groups]);
 const levels=[...new Set(changes.map(r=>String(r.level||'')).filter(Boolean))].sort((a,b)=>parseFloat(b)-parseFloat(a)||b.length-a.length);
 const filter={scope:played?'played':'all',kind:'',level:'',diffs:'',limit:PAGE_SIZE};
 const option=(value,text)=>`<option value="${esc(value)}">${esc(text)}</option>`;
 host.innerHTML=`${summaryHtml(changes,relation,{groups,songs:true})}
 <div class="ccg-filters">
  <div class="ccg-scope" role="group" aria-label="谱面范围">
   <button type="button" data-scope="played"${played?'':' disabled'}>打过的 ${played}</button><button type="button" data-scope="all">全部 ${changes.length}</button>
  </div>
  <select data-filter="kind" aria-label="变化">${option('','全部变化')}${[...kinds].filter(([,list])=>list.length).map(([name])=>option(name,name)).join('')}</select>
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
  const hits=changes.filter(r=>(filter.scope==='all'||r.played)&&(!filter.kind||kinds.get(filter.kind).includes(r))&&(!filter.level||r.level===filter.level)&&(!diffs||diffs.includes(r.level_index)));
  host.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===filter.scope)));
  list.innerHTML=hits.slice(0,filter.limit).map(r=>rowHtml(r,relation,openChart.has(r.key),opHtml(r))).join('')||'<li class="ccg-empty">没有符合条件的谱面</li>';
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

// 曲目和定数的资料来自哪边。
function sourceNote(relation,{region,changes,includeDeleted}){
 if(relation.inferred)return '按日服资料推算，不代表国服实际收录';
 if(region==='jp')return includeDeleted?'按各版本当时的曲目比较，不含更早删除的歌':'';
 if(relation.chinese)return '';
 if(!relation.cross)return `只列${region==='cn'?'国服':'国际服'}曲库里的歌，删歌和定数以日服为准`;
 if(relation.order>0&&relation.to==='日服')return '删歌和定数以日服为准，国服换代时可能不同';
 return changes.some(r=>oneSided(r)&&inclusionLabel(r,relation).endsWith('未收录'))?'两服更新进度不同，未收录不代表已删除':'';
}

// 三种看法：两种 B30 口径和歌曲列表。没有成绩时只有歌曲列表。
function renderResult(host,result,scopes,openChart,state){
 const {before,after}=scopes,scored=result.allB30.from!==null,relation=versionRelation(before.selectedVersion,after.selectedVersion,result.region);
 // 目标版本的新曲在原版本里都还没有时，原版本的歌换代后全部算旧曲。
 const nextGeneration=relation.order>0&&!after.legacy&&!before.legacy&&Math.min(...after.newVersions)>before.version;
 const note=sourceNote(relation,result),formula=result.sameRating?'':'，两边 Rating 算法不同';
 const views=[
  scored&&['all','全部 B30',panel=>renderB30(panel,result.allB30,'不分新旧曲取前 30 张'+(nextGeneration?'，换代后按这个算':'')+formula,scopes,relation,openChart)],
  scored&&result.versionB30&&['version','版本 B30',panel=>renderB30(panel,result.versionB30,`只算旧曲，不含 ${esc(before.newLabel)} 的新曲`+formula,scopes,relation,openChart)],
  ['songs','歌曲列表',panel=>renderSongs(panel,result,relation,openChart)]
 ].filter(Boolean);
 host.innerHTML=`${views.length>1?`<div class="ccg-views" role="group" aria-label="查看方式">${views.map(([id,name])=>`<button type="button" data-view="${id}">${name}</button>`).join('')}</div>`:''}
 <div class="ccg-panel"></div>
 ${note?`<div class="ccg-note">${note}</div>`:''}`;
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
 const state={view:'all'};
 [before.value,after.value]=defaultVersions().map(String);
 const compare=async()=>{
  const id=++requestId,region=libraryRegion,context=analysisContextKey(),scopes={before:ratingScope(region,Number(before.value)),after:ratingScope(region,Number(after.value))};
  const stale=()=>id!==requestId||!dialog.open;
  host.setAttribute('aria-busy','true');
  try{
   const [a,b,deleted]=await Promise.all([fetchQueryCatalog(region,scopes.before.selectedVersion),fetchQueryCatalog(region,scopes.after.selectedVersion),api('/api/deleted-songs')]);
   if(stale())return;
   if(context!==analysisContextKey())return compare();
   const result={...compareVersionImpact(a,b,new Set(deleted.songs.map(s=>Number(s.id))),effectiveScores(),preferences(),scopes),region:catalogBaseRegion(a),includeDeleted:region==='jp_all'};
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
