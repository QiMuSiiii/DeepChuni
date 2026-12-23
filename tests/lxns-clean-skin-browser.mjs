import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='.work/validation/v241';
const shotDir='.work/test-artifacts/v241-shots';
await mkdir(out,{recursive:true});
await mkdir(shotDir,{recursive:true});

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={desktop:{},mobile390:{},mobile320:{},restoreClassic:{},pageErrors:[]};

try{
 // 1. Desktop 1440x900
 const dCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const dPage=await dCtx.newPage();
 dPage.on('pageerror',e=>report.pageErrors.push('desktop:'+String(e?.message||e)));
 await dPage.goto(server.url,{waitUntil:'domcontentloaded'});
 await dPage.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy,{timeout:30000});

 await dPage.evaluate(()=>{window.DeepChuniCleanUI174.setStyle('clean');window.DeepChuniCleanUI174.setScheme('light');});
 await dPage.waitForFunction(()=>Boolean(document.getElementById('cleanUiCss198')?.sheet),{timeout:10000});
 await dPage.waitForTimeout(350);

 report.desktop.light=await dPage.evaluate(()=>{
  const hdr=document.querySelector('body > header');
  const sb=document.getElementById('sidebar');
  const mascot=sb?.querySelector('.mascot-panel');
  const oldPassport=sb?.querySelector(':scope > .panel');
  const wh=document.querySelector('.workspace-heading');
  const h1=wh?.querySelector('h1');
  const tabs=[...document.querySelectorAll('#sidebar nav.tabs .tab')];
  const toolLinks=[...document.querySelectorAll('#sidebar .lxns-nav-link240')];
  const sbr=sb?.getBoundingClientRect();
  const whr=wh?.getBoundingClientRect();
  const hdrr=hdr?.getBoundingClientRect();
  return {
   headerH:Math.round(hdrr?.height||0),
   sidebarLeft:sbr?Math.round(sbr.left):-1,
   sidebarWidth:sbr?Math.round(sbr.width):0,
   sidebarTop:sbr?Math.round(sbr.top):0,
   mascotHidden:mascot?getComputedStyle(mascot).display==='none':true,
   oldPassportHidden:oldPassport?getComputedStyle(oldPassport).display==='none':true,
   tabCount:tabs.length,
   tabIds:tabs.map(t=>t.dataset.tab),
   tabsInBounds:tabs.every(t=>{const r=t.getBoundingClientRect();return r.left>=sbr.left-1&&r.right<=sbr.right+1;}),
   toolCount:toolLinks.length,
   tabsVertical:tabs.length>=2&&tabs[1].getBoundingClientRect().top>tabs[0].getBoundingClientRect().top+20,
   headingText:h1?.textContent?.trim()||'',
   headingH:Math.round(whr?.height||0),
   themeBtnVisible:Boolean(document.getElementById('lxnsThemeBtn240')&&document.getElementById('lxnsThemeBtn240').getBoundingClientRect().width>=30),
   overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
  };
 });
 assert.equal(report.desktop.light.mascotHidden,true,'Desktop Clean Skin must hide Avatar mascot card');
 assert.equal(report.desktop.light.oldPassportHidden,true,'Desktop Clean Skin must hide old sidebar passport');
 assert.equal(report.desktop.light.sidebarLeft,0,'Desktop left sidebar must sit flush left');
 assert.equal(report.desktop.light.sidebarWidth,256,'Desktop left sidebar width must be 256px');
 assert.equal(report.desktop.light.tabCount,9,'All 9 primary tabs must live in left sidebar');
 assert.deepEqual(report.desktop.light.tabIds,['profile','records','op','versions','community','calculator','leaderboard','games','activity'],'Sidebar must include the Activity & Shop tab');
 assert.equal(report.desktop.light.tabsInBounds,true,'Left sidebar tabs must fit within the sidebar width');
 assert.equal(report.desktop.light.tabsVertical,true,'Left sidebar tabs must stack vertically');
 assert.equal(report.desktop.light.headingText,'个人主页','Heading must reflect active page');
 assert.equal(report.desktop.light.themeBtnVisible,true,'LXNS top-right theme toggle icon must be visible');
 assert.equal(report.desktop.light.overflowX,0,'Desktop Clean Light zero horizontal overflow');
 await dPage.screenshot({path:shotDir+'/desktop-light-home.png'});

 // Click theme toggle icon to switch to dark mode
 await dPage.click('#lxnsThemeBtn240');
 await dPage.waitForTimeout(250);
 report.desktop.darkScheme=await dPage.evaluate(()=>document.documentElement.dataset.cleanScheme);
 assert.equal(report.desktop.darkScheme,'dark','Header theme icon must toggle to dark');
 await dPage.screenshot({path:shotDir+'/desktop-dark-home.png'});

 // Click sidebar nav tab "乐曲成绩" -> verify heading updates & zero overflow
 await dPage.locator('#sidebar nav.tabs [data-tab="records"]').click();
 await dPage.waitForTimeout(350);
 report.desktop.records=await dPage.evaluate(()=>({
  heading:document.querySelector('.workspace-heading h1')?.textContent?.trim(),
  overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
 }));
 assert.equal(report.desktop.records.heading,'乐曲成绩','Heading must update to 乐曲成绩');
 assert.equal(report.desktop.records.overflowX,0,'Desktop records zero overflow');
 await dPage.screenshot({path:shotDir+'/desktop-dark-records.png'});

 // Switch back to Classic skin -> verify full clean restoration
 await dPage.click('#skinExitClean200');
 await dPage.waitForTimeout(300);
 report.restoreClassic=await dPage.evaluate(()=>({
  uiStyle:document.documentElement.dataset.uiStyle||'',
  navInMain:Boolean(document.querySelector('main.wrap .layout > section nav.tabs')),
  leftoverIcons:document.querySelectorAll('nav.tabs .lxns-nav-ico240').length,
  railRemoved:!document.getElementById('lxnsNavRail240'),
  mascotVisible:getComputedStyle(document.querySelector('#sidebar > .mascot-panel')).display!=='none',
  headingRestored:document.querySelector('.workspace-heading h1')?.textContent?.trim(),
  brandRestored:document.querySelector('body > header .brand span')?.textContent?.trim()
 }));
 assert.equal(report.restoreClassic.uiStyle,'','Classic uiStyle cleared');
 assert.equal(report.restoreClassic.navInMain,true,'nav.tabs restored to main section');
 assert.equal(report.restoreClassic.leftoverIcons,0,'No leftover LXNS SVG icons in classic tabs');
 assert.equal(report.restoreClassic.railRemoved,true,'LXNS rail cleanly removed');
 assert.equal(report.restoreClassic.mascotVisible,true,'Classic mascot restored');
 assert.equal(report.restoreClassic.headingRestored,'DeepChuni','Heading restored to DeepChuni');
 await dCtx.close();

 // 2. Mobile 390x844 (Closed Drawer Light/Dark + Open Drawer + Navigate via Drawer)
 const mCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const mPage=await mCtx.newPage();
 mPage.on('pageerror',e=>report.pageErrors.push('mobile390:'+String(e?.message||e)));
 await mPage.goto(server.url+'/?ui=clean',{waitUntil:'domcontentloaded'});
 await mPage.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy&&Boolean(document.getElementById('cleanUiCss198')?.sheet),{timeout:30000});
 await mPage.evaluate(()=>window.DeepChuniCleanUI174.setScheme('dark'));
 await mPage.waitForTimeout(300);

 report.mobile390.closedDark=await mPage.evaluate(()=>{
  const hdr=document.querySelector('body > header');
  const wh=document.querySelector('.workspace-heading');
  const mascot=document.querySelector('#sidebar > .mascot-panel');
  const sb=document.getElementById('sidebar');
  const drawerBtn=document.getElementById('lxnsDrawerBtn240');
  const brand=document.querySelector('body > header .brand > span:not(.lxns-brand-badge240)');
  const card=document.querySelector('.player-home.compact-profile');
  return {
   headerH:Math.round(hdr.getBoundingClientRect().height),
   headingH:Math.round(wh.getBoundingClientRect().height),
   mascotHidden:mascot?getComputedStyle(mascot).display==='none':true,
   drawerBtnVisible:Boolean(drawerBtn&&drawerBtn.getBoundingClientRect().width>=30),
   sidebarOffscreen:sb.getBoundingClientRect().right<=0,
   brandNotTruncated:brand?brand.scrollWidth<=brand.clientWidth+1:false,
   playerCardTop:card?Math.round(card.getBoundingClientRect().top):9999,
   overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
  };
 });
 assert.equal(report.mobile390.closedDark.mascotHidden,true,'Mobile 390 must hide Avatar mascot card');
 assert.ok(report.mobile390.closedDark.headerH<=58,`Mobile header must be single-row slim (got ${report.mobile390.closedDark.headerH}px)`);
 assert.ok(report.mobile390.closedDark.headingH<=50,`Mobile workspace heading must be single-row (got ${report.mobile390.closedDark.headingH}px)`);
 assert.equal(report.mobile390.closedDark.drawerBtnVisible,true,'Mobile hamburger drawer button must be visible');
 assert.equal(report.mobile390.closedDark.sidebarOffscreen,true,'Mobile drawer must start closed offscreen');
 assert.equal(report.mobile390.closedDark.brandNotTruncated,true,'Mobile brand text must not truncate');
 assert.equal(report.mobile390.closedDark.overflowX,0,'Mobile 390 dark zero overflow');
 await mPage.screenshot({path:shotDir+'/mobile-dark-home-390.png'});

 // Open Mobile Drawer
 await mPage.click('#lxnsDrawerBtn240');
 await mPage.waitForTimeout(300);
 report.mobile390.drawerOpen=await mPage.evaluate(()=>{
  const sb=document.getElementById('sidebar');
  const bd=document.getElementById('lxnsBackdrop240');
  return {
   bodyHasOpen:document.body.classList.contains('clean-drawer-open240'),
   sidebarLeft:Math.round(sb.getBoundingClientRect().left),
   sidebarWidth:Math.round(sb.getBoundingClientRect().width),
   backdropVisible:Boolean(bd&&!bd.hidden)
  };
 });
 assert.equal(report.mobile390.drawerOpen.bodyHasOpen,true,'Drawer open class applied');
 assert.equal(report.mobile390.drawerOpen.sidebarLeft,0,'Open mobile drawer flush left');
 assert.equal(report.mobile390.drawerOpen.backdropVisible,true,'Backdrop visible when drawer open');
 await mPage.screenshot({path:shotDir+'/mobile-dark-drawer-390.png'});

 // Tap "统计数据" inside drawer -> navigates & auto-closes drawer
 await mPage.locator('#sidebar nav.tabs [data-tab="community"]').click();
 await mPage.waitForTimeout(350);
 report.mobile390.afterDrawerNav=await mPage.evaluate(()=>({
  drawerClosed:!document.body.classList.contains('clean-drawer-open240'),
  heading:document.querySelector('.workspace-heading h1')?.textContent?.trim(),
  overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
 }));
 assert.equal(report.mobile390.afterDrawerNav.drawerClosed,true,'Drawer auto-closes after nav click');
 assert.equal(report.mobile390.afterDrawerNav.heading,'统计数据','Navigated to 统计数据');
 assert.equal(report.mobile390.afterDrawerNav.overflowX,0,'Mobile community zero overflow');

 // Light mode screenshot on mobile home
 await mPage.click('#lxnsDrawerBtn240');
 await mPage.waitForTimeout(260);
 await mPage.locator('#sidebar nav.tabs [data-tab="profile"]').click();
 await mPage.waitForTimeout(200);
 await mPage.click('#lxnsThemeBtn240');
 await mPage.waitForTimeout(300);
 await mPage.screenshot({path:shotDir+'/mobile-light-home-390.png'});
 await mPage.click('#lxnsDrawerBtn240');
 await mPage.waitForTimeout(260);
 await mPage.screenshot({path:shotDir+'/mobile-light-drawer-390.png'});
 await mCtx.close();

 // 3. Ultra-narrow Mobile 320x680 zero overflow
 const nCtx=await browser.newContext({viewport:{width:320,height:680},isMobile:true,hasTouch:true});
 const nPage=await nCtx.newPage();
 nPage.on('pageerror',e=>report.pageErrors.push('mobile320:'+String(e?.message||e)));
 await nPage.goto(server.url+'/?ui=clean',{waitUntil:'domcontentloaded'});
 await nPage.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy&&Boolean(document.getElementById('cleanUiCss198')?.sheet),{timeout:30000});
 await nPage.waitForTimeout(250);
 report.mobile320.overflowX=await nPage.evaluate(()=>Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth)));
 assert.equal(report.mobile320.overflowX,0,'Mobile 320 clean zero horizontal overflow');
 await nCtx.close();

 assert.deepEqual(report.pageErrors,[],'Zero uncaught page errors');
 await writeFile(out+'/test-report.json',JSON.stringify(report,null,2));
 console.log('PASS lxns-clean-skin-browser:',JSON.stringify({
  desktopSidebarW:report.desktop.light.sidebarWidth,
  desktopMascotHidden:report.desktop.light.mascotHidden,
  mobileHeaderH:report.mobile390.closedDark.headerH,
  mobileHeadingH:report.mobile390.closedDark.headingH,
  mobilePlayerCardTop:report.mobile390.closedDark.playerCardTop,
  restoreClassic:report.restoreClassic.mascotVisible&&report.restoreClassic.navInMain,
  overflows:[report.desktop.light.overflowX,report.mobile390.closedDark.overflowX,report.mobile320.overflowX]
 }));
}finally{
 await browser.close();
 await server.close();
}
