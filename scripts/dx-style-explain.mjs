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
  rules.set(key,(rules.get(key)||'')+declarations.replace(/\s+/g,' '));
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
// The full selectors of the rules that differ, with nested rules resolved against their parents.
export function changedSelectors(before,after){
 const a=cssRules(before),b=cssRules(after),out=new Set();
 for(const key of new Set([...a.keys(),...b.keys()]))if(a.get(key)!==b.get(key)){
  const full=key.split(' | ').filter(p=>!p.startsWith('@')).reduce((parents,own)=>parents.flatMap(p=>list(own).map(o=>o.includes('&')?o.replaceAll('&',p):(p+' '+o).trim())),['']);
  for(const s of full)if(s)out.add(s);
 }
 return [...out];
}
const GLOBAL=/^(\*|html|body|:root|:host|main)$/;
// What a selector targets: the classes and ids of its last part ({own}); for a bare tag, the tag inside
// the nearest named part ({own, within}). A selector with neither targets the whole page: nothing.
export function targets(selector){
 // :not() says what is not meant; the alternatives of :is() and :where() all count.
 const flat=selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g,'').replace(/\[[^\]]*\]/g,'').replace(/:(?:is|where)\(([^()]*)\)/g,(_,x)=>list(x).map(p=>p.split(/[\s>+~]+/).at(-1)).join('')).replace(/::?[\w-]+(\([^)]*\))?/g,'');
 const parts=flat.split(/[\s>+~]+/).filter(Boolean),names=p=>p.match(/[.#][\w-]+/g)||[],last=parts.pop()||'';
 if(names(last).length)return [{own:names(last)}];
 const within=parts.reverse().map(names).find(n=>n.length);
 return last&&!GLOBAL.test(last)&&within?[{own:[last.toLowerCase()],within}]:[];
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
// The differences of one page state that the diff does not explain. `styles`: targets of changed rules. `markup`: names in changed lines of scripts and pages.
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
 const named=(key,wanted)=>lineage(key).some(k=>names(k).some(n=>wanted(n)));
 const byRule=new Map(),tagRules=[];
 for(const t of styles)if(t.within)tagRules.push(t);else for(const n of t.own)byRule.set(n,true);
 const styled=key=>named(key,n=>byRule.has(n))||lineage(key).some(k=>tagRules.some(t=>names(k).includes(t.own[0])&&named(k,n=>t.within.includes(n))));
 const markupChanged=d=>d.kind!=='changed'||d.changes.some(c=>c.prop==='class');
 const explained=new Set(),pending=[],layout=[];
 for(const d of diffs){
  if(onlyMoved(d))layout.push(d);
  else if(styled(d.key)||(markupChanged(d)&&named(d.key,n=>markup.has(n))))explained.add(d.key);
  else pending.push(d);
 }
 // Inherited: an ancestor whose markup or style change is explained explains its content.
 const unexplained=pending.filter(d=>!lineage(d.key).slice(1).some(k=>explained.has(k)));
 return unexplained.concat(explained.size?[]:layout);
}

// What the diff between two versions of src/ touches. `head` null means the working tree.
export function changedNames(base,head,{git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:512*2**20,stdio:['ignore','pipe','pipe']}),readHead}){
 const range=head?[base,head]:[base],styles=[],markup=new Set();
 const seen=new Set(),files=git('diff','--name-only','--no-renames',...range,'--','src').split('\n').filter(Boolean);
 const at=(ref,file)=>{try{return ref?git('cat-file','blob',`${ref}:${file}`):readHead(file);}catch{return '';}};
 for(const file of files.filter(f=>f.endsWith('.css')))for(const s of changedSelectors(at(base,file),at(head,file)))for(const t of targets(s)){const k=JSON.stringify(t);if(!seen.has(k)){seen.add(k);styles.push(t);}}
 const code=files.filter(f=>/\.(js|mjs|html)$/.test(f));
 // By word: some of these files are one very long line.
 if(code.length)for(const line of git('diff','-U0','--word-diff=porcelain','--word-diff-regex=[A-Za-z0-9_-]+|[^[:space:]]',...range,'--',...code).split('\n')){
  if(/^[+-](?![+-])/.test(line))for(const [w] of line.slice(1).matchAll(/[A-Za-z][\w-]{3,}/g)){markup.add('.'+w);markup.add('#'+w);}
 }
 return {styles,markup,files};
}
