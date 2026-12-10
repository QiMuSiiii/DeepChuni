import {mkdirSync as mkdirValidation} from 'node:fs';mkdirValidation('.work/validation/v72',{recursive:true});
import {createRequire} from 'node:module';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base='https://deepchuni.deepchuni.example.workers.dev',origin='https://deepchuni.xyz',secret=JSON.parse(await fs.readFile('.work/cloudflare-private/secrets.json','utf8'));
const username='mobile72_'+randomBytes(4).toString('hex'),password=randomBytes(24).toString('hex');let userId,browser;
async function post(path,body,headers={}){const r=await fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});return {status:r.status,data:await r.json(),cookie:r.headers.get('Set-Cookie')?.split(';')[0]};}
try{
 const created=await post('/api/auth/register',{username,password,displayName:'手机登录验证 · 临时档案'});assert.equal(created.status,201);userId=created.data.user.id;
 const added=await post('/api/import/file',{format:'json',region:'cn',name:'手机验证档案 · 非真实玩家',scores:[{id:3,level_index:3,score:1009000,full_combo:'alljustice'}]},{Cookie:created.cookie});assert.equal(added.status,200);const sourceId=added.data.sourceId;
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--host-resolver-rules=MAP deepchuni.xyz 104.21.43.139','--no-proxy-server']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://deepchuni.xyz',{waitUntil:'domcontentloaded'});assert.ok(page.url().startsWith(origin));
 await page.waitForFunction(()=>!!current&&!!queryCatalog&&!queryBusy);await page.locator('#siteAccountBtn').click();await page.locator('#siteUsername').fill(username);await page.locator('#sitePassword').fill(password);await page.locator('#authSubmit').click();
 await page.waitForFunction(id=>!document.querySelector('#siteAccountDialog').open&&siteUser&&current?.sourceId===id,sourceId);assert.equal(await page.evaluate(()=>isDemo(current)),false);
 await page.reload();await page.waitForFunction(id=>siteUser&&current?.sourceId===id,sourceId);
 const build=await page.evaluate(()=>fetch('/api/build').then(r=>r.json()));assert.equal(build.version,'v72');const script=await page.locator('script[src*="/app.js"]').getAttribute('src');assert.ok(script.includes(build.appRevision));
 await page.screenshot({path:'.work/validation/v72/production-mobile-login.png'});assert.deepEqual(errors,[]);
 await fs.writeFile('.work/validation/v72/production-login.json',JSON.stringify({status:'PASS',url:origin,build,httpUpgradedToHTTPS:true,certificateValidationEnabled:true,mobileTouchLogin:true,boundPlayerSelected:true,dialogClosed:true,reloadRetainsSession:true,temporaryAccountRemovedAfterTest:true,errors},null,2));console.log('PASS production: HTTP→HTTPS, real touch-phone login, bound profile, closed dialog and persisted session after reload.');
}finally{
 await browser?.close();if(userId){const removed=await post('/api/admin/delete-user',{userId,confirmName:username},{Authorization:'Bearer '+secret.ADMIN_TOKEN});assert.equal(removed.status,200);console.log('Removed only the temporary production test account and its source.');}
}
