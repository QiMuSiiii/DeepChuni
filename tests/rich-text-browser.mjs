import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';
import worker from '../worker/index.js';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';

const out='.work/validation/rich-text';
await mkdir(out,{recursive:true});
const wrapped={async fetch(request,env,ctx){return new URL(request.url).pathname.startsWith('/admin')||new URL(request.url).pathname.startsWith('/api/admin/')?adminConsole(request,env,ctx):worker.fetch(request,env,ctx);}};
const server=await previewServer({app:wrapped,overrides:{ADMIN_TOKEN:'fixture-rich-text-admin'}});
await server.DB.prepare('CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,subject TEXT,created_at INTEGER)').run();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true});
const report={status:'RUNNING',errors:[],shots:[]};

async function shot(page,name){
 const path=out+'/'+name;
 await page.screenshot({path,fullPage:false});
 report.shots.push(path);
}

try{
 const headers={Origin:server.url};
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const admin=await browser.newContext({viewport:{width:1440,height:900}});
 const user=await context.request.post(server.url+'/api/auth/register',{headers,data:{username:'richtext_user',password:'rich-text-password'}});
 assert.equal(user.status(),201);
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>!!siteUser&&!!current&&!queryBusy);

 // The editor arrives late: typing is kept, the caret too, and leaving the tab meanwhile is fine.
 {
  const slow=await context.newPage();let release;const held=new Promise(r=>{release=r;});
  slow.on('pageerror',e=>report.errors.push(e.message));
  await slow.route(/rich-text-editor/,async r=>{await held;await r.continue();});
  await slow.goto(server.url);
  await slow.waitForFunction(()=>!!siteUser&&!!current&&!queryBusy);
  await slow.locator('#siteFeedbackBtn').click();
  await slow.locator('#fbTabSubmit').click();
  await slow.locator('textarea#fbContent').pressSequentially('先打的字');
  await slow.locator('#fbTabBoard').click();
  await slow.locator('#fbTabSubmit').click();
  await slow.locator('textarea#fbContent').press('End');
  release();
  await slow.locator('#wishForm .rte-surface').waitFor();
  await slow.keyboard.type('接着打');
  assert.equal((await slow.locator('#fbContent').innerText()).trim(),'先打的字接着打');
  await slow.close();
 }

 await page.locator('#siteFeedbackBtn').click();
 await page.locator('#fbTabSubmit').click();
 await page.locator('#wishForm .rte-surface').waitFor();
 await page.locator('#fbContent').waitFor();
 assert.equal(await page.locator('#wishForm .rte-toolbar').isVisible(),false,'the formatting buttons wait behind 排版');
 await shot(page,'1440-wish-toolbar.png');
 await page.locator('#fbContent').fill('希望支持加粗显示');
 await page.locator('#fbContent').evaluate(el=>{
  const range=document.createRange();
  range.selectNodeContents(el);
  const sel=window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
 });
 await page.locator('#wishForm [data-rte=more]').click();
 assert.deepEqual(await page.locator('#wishForm .rte-toolbar .rte-btn').allInnerTexts(),['加粗','标题','列表','引用','文字颜色','链接','清除排版']);
 await page.locator('#wishForm [data-rte=bold]').click();
 await page.locator('#fbIsPublic').check();
 const posted=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/feedback'&&r.request().method()==='POST');
 await page.locator('#fbSubmitBtn').click();
 const wishId=(await (await posted).json()).id;
 const item=page.locator('[data-wish-id="'+wishId+'"]');
 await item.waitFor();
 assert.match(await item.locator('.social-text100').innerHTML(),/<b>|<strong>/);
 assert.equal(await page.evaluate(()=>window.richXss),undefined);
 await shot(page,'1440-wish-rich.png');

 await page.setViewportSize({width:375,height:812});
 await page.locator('#fbTabSubmit').click();
 await page.locator('#wishForm .rte-surface').waitFor();
 const wishOverflow=await page.locator('#feedbackDialog').evaluate(d=>d.scrollWidth-d.clientWidth);
 assert.ok(wishOverflow<=1,'wish dialog overflow '+wishOverflow);
 await shot(page,'375-wish-toolbar.png');

 const adminRes=await admin.request.post(server.url+'/api/auth/register',{headers,data:{username:'richtext_admin',password:'rich-text-admin-password'}});
 assert.equal(adminRes.status(),201);
 server.env.ADMIN_USER_ID=(await adminRes.json()).user.id;
 server.env.ADMIN_USERNAME='richtext_admin';
 const adminPage=await admin.newPage();
 adminPage.on('pageerror',e=>report.errors.push(e.message));
 await adminPage.goto(server.url+'/admin');
 await adminPage.locator('[data-view=announcements]').click();
 await adminPage.locator('[data-create-announcement]').waitFor();
 await adminPage.locator('[data-create-announcement]').click();
 await adminPage.locator('#announcementTitle100').fill('富文本公告');
 await adminPage.locator('#announcementBody100').waitFor();
 assert.equal(await adminPage.locator('#announcementEditor100 .rte-toolbar').count(),1);
 await adminPage.locator('#announcementBody100').fill('公告正文支持排版');
 await adminPage.locator('#announcementBody100').evaluate(el=>{
  const range=document.createRange();
  range.selectNodeContents(el);
  const sel=window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
 });
 await adminPage.locator('#announcementEditor100 [data-rte=underline]').click();
 await adminPage.locator('#announcementEditor100 [data-preview-announcement]').click();
 const preview=adminPage.locator('#socialPostPreview282');
 await preview.waitFor();
 assert.match(await preview.locator('.social-text100').innerHTML(),/<u>/);
 await shot(adminPage,'1440-announcement-preview.png');
 await preview.getByRole('button',{name:'继续编辑'}).click();
 await adminPage.locator('#announcementEditor100 button[type=submit]').click();
 await adminPage.locator('#announcementEditor100').waitFor({state:'hidden'});
 await shot(adminPage,'1440-admin-announcement-editor.png');
 if(await adminPage.locator('#navChallengesBtn').count()){
  await adminPage.locator('#navChallengesBtn').click();
  if(await adminPage.locator('#chAdminCreateBtn').count()){
   await adminPage.locator('#chAdminCreateBtn').click();
   await adminPage.locator('#challengeEditorDialog[open]').waitFor();
   await adminPage.locator('#chDescInput').waitFor();
   assert.equal(await adminPage.locator('#challengeEditorDialog .rte-toolbar').count(),1);
   await adminPage.locator('#chDescInput').fill('课题说明支持加粗与换行\n第二行');
   await shot(adminPage,'1440-admin-challenge-editor.png');
   await adminPage.locator('#challengeEditorDialog [data-ch-close]').first().click();
  }
 }

 await page.setViewportSize({width:1440,height:900});
 if(await page.locator('#feedbackDialog[open]').count())await page.locator('#feedbackDialog .dialoghead button').click();
 await page.locator('#notificationBell100').click();
 await page.locator('[data-inbox-tab=announcements]').click();
 await page.locator('[data-notice-open]').first().click();
 const detail=page.locator('#socialDetailDialog100');
 await detail.waitFor();
 assert.match(await detail.locator('.social-text100').innerHTML(),/<u>/);
 await shot(page,'1440-announcement-detail.png');

 await page.evaluate(()=>{
  localStorage.setItem('chuni-art-theme','paradiselost');
  if(typeof applyVisualTheme==='function')applyVisualTheme();
 });
 await page.setViewportSize({width:320,height:568});
 await detail.locator('.dialoghead button').click();
 if(await page.locator('#notificationsDialog100[open]').count())await page.locator('#notificationsDialog100 .dialoghead button').click();
 await page.locator('#siteFeedbackBtn').click();
 await page.locator('#fbTabSubmit').click();
 const darkOverflow=await page.locator('#feedbackDialog').evaluate(d=>d.scrollWidth-d.clientWidth);
 assert.ok(darkOverflow<=1,'dark wish overflow '+darkOverflow);
 await shot(page,'320-wish-dark.png');

 const xssPost=await context.request.post(server.url+'/api/feedback',{headers,data:{content:'<img src=x onerror="window.richXss=1"><script>window.richXss=1</script>',is_public:true,is_anonymous:true}});
 assert.equal(xssPost.status(),200);
 const stored=(await xssPost.json());
 const view=await context.request.get(server.url+'/api/feedbacks/'+stored.id);
 const body=await view.json();
 assert.match(body.feedback.content,/<script>|<img /);
 await page.locator('#fbTabBoard').click();
 await page.locator('[data-wish-id="'+stored.id+'"]').waitFor();
 assert.equal(await page.evaluate(()=>window.richXss),undefined);
 assert.match(await page.locator('[data-wish-id="'+stored.id+'"] .social-text100').innerText(),/<script>|<img /);

 const legacy=await server.DB.prepare('INSERT INTO feedbacks(user_id,username,content,is_public,is_anonymous,created_at) VALUES(?,?,?,?,?,?) RETURNING id').bind((await user.json()).user.id,'richtext_user','历史纯文本\n第二行 **不是粗体**',1,0,new Date().toISOString()).first();
 await page.reload();
 await page.waitForFunction(()=>!!siteUser&&!queryBusy);
 await page.locator('#siteFeedbackBtn').click();
 const legacyItem=page.locator('[data-wish-id="'+legacy.id+'"]');
 await legacyItem.waitFor();
 assert.equal(await legacyItem.locator('.social-text100').innerText(),'历史纯文本\n第二行 **不是粗体**');

 assert.deepEqual(report.errors,[]);
 report.status='PASS';
 console.log('PASS rich-text-browser: wish/announcement toolbar, XSS-safe render, legacy plain text, mobile overflow');
}catch(e){
 report.status='FAIL';
 report.error=e.stack;
 throw e;
}finally{
 await browser.close();
 await server.close();
}
