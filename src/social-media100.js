// Shared by the player site and the account-authenticated admin console.
window.SocialMedia100=(()=>{
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function request(path,method='GET',data,admin=false){
  const fmt=(err,fb='操作失败，请重试')=>typeof window.friendlyErrorMessage==='function'?window.friendlyErrorMessage(err,fb):(err?.message||fb);
  let response;
  try{
   response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(admin?{'X-Admin-Social':'1'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  }catch(e){
   if(e?.name==='AbortError')throw e;
   throw Object.assign(Error(fmt(e,'网络连接失败，请检查网络后重试')),{code:'NETWORK'});
  }
  let result;
  try{result=await response.json();}catch{
   throw Object.assign(Error(fmt({status:response.status,message:'服务未返回有效数据，请稍后重试'})),{status:response.status});
  }
  if(!response.ok)throw Object.assign(Error(fmt({status:response.status,message:result?.error||'操作失败，请重试'},'操作失败，请重试')),{status:response.status});
  return result;
 }
 const announcementPreviewMax=384*1024;
 const url=(id,thumb=false)=>'/api/social/images/'+encodeURIComponent(id)+(thumb?'?size='+(thumb==='preview'?'preview':'thumb'):'');
 function gallery(images=[],{announcement=false}={}){
  if(!images.length)return '';
  const size=announcement?'preview':true;
  const pictures=images.map(i=>{
   const src=i.previewURL||url(i.id,size),full=i.fullURL||url(i.id);
   return '<button type="button" class="social-picture100" data-social-image="'+escape(i.id)+'" data-social-full="'+escape(full)+'" aria-label="查看大图"><img src="'+escape(src)+'" width="'+(Number(i.width)||256)+'" height="'+(Number(i.height)||256)+'" loading="lazy" decoding="async" alt="用户上传图片"></button>';
  }).join('');
  return '<div class="social-gallery100" data-count="'+images.length+'">'+pictures+'</div>';
 }
 function bindGallery(root){root.querySelectorAll('[data-social-image]').forEach(b=>b.onclick=()=>{
  const dialog=document.createElement('dialog');dialog.className='social-zoom100';dialog.setAttribute('aria-label','查看大图');
  dialog.innerHTML='<div class="social-zoom-bar100"><button type="button" class="social-zoom-close100" aria-label="关闭大图">关闭 ×</button></div><div class="social-zoom-stage100"><img alt="用户上传大图"><p class="social-error100" role="alert" hidden>图片已移除或当前账号无权查看</p></div>';
  const img=dialog.querySelector('img'),stage=dialog.querySelector('.social-zoom-stage100');img.onerror=()=>dialog.querySelector('p').hidden=false;img.src=b.dataset.socialFull;
  (root.closest('.social-post-preview282')||document.body).append(dialog);dialog.querySelector('.social-zoom-close100').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===stage)dialog.close();};dialog.onclose=()=>{if(!dialog.open&&!(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog)))dialog.remove();};if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else dialog.showModal();
 });}
 const base64=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('无法读取图片'));r.readAsDataURL(blob);});
 const encode=(canvas,quality)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片压缩失败')),'image/webp',quality));
 async function makeThumbnail(canvas){
  const thumb=document.createElement('canvas'),context=thumb.getContext('2d');
  for(const edge of [768,512,384,256,160]){
   const scale=Math.min(1,edge/Math.max(canvas.width,canvas.height));
   thumb.width=Math.max(1,Math.round(canvas.width*scale));thumb.height=Math.max(1,Math.round(canvas.height*scale));
   context.imageSmoothingQuality='high';
   context.drawImage(canvas,0,0,thumb.width,thumb.height);
   for(const quality of [.92,.78,.62]){
    const blob=await encode(thumb,quality);
    if(blob.size<=128*1024)return blob;
    if(blob.type!=='image/webp')break;
   }
  }
  throw Error('缩略图过大，请换一张图片');
 }
 function revokeEntry(entry){
  if(entry.fullURL)URL.revokeObjectURL(entry.fullURL);
  if(entry.thumbURL)URL.revokeObjectURL(entry.thumbURL);
 }
 async function compress(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请选择 JPG、PNG 或 WebP 图片');if(file.size>10*1024**2)throw Error('原始图片不能超过10MB');
  let bitmap;
  try{bitmap=await createImageBitmap(file);}catch{throw Error('无法解码这张图片，请重新选择');}
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const context=canvas.getContext('2d');context.imageSmoothingQuality='high';context.drawImage(bitmap,0,0,canvas.width,canvas.height);
   let blob;for(const quality of [.9,.8,.65,.48]){blob=await encode(canvas,quality);if(blob.size<=2*1024**2)break;}if(blob.size>2*1024**2)throw Error('压缩后图片仍过大，请先缩小图片');
   const thumbnail=await makeThumbnail(canvas);
   const payload={data:await base64(blob),mime:blob.type,thumbnail:await base64(thumbnail),thumbMime:thumbnail.type,sourceSize:file.size};
   return {payload,width:canvas.width,height:canvas.height,bytes:blob.size+thumbnail.size,fullURL:URL.createObjectURL(blob),thumbURL:URL.createObjectURL(thumbnail)};
  }finally{bitmap.close();}
 }
 function composer(root,{admin=false,existing=[],announcement=false,canUpload=()=>true}={}){
  let entries=existing.map(i=>({...i,existing:true})),disposed=false,busy=false;root.classList.add('social-upload100');
  root.innerHTML='<div class="social-upload-previews100"></div><label class="btn small social-add-images100">＋ 添加图片<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label><small class="social-upload-note100">最多9张 · JPG / PNG / WebP · 原图≤10MB</small><p class="social-error100" role="alert"></p>';
  const previews=root.querySelector('.social-upload-previews100'),error=root.querySelector('[role=alert]'),input=root.querySelector('input');
  function previewURL(entry){
   if(!entry.thumbURL)return url(entry.id,announcement?'preview':true);
   return announcement&&entry.bytes<=announcementPreviewMax?entry.fullURL:entry.thumbURL;
  }
  function paint(){previews.innerHTML=entries.map((e,i)=>'<div><img src="'+escape(previewURL(e))+'" alt="待发布图片"><button type="button" data-remove-image="'+i+'" aria-label="移除图片" '+(busy?'disabled':'')+'>×</button></div>').join('');previews.querySelectorAll('button').forEach(b=>b.onclick=()=>{const [entry]=entries.splice(Number(b.dataset.removeImage),1);revokeEntry(entry);if(entry.id&&!entry.existing)request(url(entry.id),'DELETE',undefined,admin).catch(()=>{});paint();});}
  input.onchange=async()=>{if(!canUpload()){input.value='';return;}if(busy)return;error.textContent='';const files=[...input.files];input.value='';if(entries.length+files.length>9){error.textContent='每条内容最多9张图片';return;}busy=true;input.disabled=true;paint();
   try{for(const file of files){const entry=await compress(file);if(disposed){revokeEntry(entry);break;}entries.push(entry);paint();}}catch(e){error.textContent=e.message;}finally{busy=false;input.disabled=false;paint();}
  };
  paint();return {
   get busy(){return busy;},
   get count(){return entries.length;},
   get keepImageIds(){return entries.filter(e=>e.existing).map(e=>e.id);},
   get previewImages(){return entries.map(e=>({id:e.id,width:e.width,height:e.height,previewURL:previewURL(e),fullURL:e.fullURL}));},
   async upload(){
    if(busy)throw Error('图片正在处理，请稍候');
    busy=true;input.disabled=true;paint();error.textContent='';
    try{
     for(const entry of entries){
      if(entry.id)continue;
      error.textContent='正在上传图片 '+(entries.indexOf(entry)+1)+' / '+entries.length+'…';
      const saved=await request('/api/social/images','POST',entry.payload,admin);
      if(disposed){
       request(url(saved.id),'DELETE',undefined,admin).catch(()=>{});
       throw Error('编辑器已关闭');
      }
      Object.assign(entry,saved);delete entry.payload;
     }
     error.textContent='';return entries.filter(e=>!e.existing).map(e=>e.id);
    }finally{busy=false;input.disabled=false;paint();}
   },
   commit(){for(const entry of entries)revokeEntry(entry);entries=[];paint();},
   dispose(){disposed=true;for(const entry of entries){revokeEntry(entry);if(entry.id&&!entry.existing)request(url(entry.id),'DELETE',undefined,admin).catch(()=>{});}entries=[];}
  };
 }
 return {request,escape,gallery,bindGallery,composer,url};
})();
