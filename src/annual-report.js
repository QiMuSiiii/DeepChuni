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
const DIFF_COLORS={
 BAS:['#00ce96','#00835b'],ADV:['#ffdc4a','#f78b00'],EXP:['#ff6066','#db143a'],
 MAS:['#d473ff','#6e24cc'],ULT:['#1c0c22','#fc174b','#230d26'],WE:['#ff428c','#ffaf16','#20de92','#2bc2ff','#8d48ff']
};
const PLATES={
 rainbow:['虹','#9333ea','#ffb6d9','#ffe594','#a5f6ce','#9de5ff','#d4bbff','#ffbbde'],
 platina:['白金','#d4b970','#ffffff','#fffff4','#fff8d8','#ffeaa0','#fff3c0'],
 gold:['金','#b4690e','#fff994','#ffe45c','#ffc837','#ffe878','#f5b72e'],
 silver:['银','#0284c7','#ffffff','#bcebff','#f0faff','#8fd7fc','#dcf4ff','#ffffff'],
 copper:['铜','#9a3412','#ffe2c8','#ffb074','#ffd7b2','#f79c5e','#ffdec3'],
 normal:['普','#cbd5e1','#ffffff','#f4f7fb'],
 ultima:['ULTIMA','#2b242e','#ffffff','#fffef8','#f7eac0','#ead492']
};
const plateStyle=v=>v==='platinum'?'platina':Object.hasOwn(PLATES,v)?v:'normal';
const KEYWORDS=['推分永动机','14+ 捕鸟手','全勤机厅人','理论值猎手','佛系听歌人','手癖克星'];
const TILE_PRESETS=[
 {label:'玩家 OP',value:'116,354.27',caption:'98.00%'},
 {label:'年度出勤',value:'68 天',caption:'最长连签 9 天'},
 {label:'年度游玩',value:'420 PC',caption:'已游玩 860 谱'},
 {label:'高光达成',value:'SSS+ 186',caption:'AJ 94 · AJC 12'}
];
const songDefault=i=>({role:['年度本命曲','年度突破曲','年度印象曲'][i],songId:'',title:'',artist:'',difficulty:'MAS',level:'',constant:'',levelConst:'',score:'',lamp:'',note:''});
const SIZES={sheet:[1920,1080],poster:[1080,1920],card:[1080,1350]};
const CHARACTERS={'custom-penguin-244':'我的企鹅','mascot-0':'中二企鹅','mascot-4600':'小二企鹅','avatar-verse-x-god':'企鹅神','uni-character':'UNI',navi:'Navi'};
const SLOT_LABELS=['最喜欢的歌曲Top1','最喜欢的角色Top1','最喜欢的谱师Top1','推分含金量Top1','游玩次数Top1','今年年末在推','明年最想玩的新歌','明年也会一直','这里可以自由发挥','这里可以自由发挥'];
const slotDefault=i=>({label:SLOT_LABELS[i],caption:'',songId:'',avatarId:'',imageData:'',badge:''});
const EXAMPLES=[
 {songId:'751',caption:'Grievous Lady'},{avatarId:'character-480',caption:'明坂 芹菜'},{caption:'ロシェ＠\nペンギン'},
 {songId:'464',caption:'World Vanquisher',badge:'MAS  1,009,650'},{songId:'317',caption:'Air',badge:'MAS  × 68'},
 {songId:'469',caption:'Xevel'},{songId:'2739',caption:'Aether Crest: Celestial'},{avatarId:'uni-character',caption:'和 UNI 一起出勤'},
 {caption:'第一次合打\nFULL CHAIN'},{songId:'700',caption:'夕焼けのRed Parade'}
];
const transform=()=>({x:.5,y:.5,angle:0,scale:1,opacity:1,flipX:false,depth:'front'});
const layerDefault=()=>({...transform(),kind:'character',value:'mascot-0',variant:'full',font:'sans',color:'',imageData:'',aspect:1});
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const localImage=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v)&&v.length<=1600000;
const validId=v=>typeof v==='string'&&/^[\w-]{1,100}$/.test(v);
function restoreLayer(raw){
 if(!raw||!['character','part','text','image'].includes(raw.kind))return null;
 const l=layerDefault();
 for(const k of ['kind','value','variant','font','color'])if(typeof raw[k]==='string')l[k]=raw[k].slice(0,300);
 if(l.kind==='character'&&!validId(l.value))return null;
 if(l.kind==='image'){if(!localImage(raw.imageData))return null;l.imageData=raw.imageData;}
 if(!/^#[0-9a-f]{6}$/i.test(l.color))l.color='';
 for(const [k,min,max] of [['scale',.2,2.6],['opacity',.2,1],['angle',-180,180],['x',0,1],['y',0,1],['aspect',.001,1000]])if(Number.isFinite(raw[k]))l[k]=clamp(raw[k],min,max);
 l.flipX=raw.flipX===true;l.depth=raw.depth==='back'?'back':'front';
 return l;
}
const sheetTitles=year=>({title:year+'中二结算报告吧！',q1:year+'年，你Rating的变化是？',q2:'你的'+year+'年之最？'});
function resolveAnnualTrophyArt(trophy){
 if(!trophy)return '';
 const name=String(trophy.name||'');
 const rawId=Number(trophy.id);
 const list=typeof trophyData!=='undefined'&&Array.isArray(trophyData)?trophyData:[];
 const nk=name.normalize('NFKC').trim().toLowerCase();
 const ref=(Number.isSafeInteger(rawId)&&rawId>0&&list.find(x=>Number(x.id)===rawId))
  ||(nk&&list.find(x=>String(x?.name||'').normalize('NFKC').trim().toLowerCase()===nk))||null;
 if(trophy.art&&typeof themeURL==='function')return themeURL(trophy.art);
 if(ref?.art&&typeof themeURL==='function')return themeURL(ref.art);
 const tid=Number(ref?.id||trophy.id||0);
 const isImg=Boolean(trophy.art||ref?.art||trophy.color==='image'||ref?.color==='image'||/^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(name));
 if(tid>0&&isImg)return '/game-art/trophy/'+tid;
 return '';
}
function defaultPlayerTrophy(){
 const selected=current&&selectedTrophy109(trophyData,preferences(),current?.player);
 const trophy=selected?.name?.trim()?selected:current?.player?.trophy;
 if(!trophy?.name?.trim())return {text:'NEW COMER',style:'normal',art:''};
 return {text:trophy.name,style:plateStyle(typeof trophyColor==='function'?trophyColor(trophy):typeof resolveTrophyColor108==='function'?resolveTrophyColor108(trophy):trophy.color),art:resolveAnnualTrophyArt(trophy)};
}
function resetTrophy(target){
 const {text,style,art}=defaultPlayerTrophy();
 Object.assign(target,{trophyText:text,trophyStyle:style,trophyArt:art||'',trophyMode:'owned'});
}
function defaults(example=false){
 const year=example?'2026':String(new Date().getFullYear());
 const trophy=example?{text:'把热爱写进每一个音符',style:'rainbow',art:''}:defaultPlayerTrophy();
 return {theme:'xvx',layout:'sheet',year,
  heading:'给自己写一张',...sheetTitles(year),credit:'制表：DeepChuni',filler:'填表：',showCredit:true,showAvatar:true,
  q3:'今年最大的成就是什么？',q4:'今年最大的遗憾是什么？',q5:'给明年的自己定个小目标吧！',q6:'感谢填表！这里是Free Talk环节！',
  answer1:example?'从卡在 16.9 到第一次上 17，最后的 0.01 是和朋友一起打出来的。':'',
  answer3:example?'夏天终于把 World Vanquisher 打到了 SSS+！\n尾杀结束的那一刻，旁边的朋友比我还先喊出来。\n还和搭子拿到了人生第一张 FULL CHAIN。':'',
  answer4:example?'没能在常去的机厅搬走前，再和大家合打一遍 Air。\n那天拍的最后一张照片，偏偏还糊了。':'',
  answer5:example?'冲一次 17.50，挑十首喜欢的 14+ 练到 AJ。\n每个月留一天不看分数，专门去听没玩过的歌。':'',
  answer6:example?'谢谢每一位给我让位、录手元、陪我啃谱的朋友。\n如果你也听到那段熟悉的前奏，记得来拍我的肩。\n明年见，老位置！':'',
  top10:SLOT_LABELS.map((_,i)=>({...slotDefault(i),...(example?EXAMPLES[i]:{})})),
  layers:example?[{...layerDefault(),x:.942,y:.89,scale:.68,angle:-9},{...layerDefault(),kind:'part',variant:'notes',value:'EX TAP 闪光',x:.333,y:.082,angle:-13,scale:.39}]:[],
  subtitle:'CHUNITHM ANNUAL ARCHIVE',bgOpacity:.36,watermark:true,avatarData:'',avatarUrl:'',
  playerName:example?'星野 · 示例玩家':'我的 CHUNITHM',trophyText:trophy.text,trophyStyle:trophy.style,trophyArt:trophy.art||'',trophyMode:example?'custom':'owned',playerMeta:example?'2023 入坑 · 常驻上海 · 国服 / 日服':'',
  ratingStart:example?'16.42':'',ratingEnd:example?'17.17':'',ratingPeak:example?'17.20':'',keyword:example?'推分永动机':'我的年度关键词',tags:example?'#紫谱专精 #夜猫子出勤 #双推选手':'',
  tiles:TILE_PRESETS.map(t=>({...t,...(example?{}:{value:'—',caption:'点击填写你的年度记录'})})),
  songs:[0,1,2].map(i=>({...songDefault(i),...(example?{title:['我的年度本命曲','终于越过的那道坎','与伙伴一起的安可'][i],difficulty:['MAS','ULT','MAS'][i],levelConst:['MAS 14.9','ULT 15.0','MAS 14+'][i],score:['1,009,650','1,007,820','1,010,000'][i],lamp:['AJ','SSS','AJC'][i],note:['听到前奏的瞬间，又想走进机厅。','打了 40 遍，终于稳过尾杀！','这一首，送给一起出勤的你们。'][i]}:{})})),
  milestones:[{date:example?'03月':'',text:example?'Rating 首破 17.00，把不可能变成日常。':''},{date:example?'08月':'',text:example?'拿下第一张 14+ AJ，记住这个夏天。':''},{date:example?'12月':'',text:example?'和朋友约好，明年也继续一起打歌。':''}],
  summaryText:example?'从第一次手忙脚乱，到能跟着旋律自在挥手。\n那些差一点的分数，和终于成功的瞬间，都成了今年最闪亮的收藏。谢谢一直没有放弃的自己。':'写下属于你的这一年。',
  nextGoal:example?`${Number(year)+1} 目标：冲击 17.50 · 14+ 全 SSS+ · 多约小伙伴出勤`:'',thanks:example?'一起出勤的朋友，与每一家留下回忆的机厅':'',footerNote:`DeepChuni · ${year} CHUNITHM Annual Archive`,source:example?'示例预设':'玩家自填'};
}
function normalize(raw){
 const base=defaults();if(!raw||typeof raw!=='object'||Array.isArray(raw))return base;
 for(const key of Object.keys(base)){
  if(typeof base[key]==='string'&&typeof raw[key]==='string')base[key]=raw[key].slice(0,key==='avatarData'||key==='avatarUrl'?1600000:2000);
 }
 base.theme=Object.hasOwn(THEMES,raw.theme)?raw.theme:'xvx';base.layout=Object.hasOwn(SIZES,raw.layout)?raw.layout:'sheet';
 base.showCredit=raw.showCredit!==false;base.showAvatar=raw.showAvatar!==false;
 for(const [k,v] of Object.entries(sheetTitles(base.year)))if(typeof raw[k]!=='string')base[k]=v;
 base.layers=Array.isArray(raw.layers)?raw.layers.map(restoreLayer).filter(Boolean):[];
 base.top10=base.top10.map((slot,i)=>{
  const old=raw.top10?.[i];
  if(old)for(const k of Object.keys(slot))if(typeof old[k]==='string')slot[k]=old[k].slice(0,k==='imageData'?1600000:300);
  if(!localImage(slot.imageData))slot.imageData='';
  if(!validId(slot.avatarId))slot.avatarId='';
  return slot;
 });
 base.bgOpacity=Number.isFinite(Number(raw.bgOpacity))?Math.max(0,Math.min(1,Number(raw.bgOpacity))):.36;
 base.watermark=raw.watermark!==false;
 base.trophyStyle=plateStyle(base.trophyStyle);
 base.trophyMode=raw.trophyMode==='custom'?'custom':'owned';
 if(!/^\/(theme|game-art\/trophy|api\/collectibles\/asset)\//.test(base.trophyArt))base.trophyArt='';
 if(base.trophyMode==='owned'&&!base.trophyArt&&base.trophyText)base.trophyArt=resolveAnnualTrophyArt({name:base.trophyText});
 if(raw.trophyText==='每一次出勤，都值得被记住'&&raw.trophyStyle==='rainbow'&&base.trophyMode==='owned')resetTrophy(base);
 for(const [key,count,template] of [['tiles',4,i=>TILE_PRESETS[i]],['songs',3,songDefault],['milestones',3,()=>({date:'',text:''})]]){
  base[key]=Array.from({length:count},(_,i)=>Object.fromEntries(Object.entries(template(i)).map(([k,v])=>[k,typeof raw[key]?.[i]?.[k]==='string'?raw[key][i][k].slice(0,2000):v])));
 }
 // A draft can contain only local uploaded images or same-origin assets, never remote tracking URLs.
 if(!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(base.avatarData))base.avatarData='';
 if(!localImage(base.avatarUrl)&&!/^\/(theme|game-art)\//.test(base.avatarUrl))base.avatarUrl='';
 return base;
}
let draft;
let dialog,canvas,activeTab='style',timer,renderSerial=0,pendingRender=Promise.resolve(),autoSerial=0,editRevision=0;
let selected=-1,slotIndex=0,category='notes',drag=null;
const images=new Map(),undo=[],redo=[];
// Arrays contain flat records. Keep immutable image strings shared across edits and drag history.
function copyDraft(source){
 const copy={...source};
 for(const key of ['tiles','songs','milestones','top10','layers'])copy[key]=source[key].map(item=>({...item}));
 return copy;
}
let snapshot,lastField='',lastEdit=0;
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(message){if(dialog)dialog.querySelector('.ar-status').textContent=message;}
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));status('草稿已保存');}catch{status('浏览器存储已满，当前编辑仍可导出，请及时保存图片。');}}
function valueAt(path){return path.split('.').reduce((a,k)=>a?.[k],draft);}
function setAt(path,value){const keys=path.split('.');const last=keys.pop();keys.reduce((a,k)=>a[k],draft)[last]=value;}
function field(path,label,options={}){
 const val=valueAt(path),id='ar-'+path.replaceAll('.','-');
 const attrs=`id="${id}" data-ar-field="${path}"`;
 const input=options.choices?`<select ${attrs}>${options.choices.map(c=>{const [v,t]=Array.isArray(c)?c:[c,c];return `<option value="${html(v)}" ${String(val)===v?'selected':''}>${html(t)}</option>`;}).join('')}</select>`:
 options.textarea?`<textarea ${attrs} rows="${options.rows||3}" maxlength="${options.limit||2000}">${html(val)}</textarea>`:
 `<input ${attrs} type="${options.type||'text'}" ${options.type==='checkbox'?(val?'checked':''):`value="${html(val)}"`} ${options.type==='range'?`min="${options.min??0}" max="${options.max??1}" step="${options.step??.01}"`:options.type==='checkbox'?'':'maxlength="300"'} ${options.numeric?'inputmode="decimal"':''}>`;
 return `<label class="ar-field ${options.wide?'ar-wide':''} ${options.type==='checkbox'?'ar-check':''}" for="${id}"><span>${label}</span>${input}</label>`;
}
const characterURL=id=>id==='custom-penguin-244'?(window.getPenguinPreviewDataUrl244?.()||themeURL('mascot-0')):themeURL(id);
const characterName=id=>Object.hasOwn(CHARACTERS,id)?CHARACTERS[id]:avatarLibraryName(id);
const slotURL=v=>v.imageData||(v.avatarId?characterURL(v.avatarId):/^\d+$/.test(v.songId)?'/jacket/'+v.songId:'');
const actionButton=(key,label)=>`<button type="button" class="btn small" data-ar-action="${key}">${label}</button>`;
const uploadField=(id,title)=>`<label class="ar-field ar-wide"><span>${title}</span><input type="file" id="ar-${id}-upload" accept="image/png,image/jpeg,image/webp"></label>`;
function slotCharacters(){
 return `<div class="ar-pills ar-characters">${Object.entries(CHARACTERS).slice(0,3).map(([id,name])=>`<button type="button" data-ar-character="${id}"><img loading="lazy" src="${html(characterURL(id))}" alt="">${name}</button>`).join('')}</div>${actionButton('library','选角色 / 企鹅')}`;
}
function slotThumb(i){
 const v=draft.top10[i],url=slotURL(v);
 return `<strong>${i+1}</strong>${url?`<img class="${v.avatarId?'ar-contain':''}" src="${html(url)}" alt="">`:`<span>${html(Array.from(v.caption||v.label).slice(0,4).join(''))}</span>`}`;
}
function slotEditor(){
 const key='top10.'+slotIndex;
 return `${field('q2','#2 问题标题')}<div class="ar-slots">${draft.top10.map((v,i)=>`<button type="button" data-ar-slot="${i}" aria-label="${i+1} · ${html(v.label)}" aria-pressed="${i===slotIndex}">${slotThumb(i)}</button>`).join('')}</div>
 <div class="ar-fields">${field(key+'.label','栏位标题')}${field(key+'.caption','展示文字 / 备注')}${field(key+'.badge','角标（难度 / 成绩，可留空）',{wide:true})}</div>
 <label class="ar-field"><span>搜歌填入曲绘</span><input type="search" data-ar-search="slot" placeholder="曲名 / 别名 / 拼音 / ID" autocomplete="off"></label><div class="ar-song-results" data-ar-results="slot" hidden></div>
 ${slotCharacters()}${uploadField('slot','上传图片')}${actionButton('clear-slot','清空此格')}`;
}
const artReady=()=>typeof PROFILE_CARD_PARTS!=='undefined'&&typeof drawCardLayer==='function';
async function ensureArt(){
 if(!artReady())await window.ensureChunk198('export');
 if(!artReady())throw Error('名片素材加载失败，请重试');
}
function layerName(l){
 return l.kind==='character'?characterName(l.value):l.kind==='image'?'本地贴纸':l.value.slice(0,24)||'文字';
}
function inspector(){
 const l=draft.layers[selected],path='layers.'+selected+'.';
 if(!draft.layers.length)return '';
 const choice=`<div class="ar-layer-choice"><label class="ar-field"><span>图层</span><select id="ar-select-layer"><option value="-1">选择图层</option>${draft.layers.map((item,i)=>`<option value="${i}" ${selected===i?'selected':''}>${i+1} · ${html(layerName(item))}</option>`).join('')}</select></label>${actionButton('done','完成')}</div>`;
 if(!l)return choice;
 const tools=items=>`<div class="ar-pills ar-tools">${items.map(([id,name])=>actionButton(id,name)).join('')}</div>`;
 const slider=(k,title,min,max,step=.01)=>field(path+k,`${title} <output>${rangeLabel(k,l[k])}</output>`,{type:'range',min,max,step});
 return `${choice}<div class="ar-fields">
 ${l.kind==='character'?field(path+'variant','角色构图',{choices:[['full','全身立绘'],['portrait','半身头像']]}):''}
 ${l.kind==='text'?field(path+'value','装饰文字',{textarea:true,rows:2,limit:300,wide:true})+field(path+'font','字体',{choices:[['sans','无衬线'],['serif','衬线']]}):''}
 ${field(path+'depth','叠放层级',{choices:[['front','前景（文字上方）'],['back','底纹（底图与框之间）']],wide:true})}
 ${l.kind==='text'?`<div class="ar-pills ar-wide">${PROFILE_CARD_COLORS.map(([color,name])=>`<button type="button" data-ar-color="${color}" aria-pressed="${l.color===color}"><i style="background:${color||'currentColor'}"></i>${name}</button>`).join('')}</div>`:''}
 ${slider('scale','缩放',.2,2.6)}${slider('angle','旋转',-180,180,1)}${slider('opacity','透明度',.2,1)}${field(path+'flipX','水平翻转',{type:'checkbox'})}</div>
 ${tools([['up','↑'],['left','←'],['center','◎'],['right','→'],['down','↓']])}
 ${tools([['top','置顶'],['raise','上移'],['lower','下移'],['bottom','置底'],['duplicate','复制'],['zero','归零'],['delete','删除']])}`;
}
const rangeLabel=(key,v)=>key==='angle'?v+'°':Math.round(v*100)+'%';
function decorEditor(){
 if(!artReady()){
  ensureArt().then(()=>{if(activeTab==='decor')editor();}).catch(e=>status(e.message));
  return '<small>正在载入名片素材…</small>';
 }
 return `${inspector()}<h3>角色与小人</h3>${actionButton('library','＋ 从角色库选择角色 / 立绘')}
 <label class="ar-field"><span>官方配件</span><select id="ar-category">${Object.entries(PROFILE_CARD_PARTS).map(([id,spec])=>`<option value="${id}" ${id===category?'selected':''}>${spec.label}</option>`).join('')}</select></label>
 <div class="ar-parts">${PROFILE_CARD_PARTS[category].values.map(value=>`<button type="button" data-ar-part="${html(value)}"><span>${PROFILE_CARD_PART_ASSETS[category][value].ids.map(id=>`<img src="/theme/${id}" loading="lazy" alt="">`).join('')}</span>${html(value)}</button>`).join('')}</div>
 ${actionButton('add-text','＋ 添加装饰文字')}${uploadField('sticker','上传贴纸')}`;
}
const trophyRequests=new Map();
function trophyEditor(){
 const owned=draft.trophyMode==='owned';
 return `<div class="ar-trophy-head"><h3>称号</h3><div class="ar-inline ar-trophy-modes" role="group" aria-label="称号来源">
  <button type="button" data-ar-trophy-mode="owned" aria-pressed="${owned}">已有称号</button>
  <button type="button" data-ar-trophy-mode="custom" aria-pressed="${!owned}">自行填写</button>
 </div></div>`+(owned?`<div class="ar-trophy-tools"><label class="ar-field"><input type="search" id="ar-trophy-search" placeholder="搜索已有称号" aria-label="搜索已有称号"></label>${actionButton('reset-trophy','恢复默认称号')}</div>
 <div class="ar-trophies" role="group" aria-label="已有称号"></div>`:
 `<div class="ar-fields ar-custom-trophy">${field('trophyStyle','称号底板',{choices:Object.entries(PLATES).map(([key,[name]])=>[key,name])})}${field('trophyText','自定义称号')}</div>`);
}
function bindOwnedTrophies(){
 const list=dialog.querySelector('.ar-trophies'),search=dialog.querySelector('#ar-trophy-search');
 const player=current?.player,sid=current?.sourceId;
 const slots=current?selectedTrophySlots297(trophyData,preferences(),player):[];
 const achieved=current&&typeof achievedProfileTrophies300==='function'?achievedProfileTrophies300():[];
 const local=[...slots,player?.trophy,player?.trophySub1,player?.trophySub2,...titleList109(player),...achieved];
 const {text,style,art}=defaultPlayerTrophy();
 const choices=new Map([[text,{name:text,style,art:art||''}]]),ids=new Set();
 function add(entries){
  for(const t of normalizeOwnedTrophies109(entries,trophyData)){
   if(t.group==='site'||ids.has(t.id))continue;
   ids.add(t.id);
   const artUrl=resolveAnnualTrophyArt(t);
   const existing=choices.get(t.name);
   if(existing){
    if(!existing.art&&artUrl)existing.art=artUrl;
    continue;
   }
   choices.set(t.name,{name:t.name,style:plateStyle(resolveTrophyColor108(t)||t.color),art:artUrl});
  }
 }
 function trophyFallbackHTML(t){
  const [label,edge,...colors]=PLATES[t.style];
  return `<i data-plate="${t.style}" style="background:linear-gradient(135deg,${colors.join(',')});border-color:${edge}">${label}</i>${html(t.name)}`;
 }
 function render(){
  const query=search.value.trim().toLowerCase();
  list.innerHTML=[...choices.values()].filter(t=>t.name.toLowerCase().includes(query)).map(t=>{
   const active=draft.trophyText===t.name&&(t.art?(draft.trophyArt===t.art||!draft.trophyArt):draft.trophyStyle===t.style&&!draft.trophyArt);
   if(t.art){
    return `<button type="button" class="is-art-trophy" data-ar-trophy="${html(t.name)}" data-ar-trophy-art="${html(t.art)}" title="${html(t.name)}" aria-label="${html(t.name)}" aria-pressed="${active}"><img class="ar-trophy-sticker" src="${html(t.art)}" alt="${html(t.name)}" loading="lazy" decoding="async"></button>`;
   }
   return `<button type="button" data-ar-trophy="${html(t.name)}" aria-pressed="${active}">${trophyFallbackHTML(t)}</button>`;
  }).join('')||'<span>未找到称号</span>';
 }
 search.oninput=render;
 list.addEventListener('error',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement)||!img.classList.contains('ar-trophy-sticker'))return;
  const btn=img.closest('[data-ar-trophy]');if(!btn)return;
  const t=choices.get(btn.dataset.arTrophy);if(!t)return;
  btn.classList.remove('is-art-trophy');
  btn.innerHTML=trophyFallbackHTML(t);
 },true);
 list.onclick=e=>{
  const button=e.target.closest('[data-ar-trophy]');if(!button)return;
  const t=choices.get(button.dataset.arTrophy);
  if(button.getAttribute('aria-pressed')==='true'&&draft.trophyArt===(t.art||''))return;
  draft.trophyText=t.name;draft.trophyStyle=t.style;draft.trophyArt=t.art||'';
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');changed();
 };
 add(local);render();
 if(typeof isDevSite==='function'&&isDevSite()&&siteUser){
  api('/api/collectibles/me').then(d=>{
   if(!list.isConnected)return;
   let added=false;
   for(const it of (d?.items||[])){
    if(it.type!=='site_trophy'||!it.name)continue;
    if(!choices.has(it.name)){
     choices.set(it.name,{name:it.name,style:plateStyle(it.plateTone||'rainbow'),art:it.assetUrl||''});
     added=true;
    }
   }
   if(added)render();
  }).catch(()=>{});
 }
 if(!sid)return;
 if(!trophyRequests.has(sid)){
  trophyRequests.set(sid,api('/api/sources/'+encodeURIComponent(sid)+'/trophies').then(titleList109).catch(()=>{trophyRequests.delete(sid);return [];}));
 }
 trophyRequests.get(sid).then(entries=>{
  if(!list.isConnected||sid!==current?.sourceId||!entries.length)return;
  add(entries);render();
 });
}
function editor(){
 const sheet=draft.layout==='sheet';
 const rating=`${field('ratingStart','年初 Rating',{numeric:true})}${field('ratingEnd','年末 Rating',{numeric:true})}${field('ratingPeak','年度峰值（选填）',{numeric:true})}`;
 const fields={
 style:()=>`<div class="ar-themes" role="group" aria-label="海报主题">${Object.entries(THEMES).map(([key,t])=>`<button type="button" data-ar-theme="${key}" aria-pressed="${draft.theme===key}" style="--ar-swatch:linear-gradient(145deg,${t.base.join(',')})"><i></i><span>${html(t.name.split(' · ')[0])}</span></button>`).join('')}</div><div class="ar-fields">
 ${field('layout','画报比例',{wide:true,choices:[['sheet','结算报告表 · 1920×1080'],['poster','典藏长图 · 1080×1920'],['card','精简画报 · 1080×1350']]})}
 ${field('year','年度')}${field('bgOpacity','官方背景可见度',{type:'range'})}
 ${sheet?field('heading','标题首行')+field('title','标题次行')+field('credit','制表署名')+field('filler','填表前缀')+field('showCredit','显示底部署名',{type:'checkbox'})+field('showAvatar','显示头像',{type:'checkbox'}):field('subtitle','副标题')+field('watermark','显示底部署名',{type:'checkbox'})}
 </div>${trophyEditor()}<label class="ar-field ar-wide"><span>自定义头像</span><input id="ar-avatar-upload" type="file" accept="image/*"></label><div class="ar-inline">${actionButton('profile-avatar','使用当前档案头像')}${actionButton('clear-avatar','清除自定义头像')}</div>`,
 stats:()=>`<div class="ar-fields">${field('playerName','玩家名称')}${sheet?field('q1','#1 Rating 变化'):field('playerMeta','入坑 / 常驻 / 区服')}${rating}${sheet?field('answer1','Rating 变化感言',{wide:true,textarea:true,rows:2})+'</div>'+[3,4,5,6].map((n,i)=>field('q'+n,'#'+n+' '+['最大成就','最大遗憾','明年目标','Free Talk'][i])+field('answer'+n,'回答',{textarea:true})).join(''):`${field('keyword','年度关键词')}</div><div class="ar-pills" aria-label="关键词预设">${KEYWORDS.map(k=>`<button type="button" data-ar-keyword="${k}">${k}</button>`).join('')}</div>${field('tags','打歌标签（逗号或空格分隔，最多 4 个）',{wide:true})}<h3>四格战绩</h3>${draft.tiles.map((t,i)=>`<fieldset class="ar-edit-card"><legend>战绩 ${i+1}</legend><div class="ar-fields">${field(`tiles.${i}.label`,'标题')}${field(`tiles.${i}.value`,'数值')}${field(`tiles.${i}.caption`,'补充说明',{wide:true})}</div><div class="ar-pills" aria-label="战绩 ${i+1} 预设">${TILE_PRESETS.map((p,n)=>`<button type="button" data-ar-tile="${i}" data-ar-preset="${n}">${p.label}</button>`).join('')}<button type="button" data-ar-annual-tile="${i}">更多年度统计</button></div></fieldset>`).join('')}<h3>年度里程碑</h3>${draft.milestones.map((m,i)=>`<div class="ar-fields ar-milestone">${field(`milestones.${i}.date`,'日期 / 月份')}${field(`milestones.${i}.text`,'里程碑内容',{textarea:true,rows:2})}</div>`).join('')}<h3>年度寄语</h3>${field('summaryText','年度总结 / 致今年的一段话',{textarea:true,rows:6})}${field('nextGoal','明年目标',{textarea:true})}${field('thanks','特别鸣谢（选填）',{textarea:true,rows:2})}${field('footerNote','底部署名')}`}`,
 highlights:()=>sheet?slotEditor():`${draft.songs.map((s,i)=>`<fieldset class="ar-edit-card"><legend>代表曲 ${i+1}</legend>${field(`songs.${i}.role`,'角色标签')}<label class="ar-field"><span>选曲（曲名 / 别名 / 拼音 / ID）</span><input type="search" data-ar-search="${i}" aria-label="代表曲 ${i+1} 搜索" autocomplete="off" placeholder="输入曲名或 ID"></label><div class="ar-song-results" data-ar-results="${i}" role="group" aria-label="代表曲 ${i+1} 搜索结果" hidden></div><div class="ar-fields">${field(`songs.${i}.songId`,'曲目 ID（曲绘）')}${field(`songs.${i}.title`,'曲名')}${field(`songs.${i}.artist`,'曲师')}${field(`songs.${i}.difficulty`,'谱面难度',{choices:DIFFICULTIES})}${field(`songs.${i}.levelConst`,'等级 / 定数')}${field(`songs.${i}.score`,'成绩')}${field(`songs.${i}.lamp`,'达成标记',{choices:[['','无'],'AJC','AJ','FC','SSS+','SSS']})}${field(`songs.${i}.note`,'这一首的回忆',{wide:true})}</div><button type="button" class="btn small" data-ar-clear-song="${i}">清空此曲</button></fieldset>`).join('')}`,
 decor:decorEditor
 };
 dialog.querySelector('.ar-editor-body').innerHTML=fields[activeTab]();
 if(activeTab==='style'&&draft.trophyMode==='owned')bindOwnedTrophies();
 dialog.querySelector('.ar-editor-body').setAttribute('aria-labelledby','ar-tab-'+activeTab);
 dialog.querySelectorAll('[data-ar-tab]').forEach(b=>{const selected=b.dataset.arTab===activeTab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
 historyButtons();
}
function schedule(){
 renderSerial++;canvas.dataset.ready='false';clearTimeout(timer);
 timer=setTimeout(()=>requestAnimationFrame(()=>{pendingRender=renderPoster().catch(e=>status('绘制失败：'+e.message));}),100);
}
function historyButtons(){
 for(const [key,list] of [['undo',undo],['redo',redo]])dialog.querySelector(`[data-ar-action="${key}"]`).disabled=!list.length;
}
function changed(path='',merge=false){
 if(!path||path.startsWith('layers.')||path==='layout'){scene=null;if(!drag)handles();}
 const now=Date.now();
 if(!merge&&(!path||path!==lastField||now-lastEdit>700)){
  undo.push(snapshot);if(undo.length>36)undo.shift();
 }
 lastEdit=now;lastField=path;redo.length=0;snapshot=copyDraft(draft);
 editRevision++;historyButtons();persist();schedule();
}
function restoreHistory(from,to){
 if(!from.length)return;
 to.push(snapshot);snapshot=from.pop();draft=copyDraft(snapshot);selected=-1;lastField='';
 editRevision++;autoSerial++;scene=null;handles();editor();persist();schedule();
}
function setSlot(i,data){
 draft.top10[i]={...slotDefault(i),label:draft.top10[i].label,...data};
}
function songSlot(row){
 const song=chartToSong(row,0);
 return {songId:song.songId,caption:song.title,badge:[song.difficulty,song.score].filter(Boolean).join('  ')};
}
function chooseCharacter(id,slot){
 if(slot!==null){setSlot(slot,{avatarId:id,caption:characterName(id)});changed();editor();}
 else addLayer({kind:'character',value:id});
}
function addLayer(spec){
 const offset=(draft.layers.length%5)*.04;
 draft.layers.push({...layerDefault(),x:.38+offset,y:.4+offset,...spec});
 selected=draft.layers.length-1;changed();editor();revealInspector();
}
function revealInspector(){
 dialog.querySelector('.ar-layer-choice')?.scrollIntoView({block:'nearest'});
}
function layerGeometry(l,layout){
 const [W,H]=SIZES[layout];
 const [w,h]=l.kind==='image'?[256*Math.min(1,l.aspect),256*Math.min(1,1/l.aspect)]:cardLayerSize(l);
 const a=l.angle*Math.PI/180,cos=Math.abs(Math.cos(a)),sin=Math.abs(Math.sin(a));
 const dx=(w*cos+h*sin)/W,dy=(w*sin+h*cos)/H;
 const scale=Math.min(l.scale,1/dx,1/dy),mx=dx*scale/2,my=dy*scale/2;
 return {x:clamp(l.x,mx,1-mx),y:clamp(l.y,my,1-my),w,h,scale,W,H};
}
function validLayer(l){
 return l.kind!=='part'||(Object.hasOwn(PROFILE_CARD_PARTS,l.variant)&&PROFILE_CARD_PARTS[l.variant].values.includes(l.value));
}
function positionHandle(b,l){
 const {x,y,w,h,scale,W,H}=layerGeometry(l,draft.layout);
 Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:w*scale/W*100+'%',height:h*scale/H*100+'%',transform:`translate(-50%,-50%) rotate(${l.angle}deg)`});
}
function handles(){
 const root=dialog.querySelector('.ar-layers');root.replaceChildren();
 if(!artReady()||canvas.dataset.layout!==draft.layout)return;
 for(const depth of ['back','front'])draft.layers.forEach((l,i)=>{
  if(l.depth!==depth||!validLayer(l))return;
  const b=document.createElement('button');b.type='button';b.dataset.arLayer=i;
  b.setAttribute('aria-label','移动 '+layerName(l));b.setAttribute('aria-pressed',i===selected);
  positionHandle(b,l);root.append(b);
 });
}
function selectLayer(index){
 selected=index;
 if(index>=0)activeTab='decor';
 editor();handles();
}
function bindDrag(root){
 root.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  const b=e.target.closest('[data-ar-layer]');
  if(!b){if(selected>=0)selectLayer(-1);return;}
  e.preventDefault();const i=Number(b.dataset.arLayer),l=draft.layers[i],g=layerGeometry(l,draft.layout);
  drag={id:e.pointerId,i,x:e.clientX,y:e.clientY,g,b,l,rect:root.getBoundingClientRect(),moved:false};
  selected=i;root.setPointerCapture(e.pointerId);
  root.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el===b));
 };
 root.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const {g,l,x,y,b,rect}=drag;
  l.x=g.x+(e.clientX-x)/rect.width;l.y=g.y+(e.clientY-y)/rect.height;
  const pos=layerGeometry(l,draft.layout);l.x=pos.x;l.y=pos.y;
  positionHandle(b,l);drag.moved=true;
  if(!drag.frame)drag.frame=requestAnimationFrame(()=>{
   if(!drag)return;drag.frame=0;
   if(l.depth==='front'&&scene&&scene.assets.length===draft.layers.length)drawForeground(canvas,scene,draft);
   else {renderSerial++;pendingRender=renderPoster().catch(err=>status(err.message));}
  });
 };
 root.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  const {i,moved,frame}=drag;drag=null;cancelAnimationFrame(frame);
  if(moved)changed();selectLayer(i);
 };
 root.onclick=e=>{if(e.detail===0&&e.target.dataset.arLayer!==undefined)selectLayer(Number(e.target.dataset.arLayer));};
}
function layerAction(action){
 const l=draft.layers[selected];if(!l)return;
 const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},end=draft.layers.length-1;
 const order={top:end,raise:Math.min(end,selected+1),lower:Math.max(0,selected-1),bottom:0};
 if(Object.hasOwn(dirs,action)){
  const [dx,dy]=dirs[action],g=layerGeometry(l,draft.layout);
  l.x=g.x+dx*5/g.W;l.y=g.y+dy*5/g.H;
  const p=layerGeometry(l,draft.layout);l.x=p.x;l.y=p.y;
 }else if(Object.hasOwn(order,action)){
  draft.layers.splice(selected,1);selected=order[action];draft.layers.splice(selected,0,l);
 }else if(action==='duplicate')return addLayer({...l,x:clamp(l.x+.04,0,1),y:clamp(l.y+.04,0,1)});
 else if(action==='center')l.x=l.y=.5;
 else if(action==='zero')Object.assign(l,transform());
 else if(action==='delete'){draft.layers.splice(selected,1);selected=-1;}
 else return;
 changed();editor();
}
function ratingSummary(){
 const {ratingStart:start,ratingEnd:end,ratingPeak:peak}=draft;
 return [start&&'年初 '+start,end&&'当前 '+end,peak&&'峰值 '+peak].filter(Boolean).join('，');
}
function avatarFromProfile(){try{return typeof avatarHeadURL==='function'?avatarHeadURL(preferences()):'';}catch{return '';}}
function lampFor(row){const fc=String(row?.full_combo||'').toLowerCase();return row?.score===1010000||fc==='alljusticecritical'?'AJC':fc==='alljustice'?'AJ':fc==='fullcombo'?'FC':row?.score>=1009000?'SSS+':row?.score>=1007500?'SSS':'';}
function chartToSong(row,i){return {...songDefault(i),songId:String(row.id??''),title:row.title||row.name||'',artist:row.artist||'',difficulty:DIFFICULTIES[row.level_index??3]||'MAS',level:String(row.level||''),constant:String(row.constant??''),levelConst:[DIFFICULTIES[row.level_index??3]||'MAS',row.constant??row.level??''].join(' '),score:Number.isFinite(row.score)?row.score.toLocaleString('en-US'):'',lamp:lampFor(row)};}
async function autofill(){
 const serial=++autoSerial,year=draft.year,owner=current?.key,user=siteUser?.id;
 const metrics=typeof profileScopedMetrics==='function'?profileScopedMetrics():null;
 const played=(typeof rows!=='undefined'?rows:[]).filter(r=>r.played&&Number.isFinite(r.score));
 const pref=typeof preferences==='function'?preferences():{};
 draft.playerName=typeof profilePlayerName==='function'?profilePlayerName():current?.player?.name||draft.playerName;
 draft.avatarData='';draft.avatarUrl=avatarFromProfile();resetTrophy(draft);
 draft.playerMeta=[current?.meta?.provider,current?.demo?'演示档案 · 非真实年度统计':'当前档案成绩'].filter(Boolean).join(' · ');
 draft.ratingStart='';draft.ratingPeak='';draft.ratingEnd=metrics?.rating?.value!=null?Number(metrics.rating.value).toFixed(2):'';
 draft.tiles=[{label:'玩家 OP',value:metrics?.op?.op!=null?Number(metrics.op.op).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—',caption:metrics?.op?.pct!=null?Number(metrics.op.pct).toFixed(2)+'%':''},{label:'年度活跃',value:'—',caption:'暂无站内年度记录'},{label:'已游玩谱面',value:String(played.length),caption:'当前档案累计 · 非年度 PC'},{label:'高光达成',value:'SSS+ '+played.filter(r=>r.score>=1009000).length,caption:'AJ '+played.filter(r=>['AJ','AJC'].includes(lampFor(r))).length+' · AJC '+played.filter(r=>lampFor(r)==='AJC').length}];
 const best=played.filter(r=>r.level_index!==5).sort((a,b)=>(b.rating||0)-(a.rating||0)||b.score-a.score);
 const unique=best.filter((r,i)=>best.findIndex(s=>s.id===r.id)===i).slice(0,3);
 draft.songs=[0,1,2].map(i=>unique[i]?chartToSong(unique[i],i):songDefault(i));
 if(draft.layout==='sheet'){
  const counts=new Map((current?.scores||[]).map(r=>[r.id+':'+r.level_index,Number(r.play_count??r.playCount)||0]));
  const plays=r=>Number(r.play_count??r.playCount)||counts.get(r.id+':'+r.level_index)||0;
  const top=[...played].sort((a,b)=>plays(b)-plays(a)||b.score-a.score)[0];
  if(top){
   setSlot(0,songSlot(top));
   setSlot(4,{...songSlot(top),badge:plays(top)?'累计 × '+plays(top):'候选 · 次数待填'});
  }
  const id=pref.avatar||'mascot-0';
  setSlot(1,localImage(pref.avatarData)?{imageData:pref.avatarData,caption:'我的头像'}:{avatarId:id,caption:characterName(id)});
  if(best[0])setSlot(3,songSlot(best[0]));
  draft.answer1=ratingSummary();
  if(!draft.answer3.trim()&&best[0])draft.answer3='档案高光 · '+best[0].title+' '+chartToSong(best[0],0).score;
 }
 draft.annualSummary=null;draft.source=current?.demo?'演示档案填充':'当前档案填充';
 changed();editor();const revision=editRevision;status('档案已填充，正在读取站内年度统计…');
 if(!siteUser){status('档案已填充 · 年度出勤与 PC 请自行填写');return;}
 try{
  const data=await api('/api/annual/summary?year='+encodeURIComponent(year));
  if(serial!==autoSerial||draft.year!==year||editRevision!==revision||current?.key!==owner||siteUser?.id!==user)return;
  if(data.year!=null&&Number(data.year)!==Number(year)){status('所选年度不支持自动统计，仍可手动填写与导出');return;}
  if(data.hasData===false){status('档案已填充 · 所选年度暂无站内统计');return;}
  const s=data.summary||{};draft.annualSummary=s;
  if(s.ratingJourney?.start!=null)draft.ratingStart=Number(s.ratingJourney.start).toFixed(2);
  if(s.ratingJourney?.peak!=null)draft.ratingPeak=Number(s.ratingJourney.peak).toFixed(2);
  if(s.ratingJourney?.current!=null)draft.ratingEnd=Number(s.ratingJourney.current).toFixed(2);
  if(draft.layout==='sheet'){
   draft.answer1=ratingSummary();
   const favorite=played.find(r=>Number(r.id)===s.topSongs?.[0]?.songId);
   if(favorite)setSlot(0,songSlot(favorite));
  }
  if(s.activeDays!=null)draft.tiles[1]={label:'站内活跃',value:s.activeDays+' 天',caption:'最长连签 '+(s.longestStreak??'—')+' 天 · 非机厅出勤'};
  draft.source='当前档案与站内年度统计';changed('',true);editor();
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
  b.onclick=()=>{
   if(index==='slot')setSlot(slotIndex,songSlot(r));
   else draft.songs[index]={...chartToSong(r,index),role:draft.songs[index].role};
   changed();editor();
  };result.append(b);
 }
}
function makeDialog(){
 const d=document.createElement('dialog');d.id='annualReportDialog';d.className='ar-dialog';d.setAttribute('aria-labelledby','ar-title');
 d.innerHTML=`<form method="dialog" class="dialoghead"><h2 id="ar-title">个人年度报告工作室</h2><button class="btn small">关闭</button></form>
 <div class="ar-workspace">
  <section class="ar-preview-zone" aria-label="海报实时预览">
   <div class="ar-preview"><div class="ar-stage"><div class="ar-surface"><canvas id="ar-canvas" width="1920" height="1080" role="img" aria-label="个人年度报告海报"></canvas><div class="ar-layers"></div></div></div></div>
   <div class="ar-preview-bar">${actionButton('zoom','放大预览')}${actionButton('undo','↶ 撤销')}${actionButton('redo','↷ 重做')}</div>
  </section>
  <section class="ar-editor">
   <div class="ar-draft-actions">${actionButton('autofill','一键从档案填充')}${actionButton('reset','恢复默认')}${actionButton('example','示例预设')}</div>
   <div class="ar-tabs" role="tablist" aria-label="年报编辑">${[['style','主题版式'],['stats','问答战绩'],['highlights','年度之最'],['decor','小人装饰']].map(([id,label])=>`<button type="button" id="ar-tab-${id}" data-ar-tab="${id}" role="tab" aria-controls="ar-editor-panel">${label}</button>`).join('')}</div><div class="ar-editor-body" id="ar-editor-panel" role="tabpanel"></div>
  </section>
 </div>
 <footer class="ar-actions"><span class="ar-status" role="status" aria-live="polite"></span><div><button type="button" class="btn gold small" data-ar-action="save">保存高清 PNG</button><button type="button" class="btn small" data-ar-action="copy">复制图片</button></div></footer>`;
 document.body.append(d);dialog=d;canvas=d.querySelector('canvas');
 bindDrag(d.querySelector('.ar-layers'));
 d.addEventListener('keydown',e=>{
  const tab=e.target.closest('[data-ar-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const tabs=[...d.querySelectorAll('[data-ar-tab]')];let i=tabs.indexOf(tab);i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].click();tabs[i].focus();
 });
 d.addEventListener('input',e=>{
  const path=e.target.dataset.arField;
  if(path){
   const el=e.target,v=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
   if(path==='year'){
    const previous=sheetTitles(draft.year);
    for(const [k,next] of Object.entries(sheetTitles(v)))if(draft[k]===previous[k]){
     draft[k]=next;
     const input=d.querySelector('#ar-'+k);if(input)input.value=draft[k];
    }
   }
   setAt(path,v);changed(path);
   if(path==='layout'){selected=-1;editor();}
   if(path.startsWith('top10.')){
    const b=d.querySelector('[aria-pressed="true"][data-ar-slot]');b.innerHTML=slotThumb(slotIndex);b.setAttribute('aria-label',(slotIndex+1)+' · '+draft.top10[slotIndex].label);
   }
   if(path.startsWith('layers.')){
    const out=el.closest('label').querySelector('output');if(out)out.value=rangeLabel(path.split('.').pop(),v);
    if(path.endsWith('.value'))d.querySelector('#ar-select-layer').selectedOptions[0].textContent=(selected+1)+' · '+layerName(draft.layers[selected]);
   }
  }
  if(e.target.dataset.arSearch!==undefined)void searchSongs(e.target.dataset.arSearch,e.target.value);
 });
 d.addEventListener('change',async e=>{
  const el=e.target;
  if(el.id==='ar-select-layer'){selectLayer(Number(el.value));return;}
  if(el.id==='ar-category'){category=el.value;editor();return;}
  const file=el.files?.[0];if(!file)return;
  el.value='';
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>20*1024*1024){status('请选择小于 20 MB 的 PNG、WebP 或 JPEG');return;}
  const url=URL.createObjectURL(file),revision=editRevision,index=slotIndex;
  try{
   const img=await loadImage(url);if(!img)throw Error('无法解码图片');if(revision!==editRevision)return;
   const c=document.createElement('canvas'),ctx=c.getContext('2d'),sticker=el.id==='ar-sticker-upload';
   const factor=Math.min(1,512/Math.max(img.width,img.height));
   c.width=sticker?Math.max(1,Math.round(img.width*factor)):400;
   c.height=sticker?Math.max(1,Math.round(img.height*factor)):400;
   ctx.imageSmoothingQuality='high';
   if(sticker)ctx.drawImage(img,0,0,c.width,c.height);else cover(ctx,img,0,0,400,400);
   if(el.id==='ar-avatar-upload'){draft.avatarData=c.toDataURL('image/png');draft.showAvatar=true;editor();}
   else if(sticker){addLayer({kind:'image',imageData:c.toDataURL('image/webp',.95),aspect:c.width/c.height});return;}
   else {setSlot(index,{imageData:c.toDataURL('image/webp',.93)});editor();}
   changed();
  }catch{status('图片读取失败，请尝试 PNG 或 JPEG 图片');}finally{URL.revokeObjectURL(url);images.delete(url);}
 });
 d.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.arTab){activeTab=b.dataset.arTab;if(activeTab!=='decor')selected=-1;editor();handles();return;}
  if(b.dataset.arTrophyMode){
   if(draft.trophyMode!==b.dataset.arTrophyMode){
    draft.trophyMode=b.dataset.arTrophyMode;
    if(draft.trophyMode==='custom')draft.trophyArt='';
    else if(!draft.trophyArt&&draft.trophyText)draft.trophyArt=resolveAnnualTrophyArt({name:draft.trophyText});
    changed();editor();
   }
   return;
  }
  if(b.dataset.arSlot!==undefined){slotIndex=Number(b.dataset.arSlot);editor();return;}
  const slot=activeTab==='highlights'?slotIndex:null;
  if(b.dataset.arCharacter){chooseCharacter(b.dataset.arCharacter,slot);return;}
  if(b.dataset.arPart){addLayer({kind:'part',variant:category,value:b.dataset.arPart});return;}
  if(b.dataset.arColor!==undefined){draft.layers[selected].color=b.dataset.arColor;changed();editor();return;}
  if(b.dataset.arTheme){draft.theme=b.dataset.arTheme;changed();editor();return;}
  if(b.dataset.arKeyword){draft.keyword=b.dataset.arKeyword;changed();editor();return;}
  if(b.dataset.arTile!==undefined){draft.tiles[Number(b.dataset.arTile)]={...TILE_PRESETS[Number(b.dataset.arPreset)]};changed();editor();return;}
  if(b.dataset.arAnnualTile!==undefined){annualTilePicker(Number(b.dataset.arAnnualTile));return;}
  if(b.dataset.arClearSong!==undefined){draft.songs[Number(b.dataset.arClearSong)]=songDefault(Number(b.dataset.arClearSong));changed();editor();return;}
  const action=b.dataset.arAction;if(!action)return;
  if(action==='undo')return restoreHistory(undo,redo);
  if(action==='redo')return restoreHistory(redo,undo);
  if(action==='zoom')return zoom();
  if(action==='reset-trophy'){resetTrophy(draft);changed();editor();return;}
  if(action==='done')return selectLayer(-1);
  if(action==='add-text')return addLayer({kind:'text',value:'明年也一起打歌！'});
  if(action==='clear-slot'){draft.top10[slotIndex]=slotDefault(slotIndex);changed();editor();return;}
  if(action==='library'){
   try{await openAvatarLibrary('mychara',{selected:slot!==null?draft.top10[slot].avatarId:'',onChoose:id=>chooseCharacter(id,slot)});}
   catch(err){status(err.message);}return;
  }
  if(action==='autofill'){b.disabled=true;try{await autofill();}catch(e){status('档案读取失败：'+e.message);}finally{b.disabled=false;}return;}
  if(action==='reset'||action==='example'){autoSerial++;selected=-1;slotIndex=0;draft=defaults(action==='example');draft.avatarUrl=action==='example'?themeURL('mascot-0'):avatarFromProfile();changed();editor();return;}
  if(action==='clear-avatar'||action==='profile-avatar'){draft.avatarData='';if(action==='profile-avatar'){draft.avatarUrl=avatarFromProfile();draft.showAvatar=true;editor();}changed();return;}
  if(action==='save'||action==='copy'){
   b.disabled=true;
   try{
    // Clipboard promise is created in the click activation, before asynchronous drawing completes.
    const blobPromise=exportBlob();
    if(action==='copy'&&navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
     try{await navigator.clipboard.write([new ClipboardItem({'image/png':blobPromise})]);status('图片已复制');}catch{await saveBlob(await blobPromise);status('复制不可用，已改为保存 PNG');}
    }else{await saveBlob(await blobPromise);if(action==='copy')status('当前浏览器不支持复制，已改为保存 PNG');}
   }catch(e){status('导出失败：'+e.message);}finally{b.disabled=false;}
  }else layerAction(action);
 });
 DialogStack.registerLayer(d,()=>{const results=[...d.querySelectorAll('.ar-song-results')].filter(r=>!r.hidden);if(!results.length){if(selected<0)return false;selectLayer(-1);return true;}results.forEach(r=>r.hidden=true);searchGeneration++;return true;});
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
 const copy=copyDraft(draft);await pendingRender;
 // Export a private snapshot, so edits made while assets load cannot produce a mismatched image.
 const out=document.createElement('canvas');await paint(out,copy);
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
  let d=document.getElementById('ar-lightbox');
  if(!d){
   d=document.createElement('dialog');d.id='ar-lightbox';d.className='ar-lightbox';d.setAttribute('aria-label','年度报告大图');
   d.innerHTML='<div class="ar-lb-shell"><div class="ar-lb-bar"><span class="ar-lb-title">高清预览</span><div class="ar-lb-controls"><button type="button" class="ar-lb-btn" data-ar-lb="zoom">放大 2×</button><button type="button" class="ar-lb-btn" data-ar-lb="rotate">横屏看</button><button type="button" class="ar-lb-btn is-close" data-ar-lb="close">关闭</button></div></div><div class="ar-zoom-stage" data-zoom="fit"><img alt="年度报告高清预览" draggable="false"></div></div>';
   document.body.append(d);
   const stage=d.querySelector('.ar-zoom-stage'),img=stage.querySelector('img'),zoomBtn=d.querySelector('[data-ar-lb="zoom"]'),rotBtn=d.querySelector('[data-ar-lb="rotate"]');
   const vp={mode:'fit',scale:1,minScale:.1,maxScale:4,tx:0,ty:0,rot:0,natW:1920,natH:1080,pointers:new Map(),startX:0,startY:0,startTx:0,startTy:0,pinchDist:0,pinchScale:1,pinchX:0,pinchY:0,moved:false,pinched:false,raf:0};
   const paintTransform=()=>{
    vp.raf=0;
    const x=Math.round(vp.tx*2)/2,y=Math.round(vp.ty*2)/2;
    img.style.transform=vp.rot
     ?`translate3d(${x}px,${y}px,0) rotate(90deg) scale(${vp.scale})`
     :`translate3d(${x}px,${y}px,0) scale(${vp.scale})`;
   };
   const scheduleTransform=(immediate=false)=>{
    if(immediate){if(vp.raf){cancelAnimationFrame(vp.raf);vp.raf=0;}paintTransform();return;}
    if(!vp.raf)vp.raf=requestAnimationFrame(paintTransform);
   };
   const clampPan=()=>{
    const sw=stage.clientWidth||window.innerWidth,sh=stage.clientHeight||window.innerHeight;
    if(vp.rot){
     const rw=vp.natH*vp.scale,rh=vp.natW*vp.scale;
     vp.tx=rw<=sw?(sw+rw)/2:clamp(vp.tx,sw+8,rw-8);
     vp.ty=rh<=sh?(sh-rh)/2:clamp(vp.ty,sh-rh-8,8);
    }else{
     const dw=vp.natW*vp.scale,dh=vp.natH*vp.scale;
     vp.tx=dw<=sw?(sw-dw)/2:clamp(vp.tx,sw-dw-8,8);
     vp.ty=dh<=sh?(sh-dh)/2:clamp(vp.ty,sh-dh-8,8);
    }
   };
   const computeMode=next=>{
    const sw=stage.clientWidth||window.innerWidth,sh=stage.clientHeight||Math.max(200,window.innerHeight-48);
    const nw=vp.natW=img.naturalWidth||1920,nh=vp.natH=img.naturalHeight||1080;
    img.style.width=nw+'px';img.style.height=nh+'px';
    vp.mode=next;vp.rot=next==='rotate'?90:0;
    const fitScale=Math.min((sw-12)/nw,(sh-12)/nh);
    vp.minScale=Math.max(.05,fitScale*.85);
    vp.maxScale=Math.max(4,Math.max(sw*4,2400)/nw);
    if(next==='fit'){
     vp.scale=fitScale;
     vp.tx=(sw-nw*vp.scale)/2;vp.ty=(sh-nh*vp.scale)/2;
    }else if(next==='2x'){
     vp.scale=Math.max(sw*2,1080)/nw;
     vp.tx=sw>=nw*vp.scale?(sw-nw*vp.scale)/2:0;
     vp.ty=sh>=nh*vp.scale?(sh-nh*vp.scale)/2:0;
    }else{
     vp.scale=Math.min((sw-12)/nh,(sh-12)/nw);
     vp.tx=(sw+nh*vp.scale)/2;vp.ty=(sh-nw*vp.scale)/2;
    }
    stage.dataset.zoom=next;
    zoomBtn.textContent=next==='2x'?'适应屏幕':'放大 2×';
    zoomBtn.setAttribute('aria-pressed',String(next==='2x'));
    rotBtn.textContent=next==='rotate'?'竖屏看':'横屏看';
    rotBtn.setAttribute('aria-pressed',String(next==='rotate'));
    scheduleTransform(true);
   };
   const isPointInImage=(clientX,clientY)=>{
    const r=img.getBoundingClientRect();
    return clientX>=r.left&&clientX<=r.right&&clientY>=r.top&&clientY<=r.bottom;
   };
   const syncPinch=()=>{
    const pts=[...vp.pointers.values()];if(pts.length<2)return;
    const [a,b]=pts;
    vp.pinchDist=Math.hypot(b.x-a.x,b.y-a.y)||1;
    vp.pinchScale=vp.scale;
    const rect=stage.getBoundingClientRect();
    vp.pinchX=(a.x+b.x)/2-rect.left;vp.pinchY=(a.y+b.y)/2-rect.top;
    vp.startTx=vp.tx;vp.startTy=vp.ty;vp.pinched=true;vp.moved=true;
   };
   stage.addEventListener('pointerdown',e=>{
    if(e.button!==undefined&&e.button!==0&&e.pointerType==='mouse')return;
    stage.setPointerCapture?.(e.pointerId);
    vp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(vp.pointers.size===1){
     vp.startX=e.clientX;vp.startY=e.clientY;vp.startTx=vp.tx;vp.startTy=vp.ty;vp.moved=false;vp.pinched=false;
     stage.classList.add('is-dragging');
    }else if(vp.pointers.size===2){
     syncPinch();
    }
   });
   stage.addEventListener('pointermove',e=>{
    if(!vp.pointers.has(e.pointerId))return;
    vp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(vp.pointers.size>=2){
     const pts=[...vp.pointers.values()];const [a,b]=pts;
     const dist=Math.hypot(b.x-a.x,b.y-a.y)||1;
     const rect=stage.getBoundingClientRect();
     const mx=(a.x+b.x)/2-rect.left,my=(a.y+b.y)/2-rect.top;
     const nextScale=clamp(vp.pinchScale*(dist/vp.pinchDist),vp.minScale,vp.maxScale);
     const ratio=nextScale/vp.pinchScale;
     vp.scale=nextScale;
     vp.tx=mx-(vp.pinchX-vp.startTx)*ratio;
     vp.ty=my-(vp.pinchY-vp.startTy)*ratio;
     clampPan();
     if(vp.mode==='fit'&&vp.scale>vp.minScale*1.25){
      vp.mode='2x';stage.dataset.zoom='2x';zoomBtn.textContent='适应屏幕';zoomBtn.setAttribute('aria-pressed','true');
     }
     scheduleTransform();
     return;
    }
    const dx=e.clientX-vp.startX,dy=e.clientY-vp.startY;
    if(!vp.moved&&Math.hypot(dx,dy)>5)vp.moved=true;
    if(!vp.moved)return;
    const sw=stage.clientWidth||window.innerWidth,sh=stage.clientHeight||window.innerHeight;
    const dw=vp.rot?vp.natH*vp.scale:vp.natW*vp.scale,dh=vp.rot?vp.natW*vp.scale:vp.natH*vp.scale;
    if(dw<=sw+1&&dh<=sh+1)return;
    vp.tx=vp.startTx+dx;vp.ty=vp.startTy+dy;
    clampPan();
    scheduleTransform();
   });
   const endPointer=(e,isCancel)=>{
    if(!vp.pointers.has(e.pointerId))return;
    vp.pointers.delete(e.pointerId);
    if(vp.pointers.size===1){
     const [rem]=vp.pointers.values();
     vp.startX=rem.x;vp.startY=rem.y;vp.startTx=vp.tx;vp.startTy=vp.ty;
    }else if(vp.pointers.size===0){
     stage.classList.remove('is-dragging');
     if(!isCancel&&!vp.moved&&!vp.pinched){
      if(isPointInImage(e.clientX,e.clientY))computeMode(vp.mode==='fit'?'2x':'fit');
      else DialogStack.close(d);
     }
    }
   };
   stage.addEventListener('pointerup',e=>endPointer(e,false));
   stage.addEventListener('pointercancel',e=>endPointer(e,true));
   stage.addEventListener('wheel',e=>{
    if(!d.open)return;
    e.preventDefault();
    const rect=stage.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
    const factor=e.deltaY<0?1.18:1/1.18;
    const nextScale=clamp(vp.scale*factor,vp.minScale,vp.maxScale);
    const ratio=nextScale/vp.scale;
    vp.scale=nextScale;
    vp.tx=mx-(mx-vp.tx)*ratio;vp.ty=my-(my-vp.ty)*ratio;
    clampPan();
    if(vp.mode==='fit'&&vp.scale>vp.minScale*1.25){
     vp.mode='2x';stage.dataset.zoom='2x';zoomBtn.textContent='适应屏幕';zoomBtn.setAttribute('aria-pressed','true');
    }
    scheduleTransform();
   },{passive:false});
   d._syncLightboxMode=()=>{
    const isLandscapeSheet=draft.layout==='sheet';
    const isPortraitPhone=window.innerWidth<window.innerHeight&&window.innerWidth<=959;
    rotBtn.hidden=!(isLandscapeSheet&&isPortraitPhone);
    computeMode('fit');
   };
   d._onResize=()=>{if(d.open)computeMode(vp.mode);};
   window.addEventListener('resize',d._onResize);
   d.addEventListener('click',e=>{
    const btn=e.target.closest('[data-ar-lb]');
    if(!btn)return;
    const act=btn.dataset.arLb;
    if(act==='close'){DialogStack.close(d);return;}
    if(act==='zoom'){computeMode(vp.mode==='2x'?'fit':'2x');return;}
    if(act==='rotate'){computeMode(vp.mode==='rotate'?'fit':'rotate');return;}
   });
  }
  const blob=await exportBlob();if(!dialog.open)return;const url=URL.createObjectURL(blob);const img=d.querySelector('img');if(img.dataset.objectUrl)URL.revokeObjectURL(img.dataset.objectUrl);img.src=url;img.dataset.objectUrl=url;
  try{if(typeof img.decode==='function')await img.decode();}catch{}
  d.onclose=()=>{if(!d.open&&!DialogStack.isPromoting(d)){URL.revokeObjectURL(url);img.removeAttribute('src');delete img.dataset.objectUrl;}};
  DialogStack.open(d);
  d._syncLightboxMode();
 }catch(e){status('预览失败：'+e.message);}
}
window.openAnnualReportDialog=function(){
 if(!isAnnualReportVisible())return;
 if(!dialog)makeDialog();
 if(!editRevision){
  try{draft=normalize(JSON.parse(localStorage.getItem(DRAFT_KEY)||'null'));}catch{draft=defaults();}
 }
 if(!draft.avatarUrl)draft.avatarUrl=avatarFromProfile();
 snapshot=copyDraft(draft);editor();DialogStack.open(dialog);schedule();
};

// Canvas primitives. Text is measured at its final font, including Chinese and Japanese glyphs.
function font(ctx,size,weight=500){ctx.font=`${weight} ${size}px ${FONT}`;}
function fitFontSize(ctx,text,width,max,min=12,weight=500){let size=max;font(ctx,size,weight);while(size>min&&ctx.measureText(String(text)).width>width){size--;font(ctx,size,weight);}return size;}
function truncateText(ctx,text,width){
 const s=String(text??'');if(ctx.measureText(s).width<=width)return s;
 const chars=Array.from(s);let lo=0,hi=chars.length;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(ctx.measureText(chars.slice(0,mid).join('')+'…').width<=width)lo=mid;else hi=mid-1;}
 return lo?chars.slice(0,lo).join('')+'…':'';
}
function text(ctx,value,x,y,width,size=24,color='#f5f7ff',weight=500,min=12,align='left'){
 ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign=align;
 const str=String(value??'').replace(/[\r\n]+/g,' ');
 fitFontSize(ctx,str,width,size,min,weight);ctx.fillStyle=color;
 ctx.fillText(truncateText(ctx,str,width),x+(align==='center'?width/2:align==='right'?width:0),y);ctx.restore();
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
function line(c,x,y,u,v,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function diamond(c,x,y,r,fill,stroke){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);const a=r/Math.SQRT2;
 round(c,-a,-a,2*a,2*a,0,fill,stroke);c.restore();
}
function circle(c,x,y,r,fill,stroke,width=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function glass(c,x,y,w,h,t){
 const light=t.mode==='light',r=18;
 c.save();c.shadowColor=light?t.foil+'25':'#0009';c.shadowBlur=17;c.shadowOffsetY=6;
 round(c,x,y,w,h,r,t.card);c.restore();
 const rim=gradient(c,x,y,w,h,[t.accent+'94','#ffffffcf',t.foil+'70',t.third+'88']);
 round(c,x+.5,y+.5,w-1,h-1,r,null,rim);
 c.save();round(c,x+1,y+1,w-2,h-2,r-1);c.clip();
 c.fillStyle=gradient(c,x,y,w*.58,h,[light?'#ffffff91':'#ffffff0d','#ffffff00',t.foil+'06','#ffffff00']);
 c.fillRect(x,y,w,h);
 c.fillStyle=gradient(c,x,y,w,0,[t.accent+'33','#ffffff',t.third+'44','#ffffff']);c.fillRect(x,y+1,w,1);
 c.restore();
}
function plate(c,s,x,y,w,h,trophyImg){
 if(trophyImg&&trophyImg.naturalWidth&&trophyImg.naturalHeight){
  c.save();c.shadowColor='rgba(20,14,38,0.22)';c.shadowBlur=8;c.shadowOffsetY=2;
  contain(c,trophyImg,x,y,w,h);
  c.restore();
  return;
 }
 const style=plateStyle(s.trophyStyle),[,edge,...colors]=PLATES[style];
 const isUlt=style==='ultima',isNorm=style==='normal';
 const ink={rainbow:'#1b0b3a',platina:'#2c2108',gold:'#2b1200',silver:'#0c2640',copper:'#240e06',normal:'#18181b',ultima:'#111116'}[style]||'#18181b';
 const glowCol={rainbow:'rgba(168,85,247,0.34)',platina:'rgba(196,166,92,0.28)',gold:'rgba(186,106,0,0.34)',silver:'rgba(14,165,233,0.28)',copper:'rgba(194,65,12,0.28)',normal:'rgba(15,23,42,0.10)',ultima:'rgba(24,18,28,0.24)'}[style];
 const r=Math.min(10,Math.round(h*.26));
 c.save();
 c.shadowColor=glowCol;c.shadowBlur=isNorm?6:10;c.shadowOffsetY=2;
 const bg=isUlt?gradient(c,x,y,0,h,colors):isNorm?'#ffffff':gradient(c,x,y,w,h,colors);
 round(c,x,y,w,h,r,bg);
 c.restore();
 c.save();round(c,x,y,w,h,r);c.clip();
 if(isUlt){
  const slant=h*.62,wingTop=Math.round(h*1.04),blackTop=Math.round(h*.34),blackSide=Math.round(h*.52);
  const wing=(x0,y0,x1,y1)=>{const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#b61646');g.addColorStop(.28,'#ea2b62');g.addColorStop(.54,'#ff7aa2');g.addColorStop(.78,'#cd1a4f');g.addColorStop(1,'#f2386c');return g;};
  c.fillStyle=wing(x,y,x+wingTop,y+h*.6);
  c.beginPath();c.moveTo(x,y);c.lineTo(x+wingTop,y);c.lineTo(x+wingTop-slant,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
  c.fillStyle='#1d1724';
  c.beginPath();c.moveTo(x,y);c.lineTo(x+blackTop,y);c.lineTo(x,y+blackSide);c.closePath();c.fill();
  c.fillStyle=wing(x+w,y+h,x+w-wingTop,y+h*.4);
  c.beginPath();c.moveTo(x+w-wingTop+slant,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w-wingTop,y+h);c.closePath();c.fill();
  c.fillStyle='#1d1724';
  c.beginPath();c.moveTo(x+w,y+h);c.lineTo(x+w-blackTop,y+h);c.lineTo(x+w,y+h-blackSide);c.closePath();c.fill();
  c.fillStyle=gradient(c,x,y,0,h*.48,['rgba(255,255,255,0.26)','rgba(255,255,255,0)']);
  c.fillRect(x,y,w,h*.48);
 }else if(!isNorm){
  c.fillStyle=gradient(c,x,y,0,h*.52,['rgba(255,255,255,0.52)','rgba(255,255,255,0.05)']);
  c.fillRect(x,y,w,h*.52);
  c.fillStyle='rgba(255,255,255,0.26)';
  c.beginPath();c.moveTo(x+w*.18,y);c.lineTo(x+w*.27,y);c.lineTo(x+w*.20,y+h);c.lineTo(x+w*.11,y+h);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.20)';
  c.beginPath();c.moveTo(x+w*.76,y);c.lineTo(x+w*.82,y);c.lineTo(x+w*.75,y+h);c.lineTo(x+w*.69,y+h);c.closePath();c.fill();
 }
 c.restore();
 c.save();
 c.strokeStyle=edge;c.lineWidth=isUlt?2.2:(isNorm?1.6:2);
 round(c,x+.5,y+.5,w-1,h-1,r,null,edge);
 c.strokeStyle=isUlt?'rgba(255,255,255,0.72)':'rgba(255,255,255,0.92)';c.lineWidth=1;
 round(c,x+2,y+2,w-4,h-4,Math.max(2,r-2),null,c.strokeStyle);
 c.restore();
 const padX=isUlt?Math.round(h*1.12):18;
 const fs=Math.round(h*.50);
 text(c,s.trophyText,x+padX,y+h/2+Math.round(fs*.36),Math.max(40,w-padX*2),fs,ink,800,13,'center');
}
function lampBadge(c,value,x,y,w,h){
 const faces={AJC:['#ffc36b','#fff5a7','#a7ffdd','#b2eaff','#f6c1ff'],AJ:['#ffb932','#fff283','#ffc851'],FC:['#084879','#106795','#083b73'],'SSS+':['#770d4a','#aa2250','#730a3b'],SSS:['#511990','#823589','#4d217b']};
 if(!Object.hasOwn(faces,value))return;
 const gold=value==='AJ'||value==='AJC',edge=gold?'#9e5e13':'#393366';
 round(c,x,y,w,h,7,gradient(c,x,y,0,h,['#fff3b2',edge,'#ffdfa3','#fff']),edge);
 round(c,x+2,y+2,w-4,h-4,5,gradient(c,x,y,w,h,faces[value]));
 line(c,x+6,y+3.5,x+w-6,y+3.5,'#ffffffad');
 text(c,value,x+4,y+h/2+6,w-8,18,gold?'#311704':'#ffffff',700,14,'center');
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
function collectorFrame(c,H,t,W=1080){
 const light=t.mode==='light',gleam=light?'#ffffff':t.accent;
 const metal=gradient(c,0,0,W,H,[t.accent,t.foil,gleam,t.third,t.accent]);
 round(c,18.5,18.5,W-37,H-37,0,null,metal);
 round(c,26.5,26.5,W-53,H-53,0,null,t.label+'66');
 for(const [x,y,sx,sy] of [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]]){
  c.save();c.translate(x,y);c.scale(sx,sy);
  for(const vert of [false,true]){
   c.save();if(vert)c.transform(0,1,1,0,0,0);
   line(c,32,36.5,79,36.5,t.accent);line(c,79,36.5,89,26.5,t.accent);
   line(c,93,22,144,22,t.foil,2);diamond(c,85,36,3,t.third);c.restore();
  }
  diamond(c,26,26,17,t.base[0],t.accent);diamond(c,26,26,11,metal,gleam);
  sparkle(c,26,26,8,'#ffffff');c.restore();
 }
 for(const x of [22,W-22]){
  for(let y=168;y<H-160;y+=24)line(c,x-2,y+.5,x+2,y+.5,t.accent+'80');
  for(let i=-1;i<=1;i++)diamond(c,x,H/2+i*20,i?4:8,i?t.foil:t.accent,gleam);
 }
}
function masthead(c,s,t,logo,h,compact){
 const light=t.mode==='light',y=h-(compact?23:34),version=t.name.split(' · ')[0];
 c.fillStyle=gradient(c,0,0,1030,0,light?['#fffffffa','#ffffffed','#ffffff22']:['#080d18fc','#080d18ed','#080d1822']);
 c.fillRect(42,39,996,h-39);
 const issueY=compact?68:87;
 text(c,'DEEPCHUNI ARCHIVE  ·  ISSUE '+s.year,68,issueY,367,19,t.label,700,14);
 line(c,450,issueY-6,540,issueY-6,t.accent+'99');diamond(c,541,issueY-6,4,t.accent);
 round(c,557,issueY-23,185,28,5,t.card,t.accent+'80');
 text(c,version,565,issueY-3,169,16,t.label,700,12,'center');
 const year=s.year||'—',size=compact?112:148;
 fitFontSize(c,year,318,size,44,700);
 const width=Math.min(318,c.measureText(year).width),x=68+width+41;
 text(c,year,64,y,318,size,gradient(c,64,y-size,width,size,light?[t.ink,t.label,t.ink]:[t.accent,'#fff',t.third]),700,44);
 const hh=compact?74:94;
 line(c,x-22,y-hh,x-22,y-3,gradient(c,0,y-hh,0,hh,[t.accent,t.foil,t.third]),3);
 text(c,'个人年度报告',x,y-(compact?32:40),750-x,compact?45:54,t.ink,700);
 text(c,s.subtitle,x+2,y-2,748-x,compact?19:21,t.muted,600);
 if(logo){
  c.save();c.shadowBlur=12;c.shadowColor=light?'#ffffff':'#000c';
  contain(c,logo,765,51,252,h-71);c.restore();
 }else text(c,'CHUNITHM',767,h*.62,238,38,t.ink,700,22,'center');
}
function discJacket(c,x,y,size,t){
 const cx=x+size/2,cy=y+size/2,r=size*.44;
 c.fillStyle=gradient(c,x,y,size,size,t.base);c.fillRect(x,y,size,size);
 const vinyl=c.createConicGradient(-.4,cx,cy);
 ['#10162b',t.foil,'#19233c','#080e20',t.accent,'#0f1630','#10162b'].forEach((v,i)=>vinyl.addColorStop(i/6,v));
 circle(c,cx,cy,r,vinyl,t.accent);
 for(let k=.55;k<1;k+=.09)circle(c,cx,cy,r*k,null,'#ffffff48',.75);
 circle(c,cx,cy,r*.48,t.base[0],t.third,2);
 c.save();c.translate(cx,cy);c.scale(r/40,r/40);c.fillStyle=t.label;
 c.beginPath();c.ellipse(-5,6,6,4.5,-.4,0,2*Math.PI);c.fill();
 c.beginPath();c.moveTo(-2,6);c.lineTo(-2,-12);c.lineTo(10,-8);c.lineTo(10,-2);c.lineTo(1,-6);c.lineTo(1,6);c.fill();c.restore();
 sparkle(c,x+size*.83,y+size*.18,size*.09,'#fff');
}
function ratingJourney(c,s,y,h,t){
 const light=t.mode==='light';
 const entries=[['年初',s.ratingStart,t.accent],['峰值',s.ratingPeak,t.foil],['年末',s.ratingEnd,t.third]];
 const points=entries.filter(([,v])=>v.trim()&&Number.isFinite(Number(v)));
 const end=s.ratingEnd.trim(),start=s.ratingStart.trim(),delta=Number(end)-Number(start);
 const hasDelta=start&&end&&Number.isFinite(delta);
 const baseline=y+h-8;
 text(c,'RATING  /  年末',92,y+19,210,18,t.label,700);
 const value=end||'—',size=h>120?92:78;
 fitFontSize(c,value,241,size,28,700);
 const w=Math.min(241,c.measureText(value).width);
 const colors=ratingColors(end,!light);
 const foil=gradient(c,90,baseline-size,w,size*.32,colors);
 c.save();c.shadowColor=light?'#39275833':'#000a';c.shadowOffsetY=3;c.shadowBlur=2;
 text(c,value,89,baseline,241,size,foil,700,28);c.restore();
 if(hasDelta){
  round(c,341,baseline-46,125,40,10,t.label);
  text(c,(delta>=0?'+':'')+delta.toFixed(2),347,baseline-17,113,27,light?'#ffffff':'#101427',700,15,'center');
 }
 line(c,486.5,y+6,486.5,y+h-4,t.accent+'55');
 if(points.length<2){
  const [label,rating]=points[0]||[];
  text(c,label&&label!=='年末'?label+' Rating  ·  '+rating:'RATING JOURNEY',519,y+h/2-4,455,22,t.label,700);
  text(c,s.year+'  /  '+(end?'年末记录':'年度记录'),519,y+h/2+26,455,18,t.muted);
  return;
 }
 const values=points.map(([,v])=>Number(v)),max=Math.max(...values),min=Math.min(...values);
 const top=y+14,bottom=y+h-42;
 const pins=points.map(([label,v,color],i)=>({
  x:576+i*352/(points.length-1),y:top+(bottom-top)*(max===min?.5:(max-Number(v))/(max-min)),label,v,color
 }));
 for(let i=0;i<=2;i++){
  const yy=top+i*(bottom-top)/2;line(c,517,yy,986,yy,t.muted+'34');
 }
 for(const p of pins)line(c,p.x,top,p.x,bottom+7,t.accent+'36');
 const curve=new Path2D();curve.moveTo(pins[0].x,pins[0].y);
 for(let i=1;i<pins.length;i++){
  const a=pins[i-1],b=pins[i],mid=(a.x+b.x)/2;
  curve.bezierCurveTo(mid,a.y,mid,b.y,b.x,b.y);
 }
 const area=new Path2D(curve);area.lineTo(928,bottom+9);area.lineTo(576,bottom+9);area.closePath();
 c.fillStyle=gradient(c,0,top,0,bottom-top+10,[t.foil+'55',t.accent+'05']);c.fill(area);
 c.save();c.strokeStyle=gradient(c,576,0,352,0,[t.accent,t.foil,t.third]);c.lineWidth=4;c.shadowBlur=10;c.shadowColor=t.foil+'99';c.stroke(curve);c.restore();
 for(const p of pins){
  glow(c,p.x,p.y,16,p.color+'88');circle(c,p.x,p.y,7,p.color,light?'#fff':'#10182e',2);circle(c,p.x,p.y,2.5,'#fff');
  text(c,p.label+'  '+p.v,p.x-65,baseline,130,19,t.ink,700,14,'center');
 }
}
function hero(c,s,t,avatar,y,h,compact,trophyImg){
 glass(c,64,y,952,h,t);
 const r=compact?57:76,cx=compact?159:182,cy=y+r+(compact?24:33);
 const rim=gradient(c,cx-r,cy-r,2*r,2*r,[t.accent,'#fff',t.foil,t.third,t.accent]);
 glow(c,cx,cy,r+26,t.foil+'70');circle(c,cx,cy,r+9,null,rim,3);circle(c,cx,cy,r+3,t.base[0],rim,4);
 c.save();circle(c,cx,cy,r);c.clip();
 if(avatar)cover(c,avatar,cx-r,cy-r,2*r,2*r);else discJacket(c,cx-r,cy-r,2*r,t);
 glow(c,cx-r*.5,cy-r*.8,r,'#ffffff70');c.restore();
 sparkle(c,cx+r*.68,cy-r*.8,10,'#fff');
 const x=cx+r+34,w=988-x;
 const hasTrophy=Boolean(s.trophyText.trim()||(s.trophyMode!=='custom'&&trophyImg));
 if(hasTrophy)plate(c,s,x,y+(compact?19:29),w,compact?34:40,trophyImg);
 const nameY=y+(compact?104:135)-(hasTrophy?0:24);
 text(c,s.playerName,x,nameY,w,compact?43:55,t.ink,700,22);
 text(c,s.playerMeta,x+2,nameY+(compact?32:39),w,compact?20:23,t.muted);
 const top=y+(compact?154:207),tagY=y+h-(compact?48:58);
 line(c,92,top-5,988,top-5,t.accent+'40');
 ratingJourney(c,s,top+5,tagY-top-13,t);
 const tags=s.tags.split(/[,，\s]+/).filter(Boolean).slice(0,4);
 const keyW=tags.length?408:896;
 if(s.keyword){
  diamond(c,102,tagY+15,9,t.accent);diamond(c,102,tagY+15,4,'#fff');
  text(c,'年度关键词  /  '+s.keyword,124,tagY+23,keyW-36,21,t.label,700,15);
 }
 const tagX=s.keyword?510:90,tagW=(996-tagX)/Math.max(tags.length,1);
 tags.forEach((tag,i)=>{
  const tx=tagX+i*tagW;round(c,tx,tagY,tagW-8,31,9,t.card,t.accent+'44');
  text(c,tag.startsWith('#')?tag:'#'+tag,tx+6,tagY+22,tagW-20,17,t.muted,600,12,'center');
 });
}
function stats(c,s,t,compact){
 const w=compact?226:468,h=112;
 s.tiles.forEach((tile,i)=>{
  const x=64+(compact?i:i%2)*(w+16),y=compact?518:696+Math.floor(i/2)*128;
  glass(c,x,y,w,h,t);
  const color=[t.accent,t.foil,t.third,t.accent][i];
  for(let k=0;k<3;k++)line(c,x+w-42+k*8,y+24,x+w-34+k*8,y+13,color+(k?'bb':'66'),3);
  text(c,tile.label,x+20,y+29,w-72,compact?18:20,t.label,700,14);
  text(c,tile.value,x+19,y+70,w-38,compact?34:40,t.ink,700,18);
  text(c,tile.caption,x+20,y+97,w-40,compact?16:18,t.muted);
 });
}
function soundtrack(c,s,t,jackets,compact){
 const header=compact?644:956,y0=compact?696:1010,h=compact?105:126,gap=compact?10:12;
 round(c,64,header,952,40,8,t.card);
 text(c,'01   /   年度代表曲目',84,header+28,298,23,t.ink,700);
 line(c,331,header+20,710,header+20,t.accent+'70');diamond(c,710,header+20,5,t.accent);
 text(c,'SOUNDTRACK OF THE YEAR',738,header+27,257,18,t.label,700,14,'right');
 s.songs.forEach((song,i)=>{
  const y=y0+i*(h+gap),j=compact?81:98,jx=89,jy=y+(h-j)/2;
  const colors=DIFFICULTIES.includes(song.difficulty)?DIFF_COLORS[song.difficulty]:DIFF_COLORS.MAS;
  glass(c,64,y,952,h,t);
  round(c,69,y+12,7,h-24,4,gradient(c,0,y+12,0,h-24,colors));
  c.save();c.shadowBlur=9;c.shadowOffsetY=3;c.shadowColor='#0b133d60';
  round(c,jx-2,jy-2,j+4,j+4,10,gradient(c,jx,jy,j,j,['#fff',t.accent,t.foil,'#fff']));c.restore();
  c.save();round(c,jx,jy,j,j,8);c.clip();
  if(jackets[i])cover(c,jackets[i],jx,jy,j,j);else discJacket(c,jx,jy,j,t);
  c.fillStyle=gradient(c,0,jy,0,j*.45,['#ffffff52','#ffffff00']);c.fillRect(jx,jy,j,j*.45);c.restore();
  const x=jx+j+19,w=760-x;
  text(c,song.role,x,y+(compact?22:28),w,compact?16:18,t.label,700);
  text(c,song.title||'—',x,y+(compact?50:63),w,compact?25:32,t.ink,700,18);
  const extra=[song.artist,song.note].filter(v=>v.trim());
  extra.forEach((v,n)=>text(c,v,x,y+h-(extra.length-n-1)*(compact?19:24)-(compact?12:14),w,compact?16:18,t.muted));
  line(c,778.5,y+15,778.5,y+h-15,t.accent+'55');
  const level=song.levelConst||song.difficulty;
  text(c,level,792,y+(compact?24:28),200,compact?17:19,t.label,700,13,'right');
  text(c,song.score||'—',792,y+(compact?60:72),200,compact?38:43,t.ink,700,17,'right');
  if(song.lamp)lampBadge(c,song.lamp,906,y+h-(compact?36:42),86,compact?26:30);
 });
 return y0+3*h+2*gap;
}
function timeline(c,items,t,y,h,compact){
 glass(c,64,y,compact?396:952,h,t);
 text(c,'02  /  年度足迹',88,y+33,210,compact?19:21,t.label,700);
 text(c,'MILESTONES',compact?290:800,y+32,compact?146:190,16,t.muted,600,14,'right');
 const step=(h-52)/items.length,first=y+43+step/2;
 if(items.length>1)line(c,99,first,99,first+(items.length-1)*step,gradient(c,0,first,0,h-60,[t.accent,t.foil,t.third]),2);
 items.forEach((m,i)=>{
  const yy=first+i*step,col=[t.accent,t.foil,t.third][i];
  glow(c,99,yy,18,col+'66');diamond(c,99,yy,9,col);diamond(c,99,yy,4,'#fff');
  if(compact){
   text(c,'0'+(i+1)+'   /   '+(m.date||'这一年'),122,yy-5,310,16,t.label,700);
   text(c,m.text,122,yy+19,314,18,t.ink,500,15);
  }else{
   text(c,'0'+(i+1),125,yy+7,42,20,t.label,700);
   text(c,m.date||'这一年',177,yy+7,118,19,t.muted,600);
   text(c,m.text,315,yy+8,676,22,t.ink,500,16);
  }
 });
}
function epilogue(c,s,t,end,H,compact){
 const items=s.milestones.filter(m=>m.text.trim()),split=compact&&items.length>0;
 const bottom=H-(s.watermark?73:49);
 let y=end+(compact?16:20);
 if(items.length){
  const h=compact?bottom-y:54+items.length*43;
  timeline(c,items,t,y,h,compact);if(!compact)y+=h+20;
 }
 const x=split?476:64,w=1016-x,h=bottom-y;
 glass(c,x,y,w,h,t);
 const goal=s.nextGoal.trim(),thanks=s.thanks.trim();
 const goalH=goal?(compact?35:43):0,thanksH=thanks?(compact?27:33):0;
 const goalY=bottom-14-goalH-thanksH;
 text(c,(items.length?'03':'02')+'  /  年度寄语',x+24,y+34,w-128,compact?19:21,t.label,700);
 text(c,'ANNUAL MEMO',x+w-230,y+32,155,16,t.muted,600,14,'right');
 for(let i=0;i<2;i++){
  const q=x+w-53+i*16;
  c.beginPath();c.moveTo(q,y+35);c.quadraticCurveTo(q-4,y+19,q+12,y+13);c.lineTo(q+7,y+25);c.lineTo(q+11,y+35);c.fillStyle=t.accent+'99';c.fill();
 }
 const lineH=compact?25:32,rows=Math.max(1,Math.floor((goalY-y-54)/lineH));
 paragraph(c,s.summaryText,x+24,y+(compact?69:76),w-48,compact?18:23,lineH,rows,t.ink);
 if(goal){
  const left=x+18,ww=w-36,ink=t.mode==='light'?'#fff':'#101429';
  round(c,left,goalY,ww,goalH,8,t.label);
  const cy=goalY+goalH/2;
  text(c,'明年目标',left+14,cy+6,91,compact?16:19,ink,700);
  line(c,left+108,cy-9,left+108,cy+9,ink+'88');
  text(c,goal,left+124,cy+7,ww-138,compact?17:20,ink,600,14);
 }
 if(thanks)text(c,'特别鸣谢  /  '+thanks,x+24,bottom-15,w-48,compact?15:17,t.muted);
 if(s.watermark){
  round(c,64,H-64,952,29,5,t.card);
  text(c,'DEEPCHUNI  /  深度查分',79,H-43,222,16,t.label,700);
  text(c,s.footerNote,314,H-43,472,16,t.muted,500,12,'center');
  text(c,'ARCHIVE   ◆   '+new Date().toLocaleDateString('zh-CN'),800,H-43,201,15,t.label,600,12,'right');
 }
}
function question(c,s,t,n,x,y,w){
 round(c,x,y,66,38,12,t.label);
 text(c,'#'+n,x+2,y+28,62,26,t.mode==='light'?'#fff':'#101429',700,20,'center');
 text(c,s['q'+n],x+83,y+29,w-88,28,t.ink,700,17);
}
function sheetSlot(c,v,img,t,x,y,i){
 const side=168,light=t.mode==='light',hue=[t.accent,t.foil,t.third][i%3];
 c.save();c.shadowColor=light?'#341c6426':'#0009';c.shadowBlur=13;c.shadowOffsetY=5;
 round(c,x-4,y-4,side+8,side+8,18,t.card,hue+'aa');c.restore();
 c.save();round(c,x,y,side,side,15,gradient(c,x,y,side,side,light?['#fff',t.base[1],t.base[3]]:[t.base[1],t.base[2],t.base[0]]));c.clip();
 for(let j=-1;j<5;j++)line(c,x+j*54,y,x+j*54-112,y+side,hue+'20',12);
 diamond(c,x+84,y+84,72,null,hue+'48');diamond(c,x+84,y+84,64,hue+'0b',hue+'35');
 sparkle(c,x+26,y+34,12,hue+'96');sparkle(c,x+143,y+132,10,hue+'ae');
 if(img){
  if(v.avatarId)contain(c,img,x+2,y+3,164,v.caption?137:163);
  else cover(c,img,x,y,side,side);
  c.fillStyle=gradient(c,x,y,36,88,['#ffffff42','#ffffff00']);c.fillRect(x,y,side,side);
  if(v.caption){
   c.fillStyle='#0c1128ed';c.fillRect(x,y+136,side,32);
   text(c,v.caption,x+6,y+159,156,18,'#fff',700,12,'center');
  }
 }else{
  const caption=v.caption||'＋';
  const fs=v.caption?23:45;font(c,fs,700);
  const lines=wrapTextLines(c,caption,146,4);
  lines.forEach((str,j)=>text(c,str,x+11,y+(v.badge?103:85)+fs*.34+(j-(lines.length-1)/2)*29,146,fs,t.ink,700,16,'center'));
 }
 if(v.badge){
  round(c,x+9,y+9,150,26,8,'#0c1128ef',hue);
  text(c,v.badge,x+13,y+28,142,16,'#fff',700,12,'center');
 }
 c.restore();
 text(c,v.label,x-9,y+201,186,20,t.ink,700,13,'center');
}
function sheetRating(c,s,t){
 glass(c,76,255,966,162,t);
 question(c,s,t,1,96,272,602);
 const entries=[s.ratingStart,s.ratingPeak,s.ratingEnd].map(v=>v.trim());
 const [start,peak,end]=entries,delta=Number(end)-Number(start);
 const label=[start,end].filter(Boolean).join('  →  ')+(start&&end&&Number.isFinite(delta)?'  ('+(delta>=0?'+':'')+delta.toFixed(2)+')':'');
 if(label||peak){
  round(c,96,323,478,45,15,t.label);
  text(c,label||'峰值  '+peak,110,356,450,31,t.mode==='light'?'#fff':'#101429',700,16,'center');
  if(peak&&label)text(c,'峰值  '+peak,591,354,144,21,t.muted,700);
  const values=entries.filter(v=>v&&Number.isFinite(+v)).map(Number);
  if(values.length>1){
   const min=Math.min(...values),span=Math.max(.01,Math.max(...values)-min);
   const pts=values.map((v,i)=>[763+i*238/(values.length-1),351-(v-min)/span*61]);
   const colors=gradient(c,760,350,240,-60,[t.accent,t.foil,t.third]);
   for(const y of [296,324,352])line(c,752,y,1016,y,t.muted+'33');
   c.save();c.beginPath();c.moveTo(...pts[0]);
   for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i],[a,b]=pts[i-1],mid=(x+a)/2;
    c.bezierCurveTo(mid,b,mid,y,x,y);
   }
   c.lineWidth=5;c.strokeStyle=colors;c.shadowBlur=10;c.shadowColor=t.accent;c.stroke();
   c.lineTo(1001,363);c.lineTo(763,363);c.closePath();c.fillStyle=gradient(c,0,290,0,74,[t.foil+'4d',t.accent+'00']);c.fill();c.restore();
   pts.forEach(([x,y],i)=>circle(c,x,y,7,[t.accent,t.foil,t.third][i],'#fff',3));
  }
  text(c,s.answer1,98,398,918,21,t.muted,600,15);
 }else paragraph(c,s.answer1,99,349,914,23,34,2,t.muted);
}
function drawSheet(c,s,t,logo,avatar,slots,trophyImg){
 const light=t.mode==='light',rim=gradient(c,44,44,1832,992,[t.accent,t.foil,t.third,t.accent]);
 for(const edge of [0,1080]){
  c.save();c.translate(0,edge);if(edge)c.scale(1,-1);
  for(let k=0;k<12;k++){
   const x=150+k*148,hue=[t.foil,t.accent,t.third][k%3];
   c.fillStyle=gradient(c,x,0,111,38,[hue+'00',hue+'56',hue+'00']);
   c.beginPath();c.moveTo(x,0);c.lineTo(x+176,0);c.lineTo(x+110,44);c.lineTo(x-66,44);c.fill();
   line(c,x+8,3,x-45,40,'#ffffffad',2);
   sparkle(c,x+98,24,k%3?5:11,light?'#fff':hue);
  }
  c.restore();
 }
 c.save();c.shadowBlur=24;c.shadowColor=light?t.foil+'55':'#000b';
 round(c,44,44,1832,992,32,light?'#ffffffcb':'#0d1429db',rim);c.restore();
 c.save();round(c,44,44,1832,992,32);c.clip();
 c.shadowColor=t.foil+'55';c.shadowBlur=22;c.lineWidth=9;c.strokeStyle=light?'#fff9':'#7c91bb33';c.stroke();c.restore();
 round(c,45.5,45.5,1829,989,31,null,'#ffffffbc');
 const wash=gradient(c,64,70,950,150,[t.accent+'15',t.foil+'09',t.third+'18']);
 round(c,70,67,977,169,23,wash);
 round(c,94,80,166,32,9,t.label);
 text(c,'CHUNITHM',100,103,154,20,light?'#fff':'#101429',700,16,'center');
 text(c,s.heading,277,105,300,27,t.label,700);
 text(c,s.title,91,173,645,59,gradient(c,90,112,600,42,[t.label,t.ink,t.ink,t.label]),800,28);
 round(c,95,183,610,4,2,rim);
 if(logo)contain(c,logo,757,73,261,112);
 text(c,s.credit,96,221,210,20,t.muted,600);
 if(s.showAvatar&&avatar){
  c.save();circle(c,338,210,20,t.card,t.accent,2);c.clip();cover(c,avatar,318,190,40,40);c.restore();
 }
 const nameX=s.showAvatar&&avatar?369:316;
 text(c,s.filler+s.playerName,nameX,221,672-nameX,21,t.ink,700);
 if(s.trophyText||(s.trophyMode!=='custom'&&trophyImg))plate(c,s,694,194,330,34,trophyImg);
 sheetRating(c,s,t);
 question(c,s,t,2,89,439,894);
 for(let i=0;i<3;i++)diamond(c,974+i*23,458,8,[t.accent,t.foil,t.third][i]);
 s.top10.forEach((v,i)=>sheetSlot(c,v,slots[i],t,89+(i%5)*193,503+Math.floor(i/5)*249,i));
 line(c,1060,85,1060,993,t.accent+'55');
 for(let i=0;i<4;i++){
  const y=72+i*227,hue=[t.accent,t.foil,t.third,t.accent][i];
  glass(c,1080,y,764,209,t);
  round(c,1081,y+23,5,41,3,hue);
  question(c,s,t,i+3,1106,y+20,671);
  sparkle(c,1809,y+39,12,hue);sparkle(c,1822,y+24,5,t.foil);
  for(let j=0;j<4;j++)line(c,1107,y+99+j*32,1816,y+99+j*32,t.muted+'29');
  paragraph(c,s['answer'+(i+3)],1110,y+92,705,23,32,4,t.ink);
 }
 line(c,88,990,991,990,rim,2);
 for(let j=0;j<6;j++)line(c,997+j*7,995,1004+j*7,985,j%2?t.foil:t.accent,3);
 if(s.showCredit){
  text(c,'DEEPCHUNI ANNUAL REPORT  ·  '+s.year,1086,1007,410,18,t.label,700);
  text(c,s.playerName,1502,1007,229,19,t.muted,700,13,'right');
 }
}
function drawLayers(c,state,s,depth){
 s.layers.forEach((l,i)=>{
  if(l.depth!==depth||!validLayer(l))return;
  const {x,y,w,h,scale,W,H}=layerGeometry(l,s.layout),imgs=state.assets[i];
  c.save();c.translate(x*W,y*H);c.rotate(l.angle*Math.PI/180);c.scale(l.flipX?-scale:scale,scale);c.globalAlpha=l.opacity;
  if(l.kind==='image'){if(imgs[0])c.drawImage(imgs[0],-w/2,-h/2,w,h);}
  else drawCardLayer(c,{...l,x:0,y:0,angle:0,scale:1},imgs,{ink:state.t.ink,isDark:state.t.mode==='dark'});
  c.restore();
 });
}
let scene;
function drawForeground(target,state,s){
 const c=target.getContext('2d');c.drawImage(state.base,0,0);drawLayers(c,state,s,'front');
}
async function paint(target,s){
 if(document.fonts?.ready)await document.fonts.ready;
 const t=THEMES[s.theme]||THEMES.xvx,light=t.mode==='light',compact=s.layout==='card',sheet=s.layout==='sheet',[W,H]=SIZES[s.layout];
 if(s.layers.length)await ensureArt();
 const state={t,assets:await Promise.all(s.layers.map(l=>{
  const urls=!validLayer(l)?[]:l.kind==='image'?[l.imageData]:l.kind==='character'?[characterURL(l.value)]:cardLayerURLs(l);
  return Promise.all(urls.map(loadImage));
 }))};
 const songUrl=song=>/^\d+$/.test(String(song.songId))?'/jacket/'+encodeURIComponent(song.songId):'';
 const background=sheet?t.bg.replace('-mobile','-pc'):t.bg;
 const trophyArtUrl=s.trophyMode!=='custom'&&s.trophyArt?s.trophyArt:'';
 const [bg,art,logo,avatar,trophyImg,...jackets]=await Promise.all([loadImage('/theme/'+background),loadImage('/theme/'+t.art),loadImage('/theme/'+t.logo),loadImage(s.avatarData||s.avatarUrl),loadImage(trophyArtUrl),...(sheet?s.top10.map(slotURL):s.songs.map(songUrl)).map(loadImage)]);
 target.width=W;target.height=H;state.base=document.createElement('canvas');state.base.width=W;state.base.height=H;const c=state.base.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.textBaseline='alphabetic';
 c.fillStyle=gradient(c,0,0,W,H,t.base);c.fillRect(0,0,W,H);
 if(bg){c.save();c.globalAlpha=s.bgOpacity*(sheet?1:light?.76:.6);cover(c,bg,0,0,W,H);c.restore();}
 if(art){c.save();c.globalAlpha=sheet?.28:light?.1:.16;cover(c,art,0,0,W,H);c.restore();}
 const vignette=c.createRadialGradient(W*.67,160,40,W/2,H*.45,H*.8);vignette.addColorStop(0,light?'#ffffff55':'#03081800');vignette.addColorStop(1,light?t.base[2]+'55':'#02081799');c.fillStyle=vignette;c.fillRect(0,0,W,H);
 // Soft prism blooms and deterministic starlight; no random redraw jitter.
 for(const [x,y,r,color] of [[955,230,440,t.accent],[72,H*.65,380,t.foil]]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+'35');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
 // Broad translucent ribbons and fine prism rays retain each edition's official artwork.
 c.save();for(let i=0;i<(sheet?10:5);i++){const x=510+i*180;c.fillStyle=gradient(c,x,0,-720,H,[t.foil+'00',light?'#ffffff42':t.third+'12',t.accent+'00']);c.beginPath();c.moveTo(x,0);c.lineTo(x+65,0);c.lineTo(x-720,H);c.lineTo(x-860,H);c.closePath();c.fill();}
 for(let i=0;i<9;i++){c.strokeStyle=(i%2?t.accent:t.foil)+(light?'12':'18');c.lineWidth=1;c.beginPath();c.moveTo(W,48);c.lineTo(0,340+i*175);c.stroke();}c.restore();
 for(let i=0;i<(sheet?85:45);i++){const x=(i*173+39)%W,y=(i*271+57)%H;sparkle(c,x,y,i%5===0?7:2,i%3===0?t.accent+'66':light?'#ffffffcc':'#ffffff60');}
 for(let i=0;i<38;i++){
  const x=(i*313+58)%W,y=(i*171+134)%H,r=8+i%6*8;
  glow(c,x,y,r*2,(i%2?t.foil:t.accent)+'23');circle(c,x,y,r,'#ffffff0d','#ffffff24');
 }
 for(const side of [0,W]){
  c.save();c.translate(side,H*.39);if(side)c.scale(-1,1);
  for(let i=0;i<6;i++){
   c.beginPath();c.moveTo(-30,i*21-200);c.lineTo(166,i*21);c.lineTo(-30,i*21+200);
   c.strokeStyle=(i%2?t.accent:t.foil)+'30';c.lineWidth=i%3===0?9:2;c.stroke();
  }
  c.restore();
 }
 drawLayers(c,state,s,'back');
 collectorFrame(c,H,t,W);
 if(sheet)drawSheet(c,s,t,logo,avatar,jackets,trophyImg);
 else {
  const heroY=compact?184:258;
  masthead(c,s,t,logo,heroY,compact);
  hero(c,s,t,avatar,heroY,compact?318:416,compact,trophyImg);
  stats(c,s,t,compact);
  const end=soundtrack(c,s,t,jackets,compact);
  epilogue(c,s,t,end,H,compact);
 }
 drawForeground(target,state,s);
 return state;
}
async function renderPoster(){
 const serial=renderSerial,s=copyDraft(draft),offscreen=document.createElement('canvas');
 const state=await paint(offscreen,s);if(serial!==renderSerial)return;scene=state;
 canvas.width=offscreen.width;canvas.height=offscreen.height;canvas.getContext('2d').drawImage(offscreen,0,0);canvas.dataset.ready='true';canvas.dataset.theme=s.theme;canvas.dataset.layout=s.layout;
 dialog.style.setProperty('--ar-glow',THEMES[s.theme].accent);
 if(!drag)handles();
 dialog.querySelector('.ar-editor-body').setAttribute('aria-labelledby','ar-tab-'+activeTab);
}
})();
