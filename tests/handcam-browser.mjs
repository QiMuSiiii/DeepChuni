import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true});
const errors=[];
try{
 for(const logged of [false,true]){
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  if(logged){
   const auth=await page.request.post(server.url+'/api/auth/register',{headers:{Origin:server.url},data:{username:'cover_'+Date.now().toString(36),displayName:'封面测试',password:'Handcam!A137'}});
   assert.ok(auth.ok(),'register on the local preview server');
   const imported=await page.request.post(server.url+'/api/import/csv',{headers:{Origin:server.url},data:{name:'封面测试',scores:[{id:2135,level_index:3,score:1008500,full_combo:'fullcombo',full_chain:null}]}});
   assert.ok(imported.ok());
   await page.reload({waitUntil:'domcontentloaded'});
  }
  await page.waitForFunction(expect=>typeof current!=='undefined'&&!!siteUser===expect&&!queryBusy&&queryCatalog,logged);
  const cover=page.locator('#handcamCover[open]'),find=q=>cover.locator(q);
  const click=q=>find(q).click(),selectTab=key=>click('[data-hc-tab='+key+']');
  const open=async()=>{
   if(!await page.locator('#toolboxDialog[open]').count())await page.locator('#openToolboxBtn').click();
   await page.locator('[data-toolbox-id=handcam]').click();
   await cover.waitFor();
  };
  const ready=async()=>{
   await page.waitForFunction(()=>document.querySelector('#handcamCover [data-hc-export]')?.disabled===false);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  };
  const pixel=()=>find('.hc-stage canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]);
  const png=async(w,h)=>{
   await ready();
   const downloading=page.waitForEvent('download');
   await click('[data-hc-export]');
   const download=await downloading;
   assert.match(download.suggestedFilename(),/手元封面\.png$/);
   const stream=await download.createReadStream(),chunks=[];
   for await(const part of stream)chunks.push(part);
   const data=Buffer.concat(chunks);
   assert.equal(data.toString('ascii',1,4),'PNG');
   assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[w,h]);
   await download.delete();
  };
  assert.equal(await page.evaluate(()=>isChunkLoaded198('handcam')),false);
  await open();await ready();
  assert.equal(await find('[data-hc-preset]').count(),6);
  for(const mode of ['arcade','limit','portrait','jacket','live','quiet']){
   await click('[data-hc-preset='+mode+']');await ready();
   assert.equal(await pixel(),255);
  }
  await click('[data-hc-preset=arcade]');
  await png(1280,720);
  await click('[data-hc-song]');
  const songs=page.locator('#handcamSongs[open]');
  await songs.locator('input[type=search]').fill('Aleph');
  await songs.locator('[data-song]').filter({hasText:/Aleph/i}).first().click();
  await ready();assert.match(await find('[data-hc-song] strong').textContent(),/Aleph/i);
  await selectTab('result');
  const score=find('[data-count=score]');
  await score.fill('1010001');
  assert.equal(await find('[data-hc-export]').isDisabled(),true);
  await score.fill('1010000');await ready();
  assert.equal(await find('[data-field=full_combo]').inputValue(),'alljusticecritical');
  await find('[data-count=jc]').fill('1223');
  await find('[data-opt=judges]').check();await ready();
  const image=()=>find('.hc-stage canvas').evaluate(c=>c.toDataURL());
  const withScore=await image();
  await find('[data-hc-spoiler]').check();await ready();
  assert.ok(await image()!==withScore,'spoiler mode changes rendered pixels');
  await score.fill('900000');await ready();
  assert.equal(await find('[data-field=full_combo]').inputValue(),'');
  await find('[data-hc-spoiler]').uncheck();await ready();
  await selectTab('layers');
  await click('[data-hc-layer=character]');
  await click('[data-action=character]');
  await page.locator('#avatarLibrarySearch').fill('penguin-regeneration');
  await page.locator('#mascotGallery [data-choose-avatar=penguin-regeneration]').click();
  await ready();
  assert.equal(await page.evaluate(()=>DialogStack.top().id),'handcamCover');
  assert.ok(await find('[data-opt=on]').isChecked());
  await find('[data-opt=mirror]').check();await ready();
  await click('[data-action=clear]');await ready();
  await click('[data-hc-layer=jacket]');
  const range=(key,n)=>find('[data-range='+key+']').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},n);
  await range('scale','135');await range('angle','10');
  const box=await find('.hc-stage').boundingBox();
  const start=await find('.hc-outline').boundingBox();
  await page.mouse.move(box.x+box.width*.23,box.y+box.height*.49);
  await page.mouse.down();await page.mouse.move(box.x+box.width*.3,box.y+box.height*.56,{steps:3});await page.mouse.up();
  await ready();assert.ok((await find('.hc-outline').boundingBox()).x>start.x+10);
  await click('[data-hc-layer=note]');await find('[data-note]').fill('首 AJ <test>');
  await selectTab('background');
  if(!logged){
   const themes=await find('[data-field=theme] option').evaluateAll(els=>els.map(el=>el.value));
   for(const theme of themes){
    await find('[data-field=theme]').selectOption(theme);
    await ready();
   }
  }
  await find('[data-field=background]').selectOption('transparent');
  await ready();assert.equal(await pixel(),0);
  await click('[data-hc-ratio="4:3"]');await png(960,720);
  await click('[data-hc-ratio="9:16"]');await png(720,1280);
  await click('[data-hc-ratio="16:9"]');
  await selectTab('layers');await click('[data-hc-layer=jacket]');
  assert.equal(await find('[data-range=scale]').inputValue(),'135');
  assert.equal(await find('[data-range=angle]').inputValue(),'10');
  await selectTab('layout');await click('[data-action=remember]');
  const style=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('chuni-handcam:')).map(k=>localStorage[k]).join(''));
  assert.ok(style.includes('transparent'));
  assert.doesNotMatch(style,/Aleph|900000|首 AJ|data:image/);
  await click('.dialoghead button');
  assert.equal(await page.evaluate(()=>DialogStack.top().id),'toolboxDialog');
  await open();await ready();assert.equal(await pixel(),0);
  await click('[data-action=forget]');await ready();
  await selectTab('layers');
  for(const mode of ['classic','clean-light','clean-dark']){
   await page.evaluate(async value=>{
    const clean=value.startsWith('clean');
    if(clean){
     await ensureCss198('clean','cleanUiCss198');
     DeepChuniCleanUI174.setScheme(value.split('-')[1]);
    }
    DeepChuniCleanUI174.setStyle(clean?'clean':'classic');
   },mode);
   for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const issues=await cover.evaluate(d=>{
     const b=d.getBoundingClientRect(),issues=[];
     if(b.left<0||b.right>innerWidth+.5||b.top<0||b.bottom>innerHeight+.5)issues.push('dialog');
     for(const el of d.querySelectorAll('.hc-work,.hc-panel,.hc-left,.hc-right,.hc-tabs,.hc-layer-list button,.hc-tools button')){
      if(el.scrollWidth>el.clientWidth+2)issues.push([el.className||el.textContent,el.scrollWidth,el.clientWidth]);
     }
     return issues;
    });
    assert.deepEqual(issues,[],JSON.stringify({logged,mode,width,height,issues}));
   }
  }
  await page.close();console.log('PASS handcam editor',logged?'member':'guest');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close();}
