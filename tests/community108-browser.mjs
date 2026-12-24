import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),db=server.DB;
const browser=await chromium.launch({channel:'chrome',headless:true});
const specimens=[
 [3,[[1010000,'sssp'],[1009215,'sssp'],[1007500,'sss']]],
 [6,[[1009200,'sssp'],[1009100,'sssp'],[1009000,'sssp'],[1007500,'sss'],[1005000,'ssp'],[969000,'aaa']]]
];

try{
 for(let i=0;i<6;i++){
  const id='cohort108_'+i,now=Date.now();
  await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'fixture','fixture',?)").bind(id,id,id,now).run();
  await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'json','json',?,'','{}',?)").bind(id,id,id,now).run();
  await db.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at,rating) VALUES(?,?,?,24000,17.0,?,17.0)').bind(id,id,id,now).run();
  for(const [song,charts] of specimens){
   if(!charts[i])continue;
   await db.prepare("INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,3,?,?,'',0)").bind(id,song,...charts[i]).run();
  }
 }
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=community]').click();
 await page.waitForSelector('#externalTableWrap tr[data-external-chart]');
 assert.deepEqual(await page.locator('#externalSource108 option').allTextContents(),['混合统计','ChuniSupport','chunirec']);
 assert.equal(await page.locator('#externalSummary, #chunirecPanel .public-stat-intro, #externalTableWrap .external-src108').count(),0);
 assert.equal(await page.locator('#externalTableWrap th').count(),8);

 await page.locator('#externalSource108').selectOption('support');
 await page.locator('#externalTableWrap .sample-song [data-view-chart]').first().waitFor();
 assert.equal(await page.locator('#externalTableWrap .sample-song a').count(),0);
 const supportRow=page.locator('#externalTableWrap tr[data-external-chart="2652:3"]');
 await page.locator('#externalSearch108').fill('Forsaken Tale');
 await page.waitForFunction(()=>document.querySelectorAll('#externalTableWrap tr[data-external-chart]').length<=5);
 await supportRow.waitFor();
 assert.match(await supportRow.locator('.sample-grade-rate').getByText('SSS',{exact:true}).locator('..').textContent(),/659/);
 await supportRow.locator('[data-view-chart]').click();
 await page.locator('#detailDialog[open]').waitFor();
 assert.equal(await page.locator('#detailTitle').textContent(),'Forsaken Tale');
 await page.evaluate(()=>document.querySelector('#detailDialog').close());
 await page.locator('#externalSource108').selectOption('rec');
 await page.locator('#externalTableWrap .sample-song [data-view-chart]').first().waitFor();
 assert.equal(await page.locator('#externalTableWrap .sample-song a').count(),0);
 assert.ok(await page.locator('#externalTableWrap .sample-grade-rate small').count()>0);
 await page.locator('[data-community-mode=local]').click();
 await page.waitForSelector('#communityResult [data-sample-chart="3:3"]');
 const firstChart=page.locator('#communityResult [data-sample-chart="3:3"]');
 const grade=label=>firstChart.locator('.sample-grade-rate').getByText(label,{exact:true}).locator('..');
 assert.match(await grade('MAX').innerText(),/^MAX\s+33\.33%$/);
 assert.equal(await grade('MAX').getAttribute('title'),'1 人');
 assert.match(await grade('SSS+').innerText(),/^SSS\+\s+66\.66%$/);
 assert.equal(await grade('SSS+').getAttribute('title'),'2 人');
 assert.match(await grade('SSS').innerText(),/^SSS\s+100\.00%$/);
 assert.equal(await grade('SSS').getAttribute('title'),'3 人');
 assert.equal(await firstChart.locator('.sample-grade-rate').count(),9);
 const localTitle=firstChart.locator('[data-view-local-chart]');
 const localName=await localTitle.textContent();
 await localTitle.click();
 await page.locator('#detailDialog[open]').waitFor();
 assert.equal(await page.locator('#detailTitle').textContent(),localName);
 await page.evaluate(()=>document.querySelector('#detailDialog').close());
 assert.equal(await firstChart.getByText('AAA',{exact:true}).count(),0);
 await page.locator('#localSampleSort86').selectOption('rate_sssp');
 assert.equal(await page.locator('#communityResult [data-sample-chart]').first().getAttribute('data-sample-chart'),'3:3');
 await page.locator('#localSampleDirection86').click();
 assert.equal(await page.locator('#communityResult [data-sample-chart]').first().getAttribute('data-sample-chart'),'6:3');
 // v154: MAX rate sorting on mobile dropdown and desktop header button
 assert.ok((await page.locator('#localSampleSort86 option[value="rate_max"]').textContent())?.includes('MAX'));
 await page.locator('#localSampleSort86').selectOption('rate_max');
 assert.equal(await page.locator('#communityResult [data-sample-chart]').first().getAttribute('data-sample-chart'),'3:3','MAX rate desc must place 33.33% MAX chart 3:3 first');
 await page.locator('#localSampleDirection86').click();
 assert.equal(await page.locator('#communityResult [data-sample-chart]').first().getAttribute('data-sample-chart'),'6:3','MAX rate asc must place 0.00% MAX chart 6:3 first');
 await page.setViewportSize({width:1440,height:900});
 const desktopMaxBtn=page.locator('#communityResult [data-sort-local="rate_max"]');
 assert.equal(await desktopMaxBtn.isVisible(),true,'Desktop local stats must show MAX rate sort button');
 await desktopMaxBtn.click();
 assert.equal(await page.locator('#communityResult [data-sample-chart]').first().getAttribute('data-sample-chart'),'3:3','Desktop MAX rate button toggles descending');
 // Also verify external data MAX rate sort button exists and sorts cleanly
 await page.locator('[data-community-mode=chunirec]').click();
 await page.waitForSelector('#externalTableWrap [data-external-sort="rate_max"]');
 await page.locator('#externalTableWrap [data-external-sort="rate_max"]').click();
 assert.equal(await page.evaluate(()=>externalSort108),'rate_max');
 await page.locator('[data-community-mode=local]').click();
 await page.waitForSelector('#communityResult [data-sample-chart="3:3"]');
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+'px page overflow');
  if(width<1024){
   // A resize can redraw the list: measure the row that stays.
   await page.waitForFunction(()=>document.querySelector('#communityResult [data-sample-chart="3:3"] .sample-rank-item')?.getBoundingClientRect().width>0);
   await page.waitForTimeout(150);
   const cells=await firstChart.locator('.sample-cumulative-grades').evaluate(grid=>{
    const rects=[...grid.children].map(cell=>cell.getBoundingClientRect()).filter(rect=>rect.width>0);
    return {total:rects.length,columns:new Set(rects.map(rect=>rect.x)).size,rows:new Set(rects.map(rect=>rect.y)).size};
   });
   assert.deepEqual(cells,{total:9,columns:3,rows:3},width+'px mobile sample grid');
  }
 }
 await page.locator('[data-community-mode=chunirec]').click();
 await page.locator('#externalExport108').waitFor();
 for(const [width,height] of [[320,568],[375,812],[390,844]]){
  await page.setViewportSize({width,height});
  const exportAlign=await page.locator('#externalExport108').evaluate(el=>({marginLeft:getComputedStyle(el).marginLeft,hidden:el.hidden}));
  assert.equal(exportAlign.hidden,false,width+'px 导出样本 CSV must be visible');
  assert.equal(exportAlign.marginLeft,'0px',width+'px 导出样本 CSV must keep margin-left 0, got '+exportAlign.marginLeft);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS community: cumulative MAX through S, exact rate ordering, 3×3 mobile cells, and source-specific external statistics.');
}finally{
 await browser.close();
 await server.close();
}
