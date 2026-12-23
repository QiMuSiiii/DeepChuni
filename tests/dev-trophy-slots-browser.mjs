import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
// 1x1 valid PNG (or small wide 54x6 banner PNG) for asset test
// Build a valid 540x64 PNG via canvas in browser or pre-seeded data URL via collectible asset endpoint
const server=await previewServer({overrides:{DEV_SITE:'1',ENVIRONMENT:'test',ENABLE_DEV_CHALLENGES:'1'}});
const browser=await chromium.launch({channel:'chrome',headless:true});
const headers={Origin:server.url};

// Minimal valid uncompressed PNG builder (540x64 solid RGBA) using Node zlib
import zlib from 'node:zlib';
function makePng(w,h){
 const crcTable=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[n]=c>>>0;}
 const crc32=buf=>{let c=0xffffffff;for(let i=0;i<buf.length;i++)c=crcTable[(c^buf[i])&0xff]^(c>>>8);return (c^0xffffffff)>>>0;};
 const chunk=(type,data)=>{
  const t=Buffer.from(type),len=Buffer.alloc(4);len.writeUInt32BE(data.length,0);
  const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([t,data])),0);
  return Buffer.concat([len,t,data,crc]);
 };
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;
 const row=Buffer.alloc(1+w*4);row[0]=0;
 for(let x=0;x<w;x++){row[1+x*4]=99;row[2+x*4]=102;row[3+x*4]=241;row[4+x*4]=255;}
 const raw=Buffer.concat(Array.from({length:h},()=>row));
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}

try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 const reg=await ctx.request.post(server.url+'/api/auth/register',{headers,data:{username:'dev_ui_slots',password:'dev-ui-pass-123'}});
 assert.equal(reg.status(),201,await reg.text());
 const {user}=await reg.json();
 const now=Date.now();
 // Seed source with 3 equipped game trophies so we can verify mixing game + site trophies
 const gamePay={
  player:{
   name:'SlotMixPlayer',rating:16.9,
   trophy:{id:999501,name:'GamePrimary',color:'rainbow'},
   trophySub1:{id:999502,name:'GameSubOne',color:'gold'},
   trophySub2:{id:999503,name:'GameSubTwo',color:'platina'},
   ownedTrophies:[
    {id:999501,name:'GamePrimary',color:'rainbow'},
    {id:999502,name:'GameSubOne',color:'gold'},
    {id:999503,name:'GameSubTwo',color:'platina'},
    {id:999504,name:'GameExtra',color:'silver'}
   ]
  },
  scores:[{id:2652,level_index:3,score:1009000,full_combo:'alljustice'}],
  meta:{version:24500}
 };
 await server.DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('src-dev-1',?,'lxns','oauth','55443322','',?,'{}',?,?)`)
  .bind(user.id,JSON.stringify(gamePay),JSON.stringify({player:gamePay.player,cnOp:110000,cnOpMax:120000,cnRating:16.9}),now).run();
 await server.DB.prepare(`UPDATE users SET active_source_id='src-dev-1' WHERE id=?`).bind(user.id).run();

 // Trigger collectibles schema + seed 3 owned site trophies (one wide 540x64 image banner + two plate trophies)
 await ctx.request.get(server.url+'/api/collectibles/me');
 const assetId='11111111-1111-4111-8111-111111111111';
 const pngBuf=makePng(540,64);
 // Put banner image in local R2 mock or check if asset endpoint reads R2/DB - wait, let's check asset route or use plate + image check
 // We also insert into dev_collectible_assets and intercept /api/collectibles/asset/* in browser with real 540x64 PNG!
 await server.DB.batch([
  server.DB.prepare(`INSERT INTO dev_collectible_assets(id,mime,width,height,bytes,created_at) VALUES(?,'image/png',540,64,?,?)`).bind(assetId,pngBuf.length,now),
  server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,asset_id,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('prism-first100-1','site_trophy','黑胶首发','【创站纪念】前 100 位注册用户 · 唱片边缘的一圈金线，从数字 100 绕到唱片中心。',?,'platina','holo-prism','epic','event','active',?,?)`).bind(assetId,now,now),
  server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,asset_id,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('st_img','site_trophy','星耀课题王者','【课题专属】一期完赛奖励',?,'rainbow','foil-sweep','legendary','challenge_exclusive','active',?,?)`).bind(assetId,now,now),
  server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('st_egg','site_trophy','隐藏彩蛋大师','【隐藏彩蛋】达成神秘条件','gold','holo-prism','epic','general','active',?,?)`).bind(now,now),
  server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('st_master','site_trophy','理论制霸者','单曲理论达成','platina','none','rare','general','active',?,?)`).bind(now,now),
  server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'prism-first100-1','k0','test',?)`).bind(user.id,now),
  server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'st_img','k1','test',?)`).bind(user.id,now),
  server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'st_egg','k2','test',?)`).bind(user.id,now),
  server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'st_master','k3','test',?)`).bind(user.id,now),
 ]);

 const page=await ctx.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/collectibles/asset/'+assetId+'*',route=>route.fulfill({status:200,contentType:'image/png',body:pngBuf}));

 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&current.sourceId==='src-dev-1'&&!queryBusy,{timeout:15000});
 await page.evaluate(()=>{document.documentElement.dataset.deepchuniDev='1';if(session79)session79.devSite=true;});

 // Open profile editor & trophy picker
 await page.locator('#editProfile').click();
 await page.waitForSelector('#profileEditor[open]');
 await page.locator('#toggleTrophyPicker238').click();
 await page.waitForSelector('#trophyList226 [data-tp-site-pick="st_img"]');

 // Verify unified structure: no #trophySourceBar353, color pill "站内称号" exists, no separate "站内课题" category, challenge trophy classified under map_unlock ("地图与课题")
 assert.equal(await page.locator('#trophySourceBar353').count(),0,'no split source tabs');
 assert.equal(await page.locator('#trophyColorBar226 [data-tp-color="site"]').count(),1,'site trophy color pill present');
 assert.ok((await page.locator('#trophyCatBar226').textContent()).includes('地图与课题'));
 assert.ok(!(await page.locator('#trophyCatBar226').textContent()).includes('站内课题'));

 // Verify pure-code vector site trophy layout (zero raster <img>, crisp <svg>, wide banner proportions, single-line text) across 320 / 375 / 1440
 for(const [w,h] of [[320,568],[375,812],[1440,900]]){
  await page.setViewportSize({width:w,height:h});
  await page.waitForTimeout(100);
  const geom=await page.evaluate(()=>{
   const row=document.querySelector('#trophyList226 [data-tp-site-pick="st_img"]');
   const vinylRow=document.querySelector('#trophyList226 [data-tp-site-pick="prism-first100-1"]');
   const badge=row?.querySelector('.dc-site-trophy.is-code');
   const vBadge=vinylRow?.querySelector('.dc-site-trophy.is-code.theme-vinyl');
   const name=row?.querySelector('.tp226-name');
   const dlg=document.getElementById('profileEditor');
   const bb=badge?.getBoundingClientRect(),vb=vBadge?.getBoundingClientRect(),nb=name?.getBoundingClientRect();
   return {
    imgCount:document.querySelectorAll('#trophyList226 .dc-site-trophy img').length,
    svgCount:badge?.querySelectorAll('svg').length||0,
    vinylSvgCount:vBadge?.querySelectorAll('svg').length||0,
    vinylHas100:Boolean(vBadge?.textContent?.includes('100')),
    badgeW:bb?.width||0,badgeH:bb?.height||0,
    vinylW:vb?.width||0,vinylH:vb?.height||0,
    nameW:nb?.width||0,nameH:nb?.height||0,
    dlgOverflow:dlg?dlg.scrollWidth-dlg.clientWidth:0
   };
  });
  assert.equal(geom.imgCount,0,`site trophies must render in pure code without raster <img> at ${w}px`);
  assert.ok(geom.svgCount>=1,`pure-code site trophy has crisp inline SVG at ${w}px`);
  assert.ok(geom.vinylSvgCount>=3&&geom.vinylHas100,`vinyl site trophy renders bespoke 100 + vinyl SVG at ${w}px`);
  assert.ok(geom.badgeW>=180,`site trophy banner must be wide at ${w}px: ${JSON.stringify(geom)}`);
  const ratio=geom.badgeW/Math.max(1,geom.badgeH);
  assert.ok(ratio>5&&ratio<12,`banner preserves wide arcade aspect ratio: got ${ratio.toFixed(2)}`);
  assert.ok(geom.nameH<=26,`title text stays single-line, not vertical stacked: ${JSON.stringify(geom)}`);
  assert.ok(geom.dlgOverflow<=2,`no horizontal overflow in editor at ${w}x${h}: ${geom.dlgOverflow}`);
 }

 // Scenario 1: Primary = Game (GamePrimary), Sub 1 = Site (prism-first100-1 黑胶首发), Sub 2 = Game (GameSubTwo)
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="1"]').click();
 await page.locator('#trophyList226 [data-tp-site-pick="prism-first100-1"]').click();
 // Live preview must show ALL 3 trophies (2 game + 1 pure-code site trophy)!
 const prevCount1=await page.locator('#trophyPreview108 .trophy-slot297').count();
 assert.equal(prevCount1,3,'live preview renders all 3 mixed slots');
 assert.equal(await page.locator('#trophyPreview108 .dc-site-trophy.is-code.theme-vinyl').count(),1,'live preview renders pure-code vinyl trophy in slot 1');
 assert.equal(await page.locator('#trophyPreview108 .dc-site-trophy img').count(),0,'live preview has zero raster site-trophy <img>');

 // Scenario 3: Close WITHOUT saving -> home page must NOT reflect unsaved draft!
 await page.locator('#profileEditor .dialoghead button').first().click();
 await page.waitForTimeout(100);
 assert.equal(await page.locator('#profilePage .dc-site-trophy').count(),0,'closing without saving discards draft');

 // Re-open, apply Scenario 1 again, and SAVE
 await page.locator('#editProfile').click();
 await page.waitForSelector('#profileEditor[open]');
 await page.locator('#toggleTrophyPicker238').click();
 await page.waitForSelector('#trophyList226 [data-tp-site-pick="prism-first100-1"]');
 await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="1"]').click();
 await page.locator('#trophyList226 [data-tp-site-pick="prism-first100-1"]').click();
 // Try equipping the SAME prism-first100-1 in slot 2 -> must be blocked and show toast!
 await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="2"]').click();
 assert.ok((await page.locator('#trophyList226 [data-tp-site-pick="prism-first100-1"]').textContent()).includes('已用于副称号 1'));
 await page.locator('#trophyList226 [data-tp-site-pick="prism-first100-1"]').click({force:true});
 assert.match(await page.locator('#toast').textContent(),/已佩戴在副称号 1/);
 // Save profile -> Home page must show ALL 3 trophies (GamePrimary + 黑胶首发 + GameSubTwo)!
 await page.locator('#saveProfile').click();
 await page.waitForFunction(()=>!document.getElementById('profileEditor')?.open,{timeout:8000});
 await page.waitForSelector('#profilePage .trophy-stack297 .dc-site-trophy.is-code.theme-vinyl');
 const homeSlots=await page.evaluate(()=>({
  count:document.querySelectorAll('#profilePage .trophy-stack297 .trophy-slot297').length,
  siteCount:document.querySelectorAll('#profilePage .trophy-stack297 .dc-site-trophy.is-code').length,
  siteImgCount:document.querySelectorAll('#profilePage .trophy-stack297 .dc-site-trophy img').length,
  text:document.querySelector('#profilePage .trophy-stack297')?.textContent||''
 }));
 assert.equal(homeSlots.count,3,'home page preserves all 3 slots when sub1 has site trophy');
 assert.equal(homeSlots.siteCount,1,'home page renders pure-code site trophy in stack');
 assert.equal(homeSlots.siteImgCount,0,'home page has zero raster site-trophy <img>');
 assert.ok(homeSlots.text.includes('GamePrimary')&&homeSlots.text.includes('黑胶首发')&&homeSlots.text.includes('GameSubTwo'),'other 2 game trophies do NOT disappear');

 // Motion contract: spinning vinyl + prismatic sheen active when motion ON, completely stopped under body.lowmotion and prefers-reduced-motion: reduce
 const animOn=await page.evaluate(()=>{
  document.body.classList.remove('lowmotion');
  const disc=document.querySelector('#profilePage .dc-st-vinyl-disc');
  const sheen=document.querySelector('#profilePage .theme-vinyl .dc-st-sheen');
  return {
   disc:disc?getComputedStyle(disc).animationName:'',
   sheen:sheen?getComputedStyle(sheen).animationName:''
  };
 });
 assert.equal(animOn.disc,'dcVinylSpin','vinyl disc spins when motion is ON');
 assert.equal(animOn.sheen,'dcVinylPrismSweep','vinyl rainbow sheen sweeps when motion is ON');

 await page.locator('#motionBtn').click();
 const animLow=await page.evaluate(()=>{
  const disc=document.querySelector('#profilePage .dc-st-vinyl-disc');
  const sheen=document.querySelector('#profilePage .theme-vinyl .dc-st-sheen');
  const spark=document.querySelector('#profilePage .theme-vinyl .dc-st-spark');
  return {
   hasLow:document.body.classList.contains('lowmotion'),
   disc:disc?getComputedStyle(disc).animationName:'',
   sheen:sheen?getComputedStyle(sheen).animationName:'',
   spark:spark?getComputedStyle(spark).animationName:''
  };
 });
 assert.equal(animLow.hasLow,true,'motionBtn toggles body.lowmotion');
 assert.equal(animLow.disc,'none','vinyl disc stops under body.lowmotion');
 assert.equal(animLow.sheen,'none','vinyl sheen stops under body.lowmotion');
 assert.equal(animLow.spark,'none','vinyl spark stops under body.lowmotion');
 await page.locator('#motionBtn').click();

 await page.emulateMedia({reducedMotion:'reduce'});
 const animReduce=await page.evaluate(()=>{
  const disc=document.querySelector('#profilePage .dc-st-vinyl-disc');
  const sheen=document.querySelector('#profilePage .theme-vinyl .dc-st-sheen');
  return {
   disc:disc?getComputedStyle(disc).animationName:'',
   sheen:sheen?getComputedStyle(sheen).animationName:''
  };
 });
 assert.equal(animReduce.disc,'none','vinyl disc stops under prefers-reduced-motion: reduce');
 assert.equal(animReduce.sheen,'none','vinyl sheen stops under prefers-reduced-motion: reduce');
 await page.emulateMedia({reducedMotion:'no-preference'});

 // Scenario 2: Equip all 3 distinct site trophies -> save -> home shows 3 pure-code site trophies
 await page.locator('#editProfile').click();
 await page.waitForSelector('#profileEditor[open]');
 await page.locator('#toggleTrophyPicker238').click();
 await page.waitForSelector('#trophyList226 [data-tp-site-pick="st_img"]');
 await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="0"]').click();
 await page.locator('#trophyList226 [data-tp-site-pick="st_img"]').click();
 await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="2"]').click();
 await page.locator('#trophyList226 [data-tp-site-pick="st_egg"]').click();
 await page.locator('#saveProfile').click();
 await page.waitForFunction(()=>!document.getElementById('profileEditor')?.open,{timeout:8000});
 await page.waitForFunction(()=>document.querySelectorAll('#profilePage .trophy-stack297 .dc-site-trophy.is-code').length===3,{timeout:8000});

 assert.deepEqual(errors,[],'no page errors: '+errors.join('; '));
 console.log('PASS dev-trophy-slots-browser: pure-code site trophies (vinyl + course + easter), zero raster <img>, wide banners at 320/375/1440, mixed 3-slot preview & home save, lowmotion & prefers-reduced-motion.');
}finally{
 await browser.close();
 await server.close();
}
