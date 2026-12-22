import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// Runs the site's page scripts in Node, without a browser. The scripts share one global scope, so later
// files override earlier ones exactly as on the site.
//   const {run,context}=frontend(['features.js','refactor-domain.js','refactor.js']);
//   context.rows=[…];assert.equal(run('calculateOP(rows,true).op'),80);
const START=`$('#bindBtn').onclick=`;
const read=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
// Source of the page scripts, without the start-up code that needs a real page.
export function pageScripts(files){
 return files.map(file=>{
  const text=read(file);if(file!=='app.js')return text.replace(/^init\(\);$/m,'');
  const end=text.indexOf(START);if(end<0)throw new Error(`src/app.js: start-up marker ${START} not found; update tests/frontend-vm.mjs`);
  return text.slice(0,end);
 }).join('\n');
}
// `files` load after domain.js and app.js; `before` is source that loads first. `fields` maps selectors to
// fake elements, `groups` maps a filter group (diff, level, version, genre) to its checked values, and
// `globals` replaces or adds globals.
export function frontend(files=[],{before='',fields={},groups={},globals={}}={}){
 const checked=selector=>(groups[selector.match(/^\[data-group="(\w+)"\]:checked$/)?.[1]]||[]).map(value=>({value}));
 const context=vm.createContext({console,crypto,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:s=>fields[s]||null,querySelectorAll:checked,addEventListener(){}},...globals});
 vm.runInContext(before+'\n'+pageScripts(['domain.js','app.js',...files]),context);
 return {context,run:code=>vm.runInContext(code,context)};
}
