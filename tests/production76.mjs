import {mkdirSync as mkdirValidation} from 'node:fs';mkdirValidation('.work/validation/v76',{recursive:true});
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {randomBytes,createHash} from 'node:crypto';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),origin='https://deepchuni.xyz',out='.work/validation/v76';
const secrets=JSON.parse(await fs.readFile('.work/cloudflare-private/secrets.json','utf8'));
const username='qa76_'+randomBytes(5).toString('hex'),password=randomBytes(20).toString('hex');let userId,wishId,browser;
const admin={Authorization:'Bearer '+secrets.ADMIN_TOKEN,Origin:origin,'Content-Type':'application/json'};
async function adminCall(path,method='GET',data){const r=await fetch(origin+path,{method,headers:admin,...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,data:await r.json()};}
const report={status:'RUNNING',url:origin};
try{
 const build=await(await fetch(origin+'/api/build')).json();assert.equal(build.version,'v76');const local=JSON.parse(await fs.readFile('build-info.json','utf8'));assert.deepEqual(build,local);report.build=build;
 const script=await(await fetch(origin+'/app.js?v='+build.appRevision)).text();assert.equal(createHash('sha256').update(script).digest('hex').slice(0,16),build.appRevision);
 const avatars=await(await fetch(origin+'/api/avatars?v=76')).json();assert.equal(avatars.avatars.find(a=>a.id==='avatar-blue-whale-reference').name,'大肥鹅');assert.ok(!avatars.avatars.some(a=>a.series==='retained'));
 const before=await adminCall('/api/admin/console/overview');assert.equal(before.status,200);report.countsBefore=before.data.stats;
 browser=await chromium.launch({channel:'chrome',headless:true});const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!!queryCatalog&&!queryBusy);assert.equal(await page.title(),'DeepChuni | 深度查分');assert.equal(await page.locator('header .brand>span').isVisible(),true);
 await page.screenshot({path:out+'/production-mobile-home.png'});
 const registered=await ctx.request.post(origin+'/api/auth/register',{headers:{Origin:origin},data:{username,password}});assert.equal(registered.status(),201);userId=(await registered.json()).user.id;
 await ctx.request.post(origin+'/api/auth/logout',{headers:{Origin:origin},data:{}});await page.reload();await page.waitForFunction(()=>typeof current!=='undefined'&&!!current);
 await page.locator('#siteAccountBtn').click();await page.locator('#siteUsername').fill(username);await page.locator('#sitePassword').fill(password);await page.locator('#authSubmit').click();await page.waitForFunction(()=>!!siteUser&&!document.querySelector('#siteAccountDialog').open&&!isDemo(current));assert.equal(await page.locator('#siteAccountBtn').innerText(),username);await page.reload();await page.waitForFunction(()=>!!siteUser&&!isDemo(current));report.mobileLoginAndReload=true;
 assert.equal((await ctx.request.get(origin+'/api/admin/console/wish-comments')).status(),403);
 const post=await ctx.request.post(origin+'/api/feedback',{headers:{Origin:origin},data:{content:'DeepChuni v76 功能验收，完成后自动移除。',is_public:true,is_anonymous:true}});assert.equal(post.status(),200);wishId=(await post.json()).id;
 await page.locator('#siteFeedbackBtn').click();await page.waitForSelector('[data-wish-id="'+wishId+'"]');const item=page.locator('[data-wish-id="'+wishId+'"]');await item.locator('[data-wish-like]').click();await page.waitForFunction(id=>document.querySelector(`[data-wish-id="${id}"] [data-wish-like]`).getAttribute('aria-pressed')==='true',wishId);assert.equal(await item.locator('[data-wish-like] span').innerText(),'1');
 await item.locator('[data-wish-comments]').click();await item.locator('.wish-comment-form textarea').fill('生产环境评论验收，随后自动清理。');await item.locator('.wish-comment-form button').click();await item.locator('.wish-comment').waitFor();assert.equal(await item.locator('[data-wish-comments] span').innerText(),'1');
 await item.screenshot({path:out+'/production-mobile-discussion.png'});
 await page.locator('#feedbackDialog .dialoghead button').click();await page.reload();await page.waitForFunction(()=>!!siteUser);await page.locator('#siteFeedbackBtn').click();await page.waitForSelector('[data-wish-id="'+wishId+'"]');assert.equal(await item.locator('[data-wish-like]').getAttribute('aria-pressed'),'true');await item.locator('[data-wish-comments]').click();await item.locator('[data-delete-comment]').waitFor();await item.locator('[data-delete-comment]').click();await page.waitForFunction(id=>document.querySelector(`[data-wish-id="${id}"] [data-wish-comments] span`).textContent==='0',wishId);
 await item.locator('[data-wish-like]').click();await page.waitForFunction(id=>document.querySelector(`[data-wish-id="${id}"] [data-wish-like] span`).textContent==='0',wishId);
 assert.deepEqual(errors,[]);report.interactions='PASS: real mobile login/reload, public anonymous wish, like, comment, reload persistence, self-delete and unlike';report.ordinaryAdminDenied=true;report.errors=errors;report.status='PASS';
}finally{
 await browser?.close();
 if(wishId){const d=await adminCall('/api/admin/feedback/delete','POST',{id:wishId});assert.equal(d.status,200);report.testWishRemoved=true;}
 if(userId){const d=await adminCall('/api/admin/delete-user','POST',{userId,confirmName:username});assert.equal(d.status,200);report.testAccountRemoved=true;}
 const after=await adminCall('/api/admin/console/overview');assert.equal(after.status,200);report.countsAfter=after.data.stats;
 await fs.writeFile(out+'/production-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
