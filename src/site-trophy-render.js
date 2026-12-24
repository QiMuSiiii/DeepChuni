// DeepChuni Dev-Site · Pure-Code Resolution-Independent Site Trophy Renderer
// Every site trophy renders via the exact ported DeepChuni-Prism.html Canvas 2D drawTitle engine at device DPR (2..4).
// Exact Prism titles match 1:1; all other custom site trophies map by category to their matching Prism motif.
// Shared by Activity Hub, Profile Card (all 3 slots), Unified Trophy Picker,
// Encyclopedia, Leaderboard, Lookup, Annual Report, and Admin Console Preview.
(function(){
'use strict';

const VALID_FX=new Set(['none','foil-sweep','gilded-bevel','holo-prism','star-glint','course-crest']);
const VALID_TONES=new Set(['normal','copper','bronze','silver','gold','platina','platinum','rainbow','staff','ultima']);
const VALID_RARITIES=new Set(['common','rare','epic','legendary','limited']);
const FALLBACK_TONES=['platina','gold','rainbow','silver'];

const hEsc=s=>typeof esc==='function'
 ?esc(s)
 :String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------------------
// Ported verbatim from DeepChuni-Prism.html (design size 608x72, DPR 2..4)
// ---------------------------------------------------------------------------
const categories = ['创站纪念','课题挑战','常驻成绩','隐藏彩蛋','特别身份'];
const ranks = ['S','SS','SSS','SSS+','2 AJ','全 AJ'];
const thresholds = [975000,1000000,1007500,1009000];
const requirements = ['三谱各达 975,000 分','三谱各达 1,000,000 分','三谱各达 1,007,500 分','三谱各达 1,009,000 分','三谱均达 SSS+，其中至少两谱 AJ','三谱均达 SSS+，且全部 AJ'];
/** Pass one verified play per chart, restricted to the three charts for this quest.
 * If supplied, chartId must identify three distinct charts. Tiers 1…result are unlocked. */
function getQuestTier(plays) {
  if (!Array.isArray(plays) || plays.length!==3) return 0;
  const ids=new Set();
  let low=1010000, aj=0;
  for(const p of plays) {
    if(!p || !Number.isInteger(p.score) || p.score<0 || p.score>1010000) return 0;
    if(p.chartId!=null) {const id=String(p.chartId).trim();if(!id || ids.has(id))return 0;ids.add(id)}
    low=Math.min(low,p.score);
    if(p.aj===true || p.ajc===true) aj++;
  }
  if(ids.size && ids.size!==3) return 0;
  if(low>=thresholds[3]) return aj===3?6:aj===2?5:4;
  return thresholds.filter(x=>low>=x).length;
}
const titles=[];
function entry(group,id,name,rule,story,opt={}) {
  titles.push({group,id,name,rule,story,tiers:group===1?6:1,...opt});
}
function first(n,name,story) {entry(0,'first'+n,name,'前 '+n.toLocaleString('en-US')+' 位注册用户',story,{number:String(n).padStart(3,'0'),limit:n})}
first(50,'最初的合奏','把 050 刻在开场乐谱的左端，末尾留给一组连音。');
first(100,'黑胶首发','唱片边缘的一圈金线，从数字 100 绕到唱片中心。');
first(200,'星海领航员','用星图上的十字星为 200 位领航员指路。');
first(500,'前排应援团','交错的应援光束汇入同一座舞台。');
first(1000,'千人同频','以一对浮出水面的鲸尾回应第 1,000 位玩家。');
// Grade controls the illumination. Contour, pigment and scene belong to the quest.
const courseFinishes=['','浅色','本色','深色','鎏金','珠光','虹彩'];
const courseArt={
 class:  {radius:14,edge:'#042840',foil:'#39ffda',trim:'#019ed1',ink:['#006075','#021f49','#01465e']},
 peak:   {cut:10,edge:'#171844',foil:'#ffba35',trim:'#7855ff',ink:['#3b327c','#081340','#25216b']},
 idol:   {radius:33,edge:'#671944',foil:'#ff87c7',trim:'#f5437c',ink:['#bc205e','#691044','#930d46']},
 suite:  {cut:7,edge:'#38051e',foil:'#ffc537',trim:'#ec5a33',ink:['#ffffd7','#ffcd4a','#fffaac'],shadow:'#48041c'},
 mirror: {cut:24,edge:'#180e38',foil:'#89deff',trim:'#b558ff',ink:['#5921bc','#23044d','#542386']},
 author: {radius:21,edge:'#02362d',foil:'#deff65',trim:'#13cb9d',ink:['#ffffea','#fff29d','#fffdcf'],shadow:'#032b2e'},
 era:    {slant:22,edge:'#0a1647',foil:'#16e6ff',trim:'#ff7d10',ink:['#1442a2','#09144d','#112a78']},
 moon:   {radius:17,edge:'#0d0c34',foil:'#a89bff',trim:'#328cff',ink:['#fffff0','#98faff','#fffedf'],shadow:'#110c50'}
};
function quest(id,name,tag,rule,story,names,motif,palette) {
  const steps=courseFinishes.slice(1).map(finish=>finish+' · '+motif);
  entry(1,id,name,rule,story,{tag,names,steps,palette:palette.split(' ').map(h=>'#'+h)})
}
quest('class','低难度 AJ 挑战','三科小考','选三张难度相近、比平时主力低一到两级的谱面。把重点放在三首都打准。','用一笔向上挑起的对勾，写出三曲全准的目标。',
  ['全准见习生','课后留下来练习','判定线优等生','全准在望','还差最后一科','三科全优毕业生'],
  '笔锋',
  '0c355b 1273b6 23cfc3 ffc334');
quest('peak','三峰纵走','登山挑战','挑三张公认偏难的 14，按体感由易到难排。最后一首留给最有压迫感的那张。','三道雪脊对应三张逐步加难的谱面。',
  ['山脚集合','循迹而上','越过雪线','云海之上','顶峰在望','群峰之巅'],
  '雪峰',
  '0e2359 2058c4 09e0ff aeeaff');
quest('idol','同角色三曲','只为你应援','选一位角色的三首关联曲。可按登场先后排列，也可以用初遇、转折和高光串起故事。','用演出结束时落下的花瓣代表应援。',
  ['路过的听众','应援席报到','前排为你亮灯','这一场绝不缺席','安可声再响一次','三场只为你'],
  '樱花',
  '440f4c b71f76 ff69ab ffc763');
quest('suite','正统三部曲','序曲至终章','选同一系列有明确承接关系的三首歌，按原作顺序排列。保留第三首揭晓结局的感觉。','三折红丝绒帷幕对应三部作品。',
  ['序曲响起','幕间不散场','终章的听众','全曲演奏完毕','最后一次返场','三幕终焉'],
  '帷幕',
  '360c2a 981239 f33755 ffd163');
quest('mirror','同曲三谱','一曲三面','找一首同时拥有 EXPERT、MASTER、ULTIMA 的曲目，按红、紫、黑谱顺序挑战。','三块切面分别对应红、紫、黑三张谱面。',
  ['熟悉的旋律','好像哪里不对','又见面了','一首歌的三种读法','镜中还有一面','三面皆通透'],
  '棱镜',
  '171438 5933aa ba77ff ff5468');
quest('author','作曲家专场','一人三作','同一位作曲家选三首风格不同的代表曲。可挑早期、转型期与近期作品，按发行时间排。','将同一位作曲家的三首作品写进一行乐谱。',
  ['初识这段旋律','听出你的笔迹','前奏就认出来了','每一首都在歌单里','写到最后一小节','你的旋律我全都记得'],
  '乐谱',
  '092f37 00796b 2addad cffb5d');
quest('era','版本段位挑战','重返旧框','限定同一个版本，依次选开场代表曲、进阶热门曲和压轴曲。三首组成一套怀旧段位。','用街机选曲界面的推进箭头串起版本记忆。',
  ['投币入场','熟悉的选曲界面','那年的老对手','当年的课题过了','再续最后一局','这一代的见证者'],
  '箭头',
  '102667 1e42d3 1bd6ff ffc327');
quest('moon','月色组曲','同一轮月','挑三首曲名、曲绘或故事里明确出现月亮的歌。用新月、弦月、满月排成一夜。','从新月到满月，潮水将两端的月色连在一起。',
  ['今夜有月','弯月同行','月光落在肩上','一轮明月照深海','月光照亮两岸','海上月满人间'],
  '月海',
  '16154c 493c9d 7c88ff fff2ac');
function feat(id,name,rule,story){entry(2,id,name,rule,story)}
feat('rating','第一次上虹','Rating 首次达到 16.00','一道白光穿过棱镜，在两侧折出虹光。');
feat('op','只差半个百分点','玩家 OP 达到 99.50%','仪表指针离终点只剩半个百分点。');
feat('combo','一百首都没断','100 张不同谱面达成 FC','金色的环在两侧接成不断的连锁。');
feat('justice','百曲皆准','100 张不同谱面达成 AJ','把两道准线收在钻石的切面上。');
feat('max','一分不让','任意一谱首次达到 1,010,000 分','等宽的光束汇在同一个判定点。');
feat('clear','这一页全亮了','一个版本的可用 MASTER 谱面全部达成 SSS+','把谱面列表缩成两排被点亮的色块。');
feat('level','毕业证到手','所有可用 14 级 MASTER 谱面达成 SSS','像毕业证书上压出的金色桂叶。');
function scene(id,name,rule,story){entry(3,id,name,rule,story)}
scene('return','好久不见','离开至少 30 天后再次登录','重回海面时，正好赶上日出。');
scene('rescue','深海打捞成功','离开至少 90 天后再次登录','声呐扫描过深海，找到消失的亮点。');
scene('password','终于想起密码了','离开至少 365 天后再次登录','两束晨光从锁孔里落进来。');
scene('one','再给我一分','单曲恰好打出 1,008,999 分','把缺少的那一分拆成左右的加号与数字。');
scene('million','刚好一百万','单曲恰好打出 1,000,000 分','左右各三枚金色的零，正好凑足一百万。');
scene('miss','全连去哪了','单曲恰好出现 1 次 MISS','一束折光在原本连续的色带中间断开。');
scene('again','最后亿把','同一谱面连续游玩 10 次','两端的循环箭头又转回起点。');
scene('night','月亮替我签到','凌晨 3 点至 4 点之间登录','月牙与一颗仍亮着的星星隔海相望。');
scene('palin','回文选手','单曲打出 1,009,001 分','两端相同的菱形沿着中轴对折。');
function role(id,name,rule,story){entry(4,id,name,rule,story)}
role('dev','深海施工队','授予站点开发成员','从两侧斜杠之间露出 DeepChuni 的鲸尾。');
role('beta','抢先按下 START','授予早期内测玩家','让两侧的启动箭头同时亮起。');
role('data','谱面校对员','授予参与谱面数据维护的成员','让谱面上的色块对准同一条线。');
role('bug','逮到一只','授予提交并确认有效问题的玩家','把藏在测试画面里的小虫画成几格像素。');
role('cup','终场主角','授予站内比赛冠军','金色桂叶环住剧场的最后一束追光。');
const byId = new Map(titles.map(t=>[t.id,t]));
function titleName(t,tier) { return t.names?.[tier-1] || t.name }



// Prism. Inset metal and enamel always share one contour. All color
// recipes are local to each motif. Nothing is fetched when a title is drawn.
function blend(a,b,r) {
  return '#'+[1,3,5].map(j=>Math.round(parseInt(a.slice(j,j+2),16)*(1-r)+parseInt(b.slice(j,j+2),16)*r).toString(16).padStart(2,'0')).join('');
}
// Ink, enamel, edge light, second enamel, finish, serif.
const recipes=Object.fromEntries(Object.entries({
 class:    '083862 007cbf 36f1df b3ffef 6',
 peak:     '0c2765 2546e3 12d4ff 72ffed 6 s',
 idol:     '830f58 e9286e ff91c1 fcc663 6',
 suite:    '5d0d2d ab1035 ff6742 ffbc30 6 s',
 mirror:   '31155c 6a2bc3 b577ff ff4469 6',
 author:   '043c37 037370 2bdfbf 9bffd7 6 s',
 era:      '122765 2343ed 15caff ffee17 6',
 moon:     '2d1869 5b36c1 ac85ff ffe78d 6 s',
 first50:  '160c57 4837d8 14f4ff ffb936 6 s',
 first100: '420d44 a61952 ff7058 ffc681 5 s',
 first200: '073365 0969ac 2edbdc 85eaff 3 s',
 first500: '612c3e ab4039 ffad74 ffc578 2',
 first1000:'213d5b 486c90 a1c6dc e0eaf3 1',
 rating:   '302161 5c3acf 38cfff ff5973 5',
 op:       '004453 02868d 34f8dc e4ff35 4',
 combo:    '733205 cf690d ffca25 fff881 2',
 justice:  '263870 5591d2 94f5ff ffc74a 5 s',
 max:      '100a39 361785 39efff ff5eaf 6 s',
 clear:    '271177 5735e4 17baf8 fb67bb 4',
 level:    '351350 7439a1 c483ef ffd259 5 s',
 return:   '9c3516 f17b2c ffd450 ff95ac 2',
 rescue:   '002b57 006c99 00ebdf 7dffe3 4',
 password: '471a4a a7276f ff7e94 ffd746 6 s',
 one:      '901443 e62f55 ff975a ffc32f 1',
 million:  '633208 e7910b ffcd37 fff189 5',
 miss:     '61112c df443c ff9e50 ffee5b 1',
 again:    '00465a 04b393 9cf035 f9ff73 3',
 night:    '141747 2935a3 7d92fd ffe394 4 s',
 palin:    '1f246d 255ecc 2fe7ed ff65cc 3',
 dev:      '001b50 174bec 1ddeff 20ffc4 6',
 beta:     '3b1c75 7926dd 4fd5ff ffee50 3',
 data:     '12456c 2091b4 60efe4 29acf0 1',
 bug:      '652900 e65c00 ffcb16 ff8b5f 2',
 cup:      '401222 821a44 f26b43 ffc62b 6 s'
}).map(([key,recipe])=>[key,recipe.split(' ').map((h,i)=>i<4?'#'+h:h)]));
function drawTitle(canvas,id,options={}) {
 const item=byId.get(id);
 if(!item)throw RangeError('Unknown DeepChuni title '+id);
 const {number}=item;
 const tier=Math.max(1,Math.min(item.tiers,Math.floor(Number(options.tier)||item.tiers)));
 const label=String(options.text??titleName(item,tier)).trim();
 const [ink,base,light,accent,style,classic]=recipes[id];

 const course=item.group===1, art=course?courseArt[id]:null;
 const t=course?tier:Number(style);
 const rich=t>=3, high=t>=5, pearl=t===5, top=t===6;
 const ultimate=item.limit===50;
 const finale=course && top ? art : null;
 const litType=course && (t===3 || t===4);
 const dark=!course && !number && (t===4 || top);
 const phase=Number(options.phase);
 const sweep=Number.isFinite(phase) && phase>0 && phase<1;
 const W=Math.max(80,Math.min(2432,Math.round(Number(options.width)||608))),ht=Math.round(W*72/608);
 const dpr=Math.max(1,Math.min(4,Number(options.dpr)||Math.max(globalThis.devicePixelRatio||1,2)));
 const small=options.small!=null?Boolean(options.small):W<=370;
 const cw=Math.round(W*dpr),ch=Math.round(ht*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 if(options.manageStyle!==false&&canvas.style)Object.assign(canvas.style,{width:W+'px',height:'auto',maxWidth:'100%'});
 const g=canvas.getContext('2d');g.save();g.setTransform(cw/608,0,0,ch/72,0,0);g.clearRect(0,0,608,72);
 g.lineJoin='round';g.lineCap='round';
 const w='#ffffff',n='#080c23',mix=blend,white=(c,s)=>mix(c,w,s),deep=(c,s)=>mix(c,n,s);

 const a=ink,b=base,c=light,d=accent;
 const grad=(q,cs)=>{cs.forEach((v,i)=>Array.isArray(v)?q.addColorStop(...v):q.addColorStop(i/(cs.length-1),v));return q};
 const L=(x,y,u,v,...cs)=>grad(g.createLinearGradient(x,y,u,v),cs);
 const H=(...cs)=>L(5,0,603,0,...cs),V=(...cs)=>L(0,8,0,64,...cs),D=(...cs)=>L(8,15,149,53,...cs);
 const R=(x,y,r,...cs)=>grad(g.createRadialGradient(x,y,0,x,y,r),cs);
 const alpha=(opacity,fn)=>{const save=g.globalAlpha;g.globalAlpha*=opacity;fn();g.globalAlpha=save};
 function F(p,fill,opacity=1){g.fillStyle=fill;alpha(opacity,()=>g.fill(p));return p}
 function P(s,fill,opacity){return F(new Path2D(s),fill,opacity)}
 function S(s,col,size=2,opacity=1){g.strokeStyle=col;g.lineWidth=size;alpha(opacity,()=>g.stroke(typeof s==='string'?new Path2D(s):s))}
 function box(x,y,dx,dy,col,o=1){g.fillStyle=col;alpha(o,()=>g.fillRect(x,y,dx,dy))}
 const surface=(col,o)=>box(0,0,608,72,col,o);
 function at(x,y,scale,r,fn,sy=scale){g.save();g.translate(x,y);g.rotate(r);g.scale(scale,sy);fn();g.restore()}
 function oval(x,y,rx,ry,col,o=1,r=0){const q=new Path2D();q.ellipse(x,y,rx,ry,r,0,6.2831854);return F(q,col,o)}
 function ring(x,y,rx,ry,col,width,o=1,rot=0){const q=new Path2D();q.ellipse(x,y,rx,ry,rot,0,6.2831854);S(q,col,width,o)}
 function clip(p,fn){g.save();g.clip(typeof p==='string'?new Path2D(p):p);fn();g.restore()}
 function flare(x,y,r,col=w){
   oval(x,y,1.75*r,r*1.75,R(x,y,r*1.75,col,col+'72',col+'00'),.78);
   at(x,y,r,0,()=>P('M0 -1Q.1 -.09 1.27 0Q.1 .09 0 1Q-.1 .09 -1.27 0Q-.1 -.09 0 -1',w))
 }
 function spark(x,y,r,col=w){at(x,y,r,0,()=>P('M0 -1L.7 0 0 1 -.7 0Z',col))}
 const warm=V('#ffaf1c',[.24,'#ffec8b'],[.42,'#fffff3'],[.48,'#fff4cd'],[.54,'#ffa51c'],[.75,'#fff29e'],'#ee8e17');
 const gold=L(6,7,596,65,'#ffb529','#fff1a7','#c87619','#ffda61','#fffce5','#ffb727','#bb6812','#fff4b6','#ffa818');
 const silver=L(0,11,608,45,'#afceed',w,'#829bc1','#f9ffff','#a4b6d8',w,'#6e8caa','#e8f6ff',w);
 const goldSilk=D('#ffc238','#ffffcf','#f4980e','#fffbb6',w);
 const reflect=V(white(c,.35),w,white(c,.6),c,w);
 const jewel=deep(mix(a,b,.5),top?.19:0);
 const hot=high?'#fff1a7':d;
 const chars=Array.from(label).length;
 const compact=Math.min(1,Math.max(.57,1-(chars-7)*.064));
 const breadth=([0,.61,.78,.94,.96,1,1][t])*compact;
 function ends(fn,opp=false,scale=breadth){
   for(const j of [0,1]){
     at(j?608:0,j&&opp?72:0,j?-scale:scale,0,()=>fn(j),j&&opp?-1:1)
   }
 }
 const rim=course?[0,2.7,2.9,3.1,3.6,4.3,5.1][t]:ultimate?5.1:top?4.6:pearl?4.4:t===3?3.5:3.2;
 const cut=course?art.cut||0:number?[0,0,0,0,0,8,13][t]:(top?13:t===4?10:0);
 function boundary(pad){
   const x=5+pad,y=3.5+pad,k=Math.max(0,cut-pad*.46),q=new Path2D();
   if(art?.slant){
     const r=art.slant*(36-y)/32.5;
     q.moveTo(x+r,y);q.lineTo(608-x,y);q.lineTo(608-x-r,72-y);q.lineTo(x,72-y);q.closePath();
   }
   else if(!cut)q.roundRect(x,y,608-2*x,72-2*y,Math.max(1.5,(art?.radius||(t===1?10:12))-pad));
   else{
     q.moveTo(x+k,y);q.lineTo(608-x-k,y);q.lineTo(608-x,y+k);q.lineTo(608-x,72-y-k);
     q.lineTo(608-x-k,72-y);q.lineTo(x+k,72-y);q.lineTo(x,72-y-k);q.lineTo(x,y+k);q.closePath()
   }
   return q
 }
 const border=small?4.7:4.15;
 const outline=boundary(0),band=boundary(border),face=boundary(border+rim);
 function awardBorder() {
   if(course){
     if(finale)return H(finale.foil,w,'#ffb31b','#fffad2',finale.trim,finale.foil,w,'#ffc53b','#ffef98',w,finale.foil);
     if(pearl)return H('#d58912','#ffed85',w,'#ffbc32',white(c,.62),'#ffbc32',w,'#ffed85','#df9317');
     if(t===4)return gold;
     return t===1?white(b,.78):H(c,w,white(c,.28),w,c);
   }
   if(t===1)return silver;
   if(t===2)return gold;
   if(t===3)return H('#f5a822','#fff9d0','#ffc852',w,'#94eeff',w,'#ffc852','#fff9d0','#f5a822');
   if(t===4)return H('#44f1f9',w,'#17cbed','#aa74ff','#ff79bb','#ffc741','#7affd9',w,'#35e4f3');
   if(t===5)return H('#ffe591','#d47227','#fffbd2','#ffa24a','#fff2bc','#ef861c','#ffec83',w,'#e58a23');
   return H('#ffb000','#fffedf','#ff9916','#ffef83','#fffcef','#ffbb24','#fff9b8','#ff9418','#fffacc','#ffae06','#fffaad');
 }
 F(outline,art?.edge||'#090f22');
 if(course || number) F(band,awardBorder());
 else F(band,high?gold:t===4?L(14,19,590,53,c,w,d,w,c,w,d,w,c):t===3?L(10,20,598,3,'#ffc640',w,c,w,'#ffc048',w,c,w,'#ffca44'):t===2?gold:silver);
 const glaze=(hi,mid,lo,edge)=>V([0,edge],[.12,hi],[.39,mid],[.48,mid],[.52,lo],[.76,hi],[1,edge]);
 const lacquer=glaze(mix(jewel,b,.23),mix(jewel,b,.36),deep(jewel,.35),mix(b,c,.46));
 const film=V('#ffffff43',[.13,'#ffffff10'],[.43,'#ffffff00'],[.48,'#ffffff20'],[.51,'#06082d20'],[.7,'#09092300'],'#0209361c');
 const tone=t===1?glaze('#eef4fa','#fbfcff','#d7e4f1','#b4d6eb'):
   t===2?glaze('#ffedbd','#fffbec','#ffe6b4','#ffc874'):
   t===3?glaze('#ecfcff',w,'#cee1f6','#93daff'):
   t===4?glaze(mix(b,a,.45),mix(b,a,.27),deep(a,.19),mix(b,c,.45)):
   pearl?glaze('#fff9df',w,'#ffeed2','#ffce61'):lacquer;

 // The first 50 players get the only full-width pair of spectral fans.
 function crystalFace(){
   const travel=sweep?Math.sin(phase*Math.PI*2)*27:0;
   const left=126+travel, right=482+travel;
   const colors=['#092cbc','#018fff','#00f7ef','#63ffa6','#ffe656','#ff8a32','#ff4d95','#c94bfc','#6659fb','#00caff','#133aa0'];
   surface(L(left,70,right,6,...colors));
   // Wide facets on the nameplate, finer highlights on the outside edge.
   ends(()=>{
     P('M65 6H278L159 29Z M103 66H305L212 45Z',w,.37);
     P('M118 5L172 36L247 2Z M142 69L194 46L276 67Z','#471db8',.19);
     P('M126 51L211 5H231Z M173 66L248 4H274L192 66Z',w,.22);
     P('M118 35L291 9L181 36L298 59Z',w,.2);
   },true,1);
   surface(V('#fffddd',[.065,'#fffef236'],[.3,'#ffffff05'],[.47,'#ffffff78'],
             [.5,'#ffffff93'],[.52,'#37047e21'],[.83,'#31058200'],'#ffffff9a'));
   surface(H('#ffffff00',[.24,'#ffffff00'],[.39,'#ffffff55'],[.61,'#ffffff55'],[.76,'#ffffff00'],'#ffffff00'));
   if(!small){
     ends(()=>{
       for(const [x,y,r] of [[181,18,3.1],[237,56,2.2],[267,14,1.7],[160,44,2.8]]){
         spark(x,y,r,w);
       }
     },true,1);
   }
 }
 function awardFinish(){
   const spectrum=(...stops)=>L(113,69,490,3,...stops);
   switch(t) {
     case 1:
       surface(glaze('#edf4fa','#f6f9fd','#cad8e5','#acc5de'));
       break;
     case 2:
       surface(glaze('#ffe79c','#fff6cf','#ffcb62','#ed9d25'));
       break;
     case 3:
       surface(number ? glaze('#daffff',w,'#c4ddff','#8ca4e1') : glaze('#fff7cf','#fffffc','#efe5c7','#edb24f'));
       surface(spectrum('#6fe5fe88','#96c7ff85','#eda6ff66','#ffffde44','#fff3ae73','#7afdf87a','#939ffd7a','#ffbce174'));
       break;
     case 4:
       surface(spectrum('#24f7d8','#24c7ff','#a384ff','#fd69cd','#ff917b','#ffeb4d','#64f890','#41dbea'));
       break;
     case 5:
       if(number)surface(spectrum('#ae78ff','#ff87ca','#ffb985','#fff59b','#ffcb80','#ff89ad','#ae9aff','#54ceff'));
       else surface(spectrum('#26c8ef','#bb86ff','#ff7cb8','#ffb065','#fff18b','#fff4a9','#ff88aa','#b68cff','#31d6fe'));
       break;
     case 6:
       crystalFace();
       return;
   }
   if(t>=4){
     surface(V('#fffffff5',[.10,'#ffffff25'],[.44,'#ffffff88'],[.48,'#ffffff96'],[.51,'#ffffff06'],[.81,'#ffffff30'],'#fffdf0bf'));
     surface(H('#ffffff00',[.24,'#ffffff00'],[.5,'#ffffff72'],[.76,'#ffffff00'],'#ffffff00'),.63);
   }
   const accentWidth=[0,.19,.22,.25,.25,.26,.27][t];
   surface(H([0,b],[.085,c+'cf'],[accentWidth,c+'00'],[1-accentWidth,c+'00'],[.915,c+'cf'],[1,b]),t<3?.66:.91);
   if(rich) {
     ends(()=>{
       P('M131 0H162L117 72H86Z M168 0H175L130 72H123Z',w,.32);
       P('M208 0H246L201 72H163Z',w,.16);
     },true);
   }
   if(!small){
     const satin=new Path2D();
     for(let x=-40;x<655;x+=4){satin.moveTo(x,72);satin.lineTo(x+41,0)}
     S(satin,w,1.15,t>=4?.21:.15);
   }
 }
 function undercoat(){
   if(number) {
     awardFinish();
     return;
   }
   surface(tone);
   if(t===3||pearl){
     surface(L(120,52,478,-7,c+'bd','#98caffab','#ffa5ed9e','#ffed8d98','#82faed9f','#989efeac','#ffb1e099',c+'8a'),pearl?.47:.88);
   }
   const edge=dark?b:t===2?mix(d,'#ffd974',.52):c;
   surface(H([0,b],[.115,edge+'b0'],[.33,edge+'00'],[.67,edge+'00'],[.885,edge+'b0'],[1,b]),t===1?.59:.91);
   if(rich)ends(()=>{
     P('M120 2H145L100 70H74ZM163 2H208L163 70H119Z',w,dark?.065:.28);
     P('M220 0H234L184 72H171Z',w,dark?.035:.22)
   },true);
   if(!small){
     const path=new Path2D();
     for(let x=-40;x<664;x+=5){path.moveTo(x,70);path.lineTo(x+37,0)}
     S(path,w,1.35,dark?.048:.12);
   }
 }
 const prismatic=L(0,65,134,3,'#ff4d89','#ffb743','#fff550','#68ffbd','#24cbff','#616aff','#ed74fa');
 function petal(x,y,r,s,col){
   at(x,y,s,r,()=>P('M0 0C-15 -10 -20 -25 -5 -37L0 -31 5 -37C20 -25 15 -10 0 0Z',col))
 }
 function flower(x,y,r,s,col,center) {
   at(x,y,s,r,()=>{
     for(let i=0;i<5;i++)petal(0,0,i*1.256637,1,col);
     oval(0,0,6,6,center);if(!small)for(let i=0;i<5;i++)at(0,0,1,i*1.256637,()=>oval(0,-11,1.65,1.65,center))
   })
 }
 function trajectory(d,col,s,spacing=.18,count=3,op=1){
   for(let i=0;i<count;i++)at(0,(i-(count-1)/2)*spacing,1,0,()=>S(d,col,s,op))
 }
 function fluke(x,y,s,r,fill,fold) {
   at(x,y,s,r,()=>{
     P('M0 7C-8 -4 -16 -28 -57 -19C-38 -13 -47 4 -10 11L0 19 10 11C47 4 38 -13 57 -19C16 -28 8 -4 0 7Z',fill);
     P('M0 19Q-14 -9 -43 -15Q-32 5 -10 11ZM0 19Q14 -9 43 -15Q32 5 10 11Z',fold,.55)
   })
 }
 let shift=0,nameWidth=608-2*(course&&!top?compact*144:breadth*157),letterSize=course&&!top?32.7:34,lean=0;
 function drawFinale(){
   // Keep the large forms visible at 270 px. Small glints are independent of the silhouette.
   const prism=D('#8756ff','#20e8ff','#84ffbe','#fff77a','#ff9871','#ed75f3');
   const glint=(x,y,r)=>flare(x,y,small?r*.81:r,finale.foil);
   switch(id){
    case 'class':
     // Three strokes fold together at the point of a graduation check.
     surface(L(54,74,556,-2,'#003e9f','#00ddcc','#20ffeb','#35b6ff','#a87aff','#ff59bf','#ffad51','#faff4f','#5bffb9','#06d6de','#023aaa'));
     surface(V('#185bcf61','#dcffff28','#ffffff91','#ffffff06','#14dde662'));
     ends(()=>{
       P('M0 62Q36 6 166 4Q79 12 58 66Z',D('#1729be','#09b9fd','#72fdf6'));
       P('M0 8Q44 83 183 32Q101 97 0 70Z',D('#071365','#007abe','#07dcaf'));
       P('M0 7L41 9Q73 35 90 69L67 63Q46 30 0 24Z',prism);
       P('M54 58Q95 6 214 9Q135 22 105 43L117 31Q97 42 87 54L109 46Q97 59 58 67Z',prism);
       P('M11 24Q37 26 58 44Q104 -1 197 10Q104 23 65 65L55 63Q36 35 11 24Z','#073671');
       P('M9 18Q47 26 60 42Q84 13 172 8Q99 24 59 61Q30 26 9 18Z',warm);
       P('M13 20Q41 23 60 39Q95 6 186 8Q104 18 60 51Q41 29 13 20Z',w);
       P('M75 64Q121 34 176 26L136 44 146 35Q115 54 75 64Z',goldSilk);
       P('M104 65Q165 52 195 34Q172 60 133 69Z',w,.9);
       P('M13 35L48 60L18 57Z M80 37L104 17L128 16Z',prism,.92);
       P('M11 30L50 59L21 44Z M86 53L124 29L117 38Z',warm);
       S('M66 59Q120 10 194 13',goldSilk,1.7);
       glint(117,19,7);glint(49,45,5);spark(165,42,4,w);
     });
     break;
    case 'peak':
     // A single east-facing sunrise ties both ridges into the same panorama.
     surface(V('#463de9','#e993ff','#ffcf95','#fff68f','#f5affd','#6948e6'));
     surface(L(28,0,564,82,'#142da3','#0286ffe8','#21ffdede','#93fffba7','#ffc7e781','#fff59a87','#ffad2799','#ff5584ba','#683ce2ef'));
     oval(462,36,72,65,R(462,36,70,'#ffffcf','#ffeb49b0','#ff8e2900'));
     oval(462,35,18,18,V(w,'#fffed1','#ffdb66'));
     P('M83 49L191 32L135 45L251 38L158 53Z M319 33L512 24L440 31L559 29L401 36Z',w,.71);
     P('M453 32L330 12L384 10Z M459 32L398 10H427Z M465 28L482 11H498Z','#fffdda',.45);
     ends(i=>{
       P('M0 43L35 28L68 42L126 24L170 48L199 35L248 64H0Z',D('#4427cf','#b462f1','#ff8ca6'));
       P('M0 61L36 23L73 45L103 15L153 46L167 42L219 68H0Z',D('#111560','#3935d4','#17bfff','#83ffe9'));
       P('M35 23L53 51L16 61Z M103 15L82 54L57 67L129 57Z','#261f8e',.86);
       P('M35 23L60 42L39 35L33 39L36 31L21 40Z M65 50L103 15L155 48L117 32L122 40L102 26L86 44L90 34Z',V('#ffde53',w,'#e9ffff','#66e5ff'));
       P('M103 15L156 45L122 34L132 44L105 22L93 29Z M35 23L59 38L35 27Z',goldSilk);
       P('M103 25L90 49L101 39L96 54L113 46Z M69 45L88 37L57 61Z M32 30L25 48L38 40L32 45Z',prism,.68);
       P('M103 22L109 37L101 31L96 36Z M152 39L164 42L179 51L158 45L146 48Z','#fffce1');
       P('M0 51L27 43L56 57L84 44L136 61L165 51L211 60L247 53L292 65H0Z',D('#060943','#25259a','#476dee','#43cef4'));
       P('M0 59L45 54L33 59L113 57L104 61L221 59L197 66H0Z',prism,.87);
       P('M90 57L171 49L160 53L249 50L150 57Z',w,.84);
       if(!i)glint(103,16,7);
     });
     break;
    case 'idol':
     // Backlit petals and curling ribbon, with a soft pill-shaped rose-gold bezel.
     surface(L(103,6,489,85,'#d92180','#ff68bd','#ff9ba3','#ffe68c','#a1ffbe','#72edff','#b99aff','#ff91e9','#fd358f'));
     surface(V('#e1198d92','#fff49a15','#ffffe688','#ff55911c','#ed1d94a6'));
     ends(i=>{
       P('M0 16Q51 74 115 28T223 39Q178 16 119 45T0 47Z',D('#773af9','#f143be','#ff5377','#ffdc51','#69ffec'));
       S('M0 11Q51 73 115 28T223 39',goldSilk,3.6);
       S('M0 29Q44 86 140 50Q176 33 195 57',w,3,.85);
       P('M33 62C-10 3 114 -1 130 66C118 36 35 1 33 62Z',goldSilk);
       flower(70,36,i?.51:.07,.65,'#da1463','#fc659a');
       flower(70,36,i?.51:.07,.58,R(0,0,35,'#ff4d7d','#ff9fcd','#fffcf1',w),'#ffb114');
       flower(115,46,.25,.38,'#fffcee','#f77651');
       flower(36,21,.23,.32,'#fff7a1','#eb4b51');
       petal(144,36,.75,.52,'#fff5fa');petal(156,40,2.33,.39,goldSilk);
       petal(113,26,-.81,.48,'#ffe392');petal(185,24,-1.06,.3,'#fff3f4');
       glint(91,27,7);glint(41,47,5);spark(177,47,4,'#fff4ac');
     });
     break;
    case 'suite':
     // Velvet, gilded swags and hanging tassels. Leave a quiet center for the type.
     surface(L(92,74,496,0,'#680533','#e91420','#f0850c','#ca1069','#42088a','#171662','#056b98','#00997f','#ff692d','#b60724'));
     surface(V('#5b03268e','#c21f1504','#32072a4f','#260637b0'));
     ends(()=>{
       P('M103 0H127L230 67H157Z M144 0H155L278 68H237Z',L(116,15,238,65,'#ffeacf','#ffbd47','#ff40b8','#7560ff','#15eaff','#73ffae22'),.83);
       for(let j=0;j<7;j++)oval(33+21*j,57-5*Math.sin(j*1.3),1.8,1.8,'#ffea80');
       for(const x of [150,101,55])at(x,0,1,0,()=>{
         P('M-118 6H20Q-1 56 -130 66Z',L(-64,4,-50,55,'#660015','#ff4441','#b10024','#4f0028','#fc3a36','#930321'));
         S('M-130 65Q-1 56 20 6',warm,5.5);
         S('M-130 56Q-1 50 15 6','#ffcd63',1.4);
       });
       S('M72 14Q113 64 169 13',goldSilk,2.8);
       P('M119 36L112 56L126 56Z M119 14L111 24L119 34L127 24Z',warm);
       P('M119 18L115 24L119 30L123 24Z M119 42L117 56L120 56Z','#a50f27');
       P('M15 14H80L20 34Z',V('#ff343c','#86023b','#fa2027'),.76);
       oval(119,36,4,4,'#ffe597');glint(119,24,6);glint(50,50,6);
       spark(179,38,6,'#ffda63');spark(192,30,3,w);
     });
     break;
    case 'mirror':
     // Three panes: red EXPERT, amethyst MASTER, obsidian ULTIMA.
     surface(L(175,84,415,-12,'#7d18df','#fb69fd','#ff8f88','#ffe96e','#e9ff93','#51ffdb','#75deff','#9580ff','#ae42ef'));
     ends(i=>{
       const darkPane=i?'#080928':'#8e003b',pane=i?'#343464':'#fa2454',lightPane=i?'#73caff':'#ffbc93';
       P('M0 0H185L122 72H0Z',D(darkPane,pane,lightPane));
       P('M0 36L64 7L111 35L60 68Z',L(32,4,87,62,lightPane,pane,darkPane));
       P('M4 36L61 7L45 36L61 66Z M112 35L153 2L115 67Z',darkPane,.84);
       P('M44 36L61 7L112 35Z M61 66L110 35L91 66Z',w,.44);
       P('M90 11L111 35L61 66L154 5Z',lightPane,.55);
       P('M98 72L162 0H209L146 72Z',D('#fb36fa','#40169b','#8951ff','#56e6ff'));
       P('M96 72L161 0L143 34L201 8L143 55Z',w,.51);
       P('M139 72L203 2H224L168 70Z M223 5H268L177 67Z',w,.36);
       P('M0 36L44 31L111 35L152 14L115 40L45 36Z',w,.73);
       P('M87 71L155 0H166L104 71Z M134 69L194 4H199L143 68Z',warm);
       P('M29 14L92 8L49 18L36 32Z M35 60L86 67L40 53Z',prism);
       P('M32 53L49 36L65 65Z M116 59L146 20L139 39Z M179 19L201 9L153 59Z',prism,.58);
       S('M22 36L46 36L64 12M46 36L61 62',w,1.1,.74);
       glint(110,35,8);glint(161,35,5);
     },true);
     break;
    case 'author':
     // A continuous gold staff; treble clef at the left, final beamed notes at the right.
     surface(L(30,54,584,-2,'#002453','#008763','#00a682','#0f4dcd','#7424da','#dc177e','#d46b0b','#148d68','#00896c','#015e44','#00262f'));
     surface(V('#afff7566','#02312c03','#00132736','#12bd9c07','#9bff333e'));
     ends(()=>{
       P('M4 59Q68 -5 185 16Q63 15 62 67Z',D('#2761f6','#11ffda','#c4fb53','#ffae20','#ff56cc'),.92);
       P('M3 49Q42 65 77 22T173 22Q123 7 83 37T3 49Z',D('#0ef6ff','#94ff43','#ffcb1a','#ff469b','#9e39fd'),.95);
       P('M12 18Q43 60 124 48Q66 73 12 18Z',goldSilk);
       glint(126,22,6);spark(102,47,4,'#d5ffca');
     },true);
     trajectory('M0 21C68 78 95 6 197 41Q310 80 408 41C501 3 549 80 608 19',H('#fff29d','#82ffe1','#fffb52','#ff8fae44','#ff9ccb00','#75dbc500','#66fff387','#8bffb5','#fff072','#ffefcd'),1.3,4.2,5);
     at(67,36,.85,-.16,()=>{
       const clef='M-1 9C-13 3 -1 -10 8 -3C23 8 1 22 -11 11C-23 -4 15 -11 4 -22C-7 -15 7 9 3 18Q1 22 -6 19';
       S(clef,'#00353c',8);S(clef,L(0,-22,0,21,'#fff89f','#ffbc21',w,'#ffc313','#fffea4'),4.6);
       oval(-6,18,3.5,3.5,'#fff8a4');
     });
     P('M518 48V23L552 15V41H548V24L522 30V48Z','#003343');
     P('M519 47V23L551 16V41H548V24L522 30V47Z',warm);
     for(const [x,y] of [[514,47],[543,41]]){oval(x,y,9,6,'#00353c',1,-.36);oval(x,y,8,5,warm,1,-.36)}
     for(const [x,y] of [[31,25],[100,39],[487,29],[570,45]]){
       oval(x,y,4,2.8,warm,1,-.45);S('M'+(x+3)+' '+y+'v-11',warm,1.7);
     }
     glint(73,20,5);glint(550,17,6);
     break;
    case 'era':
     // Oblique cabinet trim with chevrons that travel in a single direction.
     surface(L(189,90,424,-17,'#ff428c','#ff7c20','#ffdb08','#fffa67','#a9ff70','#22ffcc','#36caff','#b985ff','#ff62c8'));
     P('M100 44L265 17L219 32L457 21L271 47L406 41L138 65Z',w,.35);
     ends(()=>{
       P('M0 2H196L158 70H0Z',D('#01054d','#122cca','#1565e9','#00f6f4'));
       for(let y=16;y<64;y+=6)box(24,y,118,1.1,'#68f6fd',.42);
       P('M131 64L169 5H183L145 64Z M157 64L195 5H202L164 64Z',goldSilk);
       P('M21 8H168L153 16H40Z M9 59H128L124 65H9Z',w,.88);
     },true);
     for(const x of [28,473])at(x,0,1,0,()=>{
       for(let j=0;j<3;j++)at(32*j,0,1,0,()=>{
         P('M-2 16H25L43 35L25 56H-2L15 35Z','#071961');
         P('M0 17H21L39 35L21 54H0L17 35Z',j===2?warm:j===1?V(w,'#a3fffc','#00ece0','#405eff'):V('#ffb2fd','#c465ff','#6e58ff','#1943e3'));
         P('M0 17H21L39 35H17Z',w,.44);
         P('M0 17H7L24 35L7 54H0L17 35Z',j===2?'#ff9803':prism,.85);
         S('M14 17L32 35L15 54',w,1,.76);
       });
       glint(102,33,6);
     });
     lean=-.12;
     break;
    case 'moon':
     // Phase at the left, full moon and its path across the sea at the right.
     surface(L(22,63,567,8,'#1e0d54','#571bb7','#fb4196','#c01799','#371777','#061848','#154cdd','#00ae97','#1446dc','#2e1257'));
     surface(V('#0e015684','#2b00700e','#02003858','#34ffff44','#020549b3'));
     ends(()=>{
       P('M0 10Q50 73 221 6Q107 46 70 45Q27 47 0 21Z',L(17,6,206,40,'#ff419d','#fd7a4d','#ffda43','#91ff5b','#44ffda','#02c5ff','#a758ff'),.96);
       S('M0 26Q64 66 212 6',goldSilk,1.15,.9);
       for(const [x,y,r] of [[37,29,4],[106,20,3],[122,29,2],[150,21,5],[171,25,1.8],[91,34,2]]){
         spark(x,y,r,w)
       }
     });
     oval(537,32,43,43,R(537,32,42,'#ffe562','#ffb03f81','#ffaf1000'));
     ring(537,32,23,23,'#ffe1a1',1.2,.93);
     oval(537,32,16,16,V('#fffefa','#fffaad','#ffce44','#ff9d31'));
     P('M75 16A17 17 0 1 0 90 36A16 16 0 0 1 75 16Z',warm);
     ends(()=>{
       P('M0 42Q83 59 131 42T233 52L281 65H0Z',L(22,47,223,56,'#4d69ff','#32e4ff','#1cddd3','#457afc','#a747ed','#f35dfb'));
       P('M0 53Q20 32 53 46T133 51T197 57Q144 53 122 65H0Z',D('#08093e','#5321a0','#1d67db'));
       S('M0 50Q21 34 54 47T133 51T197 57',L(0,50,185,50,'#6e9cff',w,'#79fff3','#dffefe'),3);
       P('M0 55Q23 39 54 55Q32 50 0 62Z M103 62Q146 49 181 59Z','#77efff');
       P('M82 63C107 60 127 27 152 42Q143 40 146 47Q129 41 124 55L142 48L127 62Z',D('#4d41df','#3447ac','#10eeff'));
       P('M87 62Q126 25 153 41L146 41L149 45Q141 41 131 46L137 41Q126 41 116 52Z','#d7ffff');
       spark(123,35,2,w);spark(130,32,1.6,w);
     });
     P('M501 45L559 43L536 47L550 48L517 51L532 48Z M524 53L550 52L537 55L549 56L521 57Z',warm);
     glint(82,44,6);glint(522,21,5);glint(476,40,4);
     break;
   }
 }
 function drawQuest(){
   // The first three grades share the quest's hue. Gilding, pearl and the
   // illustrated full-spectrum finale are reserved for the next three.
   const wash=white(c,t===1?.81:.24);
   if(t===1||t===2){
     surface(H(b,c,wash,white(wash,.34),wash,c,b));
     surface(glaze(wash,white(wash,.52),mix(wash,c,.32),b),t===1?.36:.8);
   }else if(t===3||t===4){
     surface(H(a,b,mix(a,b,.52),deep(a,.21),mix(a,b,.5),b,a));
     surface(V(c+'a6',c+'13','#ffffff08',a+'4c',b+'41',c+'8e'));
     if(t===4){
       surface(H('#ffbe2bdb','#fff3a640',a+'00',a+'00',a+'00','#fff3a640','#ffbe2bdb'));
       surface(V('#ffb636d9','#ffdf8700','#ffdd7700','#ffbd35a0'));
     }
   }else{
     // Two AJ: pastel interference through the original pigment with a gilt bevel.
     const pearlColors={
       class:['#39edce','#94efff','#ecd1ff','#ffffba','#55edcb'],
       peak:['#467bff','#afffff','#fffacf','#ffbdab','#8273ff'],
       idol:['#ff5694','#ffcae0','#ffffbc','#eed0ff','#ff67ad'],
       suite:['#db0b34','#ffae73','#fff4de','#ffbfd8','#ea253d'],
       mirror:['#e92664','#d5aeff','#f2fdff','#cdb4ff','#6133b9'],
       author:['#069d8e','#baffdf','#fffbb1','#a4efff','#029979'],
       era:['#217aff','#66eeff','#f2ffff','#ffea73','#ff9b0e'],
       moon:['#6233d4','#c9afff','#fff1fe','#d1ffff','#335cbf']
     };
     surface(L(76,80,522,-10,...pearlColors[id]));
     surface(V('#fff4b2ce','#ffffff28','#ffffff94','#b49afe12','#ffffff21','#ffec91cd'));
     ends(()=>{
       surface(L(106,59,234,5,'#12dbff00','#4feeff99','#ed9aff7f','#fff3ae6a','#ffffff00'));
       P('M92 65L151 7H174L115 65ZM129 65L188 7H194L135 65Z',w,.57);
     },true,compact);
   }
  if(id==='class'){
    // Folded penstrokes. One check cut into the space under each quill.
    ends(()=>{
      P('M0 0H126Q49 16 18 72H0Z',D(a,b,c),.94);
      P('M0 26Q59 94 155 23Q118 71 53 73H0Z',D(a,b,c));
      P('M0 63Q57 17 129 8Q82 24 59 58L39 41 65 66 0 71Z',D(b,c,w),.98);
      if(t>=2)P('M0 5Q40 14 64 58Q41 36 0 38Z',D(c,w,b),.9);
      if(rich)P('M64 66Q105 65 164 46Q131 67 82 73Z',D(a,c,w));
      P('M18 26Q42 30 62 45Q85 16 169 7Q123 18 99 33L107 25Q91 32 57 63Q35 33 18 26Z',t>=4?V(c,w,w,'#dbffff'):w);
      if(t>=2)P('M57 63Q95 23 169 7Q109 34 98 50L105 39Q79 62 57 63Z',t>=4?goldSilk:D(c,w,c));
      if(high)P('M4 10Q34 16 58 55Q39 39 4 32Z',goldSilk);
      if(t>=4)flare(94,32,6.9)
    });
  }
  if(id==='peak'){
    const sky=t>=4?D(white(c,.4),b,a):D(c,b,white(c,.42));
    ends(i=>{
      P('M0 38L38 13 86 54 145 28 220 73H0Z',sky,.5);
      if(rich)P('M12 68L85 10 143 52 166 36 224 72Z',L(38,0,162,58,b,c,w),.66);
      P('M0 45L62 10 149 67 0 79Z',D(a,b,c));
      P('M62 10L48 44 107 71 169 72Z',L(50,10,119,67,w,c,b));
      P('M5 45L62 10 116 45 66 25 53 35 53 28Z',t>=4?goldSilk:w);
      P('M-2 67L33 40 94 68Z',D(b,c,a));
      if(t>=2)P('M28 70L125 26 178 62 127 42 75 72Z',D(white(c,.6),c,w));
      if(rich)P('M0 67L128 27 183 64 130 36 58 74Z',t>=4?warm:w,.94);
      if(high)P('M88 2Q149 12 196 45Q144 18 115 20Z',D(w,c,w),.7);
      if(rich&&i)oval(111,23,8.4/(breadth*.91),8.4,high?'#ffec95':w);
      if(rich)flare(60,15,6)
    },false,Math.min(1,breadth)*.91)
  }
  if(id==='idol'){
    ends(i=>{
      P('M0 0H175Q87 17 54 73H0Z',D(a,b,c));
      P('M0 44C78 89 120 -6 195 3Q157 5 131 33Q90 75 0 75Z',V(w,c,b),.88);
      if(high)P('M0 69C90 82 107 10 173 11Q123 18 100 49Q78 71 0 77Z',goldSilk);
      if(t>=2){petal(112,43,.85,.52,t>=4?c:b);petal(148,46,1.79,.32,high?hot:b)}
      if(rich)flower(37,68,.02,.69,t>=4?warm:base,white(c,.6));
      flower(56,23,.22,1.0,w,high?'#eca42a':b);
      if(rich)flare(84,44,6);
    },true);
  }
  if(id==='suite'){
    // Three scalloped folds share the theatrical red ground.
    ends(()=>{
      P('M0 0H180Q91 63 0 80Z',D(a,b,c),.7);
      for(let j=0;j<Math.min(t,3);j++)at(84-j*35,0,1,0,()=>{
        P('M-93 0H59Q28 60 -77 72Z',L(-27,10,44,67,a,b,c,b,a));
        P('M59 0Q15 60 -77 72Q18 65 73 0Z',t>=4?goldSilk:D(c,w,c));
      });
      P('M0 9Q70 22 0 68L24 43 0 34Z',D(c,b,a),.65);
      if(t>=2)P('M0 35C26 72 94 73 144 43Q97 86 11 70Z',t>=4?warm:reflect);
      if(high){P('M0 9H195C127 12 105 20 77 36L110 10Z',goldSilk);spark(154,37,6.4,hot)}
      if(rich)flare(112,35,6.8)
    });
  }
  if(id==='mirror'){
    const inks=t>=4?['#ff3875','#912cfc','#171736']:[white(c,.18),b,a];
    ends(()=>{
      for(let j=0;j<Math.min(t,3);j++){
        const color=inks[j];
        at(j*37-3,0,1,0,()=>{
          P('M0 66L45 4H104L51 67Z',L(21,24,65,65,white(color,.39),color,deep(color,.48)));
          P('M0 67L46 5 64 38Z',L(23,22,67,45,w,color),.86);
          P('M46 5L86 5 64 38Z',L(39,5,74,28,color,white(color,.22)));
          P('M64 38L89 5 67 56 26 70Z',L(33,47,69,65,w,color),.64);
          if(high&&j<2)P('M47 5H57L-1 72H-10Z',goldSilk);
          else P('M45 4H50L1 69H-5Z',w,.73)
        })
      }
      if(rich){P('M50 54L153 6H190L67 46Z',w,.63);flare(115,33,6)}
    },true,.9*breadth);
  }
  if(id==='author'){
    ends(()=>{
      P('M0 72V0H156C62 11 129 77 0 72Z',D(a,b,c),.88);
      P('M0 72V50Q46 -5 155 7Q83 15 72 43L81 39Q42 73 0 72Z',D(b,c,w));
      P('M0 68Q40 8 151 7C61 9 104 35 0 68Z',t>=4?goldSilk:w,.97);
      if(t>=2)P('M0 22Q31 72 149 45Q42 87 0 49Z',D(c,b,a),.9);
      if(t>=2)trajectory('M0 32C60 101 118 17 156 24',L(78,41,157,30,high?hot:w,high?hot:w,(high?hot:w)+'00'),1.9,5.5,3,.93);
      if(high)P('M8 68Q114 53 132 15Q105 61 59 69Z',warm);
      if(t>=4)flare(120,41,7)
    },true);
    const note=t>=4?warm:t===3?w:a;
    const beam='M45 48V23L76 15V41H71V24L50 30V48Z';
    if(rich)S(beam,a,3.2);
    P(beam,note);
    for(const [x,y] of [[40,48],[66,41]]){
      if(rich)oval(x,y,10.6,7.6,a,1,-.36);
      oval(x,y,9,6,note,1,-.36);
    }
  }
  if(id==='era'){
    ends(()=>{
      P('M0 0H116L60 74H0Z',D(a,b,c));
      P('M0 0L78 0 104 36 72 70 10 70 46 36Z',L(19,3,99,63,b,c,b));
      P('M20 0H58L93 36H51Z',D(c,w,b));
      P('M20 70H58L93 36H51Z',D(w,c,a));
      if(t>=2)P('M78 0H96L132 36 96 72 78 72 114 36Z',t>=4?goldSilk:w);
      if(rich)P('M112 0H138L173 36 138 72 112 72 146 36Z',V(c,b,c));
      if(t>=4){P('M5 29H54L76 36 54 42H5Z',d);flare(122,36,6)}
    },false,breadth*.9)
  }
  if(id==='moon'){
    ends(i=>{
      P('M0 2H145Q65 37 145 71H0Z',D(a,b,c));
      if(t>=2)P('M61 0C18 21 18 51 61 72H27Q-23 35 27 0Z',V(c,b,c),.75);
      P('M113 -2C43 12 58 72 157 72C86 54 87 14 155 0Z',high?V('#fff6b5',w,'#ffc539','#fff4a9'):V(w,white(c,.47),w));
      if(rich)P('M61 0Q16 41 82 72H64Q2 35 50 0Z',t>=4?warm:c);
      if(high)P('M0 61C97 80 139 -6 202 7Q164 8 138 32C92 74 49 76 0 68Z',D(c,w,c),.68);
      if(t>=2)spark(132,34,7,high?hot:t>=3?w:a);
      if(t>=4)flare(64,49,7)
    },true);
    if(rich)ends(()=>S('M0 52Q25 37 68 52T171 56',t>=4?warm:c,3.5,.82),false,compact);
  }
 }
 function drawStandardFace(){
  undercoat();
  if(number){
    const x1=number.length===4?87:71;
    const inset=Math.max(.79,Math.min(1,compact));
    shift=6;nameWidth=608-2*157*inset;
    if(id==='first50'){
      ends(i=>{
        // The score opens out from two lapis-blue shells into the spectrum.
        P('M0 0H186Q125 26 173 72H0Z',D('#07153f','#1721a1','#640cb4','#11dfff'));
        P('M0 0H138L89 32L24 11L114 50L0 72Z',D('#001647','#155ff4','#42efff'),.55);
        P('M0 71L100 46L142 8L98 72Z',D('#240a70','#f51995','#4703cb'),.6);
        P('M44 72C126 62 107 7 193 3C148 13 178 56 84 72Z',D('#ed2177','#ff51bb','#972aff','#00e4ff'));
        P('M65 71Q122 49 121 25Q118 54 196 68Q147 70 117 53L91 70Z',warm);
        P('M86 67C148 50 128 2 209 5C127 14 167 57 86 67Z',goldSilk);
        P('M105 69C142 50 140 9 187 10C142 31 164 56 105 69Z',D('#07befe',w,'#b77aff'));
        P('M95 3L155 9Q113 28 95 3Z',goldSilk);
        P('M124 15L149 11L119 25Z',w);
        if(!small){
          spark(88,15,2.4,w);spark(112,28,3.2,'#9effff');spark(44,56,2.4,w);
        }
        flare(136,43,6.5);
        if(i)trajectory('M-2 44C51 3 86 75 172 28','#b6f8ff',small?1.7:1.2,4.9,5,.73);
      },false,inset);
      at(608-77*inset,35,inset*.96,0,()=>{
        const notes='M-18 -16L27 -24V8C27 19 5 23 5 13C5 6 14 3 21 5V-11L-12 -5V16C-12 26 -35 31 -35 20C-35 13 -26 10 -18 12Z';
        S(notes,'#27105e',4);
        P(notes,L(0,-24,0,24,'#ffcf38',w,'#ffef77','#ffad0a','#fffaca','#ffcd3c'));
        flare(24,-20,6);
      },.87);
    }else if(id==='first100'){
      ends(i=>{
        const x=i?72:49, radius=i?64:88;
        oval(x,36,radius+6,radius+6,warm);
        oval(x,36,radius,radius,D('#141338','#4d1341','#18072e','#6f193f'));
        for(let j=1;j<5;j++)ring(x,36,radius-j*5,radius-j*5,white(c,.36),1.3,.42);
        P('M65 35L106 -2H124L65 40 20 71H10Z',D(c,w,d),.26);
        if(i){
          oval(x,36,28,28,warm);
          oval(x,36,24,24,V('#ff8c7b','#e33563','#9d0d62'));
          oval(x,36,9,9,warm);oval(x,36,4.5,4.5,a);
          flare(95,24,5.6);
        }
        P('M129 72Q176 34 133 0H142Q188 36 139 72Z',goldSilk);
      },false,inset);
    }else if(id==='first200'){
      ends(i=>{
        P('M0 0H177L120 73H0Z',L(34,30,144,64,a,b,c));
        P('M0 0H91L160 0 110 67H0Z',L(18,20,162,30,deep(a,.44),a,b));
        P('M144 3H164L109 68H101Z',goldSilk);
        if(i){
         ring(77,33,23,23,goldSilk,2);
         ring(77,33,27,27,'#87f7ff',1.5,.85);
         S('M-3 11L42 42 79 32 133 57',w,1.4,.85);
         at(77,33,1,.3,()=>{
           P('M0 -36L7 -6 39 0 6 5 0 35 -6 6 -39 0 -6 -5Z',L(-14,-18,29,17,w,d,w));
           P('M0 -36L0 0 -7 -6M39 0H0L6 5M0 35V0L-6 6M-39 0H0L-6 -5',L(0,-35,0,30,c,w,b))
         });
         spark(41,42,4,w);flare(24,27,4.5)
        }
      },true,inset)
    }else if(id==='first500'){
      ends(i=>{
        P('M-5 10L189 -3 117 65H0Z',D(a,b,c));
        P('M-5 0H190L98 68H0Z',D(a,base,accent));
        if(!i)P('M0 0H141L100 68H0Z',a,.58);
        P('M175 0L192 0 88 72H58Z',w,.7);
        if(i){
          P('M21 0L148 72H118L77 73Z',D(d,w,b),.76);
          P('M76 67L48 22 61 18 83 60ZM108 68L109 12 120 13 116 66Z',V(w,d,w));
          flare(53,21,7)
        }
      },true,inset)
    }else{
      ends(i=>{
        P('M0 68V0H150Q62 6 28 37Q94 44 166 25Q100 76 0 68Z',D(a,b,c));
        P('M0 61C44 20 77 53 147 37Q125 69 8 72Z',D(a,c,b));
        P('M-3 73C61 24 106 81 178 26Q148 76 0 78Z',D(w,c,b));
        if(i){
          P('M0 0H159Q110 48 18 43L0 36Z',D(a,b,c));
          fluke(77,31,1.06,.19,w,c);
          P('M0 68C57 50 98 72 157 46Q97 78 0 68Z',w)
        }else{
          P('M0 1H165Q128 59 0 67Z',D(deep(a,.24),a,b))
        }
      },false,inset)
    }
    // Integrate the cohort directly into the enamel. The digits are not a rank.
    at(x1*inset,36,inset,-.001,()=>{
      g.textAlign='center';g.textBaseline='alphabetic';g.transform(1,0,-.14,1,0,0);
      if('letterSpacing'in g)g.letterSpacing='1px';
      let fs=number.length===4?36:39;
      const set=()=>g.font='900 '+fs+'px "Arial Black","Roboto Condensed","Segoe UI",sans-serif';set();
      const allowed=number.length===4?106:93;if(g.measureText(number).width>allowed){fs*=allowed/g.measureText(number).width;set()}
      const m=g.measureText(number);const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      g.fillStyle=L(0,-17,0,17,w,high?'#ffef9d':'#f5fcff',w,high?'#ffb635':white(c,.42),w);
      if(high){
        g.lineWidth=3;
        g.strokeStyle=deep(a,.44);
        g.strokeText(number,0,y);
      }
      g.shadowColor=deep(a,.46);g.shadowOffsetY=1.7*ch/72;g.shadowBlur=2*cw/608;g.fillText(number,0,y)
    });
  }
  if(id==='rating'||id==='max'){
    // Refraction, graded by the direction of the spectral arc.
    ends(()=>{
      const rainbow=['#ff3e77','#ff8d35','#ffdf27','#4ee77b','#29ddff','#516dff','#ac57fa'];
      if(id==='rating'){
        P('M0 0H177L103 70H0Z',D(a,b,c));
        rainbow.forEach((col,i)=>P('M0 '+(i*11-1)+'L165 29 0 '+(i*11+12)+'Z',col));
        P('M97 9L140 68H48Z',L(47,48,124,18,'#bdfeff','#ffffffaa','#7bf9fc','#a97efd'),.9);
        P('M98 9L100 46 140 68Z',L(93,17,129,72,w,'#4b56eb'),.78);
        P('M0 0L145 61 0 22Z',w,.34);flare(144,29,9);
      }else{
        P('M0 0H86L176 36 93 74H0Z',D('#281e83',b,c));
        P('M0 0L102 0 163 36 102 74 0 74 95 36Z',prismatic);
        P('M0 -8L102 29 163 36 98 41 0 80 75 37Z',D(a,b,a));
        P('M0 21L170 36 0 51 59 36Z',goldSilk);
        P('M22 0H41L85 36 41 72H22L70 36Z',w,.73);flare(166,36,10);
      }
    },id==='rating',.94*compact);
  }
  if(id==='op'){
    ends(()=>{
      P('M0 73V0H125Q61 36 139 72Z',D(a,b,c));
      ring(9,85,104,89,w,5,.91);
      for(let j=0;j<7;j++){
        at(6,88,1,-.05+j*.211,()=>box(-3,-90,6,j===6?28:15,j===6?d:c))
      }
      P('M-14 62L148 15 22 66Z',D(a,d,w));
      P('M0 58L148 15 0 51Z',w);flare(137,18,6)
    },true,compact)
  }
  if(id==='combo'){
    ends(()=>{
      P('M0 6H112L58 69H0Z',D(a,b,c));
      for(let i=0;i<3;i++){
        ring(8+47*i,39-i*4,38,17,a,12,.56,-.36);
        ring(8+47*i,37-i*4,38,17,warm,9.7,1,-.36);
      }
      P('M15 70Q74 32 165 22Q98 39 89 65Z',D(c,w,b),.43);
      flare(99,18,7)
    },true,compact)
  }
  if(id==='justice'){
    ends(()=>{
      P('M0 72V1H154L93 72Z',D(b,c,b));
      P('M0 0L136 37 12 73H0Z',V(w,c,w));
      P('M0 4L168 33 0 65 104 35Z',D(b,c,w));
      P('M54 7L88 36 54 67 25 36Z',V(w,c,b));
      P('M54 7L87 36 57 50Z',w);
      P('M96 8L127 35 95 62 113 34Z',goldSilk);
      spark(145,35,10,warm);flare(61,18,7)
    },false,compact)
  }
  if(id==='clear'){
    ends(()=>{
      for(let i=0;i<6;i++)at(20+i*18,0,1,.34,()=>{
        box(0,-12,15,99,L(0,0,16,54,w,[d,'#ffaf40','#fff54b','#44febb',c,'#ac88ff'][i],w))
      });
      P('M-4 24L179 52 0 38Z',w,.78);flare(134,43,6)
    },true,compact);
  }
  if(id==='level'||id==='cup'){
    ends(()=>{
      P('M0 0H158Q75 16 53 71H0Z',D(a,b,c));
      P('M0 5H156Q114 19 151 68H0Z',D(a,b,a),.86);
      P('M0 58Q83 78 166 26Q117 67 27 69Z',goldSilk);
      for(let j=0;j<5;j++){
        let u=39+22*j;
        at(u,61-.0021*(u-32)**2,1-j*.056,-.08-j*.1,()=>{
          P('M0 0Q-23 -6 -23 -25Q-5 -22 0 0Z',L(-23,-22,1,-1,w,'#f9b32a','#ffeb88'));
          P('M0 0Q-18 18 -29 10Q-19 1 0 0Z',L(-21,17,1,-1,'#f99e15','#fff8a6',w))
        })
      }
      if(id==='cup'){
        P('M28 2L55 29 80 14 102 24 125 2Z',warm);
        spark(79,30,6.8,w)
      }else{P('M0 26L137 11 161 0 0 13Z',goldSilk)}
      flare(139,40,6.7)
    },false,compact);
  }
  if(id==='return'){
    // The horizon splits open like a paper fan.
    ends(()=>{
      P('M0 0H132L35 72H0Z',D(b,c,d));
      oval(50,48,32,32,V('#fff197',w,'#fff3ba'));
      P('M-9 49C66 21 92 70 171 38Q124 85 0 67Z',D(d,b,c));
      P('M-5 52Q50 31 111 53Q55 38 5 59Z',w);
      P('M12 67C70 37 105 74 173 47Q116 82 0 67Z',D(w,c,w));
      spark(99,23,6,w);
    },false,compact*.91)
  }
  if(id==='rescue'){
    ends(()=>{
      for(let i=0;i<3;i++)ring(-4,36,56+i*39,55+i*33,L(15,3,104,53,w,c,b),i?4:11,.93);
      P('M-4 67L163 24 0 39Z',L(49,37,169,15,c+'11',c,w));
      P('M-6 67L164 24 43 61Z',D(b,c,w));
      oval(99,41,6,6,w);flare(99,41,7)
    },true,compact)
  }
  if(id==='password'){
    ends(i=>{
      P('M0 -2L97 0 164 36 94 72H0Z',D(a,b,c));
      P('M3 71V0H126Q37 33 126 72Z',D(c,b,a));
      P('M13 66L19 4H97Q39 18 75 38L49 66Z',D(a,c,b),.86);
      P('M16 72L53 39C33 11 96 -4 82 35L151 70 76 70 65 41 58 71Z',L(16,7,86,63,d,w,'#fff2b0',d));
      P('M71 37L172 60 106 62Z',w,.38);flare(82,38,6)
    },false,compact*.89)
  }
  if(id==='one'||id==='miss'){
    ends(i=>{
      P('M0 0H158L107 72H0Z',D(a,b,c));
      if(id==='miss'){
        P('M0 8L90 22 52 48 132 62 0 59Z',D(c,b,a));
        P('M50 0L128 17 82 42 156 70 43 45 81 19Z',w);
        P('M42 0L61 4 96 23 58 44 108 68 32 47 65 21Z',V(d,w,c));
      }else{
        P('M67 70L105 1H136L98 70Z',D(c,w,w));
        P('M104 70L151 1H160L116 70Z',D(d,c,w));
        if(i)at(58,36,-1,0,()=>P('M-22 -7L-2 -21H12V21H-1V-8L-16 3Z',w),1);
        else P('M16 30H35V15H48V30H66V42H48V58H35V42H16Z',w)
      }
    },id==='miss',.83*compact);
  }
  if(id==='million'){
    ends(()=>{
      P('M0 0H128Q89 32 120 72H0Z',D(a,b,c));
      for(let j=0;j<3;j++){
        ring(24+j*43,36,27,42,white(c,.66),11,1,.41);
        ring(26+j*43,36,27,42,warm,7,1,.41)
      }
      flare(102,47,7)
    },true,.91*compact);
  }
  if(id==='again'){
    ends(()=>{
      P('M0 -2H115L52 72H0Z',D(a,b,c));
      P('M-6 8Q65 3 82 28Q144 69 154 33C149 12 128 24 96 48L56 77 21 72C94 46 97 7 149 12C201 24 158 89 104 57Q19 9 -7 31Z',D(w,c,b));
      P('M0 72Q44 70 139 20L113 18 156 8 134 42 137 28 48 74Z',w)
    },true,.86*compact)
  }
  if(id==='night'){
    ends(i=>{
      P('M0 70V0H126Q69 30 170 77Z',D(a,b,c));
      if(!i)P('M111 6C6 0 60 94 137 41Q67 65 111 6Z',V('#fff48b',w,'#ffd36a'));
      else{spark(68,37,23,reflect);spark(99,21,8,hot);spark(42,52,6,w)}
      P('M0 57Q58 27 170 68Q72 42 0 76Z',D(c,b,w),.87);
      flare(130,34,5)
    },false,compact)
  }
  if(id==='palin'){
    ends(()=>{
      P('M0 35L52 -6 99 36 54 76Z',D(b,c,d));
      P('M65 36L111 -8 156 36 110 80Z',D(d,b,c));
      P('M76 26L110 7 94 36 110 65 76 45 49 68 64 36 49 10Z',w);
      spark(121,36,9,c)
    },true,compact*.9)
  }
  if(id==='dev'){
    ends(()=>{
      P('M0 9L127 0 54 71H0Z',D(a,b,c));
      P('M0 71Q53 39 162 48Q77 26 0 35Z',D(c,b,w));
      fluke(66,35,1.17,.17,w,c);
      P('M0 68Q50 33 180 40Q83 40 66 68Z',D(b,c,w));
      P('M0 73Q70 36 155 43Q82 45 28 70Z',goldSilk);
      P('M113 68L147 5 162 5 128 68Z',L(108,30,179,43,c,w,c))
    },false,compact)
  }
  if(id==='beta'){
    ends(()=>{
      P('M0 -3H129L61 36 129 75H0Z',D(a,b,c));
      P('M46 2L118 36 46 73Z',D(w,c,d));
      P('M81 2L154 36 81 73 110 36Z',D(b,d,c));
      P('M0 8L39 35 0 64Z',V(w,c,d));
      flare(123,34,6)
    },false,compact*.88)
  }
  if(id==='data'){
    ends(()=>{
      for(let j=0;j<5;j++)at(3+23*j,42+10*Math.cos(j*1.21),1,.3,()=>{
        box(0,-51,20,76,V(b,c,w));box(0,-12,20,8,w);box(0,0,20,10,b)
      })
      P('M0 71Q42 34 96 32Q145 28 185 59Q121 19 63 53L47 70Z',D(w,c,b))
    },true,.9*compact);
  }
  if(id==='bug'){
    ends(()=>{
      P('M-4 73V0H99L132 77Z',D(a,b,c));
      P('M0 47H34V24H56V52H75V32H126V72H0Z',b,.7);
      P('M24 59V35H44V18H63V32H80V18H99V35H117V59H97V46H80V60H61V46H43V59Z',w);
      P('M0 6H32V25H0ZM121 27H141V46H121Z',d);
    },true,compact*.83)
  }



 }
 clip(face,()=>{
  if(finale)drawFinale();
  else if(course)drawQuest();
  else drawStandardFace();
  surface(film,dark?.7:.56);
  if((rich||number) && sweep){
    const x=phase*868-130;
    if(ultimate||finale){
      surface(L(x-125,0,x+120,72,'#70fffb00','#58faff65','#ffffff00','#fff79d44','#f15aff52','#fc7aff00'));
      if(x>16 && x<592)flare(x,15+40*Math.sin(phase*Math.PI)**2,8);
    }
    surface(L(x-48,8,x+47,63,'#ffffff00','#ffffff11','#ffffff68','#ffffff09','#ffffff20','#ffffff00'),.83)
  }
 });
 if(finale){
   clip(band,()=>{
       S(boundary(5.45),warm,1.9);
       S(face,finale.shadow?'#ffeb9d':w,1.55,.96);
       ends(()=>{
         P('M32 6H197L148 12H83Z M74 66H228L186 60H133Z',goldSilk,.89);
         flare(150,10,small?4.8:6);
       },true,1);
   });
 }else if(course && pearl){
   S(face,w,1.35,.94);
 }else if(rich && !course){
   clip(band,()=>{
     if(ultimate) {
       // Alternating polished faces along the top and bottom rails.
       S(boundary(5.3),warm,2);
       S(face,'#fff9cd',1.7);
       ends(()=>{
         P('M4 3H204L130 11H79L54 18L27 12L8 36Z',goldSilk);
         P('M23 6H110L65 12H33Z',D('#5a093c','#ed4adb','#790fff','#00e1fe'));
         P('M96 7L143 6L181 10L145 15Z',warm);
         P('M0 78H205L167 63L108 61L79 55L36 63L8 37Z',goldSilk);
         P('M24 66L75 58L124 67Z',D('#0a2073','#14e9fa','#6e46fa','#ffa5ff'));
         flare(133,10,8);
         flare(187,62,small?5:7);
       },false,1);
     } else if(high)ends(()=>{
       P('M2 0H153L99 10H27L4 27Z',goldSilk);
       P('M0 73H151L122 62H19L0 47Z',L(23,68,122,62,'#ffb126',w,'#e98a1b','#fff8c0'));
       if(top)P('M0 23L18 7 34 8 11 36 34 65 21 65 0 46Z',V('#ffe450',w,'#ef8a05','#fff6a4'));
     },false,1);
     if(t===3||t===4)S(face,t===3?'#ffffffdf':'#ffffff78',1.4);
     if(high && !ultimate)ends(()=>{flare(139,11,7.9);if(!small&&top)spark(152,56,2.6,'#fff5c6')},true,1)
   })
 }
 if(label){
    const sans='"Noto Sans SC","Source Han Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
    const serif='"Noto Serif SC","Source Han Serif SC","Songti SC","Microsoft YaHei",serif';
    const family=classic?serif:sans,wt=classic?900:850;
    let size=letterSize+(small?1:0),space=chars<=4?4.3:chars<=6?2.45:chars<9?1.3:.1;
    const prepare=()=>{g.font=wt+' '+size+'px '+family;if('letterSpacing'in g)g.letterSpacing=space+'px'};
    g.textAlign='center';g.textBaseline='alphabetic';prepare();
    if(g.measureText(label).width>nameWidth){space=0;prepare();size*=Math.min(1,nameWidth/g.measureText(label).width);prepare()}
    const m=g.measureText(label),x=304+shift+('letterSpacing'in g?space/2:0),y=36+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    const fill=finale
      ? V(finale.ink[0],[.29,finale.ink[0]],[.47,finale.shadow?w:finale.ink[0]],[.52,finale.ink[1]],[.79,finale.ink[2]],finale.ink[1])
      : course
      ? t===4?V('#ffe78c','#fffedd',[.46,w],[.53,'#ffce5c'],'#ffffcf')
      : t===3?V(w,w,white(c,.72)):deep(a,.24)
      : ultimate
      ? V('#091268',[.25,'#5121a6'],[.47,'#541966'],[.51,'#15052f'],[.75,'#2c0b4d'],'#931259')
      : top?V('#ffe7a9',[.27,'#fffade'],[.48,'#fffefd'],[.52,'#ffda72'],[.77,'#fff7d5'],'#fff4bc'):
      dark?V(white(c,.4),w,[.48,w],[.52,white(c,.68)],w,'#c2edff'):
      V(deep(a,.09),deep(a,.18),[.49,deep(a,.26)],[.53,deep(a,.7)],deep(a,.55));
    g.shadowColor=dark?'#040828c9':'#ffffffed';g.shadowOffsetY=ch*(dark?.024:.022);g.shadowBlur=dark?cw*.0044:0;

    if(lean)g.transform(1,0,lean,1,-36*lean,0);
    if(finale){
      g.shadowColor=finale.shadow||'#fff8ef';
      g.shadowBlur=finale.shadow?cw*.003:0;
      g.lineWidth=Math.min(small?3:3.6,size*.11);
      g.strokeStyle=finale.shadow||'#fffef4';
      g.strokeText(label,x,y);g.shadowColor='transparent';
    }else if(course){
      g.shadowColor='transparent';
      g.lineWidth=Math.min(size*.095,pearl?2.7:1.85);
      g.strokeStyle=litType?deep(a,.62):pearl?'#ffffffec':'#ffffff99';
      g.strokeText(label,x,y);
    }else if(ultimate){
      g.lineWidth=Math.min(small?3.4:4.2,size*.12);
      g.strokeStyle=V('#ffbf28',w,[.52,'#ffffe1'],'#ffdf60','#fff9ae');
      g.strokeText(label,x,y);
      g.shadowColor='transparent';
    }
    if(course && classic){
      // Preserve the fine horizontal strokes in a 32px high slot.
      g.lineWidth=(finale?(small?1.06:.69):(small?.90:.63))*(chars>=8?.5:1);
      g.strokeStyle=fill;g.strokeText(label,x,y);
    }
    g.fillStyle=fill;g.fillText(label,x,y)
 }
 g.restore();



  if(canvas.setAttribute) {canvas.setAttribute('role','img');canvas.setAttribute('aria-label',[label,number,item.tiers>1?ranks[tier-1]:''].filter(Boolean).join(' '))}
  return canvas
}

// ---------------------------------------------------------------------------
// Ported verbatim from deepchuni-title-studio.html (5 styles × 6 tiers, 600×88)
// ---------------------------------------------------------------------------
const XMAS_TIERS = [
  { tier: 1, rank: 'S',    finish: '浅霜清釉', rule: '三谱各达 975,000 分' },
  { tier: 2, rank: 'SS',   finish: '本色珐琅', rule: '三谱各达 1,000,000 分' },
  { tier: 3, rank: 'SSS',  finish: '深邃琉璃', rule: '三谱各达 1,007,500 分' },
  { tier: 4, rank: 'SSS+', finish: '鎏金御境', rule: '三谱各达 1,009,000 分' },
  { tier: 5, rank: '2 AJ', finish: '珠光贝母', rule: '三谱均达 SSS+，其中至少两谱 AJ' },
  { tier: 6, rank: '全 AJ', finish: '殿堂虹彩', rule: '三谱均达 SSS+，且全部 AJ' }
];

const XMAS_STYLES = [
  {
    id: 'prism-snow',
    name: '星穹雪晶',
    en: 'Prism Noel',
    archTag: '八角建筑切角 · 冰晶折射',
    summary: '最贴近 CHUNITHM 高阶机台的清透绚丽款：银白微虹切角框架，冰蓝→淡紫→樱雪虹光底面与精雕六瓣冰晶雪花。',
    serif: false,
    dot: '#2ec5ff',
    frameShape: 'chamfer',
    cut: 13,
    edge: '#0b2247',
    ink: '#0d3168',
    base: '#1979d4',
    light: '#5ce4ff',
    accent: '#ffa2d7',
    foil: '#6ff6ff',
    trim: '#9a7bff',
    finaleInk: ['#252778', '#081242', '#35227a'],
    pearlStops: ['#4edaff', '#bcefff', '#eed6ff', '#ffe2f2', '#70e2ff'],
    names: ['初雪降落时', '橱窗里的雪花球', '冰晶折射的圣夜', '星穹降雪时刻', '琉璃雪殿的回响', '圣夜星穹·万晶同辉']
  },
  {
    id: 'rosegold-bell',
    name: '瑰金圣钟',
    en: 'Rose-Gold Carillon',
    archTag: '双阶圆弧拱框 · 星盘颂钟',
    summary: '高雅华丽的限定课题款：香槟金与玫瑰金拉丝双阶弧框，左右嵌入精细黄铜星盘弧线、圣钟丝带与四芒伯利恒星。',
    serif: true,
    dot: '#e39a52',
    frameShape: 'arch',
    radius: 25,
    edge: '#3d191f',
    ink: '#5e231c',
    base: '#c76f3a',
    light: '#ffd08f',
    accent: '#ff96a8',
    foil: '#ffe29c',
    trim: '#f0868b',
    finaleInk: ['#fffde8', '#ffd872', '#fff7cc'],
    finaleDarkText: true,
    pearlStops: ['#f2a57a', '#ffebd2', '#fff9dc', '#ffd8df', '#e59a6e'],
    names: ['晚风里的铃铛', '金色丝带系礼盒', '烛火映照圣堂', '瑰金星盘报佳音', '子夜十二声圣钟', '伯利恒星·圣颂终章']
  },
  {
    id: 'mithril-pine',
    name: '秘银冬松',
    en: 'Mithril Solstice',
    archTag: '锐利斜切翼框 · 寒松晶格',
    summary: '高冷凌厉的技术/高难课题款：秘银钛金斜切锋刃框，深海蓝→极光青→冰白水晶核，配覆雪松枝、晶格暗纹与冰羽双翼。',
    serif: false,
    dot: '#1ed4c8',
    frameShape: 'slant',
    slant: 20,
    edge: '#071b30',
    ink: '#07344f',
    base: '#0c6b8e',
    light: '#3be8e0',
    accent: '#b8f7ff',
    foil: '#4ffef0',
    trim: '#4b86ff',
    finaleInk: ['#0b3c6e', '#041436', '#0d4e78'],
    pearlStops: ['#20b5d6', '#98f5ff', '#eefeff', '#c8e4ff', '#2694d1'],
    names: ['踏雪入冬林', '松枝上的银霜', '寒夜极渊松影', '秘银雪脊行者', '冻星划破极夜', '冬至秘银·霜刃绝巅']
  },
  {
    id: 'crimson-holly',
    name: '绯曜碎晶',
    en: 'Crimson Holly',
    archTag: '黑曜尖锋切角 · 冬青碎晶',
    summary: '魔王曲与极限挑战专属款：黑曜金镶边与锋利双凹切角，绯红→炽橙→玫瑰金宝石碎晶折面，配冬青红果与克制壁炉余烬。',
    serif: true,
    dot: '#e32b50',
    frameShape: 'shard',
    cut: 15,
    edge: '#240510',
    ink: '#54091f',
    base: '#b81538',
    light: '#ff6e54',
    accent: '#ffd05e',
    foil: '#ffd258',
    trim: '#ff425e',
    finaleInk: ['#fffde6', '#ffd266', '#fff6bd'],
    finaleDarkText: true,
    pearlStops: ['#dc204c', '#ffad85', '#fff2d8', '#ffc4d6', '#c91b48'],
    names: ['炉火边的新乐谱', '绯红冬青绕门环', '炽夜红绒华尔兹', '绯曜碎晶狂想曲', '红莲圣夜终幕前', '绯曜圣夜·烬火称王']
  },
  {
    id: 'aurora-sleigh',
    name: '极光圣翼',
    en: 'Aurora Nocturne',
    archTag: '无硬框飞翼流光 · 全息传说',
    summary: '殿堂级传说圣诞款：打破硬矩形边界，以晶体羽翼与流光极光绸带构图，呈现通透高饱和全息箔与驯鹿星轨微光。',
    serif: true,
    dot: '#8b68ff',
    frameShape: 'aurora',
    edge: '#161144',
    ink: '#2d1c73',
    base: '#5a39d6',
    light: '#52f2e4',
    accent: '#ff89d2',
    foil: '#84fff3',
    trim: '#f878cf',
    finaleInk: ['#28166b', '#0d0936', '#4a1b78'],
    pearlStops: ['#47d6ff', '#b59cff', '#fff4df', '#ffb8e4', '#5bf5d2'],
    names: ['极夜初现微光', '驯鹿踏过星轨', '极光漫过雪原', '圣夜流光之翼', '全息极夜协奏曲', '极光圣翼·圣夜传说']
  }
];

const XMAS_STYLE_MAP = new Map(XMAS_STYLES.map(s => [s.id, s]));
const xmasByName = new Map();
for (const st of XMAS_STYLES) {
  st.names.forEach((nm, idx) => {
    if (nm && !xmasByName.has(nm)) xmasByName.set(nm, { styleId: st.id, tier: idx + 1 });
  });
}

function mixHex(a, b, r) {
  const t = Math.max(0, Math.min(1, r));
  return '#' + [1, 3, 5].map(i => {
    const va = parseInt(a.slice(i, i + 2), 16);
    const vb = parseInt(b.slice(i, i + 2), 16);
    return Math.round(va * (1 - t) + vb * t).toString(16).padStart(2, '0');
  }).join('');
}

function makeGrad(g, gradObj, stops) {
  stops.forEach((s, i) => {
    if (Array.isArray(s)) gradObj.addColorStop(s[0], s[1]);
    else gradObj.addColorStop(i / Math.max(1, stops.length - 1), s);
  });
  return gradObj;
}

function buildFramePath(style, pad = 0, tier = 6, W = 600) {
  const H = 88, cy = H / 2;
  const p = new Path2D();
  const mx = 10 + pad;
  const my = 7 + pad;
  const x0 = mx, x1 = W - mx, y0 = my, y1 = H - my;

  if (style.frameShape === 'chamfer') {
    const k = Math.max(2, (style.cut || 13) - pad * 0.55 + (tier >= 5 ? 2 : 0));
    const notch = Math.max(0, 5.5 - pad * 0.35);
    p.moveTo(x0 + k, y0);
    p.lineTo(x1 - k, y0);
    p.lineTo(x1, y0 + k);
    p.lineTo(x1, cy - notch);
    p.lineTo(x1 - notch * 0.45, cy);
    p.lineTo(x1, cy + notch);
    p.lineTo(x1, y1 - k);
    p.lineTo(x1 - k, y1);
    p.lineTo(x0 + k, y1);
    p.lineTo(x0, y1 - k);
    p.lineTo(x0, cy + notch);
    p.lineTo(x0 + notch * 0.45, cy);
    p.lineTo(x0, cy - notch);
    p.lineTo(x0, y0 + k);
    p.closePath();
    return p;
  }

  if (style.frameShape === 'arch') {
    const r = Math.max(4, (style.radius || 25) - pad * 0.72);
    const ear = Math.max(0, 4 - pad * 0.25);
    p.moveTo(x0 + r, y0);
    p.lineTo(x1 - r, y0);
    p.quadraticCurveTo(x1 - ear, y0, x1, cy);
    p.quadraticCurveTo(x1 - ear, y1, x1 - r, y1);
    p.lineTo(x0 + r, y1);
    p.quadraticCurveTo(x0 + ear, y1, x0, cy);
    p.quadraticCurveTo(x0 + ear, y0, x0 + r, y0);
    p.closePath();
    return p;
  }

  if (style.frameShape === 'slant') {
    const sl = Math.max(6, (style.slant || 20) * ((cy - y0) / (cy - 7)));
    const ck = Math.max(2, 6 - pad * 0.35);
    p.moveTo(x0 + sl + ck, y0);
    p.lineTo(x1 - ck, y0);
    p.lineTo(x1, y0 + ck);
    p.lineTo(x1 - sl, y1 - ck);
    p.lineTo(x1 - sl - ck, y1);
    p.lineTo(x0 + ck, y1);
    p.lineTo(x0, y1 - ck);
    p.lineTo(x0 + sl, y0 + ck);
    p.closePath();
    return p;
  }

  if (style.frameShape === 'shard') {
    const k = Math.max(3, (style.cut || 15) - pad * 0.55);
    const tip = Math.max(0, 8 - pad * 0.45);
    p.moveTo(x0 + k + 8, y0);
    p.lineTo(x1 - k - 8, y0);
    p.lineTo(x1 - tip, y0 + k * 0.65);
    p.lineTo(x1, cy);
    p.lineTo(x1 - tip, y1 - k * 0.65);
    p.lineTo(x1 - k - 8, y1);
    p.lineTo(x0 + k + 8, y1);
    p.lineTo(x0 + tip, y1 - k * 0.65);
    p.lineTo(x0, cy);
    p.lineTo(x0 + tip, y0 + k * 0.65);
    p.closePath();
    return p;
  }

  const ax0 = 22 + pad, ax1 = W - 22 - pad;
  const wing = Math.max(0, 7 - pad * 0.35);
  const ry = Math.max(8, (y1 - y0) * 0.46);
  p.moveTo(ax0 + 44, y0 + 2.5);
  p.quadraticCurveTo(W / 2, y0 - Math.max(0, 3.2 - pad * 0.28), ax1 - 44, y0 + 2.5);
  p.bezierCurveTo(ax1 - 12, y0 + 5, ax1 - wing * 0.2, cy - ry * 0.42, ax1 + wing * 0.8, cy);
  p.bezierCurveTo(ax1 - wing * 0.2, cy + ry * 0.42, ax1 - 12, y1 - 5, ax1 - 44, y1 - 2.5);
  p.quadraticCurveTo(W / 2, y1 + Math.max(0, 3.2 - pad * 0.28), ax0 + 44, y1 - 2.5);
  p.bezierCurveTo(ax0 + 12, y1 - 5, ax0 + wing * 0.2, cy + ry * 0.42, ax0 - wing * 0.8, cy);
  p.bezierCurveTo(ax0 + wing * 0.2, cy - ry * 0.42, ax0 + 12, y0 + 5, ax0 + 44, y0 + 2.5);
  p.closePath();
  return p;
}

function createDrawHelpers(g, state) {
  const W = state.designW || 600, H = 88;
  const w = '#ffffff', n = '#070b1e';
  const white = (c, r) => mixHex(c, w, r);
  const deep = (c, r) => mixHex(c, n, r);
  const L = (x0, y0, x1, y1, ...cs) => makeGrad(g, g.createLinearGradient(x0, y0, x1, y1), cs);
  const HGrad = (...cs) => L(10, 0, W - 10, 0, ...cs);
  const VGrad = (...cs) => L(0, 8, 0, H - 8, ...cs);
  const DGrad = (...cs) => L(12, 14, 178, 72, ...cs);
  const RGrad = (x, y, r, ...cs) => makeGrad(g, g.createRadialGradient(x, y, 0, x, y, r), cs);

  const alpha = (op, fn) => { const prev = g.globalAlpha; g.globalAlpha *= op; fn(); g.globalAlpha = prev; };
  const F = (p, fill, op = 1) => { g.fillStyle = fill; alpha(op, () => g.fill(p)); return p; };
  const P = (d, fill, op = 1) => F(new Path2D(d), fill, op);
  const S = (d, col, lw = 1.8, op = 1) => { g.strokeStyle = col; g.lineWidth = lw; alpha(op, () => g.stroke(typeof d === 'string' ? new Path2D(d) : d)); };
  const surface = (fill, op = 1) => { g.fillStyle = fill; alpha(op, () => g.fillRect(0, 0, W, H)); };
  const at = (x, y, sx, rot, fn, sy = sx) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); fn(); g.restore(); };
  const clip = (p, fn) => { g.save(); g.clip(typeof p === 'string' ? new Path2D(p) : p); fn(); g.restore(); };
  const oval = (x, y, rx, ry, fill, op = 1, rot = 0) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return F(q, fill, op); };
  const ring = (x, y, rx, ry, col, lw = 1.4, op = 1, rot = 0) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); S(q, col, lw, op); };

  function flare(x, y, r, col = w) {
    oval(x, y, r * 1.9, r * 1.9, RGrad(x, y, r * 1.9, col, col + '66', col + '00'), 0.85);
    at(x, y, r, 0, () => P('M0 -1Q.12 -.12 1.3 0Q.12 .12 0 1Q-.12 .12 -1.3 0Q-.12 -.12 0 -1Z', w));
  }
  function diamond(x, y, r, col = w, op = 1) {
    at(x, y, r, 0, () => P('M0 -1L.68 0 0 1 -.68 0Z', col, op));
  }
  function snowflake(x, y, r, col, lw = 1.6, op = 1) {
    at(x, y, 1, 0, () => {
      for (let i = 0; i < 6; i++) {
        at(0, 0, 1, i * Math.PI / 3, () => {
          S(`M0 0L0 ${-r}`, col, lw, op);
          S(`M${-r * 0.28} ${-r * 0.58}L0 ${-r * 0.42}L${r * 0.28} ${-r * 0.58}`, col, lw * 0.78, op);
          S(`M${-r * 0.2} ${-r * 0.84}L0 ${-r * 0.72}L${r * 0.2} ${-r * 0.84}`, col, lw * 0.65, op);
        });
      }
      oval(0, 0, r * 0.16, r * 0.16, col, op);
    });
  }
  function hollyLeaf(x, y, s, rot, fill, vein) {
    at(x, y, s, rot, () => {
      P('M0 0C6 -10 15 -11 22 -16C18 -6 24 -2 33 0C24 2 18 6 22 16C15 11 6 10 0 0Z', fill);
      S('M2 0L27 0', vein, 1.1, 0.85);
    });
  }
  function ends(fn, mirrorY = false, scale = state.breadth) {
    for (const side of [0, 1]) {
      at(side ? W : 0, side && mirrorY ? H : 0, side ? -scale : scale, 0, () => fn(side), side && mirrorY ? -1 : 1);
    }
  }

  const warmGold = VGrad('#ffb226', [0.22, '#ffec8e'], [0.44, '#fffff4'], [0.52, '#ffa41d'], [0.76, '#fff09c'], '#df8012');
  const roseGold = HGrad('#b45c44', '#ffd0ae', '#fff7eb', '#e88d70', '#ffdbb8', '#fff8ee', '#c76c52', '#ffe0c0', '#b45c44');
  const goldRail = HGrad('#c67916', '#fff0a4', '#ffffff', '#f5b324', '#fffbe4', '#d98916', '#ffea94', '#ffffff', '#c67916');
  const silverRail = HGrad('#92b3d8', '#ffffff', '#7b99be', '#f2faff', '#98b4d8', '#ffffff', '#7595bc', '#edf8ff', '#9ab8dc');
  const obsidianGold = HGrad('#3a151c', '#f5b843', '#fff4be', '#70182a', '#ffca59', '#ffffff', '#631324', '#f7be4c', '#3a151c');
  const glaze = (hi, mid, lo, edge) => VGrad([0, edge], [0.14, hi], [0.42, mid], [0.50, mid], [0.54, lo], [0.78, hi], [1, edge]);
  const film = VGrad('#ffffff42', [0.14, '#ffffff0e'], [0.43, '#ffffff00'], [0.48, '#ffffff22'], [0.52, '#0609281d'], [0.74, '#080b2600'], '#0409291a');

  return {
    W, H, w, n, white, deep, mix: mixHex,
    L, HGrad, VGrad, DGrad, RGrad, alpha, F, P, S, surface, at, clip, oval, ring,
    flare, diamond, snowflake, hollyLeaf, ends,
    warmGold, roseGold, goldRail, silverRail, obsidianGold, glaze, film
  };
}

function drawOuterGlowAndShadow(ctx, state) {
  const { style, tier, enableGlow, helpers: h } = state;
  if (!enableGlow) return;
  const isAurora = style.frameShape === 'aurora';
  ctx.save();
  ctx.shadowColor = isAurora
    ? (tier >= 5 ? 'rgba(92, 62, 214, 0.34)' : 'rgba(30, 38, 92, 0.24)')
    : 'rgba(8, 16, 40, 0.24)';
  ctx.shadowBlur = isAurora ? 10 : 6;
  ctx.shadowOffsetY = 2.4;
  h.F(state.outline, style.edge, 0.96);

  if (tier >= 4 || isAurora) {
    ctx.shadowColor = tier === 6 ? style.foil : (tier >= 4 ? style.light : style.accent);
    ctx.shadowBlur = isAurora ? (tier === 6 ? 14 : 9) : (tier === 6 ? 10 : 6);
    ctx.shadowOffsetY = 0;
    h.F(state.outline, style.edge, 0.55);
  }
  ctx.restore();

  if (isAurora) {
    h.ends(() => {
      const tipCol = tier === 6 ? '#ffe48f' : tier === 4 ? '#ffda7d' : style.foil;
      const midCol = tier >= 5 ? style.accent : (tier >= 3 ? style.base : style.light);
      const edgeStroke = tier >= 5 ? '#30207a' : style.edge;
      const upperOuter = 'M4 24C24 8 62 2 106 9C70 15 44 25 28 38C18 33 10 29 4 24Z';
      const lowerOuter = 'M4 64C24 80 62 86 106 79C70 73 44 63 28 50C18 55 10 59 4 64Z';
      const midBlade = 'M1 44C14 31 36 22 72 21C44 29 30 37 22 44C30 51 44 59 72 67C36 66 14 57 1 44Z';

      const wGrad = h.L(0, 12, 108, 76, tipCol, style.foil, midCol);
      h.P(upperOuter, wGrad, tier >= 4 ? 0.94 : 0.72);
      h.S(upperOuter, edgeStroke, 1.15, tier >= 4 ? 0.65 : 0.42);
      h.P(lowerOuter, wGrad, tier >= 4 ? 0.94 : 0.72);
      h.S(lowerOuter, edgeStroke, 1.15, tier >= 4 ? 0.65 : 0.42);

      if (tier >= 2) {
        const cGrad = h.L(0, 26, 74, 62, h.w, style.foil, style.accent);
        h.P(midBlade, cGrad, tier >= 5 ? 0.92 : 0.74);
        h.S(midBlade, edgeStroke, 1.1, 0.55);
      }
      if (tier >= 5) {
        const crestU = 'M16 10C40 1 78 2 126 10C88 12 58 17 34 26Z';
        const crestL = 'M16 78C40 87 78 86 126 78C88 76 58 71 34 62Z';
        h.P(crestU, tier === 6 ? h.warmGold : h.w, tier === 6 ? 0.88 : 0.68);
        h.S(crestU, edgeStroke, 0.95, 0.45);
        h.P(crestL, tier === 6 ? h.warmGold : h.w, tier === 6 ? 0.88 : 0.68);
        h.S(crestL, edgeStroke, 0.95, 0.45);
      }
    }, false, 1);
  }
}

function drawStyleFinaleBackdrop(ctx, state) {
  const { style, helpers: h } = state;
  const W = state.designW || 600;
  switch (style.id) {
    case 'prism-snow':
      h.surface(h.L(48, 86, W - 48, 2, '#0b389d', '#09b7ff', '#62fff3', '#d4f6ff', '#d6b6ff', '#ff99db', '#ffe88a', '#7fffe2', '#26a6ff', '#163ea8'));
      h.surface(h.VGrad('#ffffffc4', [0.16, '#dff9ff38'], [0.47, '#ffffff80'], [0.54, '#2915731a'], [0.84, '#ffffff28'], '#ffffffb5'));
      h.ends(() => {
        h.P('M62 8H274L154 38Z M104 80H306L212 52Z', h.w, 0.34);
        h.P('M124 64L214 8H236L146 64Z', h.w, 0.24);
      }, true, 1);
      break;
    case 'rosegold-bell': {
      const rx = 195 * (W / 600);
      h.surface(h.L(32, 84, W - 32, 4, '#210a26', '#6b1644', '#c24358', '#f5b856', '#321c5e', '#142352', '#263d78', '#8b2452', '#c86442', '#240b24'));
      h.surface(h.VGrad('#fff0b580', [0.18, '#ffbe6e18'], [0.5, '#19082a52'], [0.84, '#240a288a'], '#ffe3946c'));
      h.oval(W / 2, 44, rx, 58, h.RGrad(W / 2, 44, rx, '#ffefad4a', '#ff98b422', '#00000000'));
      h.ends(() => {
        h.P('M124 8H196L156 80H108Z', '#ffd984', 0.14);
        h.P('M190 8H248L222 80H174Z', '#ff94c4', 0.12);
      }, false, 1);
      break;
    }
    case 'mithril-pine':
      h.surface(h.L(30, 88, W - 30, 0, '#072252', '#0e66b8', '#22dcd8', '#a4fff2', '#effeff', '#d6f2ff', '#c9d2ff', '#62f2ff', '#1078c2', '#07204d'));
      h.surface(h.HGrad('#ffffff00', [0.22, '#f0ffffa8'], [0.5, '#ffffffdc'], [0.78, '#f0ffffa8'], '#ffffff00'), 0.88);
      h.surface(h.VGrad('#d8fffc92', [0.22, '#5ceeff14'], [0.5, '#ffffff62'], [0.56, '#05154022'], '#98f9ff82'));
      break;
    case 'crimson-holly':
      h.surface(h.L(40, 86, W - 40, 4, '#1a0214', '#6b0629', '#d9163e', '#ff7b24', '#7a0a4a', '#1b072e', '#110621', '#780b3c', '#e62246', '#1c0214'));
      h.surface(h.VGrad('#ffcf6672', [0.18, '#ff4d6a18'], [0.5, '#1902124e'], [0.86, '#12020ea6'], '#ffb84a62'));
      h.ends(() => {
        h.S('M112 8L158 34L134 52L186 80', '#ffd970', 1.35, 0.42);
        h.S('M152 12L194 42L168 68', '#ff94b2', 1.0, 0.34);
      }, false, 1);
      break;
    case 'aurora-sleigh':
      h.surface(h.L(22, 84, W - 22, 4, '#24127a', '#1f98ff', '#28f7d6', '#a4ffba', '#fff29c', '#ff9cd2', '#d27eff', '#5ad6ff', '#38f7cf', '#2f1a8a'));
      h.surface(h.HGrad('#ffffff00', [0.24, '#ffffff74'], [0.5, '#ffffffa8'], [0.76, '#ffffff74'], '#ffffff00'), 0.72);
      h.surface(h.VGrad('#ffffffcc', [0.18, '#b9fff842'], [0.46, '#ffffff8c'], [0.54, '#290d6e18'], [0.82, '#ffe0fa38'], '#ffffffc2'));
      break;
  }
}

function drawStyleFacetTexture(ctx, state) {
  const { style, tier, small, helpers: h } = state;
  const W = state.designW || 600;
  const darkFace = (tier === 3 || tier === 4) || (tier === 6 && style.finaleDarkText);
  if (style.id === 'prism-snow') {
    h.ends(() => {
      h.P('M94 4H132L78 84H40Z M148 4H162L108 84H94Z', h.w, darkFace ? 0.14 : 0.34);
      if (tier >= 3) h.P('M178 4H212L158 84H124Z', style.light, 0.16);
    }, true, state.breadth);
  } else if (style.id === 'rosegold-bell') {
    if (!small) {
      h.ring(W / 2, 44, 154, 154, tier >= 4 ? '#ffe9a6' : style.light, 1.0, darkFace ? 0.24 : 0.35);
      h.ring(W / 2, 44, 188, 188, tier >= 4 ? '#fff4cc' : h.w, 0.85, darkFace ? 0.18 : 0.28);
    }
    h.ends(() => {
      h.ring(82, 44, 58, 58, tier >= 4 ? '#ffe49e' : h.w, 1.2, 0.36);
      h.ring(82, 44, 46, 46, style.light, 0.9, 0.28);
    }, false, state.breadth);
  } else if (style.id === 'mithril-pine') {
    h.ends(() => {
      for (let k = 0; k < 4; k++) {
        const bx = 36 + k * 34;
        h.P(`M${bx} 44L${bx + 18} 16L${bx + 36} 44L${bx + 18} 72Z`, h.w, darkFace ? 0.08 : 0.18);
      }
      if (tier >= 3) h.P('M126 6H150L110 82H86Z', style.light, 0.24);
    }, true, state.breadth);
  } else if (style.id === 'crimson-holly') {
    h.ends(() => {
      h.P('M0 8L98 34L44 82H0Z', style.ink, 0.26);
      h.P('M62 6L158 26L114 82L78 48Z', style.light, darkFace ? 0.22 : 0.30);
      h.P('M128 8L206 16L152 66Z', h.w, darkFace ? 0.10 : 0.22);
    }, true, state.breadth);
  } else if (style.id === 'aurora-sleigh') {
    h.at(0, 0, W / 600, 0, () => {
      h.P('M14 66C116 14 218 82 318 32C404 -8 492 74 588 22L588 46C492 92 404 16 318 54C218 98 116 34 14 78Z',
        h.L(10, 0, 590, 0, style.foil + '55', style.accent + '66', '#fff29c55', style.light + '66', style.accent + '55'), tier >= 4 ? 0.72 : 0.45);
    }, 1);
  }
}

function drawBackdropAndFacets(ctx, state) {
  const { style, tier, phase, small, helpers: h } = state;
  const W = state.designW || 600;
  const a = style.ink, b = style.base, c = style.light;
  const t = tier;

  h.clip(state.face, () => {
    if (t === 1) {
      const wash = h.white(c, 0.78);
      h.surface(h.HGrad(h.white(b, 0.25), h.white(c, 0.45), wash, h.white(wash, 0.4), wash, h.white(c, 0.45), h.white(b, 0.25)));
      h.surface(h.glaze(wash, h.white(wash, 0.56), h.mix(wash, c, 0.28), h.white(b, 0.3)), 0.45);
    } else if (t === 2) {
      const wash = h.white(c, 0.28);
      h.surface(h.HGrad(b, c, wash, h.white(wash, 0.36), wash, c, b));
      h.surface(h.glaze(wash, h.white(wash, 0.5), h.mix(wash, c, 0.32), b), 0.76);
    } else if (t === 3 || t === 4) {
      h.surface(h.HGrad(a, b, h.mix(a, b, 0.55), h.deep(a, 0.25), h.mix(a, b, 0.55), b, a));
      h.surface(h.VGrad(c + '9c', c + '14', '#ffffff0a', a + '52', b + '46', c + '88'));
      if (t === 4) {
        h.surface(h.HGrad('#ffbe32d2', '#fff1a63e', a + '00', a + '00', a + '00', '#fff1a63e', '#ffbe32d2'));
        h.surface(h.VGrad('#ffb834cc', '#ffdf8700', '#ffdd7700', '#ffbc329c'));
      }
    } else if (t === 5) {
      h.surface(h.L(72, 86, W - 74, 2, ...style.pearlStops));
      h.surface(h.VGrad('#fff4b8c8', '#ffffff24', '#ffffff92', '#a896ff14', '#ffffff26', '#ffea94c8'));
      h.ends(() => {
        h.P('M96 82L168 6H194L122 82ZM136 82L208 6H216L144 82Z', h.w, 0.5);
      }, true, state.compact);
    } else {
      drawStyleFinaleBackdrop(ctx, state);
    }

    drawStyleFacetTexture(ctx, state);

    const darkFace = (t === 3 || t === 4) || (t === 6 && style.finaleDarkText);
    const cushion = darkFace
      ? h.HGrad('#00000000', [0.22, a + '3a'], [0.5, a + '58'], [0.78, a + '3a'], '#00000000')
      : h.HGrad('#ffffff00', [0.22, '#ffffff45'], [0.5, '#ffffff6b'], [0.78, '#ffffff45'], '#ffffff00');
    h.surface(cushion, 0.78);

    if (!small) {
      const satin = new Path2D();
      for (let x = -48; x < W + 48; x += 5) { satin.moveTo(x, 88); satin.lineTo(x + 42, 0); }
      h.S(satin, h.w, 1.1, darkFace ? 0.055 : 0.14);
    }

    if (Number.isFinite(phase) && phase > 0 && phase < 1 && t >= 3) {
      const sx = phase * (W + 220) - 110;
      h.surface(h.L(sx - 60, 6, sx + 60, 82, '#ffffff00', '#ffffff18', '#ffffff6e', '#ffffff14', '#ffffff00'), 0.85);
    }

    h.surface(h.film, darkFace ? 0.65 : 0.54);
  });
}

function drawArchitecturalFrame(ctx, state) {
  const { style, tier, helpers: h } = state;
  const isAurora = style.frameShape === 'aurora';
  const b = style.base, c = style.light;

  h.F(state.outline, style.edge, isAurora ? 0.76 : 1);

  let railFill;
  if (tier === 6) {
    if (style.id === 'rosegold-bell') {
      railFill = h.HGrad('#9e4b4c', '#ffe2be', '#ffffff', '#e88bb4', '#fff5cc', '#b85c68', '#ffd8a8', '#ffffff', '#a34e58');
    } else if (style.id === 'crimson-holly') {
      railFill = h.HGrad('#2e0e1e', '#f5b843', '#fff7d0', '#9e1948', '#ffd966', '#ffffff', '#8c1744', '#f7c254', '#2e0e1e');
    } else {
      railFill = h.HGrad(style.foil, h.w, '#ffbe2e', '#fffbd4', style.trim, style.foil, h.w, '#ffc947', '#fff29c', h.w, style.foil);
    }
  } else if (tier === 5) {
    railFill = style.id === 'rosegold-bell'
      ? h.roseGold
      : h.HGrad('#d98f18', '#ffef96', h.w, '#ffc13b', h.white(c, 0.62), '#ffc13b', h.w, '#ffef96', '#d98f18');
  } else if (tier === 4) {
    railFill = style.id === 'crimson-holly' ? h.obsidianGold : (style.id === 'rosegold-bell' ? h.roseGold : h.goldRail);
  } else if (tier === 3) {
    railFill = style.id === 'mithril-pine' ? h.silverRail : h.HGrad(c, h.w, h.white(c, 0.35), h.w, c);
  } else if (tier === 2) {
    railFill = style.id === 'rosegold-bell' ? h.roseGold : h.HGrad(h.white(b, 0.35), h.w, c, h.w, h.white(b, 0.35));
  } else {
    railFill = h.silverRail;
  }
  h.F(state.band, railFill, isAurora ? 0.92 : 1);

  h.S(state.face, style.edge, isAurora ? 1.0 : 1.5, isAurora ? 0.45 : 0.72);
}

function drawFrameSpecularTrim(ctx, state) {
  const { style, tier, small, helpers: h } = state;
  const W = state.designW || 600;
  const isAurora = style.frameShape === 'aurora';

  h.clip(state.band, () => {
    h.S(buildFramePath(style, state.border + 1.1, tier, W), tier >= 4 ? h.warmGold : h.w, 1.35, tier >= 4 ? 0.9 : 0.62);
    h.S(state.face, tier >= 5 ? '#fff8cc' : h.w, 1.25, tier >= 4 ? 0.88 : 0.55);

    if (tier >= 4 && !isAurora) {
      h.ends(() => {
        h.P('M38 7H204L162 14H84Z M76 81H232L192 74H134Z', tier === 6 ? h.warmGold : h.w, tier === 6 ? 0.85 : 0.48);
        if (tier >= 5) h.flare(154, 11, small ? 4.5 : 6.2, tier === 6 ? style.foil : '#fff5b8');
      }, true, 1);
    }
  });

  if (tier >= 4) {
    const cx = W / 2;
    const crownCol = tier === 6 ? style.foil : (style.id === 'rosegold-bell' ? '#ffe0c0' : '#ffe680');
    h.at(cx, 9.5, 1, 0, () => {
      h.P('M-18 0L0 -4.2L18 0L0 4.2Z', style.edge, 0.85);
      h.P('M-13 0L0 -2.8L13 0L0 2.8Z', crownCol, 0.96);
      if (tier === 6) h.diamond(0, 0, 3.2, h.w);
    });
    h.at(cx, 78.5, 1, 0, () => {
      h.P('M-14 0L0 -3.2L14 0L0 3.2Z', style.edge, 0.8);
      h.P('M-9 0L0 -2.1L9 0L0 2.1Z', crownCol, 0.92);
    });
  }
}

function drawSideOrnaments(ctx, state) {
  const { style, tier, small, helpers: h } = state;
  const a = style.ink, b = style.base, c = style.light, d = style.accent;
  const t = tier;
  const rich = t >= 3, gilded = t >= 4, high = t >= 5, top = t === 6;

  h.clip(state.face, () => {
    switch (style.id) {
      case 'prism-snow':
        h.ends(() => {
          h.P('M0 6H158Q82 24 64 82H0Z', h.DGrad(a, b, c), t >= 3 ? 0.86 : 0.62);
          h.P('M0 54Q54 32 146 82H0Z', h.DGrad(b, c, d), 0.72);
          if (t >= 2) {
            h.P('M16 74L72 12L116 32L66 78Z', h.L(24, 16, 108, 72, h.w, c, b), 0.36);
          }
          h.snowflake(64, 44, top ? 25 : rich ? 22 : 19, gilded ? '#fff5be' : h.w, top ? 2.1 : 1.7, 0.95);
          h.snowflake(64, 44, top ? 14 : 11, top ? style.foil : c, 1.2, 0.9);
          if (t >= 2) h.snowflake(116, 26, 10.5, h.w, 1.2, 0.86);
          if (rich) h.snowflake(124, 62, 8.5, gilded ? '#ffe794' : h.white(d, 0.5), 1.1, 0.84);
          h.at(96, 44, 1, 0, () => {
            h.P('M0 -10L7 0L0 10L-7 0Z', style.edge, 0.65);
            h.P('M0 -7.5L5 0L0 7.5L-5 0Z', gilded ? h.warmGold : h.VGrad(h.w, c, d), 0.96);
          });
          if (gilded) h.flare(64, 44, small ? 5.5 : 7.5, top ? style.foil : '#fff2a6');
          if (high) {
            h.diamond(148, 22, 3.6, h.w);
            h.diamond(156, 62, 2.8, style.accent);
          }
          if (top) h.flare(116, 26, 5.2, '#ffffff');
        }, false, state.breadth);
        break;

      case 'rosegold-bell':
        h.ends((side) => {
          h.P('M0 4H142C94 26 92 62 142 84H0Z', h.DGrad(a, b, c), t >= 3 ? 0.84 : 0.56);
          h.ring(68, 44, 34, 34, gilded ? '#ffe8a8' : h.white(c, 0.4), 1.5, 0.88);
          h.ring(68, 44, 27, 27, h.w, 0.9, 0.55);
          if (!small) {
            for (let k = 0; k < 12; k++) {
              const ang = k * Math.PI / 6;
              const xA = 68 + Math.cos(ang) * 28, yA = 44 + Math.sin(ang) * 28;
              const xB = 68 + Math.cos(ang) * 33.5, yB = 44 + Math.sin(ang) * 33.5;
              h.S(`M${xA.toFixed(1)} ${yA.toFixed(1)}L${xB.toFixed(1)} ${yB.toFixed(1)}`, '#fff3c4', 1, 0.68);
            }
          }
          h.at(68, 46, 1.05, side ? 0.14 : -0.14, () => {
            const bellPath = 'M0 -18C-9 -18 -13 -10 -14 2L-18 11H18L14 2C13 -10 9 -18 0 -18Z';
            h.P(bellPath, style.edge, 0.78);
            h.at(0, -0.5, 0.92, 0, () => {
              const bellGrad = gilded
                ? h.L(-16, -16, 16, 12, '#fff7cf', '#ffcf66', '#c9711e', '#ffe494')
                : h.L(-16, -16, 16, 12, '#fff5e4', '#ebb082', '#a85334', '#f7caa2');
              h.P(bellPath, bellGrad);
              h.P('M-6 -14C-10 -9 -11 -1 -12 8H-7C-6 0 -5 -8 -2 -14Z', h.w, 0.56);
              h.P('M4 -14C8 -9 10 0 11 8H15C13 -1 10 -10 6 -14Z', style.edge, 0.16);
              h.S('M-16 8.5Q0 12 16 8.5', gilded ? '#fff6c2' : '#fff0db', 1.15, 0.75);
            });
            h.oval(0, 13.5, 4.1, 4.1, style.edge, 0.55);
            h.oval(0, 13.5, 3.2, 3.2, gilded ? '#fff3a8' : '#e88b4a');
            const bowPath = 'M0 -17C-8 -24 -15 -22 -12 -16C-10 -13 -4 -14 0 -17ZM0 -17C8 -24 15 -22 12 -16C10 -13 4 -14 0 -17Z';
            h.P(bowPath, style.edge, 0.45);
            h.at(0, -0.3, 0.94, 0, () => h.P(bowPath, top ? '#ff467e' : t >= 3 ? '#ff5474' : '#d94d66'));
            h.oval(0, -17, 2.7, 2.7, '#fff4bf');
          });
          if (t >= 2) {
            h.S('M92 22Q126 38 158 26', gilded ? h.warmGold : h.w, 2.2, 0.82);
            h.S('M92 66Q126 50 158 62', gilded ? '#ffd28e' : c, 1.6, 0.72);
          }
          if (rich) h.flare(128, 44, top ? 10.5 : 7, top ? '#fff7bd' : '#fff3b0');
          if (top) {
            h.at(128, 44, 6.2, Math.PI / 4, () => h.P('M0 -1Q.12 -.12 1.25 0Q.12 .12 0 1Q-.12 .12 -1.25 0Q-.12 -.12 0 -1Z', '#ffd6f0', 0.82));
          }
          if (high) {
            h.diamond(150, 26, 3.4, '#ffe5a8');
            h.diamond(150, 62, 3.4, '#ffb5c6');
          }
        }, false, state.breadth);
        break;

      case 'mithril-pine':
        h.ends(() => {
          h.P('M0 4H168L124 84H0Z', h.DGrad(a, b, c), t >= 3 ? 0.9 : 0.68);
          h.P('M12 20L128 14L86 38L28 36Z', h.L(16, 16, 126, 36, h.w, c, b), 0.88);
          h.P('M10 68L114 74L78 50L26 52Z', h.L(16, 52, 114, 72, c, b, a), 0.84);
          h.at(68, 46, 1, 0, () => {
            const pineFull = 'M0 -27L12 -11H5L17 4H8L21 20H4V26H-4V20H-21L-8 4H-17L-5 -11H-12Z';
            const pineLeft = 'M0 -27L-12 -11H-5L-17 4H-8L-21 20H-4V26H0Z';
            const pineRight = 'M0 -27L12 -11H5L17 4H8L21 20H4V26H0Z';
            h.P(pineFull, style.edge, 0.86);
            h.at(0, 0, 0.91, 0, () => {
              h.P(pineLeft, gilded
                ? h.VGrad('#ffffff', '#c4fffb', '#44d9e0')
                : h.VGrad('#ffffff', '#b8f7fa', '#3ab5cf'));
              h.P(pineRight, top
                ? h.VGrad('#52f7e8', '#0d8da3', '#063259')
                : h.VGrad('#44d8dc', '#0b6d8a', '#052c4a'));
              h.P('M0 -25L-8 -13L0 -16L8 -13Z', h.w, 0.82);
              h.P('M0 -10L-12 2L0 -2L12 2Z', h.w, 0.56);
              h.P('M0 5L-16 18L0 13L16 18Z', c, 0.45);
              h.S('M0 -25V23', h.w, 1.15, 0.8);
              h.S(pineFull, top ? '#fff7c4' : '#d8ffff', 0.9, 0.72);
            });
            if (t >= 2) {
              h.flare(0, -27, top ? 8.2 : gilded ? 6.5 : 4.8, gilded ? '#fff5a6' : style.foil);
            }
          });
          if (t >= 2) {
            h.P('M110 82L144 6H152L118 82Z', gilded ? h.warmGold : h.w, 0.86);
          }
          if (rich) {
            h.P('M127 82L160 6H165L132 82Z', style.foil, top ? 0.58 : 0.72);
          }
          if (high) {
            h.flare(136, 22, 5.8, style.foil);
            h.diamond(149, 58, 3.2, h.w);
          }
        }, false, state.breadth);
        break;

      case 'crimson-holly':
        h.ends(() => {
          h.P('M0 4H156L112 44L156 84H0Z', h.DGrad(a, b, c), t >= 3 ? 0.88 : 0.66);
          h.P('M94 8L134 44L94 80H108L148 44L108 8Z', gilded ? h.warmGold : h.VGrad(h.w, c, d), 0.92);
          const leafFill = t >= 4
            ? h.L(0, -14, 34, 14, '#135c47', '#26a875', '#92f0b5')
            : h.L(0, -14, 34, 14, '#0f4739', '#1e8a62', '#64d19f');
          const veinCol = gilded ? '#ffe794' : '#c6ffe0';
          h.hollyLeaf(62, 44, 1.15, -0.78, leafFill, veinCol);
          h.hollyLeaf(62, 44, 1.15,  0.78, leafFill, veinCol);
          if (t >= 2) h.hollyLeaf(56, 44, 1.05, 3.14, leafFill, veinCol);
          for (const [bx, by, br] of [[58, 38, 6.2], [58, 50, 6.2], [67, 44, 6.6]]) {
            h.oval(bx, by, br + 1.2, br + 1.2, style.edge, 0.7);
            h.oval(bx, by, br, br, h.RGrad(bx - 2, by - 2, br * 1.2, '#ffb5b0', '#ff294e', '#7e051d'));
            h.oval(bx - 2, by - 2, br * 0.34, br * 0.28, h.w, 0.85);
          }
          if (rich) {
            for (const [ex, ey, er] of [[128, 22, 2.5], [148, 36, 2.0], [136, 66, 2.6], [164, 52, 1.8]]) {
              h.oval(ex, ey, er * 2.2, er * 2.2, h.RGrad(ex, ey, er * 2.2, '#ffd66e', '#ff522655', '#ff522600'), 0.85);
              h.oval(ex, ey, er, er, '#fff4bd', 0.95);
            }
          }
          if (gilded) h.flare(128, 44, top ? 8.2 : 6, '#ffe07a');
          if (top) h.flare(67, 44, 5.5, '#ffffff');
        }, false, state.breadth);
        break;

      case 'aurora-sleigh':
        h.ends(() => {
          const wingOuter = 'M22 44C42 16 78 9 144 13C92 20 68 30 50 44C68 58 92 68 144 75C78 79 42 72 22 44Z';
          const wingMid   = 'M34 44C52 24 84 19 130 24C92 29 74 36 60 44C74 52 92 59 130 64C84 69 52 64 34 44Z';
          const wingCore  = 'M48 44C62 32 82 29 112 34C88 37 76 41 68 44C76 47 88 51 112 54C82 59 62 56 48 44Z';

          const featherGrad = gilded
            ? h.L(22, 12, 146, 76, '#fff7c4', style.foil, style.accent, style.base)
            : h.L(22, 12, 146, 76, h.w, style.foil, style.accent, style.base);
          h.P(wingOuter, featherGrad, t >= 3 ? 0.92 : 0.72);
          h.S(wingOuter, style.edge, 0.95, t >= 3 ? 0.32 : 0.24);
          h.P(wingMid, h.L(34, 22, 130, 66, h.w, style.foil, style.accent), t >= 3 ? 0.78 : 0.56);
          if (t >= 2) {
            h.P(wingCore, gilded ? h.warmGold : h.w, t >= 4 ? 0.78 : 0.52);
            h.S('M30 28Q80 8 152 24', gilded ? h.warmGold : h.w, 1.9, 0.88);
            h.S('M30 60Q80 80 152 64', style.foil, 1.6, 0.82);
          }
          const pts = [[54, 30, 3.0], [78, 22, 2.3], [104, 26, 3.5], [130, 36, 2.4], [148, 44, 4.2]];
          if (t >= 2) {
            h.S('M54 30Q90 18 148 44', gilded ? '#fff3b5' : h.w, 1.15, rich ? 0.78 : 0.45);
            for (const [px, py, pr] of pts) {
              h.diamond(px, py, pr, gilded ? '#fff7c4' : h.w, rich ? 0.95 : 0.65);
            }
          }
          h.at(68, 44, 1, 0, () => {
            h.P('M0 -10L7 0L0 10L-7 0Z', style.edge, 0.55);
            h.P('M0 -7.5L5 0L0 7.5L-5 0Z', top ? h.warmGold : h.VGrad(h.w, style.foil, style.accent), 0.96);
          });
          h.flare(68, 44, top ? 10.5 : rich ? 7.8 : 5.6, top ? '#fff8c4' : style.foil);
          if (high) h.flare(136, 24, 5.8, '#ffc4f2');
          if (top) h.flare(148, 44, 6.8, '#fff7b5');
        }, false, state.breadth);
        break;
    }
  });
}

function drawTitleTypography(ctx, state) {
  if (!state.includeText) return;
  const { style, tier, text, badge, small, helpers: h } = state;
  const W = state.designW || 600;
  const label = String(text || '').trim();
  const badgeText = String(badge || '').trim();
  if (!label && !badgeText) return;

  const sans = '"Noto Sans SC","PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif';
  const serif = '"Noto Serif SC","Songti SC","STSong","Microsoft YaHei",serif';
  const fontFamily = style.serif ? serif : sans;
  const weight = style.serif ? 900 : 800;
  const baseFontSize = W > 640 ? (small ? 33 : 35) : (small ? 31 : 33);

  const insetX = style.frameShape === 'aurora' ? 118 : 114;
  const maxContentW = W - insetX * 2;
  let badgeW = 0;
  const badgeGap = 10;

  ctx.save();
  if (badgeText) {
    ctx.font = `800 15px ${sans}`;
    badgeW = Math.min(82, Math.max(40, ctx.measureText(badgeText).width + 18));
  }

  const maxTitleW = Math.max(120, maxContentW - (badgeText ? badgeW + badgeGap : 0));

  const chars = Array.from(label).length;
  const letterSpacing = chars <= 4 ? 3.2 : chars <= 7 ? 1.6 : 0.4;
  ctx.font = `${weight} ${baseFontSize}px ${fontFamily}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = letterSpacing + 'px';
  let measuredW = ctx.measureText(label).width;
  let fontSize = baseFontSize;
  let scaleX = 1;

  if (measuredW > maxTitleW) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    measuredW = ctx.measureText(label).width;
    const rawScale = maxTitleW / Math.max(1, measuredW);
    if (rawScale >= 0.62) {
      scaleX = rawScale;
    } else {
      scaleX = 0.62;
      fontSize = Math.max(18, baseFontSize * (rawScale / 0.62));
      ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
      measuredW = ctx.measureText(label).width;
    }
  }

  const renderedTitleW = measuredW * scaleX;
  const totalBlockW = renderedTitleW + (badgeText ? badgeW + badgeGap : 0);
  const blockLeft = (W - totalBlockW) / 2;
  const cy = 44;

  if (badgeText) {
    const bx = blockLeft, by = cy - 13, bh = 26;
    const bp = new Path2D();
    bp.roundRect(bx, by, badgeW, bh, 7);
    const badgeDark = tier >= 3;
    h.F(bp, badgeDark ? h.VGrad(h.deep(style.ink, 0.2), style.edge) : h.VGrad('#ffffff', h.white(style.light, 0.72)), 0.94);
    h.S(bp, tier >= 4 ? '#ffe48a' : (badgeDark ? style.light : style.base), 1.5, 0.95);
    ctx.font = `800 13.5px ${sans}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.5px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = badgeDark ? (tier >= 4 ? '#fff3b8' : '#ffffff') : style.ink;
    ctx.fillText(badgeText, bx + badgeW / 2, cy + 0.6, badgeW - 8);
  }

  if (label) {
    const darkFace = (tier === 3 || tier === 4) || (tier === 6 && style.finaleDarkText);
    const tx = blockLeft + (badgeText ? badgeW + badgeGap : 0) + renderedTitleW / 2;

    ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (scaleX < 1 ? 0 : letterSpacing) + 'px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText(label);
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.76;
    const descent = metrics.actualBoundingBoxDescent || fontSize * 0.16;
    const baselineY = cy + (ascent - descent) / 2;

    let fill;
    if (tier === 6) {
      const [fi0, fi1, fi2] = style.finaleInk;
      fill = h.VGrad(fi0, [0.3, fi0], [0.47, style.finaleDarkText ? '#ffffff' : fi0], [0.53, fi1], [0.8, fi2], fi1);
    } else if (tier === 4) {
      fill = h.VGrad('#ffe996', '#fffee0', [0.46, '#ffffff'], [0.54, '#ffca54'], '#fff8c7');
    } else if (tier === 3) {
      fill = h.VGrad('#ffffff', '#ffffff', h.white(style.light, 0.72));
    } else if (tier === 5) {
      fill = h.VGrad(h.deep(style.ink, 0.08), h.deep(style.ink, 0.24), [0.52, h.deep(style.ink, 0.55)], h.deep(style.ink, 0.32));
    } else {
      fill = h.VGrad(h.deep(style.ink, 0.1), h.deep(style.ink, 0.22), [0.55, h.deep(style.ink, 0.52)], h.deep(style.ink, 0.35));
    }

    const strokeCol = tier === 6
      ? (style.finaleDarkText ? style.edge : '#fffef6')
      : darkFace
        ? h.deep(style.ink, 0.68)
        : (tier === 5 ? '#fffffff0' : '#ffffffd8');

    ctx.save();
    ctx.translate(tx, baselineY);
    if (style.frameShape === 'slant') ctx.transform(1, 0, -0.07, 1, 0, 0);
    ctx.scale(scaleX, 1);

    ctx.shadowColor = darkFace ? 'rgba(5, 8, 28, 0.72)' : 'rgba(255, 255, 255, 0.85)';
    ctx.shadowOffsetY = darkFace ? 2.1 : 1.4;
    ctx.shadowBlur = darkFace ? 3.2 : 0;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.6, fontSize * (tier === 6 ? 0.145 : darkFace ? 0.13 : 0.12)) / Math.sqrt(scaleX);
    ctx.strokeStyle = strokeCol;
    ctx.strokeText(label, 0, 0);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = fill;
    ctx.fillText(label, 0, 0);

    ctx.restore();
  }
  ctx.restore();
}

function renderDeepChuniTitle(ctx, options = {}) {
  const styleKey = options.style !== undefined ? options.style : options.styleId;
  const style = XMAS_STYLE_MAP.get(styleKey) || XMAS_STYLES[0];
  const rawTier = options.tier !== undefined
    ? Number(options.tier)
    : (options.tierIndex !== undefined ? Number(options.tierIndex) + 1 : 6);
  const tier = Math.max(1, Math.min(6, Math.floor(rawTier || 6)));
  const designW = Math.max(480, Math.min(1200, Math.round(Number(options.designWidth) || 600)));
  const width = Math.max(120, Math.min(2400, Math.round(Number(options.width) || designW)));
  const height = Math.max(24, Math.min(480, Math.round(Number(options.height) || Math.round(width * 88 / designW))));
  const dpr = Math.max(1, Math.min(4, Number(options.dpr) || 2));
  const includeText = options.includeText !== false;
  const enableGlow = options.enableGlow !== false;
  const text = options.text !== undefined ? String(options.text) : style.names[tier - 1];
  const badge = options.badge !== undefined ? String(options.badge) : '';
  const phase = Number(options.phase);

  const small = width <= 340;
  const chars = Array.from(text.trim()).length + (badge ? 2 : 0);
  const compact = Math.min(1, Math.max(0.68, 1 - (chars - 7) * 0.045));
  const breadth = [0, 0.72, 0.82, 0.92, 0.96, 1.0, 1.0][tier] * compact;

  const border = small ? 3.8 : 3.2;
  const rim = style.frameShape === 'aurora'
    ? [0, 2.0, 2.3, 2.6, 3.0, 3.4, 4.0][tier]
    : [0, 3.0, 3.4, 3.9, 4.5, 5.1, 5.8][tier];

  const outline = buildFramePath(style, 0, tier, designW);
  const band = buildFramePath(style, border, tier, designW);
  const face = buildFramePath(style, border + rim, tier, designW);

  const state = {
    style, tier, designW, width, height, dpr, includeText, enableGlow, text, badge, phase,
    small, compact, breadth, border, rim, outline, band, face,
    helpers: null
  };
  state.helpers = createDrawHelpers(ctx, state);

  const cropX = Number(options.cropX) || 0;
  const cropY = Number(options.cropY) || 0;
  const viewW = Math.max(120, designW - cropX * 2);
  const viewH = Math.max(24, 88 - cropY * 2);

  ctx.save();
  ctx.setTransform(width * dpr / viewW, 0, 0, height * dpr / viewH, -cropX * width * dpr / viewW, -cropY * height * dpr / viewH);
  ctx.clearRect(0, 0, designW, 88);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawOuterGlowAndShadow(ctx, state);
  drawArchitecturalFrame(ctx, state);
  drawBackdropAndFacets(ctx, state);
  drawSideOrnaments(ctx, state);
  drawFrameSpecularTrim(ctx, state);
  drawTitleTypography(ctx, state);

  ctx.restore();
  return state;
}

function drawDeepChuniTitle(canvas, options = {}) {
  const styleKey = options.style !== undefined ? options.style : options.styleId;
  const style = XMAS_STYLE_MAP.get(styleKey) || XMAS_STYLES[0];
  const rawTier = options.tier !== undefined
    ? Number(options.tier)
    : (options.tierIndex !== undefined ? Number(options.tierIndex) + 1 : 6);
  const tier = Math.max(1, Math.min(6, Math.floor(rawTier || 6)));
  const designW = Math.max(480, Math.min(1200, Math.round(Number(options.designWidth) || 600)));
  const width = Math.max(120, Math.min(2400, Math.round(Number(options.width) || designW)));
  const height = Math.max(24, Math.min(480, Math.round(Number(options.height) || Math.round(width * 88 / designW))));
  const dpr = Math.max(1, Math.min(4, Number(options.dpr) || currentXmasDpr()));
  const cw = Math.round(width * dpr), ch = Math.round(height * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  if (options.manageStyle !== false && canvas.style) {
    canvas.style.width = options.fluid ? '100%' : width + 'px';
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
  }
  const ctx = canvas.getContext('2d');
  renderDeepChuniTitle(ctx, { ...options, style: style.id, tier, designWidth: designW, width, height, dpr });
  const label = String(options.text !== undefined && String(options.text).trim() ? options.text : style.names[tier - 1]).trim();
  if (canvas.setAttribute) {
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', [label, XMAS_TIERS[tier - 1]?.rank || ''].filter(Boolean).join(' '));
  }
  return canvas;
}

function parseXmasTrophyId(rawId){
 const s=String(rawId||'').trim();
 if(!s)return null;
 const stripped=s.replace(/^(?:(?:collectible|site[-_]?trophy|trophy|item|dev)[:/])+/i,'').trim();
 const norm=stripped.toLowerCase().replace(/[\s_.:]+/g,'-').replace(/-+/g,'-');
 const m=/^xmas-(prism-snow|rosegold-bell|mithril-pine|crimson-holly|aurora-sleigh)-([1-6])$/.exec(norm);
 if(!m)return null;
 return {styleId:m[1],tier:Number(m[2])};
}

function resolveXmasTrophy(it){
 if(!it)return null;
 const rawTone=String(it.plateTone||'').trim();
 const rawId=String(it.id||'').trim();
 const rawName=String(it.name||'').trim();
 let hit=parseXmasTrophyId(rawTone);
 if(!hit)hit=parseXmasTrophyId(rawId);
 if(!hit&&rawName&&!/^prism[-_.:]/i.test(rawId)&&xmasByName.has(rawName)){
  hit=xmasByName.get(rawName);
 }
 if(!hit)return null;
 const style=XMAS_STYLE_MAP.get(hit.styleId);
 if(!style)return null;
 const tier=Math.max(1,Math.min(6,Math.floor(hit.tier)));
 const tierInfo=XMAS_TIERS[tier-1];
 const text=rawName||style.names[tier-1];
 return {
  styleId:style.id,
  style,
  tier,
  tierInfo,
  text,
  matchKind:'exact',
  category:'圣夜课题'
 };
}

// Build exact lookup tables across all 74 Prism titles (name & story)
const prismByName=new Map();
const prismStoryEntries=[];
for(const t of titles){
 for(let tier=1;tier<=t.tiers;tier++){
  const nm=titleName(t,tier);
  if(nm&&!prismByName.has(nm))prismByName.set(nm,{prismId:t.id,tier});
 }
 if(t.story&&t.tiers===1)prismStoryEntries.push({story:t.story,prismId:t.id,tier:1});
}

function prismCanShine(prismId,tier){
 const item=byId.get(prismId);
 if(!item)return false;
 if(item.group===1)return tier>=3;
 if(item.number)return true;
 const recipe=recipes[prismId];
 return recipe?Number(recipe[4])>=3:false;
}

function resolveCourseFallbackTier(text,rarity,tone){
 if(/全\s*AJ|AJC|虹彩|终极/i.test(text))return 6;
 if(/2\s*AJ|珠光/i.test(text))return 5;
 if(/SSS\+|鎏金/i.test(text))return 4;
 if(rarity==='legendary'||rarity==='limited'||tone==='rainbow'||tone==='ultima')return 6;
 if(rarity==='epic'||tone==='platina')return 5;
 if(rarity==='rare'||tone==='gold')return 4;
 if(tone==='copper')return 2;
 return 3;
}

function resolvePrismTrophy(it){
 if(!it)return null;
 const rawId=String(it.id||'').trim();
 const rawName=String(it.name||'').trim();
 const rawDesc=String(it.description||'').trim();

 let prismId='',tier=1;
 // 1. Explicit ID matching: prism-first100-1, prism-peak-6, first100.1, first100
 const mPrism=/^prism[-_.:]([a-z0-9]+)(?:[-_.:]([1-6]))?$/i.exec(rawId);
 if(mPrism&&byId.has(mPrism[1].toLowerCase())){
  prismId=mPrism[1].toLowerCase();
  const item=byId.get(prismId);
  tier=mPrism[2]?Math.max(1,Math.min(item.tiers,Number(mPrism[2]))):item.tiers;
 }else{
  const mDot=/^([a-z0-9]+)\.([1-6])$/i.exec(rawId);
  if(mDot&&byId.has(mDot[1].toLowerCase())){
   prismId=mDot[1].toLowerCase();
   const item=byId.get(prismId);
   tier=Math.max(1,Math.min(item.tiers,Number(mDot[2])));
  }else if(rawId&&byId.has(rawId.toLowerCase())){
   prismId=rawId.toLowerCase();
   tier=byId.get(prismId).tiers;
  }
 }

 // 2. Exact title name match across all 74 Prism titles
 if(!prismId&&rawName&&prismByName.has(rawName)){
  const hit=prismByName.get(rawName);
  prismId=hit.prismId;
  tier=hit.tier;
 }

 // 3. Story / description match for renamed Prism titles
 if(!prismId&&rawDesc){
  for(const e of prismStoryEntries){
   if(rawDesc.includes(e.story)){prismId=e.prismId;tier=e.tier;break;}
  }
  if(!prismId&&/创站纪念.*黑胶|first\s*100/i.test(`${rawId} ${rawName} ${rawDesc}`)){
   prismId='first100';tier=1;
  }
 }

 if(!prismId)return null;
 const item=byId.get(prismId);
 if(!item)return null;
 const text=rawName||titleName(item,tier);
 return {
  prismId,
  tier,
  text,
  item,
  editionNumber:item.number||'',
  canShine:prismCanShine(prismId,tier),
  matchKind:'exact',
  category:categories[item.group]||'prism'
 };
}

function resolveFallbackPrismTrophy(it,{tone,explicitTone,rarity,sourceTag,fxPreset}){
 const id=String(it?.id||'').trim();
 const name=String(it?.name||'').trim();
 const desc=String(it?.description||'').trim();
 const text=`${id} ${name} ${desc}`;

 let category='standard';
 let prismId='beta';
 let tier=1;

 if(sourceTag==='challenge_exclusive'||fxPreset==='course-crest'||/课题|段位|コース|王者|挑战|试炼|完赛/i.test(text)){
  category='course';
  tier=resolveCourseFallbackTier(text,rarity,explicitTone||tone);
  if(/段位|版本|旧框|街机|机台|复刻/i.test(text))prismId='era';
  else if(/三部曲|剧场|终章|序曲|帷幕/i.test(text))prismId='suite';
  else if(/三谱|棱镜|红紫黑|多谱/i.test(text))prismId='mirror';
  else if(/曲师|作曲|乐谱|旋律/i.test(text))prismId='author';
  else if(/角色|应援|樱|偶像/i.test(text))prismId='idol';
  else if(/入门|见习|初级|低难/i.test(text))prismId='class';
  else if(/月|夜|星耀|星穹|星海|星河|宙/i.test(text))prismId='moon';
  else prismId='peak';
 }else if(/隐藏|彩蛋|神秘|秘密|秘境|惊喜|奇遇/i.test(text)){
  category='easter';
  if(/凌晨|夜|月|星|熬夜|签到/i.test(text))prismId='night';
  else if(/打捞|声呐|深海|潜水|海底/i.test(text))prismId='rescue';
  else if(/回归|重逢|久别|日出/i.test(text))prismId='return';
  else if(/连打|循环|重复|十连|亿把/i.test(text))prismId='again';
  else if(/回文|对称|镜像/i.test(text))prismId='palin';
  else if(/百万|1,?000,?000/i.test(text))prismId='million';
  else if(/1,?008,?999|差一分/i.test(text))prismId='one';
  else if(/1\s*MISS|一\s*MISS|断连/i.test(text))prismId='miss';
  else prismId='password';
 }else if(/理论|理論|制霸|制覇|全正|AJ|FC|SSS|巅峰|顶点|成绩|全亮|毕业|OP|Rating|上虹/i.test(text)){
  category='mastery';
  if(/理论|理論|AJC|1,?010,?000|满分/i.test(text))prismId='max';
  else if(/AJ|全正|皆准|JUSTICE/i.test(text))prismId='justice';
  else if(/FC|全连|连击|COMBO/i.test(text))prismId='combo';
  else if(/\bOP\b|超越之力|百分比/i.test(text))prismId='op';
  else if(/Rating|上虹|虹框|评级/i.test(text))prismId='rating';
  else if(/全亮|全清|全\s*SSS/i.test(text))prismId='clear';
  else prismId='level';
 }else if(sourceTag==='event'||rarity==='limited'||/纪念|記念|首发|限定|周年|创站|活动|联动|庆典|先行|内测|冠军|荣誉/i.test(text)){
  category='event';
  if(/前\s*50\b|\b050\b|first\s*50\b/i.test(text))prismId='first50';
  else if(/前\s*100\b|first\s*100\b|黑胶/i.test(text))prismId='first100';
  else if(/前\s*200\b|first\s*200\b/i.test(text))prismId='first200';
  else if(/前\s*500\b|first\s*500\b/i.test(text))prismId='first500';
  else if(/前\s*1,?000\b|千人|first\s*1000\b/i.test(text))prismId='first1000';
  else if(rarity==='limited'||rarity==='legendary'||explicitTone==='ultima'||/周年|纪念|記念|限定|冠军|庆典|典藏|荣誉|杯赛|决赛/i.test(text))prismId='cup';
  else prismId='beta';
 }else{
  category='standard';
  if(explicitTone==='staff'||/开发|施工|站长|管理|staff|运营/i.test(text))prismId='dev';
  else if(/校对|数据|维护/i.test(text))prismId='data';
  else if(/\bbug\b|捉虫|反馈/i.test(text))prismId='bug';
  else if(rarity==='legendary'||explicitTone==='rainbow')prismId='rating';
  else if(rarity==='limited'||explicitTone==='ultima')prismId='cup';
  else if(rarity==='epic'||explicitTone==='platina')prismId='level';
  else if(rarity==='rare'||explicitTone==='gold'){prismId='class';tier=4;}
  else prismId='beta';
 }

 const item=byId.get(prismId)||byId.get('beta');
 const clampedTier=Math.max(1,Math.min(item.tiers,tier));
 return {
  prismId:item.id,
  tier:clampedTier,
  text:name||titleName(item,clampedTier),
  item,
  editionNumber:item.number||'',
  canShine:prismCanShine(item.id,clampedTier),
  matchKind:'category',
  category
 };
}

function hashText(str){
 let h=2166136261;
 for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
 return h>>>0;
}

function normalizeExplicitTone(raw){
 const t=String(raw||'').trim().toLowerCase();
 if(!VALID_TONES.has(t))return '';
 if(t==='bronze')return 'copper';
 if(t==='platinum')return 'platina';
 return t;
}

function normalizeTone(raw,rarity,sourceTag,name){
 const explicit=normalizeExplicitTone(raw);
 if(explicit)return explicit;
 if(rarity==='limited')return 'ultima';
 if(rarity==='legendary')return 'rainbow';
 if(rarity==='epic')return 'gold';
 if(rarity==='rare')return 'platina';
 if(sourceTag==='challenge_exclusive')return 'gold';
 if(sourceTag==='event')return 'platina';
 return FALLBACK_TONES[hashText(String(name||'site-trophy'))%FALLBACK_TONES.length];
}

function dcCollectibleFxClass(it){
 const raw=it?.fxEnabled===false?'none':String(it?.fxPreset||'none').trim().toLowerCase();
 return 'dc-fx-'+(VALID_FX.has(raw)?raw:'none');
}

function resolveSiteTrophySpec(it,opts){
 const id=String(it?.id||'').trim();
 const name=String(it?.name||'').trim();
 const rarityRaw=String(it?.rarity||'common').trim().toLowerCase();
 const rarity=VALID_RARITIES.has(rarityRaw)?rarityRaw:'common';
 const sourceTag=String(it?.sourceTag||'general').trim().toLowerCase();
 const fxEnabled=it?.fxEnabled!==false;
 const fxRaw=String(it?.fxPreset||'none').trim().toLowerCase();
 const fxPreset=VALID_FX.has(fxRaw)?fxRaw:'none';
 const explicitTone=normalizeExplicitTone(it?.plateTone);
 const tone=normalizeTone(it?.plateTone,rarity,sourceTag,name);

 const xmas=resolveXmasTrophy(it);
 if(xmas){
  return {
   id,
   name:xmas.text,
   theme:'xmas',
   renderer:'xmas-studio',
   matchKind:xmas.matchKind,
   category:xmas.category,
   xmasStyle:xmas.styleId,
   xmasTier:xmas.tier,
   xmasRank:xmas.tierInfo.rank,
   xmasFinish:xmas.tierInfo.finish,
   xmasText:xmas.text,
   xmasFrameShape:xmas.style.frameShape,
   prismId:null,
   prismTier:null,
   prismText:null,
   prismItem:null,
   canShine:false,
   tone,
   rarity,
   sourceTag,
   fxEnabled,
   fxPreset,
   fxClass:dcCollectibleFxClass(it),
   editionNumber:'',
   upgradedFromAsset:Boolean(it?.assetUrl)
  };
 }

 const exact=resolvePrismTrophy(it);
 if(opts?.exactOnly&&!exact)return null;
 const resolved=exact||resolveFallbackPrismTrophy(it,{tone,explicitTone,rarity,sourceTag,fxPreset});

 return {
  id,
  name:resolved.text,
  theme:'prism',
  matchKind:resolved.matchKind,
  category:resolved.category,
  prismId:resolved.prismId,
  prismTier:resolved.tier,
  prismText:resolved.text,
  prismItem:resolved.item,
  canShine:resolved.canShine,
  tone,
  rarity,
  sourceTag,
  fxEnabled,
  fxPreset,
  fxClass:dcCollectibleFxClass(it),
  editionNumber:resolved.editionNumber,
  upgradedFromAsset:Boolean(it?.assetUrl)
 };
}

// ---------------------------------------------------------------------------
// Prism & Xmas Canvas Hydration + DPR Repaint (respects lowmotion & reduced-motion)
// ---------------------------------------------------------------------------
function currentPrismDpr(){
 return Math.max(2,Math.min(4,Number(globalThis.devicePixelRatio)||1));
}

function currentXmasDpr(){
 const cap=(typeof window!=='undefined'&&window.innerWidth>0&&window.innerWidth<=760)?2:3;
 return Math.min(Math.max(Number(globalThis.devicePixelRatio)||1,2),cap);
}

function isPrismMotionDisabled(el){
 if(el&&el.closest&&el.closest('.dc-st-fx-off,[data-low-motion="1"],.lowmotion'))return true;
 if(typeof document!=='undefined'){
  if(document.body&&(document.body.classList.contains('lowmotion')||document.body.dataset.lowMotion==='1'))return true;
  if(document.documentElement&&(document.documentElement.classList.contains('lowmotion')||document.documentElement.dataset.lowMotion==='1'))return true;
 }
 if(typeof matchMedia==='function'){
  try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return true;}catch{}
 }
 return false;
}

function paintPrismCanvas(canvas,phase){
 if(!canvas||typeof canvas.getContext!=='function')return false;
 const prismId=canvas.dataset?.prismId||'';
 if(!prismId||!byId.has(prismId))return false;
 const tier=Number(canvas.dataset.prismTier)||byId.get(prismId).tiers;
 const text=canvas.dataset.prismText??'';
 const dpr=currentPrismDpr();
 drawTitle(canvas,prismId,{tier,text,width:608,dpr,phase,manageStyle:false});
 canvas.dataset.prismPainted='1';
 canvas.dataset.prismDpr=String(dpr);
 return true;
}

function paintXmasCanvas(canvas){
 if(!canvas||typeof canvas.getContext!=='function')return false;
 const styleId=canvas.dataset?.xmasStyle||'';
 if(!styleId||!XMAS_STYLE_MAP.has(styleId))return false;
 const tier=Math.max(1,Math.min(6,Math.floor(Number(canvas.dataset.xmasTier)||6)));
 const text=canvas.dataset.xmasText??'';
 const dpr=currentXmasDpr();
 const inLb=Boolean(canvas.closest&&canvas.closest('.lb-row107'));
 const isAurora=XMAS_STYLE_MAP.get(styleId)?.frameShape==='aurora';
 const cropX=inLb&&!isAurora?6:0;
 const cropY=inLb&&!isAurora?3.5:0;
 const viewH=88-cropY*2;
 const viewW=inLb?Math.round(viewH*608/72):600;
 const designW=viewW+cropX*2;
 const cssW=canvas.getBoundingClientRect?Math.round(canvas.getBoundingClientRect().width||0):0;
 const logicalW=cssW>viewW?Math.min(1200,cssW):viewW;
 const logicalH=Math.round(logicalW*viewH/viewW);
 drawDeepChuniTitle(canvas,{style:styleId,tier,text,designWidth:designW,cropX,cropY,width:logicalW,height:logicalH,dpr,includeText:true,enableGlow:true,manageStyle:false});
 canvas.dataset.xmasPainted='1';
 canvas.dataset.xmasDpr=String(dpr);
 canvas.dataset.xmasDesignW=String(designW);
 return true;
}

function shinePrismCanvas(canvas){
 if(!canvas||!canvas.isConnected)return false;
 const prismId=canvas.dataset?.prismId||'';
 const tier=Number(canvas.dataset?.prismTier)||1;
 if(!prismCanShine(prismId,tier)||isPrismMotionDisabled(canvas))return false;
 const token=Symbol();
 canvas.__dcPrismShine=token;
 canvas.dataset.prismShining='1';
 let start,prev=-45;
 function lightPass(now){
  if(!canvas.isConnected||canvas.__dcPrismShine!==token)return;
  if(isPrismMotionDisabled(canvas)){
   delete canvas.__dcPrismShine;
   canvas.dataset.prismShining='0';
   paintPrismCanvas(canvas,undefined);
   return;
  }
  if(start==null)start=now;
  const ms=now-start;
  if(ms-prev>=32||ms>=890){
   if(ms<890&&typeof document!=='undefined'&&document.body?.classList.contains('is-scrolling227')){
    requestAnimationFrame(lightPass);
    return;
   }
   prev=ms;
   paintPrismCanvas(canvas,ms>=890?undefined:Math.min(1,ms/890));
  }
  if(ms<890){
   requestAnimationFrame(lightPass);
  }else{
   delete canvas.__dcPrismShine;
   canvas.dataset.prismShining='0';
  }
 }
 requestAnimationFrame(lightPass);
 return true;
}

let hydrateQueued=false;
let domHooksReady=false;
const pendingCanvases=new Set();

function hydrateSiteTrophies(root,force=false){
 if(typeof document==='undefined')return 0;
 const prismDpr=currentPrismDpr();
 const xmasDpr=currentXmasDpr();
 let count=0;
 if(!root&&!force&&pendingCanvases.size){
  for(const c of pendingCanvases){
   if(!c||!c.isConnected)continue;
   if(c.classList&&c.classList.contains('dc-st-xmas-canvas')){
    if(c.dataset.xmasPainted!=='1'||Number(c.dataset.xmasDpr)!==xmasDpr){
     if(paintXmasCanvas(c))count++;
    }
   }else if(c.dataset.prismPainted!=='1'||Number(c.dataset.prismDpr)!==prismDpr){
    if(paintPrismCanvas(c))count++;
   }
  }
  pendingCanvases.clear();
 }
 const scope=root||document;
 const prismList=scope.querySelectorAll?scope.querySelectorAll(force?'canvas.dc-st-prism-canvas':'canvas.dc-st-prism-canvas[data-prism-painted="0"]'):[];
 for(const c of prismList){
  if(force||c.dataset.prismPainted!=='1'||Number(c.dataset.prismDpr)!==prismDpr){
   if(paintPrismCanvas(c))count++;
  }
 }
 const xmasList=scope.querySelectorAll?scope.querySelectorAll(force?'canvas.dc-st-xmas-canvas':'canvas.dc-st-xmas-canvas[data-xmas-painted="0"]'):[];
 for(const c of xmasList){
  if(force||c.dataset.xmasPainted!=='1'||Number(c.dataset.xmasDpr)!==xmasDpr){
   if(paintXmasCanvas(c))count++;
  }
 }
 return count;
}

function flushHydrate(){
 hydrateQueued=false;
 hydrateSiteTrophies(null,false);
}

function scheduleHydrate(){
 if(typeof document==='undefined')return;
 ensureDomHooks();
 if(hydrateQueued)return;
 hydrateQueued=true;
 if(typeof queueMicrotask==='function')queueMicrotask(flushHydrate);
 else Promise.resolve().then(flushHydrate);
}

function ensureDomHooks(){
 if(domHooksReady||typeof document==='undefined')return;
 domHooksReady=true;

 // Observe newly inserted Prism & Xmas canvases (innerHTML updates, dialogs, lazy tabs)
 if(typeof MutationObserver==='function'&&document.documentElement){
  const mo=new MutationObserver(mutations=>{
   let found=false;
   for(const m of mutations){
    for(const node of m.addedNodes){
     if(node.nodeType!==1)continue;
     if(node.classList&&(node.classList.contains('dc-st-prism-canvas')||node.classList.contains('dc-st-xmas-canvas'))){
      pendingCanvases.add(node);
      found=true;
     }else if(node.firstElementChild&&node.getElementsByTagName&&node.getElementsByTagName('canvas').length&&node.querySelectorAll){
      const cs=node.querySelectorAll('canvas.dc-st-prism-canvas[data-prism-painted="0"],canvas.dc-st-xmas-canvas[data-xmas-painted="0"]');
      if(cs.length){
       for(const c of cs)pendingCanvases.add(c);
       found=true;
      }
     }
    }
   }
   if(found)scheduleHydrate();
  });
  mo.observe(document.documentElement,{childList:true,subtree:true});
 }

 // Exact Prism hover shine (mouse pointer enter, matching DeepChuni-Prism.html)
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse')return;
  const host=e.target&&e.target.closest?e.target.closest('.dc-site-trophy.is-prism'):null;
  if(!host||host.contains(e.relatedTarget))return;
  const canvas=host.querySelector('canvas.dc-st-prism-canvas');
  if(canvas)shinePrismCanvas(canvas);
 },true);

 // Repaint once fonts settle (ensures serif/sans weights match Prism & Studio HTML)
 if(document.fonts&&document.fonts.ready){
  document.fonts.ready.then(()=>hydrateSiteTrophies(document,true)).catch(()=>{});
 }

 // Repaint if DPR changes (e.g., moving window across displays or zoom)
 let lastPrismDpr=currentPrismDpr();
 let lastXmasDpr=currentXmasDpr();
 let resizeTimer=0;
 function checkDprRepaint(){
  const nowPrism=currentPrismDpr();
  const nowXmas=currentXmasDpr();
  if(nowPrism===lastPrismDpr&&nowXmas===lastXmasDpr)return;
  lastPrismDpr=nowPrism;
  lastXmasDpr=nowXmas;
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>hydrateSiteTrophies(document,true),120);
 }
 if(typeof window!=='undefined'&&window.addEventListener){
  window.addEventListener('resize',checkDprRepaint,{passive:true});
 }
 if(typeof matchMedia==='function'){
  let dprMedia=null;
  const bindDprMedia=()=>{
   try{
    if(dprMedia&&dprMedia.removeEventListener)dprMedia.removeEventListener('change',onDprMediaChange);
    const raw=Number(globalThis.devicePixelRatio)||1;
    dprMedia=matchMedia(`(resolution: ${raw}dppx)`);
    if(dprMedia&&dprMedia.addEventListener)dprMedia.addEventListener('change',onDprMediaChange,{once:true});
   }catch{}
  };
  const onDprMediaChange=()=>{
   checkDprRepaint();
   bindDprMedia();
  };
  bindDprMedia();
 }
}

function renderXmasSiteTrophy(spec,{compact=false,dense=false}={}){
 const tier=spec.xmasTier;
 const classes=[
  'dc-site-trophy',
  'is-code',
  'is-xmas',
  'xmas-style-'+spec.xmasStyle,
  'xmas-shape-'+spec.xmasFrameShape,
  'xmas-tier-'+tier,
  'dc-rarity-'+spec.rarity,
  compact?'is-compact':'',
  dense?'dc-fx-dense':'',
  spec.fxEnabled?'':'dc-st-fx-off'
 ].filter(Boolean).join(' ');

 const title=hEsc(spec.xmasText);
 const ariaLabel=[spec.xmasText,spec.xmasRank].filter(Boolean).join(' ');
 scheduleHydrate();

 let fxInner='<i class="dc-xmas-fx-sheen"></i>';
 if(tier>=2)fxInner+='<i class="dc-xmas-fx-bevel"></i>';
 if(tier>=5)fxInner+='<i class="dc-xmas-fx-prism"></i>';

 let sparklesHtml='';
 if(tier===4){
  sparklesHtml='<span class="dc-xmas-sparkles" aria-hidden="true"><i class="dc-xmas-spark s1"></i><i class="dc-xmas-spark s2"></i></span>';
 }else if(tier===5){
  sparklesHtml='<span class="dc-xmas-sparkles" aria-hidden="true"><i class="dc-xmas-spark s1"></i><i class="dc-xmas-spark s2"></i><i class="dc-xmas-spark s3"></i></span>';
 }else if(tier===6){
  sparklesHtml='<span class="dc-xmas-sparkles" aria-hidden="true"><i class="dc-xmas-spark s1"></i><i class="dc-xmas-spark s2"></i><i class="dc-xmas-spark s3"></i><i class="dc-xmas-spark s4"></i><i class="dc-xmas-spark s5"></i></span>';
 }

 return `<span class="${classes}" data-trophy-theme="xmas" data-trophy-renderer="xmas-studio" data-trophy-match="exact" data-trophy-category="${hEsc(spec.category)}" data-xmas-style="${hEsc(spec.xmasStyle)}" data-xmas-tier="${tier}" data-xmas-shape="${hEsc(spec.xmasFrameShape)}" data-trophy-rarity="${hEsc(spec.rarity)}" data-trophy-source="${spec.upgradedFromAsset?'upgraded-art':'code'}" title="${title}">`+
  `<canvas class="dc-st-xmas-canvas" width="600" height="88" data-xmas-style="${hEsc(spec.xmasStyle)}" data-xmas-tier="${tier}" data-xmas-text="${title}" data-xmas-painted="0" role="img" aria-label="${hEsc(ariaLabel)}">${title}</canvas>`+
  `<span class="dc-xmas-fx" aria-hidden="true">${fxInner}</span>`+
  sparklesHtml+
  `</span>`;
}

function renderPrismSiteTrophy(spec,{compact=false,dense=false}={}){
 const classes=[
  'dc-site-trophy',
  'is-code',
  'is-prism',
  'prism-'+spec.prismId,
  spec.fxClass,
  'dc-rarity-'+spec.rarity,
  compact?'is-compact':'',
  dense?'dc-fx-dense':'',
  spec.fxEnabled?'':'dc-st-fx-off'
 ].filter(Boolean).join(' ');

 const title=hEsc(spec.prismText);
 const ariaLabel=[spec.prismText,spec.editionNumber,spec.matchKind==='exact'&&spec.prismItem&&spec.prismItem.tiers>1?ranks[spec.prismTier-1]:''].filter(Boolean).join(' ');
 const fallback=[spec.editionNumber,spec.prismText].filter(Boolean).join(' ');
 scheduleHydrate();

 return `<span class="${classes}" data-trophy-theme="prism" data-trophy-match="${hEsc(spec.matchKind)}" data-trophy-category="${hEsc(spec.category)}" data-prism-id="${hEsc(spec.prismId)}" data-prism-tier="${spec.prismTier}" data-trophy-rarity="${hEsc(spec.rarity)}" data-trophy-source="${spec.upgradedFromAsset?'upgraded-art':'code'}" title="${title}">`+
  `<canvas class="dc-st-prism-canvas" width="608" height="72" data-prism-id="${hEsc(spec.prismId)}" data-prism-tier="${spec.prismTier}" data-prism-text="${title}" data-prism-painted="0" role="img" aria-label="${hEsc(ariaLabel)}">${hEsc(fallback)}</canvas>`+
  `</span>`;
}

function renderSiteTrophyHtml(it,{compact=false,dense=false}={}){
 if(!it)return '';
 const xmas=resolveXmasTrophy(it);
 if(!xmas&&!String(it.name||'').trim())return '';
 const spec=resolveSiteTrophySpec(it);
 if(!spec)return '';
 if(spec.theme==='xmas')return renderXmasSiteTrophy(spec,{compact,dense});
 return renderPrismSiteTrophy(spec,{compact,dense});
}

if(typeof window!=='undefined'){
 window.dcCollectibleFxClass=dcCollectibleFxClass;
 window.resolveSiteTrophySpec=resolveSiteTrophySpec;
 window.renderSiteTrophyHtml=renderSiteTrophyHtml;
 window.drawPrismSiteTrophy=drawTitle;
 window.drawXmasSiteTrophy=drawDeepChuniTitle;
 window.renderXmasSiteTrophy=renderDeepChuniTitle;
 window.hydrateSiteTrophies=hydrateSiteTrophies;
 window.triggerPrismSiteTrophyShine=shinePrismCanvas;
}
})();
