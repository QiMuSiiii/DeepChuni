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
