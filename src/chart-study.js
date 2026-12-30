// Keep legacy coordinates intact. They refer to a different drawing and cannot be used as time.
function kitStudy(button,viewer,store,shared){
 const panel=document.createElement('dialog');
 panel.className='kit-study';
 panel.setAttribute('aria-label','谱面书签');
 document.body.append(panel);
 const esc=window.DeepChuniArcade151.esc;
 let state,key,position,imported;
 const time=ms=>Number.isFinite(ms)?Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0'):'旧位置';
 function draw(){
  const local=store.get(key).slice(0,24);
  const list=imported||local;
  panel.innerHTML=`<form method="dialog" class="dialoghead"><h2>书签 · ${list.length}/24</h2><button class="btn small">关闭</button></form>
   <div class="kit-study-content">
   ${imported?'<div>来自分享链接，暂未保存</div><button class="btn" data-import>合并到本机</button><button class="btn" data-local>我的书签</button>':
   '<form class="kit-mark"><input aria-label="书签名称" name="label" maxlength="32" placeholder="书签名称"><select aria-label="手法" name="tag">'+store.tags.map(tag=>'<option>'+tag+'</option>').join('')+'</select><input aria-label="批注" name="note" maxlength="120" placeholder="批注"><button class="btn" '+(local.length>=24||position==null?'disabled':'')+'>添加 '+time(position)+'</button></form>'}
   <div role="status"></div>
   ${list.map((b,i)=>`<div class="kit-mark-row"><button type="button" data-go="${i}" ${Number.isFinite(b.ms)?'':'disabled'}>${time(b.ms)}</button><div><b>${esc(b.label)} · ${esc(b.tag)}</b><div>${esc(b.note||'')}</div></div>
   ${imported?'':`<button data-move="${i}" ${position==null?'disabled':''}>定位到 ${time(position)}</button><button data-remove="${i}">删除</button>`}</div>`).join('')}
   <button class="btn small" data-share>复制分享链接</button></div>`;
  const status=panel.querySelector('[role=status]');
  const save=next=>{
   if(!store.save(key,next)){status.textContent='浏览器未能保存书签';return;}
   imported=null;draw();
  };
  const form=panel.querySelector('.kit-mark');
  if(form)form.onsubmit=e=>{
   e.preventDefault();
   if(local.length>=24||position==null)return;
   const fields=new FormData(form);
   save([...local,{id:crypto.randomUUID(),ms:position,label:fields.get('label').trim()||'书签 '+(local.length+1),tag:fields.get('tag'),note:fields.get('note').trim()}]);
  };
  panel.onclick=e=>{
   const d=e.target.closest('button')?.dataset;if(!d)return;
   if(d.go!=null){
    const ms=list[d.go].ms;
    viewer.setView('chart');viewer.seek(ms);viewer.getOverview()?.showTime(ms);panel.close();
   }else if(d.move!=null&&position!=null){
    save(local.map((b,i)=>i===Number(d.move)?{...b,ms:position}:b));
   }else if(d.remove!=null)save(local.filter((_,i)=>i!==Number(d.remove)));
   else if(d.local!=null){imported=null;draw();}
   else if(d.import!=null){
    const next=local.slice();
    for(const b of imported){
     const fields=Number.isFinite(b.ms)?['ms','label','tag','note']:['rx','ry','rz','label','tag','note'];
     if(!next.some(x=>fields.every(k=>x[k]===b[k])))next.push(b);
    }
    if(next.length>24){status.textContent='合并后超过 24 条，请先整理本机书签';return;}
    save(next);
   }else if(d.share!=null){
    const hash=store.encode({v:2,s:state.songId,d:state.diff,w:state.weId,m:state.mirror,r:state.revision,
     b:list.map(b=>[b.label,b.tag,b.note,b.rx,b.ry,b.rz,b.ms])});
    if(hash.length>48000){status.textContent='链接过长，请缩短批注';return;}
    const url=location.origin+'/#study='+hash;
    window.DeepChuniArcade151.copyText(url).then(ok=>{
     if(ok)status.textContent='已复制分享链接';
     else{const input=document.createElement('input');input.value=url;status.replaceChildren(input);input.select();}
    });
   }
  };
 }
 button.onclick=()=>{
  viewer.pause();
  const ms=viewer.getOverview()?.centerTime();
  position=Number.isFinite(ms)?Math.max(0,Math.round(ms)):null;
  draw();
  if(typeof DialogStack!=='undefined')DialogStack.open(panel);else panel.showModal();
 };
 return {
  update(next){
   const nextKey=store.key(next.songId,next.diff,next.weId);
   if(key!==nextKey){
    imported=shared?.bookmarks.length&&store.key(shared.songId,shared.diff,shared.weId)===nextKey?shared.bookmarks:null;
    shared=null;
   }
   key=nextKey;state=next;button.disabled=false;
  },
  destroy(){panel.close();panel.remove();}
 };
}
