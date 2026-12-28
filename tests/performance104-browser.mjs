import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const report={fixtureOnly:true,realDeviceTested:false,checks:[],errors:[]},out='.work/validation/v104';await fs.mkdir(out,{recursive:true});
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const toggleMotion=async p=>{await p.locator('#appearanceBtn').click();await p.locator('#appearanceDialog[open]').waitFor();await p.locator('#appearanceDialog #motionBtn').click();await p.locator('#appearanceDialog .close').click();await p.waitForFunction(()=>!document.getElementById('appearanceDialog')?.open);};
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&queryCatalog&&!queryBusy);await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=all]').click();
 const search=await page.locator('#searchInput').elementHandle(),region=await page.locator('#libraryRegion').elementHandle(),filter=await page.locator('#mobileFilterBtn').elementHandle();
 await page.locator('#searchInput').fill('suanshen');await page.waitForFunction(()=>list.length>0&&list.every(r=>searchMatch(r,'suanshen')));await page.locator('#searchInput').focus();await page.evaluate(()=>render());
 for(const [handle,id] of [[search,'searchInput'],[region,'libraryRegion'],[filter,'mobileFilterBtn']])assert.ok(await handle.evaluate((e,id)=>e===document.getElementById(id),id),id+' identity');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'searchInput');report.checks.push('search, filter and library nodes retain identity and input focus');
 await page.evaluate(()=>{reset(false);document.querySelectorAll('[data-group=diff]').forEach(e=>e.checked=true);render();});
 const counts=await page.evaluate(()=>{getRowsDerived104(rows).fullOP;const original=playerOPProgressRows;let calls=0;playerOPProgressRows=function(...args){calls++;return original(...args);};try{for(let i=0;i<3;i++)render();return {calls,rowCount:rows.length};}finally{playerOPProgressRows=original;}});assert.equal(counts.calls,0,JSON.stringify(counts));assert.ok(counts.rowCount>5000);report.warmRepresentativeCounts=counts;
 const refresh=await page.evaluate(()=>{const first=getRowsDerived104(rows);setRows();const second=getRowsDerived104(rows);return {invalidated:first!==second,sameOP:first.fullOP.op===second.fullOP.op};});assert.deepEqual(refresh,{invalidated:true,sameOP:true});report.checks.push('data refresh invalidates representative index without changing OP');
 await page.evaluate(()=>{window.listBefore104=list;});await page.locator('[data-tab=op]').click();assert.equal(await page.evaluate(()=>list===window.listBefore104),true,'OP render does not sort/rebuild hidden record list');
 for(const theme of ['xvx','mate']){
  await page.evaluate(t=>{localStorage.setItem('chuni-art-theme',t);applyVisualTheme();render();},theme);await settle(page);
  const css=await page.evaluate(()=>{const el=document.querySelector('#categoryExplorer .composite-folder'),s=getComputedStyle(el),header=getComputedStyle(document.querySelector('body>header'));return {background:s.backgroundImage,backdrop:header.backdropFilter,overflow:document.documentElement.scrollWidth-innerWidth};});
  assert.match(css.background,/linear-gradient/);assert.equal(css.backdrop,'none');assert.equal(css.overflow,0);report.checks.push(theme+' translucent crystal mobile cards and no header blur');
 }
 await page.locator('.composite-folder').first().scrollIntoViewIfNeeded();await settle(page);
 const observer=await page.evaluate(()=>{const proto=Element.prototype,original=proto.getBoundingClientRect;let reads=0;proto.getBoundingClientRect=function(...args){reads++;return original.apply(this,args);};try{window.__perf85.syncViewportAnimations();return {reads,observed:window.__perf85.stats().observed};}finally{proto.getBoundingClientRect=original;}});assert.ok(observer.observed>0);assert.equal(observer.reads,0,'visibility refresh does not synchronously measure every card');report.observer=observer;
 const settings=await page.evaluate(async()=>{const min=document.getElementById('minConstant'),original=render;let calls=0;render=function(...args){calls++;return original.apply(this,args);};try{min.value='13';min.dispatchEvent(new Event('input'));min.value='13.1';min.dispatchEvent(new Event('input'));min.value='13.2';min.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,240));return calls;}finally{render=original;min.value='';render();}});assert.equal(settings,1,'constant editing batches one render');report.checks.push('constant input coalesces three edits into one update');
 await toggleMotion(page);assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);await toggleMotion(page);await settle(page);assert.ok(await page.evaluate(()=>document.getAnimations().some(a=>a.playState==='running')));report.checks.push('motion OFF stops and ON restores effects');
 assert.deepEqual(report.errors,[]);report.status='PASS';await context.close();
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}finally{await fs.writeFile(out+'/performance-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();}
console.log('PASS performance104 browser: stable controls, zero warm representative rebuilds, scoped invalidation, opaque mobile themes, async visibility and debounced input.');
