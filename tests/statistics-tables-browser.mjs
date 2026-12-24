import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
async function geometry(page,root){return page.locator(root).evaluate(table=>{
 const row=table.querySelector('tbody tr'),box=row.getBoundingClientRect(),cells=[...row.children].filter(e=>getComputedStyle(e).display!=='none'),rects=cells.map(e=>({name:e.className,rect:e.getBoundingClientRect().toJSON()}));
 const overlaps=[];for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i].rect,b=rects[j].rect;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)overlaps.push([rects[i].name,rects[j].name]);}
 const clipped=[row,...cells,...row.querySelectorAll('.community-value,.sample-song>b,.sample-song>a,.sample-rank-item')].filter(e=>getComputedStyle(e).display!=='none'&&e.scrollWidth>e.clientWidth+2).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent.slice(0,70),scroll:e.scrollWidth,client:e.clientWidth}));
 return {pageOverflow:document.documentElement.scrollWidth-innerWidth,width:box.width,rowHeight:box.height,overlaps,clipped,cellRight:Math.max(...rects.map(x=>x.rect.right)),viewport:innerWidth,values:[...row.querySelectorAll('.community-value')].filter(e=>getComputedStyle(e).display!=='none').map(e=>({text:e.textContent,rect:e.getBoundingClientRect().toJSON()})),tableWidth:table.scrollWidth};
});}
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&queryCatalog&&!queryBusy);
  const tab=id=>page.locator('nav [data-tab="'+id+'"]').click();
  await tab('op');
  const stableOp=await page.evaluate(()=>{
    // The comparison with the home page only shows once a filter makes the two differ.
    const matching=document.querySelectorAll('.op-scope-comparison').length;
    const level=document.querySelector('[data-group="diff"][value="2"]');level.checked=true;render();
    const comparison=document.querySelector('.op-scope-comparison details');
    comparison.open=true;
    const previous=document.querySelector('#progress').firstElementChild;
    render();
    const kept=matching===0&&comparison.isConnected&&comparison.open&&document.querySelector('#progress').firstElementChild===previous;
    document.querySelector('#useHomeOPScope').click();
    return kept&&!document.querySelector('.op-scope-comparison');
  });
  assert.ok(stableOp,'An open summary survives an unrelated refresh.');
  await tab('community');
  await page.waitForSelector('[data-external-chart]');
  await page.selectOption('#externalPageSize108','all');
  const progressive=await page.evaluate(()=>{
    const wrap=document.querySelector('#externalTableWrap');
    const keys=()=>Array.from(wrap.querySelectorAll('[data-external-chart]'),row=>row.dataset.externalChart);
    const first=keys(),more=wrap.querySelector('.external-more');
    more.click();more.click();
    const extended=keys(),expected=externalRows108().filtered.map(row=>row.key);
    renderExternalTable108();
    const stable=wrap.querySelector('.external-more')===more&&keys().length===extended.length;
    document.querySelector('#externalDirection108').click();more.click();
    const sorted=keys(),newExpected=externalRows108().filtered.map(row=>row.key);
    return {first:first.length,extended:extended.length,total:expected.length,stable,
      sameOrder:extended.every((key,i)=>key===expected[i]),size:new Set(extended).size,
      sorted:sorted.every((key,i)=>key===newExpected[i]),restarted:!more.isConnected&&sorted.length===first.length};
  });
  assert.equal(progressive.first,40);
  assert.equal(progressive.extended,120);
  assert.equal(progressive.size,120);
  assert.ok(progressive.total>6000&&progressive.stable&&progressive.sameOrder&&progressive.sorted&&progressive.restarted);
  await page.selectOption('#externalPageSize108','25');
  await page.selectOption('#externalLevel108','15+');
  await page.selectOption('#externalDiff108','0');
  assert.equal(await page.locator('#externalLevel108').inputValue(),'');
  assert.equal(await page.locator('[data-external-chart]').count(),25);
  assert.ok(await page.locator('[data-external-chart]').evaluateAll(rows=>rows.every(r=>r.dataset.diff==='0')));
  await page.selectOption('#externalDiff108','all');
  await page.locator('#externalDirection108').click();// back to the first direction
  await tab('community');
  await page.locator('[data-community-mode=local]').click();
  await page.waitForFunction(()=>!!communityData);
  // This isolated fixture only exercises rendering. It is never submitted as a player sample.
  const localFixture=await page.evaluate(()=>{
    communityData={sampleCount:12,minimum:3,version:24000,charts:rows.filter(r=>r.level_index===3).slice(0,101).map((r,i)=>({
      id:r.id,difficulty:r.level_index,played:12,average:990000+i,low:980000,high:1000000,best_count:i%12,
      sssp:1,sss:2,ssp:3,ss:1,sp:1,s:0,ajc:0,aj_only:1,fc_only:3
    }))};
    showCommunity();
    const mode=document.querySelector('#localSamplePageSize');
    mode.value='all';mode.dispatchEvent(new Event('change'));
    const root=document.querySelector('#communityResult'),more=root.querySelector('.external-more');
    const count=()=>root.querySelectorAll('[data-sample-chart]').length;
    const first=count();
    more.click();showCommunity();
    const stable=more.isConnected;
    more.click();
    const keys=Array.from(root.querySelectorAll('[data-sample-chart]'),row=>row.dataset.sampleChart);
    return {first,stable,total:count(),unique:new Set(keys).size,finished:!more.isConnected};
  });
  assert.deepEqual(localFixture,{first:40,stable:true,total:101,unique:101,finished:true});
  await page.selectOption('#localSamplePageSize','50');

 // Sorting, direction, pages and search of both tables.
 await page.selectOption('#localSampleSort86','average');await page.waitForFunction(()=>localSampleSort==='average');
 const averages=await page.locator('#communityResult [data-stat=average] .community-value').allTextContents();assert.ok(Number(averages[0].replaceAll(',',''))>=Number(averages[1].replaceAll(',','')));
 await page.locator('#localSampleDirection86').click();assert.equal(await page.evaluate(()=>localSampleSortDir),1);await page.locator('#localSampleNext').click();assert.equal(await page.evaluate(()=>localSamplePage),2);await page.selectOption('#localSamplePageSize','25');assert.equal(await page.locator('#communityResult tbody tr').count(),25);
 await page.locator('#localSampleSearch').fill('zzzz-no-fixture-song86');await page.waitForFunction(()=>document.querySelector('#communityResult .community-empty')?.textContent.includes('没有符合'));await page.locator('#localSampleSearch').fill('');await page.waitForFunction(()=>document.querySelectorAll('#communityResult tbody tr').length===25);
 // Very long mixed-language titles and enlarged text must grow the row, never cover numbers.
 await page.evaluate(()=>{
  const title='测试长曲名 · '+('最終鬼畜妹フランドール・S (Chroma remix) & <fixture> '.repeat(4));
  for(const r of rows.slice(0,30))r.title=title;showCommunity();
 });
 const long=await geometry(page,'#communityResult table');assert.deepEqual(long.clipped,[]);assert.deepEqual(long.overlaps,[]);
 const zoom=await page.addStyleTag({content:'#communityPage .community-responsive-table :is(.community-value,.sample-rank-item>b,.sample-song>b,.sample-song>a){font-size:21px!important} #communityPage .community-responsive-table :is(.community-cell-label,.sample-rank-item>span){font-size:16px!important}'});
 const large=await geometry(page,'#communityResult table');assert.deepEqual(large.clipped,[]);assert.deepEqual(large.overlaps,[]);assert.equal(large.pageOverflow,0);
 await page.locator('[data-community-mode=chunirec]').click();await page.locator('#externalTableWrap tbody tr').first().waitFor();await page.selectOption('#externalSort108','avg');assert.equal(await page.evaluate(()=>externalSort108),'avg');await page.locator('#externalDirection108').click();assert.equal(await page.evaluate(()=>externalSortDir108),1);
 const publicLarge=await geometry(page,'#externalTableWrap table');assert.deepEqual(publicLarge.clipped,[]);assert.deepEqual(publicLarge.overlaps,[]);assert.equal(publicLarge.pageOverflow,0);await zoom.evaluate(e=>e.remove());
 const firstPage=await page.locator('#externalTableWrap tbody tr').first().getAttribute('data-external-chart');await page.locator('#externalNext108').click();assert.notEqual(await page.locator('#externalTableWrap tbody tr').first().getAttribute('data-external-chart'),firstPage);
 await page.locator('#externalSearch108').fill('zzzz-no-fixture-song86');await page.waitForFunction(()=>document.querySelector('#externalTableWrap .community-empty')?.textContent.includes('没有符合'));
 assert.deepEqual(errors,[]);
}finally{
 await browser.close();
 await server.close();
}
console.log('PASS statistics-tables-browser: rows load in steps and keep their order; sorting, direction, pages, search; long titles and large text never cover numbers.');
