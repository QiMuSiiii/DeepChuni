import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const headers={Origin:server.url};
const {version}=JSON.parse(await fs.readFile('VERSION.json','utf8'));
const out='.work/validation/'+version;
try{
 const owner=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const reply=await owner.request.post(server.url+'/api/auth/register',{headers,data:{username:'profile_v130',password:'local-fixture-130-password'}});
 assert.equal(reply.status(),201);
 const {user}=await reply.json();
 const sourceId='profile-v130-source';
 const player={name:'PLAYER DISPLAY NICKNAME',rating:17.51,rating_possession:'gold',class_emblem:{base:2,medal:4},character:{id:480,name:'EQUIPPED CHARACTER',level:107}};
 const scores=[{id:2652,level_index:3,score:1009900,full_combo:'alljustice'}];
 // A one-score fixture cannot prove the full-catalog board requirements.
 const payload={player,scores,partial:true,meta:{version:24500}};
 const summary={player:{...player,characterId:480},cnOp:115000,cnOpMax:117483,cnRating:17.51,partial:true};
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'lxns','oauth',?,'',?,?,?,?)")
  .bind(sourceId,user.id,'13001',JSON.stringify(payload),JSON.stringify({board:'gold',avatar:'avatar-blue-whale-reference',classEmblem:{base:6,medal:6}}),JSON.stringify(summary),Date.now()).run();
 await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId,user.id).run();

 const page=await owner.newPage();
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.sourceId&&!queryBusy);
 await page.locator('#editProfile').click();
 await page.locator('#boardSelect').selectOption('silver');
 assert.match(await page.locator('#boardPreview').getAttribute('class'),/possession-silver/);
 // Ribbons and medals are pictures. What the player has not earned is grey and cannot be picked; the saved choice stays.
 const emblems=(field)=>page.locator(`.pe238-ce-icons [data-ce-field="${field}"]`).evaluateAll(all=>all.map(b=>[b.value,b.disabled,b.getAttribute('aria-pressed')].join()));
 assert.deepEqual(await emblems('base'),['1,false,false','2,false,false','3,true,false','4,true,false','5,true,false','6,false,true']);
 assert.deepEqual(await emblems('medal'),['1,false,false','2,false,false','3,false,false','4,false,false','5,true,false','6,false,true']);
 assert.equal(await page.locator('.pe238-ce-icons img').evaluateAll(all=>all.length),12);
 const worn=()=>page.locator('#classEmblemPreview120 [role=img]').getAttribute('aria-label');
 await page.locator('[data-ce-field=base][value="1"]').click();
 assert.equal(await worn(),'缎带 CLASS Ⅰ · 段位 CLASS ∞');
 await page.locator('[data-ce-field=medal][value="0"]').click();
 assert.equal(await worn(),'缎带 CLASS Ⅰ');
 await page.locator('[data-ce-field=base][value=auto]').click();
 await page.locator('[data-ce-field=medal][value=auto]').click();
 assert.equal(await worn(),'缎带 CLASS Ⅱ · 段位 CLASS Ⅳ');
 assert.equal(await page.locator('[data-ce-field][aria-pressed=true]').count(),2);
 await page.locator('#saveProfile').click();
 await page.waitForFunction(()=>!document.querySelector('#profileEditor').open||document.querySelector('#profileSaveError').textContent);
 assert.equal(await page.locator('#profileSaveError').textContent(),'');
 const source=await (await owner.request.get(server.url+'/api/sources/'+sourceId)).json();
 assert.equal(source.preferences.board,'silver');
 assert.equal(source.preferences.boardManual,true);
 assert.ok(!Object.hasOwn(source.preferences,'classEmblem'));
 await page.reload();
 await page.waitForFunction(()=>current?.sourceId&&!queryBusy);
 assert.equal(await page.evaluate(()=>preferences().board),'silver');
 assert.deepEqual(await page.evaluate(()=>playerClassEmblem120(current.player,preferences())),{base:2,medal:4});

 // A partial profile cannot rank even with an equipped character. Complete the fixture and rebuild.
 assert.deepEqual((await (await owner.request.get(server.url+'/api/leaderboard?type=character')).json()).rows,[]);
 await server.DB.prepare("UPDATE sources SET payload=json_set(payload,'$.partial',json('false')),summary_meta=json_set(summary_meta,'$.partial',json('false')) WHERE id=?").bind(sourceId).run();
 const optIn=await owner.request.patch(server.url+'/api/leaderboard/preferences',{headers,data:{bestAcrossSources:true}});
 assert.equal(optIn.status(),200);
 const characterBoard=await (await owner.request.get(server.url+'/api/leaderboard?type=character')).json();
 assert.deepEqual(characterBoard.rows,[{rank:1,tied:false,isMe:true,board:'gold',name:'PLAYER DISPLAY NICKNAME',sourceOrigin:'lxns',characterName:'EQUIPPED CHARACTER',characterLevel:107,characterAvatar:'/theme/character-480?head=1'}]);
 await page.locator('[data-tab=leaderboard]').click();
 await page.locator('[data-lb-type=character]').click();
 const card=page.locator('.lb-character-row130').first();
 await card.waitFor();
 await card.scrollIntoViewIfNeeded();
 const cardText=await card.textContent();
 assert.match(cardText,/PLAYER DISPLAY NICKNAME/);
 assert.match(cardText,/EQUIPPED CHARACTER/);
 assert.match(cardText,/107/);
 assert.doesNotMatch(cardText,/profile_v130|OVER POWER|Rating/);
 assert.equal(await card.locator('img').getAttribute('src'),'/theme/character-480?head=1');
 assert.equal((await owner.request.get(server.url+'/theme/character-480?head=1')).status(),200);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);

 await page.locator('[data-tab=community]').click();
 const chart=page.locator('#externalTableWrap [data-view-chart]').first();
 await page.waitForFunction(()=>{const el=document.querySelector('#externalTableWrap [data-view-chart]');return !!el&&String(el.innerText||'').trim().length>0;});
 const chartTitle=(await chart.innerText()).trim();
 const url=page.url();
 await chart.click();
 await page.locator('#detailDialog[open]').waitFor();
 assert.equal(await page.locator('#detailTitle').innerText(),chartTitle);
 assert.equal(page.url(),url);

 const guest=await browser.newContext();
 const setPrivacy=async mode=>{
  const response=await owner.request.patch(server.url+'/api/account/leaderboard',{headers,data:{mode,avatarId:'avatar-blue-whale-reference'}});
  assert.equal(response.status(),200);
 };
 const readCharacterBoard=async()=>await (await guest.request.get(server.url+'/api/leaderboard?type=character')).json();
 await setPrivacy('anonymous');
 const masked=(await readCharacterBoard()).rows[0];
 assert.equal(masked.name,'大肥鹅【匿名】');
 assert.equal(masked.board,'gold');
 assert.equal(masked.characterAvatar,'/theme/character-480?head=1');
 assert.equal(masked.characterName,'EQUIPPED CHARACTER');
 await setPrivacy('off');
 assert.deepEqual((await readCharacterBoard()).rows,[]);

 await fs.mkdir(out,{recursive:true});
 await fs.writeFile(out+'/profile-leaderboard-browser.json',JSON.stringify({status:'PASS',board:'silver',emblem:'automatic',characterBoardFields:Object.keys(characterBoard.rows[0]),nativeDetail:true,anonymousName:true,optOut:true},null,2)+'\n');
 console.log('PASS Chrome: lower board, auto emblem, equipped avatar and player nickname, anonymous alias, rank opt-out, and native chart dialog.');
}finally{
 await browser.close();
 await server.close();
}
