import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {previewServer} from './preview-server.mjs';
import cf from '../deploy/cloudflare/entry.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const preview=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const out='.work/validation/v72';await fs.mkdir(out,{recursive:true});const results=[],errors=[];
async function setup(name,bound){await preview.DB.prepare('DELETE FROM auth_attempts').run();const password='mobile login test 72';const r=await fetch(preview.url+'/api/auth/register',{method:'POST',headers:{Origin:preview.url,'Content-Type':'application/json'},body:JSON.stringify({username:name,password})});assert.equal(r.status,201);const cookie=r.headers.get('Set-Cookie').split(';')[0];let sourceId=null;
 if(bound){const data=await fetch(preview.url+'/api/import/file',{method:'POST',headers:{Origin:preview.url,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({format:'json',region:'cn',name:'手机登录验证档案 · 非真实玩家',scores:[{id:3,level_index:3,score:1009000,full_combo:'alljustice'}]})});assert.equal(data.status,200);sourceId=(await data.json()).sourceId;}return {name,password,sourceId};}
async function fill(page,user){await page.locator('#siteAccountBtn').click();await page.locator('#siteUsername').fill(user.name);await page.locator('#sitePassword').fill(user.password);await page.locator('#authSubmit').click();}
try{
 const redirect=await cf.fetch(new Request('http://deepchuni.xyz/?from=mobile'),{});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('Location'),'https://deepchuni.xyz/?from=mobile');
 for(const [width,height,mobile]of [[390,844,true],[360,800,true],[844,390,true],[1180,820,false],[1440,1000,false]]){
  const user=await setup('login72_'+width,true),context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(preview.url);await page.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);
  await fill(page,user);await page.waitForFunction(id=>!document.querySelector('#siteAccountDialog').open&&siteUser&&current?.sourceId===id,user.sourceId);
  assert.equal(await page.evaluate(()=>isDemo(current)),false);assert.equal(await page.evaluate(()=>tab),'profile');
  await page.reload();await page.waitForFunction(id=>siteUser&&current?.sourceId===id,user.sourceId);assert.equal(await page.evaluate(()=>isDemo(current)),false);
  if(width===390)await page.screenshot({path:out+'/mobile-signed-in.png'});
  results.push({width,height,mobile,boundPlayerSelected:true,dialogClosed:true,reloadRetainsSession:true});await context.close();
 }
 // A 200 login response without a retained Cookie must never display success.
 const user=await setup('login72_blocked',false),context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/session',route=>route.fulfill({json:{user:null,sources:[],manualScores:[],oauthReady:false,qqReady:false}}));
 await page.goto(preview.url);await page.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await fill(page,user);await page.waitForFunction(()=>document.querySelector('#siteAuthError')?.textContent.includes('会话未保存'));
 assert.equal(await page.locator('#siteAccountDialog').evaluate(el=>el.open),true);assert.equal(await page.evaluate(()=>siteUser),null);assert.notEqual(await page.locator('#toast').innerText(),'已登录');await page.screenshot({path:out+'/mobile-cookie-error.png'});await context.close();
 const empty=await setup('login72_empty',false),ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await ctx.newPage();await p.goto(preview.url);await p.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await fill(p,empty);await p.waitForFunction(()=>!!siteUser&&current?.empty&&!document.querySelector('#siteAccountDialog').open);assert.equal(await p.evaluate(()=>isDemo(current)),false);await ctx.close();
 assert.deepEqual(errors,[]);await fs.writeFile(out+'/login-browser-results.json',JSON.stringify({status:'PASS',results,cookieFailureShowsError:true,emptyAccountIsNotDemo:true,httpRedirect:308,errors},null,2));console.log('PASS v72: five viewports actual login, bound source, dialog close and reload; lost Cookie rejected; empty member not demo; HTTP upgrade.');
}finally{await browser.close();await preview.close();}
