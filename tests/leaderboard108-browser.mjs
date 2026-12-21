import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const headers={Origin:server.url},db=server.DB;
const avatarData='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGP4DwQACfsD/QRLQssAAAAASUVORK5CYII=';

async function seedRanked(context,username,name,score,op,rating){
 const reg=await context.request.post(server.url+'/api/auth/register',{headers,data:{username,password:'local-fixture-108-only'}});
 assert.equal(reg.status(),201,await reg.text());
 const {user}=await reg.json(),id=username.replaceAll('_','-')+'-source',now=Date.now();
 const player={name,friend_code:'123456789012',level:54,reborn_count:6,rating,rating_possession:'silver',trophy:{name:'PRIVATE TROPHY'}};
 const scores=[{id:2652,level_index:3,score,full_combo:'alljustice'}];
 const record={player,scores,meta:{version:24500},scoreCount:1};
 const summary={player,cnOp:op,cnOpMax:117483,cnRating:rating,partial:false,scoreCount:1};
 await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'lxns','oauth',?,'',?,?,?,?)")
  .bind(id,user.id,username,JSON.stringify(record),JSON.stringify({avatarData}),JSON.stringify(summary),now).run();
 await db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id,user.id).run();
 await db.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,?,'alljustice')").bind(id,score).run();
 await db.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(id,now).run();
 return {id,user};
}

async function readBoard(context,type){
 const response=await context.request.get(server.url+'/api/leaderboard?type='+type+'&songId=2652&difficulty=3');
 assert.equal(response.status(),200,await response.text());
 assert.match(response.headers()['cache-control'],/private.*no-store/);
 assert.equal(response.headers().vary,'Cookie');
 return response.json();
}

function checkOnlyScore(board){
 for(const row of [...board.rows,...(board.myStatus.entry?[board.myStatus.entry]:[])]){
  assert.ok(!('provider' in row));
  if(board.type==='song')assert.ok(Number.isInteger(row.score)&&!('rating' in row)&&!('chartRating' in row));
  if(board.type==='rating')assert.ok(Number.isFinite(row.rating)&&!('op' in row)&&!('opPct' in row));
  if(board.type==='op')assert.ok(Number.isFinite(row.op)&&Number.isFinite(row.opPct)&&!('rating' in row));
 }
}

try{
 const owner=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});
 const spectator=await browser.newContext();
 const main=await seedRanked(owner,'privacy108_owner','PRIVATE OWNER',1009900,115000,17.12);
 const stored=await owner.request.put(server.url+'/api/sources/'+main.id+'/trophies',{
  headers,data:{trophies:[{name:'全正义【ULT】· 浏览器称号',color:'ultima'}]}
 });
 assert.equal(stored.status(),200,await stored.text());
 await seedRanked(spectator,'privacy108_second','OTHER PLAYER',1008800,112000,16.80);
 await spectator.request.post(server.url+'/api/auth/logout',{headers,data:{}});
 const publicBoard=await readBoard(spectator,'op');
 assert.equal(publicBoard.myStatus.status,'guest');
 assert.equal(publicBoard.rows[0].name,'PRIVATE OWNER');
 assert.equal(publicBoard.rows[0].rebornCount,6);
 checkOnlyScore(publicBoard);
 const oldAvatar=publicBoard.rows[0].avatar;
 assert.match(oldAvatar,/^\/api\/leaderboard\/avatar\//);
 assert.equal((await spectator.request.get(server.url+oldAvatar)).status(),200);
 const initialSnapshot=publicBoard.refreshedAt;

 const errors=[];
 const page=await owner.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.sourceId&&!queryBusy);
 const badge=page.locator('.profile-level.player-level-badge[aria-label="玩家等级 654"]');
 await badge.waitFor();
 assert.deepEqual(await badge.evaluate(el=>[...el.children].map(part=>part.textContent)),['Lv.','6','54']);
 // The source refresh can replace the profile between locating the element and reading its style.
 await page.waitForFunction(()=>document.querySelector('#profilePage .profile-bottom')?.isConnected);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#profilePage .profile-bottom')).borderTopWidth),'0px');
 await page.getByRole('button',{name:'显示好友码',exact:true}).click();
 await page.getByRole('button',{name:'隐藏等级',exact:true}).click();
 await page.getByRole('button',{name:'显示等级',exact:true}).waitFor();
 assert.equal(await badge.count(),0);
 assert.equal(await page.locator('#homeFriendCodeText').innerText(),'123456789012');
 for(const type of ['op','rating','song']){
  const row=(await readBoard(spectator,type)).rows[0];
  assert.ok(!('level' in row)&&!('rebornCount' in row),type+' quick privacy');
 }
 await page.reload();
 await page.getByRole('button',{name:'显示等级',exact:true}).click();
 await badge.waitFor();
 assert.equal((await readBoard(spectator,'op')).rows[0].level,54);

 await page.locator('#editProfile').click();
 assert.equal(await page.getByRole('button',{name:'导入已获得称号'}).count(),0);
 assert.equal(await page.locator('#profileEditor input[accept*=".html"]').count(),0);
 const importedTitle=page.locator('#equippedTrophy optgroup[label="全正义【ULT】"] option');
 // v238: owned titles load when the 更换称号 drawer opens.
 await page.locator('#toggleTrophyPicker238').click();
 await importedTitle.waitFor({state:'attached'});
 await page.locator('#equippedTrophy').selectOption(await importedTitle.getAttribute('value'));
 await page.locator('#profileHideLevel').check();
 await page.locator('#saveProfile').click();
 await page.waitForFunction(()=>!document.getElementById('profileEditor').open||document.getElementById('profileSaveError').textContent);
 assert.equal(await page.locator('#profileSaveError').textContent(),'');
 assert.match(await page.locator('#profilePage .title-justice-ult109').innerText(),/浏览器称号/);
 assert.equal(await page.locator('#profilePage .player-level-badge').count(),0);
 assert.ok(!('level' in (await readBoard(spectator,'op')).rows[0]));

 await page.locator('[data-tab=leaderboard]').click();
 await page.locator('.lb-row107').first().waitFor();
 checkOnlyScore(await readBoard(owner,'op'));
 assert.doesNotMatch(await page.locator('.lb-row-metric107').first().innerText(),/\bRT\b/);
 assert.doesNotMatch(await page.locator('.lb-my-metric107').innerText(),/\bRT\b/);
 await page.locator('#openLeaderboardSettings').click();
 await page.locator('#leaderboardSettings label:has(input[value=anonymous])').click();/* v164 segmented control */
 for(const theme of ['xvx','mate']){
  await page.evaluate(theme=>{document.body.dataset.artTheme=theme;},theme);
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:900});
   const dialog=page.getByRole('dialog',{name:'上榜设置'});
   assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),theme+' '+width+' px modal overflow');
   const close=await dialog.getByRole('button',{name:'关闭',exact:true}).boundingBox();
   const title=await dialog.getByRole('heading',{name:'上榜设置'}).boundingBox();
   assert.ok(close.width<=72&&close.height<=44);
   assert.ok(title.x+title.width<=close.x&&title.height<=32);
  }
 }
 await page.evaluate(()=>{document.body.dataset.artTheme='xvx';});
 await page.setViewportSize({width:390,height:900});
 assert.equal(await page.locator('.leaderboard-anon-preview strong').innerText(),'大肥鹅【匿名】');
 await page.locator('[data-random-rank-avatar]').click();
 await page.waitForFunction(()=>document.querySelector('.leaderboard-anon-preview strong').textContent!=='大肥鹅【匿名】');
 await page.locator('[data-pick-rank-avatar]').click();
 await page.locator('#avatarLibrarySearch').fill('大肥鹅');
 await page.locator('[data-choose-avatar="avatar-blue-whale-reference"]').click();
 await page.locator('#leaderboardSettings button[type=submit]').click();
 await page.waitForFunction(()=>!document.getElementById('leaderboardSettings').open);

 for(const type of ['op','rating','song']){
  const board=await readBoard(spectator,type);
  checkOnlyScore(board);
  const row=board.rows[0];
  assert.equal(row.name,'大肥鹅【匿名】');
  assert.equal(row.avatar,'/theme/avatar-blue-whale-reference?head=1');
  assert.equal(row.board,'silver');
  assert.ok(!('level' in row)&&!('rebornCount' in row)&&!('trophy' in row)&&!('userId' in row));
  assert.equal((await readBoard(owner,type)).myStatus.entry.name,'大肥鹅【匿名】');
 }
 assert.equal((await readBoard(spectator,'op')).refreshedAt,initialSnapshot);
 assert.equal((await spectator.request.get(server.url+oldAvatar)).status(),404);

 await page.locator('#openLeaderboardSettings').click();
 await page.locator('#leaderboardSettings label:has(input[value=off])').click();
 await page.locator('#leaderboardSettings button[type=submit]').click();
 await page.waitForFunction(()=>!document.getElementById('leaderboardSettings').open);
 for(const type of ['op','rating','song']){
  const board=await readBoard(owner,type);
  assert.equal(board.rows.length,1);
  assert.equal(board.totalEligible,1);
  assert.equal(board.rows[0].name,'OTHER PLAYER');
  assert.equal(board.rows[0].rank,1);
  assert.equal(board.myStatus.status,'opted_out');
 }
 assert.equal((await readBoard(spectator,'op')).myStatus.status,'guest');
 const prefs=await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(main.user.id).first();
 assert.equal(JSON.parse(prefs.preferences_json).leaderboard.hideLevel,true);
 assert.deepEqual(errors,[]);
 console.log('PASS leaderboard: star order, quick level privacy, retained titles, modal widths, anonymization, opt-out, session isolation, and published metrics.');
}finally{
 await browser.close();
 await server.close();
}
