// Local files stay in this dialog. Only a detached, bounded canvas is returned to the editor.
async function pickHandcamBackground(onSelect){
 const parent=DialogStack.top();
 const file=await new Promise(resolve=>{
  const input=document.createElement('input');
  input.type='file';
  input.accept='image/*,video/*';
  input.onchange=()=>resolve(input.files[0]);
  input.oncancel=()=>resolve(null);
  input.click();
 });
 if(!file||parent&&!parent.open)return;
 const video=file.type.startsWith('video/')||(!file.type&&/\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(file.name));
 const dialog=document.createElement('dialog');
 dialog.id='handcamFrameDialog';
 dialog.innerHTML=`
  <div class="dialoghead"><h2>${video?'选取视频画面':'读取背景图片'}</h2><button type="button" class="textbtn close">关闭</button></div>
  <div class="hc-frame-content">
   ${video?`<video muted playsinline preload="auto" aria-label="视频预览"></video>
   <input type="range" min="0" max="0" step="0.001" value="0" disabled aria-label="视频时间">
   <div class="hc-frame-times">
    <button type="button" class="btn" data-seconds="-0.1" disabled>−0.1 秒</button>
    <output></output>
    <button type="button" class="btn" data-seconds="0.1" disabled>+0.1 秒</button>
   </div>
   <button type="button" class="btn gold" data-take-frame disabled>使用这帧</button>`:''}
   <div role="status">正在本机读取${video?'视频':'图片'}…</div>
  </div>`;
 const media=video?dialog.querySelector('video'):new Image();
 const status=dialog.querySelector('[role=status]');
 const take=dialog.querySelector('[data-take-frame]');
 const range=dialog.querySelector('input');
 const output=dialog.querySelector('output');
 const steps=dialog.querySelectorAll('[data-seconds]');
 const clock=time=>{
  const ms=Math.round(time*1000);
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
 };
 let result,checkingDuration=false;
 function fail(message){
  if(!dialog.open)return;
  status.textContent=message;
  if(video){
   take.disabled=range.disabled=true;
   steps.forEach(button=>button.disabled=true);
  }
 }
 function capture(){
  if(!dialog.open||video&&(media.seeking||media.readyState<2))return;
  const w=video?media.videoWidth:media.naturalWidth,h=video?media.videoHeight:media.naturalHeight;
  if(!w||!h)return fail('没有可用的画面，请换一个文件。');
  const canvas=document.createElement('canvas'),ratio=Math.min(1,2560/Math.max(w,h));
  canvas.width=Math.max(1,Math.round(w*ratio));
  canvas.height=Math.max(1,Math.round(h*ratio));
  try{
   const ctx=canvas.getContext('2d');
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(media,0,0,canvas.width,canvas.height);
  }catch{return fail('读取画面失败，请换一个文件。');}
  result=canvas;
  DialogStack.close(dialog);
 }
 function refresh(){
  if(!dialog.open||media.error||!media.readyState)return;
  if(!media.videoWidth||!media.duration)return fail('没有可用的画面，请换一个视频。');
  // Some WebM recordings omit duration. Seek once to discover the last timestamp.
  if(!Number.isFinite(media.duration)){
   if(!checkingDuration){
    checkingDuration=true;
    try{media.currentTime=Number.MAX_SAFE_INTEGER;}
    catch{fail('无法读取视频时长，请换用其他视频或截图。');}
   }
   return;
  }
  if(checkingDuration){
   checkingDuration=false;
   media.currentTime=0;
  }
  // Keep the end stop just before the end of the stream so the last frame is drawable.
  range.max=String(Math.max(0,Math.round(media.duration*1000)-1)/1000);
  range.value=String(media.currentTime);
  range.disabled=false;
  output.textContent=clock(media.currentTime)+' / '+clock(media.duration);
  range.setAttribute('aria-valuetext',output.textContent);
  steps.forEach(button=>button.disabled=Number(button.dataset.seconds)<0?media.currentTime<=0:media.currentTime>=Number(range.max));
  take.disabled=media.seeking||media.readyState<2||!media.videoWidth;
  status.textContent=take.disabled?'正在读取画面…':'视频仅在本机读取';
 }
 function seek(time){
  try{
   media.currentTime=Math.max(0,Math.min(Number(range.max),time));
   refresh();
  }catch{fail('无法定位视频画面，请换一个视频。');}
 }
 if(video){
  media.onloadedmetadata=media.ondurationchange=media.onloadeddata=media.onseeked=refresh;
  range.oninput=()=>seek(range.valueAsNumber);
  steps.forEach(button=>button.onclick=()=>seek(media.currentTime+Number(button.dataset.seconds)));
  take.onclick=capture;
 }else media.onload=capture;
 media.onerror=()=>fail(video?'此浏览器无法解码视频，请换用其他视频或截图。':'无法解码图片，请换用 PNG 或 JPG 图片。');
 dialog.querySelector('.close').onclick=()=>DialogStack.close(dialog);
 document.body.append(dialog);
 DialogStack.open(dialog);
 const url=URL.createObjectURL(file);
 try{
  await new Promise(resolve=>{
   dialog.onclose=()=>{if(!DialogStack.isPromoting(dialog)&&!dialog.open)resolve();};
   media.src=url;
  });
 }finally{
  media.onerror=null;
  media.removeAttribute('src');
  if(video)media.load();
  URL.revokeObjectURL(url);
  dialog.remove();
 }
 if(result&&(!parent||parent.open))await onSelect(result);
}
