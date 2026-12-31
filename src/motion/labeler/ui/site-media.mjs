// Browser-only media vault. Files never enter the label document or saving API.
// The module digests identify the reviewed, self-contained 4401 build. Never
// execute arbitrary JavaScript supplied in a selected folder or browser storage.
const builds={
  lxnsEngine:'c8d3aa37ff54da6cd1eed5b73a3ec31e2d11e4b9bb69b056b37d323b13101547',
  lxnsPreview:'e25a1c92588e2a8edbacf3cb1bb20a889b64aa8d87408d8370ee5ecb9dee66c7',
  lxnsStage:'c7edc6366665f544d3666a74d04647775e347d69a7e65d47870ed2b9ae65d2ed',
  handRenderer:'09c598480d6f9a9975b18427e5fabdfd54bffe8e1d93906fe36efc869d0a427e',
  audioSync:'672c238d9c3ebc3c253c0a442d4bf9c311398d3fe8f8d81967246f3afa842e98'
};
const required=['lxnsEngine','lxnsPreview','lxnsStage','handRenderer'];
const pathFor=name=>'modules/'+name+'.mjs';
const music=/^cdn\/music\/(\d{1,6})\.(mp3|wav|ogg|flac|m4a)$/i;
const jacket=/^cdn\/jacket\/\d{1,6}\.png$/;
const asset=/^assets\/(?:chunithm(?:-hud|-sfx)?\.bin|judge-timing\.bin|stages\/stages\.json|effects\/resources\.json|(?:stages\/stage-objects|effects\/bundles|textures)\/[a-zA-Z0-9_.-]+\.bin)$/;
const root='/motion/local-media/';
async function checkedModule(name,file){
  const bytes=await file.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(!Object.hasOwn(builds,name)||digest!==builds[name])throw Error('4401 播放器版本不匹配，未运行 '+name);
  // Import from the exact buffer checked above, even if the file later changes.
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
  try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
export function collectMedia(list){
  const files=new Map();
  for(const file of list){
    const [directory,...parts]=file.webkitRelativePath?.split('/')??[];
    const path=parts.join('/')||file.name;
    if(!file.size||path.includes('..'))continue;
    const key=/^\d{1,6}\.(mp3|wav|ogg|flac|m4a)$/i.test(path)?'cdn/music/'+path:
      directory==='jacket'?'cdn/jacket/'+path:directory==='lxns-assets'?'assets/'+path:path;
    if(!(asset.test(key)||music.test(key)||jacket.test(key)||Object.keys(builds).some(name=>key===pathFor(name))))continue;
    if(file.size>128*1024*1024)throw Error('单个素材超过 128 MB');
    if(files.has(key))throw Error('重复文件 '+key);
    files.set(key,file);
  }
  if(!files.size)throw Error('请选择 4401 的 lxns-cache 目录，或用曲号命名的音乐文件夹');
  return files;
}
export async function prepareMedia(files,origin){
  const tracks=new Map();
  for(const [key,file] of files){
    const m=music.exec(key);
    if(m)tracks.set(+m[1],file);
  }
  const core=required.every(name=>files.has(pathFor(name)))&&files.has('assets/chunithm.bin')&&files.has('assets/chunithm-hud.bin');
  if(files.size&&!core&&!tracks.size)throw Error('素材不完整，请选择含 modules、assets 的 lxns-cache 目录');
  const modules={};
  if(core)for(const name of Object.keys(builds)){
    const file=files.get(pathFor(name));
    if(file)modules[name]=await checkedModule(name,file);
  }
  const base=origin+root;
  const localFetch=async(url,init={})=>{
    (init.signal??url?.signal)?.throwIfAborted?.();
    const ref=new URL(url?.url??url,base);
    const key=ref.pathname.slice(root.length);
    const file=ref.origin===origin&&ref.pathname.startsWith(root)&&
      (asset.test(key)||jacket.test(key))?files.get(key):null;
    if(!file)return new Response(null,{status:404});
    return new Response(file,{headers:{'Content-Type':key.endsWith('.json')?'application/json':file.type||'application/octet-stream'}});
  };
  return {files,tracks,modules,localFetch,base:base+'assets/',core,
    stages:files.has('assets/stages/stages.json'),effects:files.has('assets/chunithm-sfx.bin'),
    jacket(id){const key='cdn/jacket/'+id+'.png';return files.has(key)?base+key:null}};
}
function vault(mode,files){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('deepchuni-motion-media',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('local');
    open.onerror=()=>reject(open.error);
    open.onblocked=()=>reject(Error('请先关闭其他标记窗口'));
    open.onsuccess=()=>{
      const db=open.result;
      db.onversionchange=()=>db.close();
      try{
        const tx=db.transaction('local',mode),store=tx.objectStore('local');
        const req=mode==='readonly'?store.get('media'):files.size?store.put(files,'media'):store.delete('media');
        tx.oncomplete=()=>{db.close();resolve(req.result)};
        tx.onabort=()=>{db.close();reject(tx.error)};
      }catch(e){db.close();reject(e)}
    };
  });
}
export let siteMedia=null;
export let mediaVersion=0;
export async function setupMedia(onChange){
  const el=id=>document.getElementById(id);
  const folder=el('mediaFolder'),clear=el('clearMedia'),info=el('mediaSummary'),select=el('pickMedia');
  const show=(message='')=>{
    const m=siteMedia;
    clear.hidden=!m?.files.size;
    info.textContent=message||(m?.files.size?'已导入 · '+(m.core?'4401 舞台':'基础舞台')+' · '+
      (m.effects&&m.core?'本地音效':'内置音效')+' · '+m.tracks.size+' 首音乐':'使用内置舞台和击打音效');
  };
  async function activate(files,save){
    const next=await prepareMedia(files,location.origin);
    let message='';
    if(save)try{await vault('readwrite',files)}catch(e){
      if(!files.size)throw Error('清除失败，请检查浏览器存储权限');
      message='已导入，仅本次有效。浏览器无法保存素材。';
    }
    siteMedia=next;mediaVersion++;show(message);
    onChange();
  }
  async function run(task){
    select.disabled=clear.disabled=true;
    info.textContent='正在检查本机素材…';
    try{await task()}catch(e){info.textContent=e.message}
    finally{select.disabled=clear.disabled=false}
  }
  select.onclick=()=>folder.click();
  folder.onchange=()=>run(async()=>{
    try{
      if(!folder.files?.length)return show();
      const files=collectMedia(folder.files);
      // Allow separate music, jacket and stage folders. A partial import
      // cannot replace the pinned module set or erase existing songs.
      if(![...files.keys()].some(k=>k.startsWith('modules/'))&&siteMedia)
        await activate(new Map([...siteMedia.files,...files]),true);
      else await activate(files,true);
    }finally{folder.value=''}
  });
  clear.onclick=()=>run(()=>activate(new Map(),true));
  el('openMedia').onclick=()=>{el('settings').showModal();select.focus()};
  show();
  await run(async()=>{
    const files=await vault('readonly').catch(()=>null);
    if(files?.size){
      clear.hidden=false;
      await activate(files,false);
    }else show();
  });
}
