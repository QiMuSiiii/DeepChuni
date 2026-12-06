(()=>{
 const preset=document.getElementById('tryPreset228');
 const pathInput=document.getElementById('tryPath228');
 const keyInput=document.getElementById('tryKey228');
 const sendBtn=document.getElementById('trySendBtn228');
 const metaEl=document.getElementById('tryMeta228');
 const outEl=document.getElementById('tryOut228');
 if(!preset||!pathInput||!sendBtn||!metaEl||!outEl)return;

 preset.addEventListener('change',()=>{
  pathInput.value=preset.value;
 });

 async function runRequest(){
  const rawPath=String(pathInput.value||'/api/v1').trim();
  if(!rawPath.startsWith('/api/')){
   metaEl.textContent='路径必须以 /api/ 开头';
   return;
  }
  const headers={Accept:'application/json'};
  const apiKey=String(keyInput?.value||'').trim();
  if(apiKey)headers.Authorization='Bearer '+apiKey;
  sendBtn.disabled=true;
  metaEl.textContent='请求中…';
  const t0=performance.now();
  try{
   const res=await fetch(rawPath,{headers});
   const ms=Math.round(performance.now()-t0);
   const text=await res.text();
   const rl=res.headers.get('x-ratelimit-remaining');
   const commSrc=res.headers.get('x-community-source');
   const extras=[`HTTP ${res.status}`,`${ms} ms`,`${text.length.toLocaleString()} bytes`];
   if(rl!=null)extras.push(`剩余配额 ${rl}`);
   if(commSrc)extras.push(`来源 ${commSrc}`);
   metaEl.textContent=extras.join(' · ');
   try{
    const parsed=JSON.parse(text);
    const pretty=JSON.stringify(parsed,null,2);
    outEl.textContent=pretty.length>24000?(pretty.slice(0,24000)+'\n\n// ... 已截断显示，完整返回共 '+pretty.length.toLocaleString()+' 字符'):pretty;
   }catch{
    outEl.textContent=text.slice(0,8000);
   }
  }catch(err){
   metaEl.textContent='请求失败：'+(err?.message||'网络错误');
   outEl.textContent='';
  }finally{
   sendBtn.disabled=false;
  }
 }

 sendBtn.addEventListener('click',runRequest);
 pathInput.addEventListener('keydown',e=>{if(e.key==='Enter')runRequest();});
})();
