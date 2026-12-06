// Public wishes and account-backed interactions. Private submissions never enter threads.
const WISH_AVATAR_ALIASES={'irodori-sd-01':'irodori-sd-03','irodori-sd-02':'irodori-sd-04'};
function wishAvatar(id){const value=WISH_AVATAR_ALIASES[id]||id;return avatarById.has(value)?value:'avatar-blue-whale-reference';}
function wishAnonName(id,fallback){
 if(id===DEFAULT_AVATAR_ID||id?.startsWith('irodori-sd-'))return avatarById.get(wishAvatar(id))?.name||fallback||'匿名玩家';
 return fallback||'匿名玩家';
}
function wishAnonymousIdentity96(input){
 const requested=input.anon_avatar_id;
 let avatar;
 if(requested==null||requested===''||requested==='random'){
  const pool=AVATAR_CATALOG.avatars;
  avatar=pool[crypto.getRandomValues(new Uint32Array(1))[0]%pool.length].id;
 }else{
  if(typeof requested!=='string'||!avatarById.has(requested))throw new AppError('请从角色库中选择匿名角色');
  avatar=requested;
 }
 return {avatar,username:avatarById.get(avatar)?.name||'匿名玩家'};
}
function wishPage(url){const value=url.searchParams.get('page')||'1';if(!/^[1-9]\d{0,5}$/.test(value))throw new AppError('页码不正确');return Number(value);}
function wishText(value,max){if(typeof value!=='string'||!value.trim())throw new AppError('先写点内容吧');const content=value.trim();if([...content].length>max)throw new AppError('请控制在 '+max+' 字以内');return content;}
async function wishRate(request,env,action,userId,limit){
 const key=await hash('wish76:'+action+':'+(userId||request.headers.get('CF-Connecting-IP')||'guest')),now=Date.now(),expires=now+900000;
 await env.DB.prepare('INSERT INTO auth_attempts(attempt_key,count,expires_at) VALUES(?,1,?) ON CONFLICT(attempt_key) DO UPDATE SET count=CASE WHEN expires_at<? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<? THEN excluded.expires_at ELSE expires_at END').bind(key,expires,now,now).run();
 if((await env.DB.prepare('SELECT count FROM auth_attempts WHERE attempt_key=?').bind(key).first()).count>limit)throw new AppError('发送得有点快，稍后再试吧',429,'RATE_LIMIT');
}
async function wishUserAvatar(env,userId){
 const source=await env.DB.prepare('SELECT preferences FROM sources WHERE user_id=? ORDER BY synced_at DESC LIMIT 1').bind(userId).first();
 try{return wishAvatar(JSON.parse(source?.preferences||'{}').avatar);}catch{return 'avatar-blue-whale-reference';}
}
async function publicWish(env,id){const row=await env.DB.prepare('SELECT id FROM feedbacks WHERE id=? AND is_public=1').bind(id).first();if(!row)throw new AppError('这条公开心愿不存在或已被移除',404);return row;}
async function wishCounts(env,id,userId){return await env.DB.prepare('SELECT (SELECT COUNT(*) FROM feedback_likes WHERE feedback_id=?) AS likes,(SELECT COUNT(*) FROM feedback_comments WHERE feedback_id=?) AS comments,EXISTS(SELECT 1 FROM feedback_likes WHERE feedback_id=? AND user_id=?) AS liked').bind(id,id,id,userId||'').first();}
async function wishesAPI(request,env,url){
 const path=url.pathname,method=request.method;
 if(path==='/api/feedback'&&method==='POST'){
  requireDB(env);const b=await body(request),content=wishText(b.content,2000),user=await session(request,env,false);
  const identity=wishAnonymousIdentity96(b);await wishRate(request,env,'post',user?.id,10);
  const row=await env.DB.prepare('INSERT INTO feedbacks(user_id,username,content,is_public,is_anonymous,anon_avatar_id,anon_avatar_name,created_at,client_ip) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id').bind(user?.id||null,user?.display_name||user?.username||'访客',content,b.is_public?1:0,b.is_anonymous?1:0,identity.avatar,identity.username,new Date().toISOString(),request.headers.get('CF-Connecting-IP')||'').first();
  return json({success:true,id:row.id,message:b.is_public?'心愿已发布，大家可以点赞和评论啦':'已送达，只有站点管理员能看到这条留言'});
 }
 if(path==='/api/feedbacks'&&method==='GET'){
  const mine=url.searchParams.get('mine')==='1';
  if(!env.DB){if(mine)requireDB(env);return json({feedbacks:[],total:0,page:1,pages:1,canInteract:false});}
  const user=await session(request,env,mine),where=mine?'f.user_id=?':'f.is_public=1',args=mine?[user.id]:[];
  const total=(await env.DB.prepare('SELECT COUNT(*) AS n FROM feedbacks f WHERE '+where).bind(...args).first()).n,size=20,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(wishPage(url),pages);
  const rows=await env.DB.prepare('SELECT f.id,f.user_id AS owner_id,f.username,f.content,f.is_public,f.is_anonymous,f.anon_avatar_id,f.anon_avatar_name,f.created_at,(SELECT COUNT(*) FROM feedback_likes l WHERE l.feedback_id=f.id) AS likes,(SELECT COUNT(*) FROM feedback_comments c WHERE c.feedback_id=f.id) AS comments,EXISTS(SELECT 1 FROM feedback_likes l WHERE l.feedback_id=f.id AND l.user_id=?) AS liked FROM feedbacks f WHERE '+where+' ORDER BY f.id DESC LIMIT ? OFFSET ?').bind(user?.id||'',...args,size,(page-1)*size).all();
  const feedbacks=(rows.results||[]).map(r=>({id:r.id,username:r.is_anonymous?wishAnonName(r.anon_avatar_id,r.anon_avatar_name):r.username,avatar:r.is_anonymous?wishAvatar(r.anon_avatar_id):'avatar-blue-whale-reference',content:r.content,isAnonymous:!!r.is_anonymous,isPublic:!!r.is_public,mine:!!user&&r.owner_id===user.id,createdAt:r.created_at,likes:r.likes,comments:r.comments,liked:!!r.liked}));
  return json({feedbacks,total,page,pages,canInteract:!!user});
 }
 const ownWish=/^\/api\/feedbacks\/([1-9]\d{0,12})$/.exec(path);
 if(ownWish){
  if(method!=='DELETE')return json({error:'暂不支持这个操作'},405);
  requireDB(env);const user=await session(request,env),result=await env.DB.prepare('DELETE FROM feedbacks WHERE id=? AND user_id=?').bind(Number(ownWish[1]),user.id).run();
  if(!result.meta.changes)throw new AppError('心愿不存在，或不属于当前账号',404);
  return json({success:true});
 }
 const match=/^\/api\/feedbacks\/([1-9]\d{0,12})\/(like|comments)(?:\/([1-9]\d{0,12}|anonymous))?$/.exec(path);
 if(!match)return null;
 requireDB(env);const id=Number(match[1]),kind=match[2],anonymousPath=match[3]==='anonymous',commentId=match[3]&&!anonymousPath?Number(match[3]):null;
 await publicWish(env,id);
 if(anonymousPath&&(kind!=='comments'||method!=='POST'))return json({error:'暂不支持这个操作'},405);
 if(kind==='like'&&!commentId&&method==='PUT'){
  const user=await session(request,env),b=await body(request);if(typeof b.liked!=='boolean')throw new AppError('点赞状态不正确');
  await wishRate(request,env,'like',user.id,120);
  if(b.liked)await env.DB.prepare('INSERT OR IGNORE INTO feedback_likes(feedback_id,user_id,created_at) SELECT id,?,? FROM feedbacks WHERE id=? AND is_public=1').bind(user.id,new Date().toISOString(),id).run();
  else await env.DB.prepare('DELETE FROM feedback_likes WHERE feedback_id=? AND user_id=?').bind(id,user.id).run();
  const counts=await wishCounts(env,id,user.id);return json({...counts,liked:!!counts.liked});
 }
 if(kind==='comments'&&!commentId&&method==='GET'){
  const user=await session(request,env,false),size=20,total=(await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback_comments WHERE feedback_id=?').bind(id).first()).n,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(wishPage(url),pages);
  const rows=await env.DB.prepare('SELECT id,user_id,username,avatar_id,content,created_at FROM feedback_comments WHERE feedback_id=? ORDER BY id ASC LIMIT ? OFFSET ?').bind(id,size,(page-1)*size).all();
  return json({comments:(rows.results||[]).map(r=>({id:r.id,username:r.username,avatar:wishAvatar(r.avatar_id),content:r.content,createdAt:r.created_at,mine:!!user&&r.user_id===user.id})),total,page,pages,canInteract:!!user});
 }
 if(kind==='comments'&&!commentId&&method==='POST'){
  const user=await session(request,env),b=await body(request),content=wishText(b.content,500);
  await wishRate(request,env,'comment',user.id,20);
  const identity=anonymousPath||b.is_anonymous?wishAnonymousIdentity96(b):{avatar:await wishUserAvatar(env,user.id),username:user.display_name||user.username};
  const row=await env.DB.prepare('INSERT INTO feedback_comments(feedback_id,user_id,username,avatar_id,content,created_at) SELECT id,?,?,?,?,? FROM feedbacks WHERE id=? AND is_public=1 RETURNING id').bind(user.id,identity.username,identity.avatar,content,new Date().toISOString(),id).first();
  if(!row)throw new AppError('这条心愿已被移除',404);
  return json({success:true,id:row.id,...await wishCounts(env,id,user.id)},201);
 }
 if(kind==='comments'&&commentId&&method==='DELETE'){
  const user=await session(request,env),r=await env.DB.prepare('DELETE FROM feedback_comments WHERE id=? AND feedback_id=? AND user_id=?').bind(commentId,id,user.id).run();
  if(!r.meta.changes)throw new AppError('评论不存在，或不属于当前账号',404);
  return json({success:true,...await wishCounts(env,id,user.id)});
 }
 return json({error:'暂不支持这个操作'},405);
}
