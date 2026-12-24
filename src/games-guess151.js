// DeepChuni v151 · Song Guessing Hub (猜歌大厅: ChuniWordle / Jacket Lens / Chuni Letters / Higher or Lower)
(function(){
'use strict';

const A=()=>window.DeepChuniArcade151;
let activeSubGame151='wordle';
let guessFilter152={version:'all',genre:'all',constMin:'',constMax:''};

function guessFilterActive152(){
 return guessFilter152.version!=='all'||guessFilter152.genre!=='all'||String(guessFilter152.constMin).trim()!==''||String(guessFilter152.constMax).trim()!=='';
}
function guessFilterKey152(){
 return `${guessFilter152.version}|${guessFilter152.genre}|${guessFilter152.constMin}|${guessFilter152.constMax}`;
}
function applyGuessFilter152(songs){
 const minC=String(guessFilter152.constMin).trim()===''?null:Number(guessFilter152.constMin);
 const maxC=String(guessFilter152.constMax).trim()===''?null:Number(guessFilter152.constMax);
 return (songs||[]).filter(s=>{
  if(guessFilter152.version!=='all'&&String(s.versionName||'')!==guessFilter152.version)return false;
  if(guessFilter152.genre!=='all'&&String(s.genreLabel||'')!==guessFilter152.genre)return false;
  if(minC!=null&&Number.isFinite(minC)){
   if(s.masConst==null||s.masConst<minC-1e-6)return false;
  }
  if(maxC!=null&&Number.isFinite(maxC)){
   if(s.masConst==null||s.masConst>maxC+1e-6)return false;
  }
  return true;
 });
}
function getGuessFilterOptions152(){
 const all=A().getSongDirectory();
 const verMap=new Map(),genres=new Set();
 for(const s of all){
  if(s.versionName&&!verMap.has(s.versionName))verMap.set(s.versionName,Number(s.version)||0);
  if(s.genreLabel)genres.add(s.genreLabel);
 }
 const versions=[...verMap.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 return {versions,genres:[...genres]};
}

// ============================================================================
// 1. ChuniWordle (8-Column Attribute Wordle)
// ============================================================================
let wordleState151={mode:'daily',seed:1,target:null,guesses:[],done:false,won:false};

function initWordle151(){
 const core=A(),all=core.getSongDirectory().filter(s=>s.masConst!=null&&s.bpm>0&&s.masNotes>0);
 const filtered=applyGuessFilter152(all);
 const songs=filtered.length?filtered:all;
 if(!songs.length)return;
 const pool=!guessFilterActive152()&&wordleState151.mode==='daily'?songs.filter(s=>s.masConst>=13.0):songs;
 const src=pool.length?pool:songs;
 const fKey=guessFilterKey152();
 const seedStr=wordleState151.mode==='daily'?`wordle:${core.todayKeyUTC8()}:${fKey}`:`wordle-endless:${wordleState151.seed}:${fKey}`;
 const rng=core.mulberry32(core.hashSeed(seedStr));
 wordleState151.target=src[Math.floor(rng()*src.length)];
 wordleState151.guesses=[];
 wordleState151.done=false;
 wordleState151.won=false;
}

function evalWordleGuess151(g,t){
 const numCmp=(a,b,tol)=>a===b?{st:'exact',ar:'',hint:'完全一致'}:Math.abs(a-b)<=tol?{st:'close',ar:a<b?'↑':'↓',hint:a<b?'目标更高':'目标更低'}:{st:'miss',ar:a<b?'↑':'↓',hint:a<b?'目标更高':'目标更低'};
 const verCmp=(a,b,tol)=>{
  if(a===b)return {st:'exact',ar:'',arKind:'',hint:'版本完全一致'};
  const isEarly=a<b;
  return {
   st:Math.abs(a-b)<=tol?'close':'miss',
   ar:isEarly?'早·EARLY':'晚·LATE',
   arKind:isEarly?'early':'late',
   hint:isEarly?'猜早了（目标版本更晚）':'猜晚了（目标版本更早）'
  };
 };
 return {
  song:g,
  exact:g.id===t.id,
  ver:{val:g.versionName||'—',...verCmp(g.version,t.version,1000)},
  genre:{val:g.genreLabel||'—',st:g.genreLabel===t.genreLabel?'exact':'miss',ar:''},
  artist:{val:g.artist||'—',st:g.artist===t.artist?'exact':(g.artist&&t.artist&&(g.artist.includes(t.artist.slice(0,4))||t.artist.includes(g.artist.slice(0,4)))?'close':'miss'),ar:''},
  designer:{val:g.masDesigner||'—',st:g.masDesigner&&g.masDesigner===t.masDesigner?'exact':'miss',ar:''},
  bpm:{val:String(g.bpm||'—'),...numCmp(g.bpm,t.bpm,15)},
  const:{val:g.masConst!=null?g.masConst.toFixed(1):'—',...numCmp(g.masConst||0,t.masConst||0,0.35)},
  notes:{val:g.masNotes!=null?String(g.masNotes):'—',...numCmp(g.masNotes||0,t.masNotes||0,150)}
 };
}

function guessMyScoreLine164(songId,diff=3){
 const core=A();
 const rec=typeof core?.resolvePlayerChartScore==='function'?core.resolvePlayerChartScore(songId,diff):null;
 if(rec?.played&&Number.isInteger(rec.score)){
  const lamp={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[rec.full_combo]||'';
  return `你的个人最佳：<b>${rec.score.toLocaleString()}</b>${lamp?' · '+lamp:''}${rec.sourceName?` <small>(${core.esc(rec.sourceName)})</small>`:''}`;
 }
 return '你当前档案尚未游玩此谱面';
}

function buildWordleEmojiGrid197(guesses){
 return (guesses||[]).slice().reverse().map(r=>[r.ver,r.genre,r.artist,r.designer,r.bpm,r.const,r.notes].map(c=>c?.st==='exact'?'🟩':c?.st==='close'?'🟨':'⬛').join('')).join('\n')||'⬛⬛⬛⬛⬛⬛⬛';
}

function saveWordleDaily197(won,tries){
 const core=A();
 const today=core.todayKeyUTC8();
 const grid=buildWordleEmojiGrid197(wordleState151.guesses);
 try{localStorage.setItem('chuni-wordle-daily-'+today,JSON.stringify({done:true,won,tries,grid,at:Date.now()}));}catch{}
 core.recordDailyResult?.('wordle',today,{won,tries,max:8,grid});
 core.refreshHomeStrip?.();
}

function renderWordle151(panel){
 const core=A(),esc=core.esc,s=wordleState151;
 if(!s.target)initWordle151();
 const t=s.target;
 const maxTry=8;
 const cell=(c)=>{
  const arHint=c.hint||(c.ar==='↑'?'目标更高':c.ar==='↓'?'目标更低':'');
  const arCls='wd151-ar'+(c.arKind?' is-'+c.arKind:'');
  return `<td class="wd151-cell is-${c.st}" title="${esc(c.val)}${arHint?' · '+esc(arHint):''}"><span class="wd151-pill"><em class="wd151-val">${esc(c.val)}</em>${c.ar?`<b class="${arCls}" role="img" aria-label="${esc(arHint||c.ar)}">${esc(c.ar)}</b>`:''}</span></td>`;
 };

 const rowsHtml=s.guesses.map(r=>`
  <tr class="${r.exact?'is-win':''}">
   <td class="wd151-song"><img src="/jacket/${Number(r.song.jacket||r.song.id)}?v=90" width="32" height="32" alt=""><span>${esc(r.song.title)}</span></td>
   ${cell(r.ver)}${cell(r.genre)}${cell(r.artist)}${cell(r.designer)}${cell(r.bpm)}${cell(r.const)}${cell(r.notes)}
  </tr>`).join('');

 const wdShareTxt197=s.done&&s.mode==='daily'&&typeof core.buildDailyShareText==='function'?core.buildDailyShareText('wordle',core.todayKeyUTC8()):'';
 const revealHtml=s.done&&t?`
  <div class="gs151-reveal is-stacked202${s.won?' is-won':' is-lost'}">
   <div class="gs151-reveal-head202">
    <img src="/jacket/${Number(t.jacket||t.id)}?v=90" width="68" height="68" alt="">
    <div class="gs151-reveal-meta202">
     <b>${s.won?`✦ 第 ${s.guesses.length} 次猜中！`:'答案揭晓'}</b>
     <h4${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.title):''}>${esc(t.title)}</h4>
     <small><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.artist):''}>${esc(t.artist)}</span> · ${esc(t.versionName)} · MAS ${esc(t.masLevel)} (${t.masConst?.toFixed(1)??'—'}) · BPM ${t.bpm} · 物量 ${t.masNotes||'—'}</small>
     <p class="cl151-reveal-myscore">${guessMyScoreLine164(t.id,3)}</p>
    </div>
   </div>
   ${wdShareTxt197?`<pre class="daily197-share-grid" id="wdDailySharePre197">${esc(wdShareTxt197)}</pre>`:''}
   <div class="gs151-reveal-btns">
    ${wdShareTxt197&&typeof core.renderCopyButton==='function'?core.renderCopyButton('wdDailySharePre197','复制无剧透战绩','gold'):''}
    <button type="button" class="btn small" id="wdOpenChart151">查看谱面</button>
    <button type="button" class="btn small gold" id="wdNext151">再来一局 →</button>
   </div>
  </div>`:'';

 panel.innerHTML=`
  <div class="gs151-bar">
   <div class="gs151-mode-grp">
    <button type="button" class="btn small${s.mode==='daily'?' gold':''}" data-wd-mode="daily">每日挑战</button>
    <button type="button" class="btn small${s.mode==='endless'?' gold':''}" data-wd-mode="endless">无尽模式</button>
   </div>
   <span class="gs151-counter">剩余机会 <b>${Math.max(0,maxTry-s.guesses.length)}</b> / ${maxTry}</span>
  </div>
  ${!s.done?`
  <div class="gs151-input-row">
   <div class="cl151-ac-wrap">
    <input type="search" id="wdInput151" placeholder="输入曲名 / 别名 / 拼音" autocomplete="off">
    <div class="ac151-list" id="wdAcList151" hidden role="listbox"></div>
   </div>
   <button type="button" class="btn small" id="wdGiveUp151">看答案</button>
  </div>`:''}
  ${revealHtml}
  <p class="wd151-legend313"><span><b class="wd151-key is-hit"></b>一致</span><span><b class="wd151-key is-near"></b>接近（版本差 1 代、BPM ±15、定数 ±0.3、物量 ±150 以内）</span><span><b class="wd151-ar is-early">早·EARLY</b> 要猜更晚的版本</span><span><b class="wd151-ar is-late">晚·LATE</b> 要猜更早的版本</span><span><b>↑</b> 目标更高，<b>↓</b> 更低</span></p>
  ${rowsHtml?`<div class="wd151-table-wrap" tabindex="0" role="group" aria-label="猜测记录">
   <table class="wd151-table">
    <thead><tr><th>曲目</th><th>版本</th><th>乐曲分类</th><th>曲师</th><th>MAS谱师</th><th>BPM</th><th>MAS定数</th><th>MAS物量</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
   </table>
  </div>`:''}`;

 panel.querySelectorAll('[data-wd-mode]').forEach(b=>{
  b.onclick=()=>{s.mode=b.dataset.wdMode;s.seed=Date.now()%999999;initWordle151();renderWordle151(panel);};
 });
 if(!s.done){
  const excl=new Set(s.guesses.map(g=>g.song.id));
  core.createSongAutocomplete(panel.querySelector('#wdInput151'),panel.querySelector('#wdAcList151'),{
   getExcludeIds:()=>excl,
   onPick:song=>{
    const ev=evalWordleGuess151(song,t);
    s.guesses.unshift(ev);
    if(ev.exact){
     s.done=true;s.won=true;
     if(s.mode==='daily')saveWordleDaily197(true,s.guesses.length);
     else window.recordAnnualGame238?.({kind:'wordle',mode:'endless',won:true});
    }else if(s.guesses.length>=maxTry){
     s.done=true;s.won=false;
     if(s.mode==='daily')saveWordleDaily197(false,maxTry);
     else window.recordAnnualGame238?.({kind:'wordle',mode:'endless',won:false});
    }
    renderWordle151(panel);
   }
  });
  panel.querySelector('#wdGiveUp151').onclick=()=>{s.done=true;s.won=false;if(s.mode==='daily')saveWordleDaily197(false,s.guesses.length||maxTry);else window.recordAnnualGame238?.({kind:'wordle',mode:'endless',won:false});renderWordle151(panel);};
 }else{
  panel.querySelector('#wdOpenChart151')?.addEventListener('click',()=>(core.openChartViewer||((p)=>core.openArcadeHub('chart',p)))({songId:t.id,diff:3}));
  panel.querySelector('#wdNext151')?.addEventListener('click',()=>{s.mode='endless';s.seed=(s.seed||1)+Math.floor(Math.random()*9999)+1;initWordle151();renderWordle151(panel);});
 }
}

// ============================================================================
// 2. Jacket Lens (曲绘显微镜 · Crop / Mosaic / Top-5 Color Palette)
// ============================================================================
let lensState151={mode:'crop',daily:true,seed:1,target:null,stage:1,guesses:[],done:false,won:false,cropOrigin:[0.5,0.5],palette:[]};

function initLens151(){
 const core=A(),all=core.getSongDirectory().filter(s=>s.masConst!=null);
 const filtered=applyGuessFilter152(all);
 const songs=filtered.length?filtered:all;
 if(!songs.length)return;
 const pool=!guessFilterActive152()&&lensState151.daily?songs.filter(s=>s.masConst>=12.5):songs;
 const src=pool.length?pool:songs;
 const fKey=guessFilterKey152();
 const seedStr=lensState151.daily?`lens:${lensState151.mode}:${core.todayKeyUTC8()}:${fKey}`:`lens-e:${lensState151.mode}:${lensState151.seed}:${fKey}`;
 const rng=core.mulberry32(core.hashSeed(seedStr));
 lensState151.target=src[Math.floor(rng()*src.length)];
 lensState151.cropOrigin=[0.24+rng()*0.52,0.24+rng()*0.52];
 lensState151.stage=1;lensState151.guesses=[];lensState151.done=false;lensState151.won=false;lensState151.palette=[];
}

function drawLensCanvas151(canvas,img){
 const s=lensState151,ctx=canvas.getContext('2d',{willReadFrequently:true});
 const sz=300;canvas.width=sz;canvas.height=sz;
 ctx.fillStyle='#0f172a';ctx.fillRect(0,0,sz,sz);
 if(!img||!img.naturalWidth)return;
 const st=s.done?6:s.stage;

 if(s.mode==='crop'){
  const zooms=[5.6,3.8,2.6,1.8,1.3,1.0];
  const z=zooms[Math.min(5,st-1)];
  const sw=img.naturalWidth/z,sh=img.naturalHeight/z;
  const cx=s.cropOrigin[0]*img.naturalWidth,cy=s.cropOrigin[1]*img.naturalHeight;
  const sx=Math.max(0,Math.min(img.naturalWidth-sw,cx-sw/2));
  const sy=Math.max(0,Math.min(img.naturalHeight-sh,cy-sh/2));
  ctx.drawImage(img,sx,sy,sw,sh,0,0,sz,sz);
 }else if(s.mode==='mosaic'){
  const grids=[6,10,16,26,44,300];
  const g=grids[Math.min(5,st-1)];
  if(g>=300){ctx.drawImage(img,0,0,sz,sz);}
  else{
   const tmp=document.createElement('canvas');tmp.width=g;tmp.height=g;
   tmp.getContext('2d').drawImage(img,0,0,g,g);
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(tmp,0,0,g,g,0,0,sz,sz);
   ctx.imageSmoothingEnabled=true;
  }
 }else{
  // Top-5 Color Palette mode: extract dominant quantized buckets
  const tmp=document.createElement('canvas');tmp.width=24;tmp.height=24;
  const tx=tmp.getContext('2d',{willReadFrequently:true});tx.drawImage(img,0,0,24,24);
  const d=tx.getImageData(0,0,24,24).data,buckets=new Map();
  for(let i=0;i<d.length;i+=4){
   const r=Math.round(d[i]/32)*32,g=Math.round(d[i+1]/32)*32,b=Math.round(d[i+2]/32)*32;
   const k=`${r},${g},${b}`;
   buckets.set(k,(buckets.get(k)||0)+1);
  }
  const top=[...buckets.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k])=>'rgb('+k+')');
  s.palette=top;
  if(s.done){
   ctx.drawImage(img,0,0,sz,sz);
  }else{
   const showCnt=Math.min(5,st+1);
   const bandW=sz/showCnt;
   for(let i=0;i<showCnt;i++){ctx.fillStyle=top[i]||'#334155';ctx.fillRect(i*bandW,0,bandW+1,sz);}
   if(st>=4){
    ctx.save();ctx.globalAlpha=st===4?0.22:0.42;ctx.filter=st===4?'blur(18px)':'blur(9px)';
    ctx.drawImage(img,0,0,sz,sz);ctx.restore();
   }
  }
 }
}

function buildLensEmojiGrid197(guesses){
 const line=(guesses||[]).map(g=>g.exact?'🟩':g.skip?'🔍':'⬛').join('');
 return line||'⬛';
}

function saveLensDaily197(won,tries){
 const core=A();
 const today=core.todayKeyUTC8();
 const grid=buildLensEmojiGrid197(lensState151.guesses);
 try{localStorage.setItem('chuni-lens-daily-'+today,JSON.stringify({done:true,won,tries,grid,at:Date.now()}));}catch{}
 core.recordDailyResult?.('lens',today,{won,tries,max:6,grid});
 core.refreshHomeStrip?.();
}

function renderLens151(panel){
 const core=A(),esc=core.esc,s=lensState151;
 if(!s.target)initLens151();
 const t=s.target;
 const lensShareTxt197=s.done&&s.daily&&typeof core.buildDailyShareText==='function'?core.buildDailyShareText('lens',core.todayKeyUTC8()):'';

 panel.innerHTML=`
  <div class="gs151-bar">
   <div class="gs151-mode-grp">
    <button type="button" class="btn small${s.mode==='crop'?' gold':''}" data-lens-mode="crop">微距放大</button>
    <button type="button" class="btn small${s.mode==='mosaic'?' gold':''}" data-lens-mode="mosaic">像素马赛克</button>
    <button type="button" class="btn small${s.mode==='palette'?' gold':''}" data-lens-mode="palette">主色调色盘</button>
   </div>
   <div class="gs151-mode-grp">
    <button type="button" class="btn small${s.daily?' gold':''}" data-lens-daily="1">每日</button>
    <button type="button" class="btn small${!s.daily?' gold':''}" data-lens-daily="0">无尽</button>
   </div>
  </div>
  <div class="lens151-grid">
   <div class="lens151-stage">
    <canvas id="lensCanvas151" width="300" height="300"></canvas>
    <div class="lens151-meta">阶段 <b>${s.done?6:s.stage} / 6</b>${s.stage>=3||s.done?` · ${esc(t.genreLabel)}`:''}${s.stage>=4||s.done?` · ${esc(t.versionName)}`:''}${s.stage>=5||s.done?` · MAS ${esc(t.masLevel)}`:''}</div>
   </div>
   <div class="lens151-play">
    ${!s.done?`
    <div class="cl151-ac-wrap">
     <input type="search" id="lensInput151" placeholder="输入曲名 / 别名 / 拼音 猜这首歌…" autocomplete="off">
     <div class="ac151-list" id="lensAcList151" hidden role="listbox"></div>
    </div>
    <div class="cl151-input-actions" style="margin-top:8px">
     <button type="button" class="btn small" id="lensSkip151">放宽视角 (+线索)</button>
     <button type="button" class="btn small" id="lensGiveUp151">看答案</button>
    </div>`:`
    <div class="gs151-reveal${s.won?' is-won':' is-lost'}">
     <div>
      <b>${s.won?`✦ 第 ${s.guesses.length} 次认出曲绘！`:'答案揭晓'}</b>
      <h4${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.title):''}>${esc(t.title)}</h4>
      <small><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.artist):''}>${esc(t.artist)}</span> · ${esc(t.versionName)} · MAS ${esc(t.masLevel)} (${t.masConst?.toFixed(1)??'—'})</small>
      <p class="cl151-reveal-myscore">${guessMyScoreLine164(t.id,3)}</p>
      ${lensShareTxt197?`<pre class="daily197-share-grid" id="lensDailySharePre197">${esc(lensShareTxt197)}</pre>`:''}
      <div class="gs151-reveal-btns">
       ${lensShareTxt197&&typeof core.renderCopyButton==='function'?core.renderCopyButton('lensDailySharePre197','复制无剧透战绩','gold'):''}
       <button type="button" class="btn small" id="lensChart151">查看谱面</button>
       <button type="button" class="btn small gold" id="lensNext151">下一张 →</button>
      </div>
     </div>
    </div>`}
    <div class="cl151-guess-log">${s.guesses.map((g,i)=>`<div class="cl151-guess-row${g.exact?' is-win':''}"><b>#${i+1}</b><span>${g.skip?'放宽视角':esc(g.title)}</span></div>`).join('')||'<p class="cl151-log-empty">根据局部曲绘细节或色调认出对应的 CHUNITHM 乐曲！</p>'}</div>
   </div>
  </div>`;

 const img=new Image();
 img.crossOrigin='anonymous';
 img.onload=()=>{const cv=panel.querySelector('#lensCanvas151');if(cv)drawLensCanvas151(cv,img);};
 img.src='/jacket/'+Number(t.jacket||t.id)+'?v=90';

 panel.querySelectorAll('[data-lens-mode]').forEach(b=>b.onclick=()=>{s.mode=b.dataset.lensMode;initLens151();renderLens151(panel);});
 panel.querySelectorAll('[data-lens-daily]').forEach(b=>b.onclick=()=>{s.daily=b.dataset.lensDaily==='1';s.seed=Date.now()%999999;initLens151();renderLens151(panel);});

 if(!s.done){
  core.createSongAutocomplete(panel.querySelector('#lensInput151'),panel.querySelector('#lensAcList151'),{
   onPick:song=>{
    const exact=song.id===t.id;
    s.guesses.push({title:song.title,exact,skip:false});
    if(exact){s.done=true;s.won=true;if(s.daily)saveLensDaily197(true,s.guesses.length);else window.recordAnnualGame238?.({kind:'lens',mode:'endless',won:true});}
    else if(s.guesses.length>=6){s.done=true;s.won=false;if(s.daily)saveLensDaily197(false,6);else window.recordAnnualGame238?.({kind:'lens',mode:'endless',won:false});}
    else s.stage=Math.min(6,s.guesses.length+1);
    renderLens151(panel);
   }
  });
  panel.querySelector('#lensSkip151').onclick=()=>{
   s.guesses.push({skip:true,exact:false});
   if(s.guesses.length>=6){s.done=true;s.won=false;if(s.daily)saveLensDaily197(false,6);else window.recordAnnualGame238?.({kind:'lens',mode:'endless',won:false});}else s.stage=Math.min(6,s.guesses.length+1);
   renderLens151(panel);
  };
  panel.querySelector('#lensGiveUp151').onclick=()=>{s.done=true;s.won=false;if(s.daily)saveLensDaily197(false,s.guesses.length||6);else window.recordAnnualGame238?.({kind:'lens',mode:'endless',won:false});renderLens151(panel);};
 }else{
  panel.querySelector('#lensChart151')?.addEventListener('click',()=>(core.openChartViewer||((p)=>core.openArcadeHub('chart',p)))({songId:t.id,diff:3}));
  panel.querySelector('#lensNext151')?.addEventListener('click',()=>{s.daily=false;s.seed=(s.seed||1)+Math.floor(Math.random()*9999)+1;initLens151();renderLens151(panel);});
 }
}

// ============================================================================
// 3. Chuni Letters (6 曲开字母 + URL Hash 零后端出题分享)
// ============================================================================
let lettersState151={songs:[],solved:new Set(),revealed:new Set(),seed:1,customMode:false,customPicks:[]};

function maskTitle151(title,revealed,solved){
 if(solved)return title;
 return [...String(title||'')].map(ch=>{
  if(/[\s\-_!?:;.,'"()[\]【】～~・/＋+&☆★♡♥♪]/.test(ch))return ch;
  const norm=ch.normalize('NFKC').toLowerCase();
  return revealed.has(norm)?ch:'■';
 }).join('');
}

function initLetters151(customIds=null){
 const core=A(),all=core.getSongDirectory().filter(s=>s.title&&s.title.length>=3);
 const byId=new Map(all.map(s=>[s.id,s]));
 let chosen=[];
 if(Array.isArray(customIds)&&customIds.length){
  chosen=customIds.map(id=>byId.get(Number(id))).filter(Boolean).slice(0,6);
 }
 if(!chosen.length){
  const filtered=applyGuessFilter152(all);
  const base=filtered.length?filtered:all;
  const pool=!guessFilterActive152()?base.filter(s=>(s.masConst??0)>=12.5):base;
  const src=pool.length?pool:base;
  const rng=core.mulberry32(core.hashSeed(`letters:${lettersState151.seed}:${core.todayKeyUTC8()}:${guessFilterKey152()}`));
  const used=new Set();
  const limit=Math.min(6,src.length);
  while(chosen.length<limit&&used.size<src.length){
   const item=src[Math.floor(rng()*src.length)];
   if(!used.has(item.id)){used.add(item.id);chosen.push(item);}
  }
 }
 lettersState151.songs=chosen;
 lettersState151.solved=new Set();
 lettersState151.revealed=new Set();
 lettersState151.customMode=false;
}

function decodeLettersHash151(encoded){
 try{
  const pad=encoded.replace(/-/g,'+').replace(/_/g,'/');
  const str=atob(pad+'='.repeat((4-pad.length%4)%4));
  const ids=str.split(',').map(Number).filter(n=>Number.isInteger(n)&&n>=0);
  return ids.length?ids:null;
 }catch{return null;}
}

function renderLetters151(panel){
 const core=A(),esc=core.esc,s=lettersState151;
 if(!s.songs.length)initLetters151();
 const allSolved=s.songs.length>0&&s.songs.every(x=>s.solved.has(x.id));

 if(s.customMode){
  panel.innerHTML=`
   <div class="gs151-bar">
    <strong>自建开字母题单（挑选 2～6 首曲目生成分享链接）</strong>
    <button type="button" class="btn small" id="ltCancelCustom151">返回当前题局</button>
   </div>
   <div class="cl151-ac-wrap">
    <input type="search" id="ltCustomSearch151" placeholder="搜索并添加曲目到自定义题单…" autocomplete="off">
    <div class="ac151-list" id="ltCustomList151" hidden role="listbox"></div>
   </div>
   <div class="lt151-custom-picks">
    ${s.customPicks.map((p,i)=>`<span class="lt151-pick-chip">${i+1}. ${esc(p.title)} <button type="button" data-lt-rm="${p.id}">×</button></span>`).join('')||'<p class="cl151-log-empty">尚未添加曲目（最多 6 首）</p>'}
   </div>
   <div class="gs151-reveal-btns" style="margin-top:10px">
    <button type="button" class="btn gold small" id="ltShareCustom151"${s.customPicks.length<2?' disabled':''}>复制出题分享链接</button>
    <button type="button" class="btn small" id="ltPlayCustom151"${s.customPicks.length<2?' disabled':''}>立即开玩</button>
   </div>`;
  panel.querySelector('#ltCancelCustom151').onclick=()=>{s.customMode=false;renderLetters151(panel);};
  core.createSongAutocomplete(panel.querySelector('#ltCustomSearch151'),panel.querySelector('#ltCustomList151'),{
   getExcludeIds:()=>new Set(s.customPicks.map(x=>x.id)),
   onPick:song=>{if(s.customPicks.length<6){s.customPicks.push(song);renderLetters151(panel);}}
  });
  panel.querySelectorAll('[data-lt-rm]').forEach(b=>b.onclick=()=>{s.customPicks=s.customPicks.filter(x=>x.id!==Number(b.dataset.ltRm));renderLetters151(panel);});
  panel.querySelector('#ltShareCustom151').onclick=()=>{
   const tok=btoa(s.customPicks.map(x=>x.id).join(',')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
   core.copyText(`${location.origin}/#letters=${tok}`,'已复制自定义开字母分享链接！发给好友即可挑战');
  };
  panel.querySelector('#ltPlayCustom151').onclick=()=>{initLetters151(s.customPicks.map(x=>x.id));renderLetters151(panel);};
  return;
 }

 const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
 panel.innerHTML=`
  <div class="gs151-bar">
   <span class="gs151-counter">已解出 <b>${s.solved.size} / ${s.songs.length}</b> · 已翻开字符 <b>${s.revealed.size}</b></span>
   <div class="gs151-mode-grp">
    <button type="button" class="btn small" id="ltNew151">换一批 6 曲</button>
    <button type="button" class="btn small" id="ltMakeCustom151">我要出题分享</button>
    <button type="button" class="btn small" id="ltRevealAll151">全部揭晓</button>
   </div>
  </div>
  <div class="lt151-slots">
   ${s.songs.map((song,idx)=>{
    const done=s.solved.has(song.id);
    const masked=maskTitle151(song.title,s.revealed,done);
    return `<div class="lt151-slot${done?' is-solved':''}">
     <span class="lt151-num">#${idx+1}</span>
     ${done?`<img src="/jacket/${Number(song.jacket||song.id)}?v=90" width="40" height="40" alt="">`:'<span class="lt151-q">?</span>'}
     <div class="lt151-text">
      <code class="lt151-mask">${esc(masked)}</code>
      <small>${done?`<span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(song.artist):''}>${esc(song.artist)}</span> · MAS ${esc(song.masLevel)} (${song.masConst?.toFixed(1)??'—'})`:`${esc(song.genreLabel)} · ${esc(song.versionName)} · MAS ${esc(song.masLevel)}`}</small>
     </div>
    </div>`;
   }).join('')}
  </div>
  ${!allSolved?`
  <div class="lt151-controls">
   <form class="lt151-char-form" id="ltCharForm151">
    <input type="text" id="ltCharInput151" maxlength="2" placeholder="输入任意字母 / 假名 / 汉字翻开">
    <button type="submit" class="btn small">翻开字符</button>
   </form>
   <div class="cl151-ac-wrap">
    <input type="search" id="ltGuessInput151" placeholder="直接猜任意一首曲名（命中即点亮该栏！）" autocomplete="off">
    <div class="ac151-list" id="ltGuessList151" hidden role="listbox"></div>
   </div>
  </div>
  <div class="lt151-kbd" role="group" aria-label="快速翻开字母与数字">
   ${alpha.map(ch=>{
    const low=ch.toLowerCase(),used=s.revealed.has(low);
    const hit=used&&s.songs.some(x=>x.title.normalize('NFKC').toLowerCase().includes(low));
    return `<button type="button" class="lt151-key${used?(hit?' is-hit':' is-miss'):''}" data-lt-ch="${low}"${used?' disabled':''}>${ch}</button>`;
   }).join('')}
  </div>`:`
  <div class="gs151-reveal is-won">
   <div>
    <b>✦ 6 曲开字母全部通关！共翻开 ${s.revealed.size} 个字符</b>
    <div class="gs151-reveal-btns">
     <button type="button" class="btn gold small" id="ltCopyScore151">复制战绩</button>
     <button type="button" class="btn small" id="ltNextSet151">再玩一局 →</button>
    </div>
   </div>
  </div>`}`;

 panel.querySelector('#ltNew151').onclick=()=>{s.seed=(s.seed||1)+Math.floor(Math.random()*9999)+1;initLetters151();renderLetters151(panel);};
 panel.querySelector('#ltMakeCustom151').onclick=()=>{s.customMode=true;renderLetters151(panel);};
 panel.querySelector('#ltRevealAll151').onclick=()=>{s.songs.forEach(x=>s.solved.add(x.id));renderLetters151(panel);};

 const revealChar=raw=>{
  const ch=String(raw||'').trim().normalize('NFKC').toLowerCase()[0];
  if(!ch)return;
  s.revealed.add(ch);
  renderLetters151(panel);
 };
 panel.querySelector('#ltCharForm151')?.addEventListener('submit',e=>{
  e.preventDefault();
  revealChar(panel.querySelector('#ltCharInput151')?.value);
 });
 panel.querySelectorAll('[data-lt-ch]').forEach(b=>b.onclick=()=>revealChar(b.dataset.ltCh));
 if(!allSolved){
  core.createSongAutocomplete(panel.querySelector('#ltGuessInput151'),panel.querySelector('#ltGuessList151'),{
   onPick:song=>{
    if(s.songs.some(x=>x.id===song.id)){
     s.solved.add(song.id);
     if(typeof toast==='function')toast('命中曲目：'+song.title+'！');
     renderLetters151(panel);
    }else{
     if(typeof toast==='function')toast('「'+song.title+'」不在本局的 6 首歌里');
    }
   }
  });
 }else{
  panel.querySelector('#ltCopyScore151')?.addEventListener('click',()=>core.copyText(`DeepChuni 开字母 6 曲全通！仅翻开 ${s.revealed.size} 个字符\nhttps://deepchuni.xyz/`));
  panel.querySelector('#ltNextSet151')?.addEventListener('click',()=>{s.seed=(s.seed||1)+Math.floor(Math.random()*9999)+1;initLetters151();renderLetters151(panel);});
 }
}

// ============================================================================
// 4. Higher or Lower (仅对比 MAS / ULT 谱面 + 4 档猜测难度：好猜 / 标准 / 偏难 / 地狱)
// ============================================================================
let hlState151={track:'const',difficulty:'normal',left:null,right:null,streak:0,over:false,lastCorrect:null};
const HL_TRACKS151={
 const:{label:'定数',val:e=>e.constant,fmt:v=>Number(v).toFixed(1)},
 notes:{label:'物量',val:e=>e.notes,fmt:v=>Number(v).toLocaleString()+' notes'},
 bpm:{label:'BPM',val:e=>e.bpm,fmt:v=>String(v)+' BPM'},
 version:{label:'年代',val:e=>e.version,fmt:(v,e)=>e.versionName||String(v)}
};
const HL_DIFFS169=[
 {id:'easy',label:'好猜',desc:'热门 14+ 曲池（≥14.5）'},
 {id:'normal',label:'标准',desc:'常规热门池（≥13.0）'},
 {id:'hard',label:'偏难',desc:'近差窗口（跨度 ≤1.0）'},
 {id:'hell',label:'地狱',desc:'冷门曲 ≤13.5 · 差≤0.6'}
];

function hlBestKey169(track,diff){return `${track}:${diff||'normal'}`;}
function hlBest151(track,diff=hlState151.difficulty){
 const map=typeof read==='function'?read('chuni-hl-best151',{}):{};
 return Number(map?.[hlBestKey169(track,diff)]??(diff==='normal'?map?.[track]:0)??0);
}
function saveHlBest151(track,val,diff=hlState151.difficulty){
 try{
  const map=read('chuni-hl-best151',{});
  const k=hlBestKey169(track,diff);
  if(val>(map[k]||0)){map[k]=val;localStorage.setItem('chuni-hl-best151',JSON.stringify(map));}
 }catch{}
}

// Strictly build MAS (3) & ULT (4) chart pool only (dedup song for song-level tracks like BPM/version)
function hlEntriesFor169(track,difficulty='normal'){
 const tr=HL_TRACKS151[track]||HL_TRACKS151.const;
 const songLevelTrack=track==='bpm'||track==='version';
 const rawSongs=A().getSongDirectory();
 const filteredSongs=applyGuessFilter152(rawSongs);
 const baseSongs=filteredSongs.length>=2?filteredSongs:rawSongs;
 const entries=[];
 for(const s of baseSongs){
  const diffIndices=songLevelTrack?[3]:[3,4];
  for(const di of diffIndices){
   const dObj=s.diffs?.[di];
   if(!dObj)continue;
   if(di===4&&!s.hasUlt)continue;
   const cVal=Number.isFinite(dObj.constant)?dObj.constant:(di===3&&Number.isFinite(s.masConst)?s.masConst:null);
   const nVal=Number.isFinite(dObj.notesTotal)?dObj.notesTotal:(di===3&&Number.isFinite(s.masNotes)?s.masNotes:null);
   const entry={
    key:`${s.id}:${di}`,
    id:s.id,
    diff:di,
    diffShort:di===4?'ULT':'MAS',
    title:s.title,
    artist:s.artist,
    jacket:s.jacket||s.id,
    level:dObj.level||(di===3?s.masLevel:''),
    constant:cVal,
    notes:nVal,
    bpm:s.bpm,
    version:di===4&&dObj.version?dObj.version:s.version,
    versionName:s.versionName
   };
   const v=tr.val(entry);
   if(Number.isFinite(v)&&v>0)entries.push(entry);
  }
 }
 if(!guessFilterActive152()){
  if(difficulty==='easy'){
   const easyPool=entries.filter(e=>Number.isFinite(e.constant)&&e.constant>=14.5);
   if(easyPool.length>=4)return easyPool;
  }else if(difficulty==='normal'){
   const normPool=entries.filter(e=>Number.isFinite(e.constant)&&e.constant>=13.0);
   if(normPool.length>=4)return normPool;
  }else if(difficulty==='hell'){
   const lowPool=entries.filter(e=>Number.isFinite(e.constant)&&e.constant<=13.5);
   if(lowPool.length>=4)return lowPool;
  }
 }
 return entries;
}

function hlPickNextFor169(pool,anchor,track,difficulty){
 const others=pool.filter(x=>x.key!==anchor.key&&x.id!==anchor.id);
 if(!others.length)return pool[0]||anchor;
 const tr=HL_TRACKS151[track]||HL_TRACKS151.const;
 const av=tr.val(anchor);
 const ac=anchor.constant;
 if(difficulty==='hard'||difficulty==='hell'){
  const maxConstSpan=difficulty==='hell'?0.601:1.001;
  const maxTrackSpan=track==='const'?maxConstSpan:track==='notes'?(difficulty==='hell'?260:380):track==='bpm'?(difficulty==='hell'?16:24):(difficulty==='hell'?1500:2500);
  const narrow=others.filter(x=>{
   const tv=tr.val(x);
   if(Math.abs(tv-av)>maxTrackSpan)return false;
   if(track!=='const'&&Number.isFinite(ac)&&Number.isFinite(x.constant)&&Math.abs(x.constant-ac)>maxConstSpan)return false;
   return true;
  });
  if(narrow.length>=2)return narrow[Math.floor(Math.random()*narrow.length)];
  const byTrackOnly=others.filter(x=>Math.abs(tr.val(x)-av)<=maxTrackSpan);
  if(byTrackOnly.length>=2)return byTrackOnly[Math.floor(Math.random()*byTrackOnly.length)];
 }
 return others[Math.floor(Math.random()*others.length)];
}

function initHl151(track=hlState151.track,difficulty=hlState151.difficulty){
 hlState151.track=track;
 hlState151.difficulty=difficulty;
 const pool=hlEntriesFor169(track,difficulty);
 if(pool.length<2){hlState151={track,difficulty,left:pool[0]||null,right:pool[1]||pool[0]||null,streak:0,over:false,lastCorrect:null};return;}
 const right=pool[Math.floor(Math.random()*pool.length)];
 const left=hlPickNextFor169(pool,right,track,difficulty);
 hlState151={track,difficulty,left,right,streak:0,over:false,lastCorrect:null};
}

function renderHl151(panel){
 const core=A(),esc=core.esc;
 if(!hlState151.left||!hlState151.right)initHl151();
 const s=hlState151;
 if(!s.left||!s.right){panel.innerHTML='<p class="arcade-loading151">正在载入曲库数据…</p>';return;}
 const tr=HL_TRACKS151[s.track];
 const diffMeta=HL_DIFFS169.find(d=>d.id===s.difficulty)||HL_DIFFS169[1];
 const lv=tr.val(s.left),rv=tr.val(s.right);
 const best=hlBest151(s.track,s.difficulty);
 const showDiffTag=s.track==='const'||s.track==='notes';
 const diffPillHtml=e=>showDiffTag?`<span class="hl169-diff-tag is-d${e.diff}">${e.diffShort}</span>`:'';

 panel.innerHTML=`
  <div class="hl169-controls">
   <div class="hl169-row" role="group" aria-label="对比维度">
    ${Object.entries(HL_TRACKS151).map(([k,v])=>`<button type="button" class="btn small${s.track===k?' gold':''}" data-hl-track="${k}">${v.label}</button>`).join('')}
   </div>
   <div class="hl169-row hl169-diff-row" role="group" aria-label="猜测难度">
    <span class="hl169-row-lbl">难度</span>
    ${HL_DIFFS169.map(d=>`<button type="button" class="btn small${s.difficulty===d.id?' gold':''}" data-hl-diff="${d.id}" title="${esc(d.desc)}">${d.label}</button>`).join('')}
   </div>
   <div class="hl169-meta-line">
    <span class="hl169-diff-hint">${esc(diffMeta.desc)} · 仅MAS/ULT</span>
    <span class="gs151-counter">连胜 <b>${s.streak}</b> · 最高 <b>${best}</b></span>
   </div>
  </div>
  <div class="hl151-arena">
   <article class="hl151-card${s.over?' is-fail':''}" data-hl-side="left">
    <div class="hl169-jacket-wrap"><img src="/jacket/${Number(s.left.jacket||s.left.id)}?v=90" width="120" height="120" alt="">${diffPillHtml(s.left)}</div>
    <h4>${esc(s.left.title)}</h4>
    <small>${esc(s.left.artist)}</small>
    ${s.over?`<div class="hl151-val is-reveal">${esc(tr.fmt(lv,s.left))}</div>`:`
    <div class="hl151-btns hl168-btns-3">
     <button type="button" class="btn gold small" id="hlHigher151" title="判断左边高于右边">高</button>
     <button type="button" class="btn small hl168-eq-btn" id="hlEqual151" title="判断左右完全相等">相等</button>
     <button type="button" class="btn small" id="hlLower151" title="判断左边低于右边">低</button>
    </div>`}
   </article>
   <div class="hl151-vs">VS</div>
   <article class="hl151-card" data-hl-side="right">
    <div class="hl169-jacket-wrap"><img src="/jacket/${Number(s.right.jacket||s.right.id)}?v=90" width="120" height="120" alt="">${diffPillHtml(s.right)}</div>
    <h4>${esc(s.right.title)}</h4>
    <small>${esc(s.right.artist)}</small>
    ${s.over?`<div class="hl151-val is-reveal">${esc(tr.fmt(rv,s.right))}</div>`:`<div class="hl151-val hl172-hidden-val" role="img" aria-label="右侧基准数值隐藏">基准曲 · ?</div>`}
   </article>
  </div>
  ${!s.over&&s.lastCorrect?`<div class="hl172-pass-note">✓ 答对了！${esc(s.lastCorrect)}</div>`:''}
  ${s.over?`
  <div class="gs151-reveal is-lost" style="margin-top:10px">
   <div>
    <b>连胜止步于 ${s.streak} 场！</b>
    <div class="gs151-reveal-btns">
     <button type="button" class="btn gold small" id="hlRestart151">再来一局</button>
    </div>
   </div>
  </div>`:''}`;

 panel.querySelectorAll('[data-hl-track]').forEach(b=>b.onclick=()=>{initHl151(b.dataset.hlTrack,s.difficulty);renderHl151(panel);});
 panel.querySelectorAll('[data-hl-diff]').forEach(b=>b.onclick=()=>{initHl151(s.track,b.dataset.hlDiff);renderHl151(panel);});
 const choose=choice=>{
  const eq=Math.abs(lv-rv)<1e-6;
  const pass=choice==='equal'?eq:(choice==='higher'?(lv>rv&&!eq):(lv<rv&&!eq));
  if(pass){
   s.streak++;
   const sym=eq?'＝':(lv>rv?'＞':'＜');
   s.lastCorrect=`《${s.left.title}》${sym}《${s.right.title}》 · 当前 ${s.streak} 连胜`;
   saveHlBest151(s.track,s.streak,s.difficulty);
   const pool=hlEntriesFor169(s.track,s.difficulty);
   s.right=s.left;
   s.left=hlPickNextFor169(pool,s.right,s.track,s.difficulty);
   renderHl151(panel);
  }else{
   s.over=true;
   window.recordAnnualGame238?.({kind:'hl',mode:'endless',won:s.streak>0,streak:s.streak});
   renderHl151(panel);
  }
 };
 panel.querySelector('#hlHigher151')?.addEventListener('click',()=>choose('higher'));
 panel.querySelector('#hlEqual151')?.addEventListener('click',()=>choose('equal'));
 panel.querySelector('#hlLower151')?.addEventListener('click',()=>choose('lower'));
 panel.querySelector('#hlRestart151')?.addEventListener('click',()=>{initHl151(s.track,s.difficulty);renderHl151(panel);});
}

// ============================================================================
// DAILY DEEPCHALLENGE STRIP (v197: 每日全球同题三联 + UTC+8 倒计时 + 7日打卡日历)
// ============================================================================
let dailyCountdownTimer197=0;

function renderDailyStrip197(stripHost,onLaunchDaily){
 const core=A(),esc=core.esc;
 if(!stripHost||typeof core.getDailyState!=='function')return;
 const st=core.getDailyState();
 const countdown=typeof core.formatCountdown==='function'&&typeof core.msUntilMidnightUTC8==='function'
  ?core.formatCountdown(core.msUntilMidnightUTC8()):'00:00:00';
 const cards=[
  {id:'wordle',label:'Wordle',sub:'7 维推理',rec:st.wordle},
  {id:'chartle',label:'看谱猜歌',sub:'实谱切片',rec:st.chartle},
  {id:'lens',label:'曲绘猜歌',sub:'微距放大',rec:st.lens}
 ];
 const comboShare=st.doneCount>0&&typeof core.buildDailyShareText==='function'?core.buildDailyShareText('all',st.dateKey):'';
 stripHost.innerHTML=`
  <div class="daily197-head">
   <div class="daily197-title-row">
    <h3>每日挑战</h3>
    <span class="daily197-progress">${st.wonCount}/3 通关</span>
    ${st.streak>0?`<span class="daily197-streak" title="任意每日挑战通关即延续连胜">连续 ${st.streak} 天</span>`:''}
   </div>
   <div class="daily197-meta-row">
    <span class="daily197-countdown" id="dailyCountdown197" title="按北京时间 (UTC+8) 零点全球同步刷新">刷新 <b>${esc(countdown)}</b></span>
    <div class="daily197-cal" role="group" aria-label="近 7 日每日挑战打卡记录">
     ${st.recent7.map(d=>`<span class="daily197-cal-dot${d.allWon?' is-all':d.wonCount>0?' is-part':''}${d.isToday?' is-today':''}" title="${esc(d.dateKey)}：通关 ${d.wonCount}/3">${esc(d.shortLabel.slice(3))}</span>`).join('')}
    </div>
    ${comboShare&&typeof core.renderCopyButton==='function'?`<pre class="sr-only197" id="dailyComboSharePre197">${esc(comboShare)}</pre>${core.renderCopyButton('dailyComboSharePre197','复制战报','gold')}`:''}
   </div>
  </div>
  <div class="daily197-cards">
   ${cards.map(c=>{
    const done=Boolean(c.rec);
    const won=Boolean(c.rec?.won);
    const statusTxt=!done?'待挑战':(won?`${c.rec.tries}/${c.rec.max}`:`已揭晓`);
    const active=activeSubGame151===c.id;
    return `<button type="button" class="daily197-card${won?' is-won':done?' is-done':''}${active?' is-current':''}" data-daily-launch="${c.id}">
     <span class="daily197-card-top"><b>${esc(c.label)}</b><em class="daily197-card-badge">${esc(statusTxt)}</em></span>
     <small>${esc(c.sub)}</small>
    </button>`;
   }).join('')}
  </div>`;
 stripHost.querySelectorAll('[data-daily-launch]').forEach(btn=>{
  btn.onclick=()=>onLaunchDaily(btn.dataset.dailyLaunch);
 });
 if(dailyCountdownTimer197)clearInterval(dailyCountdownTimer197);
 dailyCountdownTimer197=setInterval(()=>{
  const el=document.getElementById('dailyCountdown197');
  if(!el||!el.isConnected){clearInterval(dailyCountdownTimer197);dailyCountdownTimer197=0;return;}
  const b=el.querySelector('b');
  if(b&&typeof core.formatCountdown==='function'&&typeof core.msUntilMidnightUTC8==='function'){
   b.textContent=core.formatCountdown(core.msUntilMidnightUTC8());
  }
 },1000);
}

// ============================================================================
// MAIN TAB RENDERER FOR "猜歌大厅" (5-in-1: Wordle / 看谱猜歌 / 曲绘显微镜 / 开字母 / 高低擂台)
// ============================================================================
function renderGuessHubTab151(host,payload=null){
 const core=A(),esc=core.esc;
 if(payload?.subGame){
  activeSubGame151=payload.subGame;
  if(payload.subGame==='letters'&&payload.encoded&&!payload.preserveRound){
   const ids=decodeLettersHash151(payload.encoded);
   if(ids)initLetters151(ids);
  }
 }
 if(payload?.forceDaily){
  guessFilter152={version:'all',genre:'all',constMin:'',constMax:''};
  if(activeSubGame151==='wordle'){wordleState151.mode='daily';wordleState151.target=null;}
  else if(activeSubGame151==='lens'){lensState151.daily=true;lensState151.target=null;}
  else if(activeSubGame151==='chartle'&&typeof core.forceDailyChartle==='function'){core.forceDailyChartle();}
 }
 window.__guessActiveSub164=activeSubGame151;
 if(typeof core.ensureAllCloudScoresForGuess==='function'){
  core.ensureAllCloudScoresForGuess().then(loaded=>{
   if(loaded&&host.isConnected&&document.getElementById('arcadeHubDialog151')?.open){
    const subPanel=host.querySelector('#gsSubPanel151');
    if(subPanel){
     if(activeSubGame151==='wordle'&&wordleState151.done)renderWordle151(subPanel);
     else if(activeSubGame151==='lens'&&lensState151.done)renderLens151(subPanel);
     else if(activeSubGame151==='chartle'&&typeof core.renderChartleSubGame==='function')core.renderChartleSubGame(subPanel);
    }
   }
  }).catch(()=>{});
 }
 const subTabs=[
  ['wordle','Wordle'],
  ['chartle','看谱猜歌'],
  ['lens','曲绘猜歌'],
  ['letters','开字母'],
  ['hl','高低擂台']
 ];
 const opts=getGuessFilterOptions152();
 const matchedCount=applyGuessFilter152(core.getSongDirectory()).length;
 const fActive=guessFilterActive152();
 const filterCtx={applyFilter:applyGuessFilter152,isFilterActive:guessFilterActive152,filterKey:guessFilterKey152};

 host.innerHTML=`
  <div class="gs151-shell">
   <section class="daily197-strip" id="dailyChallengeStrip197" aria-label="每日挑战"></section>
   <div class="gs151-subtabs" role="tablist" aria-label="猜歌小游戏切换">
    ${subTabs.map(([id,lb])=>`<button type="button" class="gs151-subtab${activeSubGame151===id?' is-active':''}" data-gs-sub="${id}" role="tab" aria-selected="${activeSubGame151===id}">${esc(lb)}</button>`).join('')}
   </div>
   <div class="gs152-filter-bar" role="region" aria-label="题库范围限制（全玩法通用）">
    <div class="gs152-f-row1">
     <select id="gsFilterVer152" aria-label="限制版本">
      <option value="all">版本：全部</option>
      ${opts.versions.map(v=>`<option value="${esc(v)}"${guessFilter152.version===v?' selected':''}>${esc(v)}</option>`).join('')}
     </select>
     <select id="gsFilterGenre152" aria-label="限制乐曲分类">
      <option value="all">乐曲分类：全部</option>
      ${opts.genres.map(g=>`<option value="${esc(g)}"${guessFilter152.genre===g?' selected':''}>${esc(g)}</option>`).join('')}
     </select>
    </div>
    <div class="gs152-f-row2">
     <span class="gs152-f-tag">定数</span>
     <input type="number" id="gsFilterMin152" step="0.1" min="1" max="16" placeholder="最低" value="${esc(guessFilter152.constMin)}" aria-label="最低定数">
     <span class="gs152-f-sep">–</span>
     <input type="number" id="gsFilterMax152" step="0.1" min="1" max="16" placeholder="最高" value="${esc(guessFilter152.constMax)}" aria-label="最高定数">
     <button type="button" class="gs152-reset-btn" id="gsFilterReset152"${fActive?'':' hidden'}>重置</button>
     <span class="gs152-filter-count${matchedCount<2?' is-low':''}" id="gsFilterCount152">${fActive?`限定 ${matchedCount} 首`:`全库 ${matchedCount} 首`}</span>
    </div>
   </div>
   <div class="gs151-panel" id="gsSubPanel151"></div>
  </div>`;
 const updateFilterCount=()=>{
  const cnt=applyGuessFilter152(core.getSongDirectory()).length;
  const active=guessFilterActive152();
  const badge=host.querySelector('#gsFilterCount152');
  const rst=host.querySelector('#gsFilterReset152');
  if(badge){
   badge.textContent=active?(cnt<2?`仅 ${cnt} 首`:`限定 ${cnt} 首`):`全库 ${cnt} 首`;
   badge.classList.toggle('is-low',cnt<2);
  }
  if(rst)rst.hidden=!active;
  return cnt;
 };
 const resetAllRoundsForFilter=()=>{
  const cnt=updateFilterCount();
  if(cnt<2&&typeof toast==='function')toast('当前筛选范围曲目不足 2 首，已自动回退全库或请放宽条件');
  wordleState151.target=null;
  lensState151.target=null;
  lettersState151.songs=[];
  hlState151.left=null;hlState151.right=null;
  if(typeof core.resetChartleTarget==='function')core.resetChartleTarget();
  paintSub();
 };
 const paintSub=()=>{
  const panel=host.querySelector('#gsSubPanel151');
  if(!panel)return;
  if(activeSubGame151!=='chartle'&&typeof core.stopChartleAudio==='function')core.stopChartleAudio();
  host.querySelectorAll('[data-gs-sub]').forEach(b=>{
   const on=b.dataset.gsSub===activeSubGame151;
   b.classList.toggle('is-active',on);
   b.setAttribute('aria-selected',String(on));
  });
  paintDailyStrip();
  if(activeSubGame151==='wordle')renderWordle151(panel);
  else if(activeSubGame151==='chartle'){
   if(typeof core.renderChartleSubGame==='function')core.renderChartleSubGame(panel,filterCtx);
   else panel.innerHTML='<p class="arcade-loading151">正在加载看谱猜歌…</p>';
  }
  else if(activeSubGame151==='lens')renderLens151(panel);
  else if(activeSubGame151==='letters')renderLetters151(panel);
  else renderHl151(panel);
 };
 const launchDaily=kind=>{
  if(!['wordle','chartle','lens'].includes(kind))return;
  if(guessFilterActive152()){
   guessFilter152={version:'all',genre:'all',constMin:'',constMax:''};
   host.querySelector('#gsFilterVer152').value='all';
   host.querySelector('#gsFilterGenre152').value='all';
   host.querySelector('#gsFilterMin152').value='';
   host.querySelector('#gsFilterMax152').value='';
   updateFilterCount();
  }
  activeSubGame151=kind;
  window.__guessActiveSub164=kind;
  if(kind==='wordle'){if(wordleState151.mode!=='daily'){wordleState151.mode='daily';wordleState151.target=null;}}
  else if(kind==='lens'){if(!lensState151.daily){lensState151.daily=true;lensState151.target=null;}}
  else if(kind==='chartle'&&typeof core.forceDailyChartle==='function'){core.forceDailyChartle();}
  paintSub();
 };
 const paintDailyStrip=()=>{
  const strip=host.querySelector('#dailyChallengeStrip197');
  if(strip)renderDailyStrip197(strip,launchDaily);
 };
 if(window.__dailyUpdatedHandler197){
  window.removeEventListener('deepchuni:daily-updated',window.__dailyUpdatedHandler197);
 }
 window.__dailyUpdatedHandler197=()=>{
  if(host.isConnected)paintDailyStrip();
 };
 window.addEventListener('deepchuni:daily-updated',window.__dailyUpdatedHandler197);
 host.querySelector('#gsFilterVer152').onchange=e=>{guessFilter152.version=e.target.value;resetAllRoundsForFilter();};
 host.querySelector('#gsFilterGenre152').onchange=e=>{guessFilter152.genre=e.target.value;resetAllRoundsForFilter();};
 host.querySelector('#gsFilterMin152').onchange=e=>{guessFilter152.constMin=e.target.value;resetAllRoundsForFilter();};
 host.querySelector('#gsFilterMax152').onchange=e=>{guessFilter152.constMax=e.target.value;resetAllRoundsForFilter();};
 host.querySelector('#gsFilterReset152').onclick=()=>{
  guessFilter152={version:'all',genre:'all',constMin:'',constMax:''};
  host.querySelector('#gsFilterVer152').value='all';
  host.querySelector('#gsFilterGenre152').value='all';
  host.querySelector('#gsFilterMin152').value='';
  host.querySelector('#gsFilterMax152').value='';
  resetAllRoundsForFilter();
 };
 host.querySelectorAll('[data-gs-sub]').forEach(b=>b.onclick=()=>{activeSubGame151=b.dataset.gsSub;window.__guessActiveSub164=activeSubGame151;paintSub();});
 paintSub();
}

if(window.DeepChuniArcade151?.registerTabRenderer){
 window.DeepChuniArcade151.registerTabRenderer('guess',renderGuessHubTab151);
}
})();
