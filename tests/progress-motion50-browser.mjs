import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
await context.addInitScript(()=>localStorage.setItem('chuni-motion','false'));
const page=await context.newPage(),errors=[],out='.work/validation/v51';await fs.mkdir(out,{recursive:true});page.on('pageerror',e=>errors.push(e.message));
const loops=[];
async function checkMotion(selector){
 const data=await page.locator(selector).first().evaluate(el=>{
  const animation=el.getAnimations().find(a=>a.animationName==='progress-colour-wash');
  if(!animation)return {error:'No colour animation',style:getComputedStyle(el).animationName};
  const timing=animation.effect.getTiming(),width=el.getBoundingClientRect().width;
  animation.pause();
  const at=t=>{animation.currentTime=t;const c=getComputedStyle(el);return {position:parseFloat(c.backgroundPositionX),width:el.getBoundingClientRect().width,transform:c.transform,opacity:c.opacity};};
  const boundaries=[1,2].map(n=>{const t=timing.delay+n*timing.duration;return {before:at(t-20),at:at(t),after:at(t+20)};});
  const start=at(timing.delay+20),middle=at(timing.delay+timing.duration/2);
  return {width,duration:timing.duration,direction:timing.direction,boundaries,start,middle,pseudoTransform:getComputedStyle(el,'::after').transform};
 });
 assert.equal(data.error,undefined,JSON.stringify(data));assert.ok(data.duration>=6000&&data.duration<=8000,'vivid wash runs at twice the previous speed');assert.equal(data.direction,'alternate');
 assert.ok(Math.abs(data.middle.position-data.start.position)>10,'the spectrum actually changes');
 for(const boundary of data.boundaries){assert.ok(Math.abs(boundary.before.position-boundary.after.position)<.1,'no visible position reset at a cycle boundary');for(const sample of Object.values(boundary)){assert.equal(sample.width,data.width);assert.equal(sample.transform,'none');assert.equal(sample.opacity,'1');}}
 assert.equal(data.pseudoTransform,'none','light remains inside the filled segment');loops.push({selector,...data});
}
try{
 await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!current?.demoScope&&!queryBusy);
 await page.selectOption('#guestDemoPreset','sample-gold');await page.waitForFunction(()=>current.demoScope?.startsWith('sample-gold:'));
 await page.locator('[data-tab="op"]').click();
 await checkMotion('[data-gauge="combo"] .gem-bar>i.gold');
 await checkMotion('[data-gauge="combo"] .gem-bar>i.champagne');
 await page.selectOption('#guestDemoPreset','sample-rainbow');await page.waitForFunction(()=>current.demoScope?.startsWith('sample-rainbow:'));
 await checkMotion('[data-gauge="combo"] .gem-bar>i.rainbow');
 await checkMotion('#overview .gem-bar>i.rainbow');
 assert.equal(await page.locator('#overview').evaluate(el=>getComputedStyle(el).boxShadow),'none','no rectangle around high OP');
 const old=await page.locator('.gem-bar').evaluateAll(bars=>bars.flatMap(b=>b.getAnimations({subtree:true}).map(a=>a.animationName)).filter(n=>['aj-flow','gem-reveal','prism-flow','crystal-sweep'].includes(n)));
 assert.deepEqual(old,[]);
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.screenshot({path:out+'/desktop-progress.png',fullPage:false});
 for(const width of [360,390,430,768,1024,1366,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width===390)await page.screenshot({path:out+'/mobile-progress.png',fullPage:false});
 }
 await page.locator('#motionBtn').click();
 assert.ok(await page.locator('.gem-bar>i').evaluateAll(all=>all.every(el=>getComputedStyle(el).animationName==='none'&&getComputedStyle(el,'::after').animationName==='none')),'motion switch stops every progress layer');
 await page.locator('#motionBtn').click();await page.emulateMedia({reducedMotion:'reduce'});
 assert.ok(await page.locator('.gem-bar>i').evaluateAll(all=>all.every(el=>getComputedStyle(el).animationName==='none'&&getComputedStyle(el,'::after').animationName==='none')),'OS reduced motion wins');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.selectOption('#guestDemoPreset','sample-15892');await page.waitForFunction(()=>current.demoScope?.startsWith('sample-15892:'));
 const widths=await page.locator('.gem-bar').evaluateAll(bars=>bars.every(b=>Array.from(b.children).filter(x=>x.tagName==='I').reduce((n,x)=>n+x.getBoundingClientRect().width,0)<=b.getBoundingClientRect().width+2));assert.equal(widths,true,'partial progress stays within its track');
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/browser-results.json',JSON.stringify({status:'passed',loopChecks:loops,widths:[360,390,430,768,1024,1366,1440],motionOff:true,reducedMotion:true,partialProgress:true,pageErrors:errors},null,2));
 console.log('Passed progress motion51: real FC/AJ/AJC gradients, two cycle boundaries, steady fill width, no legacy sweeps/reveals, motion-off/OS settings and seven viewport widths.');
}finally{await browser.close();}
