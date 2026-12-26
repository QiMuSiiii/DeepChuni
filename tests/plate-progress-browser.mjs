import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

// 1. Pure domain rule verification for CN (pre-MATE) vs INTL / JP (MATE)
const domainSrc=await readFile('src/domain.js','utf8');
const ctxObj={console};
vm.createContext(ctxObj);
vm.runInContext(domainSrc,ctxObj);
const {evaluatePossessionBoardProgress,computeEarnedPossessionBoard108}=ctxObj;
assert.equal(typeof evaluatePossessionBoardProgress,'function','evaluatePossessionBoardProgress must be defined in src/domain.js');

const mkRow=(id,level_index,score,extra={})=>({
 id,level_index,title:`Song ${id}`,level:'14',constant:14.2,
 played:score!=null,score,opLocked:false,deleted:false,...extra
});

// All MAS/ULT at 1,000,000 (SS), Rating 16.50, OP 99.50%:
// - CN (pre-MATE): Platina (needs SS for platina, SSS for rainbow)
// - INTL / JP (MATE): Rainbow (needs SS for rainbow)
const ssRows=[
 mkRow(1,2,950000), // EXPERT ignored
 mkRow(1,3,1000000),
 mkRow(2,4,1000000),
 mkRow(3,3,800000,{deleted:true}), // deleted ignored
 mkRow(4,3,800000,{opLocked:true}) // opLocked ignored
];
const cnSS=evaluatePossessionBoardProgress(ssRows,99.50,16.50,'cn',{op:99500,max:100000});
assert.equal(cnSS.ruleKey,'pre-mate');
assert.equal(cnSS.earned,'platina');
assert.equal(cnSS.earned,computeEarnedPossessionBoard108(ssRows,99.50,16.50,'cn'));
assert.deepEqual(JSON.parse(JSON.stringify(cnSS.tiers.map(t=>[t.id,t.needPct,t.needGrade,t.needScore,t.achieved]))),[
 ['silver',null,'S',975000,true],
 ['gold',97.5,'S+',990000,true],
 ['platina',99,'SS',1000000,true],
 ['rainbow',99.5,'SSS',1007500,false]
]);

for(const region of ['intl','jp']){
 const mateSS=evaluatePossessionBoardProgress(ssRows,99.50,16.50,region,{op:99500,max:100000});
 assert.equal(mateSS.ruleKey,'mate');
 assert.equal(mateSS.earned,'rainbow');
 assert.equal(mateSS.earned,computeEarnedPossessionBoard108(ssRows,99.50,16.50,region));
 assert.deepEqual(JSON.parse(JSON.stringify(mateSS.tiers.map(t=>[t.id,t.needPct,t.needGrade,t.needScore,t.achieved]))),[
  ['silver',null,'S',975000,true],
  ['gold',97.5,'S',975000,true],
  ['platina',99,'S+',990000,true],
  ['rainbow',99.5,'SS',1000000,true]
 ]);
}

// OP% truncation (99.499 -> 99.49 < 99.5) and OP gap check
const truncRes=evaluatePossessionBoardProgress(ssRows,99.499,16.50,'jp',{op:99499,max:100000});
assert.equal(truncRes.earned,'platina');
const rbTier=truncRes.tiers.find(t=>t.id==='rainbow');
assert.equal(rbTier.opPctMet,false);
assert.ok(Math.abs(rbTier.opGap-1)<1e-6,`Expected opGap=1, got ${rbTier.opGap}`);

// Rating < 16.00 blocks all tiers even with AJC + 100% OP
const lowRt=evaluatePossessionBoardProgress([mkRow(1,3,1010000)],100,15.99,'cn',{op:1000,max:1000});
assert.equal(lowRt.earned,'none');
assert.equal(lowRt.ratingMet,false);
assert.ok(lowRt.tiers.every(t=>!t.achieved));

// Unplayed MAS blocks all tiers
const unplayedRes=evaluatePossessionBoardProgress([mkRow(1,3,1009000),mkRow(2,3,null)],99.6,17.0,'jp',{op:99600,max:100000});
assert.equal(unplayedRes.earned,'none');
assert.equal(unplayedRes.unplayedCount,1);

// 2. Real browser verification across viewports, themes, and regions
const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const errors=[];
const shotDir=process.env.SAVE_PLATE_SHOTS||'';
if(shotDir)await mkdir(shotDir,{recursive:true});

try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);

 await page.locator('nav [data-tab="versions"]').click();
 await page.locator('#versionPage .version-subtabs120').waitFor({state:'visible'});

 // Verify exact 5-tab order with 底板进度 between 段位进度 and 地图奖励
 const labels=await page.locator('#versionPage .version-subtabs120 [data-ver-subtab]').allTextContents();
 assert.deepEqual(labels,['版本称号','段位进度','底板进度','地图奖励','我的角色']);

 // Open 底板进度
 await page.locator('#versionPage [data-ver-subtab="plates"]').click();
 await page.locator('#versionPlateHost .plate-tier-grid').waitFor({state:'visible'});

 // Verify 4 tier buttons exist
 const tierLabels=await page.locator('#versionPlateHost [data-plate-tier] .plate-tier-title').allTextContents();
 assert.deepEqual(tierLabels,['银底','金底','白金底','虹底']);

 // Verify CN (pre-MATE) rules
 assert.equal(await page.locator('#plateRegion').inputValue(),'cn');
 assert.match(await page.locator('#versionPlateHost .plate-rule-pill').textContent(),/国服 · MATE 之前的规则/);
 await page.locator('#versionPlateHost [data-plate-tier="gold"]').click();
 assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 97\.50%[\s\S]*S\+（990,000）/);
 await page.locator('#versionPlateHost [data-plate-tier="platina"]').click();
 assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 99\.00%[\s\S]*SS（1,000,000）/);
 await page.locator('#versionPlateHost [data-plate-tier="rainbow"]').click();
 assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 99\.50%[\s\S]*SSS（1,007,500）/);
 await page.locator('#versionPlateHost [data-plate-tier="silver"]').click();
 const silver=await page.locator('#versionPlateHost .plate-checks').textContent();assert.match(silver,/S（975,000）/);assert.doesNotMatch(silver,/OP%/,'no OP% line when there is none to reach');
 // Board previews in both Plate Progress and Profile Editor show only the board color/tier without verbose descriptions
 const plateBannerText=(await page.locator('#versionPlateHost .plate-board-banner').textContent()).trim();
 assert.equal(plateBannerText,'银');
 assert.doesNotMatch(plateBannerText,/冰蓝银色|双刃流光|能量环框|简洁灰白/);
 await page.locator('nav [data-tab="profile"]').click();
 await page.locator('#editProfile').click();
 await page.locator('#profileEditor[open] #boardPreview').waitFor({state:'visible'});
 const editorBoardText=(await page.locator('#boardPreview').textContent()).trim();
 assert.match(editorBoardText,/^(无|银|金|白金|虹)$/);
 assert.doesNotMatch(editorBoardText,/冰蓝银色|双刃流光|能量环框|简洁灰白/);
 await page.keyboard.press('Escape');
 await page.locator('nav [data-tab="versions"]').click();
 await page.locator('#versionPage [data-ver-subtab="plates"]').click();
 await page.locator('#versionPlateHost .plate-tier-grid').waitFor({state:'visible'});

 // Verify switching to INTL and JP updates rules to MATE thresholds
 for(const [reg,label] of [['intl','国际服'],['jp','日服']]){
  await page.locator('#plateRegion').selectOption(reg);
  await page.waitForFunction(lbl=>document.querySelector('#versionPlateHost .plate-rule-pill')?.textContent?.includes(lbl),label,{timeout:15000});
  assert.match(await page.locator('#versionPlateHost .plate-rule-pill').textContent(),new RegExp(`${label} · MATE 规则`));
  await page.locator('#versionPlateHost [data-plate-tier="gold"]').click();
  assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 97\.50%[\s\S]*S（975,000）/);
  await page.locator('#versionPlateHost [data-plate-tier="platina"]').click();
  assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 99\.00%[\s\S]*S\+（990,000）/);
  await page.locator('#versionPlateHost [data-plate-tier="rainbow"]').click();
  assert.match(await page.locator('#versionPlateHost .plate-checks').textContent(),/OP% ≥ 99\.50%[\s\S]*SS（1,000,000）/);
 }

 // Switch back to CN and test filters, sort, pagination, and song detail
 await page.locator('#plateRegion').selectOption('cn');
 await page.waitForFunction(()=>document.querySelector('#versionPlateHost .plate-rule-pill')?.textContent?.includes('国服'),null,{timeout:15000});
 await page.locator('#plateStatusFilter').selectOption('all');
 await page.locator('#plateDiffFilter').selectOption('3');
 await page.locator('#plateSortMode').selectOption('const_desc');
 for(const width of [320,375,1440]){
  const size=page.viewportSize();await page.setViewportSize({width,height:900});
  assert.ok(await page.locator('#versionPlateHost .plate-detail-card').evaluate(e=>e.scrollWidth-e.clientWidth)<=1,'the plate panel fits its card at '+width);
  await page.setViewportSize(size);
 }
 const firstCard=page.locator('#versionPlateHost [data-plate-song]').first();
 await firstCard.waitFor({state:'visible'});
 if(await page.locator('#plateNext').isEnabled()){
  await page.locator('#plateNext').click();
  assert.match(await page.locator('#versionPlateHost .group-pagination span').textContent(),/^2 \//);
  await page.locator('#platePrev').click();
 }
 await firstCard.click();
 await page.locator('#detailDialog[open]').waitFor({state:'visible'});
 await page.keyboard.press('Escape');

 // Multi-viewport & multi-theme single-row 5-button no-wrap / zero-overflow verification
 const themes=[
  ['classic','xvx','light'],
  ['classic','mate','light'],
  ['classic','paradiselost','dark'],
  ['clean','xvx','light'],
  ['clean','paradiselost','dark']
 ];
 const viewports=[[320,568],[375,812],[390,844],[812,375],[768,1024],[1024,768],[1440,900]];

 for(const [style,theme,scheme] of themes){
  await page.evaluate(async({style,theme,scheme})=>{
   localStorage.setItem('chuni-art-theme',theme);
   applyVisualTheme();
   if(window.DeepChuniCleanUI174){
    await window.DeepChuniCleanUI174.setStyle(style);
    window.DeepChuniCleanUI174.setScheme(scheme);
   }
  },{style,theme,scheme});
  for(const [w,h] of viewports){
   await page.setViewportSize({width:w,height:h});
   const check=await page.evaluate(()=>{
    const tabs=[...document.querySelectorAll('#versionPage .version-subtabs120 [data-ver-subtab]')];
    const rects=tabs.map(b=>{const r=b.getBoundingClientRect();return {text:b.textContent.trim(),top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,scrollW:b.scrollWidth,clientW:b.clientWidth};});
    const baseTop=rects[0]?.top??0;
    const sameRow=rects.length===5&&rects.every(r=>Math.abs(r.top-baseTop)<=1.5&&r.height<=42);
    const noTrunc=rects.every(r=>r.scrollW<=r.clientW+1);
    const ordered=rects.every((r,i)=>i===0||r.left>=rects[i-1].right-1);
    const pageOverflow=document.documentElement.scrollWidth-window.innerWidth;
    const host=document.querySelector('#versionPlateHost');
    const hostOverflow=host?host.scrollWidth-host.clientWidth:0;
    return {sameRow,noTrunc,ordered,pageOverflow,hostOverflow,rects};
   });
   assert.ok(check.sameRow,`${style}/${theme}/${scheme} @ ${w}x${h} 5 subtabs wrapped: ${JSON.stringify(check.rects)}`);
   assert.ok(check.noTrunc,`${style}/${theme}/${scheme} @ ${w}x${h} subtab text truncated: ${JSON.stringify(check.rects)}`);
   assert.ok(check.ordered,`${style}/${theme}/${scheme} @ ${w}x${h} subtab overlap: ${JSON.stringify(check.rects)}`);
   assert.ok(check.pageOverflow<=1,`${style}/${theme}/${scheme} @ ${w}x${h} page overflow=${check.pageOverflow}`);
   assert.ok(check.hostOverflow<=1,`${style}/${theme}/${scheme} @ ${w}x${h} plate host overflow=${check.hostOverflow}`);
   if(shotDir&&style==='classic'&&theme==='xvx'&&[1440,390,320].includes(w)){
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(shotDir,`plate-xvx-${w}x${h}.png`),fullPage:false});
   }
   if(shotDir&&style==='classic'&&theme==='paradiselost'&&[1440,390].includes(w)){
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(shotDir,`plate-pl-${w}x${h}.png`),fullPage:false});
   }
  }
 }

 assert.deepEqual(errors,[],'Unexpected page errors: '+errors.join('; '));
 await ctx.close();
 console.log('PASS plate-progress-browser: CN/INTL/JP rules, 4 tiers, filters/sort/detail, 5-tab single-row no-wrap across 5 skins x 7 viewports');
}finally{
 await browser.close();
 await server.close();
}
