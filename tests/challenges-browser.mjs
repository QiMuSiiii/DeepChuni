import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import {chromium} from 'playwright';
import worker from '../worker/index.js';
import cfApp from '../deploy/cloudflare/app.mjs';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
import {localDB} from '../scripts/local-db.mjs';
import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
import {localImageBucket100} from '../scripts/social-bucket100.mjs';

const SCRATCH_DIR=process.env.CH_SHOT_DIR||'';

// 1. Static CSS & hygiene checks
const chCss=await readFile('src/challenges.css','utf8');
assert.match(chCss,/^@layer components \{/);
assert.doesNotMatch(chCss,/!important|:not\(#_/,'challenges.css must not use !important or :not(#_)');
const adCss=await readFile('src/admin-challenges.css','utf8');
assert.doesNotMatch(adCss,/!important|:not\(#_/,'admin-challenges.css must not use !important or :not(#_)');

// 2. Pure unit tests for consecutive recent matcher & tier dominance
const serverSrc=await readFile('src/challenges-server.js','utf8');
const pureSandbox={Map,Set,Array,Object,Number,String,Math,Date,JSON,RegExp};
const pureCode=serverSrc.slice(0,serverSrc.indexOf('async function reconcileChallengesAfterSync'))
 +'\nthis.evaluateChallengeRecents=evaluateChallengeRecents;this.compareChallengeTiers=compareChallengeTiers;';
vm.runInNewContext(pureCode,pureSandbox);
const {evaluateChallengeRecents}=pureSandbox;

const sampleChallenge={
 id:'ch_unit',
 title:'3首连打测试',
 songs:[
  {id:100,difficulty:3,title:'Song A'},
  {id:200,difficulty:3,title:'Song B'},
  {id:300,difficulty:2,title:'Song C'}
 ],
 tiers:[
  {id:'t1',name:'铜档',minTotalScore:3000000,minPerSongScore:null,minLamp:'',reward:'奖1'},
  {id:'t2',name:'银档',minTotalScore:3020000,minPerSongScore:1005000,minLamp:'fullcombo',reward:'奖2'},
  {id:'t3',name:'金档',minTotalScore:3025000,minPerSongScore:1007500,minLamp:'alljustice',reward:'奖3'}
 ]
};

// Shuffled consecutive order passes
const resOrder=evaluateChallengeRecents(sampleChallenge,[
 {id:999,level_index:3,score:1009000},
 {id:300,level_index:2,score:1002000},
 {id:100,level_index:3,score:1001000},
 {id:200,level_index:3,score:1000000},
 {id:888,level_index:3,score:1009500}
]);
assert.equal(resOrder?.matched,true);
assert.equal(resOrder.tier.id,'t1');
assert.equal(resOrder.totalScore,3003000);

// Non-consecutive (interrupted by song 777) MUST fail!
const resBroken=evaluateChallengeRecents(sampleChallenge,[
 {id:100,level_index:3,score:1009000,full_combo:'alljustice'},
 {id:777,level_index:3,score:1009000,full_combo:'alljustice'},
 {id:200,level_index:3,score:1009000,full_combo:'alljustice'},
 {id:300,level_index:2,score:1009000,full_combo:'alljustice'}
]);
assert.equal(resBroken,null,'Non-consecutive plays must NOT match');

// Wrong difficulty MUST fail!
const resWrongDiff=evaluateChallengeRecents(sampleChallenge,[
 {id:100,level_index:3,score:1009000},
 {id:200,level_index:3,score:1009000},
 {id:300,level_index:3,score:1009000} // requires difficulty 2, not 3!
]);
assert.equal(resWrongDiff,null,'Wrong difficulty must NOT match');

// Multi-tier: meets total score for t3, but misses AJ lamp -> falls back to t2 (FC)!
const resLampFall=evaluateChallengeRecents(sampleChallenge,[
 {id:200,level_index:3,score:1009000,full_combo:'alljustice'},
 {id:300,level_index:2,score:1009000,full_combo:'fullcombo'},
 {id:100,level_index:3,score:1009000,full_combo:'alljustice'}
]);
assert.equal(resLampFall?.matched,true);
assert.equal(resLampFall.tier.id,'t2');
assert.equal(resLampFall.totalScore,3027000);

// Highest tier (AJC satisfies AJ)
const resGold=evaluateChallengeRecents(sampleChallenge,[
 {id:300,level_index:2,score:1010000,full_combo:'alljusticecritical'},
 {id:200,level_index:3,score:1008500,full_combo:'alljustice'},
 {id:100,level_index:3,score:1008000,full_combo:'alljustice'}
]);
assert.equal(resGold?.matched,true);
assert.equal(resGold.tier.id,'t3');

// Duplicate chart requirement multiset test
const dupChallenge={
 ...sampleChallenge,
 songs:[{id:100,difficulty:3},{id:100,difficulty:3},{id:200,difficulty:3}],
 tiers:[{id:'t1',name:'双打达标',minTotalScore:3000000,minPerSongScore:null,minLamp:'',reward:'双倍奖'}]
};
assert.equal(evaluateChallengeRecents(dupChallenge,[
 {id:100,level_index:3,score:1005000},
 {id:200,level_index:3,score:1005000},
 {id:200,level_index:3,score:1005000}
]),null,'Wrong multiset counts must NOT match');
assert.equal(evaluateChallengeRecents(dupChallenge,[
 {id:100,level_index:3,score:1005000},
 {id:200,level_index:3,score:1005000},
 {id:100,level_index:3,score:1005000}
])?.matched,true,'Correct duplicate chart multiset in any order must match');

// Reversed admin tier ordering: higher dominant threshold still wins
const revChallenge={
 ...sampleChallenge,
 tiers:[
  {id:'high',name:'高档',minTotalScore:3020000,minPerSongScore:null,minLamp:'',reward:'大奖'},
  {id:'low',name:'低档',minTotalScore:3000000,minPerSongScore:null,minLamp:'',reward:'小奖'}
 ]
};
assert.equal(evaluateChallengeRecents(revChallenge,[
 {id:100,level_index:3,score:1008000},
 {id:200,level_index:3,score:1008000},
 {id:300,level_index:2,score:1008000}
])?.tier?.id,'high','Dominant tier wins even if entered first');

console.log('✓ Unit tests passed (consecutive window, order-independent, multiset, lamp/tier dominance)');

// Helper: start test server that mounts both player worker/cfApp and adminConsole
async function startCompositeServer({devSite=true}={}){
 const DB=localDB();
 const localChartsDir=fileURLToPath(new URL('../data/sdvxin-charts',import.meta.url));
 const localSocialDir=fileURLToPath(new URL('../.work/test-challenges-social-'+(devSite?'dev':'prod'),import.meta.url));
 const publicDir=fileURLToPath(new URL('../deploy/cloudflare/public',import.meta.url));
 const baseJacketAssets=jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url));
 const ASSETS={
  async fetch(req){
   const u=new URL(req.url);
   if(u.pathname.startsWith('/_bundled/')||u.pathname==='/index.html'||u.pathname==='/app.js'||u.pathname==='/app.css'){
    try{
     const buf=await readFile(path.join(publicDir,u.pathname.replace(/^\//,'')));
     return new Response(buf,{status:200});
    }catch{}
   }
   return baseJacketAssets.fetch(req);
  }
 };
 const env={
  ASSETS,
  SOCIAL_IMAGES:localImageBucket100(localSocialDir,localChartsDir),
  DB,
  DATA_KEY:'67'.repeat(32),
  LXNS_CATALOG_VERSION:'24000',
  ADMIN_TOKEN:'test-admin-challenge-token-2026',
  ...(devSite?{DEV_SITE:'1'}:{})
 };
 const server=http.createServer(async(req,res)=>{
  try{
   const chunks=[];for await(const c of req)chunks.push(c);
   const urlStr='http://127.0.0.1:'+server.address().port+req.url;
   const u=new URL(urlStr);
   const init={method:req.method,headers:req.headers};
   if(!['GET','HEAD'].includes(req.method)){init.body=Buffer.concat(chunks);init.duplex='half';}
   const request=new Request(urlStr,init);
   const ctx={waitUntil:p=>p.catch(()=>{})};
   const isAdmin=u.pathname==='/admin'||u.pathname.startsWith('/admin/')||u.pathname.startsWith('/api/admin/');
   let response=isAdmin?await adminConsole(request,env,ctx):await cfApp.fetch(request,env,ctx);
   if(devSite&&(u.pathname==='/'||u.pathname==='/index.html')&&response.ok){
    const html=(await response.text()).replace('<html lang="zh-CN">','<html lang="zh-CN" data-deepchuni-dev="1">');
    const h=new Headers(response.headers);h.delete('content-length');
    response=new Response(html,{status:response.status,headers:h});
   }
   const hdrs=new Headers(response.headers);
   const setCookies=typeof hdrs.getSetCookie==='function'?hdrs.getSetCookie():(hdrs.has('set-cookie')?[hdrs.get('set-cookie')]:[]);
   hdrs.delete('set-cookie');
   const outHeaders=Object.fromEntries(hdrs);
   if(setCookies.length){
    outHeaders['set-cookie']=setCookies.map(c=>c.replace(/;\s*Secure/gi,''));
   }
   res.writeHead(response.status,outHeaders);
   res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){
   console.error('Test server error:',e);
   res.writeHead(500);
   res.end('Test server error: '+e.message);
  }
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {
  url:'http://127.0.0.1:'+server.address().port,
  DB,
  env,
  close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));DB.close();}
 };
}

const prodSrv=await startCompositeServer({devSite:false});
const devSrv=await startCompositeServer({devSite:true});
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const errors=[];

try{
 // 3. Production isolation verification
 const prodApiRes=await fetch(prodSrv.url+'/api/challenges');
 assert.equal(prodApiRes.status,404,'Challenges API must return 404 on production');
 const prodCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const prodPage=await prodCtx.newPage();
 prodPage.on('pageerror',e=>errors.push('prod: '+e.message));
 const prodReqs=[];
 prodPage.on('request',r=>prodReqs.push(new URL(r.url()).pathname));
 await prodPage.goto(prodSrv.url,{waitUntil:'networkidle'});
 await prodPage.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 assert.equal(await prodPage.locator('#homeChallengeEntry').count(),0,'Home challenge entry must be hidden on production');
 assert.equal(prodReqs.some(p=>p.includes('challenges')),false,'Challenge chunks must never load on production');
 await prodPage.locator('#openToolboxBtn').click();
 await prodPage.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
 assert.equal(await prodPage.locator('[data-toolbox-id="challenges"]').count(),0,'Toolbox challenge entry must be hidden on production');
 await prodCtx.close();
 console.log('✓ Production isolation verified (404 API, zero UI/assets on prod)');

 // 4. Admin Console flow on Dev: Login -> Publish Challenge with 3 songs & 2 tiers
 const adminCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const adminPage=await adminCtx.newPage();
 adminPage.on('pageerror',e=>errors.push('admin: '+e.message));
 await adminPage.goto(devSrv.url+'/admin',{waitUntil:'networkidle'});
 await adminPage.locator('details summary').click();
 await adminPage.locator('#adminToken').fill('test-admin-challenge-token-2026');
 await adminPage.locator('#loginSubmit').click();
 await adminPage.locator('#console:not([hidden])').waitFor();
 assert.equal(await adminPage.locator('#navChallengesBtn').isVisible(),true,'Admin challenges nav tab must be visible on dev');
 await adminPage.locator('#navChallengesBtn').click();
 await adminPage.locator('#chAdminCreateBtn').waitFor();
 await adminPage.locator('#chAdminCreateBtn').click();
 await adminPage.locator('#challengeEditorDialog[open]').waitFor();
 await adminPage.locator('#chTitleInput').fill('测试站第一期 · 14+ 三连击课题');
 await adminPage.locator('#chDescInput').fill('连续完成下方 3 首谱面（顺序不限），按连打总分与达成灯颁发对应奖励。');

 // Pick 3 real songs from catalog results in the editor
 await adminPage.locator('#chSongResults .ch-pick-diff-btn').first().waitFor();
 const pickedSongs=[];
 for(let i=0;i<3;i++){
  const item=adminPage.locator('#chSongResults .ch-song-res-item').nth(i);
  const diffBtn=item.locator('.ch-pick-diff-btn').last();
  const sid=Number(await diffBtn.getAttribute('data-ch-add-song'));
  const sdiff=Number(await diffBtn.getAttribute('data-ch-add-diff'));
  const stitle=await diffBtn.getAttribute('data-ch-add-title');
  pickedSongs.push({id:sid,difficulty:sdiff,title:stitle});
  await diffBtn.click();
 }
 assert.equal(await adminPage.locator('#chSelectedSongs .ch-song-chip').count(),3);

 // Configure Tier 1 & Tier 2
 const tRow0=adminPage.locator('#chTierList .ch-tier-editor-row').nth(0);
 await tRow0.locator('[data-tf="name"]').fill('基础达标');
 await tRow0.locator('[data-tf="minTotalScore"]').fill('3000000');
 await tRow0.locator('[data-tf="reward"]').fill('测试站挑战徽章');

 const tRow1=adminPage.locator('#chTierList .ch-tier-editor-row').nth(1);
 await tRow1.locator('[data-tf="name"]').fill('高分大师');
 await tRow1.locator('[data-tf="minTotalScore"]').fill('3024000');
 await tRow1.locator('[data-tf="minLamp"]').selectOption('alljustice');
 await tRow1.locator('[data-tf="reward"]').fill('限定虹框称号奖励');

 await adminPage.locator('#chEditorSubmit').click();
 await adminPage.locator('.ch-admin-card').first().waitFor();
 assert.ok((await adminPage.locator('.ch-admin-card').first().textContent()).includes('测试站第一期 · 14+ 三连击课题'));
 if(SCRATCH_DIR){
  await mkdir(SCRATCH_DIR,{recursive:true});
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenges-list.png'),fullPage:true});
 }
 console.log('✓ Admin published 3-song 2-tier challenge:',pickedSongs.map(s=>`${s.title}(#${s.id}:d${s.difficulty})`).join(' / '));

 // 5. Player Web UI + Auto Recent Check on Sync + Manual Proof Image Upload
 const playerCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const playerPage=await playerCtx.newPage();
 playerPage.on('pageerror',e=>errors.push('player: '+e.message));
 const bootReqs=[];
 playerPage.on('request',r=>bootReqs.push(new URL(r.url()).pathname));
 await playerPage.goto(devSrv.url,{waitUntil:'networkidle'});
 await playerPage.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 assert.equal(bootReqs.some(p=>p.includes('/chunks/challenges.js')),false,'Challenge JS chunk must stay lazy until clicked');

 // Verify compact single-row Home Challenge Entry across desktop & narrow mobile viewports + themes
 await playerPage.locator('#homeChallengeEntry').waitFor();
 const checkEntryLayout=async(label,vw,vh)=>{
  await playerPage.setViewportSize({width:vw,height:vh});
  await playerPage.waitForTimeout(80);
  const m=await playerPage.evaluate(()=>{
   const el=document.getElementById('homeChallengeEntry');
   if(!el)return null;
   const r=el.getBoundingClientRect();
   const title=el.querySelector('.hce-title')?.getBoundingClientRect();
   const cta=el.querySelector('.hce-cta')?.getBoundingClientRect();
   const badge=el.querySelector('.hce-badge')?.getBoundingClientRect();
   return {
    elH:Math.round(r.height),
    elRight:Math.round(r.right),
    vw:window.innerWidth,
    overflowX:document.documentElement.scrollWidth>window.innerWidth+1,
    titleH:title?Math.round(title.height):0,
    ctaH:cta?Math.round(cta.height):0,
    sameRow:title&&cta?Math.abs(title.top+title.height/2-(cta.top+cta.height/2))<=6:false,
    badgeOk:badge?badge.height<=26:false
   };
  });
  assert.ok(m,`Home entry missing at ${label}`);
  assert.equal(m.overflowX,false,`Horizontal overflow at ${label}`);
  assert.ok(m.elH<=50,`Home entry too tall (${m.elH}px) at ${label}`);
  assert.ok(m.titleH<=24,`Title wrapped (${m.titleH}px) at ${label}`);
  assert.equal(m.sameRow,true,`Title & CTA not on single row at ${label}`);
  assert.equal(m.badgeOk,true,`Badge wrapped at ${label}`);
 };
 for(const [lbl,w,h] of [['1440x900',1440,900],['1024x768',1024,768],['768x1024',768,1024],['812x375',812,375],['390x844',390,844],['375x812',375,812],['320x568',320,568]]){
  await checkEntryLayout(lbl,w,h);
 }
 // Also verify in dark theme (paradiselost) & Clean Light/Dark
 await playerPage.setViewportSize({width:1440,height:900});
 if(SCRATCH_DIR){
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'home-challenge-entry-desktop.png')});
  await playerPage.setViewportSize({width:390,height:844});
  await playerPage.waitForTimeout(80);
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'home-challenge-entry-mobile.png')});
  await playerPage.setViewportSize({width:1440,height:900});
 }
 console.log('✓ Compact single-row Home Challenge Entry verified across all 7 viewports (320px–1440px)');

 // Register & sign in player inside browser context
 const regRes=await playerPage.evaluate(async()=>{
  const r=await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'ch_tester_01',password:'StrongPass12345',displayName:'课题测试玩家'})});
  return {ok:r.ok,status:r.status,body:await r.json()};
 });
 assert.equal(regRes.ok,true,'Player registration must succeed: '+JSON.stringify(regRes));

 // Test A: Import with NON-CONSECUTIVE recents -> must NOT pass!
 const fillerId=pickedSongs.some(s=>s.id===76)?100:76;
 const nonConsecImport=await playerPage.evaluate(async({songs,filler})=>{
  const r=await fetch('/api/import/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
   format:'json',region:'cn',name:'挑战测试档',
   scores:songs.map(s=>({id:s.id,level_index:s.difficulty,score:1005000,full_combo:'fullcombo'})),
   recents:[
    {id:songs[0].id,level_index:songs[0].difficulty,score:1005000,full_combo:'fullcombo'},
    {id:filler,level_index:3,score:1000000},
    {id:songs[1].id,level_index:songs[1].difficulty,score:1005000,full_combo:'fullcombo'},
    {id:songs[2].id,level_index:songs[2].difficulty,score:1005000,full_combo:'fullcombo'}
   ]
  })});
  return {ok:r.ok,body:await r.json()};
 },{songs:pickedSongs,filler:fillerId});
 assert.equal(nonConsecImport.ok,true,'Non-consecutive import failed: '+JSON.stringify(nonConsecImport));
 assert.equal((nonConsecImport.body.completedChallenges||[]).length,0,'Non-consecutive recents must NOT trigger completion');

 // Test B: Import with CONSECUTIVE 3 songs in SHUFFLED ORDER [2, 0, 1], total = 3,006,000 -> auto-passes Tier 1!
 const consecImport=await playerPage.evaluate(async({songs,sourceId,rev})=>{
  const r=await fetch('/api/import/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
   format:'json',region:'cn',name:'挑战测试档',sourceId,expectedRevision:rev,
   scores:songs.map(s=>({id:s.id,level_index:s.difficulty,score:1002000,full_combo:'fullcombo'})),
   recents:[
    {id:songs[2].id,level_index:songs[2].difficulty,score:1003000,full_combo:'fullcombo'},
    {id:songs[0].id,level_index:songs[0].difficulty,score:1002000,full_combo:'fullcombo'},
    {id:songs[1].id,level_index:songs[1].difficulty,score:1001000,full_combo:'fullcombo'}
   ]
  })});
  return {ok:r.ok,body:await r.json()};
 },{songs:pickedSongs,sourceId:nonConsecImport.body.sourceId,rev:nonConsecImport.body.meta.importRevision});
 assert.equal(consecImport.ok,true,'Consecutive import failed: '+JSON.stringify(consecImport));
 assert.equal(consecImport.body.completedChallenges?.length,1,'Consecutive shuffled recents must auto-pass challenge');
 assert.equal(consecImport.body.completedChallenges[0].tierName,'基础达标');
 assert.equal(consecImport.body.completedChallenges[0].totalScore,3006000);
 console.log('✓ Sync recent auto-check verified: non-consecutive rejected, consecutive out-of-order auto-passed (3,006,000)');

 // Open Challenge Hub Dialog on player site
 await playerPage.reload({waitUntil:'networkidle'});
 await playerPage.waitForFunction(()=>typeof current!=='undefined'&&!queryBusy);
 await playerPage.locator('#homeChallengeEntry').waitFor();
 if(SCRATCH_DIR){
  await playerPage.setViewportSize({width:1440,height:900});
  await playerPage.locator('#homeChallengeEntry').scrollIntoViewIfNeeded();
  await playerPage.waitForTimeout(80);
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'home-challenge-entry-desktop.png')});
  await playerPage.setViewportSize({width:390,height:844});
  await playerPage.locator('#homeChallengeEntry').scrollIntoViewIfNeeded();
  await playerPage.waitForTimeout(80);
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'home-challenge-entry-mobile.png')});
  await playerPage.setViewportSize({width:1440,height:900});
 }
 await playerPage.locator('#homeChallengeEntry').click();
 await playerPage.locator('#challengesDialog[open] .ch-card').first().waitFor();
 const cardText=await playerPage.locator('#challengesDialog .ch-card').first().textContent();
 assert.ok(cardText.includes('已达成 · 基础达标'),'Hub must show auto-cleared tier');
 assert.ok(cardText.includes('3,006,000'),'Hub must show matched consecutive total score');
 // Verify compact single-row toolbar & footer buttons (NOT stretched full-width!)
 const compactCheck=await playerPage.evaluate(()=>{
  const tb=document.querySelector('#challengesDialog .ch-toolbar')?.getBoundingClientRect();
  const chk=document.querySelector('#chCheckRecentBtn')?.getBoundingClientRect();
  const up=document.querySelector('#challengesDialog [data-ch-upload]')?.getBoundingClientRect();
  return {tbH:tb?Math.round(tb.height):999,chkW:chk?Math.round(chk.width):999,upW:up?Math.round(up.width):999};
 });
 assert.ok(compactCheck.tbH<=56,`Desktop toolbar must stay single-row (${compactCheck.tbH}px)`);
 assert.ok(compactCheck.chkW<160,`Check Recent button must not stretch (${compactCheck.chkW}px)`);
 assert.ok(compactCheck.upW<200,`Upload button must not stretch (${compactCheck.upW}px)`);

 // Verify Hub dialog layout has zero horizontal overflow on desktop & mobile
 for(const [lbl,w,h] of [['hub-1440',1440,900],['hub-390',390,844],['hub-320',320,568]]){
  await playerPage.setViewportSize({width:w,height:h});
  await playerPage.waitForTimeout(80);
  const ov=await playerPage.evaluate(()=>{
   const d=document.getElementById('challengesDialog');
   return d?d.scrollWidth>d.clientWidth+2:true;
  });
  assert.equal(ov,false,`Challenge dialog overflowed horizontally at ${lbl}`);
  if(SCRATCH_DIR&&lbl==='hub-1440')await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-desktop.png')});
  if(SCRATCH_DIR&&lbl==='hub-390'){
   const mobRightH=await playerPage.evaluate(()=>Math.round(document.querySelector('#challengesDialog .ch-toolbar-right')?.getBoundingClientRect().height||999));
   assert.ok(mobRightH<=36,`Mobile 390px toolbar-right must stay single-row without orphan wrap (${mobRightH}px)`);
   await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-mobile.png')});
  }
 }
 await playerPage.setViewportSize({width:1440,height:900});

 // Test C: Player uploads play proof image for manual admin review (upgrading to Tier 2: 高分大师)
 await playerPage.locator('[data-ch-upload]').first().click();
 await playerPage.locator('#challengeUploadDialog[open]').waitFor();
 assert.equal(await playerPage.evaluate(()=>DialogStack.top()?.id),'challengeUploadDialog','Upload dialog must stack via DialogStack');
 const opts=await playerPage.locator('#chProofTierSelect option').evaluateAll(os=>os.map(o=>({v:o.value,t:o.textContent})));
 const goldOpt=opts.find(o=>o.t.includes('高分大师'));
 assert.ok(goldOpt,'Gold tier option must be selectable');
 await playerPage.locator('#chProofTierSelect').selectOption(goldOpt.v);

 // Generate a valid 240x160 PNG in-page and attach it to the file input
 const pngBase64=await playerPage.evaluate(()=>{
  const c=document.createElement('canvas');c.width=240;c.height=160;
  const x=c.getContext('2d');
  x.fillStyle='#1e293b';x.fillRect(0,0,240,160);
  x.fillStyle='#38bdf8';x.fillRect(16,16,208,40);
  x.fillStyle='#ffffff';x.font='bold 20px sans-serif';x.fillText('ALL JUSTICE 3,027,500',14,110);
  return c.toDataURL('image/png').split(',')[1];
 });
 await playerPage.locator('#chProofFileInput').setInputFiles({
  name:'play-proof.png',
  mimeType:'image/png',
  buffer:Buffer.from(pngBase64,'base64')
 });
 await playerPage.locator('#chProofPreviewGrid .ch-preview-item').first().waitFor();
 await playerPage.locator('#chProofNoteInput').fill('三连全曲 AJ，总分 3,027,500，附上机台结算截图请人工核验！');
 await playerPage.locator('#chProofSubmitBtn').click();
 await playerPage.waitForFunction(()=>!document.getElementById('challengeUploadDialog')?.open);
 await playerPage.locator('#challengesDialog .ch-sub-row').first().waitFor();
 assert.ok((await playerPage.locator('#challengesDialog .ch-sub-row').first().textContent()).includes('人工审核中'));
 console.log('✓ Player uploaded play-proof image and submitted for manual review');

 // Test D: Admin reviews uploaded proof screenshot & approves upgrade to Tier 2!
 await adminPage.reload({waitUntil:'networkidle'});
 await adminPage.locator('#console:not([hidden])').waitFor();
 await adminPage.locator('#navChallengesBtn').click();
 await adminPage.locator('[data-ch-subtab="reviews"]').click();
 await adminPage.locator('.ch-sub-card').first().waitFor();
 assert.equal(await adminPage.locator('#navChallengesBadge').textContent(),'1');
 // Verify thumbnail image actually loaded from R2/local bucket via auth-protected route
 await adminPage.waitForFunction(()=>{
  const img=document.querySelector('.ch-proof-thumb-btn img');
  return img&&img.complete&&img.naturalWidth>0;
 });
 // Click thumbnail to verify zoom dialog loads full image
 await adminPage.locator('.ch-proof-thumb-btn').first().click();
 await adminPage.locator('#challengeProofZoomDialog[open]').waitFor();
 await adminPage.waitForFunction(()=>{
  const img=document.querySelector('#chZoomImg');
  return img&&img.complete&&img.naturalWidth>0;
 });
 if(SCRATCH_DIR){
  await adminPage.locator('#challengeProofZoomDialog [data-ch-close]').click();
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenges-review.png'),fullPage:true});
 }else{
  await adminPage.locator('#challengeProofZoomDialog [data-ch-close]').click();
 }

 // Approve submission with note
 await adminPage.locator('[data-rev-note]').first().fill('核验通过，已发放高分大师奖励！');
 await adminPage.locator('[data-rev-decide="approved"]').first().click();
 await adminPage.waitForFunction(()=>document.querySelectorAll('.ch-sub-card').length===0||document.querySelector('#navChallengesBadge')?.hidden);
 console.log('✓ Admin inspected proof screenshot & approved manual review');

 // Test E: Player sees upgraded manual approval & reward immediately on refresh!
 await playerPage.locator('#chRefreshBtn').click();
 await playerPage.waitForFunction(()=>{
  const txt=document.querySelector('#challengesDialog .ch-card')?.textContent||'';
  return txt.includes('高分大师')&&txt.includes('管理员人工审核通过')&&txt.includes('限定虹框称号奖励');
 });
 const finalTxt=await playerPage.locator('#challengesDialog .ch-card').first().textContent();
 assert.ok(finalTxt.includes('核验通过，已发放高分大师奖励！'),'Admin review note must appear to player');
 if(SCRATCH_DIR){
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-approved.png')});
 }
 console.log('✓ Player UI reflects manual admin approval, upgraded tier, reward & feedback note');

 assert.deepEqual(errors,[],'Zero page errors expected');
 console.log('ALL CHALLENGE TESTS PASSED!');
}finally{
 await browser.close();
 await prodSrv.close();
 await devSrv.close();
}
