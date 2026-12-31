import {LEVEL_CHIPS,filterAndSortCatalog,searchIndex} from '../core/catalog-filter.mjs';
import {rankedSearch,siteMode} from './site.mjs';

const ROW_H=siteMode?50:38,OVERSCAN=8;
const count=n=>n.toLocaleString('en-US');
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
    if(!id||counts===null){badge.textContent='标记暂不可用';return}
    if(!counts){badge.textContent='正在读取标记';return}
    const {mine,others,signedIn}=counts;
    if(!mine&&!others){badge.textContent='尚未标记';return}
    badge.replaceChildren();
    if(signedIn)badge.append(cell('我已标记 '+mine+' 节','coverage-mine'));
    badge.append(cell('他人已标记 '+others+' 节','coverage-others'));
  }
  async function load(){
    if(!dialog.open||active)return;
    const ids=Array.from(rows.children,b=>ref(b.track)).filter(id=>id&&!cache.has(id)).slice(0,80);
    if(!ids.length)return;
    const task=active=new AbortController();
    try{
      const res=await fetch('/api/motion-labels/catalog?charts='+ids.join(','),{
        credentials:'same-origin',cache:'no-store',signal:task.signal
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
    for(const btn of rows.children)paint(btn);
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(dialog.open&&!active)timer=setTimeout(load,65);
  }
  function reset(){
    clearTimeout(timer);
    active?.abort();active=null;cache.clear();
    for(const btn of rows.children)paint(btn);
  }
  dialog.addEventListener('close',reset);
  return {reset,schedule,paint};
}
export function catalogModal(request,openChart){
  const $=id=>document.getElementById(id),results=$('results'),chips=$('levelChips');
  const spacer=document.createElement('div'),rows=document.createElement('div');
  spacer.append(rows);results.append(spacer);
  const coverage=siteMode?catalogCoverage($('library'),rows):null;
  let scroll=0,tracks=[],projects=[],filtered=[],level='',first=-1,last=-1,viewport=0,fullApi=false;
  function render(scrollTop){
    const a=Math.min(filtered.length,Math.max(0,Math.floor(scrollTop/ROW_H)-OVERSCAN));
    const b=Math.min(filtered.length,Math.ceil((scrollTop+viewport)/ROW_H)+OVERSCAN);
    if(first===a&&last===b)return;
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
        for(const cls of ['track-id','track-title','track-artist','origin','',''])btn.append(cell('',cls));
        btn.onclick=()=>{const item=btn.track;openChart({...item,savedKey:item.savedChartKey})};
        rows.append(btn);
      }
      if(btn.track===t){coverage?.paint(btn);continue}
      btn.track=t;btn.dataset.key=t.chartKey;
      const diff=['EXP','MAS','ULT'][t.d-2],source={builtin:'内置',studio:'Studio',raw:'本地'}[t.catalogSource];
      btn.title=[t.title,t.artist,t.designer,t.savedChartKey].filter(Boolean).join(' · ');
      const cells=btn.children;
      cells[0].textContent=t.id??'TXT';cells[1].textContent=t.title;
      cells[2].textContent=t.artist??'';cells[3].textContent=source??'内置';
      cells[4].className=diff;cells[4].textContent=diff+' '+t.lv+(t.base==null?'':' · '+t.base.toFixed(1));
      if(coverage){
        cells[3].textContent=t.hybrid?'V4-R1':'原预填';
        cells[5].className='track-coverage';
        coverage.paint(btn);
      }else{
        cells[5].className=stats?'saved':'muted';
        cells[5].textContent=stats?'已核验 '+stats.verifiedCount+'/'+stats.totalNotes:t.hybrid?'V4-R1 预填':'未保存';
      }
    }
    coverage?.schedule();
  }
  let generation=0;
  async function filter(){
    const ticket=++generation,query=$('query').value;
    const source=$('source').value,items=source==='saved'?projects:tracks;
    const ranking=siteMode&&query.trim()?await rankedSearch(query,items).catch(()=>null):null;
    if(ticket!==generation)return;
    filtered=filterAndSortCatalog(items,{source,level,diff:+$('difficulty').value,query:ranking?'':query,sort:$('sort').value});
    if(ranking){
      filtered=filtered.filter(t=>ranking.has(t.chartKey));
      if($('sort').value==='id_asc')filtered.sort((a,b)=>ranking.get(a.chartKey)-ranking.get(b.chartKey));
    }
    $('catalogCount').textContent='显示 '+count(filtered.length)+' / '+count(items.length);
    if(scroll)results.scrollTop=scroll=0;
    first=-1;spacer.style.height=filtered.length*ROW_H+'px';render(0);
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
  results.onscroll=()=>render(scroll=results.scrollTop);
  new ResizeObserver(([entry])=>{
    viewport=entry.contentRect.height;render(results.scrollTop);
  }).observe(results);
  $('query').oninput=$('difficulty').onchange=$('source').onchange=$('sort').onchange=filter;
  async function refresh(){
    coverage?.reset();
    const [data,saved]=await Promise.all([request('/api/catalog'),request('/api/labels')]);
    // The serving process must understand the annotation sources it emits.
    // Never inject a V4 cache into a legacy server from a browser-only overlay.
    if(!siteMode&&data.studioCatalog&&typeof data.hybridEnabled!=='boolean')
      throw Error('标注服务版本过旧，请保留当前编辑页，重启本地标注服务再打开曲库。');
    fullApi=!!data.studioCatalog;
    tracks=fullApi?data.tracks:data.tracks.map(t=>({...t,catalogSource:'builtin',savedChartKey:t.saved?t.chartKey:null}));
    const byId=new Map(tracks.map(t=>[t.chartKey,t]));
    // Keep custom projects and multiple historical saves of the same song accessible.
    projects=saved.items.map(p=>{
      const t=byId.get(p.songId+'-'+p.diff);
      const item={catalogSource:'raw',artist:'',...t,title:p.title,id:p.songId,d:p.diff,lv:p.lv||t?.lv||'',
        saved:p.stats,savedChartKey:p.chartKey,chartKey:p.chartKey};
      item.searchIndex=searchIndex(item);return item;
    });
    const meta=data.studioCatalog;
    const ready=tracks.filter(t=>t.hybrid&&!t.saved).length;
    $('catalogBadge').textContent=meta?.available?'全量曲库 '+count(tracks.length)+' 谱 · '+(ready?'V4-R1 预填 '+count(ready):'内置 '+meta.builtinCount):
      '离线回退 · 内置 '+tracks.length+' 谱';
    filter();
    return tracks;
  }
  return {refresh,get fullApi(){return fullApi},find:(id,d)=>tracks.find(t=>t.id===id&&t.d===d)};
}
