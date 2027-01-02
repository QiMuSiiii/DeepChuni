// Records page chrome (UI Stage 3): one query toolbar that hosts the deleted-songs and score-source
// controls, a one-row OVER POWER summary that expands into the full console (remembered per device),
// a foldable desktop filter panel, and a stable sidebar across tabs.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&queryCatalog);
 const visible=id=>page.evaluate(i=>{const e=document.getElementById(i);return!!e&&e.getClientRects().length>0;},id);
 const top=sel=>page.evaluate(s=>Math.round(document.querySelector(s)?.getBoundingClientRect().top??-1),sel);

 // Sidebar keeps the same skeleton on every tab.
 const sidebarTops={};
 for(const view of ['profile','records','op','versions']){
  await page.locator(`.tabs [data-tab="${view}"]`).click();
  await page.waitForTimeout(150);
  sidebarTops[view]=await top('.sidebar .mascot-panel');
 }
 const tops=Object.values(sidebarTops);
 assert.ok(Math.max(...tops)-Math.min(...tops)<=4,`sidebar must not jump between tabs: ${JSON.stringify(sidebarTops)}`);

 await page.locator('.tabs [data-tab="records"]').click();
 await page.locator('[data-record-view=all]').click();
 await page.waitForFunction(()=>document.getElementById('opSummaryRow'));

 // Scope controls live inside the query toolbar row.
 const scope=()=>page.evaluate(()=>{const bar=document.getElementById('v105ScopeBar'),tools=document.getElementById('constantTools'),b=bar.getBoundingClientRect(),t=tools.getBoundingClientRect();return{inside:bar.parentElement===tools,shown:bar.getClientRects().length>0,within:b.top>=t.top-1&&b.bottom<=t.bottom+1};});
 const empty=await scope();assert.deepEqual([empty.inside,empty.shown],[true,false],'without a score source to choose, #v105ScopeBar takes no space in #constantTools');
 const show=on=>page.evaluate(v=>{document.getElementById('v105ScopeBar').hidden=!v;document.getElementById('v105ScopeBar').innerHTML=v?sourcePickerHTML():'';},on);
 await show(true); // as for a player with several score sources
 assert.deepEqual(await scope(),{inside:true,shown:true,within:true},'#v105ScopeBar must sit inside the #constantTools row');
 await show(false);

 // Records: OP console folds to a summary row by default; first score cards reach the first screen.
 assert.equal(await visible('opSummaryRow'),true,'OP summary row visible by default on records');
 assert.equal(await visible('achievementConsole'),false,'full OP console folded by default on records');
 assert.equal(await page.locator('#filterPanel').evaluate(e=>e.classList.contains('is-collapsed')),true,'filter panel folded by default on desktop');
 const summary=await page.locator('#opSummaryRow').evaluate(e=>({h:Math.round(e.getBoundingClientRect().height),text:e.textContent}));
 assert.ok(summary.h<=60,`summary row stays one line on desktop (${summary.h}px)`);
 assert.match(summary.text,/OVER POWER/);assert.match(summary.text,/%/);
 assert.equal(await page.locator('#opSummaryRow .op-main-track .gem-bar').count(),1,'summary row reuses the console gem bar');
 const fold=await page.evaluate(()=>{const p=document.getElementById('filterPanel').getBoundingClientRect(),h=document.querySelector('#filterPanel .filterheading').getBoundingClientRect();return{top:Math.round(h.top-p.top),bottom:Math.round(p.bottom-h.bottom)};});
 assert.ok(Math.abs(fold.top-fold.bottom)<=2,`folded filter heading is vertically centred: ${JSON.stringify(fold)}`);
 const firstCard=await top('#cards .scorecard');
 assert.ok(firstCard>0&&firstCard<900,`first score card must start inside the 1440x900 first screen, got ${firstCard}`);

 // Expanding is remembered and only affects the records page.
 await page.locator('#opSummaryRow [data-op-console-toggle]').click();
 assert.equal(await visible('achievementConsole'),true,'expanded console visible');
 assert.equal(await visible('opSummaryRow'),false,'summary hidden while expanded');
 assert.equal(await page.evaluate(()=>localStorage.getItem('chuni-op-console-open')),'1');
 // 收起 is where 展开详情 was, at every width, and clear of the title and the percentage.
 for(const width of [1440,1000,768,412,375,320]){
  await page.setViewportSize({width,height:900});
  const box=(sel)=>page.locator(sel).evaluate(e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right,mid:(r.top+r.bottom)/2+scrollY};});
  const less=await box('#opConsoleToggle');
  const covered=await page.evaluate(()=>{const t=document.getElementById('opConsoleToggle').getBoundingClientRect(),range=document.createRange();return['.op-label','.op-result strong','.op-result small'].filter(sel=>{const e=document.querySelector('#overview '+sel);if(!e)return false;range.selectNodeContents(e);const r=range.getBoundingClientRect();return r.right>t.left&&r.left<t.right&&r.bottom>t.top&&r.top<t.bottom;});});
  assert.deepEqual(covered,[],`${width}px: 收起 covers nothing`);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,`${width}px: no sideways scroll`);
  await page.locator('#opConsoleToggle').click();
  const more=await box('#opSummaryRow [data-op-console-toggle]');
  assert.ok(Math.abs(less.right-more.right)<=1.5&&Math.abs(less.mid-more.mid)<=1.5,`${width}px: ${JSON.stringify({less,more})}`);
  await page.locator('#opSummaryRow [data-op-console-toggle]').click();
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#opConsoleToggle').click();
 assert.equal(await visible('achievementConsole'),false,'collapse from inside the console');
 await page.locator('.tabs [data-tab="op"]').click();
 await page.waitForTimeout(150);
 assert.equal(await visible('achievementConsole'),true,'分类 OP keeps the full console');
 assert.equal(await visible('opSummaryRow'),false,'no summary row on 分类 OP');
 assert.equal(await visible('opConsoleToggle'),false,'no fold toggle on 分类 OP');

 // WORLD'S END uses the same keyboard-accessible toggle after rebuilding the title.
 await page.locator('.tabs [data-tab="records"]').click();
 await page.evaluate(()=>{
  const difficulties=[...document.querySelectorAll('#diffFilters input')];
  for(const control of difficulties)control.checked=control.value==='5';
  difficulties.find(control=>control.checked).dispatchEvent(new Event('change',{bubbles:true}));
 });
 await page.locator('#opSummaryRow[data-op-tier="we"]').waitFor();
 const summaryToggle=page.locator('#opSummaryRow [data-op-console-toggle]');
 await summaryToggle.focus();
 await page.keyboard.press('Enter');
 assert.equal(await visible('opConsoleToggle'),true,"WORLD'S END console retains the collapse button");
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'opConsoleToggle');
 await page.keyboard.press('Enter');
 assert.equal(await visible('opSummaryRow'),true,"WORLD'S END console folds back to its summary");
 assert.equal(await summaryToggle.evaluate(e=>document.activeElement===e),true);

 // Filter panel fold toggle and persistence.
 await page.locator('.tabs [data-tab="records"]').click();
 await page.locator('#filterCollapseBtn').click();
 assert.equal(await page.locator('#filterCollapseBtn').getAttribute('aria-expanded'),'true');
 assert.ok(await page.locator('#filterPanel').evaluate(e=>e.getBoundingClientRect().height)>120,'expanded filter panel shows its groups');
 await page.reload();
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&queryCatalog);
 assert.equal(await page.locator('#filterPanel').evaluate(e=>e.classList.contains('is-collapsed')),false,'filter panel open state is remembered');

 // Mobile keeps the drawer and has no desktop fold toggle.
 await page.setViewportSize({width:375,height:812});
 await page.locator('.tabs [data-tab="records"]').click();
 await page.waitForTimeout(150);
 assert.equal(await visible('filterCollapseBtn'),false,'no desktop fold toggle in the mobile drawer');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'no horizontal overflow at 375px');
 assert.deepEqual(errors,[]);
 console.log('PASS records-chrome-browser: merged query toolbar, folded OP summary + persistent expand, foldable filter panel, stable sidebar.');
}finally{await browser.close();await server.close?.();}
