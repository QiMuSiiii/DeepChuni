import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
import {lxnsFixture79} from './lxns79-fixture.mjs';
import worker from '../worker/index.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),fixture=await lxnsFixture79(),out='.work/validation/v84';await fs.mkdir(out,{recursive:true});
const app={async fetch(request,env,ctx){const url=new URL(request.url);if(url.pathname==='/__approve84'){fixture.auth=url.searchParams;return new Response('<meta charset="utf-8"><a id="approve84" href="'+(fixture.auth.get('redirect_uri')+'?'+new URLSearchParams({code:'fixture84',state:fixture.auth.get('state')})).replaceAll('&','&amp;')+'">同意隔离测试授权</a>',{headers:{'Content-Type':'text/html; charset=utf-8'}});}const response=await worker.fetch(request,env,ctx);if(url.pathname==='/api/oauth/lxns/start'&&response.status===302){const headers=new Headers(response.headers);headers.set('Location',url.origin+'/__approve84'+new URL(response.headers.get('Location')).search);return new Response(null,{status:302,headers});}return response;}};
const preview=await previewServer({app,overrides:{LXNS_CLIENT_ID:fixture.clientId,LXNS_CLIENT_SECRET:fixture.secret}});preview.env.PUBLIC_ORIGIN=preview.url;
const browser=await chromium.launch({channel:'chrome',headless:true}),report={widths:[],errors:[],fixtureOnly:true};
try{
 for(const width of [320,390,430,768,1440]){
  fixture.subject='registration-ui84-'+width;
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768}),page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));
  await page.route('https://maimai.lxns.net/oauth/authorize**',route=>route.fulfill({status:302,headers:{Location:preview.url+'/__approve84'+new URL(route.request().url()).search}}));
  await page.goto(preview.url);await page.waitForFunction(()=>typeof current!=='undefined'&&!!queryCatalog&&!queryBusy&&!!current);
  assert.ok(await page.locator('#editHomeShortcuts').isVisible());
  await page.locator('#editHomeShortcuts').click();await page.locator('.toolbox-slot-select').first().selectOption('lookup');assert.equal(await page.locator('#homeQuickBar [data-home-tool=lookup]').count(),1);await page.locator('#toolboxDialog .dialoghead button').click();
  await page.reload();await page.locator('#editHomeShortcuts').waitFor();assert.equal(await page.locator('#homeQuickBar [data-home-tool=lookup]').count(),1);
  await page.locator('#siteAccountBtn').click();await page.locator('#lxnsLogin79').click();await page.locator('#approve84').click();await page.locator('#lxnsRegisterForm').waitFor();assert.equal(await page.evaluate(()=>siteUser),null);assert.equal(new URL(page.url()).search,'');
  await page.screenshot({path:out+'/'+width+'-registration.png'});
  if(width===390){await page.reload();await page.locator('#lxnsRegisterForm').waitFor();}
  await page.locator('#lxnsRegisterForm [name=username]').fill('ui_new84_'+width);await page.locator('#lxnsRegisterForm [name=password]').fill('ui-password84');await page.locator('#lxnsRegisterForm [name=displayName]').fill('新玩家 '+width);await page.locator('#lxnsRegisterForm [type=submit]').click();await page.waitForFunction(()=>typeof siteUser!=='undefined'&&!!siteUser&&!!current?.sourceId&&!queryBusy);
  assert.equal(await page.locator('#lxnsRegisterDialog').evaluate(e=>e.open),false);assert.equal(await page.evaluate(()=>isDemo(current)),false);
  const geometry=await page.evaluate(()=>({page:document.documentElement.scrollWidth,width:innerWidth,bar:document.querySelector('#homeQuickBar').scrollWidth,client:document.querySelector('#homeQuickBar').clientWidth}));assert.ok(geometry.page<=width+1&&geometry.bar<=geometry.client+1,JSON.stringify(geometry));
  const cache=await page.evaluate(async()=>{
   const first=analysisRows(),same=first===analysisRows();
   const record=first.find(r=>r.played&&r.level_index===3);await commitScoreCorrection(record,'update',{score:1000000,full_combo:null,full_chain:null});
   const revised=analysisRows(),raw=rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(),preferences()),metrics=profileScopedMetrics(),scope=ratingScope(libraryRegion,constantVersion);
   return {same,invalidated:first!==revised,updated:revised.find(r=>key(r)===key(record)).score,parity:JSON.stringify(metrics.op)===JSON.stringify(calculateOP(raw,true))&&metrics.rating.value===profileRating(raw,scope.version,scope.newVersions).value};
  });assert.deepEqual(cache,{same:true,invalidated:true,updated:1000000,parity:true});
  await page.screenshot({path:out+'/'+width+'-home.png'});report.widths.push({width,geometry,cache});await context.close();
 }
 assert.deepEqual(report.errors,[]);report.status='PASS';
}finally{await fs.writeFile(out+'/browser-results.json',JSON.stringify(report,null,2));await browser.close();await preview.close();fixture.restore();}
console.log('PASS v84 five-width first-login registration, auto-binding, reload recovery, direct shortcut editing, layout and score-cache invalidation');
