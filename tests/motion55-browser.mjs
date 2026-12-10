import {createRequire} from 'node:module';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true}),context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
await context.addInitScript(()=>localStorage.setItem('chuni-motion','false'));
const page=await context.newPage(),out='.work/validation/v55',errors=[],motions=[],layouts=[];await fs.mkdir(out,{recursive:true});page.on('pageerror',e=>errors.push(e.message));
async function checkMotion(selector,name){
 const el=page.locator(selector).first();await el.scrollIntoViewIfNeeded();
 const info=await el.evaluate(e=>{
  const animation=e.getAnimations({subtree:true}).find(a=>a.animationName==='possession-glass-flow');
  if(!animation)return {error:'gloss animation missing',style:getComputedStyle(e,'::after').animationName};
  e.getAnimations({subtree:true}).forEach(a=>a.pause());
  const timing=animation.effect.getTiming(),rect=e.getBoundingClientRect();
  const sample=t=>{animation.currentTime=t;const c=getComputedStyle(e,'::after'),r=e.getBoundingClientRect();return {x:new DOMMatrixReadOnly(c.transform).m41,width:r.width,height:r.height,opacity:c.opacity};};
  return {duration:timing.duration,direction:timing.direction,start:sample(0),end:sample(timing.duration),boundaries:[1,2].map(n=>({before:sample(n*timing.duration-20),after:sample(n*timing.duration+20)})),width:rect.width,height:rect.height};
 });
 assert.equal(info.error,undefined,JSON.stringify(info));assert.equal(info.direction,'alternate');assert.ok(info.duration>=5500&&info.duration<=8000);
 assert.ok(Math.abs(info.end.x-info.start.x)>20,'the broad reflection visibly moves');
 for(const pair of info.boundaries){assert.ok(Math.abs(pair.before.x-pair.after.x)<.05,'continuous turn at the cycle boundary');for(const item of [pair.before,pair.after]){assert.equal(item.width,info.width);assert.equal(item.height,info.height);}}
 const frames=[];
 for(const phase of [0,1]){
  await el.evaluate(async(e,{phase,duration})=>{const a=e.getAnimations({subtree:true}).find(a=>a.animationName==='possession-glass-flow');a.currentTime=phase*duration;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},{phase,duration:info.duration});
  frames.push(await el.screenshot({path:out+'/'+name+'-phase-'+phase+'.png'}));
 }
 assert.equal(frames[0].equals(frames[1]),false,'actual rendered pixels change');motions.push({name,...info});
}
try{
 await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!current?.demoScope&&!queryBusy);
 for(const [id,name] of [['sample-silver','silver'],['sample-gold','gold'],['sample-platina','platina'],['sample-rainbow','rainbow'],['theory-versex','theory']]){
  await page.selectOption('#guestDemoPreset',id);await page.waitForFunction(id=>current.demoScope?.startsWith(id+':'),id);
  const before=await page.evaluate(()=>JSON.stringify({scores:current.scores,op:profileScopedMetrics().op,rating:profileScopedMetrics().rating}));
  await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await checkMotion('.player-home',name);
  assert.equal(await page.evaluate(()=>JSON.stringify({scores:current.scores,op:profileScopedMetrics().op,rating:profileScopedMetrics().rating})),before);
 }
 await page.selectOption('#guestDemoPreset','sample-gold');await page.waitForFunction(()=>current.demoScope?.startsWith('sample-gold:'));
 await page.locator('#editProfile').click();await checkMotion('#boardPreview','preview');await page.locator('#profileEditor .close').click();
 await page.locator('[data-tab="op"]').click();
 const counts=await page.locator('[data-gauge=rank] .rail-legend b').first().evaluate(()=>Array.from(document.querySelectorAll('#progress [data-gauge=rank] .rail-legend b')).map(e=>e.textContent));
 for(const width of [320,360,390,430,600,760,1024,1440]){
  await page.setViewportSize({width,height:1000});
  const data=await page.locator('#progress [data-gauge=rank]').evaluate(el=>{
   const legend=el.querySelector('.rail-legend'),items=[...legend.children].filter(e=>!e.classList.contains('rail-empty')).map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}),r=legend.getBoundingClientRect(),badge=el.querySelector('.award-plaque')?.getBoundingClientRect();
   return {items,legendBottom:r.bottom,badgeTop:badge?.top,counts:[...legend.querySelectorAll('b')].map(e=>e.textContent),cols:getComputedStyle(legend).gridTemplateColumns};
  });
  assert.deepEqual(data.counts,counts);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width<=760){assert.equal(data.items.length,6);for(let i=0;i<6;i+=2){assert.ok(Math.abs(data.items[i].y-data.items[i+1].y)<1,'two ranks per row');assert.ok(data.items[i+1].x>data.items[i].x+data.items[i].w-1);if(i)assert.ok(data.items[i].y>data.items[i-2].y+data.items[i-2].h-1);}if(data.badgeTop!=null)assert.ok(data.badgeTop>=data.legendBottom-1,'completion plaque below the full legend');}
  if(width===390){await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.locator('#achievementConsole').evaluate(async e=>{e.scrollIntoView({block:'start'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await page.locator('#achievementConsole').screenshot({path:out+'/mobile-rating-grid.png'});}
  layouts.push({width,...data});
 }
 await page.locator('[data-tab="profile"]').click();await page.locator('#motionBtn').click();await page.locator('#editProfile').click();
 for(const sel of ['.player-home','#boardPreview'])assert.equal(await page.locator(sel).evaluate(e=>getComputedStyle(e,'::after').animationName),'none','site motion setting wins');
 await page.locator('#profileEditor .close').click();await page.locator('#motionBtn').click();await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#editProfile').click();
 for(const sel of ['.player-home','#boardPreview'])assert.equal(await page.locator(sel).evaluate(e=>getComputedStyle(e,'::after').animationName),'none','OS setting wins');
 assert.deepEqual(errors,[]);await fs.writeFile(out+'/motion-layout-results.json',JSON.stringify({status:'passed',motions,layouts,motionOff:true,reducedMotion:true,statisticsUnchanged:true,pageErrors:errors},null,2));
 console.log('Passed motion55: real board/preview pixels animate, two continuous loop boundaries, fixed geometry, two-column mobile ranks, stable counts and motion controls.');
}finally{await browser.close();}
