import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {previewServer} from './preview-server.mjs';import worker from '../worker/index.js';import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),objects=new Map(),out='.work/validation/'+JSON.parse(await fs.readFile('VERSION.json','utf8')).version;
const bucket={async put(k,v){objects.set(k,new Uint8Array(v));},async get(k){return objects.has(k)?{body:objects.get(k)}:null;},async delete(keys){for(const k of [keys].flat())objects.delete(k);}};
const wrapped={async fetch(request,env,ctx){return new URL(request.url).pathname.startsWith('/admin')||new URL(request.url).pathname.startsWith('/api/admin/')?adminConsole(request,env,ctx):worker.fetch(request,env,ctx);}};
const server=await previewServer({app:wrapped,overrides:{SOCIAL_IMAGES:bucket,ADMIN_TOKEN:'fixture-social100-admin'}});server.env.PUBLIC_ORIGIN=server.url;
await server.DB.prepare('CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,subject TEXT,created_at INTEGER)').run();
const browser=await chromium.launch({channel:'chrome',headless:true}),report={fixtureOnly:true,status:'RUNNING',layouts:[],inboxLayouts:[],errors:[],checks:[]};await fs.mkdir(out,{recursive:true});
async function readImage(locator){
 return locator.first().evaluate(async image=>{
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  return {width:image.naturalWidth,height:image.naturalHeight,digest};
 });
}
async function checkPreviewLayout(page,preview){
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  const layout=await preview.evaluate(dialog=>{
   const rect=dialog.getBoundingClientRect(),button=dialog.querySelector('[data-social-close]');
   return {fits:rect.left>=0&&rect.right<=innerWidth+1&&rect.height<=innerHeight+1,
    noOverflow:dialog.scrollWidth<=dialog.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1,
    closeFits:button.scrollWidth<=button.clientWidth+1};
  });
  assert.deepEqual(layout,{fits:true,noOverflow:true,closeFits:true},width+'×'+height+' '+await preview.locator('h2').textContent());
 }
}
try{
 const owner=await browser.newContext({viewport:{width:390,height:900}}),admin=await browser.newContext(),guest=await browser.newContext({viewport:{width:320,height:800}}),headers={Origin:server.url},password='fixture-social100-browser';
 const userRes=await owner.request.post(server.url+'/api/auth/register',{headers,data:{username:'owner100_browser',password}}),adminRes=await admin.request.post(server.url+'/api/auth/register',{headers,data:{username:'admin100_browser',password}});assert.equal(userRes.status(),201);assert.equal(adminRes.status(),201);server.env.ADMIN_USER_ID=(await adminRes.json()).user.id;server.env.ADMIN_USERNAME='admin100_browser';
 const page=await owner.newPage();page.on('pageerror',e=>report.errors.push(e.message));let commentRequests=0,mineReads=0,summaryReads=0,targetReads=0,wishWrites=0;
 const signal=await owner.request.get(server.url+'/api/announcements/revision');
 assert.equal(signal.status(),200);
 assert.match(signal.headers()['cache-control'],/no-store/);
 page.on('request',r=>{
  const url=new URL(r.url());
  if(r.method()==='POST'&&['/api/feedback','/api/social/images'].includes(url.pathname))wishWrites++;
  if(/\/comments\?/.test(r.url()))commentRequests++;
  if(url.pathname==='/api/notifications')mineReads++;
  if(url.pathname==='/api/announcements'&&url.searchParams.get('format')==='summary')summaryReads++;
  if(/^\/api\/feedbacks\/\d+$/.test(url.pathname)&&url.searchParams.has('target'))targetReads++;
 });await page.goto(server.url);await page.waitForFunction(()=>!!siteUser&&!!current&&!queryBusy);await page.locator('#notificationBell100').waitFor();await page.locator('#siteFeedbackBtn').click();await page.locator('#fbTabSubmit').click();await page.locator('#wishForm .rte-toolbar').waitFor();await page.locator('#fbContent').fill('手机图片测试 <script>window.socialXss100=true</script>');await page.locator('#wishForm input[type=file]').setInputFiles('src/assets/avatar-blue-whale-reference.webp');await page.locator('.social-upload-previews100 img').waitFor();
 const wishEditor=page.locator('#feedbackDialog'),wishPreview=page.locator('#socialPostPreview282');
 await page.locator('#fbPreviewBtn282').click();
 await wishPreview.waitFor();
 assert.ok(await wishEditor.evaluate(dialog=>dialog.open));
 const wishText=await page.locator('#fbContent').evaluate(el=>window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(el):el.value),wishImage=await readImage(wishPreview.locator('.social-gallery100 img'));
 assert.equal(await wishPreview.locator('.social-text100').textContent(),wishText);
 assert.match(await wishPreview.innerText(),/仅我和管理员可见/);
 assert.equal(wishWrites,0);
 await checkPreviewLayout(page,wishPreview);
 await page.setViewportSize({width:390,height:900});
 await wishPreview.locator('[data-social-image]').click();
 await wishPreview.locator('.social-zoom100[open] img').evaluate(image=>image.decode());
 await page.keyboard.press('Escape');
 await wishPreview.locator('.social-zoom100').waitFor({state:'hidden'});
 assert.ok(await wishPreview.isVisible());
 await wishPreview.getByRole('button',{name:'继续编辑'}).click();
 assert.equal(await page.locator('#fbContent').evaluate(el=>window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(el):el.value),wishText);
 const postRes=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/feedback'&&r.request().method()==='POST');await page.locator('#fbSubmitBtn').click();const wishId=(await(await postRes).json()).id;assert.ok(wishId);const item=page.locator('[data-wish-id="'+wishId+'"]');await item.waitFor();assert.match(await item.innerText(),/仅我和管理员可见/);assert.equal(commentRequests,0);assert.deepEqual(await readImage(item.locator('.social-gallery100 img')),wishImage);assert.equal(await page.evaluate(()=>window.socialXss100),undefined);report.checks.push('private wish preview matches uploaded pixels, preserves editor and sends no writes; escaped text');
 const im=await item.locator('[data-social-image]').getAttribute('data-social-image');assert.equal((await guest.request.get(server.url+'/api/social/images/'+im)).status(),404);await item.locator('[data-social-image]').click();await page.locator('.social-zoom100 img').waitFor();await page.locator('.social-zoom100 .social-zoom-close100').click();
 const adminPage=await admin.newPage();adminPage.on('pageerror',e=>report.errors.push(e.message));await adminPage.goto(server.url+'/admin');await adminPage.locator('[data-view=feedback]').click();const adminItem=adminPage.locator('[data-wish-id="'+wishId+'"]');await adminItem.waitFor();await adminItem.locator('[data-wish-comments]').click();await adminItem.locator('.rte-surface').waitFor();await adminItem.locator('.rte-surface, textarea').first().fill('已收到，管理员匿名回复');await adminItem.locator('button[type=submit]').click();await adminItem.locator('.social-comment100 .social-admin100').waitFor();assert.doesNotMatch(await adminItem.locator('.social-comment100').innerText(),/admin100_browser/);report.checks.push('private admin anonymous reply with server role badge');
 await page.locator('#feedbackDialog .dialoghead button').click();
 await page.evaluate(()=>refreshSocialNotifications100());
 await page.waitForFunction(()=>!document.querySelector('.social-bell-dot100').hidden);
 await page.locator('#notificationBell100').click();
 await page.locator('[data-inbox-tab=mine]').click();
 const inbox=page.locator('#notificationsDialog100'),notice=inbox.locator('[data-notice-open]').first();
 await notice.locator('.social-unread-label100').waitFor();
 let releaseRead;
 const gate=new Promise(resolve=>{releaseRead=resolve;});
 const holdRead=async route=>{await gate;await route.continue();};
 await page.route('**/api/notifications/read',holdRead);
 const beforeDetail=commentRequests,beforeMine=mineReads;
 try{
  await notice.click();
  const discussion=page.locator('#socialDetailDialog100 .social-target100');
  await discussion.waitFor({timeout:8000});
  assert.match(await discussion.innerText(),/已收到，管理员匿名回复/);
  assert.equal(targetReads,1);
  assert.equal(commentRequests,beforeDetail);
  const ack=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/notifications/read'&&r.ok());
  releaseRead();
  await ack;
  await notice.locator('.social-unread-label100').waitFor({state:'hidden'});
 }finally{
  releaseRead();
  await page.unroute('**/api/notifications/read',holdRead);
 }
 await page.locator('#socialDetailDialog100 .dialoghead button').click();
 await inbox.locator('.dialoghead button').click();
 await page.locator('#notificationBell100').click();
 await notice.waitFor();
 assert.equal(mineReads,beforeMine,'reopening a warm inbox sends no duplicate list request');
 await inbox.locator('.dialoghead button').click();
 report.checks.push('detail renders while read write is held, one bundled target GET, warm interaction list reused');
 await adminPage.locator('[data-view=announcements]').click();await adminPage.locator('[data-create-announcement]').click();await adminPage.locator('#announcementTitle100').fill('本地公告测试');await adminPage.locator('#announcementBody100').fill('公告图片与评论\n第二行公告正文');
 const announcedImage=await adminPage.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=960;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#eef4ff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#132e43';ctx.font='28px monospace';
  for(let row=0;row<18;row++)ctx.fillText('DeepChuni / Preview 123456789 '+row,35,50+row*48);
  return canvas.toDataURL('image/png').split(',')[1];
 });
 let announcementWrites=0;
 adminPage.on('request',r=>{if(r.method()==='POST'&&['/api/social/images','/api/admin/console/social/announcements'].includes(new URL(r.url()).pathname))announcementWrites++;});
 const announcementEditor=adminPage.locator('#announcementEditor100'),announcementPreview=adminPage.locator('#socialPostPreview282');
 await announcementEditor.locator('.social-announcement-media100 input[type=file]').setInputFiles({name:'announcement.png',mimeType:'image/png',buffer:Buffer.from(announcedImage,'base64')});
 await announcementEditor.locator('.social-upload-previews100 img').waitFor();
 await announcementEditor.locator('[data-preview-announcement]').click();
 await announcementPreview.waitFor();
 const announcementImage=await readImage(announcementPreview.locator('.social-gallery100 img'));
 assert.ok(announcementImage.width>384);
 assert.match(await announcementPreview.locator('h3').textContent(),/本地公告测试/);
 assert.equal(await announcementPreview.locator('.social-text100').textContent(),'公告图片与评论\n第二行公告正文');
 assert.equal(announcementWrites,0);
 await checkPreviewLayout(adminPage,announcementPreview);
 await announcementPreview.getByRole('button',{name:'继续编辑'}).click();
 assert.ok(await announcementEditor.isVisible());
 assert.equal(await announcementEditor.locator('.social-upload-previews100 img').count(),1);
 assert.match(await announcementEditor.locator('#announcementBody100').evaluate(el=>window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(el):(el.value??el.innerText)),/第二行公告正文/);
 await page.bringToFront();
 await page.waitForFunction(()=>document.visibilityState==='visible'&&document.querySelector('.social-bell-dot100')?.hidden);
 const previousNavigation=await page.evaluate(()=>performance.timeOrigin),publishedAt=Date.now();
 await adminPage.locator('#announcementEditor100 button[type=submit]').evaluate(button=>button.click());
 await adminPage.locator('#announcementEditor100').waitFor({state:'hidden'});await adminPage.locator('.social-admin-posts100 .social-post100').waitFor();assert.equal((await admin.request.get(server.url+'/api/admin/console/social/posts?kind=announcement')).status(),200);report.checks.push('admin announcement image publication');
 await page.waitForFunction(()=>document.visibilityState==='visible'&&!document.querySelector('.social-bell-dot100')?.hidden,null,{timeout:16000});
 assert.equal(await page.evaluate(()=>performance.timeOrigin),previousNavigation);
 report.liveAnnouncementBadgeMs=Date.now()-publishedAt;
 report.checks.push('active page gets the announcement badge without reload or opening notifications');
 await page.locator('#notificationBell100').click();
 await page.locator('[data-inbox-tab=announcements]').click();
 const row=inbox.locator('[data-notice-open]');
 await row.locator('.social-unread-label100').waitFor();
 assert.match(await row.innerText(),/本地公告测试/);
 assert.match(await row.innerText(),/大肥鹅/);
 assert.doesNotMatch(await row.innerText(),/公告图片与评论/);
 assert.equal(await inbox.locator('.social-gallery100').count(),0);
 const inboxThemes=new Set();
 for(const theme of ['xvx','mate']){
  await page.evaluate(theme=>{localStorage.setItem('chuni-art-theme',theme);applyVisualTheme();},theme);
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:900});
   const layout=await inbox.evaluate(el=>{
    const row=el.querySelector('.notice-row111'),image=row.querySelector('img'),copy=row.querySelector('.notice-copy111');
    return {theme:document.body.dataset.artTheme,width:innerWidth,dialogOverflow:el.scrollWidth-el.clientWidth,
     rowOverflow:row.scrollWidth-row.clientWidth,avatarOverlap:image.getBoundingClientRect().right>copy.getBoundingClientRect().left,
     background:getComputedStyle(el).backgroundImage};
   });
   assert.equal(layout.theme,theme);
   assert.ok(layout.dialogOverflow<=1&&layout.rowOverflow<=1&&!layout.avatarOverlap,theme+' '+JSON.stringify(layout));
   inboxThemes.add(layout.background);
   report.inboxLayouts.push({theme,...layout});
   if(width===390)await inbox.screenshot({path:out+'/390-notifications-'+theme+'.png'});
  }
 }
 assert.equal(inboxThemes.size,2);
 await page.evaluate(()=>{localStorage.setItem('chuni-art-theme','xvx');applyVisualTheme();});
 await page.setViewportSize({width:390,height:900});
 const beforeSummary=summaryReads;
 await inbox.locator('.dialoghead button').click();
 await page.locator('#notificationBell100').click();
 await row.waitFor();
 assert.equal(summaryReads,beforeSummary,'warm announcement list sends no duplicate request');
 await row.click();
 const announcement=page.locator('#socialDetailDialog100');
 await announcement.locator('.social-gallery100 img').waitFor();
 assert.match(await announcement.locator('.social-gallery100 img').getAttribute('src'),/\?size=preview$/);
 assert.deepEqual(await readImage(announcement.locator('.social-gallery100 img')),announcementImage);
 assert.match(await announcement.innerText(),/大肥鹅/);
 assert.match(await announcement.innerText(),/公告图片与评论/);
 await row.locator('.social-unread-label100').waitFor({state:'hidden'});
 await announcement.locator('[data-wish-comments]').click();
 await announcement.locator('.rte-surface').waitFor();
 await announcement.locator('.rte-surface, textarea').first().fill('公告评论');
 await announcement.locator('button[type=submit]').click();
 await announcement.locator('.social-comment100').waitFor();
 report.checks.push('title-only alerts, fixed publisher, readable unseen badge, lazy gallery, both notification themes');
 for(const width of [320,360,390,430,768,1440]){await page.setViewportSize({width,height:900});const layout=await announcement.evaluate(d=>{const r=d.getBoundingClientRect();return {width:innerWidth,left:r.left,right:r.right,dialogOverflow:d.scrollWidth-d.clientWidth,pageOverflow:document.documentElement.scrollWidth-innerWidth};});assert.ok(layout.left>=0&&layout.right<=width+1,JSON.stringify(layout));assert.ok(layout.dialogOverflow<=1,JSON.stringify(layout));assert.ok(layout.pageOverflow<=1,JSON.stringify(layout));report.layouts.push(layout);if(width===390)await announcement.screenshot({path:out+'/390-announcement-comments.png'});}
 await announcement.locator('.dialoghead button').click();await page.locator('#notificationsDialog100').screenshot({path:out+'/1440-notifications.png'});await page.locator('#notificationsDialog100 .dialoghead button').click();
 await page.locator('#siteFeedbackBtn').click();await page.locator('#fbTabMine96').click();await page.locator('[data-wish-id="'+wishId+'"] [data-wish-comments]').click();await page.locator('.social-comment100').waitFor();await page.setViewportSize({width:390,height:900});await page.locator('#feedbackDialog').screenshot({path:out+'/390-private-admin-reply.png'});
 const gp=await guest.newPage();gp.on('pageerror',e=>report.errors.push(e.message));
 await gp.goto(server.url);
 await gp.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 await gp.waitForFunction(()=>!document.querySelector('.social-bell-dot100').hidden);
 await gp.locator('#notificationBell100').click();
 const guestRow=gp.locator('#notificationsDialog100 [data-notice-open]');
 await guestRow.locator('.social-unread-label100').waitFor();
 await guestRow.click();
 await gp.locator('#socialDetailDialog100 h3').waitFor();
 await gp.waitForFunction(()=>document.querySelector('.social-bell-dot100').hidden);
 await gp.locator('#socialDetailDialog100 .dialoghead button').click();
 await gp.locator('#notificationsDialog100 .dialoghead button').click();
 await gp.locator('#siteFeedbackBtn').click();
 await gp.locator('#fbTabSubmit').click();
 await gp.locator('[data-social-login]').waitFor();
 assert.equal(await gp.locator('#fbContent').count(),0);
 report.checks.push('guest notices stay unread until viewing, guest publishing guarded');
 await page.evaluate(async()=>{await api('/api/auth/logout',{method:'POST',body:'{}'});handleSignedOut();});
 await page.locator('#notificationBell100').click();
 await inbox.locator('[data-inbox-tab=mine]').click();
 await inbox.locator('[data-social-login]').waitFor();
 assert.equal(await inbox.locator('[data-notice-open]').count(),0);
 report.checks.push('sign-out clears access to cached personal notices');
 assert.deepEqual(report.errors,[]);report.status='PASS';console.log('social100 browser PASS '+report.checks.length+' flows, '+report.layouts.length+' widths');
 await owner.close();await admin.close();await guest.close();
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}finally{await fs.writeFile(out+'/social-browser.json',JSON.stringify(report,null,2));await browser.close();await server.close();}
