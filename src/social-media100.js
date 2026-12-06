// Shared by the player site and the account-authenticated admin console.
window.SocialMedia100=(()=>{
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function request(path,method='GET',data,admin=false){
  const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(admin?{'X-Admin-Social':'1'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error||'操作失败，请重试'),{status:response.status});return result;
 }
 const url=(id,thumb=false)=>'/api/social/images/'+encodeURIComponent(id)+(thumb?'?size=thumb':'');
 function gallery(images=[]){return images.length?'<div class="social-gallery100" data-count="'+images.length+'">'+images.map(i=>'<button type="button" class="social-picture100" data-social-image="'+escape(i.id)+'" aria-label="查看大图"><img src="'+url(i.id,true)+'" width="'+(i.width||256)+'" height="'+(i.height||256)+'" loading="lazy" decoding="async" alt="用户上传图片"></button>').join('')+'</div>':'';}
 function bindGallery(root){root.querySelectorAll('[data-social-image]').forEach(b=>b.onclick=()=>{
  const dialog=document.createElement('dialog');dialog.className='social-zoom100';dialog.innerHTML='<button type="button" class="btn social-zoom-close100" aria-label="关闭大图">关闭 ×</button><img src="'+url(b.dataset.socialImage)+'" alt="用户上传大图"><p class="social-error100" role="alert" hidden>图片已移除或当前账号无权查看</p>';
  document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.querySelector('img').onerror=()=>dialog.querySelector('p').hidden=false;dialog.onclick=e=>{if(e.target===dialog)dialog.close();};dialog.onclose=()=>dialog.remove();dialog.showModal();
 });}
 const base64=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('无法读取图片'));r.readAsDataURL(blob);});
 async function compress(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请选择 JPG、PNG 或 WebP 图片');if(file.size>10*1024**2)throw Error('原始图片不能超过10MB');
  const objectURL=URL.createObjectURL(file);let bitmap;
  try{bitmap=await createImageBitmap(file);}catch{URL.revokeObjectURL(objectURL);throw Error('无法解码这张图片，请重新选择');}
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const context=canvas.getContext('2d');context.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const encode=q=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片压缩失败')),'image/webp',q));
   let blob;for(const quality of [.9,.8,.65,.48]){blob=await encode(quality);if(blob.size<=2*1024**2)break;}if(blob.size>2*1024**2)throw Error('压缩后图片仍过大，请先缩小图片');
   const thumb=document.createElement('canvas'),s=Math.min(1,384/Math.max(canvas.width,canvas.height));thumb.width=Math.max(1,Math.round(canvas.width*s));thumb.height=Math.max(1,Math.round(canvas.height*s));thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);
   const thumbnail=await new Promise((resolve,reject)=>thumb.toBlob(b=>b?resolve(b):reject(Error('缩略图生成失败')),'image/webp',.8));if(thumbnail.size>128*1024)throw Error('缩略图过大，请换一张图片');
   return {payload:{data:await base64(blob),mime:blob.type,thumbnail:await base64(thumbnail),thumbMime:thumbnail.type,sourceSize:file.size},objectURL};
  }catch(e){URL.revokeObjectURL(objectURL);throw e;}finally{bitmap.close();}
 }
 function composer(root,{admin=false,existing=[],canUpload=()=>true}={}){
  let entries=existing.map(i=>({...i,existing:true})),disposed=false,busy=false;root.classList.add('social-upload100');
  root.innerHTML='<div class="social-upload-previews100"></div><label class="btn small social-add-images100">＋ 添加图片<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label><small class="social-upload-note100">最多9张 · JPG / PNG / WebP · 原图≤10MB</small><p class="social-error100" role="alert"></p>';
  const previews=root.querySelector('.social-upload-previews100'),error=root.querySelector('[role=alert]'),input=root.querySelector('input');
  function paint(){previews.innerHTML=entries.map((e,i)=>'<div><img src="'+escape(e.objectURL||url(e.id,true))+'" alt="待发布图片"><button type="button" data-remove-image="'+i+'" aria-label="移除图片" '+(busy?'disabled':'')+'>×</button></div>').join('');previews.querySelectorAll('button').forEach(b=>b.onclick=()=>{const [entry]=entries.splice(Number(b.dataset.removeImage),1);if(entry.objectURL)URL.revokeObjectURL(entry.objectURL);if(entry.id&&!entry.existing)request(url(entry.id),'DELETE',undefined,admin).catch(()=>{});paint();});}
  input.onchange=async()=>{if(!canUpload()){input.value='';return;}if(busy)return;error.textContent='';const files=[...input.files];input.value='';if(entries.length+files.length>9){error.textContent='每条内容最多9张图片';return;}busy=true;input.disabled=true;paint();
   try{for(const file of files){const entry=await compress(file);if(disposed){URL.revokeObjectURL(entry.objectURL);break;}entries.push(entry);paint();}}catch(e){error.textContent=e.message;}finally{busy=false;input.disabled=false;paint();}
  };
  paint();return {get busy(){return busy;},get count(){return entries.length;},get keepImageIds(){return entries.filter(e=>e.existing).map(e=>e.id);},async upload(){if(busy)throw Error('图片正在处理，请稍候');busy=true;input.disabled=true;paint();error.textContent='';try{for(const entry of entries){if(!entry.id){error.textContent='正在上传图片 '+(entries.indexOf(entry)+1)+' / '+entries.length+'…';Object.assign(entry,await request('/api/social/images','POST',entry.payload,admin));delete entry.payload;}}error.textContent='';return entries.filter(e=>!e.existing).map(e=>e.id);}finally{busy=false;input.disabled=false;paint();}},commit(){for(const e of entries){e.existing=true;if(e.objectURL)URL.revokeObjectURL(e.objectURL);}entries=[];},dispose(){disposed=true;for(const e of entries){if(e.objectURL)URL.revokeObjectURL(e.objectURL);if(e.id&&!e.existing)request(url(e.id),'DELETE',undefined,admin).catch(()=>{});}entries=[];}};
 }
 return {request,escape,gallery,bindGallery,composer,url};
})();
