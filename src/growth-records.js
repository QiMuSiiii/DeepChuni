// 成长记录: sync records, trends and activity. Loaded with the report (insights198.js) as one chunk.
(function(){
'use strict';
const DAY=864e5,UTC8=288e5,WEEK='日一二三四五六';
const PROVIDER={lxns:'落雪',fish:'水鱼',direct:'直连',rinnet:'RinNET',shironet:'ShiroNet',munet:'MuNET',json:'JSON',csv:'CSV'};
const providerName=p=>PROVIDER[p]||p||'其他';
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
function lineChart(host,{series,format,least,label,onPick}){
 host.innerHTML='<div class="gr-plot" tabindex="0" role="group"></div><p class="sr-only197" aria-live="polite"></p>';
 const plot=host.firstElementChild,live=host.lastElementChild;
 plot.setAttribute('aria-label',label+'。用左右方向键查看每次记录，回车选中');
 const stops=[...new Set(series.flatMap(s=>s.points.map(p=>p.t)))].sort((a,b)=>a-b);
 let geo=null,active=-1,tip=null;
 const asOf=(s,t)=>s.points.findLast(p=>p.t<=t)||null;
 function draw(){
  const W=plot.clientWidth,H=plot.clientHeight;if(!W||!H)return;
  const values=series.flatMap(s=>s.points.map(p=>p.v)),min=Math.min(...values),max=Math.max(...values),room=(max-min)*0.12||Math.max(0.05,Math.abs(max)*0.0005);
  const lo=min>=0?Math.max(0,min-room):min-room,hi=max+room,{ticks,digits}=niceTicks(lo,hi,H>240?5:4,least);
  const text=ticks.map(v=>v.toFixed(digits)),left=Math.max(...text.map(t=>t.length))*6.6+12,right=14,top=12,bottom=26;
  const t0=stops[0],t1=stops.at(-1),x=t=>t1>t0?left+(t-t0)/(t1-t0)*(W-left-right):(left+W-right)/2,y=v=>top+(hi-v)/(hi-lo)*(H-top-bottom);
  const years=dayKey(t0).slice(0,4)!==dayKey(t1).slice(0,4),n=Math.max(1,Math.min(Math.floor((W-left)/90),Math.round((t1-t0)/DAY)));
  const dates=t1>t0?Array.from({length:n+1},(_,i)=>t0+(t1-t0)*i/n):[t0];
  geo={x,y};
  plot.innerHTML=`<svg width="${W}" height="${H}" aria-hidden="true">
   ${ticks.map((v,i)=>`<line class="gr-grid" x1="${left}" x2="${W-right}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${left-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${text[i]}</text>`).join('')}
   ${dates.map((t,i)=>`<text x="${x(t).toFixed(1)}" y="${H-7}" text-anchor="${dates.length===1?'middle':i===0?'start':i===dates.length-1?'end':'middle'}">${shortDay(dayKey(t),years)}</text>`).join('')}
   ${series.map(s=>{
    const d=s.points.map((p,i)=>(i?'L':'M')+x(p.t).toFixed(1)+' '+y(p.v).toFixed(1)).join('');
    const area=series.length===1&&s.points.length>1?`<path class="gr-area" d="${d}L${x(s.points.at(-1).t).toFixed(1)} ${H-bottom}L${x(s.points[0].t).toFixed(1)} ${H-bottom}Z"/>`:'';
    return `<g style="--c:${s.color}">${area}<path class="gr-line" d="${d}"/>${s.points.length<=60?s.points.map(p=>`<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${s.points.length<=30?4:3}"/>`).join(''):''}</g>`;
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
   const before=s.points[s.points.indexOf(p)-1],d=p.t===t&&before?gap(p.v,before.v,format):null;
   lines.push({color:s.color,value:format(p.v)+(d?` (${signed(d,format)})`:''),name:s.name});
  });
  const title=dayText(dayKey(t))+(series.some(s=>s.timed&&asOf(s,t)?.t===t)?' '+clock(t):'');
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
 const source=cloudSources.find(s=>s.id===sourceId)||cloudSources.find(s=>s.id===current?.sourceId)||cloudSources[0]||null;
 if(!source){
  body.innerHTML=`<div class="gr-empty"><b>还没有成长记录</b><p>绑定数据源后，每次同步到新成绩都会记下来。</p><div><button type="button" class="btn gold" id="growthGoBind107">${siteUser?'绑定数据源':'登录 / 注册'}</button>${annual}</div></div>`;
  body.querySelector('#growthGoBind107').onclick=()=>show(siteUser?'bindDialog':'siteAccountDialog');
  return;
 }
 const url=query=>'/api/sources/'+encodeURIComponent(source.id)+'/growth?'+query;
 const state={tab:'records',provider:'',days:'all',filter:'all',sort:'time',up:false,limit:40,metric:'rating',off:new Set(['before']),pinned:null,heat:'',day:''};
 let points=[],picked=null,activity=null,serial=0;
 // Results of one opening: LXNS history by version, its uploads by day, and the plays of a day.
 const cache=new Map(),once=(key,load)=>{if(!cache.has(key))cache.set(key,load().catch(e=>{cache.delete(key);throw e;}));return cache.get(key);};
 const ownLxns=cloudSources.find(s=>s.provider==='lxns'&&s.mode!=='developer'),lxnsURL=query=>'/api/sources/'+encodeURIComponent(ownLxns.id)+'/growth?'+query;

 body.dataset.tab='records';
 body.innerHTML=`<div class="gr-top">${seg('tab','查看内容',[['records','同步记录'],['trend','走势'],['heat','热力图']],'records')}<div class="gr-source"></div>${annual}</div><div class="gr-view"><p class="gr-note">正在读取…</p></div>`;
 const view=body.querySelector('.gr-view');
 const failed=(host,error,retry)=>{host.innerHTML=`<div class="gr-empty"><b>没有读取成功</b><p>${esc(error.message)}</p><div><button type="button" class="btn small">重试</button></div></div>`;host.querySelector('button').onclick=retry;};

 async function load(){
  try{points=(await api(url('kind=snapshots&limit=200&digest=1'))).points||[];}
  catch(error){if(body.isConnected)failed(view,error,load);return;}
  if(!body.isConnected)return;
  points.forEach((p,i)=>{
   const prev=points.slice(i+1).find(q=>q.provider===p.provider&&regionOf(q)===regionOf(p));
   p.prev=prev||null;p.top||=[];p.lamps||=[0,0,0];
   p.dRating=prev?gap(p.rating,prev.rating,fixed):null;
   p.dOp=prev&&!p.partial&&!prev.partial?gap(p.op,prev.op,opFixed):null;
  });
  const providers=[...new Set([...points.map(p=>p.provider),...cloudSources.map(s=>s.provider)])].filter(p=>p&&p!=='manual');
  state.provider=points.some(p=>p.provider===source.provider)?source.provider:points[0]?.provider||source.provider;
  body.querySelector('.gr-source').innerHTML=providers.length>1?select('provider','数据源',providers.map(p=>[p,providerName(p)]),state.provider):'';
  pickLatest();paint();
 }
 const mine=()=>points.filter(p=>p.provider===state.provider);
 // A run of syncs is counted along one source and region, whatever the list is filtered or sorted by.
 const lineOf=p=>points.filter(q=>q.provider===p.provider&&regionOf(q)===regionOf(p));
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
 const openReport=(opts)=>window.openAttendanceReport198({sourceId:source.id,...opts});

 // ---- 同步记录 ----
 function rowHtml(p,{pick=true,date=false}={}){
  const lamps=p.lamps.map((n,i)=>n?`<span>${LAMPS[i]} ${n}</span>`:'').join('');
  return `<div class="gr-row" data-id="${p.id}">${pick?`<button type="button" class="gr-pick" role="checkbox" aria-checked="false" aria-label="选择 ${periodText(p.time,p.time)} 的同步"></button>`:''}<button type="button" class="gr-open">
   <span class="gr-time">${date?`<small>${shortDay(dayKey(p.time),dayKey(p.time).slice(0,4)!==dayKey(Date.now()).slice(0,4))}</small> `:''}${clock(p.time)}</span>
   <span class="gr-songs">${p.top.map(([id])=>`<img src="/jacket/${id}" width="32" height="32" loading="lazy" decoding="async" alt="">`).join('')}<span class="gr-count">${p.baseline?'第一次记录':p.changeCount?p.changeCount+' 张':'无谱面变化'}</span><span class="gr-lamps">${lamps}</span></span>
   <span class="gr-num gr-rating"><b>${Number.isFinite(p.rating)?fixed(p.rating):'—'}</b>${deltaHtml(p.dRating,fixed)}</span>
   <span class="gr-num gr-op"><b>${Number.isFinite(p.op)?(p.partial?'≥':'')+opFixed(p.op):'—'}</b>${deltaHtml(p.dOp,opFixed)}</span>${CHEVRON}</button></div>`;
 }
 const wireRows=root=>root.querySelectorAll('.gr-row').forEach(el=>{
  const p=points.find(q=>q.id===Number(el.dataset.id));
  el.querySelector('.gr-open').onclick=()=>openReport({snapshotId:p.id});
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
  const line=range.filter(p=>regionOf(p)===regionOf(last)),from=line.at(-1).prev||line.at(-1),old=line.slice().reverse(),lamps=[0,1,2].map(i=>range.reduce((n,p)=>n+p.lamps[i],0));
  const cell=(name,value,sub,extra='')=>`<div><small>${name}</small><b>${value}</b>${sub}${extra}</div>`;
  return `<div class="gr-strip">
   ${cell('Rating',Number.isFinite(last.rating)?fixed(last.rating):'—',deltaHtml(gap(last.rating,from.rating,fixed),fixed),spark(old.map(p=>p.rating)))}
   ${cell('玩家 OP',Number.isFinite(last.op)?(last.partial?'≥':'')+opFixed(last.op):'—',last.partial||from.partial?'<em></em>':deltaHtml(gap(last.op,from.op,opFixed),opFixed),spark(old.map(p=>p.partial?null:p.op)))}
   ${cell('更新谱面',range.reduce((n,p)=>n+(p.changeCount||0),0),`<em>${range.length} 次同步</em>`)}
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
  if(!mine().length){view.innerHTML=`<div class="gr-empty"><b>${esc(providerName(state.provider))}还没有同步记录</b><p>下次同步到新成绩后开始记录。</p></div>`;return;}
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
   const line=lineOf(points.find(p=>p.id===Number(b.closest('.gr-day').nextElementSibling.dataset.id))).filter(p=>dayKey(p.time)===b.dataset.dayPick);
   picked=[line[0],line.at(-1)];showPicked();
  });
  const more=view.querySelector('[data-more]');if(more)more.onclick=()=>{state.limit+=40;paintRecords();};
  const reset=view.querySelector('[data-reset]');if(reset)reset.onclick=()=>{state.days=state.filter='all';paintRecords();};
  view.querySelector('#growthLatestReport222').onclick=()=>openReport({from:picked[1].id,to:picked[0].id,view:'poster'});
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
  const first=run.at(-1),last=run[0],before=first.prev||first,parts=[['Rating',gap(last.rating,before.rating,fixed),fixed],['OP',last.partial||before.partial?null:gap(last.op,before.op,opFixed),opFixed]].filter(([,d])=>d!=null&&Math.abs(d)>=0.005);
  text.innerHTML=`<b>已选 ${run.length} 次</b><span>${periodText(first.time,last.time)}${hidden?`，${hidden} 次未显示`:''}</span>${parts.map(([n,d,f])=>`<span class="gr-gain">${n} ${deltaHtml(d,f)}</span>`).join('')}`;
 }

 // ---- 走势 ----
 const lxnsHistory=version=>once('history:'+version,async()=>{
  const {data}=await api(lxnsURL('kind=trend'+(version?'&version='+version:''))),items=Array.isArray(data)?data:data?.trend||data?.history||[];
  return items.map(p=>({t:Date.parse(p.date),v:p.rating})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)).sort((a,b)=>a.t-b.t);
 });
 async function paintTrend(){
  const mineNow=mine(),region=regionOf(mineNow[0]||points[0]),turn=++serial,metric=METRICS[state.metric];
  // Rating and OP of two regions are different scales, so only sources of the same region share a chart.
  const all=[...new Set(points.map(p=>p.provider))].map(provider=>({id:provider,name:providerName(provider),color:`var(--gr-${PROVIDER[provider]?provider:'json'})`,timed:true,
   points:points.filter(p=>p.provider===provider&&regionOf(p)===region&&Number.isFinite(metric.value(p))).map(p=>({t:p.time,v:metric.value(p),ref:p})).reverse()})).filter(s=>s.points.length);
  const lxns=state.metric==='rating'&&region==='cn'&&ownLxns?[['history','落雪历史',''],['before','落雪历史 · 中二节奏2026','23000']]:[];
  if(!view.querySelector('.gr-chart')){
   view.innerHTML=`<div class="gr-tools">${seg('metric','指标',Object.entries(METRICS).map(([k,m])=>[k,m.name]),state.metric)}<span class="gr-days"></span></div><div class="gr-legend" role="group" aria-label="显示的曲线"></div><div class="gr-chart"><p class="gr-note">正在读取…</p></div><div class="gr-pinned"></div>`;
  }
  const chart=view.querySelector('.gr-chart');chart.classList.add('is-busy');
  let problem='';
  for(const [id,name,version] of lxns){
   if(state.off.has(id)){all.push({id,name,color:'var(--gr-history)',points:[]});continue;}
   try{all.push({id,name,color:id==='before'?'var(--gr-before)':'var(--gr-history)',points:await lxnsHistory(version)});}
   catch(error){problem=error.message;all.push({id,name,color:'var(--gr-history)',points:[]});}
  }
  if(turn!==serial||!chart.isConnected||state.tab!=='trend')return;
  chart.classList.remove('is-busy');
  const on=all.filter(s=>!state.off.has(s.id)&&s.points.length),end=Math.max(...on.map(s=>s.points.at(-1).t)),start=Math.min(...on.map(s=>s.points[0].t)),ranges=[30,90,365].filter(d=>d<(end-start)/DAY);
  if(state.days!=='all'&&!ranges.includes(Number(state.days)))state.days='all';
  view.querySelector('.gr-days').innerHTML=ranges.length?select('days','时间范围',[['all','全部时间'],...ranges.map(d=>[String(d),d===365?'近一年':`近 ${d} 天`])],state.days):'';
  view.querySelectorAll('[data-set="metric"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===state.metric));
  view.querySelector('.gr-legend').innerHTML=all.length>1?all.map(s=>`<button type="button" data-series="${s.id}" aria-pressed="${!state.off.has(s.id)}" style="--c:${s.id==='before'?'var(--gr-before)':s.color}"><i></i>${esc(s.name)}</button>`).join('')+(problem?`<span class="gr-note">${esc(problem)}</span>`:''):'';
  view.querySelectorAll('[data-series]').forEach(b=>b.onclick=()=>{const id=b.dataset.series;state.off.has(id)?state.off.delete(id):state.off.add(id);paintTrend();});
  const from=state.days==='all'?-Infinity:end-Number(state.days)*DAY,series=on.map(s=>({...s,points:s.points.filter(p=>p.t>=from)})).filter(s=>s.points.length);
  if(series.reduce((n,s)=>n+s.points.length,0)<2)chart.innerHTML=`<div class="gr-empty"><b>${all.some(s=>s.points.length>1)?'没有选中的曲线':'再同步一次新成绩，就能看到走势'}</b></div>`;
  else lineChart(chart,{series,format:metric.format,least:metric.least,label:metric.name+'走势',onPick:p=>{state.pinned=p;pinnedRow();}});
  if(!state.pinned||!points.includes(state.pinned))state.pinned=mineNow[0]||null;
  pinnedRow();
 }
 function pinnedRow(){
  const host=view.querySelector('.gr-pinned');if(!host)return;const p=state.pinned;
  host.innerHTML=p?`<div class="gr-day"><b>${dayText(dayKey(p.time))}</b><span>${esc(providerName(p.provider))}</span></div>${rowHtml(p,{pick:false})}`:'';
  wireRows(host);
 }

 // ---- 热力图 ----
 const HEATS={plays:['游玩次数','次游玩'],updates:['成绩更新','张更新'],uploads:['落雪上传','条上传']};
 async function paintHeat(){
  const turn=++serial;
  if(!activity){
   view.innerHTML='<p class="gr-note">正在读取…</p>';
   try{activity=await api(url('kind=activity'));}catch(error){if(turn===serial&&view.isConnected)failed(view,error,paintHeat);return;}
   if(turn!==serial||!view.isConnected)return;
  }
  const own={plays:activity.plays[state.provider]||{},updates:activity.updates[state.provider]||{}},kinds=['plays','updates',...(state.provider==='lxns'&&ownLxns?['uploads']:[])];
  if(!kinds.includes(state.heat))state.heat=kinds.find(k=>k==='uploads'||Object.keys(own[k]).length)||'plays';
  view.innerHTML=`<div class="gr-tools">${seg('heat','统计内容',kinds.map(k=>[k,HEATS[k][0]]),state.heat)}</div><div class="gr-heat"><p class="gr-note">正在读取…</p></div>`;
  const host=view.querySelector('.gr-heat');let days=own[state.heat];
  if(state.heat==='uploads'){
   try{const {data}=await once('uploads',()=>api(lxnsURL('kind=heatmap')));days=Object.fromEntries(Object.entries(data||{}).filter(([k,n])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(n)&&n>0));}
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
   const counts=[plays&&`游玩 ${plays} 次`,own.updates[day]&&`更新 ${own.updates[day]} 张`,state.heat==='uploads'&&days[day]&&`上传 ${days[day]} 条`].filter(Boolean).join(' · ');
   box.innerHTML=`<div class="gr-day"><b>${dayText(day)}</b><span>${counts||'没有记录'}</span></div>${records.map(p=>rowHtml(p,{pick:false})).join('')}<div class="gr-plays">${plays?'<p class="gr-note">正在读取…</p>':''}</div>`;
   wireRows(box);if(!plays)return;
   const list=box.querySelector('.gr-plays'),provider=state.provider;let data;
   try{data=await once('day:'+provider+day,()=>api(url(`kind=activity&day=${day}&provider=${encodeURIComponent(provider)}`)));}
   catch(error){if(list.isConnected)failed(list,error,dayView);return;}
   if(!list.isConnected||state.day!==day)return;
   list.innerHTML=data.plays.map((r,i)=>`<button type="button" class="gr-play" data-play="${i}"><span class="gr-time">${r.time?clock(r.time):''}</span><img src="/jacket/${r.id}" width="32" height="32" loading="lazy" decoding="async" alt=""><span class="gr-title" lang="ja">${esc(r.title)}</span><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]||''}</span><span class="gr-mark">${LAMPS[LAMP_INDEX[r.mark]]||''}</span><b>${r.score.toLocaleString('en-US')}</b></button>`).join('');
   list.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{const r=data.plays[b.dataset.play],row=rows.find(x=>x.id===r.id&&x.level_index===r.level_index);if(row)detail(row);});
  }
  dayView();
 }

 // ---- Shared controls ----
 function paint(){({records:paintRecords,trend:paintTrend,heat:paintHeat})[state.tab]();}
 function repaintKeepingFocus(selector){paint();view.querySelector(selector)?.focus({preventScroll:true});}
 function set(name,value){
  if(name==='order'){state.sort=value.replace('-up','');state.up=value.endsWith('-up');}
  else state[name]=value;
  if(name==='tab'){state.days='all';view.innerHTML='';body.dataset.tab=value;body.querySelectorAll('[data-set="tab"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===value));dialog.scrollTop=0;}
  if(name==='provider'){state.day='';state.limit=40;state.pinned=null;pickLatest();}
  repaintKeepingFocus(`[data-set="${name}"]${name==='metric'||name==='heat'?`[data-value="${value}"]`:''}`);
 }
 body.addEventListener('click',e=>{const b=e.target.closest('button[data-set]');if(b&&b.getAttribute('aria-pressed')!=='true')set(b.dataset.set,b.dataset.value);});
 body.addEventListener('change',e=>{if(e.target.matches('select[data-set]'))set(e.target.dataset.set,e.target.value);});
 await load();
}

window.DeepChuniGrowth={open:openGrowthRecords,periodText,dayKey,gap,deltaHtml,lampText};
})();
