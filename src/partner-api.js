// DeepChuni v220 · Partner gateway for NoneBot / NapCat (OneBot) bots.
// Reuses the official QQ bot command parser, bindings, games and image renderer.
// Auth: Cloudflare Secret PARTNER_BOTS = {"botId":{"token":"...","allowGroups":["..."]}}
const QQ220_RATE=new Map();

function qq220Config(env,botId){
 if(!env?.PARTNER_BOTS)return null;
 try{
  const parsed=typeof env.PARTNER_BOTS==='string'?JSON.parse(env.PARTNER_BOTS):env.PARTNER_BOTS;
  const item=parsed&&typeof parsed==='object'?(Array.isArray(parsed)?parsed.find(x=>String(x?.botId||x?.id||'')===botId):parsed[botId]):null;
  if(!item)return null;
  const token=String(item.token||item.secret||'').trim();
  if(!token)return null;
  return {botId,token,allowGroups:Array.isArray(item.allowGroups)?item.allowGroups.map(String):null,allowPrivate:item.allowPrivate!==false};
 }catch{return null;}
}
function qq220TokenOk(expected,provided){
 const a=String(expected||''),b=String(provided||'');
 if(!a||a.length!==b.length)return false;
 let diff=0;
 for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 return diff===0;
}
function qq220RateOk(botId,userId,groupId){
 const now=Date.now(),win=60000;
 const userKey=botId+':u:'+userId,groupKey=groupId?botId+':g:'+groupId:'';
 const hit=QQ220_RATE.get(userKey);
 if(!hit||hit.reset<=now)QQ220_RATE.set(userKey,{n:1,reset:now+win});
 else if(++hit.n>30)return false;
 if(groupKey){
  const gh=QQ220_RATE.get(groupKey);
  if(!gh||gh.reset<=now)QQ220_RATE.set(groupKey,{n:1,reset:now+win});
  else if(++gh.n>120)return false;
 }
 if(QQ220_RATE.size>4000)for(const [key,val] of QQ220_RATE)if(val.reset<=now)QQ220_RATE.delete(key);
 return true;
}
function qq220CleanText(value){
 return String(value??'').replace(/^(?:\s*(?:<@!?[^<>]{1,128}>|@[^\s@]{1,64}))+/,'').normalize('NFKC').trim().slice(0,500);
}
function qq220InternalEvent(body,botId){
 const group=body.messageType==='group'||body.message_type==='group'||body.groupId!=null||body.group_id!=null;
 const groupId=group?String(body.groupId??body.group_id??'').trim():'';
 const userId=String(body.userId??body.user_id??body.qq??'').trim();
 const rawMessage=qq220CleanText(body.message??body.text??body.raw_message??'');
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(userId))throw new AppError('userId 无效',400,'PARTNER_USER');
 if(group&&!groupId)throw new AppError('groupId 必填',400,'PARTNER_GROUP');
 if(group&&groupId.length>128)throw new AppError('groupId 过长',400,'PARTNER_GROUP');
 const atMe=body.atMe===true||body.at_me===true||body.mentioned===true;
 const role=String(body.role||body.memberRole||body.member_role||'').trim().toLowerCase();
 const messageId=String(body.messageId??body.message_id??'').trim().slice(0,128)||(Date.now()+'-'+Math.random().toString(36).slice(2,8));
 const peers=(Array.isArray(body.mentions)?body.mentions:[]).map(m=>{
  const id=String(m?.userId??m?.user_id??m?.id??m?.qq??'').trim();
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(id))return null;
  return {openid:id,unionOpenid:'napcat:'+id,username:String(m?.nickname??m?.name??'').trim().slice(0,40)};
 }).filter(Boolean);
 const mentions=group?[...peers,...(atMe?[]:[{is_you:true}])]:peers;
 return {
  botId,
  event:{recipient:group?groupId:userId,sender:userId,unionOpenid:'napcat:'+userId,group,passiveGroup:group&&!atMe,memberRole:role,dmTargetOpenid:userId,mentions,messageId,botAppId:botId,isPrimaryBot:false,content:rawMessage},
  group,groupId,userId,message:rawMessage,atMe
 };
}
async function qq220ImageUrl(env,image){
 const origin=qq132Origin(env);
 if(image.constantFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq150ConstantKey(image.constantFile),image.bytes,{httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total||'')}});
  return origin+'/api/qq-bot/constant-image/'+image.constantFile;
 }
 if(image.helpFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(QQ152_HELP_PREFIX+image.helpFile,image.bytes,{httpMetadata:{contentType:image.contentType}});
  return origin+'/api/qq-bot/help-image/'+image.helpFile;
 }
 if(image.versionFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq153VersionKey(image.versionFile),image.bytes,{httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total||'')}});
  return origin+'/api/qq-bot/version-image/'+image.versionFile;
 }
 if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂不可用',503,'PARTNER_STORAGE');
 if(!image.bytes?.byteLength)throw new AppError('图片渲染失败',502,'PARTNER_RENDER');
 const digest=qq132Hex(new Uint8Array(await crypto.subtle.digest('SHA-256',image.bytes)));
 const filename=digest+(image.contentType==='image/jpeg'?'.jpg':'.png');
 await env.SOCIAL_IMAGES.put('qqbot/'+filename,image.bytes,{httpMetadata:{contentType:image.contentType}});
 return origin+'/api/qq-bot/image/'+filename;
}
async function qq220PartnerEvent(request,env){
 if(!env?.DB)return json({error:'服务暂不可用'},503,{'Cache-Control':'no-store'});
 const rawLength=Number(request.headers.get('Content-Length')||0);
 if(rawLength>32768)return json({error:'请求过大'},413,{'Cache-Control':'no-store'});
 let body;
 try{body=await request.json();}catch{return json({error:'JSON 无效'},400,{'Cache-Control':'no-store'});}
 const botId=String(body?.botId??body?.bot_id??'').trim();
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(botId))return json({error:'botId 无效'},400,{'Cache-Control':'no-store'});
 const cfg=qq220Config(env,botId);
 if(!cfg)return json({error:'合作方机器人未配置'},401,{'Cache-Control':'no-store'});
 const provided=String(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'').trim()||String(request.headers.get('X-Partner-Token')||'').trim();
 if(!qq220TokenOk(cfg.token,provided))return json({error:'合作方 token 无效'},401,{'Cache-Control':'no-store'});
 let built;
 try{built=qq220InternalEvent(body,botId);}catch(error){return json({error:error.message},error.status||400,{'Cache-Control':'no-store'});}
 const {event,group,groupId,userId,message,atMe}=built;
 if(cfg.allowGroups&&group&&!cfg.allowGroups.includes(groupId))return json({error:'该群未授权'},403,{'Cache-Control':'no-store'});
 if(!group&&cfg.allowPrivate===false)return json({error:'暂不开放私聊'},403,{'Cache-Control':'no-store'});
 if(!qq220RateOk(botId,userId,groupId))return json({error:'请求过于频繁，请稍后再试'},429,{'Cache-Control':'no-store'});
 let command=null;
 if(group&&!atMe){
  const parsed=qq195ParseGroupFull(event,botId);
  command=parsed.command;
 }else{
  command=qq132Parse(message);
 }
 if(!command)return json({reply:[],botId},200,{'Cache-Control':'no-store'});
 // Dedupe one reply per OneBot message id (D1-backed across isolates).
 try{
  const receipt=await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_receipts132(id,expires_at) VALUES(?,?)')
   .bind(await hash('partner:'+botId+':'+(group?groupId:userId)+':'+event.messageId),Date.now()+600000).run();
  if(!receipt.meta.changes)return json({reply:[],botId,cached:true},200,{'Cache-Control':'no-store'});
 }catch{}
 let result;
 try{result=await qq132Command(env,event,command);}
 catch(error){
  result=error instanceof AppError?error.message:'暂时无法查询，请稍后再试。';
  console.warn('Partner command failed','bot=*'+botId.slice(-4),command.name,error instanceof AppError?error.code:'error');
 }
 if(result==null||result==='')return json({reply:[],botId},200,{'Cache-Control':'no-store'});
 if(typeof result==='object'&&result.__qq149Image&&result.spec){
  try{
   const image=await qq149Render(env,result.spec);
   const url=await qq220ImageUrl(env,image);
   const {content}=qq149Caption(result.spec);
   return json({reply:[...(content?[{type:'text',text:content}]:[]),{type:'image',url}],botId},200,{'Cache-Control':'no-store'});
  }catch(error){
   console.warn('Partner render failed','bot=*'+botId.slice(-4),error instanceof AppError?error.code:qq134ErrorKind(error));
   return json({reply:[{type:'text',text:'长图生成失败 · '+(error instanceof AppError?error.message:'请稍后重试')}],botId},200,{'Cache-Control':'no-store'});
  }
 }
 return json({reply:[{type:'text',text:String(result)}],botId},200,{'Cache-Control':'no-store'});
}
