import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const out='.work/validation/v102',report={fixtureOnly:true,layouts:[],exports:[],errors:[]};
await fs.mkdir(out,{recursive:true});
let page;
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true,acceptDownloads:true});
 page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog);
 await page.evaluate(()=>document.fonts.ready);
 for(const theme of ['xvx','mate']){
  await page.evaluate(t=>{localStorage.setItem('chuni-art-theme',t);applyVisualTheme();},theme);
  for(const width of [320,360,390,430,768,1440]){
   await page.setViewportSize({width,height:900});
   for(const view of ['records','op']){
    await page.locator('[data-tab='+view+']').click();
    if(view==='records')await page.locator('[data-record-view=all]').click();
    else await page.selectOption('#categoryBy','level');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const layout=await page.evaluate(()=>{
     const button=document.getElementById('mobileFilterBtn'),mobile=innerWidth<=760;
     const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
     const overlap=(a,b)=>a.x<b.right-.5&&a.right>b.x+.5&&a.y<b.bottom-.5&&a.bottom>b.y+.5;
     const br=rect(button),overview=rect(['achievementConsole','opSummaryRow'].map(id=>document.getElementById(id)).find(e=>e&&e.getClientRects().length)||document.getElementById('achievementConsole'));
     const heads=[...document.querySelectorAll('.has-level-export102')].map(e=>{
      const children=[...e.children].map(rect);return{level:e.querySelector('[data-export-level102]').dataset.exportLevel102,overlap:children.some((a,i)=>children.slice(i+1).some(b=>overlap(a,b))),outside:children.some(b=>b.x<rect(e).x-.5||b.right>rect(e).right+.5)};
     });
     const score=document.getElementById('exportLevelSheet99');
     return{mobile,view:tab,overflow:document.documentElement.scrollWidth-innerWidth,count:document.querySelectorAll('#mobileFilterBtn').length,position:getComputedStyle(button).position,visible:!!button.getClientRects().length,toolbar:button.parentElement.className,filterBeforeOverview:br.bottom<=overview.y,overlapsScore:score&&mobile&&overlap(br,rect(score)),heads};
    });
    assert.equal(layout.overflow,0,JSON.stringify({theme,width,...layout}));assert.equal(layout.count,1);
    if(width<=760){assert.ok(layout.visible);assert.equal(layout.position,'static');assert.ok(layout.filterBeforeOverview,JSON.stringify(layout));assert.ok(!layout.overlapsScore);assert.match(layout.toolbar,/op-top-controls108/);}
    for(const h of layout.heads){assert.ok(!h.overlap,JSON.stringify({width,h}));assert.ok(!h.outside,JSON.stringify({width,h}));}
    if(view==='op')assert.ok(layout.heads.length>0);
    report.layouts.push({theme,width,...layout});
    if(theme==='xvx'&&width===390){
     if(view==='records'){await page.locator('#recordsTools').scrollIntoViewIfNeeded();await page.screenshot({path:out+'/390-records-toolbar.png'});}
     else{await page.locator('.composite-folder').first().screenshot({path:out+'/390-level-card.png'});}
    }
   }
  }
 }
 await page.setViewportSize({width:390,height:900});
 await page.evaluate(()=>{localStorage.setItem('chuni-art-theme','xvx');applyVisualTheme();});
 await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=all]').click();
 assert.equal(await page.locator('#exportLevelSheet99').innerText(),'导出定数表');
 await page.locator('#mobileFilterBtn').click();await page.waitForFunction(()=>document.body.classList.contains('filter-open'));
 await page.evaluate(()=>document.querySelectorAll('#filterPanel details').forEach(e=>e.open=true));
 await page.locator('[data-group=level][value="13+"]').check();
 await page.locator('#closeFilters').click();
 assert.equal(await page.locator('#mobileFilterBtn').getAttribute('aria-expanded'),'false');
 assert.ok(await page.locator('#mobileFilterBtn').evaluate(e=>document.activeElement===e));
 assert.ok((await page.locator('#filterCount').innerText()).length>0);
 await page.locator('#mobileFilterBtn').click();await page.keyboard.press('Escape');
 assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('filter-open')),false);
 await page.evaluate(()=>{reset(false);render();});
 await page.locator('[data-tab=op]').click();await page.selectOption('#categoryBy','level');
 const pageOne=await page.locator('[data-export-level102]').evaluateAll(es=>es.map(e=>e.dataset.exportLevel102));
 await page.locator('#groupNext').click();
 const pageTwo=await page.locator('[data-export-level102]').evaluateAll(es=>es.map(e=>e.dataset.exportLevel102));
 assert.ok(pageTwo.length>0&&!pageOne.includes(pageTwo[0]));
 await page.locator('#categorySortDirection').click();
 assert.ok(await page.locator('[data-export-level102]').count());
 await page.selectOption('#categoryBy','diff');assert.equal(await page.locator('[data-export-level102]').count(),0);
 await page.selectOption('#categoryBy','level');
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 await page.evaluate(()=>{categorySortDirection='desc';groupPage=1;renderGroups();
  const previous=shareExportModel;shareExportModel=function(){const m=previous.apply(this,arguments);if(m.kind==='level')window.lastExport102={level:m.level,count:m.selectedCount,grades:[...new Set(m.groups.flatMap(g=>g.rows.map(r=>String(r.level))))],groups:m.groups.map(g=>g.label)};return m;};
 });
 for(const level of ['15+','13+']){
  if(level==='13+')await page.evaluate(()=>{reset(false);document.querySelectorAll('[data-group=diff]').forEach(e=>e.checked=e.value==='3');document.querySelectorAll('[data-group=level]').forEach(e=>e.checked=e.value==='13+');document.getElementById('minScore').value='1009000';render();});
  await page.locator('[data-export-level102="'+level+'"]').click();
  await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:30000});
  assert.equal(await page.locator('#shareExportLevel').inputValue(),level);assert.ok(await page.locator('#shareExportLevel').isDisabled());
  assert.equal(await page.locator('#shareExportDialog h2').innerText(),'LV '+level+' 定数表');
  const data=await page.evaluate(level=>({...lastExport102,expected:new Set(analysisRows().filter(r=>r.level===level&&r.level_index<5).map(chartKey)).size,filtered:filteredProgressCharts().length,image:!!document.querySelector('#shareExportPreview img')?.naturalWidth}),level);
  assert.deepEqual(data.grades,[level]);assert.equal(data.count,data.expected);assert.ok(data.image);if(level==='13+')assert.ok(data.count>data.filtered);
  report.exports.push(data);
  if(level==='13+'){
   const waiting=page.waitForEvent('download');await page.locator('#shareExportDownload').click();const download=await waiting;assert.match(download.suggestedFilename(),/LEVEL_13\+_/);await download.saveAs(out+'/level13plus-demo.png');
   await page.screenshot({path:out+'/390-fixed-13plus.png'});
  }
  await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 }
 // A previous mixed B50 selection must not make the generic level dialog fail.
 await page.evaluate(()=>{reset(false);rankingMode='mixed50';render();});
 await page.locator('[data-tab=profile]').click();await page.locator('#openToolboxBtn').click();
 await page.selectOption('#toolboxDialog [data-slot-index="0"]','scores');
 assert.equal(await page.locator('#homeQuickBar [data-home-tool="scores"]').innerText(),'导出定数表');
 await page.locator('#toolboxDialog [data-toolbox-id="scores"]').click();
 await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:30000});
 assert.equal(await page.locator('#shareExportDialog h2').innerText(),'导出定数表');assert.equal(await page.locator('#shareExportLevel').isDisabled(),false);
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 // v264 dialog stack: closing the export returns to the toolbox, which keeps its state; close it as well.
 await page.locator('#toolboxDialog[open]').waitFor();await page.locator('#toolboxDialog .dialoghead button').click();
 await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=all]').click();
 await page.locator('#mobileFilterBtn').scrollIntoViewIfNeeded();const before=await page.locator('#mobileFilterBtn').boundingBox();
 await page.evaluate(()=>scrollBy(0,600));const after=await page.locator('#mobileFilterBtn').boundingBox();assert.ok(after.y<before.y-300,'filter must scroll with the toolbar');
 // A visit starts with no filter and the player's own OP, whatever was chosen before.
 const chosen=()=>page.evaluate(()=>({filters:filterState(),op:opAggregation})),fresh={filters:{diff:[],level:[],version:[],genre:[],status:'all'},op:'player'};
 await page.evaluate(()=>{opAggregation='total';document.querySelector('[name="opAggregation"][value="total"]').checked=true;document.querySelector('[data-group="diff"][value="3"]').checked=true;});
 assert.notDeepEqual(await chosen(),fresh);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&current&&!queryBusy&&queryCatalog);
 assert.deepEqual(await chosen(),fresh);
 assert.deepEqual(report.errors,[]);report.status='PASS';report.drawerKeyboardAndFocus=true;report.toolPinAndGenericLevel=true;report.mixedB50LevelExport=true;
 await context.close();
}catch(error){report.status='FAIL';report.error=error.stack;if(page)await page.screenshot({path:out+'/failure.png'}).catch(()=>{});throw error;}
finally{await fs.writeFile(out+'/interface-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();}
console.log('PASS interface102: six widths/two themes, nonoverlapping toolbars and level headers, filter focus, per-level complete PNG, grade isolation, pagination/sort and toolbox shortcuts.');
