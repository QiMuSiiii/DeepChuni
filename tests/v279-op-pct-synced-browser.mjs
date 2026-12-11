import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const now=Date.now();
 const fixtures=[
  {name:'Total leader',op:115000,opMax:115000,synced:{op:110000,opPct:90}},
  {name:'Synced pct leader',op:112000,opMax:112500,synced:{op:110500,opPct:98.5}},
  {name:'Computed fallback',op:50000,opMax:100000}
 ];
 for(const [i,f] of fixtures.entries()){
  const friendCode='10600010810'+i;
  await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
   .bind(f.name,f.name,f.name,'test','test',now,friendCode).run();
  const player={name:f.name,rating:17};
  const summary={player,cnOp:f.op,cnOpMax:f.opMax,cnOpMaxBase:f.opMax,cnRating:17,partial:false};
  if(f.synced)summary.synced={board:'gold',op:f.synced.op,opPct:f.synced.opPct,at:'2026/12/11 12:00'};
  await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at) VALUES(?,?,'lxns','oauth',?,'',?,?,?)")
   .bind(friendCode,f.name,friendCode,JSON.stringify({player,scores:[]}),JSON.stringify(summary),now).run();
 }
 const context=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 const url=server.url+'/api/leaderboard?type=op';
 const total=await (await context.request.get(url)).json();
 const percent=await (await context.request.get(url+'&sort=pct')).json();
 assert.equal(total.sort,'op');
 assert.equal(percent.sort,'pct');
 assert.equal(total.rows[0].name,'Total leader');
 assert.equal(percent.rows[0].name,'Synced pct leader');
 assert.ok(percent.rows.findIndex(r=>r.name==='Synced pct leader')<percent.rows.findIndex(r=>r.name==='Total leader'),'synced percentage leader ranks above the computed-total leader');
 const totalLeader=percent.rows.find(r=>r.name==='Total leader');
 const syncedLeader=percent.rows.find(r=>r.name==='Synced pct leader');
 const fallback=percent.rows.find(r=>r.name==='Computed fallback');
 assert.equal(syncedLeader.rankOpPct,98.5);
 assert.equal(syncedLeader.rankOpPctSource,'synced');
 assert.equal(totalLeader.rankOpPct,90);
 assert.equal(totalLeader.rankOpPctSource,'synced');
 assert.equal(fallback.rankOpPctSource,'computed');
 assert.equal(fallback.rankOpPct,fallback.opPct);
 assert.match(percent.rows[0].avatar,/\?head=1$/);

 const page=await context.newPage();
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=leaderboard]').click();
 const first=page.locator('.lb-row107').first();
 await first.getByText('Total leader',{exact:true}).waitFor();
 await page.locator('#lbOpSort276').selectOption('pct');
 await first.getByText('Synced pct leader',{exact:true}).waitFor();
 const metric=first.locator('.lb-main-val107');
 await metric.waitFor({state:'visible'});
 assert.equal(await metric.textContent(),'98.50%');
 const firstMetric=first.locator('.lb-row-metric107');
 assert.equal((await firstMetric.locator('small').textContent()).trim(),'同步 OP%');
 assert.match(await firstMetric.getAttribute('title'),/显示超越之力/);

 const totalRow=page.locator('.lb-row107').filter({hasText:'Total leader'}).first();
 await totalRow.waitFor();
 assert.equal(await totalRow.locator('.lb-main-val107').textContent(),'90.00%');
 assert.equal((await totalRow.locator('.lb-row-metric107 small').textContent()).trim(),'同步 OP%');

 const fallbackRow=page.locator('.lb-row107').filter({hasText:'Computed fallback'}).first();
 await fallbackRow.waitFor();
 assert.equal(await fallbackRow.locator('.lb-main-val107').textContent(),fallback.rankOpPct.toFixed(2)+'%');
 assert.equal((await fallbackRow.locator('.lb-row-metric107 small').textContent()).trim(),'计算 OP%');
 assert.match(await fallbackRow.locator('.lb-row-metric107').getAttribute('title'),/无同步 OP%/);

 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  const geometry=await page.locator('#lbOpSort276').evaluate(el=>({
   selectFits:el.getBoundingClientRect().right<=innerWidth&&el.getBoundingClientRect().bottom<=innerHeight,
   pageFits:document.documentElement.scrollWidth<=innerWidth+1,
  }));
  assert.deepEqual(geometry,{selectFits:true,pageFits:true},`${width}×${height} leaderboard`);
 }
 await page.locator('#lbOpSort276').selectOption('op');
 await first.getByText('Total leader',{exact:true}).waitFor();
 console.log('PASS v279 OP% synced ranking: synced percentages drive the percentage board, computed fallback remains labeled.');
}finally{
 await browser.close();
 await server.close();
}
