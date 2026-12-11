import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const now=Date.now();
 for(const [name,op,opMax,friendCode] of [['Total leader',115000,117483,'106000108001'],['Percentage leader',112000,112500,'106000108002']]){
  await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
   .bind(name,name,name,'test','test',now,friendCode).run();
  const player={name,rating:17};
  const summary={player,cnOp:op,cnOpMax:opMax,cnOpMaxBase:112500,cnRating:17,partial:false};
  await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at) VALUES(?,?,'lxns','oauth',?,'',?,?,?)")
   .bind(friendCode,name,friendCode,JSON.stringify({player,scores:[]}),JSON.stringify(summary),now).run();
 }
 const context=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 const url=server.url+'/api/leaderboard?type=op';
 const total=await (await context.request.get(url)).json();
 const percent=await (await context.request.get(url+'&sort=pct')).json();
 assert.equal(total.sort,'op');
 assert.equal(total.rows[0].name,'Total leader');
 assert.equal(percent.sort,'pct');
 assert.equal(percent.rows[0].name,'Percentage leader');
 assert.ok(percent.rows[0].rankOpPct>percent.rows[1].rankOpPct);
 assert.equal((await (await context.request.get(url)).json()).rows[0].name,'Total leader');
 assert.match(percent.rows[0].avatar,/\?head=1$/);

 const page=await context.newPage();
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=leaderboard]').click();
 const first=page.locator('.lb-row107').first();
 await first.getByText('Total leader',{exact:true}).waitFor();
 await page.locator('#lbOpSort276').selectOption('pct');
 await first.getByText('Percentage leader',{exact:true}).waitFor();
 const metric=first.locator('.lb-main-val107');
 await metric.waitFor({state:'visible'});
 assert.equal(await metric.textContent(),percent.rows[0].rankOpPct.toFixed(2)+'%');
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  const picker=page.locator('#lbOpSort276');
  await picker.scrollIntoViewIfNeeded();
  const geometry=await picker.evaluate(el=>({
   selectFits:el.getBoundingClientRect().right<=innerWidth&&el.getBoundingClientRect().bottom<=innerHeight+1,
   pageFits:document.documentElement.scrollWidth<=innerWidth+1,
  }));
  assert.deepEqual(geometry,{selectFits:true,pageFits:true},`${width}×${height} leaderboard`);
 }
 await page.locator('#lbOpSort276').selectOption('op');
 await first.getByText('Total leader',{exact:true}).waitFor();
 console.log('PASS v276 OP sort: independent rankings, avatars and six viewports.');
}finally{
 await browser.close();
 await server.close();
}
