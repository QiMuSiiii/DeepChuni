import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='.work/validation/v236';
await mkdir(out,{recursive:true});

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={api:{},makerLayouts:[],exports:{},qqBot:{},pageErrors:[]};

try{
 // 1. Cloud API persistence test (/api/account/profile-card + /api/session)
 const apiContext=await browser.newContext({viewport:{width:1440,height:900}});
 const apiPage=await apiContext.newPage();
 await apiPage.goto(server.url,{waitUntil:'domcontentloaded'});
 const apiRes=await apiPage.evaluate(async()=>{
  const reg=await fetch('/api/auth/register',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({username:'card236_'+Date.now().toString(36),password:'Pass236!Test',displayName:'名片测试员'})
  }).then(r=>r.json());
  const sampleCard={
   layout:'banner',
   theme:'mate',
   background:'halo',
   tint:'#1e2a4a',
   name:'NeonPlayer236',
   nameFont:'serif',
   nameColor:'#ffffff',
   rating:null,
   details:true,
   applyTo:{b50:true,level:true,op:true,versionTrophy:false,attendance:true},
   layers:[
    {kind:'text',value:'CHUNITHM XVX',font:'sans',color:'#ffffff',x:920,y:160,scale:1.1,angle:0,depth:'front'},
    {kind:'character',value:'penguin-regeneration',variant:'full',x:1260,y:180,scale:0.9,angle:0,depth:'back'}
   ]
  };
  const putRes=await fetch('/api/account/profile-card',{
   method:'PUT',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({profileCard:sampleCard})
  }).then(async r=>({status:r.status,body:await r.json()}));
  const getRes=await fetch('/api/account/profile-card').then(r=>r.json());
  const sessRes=await fetch('/api/session').then(r=>r.json());
  const delRes=await fetch('/api/account/profile-card',{method:'DELETE'}).then(r=>r.json());
  const afterDel=await fetch('/api/account/profile-card').then(r=>r.json());
  return {regOk:Boolean(reg?.user?.id),putRes,getRes,sessCard:sessRes?.profileCard,delRes,afterDel};
 });
 assert.equal(apiRes.regOk,true,'user registration should succeed');
 assert.equal(apiRes.putRes.status,200,'PUT /api/account/profile-card should return 200');
 assert.equal(apiRes.getRes.profileCard?.name,'NeonPlayer236');
 assert.equal(apiRes.getRes.profileCard?.layout,'banner');
 assert.equal(apiRes.getRes.profileCard?.applyTo?.b50,true);
 assert.equal(apiRes.getRes.profileCard?.applyTo?.versionTrophy,false);
 assert.equal(apiRes.getRes.profileCard?.layers?.length,2);
 assert.equal(apiRes.getRes.profileCard?.layers?.[1]?.depth,'back');
 assert.equal(apiRes.sessCard?.name,'NeonPlayer236','/api/session should return profileCard');
 assert.equal(apiRes.afterDel?.profileCard,null,'DELETE should clear profileCard');
 report.api={ok:true,layers:apiRes.getRes.profileCard.layers.length,applyTo:apiRes.getRes.profileCard.applyTo};
 await apiContext.close();

 // 2. UI, Maker Canvas, Export Headers & QQ Bot Render E2E
 const context=await browser.newContext({viewport:{width:1440,height:920},acceptDownloads:true});
 const page=await context.newPage();
 page.on('pageerror',err=>report.pageErrors.push(String(err?.message||err)));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog,{timeout:30000});

 // Open Profile Card Maker
 await page.evaluate(()=>openProfileCardMaker());
 const dialog=page.locator('#profileCardMaker');
 await dialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#profileCardMaker [data-card-save]')?.disabled,{timeout:20000});

 // Check default layout is banner 1600x360 with background=board
 const initState=await dialog.evaluate(el=>{
  const c=el.querySelector('canvas');
  return {
   layout:el.querySelector('.card-maker-layout')?.dataset?.cardLayout,
   w:c.width,h:c.height,
   bg:el.querySelector('[data-card-setting=background]')?.value,
   dim:el.querySelector('[data-card-dim]')?.textContent
  };
 });
 assert.equal(initState.layout,'banner','default layout should be banner');
 assert.equal(initState.w,1600,'default banner width should be 1600');
 assert.equal(initState.h,360,'default banner height should be 360');
 assert.equal(initState.bg,'board','default background should be board (export hero parity)');

 // Customize card: choose halo background + deep indigo tint + custom name + back character + front text + apply all
 await dialog.locator('[data-card-bg-pill="halo"]').click();
 await dialog.locator('[data-card-tint-swatch="#1e2a4a"]').click();
 await dialog.locator('[data-card-tab="name"]').click();
 await dialog.locator('[data-card-setting="name"]').fill('DeepChuni 旗舰名片');
 await dialog.locator('[data-card-setting="name"]').dispatchEvent('change');
 await dialog.locator('[data-card-tab="text"]').click();
 await dialog.locator('[data-card-signature]').fill('OVER POWER 100%');
 await dialog.locator('[data-card-text-swatch="#ffffff"]').click();
 await dialog.locator('[data-card-add-text]').click();
 await dialog.locator('[data-card-tab="character"]').click();
 await dialog.locator('[data-card-choose]').click();
 await page.locator('#avatarLibrarySearch').fill('penguin-regeneration');
 await page.locator('#mascotGallery [data-choose-avatar="penguin-regeneration"]').click();
 await page.waitForFunction(()=>!document.querySelector('#profileCardMaker [data-card-save]')?.disabled,{timeout:15000});
 // Send character layer to back depth (behind nameplate)
 await dialog.locator('[data-card-depth="back"]').click();
 // Enable all export targets and save
 await dialog.locator('[data-card-apply-all]').click();
 await dialog.locator('[data-card-apply-save]').click();
 await page.waitForTimeout(250);

 // Save banner PNG from canvas directly for inspection
 const bannerDataUrl=await dialog.evaluate(()=>document.querySelector('#profileCardMaker canvas').toDataURL('image/png'));
 await writeFile(out+'/custom-banner-1600x360.png',Buffer.from(bannerDataUrl.split(',')[1],'base64'));
 await dialog.screenshot({path:out+'/maker-desktop-xvx.png'});

 // Check desktop + mobile + dark theme zero overflow in both banner and poster layouts
 for(const mode of ['banner','poster']){
  await dialog.locator('[data-card-layout-btn="'+mode+'"]').click();
  await page.waitForTimeout(150);
  for(const vw of [1440,390,320]){
   await page.setViewportSize({width:vw,height:844});
   await page.waitForTimeout(80);
   const ov=await dialog.evaluate(el=>Math.round(el.scrollWidth-el.clientWidth));
   report.makerLayouts.push({mode,vw,overflow:ov});
   assert.ok(ov<=1,`Overflow in maker mode=${mode} vw=${vw}: ${ov}px`);
   if(mode==='banner'&&vw===390)await dialog.screenshot({path:out+'/maker-mobile-390.png'});
  }
 }
 // Switch back to banner + desktop + dark theme screenshot
 await page.setViewportSize({width:1440,height:920});
 await dialog.locator('[data-card-layout-btn="banner"]').click();
 await dialog.locator('[data-card-apply-save]').click();
 await page.evaluate(()=>{document.body.dataset.artTheme='paradiselost';});
 await page.waitForTimeout(150);
 await dialog.screenshot({path:out+'/maker-desktop-dark.png'});
 await page.evaluate(()=>{document.body.dataset.artTheme='xvx';});
 await dialog.locator('button[aria-label="关闭"], .dialoghead button').first().click();

 const readPreviewB64=async()=>{
  return await expDialog.evaluate(()=>{
   const img=document.querySelector('#shareExportPreview img');
   const c=document.createElement('canvas');
   c.width=img.naturalWidth;c.height=img.naturalHeight;
   c.getContext('2d').drawImage(img,0,0);
   return {src:img.src,b64:c.toDataURL('image/png').split(',')[1]};
  });
 };
 // 3. Verify B50 Export applies custom card by default & toggling off changes hero pixels
 await page.evaluate(()=>openShareExport('b50',{theme:'xvx'}));
 const expDialog=page.locator('#shareExportDialog');
 await expDialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled&&document.querySelector('#shareExportPreview img')?.complete&&document.querySelector('#shareExportPreview img')?.naturalWidth>500,{timeout:25000});
 const b50Checked=await expDialog.locator('#shareExportCustomCard236').isChecked();
 assert.equal(b50Checked,true,'B50 export should auto-enable custom card toggle');
 const b50On=await readPreviewB64();
 await writeFile(out+'/export-b50-custom.png',Buffer.from(b50On.b64,'base64'));
 const b50OnHash=createHash('sha256').update(b50On.b64).digest('hex');

 await expDialog.locator('#shareExportCustomCard236').uncheck();
 await page.waitForFunction(prev=>!document.querySelector('#shareExportDownload')?.disabled&&document.querySelector('#shareExportPreview img')?.src!==prev&&document.querySelector('#shareExportPreview img')?.complete&&document.querySelector('#shareExportPreview img')?.naturalWidth>500,b50On.src,{timeout:25000});
 const b50Off=await readPreviewB64();
 const b50OffHash=createHash('sha256').update(b50Off.b64).digest('hex');
 assert.notEqual(b50OnHash,b50OffHash,'B50 export image should change when custom card is toggled');
 report.exports.b50={autoChecked:b50Checked,changedOnToggle:true};
 await expDialog.locator('button[aria-label="关闭图片导出"]').click();

 // 4. Verify OP Report Export applies custom card
 await page.evaluate(()=>openShareExport('op',{theme:'xvx'}));
 await expDialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled&&document.querySelector('#shareExportPreview img')?.complete&&document.querySelector('#shareExportPreview img')?.naturalWidth>500,{timeout:25000});
 const opChecked=await expDialog.locator('#shareExportCustomCard236').isChecked();
 assert.equal(opChecked,true,'OP export should auto-enable custom card toggle');
 const opOn=await readPreviewB64();
 await writeFile(out+'/export-op-custom.png',Buffer.from(opOn.b64,'base64'));
 const opOnHash=createHash('sha256').update(opOn.b64).digest('hex');
 await expDialog.locator('#shareExportCustomCard236').uncheck();
 await page.waitForFunction(prev=>!document.querySelector('#shareExportDownload')?.disabled&&document.querySelector('#shareExportPreview img')?.src!==prev&&document.querySelector('#shareExportPreview img')?.complete&&document.querySelector('#shareExportPreview img')?.naturalWidth>500,opOn.src,{timeout:25000});
 const opOff=await readPreviewB64();
 const opOffHash=createHash('sha256').update(opOff.b64).digest('hex');
 assert.notEqual(opOnHash,opOffHash,'OP export image should change when custom card is toggled');
 report.exports.op={autoChecked:opChecked,changedOnToggle:true};
 await expDialog.locator('button[aria-label="关闭图片导出"]').click();

 // 5. Verify QQ Bot render pipeline (qq150BrowserRender) honors account.profileCard.applyTo
 const qqCheck=await page.evaluate(async()=>{
  await window.loadChunk198?.('qqbot-render');
  const baseAccount=JSON.parse(JSON.stringify(current));
  const customCard={
   v:236,layout:'banner',theme:'mate',background:'halo',tint:'#1e2a4a',
   name:'QQBotCard236',nameFont:'sans',nameColor:'#ffffff',rating:null,details:true,
   applyTo:{b50:true,level:true,op:true,versionTrophy:true,attendance:true},
   layers:[{kind:'text',value:'QQ BOT CUSTOM',font:'sans',color:'#ffffff',x:950,y:160,scale:1,angle:0,depth:'front'}],
   updatedAt:Date.now()
  };
  const rOn=await window.qq150BrowserRender({
   preloadedData:{spec:{kind:'b50',region:'cn',version:24527,theme:'xvx'},account:{...baseAccount,profileCard:customCard},userTheme:'xvx'}
  });
  const rOff=await window.qq150BrowserRender({
   preloadedData:{spec:{kind:'b50',region:'cn',version:24527,theme:'xvx'},account:{...baseAccount,profileCard:{...customCard,applyTo:{b50:false,level:false,op:false,versionTrophy:false,attendance:false}}},userTheme:'xvx'}
  });
  return {
   onBytes:rOn?.base64?.length||0,
   offBytes:rOff?.base64?.length||0,
   diff:rOn?.base64!==rOff?.base64,
   onB64:rOn?.base64||''
  };
 });
 assert.ok(qqCheck.onBytes>20000,'QQ Bot render should produce valid JPEG');
 assert.equal(qqCheck.diff,true,'QQ Bot render should apply account.profileCard when applyTo.b50=true');
 await writeFile(out+'/qqbot-b50-custom.jpg',Buffer.from(qqCheck.onB64,'base64'));
 report.qqBot={ok:true,onBytes:qqCheck.onBytes,offBytes:qqCheck.offBytes,diff:qqCheck.diff};

 assert.equal(report.pageErrors.length,0,'No page errors allowed: '+report.pageErrors.join('; '));
 await writeFile(out+'/test-report.json',JSON.stringify(report,null,2));
 console.log('PASS v236-custom-card-export:',JSON.stringify(report,null,2));
}finally{
 await browser.close();
 await server.close();
}
