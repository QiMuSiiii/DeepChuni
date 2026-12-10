import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {previewServer} from '../tests/preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const tag=process.argv[2]||'current';
const {pathToFileURL}=await import('node:url');
const app=(await import(tag==='baseline'?pathToFileURL(process.env.PROFILE_BASELINE).href:'../worker/index.js')).default;
const preview=await previewServer({app});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try{for(let run=0;run<3;run++){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),cdp=await context.newCDPSession(page);
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.addInitScript(()=>{window.longTasks84=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>longTasks84.push({at:e.startTime,ms:e.duration}))).observe({type:'longtask',buffered:true});});
 const started=Date.now();await page.goto(preview.url);await page.waitForFunction(()=>typeof current!=='undefined'&&!!current&&!!queryCatalog&&!queryBusy);
 const load=Date.now()-started;
 await page.evaluate(()=>{window.cost84={};for(const name of ['render','setRows','renderHome','profileScopedMetrics','analysisRows','rowsForCharts','chartsForCatalog','recommendRating','recommendOP','applyEvolution','renderHomeNextGoals','renderEvolutionCardMetrics','renderCards','normalizeSong','buildSearchIndex','buildSearchFields']){try{const original=eval(name);if(typeof original!=='function')continue;window.__original84=original;eval(name+'=function(...args){const t=performance.now();try{return window.__fn84["'+name+'"](...args)}finally{const c=cost84["'+name+'"]||{n:0,ms:0};c.n++;c.ms+=performance.now()-t;cost84["'+name+'"] = c;}}');(window.__fn84??={})[name]=original;}catch{}}});
 await cdp.send('Profiler.enable');await cdp.send('Profiler.start');
 const actions=await page.evaluate(async()=>{const result=[];for(const view of ['profile','records','op','profile','records','profile']){const t=performance.now();goto(view);result.push({view,ms:performance.now()-t});await new Promise(r=>setTimeout(r,200));}return result;});
 const {profile}=await cdp.send('Profiler.stop');
 const metrics=await page.evaluate(()=>({cost:cost84,tasks:longTasks84,dom:document.querySelectorAll('*').length,animations:document.getAnimations().length}));
 await fs.mkdir('.work/validation/v84',{recursive:true});await fs.writeFile(`.work/validation/v84/${tag}-cpu-${run}.json`,JSON.stringify(profile));
 results.push({load,actions,...metrics});await context.close();
}}finally{await browser.close();await preview.close();}
await fs.writeFile(`.work/validation/v84/${tag}-performance.json`,JSON.stringify({cpuSlowdown:4,viewport:'390x844',results},null,2));
console.log(JSON.stringify(results.map(r=>({load:r.load,actions:r.actions,cost:r.cost,longTaskTotal:r.tasks.reduce((n,t)=>n+t.ms,0),longTaskMax:Math.max(...r.tasks.map(t=>t.ms)),dom:r.dom,animations:r.animations})),null,2));
