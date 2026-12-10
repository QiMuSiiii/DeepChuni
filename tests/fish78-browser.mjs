import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
import {fishFixture} from './fish77-fixture.mjs';
import worker from '../worker/index.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const fixture=await fishFixture();
// Adapt only the provider destination: the browser still submits the site's native POST,
// and the real worker validates its original headers before creating/returning state.
const isolatedApp={async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/__fixture_provider78'){
  fixture.auth=url.searchParams;
  const callback=fixture.auth.get('redirect_uri')+'?'+new URLSearchParams({code:'native-form-fixture78',state:fixture.auth.get('state')});
  return new Response('<html><meta charset="utf-8"><a id="fixtureApprove" href="'+callback.replaceAll('&','&amp;')+'">完成隔离测试授权</a></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
 }
 const response=await worker.fetch(request,env,ctx);
 if(url.pathname==='/api/oauth/fish/start'&&response.status===302){
  const provider=new URL(response.headers.get('Location'));assert.equal(provider.origin,'https://auth.diving-fish.com');
  const headers=new Headers(response.headers);headers.set('Location',url.origin+'/__fixture_provider78'+provider.search);
  return new Response(null,{status:302,headers});
 }
 return response;
}};
const preview=await previewServer({app:isolatedApp,overrides:{FISH_CLIENT_ID:fixture.clientId,FISH_CLIENT_SECRET:fixture.secret}});
preview.env.PUBLIC_ORIGIN=preview.url;
const browser=await chromium.launch({channel:'chrome',headless:true});
const out='.work/validation/v78';
await fs.mkdir(out,{recursive:true});
const reproduce=process.argv.includes('--reproduce');
const observedHeaders=[];let activePage;
const report={status:'RUNNING',nativeFormRequests:[],widths:[],errors:[],upstream:'isolated fixture, not a real player authorization'};
try{
 for(const width of reproduce?[390]:[320,390,430,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<768,hasTouch:width<768,extraHTTPHeaders:{'CF-Connecting-IP':'fixture78-'+width}});
  const page=await context.newPage();activePage=page;
  page.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text());});
  page.on('requestfailed',req=>{if(req.isNavigationRequest())report.navigationFailure={url:req.url(),error:req.failure()};});
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('request',request=>{
   if(new URL(request.url()).pathname==='/api/oauth/fish/start'&&request.method()==='POST'){
    observedHeaders.push(request.allHeaders().then(h=>report.nativeFormRequests.push({width,origin:h.origin||null,fetchMode:h['sec-fetch-mode'],fetchSite:h['sec-fetch-site']})));
   }
  });
  await page.goto(preview.url);
  await page.waitForFunction(()=>typeof current!=='undefined'&&!!current&&!!queryCatalog&&!queryBusy);
  await page.locator('#siteAccountBtn').click();
  await page.locator('#switchAuth').click();
  await page.locator('#siteUsername').fill('native78_'+width);
  await page.locator('#sitePassword').fill('native78_isolated_password');
  await page.locator('#authSubmit').click();
  await page.waitForFunction(()=>typeof siteUser!=='undefined'&&!!siteUser&&current?.empty);
  await page.locator('#siteAccountBtn').click();
  const startResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/oauth/fish/start'&&r.request().method()==='POST');
  await page.locator('#accountFishOAuth').click();
  const start=await startResponse;await Promise.all(observedHeaders);
  if(reproduce){
   assert.equal(start.status(),403);assert.equal((await start.json()).code,'ORIGIN');
   assert.equal(report.nativeFormRequests.at(-1).origin,'null');
   report.status='REPRODUCED';report.beforeFix={status:start.status(),code:'ORIGIN'};break;
  }
  assert.equal(start.status(),302,'native browser POST must reach authorization redirect');
  await page.locator('#fixtureApprove').click();
  await page.waitForFunction(()=>typeof current!=='undefined'&&!!current?.sourceId&&current?.meta?.authMethod==='fish-oauth'&&!queryBusy);
  const id=await page.evaluate(()=>current.sourceId);
  assert.equal(await page.evaluate(()=>isDemo(current)),false);
  await page.reload();
  await page.waitForFunction(source=>typeof current!=='undefined'&&current?.sourceId===source&&!queryBusy,id);
  // A second real form entry, in the binding dialog, must update the same source.
  await page.locator('#siteAccountBtn').click();await page.locator('#accountBind').click();await page.locator('#fishOAuthBind').click();
  await page.locator('#fixtureApprove').click();
  await page.waitForFunction(source=>typeof current!=='undefined'&&current?.sourceId===source&&!queryBusy,id);
  // The standalone GET landing page also uses a native POST, without JavaScript.
  await page.goto(preview.url+'/api/oauth/fish/start');
  const landing=await page.request.get(preview.url+'/api/oauth/fish/start');
  assert.equal(landing.headers()['referrer-policy'],'same-origin');
  await page.locator('form button').click();await page.locator('#fixtureApprove').click();
  await page.waitForFunction(source=>typeof current!=='undefined'&&current?.sourceId===source&&!queryBusy,id);
  await page.locator('#homeSync').click();await page.waitForFunction(()=>!syncBusy);
  assert.equal((await preview.DB.prepare('SELECT COUNT(*) n FROM sources WHERE user_id=(SELECT id FROM users WHERE username=?)').bind('native78_'+width).first()).n,1);
  report.widths.push(width);await context.close();
 }
 await Promise.all(observedHeaders);
 if(!reproduce){assert.deepEqual(report.errors,[]);assert.equal(report.nativeFormRequests.length,15);assert.ok(report.nativeFormRequests.every(r=>r.origin===preview.url&&r.fetchMode==='navigate'));report.status='PASS';}
}catch(error){report.failure={message:error.message,url:activePage?.url(),body:await activePage?.locator('body').innerText().catch(()=>null)};throw error;}finally{
 await fs.writeFile(out+'/'+(reproduce?'before-fix':'native-browser-results')+'.json',JSON.stringify(report,null,2));
 await browser.close();await preview.close();fixture.restore();
 console.log(JSON.stringify(report));
}
