import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),out='.work/validation/v86';await fs.mkdir(out,{recursive:true});
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),report={status:'RUNNING',fixtureOnly:true,cases:[],errors:[]};
async function geometry(page,root){return page.locator(root).evaluate(table=>{
 const row=table.querySelector('tbody tr'),box=row.getBoundingClientRect(),cells=[...row.children].filter(e=>getComputedStyle(e).display!=='none'),rects=cells.map(e=>({name:e.className,rect:e.getBoundingClientRect().toJSON()}));
 const overlaps=[];for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i].rect,b=rects[j].rect;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)overlaps.push([rects[i].name,rects[j].name]);}
 const clipped=[row,...cells,...row.querySelectorAll('.community-value,.sample-song>b,.sample-song>a,.sample-rank-item')].filter(e=>getComputedStyle(e).display!=='none'&&e.scrollWidth>e.clientWidth+2).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent.slice(0,70),scroll:e.scrollWidth,client:e.clientWidth}));
 return {pageOverflow:document.documentElement.scrollWidth-innerWidth,width:box.width,rowHeight:box.height,overlaps,clipped,cellRight:Math.max(...rects.map(x=>x.rect.right)),viewport:innerWidth,values:[...row.querySelectorAll('.community-value')].filter(e=>getComputedStyle(e).display!=='none').map(e=>({text:e.textContent,rect:e.getBoundingClientRect().toJSON()})),tableWidth:table.scrollWidth};
});}
try{
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&!!current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=community]').click();await page.locator('#externalTableWrap tbody tr').first().waitFor();
 for(const theme of ['xvx','mate']){
  await page.evaluate(theme=>{localStorage.setItem('chuni-art-theme',theme);applyVisualTheme();},theme);
  for(const width of [320,360,390,430,600,768,844,1024,1440]){
   await page.setViewportSize({width,height:900});await page.locator('[data-community-mode=chunirec]').click();await page.locator('#externalTableWrap tbody tr').first().waitFor();
 assert.equal(await page.locator('#externalBand108').inputValue(),'all','外部数据默认全分段');
 const mobileFilters=await page.evaluate(()=>innerWidth<1024);
 if(mobileFilters){
  const filterRows=await page.evaluate(()=>[...document.querySelectorAll('#chunirecPanel .external-frow108')].map(r=>[...r.children].map(c=>Math.round(c.getBoundingClientRect().top))));
  assert.equal(filterRows.length,2,'外部数据筛栏固定两行');
  assert.equal(new Set(filterRows[0]).size,1,'第一行 数据源/分段/难度/等级 不换行');
  assert.equal(filterRows[1].length,4,'第二行 搜索/每页条数/排序/方向 四项');
  assert.ok(Math.min(...filterRows[1])>Math.max(...filterRows[0]),'第二行在第一行下方');
  assert.ok(Math.max(...filterRows[1])-Math.min(...filterRows[1])<40,'第二行自身不换行');
 }
   const pub=await geometry(page,'#externalTableWrap table');assert.equal(pub.pageOverflow,0);
   if(width<=1023){assert.ok(pub.cellRight<=width+1);assert.deepEqual(pub.overlaps,[]);assert.deepEqual(pub.clipped,[]);assert.ok(pub.values.length>=2);assert.ok(pub.rowHeight<350,JSON.stringify(pub));}
   await page.locator('[data-community-mode=local]').click();await page.locator('#localCommunityPanel').waitFor();
   await page.waitForFunction(()=>typeof communityData!=='undefined'&&!!communityData);
   await page.evaluate(()=>{
    communityData={sampleCount:12,minimum:3,version:24000,updatedAt:Date.now(),charts:rows.filter(r=>r.level_index===3).slice(0,101).map((r,i)=>({id:r.id,difficulty:r.level_index,played:12,average:1007500+i,low:990000,high:1010000,b30_count:i%13,best_count:12,sssp:3,sss:2,ssp:2,ss:1,sp:1,s:0,ajc:1,aj_only:3,fc_only:2}))};showCommunity();
   });
   const localRows=page.locator('#communityFilterBox .external-frow108');
   const range=await page.evaluate(()=>{
    const box=id=>document.querySelector(id).getBoundingClientRect();
    const bar=box('.community-b30-range'),fold=box('#communityParticipateFold'),filters=box('#communityFilterBox');
    return {order:fold.bottom<=bar.top&&bar.bottom<=filters.top,compact:bar.height<=52,aligned:Math.abs(box('#sampleRatingMin').y-box('#sampleRatingMax').y)<1,above:Math.abs(box('#refreshCommunity').y-box('#sampleRatingMax').y)<3};
   });
   assert.ok(Object.values(range).every(Boolean),JSON.stringify({width,theme,range}));
   assert.equal(await localRows.count(),2,'站内统计筛选固定两行');
   assert.equal(await localRows.nth(1).locator('select, input, button').count(),4);
   if(mobileFilters)assert.equal(await localRows.nth(1).evaluate(r=>new Set([...r.children].map(el=>Math.round(el.getBoundingClientRect().bottom))).size),1,'搜索、页数、排序和方向同行');
   const local=await geometry(page,'#communityResult table');assert.equal(local.pageOverflow,0);
   if(width<=1023){assert.ok(local.cellRight<=width+1);assert.deepEqual(local.overlaps,[]);assert.deepEqual(local.clipped,[]);assert.equal(local.values.length,4);assert.ok(local.rowHeight<300,JSON.stringify(local));
    assert.ok(await page.locator('#localSampleSort86').isVisible());assert.equal(await page.locator('#communityResult .sample-rank-item:visible').count(),50*9);
   }else{assert.equal(await page.locator('#localSampleSort86').isVisible(),false);assert.equal(await page.locator('#communityResult thead').isVisible(),true);}
   report.cases.push({theme,width,public:pub,local});
   if([320,390,1440].includes(width)){
    await page.locator('#communityResult table').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/${theme}-${width}-local.png`});
    await page.locator('[data-community-mode=chunirec]').click();await page.locator('#externalTableWrap tbody tr').first().waitFor();await page.locator('#externalTableWrap table').scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/${theme}-${width}-public.png`});
   }
  }
 }
 await page.setViewportSize({width:390,height:900});await page.locator('[data-community-mode=local]').click();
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
 const large=await geometry(page,'#communityResult table');assert.deepEqual(large.clipped,[]);assert.deepEqual(large.overlaps,[]);assert.equal(large.pageOverflow,0);await page.screenshot({path:out+'/390-large-text-local.png'});
 await page.locator('[data-community-mode=chunirec]').click();await page.locator('#externalTableWrap tbody tr').first().waitFor();await page.selectOption('#externalSort108','avg');assert.equal(await page.evaluate(()=>externalSort108),'avg');await page.locator('#externalDirection108').click();assert.equal(await page.evaluate(()=>externalSortDir108),1);
 const publicLarge=await geometry(page,'#externalTableWrap table');assert.deepEqual(publicLarge.clipped,[]);assert.deepEqual(publicLarge.overlaps,[]);assert.equal(publicLarge.pageOverflow,0);await zoom.evaluate(e=>e.remove());
 const firstPage=await page.locator('#externalTableWrap tbody tr').first().getAttribute('data-external-chart');await page.locator('#externalNext108').click();assert.notEqual(await page.locator('#externalTableWrap tbody tr').first().getAttribute('data-external-chart'),firstPage);
 await page.locator('#externalSearch108').fill('zzzz-no-fixture-song86');await page.waitForFunction(()=>document.querySelector('#externalTableWrap .community-empty')?.textContent.includes('没有符合'));
 assert.deepEqual(report.errors,[]);report.stress={long,large,publicLarge};report.status='PASS';await context.close();
}catch(error){report.status='FAIL';report.error=error.message;throw error;}finally{await fs.writeFile(out+'/community-browser.json',JSON.stringify(report,null,2));await browser.close();await server.close();}
console.log('PASS v86 community: nine widths, two themes, no horizontal scroll/overlap/clipping, mobile statistics, sorting/paging/search, long titles and enlarged text');
