// 成长记录: sync records, trends and activity. Loaded with the report (insights198.js) as one chunk.
(function(){
'use strict';
const DAY=864e5,UTC8=288e5,WEEK='日一二三四五六';
const PROVIDER={lxns:'落雪',fish:'水鱼',direct:'直连',rinnet:'RinNET',shironet:'ShiroNet',munet:'MuNET',json:'JSON',csv:'CSV'};
const LAMPS=['FC','AJ','AJC'],LAMP_INDEX={fullcombo:0,alljustice:1,alljusticecritical:2};
const CHEVRON='<svg class="gr-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

// ---- Dates, all in UTC+8 like the records themselves ----
const local=ts=>new Date(Number(ts)+UTC8),pad=n=>String(n).padStart(2,'0');
const dayKey=ts=>local(ts).toISOString().slice(0,10),clock=ts=>{const d=local(ts);return pad(d.getUTCHours())+':'+pad(d.getUTCMinutes());};
const dayStart=key=>Date.parse(key+'T00:00:00+08:00');
function dayText(key,week=true){
 const [y,m,d]=key.split('-').map(Number);
 return (y===Number(dayKey(Date.now()).slice(0,4))?'':y+'年')+m+'月'+d+'日'+(week?' 周'+WEEK[local(dayStart(key)).getUTCDay()]:'');
}
const shortDay=(key,year)=>(year?key.slice(2,4)+'/':'')+Number(key.slice(5,7))+'/'+Number(key.slice(8));
function periodText(first,last){
 const a=dayKey(first),b=dayKey(last);
 if(first===last)return dayText(b)+' '+clock(last);
 return a===b?`${dayText(b)} ${clock(first)}–${clock(last)}`:`${dayText(a,false)} – ${a.slice(0,7)===b.slice(0,7)?Number(b.slice(8))+'日':dayText(b,false)}`;
}

// ---- Numbers ----
// Between the figures as shown, so 16.06 → 16.07 never reads +0.00.
const gap=(now,before,format)=>Number.isFinite(now)&&Number.isFinite(before)?Number((Number(format(now))-Number(format(before))).toFixed(2)):null;
const signed=(d,format)=>(d>0?'+':'−')+format(Math.abs(d));
const deltaHtml=(d,format)=>d==null?'<em></em>':Math.abs(d)<0.005?'<em>—</em>':`<em class="${d>0?'is-up':'is-down'}">${signed(d,format)}</em>`;
const regionOf=p=>p?.region||'cn';
const lampText=counts=>`<em>${LAMPS.map((n,i)=>counts[i]?n+' '+counts[i]:'').filter(Boolean).join(' · ')}</em>`;

// ---- One tooltip for the chart and the calendar ----
function tipFor(host){
 const el=document.createElement('div');el.className='gr-tip';el.hidden=true;host.append(el);
 return {
  show(x,y,title,lines){
   el.replaceChildren();
   const head=document.createElement('small');head.textContent=title;el.append(head);
   for(const l of lines){
    const row=document.createElement('p'),value=document.createElement('b'),name=document.createElement('span');
    if(l.color){const mark=document.createElement('i');mark.style.setProperty('--c',l.color);row.append(mark);}
    value.textContent=l.value;name.textContent=l.name;row.append(value,name);el.append(row);
   }
   el.hidden=false;
   const w=el.offsetWidth,h=el.offsetHeight,max=host.clientWidth;
   el.style.left=Math.max(0,Math.min(max-w,x+w+14>max||x>max/2?x-w-14:x+14))+'px';
   el.style.top=(y?Math.max(0,y-h-8):0)+'px';
  },
  hide(){el.hidden=true;}
 };
}

// ---- Line chart: nearest record under the pointer, arrow keys, click to choose ----
function niceTicks(lo,hi,count,least){
 const raw=Math.max(least,(hi-lo)/count),mag=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(k=>k*mag).find(s=>s>=raw),out=[];
 for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+step*1e-6;v+=step)out.push(Number(v.toFixed(6)));
 return {ticks:out,digits:Math.min(3,Math.max(0,-Math.floor(Math.log10(step)+1e-9)+(String(step/mag).includes('.')?1:0)))};
}
// The points of one version of the game. A new one starts the line anew, as its figures are not those of the one before.
const versionRuns=points=>points.reduce((runs,p)=>{const last=runs.at(-1);if(last&&last.at(-1).ref?.version===p.ref?.version)last.push(p);else runs.push([p]);return runs;},[]);
const versionName=v=>versionLabel(CONSTANT_VERSIONS.find(c=>c.version===v));
function lineChart(host,{series,format,least,label,onPick}){
 host.innerHTML='<div class="gr-plot" tabindex="0" role="group"></div><p class="sr-only197" aria-live="polite"></p>';
 const plot=host.firstElementChild,live=host.lastElementChild;
 plot.setAttribute('aria-label',label+'。用左右方向键查看每次记录，回车选中');
 const stops=[...new Set(series.flatMap(s=>s.points.map(p=>p.t)))].sort((a,b)=>a-b);
 // Several lines can each have their own: the first that has any is marked.
 const updates=(series.map(s=>versionRuns(s.points)).find(runs=>runs.length>1)||[]).slice(1).map(run=>({t:run[0].t,name:versionName(run[0].ref.version).replace('中二节奏','中二')}));
 let geo=null,active=-1,tip=null;
 const asOf=(s,t)=>s.points.findLast(p=>p.t<=t)||null;
 function draw(){
  const W=plot.clientWidth,H=plot.clientHeight;if(!W||!H)return;
  const values=series.flatMap(s=>s.points.map(p=>p.v)),min=Math.min(...values),max=Math.max(...values),room=(max-min)*0.12||Math.max(0.05,Math.abs(max)*0.0005);
  const lo=min>=0?Math.max(0,min-room):min-room,hi=max+room,{ticks,digits}=niceTicks(lo,hi,H>240?5:4,least);
  const text=ticks.map(v=>v.toFixed(digits)),left=Math.max(...text.map(t=>t.length))*6.6+12,right=14,top=updates.length?28:12,bottom=26;
  const t0=stops[0],t1=stops.at(-1),x=t=>t1>t0?left+(t-t0)/(t1-t0)*(W-left-right):(left+W-right)/2,y=v=>top+(hi-v)/(hi-lo)*(H-top-bottom);
  const years=dayKey(t0).slice(0,4)!==dayKey(t1).slice(0,4),n=Math.max(1,Math.min(Math.floor((W-left)/90),Math.round((t1-t0)/DAY)));
  const dates=t1>t0?Array.from({length:n+1},(_,i)=>t0+(t1-t0)*i/n):[t0];
  let named=left;
  geo={x,y};
  plot.innerHTML=`<svg width="${W}" height="${H}" aria-hidden="true">
   ${ticks.map((v,i)=>`<line class="gr-grid" x1="${left}" x2="${W-right}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${left-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${text[i]}</text>`).join('')}
   ${dates.map((t,i)=>`<text x="${x(t).toFixed(1)}" y="${H-7}" text-anchor="${dates.length===1?'middle':i===0?'start':i===dates.length-1?'end':'middle'}">${shortDay(dayKey(t),years)}</text>`).join('')}
   ${updates.map((u,i)=>{
    // Named beside its line, on the side with room for it, or not at all.
    const px=x(u.t),room=(updates[i+1]?x(updates[i+1].t):W-right)-px,width=[...u.name].reduce((n,c)=>n+(c>'\u2e80'?11:7),6),end=room<width&&px-named>=width;
    if(end)named=px;else if(room>=width)named=px+width;
    return `<line class="gr-update" x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${top-8}" y2="${H-bottom}"/>`+(room>=width||end?`<text x="${(px+(end?-4:4)).toFixed(1)}" y="${top-10}" text-anchor="${end?'end':'start'}">${esc(u.name)}</text>`:'');
   }).join('')}
   ${series.map(s=>{
    const paths=versionRuns(s.points).map(run=>{
     const d=run.map((p,i)=>(i?'L':'M')+x(p.t).toFixed(1)+' '+y(p.v).toFixed(1)).join('');
     return (series.length===1&&run.length>1?`<path class="gr-area" d="${d}L${x(run.at(-1).t).toFixed(1)} ${H-bottom}L${x(run[0].t).toFixed(1)} ${H-bottom}Z"/>`:'')+`<path class="gr-line" d="${d}${run.length>1?'':'h0'}"/>`;
    }).join('');
    return `<g style="--c:${s.color}">${paths}${s.points.length<=60?s.points.map(p=>`<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${s.points.length<=30?4:3}"/>`).join(''):''}</g>`;
   }).join('')}
   <g class="gr-cross" hidden><line y1="${top}" y2="${H-bottom}"/>${series.map(s=>`<circle r="6" style="--c:${s.color}"/>`).join('')}</g>
  </svg>`;
  tip=tipFor(plot);
  if(active>=0)focus(active,false);
 }
 function focus(i,announce=true){
  active=Math.max(0,Math.min(stops.length-1,i));if(!geo)return;
  const t=stops[active],cross=plot.querySelector('.gr-cross'),px=geo.x(t),lines=[];
  cross.removeAttribute('hidden');cross.firstElementChild.setAttribute('x1',px);cross.firstElementChild.setAttribute('x2',px);
  series.forEach((s,k)=>{
   const p=asOf(s,t),dot=cross.children[k+1];
   dot.toggleAttribute('hidden',p?.t!==t);
   if(!p)return;
   if(p.t===t){dot.setAttribute('cx',px);dot.setAttribute('cy',geo.y(p.v));}
   const before=s.points[s.points.indexOf(p)-1],d=p.t===t&&before&&before.ref?.version===p.ref?.version?gap(p.v,before.v,format):null;
   lines.push({color:s.color,value:format(p.v)+(d?` (${signed(d,format)})`:''),name:s.name});
  });
  const title=dayText(dayKey(t))+(series.some(s=>s.points.some(p=>p.t===t&&p.ref))?' '+clock(t):'');
  tip.show(px,0,title,lines);
  if(announce)live.textContent=title+'，'+lines.map(l=>l.name+' '+l.value).join('，');
 }
 function leave(){active=-1;tip?.hide();plot.querySelector('.gr-cross')?.setAttribute('hidden','');}
 function nearest(e){const px=e.clientX-plot.getBoundingClientRect().left;let best=0;stops.forEach((t,i)=>{if(Math.abs(geo.x(t)-px)<Math.abs(geo.x(stops[best])-px))best=i;});return best;}
 // Only syncs can be opened; between them, the one closest in time.
 const choose=()=>{const t=stops[active],p=series.flatMap(s=>s.points).filter(p=>p.ref).reduce((a,b)=>a&&Math.abs(a.t-t)<=Math.abs(b.t-t)?a:b,null);if(p)onPick(p.ref);};
 plot.onpointermove=e=>geo&&focus(nearest(e),false);
 plot.onpointerdown=e=>geo&&focus(nearest(e),false);
 plot.onpointerleave=e=>{if(e.pointerType==='mouse')leave();};
 plot.onclick=()=>{if(active>=0)choose();};
 plot.onblur=leave;
 plot.onkeydown=e=>{
  const to={ArrowLeft:active<0?stops.length-1:active-1,ArrowRight:active+1,Home:0,End:stops.length-1}[e.key];
  if(to!=null){e.preventDefault();focus(to);}
  else if((e.key==='Enter'||e.key===' ')&&active>=0){e.preventDefault();choose();}
  else if(e.key==='Escape'&&active>=0){e.preventDefault();e.stopPropagation();leave();}
 };
 const watch=new ResizeObserver(()=>{if(!plot.isConnected){watch.disconnect();return;}draw();});
 watch.observe(plot);
}
function spark(values){
 const list=values.filter(Number.isFinite);if(list.length<2)return '';
 const min=Math.min(...list),span=Math.max(...list)-min||1;
 return `<svg class="gr-spark" viewBox="0 0 72 26" aria-hidden="true"><path d="${list.map((v,i)=>(i?'L':'M')+(2+i/(list.length-1)*68).toFixed(1)+' '+(23-(v-min)/span*20).toFixed(1)).join('')}"/></svg>`;
}

// ---- Calendar: one column a week, as many weeks as fit; arrow keys move by day and week ----
function calendar(host,{days,unit,selected,onPick}){
 host.innerHTML='<div class="gr-cal-nav"><button type="button" class="btn small" data-page="1" aria-label="更早"></button><span></span><button type="button" class="btn small" data-page="-1" aria-label="更晚"></button></div><div class="gr-cal"></div><div class="gr-cal-key" aria-hidden="true">少<i data-level="0"></i><i data-level="1"></i><i data-level="2"></i><i data-level="3"></i><i data-level="4"></i>多</div>';
 const cal=host.querySelector('.gr-cal'),range=host.querySelector('.gr-cal-nav span'),buttons=host.querySelectorAll('[data-page]');
 buttons.forEach(b=>b.innerHTML=CHEVRON);
 const today=dayStart(dayKey(Date.now())),monday=t=>t-(local(t).getUTCDay()+6)%7*DAY,first=Object.keys(days).sort()[0];
 // Four steps by rank, so that one exceptional day does not wash out the others.
 const counts=Object.values(days).sort((a,b)=>a-b),cuts=[.25,.5,.75].map(q=>counts[Math.floor(q*(counts.length-1))]);
 const level=n=>n?1+cuts.filter(c=>n>c).length:0;
 let page=0,weeks=0,tip=null;
 function draw(){
  const W=cal.clientWidth;if(!W)return;
  const wide=W>=700;weeks=wide?53:Math.max(8,Math.floor((W-24)/22));
  const size=wide?Math.floor((W-24)/53)-3:19,end=monday(today)-page*weeks*7*DAY,start=end-(weeks-1)*7*DAY;
  cal.style.setProperty('--size',size+'px');cal.style.setProperty('--weeks',weeks);
  const cells=[],months=[];let month='',labelAt=-9;
  for(let w=0;w<weeks;w++){
   const key=dayKey(start+w*7*DAY);
   if(key.slice(0,7)!==month){month=key.slice(0,7);if(w-labelAt>=(wide?3:2)&&w<weeks-1){months.push(`<span style="grid-column:${w+2}">${Number(month.slice(5))}月</span>`);labelAt=w;}}
   for(let d=0;d<7;d++){
    const t=start+(w*7+d)*DAY;if(t>today)continue;
    const k=dayKey(t),n=days[k]||0;
    cells.push(`<button type="button" data-day="${k}" data-level="${level(n)}" style="grid-area:${d+2}/${w+2}" tabindex="${k===selected?0:-1}" aria-pressed="${k===selected}" aria-label="${dayText(k)}，${n} ${unit}"></button>`);
   }
  }
  cal.innerHTML=months.join('')+['一','三','五'].map((n,i)=>`<small style="grid-row:${i*2+2}">${n}</small>`).join('')+cells.join('');
  if(!cal.querySelector('[tabindex="0"]'))cal.querySelector('[data-day]:last-of-type')?.setAttribute('tabindex','0');
  range.textContent=`${dayText(dayKey(start),false)} – ${dayText(dayKey(Math.min(today,end+6*DAY)),false)}`;
  buttons[0].disabled=!first||dayStart(first)>=start;buttons[1].disabled=page===0;
  host.querySelector('.gr-cal-nav').hidden=buttons[0].disabled&&buttons[1].disabled;
  tip=tipFor(cal);
 }
 const show=el=>{const k=el.dataset.day,a=el.getBoundingClientRect(),b=cal.getBoundingClientRect();tip.show(a.left-b.left+a.width/2,a.top-b.top,dayText(k),[{value:String(days[k]||0),name:unit}]);};
 function pick(k,focus){
  selected=k;
  cal.querySelectorAll('[data-day]').forEach(b=>{const on=b.dataset.day===k;b.setAttribute('aria-pressed',on);b.tabIndex=on?0:-1;if(on&&focus)b.focus({preventScroll:true});});
  onPick(k);
 }
 cal.onpointerover=e=>{const el=e.target.closest('[data-day]');if(el&&e.pointerType==='mouse')show(el);else tip?.hide();};
 cal.onpointerleave=()=>tip?.hide();
 cal.onclick=e=>{const el=e.target.closest('[data-day]');if(el)pick(el.dataset.day,true);};
 cal.onkeydown=e=>{
  const step={ArrowUp:-1,ArrowDown:1,ArrowLeft:-7,ArrowRight:7}[e.key],from=e.target.dataset.day;if(!step||!from)return;
  e.preventDefault();const to=dayStart(from)+step*DAY;if(cal.querySelector(`[data-day="${dayKey(to)}"]`))pick(dayKey(to),true);
 };
 buttons.forEach(b=>b.onclick=()=>{page=Math.max(0,page+Number(b.dataset.page));draw();});
 let width=0;
 const watch=new ResizeObserver(()=>{if(!cal.isConnected){watch.disconnect();return;}if(cal.clientWidth!==width){width=cal.clientWidth;draw();}});
 watch.observe(cal);
}

const METRICS={
 rating:{name:'Rating',least:.01,value:p=>p.rating,format:v=>fixed(v)},
 op:{name:'玩家 OP',least:.01,value:p=>p.partial?null:p.op,format:v=>opFixed(v)},
 percent:{name:'OP 完成度',least:.01,value:p=>p.partial?null:p.percent,format:v=>opFixed(v)+'%'},
 played:{name:'已游玩',least:1,value:p=>p.played,format:v=>String(Math.round(v))}
};
const SORTS={time:'时间',songs:'更新谱面',rating:'Rating',op:'玩家 OP'};
const FILTERS={all:'全部记录',rating:'Rating 有提升',op:'OP 有提升',lamp:'有新点灯'};
const seg=(name,label,options,value)=>`<div class="ui-seg" role="group" aria-label="${label}">${options.map(([k,t])=>`<button type="button" data-set="${name}" data-value="${esc(k)}" aria-pressed="${k===value}">${esc(t)}</button>`).join('')}</div>`;
const select=(name,label,options,value)=>`<select class="select" data-set="${name}" aria-label="${label}">${options.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(value)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;

async function openGrowthRecords(sourceId){
 if(!requireScores())return;
 const {dialog,body}=source79Dialog('成长记录');
 const annual=isAnnualReportVisible()?'<button type="button" class="btn small" data-growth-annual>年度报告</button>':'';
 body.onclick=e=>{if(e.target.closest('[data-growth-annual]'))window.openAnnualReportDialog();};
 const source=cloudSources.find(s=>s.id===sourceId)||cloudSources.find(s=>s.id===current?.sourceId)||cloudSources[0]||null,Combined=window.DeepChuniGrowthCombined;
 if(!source){
  body.innerHTML=`<div class="gr-empty"><b>还没有成长记录</b><p>绑定数据源后，每次同步到新成绩都会记下来。</p><div><button type="button" class="btn gold" id="growthGoBind107">${siteUser?'绑定数据源':'登录 / 注册'}</button>${annual}</div></div>`;
  body.querySelector('#growthGoBind107').onclick=()=>show(siteUser?'bindDialog':'siteAccountDialog');
  return;
 }
 const url=query=>'/api/sources/'+encodeURIComponent(source.id)+'/growth?'+query;
 const state={tab:'records',view:'',days:'all',filter:'all',sort:'time',up:false,limit:40,metric:'rating',on:new Set(),pinned:null,heat:'',day:''};
 // The view is a server, 综合, or one source. `synced` are the records of the sources, `built` the ones worked out here.
 let synced=[],history={},plans=Combined.plans(),views=[],ready=false,picked=null,serial=0;
 const built=new Map();
 // How a view is worked out here, or null when it is just the records of its source.
 const planOf=line=>{
  if(plans.has(line))return plans.get(line);
  const own=cloudSources.find(s=>s.id===line);
  return own&&Combined.dated(Combined.only(own),history)?Combined.only(own):null;
 };
 const dated=line=>planOf(line)?.list.some(s=>Combined.historyOf(history,s))||false;
 // Results of one opening: what LXNS kept of the Rating, its uploads by day, and the plays of a day.
 const cache=new Map(),once=(key,load)=>{if(!cache.has(key))cache.set(key,load().catch(e=>{cache.delete(key);throw e;}));return cache.get(key);};
 // The LXNS account of the view, or the first one that it takes in.
 const lxns=()=>cloudSources.find(s=>s.provider==='lxns'&&s.mode!=='developer'&&(plans.get(state.view)?.ids||[state.view]).includes(s.id));
 const lxnsURL=(s,query)=>'/api/sources/'+encodeURIComponent(s.id)+'/growth?'+query;
 const goneName=line=>(PROVIDER[line.slice(5)]||line.slice(5)||'数据源')+' · 已解绑';
 const lineName=line=>{if(plans.has(line))return plans.get(line).name;const s=cloudSources.find(v=>v.id===line);return s?Combined.sourceName(s):goneName(line);};

 body.dataset.tab='records';
 body.innerHTML=`<div class="gr-top">${seg('tab','查看内容',[['records','同步记录'],['trend','走势'],['heat','热力图']],'records')}<div class="gr-source"></div>${annual}</div><div class="gr-plan" hidden></div><div class="gr-view"><p class="gr-note">正在读取…</p></div>`;
 const view=body.querySelector('.gr-view');
 const failed=(host,error,retry)=>{host.innerHTML=`<div class="gr-empty"><b>没有读取成功</b><p>${esc(error.message)}</p><div><button type="button" class="btn small">重试</button></div></div>`;host.querySelector('button').onclick=retry;};

 async function load(){
  try{const data=await api(url('kind=snapshots&limit=200&digest=1&changes=1'));synced=data.points||[];history=data.history||{};}
  catch(error){if(body.isConnected)failed(view,error,load);return;}
  if(!body.isConnected)return;
  synced.forEach((p,i)=>{p.prev=synced.slice(i+1).find(q=>q.line===p.line&&regionOf(q)===regionOf(p))||null;p.top||=[];p.lamps||=[0,0,0];gains(p);});
  // What the home page shows, unless one source is asked for. 手动成绩 has no dated records.
  state.view=!cloudSources.some(s=>s.id===sourceId)&&plans.has(personalChoice().view)?personalChoice().view:source.id;
  listViews();await showView();
 }
 function listViews(){
  views=[...plans.keys(),...cloudSources.map(s=>s.id),...new Set(synced.map(p=>p.line).filter(l=>l.startsWith('gone:')))];
  if(!views.includes(state.view))state.view=source.id;
  body.querySelector('.gr-source').innerHTML=views.length>1?select('view','数据源',views.map(v=>[v,lineName(v)]),state.view):'';
 }
 function gains(p){const q=p.prev;p.dRating=q?gap(p.rating,q.rating,fixed):null;p.dOp=q&&!p.partial&&!q.partial?gap(p.op,q.op,opFixed):null;}
 // Worked out from the records of its sources the first time a view is looked at, and after its settings change.
 async function loadBuilt(line){
  const own=planOf(line);if(!own)return [];
  if(built.get(line)?.key!==own.key)built.set(line,{key:own.key,wait:Combined.build(synced,own,()=>body.isConnected&&planOf(line)?.key===own.key,history).then(list=>{list?.forEach(gains);return list;})});
  const entry=built.get(line);
  try{entry.list=await entry.wait;if(!entry.list&&built.get(line)===entry)built.delete(line);}catch(error){if(built.get(line)===entry)built.delete(line);throw error;}
  return entry.list;
 }
 const builtList=line=>{const own=planOf(line),entry=built.get(line);return own&&entry?.key===own.key&&entry.list||[];};
 async function showView(){
  const shown=state.view,turn=++serial;ready=false;
  Object.assign(state,{day:'',limit:40,pinned:null,on:new Set([shown])});picked=null;
  const note=body.querySelector('.gr-plan'),own=planOf(shown),told=dated(shown);note.hidden=!own;
  if(own){
   note.innerHTML=`<span>${esc(own.text)}</span>${plans.has(shown)?'<button type="button">合并设置</button>':''}`;
   if(plans.has(shown))note.querySelector('button').onclick=()=>{openSourcePlan(shown);$('#sourcePlanDialog').addEventListener('close',()=>{const next=Combined.plans();if(!body.isConnected||next.get(shown)?.key===plans.get(shown)?.key)return;plans=next;listViews();showView();},{once:true});};
   if(!builtList(shown).length){
    view.innerHTML='<p class="gr-note">正在读取…</p>';
    try{if(!await loadBuilt(shown))return;}catch(error){if(turn===serial&&body.isConnected)failed(view,error,showView);return;}
    if(turn!==serial||!body.isConnected)return;
   }
  }
  if(own){
   // Known once the records are there. The chart names the versions.
   const ran=[...new Set(builtList(shown).map(p=>p.version))];
   const by=ran.length>1?'按当时的版本计算'+(ran.some(v=>canonicalConstantVersion151(v)<23000)?'，VERSE 以前只算 B30':''):told?`按${versionName(ran[0]??own.scope.version)}定数计算`:'';
   note.querySelector('span').textContent=[own.text,by].filter(Boolean).join(' · ');
  }
  ready=true;pickLatest();view.innerHTML='';paint();
 }
 const recordsOf=line=>planOf(line)?builtList(line):synced.filter(p=>p.line===line),mine=()=>recordsOf(state.view);
 // A run of syncs is counted along one source and region, whatever the list is filtered or sorted by.
 const lineOf=p=>recordsOf(p.line).filter(q=>regionOf(q)===regionOf(p));
 const pickLatest=()=>{const p=mine()[0];picked=p?[p,p]:null;};
 const pickedRun=()=>{if(!picked)return [];const line=lineOf(picked[0]);return line.slice(line.indexOf(picked[0]),line.indexOf(picked[1])+1);};
 function togglePick(p){
  const line=lineOf(p),i=line.indexOf(p);let a=picked?line.indexOf(picked[0]):-1,b=picked?line.indexOf(picked[1]):-1;
  if(a<0)a=b=i;
  else if(i<a)a=i;
  else if(i>b)b=i;
  else if(a===b)a=-1;
  else if(i===a)a++;
  else if(i===b)b--;
  else a=b=i;
  picked=a<0?null:[line[a],line[b]];showPicked();
 }
 const openReport=(run,opts)=>{
  const line=run[0].line,name=views.length>1?lineName(line):'';
  // Another profile than the one of the home page has its own name.
  const own=cloudSources.find(s=>s.id===(planOf(line)?.ids[0]||line)),playerName=own&&own.id!==current?.sourceId?own.player?.name:'';
  return window.openAttendanceReport198({sourceId:source.id,sourceName:name,playerName,...planOf(line)?{record:Combined.report(run)}:{from:run.at(-1).id,to:run[0].id},...opts});
 };

 // ---- 同步记录 ----
 function rowHtml(p,{pick=true,date=false}={}){
  const lamps=p.lamps.map((n,i)=>n?`<span>${LAMPS[i]} ${n}</span>`:'').join('');
  return `<div class="gr-row" data-id="${p.id}">${pick?`<button type="button" class="gr-pick" role="checkbox" aria-checked="false" aria-label="选择 ${periodText(p.time,p.time)} 的同步"></button>`:''}<button type="button" class="gr-open">
   <span class="gr-time">${date?`<small>${shortDay(dayKey(p.time),dayKey(p.time).slice(0,4)!==dayKey(Date.now()).slice(0,4))}</small> `:''}${p.history?'<small>当天</small>':clock(p.time)}${p.from?` <small class="gr-from">${esc(lineName(p.from))}</small>`:''}</span>
   <span class="gr-songs">${p.top.map(([id])=>`<img src="/jacket/${id}" width="32" height="32" loading="lazy" decoding="async" alt="">`).join('')}<span class="gr-count">${p.baseline?(p.history||!dated(p.line)?'第一次记录':'第一次同步'):p.changeCount?p.changeCount+' 张':'无谱面变化'}</span><span class="gr-lamps">${lamps}</span></span>
   <span class="gr-num gr-rating"><b>${Number.isFinite(p.rating)?fixed(p.rating):'—'}</b>${deltaHtml(p.dRating,fixed)}</span>
   <span class="gr-num gr-op"><b>${Number.isFinite(p.op)?(p.partial?'≥':'')+opFixed(p.op):'—'}</b>${deltaHtml(p.dOp,opFixed)}</span>${CHEVRON}</button></div>`;
 }
 const wireRows=root=>root.querySelectorAll('.gr-row').forEach(el=>{
  const p=el.closest('.gr-pinned')?state.pinned:mine().find(q=>q.id===Number(el.dataset.id));
  el.querySelector('.gr-open').onclick=()=>openReport([p]);
  const box=el.querySelector('.gr-pick');if(box)box.onclick=()=>togglePick(p);
 });
 function inRange(){const all=mine(),from=state.days==='all'?0:dayStart(dayKey(Date.now()))-(Number(state.days)-1)*DAY;return all.filter(p=>p.time>=from);}
 function listed(){
  const match={all:()=>true,rating:p=>p.dRating>=0.005,op:p=>p.dOp>=0.005,lamp:p=>p.lamps.some(Boolean)}[state.filter];
  const value={time:p=>p.time,songs:p=>p.baseline?-1:p.changeCount,rating:p=>p.dRating??-Infinity,op:p=>p.dOp??-Infinity}[state.sort];
  return inRange().filter(match).sort((a,b)=>{const x=value(a),y=value(b);return (x===y?b.time-a.time:x<y?1:-1)*(state.up?-1:1);});
 }
 function summaryHtml(){
  const range=inRange(),last=range[0];if(!last)return '';
  const line=range.filter(p=>regionOf(p)===regionOf(last)),from=Combined.since(line),old=line.slice().reverse(),lamps=[0,1,2].map(i=>range.reduce((n,p)=>n+p.lamps[i],0));
  const cell=(name,value,sub,extra='')=>`<div><small>${name}</small><b>${value}</b>${sub}${extra}</div>`;
  return `<div class="gr-strip">
   ${cell('Rating',Number.isFinite(last.rating)?fixed(last.rating):'—',deltaHtml(gap(last.rating,from.rating,fixed),fixed),spark(old.map(p=>p.rating)))}
   ${cell('玩家 OP',Number.isFinite(last.op)?(last.partial?'≥':'')+opFixed(last.op):'—',last.partial||from.partial?'<em></em>':deltaHtml(gap(last.op,from.op,opFixed),opFixed),spark(old.map(p=>p.partial?null:p.op)))}
   ${cell('更新谱面',range.reduce((n,p)=>n+(p.changeCount||0),0),`<em>${range.length} ${range.some(p=>p.history)?'条记录':'次同步'}</em>`)}
   ${cell('新点灯',lamps[0]+lamps[1]+lamps[2],lampText(lamps))}
  </div>`;
 }
 function rowsHtml(){
  const list=listed(),shown=list.slice(0,state.limit);
  if(!list.length)return '<div class="gr-empty"><b>没有符合条件的记录</b><div><button type="button" class="btn small" data-reset>查看全部记录</button></div></div>';
  const byTime=state.sort==='time',heads=byTime&&state.filter==='all';let day='',region=regionOf(shown[0]);
  const html=shown.map(p=>{
   const key=dayKey(p.time);let head='';
   if(regionOf(p)!==region){region=regionOf(p);head+=`<p class="gr-region">${esc(typeof regionDisplayLabel164==='function'?regionDisplayLabel164(region):region)}</p>`;day='';}
   if(byTime&&key!==day){
    day=key;const n=list.filter(q=>dayKey(q.time)===key&&regionOf(q)===region).length;
    head+=`<div class="gr-day"><b>${dayText(key)}</b>${heads&&n>1?`<button type="button" data-day-pick="${key}">选中当天 ${n} 次</button>`:''}</div>`;
   }
   return head+rowHtml(p,{date:!byTime});
  }).join('');
  return html+(list.length>shown.length?`<button type="button" class="btn small gr-more" data-more>再显示 ${Math.min(40,list.length-shown.length)} 次</button>`:'');
 }
 function paintRecords(){
  if(!mine().length){view.innerHTML=`<div class="gr-empty"><b>${views.length>1?esc(lineName(state.view)):''}还没有同步记录</b><p>下次同步到新成绩后开始记录。</p></div>`;return;}
  const span=(Date.now()-mine().at(-1).time)/DAY,days=[7,30,90].filter(d=>d<span).map(d=>[String(d),`近 ${d} 天`]);
  if(state.days!=='all'&&!days.some(([d])=>d===state.days))state.days='all';
  const head=k=>`<button type="button" class="gr-sort gr-${k==='time'?'time':k==='songs'?'songs':k}" data-sort="${k}" aria-pressed="${state.sort===k}"${state.sort===k?` data-up="${state.up}"`:''}>${SORTS[k]}</button>`;
  view.innerHTML=`${mine().length<3?'':`<div class="gr-tools gr-filters">${days.length?select('days','时间范围',[['all','全部时间'],...days],state.days):''}${select('filter','筛选',Object.entries(FILTERS),state.filter)}
   <span class="gr-sort-pick">${select('order','排序',[['time','最新在前'],['time-up','最早在前'],['rating','Rating 提升最多'],['op','OP 提升最多'],['songs','更新谱面最多']],state.sort+(state.up?'-up':''))}</span></div>`}
   ${summaryHtml()}
   <div class="gr-list"><div class="gr-heads">${Object.keys(SORTS).map(head).join('')}</div>${rowsHtml()}</div>
   <div class="gr-bar"><p role="status"></p><button type="button" class="btn gold" id="growthLatestReport222">生成战报图</button></div>`;
  wireRows(view);showPicked();
  view.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{const k=b.dataset.sort;state.up=state.sort===k?!state.up:false;state.sort=k;repaintKeepingFocus(`[data-sort="${k}"]`);});
  view.querySelectorAll('[data-day-pick]').forEach(b=>b.onclick=()=>{
   const line=lineOf(mine().find(p=>p.id===Number(b.closest('.gr-day').nextElementSibling.dataset.id))).filter(p=>dayKey(p.time)===b.dataset.dayPick);
   picked=[line[0],line.at(-1)];showPicked();
  });
  const more=view.querySelector('[data-more]');if(more)more.onclick=()=>{state.limit+=40;paintRecords();};
  const reset=view.querySelector('[data-reset]');if(reset)reset.onclick=()=>{state.days=state.filter='all';paintRecords();};
  view.querySelector('#growthLatestReport222').onclick=()=>openReport(pickedRun(),{view:'poster'});
 }
 function showPicked(){
  const run=pickedRun(),ids=new Set(run.map(p=>p.id)),visible=[...view.querySelectorAll('.gr-row')];
  visible.forEach(el=>{
   const on=ids.has(Number(el.dataset.id)),next=el.nextElementSibling;
   el.classList.toggle('is-picked',on);el.querySelector('.gr-pick')?.setAttribute('aria-checked',on);
   el.classList.toggle('is-joined',on&&state.sort==='time'&&Boolean(next?.matches('.gr-row'))&&ids.has(Number(next.dataset.id)));
  });
  const bar=view.querySelector('.gr-bar');if(!bar)return;
  const text=bar.querySelector('p'),hidden=run.length-visible.filter(el=>ids.has(Number(el.dataset.id))).length;
  bar.querySelector('button').disabled=!run.length;
  if(!run.length){text.innerHTML='<b>选择要放进战报图的同步</b>';return;}
  const first=run.at(-1),last=run[0],before=Combined.since(run),parts=[['Rating',gap(last.rating,before.rating,fixed),fixed],['OP',last.partial||before.partial?null:gap(last.op,before.op,opFixed),opFixed]].filter(([,d])=>d!=null&&Math.abs(d)>=0.005);
  text.innerHTML=`<b>已选 ${run.length} 次</b><span>${periodText(first.time,last.time)}${hidden?`，${hidden} 次未显示`:''}</span>${parts.map(([n,d,f])=>`<span class="gr-gain">${n} ${deltaHtml(d,f)}</span>`).join('')}`;
 }

 // ---- 走势 ----
 const lxnsHistory=s=>once('history:'+s.id,async()=>{
  const {data}=await api(lxnsURL(s,'kind=trend')),items=Array.isArray(data)?data:data?.trend||data?.history||[];
  return items.map(p=>({t:Date.parse(p.date),v:p.rating})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)).sort((a,b)=>a.t-b.t);
 });
 async function paintTrend(){
  const mineNow=mine(),region=regionOf(mineNow[0]||synced[0]),turn=++serial,metric=METRICS[state.metric],used=new Set();
  // Two accounts of one kind do not share a colour.
  const colorOf=line=>{
   if(plans.has(line)&&!used.has('all')){used.add('all');return 'var(--gr-all)';}
   const kind=cloudSources.find(s=>s.id===(plans.get(line)?.ids[0]||line))?.provider||line.slice(5),name=[PROVIDER[kind]?kind:'json',...Object.keys(PROVIDER)].find(k=>!used.has(k))||'json';used.add(name);return `var(--gr-${name})`;
  };
  // Rating and OP of two regions are different scales, so only sources of the same region share a chart.
  const all=views.map(line=>({id:line,name:lineName(line),color:colorOf(line),wait:Boolean(planOf(line))&&!builtList(line).length,
   points:recordsOf(line).filter(p=>regionOf(p)===region&&Number.isFinite(metric.value(p))).map(p=>({t:p.time,v:metric.value(p),ref:p})).reverse()})).filter(s=>s.points.length||s.wait);
  if(!view.querySelector('.gr-chart')){
   view.innerHTML=`<div class="gr-tools">${seg('metric','指标',Object.entries(METRICS).map(([k,m])=>[k,m.name]),state.metric)}<span class="gr-days"></span></div><div class="gr-legend" role="group" aria-label="显示的曲线"></div><div class="gr-chart"><p class="gr-note">正在读取…</p></div><div class="gr-pinned"></div>`;
  }
  const chart=view.querySelector('.gr-chart');chart.classList.add('is-busy');
  let problem='';
  // LXNS keeps the Rating of every upload: it leads up to the first record here, from which on the line is what was synced.
  if(state.metric==='rating'&&region==='cn')for(const s of all){
   const account=state.on.has(s.id)&&s.points.length&&cloudSources.find(v=>v.id===s.id&&v.provider==='lxns'&&v.mode!=='developer');if(!account||dated(s.id))continue;
   try{const first=s.points[0].t;s.points=[...(await lxnsHistory(account)).filter(p=>p.t<first),...s.points];}
   catch(error){problem='更早的落雪记录没有读到：'+error.message;}
  }
  if(turn!==serial||!chart.isConnected||state.tab!=='trend')return;
  chart.classList.remove('is-busy');
  const on=all.filter(s=>state.on.has(s.id)&&s.points.length),end=Math.max(...on.map(s=>s.points.at(-1).t)),start=Math.min(...on.map(s=>s.points[0].t)),ranges=[30,90,365].filter(d=>d<(end-start)/DAY);
  if(state.days!=='all'&&!ranges.includes(Number(state.days)))state.days='all';
  view.querySelector('.gr-days').innerHTML=ranges.length?select('days','时间范围',[['all','全部时间'],...ranges.map(d=>[String(d),d===365?'近一年':`近 ${d} 天`])],state.days):'';
  view.querySelectorAll('[data-set="metric"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===state.metric));
  view.querySelector('.gr-legend').innerHTML=all.length>1?all.map(s=>`<button type="button" data-series="${s.id}" aria-pressed="${state.on.has(s.id)}" style="--c:${s.color}"><i></i>${esc(s.name)}</button>`).join(''):'';
  if(problem)view.querySelector('.gr-legend').insertAdjacentHTML('beforeend',`<span class="gr-note">${esc(problem)}</span>`);
  view.querySelectorAll('[data-series]').forEach(b=>b.onclick=async()=>{
   const id=b.dataset.series;state.on.has(id)?state.on.delete(id):state.on.add(id);
   if(planOf(id)&&state.on.has(id)&&!builtList(id).length){b.disabled=true;try{await loadBuilt(id);}catch(error){toast(error.message);state.on.delete(id);}if(!ready||!b.isConnected||state.tab!=='trend')return;}
   paintTrend();
  });
  const from=state.days==='all'?-Infinity:end-Number(state.days)*DAY,series=on.map(s=>({...s,points:s.points.filter(p=>p.t>=from)})).filter(s=>s.points.length);
  if(series.reduce((n,s)=>n+s.points.length,0)<2)chart.innerHTML=`<div class="gr-empty"><b>${all.some(s=>s.points.length>1)?'没有选中的曲线':'再同步一次新成绩，就能看到走势'}</b></div>`;
  else lineChart(chart,{series,format:metric.format,least:metric.least,label:metric.name+'走势',onPick:p=>{state.pinned=p;pinnedRow();}});
  if(!state.pinned)state.pinned=mineNow[0]||null;
  pinnedRow();
 }
 function pinnedRow(){
  const host=view.querySelector('.gr-pinned');if(!host)return;const p=state.pinned;
  host.innerHTML=p?`<div class="gr-day"><b>${dayText(dayKey(p.time))}</b><span>${esc(lineName(p.line))}</span></div>${rowHtml(p,{pick:false})}`:'';
  wireRows(host);
 }

 // ---- 热力图 ----
 const HEATS={plays:['游玩曲数','首'],updates:['成绩更新','张更新'],uploads:['落雪上传','条上传']};
 async function paintHeat(){
  const turn=++serial,line=state.view,group=plans.get(line),merge=group?'&sources='+group.ids.map(encodeURIComponent).join(','):'',account=lxns();let activity;
  if(!view.querySelector('.gr-heat'))view.innerHTML='<p class="gr-note">正在读取…</p>';
  try{activity=await once('activity'+merge,()=>api(url('kind=activity'+merge)));}catch(error){if(turn===serial&&view.isConnected)failed(view,error,paintHeat);return;}
  if(turn!==serial||!view.isConnected)return;
  const kept=group?'all':line,own={plays:activity.plays[kept]||{},updates:activity.updates[kept]||{}},kinds=['plays','updates',...(account?['uploads']:[])];
  // Days with records worked out here count what changed in it. The annual record, which reaches further back, fills in the days before.
  if(planOf(line)&&mine().length){
   // Imported history can reach further back still, with days in between that only the annual record knows.
   const synced=mine().filter(p=>!p.history&&!(p.baseline&&p.id<0)).at(-1),from=synced?dayKey(synced.time):'';own.updates=Object.fromEntries(Object.entries(own.updates).filter(([k])=>k<from));
   for(const p of mine())if(p.changeCount)own.updates[dayKey(p.time)]=(own.updates[dayKey(p.time)]||0)+p.changeCount;
  }
  if(!kinds.includes(state.heat))state.heat=kinds.find(k=>k==='uploads'||Object.keys(own[k]).length)||'plays';
  view.innerHTML=`<div class="gr-tools">${seg('heat','统计内容',kinds.map(k=>[k,HEATS[k][0]]),state.heat)}</div><div class="gr-heat"><p class="gr-note">正在读取…</p></div>`;
  const host=view.querySelector('.gr-heat');let days=own[state.heat];
  if(state.heat==='uploads'){
   try{const {data}=await once('uploads'+account.id,()=>api(lxnsURL(account,'kind=heatmap')));days=Object.fromEntries(Object.entries(data||{}).filter(([k,n])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(n)&&n>0));}
   catch(error){if(turn===serial&&host.isConnected)failed(host,error,paintHeat);return;}
   if(turn!==serial||!host.isConnected)return;
  }
  const keys=Object.keys(days).sort(),unit=HEATS[state.heat][1];
  if(!keys.length){host.innerHTML=`<div class="gr-empty"><b>还没有${HEATS[state.heat][0]}记录</b></div>`;return;}
  let streak=0,longest=0,last=0;for(const k of keys){const t=dayStart(k);streak=t-last===DAY?streak+1:1;longest=Math.max(longest,streak);last=t;}
  const top=keys.reduce((a,b)=>days[b]>=days[a]?b:a),total=keys.reduce((n,k)=>n+days[k],0);
  if(!state.day)state.day=keys.at(-1);
  host.innerHTML=`<div class="gr-strip"><div><small>${HEATS[state.heat][0]}</small><b>${total}</b><em>自 ${dayText(keys[0],false)}</em></div><div><small>活跃天数</small><b>${keys.length}</b><em>天</em></div><div><small>最长连续</small><b>${longest}</b><em>天</em></div><div><small>最多的一天</small><b>${days[top]}</b><em>${dayText(top,false)}</em></div></div><div class="gr-cal-box"></div><div class="gr-dayview"></div>`;
  calendar(host.querySelector('.gr-cal-box'),{days,unit,selected:state.day,onPick:k=>{state.day=k;dayView();}});
  async function dayView(){
   const box=host.querySelector('.gr-dayview'),day=state.day,records=mine().filter(p=>dayKey(p.time)===day),plays=own.plays[day]||0;
   const counts=[plays&&`游玩 ${plays} 首`,own.updates[day]&&`更新 ${own.updates[day]} 张`,state.heat==='uploads'&&days[day]&&`上传 ${days[day]} 条`].filter(Boolean).join(' · ');
   box.innerHTML=`<div class="gr-day"><b>${dayText(day)}</b><span>${counts||'没有记录'}</span></div>${records.map(p=>rowHtml(p,{pick:false})).join('')}<div class="gr-plays">${plays?'<p class="gr-note">正在读取…</p>':''}</div>`;
   wireRows(box);if(!plays)return;
   const list=box.querySelector('.gr-plays'),ids=plans.get(line)?.ids||[line];let data;
   try{data=await once('day:'+ids+day,()=>api(url(`kind=activity&day=${day}&sources=${ids.map(encodeURIComponent).join(',')}`)));}
   catch(error){if(list.isConnected)failed(list,error,dayView);return;}
   if(!list.isConnected||state.day!==day)return;
   list.innerHTML=data.plays.map((r,i)=>`<button type="button" class="gr-play" data-play="${i}"><span class="gr-time">${r.time?clock(r.time):''}${ids.length>1?` <small class="gr-from">${esc(lineName(r.source))}</small>`:''}</span><img src="/jacket/${r.id}" width="32" height="32" loading="lazy" decoding="async" alt=""><span class="gr-title" lang="ja">${esc(r.title)}</span><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]||''}</span><span class="gr-mark">${LAMPS[LAMP_INDEX[r.mark]]||''}</span><b>${r.score.toLocaleString('en-US')}</b></button>`).join('');
   list.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{const r=data.plays[b.dataset.play],row=rows.find(x=>x.id===r.id&&x.level_index===r.level_index);if(row)detail(row);});
  }
  dayView();
 }

 // ---- Shared controls ----
 // Each paint makes the answers still on their way to an earlier one void.
 function paint(){if(!ready)return;serial++;({records:paintRecords,trend:paintTrend,heat:paintHeat})[state.tab]();}
 function repaintKeepingFocus(selector){paint();view.querySelector(selector)?.focus({preventScroll:true});}
 function set(name,value){
  if(name==='order'){state.sort=value.replace('-up','');state.up=value.endsWith('-up');}
  else state[name]=value;
  if(name==='tab'){state.days='all';if(ready)view.innerHTML='';body.dataset.tab=value;body.querySelectorAll('[data-set="tab"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===value));dialog.scrollTop=0;}
  if(name==='view'){showView();return;}
  repaintKeepingFocus(`[data-set="${name}"]${name==='metric'||name==='heat'?`[data-value="${value}"]`:''}`);
 }
 body.addEventListener('click',e=>{const b=e.target.closest('button[data-set]');if(b&&b.getAttribute('aria-pressed')!=='true')set(b.dataset.set,b.dataset.value);});
 body.addEventListener('change',e=>{if(e.target.matches('select[data-set]'))set(e.target.dataset.set,e.target.value);});
 await load();
}

window.DeepChuniGrowth={open:openGrowthRecords,periodText,dayKey,gap,deltaHtml,lampText};
})();
