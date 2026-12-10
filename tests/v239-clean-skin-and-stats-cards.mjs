import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='.work/validation/v239';
const shotDir='C:/Users/Cheems/AppData/Local/Temp/opencode/v239-shots';
await mkdir(out,{recursive:true});
await mkdir(shotDir,{recursive:true});

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={toolboxSwitch:{},cleanSkin:{},statsCards:{},pageErrors:[]};

// Mock local community data so we can assert identical 3x3 structure in both local & external views
const mockLocalCommunity={
 version:24000,
 sampleCount:662,
 minimum:3,
 updatedAt:Date.now(),
 columns:['id','difficulty','played','score_total','low','high','best_count','max_score','sssp','sss','ssp','ss','sp','s','fc_only','aj_only','ajc'],
 charts:[
  [2086,3,639,639*1005541,979122,1009948,437,0,73,220,168,112,54,12,81,18,0],
  [749,3,610,610*1007200,985000,1010000,280,14,190,180,120,70,25,11,140,86,14]
 ]
};

async function measureToolboxSwitch(page,label){
 const btn=page.locator('#homeToolboxBtn, #toolboxBtn, button:has-text("工具箱")').first();
 await btn.click();
 await page.locator('#toolboxDialog .toolbox-exp-row174').waitFor({state:'visible',timeout:10000});
 const m=await page.evaluate(()=>{
  const row=document.querySelector('#toolboxDialog .toolbox-exp-row174');
  const copy=row?.querySelector('.toolbox-exp-copy174');
  const sw=row?.querySelector('.clean-switch-control174');
  const slider=row?.querySelector('.clean-switch-slider174');
  const rr=row.getBoundingClientRect(),cr=copy.getBoundingClientRect(),sr=sw.getBoundingClientRect(),slr=slider.getBoundingClientRect();
  return {
   rowW:Math.round(rr.width),
   rowH:Math.round(rr.height),
   copyRight:Math.round(cr.right),
   swLeft:Math.round(sr.left),
   swRight:Math.round(sr.right),
   rowRight:Math.round(rr.right),
   sliderW:Math.round(slr.width),
   sliderH:Math.round(slr.height),
   sameRow:sr.left>=cr.right-2&&Math.abs((sr.top+sr.bottom)/2-(cr.top+cr.bottom)/2)<28,
   overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
  };
 });
 assert.equal(m.sameRow,true,`${label}: switch must sit to the right of copy on same row, got ${JSON.stringify(m)}`);
 assert.ok(m.sliderW>=40&&m.sliderH>=20,`${label}: styled toggle slider must render (${m.sliderW}x${m.sliderH})`);
 assert.ok(m.swRight<=m.rowRight+1,`${label}: switch must stay inside row`);
 assert.equal(m.overflowX,0,`${label}: zero horizontal overflow`);
 await page.evaluate(()=>document.getElementById('toolboxDialog')?.close());
 return m;
}

try{
 // 1. Desktop 1440px checks
 const dCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const dPage=await dCtx.newPage();
 dPage.on('pageerror',e=>report.pageErrors.push('desktop:'+String(e?.message||e)));
 await dPage.route('**/api/community?*',async route=>{
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mockLocalCommunity)});
 });
 await dPage.goto(server.url,{waitUntil:'domcontentloaded'});
 await dPage.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy,{timeout:30000});

 report.toolboxSwitch.desktop=await measureToolboxSwitch(dPage,'desktop-classic');
 // Screenshot toolbox switch in classic desktop
 await dPage.locator('#homeToolboxBtn, #toolboxBtn, button:has-text("工具箱")').first().click();
 await dPage.locator('#toolboxDialog .toolbox-exp-row174').waitFor({state:'visible'});
 await dPage.locator('#toolboxDialog .toolbox-exp-row174').screenshot({path:shotDir+'/switch-desktop.png'});
 await dPage.evaluate(()=>document.getElementById('toolboxDialog')?.close());

 // Switch to Clean Skin (Light & Dark) on desktop
 await dPage.evaluate(()=>window.DeepChuniCleanUI174.setStyle('clean'));
 await dPage.evaluate(()=>window.DeepChuniCleanUI174.setScheme('light'));
 await dPage.waitForTimeout(450);
 report.cleanSkin.desktopLight=await dPage.evaluate(()=>{
  const tab=document.querySelector('nav.tabs .tab.active');
  const wh=document.querySelector('.workspace-heading');
  const tcs=tab?getComputedStyle(tab):null,whcs=wh?getComputedStyle(wh):null;
  return {
   bg:getComputedStyle(document.body).backgroundColor,
   tabBorderBottom:tcs?.borderBottomColor,
   whBg:whcs?.backgroundColor,
   whHeight:wh?Math.round(wh.getBoundingClientRect().height):0,
   overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
  };
 });
 assert.equal(report.cleanSkin.desktopLight.overflowX,0,'Desktop clean light zero overflow');
 await dPage.screenshot({path:shotDir+'/clean-desktop-light.png'});

 await dPage.evaluate(()=>window.DeepChuniCleanUI174.setScheme('dark'));
 await dPage.waitForTimeout(300);
 report.cleanSkin.desktopDark=await dPage.evaluate(()=>({
  bg:getComputedStyle(document.body).backgroundColor,
  overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
 }));
 assert.equal(report.cleanSkin.desktopDark.overflowX,0,'Desktop clean dark zero overflow');
 await dPage.screenshot({path:shotDir+'/clean-desktop-dark.png'});

 // Desktop Community Stats table columns check (External must have AJ & FC cols!)
 await dPage.locator('[data-tab="community"]').click();
 await dPage.locator('#externalTableWrap table tbody tr').first().waitFor({state:'visible',timeout:15000});
 report.statsCards.desktopExternalHeaders=await dPage.evaluate(()=>[...document.querySelectorAll('#externalTableWrap thead th')].map(th=>th.textContent.trim().replace(/\s+/g,' ')));
 assert.ok(report.statsCards.desktopExternalHeaders.some(t=>t.includes('AJ以上')),'Desktop external table must show AJ column');
 assert.ok(report.statsCards.desktopExternalHeaders.some(t=>t.includes('FC以上')),'Desktop external table must show FC column');
 await dCtx.close();

 // 2. Mobile 390px checks (Classic switch + Unified Stats Cards + Clean Skin Light/Dark)
 const mCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const mPage=await mCtx.newPage();
 mPage.on('pageerror',e=>report.pageErrors.push('mobile:'+String(e?.message||e)));
 await mPage.route('**/api/community?*',async route=>{
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mockLocalCommunity)});
 });
 await mPage.goto(server.url,{waitUntil:'domcontentloaded'});
 await mPage.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy,{timeout:30000});

 report.toolboxSwitch.mobile=await measureToolboxSwitch(mPage,'mobile-classic-390');
 await mPage.locator('#homeToolboxBtn, #toolboxBtn, button:has-text("工具箱")').first().click();
 await mPage.locator('#toolboxDialog .toolbox-exp-row174').waitFor({state:'visible'});
 await mPage.locator('#toolboxDialog .toolbox-exp-row174').screenshot({path:shotDir+'/switch-mobile-390.png'});
 await mPage.evaluate(()=>document.getElementById('toolboxDialog')?.close());

 // Check Community Stats Cards on 390px:
 await mPage.locator('[data-tab="community"]').click();
 await mPage.locator('#externalTableWrap table tbody tr').first().waitFor({state:'visible',timeout:15000});

 async function inspectFirstCard(containerSel,label){
  const data=await mPage.evaluate(sel=>{
   const tr=document.querySelector(sel+' tbody tr');
   if(!tr)return null;
   const grid=tr.querySelector('.sample-rank-grid');
   const items=[...grid.querySelectorAll('.sample-rank-item')].map(el=>{
    const r=el.getBoundingClientRect();
    return {
     grade:el.dataset.grade||'',
     label:el.querySelector('span')?.textContent.trim()||'',
     val:el.querySelector('b')?.textContent.trim()||'',
     w:Math.round(r.width),
     h:Math.round(r.height),
     top:Math.round(r.top),
     visible:getComputedStyle(el).display!=='none'&&r.width>0
    };
   });
   const uniqueRows=[...new Set(items.filter(x=>x.visible).map(x=>Math.round(x.top/8)))];
   const hasRanksBar=Boolean(tr.querySelector('.sample-ranks')&&tr.querySelector('.sample-ranks').getBoundingClientRect().height>=2);
   const kpis=[...tr.querySelectorAll('.sample-value .community-cell-label')].map(el=>el.textContent.trim());
   return {
    gridMode:grid.dataset.gridMode||'',
    visibleCount:items.filter(x=>x.visible).length,
    rowCount:uniqueRows.length,
    grades:items.filter(x=>x.visible).map(x=>x.grade),
    ajItem:items.find(x=>x.grade==='aj')||null,
    fcItem:items.find(x=>x.grade==='fc')||null,
    hasSp:items.some(x=>x.grade==='sp'&&x.visible),
    hasRanksBar,
    kpis,
    overflowX:Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth))
   };
  },containerSel);
  assert.ok(data,`${label}: card must render`);
  assert.equal(data.rowCount,3,`${label}: must be 3-row layout, got ${JSON.stringify(data)}`);
  assert.ok(data.ajItem?.visible&&data.ajItem.val!=='—',`${label}: AJ must be visible with data`);
  assert.ok(data.fcItem?.visible&&data.fcItem.val!=='—',`${label}: FC must be visible with data`);
  assert.equal(data.hasRanksBar,true,`${label}: bottom colored distribution bar must render`);
  assert.equal(data.overflowX,0,`${label}: zero horizontal overflow`);
  return data;
 }

 // 2a. External: Merged (no S+, 8 cells in 3 symmetric rows: 3+3+2 full-width!)
 report.statsCards.externalMerged=await inspectFirstCard('#externalTableWrap','external-merged');
 assert.equal(report.statsCards.externalMerged.hasSp,false,'Merged must NOT show S+');
 assert.equal(report.statsCards.externalMerged.visibleCount,8,'Merged must have 8 cells');
 assert.ok(report.statsCards.externalMerged.ajItem.w>140,'Merged row 3 AJ cell must span half width symmetrically');
 await mPage.locator('#externalTableWrap tbody tr').first().screenshot({path:shotDir+'/card-ext-merged-390.png'});

 // 2b. External: ChuniSupport (HAS S+, 9 cells in 3x3!)
 await mPage.selectOption('#externalSource108','support');
 await mPage.waitForTimeout(450);
 report.statsCards.externalSupport=await inspectFirstCard('#externalTableWrap','external-support');
 assert.equal(report.statsCards.externalSupport.hasSp,true,'ChuniSupport MUST show S+');
 assert.equal(report.statsCards.externalSupport.visibleCount,9,'ChuniSupport must have 9 cells (3x3)');
 await mPage.locator('#externalTableWrap tbody tr').first().screenshot({path:shotDir+'/card-ext-support-390.png'});

 // 2c. External: chunirec (no S+, 8 cells in 3 symmetric rows)
 await mPage.selectOption('#externalSource108','rec');
 await mPage.waitForTimeout(450);
 report.statsCards.externalRec=await inspectFirstCard('#externalTableWrap','external-rec');
 assert.equal(report.statsCards.externalRec.hasSp,false,'chunirec must NOT show S+');
 assert.equal(report.statsCards.externalRec.visibleCount,8,'chunirec must have 8 cells');

 // 2d. In-Site Local Stats (9 cells in 3x3, identical styling!)
 await mPage.locator('[data-community-mode="local"]').click();
 await mPage.locator('#communityResult tbody tr').first().waitFor({state:'visible',timeout:10000});
 report.statsCards.local=await inspectFirstCard('#communityResult','local-stats');
 assert.equal(report.statsCards.local.hasSp,true,'Local stats must show S+');
 assert.equal(report.statsCards.local.visibleCount,9,'Local stats must have 9 cells (3x3)');
 await mPage.locator('#communityResult tbody tr').first().screenshot({path:shotDir+'/card-local-390.png'});

 // 2e. Clean Skin Mobile Light & Dark Screenshots
 await mPage.locator('[data-tab="profile"]').click();
 await mPage.evaluate(()=>window.DeepChuniCleanUI174.setStyle('clean'));
 await mPage.evaluate(()=>window.DeepChuniCleanUI174.setScheme('light'));
 await mPage.waitForTimeout(400);
 report.cleanSkin.mobileLightOverflow=await mPage.evaluate(()=>Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth)));
 assert.equal(report.cleanSkin.mobileLightOverflow,0,'Mobile clean light zero overflow');
 await mPage.screenshot({path:shotDir+'/clean-mobile-light-390.png'});

 await mPage.evaluate(()=>window.DeepChuniCleanUI174.setScheme('dark'));
 await mPage.waitForTimeout(300);
 report.cleanSkin.mobileDarkOverflow=await mPage.evaluate(()=>Math.max(0,Math.round(document.documentElement.scrollWidth-window.innerWidth)));
 assert.equal(report.cleanSkin.mobileDarkOverflow,0,'Mobile clean dark zero overflow');
 await mPage.screenshot({path:shotDir+'/clean-mobile-dark-390.png'});

 await mCtx.close();

 assert.deepEqual(report.pageErrors,[],'Zero uncaught page errors');
 await writeFile(out+'/test-report.json',JSON.stringify(report,null,2));
 console.log('PASS v239-clean-skin-and-stats-cards:',JSON.stringify({
  switchDesktop:report.toolboxSwitch.desktop.sameRow,
  switchMobile:report.toolboxSwitch.mobile.sameRow,
  localCells:report.statsCards.local.visibleCount,
  supportCells:report.statsCards.externalSupport.visibleCount,
  mergedCells:report.statsCards.externalMerged.visibleCount,
  recCells:report.statsCards.externalRec.visibleCount,
  cleanOverflows:[report.cleanSkin.desktopLight.overflowX,report.cleanSkin.desktopDark.overflowX,report.cleanSkin.mobileLightOverflow,report.cleanSkin.mobileDarkOverflow]
 }));
}finally{
 await browser.close();
 await server.close();
}
