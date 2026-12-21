import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined)});
const m={'2869:3':[1530,1519,1523],'2869:0':[596,600,596],'2869:1':[1033,1040,1033],'8330:5':[1499,1488,1493]};
const payload={v:221,count:4,m,src:{'2869:3':3,'2869:0':5,'2869:1':5,'8330:5':3}};
const errors=[];
async function cold(name,exercise){
 const page=await browser.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 const response=Promise.withResolvers();
 const calls=[];
 await page.route('**/api/fitted-constants',async route=>{
  calls.push(route.request().url());
  await response.promise;
  await route.fulfill({json:payload});
 });
 try{
  await page.goto(server.url,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
  assert.equal(calls.length,0,name+' must start cold');
  const requested=page.waitForRequest('**/api/fitted-constants',{timeout:12000});
  requested.catch(()=>{});
  await exercise(page,async()=>{
   await requested;
   response.resolve();
   await page.waitForFunction(()=>fittedConstantsData188()?.count===4);
  });
  assert.equal(calls.length,1,name+' must share a single live request');
  assert.deepEqual(errors,[]);
  console.log('PASS fitted on demand · '+name);
 }finally{response.resolve();await page.close();}
}
const showDetail=(page,diff)=>page.evaluate(d=>detail(rows.find(r=>r.id===2869&&r.level_index===d)),diff);
const strip='#detailDialog[open] .detail-fitted-strip188';
try{
 await cold('OUTRAGE MASTER, BASIC and ADVANCED',async(page,release)=>{
  await showDetail(page,3);
  assert.match(await page.locator(strip).textContent(),/仅站外统计/);
  await release();
  await page.locator(strip).filter({hasText:/15\.23.*站内\s*15\.30.*站外\s*15\.19/}).waitFor();
  for(const [diff,expected] of [[0,/5\.96.*站内实测 · 站外官方兜底/],[1,/10\.33.*站内实测 · 站外官方兜底/]]){
   await showDetail(page,diff);
   assert.match(await page.locator(strip).textContent(),expected);
  }
 });
 await cold('switch difficulty while loading',async(page,release)=>{
  await showDetail(page,3);
  await page.locator(strip).waitFor();
  await showDetail(page,0);
  await release();
  await page.locator(strip).filter({hasText:/5\.96.*站内实测/}).waitFor();
  assert.equal(await page.locator(strip).count(),1);
 });
 await cold('custom B50',async(page,release)=>{
  await page.evaluate(()=>{goto('records');recordsView='b50';render();});
  await page.locator('#comboToggleBtn107').click();
  await page.selectOption('#comboFitted188','hyb');
  await page.selectOption('#comboFitted188','ext');
  await page.selectOption('#comboDiff107','1');
  await release();
  await page.waitForFunction(()=>list.some(r=>r.id===2869&&r.level_index===1&&r.constant===10.40&&r.fittedMode==='ext'));
  await page.selectOption('#comboFitted188','hyb');
  await page.selectOption('#comboDiff107','3');
  await page.waitForFunction(()=>list.some(r=>r.id===2869&&r.level_index===3&&r.constant===15.23));
 });
 await cold('WE viewer',async(page,release)=>{
  await page.evaluate(()=>window.DeepChuniArcade151.openChartViewer({weId:'315'}));
  const label=page.locator('#chartViewerDialog152[open] .cv151-sub-line span').first();
  assert.match(await label.textContent(),/WORLD'S END/);
  await release();
  await label.filter({hasText:'拟合 14.93'}).waitFor();
 });
 await cold('failed detail fetch retries on next open',async(page,release)=>{
  await page.route('**/api/fitted-constants',route=>route.fulfill({status:503}),{times:1});
  await showDetail(page,3);
  await page.waitForFunction(()=>!fittedPrefetchTask188);
  assert.match(await page.locator(strip).textContent(),/仅站外统计/);
  await page.keyboard.press('Escape');
  await showDetail(page,3);
  await release();
  await page.locator(strip).filter({hasText:/站内\s*15\.30/}).waitFor();
 });
 await cold('cancel while waiting for export',async(page,release)=>{
  await page.evaluate(()=>{
   const guard=window.__dcLazyToolGuard198={cancelled:false};
   window.exportReady=openShareExport('level');
   window.__dcLazyToolGuard198=null;
   guard.cancelled=true;
  });
  await release();
  await page.evaluate(()=>window.exportReady);
  assert.equal(await page.locator('#shareExportDialog[open]').count(),0);
 });
 for(const kind of ['const-table','level']){
  await cold(kind+' direct canvas',async(page,release)=>{
   // 导出模型随 /chunks/export.js 按需加载；拟合定数仍在模型构建之后才到达。
   await page.evaluate(()=>ensureChunk198('export'));
   await page.evaluate(kind=>{
    const model=shareExportModel(kind,true,{level:'15',fittedMode:'hyb'});
    const draw=CanvasRenderingContext2D.prototype.fillText;
    window.ink=[];
    CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
     window.ink.push(String(text));return draw.call(this,text,...rest);
    };
    const render=kind==='level'?levelExportRender99:constTableExportRender126;
    window.exportReady=render(model,'hd');
   },kind);
   await release();
   const ink=await page.evaluate(async()=>{await window.exportReady;return window.ink;});
   assert.ok(ink.includes('15.23')&&!ink.includes('15.19'),'Canvas must draw the live selection');
  });
  await cold(kind+' export',async(page,release)=>{
   await page.evaluate(()=>ensureChunk198('export'));
   await page.evaluate(kind=>{window.exportReady=openShareExport(kind,{level:'15',fittedMode:'hyb'});},kind);
   await release();
   await page.evaluate(()=>window.exportReady);
   await page.locator('#shareExportDialog[open] #shareExportPreview img').waitFor();
   assert.match(await page.locator('#shareExportDialog').evaluate(d=>d.dataset.exportResult||''),/1 张谱面/);
   assert.equal(await page.locator('#shareExportFittedToggle209').isChecked(),true);
   assert.equal(await page.evaluate(kind=>shareExportModel(kind,true,{level:'15',fittedMode:'hyb'}).groups.flatMap(g=>g.rows).find(r=>r.id===2869).fittedConstant,kind),15.23);
  });
 }
}finally{await browser.close();await server.close();}
