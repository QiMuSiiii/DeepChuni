import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';
import {adminLeaderboardSnapshot115} from '../worker/index.js';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const now=Date.now();
 const fixtures=[
  {name:'Total leader',op:112000,opMax:115000,synced:{board:'rainbow',op:110500,opPct:90}},
  {name:'Synced pct leader',op:115000,opMax:115100,synced:{board:'silver',op:110000,opPct:98.5},provider:'direct'},
  {name:'Computed fallback',op:50000,opMax:100000}
 ];
 for(const [i,f] of fixtures.entries()){
  const friendCode='10600010810'+i;
  await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
   .bind(f.name,f.name,f.name,'test','test',now,friendCode).run();
  const player={name:f.name,rating:17,rating_possession:'gold',characterLevel:80+i,characterId:4600,characterName:'Equipped'};
  const summary={player,cnOp:f.op,cnOpMax:f.opMax,cnOpMaxBase:f.opMax,cnRating:17,partial:false,earnedBoard:'gold'};
  if(f.synced)summary.synced={...f.synced,at:'2026/12/11 12:00'};
  const provider=f.provider||'lxns';
  await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,synced_at) VALUES(?,?,?,?,?,'',?,?,?,?)")
   .bind(friendCode,f.name,provider,provider==='direct'?'direct':'oauth',friendCode,JSON.stringify({player,scores:[]}),JSON.stringify(summary),JSON.stringify({board:'none'}),now).run();
  await server.DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,1009500,'alljustice')")
   .bind(friendCode).run();
 }
 // The admin view can create the shared snapshot before the public route.
 const admin=await adminLeaderboardSnapshot115('op',server.env);
 assert.equal(admin.rows[0].playerName,'Total leader');
 assert.equal(admin.rows[0].board,'rainbow');
 assert.equal(admin.rows[0].computedOp,112000);
 const context=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 const url=server.url+'/api/leaderboard?type=op';
 const total=await (await context.request.get(url)).json();
 const percent=await (await context.request.get(url+'&sort=pct')).json();
 assert.equal(total.sort,'op');
 assert.equal(percent.sort,'pct');
 assert.equal(total.rows[0].name,'Total leader');
 assert.equal(total.rows[0].op,110500);
 assert.equal(total.rows[0].board,'rainbow');
 assert.equal(percent.rows[0].name,'Synced pct leader');
 assert.ok(percent.rows.findIndex(r=>r.name==='Synced pct leader')<percent.rows.findIndex(r=>r.name==='Total leader'));
 const totalLeader=percent.rows.find(r=>r.name==='Total leader');
 const syncedLeader=percent.rows.find(r=>r.name==='Synced pct leader');
 const fallback=percent.rows.find(r=>r.name==='Computed fallback');
 assert.equal(syncedLeader.rankOpPct,98.5);
 assert.equal(syncedLeader.rankOpPctSource,'synced');
 assert.equal(syncedLeader.board,'silver');
 assert.equal(totalLeader.rankOpPct,90);
 assert.equal(totalLeader.rankOpPctSource,'synced');
 assert.equal(fallback.rankOpPctSource,'computed');
 assert.equal(fallback.rankOpPct,fallback.opPct);
 assert.match(percent.rows[0].avatar,/\?head=1$/);
 for(const type of ['rating','character','song']){
  const board=await (await context.request.get(server.url+'/api/leaderboard?type='+type)).json();
  assert.equal(board.rows.find(r=>r.name==='Total leader')?.board,'rainbow',type);
  assert.equal(board.rows.find(r=>r.name==='Synced pct leader')?.board,'silver',type);
 }

 const page=await context.newPage();
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
 await page.evaluate(()=>{localStorage.setItem('chuni-art-theme','air');applyVisualTheme();});
 await page.waitForFunction(()=>document.body.dataset.artTheme==='air');
 await page.locator('[data-tab=leaderboard]').click();
 const first=page.locator('.lb-row107').first();
 await first.getByText('Total leader',{exact:true}).waitFor();
 assert.match(await first.getAttribute('class'),/\bboard-rainbow\b/);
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
  const geometry=await page.locator('#lbOpSort276').evaluate(el=>{
   const tag=el.parentElement.querySelector('.lb-refresh-tag108'),select=el.getBoundingClientRect(),label=tag.getBoundingClientRect();
   return {
    aligned:Math.abs(select.top-label.top)<1&&Math.abs(select.height-label.height)<1,
    selectFits:select.right<=innerWidth&&select.left>=label.right,
    textFits:tag.scrollWidth<=tag.clientWidth+1,
    pageFits:document.documentElement.scrollWidth<=innerWidth+1,
   };
  });
  assert.deepEqual(geometry,{aligned:true,selectFits:true,textFits:true,pageFits:true},`${width}×${height} leaderboard`);
 }
 await page.locator('#lbOpSort276').selectOption('op');
 await first.getByText('Total leader',{exact:true}).waitFor();
 console.log('PASS v281 synced OP rankings, shared snapshots, board display and aligned sorter at six viewport sizes.');
}finally{
 await browser.close();
 await server.close();
}
