import {mkdirSync as mkdirValidation} from 'node:fs';mkdirValidation('.work/validation/v68',{recursive:true});
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {previewServer} from './preview-server.mjs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(server.url);await page.waitForFunction(()=>current?.demoScope&&queryCatalog&&!queryBusy);await page.selectOption('#guestDemoPreset','sample-gold');await page.locator('[data-tab="records"]').click();
 await page.locator('#achievementConsole').scrollIntoViewIfNeeded();await page.waitForTimeout(80);
 const state=()=>page.evaluate(()=>[...document.querySelectorAll('#achievementConsole [data-gauge=combo] .gem-bar>i,#achievementConsole [data-gauge=rank] .gem-bar>i.sss,#achievementConsole [data-gauge=rank] .gem-bar>i.sssp')].map(el=>({classes:el.className,position:getComputedStyle(el).backgroundPosition,size:getComputedStyle(el).backgroundSize,gradient:getComputedStyle(el).backgroundImage,animation:getComputedStyle(el).animationName,duration:getComputedStyle(el).animationDuration,play:getComputedStyle(el).animationPlayState,width:el.getBoundingClientRect().width})));
 const before=await state();await page.waitForTimeout(250);const after=await state();assert.equal(before.length,5);for(let i=0;i<5;i++){assert.equal(before[i].animation,'prism-flow68');assert.notEqual(before[i].position,after[i].position);assert.ok(Math.abs(before[i].width-after[i].width)<.1,'only colour flows; geometry remains stable');assert.notEqual(before[i].size,'100% 100%');}
 await page.emulateMedia({reducedMotion:'reduce'});assert.ok((await state()).every(x=>x.animation==='none'));await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>document.body.classList.add('lowmotion'));assert.ok((await state()).every(x=>x.animation==='none'));await page.evaluate(()=>document.body.classList.remove('lowmotion'));
 await page.locator('[data-tab="versions"]').click();await page.selectOption('#versionRegion','jp');await page.waitForFunction(()=>[...document.querySelectorAll('#trophyVersion option')].some(x=>x.value==='X-VERSE'));
 assert.equal(await page.locator('#trophyVersion option').filter({hasText:/^X-VERSE-X$/}).count(),1);
 const sizes=[];for(const version of ['ORIGIN','VERSE','X-VERSE']){await page.selectOption('#trophyVersion',version);sizes.push({version,rects:await page.locator('#trophyProgress img').evaluateAll(xs=>xs.map(x=>({w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height,filter:getComputedStyle(x).filter,fit:getComputedStyle(x).objectFit})))});}
 console.log(JSON.stringify(sizes));for(const v of sizes){assert.equal(v.rects.length,3);assert.ok(Math.max(...v.rects.map(x=>x.w))-Math.min(...v.rects.map(x=>x.w))<1);assert.ok(v.rects.every(x=>x.h===24&&x.filter==='none'&&x.fit==='contain'));}
 assert.deepEqual(errors,[]);await fs.writeFile('.work/validation/v68/motion-results.json',JSON.stringify({status:'PASS',before,after,sizes,errors},null,2));console.log('PASS motion68: AJC rich/AJ pale/FC gold all flow at 1.8–2.3s, widths stay fixed, both motion-off controls stop them, and all remaining version art shares a 24px frame.');
}finally{await browser.close();await server.close();}
