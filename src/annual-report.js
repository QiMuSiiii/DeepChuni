// Player-owned annual archive. This entire studio (including Canvas 2D) is loaded on demand.
(function(){
'use strict';
const DRAFT_KEY='chuni-annual-report-draft:v1';
const FONT="'Hind', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'PingFang SC', 'Microsoft YaHei', sans-serif";
const THEMES={
 xvx:{name:'X-VERSE-X · 极光棱镜',mode:'light',bg:'art-xvx-mobile',art:'art-xverse-rings',logo:'art-xvx-logo',base:['#cbf5ff','#e2f1ff','#ece4ff','#f9e2f8','#d6f4ff'],card:'rgba(255,255,255,0.84)',ink:'#1d1538',muted:'#4e4370',label:'#07566e',accent:'#0891b2',foil:'#7c3aed',third:'#ec4899'},
 luminous:{name:'LUMINOUS · 晶彩星芒',mode:'light',bg:'art-luminous-mobile',art:'art-luminous-layer1',logo:'art-luminous-logo',base:['#e5f8ff','#f6f0ff','#ffe6f4','#f0ebff','#dcf6ff'],card:'rgba(255,255,255,0.86)',ink:'#171633',muted:'#514268',label:'#9d174d',accent:'#db2777',foil:'#0891b2',third:'#d97706'},
 mate:{name:'MATE PLUS · 暖阳流金',mode:'light',bg:'art-mate-mobile',art:'art-mate-bubbles',logo:'art-mate-plus-logo',base:['#ffefa2','#fff9d6','#ffebd2','#ffe4bc','#fff1aa'],card:'rgba(255,252,242,0.88)',ink:'#3a2008',muted:'#6e4517',label:'#9a3412',accent:'#ea580c',foil:'#d97706',third:'#e11d48'},
 paradiselost:{name:'PARADISE LOST · 暗金星渊',mode:'dark',bg:'art-paradiselost-mobile',art:'art-paradiselost-lines',logo:'art-paradiselost-logo',base:['#080d18','#10192b','#0d1522'],card:'rgba(15,23,38,0.82)',ink:'#f8fafc',muted:'#c6d2df',label:'#f5c451',accent:'#f5c451',foil:'#34d399',third:'#a4daec'},
 sun:{name:'SUN · 炽夏晴空',mode:'light',bg:'art-sun-mobile',art:'art-sun-layer1',logo:'art-sun-logo',base:['#c8ecff','#eaf8ff','#fff5d4','#ffe2b5','#d4f2ff'],card:'rgba(255,255,255,0.86)',ink:'#132645',muted:'#405370',label:'#075985',accent:'#0284c7',foil:'#ea580c',third:'#eab308'},
 star:{name:'STAR · 夜空银河',mode:'dark',bg:'art-star-mobile',art:'art-star-layer1',logo:'art-star-logo',base:['#0a1026','#151e42','#1d1844','#0c132d'],card:'rgba(16,24,50,0.80)',ink:'#f8fafc',muted:'#c9d3f0',label:'#fbbf24',accent:'#fbbf24',foil:'#38bdf8',third:'#a78bfa'}
};
const DIFFICULTIES=['BAS','ADV','EXP','MAS','ULT','WE'];
const DIFF_COLORS=['#22c55e','#f59e0b','#ef4444','#a855f7','#ef4444','#0ea5e9'];
const KEYWORDS=['推分永动机','14+ 捕鸟手','全勤机厅人','理论值猎手','佛系听歌人','手癖克星'];
const TILE_PRESETS=[
 {label:'玩家 OP',value:'116,354.27',caption:'98.00%'},
 {label:'年度出勤',value:'68 天',caption:'最长连签 9 天'},
 {label:'年度游玩',value:'420 PC',caption:'已游玩 860 谱'},
 {label:'高光达成',value:'SSS+ 186',caption:'AJ 94 · AJC 12'}
];
const songDefault=i=>({role:['年度本命曲','年度突破曲','年度印象曲'][i],songId:'',title:'',artist:'',difficulty:'MAS',level:'',constant:'',levelConst:'',score:'',lamp:'',note:''});
function defaults(example=false){
 const year=String(new Date().getFullYear());
 return {theme:'xvx',layout:'poster',year,subtitle:'CHUNITHM ANNUAL ARCHIVE',bgOpacity:.36,watermark:true,avatarData:'',avatarUrl:'',
  playerName:example?'星野 · 示例玩家':'我的 CHUNITHM',trophyText:example?'把热爱写进每一个音符':'每一次出勤，都值得被记住',trophyStyle:'rainbow',playerMeta:example?'2023 入坑 · 常驻上海 · 国服 / 日服':'',
  ratingStart:example?'16.42':'',ratingEnd:example?'17.17':'',ratingPeak:'',keyword:example?'推分永动机':'我的年度关键词',tags:example?'#紫谱专精 #夜猫子出勤 #双推选手':'',
  tiles:TILE_PRESETS.map(t=>({...t,...(example?{}:{value:'—',caption:'点击填写你的年度记录'})})),
  songs:[0,1,2].map(i=>({...songDefault(i),...(example?{title:['我的年度本命曲','终于越过的那道坎','与伙伴一起的安可'][i],levelConst:['MAS 14.9','ULT 15.0','MAS 14+'][i],score:['1,009,650','1,007,820','1,010,000'][i],lamp:['AJ','SSS','AJC'][i],note:['听到前奏的瞬间，又想走进机厅。','打了 40 遍，终于稳过尾杀！','这一首，送给一起出勤的你们。'][i]}:{})})),
  milestones:[{date:example?'03月':'',text:example?'Rating 首破 17.00，把不可能变成日常。':''},{date:example?'08月':'',text:example?'拿下第一张 14+ AJ，记住这个夏天。':''},{date:example?'12月':'',text:example?'和朋友约好，明年也继续一起打歌。':''}],
  summaryText:example?'从第一次手忙脚乱，到能跟着旋律自在挥手。\n那些差一点的分数，和终于成功的瞬间，都成了今年最闪亮的收藏。谢谢一直没有放弃的自己。':'写下属于你的这一年。',
  nextGoal:example?`${Number(year)+1} 目标：冲击 17.50 · 14+ 全 SSS+ · 多约小伙伴出勤`:'',thanks:example?'一起出勤的朋友，与每一家留下回忆的机厅':'',footerNote:`DeepChuni · ${year} CHUNITHM Annual Archive`,source:example?'示例预设':'玩家自填'};
}
function normalize(raw){
 const base=defaults();if(!raw||typeof raw!=='object'||Array.isArray(raw))return base;
 for(const key of Object.keys(base)){
  if(typeof base[key]==='string'&&typeof raw[key]==='string')base[key]=raw[key].slice(0,key==='avatarData'?1000000:2000);
 }
 base.theme=THEMES[raw.theme]?raw.theme:'xvx';base.layout=raw.layout==='card'?'card':'poster';
 base.bgOpacity=Number.isFinite(Number(raw.bgOpacity))?Math.max(0,Math.min(.8,Number(raw.bgOpacity))):.36;
 base.watermark=raw.watermark!==false;
 if(!['rainbow','platinum','gold','silver','normal'].includes(base.trophyStyle))base.trophyStyle='normal';
 for(const [key,count,template] of [['tiles',4,i=>TILE_PRESETS[i]],['songs',3,songDefault],['milestones',3,()=>({date:'',text:''})]]){
  base[key]=Array.from({length:count},(_,i)=>Object.fromEntries(Object.entries(template(i)).map(([k,v])=>[k,typeof raw[key]?.[i]?.[k]==='string'?raw[key][i][k].slice(0,2000):v])));
 }
 // A draft can contain only local uploaded images or same-origin assets, never remote tracking URLs.
 if(!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(base.avatarData))base.avatarData='';
 if(!/^\/(theme|game-art)\//.test(base.avatarUrl))base.avatarUrl='';
 return base;
}
let draft;try{draft=normalize(JSON.parse(localStorage.getItem(DRAFT_KEY)||'null'));}catch{draft=defaults();}
let dialog,canvas,activeTab='style',timer,renderSerial=0,pendingRender=Promise.resolve(),autoSerial=0,editRevision=0;
const images=new Map();
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(message){if(dialog)dialog.querySelector('.ar-status').textContent=message;}
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));status('草稿已保存在此浏览器 · '+draft.source);}catch{status('浏览器存储已满，当前编辑仍可导出，请及时保存图片。');}}
function valueAt(path){return path.split('.').reduce((a,k)=>a?.[k],draft);}
function setAt(path,value){const keys=path.split('.');const last=keys.pop();keys.reduce((a,k)=>a[k],draft)[last]=value;}
function field(path,label,options={}){
 const val=valueAt(path),id='ar-'+path.replaceAll('.','-');
 const attrs=`id="${id}" data-ar-field="${path}"`;
 const input=options.choices?`<select ${attrs}>${options.choices.map(c=>{const [v,t]=Array.isArray(c)?c:[c,c];return `<option value="${html(v)}" ${String(val)===v?'selected':''}>${html(t)}</option>`;}).join('')}</select>`:
 options.textarea?`<textarea ${attrs} rows="${options.rows||3}" maxlength="2000">${html(val)}</textarea>`:
 `<input ${attrs} type="${options.type||'text'}" ${options.type==='checkbox'?(val?'checked':''):`value="${html(val)}"`} ${options.type==='range'?'min="0" max="0.8" step="0.01"':options.type==='checkbox'?'':'maxlength="300"'} ${options.numeric?'inputmode="decimal"':''}>`;
 return `<label class="ar-field ${options.wide?'ar-wide':''} ${options.type==='checkbox'?'ar-check':''}" for="${id}"><span>${label}</span>${input}</label>`;
}
function editor(){
 const fields={
 style:()=>`<div class="ar-themes" role="group" aria-label="海报主题">${Object.entries(THEMES).map(([key,t])=>`<button type="button" data-ar-theme="${key}" aria-pressed="${draft.theme===key}" style="--ar-swatch:linear-gradient(145deg,${t.base.join(',')})"><i></i><span>${html(t.name)}</span></button>`).join('')}</div><div class="ar-fields">${field('layout','画报比例',{choices:[['poster','典藏长图 · 9:16'],['card','精简画报 · 4:5']]})}${field('year','年度')}${field('subtitle','副标题',{wide:true})}${field('bgOpacity','官方背景可见度',{type:'range'})}${field('watermark','显示底部署名',{type:'checkbox'})}<label class="ar-field ar-wide"><span>自定义头像（仅保存在本机）</span><input id="ar-avatar-upload" type="file" accept="image/*"></label></div><div class="ar-inline"><button type="button" class="btn small" data-ar-action="profile-avatar">使用当前档案头像</button><button type="button" class="btn small" data-ar-action="clear-avatar">清除自定义头像</button></div>`,
 stats:()=>`<div class="ar-fields">${field('playerName','玩家名称')}${field('trophyStyle','称号底板',{choices:[['rainbow','虹彩'],['platinum','白金'],['gold','金'],['silver','银'],['normal','普通']]})}${field('trophyText','自定义称号',{wide:true})}${field('playerMeta','入坑 / 常驻 / 区服',{wide:true})}${field('ratingStart','年初 Rating',{numeric:true})}${field('ratingEnd','年末 Rating',{numeric:true})}${field('ratingPeak','年度峰值（选填）',{numeric:true})}${field('keyword','年度关键词')}</div><div class="ar-pills" aria-label="关键词预设">${KEYWORDS.map(k=>`<button type="button" data-ar-keyword="${k}">${k}</button>`).join('')}</div>${field('tags','打歌标签（逗号或空格分隔，最多 4 个）',{wide:true})}<h3>四格战绩 · 标题与内容均可自填</h3>${draft.tiles.map((t,i)=>`<fieldset class="ar-edit-card"><legend>战绩 ${i+1}</legend><div class="ar-fields">${field(`tiles.${i}.label`,'标题')}${field(`tiles.${i}.value`,'数值')}${field(`tiles.${i}.caption`,'补充说明',{wide:true})}</div><div class="ar-pills" aria-label="战绩 ${i+1} 预设">${TILE_PRESETS.map((p,n)=>`<button type="button" data-ar-tile="${i}" data-ar-preset="${n}">${p.label}</button>`).join('')}<button type="button" data-ar-annual-tile="${i}">更多年度统计</button></div></fieldset>`).join('')}`,
 highlights:()=>`${draft.songs.map((s,i)=>`<fieldset class="ar-edit-card"><legend>代表曲 ${i+1}</legend>${field(`songs.${i}.role`,'角色标签')}<label class="ar-field"><span>选曲（曲名 / 别名 / 拼音 / ID）</span><input type="search" data-ar-search="${i}" aria-label="代表曲 ${i+1} 搜索" autocomplete="off" placeholder="输入曲名或 ID"></label><div class="ar-song-results" data-ar-results="${i}" role="group" aria-label="代表曲 ${i+1} 搜索结果" hidden></div><div class="ar-fields">${field(`songs.${i}.songId`,'曲目 ID（曲绘）')}${field(`songs.${i}.title`,'曲名')}${field(`songs.${i}.artist`,'曲师')}${field(`songs.${i}.difficulty`,'谱面难度',{choices:DIFFICULTIES})}${field(`songs.${i}.levelConst`,'等级 / 定数')}${field(`songs.${i}.score`,'成绩')}${field(`songs.${i}.lamp`,'达成标记',{choices:[['','无'],'AJC','AJ','FC','SSS+','SSS']})}${field(`songs.${i}.note`,'这一首的回忆',{wide:true})}</div><button type="button" class="btn small" data-ar-clear-song="${i}">清空此曲</button></fieldset>`).join('')}<h3>年度里程碑 · 空行自动略过</h3>${draft.milestones.map((m,i)=>`<div class="ar-fields ar-milestone">${field(`milestones.${i}.date`,'日期 / 月份')}${field(`milestones.${i}.text`,'里程碑内容',{textarea:true,rows:2})}</div>`).join('')}`,
 memo:()=>`${field('summaryText','年度总结 / 致今年的一段话',{textarea:true,rows:6})}${field('nextGoal','明年目标',{textarea:true})}${field('thanks','特别鸣谢（选填）',{textarea:true,rows:2})}${field('footerNote','底部署名')}`
 };
 dialog.querySelector('.ar-editor-body').innerHTML=fields[activeTab]();
 dialog.querySelectorAll('[data-ar-tab]').forEach(b=>{const selected=b.dataset.arTab===activeTab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
}
function schedule(){
 renderSerial++;canvas.dataset.ready='false';clearTimeout(timer);
 timer=setTimeout(()=>requestAnimationFrame(()=>{pendingRender=renderPoster().catch(e=>status('绘制失败：'+e.message));}),100);
}
function changed(){editRevision++;persist();schedule();}
function avatarFromProfile(){try{return typeof avatarHeadURL==='function'?avatarHeadURL(preferences()):'';}catch{return '';}}
function lampFor(row){const fc=String(row?.full_combo||'').toLowerCase();return row?.score===1010000||fc==='alljusticecritical'?'AJC':fc==='alljustice'?'AJ':fc==='fullcombo'?'FC':row?.score>=1009000?'SSS+':row?.score>=1007500?'SSS':'';}
function chartToSong(row,i){return {...songDefault(i),songId:String(row.id??''),title:row.title||row.name||'',artist:row.artist||'',difficulty:DIFFICULTIES[row.level_index??3]||'MAS',level:String(row.level||''),constant:String(row.constant??''),levelConst:[DIFFICULTIES[row.level_index??3]||'MAS',row.constant??row.level??''].join(' '),score:Number.isFinite(row.score)?row.score.toLocaleString('en-US'):'',lamp:lampFor(row)};}
async function autofill(){
 const serial=++autoSerial,year=draft.year;
 const metrics=typeof profileScopedMetrics==='function'?profileScopedMetrics():null;
 const played=(typeof rows!=='undefined'?rows:[]).filter(r=>r.played&&Number.isFinite(r.score));
 const pref=typeof preferences==='function'?preferences():{};
 const trophy=typeof selectedTrophy109==='function'?selectedTrophy109(trophyData,pref,current?.player):null;
 draft.playerName=typeof profilePlayerName==='function'?profilePlayerName():current?.player?.name||draft.playerName;
 draft.avatarData='';draft.avatarUrl=avatarFromProfile();draft.trophyText=trophy?.name||'';
 const color=String((trophy&&typeof trophyColor==='function'?trophyColor(trophy):null)||pref.board||'normal');draft.trophyStyle=color==='platina'?'platinum':['rainbow','platinum','gold','silver'].includes(color)?color:'normal';
 draft.playerMeta=[current?.meta?.provider,current?.demo?'演示档案 · 非真实年度统计':'当前档案成绩'].filter(Boolean).join(' · ');
 draft.ratingStart='';draft.ratingPeak='';draft.ratingEnd=metrics?.rating?.value!=null?Number(metrics.rating.value).toFixed(2):'';
 draft.tiles=[{label:'玩家 OP',value:metrics?.op?.op!=null?Number(metrics.op.op).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—',caption:metrics?.op?.pct!=null?Number(metrics.op.pct).toFixed(2)+'%':''},{label:'年度活跃',value:'—',caption:'暂无站内年度记录'},{label:'已游玩谱面',value:String(played.length),caption:'当前档案累计 · 非年度 PC'},{label:'高光达成',value:'SSS+ '+played.filter(r=>r.score>=1009000).length,caption:'AJ '+played.filter(r=>['AJ','AJC'].includes(lampFor(r))).length+' · AJC '+played.filter(r=>lampFor(r)==='AJC').length}];
 const best=[...played].sort((a,b)=>(b.rating||0)-(a.rating||0)||b.score-a.score);
 const unique=best.filter((r,i)=>best.findIndex(s=>s.id===r.id)===i).slice(0,3);
 draft.songs=[0,1,2].map(i=>unique[i]?chartToSong(unique[i],i):songDefault(i));
 draft.annualSummary=null;draft.source=current?.demo?'演示档案填充':'当前档案填充';
 changed();editor();const revision=editRevision;status('档案已填充，正在读取站内年度统计…');
 if(!siteUser){status('档案已填充 · 年度出勤与 PC 请自行填写');return;}
 try{
  const data=await api('/api/annual/summary?year='+encodeURIComponent(year));
  if(serial!==autoSerial||draft.year!==year||editRevision!==revision)return;
  if(data.year!=null&&Number(data.year)!==Number(year)){status('所选年度不支持自动统计，仍可手动填写与导出');return;}
  if(data.hasData===false){status('档案已填充 · 所选年度暂无站内统计');return;}
  const s=data.summary||{};draft.annualSummary=s;
  if(s.ratingJourney?.start!=null)draft.ratingStart=Number(s.ratingJourney.start).toFixed(2);
  if(s.ratingJourney?.peak!=null)draft.ratingPeak=Number(s.ratingJourney.peak).toFixed(2);
  if(s.activeDays!=null)draft.tiles[1]={label:'站内活跃',value:s.activeDays+' 天',caption:'最长连签 '+(s.longestStreak??'—')+' 天 · 非机厅出勤'};
  draft.source='当前档案与站内年度统计';persist();editor();schedule();
 }catch{if(serial===autoSerial&&revision===editRevision)status('档案已填充 · 年度统计暂不可用，仍可手动填写与导出');}
}
let searchGeneration=0;
async function searchSongs(index,query){
 const generation=++searchGeneration;const result=dialog.querySelector(`[data-ar-results="${index}"]`);
 if(!query.trim()){result.hidden=true;result.replaceChildren();return;}
 result.hidden=false;result.textContent='搜索中…';
 try{await Promise.all([typeof ensurePinyinData==='function'?ensurePinyinData():null,typeof window.ensureChunk198==='function'?window.ensureChunk198('pinyin'):null]);}catch{}
 if(generation!==searchGeneration||!result.isConnected)return;
 const pool=new Map();
 for(const c of [typeof queryCatalog!=='undefined'?queryCatalog:null,typeof catalog!=='undefined'?catalog:null,typeof baseCatalog!=='undefined'?baseCatalog:null]){
  for(const s of [...(c?.songs||[]),...(c?.worldsEndSongs||[])]){
   const diffs=Array.isArray(s.difficulties)?s.difficulties:[];
   for(const d of diffs){const diff=Number(d.difficulty??d.level_index??3);const key=s.id+':'+diff;if(!pool.has(key))pool.set(key,{...s,...d,id:s.id,title:s.title||s.name||'',level_index:diff,constant:d.level_value??d.constant});}
  }
 }
 for(const row of typeof rows!=='undefined'?rows:[])pool.set(row.id+':'+row.level_index,row);
 const hits=[...pool.values()].filter(r=>typeof searchMatch==='function'?searchMatch(r,query):String(r.title+' '+r.id).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>(b.level_index===3)-(a.level_index===3)).slice(0,18);
 result.replaceChildren();
 if(!hits.length){result.textContent='未找到曲目，可在下方手动填写。';return;}
 for(const r of hits){
  const b=document.createElement('button');b.type='button';b.className='ar-song-hit';b.dataset.arSongId=r.id;
  b.innerHTML=`<img src="/jacket/${encodeURIComponent(r.id)}" width="36" height="36" alt="" loading="lazy"><span><strong>${html(r.title)}</strong><small>${html(DIFFICULTIES[r.level_index]||'WE')} · ${html(r.constant??r.level??'—')} · #${html(r.id)}</small></span>`;
  b.onclick=()=>{const role=draft.songs[index].role;draft.songs[index]={...chartToSong(r,index),role};changed();editor();};result.append(b);
 }
}
function makeDialog(){
 const d=document.createElement('dialog');d.id='annualReportDialog';d.className='ar-dialog';d.setAttribute('aria-labelledby','ar-title');
 d.innerHTML=`<form method="dialog" class="dialoghead"><div><small>PERSONAL ANNUAL ARCHIVE</small><h2 id="ar-title">个人年度报告工作室</h2></div><button class="btn small">关闭</button></form><div class="ar-workspace"><section class="ar-preview" aria-label="海报实时预览"><div class="ar-preview-head"><span>LIVE PREVIEW</span><span class="ar-size">1080 × 1920</span></div><button type="button" class="ar-canvas-button ar-stage" aria-label="放大查看年报"><canvas id="ar-canvas" width="1080" height="1920" role="img" aria-label="个人年度报告海报"></canvas></button><small class="ar-preview-hint">点击放大 · 所有文字均可编辑</small></section><section class="ar-editor"><div class="ar-draft-actions"><button type="button" class="btn small" data-ar-action="autofill">一键从档案填充</button><button type="button" class="btn small" data-ar-action="reset">恢复默认</button><button type="button" class="btn small" data-ar-action="example">示例预设</button></div><div class="ar-tabs" role="tablist" aria-label="年报编辑">${[['style','视觉主题'],['stats','玩家战绩'],['highlights','代表曲目'],['memo','年度寄语']].map(([id,label])=>`<button type="button" id="ar-tab-${id}" data-ar-tab="${id}" role="tab" aria-controls="ar-editor-panel">${label}</button>`).join('')}</div><div class="ar-editor-body" id="ar-editor-panel" role="tabpanel"></div></section></div><footer class="ar-actions"><span class="ar-status" role="status" aria-live="polite">草稿仅保存在此浏览器 · 可纯手动填写</span><div><button type="button" class="btn gold small" data-ar-action="save">保存高清 PNG</button><button type="button" class="btn small" data-ar-action="copy">复制图片</button></div></footer>`;
 document.body.append(d);dialog=d;canvas=d.querySelector('canvas');
 d.querySelector('.ar-canvas-button').onclick=()=>zoom();
 d.addEventListener('keydown',e=>{
  const tab=e.target.closest('[data-ar-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const tabs=[...d.querySelectorAll('[data-ar-tab]')];let i=tabs.indexOf(tab);i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].click();tabs[i].focus();
 });
 d.addEventListener('input',e=>{
  const path=e.target.dataset.arField;
  if(path){setAt(path,e.target.type==='checkbox'?e.target.checked:e.target.type==='range'?Number(e.target.value):e.target.value);changed();}
  if(e.target.dataset.arSearch!==undefined)void searchSongs(Number(e.target.dataset.arSearch),e.target.value);
 });
 d.addEventListener('change',async e=>{
  if(e.target.id!=='ar-avatar-upload')return;
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')||file.size>20*1024*1024){status('请选择小于 20 MB 的图片');return;}
  const url=URL.createObjectURL(file),revision=editRevision;
  try{const img=await loadImage(url);if(!img)throw Error('无法解码图片');if(revision!==editRevision)return;const c=document.createElement('canvas');c.width=c.height=400;const ctx=c.getContext('2d');cover(ctx,img,0,0,400,400);draft.avatarData=c.toDataURL('image/png');changed();}catch{status('图片读取失败，请尝试 PNG 或 JPEG 图片');}finally{URL.revokeObjectURL(url);images.delete(url);}
 });
 d.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.arTab){activeTab=b.dataset.arTab;editor();return;}
  if(b.dataset.arTheme){draft.theme=b.dataset.arTheme;changed();editor();return;}
  if(b.dataset.arKeyword){draft.keyword=b.dataset.arKeyword;changed();editor();return;}
  if(b.dataset.arTile!==undefined){draft.tiles[Number(b.dataset.arTile)]={...TILE_PRESETS[Number(b.dataset.arPreset)]};changed();editor();return;}
  if(b.dataset.arAnnualTile!==undefined){annualTilePicker(Number(b.dataset.arAnnualTile));return;}
  if(b.dataset.arClearSong!==undefined){draft.songs[Number(b.dataset.arClearSong)]=songDefault(Number(b.dataset.arClearSong));changed();editor();return;}
  const action=b.dataset.arAction;if(!action)return;
  if(action==='autofill'){b.disabled=true;try{await autofill();}catch(e){status('档案读取失败：'+e.message);}finally{b.disabled=false;}return;}
  if(action==='reset'||action==='example'){autoSerial++;draft=defaults(action==='example');draft.avatarUrl=avatarFromProfile();changed();editor();return;}
  if(action==='clear-avatar'||action==='profile-avatar'){draft.avatarData='';if(action==='profile-avatar')draft.avatarUrl=avatarFromProfile();changed();return;}
  if(action==='save'||action==='copy'){
   b.disabled=true;
   try{
    // Clipboard promise is created in the click activation, before asynchronous drawing completes.
    const blobPromise=exportBlob();
    if(action==='copy'&&navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
     try{await navigator.clipboard.write([new ClipboardItem({'image/png':blobPromise})]);status('图片已复制');}catch{await saveBlob(await blobPromise);status('复制不可用，已改为保存 PNG');}
    }else{await saveBlob(await blobPromise);if(action==='copy')status('当前浏览器不支持复制，已改为保存 PNG');}
   }catch(e){status('导出失败：'+e.message);}finally{b.disabled=false;}
  }
 });
 DialogStack.registerLayer(d,()=>{const results=[...d.querySelectorAll('.ar-song-results')].filter(r=>!r.hidden);if(!results.length)return false;results.forEach(r=>r.hidden=true);searchGeneration++;return true;});
 return d;
}
function annualTilePicker(index){
 const s=draft.annualSummary;if(!s){status('请先从已登录档案填充年度统计，再选择统计预设；所有战绩也可直接手动填写。');return;}
 const choices=[];
 if(s.syncStats?.totalSnapshots!=null)choices.push({label:'年度同步',value:s.syncStats.totalSnapshots+' 次',caption:'累计更新 '+(s.syncStats.totalUpdatedCharts??0)+' 谱'});
 if(s.minigames?.dailyPlays!=null)choices.push({label:'每日小游戏',value:s.minigames.dailyPlays+' 次',caption:'获胜 '+(s.minigames.dailyWins??0)+' 次'});
 if(s.qqTotalCommands!=null)choices.push({label:'QQ 指令',value:s.qqTotalCommands+' 次',caption:'年度机器人使用记录'});
 if(!choices.length){status('所选年度暂无这些统计');return;}
 let d=document.getElementById('ar-stat-picker');if(!d){d=document.createElement('dialog');d.id='ar-stat-picker';d.className='ar-subdialog';document.body.append(d);}
 d.innerHTML='<form method="dialog" class="dialoghead"><h2>选择年度战绩</h2><button class="btn small">返回</button></form><div class="ar-picker-options"></div>';
 choices.forEach(t=>{const b=document.createElement('button');b.className='btn';b.textContent=t.label+' · '+t.value;b.onclick=()=>{draft.tiles[index]={...t};changed();editor();DialogStack.close(d);};d.querySelector('.ar-picker-options').append(b);});DialogStack.open(d);
}
async function exportBlob(){
 clearTimeout(timer);await pendingRender;
 // Export a private snapshot, so edits made while assets load cannot produce a mismatched image.
 const out=document.createElement('canvas');await paint(out,structuredClone(draft));
 return new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('PNG 编码失败')),'image/png'));
}
async function saveBlob(blob){
 if(/MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent)){
  if(typeof openWeChatLongPressOverlay127!=='function')await window.ensureChunk198('export');
  const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});await openWeChatLongPressOverlay127(src,'年度报告 · 长按保存');return;
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='DeepChuni_AnnualReport_'+String(draft.year).replace(/[^\dA-Za-z_-]/g,'').slice(0,20)+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status('高清 PNG 已保存');
}
async function zoom(){
 try{
  let d=document.getElementById('ar-lightbox');if(!d){d=document.createElement('dialog');d.id='ar-lightbox';d.className='ar-lightbox';d.setAttribute('aria-label','年度报告大图');d.innerHTML='<form method="dialog" class="dialoghead"><span>年度报告 · 高清预览</span><button class="btn small">返回编辑</button></form><div class="ar-zoom-stage"><img alt="年度报告高清预览"></div>';document.body.append(d);d.querySelector('.ar-zoom-stage').onclick=e=>{if(e.target.classList.contains('ar-zoom-stage'))DialogStack.close(d);};}
  const blob=await exportBlob();if(!dialog.open)return;const url=URL.createObjectURL(blob);const img=d.querySelector('img');if(img.dataset.objectUrl)URL.revokeObjectURL(img.dataset.objectUrl);img.src=url;img.dataset.objectUrl=url;
  d.onclose=()=>{if(!d.open&&!DialogStack.isPromoting(d)){URL.revokeObjectURL(url);img.removeAttribute('src');delete img.dataset.objectUrl;}};DialogStack.open(d);
 }catch(e){status('预览失败：'+e.message);}
}
window.openAnnualReportDialog=function(){
 if(!dialog)makeDialog();if(!draft.avatarUrl)draft.avatarUrl=avatarFromProfile();editor();DialogStack.open(dialog);schedule();
};

// Canvas primitives. Text is measured at its final font, including Chinese and Japanese glyphs.
function font(ctx,size,weight=500){ctx.font=`${weight} ${size}px ${FONT}`;}
function fitFontSize(ctx,text,width,max,min=12,weight=500){let size=max;font(ctx,size,weight);while(size>min&&ctx.measureText(String(text)).width>width){size--;font(ctx,size,weight);}return size;}
function truncateText(ctx,text,width){let s=String(text??'');if(ctx.measureText(s).width<=width)return s;const chars=Array.from(s);while(chars.length&&ctx.measureText(chars.join('')+'…').width>width)chars.pop();return chars.length?chars.join('')+'…':'';}
function text(ctx,value,x,y,width,size=24,color='#f5f7ff',weight=500,min=12){
 ctx.save();ctx.textBaseline='alphabetic';fitFontSize(ctx,value,width,size,min,weight);ctx.fillStyle=color;ctx.fillText(truncateText(ctx,value,width),x,y);ctx.restore();
}
function wrapTextLines(ctx,value,width,maxLines){
 const result=[];let line='';const chars=Array.from(String(value??'').replace(/\r/g,''));
 for(let i=0;i<chars.length;i++){
  const ch=chars[i];if(ch==='\n'||ctx.measureText(line+ch).width>width){
   if(result.length===maxLines-1){result.push(truncateText(ctx,line+chars.slice(i).join('').replace(/\n/g,' '),width));return result;}
   result.push(line);line=ch==='\n'?'':ch;
  }else line+=ch;
 }
 if(line)result.push(line);return result.slice(0,maxLines);
}
function paragraph(ctx,value,x,y,width,size,lineHeight,maxLines,color='#f0f4ff'){
 ctx.save();font(ctx,size);ctx.fillStyle=color;for(const [i,line] of wrapTextLines(ctx,value,width,maxLines).entries())ctx.fillText(line,x,y+i*lineHeight);ctx.restore();
}
function gradient(ctx,x,y,w,h,colors){const g=ctx.createLinearGradient(x,y,x+w,y+h);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;}
function round(ctx,x,y,w,h,r=20,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function cover(ctx,img,x,y,w,h){const scale=Math.max(w/img.width,h/img.height);ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);}
function contain(ctx,img,x,y,w,h){const scale=Math.min(w/img.width,h/img.height);ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);}
function loadImage(url){
 if(!url)return Promise.resolve(null);if(images.has(url))return images.get(url);
 const p=new Promise(resolve=>{const img=new Image();let done=false;const end=v=>{if(done)return;done=true;clearTimeout(timeout);resolve(v);};const timeout=setTimeout(()=>{img.src='';end(null);},8000);img.onload=()=>end(img.naturalWidth?img:null);img.onerror=()=>end(null);img.src=url;});
 images.set(url,p);if(images.size>60)images.delete(images.keys().next().value);return p;
}
function glass(ctx,x,y,w,h,t){
 const light=t.mode==='light';
 ctx.save();ctx.shadowColor=light?t.foil+'22':'#0007';ctx.shadowBlur=24;ctx.shadowOffsetY=8;round(ctx,x,y,w,h,22,t.card,t.accent+(light?'40':'66'));ctx.restore();
 ctx.save();round(ctx,x,y,w,h,22);ctx.clip();ctx.fillStyle=gradient(ctx,x,y,0,36,[light?'#ffffffa8':t.foil+'12',light?'#ffffff00':t.foil+'00']);ctx.fillRect(x,y,w,36);
 round(ctx,x+1,y+1,w-2,h-2,21,null,light?'#ffffffcc':'#ffffff0f');ctx.fillStyle=gradient(ctx,x+24,y,w-48,0,[t.accent+'00',light?'#ffffff':t.accent+'bb',t.foil+'00']);ctx.fillRect(x+24,y,w-48,2);ctx.restore();
}
function pill(ctx,value,x,y,w,h,t,size=18){round(ctx,x,y,w,h,h/2,t.card,t.accent+'55');text(ctx,value,x+14,y+h*.7,w-28,size,t.label,700);}
function lampBadge(ctx,value,x,y,w,h){
 const faces={AJC:['#f6c453','#fff0ac','#b7f3dc','#b6d7ff','#efb6ec','#f6c453'],AJ:['#f59e0b','#fde047','#f59e0b'],FC:['#0284c7','#38bdf8','#0284c7'],'SSS+':['#be185d','#f59e0b','#be185d'],SSS:['#a21caf','#f59e0b','#be185d']};
 const colors=faces[value];if(!colors)return;
 ctx.save();ctx.shadowColor=colors[0]+'55';ctx.shadowBlur=8;round(ctx,x,y,w,h,6,gradient(ctx,x,y,w,h,colors),'#ffffffaa');ctx.restore();
 ctx.save();round(ctx,x,y,w,h,6);ctx.clip();ctx.fillStyle=gradient(ctx,x,y,0,h,['#ffffff88','#ffffff00','#00000014']);ctx.fillRect(x,y,w,h);ctx.restore();
 // The bright arcade metal surrounds a dark enamel face for white-letter badges.
 const gold=value==='AJ'||value==='AJC';if(!gold)round(ctx,x+7,y+3,w-14,h-6,4,value==='FC'?'#075985':'#831843');
 ctx.save();font(ctx,14,700);ctx.textAlign='center';ctx.fillStyle=gold?'#442006':'#ffffff';ctx.fillText(value,x+w/2,y+h*.72);ctx.restore();
}
function section(ctx,number,en,cn,y,t){
 round(ctx,64,y-25,952,40,8,t.card);
 text(ctx,number,64,y,60,19,t.label,700);text(ctx,en,116,y,510,21,t.ink,700);text(ctx,cn,748,y,268,22,t.label,600);ctx.fillStyle=t.accent+'44';ctx.fillRect(64,y+12,952,1);
}
function ratingColors(value,dark){
 const n=Number(value);
 if(n>=17)return dark?['#ffb8df','#ffe5ac','#b8f8df','#ade8ff','#ddc4ff','#ffb8df']:['#9d174d','#854d0e','#166534','#075985','#5b21b6','#9d174d'];
 if(n>=16)return dark?['#f0c4e8','#ffe9b4','#b2f2df','#b1deff','#ddceff']:['#83476d','#71551d','#225b4b','#34547a','#654789'];
 if(n>=15.25)return dark?['#ffe5ac','#fff4d4','#ead4a1']:['#71551d','#6b4b12','#71551d'];
 if(n>=14.5)return dark?['#ffdda0','#fff2c4','#ecc687']:['#854d0e','#713f12','#854d0e'];
 if(n>=13.25)return dark?['#cbd5e1','#ffffff','#b7c4d5']:['#475569','#334155','#475569'];
 if(n>=12)return dark?['#f6c4a8','#ffe4ca','#dfa78d']:['#9a3412','#7c2d12','#9a3412'];
 if(n>=10)return dark?['#e9d5ff','#d8b4fe']:['#6b21a8','#581c87'];
 if(n>=7)return dark?['#fecaca','#fca5a5']:['#991b1b','#9f1239'];
 if(n>=4)return dark?['#fed7aa','#fdba74']:['#9a3412','#7c2d12'];
 return dark?['#a7f3d0','#6ee7b7']:['#166534','#065f46'];
}
function sparkle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.23,y-r*.23);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.23,y+r*.23);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.23,y+r*.23);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.23,y-r*.23);ctx.closePath();ctx.fill();}
function discJacket(ctx,x,y,size,t){
 ctx.fillStyle=gradient(ctx,x,y,size,size,t.base);ctx.fillRect(x,y,size,size);
 const cx=x+size/2,cy=y+size/2,r=size*.4;
 ctx.save();ctx.shadowColor=t.foil+'88';ctx.shadowBlur=14;ctx.fillStyle=gradient(ctx,x,y,size,size,[t.accent,t.foil,t.third]);ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.strokeStyle='#ffffff88';ctx.lineWidth=1;for(const k of [.9,.79,.68]){ctx.beginPath();ctx.arc(cx,cy,r*k,-Math.PI*.85,Math.PI*.55);ctx.stroke();}
 ctx.fillStyle=t.mode==='light'?'#ffffffed':'#101832ee';ctx.beginPath();ctx.arc(cx,cy,r*.48,0,Math.PI*2);ctx.fill();
 text(ctx,'♪',cx-r*.28,cy+r*.3,r*.65,size*.37,t.label,700);sparkle(ctx,x+size*.83,y+size*.18,size*.08,t.mode==='light'?'#ffffff':t.accent);
}
function ratingJourney(ctx,y,t){
 const path=()=>{ctx.moveTo(100,y+70);ctx.bezierCurveTo(310,y+99,572,y+72,966,y-24);};
 ctx.save();ctx.beginPath();path();ctx.lineTo(966,y+91);ctx.lineTo(100,y+91);ctx.closePath();ctx.fillStyle=gradient(ctx,0,y-24,0,125,[t.foil+'2b',t.accent+'04']);ctx.fill();
 ctx.beginPath();path();ctx.strokeStyle=gradient(ctx,100,y,866,0,[t.accent,t.foil,t.third]);ctx.lineWidth=4;ctx.shadowBlur=10;ctx.shadowColor=t.foil+'66';ctx.stroke();
 for(const [x,yy,color] of [[100,y+70,t.accent],[966,y-24,t.third]]){ctx.beginPath();ctx.arc(x,yy,5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=t.mode==='light'?'#fff':'#18213a';ctx.stroke();}ctx.restore();
}
async function paint(target,s){
 if(document.fonts?.ready)await document.fonts.ready;
 const t=THEMES[s.theme]||THEMES.xvx,light=t.mode==='light',compact=s.layout==='card',H=compact?1350:1920;
 const songUrl=song=>/^\d+$/.test(String(song.songId))?'/jacket/'+encodeURIComponent(song.songId):'';
 const [bg,art,logo,avatar,...jackets]=await Promise.all([loadImage('/theme/'+t.bg),loadImage('/theme/'+t.art),loadImage('/theme/'+t.logo),loadImage(s.avatarData||s.avatarUrl),...s.songs.map(song=>loadImage(songUrl(song)))]);
 target.width=1080;target.height=H;const c=target.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.textBaseline='alphabetic';
 c.fillStyle=gradient(c,0,0,1080,H,t.base);c.fillRect(0,0,1080,H);
 if(bg){c.save();c.globalAlpha=s.bgOpacity*(light?.5:.4);cover(c,bg,0,0,1080,H);c.restore();}
 if(art){c.save();c.globalAlpha=light?.1:.16;cover(c,art,0,0,1080,H);c.restore();}
 const vignette=c.createRadialGradient(720,160,40,540,H*.45,H*.8);vignette.addColorStop(0,light?'#ffffff55':'#03081800');vignette.addColorStop(1,light?t.base[2]+'55':'#02081799');c.fillStyle=vignette;c.fillRect(0,0,1080,H);
 // Soft prism blooms and deterministic starlight; no random redraw jitter.
 for(const [x,y,r,color] of [[955,230,440,t.accent],[72,H*.65,380,t.foil]]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+'35');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
 // Broad translucent ribbons and fine prism rays retain each edition's official artwork.
 c.save();for(let i=0;i<5;i++){const x=510+i*180;c.fillStyle=gradient(c,x,0,-720,H,[t.foil+'00',light?'#ffffff42':t.third+'12',t.accent+'00']);c.beginPath();c.moveTo(x,0);c.lineTo(x+65,0);c.lineTo(x-720,H);c.lineTo(x-860,H);c.closePath();c.fill();}
 for(let i=0;i<9;i++){c.strokeStyle=(i%2?t.accent:t.foil)+(light?'12':'18');c.lineWidth=1;c.beginPath();c.moveTo(1080,48);c.lineTo(0,340+i*175);c.stroke();}c.restore();
 for(let i=0;i<45;i++){const x=(i*173+39)%1080,y=(i*271+57)%H;sparkle(c,x,y,i%5===0?7:2,i%3===0?t.accent+'66':light?'#ffffffcc':'#ffffff60');}
 // An opaque-enough pearl/obsidian veil protects header text at every art intensity.
 c.fillStyle=light?'#ffffffd9':'#080d18d9';c.fillRect(0,0,1080,compact?250:318);
 c.save();c.globalAlpha=.035;text(c,s.year,564,compact?255:302,490,230,t.ink,800);c.restore();
 round(c,28,28,1024,H-56,6,null,t.accent+'50');
 for(const [x,y,sx,sy] of [[28,28,1,1],[1052,28,-1,1],[28,H-28,1,-1],[1052,H-28,-1,-1]]){c.strokeStyle=gradient(c,x,y,40*sx,40*sy,[t.accent,light?'#ffffff':t.third,t.foil]);c.lineWidth=3;c.beginPath();c.moveTo(x,y+sy*38);c.lineTo(x,y);c.lineTo(x+sx*38,y);c.stroke();}
 for(let y=90;y<H-80;y+=24){c.fillStyle=t.accent+'50';c.fillRect(28,y,4,1);c.fillRect(1048,y,4,1);}
 // Masthead.
 const logoY=compact?47:64,logoH=compact?86:110;
 if(logo){c.save();c.shadowBlur=light?6:14;c.shadowColor=light?t.foil+'22':'#0008';contain(c,logo,64,logoY,365,logoH);c.restore();}else{text(c,'CHUNITHM',64,logoY+50,380,48,t.ink,800);text(c,t.name.split(' · ')[0],66,logoY+80,380,22,t.label,700);}
 pill(c,'YEAR-END ARCHIVE · 年度报告',650,logoY+7,366,36,t,18);
 text(c,'SOUND / MEMORIES / YOU',687,logoY+73,320,17,t.muted,600);
 const yearY=compact?224:286;
 const yearSize=fitFontSize(c,s.year,410,compact?130:158,50,800),yearWidth=Math.min(410,c.measureText(s.year).width),titleX=58+yearWidth+40,titleW=1016-titleX;
 c.save();c.shadowColor=light?'#ffffffcc':'#000a';c.shadowBlur=1;c.shadowOffsetY=2;
 text(c,s.year,58,yearY,410,yearSize,gradient(c,58,yearY-yearSize,yearWidth,yearSize,light?[t.ink,t.label,t.ink]:[t.accent,'#fff',t.third]),800,50);c.restore();
 c.fillStyle=gradient(c,titleX-20,yearY-92,0,88,[t.accent,t.foil,t.third]);c.fillRect(titleX-20,yearY-92,4,88);
 text(c,'个人年度报告',titleX,yearY-42,titleW,compact?48:58,t.ink,800);
 text(c,s.subtitle,titleX+2,yearY-8,titleW-2,22,t.muted,600);
 // Hero player and rating journey.
 const heroY=compact?250:318,heroH=compact?300:360;
 glass(c,64,heroY,952,heroH,t);
 const avSize=compact?130:156,avX=90,avY=heroY+28;
 round(c,avX-6,avY-6,avSize+12,avSize+12,28,gradient(c,avX,avY,avSize,avSize,[t.accent,t.foil,'#fff']),null);
 round(c,avX-3,avY-3,avSize+6,avSize+6,25,light?'#fff':'#0b1628');
 c.save();round(c,avX,avY,avSize,avSize,22);c.clip();
 if(avatar)cover(c,avatar,avX,avY,avSize,avSize);else{c.fillStyle=gradient(c,avX,avY,avSize,avSize,t.base);c.fillRect(avX,avY,avSize,avSize);text(c,'♫',avX+26,avY+avSize*.72,avSize-44,80,t.accent,700);}
 c.restore();pill(c,'PLAYER',avX+avSize-61,avY+avSize-17,84,28,t,12);
 const nameX=compact?252:280,nameW=988-nameX;
 const trophyColors={rainbow:['#f7b5d8','#c5bcfa','#a0e3ec','#f6dfa1'],platinum:['#9bb8c7','#edf7fc','#a8d5db'],gold:['#c3934c','#ffe2a0','#cfa85e'],silver:['#a9b5c9','#e7eef9','#9cabc3'],normal:['#bac9de','#e9eff8','#b7c9dc']};
 round(c,nameX,heroY+28,nameW,36,5,gradient(c,nameX,heroY+28,nameW,0,trophyColors[s.trophyStyle]||trophyColors.normal),'#ffffffaa');
 text(c,s.trophyText,nameX+14,heroY+53,nameW-28,20,'#172033',700);
 text(c,s.playerName,nameX,heroY+(compact?111:126),nameW,compact?45:53,t.ink,800,22);
 text(c,s.playerMeta,nameX,heroY+(compact?144:165),nameW,22,t.muted,500);
 const ratingY=heroY+(compact?185:220);
 ratingJourney(c,ratingY,t);
 text(c,'YEAR START',92,ratingY,166,15,t.muted,600);text(c,s.ratingStart||'—',90,ratingY+44,170,39,t.ink,700);
 text(c,'→',277,ratingY+28,55,32,t.label,600);
 const start=Number(s.ratingStart),end=Number(s.ratingEnd),hasDelta=s.ratingStart.trim()&&s.ratingEnd.trim()&&Number.isFinite(start)&&Number.isFinite(end);
 pill(c,hasDelta?((end-start>=0?'+':'')+(end-start).toFixed(2)):'你的成长',348,ratingY+7,146,42,t,26);
 round(c,531,ratingY-24,308,88,12,light?'#ffffffed':'#101832f5');
 text(c,'YEAR END / RATING',548,ratingY-4,254,15,t.muted,600);
 fitFontSize(c,s.ratingEnd||'—',286,66,28,800);const ratingWidth=Math.min(286,c.measureText(s.ratingEnd||'—').width);
 text(c,s.ratingEnd||'—',542,ratingY+52,286,66,gradient(c,542,ratingY+20,ratingWidth,0,ratingColors(s.ratingEnd,!light)),800,28);
 if(s.ratingPeak)text(c,'PEAK '+s.ratingPeak,847,ratingY+35,139,18,t.label,600);
 const keywordY=heroY+heroH-49;
 pill(c,'✦ 年度关键词 · '+s.keyword,90,keywordY,compact?420:450,32,t,19);
 const tags=String(s.tags).split(/[,，\s]+/).filter(Boolean).slice(0,4);const tagX=compact?530:558,tagW=(988-tagX)/Math.max(tags.length,1);
 tags.forEach((tag,i)=>{round(c,tagX+i*tagW,keywordY+2,tagW-8,28,7,t.card,t.accent+'22');text(c,tag.startsWith('#')?tag:'#'+tag,tagX+i*tagW+6,keywordY+23,tagW-20,18,t.muted,500);});
 // Four editable bento tiles.
 const kpiY=compact?574:704,kpiH=compact?115:232;
 s.tiles.forEach((tile,i)=>{
  const w=compact?226:464,h=compact?115:108,x=64+(compact?i:i%2)*(w+16),y=kpiY+(compact?0:Math.floor(i/2)*124);
  glass(c,x,y,w,h,t);c.save();round(c,x,y,w,h,22);c.clip();c.fillStyle=gradient(c,x,y,w,0,[t.accent,t.foil]);c.fillRect(x,y,w,3);c.restore();
  text(c,tile.label,x+20,y+28,w-40,compact?18:20,t.muted,600);
  text(c,tile.value,x+20,y+(compact?68:67),w-40,compact?33:40,t.ink,800,18);
  text(c,tile.caption,x+20,y+h-16,w-40,compact?15:18,t.muted,500);
 });
 // Soundtrack cards with real same-origin jackets.
 const songsHeader=kpiY+kpiH+(compact?35:42);section(c,'01','SOUNDTRACK OF THE YEAR','年度代表曲',songsHeader,t);
 const songY=songsHeader+27,songH=compact?105:122,gap=compact?10:12;
 s.songs.forEach((song,i)=>{
  const y=songY+i*(songH+gap);glass(c,64,y,952,songH,t);
  const j=compact?82:92,jx=compact?80:82,jy=y+(songH-j)/2;
  c.save();round(c,jx,jy,j,j,12);c.clip();if(jackets[i])cover(c,jackets[i],jx,jy,j,j);else discJacket(c,jx,jy,j,t);c.restore();round(c,jx,jy,j,j,12,null,t.accent+'77');
  const x=compact?180:196,w=600,diff=DIFFICULTIES.indexOf(song.difficulty),color=DIFF_COLORS[diff]||'#a855f7';
  text(c,song.role,x,y+24,340,16,t.label,600);
  const label=song.levelConst||song.difficulty;round(c,851,y+10,145,26,6,diff===4?'#211b35':light?'#ffffff':'#101832',color);c.fillStyle=color;c.fillRect(851,y+15,3,16);text(c,label,861,y+29,125,16,diff===4?'#fff':t.ink,700);
  text(c,song.title||'在编辑器中写下这一首',x,y+(compact?50:57),w,compact?27:31,t.ink,700,18);
  text(c,song.artist,x,y+(compact?70:82),w,15,t.muted);
  text(c,song.score||'—',816,y+(compact?61:69),180,compact?29:32,t.ink,700,17);
  if(song.lamp)lampBadge(c,song.lamp,916,y+songH-30,80,24);
  c.save();c.font=`italic 17px ${FONT}`;c.fillStyle=t.muted;c.fillText(truncateText(c,song.note,690),x,y+songH-14);c.restore();
 });
 // Blank timeline entries are removed before calculating epilogue bounds.
 const milestones=s.milestones.filter(m=>m.text.trim());let endY=songY+3*(songH+gap)-gap;
 if(milestones.length){
  if(compact){
   const y=endY+18;milestones.forEach((m,i)=>{const x=66+i*318;round(c,x,y,302,38,9,t.card,t.accent+'44');text(c,(m.date?m.date+' · ':'')+m.text,x+10,y+25,282,16,t.ink);});endY=y+38;
  }else{
   glass(c,64,endY+23,952,33+milestones.length*40,t);
   section(c,'02','MILESTONES','年度足迹',endY+42,t);const y=endY+78;
   c.fillStyle=gradient(c,89,y,0,Math.max(1,(milestones.length-1)*40),[t.accent,t.foil]);c.fillRect(88,y-5,2,Math.max(1,(milestones.length-1)*40));
   milestones.forEach((m,i)=>{const yy=y+i*40;c.save();c.shadowBlur=12;c.shadowColor=t.accent;c.fillStyle=t.accent;c.beginPath();c.arc(89,yy,4,0,Math.PI*2);c.fill();c.restore();pill(c,m.date||'这一年',110,yy-17,100,29,t,16);text(c,m.text,229,yy+6,760,22,t.ink,500);});endY=y+(milestones.length-1)*40+12;
  }
 }
 const footerY=H-42,epY=endY+(compact?16:25),epH=footerY-24-epY;
 glass(c,64,epY,952,epH,t);
 text(c,'“',83,epY+(compact?45:63),80,compact?65:92,t.accent,700);
 text(c,'03 / EPILOGUE · 年度寄语',153,epY+29,830,compact?16:18,t.label,700);
 const summaryY=epY+(compact?52:62),goalH=s.nextGoal?(compact?29:38):0,thanksH=s.thanks?(compact?21:26):0;
 const lineHeight=compact?24:29,size=compact?19:23;
 const lines=Math.max(1,Math.floor((epH-(compact?65:76)-goalH-thanksH)/lineHeight));
 paragraph(c,s.summaryText,153,summaryY,830,size,lineHeight,lines,t.ink);
 const goalY=epY+epH-14-thanksH-goalH;
 if(s.nextGoal){round(c,88,goalY,904,goalH,8,t.card,t.accent+'55');text(c,'NEXT YEAR',100,goalY+goalH*.7,122,compact?12:14,t.label,700);text(c,s.nextGoal,236,goalY+goalH*.7,744,compact?16:19,t.ink,600);}
 if(s.thanks)text(c,'特别鸣谢 / '+s.thanks,92,epY+epH-13,900,compact?14:17,t.muted);
 if(s.watermark){round(c,58,footerY-23,964,32,8,t.card);text(c,'DeepChuni | 深度查分',64,footerY,290,17,t.muted,600);text(c,s.footerNote,374,footerY,516,15,t.muted);text(c,new Date().toLocaleDateString('zh-CN'),906,footerY,110,12,t.label,600);}
}
async function renderPoster(){
 const serial=renderSerial,s=structuredClone(draft),offscreen=document.createElement('canvas');
 await paint(offscreen,s);if(serial!==renderSerial)return;
 canvas.width=offscreen.width;canvas.height=offscreen.height;canvas.getContext('2d').drawImage(offscreen,0,0);canvas.dataset.ready='true';canvas.dataset.theme=s.theme;canvas.dataset.layout=s.layout;
 dialog.querySelector('.ar-size').textContent=`1080 × ${canvas.height}`;
 dialog.querySelector('.ar-editor-body').setAttribute('aria-labelledby','ar-tab-'+activeTab);
}
})();
