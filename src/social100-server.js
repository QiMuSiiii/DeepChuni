// Account-backed discussions. Image bytes live only in the private R2 binding.
const ANNOUNCEMENT_AUTHOR100='大肥鹅';
const ANNOUNCEMENT_AVATAR100='avatar-blue-whale-reference';
export function listBoundAdmins222(env){
 const list=[];
 if(env?.ADMIN_USER_ID&&env?.ADMIN_USERNAME){
  list.push({id:String(env.ADMIN_USER_ID).trim(),username:String(env.ADMIN_USERNAME).trim().toLowerCase()});
 }
 const rawExtra=env?.EXTRA_ADMIN_USERS;
 if(rawExtra){
  try{
   const parsed=typeof rawExtra==='string'?JSON.parse(rawExtra):rawExtra;
   for(const item of (Array.isArray(parsed)?parsed:[])){
    const id=String(item?.id||'').trim(),username=String(item?.username||'').trim().toLowerCase();
    if(id&&username&&!list.some(x=>x.id===id))list.push({id,username});
   }
  }catch{}
 }
 return list;
}
export function isBoundAdmin222(user,env){
 if(!user?.id||!user?.username)return false;
 const uid=String(user.id).trim(),uname=String(user.username).trim().toLowerCase();
 return listBoundAdmins222(env).some(a=>a.id===uid&&a.username===uname);
}
function socialAdmin100(user,env){return isBoundAdmin222(user,env);}
async function socialUser100(request,env,required=false,adminRoute=false){
 let user=await session(request,env,false);
 if(adminRoute&&!socialAdmin100(user,env)&&env.ADMIN_TOKEN){
  const bearer=request.headers.get('Authorization')?.replace(/^Bearer\s+/i,'')||'',cookieValue=request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_admin=([^;]+)/)?.[1]||'';
  const expected=await hash(env.ADMIN_TOKEN),given=bearer?await hash(bearer):cookieValue;
  if(given.length===expected.length){let difference=0;for(let i=0;i<given.length;i++)difference|=given.charCodeAt(i)^expected.charCodeAt(i);if(!difference)user=await env.DB.prepare('SELECT id,username,display_name,created_at FROM users WHERE id=? AND username=?').bind(env.ADMIN_USER_ID||'',env.ADMIN_USERNAME||'').first();}
 }
 if(required&&!user)throw new AppError('请先登录或注册后再操作',401,'LOGIN');return user;
}
function socialId100(value){const n=Number(value);if(!Number.isSafeInteger(n)||n<1)throw new AppError('内容编号无效');return n;}
function socialText100(value,max,imageIds=[]){if(typeof value!=='string')throw new AppError('内容格式无效');const text=value.trim();if([...text].length>max)throw new AppError('请控制在 '+max+' 字以内');if(!text&&!imageIds.length)throw new AppError('先写点内容或选择图片吧');return text||'[图片]';}
function socialRichText100(value,max,imageIds=[]){if(typeof value!=='string')throw new AppError('内容格式无效');const RT=globalThis.DeepRichText;const stored=RT?RT.toStorage(value):value.trim();const visible=RT?RT.visibleLength(stored):[...stored].length;if(visible>max)throw new AppError('请控制在 '+max+' 字以内');if([...stored].length>Math.max(max*12,4000))throw new AppError('排版内容过长');if(!stored&&!imageIds.length)throw new AppError('先写点内容或选择图片吧');return stored||'[图片]';}
function socialImageIds100(input){if(input==null)return [];if(!Array.isArray(input)||input.length>9||new Set(input).size!==input.length||input.some(x=>typeof x!=='string'||!/^[a-f0-9-]{36}$/.test(x)))throw new AppError('每条内容最多9张有效图片');return input;}
async function socialPost100(env,id,user,includeLike=false){
 const postId=socialId100(id);
 const query=includeLike&&user
  ?env.DB.prepare('SELECT f.*,EXISTS(SELECT 1 FROM feedback_likes l WHERE l.feedback_id=f.id AND l.user_id=?) liked FROM feedbacks f WHERE f.id=?').bind(user.id,postId)
  :env.DB.prepare('SELECT * FROM feedbacks WHERE id=?').bind(postId);
 const row=await query.first();
 if(!row||!row.is_public&&row.user_id!==user?.id&&!socialAdmin100(user,env))throw new AppError('内容不存在或无权查看',404,'NOT_FOUND');return row;
}
async function socialImageRows100(env,postId,commentId=null){return (await env.DB.prepare('SELECT id,width,height FROM social_images100 WHERE feedback_id=? AND '+(commentId==null?'comment_id IS NULL':'comment_id=?')+' AND ready=1 ORDER BY created_at,id').bind(...(commentId==null?[postId]:[postId,commentId])).all()).results||[];}
function socialPostView100(row,user,liked=false,images=[]){
 const announcement=row.kind==='announcement';
 const pinned=announcement&&row.status==='pinned';
 const customAnn=announcement&&Number(row.is_anonymous)===2;
 const username=announcement?(customAnn?(row.anon_avatar_name||ANNOUNCEMENT_AUTHOR100):ANNOUNCEMENT_AUTHOR100):row.is_anonymous?wishAnonName(row.anon_avatar_id,row.anon_avatar_name):row.username;
 const avatar=announcement?(customAnn?(row.anon_avatar_id||ANNOUNCEMENT_AVATAR100):ANNOUNCEMENT_AVATAR100):row.is_anonymous?wishAvatar(row.anon_avatar_id):ANNOUNCEMENT_AVATAR100;
 return {id:row.id,kind:row.kind||'wish',title:row.title||'',status:announcement?'pending':(row.status||'pending'),pinned,username,avatar,customPersona:customAnn,content:row.content,isAnonymous:!announcement&&!!row.is_anonymous,isAdmin:!!row.is_admin,isPublic:!!row.is_public,mine:!!user&&row.user_id===user.id,createdAt:row.created_at,announcedAt:row.announced_at,likes:row.like_count||0,comments:row.comment_count||0,imageCount:row.image_count||0,liked:!!liked,images};
}
async function resolveAnnouncementPersona222(b,user,env){
 const mode=String(b?.authorMode||'default').trim().toLowerCase();
 if(mode==='default')return {flag:0,name:ANNOUNCEMENT_AUTHOR100,avatar:ANNOUNCEMENT_AVATAR100};
 if(mode==='self'){
  const selfName=String(user?.display_name||user?.username||ANNOUNCEMENT_AUTHOR100).trim().slice(0,32)||ANNOUNCEMENT_AUTHOR100;
  const selfAvatar=user?.id?await wishUserAvatar(env,user.id):ANNOUNCEMENT_AVATAR100;
  return {flag:2,name:selfName,avatar:selfAvatar||ANNOUNCEMENT_AVATAR100};
 }
 const name=String(b?.authorName||'').trim().replace(/[\p{Cc}]/gu,'').slice(0,32)||(user?.display_name||user?.username||ANNOUNCEMENT_AUTHOR100);
 const rawAv=String(b?.authorAvatar||'').trim();
 const validAv=/^ann-avatar:[a-f0-9-]{36}$/.test(rawAv)?rawAv:wishAvatar(rawAv);
 return {flag:2,name,avatar:validAv||ANNOUNCEMENT_AVATAR100};
}
async function socialIdentity100(b,user,env,forcedAnonymous=false){const anonymous=forcedAnonymous||!!b.is_anonymous;return {...(anonymous?wishAnonymousIdentity96(b):{avatar:await wishUserAvatar(env,user.id),username:user.display_name||user.username}),anonymous,isAdmin:socialAdmin100(user,env)};}
async function socialClaimImages100(env,user,ids,token){
 if(!ids.length)return;
 const marks=ids.map(()=>'?').join(','),rows=(await env.DB.prepare('UPDATE social_images100 SET claim_token=?,claimed_at=? WHERE id IN ('+marks+') AND owner_id=? AND feedback_id IS NULL AND ready=1 AND (claim_token IS NULL OR claimed_at<?) RETURNING id').bind(token,Date.now(),...ids,user.id,Date.now()-600000).all()).results||[];
 if(rows.length!==ids.length){await socialReleaseImages100(env,token);throw new AppError('图片已使用、尚未上传成功或不属于当前账号',409);}
}
function socialReleaseImages100(env,token){return env.DB.prepare('UPDATE social_images100 SET claim_token=NULL,claimed_at=NULL WHERE claim_token=?').bind(token).run();}
function socialAttach100(env,user,token,postId=null,comment=false){
 const target=comment?'feedback_comments':'feedbacks';
 return env.DB.prepare('UPDATE social_images100 SET feedback_id='+(comment?'?':'(SELECT id FROM feedbacks WHERE submission_key=?)')+',comment_id='+(comment?'(SELECT id FROM feedback_comments WHERE submission_key=?)':'NULL')+',claim_token=NULL,claimed_at=NULL WHERE claim_token=? AND owner_id=? AND feedback_id IS NULL').bind(...(comment?[postId,token,token,user.id]:[token,token,user.id]));
}
function socialNoticeSQL100(env,{recipient,actor,postId,commentId=null,commentKey=null,eventKey,type}){
 return env.DB.prepare('INSERT OR IGNORE INTO notifications100(user_id,event_key,event_type,post_id,comment_id,actor_name,actor_avatar,is_admin,created_at) VALUES(?,?,?,?,'+(commentKey?'(SELECT id FROM feedback_comments WHERE submission_key=?)':'?')+',?,?,?,?)').bind(recipient,eventKey,type,postId,commentKey||commentId,actor.username,actor.avatar,actor.isAdmin?1:0,Date.now());
}
async function socialWritePost100(request,env,user,b,announcement=false,ctx=null){
 const ids=socialImageIds100(b.imageIds),content=socialRichText100(b.content,announcement?10000:2000,ids),title=announcement?socialText100(b.title,100):'';
 const identity=await socialIdentity100(b,user,env),key=crypto.randomUUID(),published=announcement?b.published!==false:!!b.is_public;
 const annPersona=announcement?await resolveAnnouncementPersona222(b,user,env):null;
 const wantPin=announcement&&published&&!!b.pinned;
 await wishRate(request,env,announcement?'announcement':'post',user.id,10);await socialClaimImages100(env,user,ids,key);
 const ops=[];
 if(wantPin)ops.push(env.DB.prepare("UPDATE feedbacks SET status='pending' WHERE kind='announcement' AND status='pinned'"));
 ops.push(env.DB.prepare('INSERT INTO feedbacks(user_id,username,content,is_public,is_anonymous,anon_avatar_id,anon_avatar_name,created_at,client_ip,kind,title,announced_at,is_admin,submission_key,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(user.id,user.display_name||user.username,content,published?1:0,announcement?annPersona.flag:(identity.anonymous?1:0),announcement?annPersona.avatar:identity.avatar,announcement?annPersona.name:identity.username,new Date().toISOString(),request.headers.get('CF-Connecting-IP')||'',announcement?'announcement':'wish',title,announcement&&published?Date.now():null,identity.isAdmin?1:0,key,wantPin?'pinned':'pending'));
 ops.push(socialAttach100(env,user,key));
 try{await env.DB.batch(ops);}catch(error){await socialReleaseImages100(env,key).catch(()=>{});throw error;}
 if(announcement)invalidateAnnouncementRevision142(request,env,ctx);
 const row=await env.DB.prepare('SELECT id FROM feedbacks WHERE submission_key=?').bind(key).first();return {success:true,id:row.id,pinned:wantPin,message:announcement?published?(wantPin?'公告已发布并置顶':'公告已发布'):'公告草稿已保存':published?'心愿已发布':'已送达，仅你和管理员可见'};
}
async function socialWriteComment100(request,env,user,post,b,forcedAnonymous=false){
 const ids=socialImageIds100(b.imageIds),content=socialRichText100(b.content,500,ids),identity=await socialIdentity100(b,user,env,forcedAnonymous),key=crypto.randomUUID();
 let parent=null;if(b.replyTo!=null){parent=await env.DB.prepare('SELECT id,user_id,username FROM feedback_comments WHERE id=? AND feedback_id=?').bind(socialId100(b.replyTo),post.id).first();if(!parent)throw new AppError('被回复的评论已不存在',404);}
 await wishRate(request,env,'comment',user.id,20);await socialClaimImages100(env,user,ids,key);
 const recipients=new Set([post.user_id,parent?.user_id,...(!post.is_public?listBoundAdmins222(env).map(a=>a.id):[])]);recipients.delete(user.id);recipients.delete(null);recipients.delete(undefined);
 const ops=[env.DB.prepare('INSERT INTO feedback_comments(feedback_id,user_id,username,avatar_id,content,created_at,reply_to,reply_name,is_admin,is_anonymous,submission_key) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(post.id,user.id,identity.username,identity.avatar,content,new Date().toISOString(),parent?.id||null,parent?.username||null,identity.isAdmin?1:0,identity.anonymous?1:0,key),socialAttach100(env,user,key,post.id,true)];
 for(const recipient of recipients)ops.push(socialNoticeSQL100(env,{recipient,actor:identity,postId:post.id,commentKey:key,eventKey:'comment:'+key+':'+recipient,type:parent&&recipient===parent.user_id?'reply':'comment'}));
 try{await env.DB.batch(ops);}catch(error){await socialReleaseImages100(env,key).catch(()=>{});throw error;}
 const row=await env.DB.prepare('SELECT id FROM feedback_comments WHERE submission_key=?').bind(key).first(),counts=await env.DB.prepare('SELECT like_count likes,comment_count comments FROM feedbacks WHERE id=?').bind(post.id).first();return {success:true,id:row.id,...counts};
}
async function socialThread100(env,post,user,url,admin=false){
 const size=20,total=post.comment_count||0,pages=Math.max(1,Math.ceil(total/size)),target=url.searchParams.get('target');let page=Math.min(wishPage(url),pages);
 if(target){const offset=await env.DB.prepare('SELECT COUNT(*) n FROM feedback_comments WHERE feedback_id=? AND id<=?').bind(post.id,socialId100(target)).first();page=Math.max(1,Math.ceil(offset.n/size));}
 const sql=admin
  ?'SELECT c.*,u.id AS real_user_id,u.username AS real_username,u.display_name AS real_display_name,EXISTS(SELECT 1 FROM comment_likes100 l WHERE l.comment_id=c.id AND l.user_id=?) liked FROM feedback_comments c LEFT JOIN users u ON u.id=c.user_id WHERE feedback_id=? ORDER BY id ASC LIMIT ? OFFSET ?'
  :'SELECT c.*,EXISTS(SELECT 1 FROM comment_likes100 l WHERE l.comment_id=c.id AND l.user_id=?) liked FROM feedback_comments c WHERE feedback_id=? ORDER BY id ASC LIMIT ? OFFSET ?';
 const rows=(await env.DB.prepare(sql).bind(user?.id||'',post.id,size,(page-1)*size).all()).results||[];
 const commentIds=rows.filter(row=>row.image_count>0).map(row=>row.id),images=commentIds.length?(await env.DB.prepare('SELECT id,width,height,comment_id FROM social_images100 WHERE feedback_id=? AND comment_id IN ('+commentIds.map(()=>'?').join(',')+') AND ready=1 ORDER BY created_at,id').bind(post.id,...commentIds).all()).results||[]:[];
 return {comments:rows.map(r=>({id:r.id,username:r.username,avatar:wishAvatar(r.avatar_id),content:r.content,createdAt:r.created_at,mine:r.user_id===user?.id,isAdmin:!!r.is_admin,isAnonymous:!!r.is_anonymous,replyTo:r.reply_to,replyName:r.reply_name,likes:r.like_count||0,liked:!!r.liked,images:images.filter(i=>i.comment_id===r.id).map(({id,width,height})=>({id,width,height})),...(admin&&r.real_user_id?{realUser:{id:r.real_user_id,username:r.real_username,displayName:r.real_display_name}}:{})})),total,page,pages,canInteract:!!user};
}
async function socialDelete100(env,post,commentId=null){
 if(commentId)await env.DB.prepare('DELETE FROM feedback_comments WHERE id=? AND feedback_id=?').bind(commentId,post.id).run();else await env.DB.prepare('DELETE FROM feedbacks WHERE id=?').bind(post.id).run();
 await socialCleanup100(env).catch(()=>{});return {success:true,...(commentId?await env.DB.prepare('SELECT like_count likes,comment_count comments FROM feedbacks WHERE id=?').bind(post.id).first():{})};
}
const socialKeys100=id=>['social100/'+id+'/full','social100/'+id+'/thumb'];
export async function socialCleanup100(env,drainAll=false){
 if(!env.SOCIAL_IMAGES)return 0;
 let cleaned=0;
 const maxBatches=drainAll?50:10;
 for(let pass=0;pass<maxBatches;pass++){
  const queue=(await env.DB.prepare('SELECT id FROM social_image_cleanup100 ORDER BY created_at LIMIT 20').all()).results||[];
  if(!queue.length)break;
  await env.SOCIAL_IMAGES.delete(queue.flatMap(r=>socialKeys100(r.id)));
  for(const {id}of queue){
   await env.DB.batch([
    env.DB.prepare('UPDATE social_image_usage100 SET bytes=MAX(0,bytes-COALESCE((SELECT bytes FROM social_image_cleanup100 WHERE id=?),0)) WHERE id=1').bind(id),
    env.DB.prepare('DELETE FROM social_image_cleanup100 WHERE id=?').bind(id)
   ]);
   cleaned++;
  }
  if(queue.length<20)break;
 }
 return cleaned;
}
// Strip JPEG EXIF/XMP/IPTC/Comment (APP1..APP15, COM) metadata segments before R2 persistence.
function stripJpegMetadata127(b){
 if(!(b instanceof Uint8Array)||b.length<4||b[0]!==255||b[1]!==216)return b;
 const chunks=[b.subarray(0,2)];let i=2,stripped=false;
 while(i+1<b.length){
  if(b[i]!==255)return b;
  const markerStart=i;
  while(i<b.length&&b[i]===255)i++;
  if(i>=b.length)break;
  const marker=b[i++];
  if(marker===217){chunks.push(b.subarray(markerStart,i));break;}
  if(marker===218){chunks.push(b.subarray(markerStart));break;}
  if(marker===1||(marker>=208&&marker<=215)){chunks.push(b.subarray(markerStart,i));continue;}
  if(i+2>b.length)return b;
  const size=(b[i]<<8)|b[i+1];
  if(size<2||i+size>b.length)return b;
  const segEnd=i+size;
  if((marker>=225&&marker<=239)||marker===254){stripped=true;}
  else chunks.push(b.subarray(markerStart,segEnd));
  i=segEnd;
 }
 if(!stripped)return b;
 const total=chunks.reduce((n,c)=>n+c.length,0),out=new Uint8Array(total);
 let off=0;for(const c of chunks){out.set(c,off);off+=c.length;}
 return out;
}
function socialBinaryImage100(base64,mime,max){
 if(typeof base64!=='string'||base64.length>Math.ceil(max/3)*4+4||!/^[A-Za-z0-9+/]*={0,2}$/.test(base64))throw new AppError('图片格式或大小不符合要求');
 let data;try{data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));}catch{throw new AppError('图片编码无效');}
 if(!data.length||data.byteLength>max)throw new AppError('图片超过上传大小限制',413);
 const b=data,le=(i,n)=>{let v=0;for(let k=0;k<n;k++)v+=b[i+k]*2**(8*k);return v;},be=(i,n)=>{let v=0;for(let k=0;k<n;k++)v=v*256+b[i+k];return v;},str=(i,n)=>String.fromCharCode(...b.slice(i,i+n));let actual='',width=0,height=0;
 if(b.length>=24&&str(1,3)==='PNG'&&b[0]===137&&str(12,4)==='IHDR'){actual='image/png';width=be(16,4);height=be(20,4);}
 else if(b.length>=30&&str(0,4)==='RIFF'&&str(8,4)==='WEBP'){
  actual='image/webp';const type=str(12,4);if(type==='VP8X'){width=le(24,3)+1;height=le(27,3)+1;}else if(type==='VP8 '&&str(23,3)==='\x9d\x01\x2a'){width=le(26,2)&16383;height=le(28,2)&16383;}else if(type==='VP8L'&&b[20]===47){width=1+b[21]+((b[22]&63)<<8);height=1+(b[22]>>6)+(b[23]<<2)+((b[24]&15)<<10);}
 }else if(b.length>10&&b[0]===255&&b[1]===216){actual='image/jpeg';let i=2;while(i+8<b.length){if(b[i++]!==255)break;while(b[i]===255)i++;const marker=b[i++];if(marker===216||marker===1||marker>=208&&marker<=215)continue;if(marker===217||marker===218)break;const size=be(i,2);if(size<2||i+size>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){height=be(i+3,2);width=be(i+5,2);break;}i+=size;}}
 if(actual!==mime||!width||!height||width>16384||height>16384||width*height>16777216)throw new AppError('仅支持有效的JPG、PNG、WebP图片，图片尺寸过大时请先缩小');
 if(actual==='image/jpeg')data=stripJpegMetadata127(data);
 return {data,width,height,mime:actual};
}
async function socialUpload100(request,env,user){
 if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂未就绪，请稍后重试',503);
 const b=await body(request,3300000);if(!Number.isFinite(b.sourceSize)||b.sourceSize<1||b.sourceSize>10*1024*1024)throw new AppError('原始图片须小于10MB',413);
 const image=socialBinaryImage100(b.data,b.mime,2*1024*1024),thumb=socialBinaryImage100(b.thumbnail,b.thumbMime,128*1024);if(thumb.width>768||thumb.height>768)throw new AppError('缩略图尺寸无效');
 await wishRate(request,env,'image',user.id,60);await socialCleanup100(env).catch(()=>{});
 // Only abandon unattached drafts; attached pictures are never removed by expiry.
 await env.DB.prepare('DELETE FROM social_images100 WHERE owner_id=? AND feedback_id IS NULL AND created_at<? AND (claim_token IS NULL OR claimed_at<?)').bind(user.id,Date.now()-86400000,Date.now()-600000).run();
 await socialCleanup100(env).catch(()=>{});
 const id=crypto.randomUUID(),size=image.data.byteLength+thumb.data.byteLength,limit=Number(env.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES)||5*1024**3;
 const reserved=await env.DB.prepare('INSERT INTO social_images100(id,owner_id,mime,thumb_mime,bytes,width,height,created_at) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT bytes FROM social_image_usage100 WHERE id=1)+?<=? RETURNING id').bind(id,user.id,image.mime,thumb.mime,size,image.width,image.height,Date.now(),size,limit).first();if(!reserved)throw new AppError('图片存储已达到容量保护上限，请联系管理员',507);
 const [fullKey,thumbKey]=socialKeys100(id);
 try{const writes=await Promise.allSettled([env.SOCIAL_IMAGES.put(fullKey,image.data,{httpMetadata:{contentType:image.mime}}),env.SOCIAL_IMAGES.put(thumbKey,thumb.data,{httpMetadata:{contentType:thumb.mime}})]);if(writes.some(r=>r.status==='rejected'))throw Error('R2 write failed');await env.DB.prepare('UPDATE social_images100 SET ready=1 WHERE id=? AND owner_id=?').bind(id,user.id).run();}
 catch(error){await env.DB.prepare('DELETE FROM social_images100 WHERE id=?').bind(id).run().catch(()=>{});await socialCleanup100(env).catch(()=>{});throw new AppError('图片上传失败，请重试',502);}
 return {id,width:image.width,height:image.height,bytes:size};
}
async function socialImageResponse100(request,env,id,url){
 const r=await env.DB.prepare('SELECT i.id,i.owner_id,i.mime,i.thumb_mime,i.bytes,i.ready,i.feedback_id,f.is_public,f.user_id,f.kind FROM social_images100 i LEFT JOIN feedbacks f ON f.id=i.feedback_id WHERE i.id=?').bind(id).first();
 if(!r?.ready||!env.SOCIAL_IMAGES)throw new AppError('图片不存在',404);
 if(!r.is_public){const user=await socialUser100(request,env,false,true);if(!user||!socialAdmin100(user,env)&&user.id!==(r.feedback_id?r.user_id:r.owner_id))throw new AppError('图片不存在或无权访问',404);}
 const size=url.searchParams.get('size');
 // Small announcement images can use the compressed full image within this transfer budget.
 const thumb=size==='thumb'||size==='preview'&&(r.kind!=='announcement'||r.bytes>384*1024);
 const object=await env.SOCIAL_IMAGES.get(socialKeys100(id)[thumb?1:0]);if(!object)throw new AppError('图片不存在',404);
 return new Response(object.body,{headers:{...security,'Content-Type':thumb?r.thumb_mime:r.mime,'Content-Disposition':'inline','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'}});
}
const PUBLIC_ANNOUNCEMENTS100="f.kind='announcement' AND f.is_public=1";
const announcementRevisions112=(globalThis.__dcAnnRevCache179||=new WeakMap());
const publicAnnouncementsCache179=(globalThis.__dcAnnListCache179||=new WeakMap());
const ANNOUNCEMENT_REV_TTL_MS142=15000;
const ANNOUNCEMENT_LIST_TTL_MS179=15000;
function invalidateAnnouncementRevision142(request,env,ctx){
 if(env?.DB){
  announcementRevisions112.delete(env.DB);
  publicAnnouncementsCache179.delete(env.DB);
 }
 const cache=globalThis.caches?.default;
 if(cache&&request?.url){
  const drop=cache.delete(new Request(new URL('/api/announcements/revision?edge=112',request.url))).catch(()=>{});
  ctx?.waitUntil?.(drop);
 }
}
function socialPublicAnnouncementsList179(env){
 const db=env?.DB;
 if(!db)return Promise.resolve([]);
 let entry=publicAnnouncementsCache179.get(db);
 if(entry&&entry.expires>Date.now())return entry.promise;
 entry={expires:Infinity,promise:null};
 entry.promise=db.prepare(`SELECT f.id,f.title,f.user_id,f.is_anonymous,f.anon_avatar_id,f.anon_avatar_name,f.created_at,f.announced_at,CASE WHEN f.status='pinned' THEN 1 ELSE 0 END AS is_pinned FROM feedbacks f WHERE ${PUBLIC_ANNOUNCEMENTS100} ORDER BY CASE WHEN f.status='pinned' THEN 0 ELSE 1 END,COALESCE(f.announced_at,0) DESC,f.id DESC`)
  .all()
  .then(({results})=>{
   entry.expires=Date.now()+ANNOUNCEMENT_LIST_TTL_MS179;
   return results||[];
  })
  .catch(error=>{publicAnnouncementsCache179.delete(db);throw error;});
 publicAnnouncementsCache179.set(db,entry);
 return entry.promise;
}
function socialAnnouncementRevision112(env){
 const db=env.DB;
 if(!db)return {revision:'0'};
 let entry=announcementRevisions112.get(db);
 if(entry&&entry.expires>Date.now())return entry.response;
 entry={expires:Infinity,response:null};
 entry.response=socialPublicAnnouncementsList179(env)
  .then(rows=>{
   entry.expires=Date.now()+ANNOUNCEMENT_REV_TTL_MS142;
   if(!rows.length)return {revision:'0'};
   let latest=rows[0],pinnedId=0;
   for(const r of rows){
    if(r.is_pinned&&!pinnedId)pinnedId=r.id;
    const ra=Number(r.announced_at||0),la=Number(latest.announced_at||0);
    if(ra>la||(ra===la&&r.id>latest.id))latest=r;
   }
   return {revision:`${latest.id}:${latest.announced_at??0}:p${pinnedId}:${rows.length}`};
  }).catch(error=>{announcementRevisions112.delete(db);throw error;});
 announcementRevisions112.set(db,entry);
 return entry.response;
}
async function socialAnnouncementSignal112(request,env,ctx){
 const cache=globalThis.caches?.default;
 const key=new Request(new URL('/api/announcements/revision?edge=112',request.url));
 let response=await cache?.match(key).catch(()=>null);
 if(!response){
  const data=await socialAnnouncementRevision112(env);
  response=Response.json(data,{headers:{'Cache-Control':'public, max-age=30, s-maxage=30'}});
  if(cache){const save=cache.put(key,response.clone()).catch(()=>{});ctx?.waitUntil(save);}
 }
 // Cloudflare can extend the browser TTL of a Cache API hit. Limit the TTL to the internal copy.
 return new Response(response.body,{headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','CDN-Cache-Control':'no-store'}});
}
const UNREAD_ANNOUNCEMENT100=`COALESCE(f.announced_at,1)>COALESCE(n.announcement_before,0) AND COALESCE(f.user_id,'')<>u.id
 AND NOT EXISTS(SELECT 1 FROM announcement_reads100 r WHERE r.user_id=u.id AND r.post_id=f.id AND r.announced_at>=COALESCE(f.announced_at,1))`;
async function socialNotificationStatus100(env,user,after=0){
 if(!user){
  const since=Number.isSafeInteger(after)&&after>=0?after:0;
  const rows=await socialPublicAnnouncementsList179(env);
  let n=0,latestAt=0;
  for(const r of rows){
   const ts=Number(r.announced_at||1);
   if(ts>since)n++;
   if(ts>latestAt)latestAt=ts;
  }
  const {revision}=await socialAnnouncementRevision112(env);
  return {mine:0,announcements:n,total:n,latestAnnouncementAt:latestAt,revision,guest:true,serverTime:Date.now()};
 }
 const [{revision},{mine,announcements}]=await Promise.all([socialAnnouncementRevision112(env),env.DB.prepare(`SELECT COALESCE(n.unread,0) mine,
  (SELECT COUNT(*) FROM feedbacks f WHERE ${PUBLIC_ANNOUNCEMENTS100} AND ${UNREAD_ANNOUNCEMENT100}) announcements
  FROM (SELECT ? AS id) u LEFT JOIN notification_state100 n ON n.user_id=u.id`).bind(user.id).first()]);
 return {mine,announcements,total:mine+announcements,revision,serverTime:Date.now()};
}
async function socialAnnouncementSummaries100(env,user,url){
 const requested=wishPage(url),size=20;
 const allRows=await socialPublicAnnouncementsList179(env);
 const total=allRows.length,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(requested,pages);
 const rows=allRows.slice((page-1)*size,page*size);
 let beforeAt=0;
 const readMap=new Map();
 if(user&&rows.length){
  const [stateRow,readsRes]=await Promise.all([
   env.DB.prepare('SELECT COALESCE(announcement_before,0) before_at FROM notification_state100 WHERE user_id=?').bind(user.id).first(),
   env.DB.prepare('SELECT post_id,announced_at FROM announcement_reads100 WHERE user_id=? AND post_id IN ('+rows.map(()=>'?').join(',')+')').bind(user.id,...rows.map(r=>r.id)).all()
  ]);
  beforeAt=Number(stateRow?.before_at||0);
  for(const rd of (readsRes?.results||[]))readMap.set(Number(rd.post_id),Number(rd.announced_at||0));
 }
 const feedbacks=rows.map(row=>{
  const ts=Number(row.announced_at||1);
  const unread=!!user&&String(row.user_id||'')!==String(user.id)&&ts>beforeAt&&!(readMap.has(Number(row.id))&&readMap.get(Number(row.id))>=ts);
  const customAnn=Number(row.is_anonymous)===2;
  return {id:row.id,title:row.title,username:customAnn?(row.anon_avatar_name||ANNOUNCEMENT_AUTHOR100):ANNOUNCEMENT_AUTHOR100,avatar:customAnn?(row.anon_avatar_id||ANNOUNCEMENT_AVATAR100):ANNOUNCEMENT_AVATAR100,
   createdAt:row.created_at,announcedAt:row.announced_at,pinned:!!row.is_pinned,unread};
 });
 return {feedbacks,total,page,pages,canInteract:!!user};
}
async function socialNotifications100(request,env,url,user){
 const method=request.method,path=url.pathname;
 if(path==='/api/notifications'&&method==='GET'){
  const page=wishPage(url),size=20;
  const {results}=await env.DB.prepare(`WITH totals AS (
   SELECT COUNT(*) total FROM notifications100 WHERE user_id=?
  ), items AS (
   SELECT n.id,n.event_type,n.actor_name,n.actor_avatar,n.is_admin,n.created_at,n.read_at,n.post_id,n.comment_id,
    f.title,f.kind,f.is_public,f.user_id owner FROM notifications100 n LEFT JOIN feedbacks f ON f.id=n.post_id
   WHERE n.user_id=? ORDER BY n.id DESC LIMIT ? OFFSET ?
  ) SELECT totals.total,items.* FROM totals LEFT JOIN items ON TRUE ORDER BY items.id DESC`)
   .bind(user.id,user.id,size,(page-1)*size).all();
  const total=results[0].total,rows=results.filter(row=>row.id!=null);
  return json({notifications:rows.map(r=>({id:r.id,type:r.event_type,actor:r.actor_name,avatar:wishAvatar(r.actor_avatar),isAdmin:!!r.is_admin,createdAt:r.created_at,read:!!r.read_at,postId:r.post_id,commentId:r.comment_id,kind:r.kind||'wish',title:r.is_public||r.owner===user.id||socialAdmin100(user,env)?r.title||'心愿讨论':'内容已移除',unavailable:!r.post_id||!r.is_public&&r.owner!==user.id&&!socialAdmin100(user,env)})),total,page,pages:Math.max(1,Math.ceil(total/size))});
 }
 if(path==='/api/notifications/read'&&method==='POST'){const b=await body(request);await env.DB.prepare('UPDATE notifications100 SET read_at=? WHERE id=? AND user_id=? AND read_at IS NULL').bind(Date.now(),socialId100(b.id),user.id).run();return json({success:true});}
 if(path==='/api/notifications/read-all'&&method==='POST'){
  const b=await body(request);if(!['mine','announcements','all'].includes(b.category))throw new AppError('通知分类无效');const ops=[];
  if(b.category!=='announcements')ops.push(env.DB.prepare('UPDATE notifications100 SET read_at=? WHERE user_id=? AND read_at IS NULL').bind(Date.now(),user.id));
  if(b.category!=='mine')ops.push(env.DB.prepare('INSERT INTO notification_state100(user_id,announcement_before) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET announcement_before=excluded.announcement_before').bind(user.id,Date.now()));
  await env.DB.batch(ops);return json({success:true});
 }return json({error:'不支持此操作'},405);
}
async function socialPostLikersMap100(env,feedbackIds){
 const map=new Map();
 if(!feedbackIds?.length)return map;
 const rows=(await env.DB.prepare('SELECT l.feedback_id,l.user_id,l.created_at,u.username,u.display_name FROM feedback_likes l LEFT JOIN users u ON u.id=l.user_id WHERE l.feedback_id IN ('+feedbackIds.map(()=>'?').join(',')+') ORDER BY l.created_at DESC,l.user_id ASC').bind(...feedbackIds).all()).results||[];
 for(const r of rows){
  if(!map.has(r.feedback_id))map.set(r.feedback_id,[]);
  map.get(r.feedback_id).push({id:r.user_id,username:r.username||'unknown',displayName:r.display_name||r.username||'未知用户',createdAt:r.created_at});
 }
 return map;
}
async function socialBoard100(env,user,url,kind='wish',admin=false){
 const mine=url.searchParams.get('mine')==='1';if(mine&&!user)throw new AppError('请先登录或注册后再操作',401,'LOGIN');
 let where='f.kind=?',args=[kind];if(mine){where+=' AND f.user_id=?';args.push(user.id);}else if(!admin)where+=' AND f.is_public=1';
 const total=(await env.DB.prepare('SELECT COUNT(*) n FROM feedbacks f WHERE '+where).bind(...args).first()).n,size=20,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(wishPage(url),pages);
 const orderAnn="CASE WHEN f.status='pinned' THEN 0 ELSE 1 END,COALESCE(f.announced_at,0) DESC,";
 const sql=admin
  ?'SELECT f.*,u.id AS real_user_id,u.username AS real_username,u.display_name AS real_display_name,EXISTS(SELECT 1 FROM feedback_likes l WHERE l.feedback_id=f.id AND l.user_id=?) liked FROM feedbacks f LEFT JOIN users u ON u.id=f.user_id WHERE '+where+' ORDER BY '+(kind==='announcement'?orderAnn:'')+'f.id DESC LIMIT ? OFFSET ?'
  :'SELECT f.*,EXISTS(SELECT 1 FROM feedback_likes l WHERE l.feedback_id=f.id AND l.user_id=?) liked FROM feedbacks f WHERE '+where+' ORDER BY '+(kind==='announcement'?orderAnn:'')+'f.id DESC LIMIT ? OFFSET ?';
 const rows=(await env.DB.prepare(sql).bind(user?.id||'',...args,size,(page-1)*size).all()).results||[];
 const ids=rows.filter(r=>r.image_count>0).map(r=>r.id),images=ids.length?(await env.DB.prepare('SELECT id,width,height,feedback_id FROM social_images100 WHERE feedback_id IN ('+ids.map(()=>'?').join(',')+') AND comment_id IS NULL AND ready=1 ORDER BY created_at,id').bind(...ids).all()).results||[]:[];
 const likersMap=admin?await socialPostLikersMap100(env,rows.map(r=>r.id)):null;
 let state=null,reads=[];if(kind==='announcement'&&user){state=await env.DB.prepare('SELECT u.created_at,COALESCE(n.announcement_before,0) before_at FROM users u LEFT JOIN notification_state100 n ON n.user_id=u.id WHERE u.id=?').bind(user.id).first();reads=(await env.DB.prepare('SELECT post_id,announced_at FROM announcement_reads100 WHERE user_id=? AND post_id IN ('+(rows.length?rows.map(()=>'?').join(','):'NULL')+')').bind(user.id,...rows.map(r=>r.id)).all()).results||[];}
 let highlights=[];if(!admin&&!mine&&kind==='wish'&&page===1){try{const hrows=(await env.DB.prepare("SELECT id,content,status,like_count FROM feedbacks WHERE kind='wish' AND is_public=1 AND (status IN ('planned','done') OR like_count>=3) ORDER BY CASE status WHEN 'planned' THEN 0 WHEN 'done' THEN 1 ELSE 2 END, like_count DESC, id DESC LIMIT 3").all()).results||[];highlights=hrows.map(h=>({id:h.id,excerpt:(globalThis.DeepRichText?DeepRichText.excerpt(h.content,48):String(h.content||'').slice(0,48)),status:h.status||'pending',likes:h.like_count||0}));}catch{}}
 const feedbacks=rows.map(row=>{const item=socialPostView100(row,user,row.liked,images.filter(i=>i.feedback_id===row.id).map(({id,width,height})=>({id,width,height})));if(state)item.unread=row.user_id!==user.id&&Number(row.announced_at||1)>Number(state.before_at||0)&&!reads.some(r=>r.post_id===row.id&&r.announced_at>=Number(row.announced_at||1));if(admin){item.accountName=row.real_display_name||row.real_username||row.username;if(row.real_user_id)item.realUser={id:row.real_user_id,username:row.real_username,displayName:row.real_display_name};item.likers=likersMap.get(row.id)||[];}return item;});
 return {feedbacks,total,page,pages,canInteract:!!user,...(highlights.length?{highlights}:{})};
}
async function socialLike100(request,env,user,post,commentId=null){
 const b=await body(request);if(typeof b.liked!=='boolean')throw new AppError('点赞状态无效');await wishRate(request,env,'like',user.id,120);
 let target=post;if(commentId){target=await env.DB.prepare('SELECT id,user_id FROM feedback_comments WHERE id=? AND feedback_id=?').bind(commentId,post.id).first();if(!target)throw new AppError('评论不存在',404);}
 const table=commentId?'comment_likes100':'feedback_likes',column=commentId?'comment_id':'feedback_id',id=commentId||post.id,ops=[];
 if(b.liked){ops.push(env.DB.prepare('INSERT OR IGNORE INTO '+table+'('+column+',user_id,created_at) VALUES(?,?,?)').bind(id,user.id,commentId?Date.now():new Date().toISOString()));if(target.user_id&&target.user_id!==user.id)ops.push(socialNoticeSQL100(env,{recipient:target.user_id,actor:{username:socialAdmin100(user,env)?'站点管理员':'一位玩家',avatar:'avatar-blue-whale-reference',isAdmin:socialAdmin100(user,env)},postId:post.id,commentId,eventKey:(commentId?'comment-like:':'wish-like:')+id+':'+user.id+':'+target.user_id,type:commentId?'comment_like':'wish_like'}));}
 else ops.push(env.DB.prepare('DELETE FROM '+table+' WHERE '+column+'=? AND user_id=?').bind(id,user.id));await env.DB.batch(ops);
 const updated=await env.DB.prepare('SELECT like_count likes'+(!commentId?',comment_count comments':'')+' FROM '+(commentId?'feedback_comments':'feedbacks')+' WHERE id=?').bind(id).first();return {...updated,liked:b.liked};
}
export async function socialAPI100(request,env,url,ctx){
 const path=url.pathname,method=request.method;
 const relevant=path==='/api/feedback'||path==='/api/feedbacks'||path.startsWith('/api/feedbacks/')||path==='/api/announcements'||path.startsWith('/api/announcements/')||path.startsWith('/api/notifications')||path.startsWith('/api/social/images');if(!relevant)return null;
 if(path==='/api/announcements/revision'&&method==='GET')return socialAnnouncementSignal112(request,env,ctx);
 if(!env.DB){if(method==='GET'&&(path==='/api/feedbacks'||path==='/api/announcements')&&url.searchParams.get('mine')!=='1')return json({feedbacks:[],total:0,page:1,pages:1,canInteract:false});requireDB(env);}
 if(path==='/api/notifications/status'&&method==='GET')return json(await socialNotificationStatus100(env,await socialUser100(request,env,false),Number(url.searchParams.get('after')||0)));
 if(path.startsWith('/api/notifications'))return socialNotifications100(request,env,url,await socialUser100(request,env,true));
 if(path==='/api/social/images'&&method==='POST')return json(await socialUpload100(request,env,await socialUser100(request,env,true,request.headers.get('X-Admin-Social')==='1')),201);
 const imageMatch=/^\/api\/social\/images\/([a-f0-9-]{36})$/.exec(path);
 if(imageMatch){
  if(method==='GET')return socialImageResponse100(request,env,imageMatch[1],url);
  if(method==='DELETE'){const user=await socialUser100(request,env,true,request.headers.get('X-Admin-Social')==='1'),row=await env.DB.prepare('SELECT id FROM social_images100 WHERE id=? AND owner_id=? AND feedback_id IS NULL AND claim_token IS NULL').bind(imageMatch[1],user.id).first();if(!row)throw new AppError('图片不存在或已被使用',404);await env.DB.prepare('DELETE FROM social_images100 WHERE id=?').bind(row.id).run();await socialCleanup100(env).catch(()=>{});return json({success:true});}
  return json({error:'不支持此操作'},405);
 }
 if(path==='/api/feedback'&&method==='POST')return json(await socialWritePost100(request,env,await socialUser100(request,env,true),await body(request)));
 if(path==='/api/feedbacks'&&method==='GET')return json(await socialBoard100(env,await socialUser100(request,env,url.searchParams.get('mine')==='1'),url));
 if(path==='/api/announcements'&&method==='GET'){
  const user=await socialUser100(request,env,false);
  return json(url.searchParams.get('format')==='summary'&&url.searchParams.get('mine')!=='1'
   ?await socialAnnouncementSummaries100(env,user,url)
   :await socialBoard100(env,user,url,'announcement'));
 }
 const annAvatarMatch=/^\/api\/announcements\/avatar\/([a-f0-9-]{36})$/.exec(path);
 if(annAvatarMatch&&method==='GET'){
  if(!env.SOCIAL_IMAGES)return new Response('Not found',{status:404});
  const obj=await env.SOCIAL_IMAGES.get('public-assets/ann-avatar/'+annAvatarMatch[1]);
  if(!obj)return new Response('Not found',{status:404});
  return new Response(obj.body,{headers:{...security,'Content-Type':obj.httpMetadata?.contentType||'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
 }
 const readAnnouncement=/^\/api\/announcements\/([1-9]\d{0,12})\/read$/.exec(path);
 if(readAnnouncement&&method==='POST'){const user=await socialUser100(request,env,true),post=await socialPost100(env,readAnnouncement[1],user);if(post.kind!=='announcement'||!post.is_public)throw new AppError('公告不存在',404);await env.DB.prepare('INSERT INTO announcement_reads100(user_id,post_id,announced_at) VALUES(?,?,?) ON CONFLICT(user_id,post_id) DO UPDATE SET announced_at=excluded.announced_at').bind(user.id,post.id,post.announced_at||0).run();return json({success:true});}
 const commentLike=/^\/api\/feedbacks\/([1-9]\d{0,12})\/comments\/([1-9]\d{0,12})\/like$/.exec(path);
 if(commentLike&&method==='PUT'){const user=await socialUser100(request,env,true),post=await socialPost100(env,commentLike[1],user);return json(await socialLike100(request,env,user,post,socialId100(commentLike[2])));}
 const match=/^\/api\/feedbacks\/([1-9]\d{0,12})(?:\/(like|comments)(?:\/([1-9]\d{0,12}|anonymous))?)?$/.exec(path);if(!match)return json({error:'没有这个页面'},404);
 const kind=match[2],suffix=match[3],detail=method==='GET'&&!kind;
 const user=await socialUser100(request,env,!['GET','HEAD'].includes(method)),post=await socialPost100(env,match[1],user,detail);
 if(!kind){
  if(detail){
   const [images,thread]=await Promise.all([
    post.image_count?socialImageRows100(env,post.id):[],
    url.searchParams.get('target')?socialThread100(env,post,user,url):null
   ]);
   return json({feedback:socialPostView100(post,user,post.liked,images),canInteract:!!user,...(thread?{thread}:{})});
  }
  if(method==='DELETE'){if(post.kind!=='wish'||post.user_id!==user.id)throw new AppError('心愿不存在或不属于当前账号',404);return json(await socialDelete100(env,post));}
 }
 if(kind==='like'&&!suffix&&method==='PUT')return json(await socialLike100(request,env,user,post));
 if(kind==='comments'){
  if(suffix==='anonymous'&&method!=='POST')return json({error:'不支持此操作'},405);
  if(!suffix&&method==='GET')return json(await socialThread100(env,post,user,url));
  if((!suffix||suffix==='anonymous')&&method==='POST')return json(await socialWriteComment100(request,env,user,post,await body(request),suffix==='anonymous'),201);
  if(suffix&&suffix!=='anonymous'&&method==='DELETE'){const own=await env.DB.prepare('SELECT id FROM feedback_comments WHERE id=? AND feedback_id=? AND user_id=?').bind(socialId100(suffix),post.id,user.id).first();if(!own)throw new AppError('评论不存在或不属于当前账号',404);return json(await socialDelete100(env,post,own.id));}
 }return json({error:'不支持此操作'},405);
}
export async function socialAdminAPI100(request,env,ctx=null){
 const url=new URL(request.url),path=url.pathname,method=request.method,prefix='/api/admin/console/social';if(!path.startsWith(prefix))return null;
 const user=await socialUser100(request,env,true,true);if(!socialAdmin100(user,env))throw new AppError('需要管理员权限',403);
 if(path===prefix+'/me'&&method==='GET'){
  const av=user?.id?await wishUserAvatar(env,user.id):ANNOUNCEMENT_AVATAR100;
  return json({id:user.id,username:user.username,displayName:user.display_name||user.username,avatar:av||ANNOUNCEMENT_AVATAR100});
 }
 if(path===prefix+'/avatar'&&method==='POST'){
  if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂未就绪，请稍后重试',503);
  const b=await body(request,900000);
  const img=socialBinaryImage100(b.data,b.mime,512*1024);
  const id=crypto.randomUUID();
  await env.SOCIAL_IMAGES.put('public-assets/ann-avatar/'+id,img.data,{httpMetadata:{contentType:img.mime}});
  return json({ok:true,avatarId:'ann-avatar:'+id,url:'/api/announcements/avatar/'+id},201);
 }
 if(path===prefix+'/posts'&&method==='GET'){const kind=url.searchParams.get('kind')==='announcement'?'announcement':'wish';return json(await socialBoard100(env,user,url,kind,true));}
 if(path===prefix+'/announcements'&&method==='POST')return json(await socialWritePost100(request,env,user,await body(request),true,ctx),201);
 if(path===prefix+'/storage'&&method==='GET'){const usage=await env.DB.prepare('SELECT bytes,images FROM social_image_usage100 WHERE id=1').first();return json({...usage,configured:!!env.SOCIAL_IMAGES,limit:Number(env.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES)||5*1024**3});}
 if(path===prefix+'/storage/cleanup'&&method==='POST'){await env.DB.prepare('DELETE FROM social_images100 WHERE feedback_id IS NULL AND created_at<? AND (claim_token IS NULL OR claimed_at<?)').bind(Date.now()-86400000,Date.now()-600000).run();const cleaned=await socialCleanup100(env,true);return json({success:true,cleaned});}
 const match=new RegExp('^'+prefix+'/posts/([1-9]\\d{0,12})(?:/(comments|status|pin)(?:/([1-9]\\d{0,12}))?)?$').exec(path);if(!match)return json({error:'没有这个管理接口'},404);
 const post=await socialPost100(env,match[1],user);
 if(match[2]==='status'&&!match[3]&&method==='PATCH'){
  const b=await body(request),nextStatus=String(b.status||'');if(!['pending','planned','done','declined'].includes(nextStatus))throw new AppError('状态值无效');
  await env.DB.prepare('UPDATE feedbacks SET status=? WHERE id=?').bind(nextStatus,post.id).run();
  return json({success:true,id:post.id,status:nextStatus});
 }
 if(match[2]==='pin'&&!match[3]&&method==='PATCH'){
  if(post.kind!=='announcement')throw new AppError('仅公告支持置顶',400);
  const b=await body(request),wantPin=!!b.pinned;
  if(wantPin&&!post.is_public)throw new AppError('草稿公告无法置顶，请先发布后再置顶',400);
  const ops=[env.DB.prepare("UPDATE feedbacks SET status='pending' WHERE kind='announcement' AND status='pinned'")];
  if(wantPin)ops.push(env.DB.prepare("UPDATE feedbacks SET status='pinned' WHERE id=? AND kind='announcement'").bind(post.id));
  await env.DB.batch(ops);
  invalidateAnnouncementRevision142(request,env,ctx);
  return json({success:true,id:post.id,pinned:wantPin});
 }
 if(match[2]==='comments'){
  if(method==='GET'&&!match[3])return json(await socialThread100(env,post,user,url,true));
  if(method==='POST'&&!match[3])return json(await socialWriteComment100(request,env,user,post,await body(request)),201);
  if(method==='DELETE'&&match[3])return json(await socialDelete100(env,post,socialId100(match[3])));
 }
 if(!match[2]&&method==='GET'){const owner=post.user_id?await env.DB.prepare('SELECT id,username,display_name FROM users WHERE id=?').bind(post.user_id).first():null;const likers=(await socialPostLikersMap100(env,[post.id])).get(post.id)||[];return json({feedback:{...socialPostView100(post,user,false,await socialImageRows100(env,post.id)),accountName:owner?.display_name||owner?.username||post.username,...(owner?{realUser:{id:owner.id,username:owner.username,displayName:owner.display_name}}:{}),likers},canInteract:true});}
 if(!match[2]&&method==='DELETE'){const res=await socialDelete100(env,post);if(post.kind==='announcement')invalidateAnnouncementRevision142(request,env,ctx);return json(res);}
 if(!match[2]&&method==='PATCH'&&post.kind==='announcement'){
  const b=await body(request),oldImages=await socialImageRows100(env,post.id),ids=socialImageIds100(b.imageIds),keep=b.keepImageIds==null?oldImages.map(i=>i.id):socialImageIds100(b.keepImageIds);
  if(keep.some(id=>!oldImages.some(i=>i.id===id))||keep.length+ids.length>9)throw new AppError('每条公告最多9张有效图片');
  const content=socialRichText100(b.content??post.content,10000,[...keep,...ids]),title=socialText100(b.title??post.title,100),pub=b.published==null?!!post.is_public:!!b.published,key=crypto.randomUUID();await socialClaimImages100(env,user,ids,key);
  const nextPinned=pub?(b.pinned==null?post.status==='pinned':!!b.pinned):false;
  const hasPersonaPatch=b.authorMode!=null||b.authorName!=null||b.authorAvatar!=null;
  const nextPersona=hasPersonaPatch?await resolveAnnouncementPersona222(b,user,env):{flag:Number(post.is_anonymous)||0,name:post.anon_avatar_name,avatar:post.anon_avatar_id};
  const remove=oldImages.filter(i=>!keep.includes(i.id)),ops=[];
  if(nextPinned)ops.push(env.DB.prepare("UPDATE feedbacks SET status='pending' WHERE kind='announcement' AND status='pinned' AND id<>?").bind(post.id));
  ops.push(env.DB.prepare("UPDATE feedbacks SET content=?,title=?,is_public=?,announced_at=?,status=?,is_anonymous=?,anon_avatar_id=?,anon_avatar_name=? WHERE id=? AND kind='announcement'").bind(content,title,pub?1:0,pub&&!post.is_public?Date.now():post.announced_at,nextPinned?'pinned':'pending',nextPersona.flag,nextPersona.avatar,nextPersona.name,post.id));
  if(ids.length)ops.push(env.DB.prepare('UPDATE social_images100 SET feedback_id=?,claim_token=NULL,claimed_at=NULL WHERE claim_token=? AND owner_id=? AND feedback_id IS NULL').bind(post.id,key,user.id));
  if(remove.length)ops.push(env.DB.prepare('DELETE FROM social_images100 WHERE feedback_id=? AND comment_id IS NULL AND id IN ('+remove.map(()=>'?').join(',')+')').bind(post.id,...remove.map(i=>i.id)));
  try{await env.DB.batch(ops);}catch(error){await socialReleaseImages100(env,key).catch(()=>{});throw error;}invalidateAnnouncementRevision142(request,env,ctx);await socialCleanup100(env).catch(()=>{});return json({success:true,id:post.id,pinned:nextPinned});
 }return json({error:'不支持此操作'},405);
}
