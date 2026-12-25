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
    {kind:'character',value:'penguin-regeneration',variant:'full',x:1690,y:180,scale:3.2,angle:0,depth:'back'}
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
 assert.deepEqual([apiRes.getRes.profileCard.layers[1].x,apiRes.getRes.profileCard.layers[1].scale],[1690,3.2],'a sticker over the edge of the card stays there');
 assert.equal(apiRes.sessCard?.name,'NeonPlayer236','/api/session should return profileCard');
 assert.equal(apiRes.afterDel?.profileCard,null,'DELETE should clear profileCard');
 report.api={ok:true,layers:apiRes.getRes.profileCard.layers.length,applyTo:apiRes.getRes.profileCard.applyTo};
 await apiContext.close();

 // The bot picture follows the saved card, and its B50 switch.
 const context=await browser.newContext({viewport:{width:1440,height:920}});
 const page=await context.newPage();
 page.on('pageerror',err=>report.pageErrors.push(String(err?.message||err)));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog,{timeout:30000});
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
 assert.deepEqual(report.pageErrors,[]);
 console.log('PASS profile-card-cloud-browser: saved, read back with the session and deleted; the QQ picture follows it.');
}finally{
 await browser.close();
 await server.close();
}
