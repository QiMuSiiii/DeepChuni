// DeepChuni v216 · Compact 22-Version Dual-Era Constant Trajectory + Milestone Strip + Full-Era Matrix (#detailDialog)
(function(){
 'use strict';

 const CACHE_LIMIT143=200;
 const chartCache143=new Map();
 const inflight143=new Map();
 let svgUid143=0;

 function esc143(value){
  return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 }

 function fmtConst143(value){
  return typeof value==='number'&&Number.isFinite(value)?value.toFixed(1):'—';
 }

 function fmtDelta143(delta){
  if(typeof delta!=='number'||!Number.isFinite(delta)||delta===0)return '';
  return (delta>0?'+':'')+delta.toFixed(1);
 }

 function fmtRange143(range){
  if(!range||!Number.isFinite(range.min)||!Number.isFinite(range.max))return '—';
  return range.min===range.max
   ?range.min.toFixed(1)
   :range.min.toFixed(1)+'–'+range.max.toFixed(1);
 }

 function computeYAxis143(values){
  const rawMin=Math.min(...values);
  const rawMax=Math.max(...values);
  const rawSpan=Number((rawMax-rawMin).toFixed(1));

  if(rawSpan<=0.2){
   const mid=Math.round(((rawMin+rawMax)/2)*10)/10;
   const yMin=Math.max(0,Number((mid-0.3).toFixed(1)));
   const yMax=Number((yMin+0.6).toFixed(1));
   const ticks=[0,1,2,3].map(i=>Number((yMin+i*0.2).toFixed(1)));
   return {yMin,yMax,ticks};
  }

  const steps=[0.2,0.3,0.4,0.5,1.0,1.5,2.0];
  for(const step of steps){
   const pad=Math.max(0.14,rawSpan*0.16);
   let lo=Math.max(0,Number((Math.floor((rawMin-pad)/step+1e-9)*step).toFixed(1)));
   let hi=Number((Math.ceil((rawMax+pad)/step-1e-9)*step).toFixed(1));
   if(hi-lo<0.6){
    hi=Number((lo+Math.ceil(0.6/step)*step).toFixed(1));
   }
   const intervals=Math.round((hi-lo)/step);
   if(intervals>=3&&intervals<=5){
    const ticks=[];
    for(let i=0;i<=intervals;i++){
     ticks.push(Number((lo+i*step).toFixed(1)));
    }
    return {yMin:lo,yMax:hi,ticks};
   }
  }

  const fallbackPad=Math.max(0.2,rawSpan*0.2);
  const yMin=Math.max(0,Number((rawMin-fallbackPad).toFixed(1)));
  const yMax=Number((Math.max(rawMax+fallbackPad,yMin+0.6)).toFixed(1));
  const step=(yMax-yMin)/4;
  const ticks=[0,1,2,3,4].map(i=>Number((yMin+i*step).toFixed(1)));
  return {yMin,yMax,ticks};
 }

 function buildSmoothPath143(segment){
  if(!segment||segment.length<2)return '';
  let d=`M ${segment[0].x.toFixed(1)} ${segment[0].y.toFixed(1)}`;
  for(let i=1;i<segment.length;i++){
   const prev=segment[i-1];
   const curr=segment[i];
   const midX=((prev.x+curr.x)/2).toFixed(1);
   d+=` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
 }

 // Compress consecutive identical constants into high-density milestone spans
 function buildConstantSpans216(series){
  const list=Array.isArray(series)?series:[];
  const spans=[];
  for(const pt of list){
   if(typeof pt?.constant!=='number'||!Number.isFinite(pt.constant))continue;
   const era=Number(pt.version)<20000?'old':'new';
   const last=spans[spans.length-1];
   if(last&&last.constant===pt.constant&&last.era===era){
    last.endCode=pt.code;
    last.endVersion=pt.version;
    last.count++;
   }else{
    const prevSpan=last||null;
    const isEraShift=Boolean(prevSpan&&prevSpan.era!==era);
    const delta=prevSpan?Number((pt.constant-prevSpan.constant).toFixed(1)):0;
    spans.push({
     era,
     startCode:pt.code,
     endCode:pt.code,
     startVersion:pt.version,
     endVersion:pt.version,
     constant:pt.constant,
     level:pt.level||'',
     accent:pt.accent||'#0284c7',
     count:1,
     delta:Object.is(delta,-0)?0:delta,
     isEraShift
    });
   }
  }
  return spans;
 }

 function renderMilestonesBar216(series){
  const spans=buildConstantSpans216(series);
  if(!spans.length)return '';
  const items=spans.map((sp,idx)=>{
   const rangeLabel=sp.startCode===sp.endCode?sp.startCode:(sp.startCode+'–'+sp.endCode);
   const deltaTxt=idx===0?'':fmtDelta143(sp.delta);
   const deltaCls=idx===0?'':(sp.isEraShift?' is-shift':sp.delta>0?' is-up':sp.delta<0?' is-down':'');
   const tip=sp.isEraShift
    ?`跨框体重定标 (${rangeLabel})：定数 ${fmtConst143(sp.constant)} (${deltaTxt})`
    :`${rangeLabel} · 定数 ${fmtConst143(sp.constant)}${sp.level?' ('+sp.level+')':''}${deltaTxt?' · '+deltaTxt:''}`;
   return (idx>0?`<span class="ch216-span-arrow${sp.isEraShift?' is-shift':''}" aria-hidden="true">${sp.isEraShift?'⟫':'→'}</span>`:'')
    +`<span class="ch216-span-chip${deltaCls}" style="--sp-accent:${esc143(sp.accent)}" title="${esc143(tip)}">`
    +`<span class="ch216-span-ver">${esc143(rangeLabel)}</span>`
    +`<b class="ch216-span-val">${esc143(fmtConst143(sp.constant))}</b>`
    +(deltaTxt?`<em class="ch216-span-delta${deltaCls}">${esc143(deltaTxt)}</em>`:'')
    +`</span>`;
  }).join('');
  return `<div class="ch216-milestones" aria-label="定数变迁里程碑">`
   +`<span class="ch216-ms-label">变迁</span>`
   +`<div class="ch216-ms-track">${items}</div>`
   +`</div>`;
 }

 function buildConstantHistorySvg143(eraKey,points){
  const list=Array.isArray(points)?points:[];
  const activeValues=list.filter(p=>typeof p?.constant==='number'&&Number.isFinite(p.constant)).map(p=>p.constant);
  if(!activeValues.length)return '';

  const count=list.length;
  const isDenseOld=eraKey==='old'&&count>=10;
  const leftPad=54;
  const rightPad=28;
  const colStep=isDenseOld?49:(count<=10?58:52);
  const svgW=count>1?leftPad+(count-1)*colStep+rightPad:leftPad+rightPad+40;
  const svgH=226;
  const plotTop=58;
  const plotBottom=156;
  const plotH=plotBottom-plotTop;
  const axisY=162;
  const badgeY=172;
  const badgeH=42;
  const badgeW=isDenseOld?44:48;
  const gridLeft=40;
  const gridRight=svgW-8;

  const {yMin,yMax,ticks}=computeYAxis143(activeValues);
  const span=Math.max(0.1,yMax-yMin);
  const yOf=val=>plotBottom-((val-yMin)/span)*plotH;
  const xOf=idx=>leftPad+idx*colStep;

  const uid=++svgUid143;
  const areaGradId='ch143Area_'+uid;
  const lineGradId='ch143Line_'+uid;

  const plotted=list.map((pt,idx)=>{
   const valid=typeof pt?.constant==='number'&&Number.isFinite(pt.constant);
   return {
    ...pt,
    idx,
    x:xOf(idx),
    y:valid?yOf(pt.constant):null,
    valid
   };
  });

  // Split into contiguous valid segments so missing/unreleased versions break cleanly.
  const segments=[];
  let currentSeg=[];
  for(const pt of plotted){
   if(pt.valid){
    currentSeg.push(pt);
   }else if(currentSeg.length){
    segments.push(currentSeg);
    currentSeg=[];
   }
  }
  if(currentSeg.length)segments.push(currentSeg);

  const gridMarkup=ticks.map(t=>{
   const y=yOf(t);
   return `<line class="ch143-grid-line" x1="${gridLeft}" y1="${y.toFixed(1)}" x2="${gridRight}" y2="${y.toFixed(1)}"/>`
    +`<text class="ch143-y-label" x="34" y="${(y+3.5).toFixed(1)}">${t.toFixed(1)}</text>`;
  }).join('');

  const segmentsMarkup=segments.map(seg=>{
   if(seg.length<2)return '';
   const lineD=buildSmoothPath143(seg);
   const first=seg[0],last=seg[seg.length-1];
   const areaD=`${lineD} L ${last.x.toFixed(1)} ${plotBottom} L ${first.x.toFixed(1)} ${plotBottom} Z`;
   return `<path class="ch143-area" d="${areaD}" fill="url(#${areaGradId})"/>`
    +`<path class="ch143-line-glow" d="${lineD}"/>`
    +`<path class="ch143-line" d="${lineD}" stroke="url(#${lineGradId})"/>`;
  }).join('');

  const nodesMarkup=plotted.map(pt=>{
   if(!pt.valid)return '';
   const dVal=typeof pt.delta==='number'&&Number.isFinite(pt.delta)?pt.delta:0;
   const deltaCls=dVal>0?' is-up':dVal<0?' is-down':'';
   const hasDelta=dVal!==0;
   const star=pt.evidence==='historical-op-crosscheck'?'*':'';
   const constStr=fmtConst143(pt.constant)+star;
   const deltaStr=hasDelta?fmtDelta143(dVal):'';
   const capW=hasDelta?(isDenseOld?44:46):(isDenseOld?40:42);
   const capH=hasDelta?32:21;
   const capX=pt.x-capW/2;
   const capY=Math.max(4,pt.y-(hasDelta?11:10)-capH);
   const titleParts=[
    `CHUNITHM ${pt.label||pt.code}`,
    pt.year?`(${pt.year})`:'',
    `定数 ${fmtConst143(pt.constant)}${pt.level?' ('+pt.level+')':''}`,
    hasDelta?`较前版 ${deltaStr}`:'',
    star?'历史实测交叉核对参考':''
   ].filter(Boolean).join(' · ');

   return `<g class="ch143-node${deltaCls}" data-version="${pt.version}">`
    +`<title>${esc143(titleParts)}</title>`
    +`<line class="ch143-drop${deltaCls}" x1="${pt.x.toFixed(1)}" y1="${(pt.y+5).toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="${axisY}"/>`
    +(hasDelta?`<circle class="ch143-halo${deltaCls}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="10"/>`:'')
    +`<circle class="ch143-dot${deltaCls}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${hasDelta?'5.2':'4.5'}"/>`
    +`<circle class="ch143-dot-core${deltaCls}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${hasDelta?'2.2':'1.8'}"/>`
    +`<rect class="ch143-cap-box${deltaCls}" x="${capX.toFixed(1)}" y="${capY.toFixed(1)}" width="${capW}" height="${capH}" rx="${hasDelta?'8':'7.5'}"/>`
    +`<text class="ch143-cap-val${deltaCls}" x="${pt.x.toFixed(1)}" y="${(capY+(hasDelta?13:14)).toFixed(1)}">${esc143(constStr)}</text>`
    +(hasDelta?`<text class="ch143-cap-delta${deltaCls}" x="${pt.x.toFixed(1)}" y="${(capY+25.5).toFixed(1)}">${esc143(deltaStr)}</text>`:'')
    +`</g>`;
  }).join('');

  const medalsMarkup=plotted.map(pt=>{
   const dVal=typeof pt.delta==='number'&&Number.isFinite(pt.delta)?pt.delta:0;
   const deltaCls=pt.valid?(dVal>0?' is-up':dVal<0?' is-down':''):'';
   const stateCls=pt.valid?' is-active':' is-empty';
   const bx=pt.x-badgeW/2;
   const accent=pt.accent||'#0284c7';
   const subTxt=pt.level||'—';
   const medalTip=pt.valid
    ?`${pt.label||pt.code} (${pt.year||''}) · 定数 ${fmtConst143(pt.constant)}${pt.level?' · 等级 '+pt.level:''}`
    :`${pt.label||pt.code} (${pt.year||''}) · ${pt.level?'等级 '+pt.level+'（暂无实测定数）':'该版本未登场或暂无记录'}`;

   return `<g class="ch143-ver-medal${stateCls}${deltaCls}" data-ver-code="${esc143(pt.code)}">`
    +`<title>${esc143(medalTip)}</title>`
    +`<rect class="ch143-ver-bg" x="${bx.toFixed(1)}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="8.5"/>`
    +`<rect class="ch143-ver-tint" x="${bx.toFixed(1)}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="8.5" fill="${esc143(accent)}"/>`
    +`<rect class="ch143-ver-bar" x="${(bx+7).toFixed(1)}" y="${badgeY+4.5}" width="${badgeW-14}" height="3.8" rx="1.9" fill="${esc143(accent)}"/>`
    +`<text class="ch143-ver-code" x="${pt.x.toFixed(1)}" y="${badgeY+23}">${esc143(pt.code)}</text>`
    +`<text class="ch143-ver-lvl" x="${pt.x.toFixed(1)}" y="${badgeY+36}">${esc143(subTxt)}</text>`
    +`</g>`;
  }).join('');

  return `<svg class="ch143-svg ch143-svg-${esc143(eraKey)}" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" role="img" aria-label="谱面定数变迁折线图">`
   +`<defs>`
   +`<linearGradient id="${areaGradId}" x1="0" y1="0" x2="0" y2="1">`
   +`<stop offset="0%" class="ch143-area-stop-top"/>`
   +`<stop offset="100%" class="ch143-area-stop-bot"/>`
   +`</linearGradient>`
   +`<linearGradient id="${lineGradId}" x1="0" y1="0" x2="1" y2="0">`
   +`<stop offset="0%" class="ch143-line-stop-a"/>`
   +`<stop offset="55%" class="ch143-line-stop-b"/>`
   +`<stop offset="100%" class="ch143-line-stop-c"/>`
   +`</linearGradient>`
   +`</defs>`
   +`<g class="ch143-grid">${gridMarkup}</g>`
   +`<line class="ch143-axis-line" x1="${gridLeft}" y1="${axisY}" x2="${gridRight}" y2="${axisY}"/>`
   +`<g class="ch143-curves">${segmentsMarkup}</g>`
   +`<g class="ch143-nodes">${nodesMarkup}</g>`
   +`<g class="ch143-medals">${medalsMarkup}</g>`
   +`</svg>`;
 }

 function renderMatrixBlock216(eraKey,title,subtitle,points,cols){
  const list=Array.isArray(points)?points:[];
  if(!list.length)return '';
  const activeCount=list.filter(p=>typeof p?.constant==='number'&&Number.isFinite(p.constant)).length;
  const cells=list.map(pt=>{
   const valid=typeof pt?.constant==='number'&&Number.isFinite(pt.constant);
   const dVal=valid&&typeof pt.delta==='number'&&Number.isFinite(pt.delta)?pt.delta:0;
   const deltaCls=dVal>0?' is-up':dVal<0?' is-down':'';
   const deltaTxt=dVal!==0?fmtDelta143(dVal):'';
   const star=pt.evidence==='historical-op-crosscheck'?'*':'';
   const tip=valid
    ?`${pt.label||pt.code} (${pt.year||''}) · 定数 ${fmtConst143(pt.constant)}${pt.level?' ('+pt.level+')':''}${deltaTxt?' · '+deltaTxt:''}`
    :`${pt.label||pt.code} (${pt.year||''}) · 该版本未登场或暂无记录`;
   return `<div class="ch216-cell${valid?' is-active':' is-empty'}${deltaCls}" style="--cell-accent:${esc143(pt.accent||'#0284c7')}" data-ver-code="${esc143(pt.code)}" title="${esc143(tip)}">`
    +`<span class="ch216-cell-bar" aria-hidden="true"></span>`
    +`<div class="ch216-cell-top"><span class="ch216-cell-code">${esc143(pt.code)}</span>${valid&&pt.level?`<span class="ch216-cell-lvl">${esc143(pt.level)}</span>`:''}</div>`
    +`<div class="ch216-cell-bot"><b class="ch216-cell-val">${valid?esc143(fmtConst143(pt.constant)+star):'—'}</b>${deltaTxt?`<em class="ch216-cell-delta${deltaCls}">${esc143(deltaTxt)}</em>`:''}</div>`
    +`</div>`;
  }).join('');
  return `<div class="ch216-matrix-group ch216-matrix-${esc143(eraKey)}" data-era="${esc143(eraKey)}">`
   +`<div class="ch216-matrix-head"><span class="ch216-matrix-title">${esc143(title)}</span><span class="ch216-matrix-sub">${esc143(subtitle)} · ${activeCount}/${list.length} 版有记录</span></div>`
   +`<div class="ch216-matrix-grid" style="--ch216-cols:${cols}">${cells}</div>`
   +`</div>`;
 }

 function renderEraPanel216(panelKey,active,eraKey,title,subtitle,points,range,adjustments){
  const svg=buildConstantHistorySvg143(eraKey,points);
  if(!svg)return '';
  const hasRefEvidence=(points||[]).some(p=>p&&p.evidence==='historical-op-crosscheck');
  const adjCls=adjustments>0?' is-adj':' is-flat';
  const firstActiveIdx=(points||[]).findIndex(p=>typeof p?.constant==='number'&&Number.isFinite(p.constant));
  return `<div class="ch143-era-card ch143-era-${esc143(eraKey)} ch216-panel${active?' is-active':''}" data-ch216-panel="${esc143(panelKey)}"${active?'':' hidden'}>`
   +`<div class="ch143-era-head">`
   +`<div class="ch143-era-heading">`
   +`<span class="ch143-era-title">${esc143(title)}</span>`
   +`<span class="ch143-era-sub">${esc143(subtitle)}</span>`
   +`</div>`
   +`<div class="ch143-era-stats">`
   +`<span class="ch143-stat-pill">范围 <b>${esc143(fmtRange143(range))}</b></span>`
   +`<span class="ch143-stat-pill${adjCls}">调整 <b>${Number(adjustments)||0}</b> 次</span>`
   +`</div>`
   +`</div>`
   +`<div class="ch143-chart-well">`
   +`<div class="ch143-chart-scroll" data-first-active="${firstActiveIdx}">${svg}</div>`
   +`<div class="ch143-scroll-hint ch143-scroll-hint-${esc143(eraKey)}" aria-hidden="true">← 左右滑动查看本世代全版本 →</div>`
   +`</div>`
   +`<p class="ch143-era-foot">空白与断线表示该版本未登场或暂无记录${hasRefEvidence?' · 标有 * 为历史实测交叉核对参考定数':''}</p>`
   +`</div>`;
 }

 function renderConstantHistoryMarkup143(data){
  const summary=data?.summary||{};
  const latestJp=summary.latestJp||null;
  const latestCn=summary.latestCn||null;
  const isDiff=Boolean(latestJp&&latestCn&&latestJp.constant!==latestCn.constant);

  const badges=[];
  if(latestJp){
   const jpPrefix=latestJp.isCurrentLatest===false?'日服末版':'日服最新';
   badges.push(
    `<span class="ch143-badge ch143-badge-jp">`
    +`<span class="ch143-badge-k">${esc143(jpPrefix)}</span>`
    +`<b class="ch143-badge-v">${esc143(fmtConst143(latestJp.constant))}</b>`
    +`<small class="ch143-badge-ver">(${esc143(latestJp.code)})</small>`
    +`</span>`
   );
  }
  if(latestCn){
   const cnTitle=isDiff
    ?` title="${esc143(`日服最新 ${fmtConst143(latestJp.constant)} 与国服现行 ${fmtConst143(latestCn.constant)} 相差 ${fmtDelta143(Number((latestJp.constant-latestCn.constant).toFixed(1)))}`)}"`
    :'';
   badges.push(
    `<span class="ch143-badge ch143-badge-cn${isDiff?' is-diff':''}"${cnTitle}>`
    +`<span class="ch143-badge-k">国服现行</span>`
    +`<b class="ch143-badge-v">${esc143(fmtConst143(latestCn.constant))}</b>`
    +`<small class="ch143-badge-ver">(${esc143(latestCn.code)})</small>`
    +`</span>`
   );
  }else if(latestJp){
   badges.push(`<span class="ch143-badge ch143-badge-muted">国服暂未实装</span>`);
  }

  const headHtml=`<div class="ch143-head">`
   +`<div class="ch143-title-wrap">`
   +`<span class="ch143-title-bar" aria-hidden="true"></span>`
   +`<h3 class="ch143-title">谱面定数变迁</h3>`
   +`</div>`
   +(badges.length?`<div class="ch143-compare-pills">${badges.join('')}</div>`:'')
   +`</div>`;

  if(!summary.totalRecords){
   return headHtml+`<div class="ch143-empty">该谱面暂无历史定数档案记录。</div>`;
  }

  const oldSeries=Array.isArray(data?.oldEra)?data.oldEra:[];
  const newSeries=Array.isArray(data?.newEra)?data.newEra:[];
  const unifiedSeries=Array.isArray(data?.series)&&data.series.length
   ?data.series
   :[...oldSeries,...newSeries];

  const hasNew=summary.hasNewEra??newSeries.some(p=>typeof p?.constant==='number'&&Number.isFinite(p.constant));
  const hasOld=summary.hasOldEra??oldSeries.some(p=>typeof p?.constant==='number'&&Number.isFinite(p.constant));

  const defaultTab=hasNew?'new':hasOld?'old':'matrix';
  const tabs=[];
  if(hasNew)tabs.push({key:'new',short:'新框',sub:' NEW–MATE',count:newSeries.filter(p=>p.constant!==null).length});
  if(hasOld)tabs.push({key:'old',short:'旧框',sub:' ORI–PL',count:oldSeries.filter(p=>p.constant!==null).length});
  tabs.push({key:'matrix',short:`全${unifiedSeries.length}代`,sub:'速查',count:summary.totalRecords});

  const tabBarHtml=`<div class="ch216-tabs" role="tablist" aria-label="定数变迁视图切换">`
   +tabs.map(t=>{
    const active=t.key===defaultTab;
    return `<button type="button" class="ch216-tab${active?' is-active':''}" role="tab" aria-selected="${active?'true':'false'}" data-ch216-tab="${esc143(t.key)}">`
     +`<span class="ch216-tab-lbl">${esc143(t.short)}<span class="ch216-tab-sub">${esc143(t.sub)}</span></span>`
     +`<small>${t.count}</small>`
     +`</button>`;
   }).join('')
   +`</div>`;

  const milestonesHtml=renderMilestonesBar216(unifiedSeries);

  const panels=[];
  if(hasNew){
   panels.push(renderEraPanel216(
    'new',
    defaultTab==='new',
    'new',
    '新框定数轨迹',
    `NEW ～ MATE · 共 ${newSeries.length} 代`,
    newSeries,
    summary.newEraRange,
    summary.newEraAdjustments
   ));
  }
  if(hasOld){
   panels.push(renderEraPanel216(
    'old',
    defaultTab==='old',
    'old',
    '旧框定数轨迹',
    `ORIGIN ～ PL · 共 ${oldSeries.length} 代（旧定标 Lv.1–14）`,
    oldSeries,
    summary.oldEraRange,
    summary.oldEraAdjustments
   ));
  }

  const hasRefAll=unifiedSeries.some(p=>p&&p.evidence==='historical-op-crosscheck');
  const matrixCard=`<div class="ch143-era-card ch216-matrix-card ch216-panel${defaultTab==='matrix'?' is-active':''}" data-ch216-panel="matrix"${defaultTab==='matrix'?'':' hidden'}>`
   +(newSeries.length?renderMatrixBlock216('new','新框世代','NEW – MATE',newSeries,5):'')
   +(oldSeries.length?renderMatrixBlock216('old','旧框世代','ORIGIN – PARADISE LOST',oldSeries,6):'')
   +`<p class="ch143-era-foot">绿标表示较前版升定数，红标表示降定数，浅灰「—」表示未登场${hasRefAll?' · 标有 * 为历史实测交叉核对参考定数':''}</p>`
   +`</div>`;
  panels.push(matrixCard);

  const sourceCredit=`<p class="ch143-source-credit">历代定数资料 · <a href="https://unknnownnn003.github.io/chuni-const/" target="_blank" rel="noopener noreferrer">CHUNITHM 历代定数档案</a></p>`;
  return headHtml+milestonesHtml+tabBarHtml+`<div class="ch143-eras">${panels.join('')}</div>`+sourceCredit;
 }

 function fetchConstantHistory143(songId,difficulty){
  const key=songId+':'+difficulty;
  if(chartCache143.has(key))return Promise.resolve(chartCache143.get(key));
  if(inflight143.has(key))return inflight143.get(key);
  const url='/api/chart/constant-history?songId='+encodeURIComponent(songId)+'&difficulty='+encodeURIComponent(difficulty);
  const req=fetch(url,{credentials:'same-origin'})
   .then(async res=>{
    let payload=null;
    try{payload=await res.json();}catch{}
    if(!res.ok||!payload||payload.error)throw new Error(payload?.error||'读取定数变迁失败');
    if(chartCache143.size>=CACHE_LIMIT143){
     chartCache143.delete(chartCache143.keys().next().value);
    }
    chartCache143.set(key,payload);
    return payload;
   })
   .finally(()=>{
    if(inflight143.get(key)===req)inflight143.delete(key);
   });
  inflight143.set(key,req);
  return req;
 }

 function bindChartDragPan182(section){
  if(!section||typeof section.querySelectorAll!=='function')return;
  section.querySelectorAll('.ch143-chart-scroll').forEach(scroller=>{
   if(scroller.dataset.dragBound182==='1')return;
   scroller.dataset.dragBound182='1';
   let dragging=false,pointerId=null,startX=0,startScroll=0;
   const stop=()=>{
    if(!dragging)return;
    dragging=false;
    scroller.classList.remove('is-dragging');
    if(pointerId!==null&&scroller.hasPointerCapture?.(pointerId)){
     try{scroller.releasePointerCapture(pointerId);}catch{}
    }
    pointerId=null;
   };
   scroller.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button!==0)return;
    if(scroller.scrollWidth<=scroller.clientWidth+2)return;
    dragging=true;
    pointerId=e.pointerId;
    startX=e.clientX;
    startScroll=scroller.scrollLeft;
    scroller.classList.add('is-dragging');
    try{scroller.setPointerCapture(pointerId);}catch{}
    e.preventDefault();
   });
   scroller.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==pointerId)return;
    scroller.scrollLeft=startScroll-(e.clientX-startX);
   });
   scroller.addEventListener('pointerup',stop);
   scroller.addEventListener('pointercancel',stop);
   scroller.addEventListener('lostpointercapture',stop);
   scroller.addEventListener('wheel',e=>{
    const maxScroll=scroller.scrollWidth-scroller.clientWidth;
    if(maxScroll<=2)return;
    if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    const next=Math.max(0,Math.min(maxScroll,scroller.scrollLeft+e.deltaY));
    if(Math.abs(next-scroller.scrollLeft)>0.5){
     e.preventDefault();
     scroller.scrollLeft=next;
    }
   },{passive:false});
  });
 }

 function bindTabs216(section){
  if(!section||typeof section.querySelectorAll!=='function')return;
  section.querySelectorAll('[data-ch216-tab]').forEach(btn=>{
   if(btn.dataset.tabBound216==='1')return;
   btn.dataset.tabBound216='1';
   btn.addEventListener('click',()=>{
    const key=btn.dataset.ch216Tab;
    section.querySelectorAll('[data-ch216-tab]').forEach(b=>{
     const on=b.dataset.ch216Tab===key;
     b.classList.toggle('is-active',on);
     b.setAttribute('aria-selected',on?'true':'false');
    });
    section.querySelectorAll('[data-ch216-panel]').forEach(p=>{
     const on=p.dataset.ch216Panel===key;
     p.hidden=!on;
     p.classList.toggle('is-active',on);
    });
    alignChartScroll143(section);
   });
  });
 }

 function alignChartScroll143(section){
  if(!section||typeof section.querySelectorAll!=='function')return;
  const run=()=>{
   section.querySelectorAll('.ch143-chart-scroll').forEach(scroller=>{
    if(scroller.closest('[hidden]'))return;
    const maxScroll=scroller.scrollWidth-scroller.clientWidth;
    const canPan=maxScroll>2;
    scroller.classList.toggle('is-pannable182',canPan);
    const hint=scroller.parentElement?.querySelector('.ch143-scroll-hint');
    if(hint)hint.style.display=canPan?'block':'none';
    if(canPan)scroller.scrollLeft=maxScroll;
   });
  };
  run();
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(run);
  bindChartDragPan182(section);
  bindTabs216(section);
 }

 function mountConstantHistoryChart143(container,row){
  if(!container||!row)return;
  const songId=Number(row.id);
  const diff=Number(row.level_index);
  if(!Number.isInteger(songId)||songId<0||!Number.isInteger(diff)||diff<0||diff>4)return;

  const chartKey=songId+':'+diff;
  let section=container.querySelector('#constantHistory143');
  if(!section){
   section=document.createElement('section');
   section.id='constantHistory143';
   section.className='ch143-section';
   container.appendChild(section);
  }
  section.dataset.chartKey=chartKey;

  if(chartCache143.has(chartKey)){
   section.innerHTML=renderConstantHistoryMarkup143(chartCache143.get(chartKey));
   alignChartScroll143(section);
   return;
  }

  section.innerHTML=`<div class="ch143-head">`
   +`<div class="ch143-title-wrap"><span class="ch143-title-bar" aria-hidden="true"></span><h3 class="ch143-title">谱面定数变迁</h3></div>`
   +`</div>`
   +`<div class="ch143-skeleton" aria-busy="true">`
   +`<span class="ch143-skel-bar"></span>`
   +`<span class="ch143-skel-text">正在读取全 22 代谱面定数轨迹…</span>`
   +`</div>`;

  fetchConstantHistory143(songId,diff)
   .then(data=>{
    if(!section.isConnected||section.dataset.chartKey!==chartKey)return;
    section.innerHTML=renderConstantHistoryMarkup143(data);
    alignChartScroll143(section);
   })
   .catch(()=>{
    if(!section.isConnected||section.dataset.chartKey!==chartKey)return;
    section.innerHTML=`<div class="ch143-head">`
     +`<div class="ch143-title-wrap"><span class="ch143-title-bar" aria-hidden="true"></span><h3 class="ch143-title">谱面定数变迁</h3></div>`
     +`</div>`
     +`<div class="ch143-empty">历史定数数据暂时无法读取，请稍后重试。</div>`;
   });
 }

 const rootGlobal=typeof window!=='undefined'?window:globalThis;
 rootGlobal.mountConstantHistoryChart143=mountConstantHistoryChart143;
 rootGlobal.buildConstantHistorySvg143=buildConstantHistorySvg143;
 rootGlobal.renderConstantHistoryMarkup143=renderConstantHistoryMarkup143;
 rootGlobal.computeConstantHistoryYAxis143=computeYAxis143;
 rootGlobal.buildConstantSpans216=buildConstantSpans216;
})();
