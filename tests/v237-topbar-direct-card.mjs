import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='.work/validation/v237';
await mkdir(out,{recursive:true});

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={topbar:{},directSync:{},maker:{},pageErrors:[]};

try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();
 page.on('pageerror',e=>report.pageErrors.push(String(e?.message||e)));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog,{timeout:30000});

 // 1. Register user + simulate active Direct source so both top buttons (#quickBindTopBtn226 & #globalSync) show on mobile!
 await page.evaluate(async()=>{
  const reg=await fetch('/api/auth/register',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({username:'u237_'+Date.now().toString(36),password:'Pass237!Test',displayName:'AOI☆R7KU'})
  }).then(r=>r.json());
  if(!reg?.user?.id)throw Error('register failed');
  await refreshSession();
  // Simulate bound direct source as current active source
  const fakeDirect={
   key:'cloud-direct-237',sourceId:'direct-237',provider:'direct',
   player:{name:'AOI☆R7KU',rating:17.13,friend_code:'1234567890123',level:62,reborn_count:6,rating_possession:'gold'},
   scores:current.scores||[],recents:[],time:Date.now(),
   meta:{provider:'DeepChuni 直连',version:24527,readAt:new Date().toISOString(),warnings:[]}
  };
  cloudSources=[{id:'direct-237',provider:'direct',friend_code:'1234567890123',player:fakeDirect.player}];
  accounts=[fakeDirect];
  activate(fakeDirect);
  render();
 });
 await page.waitForTimeout(200);

 // Measure top workspace-heading alignment on 390px mobile
 const topbarBox=await page.evaluate(()=>{
  const head=document.querySelector('.workspace-heading');
  const h1=head.querySelector('h1');
  const bindBtn=document.querySelector('#quickBindTopBtn226');
  const syncBtn=document.querySelector('#globalSync');
  const hr=head.getBoundingClientRect(),h1r=h1.getBoundingClientRect(),br=bindBtn.getBoundingClientRect(),sr=syncBtn.getBoundingClientRect();
  return {
   bindHidden:bindBtn.hidden,
   syncText:syncBtn.textContent.trim(),
   headRight:Math.round(hr.right),
   h1Right:Math.round(h1r.right),
   bindLeft:Math.round(br.left),
   bindRight:Math.round(br.right),
   bindHeight:Math.round(br.height),
   syncLeft:Math.round(sr.left),
   syncRight:Math.round(sr.right),
   syncHeight:Math.round(sr.height),
   rightGap:Math.round(hr.right-sr.right),
   leftGap:Math.round(br.left-h1r.right),
   sameRow:Math.abs(br.top-sr.top)<=2&&Math.abs(br.top-h1r.top)<=8
  };
 });
 report.topbar=topbarBox;
 assert.equal(topbarBox.bindHidden,false,'#quickBindTopBtn226 should be visible when logged in with direct source');
 assert.equal(topbarBox.syncText,'同步成绩','#globalSync should say 同步成绩 for direct source');
 assert.equal(topbarBox.sameRow,true,'top heading and buttons must sit on one horizontal row');
 assert.ok(topbarBox.rightGap<=6,`#globalSync must be flush right (rightGap=${topbarBox.rightGap}px)`);
 assert.ok(topbarBox.leftGap>=12,`buttons must sit cleanly separated to the right of DeepChuni badge (leftGap=${topbarBox.leftGap}px)`);
 assert.ok(Math.abs(topbarBox.bindHeight-topbarBox.syncHeight)<=2,'bind and sync buttons must have matching height');
 await page.screenshot({path:out+'/topbar-mobile-390.png',clip:{x:0,y:0,width:390,height:320}});

 // 2. Click #globalSync while on direct source -> must open #bindDialog and focus #directGenCloudBtn226!
 await page.locator('#globalSync').click();
 await page.waitForTimeout(250);
 const directState=await page.evaluate(()=>{
  const dlg=document.querySelector('#bindDialog');
  const box=dlg?.querySelector('.direct-cloud-box226');
  const btn=dlg?.querySelector('#directGenCloudBtn226');
  return {
   open:Boolean(dlg?.open),
   focused:document.activeElement===btn,
   highlighted:Boolean(box?.classList.contains('is-direct-focus237')),
   btnText:btn?.textContent?.trim()||''
  };
 });
 report.directSync=directState;
 assert.equal(directState.open,true,'clicking 同步成绩 on direct source must open bindDialog');
 assert.equal(directState.focused,true,'clicking 同步成绩 on direct source must focus 生成微信链接 button');
 assert.equal(directState.highlighted,true,'direct-cloud-box226 should highlight on open');
 await page.locator('#bindDialog .dialoghead button').click();

 // 3. Open Profile Card Maker on 390px mobile and verify compact single-screen layout & zero overflow
 await page.evaluate(()=>openProfileCardMaker());
 const dialog=page.locator('#profileCardMaker');
 await dialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#profileCardMaker [data-card-save]')?.disabled,{timeout:20000});
 await page.waitForTimeout(150);

 const mobileMetrics=await dialog.evaluate(el=>{
  const tabs=[...el.querySelectorAll('[data-card-tab]')].map(b=>Math.round(b.getBoundingClientRect().top));
  const headLeft=el.querySelector('.cm-stage-left').getBoundingClientRect();
  const headRight=el.querySelector('.cm-stage-right').getBoundingClientRect();
  return {
   scrollHeight:Math.round(el.scrollHeight),
   clientHeight:Math.round(el.clientHeight),
   overflowX:Math.round(el.scrollWidth-el.clientWidth),
   tabsSingleRow:tabs.every(y=>Math.abs(y-tabs[0])<=2),
   headSingleRow:Math.abs(headLeft.top-headRight.top)<=4
  };
 });
 report.maker.mobile390=mobileMetrics;
 assert.ok(mobileMetrics.overflowX<=1,`Mobile 390 maker horizontal overflow: ${mobileMetrics.overflowX}px`);
 assert.equal(mobileMetrics.tabsSingleRow,true,'All 6 maker tabs must sit on ONE single row on 390px mobile');
 assert.equal(mobileMetrics.headSingleRow,true,'Maker preview header bar must sit on ONE single row on 390px mobile');
 assert.ok(mobileMetrics.scrollHeight<=820,`Mobile 390 maker should be ultra-compact (<=820px), got ${mobileMetrics.scrollHeight}px`);
 await page.screenshot({path:out+'/maker-mobile-390.png'});

 // Check 320px ultra-narrow mobile overflow too
 await page.setViewportSize({width:320,height:720});
 await page.waitForTimeout(100);
 const ov320=await dialog.evaluate(el=>Math.round(el.scrollWidth-el.clientWidth));
 report.maker.mobile320Overflow=ov320;
 assert.ok(ov320<=1,`Mobile 320 maker horizontal overflow: ${ov320}px`);

 // Check 1440px desktop screenshot + overflow
 await page.setViewportSize({width:1440,height:900});
 await page.waitForTimeout(120);
 const deskMetrics=await dialog.evaluate(el=>({
  scrollHeight:Math.round(el.scrollHeight),
  overflowX:Math.round(el.scrollWidth-el.clientWidth)
 }));
 report.maker.desktop1440=deskMetrics;
 assert.ok(deskMetrics.overflowX<=1,`Desktop 1440 maker horizontal overflow: ${deskMetrics.overflowX}px`);
 await dialog.screenshot({path:out+'/maker-desktop-1440.png'});

 assert.equal(report.pageErrors.length,0,'Zero page errors: '+report.pageErrors.join('; '));
 await writeFile(out+'/test-report.json',JSON.stringify(report,null,2));
 console.log('PASS v237-topbar-direct-card:',JSON.stringify(report,null,2));
}finally{
 await browser.close();
 await server.close();
}
