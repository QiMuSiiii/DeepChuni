import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const out='.work/validation/v51';await fs.mkdir(out,{recursive:true});
const results=[];
try{
 await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelectorAll('#guestDemoPreset option').length===11);
 await page.waitForFunction(()=>!queryBusy&&!!queryCatalog&&current.demoScope);
 const choices=await page.locator('#guestDemoPreset option').evaluateAll(all=>all.map(x=>({id:x.value,name:x.textContent})));
 for(const choice of choices){
  await page.selectOption('#guestDemoPreset',choice.id);
  await page.waitForFunction(id=>current.demoId===id&&current.demoScope?.startsWith(id+':'),choice.id);
  results.push(await page.evaluate(()=>({id:current.demoId,name:current.player.name,rating:profileScopedMetrics().rating.value,board:unlockedBoard(current.player)})));
 }
 assert.equal(await page.locator('.theoretical-profile').count(),1);
 assert.equal(await page.evaluate(()=>preferences().avatar),'avatar-verse-x-god');
 assert.equal(await page.evaluate(()=>profileScopedMetrics().op.pct),100);
 assert.equal(await page.evaluate(()=>current.scores.every(r=>r.score===1010000&&r.full_combo==='alljusticecritical')),true);
 await page.waitForFunction(()=>{const i=document.querySelector('#editAvatar img');return i.complete&&i.naturalWidth===300;});
 await page.setViewportSize({width:390,height:900});
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);
 await page.screenshot({path:out+'/mobile-theory.png',fullPage:false});
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('#mascotTopBtn').click();await page.waitForSelector('#avatarLibrarySummary');
 await page.locator('#avatarLibrarySearch').fill('Q 版 UNI');await page.waitForFunction(()=>document.querySelectorAll('#mascotGalleryGrid article').length===0);
 await page.locator('#closeAvatarLibrary').click();
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.screenshot({path:out+'/desktop-theory.png',fullPage:false,animations:'disabled'});
 await page.locator('[data-tab="versions"]').click();
 assert.equal(await page.locator('#trophyVersion option').last().textContent(),'VERSE');
 assert.equal(await page.locator('#trophyVersion option').filter({hasText:'X-VERSE'}).count(),0);
 await page.selectOption('#versionRegion','jp');
 await page.waitForFunction(()=>document.querySelectorAll('#trophyVersion option').length===21);
 await page.selectOption('#trophyVersion','X-VERSE-X');
 await page.waitForSelector('.version-progress-source');
 assert.equal(await page.locator('[data-title-progress]').count(),3);
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#trophyProgress img')).length===3&&Array.from(document.querySelectorAll('#trophyProgress img')).every(i=>i.complete&&i.naturalWidth>0));
 assert.equal(await page.locator('#trophyProgress .trophy-art-fallback').count(),0);
 assert.equal(await page.locator('#trophySongProgress .trophy-sticker').count(),1);
 assert.ok(await page.locator('.title-song').count()>0);
 assert.equal(await page.locator('.title-verdict').textContent(),'【Legend达成！】');
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.screenshot({path:out+'/desktop-jp-versions.png',fullPage:false,animations:'disabled'});
 await page.selectOption('#trophyVersion','X-VERSE');
 assert.equal(await page.locator('.selected-title-art h3').textContent(),'Legend of X-VERSE');
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#trophyProgress img')).length===3&&Array.from(document.querySelectorAll('#trophyProgress img')).every(i=>i.complete&&i.naturalWidth>0));
 await page.locator('[data-title-progress="jp-progress-24000-spirit"]').click();
 assert.equal(await page.locator('.title-verdict').textContent(),'【Spirit达成！】');
 await page.selectOption('#trophyDifficulty','all');
 assert.ok((await page.locator('.title-list-summary').textContent()).includes('紫谱优先'));
 await page.locator('[data-tab="community"]').click();
 assert.deepEqual(await page.locator('[data-community-mode]').evaluateAll(all=>all.map(x=>x.dataset.communityMode)),['chunirec','local']);
 await page.waitForSelector('#chunirecTable table');
 assert.equal(await page.getByText('模拟群体',{exact:false}).count(),0);
 await page.locator('[data-community-mode="local"]').click();
 await page.waitForSelector('#communityResult .empty');
 assert.ok((await page.locator('#communityResult').textContent()).includes('0 个本站样本'));
 await page.locator('[data-community-mode="chunirec"]').click();
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.screenshot({path:out+'/desktop-community.png',fullPage:false,animations:'disabled'});
 await page.locator('[data-tab="versions"]').click();
 await page.selectOption('#trophyVersion','X-VERSE-X');
 for(const width of [360,390,430,768,1024,1366,1440]){
  await page.setViewportSize({width,height:900});
  const size=await page.evaluate(()=>({viewport:innerWidth,content:document.documentElement.scrollWidth}));
  assert.ok(size.content<=size.viewport+1,`${width}px overflow: ${JSON.stringify(size)}`);
  assert.equal(await page.locator('#versionRegion').isVisible(),true);
  assert.ok(await page.locator('#trophyProgress img').evaluateAll(imgs=>imgs.every(i=>i.getBoundingClientRect().width>50)));
  if(width===390)await page.screenshot({path:out+'/mobile-jp-versions.png',fullPage:false,animations:'disabled'});
 }
 for(const width of [360,390,430,768,1024,1366,1440]){
  await page.setViewportSize({width,height:900});
  await page.locator('[data-tab="community"]').click();
  await page.waitForSelector('#chunirecTable table');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width===390)await page.screenshot({path:out+'/mobile-community.png',fullPage:false,animations:'disabled'});
  await page.locator('[data-tab="profile"]').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 await page.locator('[data-tab="versions"]').click();
 await page.setViewportSize({width:390,height:844});
 await page.selectOption('#versionRegion','cn');
 await page.waitForFunction(()=>!queryBusy&&libraryRegion==='cn');
 assert.equal(await page.locator('#trophyVersion option').last().textContent(),'VERSE');
 await page.locator('[data-tab="profile"]').click();
 assert.equal(await page.locator('#constantVersion option').count(),6);
 await page.selectOption('#guestDemoPreset','sample-15892');
 await page.waitForFunction(()=>current.demoScope==='sample-15892:cn:24500');
 await page.waitForFunction(()=>!document.querySelector('#toast').textContent);await page.screenshot({path:out+'/mobile-rookie.png',fullPage:false,animations:'disabled'});
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/polish-browser-results.json',JSON.stringify({players:results,viewportWidths:[360,390,430,768,1024,1366,1440],pageErrors:errors,status:'passed'},null,2));
 console.log(JSON.stringify({players:results,viewportWidths:7,pageErrors:errors,status:'passed'},null,2));
}finally{await browser.close();}

