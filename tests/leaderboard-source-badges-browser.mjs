import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const headers={Origin:server.url},db=server.DB;
const screenshotDir=process.env.SCREENSHOT_DIR||'';
if(screenshotDir)fs.mkdirSync(screenshotDir,{recursive:true});

const EXPECTED_LABELS={
 lxns:'落雪',
 fish:'水鱼',
 direct:'直连',
 rinnet:'RinNET',
 shironet:'ShiroNet',
 munet:'MuNET',
 json:'文件导入',
 csv:'文件导入'
};

const FIXTURES=[
 {username:'lbsrc_lxns',name:'LXNS_PLAYER',provider:'lxns',mode:'oauth',friendCode:'100000000001',score:1009950,op:116400,rating:17.25,board:'rainbow',charLevel:92,charName:'雪代巴'},
 {username:'lbsrc_direct',name:'DIRECT_HERO',provider:'direct',mode:'direct',friendCode:'100000000002',score:1009800,op:114800,rating:17.05,board:'platina',charLevel:78,charName:'美嶋はるな'},
 {username:'lbsrc_fish',name:'FISH_RUNNER',provider:'fish',mode:'fish',friendCode:'fish_runner_01',score:1009500,op:111200,rating:16.75,board:'gold',charLevel:null,charName:null},
 {username:'lbsrc_rinnet',name:'RINNET_ACE',provider:'rinnet',mode:'rinnet',friendCode:'30000000000000000001',score:1009200,op:null,rating:16.90,board:'none',charLevel:64,charName:'雪代巴'},
 {username:'lbsrc_shironet',name:'SHIRONET_STAR',provider:'shironet',mode:'shironet',friendCode:'30000000000000000002',score:1009000,op:null,rating:16.60,board:'none',charLevel:50,charName:'雪代巴'},
 {username:'lbsrc_munet',name:'MUNET_NOVA',provider:'munet',mode:'munet',friendCode:'mu-1407408790',score:1008800,op:null,rating:17.19,board:'none',charLevel:43,charName:'雪代巴'},
 {username:'lbsrc_json',name:'JSON_EXPORTER',provider:'json',mode:'json',friendCode:'json-seed-01',score:1008600,op:null,rating:16.30,board:'silver',charLevel:null,charName:null,anonymous:true},
 {username:'lbsrc_csv',name:'CSV_UPLOADER',provider:'csv',mode:'csv',friendCode:'csv-seed-01',score:1008100,op:null,rating:15.90,board:'none',charLevel:null,charName:null}
];

async function seedPlayer(context,item,idx){
 const reg=await context.request.post(server.url+'/api/auth/register',{headers,data:{username:item.username,password:'local-lb-source-pass'}});
 assert.equal(reg.status(),201,await reg.text());
 const {user}=await reg.json();
 const now=Date.now()-idx*1000;
 const sourceId=`src-${item.provider}-${idx}`;
 const player={
  name:item.name,
  friend_code:item.friendCode,
  level:54+idx,
  reborn_count:item.provider==='direct'?6:2,
  rating:item.rating,
  rating_possession:item.board,
  ...(item.charLevel!=null?{character:{id:10,name:item.charName,level:item.charLevel},characterId:10,characterName:item.charName,characterLevel:item.charLevel}:{})
 };
 const scores=[{id:2652,level_index:3,score:item.score,full_combo:'alljustice'}];
 const record={player,scores,meta:{version:24500},scoreCount:1};
 const summary={
  player,
  ...(item.op!=null?{cnOp:item.op,cnOpMax:117483,cnRating:item.rating}:{}),
  partial:false,
  scoreCount:1
 };
 await db.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
  .bind(sourceId,user.id,item.provider,item.mode,item.friendCode,'',JSON.stringify(record),JSON.stringify({board:item.board}),JSON.stringify(summary),now).run();
 await db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId,user.id).run();
 await db.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,?,'alljustice')").bind(sourceId,item.score).run();
 await db.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(sourceId,now).run();
 if(item.anonymous){
  await db.prepare('UPDATE users SET preferences_json=? WHERE id=?')
   .bind(JSON.stringify({leaderboard:{mode:'anonymous',hideLevel:false}}),user.id).run();
 }
 return {user,sourceId};
}

async function getBoard(context,query){
 const res=await context.request.get(server.url+'/api/leaderboard?'+query);
 assert.equal(res.status(),200,await res.text());
 return res.json();
}

try{
 const ownerCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const seedCtx=await browser.newContext();
 for(let i=0;i<FIXTURES.length;i++){
  const item=FIXTURES[i];
  if(item.provider==='direct'){
   await seedPlayer(ownerCtx,item,i);
  }else{
   await seedPlayer(seedCtx,item,i);
   await seedCtx.request.post(server.url+'/api/auth/logout',{headers,data:{}});
  }
 }

 // 1. API contract across all 5 boards
 const opBoard=await getBoard(ownerCtx,'type=op');
 assert.deepEqual(opBoard.rows.map(r=>r.sourceOrigin),['lxns','direct','fish']);
 assert.equal(opBoard.myStatus.entry.sourceOrigin,'direct');

 const opPctBoard=await getBoard(ownerCtx,'type=op&sort=pct');
 assert.deepEqual(opPctBoard.rows.map(r=>r.sourceOrigin),['lxns','direct','fish']);
 assert.equal(opPctBoard.myStatus.entry.sourceOrigin,'direct');

 const ratingBoard=await getBoard(ownerCtx,'type=rating');
 assert.deepEqual(ratingBoard.rows.map(r=>r.sourceOrigin),['lxns','direct','fish']);
 assert.equal(ratingBoard.myStatus.entry.sourceOrigin,'direct');

 const charBoard=await getBoard(ownerCtx,'type=character');
 assert.deepEqual(charBoard.rows.map(r=>r.sourceOrigin),['lxns','direct']);
 assert.equal(charBoard.myStatus.entry.sourceOrigin,'direct');

 const songBoard=await getBoard(ownerCtx,'type=song&songId=2652&difficulty=3');
 assert.deepEqual(songBoard.rows.map(r=>r.sourceOrigin),['lxns','direct','fish','rinnet','shironet','munet','json','csv']);
 assert.equal(songBoard.myStatus.entry.sourceOrigin,'direct');
 const anonRow=songBoard.rows.find(r=>r.sourceOrigin==='json');
 assert.ok(anonRow&&anonRow.name.includes('【匿名】'),'anonymous row keeps sourceOrigin while hiding identity');
 assert.ok(!('level' in anonRow)&&!('trophy' in anonRow)&&!('userId' in anonRow));

 // 2. UI rendering across tabs, themes, and 6 viewports
 const errors=[];
 const page=await ownerCtx.newPage();
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('body:not(.app-loading)',{timeout:15000});
 await page.locator('[data-tab="leaderboard"]').first().click();
 await page.waitForSelector('.lb-row107 .lb-prov-pill107',{timeout:15000});

 const readVisibleBadges=()=>page.evaluate(()=>({
  myBadge:document.querySelector('.lb-my-banner107 .lb-prov-pill107')?.textContent?.trim()||null,
  rows:[...document.querySelectorAll('.lb-row107')].map(el=>({
   source:el.querySelector('.lb-prov-pill107')?.getAttribute('data-lb-source')||null,
   label:el.querySelector('.lb-prov-pill107')?.textContent?.trim()||null
  }))
 }));

 // OP tab
 let snap=await readVisibleBadges();
 assert.equal(snap.myBadge,'直连');
 assert.deepEqual(snap.rows,[
  {source:'lxns',label:'落雪'},
  {source:'direct',label:'直连'},
  {source:'fish',label:'水鱼'}
 ]);

 // Rating tab
 await page.locator('.lb-tabs107 [data-lb-type="rating"]').click();
 await page.waitForSelector('.lb-tabs107 [data-lb-type="rating"][aria-selected="true"]');
 await page.waitForFunction(()=>document.querySelectorAll('.lb-row107 .lb-prov-pill107').length===3);
 snap=await readVisibleBadges();
 assert.equal(snap.myBadge,'直连');
 assert.deepEqual(snap.rows.map(r=>r.label),['落雪','直连','水鱼']);

 // Character tab
 await page.locator('.lb-tabs107 [data-lb-type="character"]').click();
 await page.waitForSelector('.lb-tabs107 [data-lb-type="character"][aria-selected="true"]');
 await page.waitForFunction(()=>document.querySelectorAll('.lb-character-row130 .lb-prov-pill107').length===2);
 snap=await readVisibleBadges();
 assert.equal(snap.myBadge,'直连');
 assert.deepEqual(snap.rows,[
  {source:'lxns',label:'落雪'},
  {source:'direct',label:'直连'}
 ]);

 // Song tab (all 8 sources!)
 await page.locator('.lb-tabs107 [data-lb-type="song"]').click();
 await page.waitForSelector('.lb-tabs107 [data-lb-type="song"][aria-selected="true"]');
 await page.waitForFunction(()=>document.querySelectorAll('.lb-row107 .lb-prov-pill107').length===8);
 snap=await readVisibleBadges();
 assert.equal(snap.myBadge,'直连');
 for(const [key,label] of Object.entries(EXPECTED_LABELS)){
  assert.ok(snap.rows.some(r=>r.source===key&&r.label===label),`missing ${key} -> ${label}`);
 }

 if(screenshotDir){
  await page.locator('.lb-container107').screenshot({path:path.join(screenshotDir,'01_song_desktop_1440_light.png')});
 }

 // Dark themes verify distinct per-provider backgrounds (not monochrome)
 await page.evaluate(()=>{
  document.body.setAttribute('data-art-theme','paradiselost');
  document.documentElement.removeAttribute('data-ui-style');
  document.body.removeAttribute('data-ui-style');
 });
 const paradiseColors=await page.evaluate(()=>({
  rinnetBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-rinnet')).backgroundColor,
  shironetBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-shironet')).backgroundColor,
  lxnsBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-lxns')).backgroundColor
 }));
 assert.notEqual(paradiseColors.rinnetBg,paradiseColors.shironetBg,'paradiselost badges should stay color-coded');
 assert.notEqual(paradiseColors.rinnetBg,paradiseColors.lxnsBg,'paradiselost rainbow board keeps light badge vs dark board-none badge');
 if(screenshotDir){
  await page.locator('.lb-container107').screenshot({path:path.join(screenshotDir,'02_song_desktop_1440_paradiselost.png')});
 }

 await page.evaluate(()=>{
  document.documentElement.setAttribute('data-ui-style','clean');
  document.documentElement.setAttribute('data-clean-scheme','dark');
  document.body.setAttribute('data-ui-style','clean');
 });
 const cleanDarkColors=await page.evaluate(()=>({
  lxnsBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-lxns')).backgroundColor,
  directBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-direct')).backgroundColor,
  rinnetBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-rinnet')).backgroundColor,
  shironetBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-shironet')).backgroundColor,
  munetBg:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-munet')).backgroundColor,
  shadow:getComputedStyle(document.querySelector('.lb-prov-pill107.prov-direct')).textShadow
 }));
 assert.equal(new Set([cleanDarkColors.lxnsBg,cleanDarkColors.directBg,cleanDarkColors.rinnetBg,cleanDarkColors.shironetBg,cleanDarkColors.munetBg]).size,5,'clean-dark badges should have distinct colors');
 assert.equal(cleanDarkColors.shadow,'none','clean-dark badges should not inherit dark text-shadow');
 if(screenshotDir){
  await page.locator('.lb-container107').screenshot({path:path.join(screenshotDir,'03_song_desktop_1440_cleandark.png')});
 }

 // Reset to default light art theme for viewport geometry checks
 await page.evaluate(()=>{
  document.documentElement.removeAttribute('data-ui-style');
  document.documentElement.removeAttribute('data-clean-scheme');
  document.body.removeAttribute('data-ui-style');
  document.body.setAttribute('data-art-theme','xvx');
 });

 const VIEWPORTS=[
  {width:320,height:568},
  {width:375,height:812},
  {width:812,height:375},
  {width:768,height:1024},
  {width:1024,height:768},
  {width:1440,height:900}
 ];
 for(const vp of VIEWPORTS){
  await page.setViewportSize(vp);
  await page.waitForTimeout(80);
  const geom=await page.evaluate(()=>{
   const overflow=document.documentElement.scrollWidth-window.innerWidth;
   const issues=[];
   for(const row of document.querySelectorAll('.lb-row107')){
    const rRect=row.getBoundingClientRect();
    const info=row.querySelector('.lb-player-info107');
    const iRect=info.getBoundingClientRect();
    const pill=row.querySelector('.lb-prov-pill107');
    const metric=row.querySelector('.lb-row-metric107');
    if(!pill){issues.push('missing pill');continue;}
    const pRect=pill.getBoundingClientRect();
    const mRect=metric.getBoundingClientRect();
    if(pRect.width<=0||pRect.height<=0)issues.push('invisible pill');
    if(pRect.right>iRect.right+1)issues.push(`pill clips info (${pRect.right.toFixed(1)}>${iRect.right.toFixed(1)})`);
    if(pRect.right>mRect.left+1)issues.push(`pill overlaps metric (${pRect.right.toFixed(1)}>${mRect.left.toFixed(1)})`);
    const lv=row.querySelector('.lb-lv-tag107');
    if(lv){
     const lRect=lv.getBoundingClientRect();
     if(lRect.right>iRect.right+1)issues.push(`level clips info (${lRect.right.toFixed(1)}>${iRect.right.toFixed(1)})`);
     if(lRect.right>mRect.left+1)issues.push(`level overlaps metric (${lRect.right.toFixed(1)}>${mRect.left.toFixed(1)})`);
    }
    if(rRect.right>window.innerWidth+1)issues.push(`row overflows viewport`);
   }
   const myBanner=document.querySelector('.lb-my-banner107.is-ranked');
   if(myBanner){
    const pill=myBanner.querySelector('.lb-prov-pill107');
    const ident=myBanner.querySelector('.lb-my-ident107');
    if(!pill)issues.push('missing my banner pill');
    else if(pill.getBoundingClientRect().right>ident.getBoundingClientRect().right+1)issues.push('my banner pill clips ident');
   }
   return {overflow,issues};
  });
  assert.ok(geom.overflow<=1,`viewport ${vp.width}x${vp.height} horizontal overflow=${geom.overflow}`);
  assert.deepEqual(geom.issues,[],`viewport ${vp.width}x${vp.height} geometry issues: ${geom.issues.join('; ')}`);
  if(screenshotDir&&(vp.width===320||vp.width===375)){
   await page.locator('.lb-container107').screenshot({path:path.join(screenshotDir,`04_song_mobile_${vp.width}.png`)});
  }
 }

 // Verify bind dialog no longer exposes the ShiroNet external link
 const shiroLinks=await page.locator('.bind-sites93 a[href*="shiroaura"], .bind-sites93 a:has-text("ShiroNet")').count();
 assert.equal(shiroLinks,0,'ShiroNet external link should be removed from bind dialog');

 assert.deepEqual(errors,[],'unexpected browser pageerror');
 console.log('leaderboard-source-badges-browser: PASS (all 5 boards, 8 providers, 3 themes, 6 viewports)');
}finally{
 await browser.close();
 await server.close();
}
