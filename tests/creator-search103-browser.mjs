import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const out='.work/validation/v103',report={fixtureOnly:true,queries:[],errors:[]};await fs.mkdir(out,{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&queryCatalog&&!queryBusy);
 await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=all]').click();
 for(const query of ['sskr','天津红牛','桃子猫','企鹅','柠檬','谱师:柠檬','曲师:sskr']){
  await page.locator('#searchInput').fill(query);await page.waitForFunction(query=>list.length>0&&list.every(r=>searchMatch(r,query)),query);
  const result=await page.evaluate(query=>{
   const matchDesignerGroup=(r,idx)=>{
    const g=CREATOR_DESIGNER_IDX143[idx];if(!g)return false;
    const raw=String(r.note_designer||'').trim(),compact=creatorName103(raw);
    const ov=resolveChartOverride143(r,raw);
    if(ov&&Array.isArray(ov[0])&&ov[0].includes(idx))return true;
    const exactHits=CREATOR_DESIGNER_EXACT_MAP143.get(raw);
    if(exactHits&&exactHits.some(h=>h.idx===idx))return true;
    return g.names.some(n=>compact.includes(n));
   };
   const allMatch=query==='谱师:柠檬'
    ?list.every(r=>matchDesignerGroup(r,0))
    :query==='曲师:sskr'
     ?list.every(r=>/sasakureuk|tjhangneil/.test(String(r.artist||'').normalize('NFKC').toLowerCase().replace(/[^a-z]/g,'')))
     :true;
   return {query,total:list.length,rows:list.slice(0,4).map(r=>({id:r.id,difficulty:r.level_index,artist:r.artist,designer:r.note_designer})),allMatch};
  },query);
  assert.ok(result.allMatch,JSON.stringify(result));report.queries.push(result);
 }
 await page.locator('#searchInput').fill('谱师:企鹅');await page.waitForFunction(()=>list.length>0&&list.every(r=>creatorSearchMatch103(r,'企鹅','designer')));
 assert.ok(await page.evaluate(()=>list.every(r=>{
  const g=CREATOR_DESIGNER_IDX143[2],raw=String(r.note_designer||'').trim(),compact=creatorName103(raw);
  const ov=resolveChartOverride143(r,raw);
  if(ov&&Array.isArray(ov[0])&&ov[0].includes(2))return true;
  const exactHits=CREATOR_DESIGNER_EXACT_MAP143.get(raw);
  if(exactHits&&exactHits.some(h=>h.idx===2))return true;
  return g.names.some(n=>compact.includes(n));
 })));
 await page.locator('#searchRow').scrollIntoViewIfNeeded();await page.screenshot({path:out+'/390-designer-search.png'});
 await page.locator('#searchInput').fill('sasakure. UK');await page.waitForFunction(()=>list.length>0);
 await page.locator('#searchInput').fill('nuchui');await page.waitForFunction(()=>list.some(r=>r.title==='怒槌'));report.originalPinyin=true;
 await page.locator('#searchInput').fill('');await page.locator('[data-tab=op]').click();
 await page.locator('#mobileFilterBtn').click();await page.locator('#closeFilters').click();report.filterToolbarPreserved=true;
 await page.locator('[data-tab=community]').click();await page.waitForSelector('#externalTableWrap tbody tr');await page.selectOption('#externalSource108','merged');
 for(const query of ['曲师:sskr','谱师:桃子猫','谱师:企鹅','谱师:柠檬']){
  await page.locator('#externalSearch108').fill(query);
  await page.waitForFunction(query=>document.getElementById('externalSearch108').value===query&&document.querySelectorAll('#externalTableWrap tbody tr').length>0,query);
  report.queries.push({source:'external',query,count:await page.locator('#externalTableWrap tbody tr').count()});
 }
 await page.locator('[data-tab=calculator]').click();await page.locator('#calcSongSearch').fill('谱师:柠檬');
 await page.waitForFunction(()=>document.querySelectorAll('#calcSearchResults .calc-song-item').length>0);
 assert.ok(await page.locator('#calcSearchResults .calc-song-item').evaluateAll(es=>es.every(e=>{const r=analysisRows().find(x=>key(x)===e.dataset.chartKey);if(!r)return false;const g=CREATOR_DESIGNER_IDX143[0],raw=String(r.note_designer||'').trim(),compact=creatorName103(raw),ov=resolveChartOverride143(r,raw);if(ov&&Array.isArray(ov[0])&&ov[0].includes(0))return true;const exactHits=CREATOR_DESIGNER_EXACT_MAP143.get(raw);if(exactHits&&exactHits.some(h=>h.idx===0))return true;return g.names.some(n=>compact.includes(n));})));report.calculator=true;
 await page.setViewportSize({width:320,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
 assert.deepEqual(report.errors,[]);report.status='PASS';await context.close();
}catch(error){report.status='FAIL';report.error=error.stack;throw error;}finally{await fs.writeFile(out+'/creator-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();}
console.log('PASS creator-search103 browser: names/aliases and scoped fields in records, public stats, calculator, pinyin and mobile layout.');
