const QQ134_API_ORIGINS=['https://api.bot.qq.com','https://api.sgroup.qq.com'];
const QQ134_TOKEN_ORIGINS=['https://bots.qq.com','https://api.bot.qq.com'];
const QQ132_DIFFS=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const QQ132_DIFF_ALIASES=['BAS|绿谱|绿','ADV|黄谱|黄','EXP|红谱|红','MAS|紫谱|紫','ULT|黑谱|黑','WE|终|彩谱|WORLDSEND'];
const QQ132_VERSIONS={
 '中二节奏2027':24527,'2027':24527,'CN2027':24527,
 '中二节奏2026':23026,'2026':23026,'CN2026':23026,
 'MATE PLUS':25500,'MATE+':25500,MATEPLUS:25500,
 MATE:25000,'X-VERSE-X':24500,XVX:24500,'X-VERSE':24000,XV:24000,VERSE:23000,VRS:23000,
 'LUMINOUS PLUS':22500,LMNP:22500,'LMN+':22500,LUMINOUS:22000,LMN:22000,
 'SUN PLUS':21500,'SUN+':21500,SUN:21000,
 'NEW PLUS':20500,'NEW+':20500,NEW:20000,
 'PARADISE LOST':15500,PL:15500,PARADISE:15000,PARA:15000,
 'CRYSTAL PLUS':14500,'CRYS+':14500,'CRY+':14500,CRYSTAL:14000,CRYS:14000,CRY:14000,
 'AMAZON PLUS':13500,'AMZ+':13500,'AMA+':13500,AMAZON:13000,AMZ:13000,AMA:13000,
 'STAR PLUS':12500,'STAR+':12500,STAR:12000,
 'AIR PLUS':11500,'AIR+':11500,AIR:11000,
 'CHUNITHM PLUS':10500,'ORIGIN PLUS':10500,'ORI+':10500,'CHUNI+':10500,'无印+':10500,'無印+':10500,
 ORIGIN:10000,ORI:10000,'无印':10000,'無印':10000
};
const QQ132_VERSION_DISPLAY151=Object.fromEntries(CONSTANT_VERSIONS.map(v=>[v.version,v.label]));
const QQ132_COMMANDS={
 帮助:'help',菜单:'help',指令:'help',help:'help','?':'help','？':'help',状态:'status',
 群设置:'group_config',大肥鹅群设置:'group_config',
 查歌:'song',搜歌:'song',谱面:'song',歌:'song',cg:'song',CG:'song',
 查谱:'chart',查譜:'chart',查谱面:'chart',查譜面:'chart',
 版本:'version_songs',版本曲目:'version_songs',版本查歌:'version_songs',ver:'version_songs',VER:'version_songs',
 版本称号:'version_trophy',称号进度:'version_trophy',版本进度:'version_trophy',牌子:'version_trophy',牌子进度:'version_trophy',版本牌:'version_trophy',vt:'version_trophy',VT:'version_trophy',
 legend:'version_trophy_legend',LEGEND:'version_trophy_legend',tribute:'version_trophy_tribute',TRIBUTE:'version_trophy_tribute',spirit:'version_trophy_spirit',SPIRIT:'version_trophy_spirit',
 定数表:'constants',定数查歌:'constant',定数:'const_auto',ds:'const_auto',DS:'const_auto',
 拟合定数表:'fitted_constants',拟合ds:'fitted_constants',拟合DS:'fitted_constants',nhds:'fitted_constants',NHDS:'fitted_constants',fitds:'fitted_constants',FITDS:'fitted_constants',
 随机:'random',sj:'random',SJ:'random',
 随机企鹅:'random_penguin',随企鹅:'random_penguin',企鹅换装:'random_penguin',随机换装:'random_penguin',randompenguin:'random_penguin',RANDOMPENGUIN:'random_penguin',
 鸟率:'sss',sss:'sss',SSS:'sss','SSS率':'sss','sss率':'sss',
 鸟加率:'sssp','鸟+':'sssp','鸟+率':'sssp',sssp:'sssp',SSSP:'sssp','SSS+':'sssp','sss+':'sssp','SSS+率':'sssp','sss+率':'sssp','sssp率':'sssp','SSSP率':'sssp',
 'AJC率':'ajc','ajc率':'ajc',理论值率:'ajc',理论率:'ajc',AJC:'ajc',ajc:'ajc','MAX率':'ajc','max率':'ajc',
 'AJ率':'aj','aj率':'aj',全正义率:'aj',AJ:'aj',aj:'aj',
 'FC率':'fc','fc率':'fc',全连率:'fc',FC:'fc',fc:'fc',
 'SS+率':'ssp','ss+率':'ssp','SSP率':'ssp','ssp率':'ssp',SSP:'ssp',ssp:'ssp','SS+':'ssp','ss+':'ssp',
 'SS率':'ss','ss率':'ss',SS:'ss',ss:'ss',
 'S+率':'sp','s+率':'sp','SP率':'sp','sp率':'sp',SP:'sp',sp:'sp','S+':'sp','s+':'sp',
 'S率':'s','s率':'s',
 绑定:'bind',解绑:'unbind',绑定状态:'link',
 同步:'sync',同步数据:'sync',同步成绩:'sync',刷新:'sync',刷新数据:'sync',刷新成绩:'sync',更新成绩:'sync',sync:'sync',SYNC:'sync',
 传分:'upload_score',录入:'upload_score',改分:'upload_score',update:'upload_score',UPDATE:'upload_score',upd:'upload_score',UPD:'upload_score',
 撤销传分:'undo_score',撤回传分:'undo_score',恢复分数:'undo_score',undo:'undo_score',UNDO:'undo_score',
 数据源:'source',切换数据源:'source',选择数据源:'source',切源:'source',选源:'source',换源:'source',查看数据源:'source',我的数据源:'source',source:'source',SOURCE:'source',sources:'source',SOURCES:'source',src:'source',SRC:'source',
 合并数据源:'merge_source',合并源:'merge_source',合源:'merge_source',多源:'merge_source',多源合并:'merge_source',merge:'merge_source',MERGE:'merge_source',
 取消合并:'unmerge_source',关闭合并:'unmerge_source',单源:'unmerge_source',
 默认含删除曲:'pref_deleted',默认删除曲:'pref_deleted',含删除曲:'pref_deleted',删除曲默认:'pref_deleted',
 OP:'op',op:'op',我的OP:'op',等级OP:'op',分类OP:'category',
 分数列表:'scores',分数:'scores',列表:'scores',fs:'scores',FS:'scores',
 拟合分数列表:'fitted_scores',拟合分数:'fitted_scores',拟合fs:'fitted_scores',拟合FS:'fitted_scores',nhfs:'fitted_scores',NHFS:'fitted_scores',fitfs:'fitted_scores',FITFS:'fitted_scores',
 查分:'score',单曲成绩:'score',分:'score',cf:'score',CF:'score',
 B50:'b50',b50:'b50',b:'b50',B:'b50',
 混合b50:'mixed_b50',混合B50:'mixed_b50',混合b:'mixed_b50',混合B:'mixed_b50',混合分表:'mixed_b50',全曲混合:'mixed_b50',混合:'mixed_b50',
 hb50:'mixed_b50',HB50:'mixed_b50',mb50:'mixed_b50',MB50:'mixed_b50',m50:'mixed_b50',M50:'mixed_b50',mixed50:'mixed_b50',MIXED50:'mixed_b50',mixed:'mixed_b50',MIXED:'mixed_b50',
 混合b30:'mixed_b30',混合B30:'mixed_b30',hb30:'mixed_b30',HB30:'mixed_b30',mb30:'mixed_b30',MB30:'mixed_b30',m30:'mixed_b30',M30:'mixed_b30',mixed30:'mixed_b30',MIXED30:'mixed_b30',
 拟合b50:'fitted_b50',拟合B50:'fitted_b50',拟合定数b50:'fitted_b50',拟合定数B50:'fitted_b50',拟合分表:'fitted_b50',拟合b:'fitted_b50',拟合B:'fitted_b50',拟合:'fitted_b50',
 nhb50:'fitted_b50',NHB50:'fitted_b50',nhb:'fitted_b50',NHB:'fitted_b50',fitb50:'fitted_b50',FITB50:'fitted_b50',
 拟合b30:'fitted_b30',拟合B30:'fitted_b30',nhb30:'fitted_b30',NHB30:'fitted_b30',
 分表:'combo',自定义分表:'combo',fb:'combo',FB:'combo',
 小游戏:'game_menu',猜歌游戏:'game_menu',查歌游戏:'game_menu',猜歌菜单:'game_menu',games:'game_menu',GAMES:'game_menu',
 猜歌:'game_lens',猜曲绘:'game_lens',曲绘猜歌:'game_lens',曲绘:'game_lens',lens:'game_lens',LENS:'game_lens',
 看谱猜歌:'game_chartle',猜谱:'game_chartle',chartle:'game_chartle',CHARTLE:'game_chartle',
 开字母:'game_letters',字母猜歌:'game_letters',letters:'game_letters',LETTERS:'game_letters',
 wordle:'game_wordle',WORDLE:'game_wordle',猜属性:'game_wordle',属性猜歌:'game_wordle',
 高低擂台:'game_hl',高低:'game_hl',比大小:'game_hl',hl:'game_hl',HL:'game_hl',
 高:'game_hl_high',更高:'game_hl_high',higher:'game_hl_high',HIGHER:'game_hl_high',
 相等:'game_hl_equal',一样:'game_hl_equal',同:'game_hl_equal',equal:'game_hl_equal',EQUAL:'game_hl_equal',
 低:'game_hl_low',更低:'game_hl_low',lower:'game_hl_low',LOWER:'game_hl_low',
 猜:'game_guess',答:'game_guess',guess:'game_guess',GUESS:'game_guess',c:'game_guess',C:'game_guess',
 开:'game_open',开字:'game_open',open:'game_open',OPEN:'game_open',k:'game_open',K:'game_open',
 提示:'game_hint',线索:'game_hint',放大:'game_hint',扩展谱面:'game_hint',加小节:'game_hint',hint:'game_hint',HINT:'game_hint',
 换一段:'game_reroll',换谱段:'game_reroll',换切片:'game_reroll',reroll:'game_reroll',REROLL:'game_reroll',
 放弃:'game_giveup',揭晓:'game_giveup',答案:'game_giveup',不猜了:'game_giveup',退出猜歌:'game_giveup',giveup:'game_giveup',GIVEUP:'game_giveup',
 下一页:'page',next:'page'
};
const QQ153_RATE_METRICS={
 adoption30:{label:'B30采用',cmd:'B30采用率'},
 sssp:{label:'SSS+',cmd:'sssp'},
 sss:{label:'SSS',cmd:'sss'},
 ajc:{label:'AJC',cmd:'ajc'},
 aj:{label:'AJ',cmd:'aj'},
 fc:{label:'FC',cmd:'fc'},
 ssp:{label:'SS+',cmd:'ssp'},
 ss:{label:'SS',cmd:'ss'},
 sp:{label:'S+',cmd:'sp'},
 s:{label:'S',cmd:'s'}
};
const QQ153_SONG_VERSIONS=CONSTANT_VERSIONS.filter(v=>!v.baseVersion).map(v=>({version:v.version,label:v.label,aliases:v.aliases}));
const QQ153_SONG_VER_MAP=(()=>{
 const m=new Map();
 const keyOf=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\-_]+/g,'');
 for(const item of QQ153_SONG_VERSIONS){
  m.set(keyOf(item.label),item);
  for(const a of item.aliases)m.set(keyOf(a),item);
 }
 return m;
})();
const QQ153_VER_COLLISION_IDS=new Set([11000,12000,23000]);
// QQ's menu only accepts a slash command without spaces. Expand the presets to
// the same arguments the regular typed commands already use.
const QQ133_MENU_PRESETS={
 查歌daphnis:{name:'song',input:'Daphnis'},
 '定数表13+':{name:'constants',input:'13+'},
 鸟率15:{name:'sss',input:'15'},
 '鸟加率14+':{name:'sssp',input:'14+'},
 'ajc率15':{name:'ajc',input:'15'},
 随机14:{name:'random',input:'14'},
 '分数列表13+':{name:'scores',input:'13+'},
 '定数表14+':{name:'constants',input:'14+'},
 B50:{name:'b50',input:''},
 '分表aj50':{name:'combo',input:'AJ50'},
 '分表纯鸟':{name:'combo',input:'纯鸟'},
 '分表名刀':{name:'combo',input:'名刀'},
 '分表低难度op更高':{name:'combo',input:'低难度OP更高'},
 '等级op13+':{name:'op',input:'13+'},
 分类op定数:{name:'category',input:'定数'}
};
const qq132Encoder=new TextEncoder();
const qq132Hex=value=>Array.from(new Uint8Array(value),byte=>byte.toString(16).padStart(2,'0')).join('');
const qq132Bytes=value=>Uint8Array.from(value.match(/../g),byte=>parseInt(byte,16));
const QQ154_BIND_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const qq154WebCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>QQ154_BIND_ALPHABET[b&31]).join('');
const qq154WebCodePattern=/^[A-HJ-NP-Z2-9]{8}$/;
const qq132Level=/^(?:[1-9]|1[0-6])\+?$/;
const qq132Id=/^[A-Za-z0-9_+./=:~!-]{1,256}$/;
const qq132KeyCache=new Map(),qq132TokenCache=new Map();
let qq132ChuniIndex;
const QQ217_APP_ID_RE=/^\d{6,20}$/;

function qqBotListCreds217(env){
 const map=new Map();
 const primaryId=String(env?.QQ_BOT_APP_ID||'').trim();
 const primarySecret=typeof env?.QQ_BOT_SECRET==='string'?env.QQ_BOT_SECRET.trim():'';
 if(primaryId&&primarySecret){
  map.set(primaryId,{appId:primaryId,secret:primarySecret,isPrimary:true});
 }
 const rawExtra=env?.QQ_BOT_EXTRA_APPS;
 if(typeof rawExtra==='string'&&rawExtra.trim()){
  try{
   const parsed=JSON.parse(rawExtra);
   if(Array.isArray(parsed)){
    for(const item of parsed){
     const aid=String(item?.appId??item?.appid??item?.id??'').trim();
     const sec=typeof item?.secret==='string'?item.secret.trim():(typeof item?.clientSecret==='string'?item.clientSecret.trim():'');
     if(QQ217_APP_ID_RE.test(aid)&&sec&&!map.has(aid)){
      map.set(aid,{appId:aid,secret:sec,isPrimary:false});
     }
    }
   }else if(parsed&&typeof parsed==='object'){
    for(const [k,v] of Object.entries(parsed)){
     const aid=String(k||'').trim();
     const sec=typeof v==='string'?v.trim():(typeof v?.secret==='string'?v.secret.trim():'');
     if(QQ217_APP_ID_RE.test(aid)&&sec&&!map.has(aid)){
      map.set(aid,{appId:aid,secret:sec,isPrimary:false});
     }
    }
   }
  }catch{
   console.warn('QQ bot extra apps JSON parse failed; ignoring extra apps');
  }
 }
 return map;
}

function qqBotResolveCreds(env,requestedAppId=null){
 const map=qqBotListCreds217(env);
 const req=requestedAppId==null?'':String(requestedAppId).trim();
 if(req)return map.get(req)||null;
 const primaryId=String(env?.QQ_BOT_APP_ID||'').trim();
 return primaryId?(map.get(primaryId)||null):null;
}

function qq132InvalidateToken(appId){
 const k=String(appId||'').trim();
 if(k)qq132TokenCache.delete(k);
}

function qq217BotScopePrefix(event){
 if(!event?.botAppId||event.isPrimaryBot!==false)return '';
 return String(event.botAppId)+':';
}

function qq132Keys(secret){
 const cached=qq132KeyCache.get(secret);
 if(cached)return cached;
 const bytes=qq132Encoder.encode(secret),prefix=qq132Bytes('302e020100300506032b657004220420');
 const pkcs8=new Uint8Array(prefix.length+32);
 pkcs8.set(prefix);
 for(let i=0;i<32;i++)pkcs8[prefix.length+i]=bytes[i%bytes.length];
 const keys=(async()=>{
  const privateKey=await crypto.subtle.importKey('pkcs8',pkcs8,'Ed25519',true,['sign']);
  const {x}=await crypto.subtle.exportKey('jwk',privateKey);
  const publicKey=await crypto.subtle.importKey('jwk',{kty:'OKP',crv:'Ed25519',x},'Ed25519',false,['verify']);
  return {privateKey,publicKey};
 })();
 if(qq132KeyCache.size>=32)qq132KeyCache.delete(qq132KeyCache.keys().next().value);
 qq132KeyCache.set(secret,keys);
 return keys;
}
function qq132Fresh(timestamp){
 return /^\d{10}$/.test(timestamp)&&Math.abs(Date.now()-Number(timestamp)*1000)<300000;
}
function qq217TsMs(value){
 const s=String(value??'');
 if(/^\d{10}$/.test(s))return Number(s)*1000;
 if(/^\d{13}$/.test(s))return Number(s);
 return NaN;
}
function qq217FreshTs(value){
 const ms=qq217TsMs(value);
 return Number.isFinite(ms)&&Math.abs(Date.now()-ms)<300000;
}
async function qq217TraceWebhook(env,request,pathToken,receivedAppId,envelope){
 if(!env?.DB)return;
 try{
  const info={
   at:new Date().toISOString(),
   path:pathToken?(QQ217_APP_ID_RE.test(pathToken)?'appid':'custom'):'legacy',
   pathTail:pathToken?String(pathToken).slice(-6):'',
   ua:String(request.headers.get('User-Agent')||'').slice(0,48),
   appIdTail:receivedAppId?String(receivedAppId).slice(-4):'',
   op:envelope?.op??null,
   type:String(envelope?.t||'').slice(0,32),
   cfRay:String(request.headers.get('CF-Ray')||'').slice(0,32)
  };
  await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
   .bind('diag217:webhook',JSON.stringify(info),Date.now()+604800000).run();
  if(receivedAppId){
   await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
    .bind('diag217:wh:'+String(receivedAppId).slice(-4),JSON.stringify(info),Date.now()+604800000).run();
  }
 }catch{}
}
const qq195SeenMsgIds=new Map();
function qq195ClaimLocalMsg(key){
 const now=Date.now();
 const exp=qq195SeenMsgIds.get(key);
 if(exp&&exp>now)return false;
 if(qq195SeenMsgIds.size>500){
  for(const [k,v] of qq195SeenMsgIds)if(v<=now||qq195SeenMsgIds.size>400)qq195SeenMsgIds.delete(k);
 }
 qq195SeenMsgIds.set(key,now+120000);
 return true;
}
const QQ195_BARE_CHAT_BLOCK=/^(?:怎么|为什|能不|好不|好难|好低|好高|太|真|啊|吗|呢|吧|的|了|是|有|没|不|都|就|还|又|才|也|会|要|想|看|说|问|来|去|给|把|被|在|和|跟|像|比|功能|系统|指令|用法|问题|bug)/i;
const QQ195_BARE_POOL_OK=/^(?:(?:[1-9]|1[0-6])(?:\+|\.\d(?:\s*[-~～至到]\s*(?:[1-9]|1[0-6])(?:\.\d)?)?)?|cn|jp|intl|国服|日服|国际服|mate|xvx|xv|verse|lmn|sun|new|pl|cry|ama|star|air|origin|ult|mas|exp|黑谱|紫谱|红谱|好猜|简单|easy|标准|普通|normal|偏难|困难|难|hard|地狱|hell|物量|notes|bpm|年代|ver|定数|pops|anime|niconico|东方|東方|variety|原创|original|gekimai|音击|舞萌|乐曲种类|曲风|主题)/i;
function qq195ExtractContent(event){
 if(typeof event?.content==='string'&&event.content.trim())return event.content;
 if(Array.isArray(event?.msg_elements)&&event.msg_elements.length){
  const parts=[];
  for(const el of event.msg_elements){
   const txt=el?.text_element?.content;
   if(typeof txt==='string'&&txt)parts.push(txt);
  }
  if(parts.length)return parts.join('');
 }
 return typeof event?.content==='string'?event.content:'';
}
function qq195AllowBareGroup(cleaned,cmd){
 const norm=cleaned.normalize('NFKC').trim();
 const n=cmd.name,inp=String(cmd.input||'').trim();
 if(n==='help'){
  return /^(?:help|大肥鹅帮助|大肥鹅菜单|大肥鹅指令)$/i.test(norm)?cmd:null;
 }
 if(n==='group_config'){
  return /^(?:大肥鹅\s*)?群设置(?:\s+|$)/i.test(norm)?cmd:null;
 }
 if(n==='b50'||n==='old30'||n==='mixed_b50'||n==='fitted_b50'){
  return /^(?:b(?:202[67]|[1-9]\d{1,2})|old\s*b?30|o30|旧曲?\s*b?30|(?:混合|全曲混合|拟合定数|拟合)(?:站内|站外|混合)?b\d{1,3}|(?:混合|全曲混合|拟合定数|拟合)分表|拟合定数b50|(?:hb|mb|nhb|fitb)\d{1,3}|nhb|fitb50|b\d{1,3}(?:混合|拟合定数|拟合))(?:\s+|$|(?=cn|jp|intl|mate|xvx|xv|202[67]|日服|国服|国际服|站内|站外|混合|主题|源|mas|ult|exp|adv|bas|aj|fc|sss))/i.test(norm)?cmd:null;
 }
 if(n==='song'||n==='chart'||n==='score'){
  if(!inp||norm.length>80||QQ195_BARE_CHAT_BLOCK.test(inp))return null;
  if(n==='song'&&inp.length<=48&&/(?:是什么歌|是什么曲子?|是哪首歌|是啥歌|是哪曲)[?？呀啊呢吗嘛吧]*$/.test(norm))return cmd;
  return /^(?:(?:查歌|搜歌|查谱面|查譜面|查谱|查譜|查分)\s*\S|(?:cg|cf)(?:\s+\S|(?=[\u4e00-\u9fff\u3040-\u30ff])))/i.test(norm)?cmd:null;
 }
 if(n==='constants'||n==='constant'||n==='const_auto'||n==='fitted_constants'){
  return /^(?:拟合定数表|拟合ds|nhds|fitds|定数表|定数查歌|定数|ds)\s*(?:[1-9]|1[0-6])(?:\+|\.\d(?:\s*[-~～至到]\s*(?:[1-9]|1[0-6])(?:\.\d)?)?)?(?:\s|$|拟合|站内|站外|混合|日服|国服|国际服|jp|cn|intl|mate|xvx|xv|202[67]|mas|ult|exp|adv|bas|紫|黑|红|黄|绿|主题|源)/i.test(norm)?cmd:null;
 }
 if(n==='scores'||n==='fitted_scores'){
  return /^(?:拟合分数列表|拟合分数|拟合fs|nhfs|fitfs|分数列表|分数|fs)\s*(?:[1-9]|1[0-6])(?:\+|\.\d)?/i.test(norm)?cmd:null;
 }
 if(n==='combo'){
  if(!inp||norm.length>80||/^(?:怎么|为什|能不|好不|好难|好低|好高|功能|系统|指令|用法|问题|bug)/i.test(inp))return null;
  return /^(?:自定义分表|分表|fb)(?:\s+\S|(?=[-\dA-Z\u4e00-\u9fff\u3040-\u30ff]))/i.test(norm)?cmd:null;
 }
 if(n==='pref_deleted'){
  return /^(?:默认含删除曲|默认删除曲|含删除曲|删除曲默认)(?:\s*(?:开|开启|启用|包含|是|on|1|true|关|关闭|停用|不含|排除|否|off|0|false|状态))?$/i.test(norm)?cmd:null;
 }
 if(n==='op'||n==='category'){
  if(/^我的\s*op(?:\s|$)/i.test(norm))return cmd;
  if(/^(?:等级\s*op|分类\s*op)\s*\S/i.test(norm)&&!QQ195_BARE_CHAT_BLOCK.test(inp))return cmd;
  if(/^op\s*(?:(?:[1-9]|1[0-6])(?:\+|\.\d(?:\s*[-~～至到]\s*(?:[1-9]|1[0-6])(?:\.\d)?)?)?|(?:细定数|定数|等级|版本|乐曲种类|曲风|难度|分类|全谱|全谱面|日服|国服|国际服|cn|jp|intl|mate|xvx|xv|202[67])(?:\s|$))/i.test(norm))return cmd;
  return null;
 }
 if(n==='version_songs'||n==='version_trophy'||n==='version_trophy_legend'||n==='version_trophy_tribute'||n==='version_trophy_spirit'){
  if(!inp||norm.length>60||QQ195_BARE_CHAT_BLOCK.test(inp))return null;
  return /^(?:版本曲目|版本查歌|版本称号|称号进度|版本进度|牌子进度|版本牌|vt|legend|tribute|spirit)(?:\s+\S|(?=[\u4e00-\u9fff a-z0-9+]))/i.test(norm)&&!/^(?:版本|牌子|ver)(?:\s|$)/i.test(norm)?cmd:null;
 }
 if(Object.hasOwn(QQ153_RATE_METRICS,n)){
  if(/^s\b/i.test(norm)&&!/^s(?:率|\+)/i.test(norm))return null;
  return /(?:^|\s|率|\+|[a-z])(?:[1-9]|1[0-6])(?:\+|\.\d)?(?:\s|$|[-~～至到]|日服|国服|国际服|jp|cn|intl|仅站内|站内|仅站外|站外|合并|同分段|同段|分段|r\d|mas|ult|exp|adv|bas|紫|黑|红|黄|绿|升序|asc)/i.test(norm)?cmd:null;
 }
 if(n==='random'){
  return /^(?:随机|sj)\s*(?:[1-9]|1[0-6])(?:\+|\.\d)?(?:\s|$)/i.test(norm)?cmd:null;
 }
 if(n==='random_penguin'){
  return /^(?:随机企鹅|随企鹅|企鹅换装|随机换装|randompenguin)(?:\s|$)/i.test(norm)?cmd:null;
 }
 if(n==='bind'){
  return qq154WebCodePattern.test(inp.toUpperCase())?cmd:null;
 }
 if(n==='sign_in')return cmd;
 if(n==='sync'){
  return /^(?:同步(?:数据|成绩)?|刷新(?:数据|成绩)?|更新成绩|sync)(?:\s+(?:全部|所有|all|\*|\d{1,2}|落雪|水鱼|json))?$/i.test(norm)?cmd:null;
 }
 if(n==='upload_score'||n==='undo_score'){
  if(!inp||norm.length>120)return null;
  return /^(?:传分|录入|update|撤销传分|撤回传分|恢复分数)\s+\S/i.test(norm)?cmd:null;
 }
 if(n==='link'){
  return /^绑定状态$/i.test(norm)?cmd:null;
 }
 if(n==='source'||n==='merge_source'||n==='unmerge_source'){
  if(/^(?:数据源|我的数据源|查看数据源|取消合并|关闭合并)$/i.test(norm))return cmd;
  if(/^(?:切换数据源|选择数据源|合并数据源|多源合并|切源|选源|换源|合并源|合源|多源)(?:\s+\S.*)?$/i.test(norm)&&!QQ195_BARE_CHAT_BLOCK.test(inp))return cmd;
  return null;
 }
 if(n==='game_menu'){
  return /^(?:小游戏|猜歌游戏|猜歌菜单)$/i.test(norm)?cmd:null;
 }
 if(n==='game_lens'||n==='game_chartle'||n==='game_letters'||n==='game_wordle'||n==='game_hl'){
  if(/^(?:看谱猜歌|猜曲绘|曲绘猜歌|开字母|高低擂台|属性猜歌|字母猜歌|chartle|wordle|猜歌)$/i.test(norm))return cmd;
  if(/^(?:看谱猜歌|猜曲绘|曲绘猜歌|开字母|高低擂台|属性猜歌|字母猜歌|chartle|wordle|猜歌)\s*(\S+)/i.test(norm)){
   return QQ195_BARE_POOL_OK.test(inp)?cmd:null;
  }
  return null;
 }
 if(n==='game_guess'){
  return /^(?:猜|答)\s+\S/.test(norm)&&norm.length<=80?{...cmd,requiresActiveGame:true}:null;
 }
 if(n==='game_open'){
  return /^开\s+[\p{L}\p{N}]$/u.test(norm)?{...cmd,requiresActiveGame:true}:null;
 }
 if(n==='game_hint'){
  return /^(?:提示|放大|扩展谱面|加小节)$/.test(norm)?{...cmd,requiresActiveGame:true}:null;
 }
 if(n==='game_reroll'){
  return /^(?:换一段|换谱段|换切片)$/.test(norm)?{...cmd,requiresActiveGame:true}:null;
 }
 if(n==='game_giveup'){
  return /^(?:放弃|揭晓|不猜了|退出猜歌)$/.test(norm)?{...cmd,requiresActiveGame:true}:null;
 }
 if(n==='game_hl_high'||n==='game_hl_equal'||n==='game_hl_low'){
  return /^(?:高|低|相等)$/.test(norm)?{...cmd,requiresActiveGame:true}:null;
 }
 if(['group_rank','group_op_rank','group_guess_rank','group_rank_opt'].includes(n)){
  return cmd;
 }
 if(n==='challenge_board'){
  return norm.length<=70&&!QQ195_BARE_CHAT_BLOCK.test(inp)?cmd:null;
 }
 if(n==='group_song'){
  return inp&&norm.length<=70&&!QQ195_BARE_CHAT_BLOCK.test(inp)?cmd:null;
 }
 if(n==='group_h2h'){
  return /^(?:踩头|对比|pk)(?:\s+\S|$)/i.test(norm)&&norm.length<=90?cmd:null;
 }
 return null;
}
function qq195ParseGroupFull(event,appId){
 const raw=qq195ExtractContent(event);
 if(typeof raw!=='string'||raw.length>500)return {command:null,passiveGroup:true,reason:'bad_content',rawCmd:null,len:0};
 const mentions=Array.isArray(event?.mentions)?event.mentions:[];
 const mentionedBot=mentions.some(m=>m&&(
  m.is_you===true||
  (appId&&(String(m.id||'')===appId||String(m.app_id||'')===appId))||
  (m.bot===true&&(/大肥鹅|deepchuni/i.test(String(m.username||''))||!m.id))
 ));
 if(mentionedBot){
  const cmd=qq132Parse(raw);
  return {command:cmd,passiveGroup:false,reason:cmd?'ok_at':'at_nomatch',rawCmd:cmd?.name||null,len:raw.length};
 }
 const cleaned=raw.replace(/[\u200B-\u200D\uFEFF]/g,'').trim();
 if(!cleaned)return {command:null,passiveGroup:true,reason:'empty',rawCmd:null,len:0};
 if(/^(?:<@!?[^<>]{1,128}>|@[^\s@]{1,64})/.test(cleaned))return {command:null,passiveGroup:true,reason:'at_other',rawCmd:null,len:cleaned.length};
 const prefMatch=cleaned.match(/^([/／!！.。])\s*(?![/／!！.。])([\s\S]+)$/);
 if(prefMatch){
  const body=prefMatch[2].trim();
  if(!body)return {command:null,passiveGroup:true,reason:'empty_prefix',rawCmd:null,len:cleaned.length};
  const cmd=qq132Parse(body);
  return {command:cmd,passiveGroup:false,reason:cmd?'ok_prefix':'prefix_nomatch',rawCmd:cmd?.name||null,len:cleaned.length};
 }
 const cmd=qq132Parse(cleaned);
 if(!cmd)return {command:null,passiveGroup:true,reason:'bare_nomatch',rawCmd:null,len:cleaned.length};
 const checked=qq195AllowBareGroup(cleaned,cmd);
 return {command:checked,passiveGroup:true,reason:checked?'ok_bare':'bare_filtered',rawCmd:cmd.name,len:cleaned.length};
}
async function qq132Webhook(request,env,ctx,pathAppId=null){
 if(!env?.DB)return json({ok:false},503);
 const cleanPathId=pathAppId==null?'':String(pathAppId).trim().replace(/\/+$/,'');
 if(cleanPathId&&!/^[A-Za-z0-9_-]{1,64}$/.test(cleanPathId))return json({ok:false},401);
 const receivedAppIdRaw=request.headers.get('X-Bot-Appid');
 const receivedAppId=receivedAppIdRaw==null?null:String(receivedAppIdRaw).trim();
 const hasHeaderId=receivedAppId!=null&&receivedAppId!=='';
 const pathBotCreds=cleanPathId&&QQ217_APP_ID_RE.test(cleanPathId)?qqBotResolveCreds(env,cleanPathId):null;
 const headerBotCreds=hasHeaderId?qqBotResolveCreds(env,receivedAppId):null;
 // A path-specific callback already identifies the bot; an empty/absent header is tolerated there.
 // Custom (non-AppID) paths are still routable by the platform's X-Bot-Appid header.
 if(hasHeaderId&&!headerBotCreds)return json({ok:false},401);
 if(cleanPathId&&/^\d+$/.test(cleanPathId)&&!pathBotCreds)return json({ok:false},401);
 if(pathBotCreds&&hasHeaderId&&receivedAppId!==cleanPathId)return json({ok:false},401);
 if(!cleanPathId&&receivedAppIdRaw!=null&&!hasHeaderId)return json({ok:false},401);
 const botCreds=headerBotCreds||pathBotCreds||(!cleanPathId?qqBotResolveCreds(env,null):null);
 if(!botCreds){
  const anyConfigured=qqBotListCreds217(env).size>0;
  return json({ok:false},anyConfigured?401:503);
 }
 const {appId,secret,isPrimary}=botCreds;
 if(Number(request.headers.get('Content-Length'))>32768||!request.body)return json({ok:false},413);
 const reader=request.body.getReader(),chunks=[];
 let size=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  size+=value.byteLength;
  if(size>32768){
   await reader.cancel();
   return json({ok:false},413);
  }
  chunks.push(value);
 }
 const raw=new Uint8Array(size);
 let offset=0;
 for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.length;}
 let envelope;
 try{envelope=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));}
 catch{return json({ok:false},400);}
 const event=envelope?.d;
 if(envelope?.op===13){
  // Callback URL validation: platform routes by URL/header, we sign the challenge with this bot's secret.
  if(!hasHeaderId&&!(pathBotCreds&&cleanPathId===appId))return json({ok:false},401);
  if(hasHeaderId&&receivedAppId!==appId)return json({ok:false},401);
  const token=event?.plain_token,timestamp=event?.event_ts;
  const tokenOk=typeof token==='string'&&token.length>=1&&token.length<=256&&!/[\u0000-\u001f\u007f]/.test(token);
  if(!tokenOk||!qq217FreshTs(timestamp)){
   console.warn('QQ bot callback rejected','bot=*'+(appId.slice(-4)||'----'),'token='+(tokenOk?'ok':'bad'),'ts='+(qq217FreshTs(timestamp)?'ok':'stale'),'hdr='+(hasHeaderId?'yes':'no'));
   return json({ok:false},400);
  }
  await qq217TraceWebhook(env,request,cleanPathId,receivedAppId,envelope);
  const {privateKey}=await qq132Keys(secret);
  const signature=await crypto.subtle.sign('Ed25519',privateKey,qq132Encoder.encode(String(timestamp)+token));
  console.info('QQ bot callback verified','bot=*'+(appId.slice(-4)||'----'));
  return json({plain_token:token,signature:qq132Hex(signature)});
 }
 const timestamp=request.headers.get('X-Signature-Timestamp'),signature=request.headers.get('X-Signature-Ed25519');
 if(!qq132Fresh(timestamp)||!/^[A-Fa-f0-9]{128}$/.test(signature||''))return json({ok:false},401);
 const signed=new Uint8Array(timestamp.length+raw.length);
 signed.set(qq132Encoder.encode(timestamp));
 signed.set(raw,timestamp.length);
 const {publicKey}=await qq132Keys(secret);
 if(!await crypto.subtle.verify('Ed25519',publicKey,qq132Bytes(signature),signed))return json({ok:false},401);
 await qq217TraceWebhook(env,request,cleanPathId,receivedAppId,envelope);
 if(envelope.op===0){
  const groupAt=envelope.t==='GROUP_AT_MESSAGE_CREATE';
  const groupFull=envelope.t==='GROUP_MESSAGE_CREATE';
  const group=groupAt||groupFull,direct=envelope.t==='C2C_MESSAGE_CREATE';
  if(group||direct){
   if(groupFull&&event?.author?.bot===true){
    if(env.QQ_BOT_DEBUG_LOG==='1')console.info('QQ bot event ignored','bot author');
   }else{
    const recipient=group?(event?.group_openid||event?.group_id):(event?.author?.user_openid||event?.author?.id);
    const sender=group?(event?.author?.member_openid||event?.author?.id||event?.author?.user_openid):recipient;
    const rawUnion=event?.author?.union_openid;
    const unionOpenid=typeof rawUnion==='string'&&qq132Id.test(rawUnion)?rawUnion:'';
    const memberRole=String(event?.author?.member_role||'').toLowerCase();
    const dmTargetOpenid=String(event?.author?.user_openid||event?.author?.id||'');
    const peerMentions=(Array.isArray(event?.mentions)?event.mentions:[])
     .filter(m=>m&&!m.is_you&&!m.bot&&(!appId||(String(m.id||'')!==appId&&String(m.app_id||'')!==appId)))
     .map(m=>({
      openid:String(m.member_openid||m.user_openid||m.id||'').trim(),
      unionOpenid:String(m.union_openid||'').trim(),
      username:String(m.username||m.nick||'').trim()
     }))
     .filter(m=>m.openid||m.unionOpenid||m.username);
    let command=null,passiveGroup=false,diagReason='',diagRawCmd=null,diagLen=0;
    if(groupFull){
     const parsed195=qq195ParseGroupFull(event,appId);
     command=parsed195.command;passiveGroup=parsed195.passiveGroup;
     diagReason=parsed195.reason;diagRawCmd=parsed195.rawCmd;diagLen=parsed195.len;
    }else{
     command=qq132Parse(qq195ExtractContent(event));
    }
    const metaOk=[recipient,sender,event?.id].every(value=>typeof value==='string'&&qq132Id.test(value));
    if(command&&metaOk){
     ctx.waitUntil(qq132Handle(env,{recipient,sender,unionOpenid,group,passiveGroup,memberRole,dmTargetOpenid,mentions:peerMentions,messageId:event.id,botAppId:appId,isPrimaryBot:isPrimary},command,botCreds,ctx).catch(error=>{
      console.warn('QQ bot reply failed','bot=*'+(appId.slice(-4)||'----'),error instanceof QQ132ApiError?error.stage:'processing',
       error instanceof QQ132ApiError?error.status:qq134ErrorKind(error));
     }));
    }else if((command&&!metaOk)||env.QQ_BOT_DEBUG_LOG==='1'||!groupFull){
     console.info('QQ bot event ignored','bot=*'+(appId.slice(-4)||'----'),envelope.t||'-',command?'invalid message metadata':(diagReason||'no matching command'),
      'g='+Number(!!recipient),'s='+Number(!!sender),'id='+Number(typeof event?.id==='string'&&qq132Id.test(event.id)),
      'len='+diagLen,'el='+(Array.isArray(event?.msg_elements)?event.msg_elements.length:0),'rawCmd='+(diagRawCmd||'-'));
    }
   }
  }else if(env.QQ_BOT_DEBUG_LOG==='1'){
   console.info('QQ bot unhandled event','bot=*'+(appId.slice(-4)||'----'),envelope.t||'-');
  }
 }
 return json({op:12,d:0});
}

class QQ132ApiError extends Error{
 constructor(stage,status,retryable=false){super('QQ API');this.stage=stage;this.status=status;this.retryable=retryable;}
}
function qq134ErrorKind(error){
 if(error?.name==='AbortError'||error?.name==='TimeoutError')return 'timeout';
 const reason=String(error?.message||'');
 if(/connect|network|fetch failed|dns|socket|tls|certificate/i.test(reason))return 'connection';
 return error?.name==='TypeError'?'type_error':'error';
}
async function qq134Post(origin,path,body,headers,stage){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 try{
  const response=await fetch(origin+path,{
   method:'POST',redirect:'manual',signal:controller.signal,
   headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)
  });
  if(response.status>=300&&response.status<400)throw new QQ132ApiError(stage,'redirect',true);
  const data=await response.json().catch(error=>{
   if(controller.signal.aborted)throw error;
   return null;
  });
  if(!response.ok||!data||(data.code!=null&&Number(data.code)!==0)){
   const code=Number(data?.code)||response.status;
   throw new QQ132ApiError(stage,code,!data||[502,503,504,520,522,523,524,525,526].includes(response.status));
  }
  return data;
 }catch(error){
  if(error instanceof QQ132ApiError)throw error;
  const status=qq134ErrorKind(error);
  throw new QQ132ApiError(stage,status,status==='connection'||status==='timeout');
 }finally{clearTimeout(timer);}
}
async function qq134Api(stage,path,body,headers={}){
 const [preferred,alternate]=stage==='token'?QQ134_TOKEN_ORIGINS:QQ134_API_ORIGINS;
 try{return await qq134Post(preferred,path,body,headers,stage);}
 catch(error){
  if(!error.retryable)throw error;
  console.info('QQ bot API retry',stage,error.status);
  return qq134Post(alternate,path,body,headers,stage);
 }
}
async function qq132AccessToken(env,botCreds=null){
 const creds=botCreds?.appId&&botCreds?.secret?botCreds:qqBotResolveCreds(env,null);
 if(!creds?.appId||!creds?.secret)throw new QQ132ApiError('token','missing_credentials');
 const cached=qq132TokenCache.get(creds.appId);
 if(cached&&cached.secret===creds.secret&&cached.until>Date.now())return cached.token;
 const data=await qq134Api('token','/app/getAppAccessToken',{appId:String(creds.appId),clientSecret:creds.secret});
 if(typeof data.access_token!=='string'||!data.access_token)throw new QQ132ApiError('token','missing_token');
 if(qq132TokenCache.size>=32)qq132TokenCache.delete(qq132TokenCache.keys().next().value);
 qq132TokenCache.set(creds.appId,{secret:creds.secret,appId:creds.appId,until:Date.now()+Math.max(0,Number(data.expires_in)-90)*1000,token:data.access_token});
 return data.access_token;
}
async function qq132Handle(env,event,command,botCreds=null,ctx=null){
 const creds=botCreds?.appId&&botCreds?.secret?botCreds:qqBotResolveCreds(env,event?.botAppId||null);
 const botAppId=creds?.appId||String(event?.botAppId||env?.QQ_BOT_APP_ID||'');
 const localKey=[botAppId,event.group,event.recipient,event.messageId].join(':');
 if(!command?.requiresActiveGame&&!qq195ClaimLocalMsg(localKey))return;
 const now=Date.now(),db=env.DB;
 if(event.passiveGroup&&command?.requiresActiveGame){
  const active=await qq169LoadGame(env,event);
  if(!active)return;
  if(!qq195ClaimLocalMsg(localKey))return;
 }
 const receipt=await db.prepare('INSERT OR IGNORE INTO qq_bot_receipts132(id,expires_at) VALUES(?,?)')
  .bind(await hash(localKey),now+600000).run();
 if(!receipt.meta.changes)return;
 if(Math.random()<0.03)await db.batch([
  db.prepare('DELETE FROM qq_bot_receipts132 WHERE expires_at<?').bind(now),
  db.prepare('DELETE FROM qq_bot_challenges132 WHERE expires_at<?').bind(now)
 ]).catch(()=>{});
 let message,cmdOk222=true;
 const cmdT0223=Date.now();
 try{message=await qq132Command(env,event,command,ctx);}
 catch(error){cmdOk222=false;message=error instanceof AppError?error.message:'暂时无法查询，请稍后再试。';}
 if(typeof recordQQBotTelemetry222==='function')recordQQBotTelemetry222('official',command?.name,cmdOk222,{env,ctx,groupId:event.group?event.recipient:'',botId:botAppId,ms:Date.now()-cmdT0223});
 if(message==null||message==='')return;
 const route='/v2/'+(event.group?'groups/':'users/')+encodeURIComponent(event.recipient)+'/messages';
 const token=await qq132AccessToken(env,creds);
 if(message&&typeof message==='object'&&message.__qq149Image){
  try{await qq149Deliver(env,event,message,route,{token,botCreds:creds},ctx);console.info('QQ bot image reply sent','bot=*'+(botAppId.slice(-4)||'----'),event.group?'group':'direct',command.name,event.unionOpenid?'union':'scoped');return;}
  catch(error){
   console.warn('QQ bot image delivery failed','bot=*'+(botAppId.slice(-4)||'----'),error instanceof QQ132ApiError?error.stage:'render',error instanceof QQ132ApiError?error.status:qq134ErrorKind(error),String(error?.message||error).slice(0,180));
   message='长图发送失败 · '+qq149ErrorHint(error);
  }
 }
 const reply={msg_type:0,content:message,msg_id:event.messageId,msg_seq:1};
 let data;
 try{data=await qq134Api('reply',route,reply,{Authorization:'QQBot '+token});}
 catch(error){
  if(!(error instanceof QQ132ApiError)||![401,11244].includes(error.status))throw error;
  qq132InvalidateToken(botAppId);
  data=await qq134Api('reply',route,reply,{Authorization:'QQBot '+await qq132AccessToken(env,creds)});
 }
 if(typeof data.id!=='string'||!data.id)throw new QQ132ApiError('reply','missing_message_id');
 console.info('QQ bot reply sent','bot=*'+(botAppId.slice(-4)||'----'),event.group?'group':'direct',command.name,event.unionOpenid?'union':'scoped');
}

function qq132Parse(value){
 if(typeof value!=='string'||value.length>500)return null;
 const content=value.replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/^(?:\s*(?:<@!?[^<>]{1,128}>|@[^\s@]{1,64}))+/,'').normalize('NFKC').trim().replace(/^\/+\s*/,'');
 if(!content)return {name:'help',input:''};
 if(/^\d{1,3}\s*页$/.test(content))return {name:'page',input:''};
 const preset=content.toLowerCase();
 if(Object.hasOwn(QQ133_MENU_PRESETS,preset))return QQ133_MENU_PRESETS[preset];
 if(/^(?:签到|打卡)$/.test(content))return {name:'sign_in',input:''};
 const grpCfgMatch197=content.match(/^(?:大肥鹅\s*)?群设置(?:\s+([\s\S]*))?$/i);
 if(grpCfgMatch197)return {name:'group_config',input:(grpCfgMatch197[1]||'').trim()};
 if(/^(?:退群榜|退出群榜|退出内战榜|入群榜|加入群榜|加入内战榜)$/i.test(content)){
  return {name:'group_rank_opt',input:/^退/.test(content)?'out':'in'};
 }
 if(/^(?:群榜|群内战榜|群rating榜|群rt榜|内战榜)(?:\s+([\s\S]*))?$/i.test(content)){
  const m=content.match(/^(?:群榜|群内战榜|群rating榜|群rt榜|内战榜)(?:\s+([\s\S]*))?$/i);
  return {name:'group_rank',input:(m?.[1]||'').trim()};
 }
 if(/^(?:群op榜|群op)(?:\s+([\s\S]*))?$/i.test(content)){
  const m=content.match(/^(?:群op榜|群op)(?:\s+([\s\S]*))?$/i);
  return {name:'group_op_rank',input:(m?.[1]||'').trim()};
 }
 if(/^(?:群猜歌榜|群猜歌周榜|猜歌周榜)$/i.test(content)){
  return {name:'group_guess_rank',input:''};
 }
 const challengeBoardMatch=content.match(/^课题(?:排行榜|排行|榜)(?:\s*(\d{1,2}(?:\s[\s\S]*)?)|\s+(\S[\s\S]*))?$/);
 if(challengeBoardMatch)return {name:'challenge_board',input:(challengeBoardMatch[1]||challengeBoardMatch[2]||'').trim()};
 const grpSongMatch199=content.match(/^(?:群单曲|群内单曲|群曲榜)\s+([\s\S]+)$/i);
 if(grpSongMatch199)return {name:'group_song',input:grpSongMatch199[1].trim()};
 const grpH2hMatch199=content.match(/^(?:踩头|对比|pk)(?:\s+([\s\S]*))?$/i);
 if(grpH2hMatch199)return {name:'group_h2h',input:(grpH2hMatch199[1]||'').trim()};
 // v223: Natural-language song lookup ("混沌是什么歌" / "《怒槌》是哪首歌" -> equivalent to "cg <query>")
 const whatSongMatch223=content.match(/^([\s\S]{1,64}?)\s*(?:是什么歌|是什么曲子?|是哪首歌|是啥歌|是哪曲)[?？呀啊呢吗嘛吧]*$/);
 if(whatSongMatch223){
  const q=whatSongMatch223[1].trim().replace(/^[「『《"'【\[]+|[」』》"'】\]]+$/g,'').trim();
  if(q&&!/^(?:这|那|它|刚才|上面|刚刚|这个|那个|请问|问一下|顺便问下|到底|究竟|啥|什么)$/.test(q)){
   return {name:'song',input:q};
  }
 }
 // Parse before the generic B<N> sheet command, including compact level forms.
 const adoption=content.match(/^(?:b\s*30\s*(?:采用率|采纳率|采用|率)|采用率)\s*(.*)$/i);
 if(adoption)return {name:'adoption30',input:adoption[1].trim()};
 // Explicit OLD 30 shortcuts (e.g. old30, o30, 旧30, 旧曲30, 旧b30)
 const old30Match=content.match(/^(?:old\s*b?30|o30|旧曲?\s*b?30)(?:\s+(.*)|(?=[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源)(.+))?$/i);
 if(old30Match){
  return {name:'old30',input:(old30Match[1]||old30Match[2]||'').trim(),sheetCount:30};
 }
 // Fitted constant table & fitted score list shortcuts (e.g. 拟合ds15, 拟合定数表14+, nhds15, 拟合fs14+, 拟合分数15, nhfs14+)
 const fitDsFsMatch=content.match(/^(拟合定数表|拟合ds|nhds|fitds|拟合分数列表|拟合分数|拟合fs|nhfs|fitfs)(?:\s+(.*)|(?=\d|[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源|site|ext|local)(.+))?$/i);
 if(fitDsFsMatch){
  const pfx=fitDsFsMatch[1].toLowerCase(),tail=(fitDsFsMatch[2]||fitDsFsMatch[3]||'').trim();
  const isDs=/(?:定数|ds)/.test(pfx);
  return {name:isDs?'fitted_constants':'fitted_scores',input:tail};
 }
 // Fitted-constant B50 / B30 / B<N> shortcuts (e.g. 拟合b50, 拟合b50 站内, 拟合b30 站外, nhb50, nhb40站内, b50拟合, 拟合站内b50)
 const fitBNumMatch=content.match(/^(?:(?:拟合定数|拟合)(?:站内|站外|混合)?b?|nhb|fitb?)(\d{1,4})(?:\s+(.*)|(?=[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源|site|ext|local)(.+))?$/i);
 if(fitBNumMatch){
  const leadEd=content.match(/^(?:拟合定数|拟合)(站内|站外|混合)/i)?.[1]||'';
  const rawNum=fitBNumMatch[1],num=Number(rawNum),tail=(fitBNumMatch[2]||fitBNumMatch[3]||'').trim();
  if(rawNum==='2026'||rawNum==='2027')return {name:'fitted_b50',input:[leadEd,rawNum,tail].filter(Boolean).join(' '),sheetCount:50};
  return {name:'fitted_b50',input:[leadEd,tail].filter(Boolean).join(' '),sheetCount:num};
 }
 const bFitMatch=content.match(/^b(\d{1,4})?(?:拟合定数|拟合)(?:\s*(.*))?$/i);
 if(bFitMatch){
  const rawNum=bFitMatch[1],num=rawNum?Number(rawNum):50,tail=(bFitMatch[2]||'').trim();
  if(rawNum==='2026'||rawNum==='2027')return {name:'fitted_b50',input:(rawNum+(tail?' '+tail:'')).trim(),sheetCount:50};
  return {name:'fitted_b50',input:tail,sheetCount:num};
 }
 const fitBareMatch=content.match(/^(?:拟合定数b50|拟合b50|拟合分表|拟合b|nhb50|nhb|fitb50)(?=\s|[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源|site|ext|local)(.+)$/i);
 if(fitBareMatch){
  return {name:'fitted_b50',input:fitBareMatch[1].trim(),sheetCount:50};
 }
 // Mixed B50 / B30 / B<N> shortcuts (e.g. 混合b50 mate, 混合b40, hb50, mb50, m50, b50混合 mate, b混合 mate)
 const mixBNumMatch=content.match(/^(?:(?:混合|全曲混合)b?|hb|mb|mixed)(\d{1,4})(?:\s+(.*)|(?=[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源)(.+))?$/i);
 if(mixBNumMatch){
  const rawNum=mixBNumMatch[1],num=Number(rawNum),tail=(mixBNumMatch[2]||mixBNumMatch[3]||'').trim();
  if(rawNum==='2026'||rawNum==='2027')return {name:'mixed_b50',input:(rawNum+(tail?' '+tail:'')).trim(),sheetCount:50};
  return {name:'mixed_b50',input:tail,sheetCount:num};
 }
 const bMixMatch=content.match(/^b(\d{1,4})?混合(?:\s*(.*))?$/i);
 if(bMixMatch){
  const rawNum=bMixMatch[1],num=rawNum?Number(rawNum):50,tail=(bMixMatch[2]||'').trim();
  if(rawNum==='2026'||rawNum==='2027')return {name:'mixed_b50',input:(rawNum+(tail?' '+tail:'')).trim(),sheetCount:50};
  return {name:'mixed_b50',input:tail,sheetCount:num};
 }
 const mixBareMatch=content.match(/^(?:混合b50|全曲混合b50|混合b|全曲混合|hb50|mb50|m50|mixed50)(?=\s|[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|202[67]|主题|源)(.+)$/i);
 if(mixBareMatch){
  return {name:'mixed_b50',input:mixBareMatch[1].trim(),sheetCount:50};
 }
 // Custom B<N> sheet count (e.g. b20, b30, b40, b100, b200, b30日服, b30mate, b302026; b50 stays official B50; b2026/b2027 stay version aliases)
 const bNumMatch=content.match(/^b(2026|2027|\d{1,3}(?=202[67]|\D|$)|\d{4})(?:\s+([\s\S]*)|(?=202[67]|[\u4e00-\u9fff]|cn|jp|intl|mate|xvx|xv|verse|lmn|sun|new|pl|cry|ama|star|air|ori|mas|ult|exp|adv|bas|aj|fc|sss|主题|theme|源|src)([\s\S]+))?$/i);
 if(bNumMatch){
  const rawNum=bNumMatch[1],num=Number(rawNum),tail=(bNumMatch[2]||bNumMatch[3]||'').trim();
  if(rawNum==='2026'||rawNum==='2027')return {name:'b50',input:(rawNum+(tail?' '+tail:'')).trim()};
  if(num===50)return {name:'b50',input:tail};
  return {name:'b50',input:tail,sheetCount:num};
 }
 const [word,...rest]=content.split(/\s+/);
 const name=Object.hasOwn(QQ132_COMMANDS,word)?QQ132_COMMANDS[word]:QQ132_COMMANDS[word.toUpperCase()];
 if(typeof name==='string'){
  if(name==='fitted_b30')return {name:'fitted_b50',input:rest.join(' '),sheetCount:30};
  if(name==='fitted_b50'){
   if(rest.length&&/^\d{1,4}$/.test(rest[0])&&rest[0]!=='2026'&&rest[0]!=='2027'){
    return {name:'fitted_b50',input:rest.slice(1).join(' '),sheetCount:Number(rest[0])};
   }
   return {name:'fitted_b50',input:rest.join(' '),sheetCount:50};
  }
  if(name==='mixed_b30')return {name:'mixed_b50',input:rest.join(' '),sheetCount:30};
  if(name==='mixed_b50'){
   if(rest.length&&/^\d{1,4}$/.test(rest[0])&&rest[0]!=='2026'&&rest[0]!=='2027'){
    return {name:'mixed_b50',input:rest.slice(1).join(' '),sheetCount:Number(rest[0])};
   }
   return {name:'mixed_b50',input:rest.join(' '),sheetCount:50};
  }
  if(name==='b50'&&rest.length&&/^\d{1,4}$/.test(rest[0])&&rest[0]!=='2026'&&rest[0]!=='2027'){
   const num=Number(rest[0]);
   if(num===50)return {name:'b50',input:rest.slice(1).join(' ')};
   return {name:'b50',input:rest.slice(1).join(' '),sheetCount:num};
  }
  return {name,input:rest.join(' ')};
 }
 // Streamlined no-space prefix splitting (e.g. ds14+, ds14.8, fs12+, fb倒挂, op13+, sssp14.9, aj14.8, 查歌origin, 版本称号origin, legendverse, 绑定K7M9P2X4, 切源水鱼, 合并数据源1+2, 猜怒槌, 开a)
 const compactCN=content.match(/^(默认含删除曲|默认删除曲|删除曲默认|含删除曲|切换数据源|选择数据源|查看数据源|我的数据源|合并数据源|取消合并|关闭合并|多源合并|全曲混合|混合分表|拟合定数|拟合分表|数据源|合并源|切源|选源|换源|合源|多源|混合|拟合|定数表|定数查歌|分数列表|自定义分表|分表|版本称号|称号进度|版本进度|牌子进度|版本牌|牌子|版本曲目|版本查歌|版本|查歌|查谱面|查譜面|查谱|查譜|查分|鸟加率|鸟\+率|鸟率|AJC率|理论值率|理论率|AJ率|FC率|SSS\+率|SSS率|SS\+率|SS率|S\+率|S率|MAX率|随机|等级OP|分类OP|细定数|定数|分数|绑定|同步数据|同步成绩|同步|刷新数据|刷新成绩|刷新|更新成绩|猜曲绘|曲绘猜歌|看谱猜歌|字母猜歌|属性猜歌|高低擂台|退出猜歌|扩展谱面|猜歌|猜谱|猜属性|开字母|曲绘|高低|比大小|换一段|换谱段|猜|答|开)(.+)$/i);
 if(compactCN){
  const prefix=compactCN[1],tail=compactCN[2].trim();
  if(prefix==='细定数')return {name:'op',input:'细定数 '+tail};
  const mapped=QQ132_COMMANDS[prefix]||QQ132_COMMANDS[prefix.toUpperCase()]||QQ132_COMMANDS[prefix.toLowerCase()];
  if(typeof mapped==='string')return mapped==='mixed_b50'?{name:'mixed_b50',input:tail,sheetCount:50}:mapped==='fitted_b50'?{name:'fitted_b50',input:tail,sheetCount:50}:{name:mapped,input:tail};
 }
 const compactGameEn=content.match(/^(wordle|chartle|letters|lens)(?=\d|[\u4e00-\u9fff]|cn|jp|mate|主题)(.+)$/i);
 if(compactGameEn){
  const mapped=QQ132_COMMANDS[compactGameEn[1].toLowerCase()];
  if(typeof mapped==='string')return {name:mapped,input:compactGameEn[2].trim()};
 }
 const compactTrophy=content.match(/^(legend|tribute|spirit|vt)(?=[\u4e00-\u9fff a-z0-9+])(.+)$/i);
 if(compactTrophy){
  const prefix=compactTrophy[1].toLowerCase(),tail=compactTrophy[2].trim();
  const mapped=QQ132_COMMANDS[prefix];
  if(typeof mapped==='string')return {name:mapped,input:tail};
 }
 const compactRate=content.match(/^(sssp|sss\+|sss|ajc|aj|fc|ssp|ss\+|ss|sp|s\+)(?=\d|日服|国服|jp|cn|仅站内|站内|仅站外|站外|合并|同分段|同段|分段|r\d)/i)
  ?content.match(/^(sssp|sss\+|sss|ajc|aj|fc|ssp|ss\+|ss|sp|s\+)(.+)$/i):null;
 if(compactRate){
  const mapped=QQ132_COMMANDS[compactRate[1].toLowerCase()];
  if(typeof mapped==='string')return {name:mapped,input:compactRate[2].trim()};
 }
 const compactFb=content.match(/^fb(?=[-\d\u4e00-\u9fff\u3040-\u30ff]|aj|fc|sss|ss\+?|sp|s\+|1j|cn|jp|intl|mate|xvx|xv|202[67]|sskr|sasakure|tpz|laur|usao|leaf|xi|jack|rion|revo|tk|tg|mnk|cosmo|camellia|sakuzyo|[a-z0-9._-]{2,}\d{1,3}(?:\s|$))(.+)$/i);
 if(compactFb){
  return {name:'combo',input:compactFb[1].trim()};
 }
 const compactShort=content.match(/^(ds|fs|fb|op|sj|b50|cg|cf)(?=[\d\u4e00-\u9fff\u3040-\u30ff]|aj|fc|sss|1j|cn|jp|mate|xvx|xv|202[67])(.+)$/i);
 if(compactShort){
  const prefix=compactShort[1].toLowerCase(),tail=compactShort[2].trim();
  const mapped=QQ132_COMMANDS[prefix];
  if(typeof mapped==='string')return {name:mapped,input:tail};
 }
 return null;
}
function qq132Origin(env){return String(env.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,'');}
function qq132Identity(event){return hash(qq217BotScopePrefix(event)+[event.group?'group':'direct',event.group?event.recipient:'',event.sender].join(':'));}
async function qq132Identities(event){
 const legacyKey=await qq132Identity(event);
 const unionKey=event?.unionOpenid?('u:'+await hash('union:'+qq217BotScopePrefix(event)+event.unionOpenid)):'';
 const writeKeys=unionKey?[unionKey,legacyKey]:[legacyKey];
 return {legacyKey,unionKey,writeKeys,event};
}
// Remembers what a code binding linked (bot, chat, QQ number when the bot provides one) for /qq-bot and the account center.
async function qqRecordLinkMeta(db,userId,event,key,now,onlyIfMissing=false){
 try{
  const {prefs}=await qq157ReadUserMeta(db,userId);
  if(onlyIfMissing&&Array.isArray(prefs.qqBotLinks)&&prefs.qqBotLinks.some(x=>x?.key===key))return;
  const partner=event?.isPrimaryBot===false;
  const qq=partner&&/^napcat:[1-9]\d{4,11}$/.test(event?.unionOpenid||'')?event.unionOpenid.slice(7):'';
  const item={key,kind:partner?'partner':'official',botId:partner?String(event.botAppId||''):'',chat:onlyIfMissing?'':event?.group?'group':'direct',group:!onlyIfMissing&&partner&&event?.group?String(event.recipient||'').slice(0,32):'',qq,linkedAt:now};
  const list=(Array.isArray(prefs.qqBotLinks)?prefs.qqBotLinks:[]).filter(x=>x&&x.key!==key).slice(-19);
  await db.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({...prefs,qqBotLinks:[...list,item]}),userId).run();
 }catch{}
}
// Live code bindings of one account: described ones (qqBotLinks metadata) plus older bindings made before
// metadata was kept, grouped by binding time. Metadata whose link was removed or moved is ignored.
const QQ_LINK_META_SEEN=new Set();
// A binding made before metadata existed is described from the next message its owner sends.
async function qqDescribeOldLink(db,row,ids){
 if(!row||!ids?.event||QQ_LINK_META_SEEN.has(row.qq_id))return;
 QQ_LINK_META_SEEN.add(row.qq_id);
 if(QQ_LINK_META_SEEN.size>5000)QQ_LINK_META_SEEN.clear();
 await qqRecordLinkMeta(db,row.user_id,ids.event,row.qq_id,Number(row.linked_at)||Date.now(),true);
}
// An older binding has no metadata. If the account once typed its QQ number in the account center and that
// number hashes to one of its partner-bot bindings, the binding proves the number: record it.
async function qqBackfillFromTypedQQ(env,userId,rows,prefs){
 const known=new Set((Array.isArray(prefs?.qqBotLinks)?prefs.qqBotLinks:[]).map(x=>x?.key));
 const live=new Map(rows.filter(r=>String(r.qq_id).startsWith('u:')&&!known.has(r.qq_id)).map(r=>[r.qq_id,r]));
 if(!live.size||typeof qq222MergedBots!=='function')return false;
 const typed=String((await env.DB.prepare('SELECT qq FROM users WHERE id=?').bind(userId).first())?.qq||'');
 if(!/^[1-9]\d{4,11}$/.test(typed))return false;
 let found=false;
 for(const botId of (await qq222MergedBots(env,false)).keys()){
  const key='u:'+await hash('union:'+botId+':napcat:'+typed),row=live.get(key);
  if(!row)continue;
  await qqRecordLinkMeta(env.DB,userId,{isPrimaryBot:false,botAppId:botId,unionOpenid:'napcat:'+typed},key,Number(row.linked_at)||Date.now(),true);
  found=true;
 }
 return found;
}
async function qqLiveLinks(env,userId,prefs=null){
 const db=env.DB;
 const rows=(await db.prepare('SELECT qq_id,linked_at FROM qq_bot_links132 WHERE user_id=?').bind(userId).all()).results||[];
 if(!prefs)({prefs}=await qq157ReadUserMeta(db,userId));
 try{if(await qqBackfillFromTypedQQ(env,userId,rows,prefs))({prefs}=await qq157ReadUserMeta(db,userId));}catch{}
 const live=new Set(rows.map(r=>r.qq_id));
 const metas=(Array.isArray(prefs?.qqBotLinks)?prefs.qqBotLinks:[]).filter(m=>m&&live.has(m.key)).sort((a,b)=>b.linkedAt-a.linkedAt);
 const metaKeys=new Set(metas.map(m=>m.key)),metaTimes=new Set(metas.map(m=>Number(m.linkedAt)));
 const legacy=new Map();
 for(const r of rows)if(!metaKeys.has(r.qq_id)&&!metaTimes.has(Number(r.linked_at)))legacy.set(Number(r.linked_at),{key:'t:'+Number(r.linked_at),linkedAt:Number(r.linked_at)});
 return {total:rows.length,metas,legacy:[...legacy.values()].sort((a,b)=>b.linkedAt-a.linkedAt),qqs:[...new Set(metas.map(m=>m.qq).filter(Boolean))]};
}
async function qq154LookupLink(db,ids){
 if(ids.unionKey){
  const row=await db.prepare('SELECT qq_id,user_id,linked_at FROM qq_bot_links132 WHERE qq_id=? OR qq_id=? ORDER BY (qq_id=?) DESC LIMIT 1')
   .bind(ids.unionKey,ids.legacyKey,ids.unionKey).first();
  if(row&&row.qq_id!==ids.unionKey){
   await db.prepare('INSERT OR IGNORE INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)')
    .bind(ids.unionKey,row.user_id,Date.now()).run().catch(()=>{});
   if(ids.event)await qqRecordLinkMeta(db,row.user_id,ids.event,ids.unionKey,Number(row.linked_at)||Date.now(),true);
   return {user_id:row.user_id,viaUnion:true,promoted:true};
  }
  if(row?.qq_id===ids.unionKey)await qqDescribeOldLink(db,row,ids);
  return row?{user_id:row.user_id,viaUnion:row.qq_id===ids.unionKey,promoted:false}:null;
 }
 const row=await db.prepare('SELECT qq_id,user_id,linked_at FROM qq_bot_links132 WHERE qq_id=?').bind(ids.legacyKey).first();
 await qqDescribeOldLink(db,row,ids);
 return row?{user_id:row.user_id,viaUnion:false,promoted:false}:null;
}
async function qq154IssueWebBindCode(db,userId,now=Date.now()){
 for(let i=0;i<5;i++){
  const code=qq154WebCode();
  try{
   await db.prepare(`INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at)
    VALUES(?,?,?,'web1step',?)
    ON CONFLICT(qq_id) DO UPDATE SET code_hash=excluded.code_hash,user_id=excluded.user_id,confirm_hash='web1step',expires_at=excluded.expires_at`)
    .bind('web:'+userId,await hash('webbind:'+code),userId,now+300000).run();
   return code;
  }catch(err){if(i===4)throw err;}
 }
}
// 「调参数」面板在浏览器里按这份数据生成，展开时才建。
const qqHelpClientData=()=>JSON.stringify({params:QQ_HELP_PARAMS,slots:QQ_HELP_SLOTS,
 rows:Object.fromEntries(QQ_HELP_SHEET.sections.flatMap(section=>section.rows.map((row,i)=>[section.id+'-'+i,row])
  .filter(([,row])=>row.params||row.more||row.slots)
  .map(([id,row])=>[id,{cmds:row.build||[row.cmds[0]],opts:[...(row.params||[]),...(row.more||[])],slots:row.slots||[]}])))});
const qq154ClientJs=()=>`(()=>{
 const copyText=async text=>{
  if(navigator.clipboard&&navigator.clipboard.writeText){
   try{await navigator.clipboard.writeText(text);return true;}catch{}
  }
  const ta=document.createElement('textarea');
  ta.value=text;ta.setAttribute('readonly','');
  ta.style.position='fixed';ta.style.opacity='0';ta.style.left='-9999px';
  document.body.appendChild(ta);ta.select();
  let ok=false;try{ok=document.execCommand('copy');}catch{}
  ta.remove();return ok;
 };
 const toast=document.getElementById('qbToast');let toastTimer=0;
 const help=${qqHelpClientData()};
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
 const buildPanel=(box,spec)=>{
  const state={cmd:0,slots:[],opts:{}},out=el('code'),copy=el('button','qb-build-copy','复制');
  const variants=spec.cmds.map(cmd=>cmd.split(/[‹›]/));
  copy.type='button';out.setAttribute('aria-live','polite');
  const update=()=>{
   const words=[variants[state.cmd].map((part,i)=>i%2?state.slots[(i-1)/2]||part:part).join('')];
   for(const key of spec.opts){
    const value=state.opts[key];
    if(value&&value.length)words.push((help.params[key].prefix||'')+(Array.isArray(value)?value.join('+'):value));
   }
   out.textContent=words.join(' ');copy.setAttribute('data-copy-cmd',out.textContent);
  };
  const field=label=>{const row=el('div','qb-field');row.setAttribute('role','group');row.setAttribute('aria-label',label);row.append(el('span','',label));box.append(row);return row;};
  const chip=(row,label,tip,pressed,onClick)=>{
   const button=el('button','qb-chip',label);button.type='button';button.setAttribute('aria-pressed',String(pressed));
   if(tip)button.append(el('small','',tip));
   button.addEventListener('click',()=>{onClick(button);update();});row.append(button);return button;
  };
  const press=(row,button)=>row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const select=(row,label,first,choices,onChange)=>{
   const node=el('select');node.setAttribute('aria-label',label);
   if(first!==null)node.append(new Option(first,''));
   for(const choice of choices)node.append(new Option(choice,choice));
   node.addEventListener('change',()=>{onChange(node.value);update();});row.append(node);return node;
  };
  if(variants.length>1){
   const row=field('指令');
   variants.forEach((parts,n)=>chip(row,parts.filter((_,i)=>!(i%2)).join(' ').replace(/ +/g,' ').trim()+(parts[0]==='b'?'50':''),'',!n,button=>{state.cmd=n;press(row,button);
    box.querySelectorAll('.is-slot').forEach(node=>{node.hidden=parts.length<2;});}));
  }
  spec.slots.forEach((kind,i)=>{
   const slot=help.slots[kind],sample=variants[0][i*2+1],row=field(slot.label);row.classList.add('is-slot');
   if(slot.choices){select(row,slot.label,null,slot.choices,value=>{state.slots[i]=value;}).value=sample;return;}
   const input=el('input');input.type='text';input.placeholder=sample;input.maxLength=60;input.autocomplete='off';input.setAttribute('aria-label',slot.label);
   input.addEventListener('input',()=>{state.slots[i]=input.value.replace(/\\s+/g,' ').trim();update();});
   row.append(input);
   if(slot.hint){const list=el('datalist');list.id=box.id+'-'+i;slot.hint.forEach(value=>list.append(new Option(value)));input.setAttribute('list',list.id);row.append(list);}
  });
  let flags=null;
  for(const key of spec.opts){
   const param=help.params[key];
   if(param.flag){
    flags=flags||field('还能加');
    chip(flags,param.label,param.tip,false,button=>{const on=!state.opts[key];state.opts[key]=on?param.label:'';button.setAttribute('aria-pressed',String(on));});
    continue;
   }
   const row=field(param.label);
   if(param.choices.length>6){select(row,param.label,'不选',param.choices,value=>{state.opts[key]=value;});continue;}
   for(const choice of param.choices)chip(row,choice,'',false,button=>{
    if(param.multi){
     const picked=state.opts[key]||[];
     state.opts[key]=param.choices.filter(c=>c===choice?!picked.includes(c):picked.includes(c));
     button.setAttribute('aria-pressed',String(state.opts[key].includes(choice)));
    }else{const on=state.opts[key]!==choice;state.opts[key]=on?choice:'';press(row,on?button:null);}
   });
  }
  const result=el('div','qb-build-out');result.append(out,copy);box.append(result);update();
 };
 document.addEventListener('toggle',e=>{
  const box=e.target.open&&e.target.querySelector&&e.target.querySelector('[data-build]');
  if(box&&!box.firstChild)buildPanel(box,help.rows[box.getAttribute('data-build')]);
 },true);
 document.addEventListener('click',async e=>{
  const cmd=e.target&&e.target.closest&&e.target.closest('[data-copy-cmd]');
  if(cmd&&toast){
   const text=cmd.getAttribute('data-copy-cmd');
   toast.textContent=(await copyText(text))?'已复制：'+text:'没能复制，请手动输入：'+text;
   toast.classList.add('is-on');
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('is-on'),2400);
   return;
  }
  const btn=e.target&&e.target.closest&&e.target.closest('[data-copy-text]');
  if(!btn)return;
  const text=btn.getAttribute('data-copy-text')||'';
  if(!text)return;
  const ok=await copyText(text);
  const orig=btn.dataset.origLabel||btn.textContent;
  btn.dataset.origLabel=orig;
  btn.textContent=ok?'已复制，去 QQ 发送':'复制失败，请长按指令手动复制';
  btn.classList.toggle('is-copied',ok);
  clearTimeout(btn._qbTimer);
  btn._qbTimer=setTimeout(()=>{btn.textContent=orig;btn.classList.remove('is-copied');},2400);
 });
})();`;
function qq154BindingClientJs(method='GET'){
 return new Response(method==='HEAD'?null:qq154ClientJs(),{
  headers:{...security,'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=3600'}
 });
}
async function qq132Binding(env,event,{name,input}){
 const db=env.DB,ids=await qq132Identities(event),now=Date.now();
 const entry=env.QQ_BOT_LINKS==='1'?qq132Origin(env)+'/qq-bot':'DeepChuni 页脚的「QQ 机器人绑定」';
 if(name==='link'){
  const linked=await qq154LookupLink(db,ids);
  return linked
   ?(linked.viaUnion?'账号已绑定（支持跨群/私聊互通）。':'账号已绑定。个人查分结果会发在当前会话里。')
   :'尚未绑定。打开 '+entry+' 一键复制绑定码并发送「绑定 <8位码>」即可一步绑定。';
 }
 if(name==='unbind'){
  const deletes=ids.writeKeys.map(k=>db.prepare('DELETE FROM qq_bot_links132 WHERE qq_id=?').bind(k));
  await db.batch(deletes);
  return '已清除绑定。';
 }
 const rawInput=String(input||'').trim();
 if(!rawInput)return '登录 DeepChuni 打开 '+entry+'，一键复制 8 位指令「绑定 XXXXXXXX」发给我即可直接绑定！';
 const compactCode=rawInput.toUpperCase().replace(/[\s-]+/g,'');
 if(!qq154WebCodePattern.test(compactCode))return '⚠️ 绑定码格式不正确（8 位字母数字）。请打开 '+entry+' 一键复制完整指令「绑定 XXXXXXXX」后发送。';
 const consumed=await db.prepare("DELETE FROM qq_bot_challenges132 WHERE code_hash=? AND confirm_hash='web1step' AND qq_id LIKE 'web:%' AND expires_at>? RETURNING user_id")
  .bind(await hash('webbind:'+compactCode),now).first();
 if(!consumed?.user_id)return '当前绑定码无效、已过期或已被使用。请打开 '+entry+' 复制最新的 8 位绑定指令后再发送。';
 await db.batch(ids.writeKeys.map(k=>
  db.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?) ON CONFLICT(qq_id) DO UPDATE SET user_id=excluded.user_id,linked_at=excluded.linked_at')
   .bind(k,consumed.user_id,now)
 ));
 await qqRecordLinkMeta(db,consumed.user_id,event,ids.writeKeys[0],now);
 return '✅ 账号绑定成功！已关联你的 DeepChuni 账号'+(ids.unionKey?'（已启用跨群/私聊互通）':'')+'。试试发送「b」「我的OP」或「分数列表 13+」。'+
  (event.group?'群聊个人查分结果对群成员可见。':'');
}
async function qqSyncMetrics(env,result,source){
 const region=String(result?.jsonCatalog||result?.meta?.jsonCatalog||(source.sourceTag==='jp'?'jp':'cn')).toLowerCase();
 const version=qqSiteVersion(source.site,parseLibraryRegion164(region).base);
 const catalog=await queryCatalogFor(region,version,env);
 const charts=qq132Charts(catalog.songs||[],region.endsWith('_all'));
 const scope=ratingScope(region,version);
 const rows=qq132PlayerRows(charts,{data:result,pref:source.pref},scope.version);
 const metrics=qq199ComputePlayerMetrics(rows,scope);
 return {rating:metrics.rating,op:metrics.op,opPct:metrics.opPct,played:metrics.playedCount};
}
function qqSyncError(error){
 if(error instanceof AppError)return error.message;
 if(error?.code==='SOURCE_BUSY')return '该数据源正在同步，请稍后再试';
 return '同步暂时失败，请稍后再试';
}
async function qqSignInHandle(env,event){
 if(!isActivityEconomyEnabled(env))return '签到暂时没有开放喵，过阵子再来看看吧～';
 const linked=await qq154LookupLinkMemo(env.DB,event);
 if(!linked?.user_id){
  const entry=env.QQ_BOT_LINKS==='1'?qq132Origin(env)+'/qq-bot':'DeepChuni 页脚的「QQ 机器人绑定」';
  return '签到失败喵…还不知道你是谁呢！\n登录 DeepChuni 打开 '+entry+'，复制「绑定 XXXXXXXX」发给我，绑定好再来签到喵～';
 }
 const result=await claimDailyCheckin(env,linked.user_id);
 const rank=await getDailyCheckinRank(env,linked.user_id,result.dayKey);
 const coin=result.currencyName;
 return [
  result.claimed?'✨ 签到成功喵！':'今天已经签到过啦喵～',
  '签到位次：今日全站第 '+rank+' 位',
  '连续签到：'+result.streak+' 天'+(result.bonus?'，达成喵！🎉':'（再签 '+(result.streakDays-result.streak%result.streakDays)+' 天多领 '+result.streakBonus+' 枚喵）'),
  '获得'+coin+'：'+(!result.claimed?'+0（今天的 '+(result.reward+result.bonus)+' 枚已经领过了喵）'
   :result.bonus?'+'+(result.awarded+result.bonus)+'（签到 '+result.awarded+' + 连签 '+result.bonus+'）'
   :'+'+result.awarded+'（'+result.luck+'喵！）'),
  '当前'+coin+'：'+result.balance,
  result.claimed?'明天也要来找我玩喵～':'过了零点再来找我喵～'
 ].join('\n');
}
async function qqSyncHandle(env,event,input,ctx=null){
 const ids=await qq132Identities(event);
 const linked=await qq154LookupLink(env.DB,ids);
 if(!linked?.user_id)return '尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令发送。';
 const user={id:linked.user_id};
 const {activeSourceId,prefs}=await qq157ReadUserMeta(env.DB,user.id);
 const sources=await qq157ListUserSources(env.DB,user.id,activeSourceId,true);
 if(!sources.length)return '已绑定账号，但还没有数据源。请先在 DeepChuni 绑定落雪/水鱼数据源，或导入成绩。';
 const raw=String(input||'').trim();
 const all=/^(?:全部|所有|all|\*)$/i.test(raw);
 const {tabs,view}=personalSourceChoice(prefs,sources,activeSourceId),wanted=qqServerWord(raw),auto=s=>!['csv','json','direct'].includes(String(s.provider));
 let targets;
 if(all||wanted==='all')targets=sources;
 else if(wanted&&tabs.includes(wanted))targets=sources.filter(s=>serverGroups(sources)[wanted].includes(s.id));
 else if(raw){
  const hit=qq157MatchSource(sources,raw);
  if(!hit)return '找不到该数据源。发送「数据源」查看编号，或发送「同步 全部」刷新全部。';
  targets=[hit];
 }else{
  // The source to update first, when one was chosen. Otherwise the server that is shown, or all of them for 综合.
  const pinned=sources.find(s=>s.pref?.quickSyncPriority&&auto(s)),own=serverGroups(sources)[view];
  targets=pinned?[pinned]:sources.filter(s=>auto(s)&&(!own||own.includes(s.id)));
  if(!targets.length)targets=[sources.find(s=>s.id===personalSourceChoice(prefs,sources,activeSourceId).sourceId)||sources[0]];
 }
 const able=targets.filter(auto),syncable=able.length?able:targets.filter(s=>s.provider==='direct').slice(0,1);
 if(!syncable.length)return '所选档案是文件导入（CSV/JSON），不支持自动同步，请重新导入。';
 const lines=[];
 let ok=0;
 for(const source of syncable){
  try{
   const before=Array.isArray(source.data?.scores)?source.data.scores:[];
   const result=await syncSource79(source,user,env,ctx,Date.now());
   const after=Array.isArray(result?.scores)?result.scores:[];
   const beforeMap=new Map(),afterMap=new Map();
   for(const s of before)if(Number.isInteger(s?.id)&&Number.isInteger(s?.level_index))beforeMap.set(`${s.id}:${s.level_index}`,Number(s.score)||0);
   for(const s of after)if(Number.isInteger(s?.id)&&Number.isInteger(s?.level_index))afterMap.set(`${s.id}:${s.level_index}`,Number(s.score)||0);
   let added=0,updated=0;
   if(beforeMap.size){
    for(const [k,v] of afterMap){if(!beforeMap.has(k))added++;else if(beforeMap.get(k)!==v)updated++;}
   }
   let metricText='';
   try{
    // The server may have been updated since.
    source.gameVersion=gameVersionIn(result)||source.gameVersion;
    const m=await qqSyncMetrics(env,result,{...source,site:qqSiteCatalog(source,sources)});
    if(Number.isFinite(m.rating))metricText=' · Rating '+qq199OpFmt(m.rating,2)+' · OP '+qq199OpFmt(m.opPct,1)+'%';
   }catch{}
   lines.push('✅ '+source.providerLabel+' · '+(result?.player?.name||source.playerName)+' · 成绩 '+after.length+' 条 · 新增 '+added+' · 更新 '+updated+metricText);
   ok++;
  }catch(error){
   lines.push('⚠️ '+source.providerLabel+' 同步失败：'+qqSyncError(error));
  }
 }
 if(!ok)return lines.join('\n');
 if(!all&&sources.some(s=>auto(s)&&!syncable.includes(s)))lines.push('提示：发送「同步 全部」可刷新全部数据源。');
 return lines.join('\n');
}

async function qq132BindingPage(request,env){
 const qqEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const url=new URL(request.url);
 const rawTheme=url.searchParams.get('theme')||'';
 const theme=['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin'].includes(rawTheme)?rawTheme:'xvx';
 const user=await session(request,env,false),db=env.DB;
 let notice='',quickCode='';
 if(request.method==='POST'&&user){
  if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('Content-Type')||''))throw new AppError('表单格式无效');
  const size=Number(request.headers.get('Content-Length'));
  if(!Number.isInteger(size)||size<1||size>2048)throw new AppError('表单大小无效',413);
  const text=await request.text();
  if(text.length>2048)throw new AppError('表单过长',413);
  const form=new URLSearchParams(text);
  const action=form.get('action');
  if(action==='clear'){
   await db.batch([
    db.prepare('DELETE FROM qq_bot_links132 WHERE user_id=?').bind(user.id),
    db.prepare('DELETE FROM qq_bot_challenges132 WHERE user_id=?').bind(user.id)
   ]);
   notice='已解除全部 QQ 绑定。';
  }else if(action==='unlink'){
   const key=String(form.get('link_key')||'').slice(0,200);
   const meta=(await qqLiveLinks(env,user.id)).metas.find(m=>m.key===key);
   const at=meta?Number(meta.linkedAt):/^t:\d{1,15}$/.test(key)?Number(key.slice(2)):NaN;
   if(meta||Number.isFinite(at)){
    await db.prepare('DELETE FROM qq_bot_links132 WHERE user_id=? AND (qq_id=? OR linked_at=?)').bind(user.id,meta?meta.key:'',at).run();
    notice='已解除这条 QQ 绑定。';
   }else notice='这条绑定已不存在。';
  }else if(action==='refresh'){
   quickCode=await qq154IssueWebBindCode(db,user.id);
   notice='已换新绑定指令，旧指令作废。';
  }else if(action==='save_source'){
   const userSources=await qq157ListUserSources(db,user.id,user.active_source_id);
   const validIds=new Set(userSources.map(s=>String(s.id)));
   const rawMode=String(form.get('source_mode')||'single');
   const mode=['single','best','primary_fill'].includes(rawMode)?rawMode:'single';
   const rawPrimary=String(form.get('primary_source_id')||'');
   const primaryId=validIds.has(rawPrimary)?rawPrimary:(userSources[0]?.id||'');
   const pickedIds=[...new Set(form.getAll('merge_source_ids').map(String).filter(id=>validIds.has(id)))];
   const finalMergeIds=mode==='single'?[]:[primaryId,...(pickedIds.length>=2?pickedIds:[...validIds]).filter(id=>id!==primaryId)];
   await qq157SaveBotSourcePref(db,user.id,{mode:userSources.length<2?'single':mode,sourceId:primaryId,sourceIds:finalMergeIds});
   notice='已保存数据源设置：'+(mode==='best'?'合并 · 取最优':mode==='primary_fill'?'合并 · 主源补全':'单源')+'。';
  }
 }
 if(user&&!quickCode){
  quickCode=await qq154IssueWebBindCode(db,user.id);
 }
 const links=user?await qqLiveLinks(env,user.id):null;
 const totalLinked=Number(links?.total||0);
 const linkCount=(links?.metas.length||0)+(links?.legacy.length||0);
 const badgeText=links?.qqs.length?'已绑定 QQ '+links.qqs.join('、'):linkCount?`已绑定 ${linkCount} 处`:'未绑定 QQ';
 let linksCardHtml='';
 if(linkCount){
  let botLabels=new Map();
  try{if(typeof qq222MergedBots==='function')botLabels=await qq222MergedBots(env,false);}catch{}
  const fmt=t=>{const d=new Date(Number(t)+8*3600000);return d.toISOString().slice(0,16).replace('T',' ');};
  const row=(title,sub,key,at)=>`<li class="qb-link"><div class="qb-link-main"><b>${title}</b><small>${sub} · ${qqEsc(fmt(at))}</small></div><form method="post" class="qb-inline-form"><input type="hidden" name="link_key" value="${qqEsc(key)}"><button class="qb-btn qb-ghost qb-link-del" name="action" value="unlink">解除</button></form></li>`;
  const items=[
   ...links.metas.map(m=>{
    const bot=m.kind==='partner'?'合作机器人 · '+(botLabels.get?.(m.botId)?.label||m.botId||'未命名'):'官方机器人 · 大肥鹅';
    const chat=m.chat==='group'?(m.group?'群 '+m.group:'群聊'):m.chat==='direct'?'私聊':'';
    const title=m.qq?'QQ '+qqEsc(m.qq):'QQ 号未知（官方机器人不提供）';
    return row(title,qqEsc(chat?bot+' · '+chat:bot),m.key,m.linkedAt);
   }),
   ...links.legacy.map(l=>row('早期绑定','在机器人里发任意指令后自动补全详情',l.key,l.linkedAt))
  ];
  linksCardHtml=`<section class="qb-card" aria-label="已绑定的 QQ"><div class="qb-card-head"><span>已绑定的 QQ</span><small>同一个 QQ 在各群与私聊通用</small></div><ul class="qb-links">${items.join('')}</ul></section>`;
 }
 const quickCmd=quickCode?('绑定 '+quickCode):'';
 let sourceCardHtml='';
 if(user){
  const {prefs:botPrefs,activeSourceId}=await qq157ReadUserMeta(db,user.id);
  const userSources=await qq157ListUserSources(db,user.id,activeSourceId);
  if(userSources.length){
   const saved=await qqSourceChoice(env,user.id,botPrefs,userSources,activeSourceId);
   const mode=qqServerName(saved.view,userSources)+(saved.mode==='best'?' · 最优':saved.mode==='primary_fill'?' · 补全':'');
   const ids=saved.sourceIds?.length?saved.sourceIds:[saved.sourceId||userSources[0].id];
   const labels=ids.map(id=>id==='manual'?'手动成绩':userSources.find(s=>s.id===id)?.providerLabel).filter(Boolean);
   sourceCardHtml=
    `<section class="qb-card" aria-label="查分数据源">`+
     `<div class="qb-card-head"><span>查分数据源</span><small>与网站共用</small></div>`+
     `<p>${qqEsc(mode+' · '+labels.join(' → '))}</p>`+
     `<a class="qb-btn qb-primary" href="/">前往首页选择数据源</a>`+
    `</section>`;
  }
 }
 const controls=user?
  `<div class="qb-account"><b>${qqEsc(user.display_name||user.username)}</b><span class="qb-badge${totalLinked?'':' is-off'}">${qqEsc(badgeText)}</span></div>`+
  linksCardHtml+
  `<section class="qb-card" aria-label="绑定指令">`+
   `<div class="qb-card-head"><span>绑定指令</span><small>5 分钟内有效 · 仅限一次</small></div>`+
   `<code class="qb-code" id="qbQuickCmd">${qqEsc(quickCmd)}</code>`+
   `<div class="qb-quick-actions">`+
    `<button type="button" class="qb-btn qb-primary qb-copy-btn" data-copy-text="${qqEsc(quickCmd)}">复制指令</button>`+
    `<form method="post" class="qb-inline-form"><button class="qb-btn qb-secondary" name="action" value="refresh">换一个</button></form>`+
   `</div>`+
   `<p class="qb-tip">复制后在群聊或私聊发给大肥鹅即可。</p>`+
  `</section>`+
  sourceCardHtml+
  (totalLinked?`<form method="post"><button class="qb-btn qb-ghost" name="action" value="clear">解除全部 QQ 绑定</button></form>`:''):
  `<div class="qb-card qb-guest"><p>登录后获取绑定指令。查个人成绩还需在站内绑定数据源。</p><a class="qb-btn qb-primary" href="/">登录 DeepChuni</a></div>`;
 // 指令说明与 QQ 的 help 图共用 QQ_HELP_SHEET。点整条复制第一种写法，点同义触发词复制那一种。
 const cmdButton=(cmd,also=[],suffix=false)=>{
  const {trigger,args}=qqHelpSplit(cmd,suffix),plain=qqHelpPlain(cmd);
  const words=trigger?[`<b>${qqEsc(trigger)}</b>`,...also.map(word=>`<b data-copy-cmd="${qqEsc(word+plain.slice(trigger.length))}">${qqEsc(word)}</b>`)].join('<i>或</i>'):'';
  const rest=args.map(part=>part.slot?`<u>${qqEsc(part.text)}</u>`:qqEsc(part.text)).join('');
  return `<button type="button" class="qb-cmd${suffix?' is-suffix':''}" data-copy-cmd="${qqEsc(plain)}">${words}${rest?`<span>${rest}</span>`:''}</button>`;
 };
 const cmdRow=(row,suffix,id)=>{
  const tunable=row.params||row.more||row.slots;
  const info=(row.words?`也能写 ${row.words.join('、')}。`:'')+(row.info||'');
  return `<li${row.wide?' class="is-wide"':''}><div class="qb-goal"><b>${qqEsc(row.goal)}</b>${row.tip?`<span>${qqEsc(row.tip)}</span>`:''}</div>`+
   `<div class="qb-do">${row.cmds.map((cmd,i)=>cmdButton(cmd,i?[]:row.also,suffix||row.suffix)).join('')}${row.params?`<small>可加 ${row.params.map(key=>QQ_HELP_PARAMS[key].label).join('、')}</small>`:''}</div>`+
   (info||row.ex||tunable?`<details><summary aria-label="${qqEsc(row.goal)}：${tunable?'调参数':'更多写法'}">${tunable?'调参数':'更多'}</summary>${tunable?`<div class="qb-build" id="build-${id}" data-build="${id}"></div>`:''}${info?`<p>${qqEsc(info)}</p>`:''}`+
    (row.ex?`<div class="qb-ex">${row.ex.map(ex=>`<button type="button" data-copy-cmd="${qqEsc(ex)}">${qqEsc(ex)}</button>`).join('')}</div>`:'')+`</details>`:'')+`</li>`;
 };
 const cmdNav=QQ_HELP_SHEET.sections.map(section=>`<a href="#cmd-${section.id}">${qqEsc(section.title)}</a>`).join('');
 const cmdSections=QQ_HELP_SHEET.sections.map(section=>`<h3 id="cmd-${section.id}">${qqEsc(section.title)}<small>${qqEsc(section.note)}</small></h3>`+
  (section.strip&&section.id!=='score'?`<p class="qb-strip"><b>${qqEsc(section.strip[0])}</b>${qqEsc(section.strip[1])}</p>`:'')+
  `<ul class="qb-list">${section.rows.map((row,i)=>cmdRow(row,section.suffix,section.id+'-'+i)).join('')}</ul>`).join('');
 const html=`<!doctype html><html lang="zh-CN" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QQ 机器人绑定 · DeepChuni</title><style>
:root{--bg1:#dff4ff;--bg2:#eef2ff;--bg3:#f8fbff;--card:rgba(255,255,255,.88);--card2:rgba(244,249,255,.92);--line:rgba(99,102,241,.22);--ink:#14213d;--muted:#52637d;--accent:#0ea5e9;--accent2:#6366f1;--btnTxt:#fff;--codeBg:#eef6ff;--codeInk:#0f172a;--okBg:rgba(16,185,129,.12);--okInk:#065f46;--warnBg:rgba(245,158,11,.14);--warnInk:#92400e;--shadow:0 20px 50px rgba(20,33,61,.11)}
html[data-theme="mate"]{--bg1:#fff4ba;--bg2:#ffedd5;--bg3:#fffbeb;--card:rgba(255,253,245,.92);--card2:rgba(255,248,226,.94);--line:rgba(234,158,42,.36);--ink:#3b2106;--muted:#7c4d19;--accent:#ea580c;--accent2:#f59e0b;--btnTxt:#2c1603;--codeBg:#fff3d1;--codeInk:#432004;--okBg:rgba(22,163,74,.14);--okInk:#14532d;--warnBg:rgba(234,88,12,.14);--warnInk:#9a3412;--shadow:0 20px 48px rgba(124,62,8,.13)}
html[data-theme="luminous"]{--bg1:#d4f4ff;--bg2:#ffd9ef;--bg3:#fcf6fc;--card:rgba(255,253,255,.92);--card2:rgba(253,245,252,.94);--line:rgba(236,72,153,.32);--ink:#171633;--muted:#5b4e7d;--accent:#db2777;--accent2:#06b6d4;--btnTxt:#fff;--codeBg:#fdf2f8;--codeInk:#831843;--okBg:rgba(6,182,212,.14);--okInk:#0e7490;--warnBg:rgba(245,158,11,.15);--warnInk:#92400e;--shadow:0 20px 50px rgba(23,22,51,.12)}
html[data-theme="sun"]{--bg1:#7dd3fc;--bg2:#fef08a;--bg3:#f0f9ff;--card:rgba(255,255,255,.94);--card2:rgba(240,249,255,.95);--line:rgba(56,189,248,.38);--ink:#0b2240;--muted:#4b6e94;--accent:#0284c7;--accent2:#f59e0b;--btnTxt:#ffffff;--codeBg:#e0f2fe;--codeInk:#0b2240;--okBg:rgba(14,165,233,.14);--okInk:#0369a1;--warnBg:rgba(245,158,11,.15);--warnInk:#92400e;--shadow:0 20px 48px rgba(7,46,108,.15)}
html[data-theme="new"]{--bg1:#daf7ff;--bg2:#f2ffd6;--bg3:#f9feff;--card:rgba(255,255,255,.92);--card2:rgba(240,252,255,.94);--line:rgba(0,174,212,.34);--ink:#0c2238;--muted:#52708a;--accent:#0092b3;--accent2:#00b4d8;--btnTxt:#ffffff;--codeBg:#e8fbff;--codeInk:#0c2238;--okBg:rgba(0,180,216,.14);--okInk:#006880;--warnBg:rgba(250,204,21,.22);--warnInk:#6b4c00;--shadow:0 20px 50px rgba(12,34,56,.12)}
html[data-theme="paradiselost"]{--bg1:#090d16;--bg2:#111827;--bg3:#131c2e;--card:rgba(17,24,38,.90);--card2:rgba(24,34,52,.92);--line:rgba(45,212,191,.28);--ink:#eaf6f8;--muted:#9cb6c4;--accent:#2dd4bf;--accent2:#818cf8;--btnTxt:#061218;--codeBg:rgba(13,20,33,.95);--codeInk:#5eead4;--okBg:rgba(45,212,191,.14);--okInk:#5eead4;--warnBg:rgba(251,191,36,.15);--warnInk:#fde68a;--shadow:0 24px 60px rgba(0,0,0,.52)}
html[data-theme="crystal"]{--bg1:#bfeaff;--bg2:#d6faf5;--bg3:#eef8ff;--card:rgba(250,254,255,.92);--card2:rgba(237,249,255,.94);--line:rgba(56,189,248,.34);--ink:#102340;--muted:#4d6e96;--accent:#0284c7;--accent2:#14b8a6;--btnTxt:#ffffff;--codeBg:#e6f6ff;--codeInk:#0b2442;--okBg:rgba(20,184,166,.14);--okInk:#0f766e;--warnBg:rgba(139,92,246,.14);--warnInk:#5b21b6;--shadow:0 20px 50px rgba(16,35,64,.12)}
html[data-theme="amazon"]{--bg1:#a7f3d0;--bg2:#fef08a;--bg3:#f0fdf6;--card:rgba(248,255,251,.92);--card2:rgba(236,252,244,.94);--line:rgba(16,185,129,.34);--ink:#0e2b20;--muted:#3f6656;--accent:#059669;--accent2:#eab308;--btnTxt:#ffffff;--codeBg:#ecfdf5;--codeInk:#064e3b;--okBg:rgba(16,185,129,.14);--okInk:#065f46;--warnBg:rgba(234,179,8,.16);--warnInk:#854d0e;--shadow:0 20px 48px rgba(10,66,44,.13)}
html[data-theme="star"]{--bg1:#2c0d1e;--bg2:#18102b;--bg3:#120916;--card:rgba(24,12,24,.92);--card2:rgba(34,15,30,.94);--line:rgba(251,191,36,.34);--ink:#fff8ec;--muted:#d2c0b2;--accent:#fbbf24;--accent2:#f43f5e;--btnTxt:#1c0b14;--codeBg:rgba(28,11,20,.96);--codeInk:#fde047;--okBg:rgba(56,189,248,.16);--okInk:#7dd3fc;--warnBg:rgba(251,191,36,.16);--warnInk:#fde68a;--shadow:0 24px 60px rgba(0,0,0,.58)}
html[data-theme="air"]{--bg1:#bae6fd;--bg2:#fce7f3;--bg3:#f4fbff;--card:rgba(255,255,255,.94);--card2:rgba(240,249,255,.95);--line:rgba(56,189,248,.36);--ink:#0d2642;--muted:#567799;--accent:#0284c7;--accent2:#ec4899;--btnTxt:#ffffff;--codeBg:#e0f5ff;--codeInk:#0d2642;--okBg:rgba(14,165,233,.14);--okInk:#0369a1;--warnBg:rgba(236,72,153,.13);--warnInk:#9d174d;--shadow:0 20px 48px rgba(13,38,66,.13)}
html[data-theme="origin"]{--bg1:#2e220a;--bg2:#2b0b20;--bg3:#160a14;--card:rgba(26,12,22,.92);--card2:rgba(36,15,28,.94);--line:rgba(250,204,21,.34);--ink:#fffaf0;--muted:#d4c0c8;--accent:#facc15;--accent2:#f43f8e;--btnTxt:#1c0b14;--codeBg:rgba(30,12,22,.96);--codeInk:#fde047;--okBg:rgba(250,204,21,.16);--okInk:#fef08a;--warnBg:rgba(244,63,142,.18);--warnInk:#fbcfe8;--shadow:0 24px 60px rgba(0,0,0,.58)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:24px 16px 36px;background:radial-gradient(circle at 18% 10%,var(--bg1),transparent 52%),radial-gradient(circle at 86% 90%,var(--bg2),transparent 54%),var(--bg3);color:var(--ink);font:14.5px/1.6 "Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;display:flex;justify-content:center}
main{width:min(760px,100%);align-self:flex-start;background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);overflow:hidden}
.qb-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 20px;background:var(--card2);border-bottom:1px solid var(--line)}
.qb-brand{display:flex;align-items:center;gap:10px;font-weight:750;min-width:0}
.qb-brand img{width:36px;height:36px;border-radius:9px;border:1px solid var(--line);object-fit:cover;background:#fff;flex:none}
.qb-brand small{display:block;font-size:12px;font-weight:600;color:var(--muted)}
.qb-top a{color:var(--accent);font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}
.qb-body{padding:18px 20px 20px}
.qb-status{margin:0 0 12px;padding:9px 14px;border-radius:10px;font-size:13px;font-weight:650;background:var(--okBg);color:var(--okInk);border:1px solid var(--line)}
.qb-account{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;padding:10px 14px;border-radius:10px;background:var(--card2);border:1px solid var(--line)}
.qb-account b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qb-badge{flex:none;font-size:12px;font-weight:700;padding:2px 8px;border-radius:6px;background:var(--okBg);color:var(--okInk)}
.qb-badge.is-off{background:var(--warnBg);color:var(--warnInk)}
.qb-card{padding:14px 16px;border-radius:12px;background:var(--card2);border:1px solid var(--line);margin-bottom:12px}
.qb-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:14px;font-weight:750}
.qb-card-head small{font-size:12px;font-weight:600;color:var(--muted)}
.qb-links{list-style:none;margin:0;padding:0}
.qb-link{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}
.qb-link:first-child{border-top:0;padding-top:0}
.qb-link-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}
.qb-link-main b{font-size:14px;overflow-wrap:anywhere}
.qb-link-main small{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
.qb-link .qb-inline-form{flex:none}
.qb-link-del{width:auto;min-height:32px;padding:4px 10px;font-size:12px}
.qb-code{display:block;margin:0 0 12px;padding:12px 16px;border-radius:10px;background:var(--codeBg);color:var(--codeInk);border:1px solid var(--accent);font:750 20px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.06em;user-select:all;text-align:center}
.qb-quick-actions{display:flex;gap:8px}
.qb-copy-btn{flex:1 1 auto}
.qb-copy-btn.is-copied{background:#059669;color:#fff}
.qb-inline-form{margin:0;display:flex}
.qb-secondary{background:var(--card);color:var(--ink);white-space:nowrap}
.qb-tip{margin:10px 0 0;font-size:12.5px;color:var(--muted)}
.qb-src-form{display:flex;flex-direction:column;gap:10px}
.qb-src-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.qb-src-field{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:650;color:var(--muted)}
.qb-src-field select{width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 13px/1.3 inherit}
.qb-src-checks{display:flex;flex-wrap:wrap;gap:6px 8px;font-size:12px}
.qb-src-sub{width:100%;color:var(--muted)}
.qb-src-chk{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:7px;background:var(--card);border:1px solid var(--line);cursor:pointer;font-weight:600}
.qb-src-save{align-self:flex-start;min-width:88px}
.qb-btn{display:inline-flex;align-items:center;justify-content:center;padding:9px 16px;border-radius:9px;border:1px solid var(--line);font:650 13.5px/1.2 inherit;cursor:pointer;text-decoration:none;transition:background-color .15s,border-color .15s,color .15s}
.qb-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.qb-primary{background:var(--accent);color:var(--btnTxt);border-color:transparent}
.qb-ghost{background:transparent;color:var(--muted);width:100%}
.qb-ghost:hover{color:var(--warnInk);border-color:var(--warnInk)}
.qb-guest{text-align:center}
.qb-guest p{margin:0 0 12px;color:var(--muted);font-size:13.5px}
.qb-cmds{margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}
.qb-cmds h2{margin:0 0 4px;font-size:16px;font-weight:750}
.qb-cmds>p{margin:0 0 4px;font-size:13px;color:var(--muted)}
.qb-cmds h3{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:26px 0 6px;font-size:17px;font-weight:750;scroll-margin-top:12px}
.qb-cmds h3 small{font-size:12.5px;font-weight:500;color:var(--muted)}
.qb-nav{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}
.qb-nav a{padding:6px 12px;border-radius:8px;background:var(--card2);border:1px solid var(--line);color:var(--ink);font-size:13px;font-weight:600;text-decoration:none}
.qb-nav a:hover{border-color:var(--accent)}
.qb-strip{margin:0 0 4px;padding:8px 12px;border-radius:8px;background:var(--codeBg);font-size:13px}
.qb-strip b{margin-right:10px;color:var(--accent)}
.qb-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:28px}
.qb-list li{position:relative;min-width:0;padding:11px 0 12px;border-top:1px solid var(--line)}
.qb-list .is-wide{grid-column:1/-1}
.qb-goal{padding-right:56px;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}
.qb-goal b{font-size:14.5px;font-weight:700}
.qb-goal span,.qb-list p{font-size:12.5px;color:var(--muted)}
.qb-list p{margin:6px 0 0;line-height:1.55}
.qb-list summary{position:absolute;top:4px;right:0;padding:8px 0 8px 10px;font-size:12.5px;line-height:1.4;color:var(--accent);cursor:pointer;list-style:none}
.qb-list summary::-webkit-details-marker{display:none}
.qb-list details[open] summary{color:var(--muted)}
.qb-do,.qb-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.qb-cmd,.qb-ex button{font:500 14px/1.3 inherit;font-family:inherit;color:var(--ink);border:1px solid var(--line);background:var(--codeBg);cursor:pointer;text-align:left;overflow-wrap:anywhere}
.qb-cmd{display:inline-flex;align-items:center;flex-wrap:wrap;gap:3px 5px;min-height:36px;padding:4px 10px 4px 5px;border-radius:9px}
.qb-cmd b{padding:3px 7px;border-radius:6px;background:color-mix(in srgb,var(--accent) 20%,transparent);font-weight:700}
.qb-cmd i{font-style:normal;font-size:12px;color:var(--muted)}
.qb-cmd span{margin-left:3px}
.qb-cmd b:last-child{margin-right:-5px}
.qb-cmd u{text-decoration-color:var(--accent);text-underline-offset:4px}
.qb-cmd.is-suffix{padding-left:7px;color:var(--muted)}
.qb-cmd.is-suffix u{color:var(--ink);font-weight:700}
.qb-ex button{min-height:28px;padding:3px 8px;border-radius:7px;background:transparent;font-size:12.5px;color:var(--muted)}
.qb-cmd:hover,.qb-ex button:hover{border-color:var(--accent);color:var(--ink)}
.qb-cmd:focus-visible,.qb-ex button:focus-visible,.qb-nav a:focus-visible,.qb-list summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.qb-do{align-items:center}.qb-do small{font-size:12px;color:var(--muted)}
.qb-build{display:grid;gap:8px;margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card2)}
.qb-field{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.qb-field[hidden]{display:none}
.qb-field>span{flex:0 0 5.2em;font-size:12.5px;color:var(--muted)}
.qb-field input,.qb-field select,.qb-chip{min-height:32px;border:1px solid var(--line);border-radius:7px;background:var(--bg3);color:var(--ink);font:500 13px/1.3 inherit;font-family:inherit}
.qb-field input,.qb-field select{flex:1 1 120px;min-width:0;max-width:240px;padding:4px 8px}
.qb-chip{padding:4px 9px;cursor:pointer}
.qb-chip small{margin-left:5px;font-size:11.5px;color:var(--muted)}
.qb-chip[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 20%,transparent);font-weight:700}
.qb-build-out{display:flex;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--line)}
.qb-build-out code{flex:1;min-width:0;font:700 14.5px/1.4 inherit;font-family:inherit;overflow-wrap:anywhere}
.qb-build-copy{flex:none;min-height:34px;padding:4px 16px;border:0;border-radius:8px;background:var(--ink);color:var(--bg3);font:700 13px/1.3 inherit;font-family:inherit;cursor:pointer}
.qb-chip:focus-visible,.qb-field input:focus-visible,.qb-field select:focus-visible,.qb-build-copy:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.qb-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:10px;background:var(--ink);color:var(--bg3);font-size:13.5px;font-weight:600;box-shadow:var(--shadow);opacity:0;visibility:hidden;transition:opacity .15s,visibility .15s}
.qb-toast.is-on{opacity:1;visibility:visible}
@media(max-width:640px){.qb-list{grid-template-columns:minmax(0,1fr)}.qb-cmd{min-height:40px}.qb-ex button{min-height:34px}.qb-field input,.qb-field select{min-height:40px;font-size:16px}.qb-chip,.qb-build-copy{min-height:38px}}
@media(max-width:480px){.qb-brand small,.qb-card-head small.qb-hide-sm{display:none}body{padding:0}main{border-radius:0;border-width:0;min-height:100vh}.qb-src-grid{grid-template-columns:1fr}.qb-body{padding:14px}.qb-top{padding:10px 14px}.qb-src-save{width:100%}}
</style></head><body><main>
<header class="qb-top">
 <div class="qb-brand"><img src="/theme/avatar-blue-whale-reference" alt=""><div>大肥鹅 · QQ 机器人<small>在 QQ 群和私聊里查成绩、定数与 OP</small></div></div>
 <a href="/">返回 DeepChuni</a>
</header>
<div class="qb-body">
 ${notice?`<p role="status" class="qb-status">${qqEsc(notice)}</p>`:''}
 ${controls}
 <section class="qb-cmds" id="cmds" aria-label="指令">
  <h2>指令</h2>
  <p>点一下指令就能复制，再发到群聊或私聊。色块里的词写哪个都行。想换歌名、区服、难度，点「调参数」选好再复制。</p>
  <nav class="qb-nav" aria-label="指令分类">${cmdNav}</nav>
  ${cmdSections}
 </section>
</div>
</main><div class="qb-toast" id="qbToast" role="status"></div><script src="/qq-bot/client.js?v=412" defer></script></body></html>`;
 return new Response(html,{headers:{...security,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY'}});
}

const qq132Norm=value=>typeof searchNorm173==='function'?searchNorm173(value):String(value??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
let songAliasesCache132;
let liveLxnsAliasesCache132={at:0,list:[],inflight:null};
function buildSongAliasMap132(liveList=[]){
 const result=new Map();
 for(const row of [...(BUILTIN_ALIASES?.aliases||[]),...liveList]){
  const id=String(row.id||row.song_id),names=row.aliases||row.alias;
  if(!Array.isArray(names))continue;
  result.set(id,[...new Set([...(result.get(id)||[]),...names])]);
 }
 return result;
}
function triggerLxnsAliasBgRefresh132(ctx=null){
 const now=Date.now();
 if(liveLxnsAliasesCache132.inflight||now-liveLxnsAliasesCache132.at<1800000)return;
 const job=(async()=>{
  try{
   const res=await upstream('chunithm/alias/list',{},'读取别名');
   if(Array.isArray(res?.aliases)){
    liveLxnsAliasesCache132.list=res.aliases;
    liveLxnsAliasesCache132.at=Date.now();
    songAliasesCache132=null;
   }
  }catch{
   liveLxnsAliasesCache132.at=Date.now()-1500000; // retry after 5 min on failure
  }finally{
   liveLxnsAliasesCache132.inflight=null;
  }
 })();
 liveLxnsAliasesCache132.inflight=job;
 if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
}
let workerCreatorOvRev222='';
async function songAliases132(env=null,ctx=null){
 // Decoupled from hot path: return builtin + cached live aliases in 0ms; refresh LXNS asynchronously in background.
 triggerLxnsAliasBgRefresh132(ctx);
 if(!songAliasesCache132||songAliasesCache132.expires<=Date.now()){
  songAliasesCache132={expires:Date.now()+1800000,map:buildSongAliasMap132(liveLxnsAliasesCache132.list),effRev:'',effMap:null};
 }
 const base=songAliasesCache132.map;
 if(!env||typeof loadAliasOverrides222!=='function'||typeof applySongAliasOverrides222!=='function')return base;
 const ov=await loadAliasOverrides222(env,true);
 if(typeof applyCreatorAliasOverrides222==='function'&&workerCreatorOvRev222!==ov.rev){
  applyCreatorAliasOverrides222(ov.creators||null);
  workerCreatorOvRev222=ov.rev;
 }
 if(!ov?.songs||!Object.keys(ov.songs).length)return base;
 if(songAliasesCache132.effRev===ov.rev&&songAliasesCache132.effMap)return songAliasesCache132.effMap;
 const merged=new Map();
 for(const [k,v] of base)merged.set(k,[...v]);
 applySongAliasOverrides222(merged,ov.songs);
 songAliasesCache132.effRev=ov.rev;
 songAliasesCache132.effMap=merged;
 return merged;
}
function qq132Search(songs,search,index){
 const raw=String(search??'').trim();
 const scopedCreator=typeof creatorQuery103==='function'?creatorQuery103(raw):null;
 const query=qq132Norm(scopedCreator?scopedCreator.value:raw),id=/^\d+$/.test(raw)?raw:null;
 if(!query)return [];
 const tokens=typeof searchTokens173==='function'?searchTokens173(raw):[query];
 const hasCreatorMatch=typeof creatorSearchMatch103==='function';
 const matchSongCreator=(song,qStr,role)=>{
  if(!hasCreatorMatch||!qStr)return false;
  if(role!=='designer'&&creatorSearchMatch103(song,qStr,'artist'))return true;
  if(role!=='artist'){
   for(const d of (song.difficulties||[])){
    if(creatorSearchMatch103({id:song.id,level_index:d.difficulty,artist:song.artist,note_designer:d.note_designer},qStr,'designer'))return true;
   }
  }
  return false;
 };
 const matched=[];
 for(const song of songs){
  if(scopedCreator){
   if(matchSongCreator(song,scopedCreator.value,scopedCreator.role)){
    const diffs=song.difficulties||[];
    const mas=diffs.find(d=>Number(d.difficulty)===3)||diffs.find(d=>Number(d.difficulty)===4)||diffs[diffs.length-1];
    const mc=Number.isFinite(mas?.level_value)?mas.level_value:-1;
    matched.push({song,rank:2,mc});
   }
   continue;
  }
  if(id===String(song.id)){matched.push({song,rank:0,mc:99});continue;}
  const title=qq132Norm(song.title);
  const aliases=(index.get(String(song.id))||[]).map(qq132Norm).filter(Boolean);
  const pys=(PINYIN[song.id]||[]).map(qq132Norm).filter(Boolean);
  let rank=99;
  if(title===query)rank=1;
  else if(aliases.includes(query))rank=2;
  else if(title.startsWith(query))rank=3;
  else if(aliases.some(n=>n.startsWith(query)))rank=4;
  else if(pys.includes(query))rank=5;
  else if(title.includes(query))rank=6;
  else if(aliases.some(n=>n.includes(query)))rank=7;
  else if(pys.some(n=>n.startsWith(query)||n.includes(query)))rank=8;
  else if(tokens.length>1){
   const artist=qq132Norm(song.artist);
   const hay=[title,artist,...aliases,...pys].join(' ');
   if(tokens.every(tok=>hay.includes(tok)))rank=9;
  }else if(query.length>=2){
   const artist=qq132Norm(song.artist);
   if(artist&&artist.includes(query))rank=10;
  }
  if(rank===99&&hasCreatorMatch&&query.length>=2&&matchSongCreator(song,raw,'all')){
   rank=11;
  }
  if(rank<99){
   const diffs=song.difficulties||[];
   const mas=diffs.find(d=>Number(d.difficulty)===3)||diffs.find(d=>Number(d.difficulty)===4)||diffs[diffs.length-1];
   const mc=Number.isFinite(mas?.level_value)?mas.level_value:-1;
   matched.push({song,rank,mc});
  }
 }
 return matched.sort((a,b)=>a.rank-b.rank||b.mc-a.mc||a.song.title.localeCompare(b.song.title,'ja')).map(item=>item.song);
}
function qq132ExactMatch(song,search,index){
 if(!song)return false;
 const raw=String(search??'').trim();
 const query=qq132Norm(raw);
 if(!query)return false;
 return String(song.id)===raw||qq132Norm(song.title)===query||
  [...(index.get(String(song.id))||[]),...(PINYIN[song.id]||[])].some(alias=>qq132Norm(alias)===query);
}
let qq152SdvxCache=null;
async function qq152SdvxIndex(env){
 if(qq152SdvxCache)return qq152SdvxCache;
 try{
  const asset=typeof ASSETS==='object'&&ASSETS?ASSETS['sdvxin-charts151']:null;
  if(!asset)return null;
  if(asset.assetKey&&env?.ASSETS){
   const res=await env.ASSETS.fetch(new Request(qq132Origin(env)+'/_bundled/'+asset.assetKey));
   if(res.ok){qq152SdvxCache=await res.json();return qq152SdvxCache;}
  }
  if(asset.b64){
   const bin=atob(asset.b64);
   const bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   qq152SdvxCache=JSON.parse(new TextDecoder().decode(bytes));
   return qq152SdvxCache;
  }
 }catch{}
 return null;
}
async function qq152FindSdvxChart(songId,difficulty,env){
 const idx=await qq152SdvxIndex(env);
 if(!idx)return null;
 if(difficulty===5){
  const we=(idx.weList||[]).find(w=>Number(w[6])===Number(songId)||Number(w[7])===Number(songId));
  if(we)return {folder:'end',sid:we[0],diffKey:'end',weId:we[0],weInfo:{tag:we[3]||'WE',bpm:we[4]||'',designer:we[5]||''}};
  return null;
 }
 const bit=difficulty===2?1:difficulty===3?2:difficulty===4?4:0;
 if(!bit)return null;
 const entry=idx.bySong?.[String(songId)];
 if(!entry||!(Number(entry[1])&bit))return null;
 const sid=String(entry[0]);
 return {folder:sid.slice(0,2),sid,diffKey:difficulty===2?'exp':difficulty===3?'mst':'ult',weId:null,weInfo:null};
}
function qq132Difficulty(value){
 const name=String(value||'').trim().toUpperCase();
 return QQ132_DIFFS.findIndex((diff,i)=>diff===name||QQ132_DIFF_ALIASES[i].split('|').includes(name));
}
const QQ153_COMPACT_DIFF_COMBOS={BASADV:[0,1],ADVEXP:[1,2],EXPMAS:[2,3],MASULT:[3,4],EXPMASULT:[2,3,4],EXPULT:[2,4]};
const QQ153_CN_COLOR_DIFF={绿:0,黄:1,红:2,紫:3,黑:4};
function qq153ParseDifficulties(value){
 const raw=String(value||'').trim();
 if(!raw)return null;
 const single=qq132Difficulty(raw);
 if(single>=0)return [single];
 const upper=raw.toUpperCase();
 if(Object.hasOwn(QQ153_COMPACT_DIFF_COMBOS,upper))return QQ153_COMPACT_DIFF_COMBOS[upper].slice();
 // Delimited multi-difficulty combos: mas+ult, exp+mas+ult, 紫+黑, 红/紫, mas,ult, 紫和黑
 if(/[+\/,、&|和与]/.test(raw)){
  const parts=raw.split(/[+\/,、&|和与]+/).filter(Boolean);
  if(parts.length>=2){
   const nums=[];
   for(const part of parts){
    const d=qq132Difficulty(part);
    if(d<0)return null;
    nums.push(d);
   }
   return [...new Set(nums)].sort((a,b)=>a-b);
  }
 }
 // Compact Chinese multi-color combos: 紫黑, 紫黑谱, 红紫, 红紫黑
 const cnM=raw.match(/^([绿黄红紫黑]{2,5})谱?$/);
 if(cnM){
  const nums=[...new Set([...cnM[1]].map(ch=>QQ153_CN_COLOR_DIFF[ch]))].sort((a,b)=>a-b);
  if(nums.length>=2)return nums;
 }
 return null;
}
function qq153DiffTag(difficulties){
 if(!Array.isArray(difficulties)||!difficulties.length)return '';
 const short=['BAS','ADV','EXP','MAS','ULT','WE'];
 return difficulties.map(d=>short[d]||QQ132_DIFFS[d]||'').filter(Boolean).join('+');
}
function qq153MatchSongVersion(input,isExplicitCmd=false){
 const words=String(input||'').trim().split(/\s+/).filter(Boolean);
 if(!words.length)return null;
 let region=null,theme='',diffSet=new Set();
 const rest=[];
 for(let i=0;i<words.length;i++){
  const w=words[i],upper=w.toUpperCase();
  const themePref=w.match(/^(?:主题|theme)[:：=]?(.+)$/i);
  if(themePref&&Object.hasOwn(QQ151_THEME_MAP,themePref[1].toLowerCase())){theme=QQ151_THEME_MAP[themePref[1].toLowerCase()];continue;}
  if((w==='主题'||upper==='THEME')&&words[i+1]&&Object.hasOwn(QQ151_THEME_MAP,words[i+1].toLowerCase())){theme=QQ151_THEME_MAP[words[i+1].toLowerCase()];i++;continue;}
  if(w==='国服'||w==='国'||w==='国服曲库'||w==='国服定数'||w==='国库'||upper==='CN'||upper==='CN曲库'){region='cn';continue;}
  if(w==='日服'||w==='日'||w==='日服曲库'||w==='日服定数'||w==='日服全曲'||w==='日库'||upper==='JP'||upper==='JP曲库'){region='jp';continue;}
  const diffs=qq153ParseDifficulties(w);
  if(diffs){for(const d of diffs)if(d>=0&&d<=4)diffSet.add(d);continue;}
  rest.push(w);
 }
 if(!rest.length)return null;
 const key=rest.join('').normalize('NFKC').toLowerCase().replace(/[\s\-_]+/g,'');
 const ver=QQ153_SONG_VER_MAP.get(key);
 if(!ver)return null;
 const difficulties=diffSet.size?[...diffSet].sort((a,b)=>a-b):null;
 // Preserve exact single-song chart lookup for songs whose title matches a version (STAR / Air / VERSE) when a single difficulty is given (e.g. "查歌 Air MAS").
 if(!isExplicitCmd&&QQ153_VER_COLLISION_IDS.has(ver.version)&&difficulties&&difficulties.length===1)return null;
 return {ver,region,theme,difficulties};
}
function qq164ParseVersionTrophy(input,fixedTier=null){
 const words=String(input||'').trim().split(/\s+/).filter(Boolean);
 let region=null,theme='',sourceSpec='',tier=fixedTier||'',viewDiff='3';
 const rest=[];
 const tierAliases={
  legend:'Legend',aj:'Legend',全aj:'Legend',全正义:'Legend',虹:'Legend',黑牌:'Legend',
  tribute:'Tribute',sss:'Tribute',全sss:'Tribute',鸟:'Tribute',白金:'Tribute',金:'Tribute',
  spirit:'Spirit',s:'Spirit',全s:'Spirit',银:'Spirit',铜:'Spirit'
 };
 for(let i=0;i<words.length;i++){
  const w=words[i],low=w.toLowerCase(),upper=w.toUpperCase();
  const themePref=w.match(/^(?:主题|theme)[:：=]?(.+)$/i);
  if(themePref&&Object.hasOwn(QQ151_THEME_MAP,themePref[1].toLowerCase())){theme=QQ151_THEME_MAP[themePref[1].toLowerCase()];continue;}
  if((w==='主题'||upper==='THEME')&&words[i+1]&&Object.hasOwn(QQ151_THEME_MAP,words[i+1].toLowerCase())){theme=QQ151_THEME_MAP[words[i+1].toLowerCase()];i++;continue;}
  const srcPref=w.match(/^(?:数据源|源|source|src)[:：=](.+)$/i);
  if(srcPref&&srcPref[1].trim()){sourceSpec=srcPref[1].trim();continue;}
  if((w==='数据源'||w==='源'||upper==='SOURCE'||upper==='SRC')&&words[i+1]){sourceSpec=words[i+1].trim();i++;continue;}
  if(w==='国服'||w==='国'||w==='国服曲库'||w==='国库'||upper==='CN'){region='cn';continue;}
  if(w==='日服'||w==='日'||w==='日服曲库'||w==='日服全曲'||w==='日库'||upper==='JP'){region='jp';continue;}
  if(w==='国际服'||w==='国际'||w==='海外服'||upper==='INTL'||upper==='INTERNATIONAL'){region='intl';continue;}
  if(w==='全部'||w==='全难度'||upper==='ALL'){viewDiff='all';continue;}
  if(!fixedTier&&Object.hasOwn(tierAliases,low)){tier=tierAliases[low];continue;}
  const diffs=qq153ParseDifficulties(w);
  if(diffs&&diffs.length===1&&diffs[0]>=0&&diffs[0]<=3){viewDiff=String(diffs[0]);continue;}
  rest.push(w);
 }
 if(!rest.length)return null;
 const key=rest.join('').normalize('NFKC').toLowerCase().replace(/[\s\-_]+/g,'');
 const ver=QQ153_SONG_VER_MAP.get(key);
 if(!ver)return null;
 const trophyVersionName=ver.version===10500?'ORIGIN PLUS':ver.label;
 return {ver,trophyVersionName,trophyTier:tier||'Legend',viewDiff,region,theme,sourceSpec};
}
const QQ151_THEME_MAP={
 xvx:'xvx','x-verse-x':'xvx',默认:'xvx',蓝:'xvx',
 mate:'mate',黄:'mate',
 luminous:'luminous',lmn:'luminous',粉:'luminous',
 sun:'sun',橙:'sun',
 new:'new',青:'new',
 paradiselost:'paradiselost',pl:'paradiselost',暗黑:'paradiselost',黑:'paradiselost',
 crystal:'crystal',cry:'crystal',水晶:'crystal',
 amazon:'amazon',ama:'amazon',绿:'amazon',
 star:'star',星空:'star',
 air:'air',天蓝:'air',
 origin:'origin',ori:'origin',无印:'origin',無印:'origin',初代:'origin',
 mystery:'mystery',神秘:'mystery',神秘金榜:'mystery',金榜:'mystery',鎏金:'mystery',土豪金:'mystery',vip:'mystery'
};
function qq185BuildRatingBand(minRaw,maxRaw=minRaw,{isCenter=true,playerRating=null,csBaseRating=null,radiusUnits=5}={}){
 const a=Number(minRaw),b=Number(maxRaw);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||a>20||b>20)return null;
 const fmt2=u=>(u/100).toFixed(2);
 let min,max,label,csBands=[],centerUnits=null,csBaseUnits=null;
 const isPersonal=Number.isFinite(playerRating);
 if(isCenter&&Math.abs(a-b)<1e-6){
  // Exact same CN XVX Mixed B30 ±0.05 window as website 同分段数据对比 (loadGapRadarLocal106)
  centerUnits=Math.max(0,Math.min(3000,Math.floor(a*100+1e-7)));
  const loUnits=Math.max(0,centerUnits-radiusUnits);
  const hiUnits=Math.min(3000,centerUnits+radiusUnits);
  min=Number(fmt2(loUnits));
  max=Number(fmt2(hiUnits));
  const rangeTxt=`${fmt2(loUnits)}–${fmt2(hiUnits)}`;
  const widenNote=radiusUnits>5?`扩±${(radiusUnits/100).toFixed(2)}:`:'';
  label=isPersonal?`混合B30 ${fmt2(centerUnits)}(${widenNote}${rangeTxt})`:(widenNote?`${rangeTxt}(${widenNote.slice(0,-1)})`:rangeTxt);
  // Plan A: Personal 同分段 external ChuniSupport keeps calibrated Mixed B50 + 0.10 alignment (identical to website);
  // manual 分段X.XX maps directly to floor(X.XX*10)/10.
  const csBaseVal=isPersonal&&Number.isFinite(csBaseRating)?Number(csBaseRating):centerUnits/100;
  csBaseUnits=Math.max(0,Math.min(3000,Math.floor(csBaseVal*100+1e-7)));
  const csTarget=isPersonal?(csBaseUnits+10)/100:(centerUnits/100);
  if(csTarget>=15.0-1e-7){
   csBands=[(Math.floor(Math.max(15,Math.min(17.7,csTarget))*10+1e-7)/10).toFixed(1)];
  }
 }else{
  const loUnits=Math.max(0,Math.min(3000,Math.floor(Math.min(a,b)*100+1e-7)));
  const hiUnits=Math.max(0,Math.min(3000,Math.floor(Math.max(a,b)*100+1e-7)));
  min=Number(fmt2(loUnits));
  max=Number(fmt2(hiUnits));
  label=`${fmt2(loUnits)}–${fmt2(hiUnits)}`;
  const csLo=Math.max(15.0,Math.floor(loUnits/10)/10);
  const csHi=Math.min(17.7,Math.floor(hiUnits/10)/10);
  if(csLo<=csHi+1e-7){
   for(let v=Math.round(csLo*10);v<=Math.round(csHi*10)&&csBands.length<30;v++){
    csBands.push((v/10).toFixed(1));
   }
  }
 }
 return {min,max,lo:min,hi:max,isCenter:Boolean(isCenter&&Math.abs(a-b)<1e-6),center:centerUnits!==null?centerUnits/100:null,centerUnits,csBaseUnits,csBaseRating:Number.isFinite(csBaseRating)?Number(csBaseRating):null,radiusUnits,isPersonal,csBands,label,playerRating:isPersonal?playerRating:null};
}
function qq185ParseRatingBandToken(raw){
 const s=String(raw||'').trim();
 if(!s)return null;
 const rangeM=s.match(/^((?:[1-9]|1[0-9])(?:\.\d{1,2})?)\s*[-~～到至]\s*((?:[1-9]|1[0-9])(?:\.\d{1,2})?)\+?$/);
 if(rangeM)return qq185BuildRatingBand(Number(rangeM[1]),Number(rangeM[2]),{isCenter:false});
 const singleM=s.match(/^((?:[1-9]|1[0-9])(?:\.\d{1,2})?)\+?$/);
 if(singleM)return qq185BuildRatingBand(Number(singleM[1]),Number(singleM[1]),{isCenter:true});
 return null;
}
function qq132Options(input,parseOpts={}){
 let region=null,includeDeleted=false,excludeDeleted=false,version=null,versionName='',theme='',sourceSpec='',mixed=false,fittedMode='',rawWords=input.split(/\s+/).filter(Boolean),full=false,ascending=false,noGroup=false,playedOnly=null,source='merged',sourceExplicit=false,rateScope='merged',rateScopeExplicit=false,sameBand=false,ratingBandSpec=null,page=1;
 // Split glued level+option or region+level tokens such as "12+已游玩", "12+mas+ult", "15日服曲库", "日服14.9", "14.9仅站内", "14.9同分段", "15拟合" without affecting song titles.
 const words=[];
 const regionTokRe=/^(?:国服曲库|国服定数|国服|国库|cn曲库|cn|日服\+删除曲|日服含删除曲|日服曲库|日服定数|日服全曲|日服|日库|jp曲库|jp_all|jpall|jp)$/i;
 const rateScopeTokRe=/^(?:仅站内|站内统计|仅本站|站内|本站|仅站外|站外统计|仅外部|站外|外部|合并统计|站内站外|站内外|合并|综合|local|site|external|ext|merged|both)$/i;
 const fitTokRe=/^(?:拟合定数(?:站内|站外|混合)?|拟合(?:站内|站外|混合)?|fitted|fit)$/i;
 const bandTokRe=/^(?:同分段|同段|同评分段|同分|分段|段位|r|rt)(?:[:：=]?(?:[1-9]|1[0-9])(?:\.\d{1,2})?(?:[-~～](?:[1-9]|1[0-9])(?:\.\d{1,2})?)?\+?)?$/i;
 for(const rawW of rawWords){
  const queue=[rawW];
  let guard=0;
  while(queue.length&&guard++<8){
   const w=queue.shift();
   const gluedRegLead=w.match(/^(日服\+删除曲|日服含删除曲|日服曲库|日服定数|日服全曲|日服|国服曲库|国服定数|国服|jp曲库|cn曲库|jp|cn)((?:[1-9]|1[0-6])(?:\+|\.\d)?(?:[-~～](?:[1-9]|1[0-6])(?:\.\d)?)?.*)$/i);
   if(gluedRegLead&&gluedRegLead[2]){queue.unshift(gluedRegLead[2]);words.push(gluedRegLead[1]);continue;}
   const gluedBandLead=w.match(/^(同分段|同段|同评分段)((?:[1-9]|1[0-6])(?:\+|\.\d)?(?:[-~～](?:[1-9]|1[0-6])(?:\.\d)?)?.*)$/i);
   if(gluedBandLead&&gluedBandLead[2]){queue.unshift(gluedBandLead[2]);words.push(gluedBandLead[1]);continue;}
   const gluedBandTail=w.match(/^(同分段|同段|同评分段)(仅站内|站内|本站|仅站外|站外|外部|合并|站内站外|日服|国服|jp|cn|cs|mas|ult|exp|adv|bas.*)$/i);
   if(gluedBandTail&&gluedBandTail[2]){queue.unshift(gluedBandTail[2]);words.push(gluedBandTail[1]);continue;}
   const glued=w.match(/^((?:[1-9]|1[0-6])(?:\+|\.\d)?(?:[-~～](?:[1-9]|1[0-6])(?:\.\d)?)?)((?:拟合定数(?:站内|站外|混合)?|拟合(?:站内|站外|混合)?|同分段|同段|同评分段|分段[:：=]?\d[^\s]*|仅已游玩|已游玩|仅已打|已打|全部谱面|全部|含未游玩|升序|asc|仅站内|站内统计|仅本站|站内|本站|仅站外|站外统计|仅外部|站外|外部|合并统计|站内站外|站内外|合并|综合|国服曲库|国服定数|国服|国库|cn曲库|cn|日服\+删除曲|日服含删除曲|日服曲库|日服定数|日服全曲|日服|日库|jp曲库|jp|mas|ult|exp|adv|bas|紫|黑|红|黄|绿).*)$/i);
   if(glued&&(glued[2]==='已游玩'||glued[2]==='仅已游玩'||glued[2]==='全部'||glued[2]==='升序'||glued[2].toLowerCase()==='asc'||regionTokRe.test(glued[2])||rateScopeTokRe.test(glued[2])||fitTokRe.test(glued[2])||bandTokRe.test(glued[2])||/^(?:同分段|同段|同评分段|拟合)/.test(glued[2])||qq153ParseDifficulties(glued[2]))){
    words.push(glued[1]);queue.unshift(glued[2]);
   }else words.push(w);
  }
 }
 const diffSet=new Set();
 const positional=[];
 for(let i=0;i<words.length;i++){
  const word=words[i],upper=word.toUpperCase(),pair=upper+' '+(words[i+1]||'').toUpperCase();
  const themePref=word.match(/^(?:主题|theme)[:：=]?(.+)$/i);
  if(themePref&&Object.hasOwn(QQ151_THEME_MAP,themePref[1].toLowerCase())){theme=QQ151_THEME_MAP[themePref[1].toLowerCase()];continue;}
  if((word==='主题'||upper==='THEME')&&words[i+1]&&Object.hasOwn(QQ151_THEME_MAP,words[i+1].toLowerCase())){theme=QQ151_THEME_MAP[words[i+1].toLowerCase()];i++;continue;}
  const srcPref=word.match(/^(?:数据源|源|source|src)[:：=](.+)$/i);
  if(srcPref&&srcPref[1].trim()){sourceSpec=srcPref[1].trim();continue;}
  if((word==='数据源'||word==='源'||upper==='SOURCE'||upper==='SRC')&&words[i+1]){sourceSpec=words[i+1].trim();i++;continue;}
  const explicitBandPref=word.match(/^(?:同分段|同段|同评分段|分段|段位|rt|r)[:：=]?((?:[1-9]|1[0-9])(?:\.\d{1,2})?(?:[-~～](?:[1-9]|1[0-9])(?:\.\d{1,2})?)?\+?)$/i);
  if(explicitBandPref){
   const parsedBand=qq185ParseRatingBandToken(explicitBandPref[1]);
   if(parsedBand){sameBand=true;ratingBandSpec=parsedBand;continue;}
  }
  const explicitBandSuffix=word.match(/^((?:[1-9]|1[0-9])(?:\.\d{1,2})?(?:[-~～](?:[1-9]|1[0-9])(?:\.\d{1,2})?)?\+?)段$/);
  if(explicitBandSuffix){
   const parsedBand=qq185ParseRatingBandToken(explicitBandSuffix[1]);
   if(parsedBand){sameBand=true;ratingBandSpec=parsedBand;continue;}
  }
  if(word==='同分段'||word==='同段'||word==='同评分段'||word==='同分'||word==='分段'){
   sameBand=true;
   if(words[i+1]){
    const nxt=words[i+1];
    // Only consume next token as rating band if explicit keyword was 分段 or next looks like a Rating (>=15.0 or decimal range >=15) and positional already has a song scope or >=16.0
    const nextBand=/^(?:1[5-9]\.\d{1,2}(?:[-~～]1[5-9]\.\d{1,2})?\+?|(?:[1-9]|1[0-9])\.\d{2}(?:[-~～](?:[1-9]|1[0-9])\.\d{2})?)$/.test(nxt)?qq185ParseRatingBandToken(nxt):null;
    if(nextBand&&(word==='分段'||positional.length>0||(nextBand.center??nextBand.lo)>=16.0)){ratingBandSpec=nextBand;i++;}
   }
   continue;
  }
  if(parseOpts.allowMixed&&(word==='混合'||word==='全曲混合'||word==='混'||upper==='MIXED'||upper==='MIX')){mixed=true;continue;}
  if(Object.hasOwn(QQ132_VERSIONS,pair)){version=QQ132_VERSIONS[pair];versionName=QQ132_VERSION_DISPLAY151[version]||pair;i++;}
  else if(Object.hasOwn(QQ132_VERSIONS,word)){version=QQ132_VERSIONS[word];versionName=QQ132_VERSION_DISPLAY151[version]||word;}
  else if(Object.hasOwn(QQ132_VERSIONS,upper)){version=QQ132_VERSIONS[upper];versionName=QQ132_VERSION_DISPLAY151[version]||upper;}
  else if(word==='国服+删除曲'||word==='国服含删除曲'||upper==='CN_ALL'||upper==='CNALL'){region='cn_all';includeDeleted=true;excludeDeleted=false;}
  else if(word==='国服'||word==='国'||word==='国服曲库'||word==='国服定数'||word==='国库'||upper==='CN'||upper==='CN曲库')region='cn';
  else if(word==='国际服+删除曲'||word==='国际服含删除曲'||upper==='INTL_ALL'||upper==='INTLALL'){region='intl_all';includeDeleted=true;excludeDeleted=false;}
  else if(word==='国际服'||word==='国际'||word==='海外服'||word==='国际服曲库'||upper==='INTL'||upper==='INTERNATIONAL')region='intl';
  else if(word==='日服+删除曲'||word==='日服含删除曲'||upper==='JP_ALL'||upper==='JPALL'){region='jp_all';includeDeleted=true;excludeDeleted=false;}
  else if(word==='含删除曲'||word==='+删除曲'){includeDeleted=true;excludeDeleted=false;if(region&&!region.endsWith('_all'))region=region+'_all';}
  else if(word==='不含删除曲'||word==='排除删除曲'||word==='-删除曲'||word==='无删除曲'){excludeDeleted=true;includeDeleted=false;if(region&&region.endsWith('_all'))region=region.slice(0,-4);}
  else if(word==='日服'||word==='日'||word==='日服曲库'||word==='日服定数'||word==='日服全曲'||word==='日库'||upper==='JP'||upper==='JP曲库')region='jp';
  else if(word==='全谱面'||word==='全谱'||word==='全体'||word==='全难度'||word==='全体谱面'||word==='全难度全谱面'||upper==='FULL')full=true;
  else if(word==='仅已游玩'||word==='仅显示已游玩'||word==='已游玩'||word==='仅已打'||word==='已打'||upper==='PLAYED')playedOnly=true;
  else if(word==='全部谱面'||word==='等级下全部谱面'||word==='等级全部'||word==='全部'||word==='含未游玩'||upper==='ALL')playedOnly=false;
  else if(word==='升序'||upper==='ASC')ascending=true;
  else if(word==='不分组'||upper==='NOGROUP')noGroup=true;
  else if(word==='拟合站内'||word==='拟合定数站内')fittedMode='site';
  else if(word==='拟合站外'||word==='拟合定数站外')fittedMode='ext';
  else if(word==='拟合混合'||word==='拟合定数混合'||word==='拟合定数'||word==='拟合'||upper==='FITTED'||upper==='FIT')fittedMode=fittedMode||'hyb';
  else if(word==='仅站内'||word==='站内'||word==='本站'||word==='仅本站'||word==='站内统计'||upper==='LOCAL'||upper==='SITE'){rateScope='local';rateScopeExplicit=true;}
  else if(word==='仅站外'||word==='站外'||word==='外部'||word==='仅外部'||word==='站外统计'||upper==='EXTERNAL'||upper==='EXT'){rateScope='external';rateScopeExplicit=true;}
  else if(word==='合并'||word==='站内站外'||word==='合并统计'||word==='站内外'||word==='综合'||upper==='MERGED'||upper==='BOTH'){rateScope='merged';rateScopeExplicit=true;}
  else if(upper==='CHUNISUPPORT'||upper==='CS'||(parseOpts.allowRateVendors&&upper==='SUPPORT')){source='chunisupport';sourceExplicit=true;}
  else if(upper==='CHUNIREC'||upper==='CR'||(parseOpts.allowRateVendors&&upper==='REC')){source='chunirec';sourceExplicit=true;}
  else if(/^\d+页$/.test(word))page=Number(word.slice(0,-1));
  else{
   const parsedDiffs=qq153ParseDifficulties(word);
   if(parsedDiffs){for(const d of parsedDiffs)diffSet.add(d);}
   else positional.push(word);
  }
 }
 if(fittedMode==='hyb'&&rateScopeExplicit){
  fittedMode=rateScope==='local'?'site':rateScope==='external'?'ext':'hyb';
 }
 const difficulties=diffSet.size?[...diffSet].sort((a,b)=>a-b):null;
 const difficulty=difficulties?difficulties[0]:null;
 return {region,includeDeleted,excludeDeleted,version,versionName,theme,sourceSpec,mixed,fittedMode,difficulty,difficulties,full,ascending,noGroup,playedOnly,source,sourceExplicit,rateScope,rateScopeExplicit,sameBand,ratingBandSpec,page:Math.max(1,Math.min(200,page)),positional};
}
function qq132Charts(songs,allowDeleted=false){
 return songs.flatMap(song=>song.difficulties.filter(d=>d.difficulty>=0&&d.difficulty<5&&!d.disabled&&(allowDeleted||!d.deleted)&&releaseVisible(d.release_date,'cn')).map(d=>({
  id:song.id,title:song.title,genre:song.genre,songVersion:song.version,chartVersion:d.version||song.version,
  level_index:d.difficulty,level:String(d.level??''),constant:d.level_value,unlocked:d.unlocked,is_locked:d.is_locked,
  defaultLocked:Boolean(song.defaultLocked||d.defaultLocked),defaultLockScope:d.defaultLockScope||song.defaultLockScope||null,defaultLockReason:d.defaultLockReason||song.defaultLockReason||''
 })));
}
const qq132FmtScore=value=>Number.isFinite(value)?value.toLocaleString('en-US'):'未游玩';
const qq132DiffLabel=chart=>QQ132_DIFFS[chart.level_index];
const qq132Const=chart=>Number.isFinite(chart.constant)?chart.constant.toFixed(1):'待确认';
const qq132Lamp=value=>({fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[value]||'');
function qq132Page(title,list,page,format,example=''){
 if(!list.length)return title+'\n当前范围暂无数据。';
 const size=8,pages=Math.ceil(list.length/size),current=Math.min(page,pages);
 return [title+' · '+list.length+' 项 · '+current+'/'+pages+' 页',
  ...list.slice((current-1)*size,current*size).map((row,i)=>(i+1+(current-1)*size)+'. '+format(row)),
  current<pages&&example?('下一页：'+example+' '+(current+1)+'页'):''].filter(Boolean).join('\n');
}
const QQ157_COMBO_RANK={fullcombo:1,alljustice:2,alljusticecritical:3};
const QQ157_CHAIN_RANK=Object.fromEntries(FULL_CHAIN_ORDER.map(v=>[v,chainRank(v)]));
function qq157ProviderLabel(provider){
 return provider==='lxns'?'落雪':provider==='fish'?'水鱼':provider==='direct'?'直连':provider==='rinnet'?'RinNET':provider==='shironet'?'ShiroNet':provider==='munet'?'MuNET':provider==='json'?'JSON':provider==='csv'?'CSV':'数据源';
}
function qq157TagLabel(tag){
 return tag==='hand'?'手台':tag==='other'?'其他':'国服街机';
}
function qq157MergeScores(primaryEntry,secondaryEntries=[],strategy='best'){
 const primaryList=Array.isArray(primaryEntry)?primaryEntry:(primaryEntry?.scores||[]);
 if(!Array.isArray(secondaryEntries)||!secondaryEntries.length)return primaryList.map(r=>({...r}));
 const buckets=new Map();
 const pushEntry=(scores,isPrimary)=>{
  for(const r of (scores||[])){
   if(!Number.isInteger(r?.id)||!Number.isInteger(r?.level_index))continue;
   const k=r.id+':'+r.level_index;
   if(!buckets.has(k))buckets.set(k,[]);
   buckets.get(k).push({row:r,isPrimary});
  }
 };
 pushEntry(primaryList,true);
 for(const sec of secondaryEntries)if(sec&&Array.isArray(sec.scores))pushEntry(sec.scores,false);
 const merged=[];
 for(const list of buckets.values()){
  const primaryHit=list.find(x=>(strategy==='ordered_fill'||x.isPrimary)&&Number.isInteger(x.row.score));
  if((strategy==='ordered_fill'||strategy==='primary_fill')&&primaryHit){merged.push({...primaryHit.row});continue;}
  let bestScore=null,bestCombo=null,bestChain=null;
  for(const item of list){
   const r=item.row;
   if(Number.isInteger(r.score)){
    if(!bestScore||r.score>bestScore.row.score||(r.score===bestScore.row.score&&(item.isPrimary&&!bestScore.isPrimary||bestScore.row.manual)))bestScore=item; // as mergeMultiSourceScores
   }
   const cr=QQ157_COMBO_RANK[r.full_combo]||0;
   if(cr>0&&(!bestCombo||cr>(QQ157_COMBO_RANK[bestCombo.row.full_combo]||0)||(cr===(QQ157_COMBO_RANK[bestCombo.row.full_combo]||0)&&item.isPrimary)))bestCombo=item;
   const chr=QQ157_CHAIN_RANK[r.full_chain]||0;
   if(chr>0&&(!bestChain||chr>(QQ157_CHAIN_RANK[bestChain.row.full_chain]||0)||(chr===(QQ157_CHAIN_RANK[bestChain.row.full_chain]||0)&&item.isPrimary)))bestChain=item;
  }
  const base=bestScore||list[0];
  const finalScore=bestScore?bestScore.row.score:base.row.score;
  const finalCombo=finalScore===1010000?'alljusticecritical':(bestCombo?.row.full_combo||base.row.full_combo||null);
  const finalChain=bestChain?.row.full_chain||base.row.full_chain||null;
  merged.push({...base.row,score:finalScore,full_combo:finalCombo,full_chain:finalChain});
 }
 return merged;
}
async function qq157ReadUserMeta(db,userId){
 const row=await db.prepare('SELECT active_source_id,preferences_json FROM users WHERE id=?').bind(userId).first();
 let prefs={};
 try{prefs=JSON.parse(row?.preferences_json||'{}')||{};}catch{}
 return {activeSourceId:row?.active_source_id||null,prefs};
}
async function qq157SaveBotSourcePref(db,userId,qqBotSource){
 const row=await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(userId).first();
 let prefs={};
 try{prefs=JSON.parse(row?.preferences_json||'{}')||{};}catch{}
 const mode=['best','primary_fill'].includes(qqBotSource.mode)?qqBotSource.mode:'single';
 const sourceId=qqBotSource.sourceId;
 const ids=mode==='single'?[]:qqBotSource.sourceIds;
 const plan=mode==='single'?(prefs.personalSource||prefs.qqBotSource)?.plan:{mode,order:ids,enabled:ids};
 const choice={mode,sourceId,sourceIds:ids,plan};
 // Said again after another source was bound, the same words still mean these sources only.
 const sources=await qq157ListUserSources(db,userId),next={...prefs,personalSource:choice};
 const serverView={...serverViewSince(serverViewState(prefs,sources,sourceId),legacyServerView(next,sources,sourceId)),sig:personalSourceSig(next)};
 // Only an explicit QQ command changes the legacy group rank / showcase selection.
 await db.prepare("UPDATE users SET preferences_json=json_set(COALESCE(preferences_json,'{}'),'$.qqBotSource',json(?),'$.personalSource',json(?),'$.serverView',json(?),'$.viewSource',?,'$.mergeStrategy',?) WHERE id=?").bind(JSON.stringify({mode,sourceId,sourceIds:ids}),JSON.stringify(choice),JSON.stringify(serverView),sourceId,mode,userId).run();
 return choice;
}
async function qq313SaveDeletedPref(db,userId,enabled){
 const row=await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(userId).first();
 let prefs={};
 try{prefs=JSON.parse(row?.preferences_json||'{}')||{};}catch{}
 const flag=Boolean(enabled);
 const next={...prefs,defaultIncludeDeleted:flag,updatedAt:Date.now()};
 if(typeof next.libraryRegion==='string'&&next.libraryRegion&&typeof parseLibraryRegion164==='function'&&typeof composeLibraryRegion164==='function'){
  next.libraryRegion=composeLibraryRegion164(parseLibraryRegion164(next.libraryRegion).base,flag);
 }
 await db.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify(next),userId).run();
 return flag;
}
function qq313ResolveUserIncludeDeleted(prefs){
 if(!prefs||typeof prefs!=='object')return false;
 if(typeof prefs.defaultIncludeDeleted==='boolean')return prefs.defaultIncludeDeleted;
 if(typeof prefs.libraryRegion==='string'&&typeof parseLibraryRegion164==='function'){
  return Boolean(parseLibraryRegion164(prefs.libraryRegion).includeDeleted);
 }
 return false;
}
async function qq313HandleDeletedPrefCommand(env,event,input){
 const linked=await qq154LookupLinkMemo(env.DB,event);
 if(!linked?.user_id)throw new AppError('尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令发送，完成后即可同步删除曲默认设置。');
 const raw=String(input||'').trim();
 const {prefs}=await qq157ReadUserMeta(env.DB,linked.user_id);
 const currentOn=qq313ResolveUserIncludeDeleted(prefs);
 if(!raw||/^(?:状态|查看|status)$/i.test(raw)){
  return [
   '⚙️ 删除曲默认设置：'+(currentOn?'已开启（默认包含删除曲）':'已关闭（默认不含删除曲）'),
   '开启：默认含删除曲 开 ｜ 关闭：默认含删除曲 关',
   '说明：此设置与网页端同步生效；单次查询可随时加「含删除曲」或「不含删除曲」临时覆盖。'
  ].join('\n');
 }
 if(/^(?:开|开启|启用|包含|是|on|1|true)$/i.test(raw)){
  await qq313SaveDeletedPref(env.DB,linked.user_id,true);
  return '✅ 已开启「默认包含删除曲」（网页与 QQ 机器人同步生效）。单次可加「不含删除曲」临时排除。';
 }
 if(/^(?:关|关闭|停用|不含|排除|否|off|0|false)$/i.test(raw)){
  await qq313SaveDeletedPref(env.DB,linked.user_id,false);
  return '✅ 已关闭「默认包含删除曲」（网页与 QQ 机器人同步生效）。单次可加「含删除曲」临时包含。';
 }
 return '用法 · 默认含删除曲 开 ｜ 默认含删除曲 关 ｜ 默认含删除曲（查看当前状态）';
}
async function qq157ListUserSources(db,userId,activeSourceId=null,withPayload=false){
 const cols=withPayload
  ?'s.id,s.rowid AS bound,s.provider,s.mode,s.friend_code,s.source_tag,s.summary_meta,s.payload,s.preferences,s.synced_at'
  :'s.id,s.rowid AS bound,s.provider,s.mode,s.friend_code,s.source_tag,s.summary_meta,CASE WHEN s.summary_meta IS NULL THEN s.payload ELSE NULL END AS payload,s.preferences,s.synced_at';
 const res=await db.prepare(`SELECT ${cols},${GAME_VERSION_SQL} FROM sources s WHERE s.user_id=? AND s.provider!='manual'
  ORDER BY (s.id IS ?) DESC,COALESCE(json_extract(s.preferences,'$.quickSyncPriority'),0) DESC,s.synced_at DESC`).bind(userId,activeSourceId||null).all();
 const list=(res.results||[]).map(r=>{
  let meta=null;
  if(r.summary_meta){try{meta=JSON.parse(r.summary_meta);}catch{}}
  let pay=null;
  if(withPayload||!meta){try{pay=JSON.parse(r.payload||'{}');}catch{pay={};}}
  const pref=sourcePreferenceData(r);
  const scoreCount=meta?.scoreCount??(Array.isArray(pay?.scores)?pay.scores.length:null);
  const playerName=String(pref.displayName||meta?.player?.name||pay?.player?.name||qq157ProviderLabel(r.provider)).trim();
  const sourceTag=r.source_tag||'cn_arcade';
  return {
   ...r,
   providerLabel:qq157ProviderLabel(r.provider),
   tagLabel:qq157TagLabel(sourceTag),
   sourceTag,
   playerName,
   scoreCount,
   data:pay,
   server:sourceServer({...r,jsonCatalog:(meta||pay)?.jsonCatalog||(meta||pay)?.meta?.jsonCatalog}),
   gameVersion:gameVersionOfRow(r,meta||pay),
   pref
  };
 });
 for(const s of list)s.site=qqSiteCatalog(s,list);
 return list;
}
// The region and constants the website shows for a source: what the player chose there, or what the private server runs.
// `fixed` is false while the region is only a guess from where the source comes from.
function qqSiteCatalog(source,sources){
 const {libraryRegion}=defaultCatalogForSourceProvider(source.provider,{jsonCatalog:source.server==='cn'||source.server==='intl'?source.server:'jp'},false,source.server);
 const saved=normalizeSavedLibraryRegion(source.pref?.libraryRegion),base=parseLibraryRegion164(saved||libraryRegion).base;
 return {base,fixed:Boolean(saved)||base==='jp'&&['rinnet','munet','shironet'].includes(source.server),version:normalizeSavedConstantVersion(source.pref?.constantVersion)||base==='jp'&&privateServerVersion(source,sources)||null};
}
const qqSiteVersion=(site,base)=>site?.base===base&&site.version||defaultConstantVersion(base);
// A server by its name. These come before the names of sources.
const QQ_SERVER_WORDS={国服:'cn',国际服:'intl',国际:'intl',日服:'jp',rinnet:'rinnet',munet:'munet',shironet:'shironet',综合:'all'};
const qqServerWord=raw=>{const word=String(raw||'').normalize('NFKC').trim().toLowerCase();return Object.hasOwn(QQ_SERVER_WORDS,word)?QQ_SERVER_WORDS[word]:'';};
const qqServerName=(view,sources)=>view==='all'?'综合':SERVER_NAMES[view]||fileViewName(sources.find(s=>'source:'+s.id===view)?.playerName,Object.keys(serverGroups(sources)).filter(v=>v.startsWith('source:')).length);
// The choice of the website. Entered scores only count as a part while there are any.
async function qqSourceChoice(env,userId,prefs,sources,activeSourceId,view){
 const choice=personalSourceChoice(prefs,sources,activeSourceId,view),manual=choice.sourceIds.includes('manual')?manualScoresOf(choice,await manualScoresFor({id:userId},env)):[];
 const sourceIds=manual.length?choice.sourceIds:choice.sourceIds.filter(id=>id!=='manual'),alone=sourceIds.length===1&&sourceIds[0]!=='manual';
 return {...choice,mode:alone||!sourceIds.length?'single':choice.mode,sourceIds:alone?[]:sourceIds,manualScores:manual};
}
async function qqSwitchServer(env,userId,{prefs,sources,activeSourceId,view}){
 const state=serverViewState(prefs,sources,activeSourceId),saved=personalSourceChoice(prefs,sources,activeSourceId),name=qqServerName(view,sources);
 if(!saved.tabs.includes(view))return view==='all'?'目前只有'+qqServerName(saved.view,sources)+'，不需要综合。':'还没有绑定'+name+'的数据源。发送「数据源」查看已绑定的。';
 const channels=serverGroups(sources)[view]||[],next={...state,view,servers:{...state.servers}};
 // Asked for again while only one of its channels is shown, the server is put together from all of them.
 if(saved.view===view&&saved.mode==='single'&&channels.length>1)next.servers[view]={...state.servers?.[view],mode:'best',off:(state.servers?.[view]?.off||[]).filter(id=>id==='manual')};
 const {personalSource,serverView}=serverViewFields(prefs,sources,activeSourceId,next),real=personalSource.sourceIds.filter(id=>id!=='manual');
 // The boards of a group read qqBotSource. 综合 is for the player alone, so it leaves that as it was.
 const bot=view==='all'?prefs.qqBotSource:{mode:real.length>1?personalSource.mode:'single',sourceId:personalSource.sourceId,sourceIds:real.length>1?real:[]};
 await env.DB.prepare(`UPDATE users SET preferences_json=json_set(COALESCE(preferences_json,'{}'),'$.personalSource',json(?),'$.serverView',json(?),'$.viewSource',?,'$.mergeStrategy',?${bot?",'$.qqBotSource',json(?)":''}) WHERE id=?`)
  .bind(JSON.stringify(personalSource),JSON.stringify(serverView),personalSource.sourceId,personalSource.mode,...bot?[JSON.stringify(bot)]:[],userId).run();
 const now=await qqSourceChoice(env,userId,{...prefs,personalSource,serverView},sources,activeSourceId),label=id=>id==='manual'?'手动成绩':sources.find(s=>s.id===id)?.providerLabel;
 if(now.mode!=='single')return '已切换到'+name+'：'+now.sourceIds.map(label).join(' + ')+'（'+(now.mode==='primary_fill'?'主源补全':'取最优')+'）。';
 return '已切换到'+name+'：'+label(now.sourceId)+' · '+sources.find(s=>s.id===now.sourceId).playerName+'。'+(channels.length>1?'\n现在只看这一个数据源，再发一次「切源 '+name+'」可以合并这个服务器的全部数据源。':'');
}
function qq157MatchSource(sources,rawToken){
 const tok=String(rawToken||'').normalize('NFKC').trim().replace(/^#|^第|号$/g,'');
 if(!tok)return null;
 if(/^\d{1,2}$/.test(tok)){
  const idx=Number(tok)-1;
  return idx>=0&&idx<sources.length?sources[idx]:null;
 }
 const lo=tok.toLowerCase();
 const provAlias={lxns:'lxns',落雪:'lxns',落雪咖啡屋:'lxns',fish:'fish',水鱼:'fish',divingfish:'fish',df:'fish',direct:'direct',直连:'direct',rinnet:'rinnet',shironet:'shironet',munet:'munet',json:'json',导入:'json',csv:'csv'};
 if(Object.hasOwn(provAlias,lo)){
  const hit=sources.find(s=>s.provider===provAlias[lo]);
  if(hit)return hit;
 }
 const tagAlias={手台:'hand',hand:'hand',国服街机:'cn_arcade',街机:'cn_arcade',cn_arcade:'cn_arcade',其他:'other',other:'other'};
 if(Object.hasOwn(tagAlias,lo)){
  const hit=sources.find(s=>s.sourceTag===tagAlias[lo]);
  if(hit)return hit;
 }
 return sources.find(s=>String(s.id)===tok||String(s.friend_code||'')===tok)
  ||sources.find(s=>s.playerName.toLowerCase().includes(lo)||s.providerLabel.toLowerCase().includes(lo))
  ||null;
}
function qq157ParseSourceSpec(sources,rawSpec,fallbackPrimaryId,defaultMerge=false){
 const text=String(rawSpec||'').normalize('NFKC').trim();
 const fallbackId=sources.some(s=>s.id===fallbackPrimaryId)?fallbackPrimaryId:(sources[0]?.id||'');
 if(!text){
  return defaultMerge
   ?{mode:sources.length>=2?'best':'single',sourceId:fallbackId,sourceIds:[]}
   :{mode:'single',sourceId:fallbackId,sourceIds:[]};
 }
 const lo=text.toLowerCase();
 if(/^(?:关闭|取消|单源|恢复单源|取消合并|关闭合并|off|single|none|default|默认)$/.test(lo)){
  return {mode:'single',sourceId:fallbackId,sourceIds:[]};
 }
 // Detect merge strategy keywords & optional selector list (e.g. "1+2", "落雪+水鱼", "补全 1+2", "最优")
 const tokens=text.split(/[\s+＋,，、/&|和与]+/).map(t=>t.trim()).filter(Boolean);
 let strategy=defaultMerge?'best':null;
 let explicitAll=false;
 const picked=[];
 const seen=new Set();
 const unknown=[];
 for(const tok of tokens){
  const tlo=tok.toLowerCase();
  if(/^(?:补全|主源补全|主源优先|fill|primary_fill)$/.test(tlo)){strategy='primary_fill';continue;}
  if(/^(?:最优|最高|最高分|合并|全合并|合并全部|全部|all|best|merge)$/.test(tlo)){
   if(!strategy)strategy='best';
   if(/^(?:全合并|合并全部|全部|all|合并|merge)$/.test(tlo))explicitAll=true;
   continue;
  }
  const hit=qq157MatchSource(sources,tok);
  if(hit){
   if(!seen.has(hit.id)){seen.add(hit.id);picked.push(hit);}
  }else{
   unknown.push(tok);
  }
 }
 if(unknown.length)return {error:'未找到数据源「'+unknown.join('、')+'」。请先发送「数据源」查看序号与名称。'};
 if(picked.length>=2){
  return {mode:strategy||'best',sourceId:picked[0].id,sourceIds:picked.map(s=>s.id)};
 }
 if(picked.length===1){
  if(strategy&&(explicitAll||defaultMerge)){
   return {mode:sources.length>=2?strategy:'single',sourceId:picked[0].id,sourceIds:[]};
  }
  return {mode:'single',sourceId:picked[0].id,sourceIds:[]};
 }
 if(strategy){
  return {mode:sources.length>=2?strategy:'single',sourceId:fallbackId,sourceIds:[]};
 }
 return {error:'未能识别数据源参数。请发送「数据源」查看可用编号与写法。'};
}
async function qq157HandleSourceCommand(env,event,{name,input}){
 const ids=await qq132Identities(event);
 const linked=await qq154LookupLink(env.DB,ids);
 if(!linked?.user_id)throw new AppError('尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。');
 const {activeSourceId,prefs}=await qq157ReadUserMeta(env.DB,linked.user_id);
 const sources=await qq157ListUserSources(env.DB,linked.user_id,activeSourceId,false);
 if(!sources.length)throw new AppError('已绑定账号，但尚未导入或同步任何成绩源。请先在 DeepChuni 绑定数据源。');
 const raw=String(input||'').trim(),view=name==='source'?qqServerWord(raw):'';
 if(view)return qqSwitchServer(env,linked.user_id,{prefs,sources,activeSourceId,view});
 const saved=await qqSourceChoice(env,linked.user_id,prefs,sources,activeSourceId);
 const curPrimaryId=sources.some(s=>s.id===saved.sourceId)?saved.sourceId:sources[0].id;
 const curMode=['best','primary_fill'].includes(saved.mode)?saved.mode:'single';
 const curMergeIds=Array.isArray(saved.sourceIds)?saved.sourceIds.filter(id=>id==='manual'||sources.some(s=>s.id===id)):[];
 const idxLabel=s=>'#'+(sources.findIndex(x=>x.id===s.id)+1)+' '+s.providerLabel+' · '+s.playerName;

 if(name==='unmerge_source'){
  await qq157SaveBotSourcePref(env.DB,linked.user_id,{mode:'single',sourceId:curPrimaryId,sourceIds:[]});
  const pri=sources.find(s=>s.id===curPrimaryId)||sources[0];
  return '已关闭多源合并，当前 QQ 查分使用单源：'+idxLabel(pri)+'。';
 }
 if(name==='source'&&!raw){
  const mergedActiveSet=curMode==='single'?new Set():new Set(curMergeIds.length?curMergeIds:sources.map(s=>s.id));
  const modeDesc=curMode==='single'
   ?('单源 · '+idxLabel(sources.find(s=>s.id===curPrimaryId)||sources[0]))
   :('多源合并（'+(curMode==='primary_fill'?'主源补全':'取最优')+' · '+(curMergeIds.length?curMergeIds.length+' 源':'全部 '+sources.length+' 源')+'，主源 '+idxLabel(sources.find(s=>s.id===curPrimaryId)||sources[0])+'）');
  const lines=sources.map((s,i)=>{
   const marks=[];
   if(s.id===curPrimaryId)marks.push(curMode==='single'?'当前':'主源');
   if(mergedActiveSet.has(s.id)&&s.id!==curPrimaryId)marks.push('合并');
   const dt=s.synced_at?new Date(Number(s.synced_at)+8*3600000).toISOString().slice(0,10):'';
   return `${i+1}. ${s.providerLabel} · ${s.playerName}（${s.tagLabel}${s.scoreCount!=null?' · '+s.scoreCount+'条':''}${dt?' · '+dt:''}）${marks.length?' ['+marks.join('/')+']':''}`;
  });
  return [
   '我的数据源 · 共 '+sources.length+' 个',
   ...(saved.tabs.length>1?['当前服务器：'+qqServerName(saved.view,sources)]:[]),
   '当前模式：'+modeDesc,
   ...(curMode!=='single'&&saved.sourceIds?.length?['顺序：'+saved.sourceIds.map(id=>id==='manual'?'手动成绩':sources.find(s=>s.id===id)?.providerLabel).filter(Boolean).join(' → ')]:[]),
   ...lines,
   '',
   ...(saved.tabs.length>1?['换服务器：'+saved.tabs.filter(v=>v==='all'||SERVER_NAMES[v]).map(v=>'切源 '+qqServerName(v,sources)).join(' ｜ ')]:[]),
   '切源：切源 2 ｜ 切源 水鱼 ｜ 选择数据源 落雪',
   sources.length>=2?'合并：合并数据源 ｜ 合并数据源 1+2 ｜ 合并数据源 补全 ｜ 合并数据源 关闭':'提示：在 DeepChuni 绑定第 2 个数据源后即可开启多源合并。',
   '单次临时指定：b 源:水鱼 ｜ 混合b50 mate 源:合并'
  ].join('\n');
 }
 if(name==='merge_source'){
  if(sources.length<2&&!/^(?:关闭|取消|单源|off|single)$/i.test(raw)){
   return '当前账号仅绑定了 1 个数据源（'+idxLabel(sources[0])+'），暂无法合并。请先在 DeepChuni 添加第二个数据源。';
  }
  const parsed=qq157ParseSourceSpec(sources,raw,curPrimaryId,true);
  if(parsed.error)return parsed.error;
  if(parsed.mode!=='single'&&!parsed.sourceIds.length){
   parsed.sourceIds=[parsed.sourceId,...sources.map(s=>s.id).filter(id=>id!==parsed.sourceId)];
  }
  const savedPref=await qq157SaveBotSourcePref(env.DB,linked.user_id,parsed);
  const pri=sources.find(s=>s.id===savedPref.sourceId)||sources[0];
  if(savedPref.mode==='single'){
   return '已关闭多源合并，当前 QQ 查分使用单源：'+idxLabel(pri)+'。';
  }
  const joined=(savedPref.sourceIds.length>=2?savedPref.sourceIds.map(id=>sources.find(s=>s.id===id)).filter(Boolean):sources).map(idxLabel).join(' + ');
  const stratTxt=savedPref.mode==='primary_fill'?'主源补全':'取最优';
  return '已开启 QQ 查分多源合并（'+stratTxt+'）：\n'+joined+'\n主源：'+idxLabel(pri)+'\n发送「合并数据源 关闭」可切回单源。';
 }
 // name === 'source' with argument
 const parsed=qq157ParseSourceSpec(sources,raw,curPrimaryId,false);
 if(parsed.error)return parsed.error;
 if(parsed.mode!=='single'&&sources.length<2){
  return '当前账号仅绑定了 1 个数据源（'+idxLabel(sources[0])+'），暂无法合并。';
 }
 if(parsed.mode!=='single'&&!parsed.sourceIds.length)parsed.sourceIds=[parsed.sourceId,...sources.map(s=>s.id).filter(id=>id!==parsed.sourceId)];
 const savedPref=await qq157SaveBotSourcePref(env.DB,linked.user_id,parsed);
 const pri=sources.find(s=>s.id===savedPref.sourceId)||sources[0];
 if(savedPref.mode==='single'){
  return '已切换 QQ 查分数据源为：'+idxLabel(pri)+(pri.scoreCount!=null?'（'+pri.scoreCount+' 条成绩）':'')+'。';
 }
 const joined=(savedPref.sourceIds.length>=2?savedPref.sourceIds.map(id=>sources.find(s=>s.id===id)).filter(Boolean):sources).map(idxLabel).join(' + ');
 return '已开启 QQ 查分多源合并（'+(savedPref.mode==='primary_fill'?'主源补全':'取最优')+'）：\n'+joined+'\n主源：'+idxLabel(pri)+'。';
}
async function qq154LookupLinkMemo(db,event){
 if(event&&Object.hasOwn(event,'_linkMemo'))return event._linkMemo;
 const ids=await qq132Identities(event);
 const linked=await qq154LookupLink(db,ids);
 if(event)event._linkMemo=linked||null;
 return linked;
}
async function qq132Player(env,event,sourceOverride='',opts={}){
 const metaOnly=Boolean(opts?.metaOnly);
 const linked=await qq154LookupLinkMemo(env.DB,event);
 if(!linked?.user_id)throw new AppError('尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。');
 const {activeSourceId,prefs}=await qq157ReadUserMeta(env.DB,linked.user_id);
 const sources=await qq157ListUserSources(env.DB,linked.user_id,activeSourceId,!metaOnly);
 if(!sources.length)throw new AppError('已绑定账号，但尚未导入或同步成绩。请先在 DeepChuni 绑定数据源并同步成绩。');
 const saved=await qqSourceChoice(env,linked.user_id,prefs,sources,activeSourceId);
 const defaultPrimaryId=sources.some(s=>s.id===saved.sourceId)?saved.sourceId:sources[0].id;
 let eff;
 let isExplicitOverride=false;
 if(sourceOverride){
  const view=qqServerWord(sourceOverride);
  if(view&&!saved.tabs.includes(view)&&view!=='all')throw new AppError('还没有绑定'+qqServerName(view,sources)+'的数据源。发送「数据源」查看已绑定的。');
  const parsed=view?await qqSourceChoice(env,linked.user_id,prefs,sources,activeSourceId,view):qq157ParseSourceSpec(sources,sourceOverride,defaultPrimaryId,false);
  if(parsed.error)throw new AppError(parsed.error);
  eff=parsed;
  isExplicitOverride=true;
 }else{
  eff=saved;
 }
 const primary=sources.find(s=>s.id===eff.sourceId)||sources[0];
 const otherSources=sources.filter(s=>s.id!==primary.id);
 const otherMaxSync=otherSources.reduce((mx,s)=>Math.max(mx,Number(s.synced_at)||0),0);
 const mergeSig=`${otherMaxSync}:${otherSources.length}`;
 const reqMemo=new Map();
 reqMemo.set('playerMeta:'+primary.id,{
  row:{
   id:primary.id,
   user_id:linked.user_id,
   provider:primary.provider,
   source_tag:primary.source_tag,
   synced_at:primary.synced_at,
   preferences:primary.preferences,
   preferences_json:JSON.stringify(prefs||{}),
   ...(primary.payload?{payload:primary.payload}:{})
  },
  mergeSig
 });
 const metaCatalogOf=src=>{
  if(src.data?.jsonCatalog||src.data?.meta?.jsonCatalog)return src.data.jsonCatalog||src.data.meta?.jsonCatalog;
  if(src.summary_meta){
   try{
    const sm=typeof src.summary_meta==='string'?JSON.parse(src.summary_meta):src.summary_meta;
    return sm?.jsonCatalog||sm?.meta?.jsonCatalog||null;
   }catch{}
  }
  return null;
 };
 const isCnArcadeSrc=src=>{
  if(!['lxns','fish','direct'].includes(src?.provider))return false;
  if((src.sourceTag||src.source_tag||'cn_arcade')!=='cn_arcade')return false;
  const cat=metaCatalogOf(src);
  return !['jp','jp_all','intl','intl_all'].includes(cat);
 };
 const sourceDetectPart=src=>`${src.id}:${src.synced_at||0}:${src.pref?._scoreRevision||0}`+(src.provider==='manual'?':'+src.data.scores.map(r=>r.id).join('.'):'');
 // The same ordered IDs drive text, image payloads and their cache keys.
 const orderedIds=eff.mode==='single'?[primary.id]:
  eff.sourceIds.length?eff.sourceIds:[primary.id,...otherSources.map(s=>s.id)];
 const manual=orderedIds.includes('manual')?eff.manualScores||[]:[];
 const manualStamp=manual.reduce((t,r)=>Math.max(t,r.updated_at||r.updatedAt||0),0);
 const participants=orderedIds.map(id=>id==='manual'?{id,provider:'manual',synced_at:manualStamp,data:{scores:manual}}:sources.find(s=>s.id===id)).filter(Boolean);
 if(!participants.length)participants.push(primary);
 const strategy=eff.mode==='single'?'':eff.mode;
 const serverNote=eff.view&&saved.tabs.length>1?qqServerName(eff.view,sources)+' · ':'';
 const entries=participants.map(s=>({sourceId:s.id,scores:s.data?.scores||[]}));
 const scores=metaOnly?undefined:qq157MergeScores(entries[0],entries.slice(1),strategy==='primary_fill'?'ordered_fill':strategy);
 const cats=participants.map(metaCatalogOf);
 const cat=eff.view==='all'?metaCatalogOf(primary):['jp_all','jp','intl_all','intl'].find(c=>cats.includes(c))||metaCatalogOf(primary);
 const showSingleTag=isExplicitOverride||(saved.sourceId===primary.id&&sources.length>=2&&primary.id!==sources[0].id);
 return {
  ...primary,...(eff.view==='all'&&primary.site?{site:{...primary.site,fixed:true}}:{}),
  data:{...(primary.data||{}),...(cat?{jsonCatalog:cat}:{}),...(scores?{scores}:{})},
  userPrefs:prefs||{},overridesApplied:true,
  mergeStrategy:strategy,mergeSourceIds:strategy?participants.map(s=>s.id):null,
  // Which entered scores the picture counts.
  manualOf:manual.length?{view:eff.view,manual:eff.manual,tabs:eff.tabs}:null,
  sourceNote:strategy?serverNote+'合并'+participants.length+'源('+(strategy==='primary_fill'?'补全':'最优')+')':showSingleTag?primary.providerLabel:'',
  _allCnArcade:participants.every(isCnArcadeSrc),
  _mergeSig:mergeSig,
  _detectSourcesSig:participants.map(sourceDetectPart).join(','),
  _reqMemo:reqMemo
 };
}
function qq132PlayerRows(charts,player,version=24500){
 const records=new Map();
 const scoreList=player.overridesApplied?(player.data.scores||[]):applyScoreOverrides(player.data.scores||[],player.pref._scoreOverrides);
 for(const record of scoreList){
  const key=chartKey(record);
  if(!records.has(key)||record.score>=records.get(key).score)records.set(key,record);
 }
 const playedCtx=typeof buildPlayedOPContext180==='function'?buildPlayedOPContext180([...records.values()]):null;
 return charts.map(chart=>{
  const record=records.get(chartKey(chart)),score=record?.score??null;
  const lamp=score===1010000?'alljusticecritical':record?.full_combo;
  return {...chart,score,lamp,played:Boolean(record),opLocked:chartOPLocked(chart,record,player.pref,playedCtx),
   rating:record&&Number.isInteger(score)?rating(chart.constant,score,version):null,
   op:record?power(chart.constant,score,lamp):0,maxOp:chartMaxOp(chart.constant)};
 });
}
function qq199OpFmt(n,p=2){
 if(!Number.isFinite(n))return '—';
 const scale=10**p;
 return (Math.trunc(n*scale+Math.sign(n)*1e-7)/scale).toFixed(p);
}
function qq199ComputePlayerMetrics(pRows,scope){
 const pr=profileRating(pRows,scope.version,scope.newVersions);
 const selected=selectPlayerOPCharts(pRows);
 const op=sumOP([...selected.earned.values()].map(r=>r.op||0));
 const maxOp=sumOP([...selected.maximum.values()].map(r=>r.maxOp||0));
 const opPct=maxOp>0?(op/maxOp)*100:0;
 const {bests,new_bests}=bestSelection(pRows,null,scope.version,scope.newVersions);
 return {rating:pr?.value??0,op,maxOp,opPct,bests,new_bests,playedCount:pRows.filter(r=>r.played).length};
}
const QQ153_CONST_SINGLE=/^(?:[1-9]|1[0-6])\.\d$/;
const QQ153_CONST_RANGE=/^((?:[1-9]|1[0-6])(?:\.\d)?)\s*[-~～]\s*((?:[1-9]|1[0-6])(?:\.\d)?)$/;
function qq183ParseConstRange(positional,allowSingleDecimal=true){
 const list=Array.isArray(positional)?positional.map(x=>String(x||'').trim()).filter(Boolean):[];
 if(!list.length)return null;
 const joined=list.join(' ');
 const rangeRe=/^((?:[1-9]|1[0-6])(?:\.\d)?)\s*(?:[-~～到至])\s*((?:[1-9]|1[0-6])(?:\.\d)?)$/;
 const mRange=joined.match(rangeRe);
 let a=null,b=null;
 if(mRange){
  a=Number(mRange[1]);b=Number(mRange[2]);
 }else if(allowSingleDecimal&&list.length===1&&/^(?:[1-9]|1[0-6])\.\d$/.test(list[0])){
  a=b=Number(list[0]);
 }else{
  return null;
 }
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<1||b<1||a>17||b>17)return null;
 const min=Math.round(Math.min(a,b)*10)/10,max=Math.round(Math.max(a,b)*10)/10;
 if(max-min>3.01)return {error:'自定义定数范围跨度最大支持 3.0（例如 15.0-15.2），请缩小范围后重试。'};
 const tag=min===max?min.toFixed(1):(min.toFixed(1)+'–'+max.toFixed(1));
 const fileTag=min===max?min.toFixed(1):(min.toFixed(1)+'-'+max.toFixed(1));
 return {min,max,tag,fileTag};
}
function qq153RateScopeMatch(chart,arg){
 if(!arg)return true;
 if(QQ153_CONST_SINGLE.test(arg)){
  const val=Number(arg);
  return Number.isFinite(chart.constant)&&Math.abs(chart.constant-val)<1e-6;
 }
 const rng=arg.match(QQ153_CONST_RANGE);
 if(rng){
  const a=Number(rng[1]),b=Number(rng[2]),lo=Math.min(a,b),hi=Math.max(a,b);
  return Number.isFinite(chart.constant)&&chart.constant>=lo-1e-6&&chart.constant<=hi+1e-6;
 }
 return chart.level===arg;
}
async function qq182LocalRateMap(env,ratingBand=null){
 const out=new Map();
 out.sampleCount=0;
 out.effectiveBandLabel=ratingBand?ratingBand.label:'';
 if(!env?.DB||typeof communityStats109!=='function')return out;
 try{
  const rMin=ratingBand?ratingBand.min:null,rMax=ratingBand?ratingBand.max:null;
  let data=await communityStats109(env,versionOf(env),rMin,rMax,null,true);
  // Mirror website loadGapRadarLocal106(): strict ±0.05 first; only auto-widen to ±0.15 / ±0.50 if cohort sampleCount < 3.
  if(ratingBand?.isCenter&&Number(data?.sampleCount||0)<3&&Number.isFinite(ratingBand.center)){
   for(const radiusUnits of [15,50]){
    const wider=qq185BuildRatingBand(ratingBand.center,ratingBand.center,{isCenter:true,playerRating:ratingBand.playerRating,csBaseRating:ratingBand.csBaseRating,radiusUnits});
    if(!wider)continue;
    const wideData=await communityStats109(env,versionOf(env),wider.min,wider.max,null,true).catch(()=>null);
    if(wideData&&Number(wideData.sampleCount||0)>=3){
     data=wideData;
     out.effectiveBandLabel=wider.label;
     break;
    }
   }
  }
  out.sampleCount=Number(data?.sampleCount||0);
  const adoptionIndex=data?.columns?.indexOf('b30_count')??-1;
  for(const row of (data?.charts||[])){
   if(!Array.isArray(row)||row.length<17)continue;
   const id=Number(row[0]),diff=Number(row[1]),players=Number(row[2])||0;
   if(!Number.isInteger(id)||!Number.isInteger(diff)||players<=0)continue;
   const maxScore=Number(row[7])||0;
   const sssp=Number(row[8])||0;
   const sss=sssp+(Number(row[9])||0);
   const ssp=sss+(Number(row[10])||0);
   const ss=ssp+(Number(row[11])||0);
   const sp=ss+(Number(row[12])||0);
   const s=sp+(Number(row[13])||0);
   const ajc=Math.max(Number(row[16])||0,maxScore);
   const aj=ajc+(Number(row[15])||0);
   const fc=aj+(Number(row[14])||0);
   const adoption30=row[adoptionIndex];
   out.set(id+':'+diff,{players,ajc,aj,fc,sssp,sss,ssp,ss,sp,s,adoption30});
  }
 }catch{}
 return out;
}
async function qq185CsBandMap(env,csBands){
 const bands=Array.isArray(csBands)&&csBands.length?csBands:['all'];
 const snaps=await Promise.all(bands.map(b=>chunisupportBand107(b,env).catch(()=>null)));
 const map=new Map();
 for(const snap of snaps){
  for(const row of (snap?.charts||[])){
   const k=row.id+':'+row.difficulty;
   const ajc=Number.isFinite(row.ajc)?row.ajc:(Number(row.max)||0);
   const aj=ajc+(Number(row.aj)||0);
   const fc=aj+(Number(row.fc)||0);
   const sssp=(Number(row.max)||0)+(Number(row.sssp)||0);
   const sss=sssp+(Number(row.sss)||0);
   const ssp=sss+(Number(row.ssp)||0);
   const ss=ssp+(Number(row.ss)||0);
   const sp=ss+(Number(row.sp)||0);
   const s=sp+(Number(row.s)||0);
   const prev=map.get(k);
   if(!prev){
    map.set(k,{players:row.players||0,ajc,aj,fc,sssp,sss,ssp,ss,sp,s});
   }else{
    prev.players+=row.players||0;prev.ajc+=ajc;prev.aj+=aj;prev.fc+=fc;
    prev.sssp+=sssp;prev.sss+=sss;prev.ssp+=ssp;prev.ss+=ss;prev.sp+=sp;prev.s+=s;
   }
  }
 }
 return map;
}
async function qq185ResolvePlayerBand(env,event,options){
 if(options.ratingBandSpec)return {band:options.ratingBandSpec};
 let player=null;
 try{player=await qq132Player(env,event,options.sourceSpec);}catch{player=null;}
 if(!player){
  return {error:'查询个人「同分段」需先绑定账号（也可直接指定国服混合B30分段，如「sssp 14.9 分段17.20」或「sssp 14.9 r17.15-17.25」）。'};
 }
 // Strictly compute live unified CN XVX Mixed B30 (identical to website 本站同分段) for local ±0.05 banding,
 // while keeping Mixed B50 (fittedRating) for Plan-A external ChuniSupport +0.10 alignment!
 let ratingVal=null,csBaseVal=null;
 if(Array.isArray(player.data?.scores)&&player.data.scores.length&&typeof computeMixedB50Sample==='function'){
  try{
   const fitted=await computeMixedB50Sample(player.data,player.provider||'lxns',env);
   if(Number.isFinite(fitted?.fittedRatingB30))ratingVal=fitted.fittedRatingB30;
   if(Number.isFinite(fitted?.fittedRating))csBaseVal=fitted.fittedRating;
  }catch{}
 }
 if((!Number.isFinite(ratingVal)||!Number.isFinite(csBaseVal))&&env?.DB&&player.id){
  try{
   if(typeof ensureSamplesRatingB30Column==='function')await ensureSamplesRatingB30Column(env.DB);
   const sRow=await env.DB.prepare('SELECT rating_b30,rating FROM samples WHERE source_id=? LIMIT 1').bind(player.id).first();
   if(!Number.isFinite(ratingVal)&&sRow?.rating_b30!=null&&Number.isFinite(Number(sRow.rating_b30)))ratingVal=Number(sRow.rating_b30);
   if(!Number.isFinite(csBaseVal)&&sRow?.rating!=null&&Number.isFinite(Number(sRow.rating)))csBaseVal=Number(sRow.rating);
   if(!Number.isFinite(ratingVal)&&sRow?.rating!=null&&Number.isFinite(Number(sRow.rating)))ratingVal=Number(sRow.rating);
  }catch{}
 }
 if(!Number.isFinite(ratingVal)&&Number.isFinite(csBaseVal))ratingVal=csBaseVal;
 if(!Number.isFinite(ratingVal)&&Number.isFinite(Number(player.data?.player?.rating))){
  ratingVal=Number(player.data.player.rating);
 }
 if(!Number.isFinite(csBaseVal))csBaseVal=ratingVal;
 if(!Number.isFinite(ratingVal)||ratingVal<=0){
  return {error:'暂未能计算你的国服混合 B30 分段，请先同步成绩或直接指定分段（如「sssp 14.9 分段17.20」）。'};
 }
 return {band:qq185BuildRatingBand(ratingVal,ratingVal,{isCenter:true,playerRating:ratingVal,csBaseRating:csBaseVal})};
}
async function qq132Rates(env,charts,metric,options,ratingBand=null,effectiveRateScope=null){
 const hasExplicitDiffs=Array.isArray(options.difficulties)&&options.difficulties.length>0;
 const diffs=options.full||!hasExplicitDiffs?[0,1,2,3,4]:options.difficulties;
 const diffSet=new Set(diffs);
 const scopeArg=options.positional[0]||'';
 const filtered=charts.filter(chart=>diffSet.has(chart.level_index)&&qq153RateScopeMatch(chart,scopeArg));
 const minimum=3;
 const rateScope=effectiveRateScope||options.rateScope||'merged';
 const needExt=rateScope!=='local'&&(!ratingBand||ratingBand.csBands.length>0);
 const csOnly=Boolean(ratingBand)||metric==='sp'||(options.sourceExplicit&&options.source==='chunisupport');
 const recOnly=!csOnly&&options.sourceExplicit&&options.source==='chunirec';
 const needCs=needExt&&!recOnly;
 const needRec=needExt&&!csOnly;
 const [localMap,csMap,recIndex]=await Promise.all([
  rateScope==='external'?Promise.resolve(null):qq182LocalRateMap(env,ratingBand),
  needCs?qq185CsBandMap(env,ratingBand?ratingBand.csBands:['all']):Promise.resolve(null),
  needRec?(async()=>{
   if(!qq132ChuniIndex){
    const snapshot=await publicChunirec();
    qq132ChuniIndex=new Map(snapshot.charts.map(row=>[row.title.normalize('NFKC')+':'+row.difficulty,row]));
   }
   return qq132ChuniIndex;
  })():Promise.resolve(null)
 ]);
 const rows=filtered.flatMap(chart=>{
  const loc=localMap?localMap.get(chartKey(chart)):null;
  const locP=metric==='adoption30'?localMap?.sampleCount||0:loc?.players||0,locC=loc?.[metric];
  const validLoc=locP>0&&Number.isFinite(locC)&&locC>=0&&locC<=locP;
  const cs=csMap?csMap.get(chartKey(chart)):null;
  const csP=cs?.players||0,csC=cs?.[metric];
  const validCs=csP>0&&Number.isFinite(csC)&&csC>=0&&csC<=csP;
  const rec=recIndex?recIndex.get(chart.title.normalize('NFKC')+':'+chart.level_index):null;
  const recP=rec?.players||0;
  const recC=metric==='ajc'?(rec?.counts?.ajc??rec?.counts?.max):rec?.counts?.[metric];
  const validRec=recP>0&&Number.isFinite(recC)&&recC>=0&&recC<=recP;
  const localPlayers=rateScope==='external'?0:(validLoc?locP:0);
  const csPlayers=rateScope==='local'?0:(validCs?csP:0);
  const recPlayers=rateScope==='local'?0:(validRec?recP:0);
  const extPlayers=csPlayers+recPlayers;
  const players=localPlayers+extPlayers;
  const count=(localPlayers?locC:0)+(csPlayers?csC:0)+(recPlayers?recC:0);
  return players>=minimum&&Number.isFinite(count)&&count>=0&&count<=players?[{...chart,count,players,localPlayers,extPlayers,csPlayers,recPlayers,rate:count/players*100}]:[];
 }).sort((a,b)=>(options.ascending?a.rate-b.rate:b.rate-a.rate)||b.players-a.players);
 rows.hasLocalData=Boolean(localMap&&localMap.size>0);
 rows.effectiveBandLabel=localMap?.effectiveBandLabel||ratingBand?.label||'';
 return rows;
}
let qq169CropsCache=null;
async function qq169ChartleCrops(env){
 if(qq169CropsCache)return qq169CropsCache;
 try{
  const asset=typeof ASSETS==='object'&&ASSETS?ASSETS['chartle-crops151']:null;
  if(!asset)return null;
  if(asset.assetKey&&env?.ASSETS){
   const res=await env.ASSETS.fetch(new Request(qq132Origin(env)+'/_bundled/'+asset.assetKey));
   if(res.ok){qq169CropsCache=await res.json();return qq169CropsCache;}
  }
  if(asset.b64){
   const bin=atob(asset.b64);
   const bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   qq169CropsCache=JSON.parse(new TextDecoder().decode(bytes));
   return qq169CropsCache;
  }
 }catch{}
 return null;
}
function qq169EncodeChartleToken(folder,sid,diff='mst'){
 const raw=JSON.stringify({f:String(folder),i:String(sid),d:String(diff)});
 const mask='DC151CHARTLE';
 let xored='';
 for(let i=0;i<raw.length;i++)xored+=String.fromCharCode(raw.charCodeAt(i)^mask.charCodeAt(i%mask.length));
 return btoa(xored).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const QQ180_GAME_TTL_MS=7200000;
const QQ180_GAME_EXPIRED_REVEAL_MS=86400000;
function qq169GameRoomKey(event){
 return 'game:'+qq217BotScopePrefix(event)+(event.group?('g:'+String(event.recipient||'')):('d:'+String(event.sender||'')));
}
function qq180FormatPrevGameAnswer(state){
 if(!state||typeof state!=='object')return '';
 if(state.mode==='hl'){
  const l=state.left?.title,r=state.right?.title;
  return l&&r?`上一局高低擂台（连胜 ${state.streak||0}）：《${l}》vs《${r}》`:'';
 }
 if(state.mode==='letters'&&Array.isArray(state.songs)){
  const unsolved=state.songs.filter(s=>!s.solved).map(s=>`《${s.title}》`);
  return unsolved.length?`上一局开字母未猜出：${unsolved.join('、')}`:'';
 }
 if(state.target?.title){
  const isUlt=state.chartDiff==='ult'&&state.target.ultConst!=null;
  const c=isUlt?` (ULT ${state.target.ultConst.toFixed(1)})`:(state.target.masConst!=null?` (MAS ${state.target.masConst.toFixed(1)})`:'');
  return `上一局答案：《${state.target.title}》${c}`;
 }
 return '';
}
async function qq169LoadGameRow180(env,event){
 if(!env?.DB)return null;
 try{
  const row=await env.DB.prepare('SELECT spec,page,total_pages,expires_at FROM qq_bot_contexts149 WHERE qq_id=?').bind(qq169GameRoomKey(event)).first();
  if(!row)return null;
  const exp=Number(row.expires_at)||0,now=Date.now();
  if(exp>now)return {state:JSON.parse(row.spec),expired:false};
  if(exp+QQ180_GAME_EXPIRED_REVEAL_MS>now)return {state:JSON.parse(row.spec),expired:true};
  return null;
 }catch{return null;}
}
async function qq169LoadGame(env,event){
 const hit=await qq169LoadGameRow180(env,event);
 return hit&&!hit.expired?hit.state:null;
}
async function qq169SaveGame(env,event,state){
 if(!env?.DB)return;
 const now=Date.now();
 try{
  await env.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,?,?,?)')
   .bind(qq169GameRoomKey(event),JSON.stringify(state),Number(state.stage||1),Number(state.maxStage||6),now+QQ180_GAME_TTL_MS).run();
 }catch(err){console.warn('qq169SaveGame failed',err?.message||err);}
}
async function qq169ClearGame(env,event){
 if(!env?.DB)return;
 try{await env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(qq169GameRoomKey(event)).run();}catch{}
}
function qq169SongMeta(song,catalog){
 const mas=(song.difficulties||[]).find(d=>Number(d.difficulty)===3)||(song.difficulties||[]).find(d=>Number(d.difficulty)===4)||song.difficulties?.[0]||{};
 const ult=(song.difficulties||[]).find(d=>Number(d.difficulty)===4)||null;
 const notesTotal=typeof mas.notes==='number'?mas.notes:(mas.notes?.total??null);
 const ultNotesTotal=ult?(typeof ult.notes==='number'?ult.notes:(ult.notes?.total??null)):null;
 const verObj=(catalog?.versions||[]).find(v=>Number(v.version)===Number(song.version));
 const verName=verObj?.title||QQ153_SONG_VERSIONS.find(v=>v.version===Number(song.version))?.label||String(song.version||'');
 return {
  id:Number(song.id),
  title:String(song.title||''),
  artist:String(song.artist||''),
  genre:String(song.genre||''),
  bpm:Number(song.bpm)||0,
  version:Number(song.version)||0,
  versionName:verName,
  masLevel:String(mas.level||''),
  masConst:Number.isFinite(mas.level_value)?Number(mas.level_value):null,
  masNotes:Number.isFinite(Number(notesTotal))?Number(notesTotal):null,
  hasUlt:Boolean(ult),
  ultLevel:ult?String(ult.level||''):'',
  ultConst:ult&&Number.isFinite(ult.level_value)?Number(ult.level_value):null,
  ultNotes:Number.isFinite(Number(ultNotesTotal))?Number(ultNotesTotal):null,
  ultDesigner:ult?String(ult.note_designer||'').trim():'',
  designer:String(mas.note_designer||'').trim(),
  jacket:Number(mas.origin_id||song.id)
 };
}
function qq169BuildClues(meta,stage,mode,chartDiff='mst'){
 const out=[];
 if(mode==='chartle'){
  const isUlt=chartDiff==='ult'&&meta.hasUlt;
  const lv=isUlt?(meta.ultLevel||meta.masLevel):(meta.masLevel||'—');
  const cv=isUlt?(meta.ultConst??meta.masConst):meta.masConst;
  const nd=isUlt?(meta.ultDesigner||meta.designer):meta.designer;
  if(stage>=2)out.push('BPM '+(meta.bpm||'—'));
  if(stage>=3)out.push((isUlt?'ULT LV ':'MAS LV ')+(lv||'—')+(cv!=null?' ('+cv.toFixed(1)+')':''));
  if(stage>=4)out.push('乐曲种类 '+(meta.genre||'未知')+' · '+(meta.versionName||''));
  if(stage>=5)out.push('曲师 '+meta.artist+(nd?' / 谱师 '+nd:''));
 }else{
  if(stage>=2)out.push('乐曲种类 '+(meta.genre||'未知'));
  if(stage>=3)out.push((meta.versionName||'')+' · BPM '+(meta.bpm||'—'));
  if(stage>=4)out.push('MAS '+(meta.masLevel||'—')+(meta.masConst!=null?' ('+meta.masConst.toFixed(1)+')':'')+(meta.masNotes?' · '+meta.masNotes+' notes':''));
  if(stage>=5)out.push('曲师 '+meta.artist+(meta.designer?' / 谱师 '+meta.designer:''));
 }
 return out;
}
function qq169MaskLettersTitle(title,openedSet){
 let out='',hidden=0;
 for(const ch of String(title||'')){
  const isRevealable=/[\p{L}\p{N}]/u.test(ch);
  if(!isRevealable){out+=ch;continue;}
  const norm=ch.normalize('NFKC').toLowerCase();
  if(openedSet.has(norm)){out+=ch;}
  else{out+='■';hidden++;}
 }
 return {text:out,hidden};
}
function qq169FormatLettersBoard(state){
 const openedSet=new Set(state.opened||[]);
 const lines=state.songs.map((s,i)=>{
  if(s.solved)return `${i+1}. ✅ ${s.title}（${s.masConst!=null?'MAS '+s.masConst.toFixed(1):s.genre}）`;
  const m=qq169MaskLettersTitle(s.title,openedSet);
  return `${i+1}. ${m.text}`;
 });
 const openedStr=(state.opened||[]).length?state.opened.join(' ').toUpperCase():'暂无';
 const solvedCnt=state.songs.filter(s=>s.solved).length;
 return [
  `🔤 CHUNITHM 开字母（${state.poolLabel} · 已猜出 ${solvedCnt}/${state.songs.length}）`,
  ...lines,
  `已开字符：${openedStr}`,
  '指令：发「开 a / 开 恋」开字母 ·「猜 1 曲名」或「猜 曲名」作答 ·「提示」随机开1字 ·「放弃」揭晓'
 ].join('\n');
}
const QQ172_GAME_GENRES=[
 {id:'original',label:'原创',match:['原创','original','オリジナル'],aliases:['原创','original','中二','中二原创']},
 {id:'touhou',label:'东方Project',match:['东方project','東方project'],aliases:['东方','東方','车万','touhou','东方project','東方project']},
 {id:'niconico',label:'niconico',match:['niconico'],aliases:['术力口','v家','vocaloid','nico','niconico','术']},
 {id:'pops_anime',label:'POPS & ANIME',match:['pops & anime','pops&anime','流行与动漫','流行'],aliases:['流行','动漫','动画','pops','anime','pops&anime','流行与动漫']},
 {id:'irodorimidori',label:'彩绿',match:['彩绿','イロドリミドリ'],aliases:['彩绿','言叶','irodori','irodorimidori','イロドリミドリ']},
 {id:'gekimai',label:'音击舞萌',match:['音击舞萌','ゲキマイ'],aliases:['音击','舞萌','音击舞萌','gekimai','ゲキマイ','音舞']},
 {id:'variety',label:'其他游戏',match:['其他游戏','variety'],aliases:['其他游戏','variety','杂项','游戏']}
];
function qq172MatchGenre(songGenre,genreId){
 const gDef=QQ172_GAME_GENRES.find(x=>x.id===genreId);
 if(!gDef)return true;
 const norm=String(songGenre||'').normalize('NFKC').trim().toLowerCase();
 return gDef.match.some(m=>norm===m.toLowerCase()||norm.includes(m.toLowerCase()));
}
function qq169ParseGamePool(input){
 const rawInput=String(input||'').normalize('NFKC').trim();
 let region='cn',regionExplicit=false,theme='',explicitAll=false;
 let minConst=null,maxConst=null,songVerDef=null,diffFilter=null;
 const exactLevels=[];
 const genreDefs=[];
 // Support glued CJK+number tokens like "原创14+" / "日服14.5-15.4" and "/" "," separators while preserving "sun+" / "x-verse-x"
 const expanded=rawInput
  .replace(/([/、,，])+/g,' ')
  .replace(/\b(ult|ultima|mas|master)(?=(?:lv\.?)?\d)/gi,'$1 ')
  .replace(/([\u4e00-\u9fff])(?=(?:>=|<=|≥|≤|lv\.?)?\d)/gi,'$1 ')
  .replace(/(\d(?:\.\d)?\+?)(?=[\u4e00-\u9fff](?!以上|以下|及以上|及以下))/gi,'$1 ');
 const tokens=expanded.split(/\s+/).filter(Boolean);
 const verKeyOf=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\-_]+/g,'');
 const hlReserved=new Set(['定数','物量','notes','bpm','年代','版本','ver','好猜','简单','easy','标准','normal','偏难','困难','难','hard','地狱','hell']);
 const lvBounds=s=>{
  const clean=String(s||'').toLowerCase().replace(/^lv\.?/i,'');
  if(/^\d{1,2}\.\d$/.test(clean)){const v=Number(clean);return [v,v];}
  const m=clean.match(/^([1-9]|1[0-6])(\+)?$/);
  if(!m)return null;
  const n=Number(m[1]);
  if(m[2])return [n+0.5,n+0.9];
  return n>=16?[16.0,16.9]:[n,n+0.4];
 };

 for(let i=0;i<tokens.length;i++){
  const tok=tokens[i],low=tok.toLowerCase();
  if(/^(?:主题|theme)[:：](.+)$/i.test(tok)){theme=tok.replace(/^(?:主题|theme)[:：]/i,'').trim().toLowerCase();continue;}
  if(hlReserved.has(low))continue;
  // Region & deleted
  if(['cn','国服'].includes(low)){region='cn';regionExplicit=true;continue;}
  if(['cn_all','国服删曲'].includes(low)){region='cn_all';regionExplicit=true;continue;}
  if(['jp','日服','日服曲库'].includes(low)){region='jp';regionExplicit=true;continue;}
  if(['jp_all','日服删曲','日服+删除曲'].includes(low)){region='jp_all';regionExplicit=true;continue;}
  if(['intl','国际服','海外服'].includes(low)){region='intl';regionExplicit=true;continue;}
  if(['intl_all','国际服删曲'].includes(low)){region='intl_all';regionExplicit=true;continue;}
  if(['含删除曲','含删曲','删除曲'].includes(low)){region=region.endsWith('_all')?region:(region+'_all');continue;}
  if(['全曲','全部','all','不限'].includes(low)){explicitAll=true;continue;}
  // Difficulty filter (ULT / MAS)
  if(['ult','ultima','黑谱','有黑谱','黑'].includes(low)){diffFilter='ult';continue;}
  if(['mas','master','紫谱','仅紫'].includes(low)){diffFilter='mas';continue;}
  // Constant or level range: 14.5-15.4, 13.0~13.9, 13+-14+, 14-14+, 14-15
  const rangeM=low.match(/^(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)\s*[-~～到至]\s*(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)$/);
  if(rangeM){
   const b1=lvBounds(rangeM[1]),b2=lvBounds(rangeM[2]);
   if(b1&&b2&&b1[0]>=1&&b2[1]<=17){
    minConst=Math.min(b1[0],b2[0]);
    maxConst=Math.max(b1[1],b2[1]);
    continue;
   }
  }
  // Minimum bound: 14.5+ / >=14.5 / >=14 / 14.5以上 / 14+以上 / 14以上
  const minM=low.match(/^(?:>=|≥)(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)$/)||low.match(/^(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)(?:及以上|以上)$/)||low.match(/^(\d{1,2}\.\d)\+$/);
  if(minM){
   const b=lvBounds(minM[1]);
   if(b&&b[0]>=1&&b[0]<=17){minConst=b[0];continue;}
  }
  // Maximum bound: <=13.5 / ≤13.5 / 13.5以下 / 14+以下 / 14以下
  const maxM=low.match(/^(?:<=|≤)(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)$/)||low.match(/^(?:lv\.?)?(\d{1,2}(?:\.\d|\+)?)(?:及以下|以下)$/);
  if(maxM){
   const b=lvBounds(maxM[1]);
   if(b&&b[1]>=1&&b[1]<=17){maxConst=b[1];continue;}
  }
  // Exact decimal constant: 14.9
  if(/^\d{1,2}\.\d$/.test(low)){
   const v=Number(low);
   if(v>=1&&v<=17){minConst=v-0.001;maxConst=v+0.001;continue;}
  }
  // Boss / Adv shortcuts
  if(['魔王','boss'].includes(low)){minConst=14.5;continue;}
  if(['进阶'].includes(low)){minConst=13.5;continue;}
  // Exact level: 11, 11+, 12, 12+, 13, 13+, 14, 14+, 15, 15+, 16 (supports stacking e.g. "14 14+")
  const lvClean=low.replace(/^lv\.?/i,'');
  if(/^(?:[1-9]|1[0-6])\+?$/.test(lvClean)){
   if(!exactLevels.includes(lvClean))exactLevels.push(lvClean);
   continue;
  }
  // Genre match (supports stacking e.g. "原创 音击")
  const gFound=QQ172_GAME_GENRES.find(g=>g.aliases.some(a=>a.toLowerCase()===low));
  if(gFound){
   if(!genreDefs.some(x=>x.id===gFound.id))genreDefs.push(gFound);
   continue;
  }
  // Two-word song version (e.g. "crystal plus", "paradise lost", "sun plus")
  if(i+1<tokens.length){
   const twoVer=QQ153_SONG_VER_MAP.get(verKeyOf(tok+' '+tokens[i+1]));
   if(twoVer){songVerDef=twoVer;i++;continue;}
  }
  // Single-word song version (e.g. "origin", "luminous", "sun+", "verse", "mate")
  const oneVer=QQ153_SONG_VER_MAP.get(verKeyOf(tok));
  if(oneVer){songVerDef=oneVer;continue;}
 }

 // Auto-switch to JP catalog when user picks a JP-only version (X-VERSE-X / MATE) without explicitly forcing CN!
 if(!regionExplicit&&songVerDef&&songVerDef.version>=24500){
  region=region.endsWith('_all')?'jp_all':'jp';
 }
 const regBase=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region).base:(region==='cn'?'cn':'jp');
 const version=defaultConstantVersion(regBase);
 const hasCustomFilter=Boolean(exactLevels.length||minConst!=null||maxConst!=null||genreDefs.length||songVerDef||diffFilter||explicitAll);
 const effMinConst=hasCustomFilter?minConst:13.0;
 const parts=[regBase==='cn'?'国服':regBase==='intl'?'国际服':'日服'];
 if(songVerDef)parts.push(songVerDef.label);
 if(genreDefs.length)parts.push(genreDefs.map(g=>g.label).join('/'));
 if(diffFilter==='ult')parts.push('ULT黑谱');
 else if(diffFilter==='mas')parts.push('仅MAS');
 if(exactLevels.length)parts.push('LV '+exactLevels.join('/'));
 if(minConst!=null&&maxConst!=null)parts.push(Math.abs(maxConst-minConst)<0.01?('定数 '+((minConst+maxConst)/2).toFixed(1)):(`${minConst.toFixed(1)}–${maxConst.toFixed(1)}`));
 else if(minConst!=null)parts.push(`≥${minConst.toFixed(1)}`);
 else if(maxConst!=null)parts.push(`≤${maxConst.toFixed(1)}`);
 else if(explicitAll&&!exactLevels.length&&!genreDefs.length&&!songVerDef&&!diffFilter)parts.push('全曲池');
 else if(!hasCustomFilter)parts.push('热门曲池 (≥13.0)');
 return {
  region,version,theme,hasCustomFilter,explicitAll,diffFilter,
  minConst:effMinConst,maxConst,
  exactLevel:exactLevels[0]||null,exactLevels,
  genreId:genreDefs[0]?.id||null,genreIds:genreDefs.map(g=>g.id),
  genreLabel:genreDefs.map(g=>g.label).join('/'),
  songVersion:songVerDef?.version||null,songVersionLabel:songVerDef?.label||'',
  poolLabel:parts.join(' · ')
 };
}
function qq180MatchChartLevelConst(lv,cv,cfg){
 const lvSet=Array.isArray(cfg.exactLevels)&&cfg.exactLevels.length?new Set(cfg.exactLevels.map(x=>String(x).toLowerCase())):(cfg.exactLevel?new Set([String(cfg.exactLevel).toLowerCase()]):null);
 if(lvSet&&!lvSet.has(String(lv||'').toLowerCase()))return false;
 if(cfg.minConst!=null&&!(Number.isFinite(cv)&&cv>=cfg.minConst-1e-6))return false;
 if(cfg.maxConst!=null&&!(Number.isFinite(cv)&&cv<=cfg.maxConst+1e-6))return false;
 return true;
}
function qq172FilterGameMeta(list,cfg){
 const gIds=Array.isArray(cfg.genreIds)&&cfg.genreIds.length?cfg.genreIds:(cfg.genreId?[cfg.genreId]:null);
 return list.filter(m=>{
  if(cfg.songVersion!=null&&Number(m.version)!==Number(cfg.songVersion))return false;
  if(gIds&&!gIds.some(gid=>qq172MatchGenre(m.genre,gid)))return false;
  if(cfg.diffFilter==='ult')return m.hasUlt&&qq180MatchChartLevelConst(m.ultLevel,m.ultConst,cfg);
  if(cfg.diffFilter==='mas')return qq180MatchChartLevelConst(m.masLevel,m.masConst,cfg);
  return qq180MatchChartLevelConst(m.masLevel,m.masConst,cfg)||(m.hasUlt&&qq180MatchChartLevelConst(m.ultLevel,m.ultConst,cfg));
 });
}
function qq172SongRevealImage(state,m,{won=false,modeLabel='猜歌',attempts=null,contentOverride=''}={}){
 const isUlt=state.chartDiff==='ult'&&m.hasUlt;
 const diffTxt=isUlt?`ULT ${m.ultLevel||'—'} (${m.ultConst?.toFixed(1)??'—'})`:`MAS ${m.masLevel||'—'} (${m.masConst?.toFixed(1)??'—'})`;
 const titleTxt=won?`🎉 ${modeLabel}猜中！《${m.title}》${isUlt?' [ULT]':''}`:`🏳️ ${modeLabel}答案揭晓 · 《${m.title}》${isUlt?' [ULT]':''}`;
 const noteTxt=won&&attempts!=null
  ?`第 ${attempts} 次猜中 · ${m.artist} · ${diffTxt}`
  :`${m.artist} · ${diffTxt} · ${m.versionName||''}`;
 return qq149ImageResult({
  kind:'song',songId:m.id,songTitle:m.title,
  region:state.region,version:state.version,sourceId:'',
  ...(state.theme?{theme:state.theme}:{}),
  gameTitle:titleTxt,note:noteTxt,
  ...(contentOverride?{contentOverride}:{})
 });
}
function qq169BuildHlEntries(catalog,allowDeleted,track,difficulty,cfg=null){
 const songLevel=track==='bpm'||track==='version';
 const lvSet=Array.isArray(cfg?.exactLevels)&&cfg.exactLevels.length?new Set(cfg.exactLevels.map(x=>String(x).toLowerCase())):(cfg?.exactLevel?new Set([String(cfg.exactLevel).toLowerCase()]):null);
 const gIds=Array.isArray(cfg?.genreIds)&&cfg.genreIds.length?cfg.genreIds:(cfg?.genreId?[cfg.genreId]:null);
 const out=[];
 for(const s of (catalog.songs||[])){
  if(s.disabled||(!allowDeleted&&s.deleted)||!releaseVisible(s.release_date,'cn'))continue;
  if(cfg?.songVersion!=null&&Number(s.version)!==Number(cfg.songVersion))continue;
  if(gIds&&!gIds.some(gid=>qq172MatchGenre(s.genre,gid)))continue;
  if(songLevel&&cfg?.diffFilter==='ult'&&!(s.difficulties||[]).some(x=>Number(x.difficulty)===4))continue;
  const verObj=(catalog?.versions||[]).find(v=>Number(v.version)===Number(s.version));
  const verName=verObj?.title||QQ153_SONG_VERSIONS.find(v=>v.version===Number(s.version))?.label||String(s.version||'');
  const diffsToScan=songLevel?[3]:(cfg?.diffFilter==='ult'?[4]:cfg?.diffFilter==='mas'?[3]:[3,4]);
  for(const di of diffsToScan){
   const d=(s.difficulties||[]).find(x=>Number(x.difficulty)===di);
   if(!d)continue;
   const cVal=Number.isFinite(d.level_value)?Number(d.level_value):null;
   const nRaw=typeof d.notes==='number'?d.notes:(d.notes?.total??null);
   const nVal=Number.isFinite(Number(nRaw))?Number(nRaw):null;
   if(lvSet&&!lvSet.has(String(d.level||'').toLowerCase()))continue;
   if(cfg?.hasCustomFilter&&cfg?.minConst!=null&&!(Number.isFinite(cVal)&&cVal>=cfg.minConst-1e-6))continue;
   if(cfg?.hasCustomFilter&&cfg?.maxConst!=null&&!(Number.isFinite(cVal)&&cVal<=cfg.maxConst+1e-6))continue;
   const entry={
    key:`${s.id}:${di}`,id:Number(s.id),diff:di,diffShort:di===4?'ULT':'MAS',
    title:String(s.title||''),artist:String(s.artist||''),
    constant:cVal,notes:nVal,bpm:Number(s.bpm)||0,version:Number(s.version)||0,versionName:verName
   };
   const v=track==='const'?entry.constant:track==='notes'?entry.notes:track==='bpm'?entry.bpm:entry.version;
   if(Number.isFinite(v)&&v>0)out.push(entry);
  }
 }
 if(!cfg?.hasCustomFilter){
  if(difficulty==='easy'){const p=out.filter(e=>Number.isFinite(e.constant)&&e.constant>=14.5);if(p.length>=4)return p;}
  else if(difficulty==='normal'){const p=out.filter(e=>Number.isFinite(e.constant)&&e.constant>=13.0);if(p.length>=4)return p;}
  else if(difficulty==='hell'){const p=out.filter(e=>Number.isFinite(e.constant)&&e.constant<=13.5);if(p.length>=4)return p;}
 }
 return out;
}
function qq169HlVal(e,track){return track==='const'?e.constant:track==='notes'?e.notes:track==='bpm'?e.bpm:e.version;}
function qq169HlFmt(e,track){
 if(track==='const')return e.constant.toFixed(1);
 if(track==='notes')return e.notes.toLocaleString()+' notes';
 if(track==='bpm')return e.bpm+' BPM';
 return e.versionName||String(e.version);
}
function qq169HlPickNext(pool,anchor,track,difficulty){
 const others=pool.filter(x=>x.key!==anchor.key&&x.id!==anchor.id);
 if(!others.length)return pool[0]||anchor;
 const av=qq169HlVal(anchor,track),ac=anchor.constant;
 if(difficulty==='hard'||difficulty==='hell'){
  const maxConstSpan=difficulty==='hell'?0.601:1.001;
  const maxTrackSpan=track==='const'?maxConstSpan:track==='notes'?(difficulty==='hell'?260:380):track==='bpm'?(difficulty==='hell'?16:24):(difficulty==='hell'?1500:2500);
  const narrow=others.filter(x=>{
   if(Math.abs(qq169HlVal(x,track)-av)>maxTrackSpan)return false;
   if(track!=='const'&&Number.isFinite(ac)&&Number.isFinite(x.constant)&&Math.abs(x.constant-ac)>maxConstSpan)return false;
   return true;
  });
  if(narrow.length>=2)return narrow[Math.floor(Math.random()*narrow.length)];
  const byTrack=others.filter(x=>Math.abs(qq169HlVal(x,track)-av)<=maxTrackSpan);
  if(byTrack.length>=2)return byTrack[Math.floor(Math.random()*byTrack.length)];
 }
 return others[Math.floor(Math.random()*others.length)];
}
function qq169FormatHlPrompt(state,banner=''){
 const trackLabels={const:'定数',notes:'物量',bpm:'BPM',version:'年代'};
 const diffLabels={easy:'好猜',normal:'标准',hard:'偏难',hell:'地狱'};
 const showDiff=state.track==='const'||state.track==='notes';
 const tag=e=>showDiff?` [${e.diffShort}]`:'';
 const lines=[];
 if(banner)lines.push(banner);
 lines.push(`⚖️ 高低擂台（${state.poolLabel?state.poolLabel+' · ':''}仅 MAS/ULT · ${trackLabels[state.track]} · ${diffLabels[state.difficulty]} · 连胜 ${state.streak}）`);
 lines.push(`❓ 左侧：《${state.left.title}》${tag(state.left)}（${state.left.artist}）`);
 lines.push(`📌 右侧：《${state.right.title}》${tag(state.right)}（${state.right.artist}）`);
 lines.push(`请盲判【左侧】相比【右侧】的${trackLabels[state.track]}：发「高」「相等」「低」 · 发「放弃」揭晓`);
 return lines.join('\n');
}
async function qq169HandleGameCommand(env,event,{name,input}){
 const now=Date.now();
 if(name==='game_menu'){
  return [
   '🎮 DeepChuni QQ 群互动猜歌小游戏（无需绑定，群内共享进度）',
   '1. 「猜歌」/「猜曲绘」：局部曲绘切片猜歌，发「提示」放大视野',
   '2. 「看谱猜歌」/「猜谱」：1:1 原比例 sdvx.in 实谱猜歌（含 MAS+ULT 黑谱，加 ult 专猜黑谱），发「提示」加2小节，「换一段」重抽',
   '3. 「开字母」：5 首曲名遮罩，发「开 a / 开 恋」开字，「猜 1 曲名」作答',
   '4. 「wordle」/「猜属性」：8 轮 6 属性线索锁定目标曲',
   '5. 「高低擂台」/「hl」（定数/物量/BPM/年代 + 好猜/标准/偏难/地狱，仅 MAS/ULT 盲判）：发「高」「相等」「低」',
   '🎯 支持限定范围（可叠加）：等级(14+ / 14 14+ / 13+-14+) · 定数(14.5-15.4 / 14.8+ / 13.5以下) · 乐曲种类(原创/东方/术力口/动漫/彩绿/音击) · 版本(origin~mate) · 区服(cn/jp/intl) · ult/黑谱 · 全曲',
   '例：「猜歌 原创 14+」「看谱猜歌 东方 14.0-14.9」「开字母 luminous 日服」「wordle 术力口」「高低擂台 14+ 偏难」',
   '通用指令：「猜 曲名/别名/拼音」·「提示」·「换一段」·「放弃」（所有猜歌猜中/揭晓统一发查歌乐曲总览图）'
  ].join('\n');
 }
 if(name==='game_hl'){
  const prevState180=await qq169LoadGame(env,event);
  const prevNote180=qq180FormatPrevGameAnswer(prevState180);
  const cfg=qq169ParseGamePool(input);
  const raw=String(input||'').toLowerCase();
  const track=/物量|notes/.test(raw)?'notes':/bpm/.test(raw)?'bpm':/年代|ver\b/.test(raw)?'version':'const';
  const difficulty=/地狱|hell/.test(raw)?'hell':/偏难|困难|难|hard/.test(raw)?'hard':/好猜|简单|easy/.test(raw)?'easy':'normal';
  const catalog=await queryCatalogFor(cfg.region,cfg.version,env);
  const allowDeleted=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(cfg.region).includeDeleted:cfg.region==='jp_all';
  const pool=qq169BuildHlEntries(catalog,allowDeleted,track,difficulty,cfg);
  if(pool.length<2)return `当前限定范围「${cfg.poolLabel}」仅命中 ${pool.length} 张 MAS/ULT 谱面，无法开启高低擂台，请放宽条件重试。`;
  const right=pool[Math.floor(Math.random()*pool.length)];
  const left=qq169HlPickNext(pool,right,track,difficulty);
  const state={mode:'hl',region:cfg.region,version:cfg.version,track,difficulty,cfg,poolLabel:cfg.hasCustomFilter?cfg.poolLabel:'',left,right,streak:0,stage:1,maxStage:99,startedAt:now};
  await qq169SaveGame(env,event,state);
  return qq169FormatHlPrompt(state,prevNote180?`（已结束上一局 · ${prevNote180}）`:'');
 }
 if(['game_lens','game_chartle','game_letters','game_wordle'].includes(name)){
  const prevState180=await qq169LoadGame(env,event);
  const prevNote180=qq180FormatPrevGameAnswer(prevState180);
  const cfg=qq169ParseGamePool(input);
  const catalog=await queryCatalogFor(cfg.region,cfg.version,env);
  const allowDeleted=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(cfg.region).includeDeleted:cfg.region==='jp_all';
  const eligible=(catalog.songs||[]).filter(s=>!s.disabled&&(allowDeleted||!s.deleted)&&releaseVisible(s.release_date,'cn')).map(s=>qq169SongMeta(s,catalog)).filter(m=>m.masConst!=null);
  let pool=qq172FilterGameMeta(eligible,cfg);
  if(!cfg.hasCustomFilter&&pool.length<6)pool=eligible;
  if(!pool.length)return `当前限定范围「${cfg.poolLabel}」下没有符合条件的曲目，请放宽等级/定数/版本/乐曲种类条件后重试。`;
  const poolTag=`${cfg.poolLabel}（${pool.length} 首）`;

  if(name==='game_lens'){
   const target=pool[Math.floor(Math.random()*pool.length)];
   const cropCenter=[+(0.28+Math.random()*0.44).toFixed(3),+(0.28+Math.random()*0.44).toFixed(3)];
   const state={mode:'lens',region:cfg.region,version:cfg.version,theme:cfg.theme,poolLabel:poolTag,target,cropCenter,stage:1,maxStage:5,attempts:0,startedAt:now};
   await qq169SaveGame(env,event,state);
   return qq149ImageResult({
    kind:'game-lens',region:cfg.region,version:cfg.version,sourceId:'',
    ...(cfg.theme?{theme:cfg.theme}:{}),
    jacket:target.jacket,cropCenter,stage:1,zoomPct:28,clues:[],poolLabel:poolTag,reveal:false,
    note:`${prevNote180?prevNote180+' · ':''}${poolTag} · 发「猜 曲名/别名」作答 ·「提示」放大视野 ·「放弃」揭晓`
   });
  }
  if(name==='game_chartle'){
   const [sdvxIdx,cropsData]=await Promise.all([qq152SdvxIndex(env),qq169ChartleCrops(env)]);
   const cropsMap=cropsData?.charts||{};
   const hasCrops=ce=>Boolean(ce&&(Array.isArray(ce.c)?ce.c.length>0:Array.isArray(ce.crops)&&ce.crops.length>0));
   const chartlePool=[];
   for(const m of pool){
    const e=sdvxIdx?.bySong?.[String(m.id)];
    if(!e)continue;
    const sid=String(e[0]),folder=sid.slice(0,2),mask=Number(e[1]);
    if(cfg.diffFilter!=='ult'&&(mask&2)&&qq180MatchChartLevelConst(m.masLevel,m.masConst,cfg)){
     const key=`${folder}/${sid}_mst`;
     if(hasCrops(cropsMap[key]))chartlePool.push({meta:m,diff:'mst',folder,sid,sdvxKey:key});
    }
    if(cfg.diffFilter!=='mas'&&m.hasUlt&&(mask&4)&&qq180MatchChartLevelConst(m.ultLevel,m.ultConst,cfg)){
     const key=`${folder}/${sid}_ult`;
     if(hasCrops(cropsMap[key]))chartlePool.push({meta:m,diff:'ult',folder,sid,sdvxKey:key});
    }
   }
   if(!chartlePool.length)return `限定范围「${cfg.poolLabel}」内暂无可用的 sdvx.in 实谱切片，试试放宽条件或换「猜歌」。`;
   const ultCnt=chartlePool.filter(x=>x.diff==='ult').length;
   const chPoolTag=`${cfg.poolLabel}（${chartlePool.length} 张实谱${cfg.diffFilter!=='ult'&&ultCnt>0?`，含 ${ultCnt} ULT`:''}）`;
   const chosen=chartlePool[Math.floor(Math.random()*chartlePool.length)];
   const target=chosen.meta;
   const sdvxToken=qq169EncodeChartleToken(chosen.folder,chosen.sid,chosen.diff);
   const segmentIdx=Math.floor(Math.random()*8);
   const state={mode:'chartle',chartDiff:chosen.diff,region:cfg.region,version:cfg.version,theme:cfg.theme,poolLabel:chPoolTag,target,sdvxKey:chosen.sdvxKey,sdvxToken,segmentIdx,visibleMeasures:2,stage:1,maxStage:5,attempts:0,startedAt:now};
   await qq169SaveGame(env,event,state);
   return qq149ImageResult({
    kind:'game-chartle',chartDiff:chosen.diff,region:cfg.region,version:cfg.version,sourceId:'',
    ...(cfg.theme?{theme:cfg.theme}:{}),
    sdvxKey:state.sdvxKey,sdvxToken,segmentIdx,visibleMeasures:2,stage:1,clues:[],poolLabel:chPoolTag,reveal:false,
    note:`${prevNote180?prevNote180+' · ':''}${chPoolTag} · 发「猜 曲名/别名」作答 ·「提示」加2小节 ·「换一段」重抽 ·「放弃」揭晓`
   });
  }
  if(name==='game_letters'){
   if(pool.length<5)return `限定范围「${cfg.poolLabel}」仅命中 ${pool.length} 首（开字母至少需要 5 首），请放宽范围后重试。`;
   const picked=[];
   const used=new Set();
   const candidates=pool.filter(m=>m.title.length>=3&&m.title.length<=36);
   const src=candidates.length>=5?candidates:pool;
   let guard=0;
   while(picked.length<5&&guard++<200){
    const s=src[Math.floor(Math.random()*src.length)];
    if(!used.has(s.id)){used.add(s.id);picked.push({...s,solved:false});}
   }
   const state={mode:'letters',region:cfg.region,version:cfg.version,theme:cfg.theme,poolLabel:poolTag,songs:picked,opened:[],stage:1,maxStage:20,attempts:0,startedAt:now};
   await qq169SaveGame(env,event,state);
   return (prevNote180?`（已结束上一局 · ${prevNote180}）\n`:'')+qq169FormatLettersBoard(state);
  }
  if(name==='game_wordle'){
   const wdPool=pool.filter(m=>m.bpm>0&&m.masNotes>0);
   const src=wdPool.length?wdPool:pool;
   const target=src[Math.floor(Math.random()*src.length)];
   const state={mode:'wordle',region:cfg.region,version:cfg.version,theme:cfg.theme,poolLabel:poolTag,target,guesses:[],stage:1,maxStage:8,hintStage:0,startedAt:now};
   await qq169SaveGame(env,event,state);
   return [
    ...(prevNote180?[`（已结束上一局 · ${prevNote180}）`]:[]),
    `🧩 CHUNITHM Wordle 属性猜歌已开启（${poolTag}）`,
    '共 8 次机会，通过【版本 / 乐曲种类 / BPM / MAS定数 / 物量 / 曲师】逐步锁定答案！',
    '说明：版本 EARLY=猜早了(目标更晚) · LATE=猜晚了(目标更早) · 数值 ↑↓=目标更高/更低',
    '指令：发「猜 曲名/别名/拼音」提交猜测 ·「提示」揭露1条目标属性 ·「放弃」揭晓答案'
   ].join('\n');
  }
 }

 const loaded180=await qq169LoadGameRow180(env,event);
 if(!loaded180||loaded180.expired){
  if(event.passiveGroup)return null;
  const expSummary=loaded180?.expired?qq180FormatPrevGameAnswer(loaded180.state):'';
  if(loaded180?.expired)await qq169ClearGame(env,event);
  return (expSummary?`上一局猜歌已超时结束（${expSummary}）。\n`:'当前聊天没有进行中的猜歌局。\n')+
   '发送「猜歌」（曲绘）｜「看谱猜歌」（实谱）｜「开字母」｜「wordle」｜「高低擂台」即可开一局（发「小游戏」看范围筛选用法）！';
 }
 const state=loaded180.state;

 if(['game_hl_high','game_hl_equal','game_hl_low'].includes(name)){
  if(state.mode!=='hl')return event.passiveGroup?null:'「高 / 相等 / 低」仅适用于「高低擂台」；发送「高低擂台」可开启一局！';
  const lv=qq169HlVal(state.left,state.track),rv=qq169HlVal(state.right,state.track);
  const eq=Math.abs(lv-rv)<1e-6;
  const pass=name==='game_hl_equal'?eq:(name==='game_hl_high'?(lv>rv&&!eq):(lv<rv&&!eq));
  const tag=e=>(state.track==='const'||state.track==='notes')?` [${e.diffShort}]`:'';
  if(!pass){
   await qq169ClearGame(env,event);
   return `💥 判断失误！\n《${state.left.title}》${tag(state.left)} = ${qq169HlFmt(state.left,state.track)}\n《${state.right.title}》${tag(state.right)} = ${qq169HlFmt(state.right,state.track)}\n最终连胜：${state.streak} 场！发「高低擂台」再来一局！`;
  }
  state.streak=(Number(state.streak)||0)+1;
  const sym=eq?'＝':(lv>rv?'＞':'＜');
  const winBanner=`✅ 答对了！《${state.left.title}》${tag(state.left)} ${sym} 《${state.right.title}》${tag(state.right)}`;
  const catalog=await queryCatalogFor(state.region,state.version,env);
  const allowDeleted=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(state.region).includeDeleted:state.region==='jp_all';
  const pool=qq169BuildHlEntries(catalog,allowDeleted,state.track,state.difficulty,state.cfg||null);
  state.right=state.left;
  state.left=qq169HlPickNext(pool,state.right,state.track,state.difficulty);
  await qq169SaveGame(env,event,state);
  return qq169FormatHlPrompt(state,winBanner);
 }

 if(name==='game_giveup'){
  await qq169ClearGame(env,event);
  if(state.mode==='hl'){
   const tag=e=>(state.track==='const'||state.track==='notes')?` [${e.diffShort}]`:'';
   const lvTxt=qq169HlFmt(state.left,state.track);
   return `🏳️ 高低擂台结束（连胜 ${state.streak} 场）\n揭晓：《${state.left.title}》${tag(state.left)} = ${lvTxt} ｜ 《${state.right.title}》${tag(state.right)} = ${qq169HlFmt(state.right,state.track)}`;
  }
  if(state.mode==='letters'){
   return ['🏳️ 开字母本局结束 · 全部答案揭晓：',...state.songs.map((s,i)=>`${i+1}. ${s.solved?'✅':'💡'} ${s.title}（${s.artist} · MAS ${s.masConst?.toFixed(1)??'—'}）`)].join('\n');
  }
  const modeLabel=state.mode==='chartle'?'看谱猜歌':state.mode==='wordle'?'Wordle':'曲绘猜歌';
  return qq172SongRevealImage(state,state.target,{won:false,modeLabel});
 }

 if(name==='game_reroll'){
  if(state.mode!=='chartle')return event.passiveGroup?null:'「换一段」仅适用于「看谱猜歌」模式；当前模式可发送「提示」或「猜 曲名」。';
  state.segmentIdx=(Number(state.segmentIdx)||0)+1;
  state.visibleMeasures=2;
  await qq169SaveGame(env,event,state);
  return qq149ImageResult({
   kind:'game-chartle',chartDiff:state.chartDiff||'mst',region:state.region,version:state.version,sourceId:'',
   ...(state.theme?{theme:state.theme}:{}),
   sdvxKey:state.sdvxKey,sdvxToken:state.sdvxToken,segmentIdx:state.segmentIdx,visibleMeasures:2,
   stage:state.stage,clues:qq169BuildClues(state.target,state.stage,'chartle',state.chartDiff||'mst'),poolLabel:state.poolLabel,reveal:false,
   note:`已重新抽取同曲另一段 2 小节实谱 · 发「猜 曲名」作答 ·「提示」加2小节`
  });
 }

 if(name==='game_hint'){
  if(state.mode==='lens'){
   state.stage=Math.min(5,(Number(state.stage)||1)+1);
   const zoomTable=[28,28,46,68,88,92];
   const zoomPct=zoomTable[state.stage]||88;
   await qq169SaveGame(env,event,state);
   return qq149ImageResult({
    kind:'game-lens',region:state.region,version:state.version,sourceId:'',
    ...(state.theme?{theme:state.theme}:{}),
    jacket:state.target.jacket,cropCenter:state.cropCenter,stage:state.stage,zoomPct,
    clues:qq169BuildClues(state.target,state.stage,'lens'),poolLabel:state.poolLabel,reveal:false,
    note:`已放大至 ${zoomPct}% 并解锁新线索 · 发「猜 曲名/别名」作答`
   });
  }
  if(state.mode==='chartle'){
   state.stage=Math.min(5,(Number(state.stage)||1)+1);
   state.visibleMeasures=Math.min(8,(Number(state.visibleMeasures)||2)+2);
   await qq169SaveGame(env,event,state);
   return qq149ImageResult({
    kind:'game-chartle',chartDiff:state.chartDiff||'mst',region:state.region,version:state.version,sourceId:'',
    ...(state.theme?{theme:state.theme}:{}),
    sdvxKey:state.sdvxKey,sdvxToken:state.sdvxToken,segmentIdx:state.segmentIdx,visibleMeasures:state.visibleMeasures,
    stage:state.stage,clues:qq169BuildClues(state.target,state.stage,'chartle',state.chartDiff||'mst'),poolLabel:state.poolLabel,reveal:false,
    note:`已扩展至 ${state.visibleMeasures} 小节并解锁线索 · 发「猜 曲名」作答`
   });
  }
  if(state.mode==='letters'){
   const openedSet=new Set(state.opened||[]);
   const unrevealed=[];
   for(const s of state.songs){
    if(s.solved)continue;
    for(const ch of String(s.title||'')){
     if(/[\p{L}\p{N}]/u.test(ch)){
      const norm=ch.normalize('NFKC').toLowerCase();
      if(!openedSet.has(norm))unrevealed.push(norm);
     }
    }
   }
   if(!unrevealed.length)return qq169FormatLettersBoard(state);
   const pick=unrevealed[Math.floor(Math.random()*unrevealed.length)];
   state.opened.push(pick);
   await qq169SaveGame(env,event,state);
   return `💡 提示已自动开出字符「${pick.toUpperCase()}」：\n`+qq169FormatLettersBoard(state);
  }
  state.hintStage=Math.min(5,(Number(state.hintStage)||0)+1);
  const m=state.target;
  const hLines=[];
  if(state.hintStage>=1)hLines.push('乐曲种类：'+(m.genre||'—'));
  if(state.hintStage>=2)hLines.push('版本：'+(m.versionName||'—'));
  if(state.hintStage>=3)hLines.push('BPM：'+(m.bpm||'—'));
  if(state.hintStage>=4)hLines.push('MAS 定数：'+(m.masConst!=null?m.masConst.toFixed(1):'—')+'（物量 '+(m.masNotes||'—')+'）');
  if(state.hintStage>=5)hLines.push('曲师：'+m.artist+' · 曲名首字：「'+m.title.slice(0,1)+'…」');
  await qq169SaveGame(env,event,state);
  return `💡 Wordle 目标提示（${state.hintStage}/5）：\n`+hLines.join(' ｜ ')+'\n继续发「猜 曲名/别名」作答！';
 }

 if(name==='game_open'){
  if(state.mode!=='letters')return event.passiveGroup?null:'「开 <字符>」仅适用于「开字母」模式；当前模式请发「猜 曲名」或「提示」。';
  const rawCh=String(input||'').trim();
  const ch=[...rawCh][0]||'';
  if(!ch||!/[\p{L}\p{N}]/u.test(ch))return '用法：发「开 a」或「开 恋」（每次输入 1 个字母、数字或汉字/假名）。';
  const norm=ch.normalize('NFKC').toLowerCase();
  if((state.opened||[]).includes(norm))return `字符「${ch}」已经开过啦！\n`+qq169FormatLettersBoard(state);
  state.opened.push(norm);
  let hitSongs=0;
  const openedSet=new Set(state.opened);
  for(const s of state.songs){
   if(s.solved)continue;
   if(s.title.normalize('NFKC').toLowerCase().includes(norm))hitSongs++;
   if(qq169MaskLettersTitle(s.title,openedSet).hidden===0)s.solved=true;
  }
  const allSolved=state.songs.every(s=>s.solved);
  if(allSolved){
   await qq169ClearGame(env,event);
   return `🎉 开了「${ch}」，5 首全部揭晓！\n`+qq169FormatLettersBoard(state);
  }
  await qq169SaveGame(env,event,state);
  return `${hitSongs>0?`✨ 开了「${ch}」命中 ${hitSongs} 首！`:`💨 开了「${ch}」，没有曲目包含此字符。`}\n`+qq169FormatLettersBoard(state);
 }

 if(name==='game_guess'){
  const rawGuess=String(input||'').trim();
  if(!rawGuess)return '用法：发「猜 曲名/别名/拼音」（开字母支持「猜 1 曲名」）。';
  const catalog=await queryCatalogFor(state.region,state.version,env);
  const index=await songAliases132(env);
  const allowDeleted=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(state.region).includeDeleted:state.region==='jp_all';
  const allSongs=(catalog.songs||[]).filter(s=>!s.disabled&&(allowDeleted||!s.deleted));

  if(state.mode==='letters'){
   let slotIdx=null,qText=rawGuess;
   const slotM=rawGuess.match(/^([1-5])(?:[\s.、:：]+)(.+)$/);
   if(slotM){slotIdx=Number(slotM[1])-1;qText=slotM[2].trim();}
   const found=qq132Search(allSongs,qText,index);
   if(!found.length)return `未在曲库中找到「${qText}」，请检查拼写或试试别名/拼音。`;
   const matchedIds=new Set(found.slice(0,5).map(s=>Number(s.id)));
   let hitIdx=-1;
   if(slotIdx!=null){
    const target=state.songs[slotIdx];
    if(target&&!target.solved&&(matchedIds.has(Number(target.id))||qq132Norm(target.title)===qq132Norm(qText)))hitIdx=slotIdx;
   }else{
    hitIdx=state.songs.findIndex(s=>!s.solved&&(matchedIds.has(Number(s.id))||qq132Norm(s.title)===qq132Norm(qText)));
   }
   if(hitIdx>=0){
    state.songs[hitIdx].solved=true;
    const solvedSong=state.songs[hitIdx];
    const allSolved=state.songs.every(s=>s.solved);
    if(allSolved){
     await qq169ClearGame(env,event);
     await qq199RecordGroupGuessWin(env,event,15).catch(()=>{});
     const body=`🎉 猜中第 ${hitIdx+1} 题《${solvedSong.title}》，全部 5 题通关！\n`+qq169FormatLettersBoard(state);
     return qq172SongRevealImage(state,solvedSong,{won:true,modeLabel:'开字母',contentOverride:body});
    }
    await qq169SaveGame(env,event,state);
    await qq199RecordGroupGuessWin(env,event,8).catch(()=>{});
    const body=`🎯 猜中第 ${hitIdx+1} 题：《${solvedSong.title}》！\n`+qq169FormatLettersBoard(state);
    return qq172SongRevealImage(state,solvedSong,{won:true,modeLabel:'开字母',contentOverride:body});
   }
   await qq169SaveGame(env,event,state);
   return `❌ 《${found[0].title}》不在${slotIdx!=null?`第 ${slotIdx+1} 题`:'未猜出的题目'}中，再试试！`;
  }

  const found=qq132Search(allSongs,rawGuess,index);
  if(!found.length)return `未在曲库中找到「${rawGuess}」，请试试曲名、别名或拼音。`;
  const guessSong=found[0];
  const gMeta=qq169SongMeta(guessSong,catalog);
  const tMeta=state.target;
  const isWin=Number(gMeta.id)===Number(tMeta.id)||qq132Norm(gMeta.title)===qq132Norm(tMeta.title);

  if(state.mode==='lens'||state.mode==='chartle'){
   state.attempts=(Number(state.attempts)||0)+1;
   if(isWin){
    await qq169ClearGame(env,event);
    await qq199RecordGroupGuessWin(env,event,12).catch(()=>{});
    return qq172SongRevealImage(state,tMeta,{won:true,modeLabel:state.mode==='chartle'?'看谱猜歌':'曲绘猜歌',attempts:state.attempts});
   }
   await qq169SaveGame(env,event,state);
   const hints=[];
   const isUltChartle=state.mode==='chartle'&&state.chartDiff==='ult'&&tMeta.ultConst!=null;
   const tConst=isUltChartle?tMeta.ultConst:tMeta.masConst;
   const gConst=isUltChartle?(gMeta.ultConst??gMeta.masConst):gMeta.masConst;
   const constLabel=isUltChartle?'ULT定数':'MAS定数';
   if(gConst!=null&&tConst!=null){
    const d=tConst-gConst;
    hints.push(Math.abs(d)<0.05?(constLabel+'相同'):(d>0?`目标${constLabel}更高 ↑`:`目标${constLabel}更低 ↓`));
   }
   if(gMeta.genre&&tMeta.genre)hints.push(gMeta.genre===tMeta.genre?'同乐曲种类 ✅':'不同乐曲种类');
   if(gMeta.version&&tMeta.version)hints.push(gMeta.version===tMeta.version?'同版本 ✅':(tMeta.version>gMeta.version?'版本 EARLY(猜早了·目标更晚)':'版本 LATE(猜晚了·目标更早)'));
   return `❌ 第 ${state.attempts} 次猜测《${gMeta.title}》不正确\n对比线索：${hints.join(' · ')||'继续缩小范围'}\n发「提示」${state.mode==='chartle'?'扩展 +2 小节':'放大曲绘'} ·「放弃」揭晓答案`;
  }

  // Wordle 6-attribute evaluation
  state.guesses.push(gMeta.id);
  const used=state.guesses.length;
  if(isWin){
   await qq169ClearGame(env,event);
   await qq199RecordGroupGuessWin(env,event,Math.max(6,16-used)).catch(()=>{});
   return qq172SongRevealImage(state,tMeta,{won:true,modeLabel:'Wordle',attempts:used});
  }
  const cmp=(gv,tv,tol)=>{
   if(!Number.isFinite(gv)||!Number.isFinite(tv))return '—';
   if(Math.abs(gv-tv)<1e-6)return '✅';
   const ar=tv>gv?'↑':'↓';
   return Math.abs(gv-tv)<=tol?('🟨'+ar):ar;
  };
  const verClose=Number.isFinite(gMeta.version)&&Number.isFinite(tMeta.version)&&Math.abs(gMeta.version-tMeta.version)<=1000;
  const verIcon=gMeta.version===tMeta.version?'✅':(tMeta.version>gMeta.version?(verClose?'🟨 EARLY(早了·目标更晚)':'EARLY(早了·目标更晚)'):(verClose?'🟨 LATE(晚了·目标更早)':'LATE(晚了·目标更早)'));
  const genIcon=gMeta.genre===tMeta.genre?'✅':'❌';
  const artIcon=qq132Norm(gMeta.artist)===qq132Norm(tMeta.artist)?'✅':'❌';
  const fb=[
   `🧩 Wordle 第 ${used}/8 轮 · 猜测：《${gMeta.title}》`,
   `版本 ${gMeta.versionName} ${verIcon} ｜ 乐曲种类 ${gMeta.genre} ${genIcon}`,
   `BPM ${gMeta.bpm||'—'} ${cmp(gMeta.bpm,tMeta.bpm,15)} ｜ MAS定数 ${gMeta.masConst?.toFixed(1)??'—'} ${cmp(gMeta.masConst,tMeta.masConst,0.31)}`,
   `物量 ${gMeta.masNotes||'—'} ${cmp(gMeta.masNotes,tMeta.masNotes,150)} ｜ 曲师 ${gMeta.artist} ${artIcon}`
  ];
  if(used>=8){
   await qq169ClearGame(env,event);
   return qq172SongRevealImage(state,tMeta,{won:false,modeLabel:'Wordle 次数用尽'});
  }else{
   await qq169SaveGame(env,event,state);
   fb.push(`剩余 ${8-used} 次机会 · 发「猜 曲名」继续 ·「提示」揭露线索`);
  }
  return fb.join('\n');
 }

 return '发送「猜歌」「看谱猜歌」「开字母」或「wordle」开始小游戏！';
}
const qq197GroupCfgCache=new Map();
const QQ197_GROUP_CFG_TTL=365*86400000;
function qq197GroupCfgKey(groupId,event=null){return 'qqgroupcfg197:'+qq217BotScopePrefix(event)+String(groupId||'');}
async function qq197LoadGroupCfg(env,groupId,event=null){
 const key=qq197GroupCfgKey(groupId,event),now=Date.now();
 const hit=qq197GroupCfgCache.get(key);
 if(hit&&hit.exp>now)return hit.cfg;
 let cfg={gamesDisabled:false,dmLongImages:false};
 if(env?.DB&&groupId){
  try{
   const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first();
   if(row?.spec){
    const parsed=JSON.parse(row.spec);
    cfg={gamesDisabled:Boolean(parsed?.gamesDisabled),dmLongImages:Boolean(parsed?.dmLongImages)};
   }
  }catch{}
 }
 if(qq197GroupCfgCache.size>256)qq197GroupCfgCache.clear();
 qq197GroupCfgCache.set(key,{cfg,exp:now+60000});
 return cfg;
}
async function qq197SaveGroupCfg(env,groupId,cfg,event=null){
 const key=qq197GroupCfgKey(groupId,event),now=Date.now();
 const clean={gamesDisabled:Boolean(cfg?.gamesDisabled),dmLongImages:Boolean(cfg?.dmLongImages)};
 if(env?.DB&&groupId){
  await env.DB.prepare(`INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at)
   VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at`)
   .bind(key,JSON.stringify(clean),now+QQ197_GROUP_CFG_TTL).run();
 }
 qq197GroupCfgCache.set(key,{cfg:clean,exp:now+60000});
 return clean;
}
async function qq197HandleGroupConfig(env,event,input){
 if(!event.group)return '「群设置」仅适用于 QQ 群聊。';
 const cfg=await qq197LoadGroupCfg(env,event.recipient,event);
 const raw=String(input||'').trim();
 if(!raw||/^(?:查看|状态|list|show)$/i.test(raw)){
  return [
   '⚙️ 大肥鹅 · 本群设置',
   `• 群内猜歌小游戏：${cfg.gamesDisabled?'已关闭':'已开启（默认）'}`,
   `• 长图私聊防刷屏：${cfg.dmLongImages?'已开启（非好友自动回退群发）':'已关闭（默认群内直发）'}`,
   '群主/管理员可发送：',
   '「群设置 猜歌 关/开」｜「群设置 长图私聊 开/关」'
  ].join('\n');
 }
 let allowed=event.memberRole==='owner'||event.memberRole==='admin';
 if(!allowed&&env?.DB&&typeof listBoundAdmins222==='function'&&listBoundAdmins222(env).length){
  try{
   const ids=await qq132Identities(event);
   const linked=await qq154LookupLink(env.DB,ids);
   if(linked&&listBoundAdmins222(env).some(a=>a.id===String(linked.user_id)))allowed=true;
  }catch{}
 }
 if(!allowed){
  return '仅群主、群管理员或机器人管理员可修改「群设置」（若你在群内是管理员，请确认本群已开启全量消息模式以携带角色信息）。';
 }
 const next={...cfg};
 let changed='';
 if(/猜歌|小游戏|game/i.test(raw)){
  const off=/关|禁|停|off|0|false/i.test(raw);
  const on=/开|启|on|1|true/i.test(raw);
  if(!off&&!on)return '用法：群设置 猜歌 关 ｜ 群设置 猜歌 开';
  next.gamesDisabled=off&&!on;
  changed=`群内猜歌小游戏已${next.gamesDisabled?'关闭':'开启'}`;
 }else if(/长图|私聊|dm|防刷屏/i.test(raw)){
  const off=/关|禁|停|off|0|false/i.test(raw);
  const on=/开|启|on|1|true/i.test(raw);
  if(!off&&!on)return '用法：群设置 长图私聊 开 ｜ 群设置 长图私聊 关';
  next.dmLongImages=on&&!off;
  changed=`长图私聊防刷屏模式已${next.dmLongImages?'开启（查 B50/定数表/分数列表时优先私聊发图，非好友自动回退群发）':'关闭（恢复群内直接发图）'}`;
 }else{
  return '未识别的设置项。可用指令：「群设置 猜歌 关/开」｜「群设置 长图私聊 开/关」';
 }
 await qq197SaveGroupCfg(env,event.recipient,next,event);
 return `✅ 已更新本群设置：${changed}。`;
}
function qq199WeekKeyUTC8(nowMs=Date.now()){
 const d=new Date(nowMs+8*3600000);
 const tmp=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));
 const dayNum=tmp.getUTCDay()||7;
 tmp.setUTCDate(tmp.getUTCDate()+4-dayNum);
 const yearStart=new Date(Date.UTC(tmp.getUTCFullYear(),0,1));
 const weekNo=Math.ceil((((tmp-yearStart)/86400000)+1)/7);
 return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2,'0')}`;
}
async function qq199GroupMemberKey(groupId,openid){
 return hash('gmem199:'+String(groupId||'')+':'+String(openid||''));
}
// `board`: for a ranking, which takes no score that was entered or corrected by hand.
async function qq199LoadPlayerByUserId(env,userId,{board=false}={}){
 const scoresOf=s=>board?(s.data?.scores||[]).filter(r=>!r.entered):applyScoreOverrides(s.data?.scores||[],s.pref._scoreOverrides);
 if(!env?.DB||!userId)return null;
 const {activeSourceId,prefs}=await qq157ReadUserMeta(env.DB,userId);
 const sources=await qq157ListUserSources(env.DB,userId,activeSourceId,true);
 if(!sources.length)return null;
 const saved=prefs?.qqBotSource&&typeof prefs.qqBotSource==='object'?prefs.qqBotSource:{};
 const defaultPrimaryId=sources.some(s=>s.id===saved.sourceId)?saved.sourceId:sources[0].id;
 const savedMode=['single','best','primary_fill'].includes(saved.mode)&&sources.length>=2?saved.mode:'single';
 const savedIds=Array.isArray(saved.sourceIds)?saved.sourceIds.filter(id=>sources.some(s=>s.id===id)):[];
 const primary=sources.find(s=>s.id===defaultPrimaryId)||sources[0];
 const primaryScores=scoresOf(primary);
 if(savedMode!=='single'&&sources.length>=2){
  const targetSet=savedIds.length>=2?new Set(savedIds):null;
  const secondaries=sources.filter(s=>s.id!==primary.id&&(!targetSet||targetSet.has(s.id)));
  if(secondaries.length){
   const mergedScores=qq157MergeScores(
    {sourceId:primary.id,scores:primaryScores},
    secondaries.map(s=>({sourceId:s.id,scores:scoresOf(s)})),
    savedMode
   );
   return {...primary,userId,lbPref:leaderboardPreferences(prefs),data:{...primary.data,scores:mergedScores},overridesApplied:true};
  }
 }
 return {...primary,userId,lbPref:leaderboardPreferences(prefs),data:{...primary.data,scores:primaryScores},overridesApplied:true};
}
async function qq199TouchGroupMember(env,event){
 if(!event?.group||!event?.recipient||!event?.sender||!env?.DB)return;
 try{
  const ids=await qq132Identities(event);
  const linked=await qq154LookupLink(env.DB,ids);
  if(!linked?.user_id)return;
  const memberKey=await qq199GroupMemberKey(event.recipient,event.sender);
  const uRow=await env.DB.prepare('SELECT display_name,username FROM users WHERE id=?').bind(linked.user_id).first();
  const sRow=await env.DB.prepare("SELECT json_extract(payload,'$.player.name') AS player_name FROM sources WHERE user_id=? ORDER BY synced_at DESC LIMIT 1").bind(linked.user_id).first();
  const dName=String(sRow?.player_name||uRow?.display_name||uRow?.username||'玩家').slice(0,40);
  await env.DB.prepare(`INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at)
   VALUES(?,?,?,?,0,?)
   ON CONFLICT(group_id,qq_id) DO UPDATE SET user_id=excluded.user_id,display_name=CASE WHEN excluded.display_name<>'' THEN excluded.display_name ELSE qq_group_members199.display_name END,last_seen_at=excluded.last_seen_at`)
   .bind(event.recipient,memberKey,linked.user_id,dName,Date.now()).run();
 }catch{}
}
async function qq199RecordGroupGuessWin(env,event,points=10){
 if(!event?.group||!event?.recipient||!event?.sender||!env?.DB)return;
 const week=qq199WeekKeyUTC8();
 const memberKey=await qq199GroupMemberKey(event.recipient,event.sender);
 let userId=null,dName='群友 #'+String(event.sender).slice(-4);
 try{
  const ids=await qq132Identities(event);
  const linked=await qq154LookupLink(env.DB,ids);
  if(linked?.user_id){
   userId=linked.user_id;
   const sRow=await env.DB.prepare("SELECT json_extract(payload,'$.player.name') AS player_name FROM sources WHERE user_id=? ORDER BY synced_at DESC LIMIT 1").bind(userId).first();
   const uRow=await env.DB.prepare('SELECT display_name,username FROM users WHERE id=?').bind(userId).first();
   dName=String(sRow?.player_name||uRow?.display_name||uRow?.username||dName).slice(0,40);
  }
 }catch{}
 await env.DB.prepare(`INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,guess_week,guess_wins,guess_points,last_seen_at)
  VALUES(?,?,?,?,0,?,1,?,?)
  ON CONFLICT(group_id,qq_id) DO UPDATE SET
   user_id=COALESCE(excluded.user_id,qq_group_members199.user_id),
   display_name=CASE WHEN excluded.display_name<>'' AND substr(excluded.display_name,1,3)<>'群友 ' THEN excluded.display_name ELSE qq_group_members199.display_name END,
   guess_wins=CASE WHEN qq_group_members199.guess_week=excluded.guess_week THEN qq_group_members199.guess_wins+1 ELSE 1 END,
   guess_points=CASE WHEN qq_group_members199.guess_week=excluded.guess_week THEN qq_group_members199.guess_points+excluded.guess_points ELSE excluded.guess_points END,
   guess_week=excluded.guess_week,
   last_seen_at=excluded.last_seen_at`)
  .bind(event.recipient,memberKey,userId,dName,week,Math.max(1,Number(points)||10),Date.now()).run();
}
async function qq199HandleGroupOpt(env,event,mode){
 if(!event.group)return '「退群榜 / 入群榜」仅适用于 QQ 群聊。';
 const memberKey=await qq199GroupMemberKey(event.recipient,event.sender);
 const opted=mode==='out'?1:0;
 const ids=await qq132Identities(event);
 const linked=await qq154LookupLink(env.DB,ids);
 let dName='';
 if(linked?.user_id){
  const sRow=await env.DB.prepare("SELECT json_extract(payload,'$.player.name') AS player_name FROM sources WHERE user_id=? ORDER BY synced_at DESC LIMIT 1").bind(linked.user_id).first();
  const uRow=await env.DB.prepare('SELECT display_name FROM users WHERE id=?').bind(linked.user_id).first();
  dName=String(sRow?.player_name||uRow?.display_name||'').slice(0,40);
 }
 await env.DB.prepare(`INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at)
  VALUES(?,?,?,?,?,?)
  ON CONFLICT(group_id,qq_id) DO UPDATE SET opted_out=excluded.opted_out,user_id=COALESCE(excluded.user_id,qq_group_members199.user_id),last_seen_at=excluded.last_seen_at`)
  .bind(event.recipient,memberKey,linked?.user_id||null,dName,opted,Date.now()).run();
 return opted
  ?'🙈 已退出本群内战榜与踩头对比（你的成绩将不再出现在本群排行中；随时发「入群榜」可重新加入）。'
  :'✅ 已重新加入本群内战榜，发送「群榜」「群op榜」即可查看！';
}
async function qq199HandleGroupRank(env,event,input,byOp=false){
 if(!event.group)return '「群榜 / 群op榜」仅适用于 QQ 群聊。';
 const opts=qq132Options(input);
 const region=opts.region||'cn',version=opts.version||defaultConstantVersion(region);
 const catalog=await queryCatalogFor(region,version,env);
 const charts=qq132Charts(catalog.songs||[]);
 const scope=ratingScope(region,version);
 const members=(await env.DB.prepare('SELECT qq_id,user_id,display_name FROM qq_group_members199 WHERE group_id=? AND opted_out=0 AND user_id IS NOT NULL ORDER BY last_seen_at DESC LIMIT 40').bind(event.recipient).all()).results||[];
 if(!members.length)return '本群暂无已登记的绑定成员。\n已绑定大肥鹅的群友在群内发送任意查分指令（如「b50」）即可自动录入本群榜单；发「退群榜」可随时隐藏。';
 const seenUsers=new Set(),entries=[];
 let hidden=0,partial=0;
 for(const m of members){
  if(seenUsers.has(m.user_id))continue;
  seenUsers.add(m.user_id);
  const player=await qq199LoadPlayerByUserId(env,m.user_id,{board:true}).catch(()=>null);
  if(!player)continue;
  // Same privacy and data-quality rules as the site leaderboard: hidden players stay
  // out, anonymous players show no name, incomplete imports cannot rank.
  if(player.lbPref?.mode==='off'){hidden++;continue;}
  if(player.data?.partial){partial++;continue;}
  const pRows=qq132PlayerRows(charts,player,scope.version);
  const metrics=qq199ComputePlayerMetrics(pRows,scope);
  const selfReported=!LEADERBOARD_VERIFIED_PROVIDERS.has(player.provider);
  entries.push({
   userId:m.user_id,
   name:(player.lbPref?.mode==='anonymous'?'匿名玩家':String(player.data?.player?.name||m.display_name||'玩家').slice(0,20))+(selfReported?'*':''),
   selfReported,
   rating:metrics.rating,
   op:metrics.op,
   opPct:metrics.opPct
  });
 }
 if(!entries.length)return '本群暂未找到有效同步成绩的成员。';
 entries.sort((a,b)=>byOp?(b.op-a.op||b.rating-a.rating):(b.rating-a.rating||b.op-a.op));
 const medals=['🥇','🥈','🥉'];
 const lines=entries.slice(0,15).map((e,i)=>`${medals[i]||`${i+1}.`} ${e.name} · ${byOp?`${qq199OpFmt(e.op,2)} OP (${qq199OpFmt(e.opPct,2)}%) · RT ${fixed(e.rating,2)}`:`RT ${fixed(e.rating,2)} · ${qq199OpFmt(e.opPct,2)}% OP`}`);
 return [
  `🏆 本群${byOp?'玩家 OP 榜':'内战 Rating 榜'}（${region==='jp'?'日服 MATE':'国服 '+(scope.newLabel||'2027')} · ${entries.length} 人）`,
  ...lines,
  ...(entries.some(e=>e.selfReported)?['* 成绩来自 CSV/JSON 等自行导入，未经落雪/水鱼/直连校验']:[]),
  ...(hidden||partial?[`已跳过：${[hidden?`${hidden} 人关闭了排行榜展示`:'',partial?`${partial} 人成绩不完整`:''].filter(Boolean).join('，')}`]:[]),
  '提示：发「踩头 @群友」1v1 对比 ·「群单曲 曲名」比单曲 ·「退群榜」可隐藏'
 ].join('\n');
}
async function qq199HandleGroupSong(env,event,input){
 if(!event.group)return '「群单曲」仅适用于 QQ 群聊。';
 const opts=qq132Options(input);
 const region=opts.region||'cn',version=opts.version||defaultConstantVersion(region);
 const catalog=await queryCatalogFor(region,version,env);
 const index=await songAliases132(env);
 const rawPos=(opts.positional||[]).join(' ').trim();
 const diffInfo=opts.difficulty==null?qq132Difficulty(rawPos||input):null;
 const qText=(diffInfo?.rest||rawPos||'').trim();
 if(!qText)return '用法：群单曲 <曲名/别名> [红/紫/黑]';
 const hits=qq132Search(catalog.songs||[],qText,index);
 if(!hits.length)return `未找到曲目「${qText}」。`;
 const song=hits[0];
 const targetDiff=opts.difficulty??diffInfo?.difficulty??3;
 const chart=(song.difficulties||[]).find(d=>Number(d.difficulty)===targetDiff)||(song.difficulties||[]).find(d=>Number(d.difficulty)===3)||(song.difficulties||[])[0];
 if(!chart)return `《${song.title}》暂无该难度谱面。`;
 const dIdx=Number(chart.difficulty);
 const targetKey=`${song.id}:${dIdx}`;
 const members=(await env.DB.prepare('SELECT user_id,display_name FROM qq_group_members199 WHERE group_id=? AND opted_out=0 AND user_id IS NOT NULL ORDER BY last_seen_at DESC LIMIT 40').bind(event.recipient).all()).results||[];
 const seenUsers=new Set(),entries=[];
 for(const m of members){
  if(seenUsers.has(m.user_id))continue;
  seenUsers.add(m.user_id);
  const player=await qq199LoadPlayerByUserId(env,m.user_id,{board:true}).catch(()=>null);
  if(!player||player.lbPref?.mode==='off')continue;
  const hit=(player.data?.scores||[]).find(s=>chartKey(s)===targetKey&&Number.isInteger(s.score));
  if(!hit)continue;
  const lamp=hit.score===1010000?'AJC':hit.full_combo==='alljustice'?'AJ':hit.full_combo==='fullcombo'?'FC':'';
  entries.push({name:player.lbPref?.mode==='anonymous'?'匿名玩家':String(player.data?.player?.name||m.display_name||'玩家').slice(0,20),score:hit.score,lamp});
 }
 if(!entries.length)return `本群已登记成员中暂无《${song.title}》[${QQ132_DIFFS[dIdx]}] 游玩记录。`;
 entries.sort((a,b)=>b.score-a.score);
 const medals=['🥇','🥈','🥉'];
 return [
  `🎵 群内单曲榜 · 《${song.title}》[${QQ132_DIFFS[dIdx]} ${chart.level||''}${Number.isFinite(chart.level_value)?' · '+chart.level_value.toFixed(1):''}]`,
  ...entries.slice(0,15).map((e,i)=>`${medals[i]||`${i+1}.`} ${e.name} · ${e.score.toLocaleString()}${e.lamp?' ['+e.lamp+']':''}`)
 ].join('\n');
}
async function qq199HandleGroupH2H(env,event,input){
 if(!event.group)return '「踩头 / 对比」仅适用于 QQ 群聊（网页端可在「工具箱 → 劲敌 1v1 踩头」对比）。';
 const mePlayer=await qq132Player(env,event);
 const rawClean=String(input||'').replace(/<@!?[^<>]{1,128}>/g,' ').replace(/@[^\s@]{1,64}/g,' ').trim();
 // Optional level filter like 14+ / 15 / 13+
 const lvMatch=rawClean.match(/(?:^|\s)((?:1[0-5]|[1-9])(?:\+)?)(?:\s|$)/);
 const filterLevel=lvMatch?lvMatch[1]:'';
 const targetQuery=rawClean.replace(/(?:^|\s)(?:1[0-5]|[1-9])(?:\+)?(?:\s|$)/g,' ').replace(/\b(?:cn|jp|国服|日服)\b/gi,'').trim();
 const region=/日服|\bjp\b/i.test(rawClean)?'jp':'cn';
 const version=defaultConstantVersion(region);

 let rivalUserId=null,rivalName='';
 // 1. Resolve from @mention metadata
 const mention=(event.mentions||[])[0];
 if(mention?.openid){
  const mKey=await qq199GroupMemberKey(event.recipient,mention.openid);
  const gm=await env.DB.prepare('SELECT user_id,display_name,opted_out FROM qq_group_members199 WHERE group_id=? AND qq_id=?').bind(event.recipient,mKey).first();
  if(gm?.opted_out)return '对方已退出本群内战榜（隐私保护），暂不支持群内踩头对比。';
  if(gm?.user_id){rivalUserId=gm.user_id;rivalName=gm.display_name||'';}
  if(!rivalUserId){
   const mIds=[await hash(['group',event.recipient,mention.openid].join(':'))];
   if(mention.unionOpenid)mIds.unshift('u:'+await hash('union:'+mention.unionOpenid));
   const lnk=await qq154LookupLink(env.DB,mIds);
   if(lnk?.user_id){
    const optRow=await env.DB.prepare('SELECT opted_out FROM qq_group_members199 WHERE group_id=? AND user_id=?').bind(event.recipient,lnk.user_id).first();
    if(optRow?.opted_out)return '对方已退出本群内战榜（隐私保护），暂不支持群内踩头对比。';
    rivalUserId=lnk.user_id;
   }
  }
 }
 // 2. Fallback: match by name among group members
 if(!rivalUserId&&targetQuery){
  const qNorm=qq132Norm(targetQuery);
  const members=(await env.DB.prepare('SELECT user_id,display_name FROM qq_group_members199 WHERE group_id=? AND opted_out=0 AND user_id IS NOT NULL ORDER BY last_seen_at DESC LIMIT 60').bind(event.recipient).all()).results||[];
  const hit=members.find(m=>m.user_id!==mePlayer.user_id&&(qq132Norm(m.display_name).includes(qNorm)||qNorm.includes(qq132Norm(m.display_name))));
  if(hit){rivalUserId=hit.user_id;rivalName=hit.display_name||'';}
 }
 if(!rivalUserId)return '未找到要对比的群友。用法：踩头 @群友 [等级，如 14+] 或「踩头 群友昵称 14+」（对方需先绑定大肥鹅且未退群榜）。';
 if(String(rivalUserId)===String(mePlayer.user_id))return '不能和自己踩头哦～请 @ 一位其他群友！';
 const rivalPlayer=await qq199LoadPlayerByUserId(env,rivalUserId);
 if(!rivalPlayer)return '对方已绑定账号但尚未同步成绩。';

 const catalog=await queryCatalogFor(region,version,env);
 const charts=qq132Charts(catalog.songs||[]);
 const scope=ratingScope(region,version);
 const myRows=qq132PlayerRows(charts,mePlayer,scope.version);
 const rvRows=qq132PlayerRows(charts,rivalPlayer,scope.version);
 const myMet=qq199ComputePlayerMetrics(myRows,scope);
 const rvMet=qq199ComputePlayerMetrics(rvRows,scope);

 const rvMap=new Map(rvRows.filter(r=>r.played&&Number.isInteger(r.score)).map(r=>[chartKey(r),r]));
 let wins=0,ties=0,losses=0;
 const winList=[],closeLossList=[];
 for(const mr of myRows){
  if(!mr.played||!Number.isInteger(mr.score))continue;
  if(filterLevel&&String(mr.level||'')!==filterLevel)continue;
  const rr=rvMap.get(chartKey(mr));
  if(!rr)continue;
  const diff=mr.score-rr.score;
  if(diff>0){wins++;winList.push({title:mr.title,diffIndex:mr.level_index,diff,my:mr.score,rv:rr.score});}
  else if(diff<0){losses++;closeLossList.push({title:mr.title,diffIndex:mr.level_index,diff,my:mr.score,rv:rr.score});}
  else ties++;
 }
 winList.sort((a,b)=>b.diff-a.diff);
 closeLossList.sort((a,b)=>Math.abs(a.diff)-Math.abs(b.diff));
 const myNm=String(mePlayer.data?.player?.name||'你').slice(0,18);
 const rvNm=String(rivalPlayer.data?.player?.name||rivalName||'对手').slice(0,18);
 const rtDelta=myMet.rating-rvMet.rating;
 const opDelta=myMet.op-rvMet.op;
 const out=[
  `⚔️ 群内踩头决斗 · ${myNm} VS ${rvNm}${filterLevel?`（LV ${filterLevel}）`:''}`,
  `• Rating：${fixed(myMet.rating,2)} vs ${fixed(rvMet.rating,2)}（${rtDelta>=0?'+':''}${qq199OpFmt(rtDelta,2)}）`,
  `• 玩家 OP：${qq199OpFmt(myMet.op,2)} vs ${qq199OpFmt(rvMet.op,2)}（${opDelta>=0?'+':''}${qq199OpFmt(opDelta,2)}）`,
  `• 共同游玩 ${wins+ties+losses} 谱：🏆 胜 ${wins} ｜ 🤝 平 ${ties} ｜ 💀 负 ${losses}`
 ];
 if(winList.length){
  out.push('🔥 踩头高光（领先最多）：');
  for(const w of winList.slice(0,3))out.push(`  +${w.diff.toLocaleString()} · ${w.title} [${QQ132_DIFFS[w.diffIndex]}]`);
 }
 if(closeLossList.length){
  out.push('💢 险败复仇（最容易翻盘）：');
  for(const l of closeLossList.slice(0,3))out.push(`  ${l.diff.toLocaleString()} · ${l.title} [${QQ132_DIFFS[l.diffIndex]}]`);
 }
 return out.join('\n');
}
async function qq199HandleGroupGuessRank(env,event){
 if(!event.group)return '「群猜歌榜」仅适用于 QQ 群聊。';
 const week=qq199WeekKeyUTC8();
 const rows=(await env.DB.prepare('SELECT display_name,guess_wins,guess_points FROM qq_group_members199 WHERE group_id=? AND opted_out=0 AND guess_week=? AND guess_wins>0 ORDER BY guess_points DESC, guess_wins DESC LIMIT 12').bind(event.recipient,week).all()).results||[];
 if(!rows.length)return `🎲 本群猜歌周榜（${week}）暂无记录，发「看谱猜歌 / 曲绘猜歌 / wordle」抢答上榜吧！`;
 const medals=['🥇','🥈','🥉'];
 return [
  `🎲 本群猜歌周榜（${week}）`,
  ...rows.map((r,i)=>`${medals[i]||`${i+1}.`} ${r.display_name||'群友'} · ${r.guess_wins} 胜 · ${r.guess_points} 分`)
 ].join('\n');
}

let qq244PenguinWardrobeCache=null;
const QQ244_PENGUIN_SLOTS=[
 {key:'wear',label:'服装',en:'WEAR',def:1100001},
 {key:'head',label:'头饰',en:'HEAD',def:1200001},
 {key:'face',label:'脸部',en:'FACE',def:1300001},
 {key:'skin',label:'鞋套',en:'SKIN',def:1400001},
 {key:'item',label:'手持',en:'ITEM',def:1500001},
 {key:'front',label:'前景',en:'FRONT',def:1600001},
 {key:'back',label:'背景',en:'BACK',def:1700001}
];
async function qq244LoadPenguinWardrobe(env){
 if(qq244PenguinWardrobeCache)return qq244PenguinWardrobeCache;
 try{
  const r2=typeof getR2RuntimeAsset223==='function'?getR2RuntimeAsset223('penguin-wardrobe244'):null;
  if(r2?.bytes){
   qq244PenguinWardrobeCache=JSON.parse(new TextDecoder().decode(r2.bytes));
   return qq244PenguinWardrobeCache;
  }
  const asset=typeof ASSETS==='object'&&ASSETS?ASSETS['penguin-wardrobe244']:null;
  if(asset?.assetKey&&env?.ASSETS){
   const res=await env.ASSETS.fetch(new Request(qq132Origin(env)+'/_bundled/'+asset.assetKey));
   if(res.ok){qq244PenguinWardrobeCache=await res.json();return qq244PenguinWardrobeCache;}
  }
  if(asset?.b64){
   const bin=atob(asset.b64);
   const bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   qq244PenguinWardrobeCache=JSON.parse(new TextDecoder().decode(bytes));
   return qq244PenguinWardrobeCache;
  }
 }catch{}
 return null;
}
function qq244PickRandomPenguin(wardrobe){
 const items=Array.isArray(wardrobe?.items)?wardrobe.items:[];
 const defaults=wardrobe?.defaults||{};
 const rand=new Uint32Array(QQ244_PENGUIN_SLOTS.length);
 crypto.getRandomValues(rand);
 const outfit={},parts=[];
 QQ244_PENGUIN_SLOTS.forEach((slot,idx)=>{
  const defId=Number(defaults[slot.key]||slot.def);
  const allInSlot=items.filter(it=>it&&it.slot===slot.key&&Number.isFinite(Number(it.id)));
  const nonDef=allInSlot.filter(it=>Number(it.id)!==defId&&!it.def);
  const pool=nonDef.length?nonDef:allInSlot;
  const picked=pool.length?pool[rand[idx]%pool.length]:{id:defId,name:'ノーマル'};
  const id=Number(picked.id)||defId;
  outfit[slot.key]=id;
  parts.push({key:slot.key,label:slot.label,en:slot.en,id,name:String(picked.name||('#'+id))});
 });
 return {outfit,parts};
}

async function qq132Command(env,event,{name,input,sheetCount=null},ctx=null){
 if(event.group)await qq199TouchGroupMember(env,event).catch(()=>{});
 if(typeof annual231RecordQqCommand==='function'&&name&&!['help','status','page','upload_score'].includes(name)){
  const aJob=(async()=>{
   const link=await qq154LookupLinkMemo(env.DB,event).catch(()=>null);
   if(link?.user_id)await annual231RecordQqCommand(env,link.user_id,name);
  })().catch(()=>{});
  if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(aJob);
 }
 if(name==='sign_in')return qqSignInHandle(env,event);
 if(name==='group_config')return qq197HandleGroupConfig(env,event,input);
 if(name==='group_rank_opt')return qq199HandleGroupOpt(env,event,input);
 if(name==='group_rank')return qq199HandleGroupRank(env,event,input,false);
 if(name==='group_op_rank')return qq199HandleGroupRank(env,event,input,true);
 if(name==='group_song')return qq199HandleGroupSong(env,event,input);
 if(name==='group_h2h')return qq199HandleGroupH2H(env,event,input);
 if(name==='group_guess_rank')return qq199HandleGroupGuessRank(env,event);
 const groupCfg197=event.group?await qq197LoadGroupCfg(env,event.recipient,event):null;
 if(groupCfg197?.dmLongImages)event.dmLongImages=true;
 if(name==='help'){
  const opts=qq132Options(input);
  return qq149ImageResult({kind:'help',group:Boolean(event.group),region:opts.region||'cn',version:opts.version||24527,...(opts.theme?{theme:opts.theme}:{})});
 }
 if(name==='random_penguin'){
  const opts=qq132Options(input);
  let theme=opts.theme||'';
  if(!theme&&input&&typeof QQ151_THEME_MAP==='object'){
   for(const tok of String(input).trim().split(/\s+/)){
    const k=tok.toLowerCase();
    if(Object.hasOwn(QQ151_THEME_MAP,k)){theme=QQ151_THEME_MAP[k];break;}
   }
  }
  const wardrobe=await qq244LoadPenguinWardrobe(env);
  if(!wardrobe||!Array.isArray(wardrobe.items)||!wardrobe.items.length){
   return '企鹅换装目录暂未就绪，请稍后再试。';
  }
  const {outfit,parts}=qq244PickRandomPenguin(wardrobe);
  return qq149ImageResult({
   kind:'random-penguin',
   outfit,
   parts,
   region:opts.region||'cn',
   version:opts.version||24527,
   ...(theme?{theme}:{})
  });
 }
 if(name==='challenge_board')return challengeBoardCommand(env,event,input);
 if(name==='status')return '大肥鹅已连接 · '+BUILD_INFO.version;
 if(name.startsWith('game_')){
  if(groupCfg197?.gamesDisabled){
   if(event.passiveGroup)return null;
   return '本群已关闭群内猜歌小游戏（群主/管理员可发送「群设置 猜歌 开」重新开启）。';
  }
  return qq169HandleGameCommand(env,event,{name,input});
 }
 if(['bind','unbind','link'].includes(name))return qq132Binding(env,event,{name,input});
 if(['source','merge_source','unmerge_source'].includes(name))return qq157HandleSourceCommand(env,event,{name,input});
 if(name==='pref_deleted')return qq313HandleDeletedPrefCommand(env,event,input);
 if(name==='sync')return qqSyncHandle(env,event,input,ctx);
 if(name==='upload_score'||name==='undo_score')return qq231HandleScoreUpload(env,event,input,name==='undo_score',ctx);
 if(name==='page')return '请发送完整指令如「鸟率 15 2页」。';
 if((name==='b50'||name==='mixed_b50'||name==='fitted_b50')&&sheetCount!==null){
  if(!Number.isInteger(sheetCount)||sheetCount<1||sheetCount>200){
   return '自定义分表数量支持 B1–B200（例如 b20 / b30 / b40 / b100 / b200 / 混合b50 / 拟合b50），最高支持 B200。';
  }
 }
 if(name==='version_trophy'||name==='version_trophy_legend'||name==='version_trophy_tribute'||name==='version_trophy_spirit'){
  const fixedTier=name==='version_trophy_legend'?'Legend':name==='version_trophy_tribute'?'Tribute':name==='version_trophy_spirit'?'Spirit':null;
  const parsed=qq164ParseVersionTrophy(input,fixedTier);
  if(!parsed){
   return '用法 · 版本称号 <版本> [Legend/Tribute/Spirit] [紫/红/黄/绿/全难度] [国服/日服]\n例如：版本称号 origin ｜ 版本称号 verse tribute ｜ legend sun plus ｜ spirit 失乐园';
  }
  if(parsed.ver.version>25000){
   return `目前版本称号进度支持 ORIGIN ～ VERSE（国服）、ORIGIN ～ X-VERSE-X（国际服）与 ORIGIN ～ MATE（日服），暂不含 ${parsed.ver.label}。`;
  }
  if(parsed.ver.version===25000&&parsed.region==='intl')return 'MATE 版本称号目前仅开放日服进度，请使用「版本称号 mate 日服」。';
  const player=await qq132Player(env,event,parsed.sourceSpec,{metaOnly:true});
  const sourceRegion=player?.data?.jsonCatalog||player?.data?.meta?.jsonCatalog;
  let targetRegion=parsed.region||(player?.site?.fixed?player.site.base:parseLibraryRegion164(sourceRegion).base);
  if(parsed.ver.version===25000&&!parsed.region)targetRegion='jp';
  if(parsed.ver.version>=24000&&targetRegion==='cn'){
   if(parsed.region==='cn')return `国服版本称号进度目前仅开放至 VERSE；查询 ${parsed.ver.label} 称号进度请改为日服（例如「版本称号 ${parsed.ver.label.toLowerCase()} 日服」）。`;
   targetRegion='jp';
  }
  const constVer=defaultConstantVersion(targetRegion);
  const regDisp=targetRegion==='cn'?'国服':targetRegion==='intl'?'国际服':'日服';
  const diffTxt=parsed.viewDiff==='all'?'全难度':QQ132_DIFFS[Number(parsed.viewDiff)||3];
  return qq149ImageResult({
   kind:'version-trophy',
   trophyVersionName:parsed.trophyVersionName,
   trophyTier:parsed.trophyTier,
   songVersion:parsed.ver.version,
   viewDiff:parsed.viewDiff,
   region:targetRegion,
   version:constVer,
   sourceId:String(player?.id||''),
   ...(player?.mergeStrategy?{mergeStrategy:player.mergeStrategy,mergeSourceIds:player.mergeSourceIds,...(player.manualOf?{manualOf:player.manualOf}:{})}:{}),
   note:`${regDisp} · ${diffTxt} · 按等级分类`+(player?.sourceNote?' · '+player.sourceNote:''),
   ...(parsed.theme?{theme:parsed.theme}:{})
  },player?._reqMemo?{reqMemo:player._reqMemo}:null);
 }
 if(name==='song'||name==='version_songs'){
  const verHit=qq153MatchSongVersion(input,name==='version_songs');
  if(verHit){
   const targetRegion=verHit.region||'jp';
   const constVer=verHit.ver.version>=25000?verHit.ver.version:24500;
   const dTag=qq153DiffTag(verHit.difficulties);
   return qq149ImageResult({
    kind:'version-songs',
    songVersion:verHit.ver.version,
    songVersionName:verHit.ver.label,
    region:targetRegion,
    version:constVer,
    difficulties:verHit.difficulties,
    difficulty:verHit.difficulties?verHit.difficulties[0]:null,
    sourceId:'',
    note:(targetRegion==='cn'?'国服':'日服全曲')+' · '+(QQ132_VERSION_DISPLAY151[constVer]||'X-VERSE-X')+' 定数/等级'+(dTag?' · '+dTag:''),
    ...(verHit.theme?{theme:verHit.theme}:{})
   });
  }
  if(name==='version_songs'){
   return '用法 · 查歌 origin / 查歌 crystal plus / 查歌 x-verse（支持全部 CHUNITHM 版本，按 X-VERSE-X 等级分类出图）';
  }
 }
 const isMixedCmd=name==='mixed_b50';
 const isFittedCmd=name==='fitted_b50';
 // v209: Clean position-independent extraction of theme/source/region/CN-version flags for custom sheets (fixes fb/fitted_b50 region & theme drift!).
 let comboFlagStr209='',comboBody209='';
 if(name==='combo'||isFittedCmd){
  const toks=String(input||'').trim().split(/\s+/).filter(Boolean);
  const flagToks=[],bodyToks=[];
  const regFlagRe=/^(?:国服\+删除曲|国服含删除曲|国服曲库|国服定数|国服|国库|cn_all|cnall|cn曲库|cn|日服\+删除曲|日服含删除曲|日服曲库|日服定数|日服全曲|日服|日库|jp_all|jpall|jp曲库|jp|国际服\+删除曲|国际服含删除曲|国际服曲库|国际服|海外服|intl_all|intlall|intl|international|含删除曲|\+删除曲|不含删除曲|排除删除曲|-删除曲|无删除曲)$/i;
  const verFlagRe=isFittedCmd
   ?/^(?:中二节奏2027|2027|cn2027|中二节奏2026|2026|cn2026|mate)$/i
   :/^(?:中二节奏2027|2027|cn2027|中二节奏2026|2026|cn2026)$/i;
  for(let i=0;i<toks.length;i++){
   const w=toks[i],u=w.toUpperCase();
   const thM=w.match(/^(?:主题|theme)[:：=]?(.+)$/i);
   if(thM&&Object.hasOwn(QQ151_THEME_MAP,thM[1].toLowerCase())){flagToks.push(w);continue;}
   if((w==='主题'||u==='THEME')&&toks[i+1]&&Object.hasOwn(QQ151_THEME_MAP,toks[i+1].toLowerCase())){flagToks.push(w,toks[i+1]);i++;continue;}
   if(/^(?:数据源|源|source|src)[:：=].+$/i.test(w)){flagToks.push(w);continue;}
   if((w==='数据源'||w==='源'||u==='SOURCE'||u==='SRC')&&toks[i+1]){flagToks.push(w,toks[i+1]);i++;continue;}
   if(regFlagRe.test(w)||verFlagRe.test(w)){flagToks.push(w);continue;}
   // Keep fitted sheet difficulty sets out of the free-text creator search.
   if(isFittedCmd&&qq153ParseDifficulties(w)){flagToks.push(w);continue;}
   bodyToks.push(w);
  }
  comboFlagStr209=flagToks.join(' ');
  comboBody209=bodyToks.join(' ');
 }
 const options=qq132Options(
  (name==='combo'||isFittedCmd)?comboFlagStr209:input,
  {allowMixed:name==='b50'||isMixedCmd,allowRateVendors:Object.hasOwn(QQ153_RATE_METRICS,name)}
 );
 const {difficulties,page,positional}=options;
 const publicSong=name==='song'||name==='chart';
 const difficulty=options.difficulty??(name==='chart'?3:null);
 const personal=['op','category','scores','fitted_scores','score','b50','mixed_b50','fitted_b50','old30','combo'].includes(name);
 const personalImageOnly=personal&&name!=='score';
 let player=personal?await qq132Player(env,event,options.sourceSpec,{metaOnly:personalImageOnly}):null;
 let sourceRegion=player?.data?.jsonCatalog||player?.data?.meta?.jsonCatalog;
 // v209 + v256: Strictly prevent CN arcade players (lxns/fish/direct, including merged CN arcade sources)
 // from drifting to JP OR re-reading megabyte s.payload on personal image cache hits!
 // For untagged JSON/CSV or mixed merged sources, memoize detectedJp189 with full invalidation dimensions:
 // primaryId, mergeStrategy, exact participating sources (id + synced_at + _scoreRevision), catalogRev, fittedRev & scheduleEpoch.
 let detectedJp189=false;
 const isPureCnArcade209=Boolean(
  player&&(
   player._allCnArcade===true||
   (['lxns','fish','direct'].includes(player.provider)&&(player.sourceTag||player.source_tag||'cn_arcade')==='cn_arcade'&&!player.mergeStrategy)
  )
 );
 const jpDetectCache256=(globalThis.__qq256DetectedJpCache=globalThis.__qq256DetectedJpCache||new Map());
 const catRev256=(typeof r2CatalogCacheRev223==='function'?r2CatalogCacheRev223():'')||(typeof BUILD_INFO==='object'?BUILD_INFO?.catalogDataHashes?.['catalog-24000']:'')||'';
 const fitRev256=(typeof fittedConstantsRevToken188==='function'?fittedConstantsRevToken188():'')||(typeof BUILD_INFO==='object'?BUILD_INFO?.fittedRevision||'static':'static');
 const epoch256=releaseEpoch('cn');
 const jpDetectKey256=player
  ?[
   player.id,
   player.mergeStrategy||'single',
   player._detectSourcesSig||`${player.id}:${player.synced_at||0}:${player.pref?._scoreRevision||0}`,
   catRev256,
   fitRev256,
   epoch256
  ].join('|')
  :'';
 // What the player chose on the website comes before what the scores look like, and a command before both.
 const site=player?.site,siteRegion=site?.fixed?site.base:null;
 const needsJpDetect256=Boolean(!options.region&&!siteRegion&&!isPureCnArcade209&&!['jp','jp_all','intl','intl_all','cn_all'].includes(sourceRegion)&&player);
 if(needsJpDetect256&&jpDetectKey256&&jpDetectCache256.has(jpDetectKey256)){
  detectedJp189=Boolean(jpDetectCache256.get(jpDetectKey256));
 }else{
  if(personalImageOnly&&needsJpDetect256&&!Array.isArray(player.data?.scores)){
   // Rare fallback: untagged JSON/CSV or mixed merged source needs scores once per key for JP auto-detection
   player=await qq132Player(env,event,options.sourceSpec,{metaOnly:false});
   sourceRegion=player?.data?.jsonCatalog||player?.data?.meta?.jsonCatalog;
  }
  if(needsJpDetect256&&!['jp','jp_all','intl','intl_all','cn_all'].includes(sourceRegion)&&Array.isArray(player.data?.scores)&&player.data.scores.length){
   if(!globalThis.__qqCnSongIds189){
    globalThis.__qqCnSongIds189=new Set((CATALOG?.songs||[]).map(s=>Number(s.id)));
   }
   if(!globalThis.__qqDelSongIds206){
    globalThis.__qqDelSongIds206=new Set((DELETED_SONGS_JP?.songs||[]).map(s=>Number(s.id)));
   }
   if(!globalThis.__qqCnDelSongIds209){
    globalThis.__qqCnDelSongIds209=new Set((typeof REGION_AVAILABILITY164==='object'&&Array.isArray(REGION_AVAILABILITY164?.cnDeletedIds)?REGION_AVAILABILITY164.cnDeletedIds:[]).map(Number));
   }
   const cnSet=globalThis.__qqCnSongIds189,delSet206=globalThis.__qqDelSongIds206,cnDelSet209=globalThis.__qqCnDelSongIds209;
   const fitData344=typeof fittedConstantsData188==='function'?fittedConstantsData188():null;
   const jacketFiles344=typeof JACKET_INDEX==='object'&&JACKET_INDEX?.files?JACKET_INDEX.files:null;
   const jpHits=player.data.scores.filter(r=>{
    if(!r||!(r.level_index>=0&&r.level_index<5&&r.id>0&&r.id<8000))return false;
    const sid=Number(r.id);
    if(cnSet.has(sid)||delSet206.has(sid)||cnDelSet209.has(sid))return false;
    const key=sid+':'+r.level_index;
    const regMask=fitData344?.regions?.[key];
    if(Number.isInteger(regMask))return Boolean((regMask&2)&&!(regMask&1));
    if(jacketFiles344&&Object.hasOwn(jacketFiles344,String(sid)))return true;
    return Boolean(typeof fittedConstantEntry188==='function'&&fittedConstantEntry188(sid,r.level_index));
   }).length;
   if(jpHits>=3)detectedJp189=true;
   if(jpDetectKey256){
    if(jpDetectCache256.size>=1024){const oldest=jpDetectCache256.keys().next().value;if(oldest!==undefined)jpDetectCache256.delete(oldest);}
    jpDetectCache256.set(jpDetectKey256,detectedJp189);
   }
  }
 }
 const explicitCnVer209=!options.region&&(options.version===24527||options.version===23026);
 const explicitMate189=isFittedCmd&&!options.region&&(options.version===25000||options.version===25500);
 const rawRegion=options.region||(explicitCnVer209?'cn':explicitMate189?'jp':siteRegion?siteRegion:['jp','jp_all','intl','intl_all','cn_all'].includes(sourceRegion)?sourceRegion:detectedJp189?'jp':'cn');
 const rawRegParsed=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(rawRegion):{base:rawRegion==='cn'||rawRegion==='cn_all'?'cn':'jp',includeDeleted:rawRegion.endsWith('_all'),label:rawRegion==='cn'?'国服':'日服'};
 const userDefaultDel313=personal&&qq313ResolveUserIncludeDeleted(player?.userPrefs);
 const finalIncludeDel313=options.excludeDeleted?false:(options.includeDeleted||rawRegParsed.includeDeleted||userDefaultDel313);
 const region=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(rawRegParsed.base,finalIncludeDel313):(finalIncludeDel313?(rawRegParsed.base+'_all'):rawRegParsed.base);
 const regParsed=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region):{base:rawRegParsed.base,includeDeleted:finalIncludeDel313,label:rawRegParsed.base==='cn'?'国服':'日服'};
 // Fitted constants outside the Chinese version are only kept for the newest one, as on the website.
 const comboIsFitted209=name==='combo'&&/(?:拟合定数|拟合|nhb|fit)/i.test(comboBody209),fitted=isFittedCmd||comboIsFitted209||name==='fitted_scores'||Boolean(options.fittedMode);
 const version=options.version||(fitted&&regParsed.base!=='cn'?defaultConstantVersion(regParsed.base):qqSiteVersion(site,regParsed.base));
 const regDisplay=regParsed.label;
 const scope=regDisplay+' · '+(options.versionName||QQ132_VERSION_DISPLAY151[version]||(regParsed.base==='cn'?'中二节奏2027':regParsed.base==='intl'?'MATE':'MATE PLUS'))+(player?.sourceNote?' · '+player.sourceNote:'');
 const arg=positional.join(' '),level=positional[0]||'';
 const diffTag=qq153DiffTag(difficulties);
 const imageSpec={
  region,version,difficulty,difficulties,
  ...(options.versionName?{versionName:options.versionName}:{}),
  sourceId:String(player?.id||''),
  ...(player?.mergeStrategy?{mergeStrategy:player.mergeStrategy,mergeSourceIds:player.mergeSourceIds,...(player.manualOf?{manualOf:player.manualOf}:{})}:{}),
  note:scope,
  ...(options.theme?{theme:options.theme}:{})
 };
 const fittedScopeMode209=(name==='fitted_constants'||name==='fitted_scores')
  ?(options.fittedMode||(options.rateScopeExplicit?(options.rateScope==='local'?'site':options.rateScope==='external'?'ext':'hyb'):'hyb'))
  :(options.fittedMode||'');
 if(name==='const_auto'){
  const rng183=qq183ParseConstRange(positional,false);
  name=(rng183||fittedScopeMode209)?'constants':(/^(?:[1-9]|1[0-6])\.\d$/.test(level)?'constant':'constants');
 }
 if(name==='constants'||name==='fitted_constants'){
  const cr183=qq183ParseConstRange(positional,true);
  if(cr183?.error)return cr183.error;
  const weOnly209=Boolean(fittedScopeMode209)&&Array.isArray(difficulties)&&difficulties.length===1&&difficulties[0]===5;
  if(weOnly209){
   const weLevel209=positional.find(w=>qq132Level.test(w))||'';
   if(positional.length&&!(cr183&&positional.length===1)&&!(weLevel209&&positional.length===1))return '用法 · 拟合ds we / 拟合ds we 15 / 拟合ds we 15.0-15.2（支持 站内/站外/混合 · 日服/国服）';
   const fitLabel209=typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedScopeMode209,true):fittedScopeMode209;
   const weRange209=cr183?' · 定数 '+cr183.tag:(weLevel209?' · 定数 '+weLevel209:'');
   return qq149ImageResult({...imageSpec,kind:'constants',level:'WE',weOnly:true,...(weLevel209?{weLevel:weLevel209}:{}),...(cr183?{weConstRange:cr183}:{}),fittedMode:fittedScopeMode209,
    note:regDisplay+' · 拟合定数('+fitLabel209+') · WORLD\'S END'+weRange209});
  }
  if(!cr183&&!qq132Level.test(level))return fittedScopeMode209?'用法 · 拟合ds 15 / 拟合定数表 14+ / ds 15.0-15.2 拟合（支持 站内/站外/混合 · mas+ult · 日服/国服）':'用法 · ds 14+ / ds 15.0-15.2 / 定数表 15.0-15.2（支持 mas+ult / 日服 / 国服 / 拟合）';
  const baseVer=typeof canonicalConstantVersion151==='function'?canonicalConstantVersion151(version):version;
  const historical=!fittedScopeMode209&&baseVer<24500&&version!==23026&&version!==24527;
  const fitLabel209=fittedScopeMode209?(typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedScopeMode209,true):fittedScopeMode209):'';
  const baseNote=fittedScopeMode209?(regDisplay+' · 拟合定数('+fitLabel209+')'):(historical?'日服 · '+(options.versionName||QQ132_VERSION_DISPLAY151[version]):scope);
  return qq149ImageResult({...imageSpec,kind:'constants',level:cr183?'const-range':level,...(cr183?{constRange:cr183}:{}),...(fittedScopeMode209?{fittedMode:fittedScopeMode209}:{}),...(options.noGroup?{grouping:'none'}:{}),
   region:historical?'jp':region,note:baseNote+(diffTag?' · '+diffTag:'')+(options.noGroup?' · 不分组':'')});
 }
 const imageExtra255=player?._reqMemo?{reqMemo:player._reqMemo}:null;
 if(name==='old30'){
  return qq149ImageResult({...imageSpec,kind:'b50',mode:'old30',sheetCount:30},imageExtra255);
 }
 if(isFittedCmd){
  const cnt=sheetCount??50;
  const rawBody=comboBody209.replace(/(?:^|\s+)\d+页$/,'').trim();
  const trailingEd=options.rateScopeExplicit?(options.rateScope==='local'?'站内':options.rateScope==='external'?'站外':'混合'):'';
  const bodyWithEd=[rawBody,trailingEd].filter(Boolean).join(' ').trim();
  const hasExplicitEdition=/(?:站内|站外|混合|合并|local|site|ext|hyb)/i.test(bodyWithEd);
  const fitPrefix=hasExplicitEdition?'拟合 ':'拟合混合 ';
  const command=(fitPrefix+bodyWithEd).trim()+' b'+cnt;
  const fitRegion206=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(regParsed.base,true):(regParsed.base==='cn'?'cn_all':regParsed.base==='intl'?'intl_all':'jp_all');
  return qq149ImageResult({...imageSpec,region:fitRegion206,kind:'combo',fittedB50:true,sheetCount:cnt,command},imageExtra255);
 }
 if(name==='b50'||isMixedCmd||name==='combo'){
  const wantMixed=isMixedCmd||(name==='b50'&&options.mixed);
  if(wantMixed){
   const cnt=sheetCount??50;
   const extra=[difficulties?.length?qq153DiffTag(difficulties):'',arg].filter(Boolean).join(' ').trim();
   if(!extra&&(cnt===50||cnt===30)){
    return qq149ImageResult({...imageSpec,kind:'b50',mixed:true,sheetCount:cnt,mode:cnt===30?'mixed30':'mixed50'},imageExtra255);
   }
   const command=extra?(extra+' b'+cnt):('b'+cnt);
   return qq149ImageResult({...imageSpec,kind:'combo',mixed:true,sheetCount:cnt,command},imageExtra255);
  }
  if(name==='b50'&&sheetCount!==null){
   const extra=[difficulties?.length?qq153DiffTag(difficulties):'',arg].filter(Boolean).join(' ').trim();
   if(!extra){
    return qq149ImageResult({...imageSpec,kind:'combo',command:'b'+sheetCount,sheetCount,customLimit:sheetCount},imageExtra255);
   }
   const command=extra+' b'+sheetCount;
   return qq149ImageResult({...imageSpec,kind:'combo',command,sheetCount,customLimit:sheetCount},imageExtra255);
  }
  const command=name==='combo'?comboBody209.replace(/(?:^|\s+)\d+页$/,'').trim():
   (difficulties?.length?qq153DiffTag(difficulties)+' '+arg:arg).trim();
  if(name==='combo'&&!command)return '用法 · fb AJ50 或 fb 倒挂（支持 分表 / fb，曲数最高支持 200 首）';
  if(name==='combo'){
   const overB=command.match(/(?:^|[\s\u4e00-\u9fff])b(\d{1,4})(?=$|\s)/i)||command.match(/(\d{1,4})\s*首(?=$|\s)/)||command.match(/(?:ajc|aj|fc|sssp|sss\+?|ssp|ss\+?|sp|s\+?|寸|名刀|纯鸟)(\d{1,4})\s*$/i);
   if(overB){
    const reqN=Number(overB[1]);
    if(!Number.isInteger(reqN)||reqN<1||reqN>200){
     return '自定义分表数量支持 B1–B200（例如 b20 / b30 / b40 / b100 / b200），最高支持 B200。';
    }
   }
  }
  const comboRegion209=comboIsFitted209?(typeof composeLibraryRegion164==='function'?composeLibraryRegion164(regParsed.base,true):(regParsed.base==='cn'?'cn_all':regParsed.base==='intl'?'intl_all':'jp_all')):region;
  return qq149ImageResult({...imageSpec,region:comboRegion209,kind:command?'combo':'b50',command},imageExtra255);
 }
 if(name==='scores'||name==='fitted_scores'){
  const opContribOnly213=positional.some(w=>/^(?:仅?计入op|op构成|op谱面|op)$/i.test(w));
  const cleanPos213=opContribOnly213?positional.filter(w=>!/^(?:仅?计入op|op构成|op谱面|op)$/i.test(w)):positional;
  const level213=cleanPos213[0]||'';
  const cr183=qq183ParseConstRange(cleanPos213,true);
  if(cr183?.error)return cr183.error;
  if(!cr183&&!qq132Level.test(level213))return fittedScopeMode209?'用法 · 拟合fs 14+ / 拟合分数列表 15 / fs 15.0-15.2 拟合（支持 站内/站外/混合 · 已游玩 · mas+ult）':'用法 · fs 12+ / fs 15.0-15.2 / fs 15.0-15.2 op（支持 已游玩 / 全部 / mas+ult / 拟合 / 仅计入op / asc 升序）';
  const playedOnly=options.playedOnly===true;
  const fitLabel209=fittedScopeMode209?(typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedScopeMode209,true):fittedScopeMode209):'';
  return qq149ImageResult({...imageSpec,kind:'level',level:cr183?'const-range':level213,...(cr183?{constRange:cr183}:{}),...(fittedScopeMode209?{fittedMode:fittedScopeMode209}:{}),...(opContribOnly213?{opContribOnly:true}:{}),...(options.noGroup?{grouping:'none'}:{}),ascending:options.ascending,playedOnly,
   note:scope+(opContribOnly213?' · 仅计入 OP':'')+(fitLabel209?` · 拟合(${fitLabel209})`:'')+(diffTag?' · '+diffTag:'')+(playedOnly?' · 仅已游玩':'')+(options.noGroup?' · 不分组':'')},imageExtra255);
 }
 if(name==='op'||name==='category'){
  const groupWords=['等级','乐曲种类','种类','分类','曲风','版本','定数','细定数','全定数'];
  const grpToken=positional.find(w=>groupWords.includes(w))||'';
  const nonGrpTokens=positional.filter(w=>w!==grpToken);
  const opRange213=qq183ParseConstRange(nonGrpTokens,true);
  if(opRange213?.error)return opRange213.error;
  if(opRange213){
   return qq149ImageResult({...imageSpec,kind:'op',level:'',constRange:opRange213,exactConst:true,full:options.full,
    note:scope+(options.full?' · 全体全谱面':' · 玩家 OP 构成')},imageExtra255);
  }
  const lvToken=positional.find(w=>qq132Level.test(w))||'';
  const extraTokens=positional.filter(w=>w!==lvToken&&w!==grpToken);
  if(extraTokens.length){
   return '用法 · op / op 14+ / op 14.5-15.2 / op 等级 / op 乐曲种类 / op 版本（加「全谱」切全体难度全谱面模式）';
  }
  // Specific level (e.g. "op 14+", "op 14+ 细定数", "op 定数 14+", "分类OP 定数 14+") -> level exact-constant OP!
  if(lvToken){
   const exactConst=grpToken==='定数'||grpToken==='细定数';
   return qq149ImageResult({...imageSpec,kind:'op',level:lvToken,exactConst,full:options.full,
    note:scope+(options.full?' · 全体全谱面':'')},imageExtra255);
  }
  // Explicit category grouping or bare "分类OP" (defaults to 等级, NEVER defaults to all-constants or full-chart)
  if(name==='category'||grpToken){
   const rawGrp=grpToken||'等级';
   const grouping=(rawGrp==='细定数'||rawGrp==='全定数')?'定数':(['曲风','种类','分类'].includes(rawGrp)?'乐曲种类':rawGrp);
   return qq149ImageResult({...imageSpec,kind:'category',grouping,full:options.full,
    note:scope+(options.full?' · 全体全谱面':'')},imageExtra255);
  }
  return qq149ImageResult({...imageSpec,kind:'op',level:'',full:options.full,
   note:scope+(options.full?' · 全体全谱面':'')},imageExtra255);
 }
 const cat=await queryCatalogFor(region,version,env);
 const allowDeleted=String(region||'').endsWith('_all');
 const songs=cat.songs.filter(song=>!song.disabled&&(allowDeleted||!song.deleted)&&releaseVisible(song.release_date,'cn'));
 const charts=qq132Charts(songs,allowDeleted);
 const diffSet=difficulties?new Set(difficulties):null;
 const levelScope=charts.filter(chart=>(!level||chart.level===level)&&(!diffSet||diffSet.has(chart.level_index)));
 if(publicSong||name==='score'){
  const index=arg?await songAliases132(env):new Map();
  let found=qq132Search(songs,arg,index), lookupSpec=imageSpec, foundFromDeleted223=false;
  let traitDiffOverride231=null;
  // v231 Stage 2: Chart-trait reverse lookup (e.g. "cg 2000 原创", "cg 472 绿3", "cg 原创 紫14") when Stage 1 didn't exact-match a song
  if(publicSong&&input&&typeof qq231TryTraitSearch==='function'){
   const rawTrim231=String(input||'').trim();
   const hasStage1Exact=Boolean(arg&&found.length&&qq132ExactMatch(found[0],arg,index))||Boolean(rawTrim231&&qq132ExactMatch(qq132Search(songs,rawTrim231,index)[0],rawTrim231,index));
   if(!hasStage1Exact){
    const traitRes=await qq231TryTraitSearch(input,songs,env,lookupSpec,region,version);
    if(typeof traitRes==='string')return traitRes;
    if(traitRes&&traitRes.single&&traitRes.song){
     found=[traitRes.song];
     lookupSpec=traitRes.lookupSpec||lookupSpec;
     if(traitRes.difficulty!==null&&traitRes.difficulty!==undefined)traitDiffOverride231=traitRes.difficulty;
    }
   }
  }
  if(publicSong&&arg&&!options.region&&region==='cn'&&!qq132ExactMatch(found[0],arg,index)){
   const jpVersion=options.version||defaultConstantVersion('jp');
   const jpCatalog=await queryCatalogFor('jp',jpVersion,env);
   const matches=qq132Search(jpCatalog.songs.filter(song=>!song.disabled&&!song.deleted&&releaseVisible(song.release_date,'jp')),arg,index);
   if(matches.length&&(!found.length||qq132ExactMatch(matches[0],arg,index))){
    found=matches;
    lookupSpec={...imageSpec,region:'jp',version:jpVersion,note:'日服 · '+(QQ132_VERSION_DISPLAY151[jpVersion]||'MATE PLUS')};
   }
  }
  // v223: Fallback search across ALL deleted songs (CN/INTL/JP deleted archive) so cg/查歌/查分 always finds deleted songs!
  if(arg&&(!found.length||!qq132ExactMatch(found[0],arg,index))){
   const delVer=options.version||defaultConstantVersion('jp');
   const delCat=await queryCatalogFor('jp_all',delVer,env).catch(()=>null);
   const delPool=[];
   const delSeen=new Set();
   for(const s of [...(delCat?.deletedSongs||[]),...(delCat?.songs||[]).filter(x=>x.deleted),...(cat.deletedSongs||[])]){
    const sid=Number(s?.id);
    if(!Number.isFinite(sid)||delSeen.has(sid)||s.disabled)continue;
    delSeen.add(sid);
    delPool.push({...s,deleted:true});
   }
   const delMatches=qq132Search(delPool,arg,index);
   if(delMatches.length&&(!found.length||qq132ExactMatch(delMatches[0],arg,index))){
    found=delMatches;
    foundFromDeleted223=true;
    lookupSpec={...imageSpec,region:'jp_all',version:delVer,isDeletedSong:true,note:'已删除曲 · 历史档案'};
   }
  }
  if(!found.length)return arg?'找不到曲目。可尝试全名、别名、拼音、曲目编号，或查版本如「查歌 origin」。':'用法：'+(publicSong?'查歌 曲名，或查谱 曲名 EXP/MAS/ULT/WE':'查分 曲名 MAS');
  if(found.length>1&&!qq132ExactMatch(found[0],arg,index)){
   return qq132Page(lookupSpec.note+' · 匹配结果',found,page,song=>song.title+(song.deleted?' [已删除曲]':'')+'（编号 '+song.id+'）');
  }
  const song=found[0];
  const isDeletedSong=Boolean(song.deleted||foundFromDeleted223);
  if(publicSong){
   const effDiff=traitDiffOverride231!==null?traitDiffOverride231:difficulty;
   const diffChart=effDiff!==null&&effDiff<5?qq132Charts([song],allowDeleted||isDeletedSong).find(c=>c.level_index===effDiff):null;
   if(effDiff!==null){
    const sdvx=await qq152FindSdvxChart(song.id,effDiff,env);
    if(sdvx){
     const diffLabel=QQ132_DIFFS[effDiff]||'MASTER';
     const lvStr=effDiff===5?(sdvx.weInfo?.tag||'WE'):(diffChart?.level||'');
     const cStr=effDiff===5?'WE':(diffChart?qq132Const(diffChart):'');
     return qq149ImageResult({
      ...lookupSpec,
      kind:'song-chart',
      songId:song.id,
      songTitle:song.title,
      isDeletedSong,
      difficulty:effDiff,
      diffLabel,
      level:lvStr,
      constStr:cStr,
      sdvxFolder:sdvx.folder,
      sdvxId:sdvx.sid,
      diffKey:sdvx.diffKey,
      weId:sdvx.weId,
      weInfo:sdvx.weInfo
     });
    }
    const diffLabel=QQ132_DIFFS[effDiff]||'';
    const lvStr=diffChart?.level||'';
    const cStr=diffChart?qq132Const(diffChart):'';
    return qq149ImageResult({
     ...lookupSpec,
     kind:'song',
     songId:song.id,
     songTitle:song.title,
     isDeletedSong,
     difficulty:effDiff,
     diffLabel,
     level:lvStr,
     constStr:cStr,
     note:lookupSpec.note+(effDiff<2?' · 绿/黄谱面已展示曲目总览':' · 暂未收录该难度详细谱面，已展示总览')
    });
   }
   return qq149ImageResult({...lookupSpec,kind:'song',songId:song.id,songTitle:song.title,isDeletedSong});
  }
  const chosenPool=isDeletedSong?qq132Charts([song],true):charts;
  const chosen=chosenPool.filter(chart=>chart.id===song.id&&(!diffSet||diffSet.has(chart.level_index)));
  const details=player?qq132PlayerRows(chosen,player):chosen;
  return [(isDeletedSong?'已删除曲 · 历史档案':scope)+' · 《'+song.title+'》'+(isDeletedSong?' [已删除曲]':''),'曲目编号 '+song.id,...details.map(chart=>{
   const fc188=typeof fittedConstantEntry188==='function'?fittedConstantEntry188(Number(chart.weId||chart.id||song.id),chart.level_index,chart):null;
   const fitLbl188=fc188&&typeof fittedSourceLabel188==='function'?fittedSourceLabel188(fc188,true):'';
    const fitNote=fc188?(' · 拟合 '+fc188.hyb.toFixed(2)+' '+fitLbl188+(fc188.hasSite&&fc188.hasExt?('（站内'+fc188.site.toFixed(2)+'/站外'+fc188.ext.toFixed(2)+'）'):'')):'';
   return qq132DiffLabel(chart)+' '+chart.level+' · '+qq132Const(chart)+fitNote+(player?' · '+qq132FmtScore(chart.score)+' '+qq132Lamp(chart.lamp):'');
  }),...(!details.length?['当前版本没有该难度。']:[])].join('\n');
 }
 if(name==='random'){
  if(level&&!qq132Level.test(level))return '用法：随机 14 MAS（支持 mas+ult 多难度）';
  const pool=levelScope.filter(chart=>!chartOPLocked(chart,null,{ignoreDefaultLock:true}));
  if(!pool.length)return '当前范围暂无可抽取谱面。';
  const chart=pool[Math.floor(Math.random()*pool.length)];
  return scope+' · 抽选结果\n'+chart.title+' · '+qq132DiffLabel(chart)+' '+chart.level+' · '+qq132Const(chart);
 }
 if(name==='constant'){
  const query=Number(level);
  if(!/^(?:[1-9]|1[0-6])\.\d$/.test(level))return '用法 · 定数查歌 14.8（支持 mas+ult 多难度）';
  const table=charts.filter(chart=>chart.constant===query&&(!diffSet||diffSet.has(chart.level_index)))
   .sort((a,b)=>(b.constant??-1)-(a.constant??-1)||b.level_index-a.level_index||a.title.localeCompare(b.title,'ja'));
  return qq132Page(scope+' · '+level+(diffTag?' '+diffTag:''),table,page,chart=>qq132Const(chart)+' '+qq132DiffLabel(chart)+' '+chart.title,
   '定数查歌 '+input.replace(/\s+\d+页$/,''));
 }
 if(Object.hasOwn(QQ153_RATE_METRICS,name)){
  if(level&&!qq132Level.test(level)&&!QQ153_CONST_SINGLE.test(level)&&!QQ153_CONST_RANGE.test(level)){
   if(name==='adoption30')return '用法 · B30采用率 [等级或定数] [难度] [同分段] [升序]';
   return '用法 · sssp 14.9 / aj 14.8 同分段 / sssp 15 同分段 合并 / sssp 15 分段17.20 日服（默认合并站内+rec+support，可加 cs/cr/仅站内/仅站外；同分段按国服混合B30 ±0.05，默认仅站内，加「合并」合算站内+日服CS，加「日服 / 仅站外 / cs」查日服CS同分段；全难度默认，可选 mas/ult/exp/mas+ult）';
  }
  const adoption=name==='adoption30';
  if(adoption&&((options.rateScopeExplicit&&options.rateScope!=='local')||options.sourceExplicit))return 'B30采用率只统计本站样本，请去掉站外数据源或合并选项。';
  const wantBand=Boolean(options.sameBand||options.ratingBandSpec);
  let ratingBand=null;
  if(wantBand){
   const resolvedBand=await qq185ResolvePlayerBand(env,event,options);
   if(resolvedBand.error)return resolvedBand.error;
   ratingBand=resolvedBand.band;
  }
  const isExplicitJp=Boolean(options.region&&(typeof parseLibraryRegion164==='function'?parseLibraryRegion164(options.region).base==='jp':options.region==='jp'||options.region==='jp_all'));
  // Same-band defaults strictly to local site stats; 合并 or 日服/仅站外/cs requires explicit command!
  let rateScope=adoption?'local':options.rateScope||'merged';
  if(ratingBand&&!adoption){
   if(options.rateScopeExplicit)rateScope=options.rateScope;
   else if((options.sourceExplicit&&options.source==='chunisupport')||isExplicitJp)rateScope='external';
   else rateScope='local';
   if(rateScope==='external'&&!ratingBand.csBands.length){
    return `日服 ChuniSupport 同分段统计仅覆盖 Rating 15.0–17.7+，当前分段（${ratingBand.label}）暂无外部数据；去掉「日服/仅站外」可查站内同分段。`;
   }
  }
  const ranked=await qq132Rates(env,charts,name,options,ratingBand,rateScope);
  if(adoption&&!ranked.length)return '该范围暂无可公开的 B30 采用率，请检查等级或分段，样本更新期间可稍后重试。';
  const csOnly=Boolean(ratingBand)||name==='sp'||(options.sourceExplicit&&options.source==='chunisupport');
  const recOnly=!csOnly&&options.sourceExplicit&&options.source==='chunirec';
  const extVendor=ratingBand?'日服CS':(csOnly?'ChuniSupport':(recOnly?'chunirec':'rec+support'));
  const bandLabel=ratingBand?(ranked.effectiveBandLabel||ratingBand.label):'';
  const csTag=ratingBand?.csBands?.length
   ?(ratingBand.csBands.length===1?ratingBand.csBands[0]:(ratingBand.csBands[0]+'–'+ratingBand.csBands[ratingBand.csBands.length-1]))
   :'';
  const bandPrefix=bandLabel?(bandLabel+' '):'';
  const vendor=rateScope==='local'
   ?(bandPrefix+'仅站内')
   :rateScope==='external'
    ?(ratingBand
      ?(ratingBand.isPersonal?`拟合B50 ${((ratingBand.csBaseUnits??ratingBand.centerUnits)/100).toFixed(2)}→${extVendor}${csTag}`:`${bandPrefix}${extVendor}${csTag}`)
      :('仅站外·'+extVendor))
    :(ratingBand
      ?(ratingBand.csBands.length?`${bandPrefix}站内+${extVendor}${csTag}`:`${bandPrefix}仅站内(CS仅15.0+)`)
      :(ranked.hasLocalData?('站内+'+extVendor):extVendor));
  const meta=QQ153_RATE_METRICS[name];
  const isMultiDiff=Boolean(options.full||!difficulties||difficulties.length>1);
  const rateDiffLabel=options.full||!difficulties?'全难度':(difficulties.length>1?qq153DiffTag(difficulties):QQ132_DIFFS[difficulty]);
  const shortDiff=['BAS','ADV','EXP','MAS','ULT'];
  const titlePrefix=[level||'全部',rateDiffLabel,meta.label+'率'].filter(Boolean).join(' ');
  return qq132Page(scope+' · '+titlePrefix+(options.ascending?'(升序)':'')+' · '+vendor,ranked,page,
   chart=>{
    const badgeParts=[];
    if(isMultiDiff)badgeParts.push(shortDiff[chart.level_index]);
    if(!QQ153_CONST_SINGLE.test(level))badgeParts.push(qq132Const(chart));
    const cBadge=badgeParts.length?(' ['+badgeParts.join(' ')+']'):'';
    return chart.title+cBadge+' '+chart.rate.toFixed(1)+'%（'+chart.count+'/'+chart.players+'人）';
   },meta.cmd+' '+input.replace(/\s+\d+页$/,''));
 }
 return '发送「帮助」查看指令。';
}
