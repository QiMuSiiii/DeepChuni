import {showSources} from './server-view-page.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import cf from '../deploy/cloudflare/entry.mjs';
import {previewServer} from './preview-server.mjs';

const preview=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
async function setup(name,bound){await preview.DB.prepare('DELETE FROM auth_attempts').run();const password='mobile login test 72';const r=await fetch(preview.url+'/api/auth/register',{method:'POST',headers:{Origin:preview.url,'Content-Type':'application/json'},body:JSON.stringify({username:name,password})});assert.equal(r.status,201);const cookie=r.headers.get('Set-Cookie').split(';')[0];let sourceId=null;
 if(bound){const data=await fetch(preview.url+'/api/import/file',{method:'POST',headers:{Origin:preview.url,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({format:'json',region:'cn',name:'手机登录验证档案 · 非真实玩家',scores:[{id:3,level_index:3,score:1009000,full_combo:'alljustice'}]})});assert.equal(data.status,200);sourceId=(await data.json()).sourceId;}return {name,password,sourceId};}
async function fill(page,user){await page.locator('#siteAccountBtn').click();await page.locator('#siteUsername').fill(user.name);await page.locator('#sitePassword').fill(user.password);await page.locator('#authSubmit').click();}
try{
 const redirect=await cf.fetch(new Request('http://deepchuni.xyz/?from=mobile'),{});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('Location'),'https://deepchuni.xyz/?from=mobile');
 for(const [width,height,mobile]of [[390,844,true],[1440,1000,false]]){
  const user=await setup('sign_in_'+width,true),context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(preview.url);await page.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);
  await fill(page,user);await page.waitForFunction(id=>!document.querySelector('#siteAccountDialog').open&&siteUser&&current?.sourceId===id,user.sourceId);
  assert.equal(await page.evaluate(()=>isDemo(current)),false);assert.equal(await page.evaluate(()=>tab),'profile');
  await page.reload();await page.waitForFunction(id=>siteUser&&current?.sourceId===id,user.sourceId);assert.equal(await page.evaluate(()=>isDemo(current)),false);
  // A manual edit invalidates caches but does not replace the imported score.
  const cache=await page.evaluate(async()=>{
   const first=analysisRows(),same=first===analysisRows();
   const record=first.find(r=>r.played&&r.level_index===3);await commitScoreCorrection(record,'update',{score:1000000,full_combo:null,full_chain:null});
   const revised=analysisRows(),raw=rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(),preferences()),metrics=profileScopedMetrics(),scope=ratingScope(libraryRegion,constantVersion);
   const original=revised.find(r=>key(r)===key(record)).score;
   return {same,invalidated:first!==revised,original,chart:key(record),parity:JSON.stringify(metrics.op)===JSON.stringify(calculateOP(raw,true))&&metrics.rating.value===profileRating(raw,scope.version,scope.newVersions).value};
  });
  await showSources(page,['manual']);
  cache.updated=await page.evaluate(chart=>analysisRows().find(r=>key(r)===chart).score,cache.chart);delete cache.chart;
  assert.deepEqual(cache,{same:true,invalidated:true,original:1009000,updated:1000000,parity:true});
  await context.close();
 }
 // A 200 login response without a retained Cookie must never display success.
 const user=await setup('sign_in_blocked',false),context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/session',route=>route.fulfill({json:{user:null,sources:[],manualScores:[],oauthReady:false,qqReady:false}}));
 await page.goto(preview.url);await page.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await fill(page,user);await page.waitForFunction(()=>document.querySelector('#siteAuthError')?.textContent.includes('会话未保存'));
 assert.equal(await page.locator('#siteAccountDialog').evaluate(el=>el.open),true);assert.equal(await page.evaluate(()=>siteUser),null);assert.notEqual(await page.locator('#toast').innerText(),'已登录');await context.close();
 // 好友查分 asks a visitor to sign in: the form must be there even if the account center was never opened.
 const visitor=await browser.newPage();visitor.on('pageerror',e=>errors.push(e.message));await visitor.goto(preview.url);await visitor.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await visitor.evaluate(()=>openLookup79());await visitor.locator('#siteAccountDialog[open] #siteUsername').waitFor({state:'visible'});await visitor.close();
 const empty=await setup('sign_in_empty',false),ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await ctx.newPage();await p.goto(preview.url);await p.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await fill(p,empty);await p.waitForFunction(()=>!!siteUser&&current?.empty&&!document.querySelector('#siteAccountDialog').open);assert.equal(await p.evaluate(()=>isDemo(current)),false);await ctx.close();
 assert.deepEqual(errors,[]);
}finally{
 await browser.close();
 await preview.close();
}
console.log('PASS sign-in-browser: signing in selects the bound player and survives a reload, a lost cookie is reported, HTTP is redirected, a corrected score is recalculated.');
