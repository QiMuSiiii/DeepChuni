// Tells the visual changes a diff announces from the ones it does not (`dx:style-golden --explain`).
// A style difference is explained when a rule that changed targets the element or one of its ancestors,
// or when its markup changed under a name the diff touches. Pure position and size changes are explained
// as knock-on effects, but only in a page state that also has an explained change. Everything else is
// reported as unexplained: rules for whole-page selectors (:root, html, body, *) explain nothing, so a
// changed global variable always needs a person to look.
import {execFileSync} from 'node:child_process';

// Rules of a stylesheet as "at-rules | selector" → declarations, flattened.
export function cssRules(css){
 const rules=new Map(),stack=[];let buffer='';
 const text=css.replace(/\/\*[\s\S]*?\*\//g,'');
 const flush=()=>{
  const declarations=buffer.trim();buffer='';
  if(!declarations||!stack.length)return;
  const own=stack.at(-1),key=stack.slice(0,-1).concat(own).join(' | ');
  // The last declaration of a rule may end without a semicolon.
  rules.set(key,(rules.get(key)||'').replace(/[^;]$/,'$&;')+declarations.replace(/\s+/g,' '));
 };
 for(let i=0,quote='';i<text.length;i++){
  const c=text[i];
  if(quote){buffer+=c;if(c===quote&&text[i-1]!=='\\')quote='';continue;}
  if(c==='"'||c==="'"){quote=c;buffer+=c;}
  else if(c==='{'){
   // What precedes "{" is a prelude; anything before the last ";" belongs to the enclosing rule.
   const cut=buffer.lastIndexOf(';'),prelude=buffer.slice(cut+1).trim().replace(/\s+/g,' ');
   buffer=buffer.slice(0,cut+1);flush();stack.push(prelude);
  }else if(c==='}'){flush();stack.pop();}
  else buffer+=c;
 }
 return rules;
}
const list=s=>{const out=[];let depth=0,one='';for(const c of s){if(c==='(')depth++;if(c===')')depth--;if(c===','&&!depth){out.push(one.trim());one='';}else one+=c;}return out.concat(one.trim()).filter(Boolean);};
// Every rule of a set of stylesheets with its declarations in a fixed order. A rule that only moved, within
// a file or to another one, is the same rule: what its new position changes stays unexplained.
function collect(sheets){
 const out=new Map();
 for(const css of [sheets].flat())for(const [key,text] of cssRules(css))out.set(key,(out.get(key)||[]).concat(text.split(';').map(d=>d.trim()).filter(Boolean)));
 for(const [key,declarations] of out)out.set(key,declarations.sort().join(';'));
 return out;
}
// The full selectors of the rules that differ, with nested rules resolved against their parents.
export function changedSelectors(before,after){
 const a=collect(before),b=collect(after),out=new Set();
 for(const key of new Set([...a.keys(),...b.keys()]))if(a.get(key)!==b.get(key)){
  const full=key.split(' | ').filter(p=>!p.startsWith('@')).reduce((parents,own)=>parents.flatMap(p=>list(own).map(o=>o.includes('&')?o.replaceAll('&',p):(p+' '+o).trim())),['']);
  for(const s of full)if(s)out.add(s);
 }
 return [...out];
}
const GLOBAL=/^(\*|html|body|:root|:host|main)$/;
// Each alternative of :is() and :where() as a selector of its own.
function alternatives(selector){
 const m=selector.match(/:(?:is|where)\(((?:[^()]|\([^()]*\))*)\)/);if(!m)return [selector];
 const before=selector.slice(0,m.index),after=selector.slice(m.index+m[0].length);
 return list(m[1]).flatMap(x=>alternatives(before+(/[\w-]$/.test(before)&&/^[a-z]/i.test(x)?'':x)+after));
}
// What a selector targets: elements that have all of `own` (classes, ids, tag). A bare tag counts only
// inside an element that has all of `within`. A selector that names neither targets the whole page: nothing.
export function targets(selector){
 const plain=selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g,'').replace(/\[[^\]]*\]/g,''),out=new Map();
 for(const one of alternatives(plain)){
  const parts=one.replace(/::?[\w-]+(\([^)]*\))?/g,'').split(/[\s>+~]+/).filter(Boolean),names=p=>p.match(/[.#][\w-]+/g)||[];
  const last=parts.pop()||'',tag=last.match(/^[a-z][\w-]*/i)?.[0].toLowerCase(),own=[...names(last),...(tag?[tag]:[])];
  const within=names(last).length?undefined:parts.reverse().map(names).find(n=>n.length);
  if(names(last).length||(tag&&!GLOBAL.test(tag)&&within))out.set(own+'|'+within,within?{own,within}:{own});
 }
 return [...out.values()];
}

const LAYOUT=new Set(['box','top','right','bottom','left','width','height','transform-origin','perspective-origin']);
// An element that moved or changed size; an auto margin that centres it changes by the same amount on
// both sides. Any other margin change is a style change.
function onlyMoved({kind,changes}){
 if(kind!=='changed')return false;
 const by=new Map(changes.map(c=>[c.prop,c])),px=v=>parseFloat(v),near=(a,b)=>Math.abs(px(a)-px(b))<.05;
 const centred=(a,b)=>by.has('box')&&by.has(a)&&by.has(b)&&near(by.get(a).before,by.get(b).before)&&near(by.get(a).after,by.get(b).after);
 const auto=new Set([['margin-top','margin-bottom'],['margin-left','margin-right']].filter(p=>centred(...p)).flat());
 return changes.every(c=>LAYOUT.has(c.prop)||auto.has(c.prop));
}
// The differences of one page state that the diff does not explain. `styles`: targets of changed rules.
// `markup`: class and id names that scripts and pages use more or less often than before.
export function explainState(before,after,diffs,{styles,markup}){
 const cache=new Map();
 const names=key=>{
  if(!cache.has(key)){
   const last=key.split('>').at(-1),el=after[key]||before[key]||{};
   const cls=[before[key]?.cls,after[key]?.cls].filter(Boolean).join(' ').split(/\s+/).filter(Boolean).map(c=>'.'+c);
   cache.set(key,[...cls,...(last.startsWith('#')?[last]:[last.split(':')[0]]),...(el.tag?[el.tag]:[])]);
  }
  return cache.get(key);
 };
 const lineage=key=>{const parts=key.replace(/::.*$/,'').split('>'),out=[];for(let i=parts.length;i>0;i--)out.push(parts.slice(0,i).join('>'));return out;};
 const has=(key,all)=>all.every(n=>names(key).includes(n)),matched=new Map();
 const hit=key=>{if(!matched.has(key))matched.set(key,styles.some(t=>has(key,t.own)&&(!t.within||lineage(key).slice(1).some(k=>has(k,t.within)))));return matched.get(key);};
 const styled=key=>lineage(key).some(hit),marked=key=>lineage(key).some(k=>names(k).some(n=>markup.has(n)));
 const markupChanged=d=>d.kind!=='changed'||d.changes.some(c=>c.prop==='class');
 const explained=new Set(),pending=[],layout=[];
 for(const d of diffs){
  if(onlyMoved(d))layout.push(d);
  else if(styled(d.key)||(markupChanged(d)&&marked(d.key)))explained.add(d.key);
  else pending.push(d);
 }
 // Inherited: an ancestor whose markup or style change is explained explains its content.
 const unexplained=pending.filter(d=>!lineage(d.key).slice(1).some(k=>explained.has(k)));
 return unexplained.concat(explained.size?[]:layout);
}

// How often scripts and pages set each class and id name.
function markupNames(texts){
 const count=new Map();
 for(const text of texts)for(const [,kind,value,listed] of text.matchAll(/\b(class|className|id)\s*=\s*\\?["'`]([^"'`<>]{0,400})|\bclassList\.\w+\(([^)]{0,200})\)/g))
  for(const [w] of (value??listed).matchAll(/[A-Za-z][\w-]*/g)){const n=(kind==='id'?'#':'.')+w;count.set(n,(count.get(n)||0)+1);}
 return count;
}
export function changedMarkup(before,after){
 const a=markupNames([before].flat()),b=markupNames([after].flat());
 return new Set([...a.keys(),...b.keys()].filter(n=>a.get(n)!==b.get(n)));
}
// What the diff between two versions of src/ touches. `head` null means the working tree.
export function changedNames(base,head,{git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:512*2**20,stdio:['ignore','pipe','pipe']}),readHead}){
 const files=git('diff','--name-only','--no-renames',...(head?[base,head]:[base]),'--','src').split('\n').filter(Boolean);
 const at=(ref,file)=>{try{return ref?git('cat-file','blob',`${ref}:${file}`):readHead(file);}catch{return '';}};
 const versions=re=>[base,head].map(ref=>files.filter(f=>re.test(f)).map(f=>at(ref,f)));
 const styles=[...new Map(changedSelectors(...versions(/\.css$/)).flatMap(targets).map(t=>[JSON.stringify(t),t])).values()];
 const markup=changedMarkup(...versions(/\.(js|mjs|html)$/));
 return {styles,markup,files};
}
