import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

// Guard the intended light/dark split and worst-case glass contrast, even if artwork fails.
const annualSource=new TextDecoder('utf-8',{fatal:true}).decode(await readFile('src/annual-report.js'));
assert.ok(!annualSource.includes('\ufffd'),'Annual report must contain clean UTF-8');
const themes=vm.runInNewContext(annualSource.slice(annualSource.indexOf('const THEMES='),annualSource.indexOf('const DIFFICULTIES='))+';THEMES');
const luminance=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const hexRgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
for(const [key,t] of Object.entries(themes)){
 assert.equal(t.mode,['paradiselost','star'].includes(key)?'dark':'light');
 const [r,g,b,alpha]=t.card.match(/[\d.]+/g).map(Number);
 for(const under of [0,255]){
  const background=[r,g,b].map(v=>v*alpha+under*(1-alpha));
  for(const [ink,min] of [['ink',7],['muted',4.5],['label',4.5]])assert.ok(contrast(hexRgb(t[ink]),background)>=min,`${key}/${ink} glass contrast`);
 }
}
const annualCss=await readFile('src/annual-report.css','utf8');
assert.doesNotMatch(annualCss,/!important|:not\(#_/);

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const previewDir=path.join(os.tmpdir(),'opencode');
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 assert.equal(requests.some(p=>p.includes('annual-report')),false,'Annual assets must not load on boot');
 await page.locator('#openToolboxBtn').click();
 await page.locator('[data-toolbox-id="annual-report"]').click();
 await page.locator('#annualReportDialog[open]').waitFor();
 const waitRender=()=>page.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true',{},{timeout:20000});
 const tab=name=>page.locator(`[data-ar-tab="${name}"]`).click();
 const fill=(name,value)=>page.locator(`[data-ar-field="${name}"]`).fill(value);
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')));
 await waitRender();
 assert.ok(requests.includes('/chunks/annual-report.js'));
 assert.ok(requests.includes('/theme-css/annual-report.css'));
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.ok(await page.locator('#toolboxDialog').evaluate(d=>d.open));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='toolboxDialog');
 await page.keyboard.press('Escape');
 // Guest/demo growth action stacks; parent scroll and state survive.
 await page.evaluate(()=>openGrowth79());
 await page.locator('#growth79Dialog [data-growth-annual]').click();
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.ok(await page.locator('#growth79Dialog').evaluate(d=>d.open));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='growth79Dialog');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>window.openAnnualReportDialog());
 await page.locator('[data-ar-action="example"]').click();
 await tab('stats');
 const fields={playerName:'星野★小奏 · 年度回忆',trophyText:'踏过星河，热爱不熄',ratingStart:'16.42',ratingEnd:'17.17',ratingPeak:'17.20','tiles.0.label':'我的自定义战绩','tiles.0.value':'116,354.27','tiles.0.caption':'今年最想收藏的瞬间',keyword:'推分永动机',tags:'#紫谱专精 #夜猫子出勤 #双推选手 #手癖克星 #第五项不画'};
 for(const [key,val] of Object.entries(fields))await fill(key,val);
 await page.locator('[data-ar-keyword="理论值猎手"]').click();
 assert.equal((await draft()).keyword,'理论值猎手');await fill('keyword',fields.keyword);
 await tab('highlights');
 const song=await page.evaluate(()=>rows.find(r=>r.level_index===3&&r.played&&r.title&&r.id>0));
 assert.ok(song,'Demo should have real played charts');
 await page.locator('[data-ar-search="0"]').fill(String(song.id));
 await page.locator(`[data-ar-results="0"] [data-ar-song-id="${song.id}"]`).first().click();
 const selected=(await draft()).songs[0];assert.equal(selected.songId,String(song.id));assert.equal(selected.title,song.title);assert.ok(selected.score,'Selected played chart must retain its real score');
 const searchCases=await page.evaluate(()=>{
  const alias=[...aliasIndex].find(([id,a])=>a?.some(v=>v.length>1)&&rows.some(r=>Number(r.id)===Number(id)));
  const roman=Object.entries(pinyinData).find(([id,a])=>Array.isArray(a)&&a.some(v=>/^[a-z]{3,}$/i.test(v))&&rows.some(r=>String(r.id)===id));
  return {alias:alias&&{id:alias[0],query:alias[1].find(v=>v.length>1)},pinyin:roman&&{id:roman[0],query:roman[1].find(v=>/^[a-z]{3,}$/i.test(v))}};
 });
 for(const type of ['alias','pinyin']){const q=searchCases[type];assert.ok(q,`Catalog must provide a ${type} search fixture`);await page.locator('[data-ar-search="0"]').fill(q.query);await page.locator(`[data-ar-results="0"] [data-ar-song-id="${q.id}"]`).first().waitFor();}
 await page.locator('[data-ar-search="0"]').fill('');
 await fill('songs.0.note','打了 40 遍，终于稳过尾杀！');
 await fill('songs.1.songId','');await fill('songs.1.title','手写的年度歌曲 · 星と約束のメロディー');
 await fill('songs.1.artist','我的机厅伙伴');await fill('songs.1.score','1,009,999');
 await page.locator('[data-ar-field="songs.1.difficulty"]').selectOption('ULT');
 await page.locator('[data-ar-field="songs.1.lamp"]').selectOption('AJ');
 await fill('songs.1.note','属于我们自己的那一首歌。');
 await fill('milestones.0.date','03月');await fill('milestones.0.text','Rating 首破 17.00，踏入虹极');
 await fill('milestones.1.date','08月');await fill('milestones.1.text','和小伙伴一起拿下最喜欢的歌');
 await tab('memo');
 await fill('summaryText','从第一次手忙脚乱，到终于与旋律共鸣。\n那些差一点的分数，和成功时的欢呼，都成为这一年闪亮的收藏。谢谢一起出勤的朋友，也谢谢没有放弃的自己。');
 await fill('nextGoal','2027 目标：冲击 17.50 · 14+ 全 SSS+ · 多约小伙伴出勤');
 await fill('thanks','每一位一起出勤的伙伴');await fill('footerNote','DeepChuni · 2026 CHUNITHM Annual Archive');
 await tab('style');await fill('year','2026');
 async function inspectPixels(height){
  await waitRender();const pixels=await page.locator('#ar-canvas').evaluate(c=>{
   const ctx=c.getContext('2d');let sum=0,sq=0,n=0;const colors=new Set();
   for(let y=0;y<c.height;y+=31)for(let x=0;x<c.width;x+=29){const p=ctx.getImageData(x,y,1,1).data;const v=(p[0]+p[1]+p[2])/3;sum+=v;sq+=v*v;n++;colors.add(`${p[0]},${p[1]},${p[2]}`);}
   const sample=ctx.getImageData(980,c.height===1350?600:740,1,1).data;
   const stage=c.closest('.ar-stage'),rect=c.getBoundingClientRect();
   return {w:c.width,h:c.height,variance:sq/n-(sum/n)**2,colors:colors.size,cardBrightness:(sample[0]+sample[1]+sample[2])/3,stageBackground:stage&&getComputedStyle(stage).backgroundColor,shadow:getComputedStyle(c).boxShadow,ratio:rect.width/rect.height};
  });
  assert.equal(pixels.w,1080);assert.equal(pixels.h,height);assert.ok(pixels.variance>200&&pixels.colors>400,JSON.stringify(pixels));
  assert.ok(pixels.stageBackground&&!/rgba\(0, 0, 0, 0\)/.test(pixels.stageBackground),'Preview has a gallery mat');
  assert.notEqual(pixels.shadow,'none','The poster casts its own shadow');
  assert.ok(Math.abs(pixels.ratio-1080/height)<.01,'The displayed poster preserves its intrinsic aspect ratio');
  return pixels;
 }
 const hashes=[];
 for(const [theme,layout,height] of [['xvx','poster',1920],['paradiselost','poster',1920],['mate','poster',1920],['luminous','card',1350],['sun','poster',1920],['star','poster',1920]]){
  await page.locator(`[data-ar-theme="${theme}"]`).click();await page.locator('[data-ar-field="layout"]').selectOption(layout);const pixels=await inspectPixels(height);
  assert.ok(themes[theme].mode==='light'?pixels.cardBrightness>190:pixels.cardBrightness<100,`${theme} must retain its intended light/dark surface`);
  const url=await page.locator('#ar-canvas').evaluate(c=>c.toDataURL('image/png'));hashes.push(url.slice(-5000));
  if(process.env.SAVE_ANNUAL_PREVIEWS==='1'){
   await mkdir(previewDir,{recursive:true});await writeFile(path.join(previewDir,`annual-preview-${theme}.png`),Buffer.from(url.split(',')[1],'base64'));
  }
 }
 assert.equal(new Set(hashes).size,6,'Six themes must produce distinct images');
 // Bright art must not turn dark glass into a light card (or dim the crystal editions).
 for(const theme of Object.keys(themes)){
  await page.locator(`[data-ar-theme="${theme}"]`).click();
  for(const [layout,height] of [['poster',1920],['card',1350]]){
   await page.locator('[data-ar-field="layout"]').selectOption(layout);
   for(const opacity of ['0','0.8']){
    await page.locator('[data-ar-field="bgOpacity"]').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},opacity);
    const pixels=await inspectPixels(height);
    assert.ok(themes[theme].mode==='light'?pixels.cardBrightness>190:pixels.cardBrightness<100,`${theme}/${layout}/${opacity} art intensity`);
   }
  }
 }
 await page.locator('[data-ar-theme="star"]').click();
 await page.locator('[data-ar-field="layout"]').selectOption('poster');
 await page.locator('[data-ar-field="bgOpacity"]').evaluate(el=>{el.value='0.36';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await tab('highlights');
 for(const lamp of ['AJC','AJ','FC','SSS+','SSS']){await page.locator('[data-ar-field="songs.1.lamp"]').selectOption(lamp);await inspectPixels(1920);}
 await page.locator('[data-ar-field="songs.1.lamp"]').selectOption('AJ');await tab('style');
 assert.ok(requests.includes('/jacket/'+song.id),'Real jackets must load');
 await page.locator('[data-ar-field="watermark"]').uncheck();await inspectPixels(1920);assert.equal((await draft()).watermark,false);
 await page.locator('[data-ar-field="watermark"]').check();
 await page.locator('[data-ar-field="bgOpacity"]').evaluate(el=>{el.value='0.8';el.dispatchEvent(new Event('input',{bubbles:true}));});await inspectPixels(1920);assert.equal((await draft()).bgOpacity,.8);
 await page.locator('[data-ar-field="bgOpacity"]').evaluate(el=>{el.value='0.36';el.dispatchEvent(new Event('input',{bubbles:true}));});await waitRender();
 // Native PNG download and clipboard-denied fallback remain usable.
 const downloadPromise=page.waitForEvent('download');await page.locator('[data-ar-action="save"]').click();const download=await downloadPromise;
 assert.equal(download.suggestedFilename(),'DeepChuni_AnnualReport_2026.png');
 const png=await readFile(await download.path());assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1920);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async items=>{const blob=await items[0].getType('image/png');window.__annualCopiedPng={type:blob.type,size:blob.size};}}}));
 await page.locator('[data-ar-action="copy"]').click();await page.waitForFunction(()=>window.__annualCopiedPng?.size>10000);
 assert.equal(await page.evaluate(()=>window.__annualCopiedPng.type),'image/png');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async()=>{throw new Error('denied');}}}));
 const copyFallback=page.waitForEvent('download');await page.locator('[data-ar-action="copy"]').click();await copyFallback;assert.match(await page.locator('.ar-status').textContent(),/复制不可用/);
 // The lazy export overlay is used in WeChat/QQ, above the annual dialog.
 const ua=await page.evaluate(()=>navigator.userAgent);
 await page.evaluate(()=>Object.defineProperty(navigator,'userAgent',{configurable:true,value:'MicroMessenger AnnualReportTest'}));
 await page.locator('[data-ar-action="save"]').click();await page.locator('#wechatSaveOverlay127[open] img').waitFor();assert.equal(await page.evaluate(()=>DialogStack.top().id),'wechatSaveOverlay127');
 await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');await page.evaluate(value=>Object.defineProperty(navigator,'userAgent',{configurable:true,value}),ua);
 const saved=await draft();await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());await tab('stats');
 assert.equal(await page.locator('[data-ar-field="playerName"]').inputValue(),fields.playerName);
 assert.equal((await draft()).songs[1].title,saved.songs[1].title);
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);await page.evaluate(()=>window.openAnnualReportDialog());await tab('stats');
 assert.equal(await page.locator('[data-ar-field="playerName"]').inputValue(),fields.playerName,'Draft must survive a full reload');
 await waitRender();await page.locator('.ar-canvas-button').click();await page.locator('#ar-lightbox[open]').waitFor();await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');
 // Pure manual, extreme text and invalid assets still render, with empty timeline omitted.
 await page.locator('[data-ar-action="reset"]').click();await tab('stats');
 await fill('playerName','超长玩家名字星空'.repeat(24));await fill('trophyText','非常长的中文称号'.repeat(25));
 await fill('tiles.0.value','123,456,789,123,456,789');await tab('highlights');await fill('songs.0.title','とても長い日本語の曲名と中国語标题'.repeat(15));
 await fill('songs.0.songId','999999999');await tab('memo');await fill('summaryText',('中文与 Latin words 混排，每一次出勤都值得纪念。\n').repeat(28));
 await fill('nextGoal','明年的目标'.repeat(35));await fill('thanks','所有伙伴'.repeat(40));
 await tab('style');await page.locator('[data-ar-field="layout"]').selectOption('card');await inspectPixels(1350);
 // Local uploads never send image data to a server; clear restores the profile source.
 await page.locator('#ar-avatar-upload').setInputFiles({name:'avatar.png',mimeType:'image/png',buffer:png});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).avatarData.startsWith('data:image/png'));
 await waitRender();await page.locator('[data-ar-action="clear-avatar"]').click();assert.equal((await draft()).avatarData,'');
 // Guest autofill never invents attendance or PC. Snapshot totals are explicitly labelled.
 await page.locator('[data-ar-action="autofill"]').click();
 assert.equal((await draft()).tiles[1].value,'—');assert.match((await draft()).tiles[2].caption,/非年度 PC/);
 // Authenticated source fixture, annual API values and missing-data/error/race fallbacks.
 await page.keyboard.press('Escape');
 const registration=await page.request.post(server.url+'/api/auth/register',{headers:{Origin:server.url},data:{username:'annual_studio_test',password:'annual-studio-test-2026',displayName:'年报测试玩家'}});assert.equal(registration.status(),201);
 const account=(await (await page.request.get(server.url+'/api/session')).json()).user;assert.ok(account?.id);
 await page.evaluate(user=>{
  siteUser=user;cloudSources=[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];
  const fixtureScores=rows.filter(r=>r.played&&r.level_index===3).slice(0,8).map(r=>({id:r.id,level_index:r.level_index,score:r.score,full_combo:r.full_combo}));
  window.__annualProfileFixture={...current,key:'cloud-annual-test-source',ownerId:user.id,sourceId:'annual-test-source',demo:false,demoScope:null,demoId:null,empty:false,player:{...current.player,name:user.display_name},preferences:{...current.preferences,displayName:user.display_name},meta:{...current.meta,provider:'浏览器测试档案'},scores:fixtureScores};
  activate(window.__annualProfileFixture);setAccountBtnLabel(user.display_name);applyAccessUI();renderAccountCenter();
 },account);
 await page.route('**/api/sources/annual-test-source/growth?**',r=>r.fulfill({json:{points:[]}}));
 await page.route('**/api/annual/summary?**',r=>r.fulfill({json:{ok:true,hasData:true,summary:{ratingJourney:{start:15.25,peak:17.23},activeDays:42,longestStreak:8,syncStats:{totalSnapshots:23,totalUpdatedCharts:456},minigames:{dailyPlays:31,dailyWins:22},qqTotalCommands:123}}}));
 await page.evaluate(()=>openGrowth79('annual-test-source'));await page.locator('#growth79Dialog .growth-tabs107 [data-growth-annual]').click();
 await page.locator('[data-ar-action="autofill"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).source==='当前档案与站内年度统计');
 assert.equal((await draft()).ratingStart,'15.25');assert.equal((await draft()).ratingPeak,'17.23');assert.equal((await draft()).tiles[1].value,'42 天');
 await tab('stats');await page.locator('[data-ar-annual-tile="0"]').click();await page.locator('#ar-stat-picker[open]').waitFor();await page.locator('#ar-stat-picker button').filter({hasText:'QQ 指令'}).click();
 assert.equal((await draft()).tiles[0].value,'123 次');
 await page.unroute('**/api/annual/summary?**');await page.route('**/api/annual/summary?**',r=>r.fulfill({status:503,json:{error:'temporarily unavailable'}}));
 await page.locator('[data-ar-action="autofill"]').click();await page.waitForFunction(()=>document.querySelector('.ar-status').textContent.includes('暂不可用'));
 await page.unroute('**/api/annual/summary?**');await page.route('**/api/annual/summary?**',r=>r.fulfill({json:{ok:true,hasData:false}}));
 await page.locator('[data-ar-action="autofill"]').click();assert.match(await page.locator('.ar-status').textContent(),/暂无站内统计/);
 await page.unroute('**/api/annual/summary?**');
 let releaseSummary;const summaryGate=new Promise(resolve=>releaseSummary=resolve);
 await page.route('**/api/annual/summary?**',async r=>{await summaryGate;await r.fulfill({json:{hasData:true,summary:{ratingJourney:{start:1,peak:2},activeDays:999}}});});
 await page.locator('[data-ar-action="autofill"]').click();await fill('playerName','统计请求期间的手动编辑');releaseSummary();
 await page.waitForFunction(()=>!document.querySelector('[data-ar-action="autofill"]').disabled);assert.equal((await draft()).playerName,'统计请求期间的手动编辑');assert.notEqual((await draft()).ratingStart,'1.00');
 // All six required geometries, both data personas, Classic and Clean light/dark.
 for(const persona of ['guest','authenticated']){
  await page.evaluate(({persona,user})=>{siteUser=persona==='guest'?null:user;cloudSources=persona==='guest'?[]:[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];activate(persona==='guest'?demoAccount():window.__annualProfileFixture);setAccountBtnLabel(persona==='guest'?'登录 / 注册':user.display_name);applyAccessUI();}, {persona,user:account});
  assert.equal(await page.evaluate(()=>!!siteUser),persona==='authenticated');
  for(const [style,theme,scheme] of [['classic','xvx','light'],['classic','paradiselost','dark'],['clean','xvx','light'],['clean','paradiselost','dark']]){
   await page.evaluate(async({style,theme,scheme})=>{localStorage.setItem('chuni-art-theme',theme);applyVisualTheme();await window.DeepChuniCleanUI174.setStyle(style);window.DeepChuniCleanUI174.setScheme(scheme);},{style,theme,scheme});
   for(const [w,h] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
    await page.setViewportSize({width:w,height:h});
    for(const name of ['style','stats','highlights','memo']){
     await tab(name);
     const geometry=await page.evaluate(()=>{const d=document.getElementById('annualReportDialog');const btn=d.querySelector('[data-ar-action="save"]').getBoundingClientRect();const workspace=d.querySelector('.ar-workspace'),title=d.querySelector('h2'),head=d.querySelector('.dialoghead');return {page:document.documentElement.scrollWidth-innerWidth,dialog:d.scrollWidth-d.clientWidth,workspace:workspace.scrollWidth-workspace.clientWidth,button:btn.bottom<=innerHeight&&btn.left>=0,headerHeight:head.getBoundingClientRect().height,titleHeight:title.getBoundingClientRect().height,titleOverflow:title.scrollWidth-title.clientWidth,overflow:[...d.querySelectorAll('input,select,textarea,.ar-tabs,.ar-themes,.ar-edit-card')].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+1&&e.tagName!=='INPUT'&&e.tagName!=='TEXTAREA').map(e=>e.className)};});
     assert.equal(geometry.page,0,`${persona}/${style}/${theme}/${w}x${h}/${name} page overflow`);assert.equal(geometry.dialog,0,JSON.stringify(geometry));assert.equal(geometry.workspace,0,JSON.stringify(geometry));assert.ok(geometry.button,'Export must stay visible');assert.deepEqual(geometry.overflow,[]);
     assert.ok(geometry.headerHeight<76&&geometry.titleHeight<30&&geometry.titleOverflow<=1,'Header must stay a compact single line: '+JSON.stringify(geometry));
     if(process.env.SAVE_ANNUAL_PREVIEWS==='1'&&persona==='authenticated'&&name==='style'&&[375,1440].includes(w)){await page.screenshot({path:path.join(previewDir,`annual-studio-${style}-${scheme}-${w}.png`)});}
    }
   }
  }
 }
 // Literal UTF-8 source strings: no replacement characters, including Chinese labels.
 for(const f of ['src/annual-report.js','src/annual-report.css']){const source=await readFile(f,'utf8');assert.ok(!source.includes('\ufffd'),f+' contains replacement characters');}
 assert.deepEqual(errors,[],'Unexpected browser errors: '+errors.join('; '));
 await ctx.close();console.log('PASS annual-report-browser: lazy loading, stacked dialogs, editable drafts, 6 themes × 2 layouts × 2 art extremes, ink contrast, metallic badges, PNG, autofill, 2 personas × 4 skins × 6 viewports × 4 tabs');
}finally{await browser.close();await server.close();}
