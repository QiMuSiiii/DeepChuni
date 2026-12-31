import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:375,height:812}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog);
 await page.locator('[data-tab=records]').click();
 const cards=page.locator('#cards .scorecard'),detail=page.locator('#detailDialog[open]'),cover=page.locator('#handcamCover[open]');
 await cards.first().waitFor();
 // Use the actual demo catalog and cards, with two local plays on one displayed chart.
 const chart=await page.evaluate(()=>{
  const slice=document.getElementById('cards').__sliceRows;
  const idx=slice.findIndex(r=>r.level_index===3&&r.score>1000000&&r.score<1010000&&r.full_combo);
  if(idx<0)return null;
  const row=slice[idx],{id,level_index,title,score}=row;
  const count=typeof row.notes==='number'?row.notes:row.notes?.total;
  current.recents=[
   {id,level_index,score:1000000,full_combo:'alljustice',full_chain:'fullchain2',clear:'clear',
    judges:{jc:0,j:count,atk:0,miss:0},play_time:'2026-12-30T10:37:00Z'},
   {id,level_index,score:0,clear:'failed',play_time:'2026-12-30T10:35:00Z'}
  ];
  return {idx,title,score,count};
 });
 assert.ok(chart?.count>0,'expected a played MASTER chart with notes and a best mark in the demo');
 assert.equal(await page.evaluate(()=>isChunkLoaded198('handcam')),false,'the editor stays lazy on the record list');

 async function checkEntry(index,label,score,combo='',chain='',hasCounts=false){
  await cards.nth(index).click();
  const entry=detail.locator('#detailHandcamCover');
  await entry.waitFor();
  assert.equal(await detail.locator('.dt223-stage-title').textContent(),chart.title,label);
  assert.equal(await entry.textContent(),'制作封面');
  assert.equal(await detail.locator('.dt223-footer').evaluate(el=>
   el.scrollWidth<=el.clientWidth+1&&[...el.children].every(b=>b.hidden||b.scrollWidth<=b.clientWidth+1)
  ),true,label+' detail actions must fit');
  await detail.locator('#dt223Tab_chart').click();
  await entry.click();
  await cover.locator('[data-hc-tab=result]').click();
  const counts=await cover.locator('[data-count]').evaluateAll(all=>Object.fromEntries(all.map(x=>[x.dataset.count,x.value])));
  assert.equal(await cover.locator('[data-hc-song] strong').textContent(),chart.title);
  assert.ok((await cover.locator('[data-hc-song] small').textContent()).includes(label),label);
  assert.deepEqual(counts,{score:String(score),jc:hasCounts?'0':'',j:hasCounts?String(chart.count):'',atk:hasCounts?'0':'',miss:hasCounts?'0':'',fast:'',late:''},label);
  assert.equal(await cover.locator('[data-field=full_combo]').inputValue(),combo,label);
  assert.equal(await cover.locator('[data-field=full_chain]').inputValue(),chain,label);
  if(hasCounts){
   await cover.locator('[data-count=score]').fill('990000');
   for(const key of ['full_combo','full_chain'])assert.equal(await cover.locator('[data-field='+key+']').inputValue(),'');
   assert.equal(await cover.locator('[data-count=j]').inputValue(),'');
   await cover.locator('[data-action=original]').click();
   assert.equal(await cover.locator('[data-count=score]').inputValue(),String(score));
   assert.equal(await cover.locator('[data-field=full_combo]').inputValue(),combo);
   assert.equal(await cover.locator('[data-count=j]').inputValue(),String(chart.count));
  }
  await cover.locator('.dialoghead .close').click();
  await cover.waitFor({state:'hidden'});
  await entry.waitFor();
  assert.equal(await detail.locator('#dt223Tab_chart').getAttribute('aria-selected'),'true','closing the editor must keep the selected detail tab');
  assert.equal(await detail.locator('.dt223-stage-title').textContent(),chart.title);
  await detail.locator('.dialoghead .close').click();
  await detail.waitFor({state:'hidden'});
 }

 await checkEntry(chart.idx,'个人最佳',chart.score);
 await page.locator('[data-record-view=recents]').click();
 assert.equal(await cards.count(),2);
 await page.setViewportSize({width:320,height:568});
 await checkEntry(0,'本次游玩',1000000,'alljustice','fullchain2',true);
 await page.setViewportSize({width:1440,height:900});
 await checkEntry(1,'本次游玩',0);
 assert.deepEqual(errors,[]);
 console.log('PASS handcam detail entries: best, two attempts of one chart, restored fields and dialog stack');
}finally{
 await browser.close();
 await server.close();
}
