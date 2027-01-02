import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
const expected=[['sample-rainbow','虹底','rainbow'],['sample-kiwami','虹极底','kiwami'],['sample-platina','白金底','platina'],['sample-gold','金底','gold'],['sample-silver','银底','silver'],['sample-extreme92','无底板虹极','normal'],['sample-entry92','无底板刚上虹玩家','normal'],['sample-15892','15.8玩家','normal'],['theory-versex','全理论值','kiwami']];
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{if(!localStorage.getItem('seeded')){localStorage.setItem('chuni-active','demo-sample-gold');localStorage.setItem('chuni-profile:cloud-fixture',JSON.stringify({displayName:'Existing fixture profile',board:'gold'}));localStorage.setItem('seeded','1');}});
 const page=await context.newPage(),writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.method()+' '+new URL(r.url()).pathname);});
 const ready=id=>page.waitForFunction(id=>typeof current!=='undefined'&&current?.demoScope&&(!id||current.demoId===id)&&queryCatalog&&!queryBusy,id),pick=async id=>{await page.locator('#guestDemoPreset').selectOption(id);await ready(id);};
 await page.goto(server.url);await ready('sample-gold');
 // Every sample player has the Rating and board its label promises, computed from its scores.
 assert.deepEqual(await page.locator('#guestDemoPreset option').evaluateAll(all=>all.map(x=>[x.value,x.textContent])),expected.map(([id,label])=>[id,label]));
 for(const [id,,board] of expected){
  await pick(id);
  const state=await page.evaluate(()=>({rating:current.player.rating,actual:nationalProfileRating(rowsForCharts(chartsForCatalog(baseCatalog),current.demoNationalScores,{})).value,board:current.player.rating_possession,shown:document.querySelector('#playerRating').textContent,chosen:preferences().board}));
  assert.equal(state.board,board);assert.ok(Math.abs(state.rating-state.actual)<1e-8,id);
  const target={'sample-extreme92':17.10,'sample-entry92':16.00,'sample-15892':15.80}[id];
  if(target){assert.ok(state.rating>=target&&state.rating<target+.01,id);assert.deepEqual([state.shown,state.chosen],[target.toFixed(2),'none']);}
 }
 await pick('sample-gold');await page.reload();await ready('sample-gold');
 assert.equal(await page.evaluate(()=>localStorage.getItem('chuni-profile:cloud-fixture')),JSON.stringify({displayName:'Existing fixture profile',board:'gold'}));

 // The B50 list: size of each mode and its average, split into old and new only for the current rule.
 await page.setViewportSize({width:1440,height:900});await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=b50]').click();
 const average=async()=>(await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
 for(const [mode,most] of [['new20',20],['old30',30],['mixed30',30],['mixed50',50],['official',50]]){
  await page.locator('#rankingMode').selectOption(mode);const count=await page.evaluate(()=>list.length);assert.ok(count>0&&count<=most,mode+' '+count);
  if(mode.startsWith('mixed'))assert.match(await average(),/^均分：\d+\.\d{4}$/);
 }
 assert.match(await average(),/^均分：\d+\.\d{4}（Old \d+\.\d{4} \+ New \d+\.\d{4}）$/);
 // LUMINOUS and LUMINOUS PLUS rank 30 charts together, so there is one average.
 const edition=await page.evaluate(()=>constantVersion);
 for(const version of [22500,22000]){
  await page.locator('#constantVersion').selectOption(String(version));await page.waitForFunction(v=>constantVersion===v&&!queryBusy&&queryCatalog,version);
  assert.match(await average(),/^均分：\d+\.\d{4}$/,String(version));
 }
 await page.locator('#constantVersion').selectOption(String(edition));await page.waitForFunction(v=>constantVersion===v&&!queryBusy&&queryCatalog,edition);
 // Charts that do not count towards the player's OP come last, whatever the order.
 await page.locator('[data-record-view=all]').click();
 for(const sort of ['score','constant','title']){
  await page.locator('#sortSelect').selectOption(sort);
  const partition=await page.evaluate(()=>{const flags=list.map(r=>isChartCountedInPlayerOP(r,rows)),first=flags.indexOf(false);return {valid:first<0?flags.length:first,badAfter:first<0?false:flags.slice(first).some(Boolean),sort:document.getElementById('sortSelect').value,insideValid:list.filter(r=>isChartCountedInPlayerOP(r,rows)).every((r,i,a)=>!i||compareScoreRows(a[i-1],r,document.getElementById('sortSelect').value,scoreSortDirection)<=0)};});
  assert.equal(partition.badAfter,false,sort);assert.ok(partition.insideValid,sort);
 }

 // A constant that is only known from another edition is marked as a historical reference.
 await page.evaluate(v=>{const s=document.querySelector('#constantVersion');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));},'24000');await page.waitForFunction(()=>constantVersion===24000&&!queryBusy);
 await page.evaluate(()=>detail(rows.find(r=>r.id===2681&&r.level_index===2)));
 assert.match(await page.locator('.constant-history-note').innerText(),/历史参考定数 10.1/);assert.match(await page.locator('.constant-history-note').innerText(),/尚无 X-VERSE 单独确认/);
 await page.evaluate(()=>document.querySelector('#detailDialog').close());

 // A version title is achieved, confirmed by the MASTER charts, or still locked.
 await page.evaluate(()=>{window.fixtureBase88=current;const trophy=activeVersionTrophies().find(t=>t.name==='Spirit of VERSE');if(!trophy)throw Error('Missing real VERSE requirements');window.fixtureTitle88=trophy;window.fixtureScores88=titleRequirements(trophy,versionProgressRows()).map(r=>({id:r.id,level_index:r.level_index,score:1010000,full_combo:'alljusticecritical'}));});
 for(const phase of ['locked','confirmed','missing0','missing1','missing2','missing3','achieved']){
  await page.evaluate(phase=>{let scores=window.fixtureScores88;if(phase==='locked')scores=[];if(phase==='confirmed')scores=scores.filter(r=>r.level_index===3);if(phase.startsWith('missing')){const d=Number(phase.slice(-1)),first=scores.find(r=>r.level_index===d);scores=scores.filter(r=>r!==first);}current={...window.fixtureBase88,key:'demo-fixture88',player:{...window.fixtureBase88.player,name:'称号测试（非真实玩家）'},scores,demoNationalScores:scores};trophyVersionName='VERSE';trophyDetailId=window.fixtureTitle88.id;tab='versions';render();},phase);
  const title=await page.evaluate(()=>{const p=titleAchievement(window.fixtureTitle88,versionProgressRows()),small=document.querySelector('[data-title-progress="'+window.fixtureTitle88.id+'"]'),selected=document.querySelector('.selected-title'),style=e=>{const s=getComputedStyle(e.querySelector('.trophy-sticker,.version-title-crop'));return {filter:s.filter,opacity:Number(s.opacity)}};return {computed:{confirmed:p.confirmed,achieved:p.achieved,complete:p.complete,total:p.total},smallState:small.dataset.titleState,detailState:selected.dataset.titleState,smallStyle:style(small),detailStyle:style(selected),verdict:selected.querySelector('.title-verdict').textContent,confirmation:!!selected.querySelector('.title-confirmation88')};});
  const achieved=phase==='achieved',confirmed=!['locked','missing3'].includes(phase);assert.equal(title.computed.achieved,achieved);assert.equal(title.computed.confirmed,confirmed);assert.equal(title.smallState,achieved?'achieved':confirmed?'confirmed':'locked');assert.equal(title.detailState,title.smallState);for(const style of [title.smallStyle,title.detailStyle]){if(achieved){assert.ok(!style.filter.includes('grayscale'));assert.equal(style.opacity,1);}else{assert.ok(style.filter.includes('grayscale(1)'));assert.ok(style.opacity<1);}}
  if(achieved){
   for(const target of ['.trophy-card.title-achieved','.selected-title.title-achieved']){
    const drift=await page.locator('#versionPage '+target+' .ver-fx-sticker').first().evaluate(fx=>{
     const box=fx.getBoundingClientRect(),face=fx.querySelector('img').getBoundingClientRect();
     return Math.max(...['x','y','width','height'].map(k=>Math.abs(box[k]-face[k])));
    });
    assert.ok(drift<1,`Version trophy face and glow differ by ${drift}px in ${target}`);
   }
  }
  if(!achieved)assert.equal(title.verdict,'未达成');assert.equal(title.confirmation,confirmed&&!achieved);
 }

 // Browsing as a guest writes nothing.
 assert.deepEqual(writes,[]);
 await page.evaluate(()=>handleSignedOut());await ready('sample-rainbow');
 assert.deepEqual(errors,[]);
}finally{
 await browser.close();
 await server.close();
}
console.log('PASS demo-records-browser: sample players match their labels, B50 modes and averages, OP order, historical constants, version titles, no writes as a guest.');
