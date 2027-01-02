// 立绘只保存角色库 ID，个人资料中上传的头像不作为立绘。
function handcamCharacterId(id){
 return typeof id==='string'&&/^[\w-]{1,100}$/.test(id)?id:'';
}

function handcamDefaultCharacter(){
 return handcamCharacterId(current&&preferences().avatar)||'avatar-blue-whale-reference';
}

async function loadHandcamCharacter(id,signal){
 const avatar=handcamCharacterId(id);
 if(!avatar||signal?.aborted)return null;
 // avatarURL 提供全身原图，也能解析本机换装的「我的企鹅」。
 const image=await shareExportImage(avatarURL({avatar}),8000,signal);
 return image&&!signal?.aborted?cardTransparentCharacterCanvas(image):null;
}

function pickHandcamCharacter(currentId,onSelect){
 const gallery=document.getElementById('mascotGallery');
 if(!gallery)return;
 // 角色库会缓存最后一次的选择回调。取消选择时也应释放编辑器持有的画布。
 const release=()=>{
  if(gallery.open||DialogStack.isPromoting(gallery))return;
  gallery.removeEventListener('close',release);
  onSelect=null;
 };
 gallery.addEventListener('close',release);
 return openAvatarLibrary('mychara',{selected:handcamCharacterId(currentId),onChoose:id=>onSelect?.(id)});
}
