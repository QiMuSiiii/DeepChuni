// Shared rich-text sanitizer and converters. Safe in the Worker, player site, and admin console.
(function(root){
 const ALLOWED=new Set(['p','br','h1','h2','h3','strong','b','em','i','u','s','strike','sub','sup','span','ul','ol','li','blockquote','pre','code','hr','a','div']);
 const VOID=new Set(['br','hr']);
 const SKIP=new Set(['script','style','iframe','object','embed','svg','math','link','meta','noscript','template','form','textarea','select','option','button','input','frame','frameset','applet','base']);
 const FONT_STACKS=[
  'inherit',
  '"HarmonyOS Sans SC","MiSans","PingFang SC","Hiragino Sans GB","Microsoft YaHei UI","Microsoft YaHei",sans-serif',
  '"Songti SC","SimSun","NSimSun","Noto Serif SC",serif',
  'KaiTi,STKaiti,"Kaiti SC",serif',
  'ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace'
 ];
 const FONT_SIZES=new Set(['12px','14px','16px','18px','20px','24px']);
 const NAMED_COLORS=new Set(['black','white','red','green','blue','navy','teal','purple','maroon','olive','gray','grey','silver','orange','crimson','indigo','brown','gold']);
 const LOOKS_RICH=/<(?:p|div|br|h[1-3]|ul|ol|li|blockquote|pre|code|hr|strong|b|em|i|u|s|strike|span|a|sub|sup)\b/i;
 const BLOCK=new Set(['p','div','h1','h2','h3','ul','ol','li','blockquote','pre']);

 function escapeHtml(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 }
 function decodeEntities(value){
  return String(value??'').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(all,ent)=>{
   const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
   if(ent[0]!=='#')return named[ent.toLowerCase()]??all;
   const hex=ent[1]==='x'||ent[1]==='X';
   const n=parseInt(ent.slice(hex?2:1),hex?16:10);
   if(!Number.isFinite(n)||n<0||n>0x10ffff)return '';
   try{return String.fromCodePoint(n);}catch{return '';}
  });
 }
 function looksLikeRichHtml(value){return LOOKS_RICH.test(String(value??''));}
 function normalizeFont(value){return String(value||'').replace(/['"]/g,'').replace(/\s+/g,'').toLowerCase();}
 const FONT_KEYS=new Set(FONT_STACKS.map(normalizeFont));
 function isSafeColor(value){
  const v=String(value||'').trim().toLowerCase();
  if(NAMED_COLORS.has(v))return true;
  if(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v))return true;
  const rgb=v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/);
  if(!rgb)return false;
  return [rgb[1],rgb[2],rgb[3]].every(n=>Number(n)<=255);
 }
 function sanitizeStyle(style){
  const out=[];
  for(const part of String(style||'').split(';')){
   const i=part.indexOf(':');
   if(i<0)continue;
   const prop=part.slice(0,i).trim().toLowerCase();
   let val=decodeEntities(part.slice(i+1)).trim();
   if(!val||/expression|url\s*\(|javascript:|@import|behavior|-moz-binding|attr\s*\(/i.test(val))continue;
   if(prop==='color'||prop==='background-color'){if(!isSafeColor(val))continue;}
   else if(prop==='font-size'){if(!FONT_SIZES.has(val.toLowerCase()))continue;val=val.toLowerCase();}
   else if(prop==='font-family'){if(!FONT_KEYS.has(normalizeFont(val)))continue;}
   else if(prop==='text-align'){val=val.toLowerCase();if(!/^(left|center|right)$/.test(val))continue;}
   else if(prop==='font-weight'){val=val.toLowerCase();if(!/^(normal|bold|[4-7]00)$/.test(val))continue;}
   else if(prop==='font-style'){val=val.toLowerCase();if(!/^(normal|italic)$/.test(val))continue;}
   else if(prop==='text-decoration'||prop==='text-decoration-line'){val=val.toLowerCase();if(!/^(none|underline|line-through|underline line-through)$/.test(val))continue;}
   else continue;
   out.push(prop+':'+val);
  }
  return out.join(';');
 }
 function safeHref(href){
  const raw=decodeEntities(String(href||'')).trim();
  if(!/^https?:\/\/[^\s<>"'\\]+$/i.test(raw))return '';
  if(typeof URL==='function'){
   try{
    const url=new URL(raw);
    if(url.protocol!=='http:'&&url.protocol!=='https:')return '';
    return url.href;
   }catch{return '';}
  }
  return raw;
 }
 function parseAttrs(raw){
  const attrs=[];
  const re=/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while((m=re.exec(raw)))attrs.push([m[1].toLowerCase(),m[2]??m[3]??m[4]??'']);
  return attrs;
 }
 function sanitizeAttrs(tag,raw){
  const attrs=parseAttrs(raw);
  const out=[];
  let style='';
  for(const [name,value] of attrs){
   if(name.startsWith('on')||name==='src'||name==='srcset'||name==='xlink:href'||name==='formaction')continue;
   if(name==='style'){style=sanitizeStyle(value);continue;}
   if(tag==='a'&&name==='href'){const href=safeHref(value);if(href)out.push(['href',href]);continue;}
   if((tag==='ul'||tag==='ol')&&name==='class'&&/\brte-todo\b/.test(value)){out.push(['class','rte-todo']);continue;}
   if(tag==='li'&&name==='data-checked'&&/^[01]$/.test(value)){out.push(['data-checked',value]);continue;}
   if(tag==='li'&&name==='class'&&/\brte-todo-item\b/.test(value)){out.push(['class','rte-todo-item']);continue;}
  }
  if(style)out.push(['style',style]);
  if(tag==='a'){
   if(!out.some(([n])=>n==='href'))return null;
   out.push(['rel','noopener noreferrer'],['target','_blank']);
  }
  return out.map(([n,v])=>' '+n+'="'+escapeHtml(v)+'"').join('');
 }
 function sanitizeRichHtml(input){
  const src=String(input??'');
  let i=0,out='',skip=null,skipDepth=0;
  const stack=[];
  const len=src.length;
  while(i<len){
   if(src[i]!=='<'){
    const next=src.indexOf('<',i);
    const text=src.slice(i,next<0?len:next);
    if(!skip)out+=escapeHtml(decodeEntities(text));
    i=next<0?len:next;
    continue;
   }
   if(src.startsWith('<!--',i)){
    const end=src.indexOf('-->',i+4);
    i=end<0?len:end+3;
    continue;
   }
   const close=src[i+1]==='/';
   const start=i+(close?2:1);
   const nameMatch=src.slice(start).match(/^([a-zA-Z][a-zA-Z0-9:-]*)/);
   if(!nameMatch){if(!skip)out+='&lt;';i++;continue;}
   const tag=nameMatch[1].toLowerCase();
   const gt=src.indexOf('>',start+nameMatch[1].length);
   if(gt<0){if(!skip)out+=escapeHtml(src.slice(i));break;}
   const raw=src.slice(start+nameMatch[1].length,gt);
   const selfClosing=VOID.has(tag)||/\/\s*$/.test(raw);
   i=gt+1;
   if(skip){
    if(tag===skip){
     if(close){skipDepth--;if(skipDepth<=0)skip=null;}
     else if(!selfClosing)skipDepth++;
    }
    continue;
   }
   if(SKIP.has(tag)){
    if(!close&&!selfClosing){skip=tag;skipDepth=1;}
    continue;
   }
   if(!ALLOWED.has(tag))continue;
   if(close){
    const idx=stack.lastIndexOf(tag);
    if(idx<0)continue;
    while(stack.length>idx){const open=stack.pop();out+='</'+open+'>';}
    continue;
   }
   const attrs=sanitizeAttrs(tag,raw);
   if(attrs==null)continue;
   if(VOID.has(tag)){out+='<'+tag+attrs+'>';continue;}
   out+='<'+tag+attrs+'>';
   if(!selfClosing)stack.push(tag);
  }
  while(stack.length)out+='</'+stack.pop()+'>';
  return out;
 }
 function htmlToPlain(html){
  let text=String(html??'');
  text=text.replace(/<\s*br\s*\/?\s*>/gi,'\n');
  text=text.replace(/<\/(?:p|div|h[1-3]|li|blockquote|pre|tr)>/gi,'\n');
  text=text.replace(/<li\b[^>]*>/gi,'• ');
  text=text.replace(/<[^>]+>/g,'');
  text=decodeEntities(text).replace(/\u00a0/g,' ');
  return text.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 }
 function plainToEditorHtml(text){
  return escapeHtml(String(text??'').replace(/\r\n?/g,'\n')).replace(/\n/g,'<br>');
 }
 function visibleLength(value){
  const raw=String(value??'');
  const plain=looksLikeRichHtml(raw)?htmlToPlain(sanitizeRichHtml(raw)):raw.replace(/\r\n?/g,'\n').trim();
  return [...plain].length;
 }
 function hasRichFormatting(html){
  const clean=String(html??'');
  if(/\s(?:style|href|class|data-checked)=/i.test(clean))return true;
  return /<\/?(?:h[1-3]|ul|ol|li|blockquote|pre|code|hr|strong|b|em|i|u|s|strike|sub|sup|span|a)\b/i.test(clean);
 }
 function toEditorHtml(value){
  const raw=String(value??'');
  if(!raw||raw==='[图片]')return '';
  return looksLikeRichHtml(raw)?sanitizeRichHtml(raw):plainToEditorHtml(raw);
 }
 function toStorage(value){
  const raw=String(value??'').replace(/\r\n?/g,'\n');
  if(!raw.trim())return '';
  if(!looksLikeRichHtml(raw))return raw.trim();
  const clean=sanitizeRichHtml(raw);
  if(!hasRichFormatting(clean))return htmlToPlain(clean);
  return clean;
 }
 function renderHtml(value){
  const raw=String(value??'');
  if(!raw||raw==='[图片]')return '';
  if(!looksLikeRichHtml(raw))return escapeHtml(raw);
  return sanitizeRichHtml(raw);
 }
 function isRichStored(value){return looksLikeRichHtml(value)&&hasRichFormatting(sanitizeRichHtml(value));}
 function paint(root){
  if(!root||typeof root.querySelectorAll!=='function')return;
  root.querySelectorAll('[style]').forEach(node=>{
   const safe=sanitizeStyle(node.getAttribute('style')||'');
   node.removeAttribute('style');
   if(!safe)return;
   for(const part of safe.split(';')){
    const i=part.indexOf(':');
    if(i<0)continue;
    node.style.setProperty(part.slice(0,i),part.slice(i+1));
   }
  });
  root.querySelectorAll('a[href]').forEach(a=>{
   const href=safeHref(a.getAttribute('href')||'');
   if(!href){a.removeAttribute('href');return;}
   a.setAttribute('href',href);
   a.setAttribute('rel','noopener noreferrer');
   a.setAttribute('target','_blank');
  });
 }
 function excerpt(value,max=48){
  const raw=String(value??'');
  const plain=looksLikeRichHtml(raw)?htmlToPlain(sanitizeRichHtml(raw)):raw.replace(/\s+/g,' ').trim();
  const chars=[...plain];
  return chars.length>max?chars.slice(0,max).join(''):plain;
 }
 const api={escapeHtml,looksLikeRichHtml,sanitizeRichHtml,sanitizeStyle,htmlToPlain,plainToEditorHtml,visibleLength,hasRichFormatting,toEditorHtml,toStorage,renderHtml,isRichStored,paint,excerpt,FONT_STACKS,FONT_SIZES:[...FONT_SIZES]};
 root.DeepRichText=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
