import {LEVEL_CHIPS,catalogProgress,filterAndSortCatalog,searchIndex} from '../core/catalog-filter.mjs';
import {rankedSearch,siteMode} from './site.mjs';

const ROW_H=50,OVERSCAN=8;
const count=n=>n.toLocaleString('en-US');
const states={unfinished:'未标记完',complete:'已标记完',unknown:'进度未知'};
async function progressSnapshot(controller){
  const timer=setTimeout(()=>controller.abort(),4000);
  try{
    const res=await fetch('/api/motion-labels/progress',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
    if(res.ok)return await res.json();
  }catch{/* Older servers and unavailable snapshots must not block editing. */}
  finally{clearTimeout(timer)}
  return null;
}
function cell(text,cls){
  const span=document.createElement('span');
  span.className=cls;span.textContent=text;return span;
}
// Scope counts to one opening of the online picker. No names or note data
// are requested. Recycled virtual rows always read from their current key.
function catalogCoverage(dialog,rows){
  const cache=new Map();
  let timer,active;
  const ref=t=>t?.geometrySha256?t.chartKey+'.'+t.geometrySha256:null;
  function paint(btn){
    if(!btn.track)return;
    const id=ref(btn.track),badge=btn.lastElementChild,counts=cache.get(id);
    const origin=btn.children[3];
    origin.textContent=btn.track.hybrid?'V4-R1':'原预填';
    origin.title='未标记的音符使用预填手法';
    if(!id||counts===null){badge.textContent='标记暂不可用';return}
    if(!counts){badge.textContent='正在读取标记';return}
    const {mine,others,signedIn}=counts;
    if(!mine&&!others){badge.textContent='尚未标记';return}
    origin.textContent=mine?'个人':'共享';
    origin.title='优先使用个人标记，其次为共享手法，剩余音符使用预填';
    badge.replaceChildren();
    if(signedIn)badge.append(cell('我已标记 '+mine+' 节','coverage-mine'));
    badge.append(cell('他人已标记 '+others+' 节','coverage-others'));
  }
  async function load(){
    if(!dialog.open)return;
    const ids=Array.from(rows.children,b=>ref(b.track)).filter(id=>id&&!cache.has(id)).slice(0,80);
    // An old search should not block coverage for an unrelated set of rows.
    if(active){
      if(ids.some(id=>active.ids.has(id)))return;
      active.controller.abort();active=null;
    }
    if(!ids.length)return;
    const task=active={controller:new AbortController(),ids:new Set(ids)};
    try{
      const res=await fetch('/api/motion-labels/catalog?charts='+ids.join(','),{
        credentials:'same-origin',cache:'no-store',signal:task.controller.signal
      });
      if(!res.ok)throw Error('标记暂不可用');
      const data=await res.json();
      if(active!==task)return;
      if(!data.ok||!Array.isArray(data.items))throw Error('标记暂不可用');
      const found=new Map(data.items.map(row=>[ref(row),row]));
      for(const id of ids){
        const {mine,others}=found.get(id)??{mine:0,others:0};
        cache.set(id,{mine,others,signedIn:data.signedIn});
      }
    }catch{
      if(active!==task)return;
      for(const id of ids)cache.set(id,null);
    }
    active=null;
    for(const btn of rows.children)if(task.ids.has(ref(btn.track)))paint(btn);
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(dialog.open)timer=setTimeout(load,65);
  }
  function reset(){
    clearTimeout(timer);
    active?.controller.abort();active=null;cache.clear();
  }
  dialog.addEventListener('close',reset);
  return {reset,schedule,paint};
}
export function catalogModal(request,openChart){
  const $=id=>document.getElementById(id),results=$('results'),chips=$('levelChips');
  const dialog=$('library'),sort=$('sort'),completion=document.createElement('select');
  completion.id='completionFilter';completion.setAttribute('aria-label','按标记进度筛选');
  completion.add(new Option('全部进度',''));
  for(const [value,text] of Object.entries(states))completion.add(new Option(text,value));
  sort.before(completion);
  sort.prepend(new Option('≥10 级未完优先','priority',true,true));
  sort.value='priority';
  sort.title='优先显示 10 级及以上、未标记完的谱面。搜索时按匹配顺序显示。';
  const spacer=document.createElement('div'),rows=document.createElement('div');
  spacer.append(rows);results.append(spacer);
  const coverage=siteMode?catalogCoverage(dialog,rows):null;
  let tracks=[],projects=[],filtered,level='',first=-1,last=-1,viewport=0,fullApi=false;
  const queryInput=$('query');
  let selectedKey,opening,generation=0,search,filterTimer,progressTask,hasProgress=false,composing=false;
  function cancel(){
    progressTask?.abort();progressTask=opening=search=null;
    clearTimeout(filterTimer);generation++;composing=false;
  }
  dialog.addEventListener('close',cancel);
  function render(scrollTop){
    if(!dialog.open||!filtered)return;
    const a=Math.min(filtered.length,Math.max(0,Math.floor(scrollTop/ROW_H)-OVERSCAN));
    const b=Math.min(filtered.length,Math.ceil((scrollTop+viewport)/ROW_H)+OVERSCAN);
    if(first===a&&last===b)return;
    // Keep overlapping tracks on their existing buttons. One row of scrolling
    // now changes just the recycled edge instead of rewriting every cell.
    if(a>first&&first>=0&&a<last)for(let i=first;i<a;i++)rows.append(rows.firstChild);
    if(a<first&&b>first)for(let i=first;i>a;i--)rows.prepend(rows.lastChild);
    first=a;last=b;rows.style.transform='translateY('+a*ROW_H+'px)';
    if(!filtered.length){
      rows.replaceChildren(cell('没有符合条件的谱面','empty'));return;
    }
    if(rows.firstChild?.className==='empty')rows.replaceChildren();
    // Recycle a small pool of fixed-height rows. No layout reads after changing the list.
    while(rows.childElementCount>b-a)rows.lastChild.remove();
    for(let i=a;i<b;i++){
      const t=filtered[i],stats=t.saved;
      let btn=rows.children[i-a];
      if(!btn){
        btn=document.createElement('button');btn.className='entry';btn.type='button';
        for(const cls of ['track-id','track-title','track-artist','origin','','track-completion',''])btn.append(cell('',cls));
        btn.onclick=()=>{const item=btn.track;selectedKey=item.chartKey;openChart({...item,savedKey:item.savedChartKey})};
        rows.append(btn);
      }
      if(btn.track===t)continue;
      btn.track=t;btn.dataset.key=t.chartKey;
      const diff=['EXP','MAS','ULT'][t.d-2],source={builtin:'内置',studio:'Studio',raw:'本地'}[t.catalogSource];
      const {state,reviewed,total}=t.progress;
      const detail=total?'已核验 '+reviewed+'/'+total+' 个音符':states[state];
      btn.dataset.completion=state;
      btn.title=[t.title,t.artist,t.designer,t.savedChartKey,detail].filter(Boolean).join(' · ');
      const cells=btn.children;
      cells[0].textContent=t.id??'TXT';cells[1].textContent=t.title;
      cells[2].textContent=t.artist??'';cells[3].textContent=source??'内置';
      cells[4].className=diff;cells[4].textContent=diff+' '+t.lv+(t.base==null?'':' · '+t.base.toFixed(1));
      cells[5].textContent=states[state];cells[5].title=detail;
      if(coverage){
        cells[6].className='track-coverage';
        coverage.paint(btn);
      }else{
        cells[6].className=stats?'saved':'muted';
        cells[6].textContent=stats?'已核验 '+stats.verifiedCount+'/'+stats.totalNotes:t.hybrid?'V4-R1 预填':'未保存';
      }
    }
    coverage?.schedule();
  }
  async function filter(restore=false,preserve=false){
    clearTimeout(filterTimer);
    if(opening||composing||!dialog.open)return;
    const ticket=++generation,query=queryInput.value;
    const source=$('source').value,items=source==='saved'?projects:tracks;
    let ranking=null;
    if(siteMode&&query.trim()){
      // The parent ranks the complete catalog. Reuse that result (including
      // an in-flight one) when only difficulty, sorting or progress changes.
      if(search?.query!==query||search.items!==items)
        search={query,items,result:rankedSearch(query,items).catch(()=>null)};
      ranking=await search.result;
    }else search=null;
    if(ticket!==generation)return;
    const top=preserve&&filtered?results.scrollTop:0;
    const key=restore?selectedKey:top?filtered[Math.floor(top/ROW_H)]?.chartKey:null;
    filtered=filterAndSortCatalog(items,{source,level,diff:+$('difficulty').value,query,ranking,sort:sort.value,completion:completion.value});
    $('catalogCount').textContent='显示 '+count(filtered.length)+' / '+count(items.length);
    const index=key?filtered.findIndex(t=>t.chartKey===key):-1;
    const next=index<0?top:restore?(index-1)*ROW_H:index*ROW_H+top%ROW_H;
    first=-1;spacer.style.height=filtered.length*ROW_H+'px';
    results.scrollTop=Math.max(0,Math.min(next,filtered.length*ROW_H-viewport));
    render(results.scrollTop);
  }
  for(const value of LEVEL_CHIPS){
    const b=document.createElement('button');b.textContent=value==='<=9+'?'≤9+':value||'全部';
    b.dataset.level=value;b.setAttribute('aria-pressed',value==='');
    b.onclick=()=>{
      level=value;
      for(const chip of chips.children)chip.setAttribute('aria-pressed',chip===b);
      filter();
    };
    chips.append(b);
  }
  results.onscroll=()=>render(results.scrollTop);
  new ResizeObserver(([entry])=>{
    viewport=entry.contentRect.height;render(results.scrollTop);
  }).observe(results);
  function input(e){
    generation++;clearTimeout(filterTimer);
    composing=!!e.isComposing;
    if(composing)return;
    if(!siteMode||!queryInput.value.trim())filter();
    else filterTimer=setTimeout(()=>filter(),40);
  }
  queryInput.oninput=input;
  queryInput.addEventListener('compositionend',input);
  $('difficulty').onchange=$('source').onchange=sort.onchange=completion.onchange=()=>filter();
  function populate(data,saved){
    // Local /api/labels already contains the same per-project statistics
    // as /progress. Avoid parsing every saved document a third time.
    const snapshot=!siteMode&&data.studioCatalog?{ok:true,items:saved.items.filter(p=>p.geometrySha256).map(p=>({
      chartKey:p.chartKey,geometrySha256:p.geometrySha256,reviewed:p.stats?.verifiedCount,total:p.stats?.totalNotes
    }))}:null;
    const progress=catalogProgress(snapshot,{local:!siteMode});
    // The serving process must understand the annotation sources it emits.
    // Never inject a V4 cache into a legacy server from a browser-only overlay.
    if(!siteMode&&data.studioCatalog&&typeof data.hybridEnabled!=='boolean')
      throw Error('标注服务版本过旧，请保留当前编辑页，重启本地标注服务再打开曲库。');
    fullApi=!!data.studioCatalog;
    tracks=data.tracks.map(t=>({...t,...(!fullApi?{catalogSource:'builtin',savedChartKey:t.saved?t.chartKey:null}:{}),
      searchIndex:t.searchIndex??searchIndex(t),progress:progress(t)}));
    const byId=new Map(tracks.map(t=>[t.chartKey,t]));
    // Keep custom projects and multiple historical saves of the same song accessible.
    projects=saved.items.map(p=>{
      const t=byId.get(p.songId+'-'+p.diff);
      const item={catalogSource:'raw',artist:'',...t,title:p.title,id:p.songId,d:p.diff,lv:p.lv||t?.lv||'',
        saved:p.stats,savedChartKey:p.chartKey,chartKey:p.chartKey};
      item.searchIndex=searchIndex(item);item.progress=progress(item);return item;
    });
    const meta=data.studioCatalog;
    const ready=tracks.filter(t=>t.hybrid&&!t.saved).length;
    $('catalogBadge').textContent=meta?.available?'全量曲库 '+count(tracks.length)+' 谱 · '+(ready?'V4-R1 预填 '+count(ready):'内置 '+meta.builtinCount):
      '离线回退 · 内置 '+tracks.length+' 谱';
  }
  async function updateProgress(task){
    const snapshot=await progressSnapshot(task);
    if(task!==progressTask||!dialog.open)return;
    const lookup=catalogProgress(snapshot);
    hasProgress=snapshot?.ok===true&&Array.isArray(snapshot.items);
    let changed=false;
    for(const [i,t] of tracks.entries()){
      const next=lookup(t),prev=t.progress;
      if(next.state===prev.state&&next.reviewed===prev.reviewed&&next.total===prev.total)continue;
      tracks[i]={...t,progress:next};changed=true;
    }
    if(changed||!filtered)filter(!filtered,true);
  }
  async function refresh(){
    cancel();coverage?.reset();
    const task=opening=new AbortController(),visible=dialog.open;
    if(visible){
      filtered=null;first=-1;spacer.style.height='auto';
      rows.style.transform='';rows.replaceChildren(cell('正在读取标记进度…','empty'));
    }
    // The site packet is immutable during this session. Personal section
    // counts and global completion are fetched anew on every opening.
    if(!siteMode||!tracks.length){
      const [data,saved]=await Promise.all([request('/api/catalog'),request('/api/labels')]);
      if(opening!==task)return tracks;
      populate(data,saved);
    }
    opening=null;
    if(visible&&siteMode){
      progressTask=task;
      void updateProgress(task);
      // Give a fast first snapshot a chance to set priority before paint.
      // Search and filter controls work immediately even on slow connections.
      if(hasProgress||queryInput.value.trim())filter(true);
      else filterTimer=setTimeout(()=>filter(true),100);
    }else if(visible)filter(true);
    return tracks;
  }
  return {refresh,get fullApi(){return fullApi},find:(id,d)=>tracks.find(t=>t.id===id&&t.d===d)};
}
