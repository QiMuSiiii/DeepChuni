import {createRequire} from 'node:module';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],out='.work/validation/v55';page.on('pageerror',e=>errors.push(e.message));
await fs.mkdir(out,{recursive:true});const results=[];
try{
 await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!current?.demoScope&&!queryBusy);
 for(const [id,board] of [['sample-15892','none'],['sample-silver','silver'],['sample-gold','gold'],['sample-platina','platina'],['sample-rainbow','rainbow']]){
  await page.selectOption('#guestDemoPreset',id);await page.waitForFunction(id=>current.demoScope?.startsWith(id+':'),id);
  assert.equal(await page.evaluate(()=>preferences().board),board);
  const before=await page.evaluate(()=>({scores:JSON.stringify(current.scores),op:profileScopedMetrics().op.pct,rating:profileScopedMetrics().rating.value}));
  await page.waitForFunction(()=>!document.querySelector('#toast').textContent);
  for(const width of [360,390,430,768,1024,1366,1440]){
   await page.setViewportSize({width,height:1000});await page.locator('.player-home').scrollIntoViewIfNeeded();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+board+' '+width);
   assert.ok(await page.locator('.player-home').evaluate(el=>getComputedStyle(el).overflow==='hidden'&&Array.from(el.querySelectorAll('*')).every(child=>{const r=child.getBoundingClientRect(),card=el.getBoundingClientRect();return !r.width||r.left>=card.left-1&&r.right<=card.right+1;})),'card overflow '+board+' '+width);
   if(width===390||width===1440)await page.locator('.player-home').screenshot({path:out+'/'+(width===390?'mobile':'desktop')+'-'+board+'.png'});
  }
  const style=await page.locator('.player-home').evaluate(el=>({fill:getComputedStyle(el).backgroundImage,shadow:getComputedStyle(el).boxShadow,motion:getComputedStyle(el,'::after').animationName}));
  assert.equal(style.motion,board==='none'?'none':'possession-glass-flow','coloured boards have a smooth glass animation');results.push({board,...style});
  await page.locator('#editProfile').click();
  const lock=await page.locator('#boardSelect option').evaluateAll(all=>all.filter(x=>x.disabled).map(x=>x.value));
  assert.equal(lock.length,4-['none','silver','gold','platina','rainbow'].indexOf(board));
  const allowed=await page.locator('#boardSelect option:not(:disabled)').evaluateAll(all=>all.map(x=>x.value));
  const previews=[];
  for(const option of allowed){await page.selectOption('#boardSelect',option);assert.match(await page.locator('#boardPreview b').textContent(),/底板|底/);previews.push(await page.locator('#boardPreview').evaluate(e=>getComputedStyle(e).backgroundImage));}
  assert.equal(new Set(previews).size,allowed.length,'preview skins are distinct');
  assert.equal(await page.evaluate(()=>preferences().board),board,'preview does not save a draft');
  await page.locator('#profileEditor .close').click();
  assert.deepEqual(await page.evaluate(()=>({scores:JSON.stringify(current.scores),op:profileScopedMetrics().op.pct,rating:profileScopedMetrics().rating.value})),before,'appearance never changes scores or statistics');
 }
 assert.equal(new Set(results.map(x=>x.fill)).size,5,'all board materials differ');
 await page.locator('#editProfile').click();await page.selectOption('#boardSelect','silver');await page.locator('#saveProfile').click();
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!current?.demoScope&&!queryBusy);
 assert.equal(await page.evaluate(()=>preferences().board),'silver','chosen lower board survives reload');
 await page.locator('#editProfile').click();await page.selectOption('#boardSelect','rainbow');await page.locator('#saveProfile').click();
 await page.selectOption('#guestDemoPreset','theory-versex');await page.waitForFunction(()=>current.demoScope?.startsWith('theory-versex:'));
 assert.equal(await page.locator('.theoretical-profile').count(),1);assert.equal(await page.evaluate(()=>profileScopedMetrics().op.pct),100);
 assert.equal(await page.evaluate(()=>preferences().avatar),'avatar-verse-x-god');
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.setViewportSize({width:390,height:1000});
 await page.locator('.player-home').screenshot({path:out+'/mobile-theory.png'});
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.player-home').evaluate(e=>getComputedStyle(e,'::after').animationName),'none');
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/browser-results.json',JSON.stringify({status:'passed',boards:results,widths:[360,390,430,768,1024,1366,1440],locks:true,draftCancel:true,persistence:true,statisticsUnchanged:true,theoreticalPreserved:true,pageErrors:errors},null,2));
 console.log('Passed possession54: five distinct skins, 35 layouts, preview/cancel/locks/save/reload, stable statistics, original theoretical avatar and reduced motion.');
}finally{await browser.close();}
