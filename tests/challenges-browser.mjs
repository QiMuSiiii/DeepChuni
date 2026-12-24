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
 +'\nthis.evaluateChallengeRecents=evaluateChallengeRecents;this.compareChallengeTiers=compareChallengeTiers;this.challengeCleanText=challengeCleanText;';
vm.runInNewContext(pureCode,pureSandbox);
const {evaluateChallengeRecents,challengeCleanText}=pureSandbox;
assert.equal(challengeCleanText('第一行\r\n\r\n第二行\r第三行\n第四行',600,true),'第一行\n\n第二行\n第三行\n第四行','challengeCleanText(allowNewlines=true) must preserve newlines and normalize CRLF/CR to LF');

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
assert.equal(Boolean(resBroken?.matched),false,'Non-consecutive plays must NOT match');

// Wrong difficulty MUST fail!
const resWrongDiff=evaluateChallengeRecents(sampleChallenge,[
 {id:100,level_index:3,score:1009000},
 {id:200,level_index:3,score:1009000},
 {id:300,level_index:3,score:1009000} // requires difficulty 2, not 3!
]);
assert.equal(Boolean(resWrongDiff?.matched),false,'Wrong difficulty must NOT match');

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
assert.equal(Boolean(evaluateChallengeRecents(dupChallenge,[
 {id:100,level_index:3,score:1005000},
 {id:200,level_index:3,score:1005000},
 {id:200,level_index:3,score:1005000}
])?.matched),false,'Wrong multiset counts must NOT match');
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
async function startCompositeServer({activityEconomy=true}={}){
 const DB=localDB();
 const localChartsDir=fileURLToPath(new URL('../data/sdvxin-charts',import.meta.url));
 const localSocialDir=fileURLToPath(new URL('../.work/test-challenges-social-'+(activityEconomy?'prod':'off'),import.meta.url));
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
  ENVIRONMENT:'production',
  ...(activityEconomy?{}:{ACTIVITY_ECONOMY:'0'})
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

const prodSrv=await startCompositeServer({activityEconomy:false});
const devSrv=await startCompositeServer({activityEconomy:true});
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const errors=[];

try{
 // 3. Kill-switch (ACTIVITY_ECONOMY='0') isolation verification
 const prodApiRes=await fetch(prodSrv.url+'/api/challenges');
 assert.equal(prodApiRes.status,404,'Challenges API must return 404 when ACTIVITY_ECONOMY=0');
 const prodCtx=await browser.newContext({viewport:{width:1440,height:900}});
 const prodPage=await prodCtx.newPage();
 prodPage.on('pageerror',e=>errors.push('off: '+e.message));
 const prodReqs=[];
 prodPage.on('request',r=>prodReqs.push(new URL(r.url()).pathname));
 await prodPage.goto(prodSrv.url,{waitUntil:'networkidle'});
 await prodPage.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 assert.equal(await prodPage.locator('#homeChallengeEntry').count(),0,'Home challenge entry must be hidden when ACTIVITY_ECONOMY=0');
 assert.equal(await prodPage.locator('#activityTabBtn').count(),0,'Activity tab must be hidden when ACTIVITY_ECONOMY=0');
 assert.equal(prodReqs.some(p=>p.includes('challenges')),false,'Challenge chunks must never load when ACTIVITY_ECONOMY=0');
 await prodPage.locator('#openToolboxBtn').click();
 await prodPage.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
 assert.equal(await prodPage.locator('[data-toolbox-id="challenges"]').count(),0,'Toolbox challenge entry must be hidden when ACTIVITY_ECONOMY=0');
 await prodCtx.close();
 console.log('✓ Kill-switch isolation verified (404 API, zero UI/assets when ACTIVITY_ECONOMY=0)');

 // 4. Admin Console flow on Production (no DEV_SITE!): Login -> Publish Challenge with 3 songs & 2 tiers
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
 // Verify #chDescInput is a full-width tall textarea on desktop & mobile
 for(const [lbl,vw,vh] of [['desktop',1440,900],['mobile',390,844]]){
  await adminPage.setViewportSize({width:vw,height:vh});
  await adminPage.waitForTimeout(60);
  const taBox=await adminPage.evaluate(()=>{
   const form=document.getElementById('chEditorForm');
   const ta=document.getElementById('chDescInput');
   if(!form||!ta)return null;
   const fr=form.getBoundingClientRect();
   const tr=ta.getBoundingClientRect();
   return {tag:ta.tagName,formW:fr.width,taW:tr.width,taH:tr.height,resize:getComputedStyle(ta).resize};
  });
  assert.ok(taBox,`#chDescInput missing at ${lbl}`);
  assert.ok(['TEXTAREA','DIV'].includes(taBox.tag),`#chDescInput must be an editor surface at ${lbl}`);
  assert.ok(taBox.taW>=taBox.formW*0.95,`#chDescInput width (${taBox.taW}px) < 95% of form width (${taBox.formW}px) at ${lbl}`);
  assert.ok(taBox.taH>=150,`#chDescInput height (${taBox.taH}px) < 150px at ${lbl}`);
  assert.ok(taBox.taH>=150,`#chDescInput remains tall at ${lbl}`);
 }
 await adminPage.setViewportSize({width:1440,height:900});
 const multiLineChallengeDesc='连续完成下方 3 首谱面（顺序不限）。\n\n【游玩规则】\n· 必须连续 3 首完成\n· 按连打总分与达成灯颁发对应奖励';
 await adminPage.locator('#chTitleInput').fill('测试站第一期 · 14+ 三连击课题');
 await adminPage.locator('#chDescInput').fill(multiLineChallengeDesc);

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

 if(await adminPage.locator('#chTierList .ch-tier-editor-row').count()<2){
  await adminPage.locator('#chAddTierBtn').click();
 }
 const tRow1=adminPage.locator('#chTierList .ch-tier-editor-row').nth(1);
 await tRow1.locator('[data-tf="name"]').fill('高分大师');
 await tRow1.locator('[data-tf="minTotalScore"]').fill('3024000');
 await tRow1.locator('[data-tf="minLamp"]').selectOption('alljustice');
 await tRow1.locator('[data-tf="reward"]').fill('限定虹框称号奖励');

 await adminPage.locator('#chEditorSubmit').click();
 await adminPage.locator('.ch-admin-card').first().waitFor();
 assert.ok((await adminPage.locator('.ch-admin-card').first().textContent()).includes('测试站第一期 · 14+ 三连击课题'));
 const adminDescCheck=await adminPage.evaluate(()=>{
  const el=document.querySelector('.ch-admin-card .ch-admin-desc');
  if(!el)return null;
  const cs=getComputedStyle(el);
  const r=el.getBoundingClientRect();
  return {whiteSpace:cs.whiteSpace,overflowWrap:cs.overflowWrap,h:r.height,lh:parseFloat(cs.lineHeight)||18,text:el.textContent||''};
 });
 assert.ok(adminDescCheck,'Admin challenge card description must render');
 assert.equal(adminDescCheck.whiteSpace,'pre-wrap','Admin challenge desc must preserve newlines');
 assert.ok(adminDescCheck.text.includes('\n'),'Admin challenge desc text must contain \\n');
 assert.ok(adminDescCheck.h>=adminDescCheck.lh*3.5,`Admin multi-line desc height (${adminDescCheck.h}px) too short`);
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

 // Test A: Untrusted /api/import/file (even with consecutive recents) MUST NOT auto-award!
 const consecImport=await playerPage.evaluate(async({songs})=>{
  const r=await fetch('/api/import/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
   format:'json',region:'cn',name:'挑战测试档',
   scores:songs.map(s=>({id:s.id,level_index:s.difficulty,score:1002000,full_combo:'fullcombo'})),
   recents:[
    {id:songs[2].id,level_index:songs[2].difficulty,score:1003000,full_combo:'fullcombo'},
    {id:songs[0].id,level_index:songs[0].difficulty,score:1002000,full_combo:'fullcombo'},
    {id:songs[1].id,level_index:songs[1].difficulty,score:1001000,full_combo:'fullcombo'}
   ]
  })});
  return {ok:r.ok,body:await r.json()};
 },{songs:pickedSongs});
 assert.equal(consecImport.ok,true,'File import failed: '+JSON.stringify(consecImport));
 assert.equal((consecImport.body.completedChallenges||[]).length,0,'File import must NOT auto-award challenges (anti-farming)');
 console.log('✓ Anti-farming provenance verified: file import blocked from auto challenge awards');

 // Open Activity & Shop Hub on player site via Home Challenge Entry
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
 await playerPage.locator('#activityPage:not([hidden]) .ah-card').first().waitFor({timeout:15000});

 // Verify multi-line challenge description preserves newlines and never overflows on desktop & mobile
 const hubDescCheck=await playerPage.evaluate(()=>{
  const card=document.querySelector('#activityPage .ah-card');
  const el=card?.querySelector('.ah-challenge-desc');
  if(!card||!el)return null;
  const cs=getComputedStyle(el);
  const r=el.getBoundingClientRect();
  const cr=card.getBoundingClientRect();
  return {whiteSpace:cs.whiteSpace,overflowWrap:cs.overflowWrap,h:r.height,lh:parseFloat(cs.lineHeight)||18,overflow:r.right>cr.right+1,text:el.textContent||''};
 });
 assert.ok(hubDescCheck,'Activity Hub challenge description must render');
 assert.equal(hubDescCheck.whiteSpace,'pre-wrap','Activity Hub challenge desc must use white-space: pre-wrap');
 assert.equal(hubDescCheck.overflowWrap,'anywhere','Activity Hub challenge desc must use overflow-wrap: anywhere');
 assert.ok(hubDescCheck.text.includes('\n'),'Activity Hub challenge desc must preserve \\n');
 assert.ok(hubDescCheck.h>=hubDescCheck.lh*3.5,`Activity Hub multi-line desc height (${hubDescCheck.h}px) must be clearly taller than single line`);
 assert.equal(hubDescCheck.overflow,false,'Activity Hub challenge desc must not overflow card');

 // Verify Activity Hub layout has zero horizontal overflow on desktop & mobile
 for(const [lbl,w,h] of [['hub-1440',1440,900],['hub-390',390,844],['hub-320',320,568]]){
  await playerPage.setViewportSize({width:w,height:h});
  await playerPage.waitForTimeout(100);
  const ov=await playerPage.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2);
  assert.equal(ov,false,`Activity Hub overflowed horizontally at ${lbl}`);
  if(SCRATCH_DIR&&lbl==='hub-1440')await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-desktop.png')});
  if(SCRATCH_DIR&&lbl==='hub-390')await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-mobile.png')});
 }
 await playerPage.setViewportSize({width:1440,height:900});

 // Test C: Player uploads play proof image for manual admin review (Tier 2: 高分大师, which dominates Tier 1!)
 await playerPage.locator('#activityPage [data-ah-proof]').first().click();
 await playerPage.locator('#activityProofDialog[open]').waitFor();
 assert.equal(await playerPage.evaluate(()=>DialogStack.top()?.id),'activityProofDialog','Upload dialog must stack via DialogStack');
 const opts=await playerPage.locator('#ahProofTier option').evaluateAll(os=>os.map(o=>({v:o.value,t:o.textContent})));
 const goldOpt=opts.find(o=>o.t.includes('高分大师'));
 assert.ok(goldOpt,'Gold tier option must be selectable');
 await playerPage.locator('#ahProofTier').selectOption(goldOpt.v);

 // Generate a valid 240x160 PNG in-page and attach it to the file input
 const pngBase64=await playerPage.evaluate(()=>{
  const c=document.createElement('canvas');c.width=240;c.height=160;
  const x=c.getContext('2d');
  x.fillStyle='#1e293b';x.fillRect(0,0,240,160);
  x.fillStyle='#38bdf8';x.fillRect(16,16,208,40);
  x.fillStyle='#ffffff';x.font='bold 20px sans-serif';x.fillText('ALL JUSTICE 3,027,500',14,110);
  return c.toDataURL('image/png').split(',')[1];
 });
 await playerPage.locator('#ahProofFile').setInputFiles({
  name:'play-proof.png',
  mimeType:'image/png',
  buffer:Buffer.from(pngBase64,'base64')
 });
 await playerPage.locator('#ahProofThumbs .ah-upload-thumb').first().waitFor();
 await playerPage.locator('#ahProofNote').fill('三连全曲 AJ，总分 3,027,500，附上机台结算截图请人工核验！');
 await playerPage.locator('#ahProofSubmit').click();
 await playerPage.waitForFunction(()=>!document.getElementById('activityProofDialog')?.open);
 await playerPage.waitForFunction(()=>(document.querySelector('#activityPage .ah-card')?.textContent||'').includes('待人工审核'));
 console.log('✓ Player uploaded play-proof image and submitted for manual review');

 // Test D: Admin reviews uploaded proof screenshot & approves cumulative multi-tier grant!
 await adminPage.reload({waitUntil:'networkidle'});
 await adminPage.locator('#console:not([hidden])').waitFor();
 await adminPage.locator('#navChallengesBtn').click();
 await adminPage.locator('[data-ch-subtab="reviews"]').click();
 await adminPage.locator('.ch-sub-card').first().waitFor();
 assert.equal(await adminPage.locator('#navChallengesBadge').textContent(),'1');
 // Verify BOTH Tier 1 (dominated) and Tier 2 (target) are pre-checked!
 const checkedTierCount=await adminPage.locator('.ch-sub-card').first().locator('input[data-rev-tier]:checked').count();
 assert.equal(checkedTierCount,2,'Partial-order cumulative review must pre-check both Tier 1 and Tier 2');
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

 // Approve submission with note and optional combo total score
 assert.equal(await adminPage.locator('[data-rev-score]').count(),1,'Pending review must expose an optional combo total score field');
 await adminPage.locator('[data-rev-score]').first().fill('3027500');
 await adminPage.locator('[data-rev-note]').first().fill('核验通过，已发放高分大师奖励！');
 if(SCRATCH_DIR){
  await mkdir(SCRATCH_DIR,{recursive:true});
  await adminPage.setViewportSize({width:1440,height:900});
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenge-pending-score-desktop.png'),fullPage:true});
  await adminPage.setViewportSize({width:390,height:844});
  await adminPage.waitForTimeout(80);
  assert.equal(await adminPage.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false,'Pending review score field must not overflow on mobile');
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenge-pending-score-mobile.png'),fullPage:true});
  await adminPage.setViewportSize({width:1440,height:900});
 }
 await adminPage.locator('[data-rev-decide="approve"]').first().click();
 await adminPage.waitForFunction(()=>document.querySelectorAll('.ch-sub-card').length===0||document.querySelector('#navChallengesBadge')?.hidden);
 console.log('✓ Admin inspected proof screenshot & approved cumulative multi-tier manual review');

 // Test E: Player sees BOTH unlocked tiers & feedback note in Activity Hub!
 await playerPage.evaluate(()=>window.DeepChuniActivityHub?.refresh?.());
 await playerPage.waitForFunction(()=>{
  const card=document.querySelector('#activityPage .ah-card');
  const txt=card?.textContent||'';
  return card&&card.querySelectorAll('.ah-tier.is-unlocked').length===2&&txt.includes('人工审核通过')&&txt.includes('核验通过，已发放高分大师奖励！');
 });
 if(SCRATCH_DIR){
  await playerPage.screenshot({path:path.join(SCRATCH_DIR,'challenges-hub-approved.png')});
 }
 console.log('✓ Player Activity Hub reflects cumulative multi-tier approval, rewards & feedback note');

 // Test F: Re-review approved submission — edit score, keep approval, then inspect desktop & mobile
 await adminPage.locator('[data-ch-subfilter="approved"]').click();
 await adminPage.locator('.ch-sub-card').first().waitFor();
 assert.match(await adminPage.locator('.ch-sub-card').first().textContent(),/3,027,500|3027500/,'Approved card must show the recorded combo total');
 await adminPage.locator('[data-rev-edit]').first().click();
 await adminPage.locator('.ch-rereview-bar').waitFor();
 await adminPage.locator('[data-rev-score]').first().fill('3012000');
 await adminPage.locator('[data-rev-note]').first().fill('复核修正连打总分');
 await adminPage.waitForFunction(()=>!document.querySelector('.ch-grant-toast'));
 if(SCRATCH_DIR){
  await mkdir(SCRATCH_DIR,{recursive:true});
  await adminPage.setViewportSize({width:1440,height:900});
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenge-rereview-desktop.png'),fullPage:true});
  await adminPage.setViewportSize({width:390,height:844});
  await adminPage.waitForTimeout(80);
  const overflow=await adminPage.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
  assert.equal(overflow,false,'Re-review form must not overflow horizontally on mobile');
  await adminPage.screenshot({path:path.join(SCRATCH_DIR,'admin-challenge-rereview-mobile.png'),fullPage:true});
  await adminPage.setViewportSize({width:1440,height:900});
 }
 await adminPage.locator('[data-rev-save]').click();
 await adminPage.waitForFunction(()=>!(document.querySelector('.ch-rereview-bar')));
 await adminPage.locator('.ch-sub-card').first().waitFor();
 assert.match(await adminPage.locator('.ch-sub-card').first().textContent(),/3,012,000|3012000/,'Re-review must persist the corrected lower score');
 const wallAfter=await playerPage.evaluate(async()=>{
  const list=await fetch('/api/challenges').then(r=>r.json());
  const id=list.challenges[0].id;
  return fetch('/api/challenges/'+id+'/clear-wall').then(r=>r.json());
 });
 assert.equal(wallAfter.entries[0].bestScore,3012000,'Clear wall ranking must follow the re-reviewed score');
 console.log('✓ Admin re-reviewed an approved submission and updated combo total score');

 assert.deepEqual(errors,[],'Zero page errors expected');
 console.log('ALL CHALLENGE TESTS PASSED!');
}finally{
 await browser.close();
 await prodSrv.close();
 await devSrv.close();
}
