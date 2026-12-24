// Shared contenteditable toolbar. No inline handlers; works under script-src 'self'.
(function(root){
 const RT=()=>root.DeepRichText;
 const COLORS=['#1f2937','#b42318','#b54708','#027a48','#175cd3','#6938ef','#c11574','#ffffff'];
 const MARKS=['#fef08a','#bbf7d0','#bfdbfe','#fbcfe8','#fed7aa','#e9d5ff','#fecaca','#e5e7eb'];
 const FONTS=[
  ['默认字体',''],
  ['黑体','"HarmonyOS Sans SC","MiSans","PingFang SC","Hiragino Sans GB","Microsoft YaHei UI","Microsoft YaHei",sans-serif'],
  ['宋体','"Songti SC","SimSun","NSimSun","Noto Serif SC",serif'],
  ['楷体','KaiTi,STKaiti,"Kaiti SC",serif'],
  ['等宽','ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace']
 ];
 const SIZES=['12','14','16','18','20','24'];
 const mounted=new WeakMap();

 function btn(cmd,label,title){
  return '<button type="button" class="rte-btn" data-rte="'+cmd+'" title="'+title+'" aria-label="'+title+'">'+RT().escapeHtml(label)+'</button>';
 }
 function toolbarHtml(){
  return '<div class="rte-toolbar" role="toolbar" aria-label="排版工具">'+
   btn('undo','↶','撤销')+btn('redo','↷','重做')+btn('clear','⌫','清除格式')+
   '<span class="rte-sep" aria-hidden="true"></span>'+
   '<label class="rte-select-wrap"><span class="rte-sr">段落</span><select data-rte="block" aria-label="段落样式"><option value="p">正文</option><option value="h1">标题 1</option><option value="h2">标题 2</option><option value="h3">标题 3</option></select></label>'+
   '<label class="rte-select-wrap"><span class="rte-sr">字体</span><select data-rte="font" aria-label="字体">'+FONTS.map(([n,v])=>'<option value="'+RT().escapeHtml(v)+'">'+n+'</option>').join('')+'</select></label>'+
   '<label class="rte-select-wrap"><span class="rte-sr">字号</span><select data-rte="size" aria-label="字号">'+SIZES.map(n=>'<option value="'+n+'"'+(n==='16'?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
   '<span class="rte-sep" aria-hidden="true"></span>'+
   btn('bold','B','加粗')+btn('italic','I','斜体')+btn('underline','U','下划线')+btn('strike','S','删除线')+
   btn('sub','X₂','下标')+btn('sup','X²','上标')+
   '<span class="rte-sep" aria-hidden="true"></span>'+
   '<button type="button" class="rte-btn rte-color-btn" data-rte="color" title="文字颜色" aria-label="文字颜色">A</button>'+
   '<button type="button" class="rte-btn rte-mark-btn" data-rte="mark" title="文字高亮" aria-label="文字高亮">▇</button>'+
   '<span class="rte-sep" aria-hidden="true"></span>'+
   btn('ul','•','无序列表')+btn('ol','1.','有序列表')+btn('todo','☑','待办清单')+
   btn('left','左','左对齐')+btn('center','中','居中')+btn('right','右','右对齐')+
   btn('quote','“','引用')+btn('code','码','行内代码')+btn('pre','{}','代码块')+
   btn('hr','―','分隔线')+btn('link','链','插入链接')+
   '</div>'+
   '<div class="rte-pop" hidden></div>';
 }
 // Players write a few lines: the buttons stay behind 「排版」 and say in words what they do.
 function simpleToolbarHtml(){
  return '<div class="rte-toolbar" role="toolbar" aria-label="排版" hidden>'+
   [['bold','加粗'],['heading','标题'],['ul','列表'],['quote','引用'],['color','文字颜色'],['link','链接'],['clear','清除排版']].map(([cmd,label])=>'<button type="button" class="rte-btn" data-rte="'+cmd+'">'+label+'</button>').join('')+
   '</div><div class="rte-pop" hidden></div>';
 }
 function closestSurface(node){
  while(node){
   if(node.classList?.contains('rte-surface'))return node;
   node=node.parentNode;
  }
  return null;
 }
 function saveRange(surface){
  const sel=root.getSelection?.();
  if(!sel||!sel.rangeCount)return null;
  const range=sel.getRangeAt(0);
  return surface.contains(range.commonAncestorContainer)?range.cloneRange():null;
 }
 function restoreRange(range){
  if(!range)return;
  const sel=root.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
 }
 function exec(cmd,value){
  try{document.execCommand(cmd,false,value);}catch{}
 }
 function wrapTag(surface,tag){
  surface.focus();
  const sel=root.getSelection();
  if(!sel.rangeCount)return;
  const range=sel.getRangeAt(0);
  if(range.collapsed){exec(tag==='strong'?'bold':tag==='em'?'italic':tag==='u'?'underline':'strikeThrough');return;}
  const node=document.createElement(tag);
  try{range.surroundContents(node);}
  catch{const frag=range.extractContents();node.append(frag);range.insertNode(node);}
  sel.removeAllRanges();
  const next=document.createRange();
  next.selectNodeContents(node);
  sel.addRange(next);
 }
 function wrapStyle(surface,prop,value){
  surface.focus();
  const sel=root.getSelection();
  if(!sel.rangeCount)return;
  const range=sel.getRangeAt(0);
  if(range.collapsed){
   exec('styleWithCSS',true);
   if(prop==='color')exec('foreColor',value);
   else if(prop==='background-color')exec('hiliteColor',value);
   else if(prop==='font-size'){
    exec('fontSize','4');
    surface.querySelectorAll('font[size],span[style*="font-size"]').forEach(n=>{
     if(n.tagName==='FONT'){
      const span=document.createElement('span');
      span.style.fontSize=value;
      span.innerHTML=n.innerHTML;
      n.replaceWith(span);
     }else n.style.fontSize=value;
    });
   }
   return;
  }
  const span=document.createElement('span');
  span.style.setProperty(prop,value);
  try{range.surroundContents(span);}
  catch{
   const frag=range.extractContents();
   span.append(frag);
   range.insertNode(span);
  }
  sel.removeAllRanges();
  const next=document.createRange();
  next.selectNodeContents(span);
  sel.addRange(next);
 }
 function serializeSurface(surface){
  const clone=surface.cloneNode(true);
  clone.querySelectorAll('[style]').forEach(node=>{
   const parts=[];
   for(const prop of ['color','background-color','font-size','font-family','text-align']){
    const val=node.style.getPropertyValue(prop);
    if(val)parts.push(prop+':'+val);
   }
   if(parts.length)node.setAttribute('style',parts.join(';'));
   else node.removeAttribute('style');
  });
  clone.querySelectorAll('font').forEach(font=>{
   const span=document.createElement('span');
   if(font.color)span.style.color=font.color;
   span.innerHTML=font.innerHTML;
   font.replaceWith(span);
  });
  const html=clone.innerHTML;
  if(!RT().hasRichFormatting(html)){
   return String(surface.innerText||'').replace(/\u00a0/g,' ').replace(/\n+$/,'').trim();
  }
  return RT().toStorage(html);
 }
 function setSurfaceValue(surface,value){
  surface.innerHTML=RT().toEditorHtml(value)||'';
  RT().paint(surface);
 }
 function syncPlaceholder(surface){
  const empty=!surface.textContent.replace(/\u00a0/g,' ').trim()&&!surface.querySelector('img,hr,li');
  surface.classList.toggle('is-empty',empty);
 }
 function fieldValue(el){
  if(!el)return '';
  if(el.classList?.contains('rte-surface')||el.isContentEditable)return serializeSurface(el);
  const host=el.closest?.('.rte')||el.parentElement?.querySelector?.('.rte-surface');
  if(host?.classList?.contains('rte-surface'))return serializeSurface(host);
  return el.value||'';
 }
 function setFieldValue(el,value){
  if(!el)return;
  const surface=el.classList?.contains('rte-surface')?el:el.parentElement?.querySelector?.('.rte-surface')||document.getElementById(el.id);
  if(surface?.classList?.contains('rte-surface')){setSurfaceValue(surface,value);syncPlaceholder(surface);return;}
  el.value=value||'';
 }
 function mount(target,opts={}){
  const source=typeof target==='string'?document.querySelector(target):target;
  if(!source)return null;
  if(mounted.has(source))return mounted.get(source);
  const simple=!!opts.simple;
  const id=opts.id||source.id||'';
  const max=Number(opts.max||source.getAttribute('maxlength')||0)||0;
  const placeholder=opts.placeholder||source.getAttribute('placeholder')||'';
  const initial=opts.value!=null?opts.value:(source.value||'');
  const wrap=document.createElement('div');
  wrap.className='rte'+(simple?' rte-simple':'');
  const area='<div class="rte-surface" contenteditable="true" role="textbox" aria-multiline="true"></div>',count='<span class="rte-count" hidden></span>';
  wrap.innerHTML=simple?area+'<div class="rte-meta"><button type="button" class="rte-btn" data-rte="more" aria-expanded="false">排版</button>'+count+'</div>'+simpleToolbarHtml():toolbarHtml()+area+'<div class="rte-meta">'+count+'</div>';
  const surface=wrap.querySelector('.rte-surface');
  if(id)surface.id=id;
  if(placeholder)surface.dataset.placeholder=placeholder;
  surface.setAttribute('aria-label',opts.label||placeholder||'正文');
  if(source.tagName==='TEXTAREA'||source.tagName==='INPUT'){
   source.replaceWith(wrap);
  }else{
   source.replaceChildren(wrap);
  }
  setSurfaceValue(surface,initial);
  syncPlaceholder(surface);
  const countEl=wrap.querySelector('.rte-count');
  const pop=wrap.querySelector('.rte-pop');
  function refreshCount(){
   if(!max){countEl.hidden=true;return;}
   const n=RT().visibleLength(serializeSurface(surface));
   countEl.hidden=false;
   countEl.textContent=n+' / '+max;
   countEl.classList.toggle('is-over',n>max);
  }
  refreshCount();
  let saved=null;
  wrap.addEventListener('mousedown',e=>{
   if(e.target.closest('button,select')){
    saved=saveRange(surface);
    if(e.target.closest('button'))e.preventDefault();
   }
  });
  function run(cmd){
   surface.focus();
   restoreRange(saved||saveRange(surface));
   if(cmd==='undo')exec('undo');
   else if(cmd==='redo')exec('redo');
   else if(cmd==='clear'){exec('removeFormat');exec('unlink');exec('formatBlock','p');}
   else if(cmd==='bold')wrapTag(surface,'strong');
   else if(cmd==='italic')wrapTag(surface,'em');
   else if(cmd==='underline')wrapTag(surface,'u');
   else if(cmd==='strike')wrapTag(surface,'s');
   else if(cmd==='sub')exec('subscript');
   else if(cmd==='sup')exec('superscript');
   else if(cmd==='ul')exec('insertUnorderedList');
   else if(cmd==='ol')exec('insertOrderedList');
   else if(cmd==='left')exec('justifyLeft');
   else if(cmd==='center')exec('justifyCenter');
   else if(cmd==='right')exec('justifyRight');
   else if(cmd==='heading')exec('formatBlock',document.queryCommandValue('formatBlock')==='h2'?'p':'h2');
   else if(cmd==='quote')exec('formatBlock','blockquote');
   else if(cmd==='code'){
    const sel=root.getSelection();
    if(sel.rangeCount&&!sel.getRangeAt(0).collapsed){
     const code=document.createElement('code');
     try{sel.getRangeAt(0).surroundContents(code);}
     catch{exec('insertHTML','<code>'+RT().escapeHtml(sel.toString())+'</code>');}
    }
   }
   else if(cmd==='pre')exec('formatBlock','pre');
   else if(cmd==='hr')exec('insertHorizontalRule');
   else if(cmd==='todo'){
    exec('insertHTML','<ul class="rte-todo"><li class="rte-todo-item" data-checked="0">待办事项</li></ul>');
   }
   else if(cmd==='link'){
    pop.hidden=false;
    pop.innerHTML='<label>链接地址<input type="url" class="rte-link-input" placeholder="https://" inputmode="url"></label><button type="button" class="rte-btn" data-rte="link-ok">插入</button><button type="button" class="rte-btn" data-rte="link-cancel">取消</button>';
    pop.querySelector('input')?.focus();
    return;
   }
   else if(cmd==='link-ok'){
    const href=RT().sanitizeRichHtml('<a href="'+(pop.querySelector('input')?.value||'')+'">x</a>');
    const safe=(href.match(/href="([^"]+)"/)||[])[1];
    pop.hidden=true;
    if(!safe)return;
    restoreRange(saved);
    const text=root.getSelection()?.toString()||safe;
    exec('insertHTML','<a href="'+RT().escapeHtml(safe)+'" rel="noopener noreferrer" target="_blank">'+RT().escapeHtml(text)+'</a>');
   }
   else if(cmd==='link-cancel'){pop.hidden=true;}
   else if(cmd==='color'||cmd==='mark'){
    const colors=cmd==='color'?COLORS:MARKS;
    pop.hidden=false;
    pop.innerHTML='<div class="rte-swatches" role="listbox" aria-label="'+(cmd==='color'?'文字颜色':'高亮颜色')+'">'+colors.map(c=>'<button type="button" class="rte-swatch" data-rte-swatch="'+c+'" data-rte-kind="'+cmd+'" aria-label="'+c+'"></button>').join('')+'</div>';
    pop.querySelectorAll('[data-rte-swatch]').forEach(swatch=>{swatch.style.background=swatch.dataset.rteSwatch;});
    return;
   }
   else if(cmd==='more'){
    const extra=wrap.querySelector('.rte-toolbar');
    const open=extra.hidden;
    extra.hidden=!open;
    if(!open)pop.hidden=true;
    wrap.querySelector('[data-rte="more"]').setAttribute('aria-expanded',String(open));
    return;
   }
   RT().paint(surface);
   syncPlaceholder(surface);
   refreshCount();
   opts.onChange?.(serializeSurface(surface));
  }
  wrap.addEventListener('click',e=>{
   const swatch=e.target.closest('[data-rte-swatch]');
   if(swatch){
    restoreRange(saved);
    wrapStyle(surface,swatch.dataset.rteKind==='mark'?'background-color':'color',swatch.dataset.rteSwatch);
    pop.hidden=true;
    RT().paint(surface);
    refreshCount();
    opts.onChange?.(serializeSurface(surface));
    return;
   }
   const action=e.target.closest('[data-rte]');
   if(!action||action.tagName==='SELECT')return;
   run(action.dataset.rte);
  });
  wrap.addEventListener('change',e=>{
   const sel=e.target.closest('select[data-rte]');
   if(!sel)return;
   surface.focus();
   restoreRange(saved||saveRange(surface));
   if(sel.dataset.rte==='block')exec('formatBlock',sel.value);
   else if(sel.dataset.rte==='font'&&sel.value)wrapStyle(surface,'font-family',sel.value);
   else if(sel.dataset.rte==='size')wrapStyle(surface,'font-size',sel.value+'px');
   RT().paint(surface);
   refreshCount();
   opts.onChange?.(serializeSurface(surface));
  });
  surface.addEventListener('input',()=>{syncPlaceholder(surface);refreshCount();opts.onChange?.(serializeSurface(surface));});
  surface.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='b'){e.preventDefault();exec('bold');}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='i'){e.preventDefault();exec('italic');}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='u'){e.preventDefault();exec('underline');}
  });
  surface.addEventListener('paste',e=>{
   e.preventDefault();
   const html=e.clipboardData?.getData('text/html');
   const text=e.clipboardData?.getData('text/plain')||'';
   if(html)exec('insertHTML',RT().sanitizeRichHtml(html));
   else exec('insertText',text);
   RT().paint(surface);
   syncPlaceholder(surface);
   refreshCount();
  });
  surface.addEventListener('click',e=>{
   const item=e.target.closest('.rte-todo-item');
   if(!item||!surface.contains(item))return;
   if(e.target.closest('a'))return;
   const box=item.getBoundingClientRect();
   if(e.clientX-box.left<22){
    item.dataset.checked=item.dataset.checked==='1'?'0':'1';
    e.preventDefault();
   }
  });
  const api={wrap,surface,getValue:()=>serializeSurface(surface),setValue:v=>{setSurfaceValue(surface,v);syncPlaceholder(surface);refreshCount();},focus:()=>surface.focus()};
  mounted.set(surface,api);
  mounted.set(wrap,api);
  return api;
 }
 function mountAll(rootNode,selector,opts){
  (rootNode||document).querySelectorAll(selector).forEach(el=>mount(el,typeof opts==='function'?opts(el):opts));
 }
 root.DeepRichTextEditor={mount,mountAll,fieldValue,setFieldValue,serializeSurface};
})(typeof globalThis!=='undefined'?globalThis:this);
