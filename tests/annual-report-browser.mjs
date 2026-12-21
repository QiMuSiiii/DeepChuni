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
assert.match(annualCss,/^@layer components \{/);
assert.doesNotMatch(annualCss,/!important|:not\(#_/);

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const previewDir=path.join(os.tmpdir(),'opencode');
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 // Measure actual glyph bounds and sample the backing immediately before each draw.
 // Keep the probe out of production and associate readings with the committed canvas.
 await page.addInitScript(()=>{
  const proto=CanvasRenderingContext2D.prototype;
  const fill=proto.fillText,draw=proto.drawImage;
  const swatch=document.createElement('canvas');swatch.width=swatch.height=1;
  const ink=swatch.getContext('2d',{willReadFrequently:true});
  const pixel=(ctx,x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
  proto.fillText=function(str,x,y,...args){
   const c=this.canvas;
   if(str&&!c.id&&((c.width===1080&&[1350,1920].includes(c.height))||(c.width===1920&&c.height===1080))){
    const m=this.measureText(str);
    const left=x-m.actualBoundingBoxLeft,right=x+m.actualBoundingBoxRight,top=y-m.actualBoundingBoxAscent,bottom=y+m.actualBoundingBoxDescent;
    const samples=[];
    for(const f of [.08,.3,.5,.7,.92]){
     const xx=Math.floor(left+(right-left)*f),yy=Math.floor((top+bottom)/2);
     ink.setTransform(1,0,0,1,-xx,-yy);ink.fillStyle=this.fillStyle;ink.fillRect(xx,yy,1,1);
     samples.push([pixel(ink,0,0),pixel(this,xx,yy)]);
    }
    (c.reportText??=[]).push({str,left,right,top,bottom,samples});
   }
   return fill.call(this,str,x,y,...args);
  };
  proto.drawImage=function(src,...args){
   if(src.reportText)this.canvas.reportText=src.reportText;
   return draw.call(this,src,...args);
  };
 });
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 assert.equal(requests.some(p=>p.includes('annual-report')),false,'Annual assets must not load on boot');
 assert.equal(requests.includes('/api/fitted-constants'),false,'Fitted constants must not load on boot');
 // Production must discard old annual shortcuts both when reading and saving.
 await page.evaluate(()=>{
  localStorage.setItem(HOME_SHORTCUTS_KEY,JSON.stringify(['annual-report','rating','op']));
  renderHomeQuickBar();
 });
 assert.deepEqual(await page.evaluate(()=>getHomeShortcuts()),['rating','op','random']);
 assert.equal(await page.locator('#homeAnnualReport').count(),0);
 assert.deepEqual(await page.evaluate(()=>setHomeShortcuts(['annual-report','rating','op'])),['rating','op','random']);
 await page.locator('#openToolboxBtn').click();
 await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
 assert.equal(await page.locator('[data-toolbox-id="annual-report"]').count(),0,'Annual report must be hidden in production Toolbox');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>openGrowth79());
 await page.locator('#growth79Dialog[open]').waitFor();
 assert.equal(await page.locator('#growth79Dialog [data-growth-annual]').count(),0,'Annual report must be hidden in production Growth dialog');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>window.openAnnualReportDialog?.());
 assert.equal(await page.locator('#annualReportDialog[open]').count(),0,'Direct stub call must no-op on production');
 assert.equal(requests.some(p=>p.includes('annual-report')),false,'Annual assets must not load on production');
 // Test the session flag alone, then use the dev site's HTML marker on subsequent reloads.
 await page.evaluate(()=>{session79.devSite=true;setHomeShortcuts(['annual-report']);});
 await page.locator('#homeAnnualReport').waitFor();
 await page.locator('#openToolboxBtn').click();
 await page.locator('[data-toolbox-id="annual-report"]').waitFor();
 // 定数表与分数表已合并为「导出定数表」，测试站含年度报告与挑战课题共 31 项、分表与导图 6 项。
 assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(),31);
 assert.equal(await page.locator('#toolboxDialog .toolbox-item[data-toolbox-cat="export"]').count(),6);
 await page.route(server.url+'/',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text()).replace('<html lang="zh-CN">','<html lang="zh-CN" data-deepchuni-dev="1">')});
 });
 // A locally equipped main title takes priority over the synced slot.
 await page.evaluate(()=>{
  window.__originalAnnualProfile={player:current.player,preferences:current.preferences};
  current.preferences={...preferences(),trophyId:910001,trophyDisplay:{id:910001,name:'主称号',color:'platinum'}};
  current.player={...current.player,trophy:{id:910002,name:'同步称号',color:'silver'},trophySub1:{id:910003,name:'副称号',color:'gold'},
   ownedTrophies:[{id:910004,name:'我的收藏',color:'rainbow'},{id:910005,name:'尚未解锁',owned:false},{id:8754,name:'Spirit of ORIGIN',color:'image'},{id:8755,name:'Tribute of ORIGIN',color:'image'},{id:8756,name:'Legend of ORIGIN',color:'image'}]};
 });
 await page.locator('[data-toolbox-id="annual-report"]').click();
 await page.locator('#annualReportDialog[open]').waitFor();
 const click=selector=>page.locator(selector).first().click({timeout:6000});
 const action=name=>click(`[data-ar-action="${name}"]`);
 const layout=name=>page.locator('#ar-layout').selectOption(name);
 const setRange=(key,value)=>page.locator(`[data-ar-field="${key}"]`).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
 const waitRender=()=>page.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true',{},{timeout:20000});
 const tab=name=>page.locator(`[data-ar-tab="${name}"]`).click();
 const fill=(name,value)=>page.locator(`[data-ar-field="${name}"]`).fill(value);
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')));
 const trophyMode=mode=>click(`[data-ar-trophy-mode="${mode}"]`);
 const checkTrophy=async(text,style,mode='owned')=>{
  const d=await draft();
  assert.deepEqual([d.trophyText,d.trophyStyle,d.trophyMode],[text,style,mode]);
  await waitRender();
  assert.ok(await page.locator('#ar-canvas').evaluate((c,value)=>c.reportText.some(t=>t.str===value),text),'Canvas trophy: '+text);
 };
 await waitRender();
 assert.equal(await page.locator('#ar-layout').inputValue(),'sheet');
 assert.equal(requests.includes('/chunks/export.js'),false,'Opening the empty sheet does not load the decoration workshop');
 assert.equal((await inspectPixels(1080)).w,1920);
 assert.ok(requests.includes('/chunks/annual-report.js'));
 assert.ok(requests.includes('/theme-css/annual-report.css'));
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.ok(await page.locator('#toolboxDialog').evaluate(d=>d.open));
 assert.deepEqual(await page.locator('.ar-themes button').allTextContents(),['X-VERSE-X','LUMINOUS','MATE PLUS','PARADISE LOST','SUN','STAR']);
 assert.equal(await page.locator('.ar-themes small,.ar-preview-head,.ar-preview-hint,.ar-size,.ar-preview [data-ar-action]').count(),0);
 assert.doesNotMatch(await page.locator('#annualReportDialog').textContent(),/LIVE PREVIEW|PERSONAL ANNUAL ARCHIVE|1920 × 1080|拖动装饰调整位置|仅保存在本机/);
 assert.deepEqual(await page.locator('.ar-preview-bar button').evaluateAll(bs=>bs.map(b=>[b.dataset.arAction,b.textContent])),[['zoom','放大预览'],['undo','↶ 撤销'],['redo','↷ 重做']]);
 assert.deepEqual(await page.locator('[data-ar-trophy-mode]').allTextContents(),['已有称号','自行填写']);
 assert.equal(await page.locator('[data-ar-trophy][aria-pressed="true"]').getAttribute('data-ar-trophy'),'主称号');
 assert.ok((await inspectPixels(1080)).text.includes('主称号'));
 await fill('heading','年度回顾');await checkTrophy('主称号','platina');
 assert.equal(await page.locator('[data-ar-trophy="尚未解锁"]').count(),0);
 assert.equal(await page.locator('[data-ar-trophy="同步称号"]').count(),1);
 await page.locator('#ar-trophy-search').fill('收藏');
 assert.equal(await page.locator('[data-ar-trophy]').count(),1);
 await click('[data-ar-trophy="我的收藏"]');await checkTrophy('我的收藏','rainbow');
 assert.equal(await page.locator('[data-ar-trophy="我的收藏"]').getAttribute('aria-pressed'),'true');
 await action('undo');await checkTrophy('主称号','platina');
 await action('redo');await checkTrophy('我的收藏','rainbow');
 await click('[data-ar-trophy="副称号"]');await checkTrophy('副称号','gold');
 // Version titles (Spirit / Tribute / Legend of ...) show sticker textures directly without color pills, and draw texture on canvas.
 await page.locator('#ar-trophy-search').fill('Spirit of ORIGIN');
 const spiritBtn=page.locator('[data-ar-trophy="Spirit of ORIGIN"]');
 await spiritBtn.waitFor();
 assert.equal(await spiritBtn.locator('i[data-plate]').count(),0,'Version trophy must not render a color plate pill');
 const spiritImgSrc=await spiritBtn.locator('img.ar-trophy-sticker').getAttribute('src');
 assert.match(spiritImgSrc,/^\/(theme|game-art\/trophy)\//,'Version trophy must render its official sticker image');
 await spiritBtn.click();
 await waitRender();
 const spiritDraft=await draft();
 assert.equal(spiritDraft.trophyText,'Spirit of ORIGIN');
 assert.equal(spiritDraft.trophyArt,spiritImgSrc);
 assert.equal(await page.locator('#ar-canvas').evaluate(c=>c.reportText.some(t=>t.str==='Spirit of ORIGIN')),false,'Version trophy must draw its official texture instead of plain overlaid text');
 await page.locator('#ar-trophy-search').fill('');
 await action('reset-trophy');await checkTrophy('主称号','platina');
 await trophyMode('custom');await fill('trophyText','自填称号');await page.locator('#ar-trophyStyle').selectOption('copper');
 await checkTrophy('自填称号','copper','custom');
 await action('reset');await checkTrophy('主称号','platina');
 await page.evaluate(()=>{current.preferences.trophyId=null;current.player.trophy=null;});
 await action('reset');await checkTrophy('NEW COMER','normal');
 await click('[data-ar-trophy="副称号"]');await action('autofill');await checkTrophy('NEW COMER','normal');
 await click('[data-ar-trophy="副称号"]');await click('[data-ar-trophy="NEW COMER"]');await checkTrophy('NEW COMER','normal');
 await page.evaluate(()=>Object.assign(current,window.__originalAnnualProfile));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='toolboxDialog');
 await page.keyboard.press('Escape');
 // Both trophy surfaces retain their real game lists alongside the reserved site category.
 for(const [width,height] of [[320,568],[1440,900]]){
  await page.setViewportSize({width,height});
  await click('#editProfile');await click('#toggleTrophyPicker238');
  const source=page.locator('#trophySourceBar353 [data-tp-source]');
  assert.deepEqual(await source.allTextContents(),['游戏称号','站内称号']);
  assert.ok(await source.evaluateAll(buttons=>buttons.every(b=>b.offsetTop===buttons[0].offsetTop&&b.scrollWidth<=b.clientWidth+1)));
  await click('[data-tp-source="site"]');
  assert.match(await page.locator('#profileEditor #trophyList226 .tp353-site-placeholder').innerText(),/暂未开放/);
  assert.equal(await page.locator('#profileEditor').evaluate(d=>d.scrollWidth-d.clientWidth),0);
  await click('[data-tp-source="game"]');assert.equal(await page.locator('#trophyList226 .tp353-site-placeholder').count(),0);
  await click('#toggleTrophyPicker238');await page.keyboard.press('Escape');
  await click('#openToolboxBtn');await click('[data-toolbox-id="trophyGuide158"]');
  await click('#trophyGuideDialog158 [data-tr-cat="site"]');
  assert.match(await page.locator('#trophyGrid158 .tp353-site-placeholder').innerText(),/暂未开放/);
  assert.equal(await page.locator('#trophyGuideDialog158').evaluate(d=>d.scrollWidth-d.clientWidth),0);
  await click('[data-tr-cat="all"]');assert.equal(await page.locator('#trophyGrid158 .tp353-site-placeholder').count(),0);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top()?.id==='toolboxDialog');await page.keyboard.press('Escape');
 }
 // Guest/demo growth action stacks; parent scroll and state survive.
 await page.evaluate(()=>openGrowth79());
 await page.locator('#growth79Dialog [data-growth-annual]').click();
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.ok(await page.locator('#growth79Dialog').evaluate(d=>d.open));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='growth79Dialog');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>window.openAnnualReportDialog());
 await action('example');await waitRender();
 assert.ok(requests.includes('/chunks/export.js'));
 const preset=await draft();
 await fill('year','');await fill('year','2027');assert.equal((await draft()).q1,'2027年，你Rating的变化是？');await fill('year','2026');
 await fill('heading','新版抬头');await action('undo');assert.equal((await draft()).heading,preset.heading);
 await action('redo');assert.equal((await draft()).heading,'新版抬头');await action('undo');
 await page.locator('#ar-showCredit').uncheck();assert.ok(!(await inspectPixels(1080)).text.some(s=>s.includes('DEEPCHUNI ANNUAL REPORT')));await page.locator('#ar-showCredit').check();
 assert.deepEqual(preset.top10.map(v=>v.label),['最喜欢的歌曲Top1','最喜欢的角色Top1','最喜欢的谱师Top1','推分含金量Top1','游玩次数Top1','今年年末在推','明年最想玩的新歌','明年也会一直','这里可以自由发挥','这里可以自由发挥']);
 assert.ok(preset.layers.length>=2&&preset.top10.every(v=>v.caption));
 for(const theme of Object.keys(themes)){
  await click(`[data-ar-theme="${theme}"]`);
  for(const opacity of [0,.8,1]){
   await setRange('bgOpacity',opacity);const px=await inspectPixels(1080);
   assert.equal((await draft()).bgOpacity,opacity);assert.ok(requests.includes('/theme/art-'+theme+'-pc'));
   for(const str of [preset.heading,preset.title,...preset.top10.map(v=>v.label),...Array.from({length:6},(_,i)=>preset['q'+(i+1)])])assert.ok(px.text.includes(str),str);
   assert.ok(px.text.some(s=>s.includes('(+0.75)')));
   if(process.env.SAVE_ANNUAL_PREVIEWS==='1'&&opacity===.8){
    await mkdir(previewDir,{recursive:true});
    const url=await page.locator('#ar-canvas').evaluate(c=>c.toDataURL());
    await writeFile(path.join(previewDir,`annual-sheet-${theme}.png`),Buffer.from(url.split(',')[1],'base64'));
   }
  }
 }
 // Exercise a touch pointer through Chromium, including pointer capture and a single undo step.
 const touch=await ctx.newCDPSession(page);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await page.setViewportSize({width:375,height:812});await waitRender();
 const mobile=await page.locator('#annualReportDialog').evaluate(d=>{
  const editor=d.querySelector('.ar-editor'),preview=d.querySelector('.ar-preview'),canvas=d.querySelector('#ar-canvas');
  const top=preview.getBoundingClientRect().top;
  editor.scrollTop=editor.scrollHeight;
  return {top,after:preview.getBoundingClientRect().top,scrolled:editor.scrollTop,head:d.querySelector('.dialoghead').getBoundingClientRect().bottom,
   ratio:canvas.getBoundingClientRect().width/d.clientWidth,width:d.clientWidth};
 });
 assert.ok(mobile.scrolled>100&&Math.abs(mobile.top-mobile.head)<1&&mobile.top===mobile.after,JSON.stringify(mobile));
 assert.ok(mobile.width>=363&&mobile.ratio>=.92,JSON.stringify(mobile));
 for(const mode of ['poster','card']){
  await layout(mode);await waitRender();
  assert.ok((await page.locator('#ar-canvas').boundingBox()).height<=250);
  assert.ok((await page.locator('.ar-editor').boundingBox()).height>300);
 }
 await layout('sheet');await waitRender();
 const penguin=page.locator('[data-ar-layer="0"]');await penguin.scrollIntoViewIfNeeded();
 const rect=await penguin.boundingBox(),start={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x-42,y:start.y-20}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[0].x<.9);
 await action('undo');assert.deepEqual((await draft()).layers,preset.layers);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});await touch.detach();
 await page.setViewportSize({width:1440,height:900});await tab('style');
 await action('reset');await tab('stats');
 for(const n of [1,3,4,5,6]){
  await fill('q'+n,'自定义问题 '+n);await fill('answer'+n,'回答 '+n+' · 今年的 CHUNITHM！\n'+'日中英 Latin'.repeat(25));
 }
 await tab('highlights');await fill('q2','我的十个瞬间');
 const edited=await inspectPixels(1080);
 for(const n of [1,3,4,5,6])assert.ok(edited.text.includes('自定义问题 '+n)&&edited.text.some(v=>v.startsWith('回答 '+n)));
 assert.ok(edited.text.includes('我的十个瞬间'));
 assert.equal(await page.locator('[data-ar-slot]').count(),10);
 assert.equal(await page.locator('#ar-editor-panel [data-ar-character]').count(),3);
 const realSong=await page.evaluate(()=>rows.find(r=>r.played&&r.level_index===3&&r.score&&r.id>0));
 await page.locator('[data-ar-search="slot"]').fill(String(realSong.id));
 await click(`[data-ar-song-id="${realSong.id}"]`);
 assert.equal((await draft()).top10[0].caption,realSong.title);
 assert.match((await draft()).top10[0].badge,/MAS.*\d/);
 await page.waitForFunction(()=>document.querySelector('[data-ar-slot="0"] img')?.naturalWidth>0);
 await click('[data-ar-slot="1"]');await action('library');
 await page.locator('#mascotGallery[open] [data-choose-avatar]').first().waitFor();
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'mascotGallery');
 const avatarId=await page.locator('#mascotGallery [data-choose-avatar]').first().getAttribute('data-choose-avatar');
 await click('#mascotGallery [data-choose-avatar]');assert.equal((await draft()).top10[1].avatarId,avatarId);
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 await click('[data-ar-slot="2"]');await fill('top10.2.caption','我的谱师');await fill('top10.2.label','年度谱师');
 const upload={name:'transparent.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1024;c.height=640;const g=c.getContext('2d');g.fillStyle='#ef1987';g.fillRect(120,80,800,480);return c.toDataURL().split(',')[1];
 }),'base64')};
 await click('[data-ar-slot="9"]');await page.locator('#ar-slot-upload').setInputFiles(upload);
 await page.waitForFunction(()=>document.querySelector('[data-ar-slot="9"] img')?.naturalWidth===400);
 assert.ok((await inspectPixels(1080)).text.includes('我的谱师'));
 await action('clear-slot');assert.equal((await draft()).top10[9].imageData,'');
 await tab('decor');
 await page.locator('#ar-editor-panel h3 + [data-ar-action="library"]').waitFor();
 assert.equal(await page.locator('#ar-editor-panel [data-ar-character]').count(),0);
 await action('library');await page.locator('#mascotGallery[open]').waitFor();
 await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top()?.id==='annualReportDialog');
 assert.equal((await draft()).layers.length,0);
 await action('library');await click('#mascotGallery [data-choose-avatar]');
 assert.equal((await draft()).layers[0].kind,'character');await action('delete');
 await action('library');await page.locator('#avatarLibrarySearch').fill('チュウニペンギン');
 await click('#mascotGallery [data-choose-avatar="mascot-0"]');
 await action('library');await page.locator('#avatarLibrarySearch').fill('');
 await click('#mascotGallery [data-choose-avatar="custom-penguin-244"]');
 await page.locator('#ar-layers-1-variant').selectOption('portrait');
 await waitRender();
 const layerArea=()=>page.locator('#ar-canvas').evaluate(c=>{
  const pixels=c.getContext('2d').getImageData(780,460,206,100).data;
  return pixels.reduce((h,v)=>Math.imul(h^v,16777619),2166136261);
 });
 const withoutNote=await layerArea();
 await click('[data-ar-part="EX TAP"]');await waitRender();assert.notEqual(await layerArea(),withoutNote,'EX TAP must visibly draw on the sheet');
 await page.locator('#ar-category').selectOption('balloon');await click('[data-ar-part]');
 for(const cat of ['class','battle']){await page.locator('#ar-category').selectOption(cat);await click('[data-ar-part]');}
 await action('add-text');await fill('layers.6.value','贴纸测试');await page.locator('#ar-layers-6-font').selectOption('serif');await click('[data-ar-color="#2970d5"]');
 const decorated=(await draft()).layers;
 await waitRender();
 for(const path of ['/theme/mascot-0','/theme/pm-note-02'])assert.ok(requests.includes(path),path);
 assert.deepEqual(decorated.map(l=>l.variant),['full','portrait','notes','balloon','class','battle','full']);
 assert.equal(decorated[2].value,'EX TAP');assert.equal(decorated[6].color,'#2970d5');
 await page.locator('#ar-sticker-upload').setInputFiles(upload);
 await page.waitForFunction(()=>document.querySelectorAll('.ar-layers button').length===8);await waitRender();
 const before=(await draft()).layers[7];assert.equal(before.kind,'image');
 assert.deepEqual(await page.evaluate(async url=>{const i=new Image();i.src=url;await i.decode();const c=document.createElement('canvas'),g=c.getContext('2d');g.drawImage(i,0,0);return [i.width,i.height,g.getImageData(0,0,1,1).data[3]];},before.imageData),[512,320,0]);
 const handle=page.locator('[data-ar-layer="7"]');await handle.scrollIntoViewIfNeeded();
 const box=await handle.boundingBox(),mid=[box.x+box.width/2,box.y+box.height/2];
 await page.mouse.move(...mid);await page.mouse.down();await page.mouse.move(mid[0]+95,mid[1]-41,{steps:6});await page.mouse.up();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[7].x>.55);
 assert.ok((await draft()).layers[7].y<before.y);
 await page.locator('#ar-layers-7-flipX').check();await setRange('layers.7.scale',1.28);await setRange('layers.7.angle',-32);await setRange('layers.7.opacity',.85);
 const moved=(await draft()).layers[7];
 assert.deepEqual([moved.flipX,moved.scale,moved.angle,moved.opacity],[true,1.28,-32,.85]);
 await action('bottom');assert.equal((await draft()).layers[0].kind,'image');
 await action('raise');await action('lower');await action('top');
 await action('duplicate');await action('zero');await action('right');assert.ok((await draft()).layers[8].x>.5);
 await action('delete');await action('undo');assert.equal((await draft()).layers.length,9);
 await action('redo');assert.equal((await draft()).layers.length,8);
 await page.locator('#ar-select-layer').selectOption('7');await page.locator('#ar-layers-7-depth').selectOption('back');await waitRender();
 const sample=()=>page.locator('#ar-canvas').evaluate((c,l)=>[...c.getContext('2d').getImageData(c.width*l.x,c.height*l.y,1,1).data],moved);
 const behind=await sample();await page.locator('#ar-layers-7-depth').selectOption('front');await waitRender();
 const front=await sample();assert.notDeepEqual(front,behind);assert.ok(front[0]>190&&front[1]<90);
 const output=page.waitForEvent('download');await action('save');const file=await output;
 const pngSheet=await readFile(await file.path());assert.equal(pngSheet.readUInt32BE(16),1920);assert.equal(pngSheet.readUInt32BE(20),1080);
 const diff=await page.evaluate(async data=>{
  const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
  const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d');g.drawImage(img,0,0);
  const a=g.getImageData(0,0,c.width,c.height).data,b=document.querySelector('#ar-canvas').getContext('2d').getImageData(0,0,c.width,c.height).data;
  return a.findIndex((v,i)=>v!==b[i]);
 },pngSheet.toString('base64'));assert.equal(diff,-1,'Export must reproduce every decorated preview pixel');
 await action('done');
 await handle.click();await page.waitForFunction(()=>document.querySelector('#ar-select-layer')?.value==='7');
 await page.locator('.ar-layers').click({position:{x:3,y:3}});assert.equal(await page.locator('#ar-select-layer').inputValue(),'-1');
 assert.equal(await page.locator('#ar-lightbox[open]').count(),0);
 await tab('style');
 for(const mode of ['poster','card','sheet']){
  await layout(mode);await waitRender();
  assert.ok(await page.locator('.ar-layers').evaluate(root=>{const r=root.getBoundingClientRect(),canvas=document.querySelector('#ar-canvas').getBoundingClientRect();return Math.abs(r.width-canvas.width)<1&&Math.abs(r.height-canvas.height)<1&&[...root.children].every(b=>{const q=b.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&q.top>=r.top-1&&q.bottom<=r.bottom+1;});}));
 }
 // Migrate only the original placeholder while preserving the decorated draft.
 await page.evaluate(()=>{
  const key='chuni-annual-report-draft:v1',old=JSON.parse(localStorage.getItem(key));
  delete old.trophyMode;old.trophyText='每一次出勤，都值得被记住';old.trophyStyle='rainbow';
  localStorage.setItem(key,JSON.stringify(old));
 });
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);
 await page.evaluate(()=>{current.preferences={...preferences(),trophyId:null};current.player.trophy={id:910007,name:'档案主称号',color:'silver'};return window.openAnnualReportDialog();});
 await waitRender();
 assert.ok(await page.locator('#ar-canvas').evaluate(c=>c.reportText.some(t=>t.str==='档案主称号')));
 assert.equal(await page.locator('[data-ar-trophy="档案主称号"] i').getAttribute('data-plate'),'silver');
 assert.equal(await page.locator('.ar-layers button').count(),8);
 await action('example');await tab('decor');
 for(const i of [1,0]){await page.locator('#ar-select-layer').selectOption(String(i));await action('delete');}
 await tab('style');await layout('poster');await trophyMode('custom');await fill('trophyText','踏过星河，热爱不熄');await tab('stats');
 const fields={playerName:'星野★小奏 · 年度回忆',trophyText:'踏过星河，热爱不熄',ratingStart:'16.42',ratingEnd:'17.17',ratingPeak:'17.20','tiles.0.label':'我的自定义战绩','tiles.0.value':'116,354.27','tiles.0.caption':'今年最想收藏的瞬间',keyword:'推分永动机',tags:'#紫谱专精 #夜猫子出勤 #双推选手 #手癖克星 #第五项不画'};
 for(const [key,val] of Object.entries(fields))if(key!=='trophyText')await fill(key,val);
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
 await tab('stats');await fill('milestones.0.date','03月');await fill('milestones.0.text','Rating 首破 17.00，踏入虹极');
 await fill('milestones.1.date','08月');await fill('milestones.1.text','和小伙伴一起拿下最喜欢的歌');
 await tab('stats');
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
  const width=height===1080?1920:1080;
  assert.equal(pixels.w,width);assert.equal(pixels.h,height);assert.ok(pixels.variance>200&&pixels.colors>400,JSON.stringify(pixels));
  assert.ok(pixels.stageBackground&&!/rgba\(0, 0, 0, 0\)/.test(pixels.stageBackground),'Preview has a gallery mat');
  assert.notEqual(pixels.shadow,'none','The poster casts its own shadow');
  assert.ok(Math.abs(pixels.ratio-width/height)<.01,'The displayed poster preserves its intrinsic aspect ratio');
  const boxes=await page.locator('#ar-canvas').evaluate(c=>c.reportText);
  assert.ok(boxes.length>20,'Canvas text probe must observe the finished poster');
  for(const [i,b] of boxes.entries()){
   assert.ok(b.left>=39&&b.right<=width-39&&b.top>=30&&b.bottom<=height-30,'Outside frame '+JSON.stringify(b));
   for(const prev of boxes.slice(0,i)){
    assert.ok(b.left>=prev.right||b.right<=prev.left||b.bottom<=prev.top||b.top>=prev.bottom,'Text collision '+JSON.stringify([prev,b]));
   }
   for(const [ink,bg] of b.samples){
    const ratio=contrast(ink,bg);
    if(ratio<4.5)assert.fail(JSON.stringify({text:b.str,ink,bg,ratio,height,theme:(await draft()).theme}));
   }
  }
  pixels.text=boxes.map(b=>b.str);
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
   for(const opacity of ['0','0.8','1']){
    await page.locator('[data-ar-field="bgOpacity"]').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},opacity);
    assert.equal((await draft()).bgOpacity,Number(opacity));
    const pixels=await inspectPixels(height);
    for(const str of ['DEEPCHUNI ARCHIVE  ·  ISSUE 2026','年初  16.42','峰值  17.20','年末  17.17','+0.75',fields.trophyText])assert.ok(pixels.text.includes(str),str);

    assert.ok(themes[theme].mode==='light'?pixels.cardBrightness>190:pixels.cardBrightness<100,`${theme}/${layout}/${opacity} art intensity`);
   }
  }
 }
 await page.locator('[data-ar-theme="star"]').click();
 await page.locator('[data-ar-field="layout"]').selectOption('poster');
 await page.locator('[data-ar-field="bgOpacity"]').evaluate(el=>{el.value='0.36';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await tab('style');
 const styles=['rainbow','platina','gold','silver','copper','normal','ultima'];
 assert.deepEqual(await page.locator('#ar-trophyStyle option').evaluateAll(options=>options.map(o=>o.value)),styles);
 for(const [layout,height] of [['card',1350],['poster',1920]]){
  await tab('style');await page.locator('#ar-layout').selectOption(layout);
  const plates=new Set();
  for(const tone of styles){
   await page.locator('#ar-trophyStyle').selectOption(tone);
   assert.equal((await draft()).trophyStyle,tone);
   const pixels=await inspectPixels(height);assert.ok(pixels.text.includes(fields.trophyText));
   plates.add(await page.locator('#ar-canvas').evaluate(c=>{
    const p=c.getContext('2d').getImageData(340,c.height===1350?220:309,100,1);
    return p.data.join(',');
   }));
  }
  assert.equal(plates.size,7,'Each plate must have a distinct metal finish');
 }
 await page.locator('#ar-trophyStyle').selectOption('rainbow');await tab('stats');
 await fill('ratingStart','');await fill('ratingPeak','');
 const endOnly=await inspectPixels(1920);
 assert.ok(endOnly.text.includes('17.17')&&!endOnly.text.some(v=>/^(年初|峰值|\+0\.75)/.test(v)));
 await fill('ratingStart','17.30');assert.ok((await inspectPixels(1920)).text.includes('-0.13'));
 await fill('ratingStart',fields.ratingStart);await fill('ratingPeak',fields.ratingPeak);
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
 await tab('style');assert.equal(await page.locator('#ar-trophyText').inputValue(),fields.trophyText);
 assert.equal(await page.locator('[data-ar-trophy-mode="custom"]').getAttribute('aria-pressed'),'true');await tab('stats');
 await waitRender();
 await page.setViewportSize({width:375,height:812});
 await tab('style');await layout('sheet');await waitRender();
 await action('zoom');await page.locator('#ar-lightbox[open]').waitFor();
 await page.waitForFunction(()=>document.querySelector('#ar-lightbox img')?.naturalWidth>0);
 const lbCheck=await page.evaluate(()=>{
  const shell=document.querySelector('#ar-lightbox .ar-lb-shell'),bar=document.querySelector('#ar-lightbox .ar-lb-bar'),closeBtn=document.querySelector('#ar-lightbox [data-ar-lb="close"]'),rotBtn=document.querySelector('#ar-lightbox [data-ar-lb="rotate"]');
  return {shellBg:getComputedStyle(shell).backgroundColor,barBg:getComputedStyle(bar).backgroundColor,barH:bar.getBoundingClientRect().height,closeW:closeBtn.getBoundingClientRect().width,rotHidden:rotBtn.hidden,overflow:shell.scrollWidth-shell.clientWidth};
 });
 assert.equal(lbCheck.shellBg,'rgb(9, 14, 26)');assert.equal(lbCheck.barBg,'rgb(17, 27, 44)');assert.ok(lbCheck.barH<=56&&lbCheck.closeW<=90&&!lbCheck.rotHidden&&lbCheck.overflow===0,JSON.stringify(lbCheck));
 await click('#ar-lightbox [data-ar-lb="rotate"]');
 const rotImg=await page.locator('#ar-lightbox img').boundingBox();
 assert.ok(rotImg.height>=580&&Math.abs(rotImg.x-(375-rotImg.width)/2)<=4,JSON.stringify(rotImg));
 await click('#ar-lightbox [data-ar-lb="zoom"]');
 const zoomedImg=await page.locator('#ar-lightbox img').boundingBox();
 assert.ok(zoomedImg.width>=1000&&zoomedImg.x>=0,JSON.stringify(zoomedImg));
 // Smooth GPU pan via drag in 2x mode must move the image and MUST NOT collapse back to fit on pointerup.
 await page.mouse.move(180,320);await page.mouse.down();await page.mouse.move(60,260,{steps:5});await page.mouse.up();
 await page.waitForTimeout(40);
 const pannedImg=await page.locator('#ar-lightbox img').boundingBox();
 assert.equal(await page.locator('#ar-lightbox .ar-zoom-stage').getAttribute('data-zoom'),'2x','Dragging in 2x zoom must not reset zoom mode');
 assert.ok(pannedImg.x<zoomedImg.x-60,JSON.stringify({before:zoomedImg,after:pannedImg}));
 await page.keyboard.press('Escape');
 await page.setViewportSize({width:1440,height:900});
 await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');
 // Pure manual, extreme text and invalid assets still render, with empty timeline omitted.
 await action('reset');await tab('style');await layout('poster');await tab('stats');
 await fill('playerName','超长玩家名字星空'.repeat(24));await tab('style');await trophyMode('custom');await fill('trophyText','非常长的中文称号'.repeat(25));await tab('stats');
 await fill('tiles.0.value','123,456,789,123,456,789');
 await fill('playerMeta','東京中文Wg'.repeat(45));await fill('ratingEnd','超長W9'.repeat(55));await fill('tags',Array(4).fill('X字'.repeat(35)).join(' '));await tab('highlights');await fill('songs.0.title','とても長い日本語の曲名と中国語标题'.repeat(15));
 for(const key of ['artist','note','score','role','levelConst'])await fill('songs.0.'+key,'極端Wyg'.repeat(50));
 await fill('songs.0.songId','999999999');await tab('stats');await fill('summaryText',('中文与 Latin words 混排，每一次出勤都值得纪念。\n').repeat(28));
 await fill('nextGoal','明年的目标'.repeat(35));await fill('thanks','所有伙伴'.repeat(40));
 await tab('style');await fill('year','年W'.repeat(100));await fill('subtitle','長い字W'.repeat(65));
 for(const [layout,height] of [['poster',1920],['card',1350]]){
  await page.locator('#ar-layout').selectOption(layout);
  assert.ok(!(await inspectPixels(height)).text.includes('MILESTONES'));
 }
 await fill('year','2026');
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
  const fixtureScores=rows.filter(r=>r.played&&r.level_index===3).slice(0,8).map((r,i)=>({id:r.id,level_index:r.level_index,score:r.score,full_combo:r.full_combo,play_count:i===2?37:1}));
  window.__annualProfileFixture={...current,key:'cloud-annual-test-source',ownerId:user.id,sourceId:'annual-test-source',demo:false,demoScope:null,demoId:null,empty:false,player:{...current.player,name:user.display_name,trophy:{id:910010,name:'云端佩戴',color:'gold'}},preferences:{...current.preferences,trophyId:null,displayName:user.display_name},meta:{...current.meta,provider:'浏览器测试档案'},scores:fixtureScores};
  activate(window.__annualProfileFixture);setAccountBtnLabel(user.display_name);applyAccessUI();renderAccountCenter();
 },account);
 await page.route('**/api/sources/annual-test-source/growth?**',r=>r.fulfill({json:{points:[]}}));
 let trophyLoads=0;
 await page.route('**/api/sources/annual-test-source/trophies',r=>{
  trophyLoads++;
  return r.fulfill({json:{trophies:[{id:910010,name:'云端佩戴',color:'gold'},{id:910011,name:'云端限定',color:'platinum'},{id:910012,name:'云端限定',color:'platinum'}]}});
 });
 await page.route('**/api/annual/summary?**',r=>r.fulfill({json:{ok:true,hasData:true,summary:{ratingJourney:{start:15.25,peak:17.23,current:17.01},activeDays:42,longestStreak:8,syncStats:{totalSnapshots:23,totalUpdatedCharts:456},minigames:{dailyPlays:31,dailyWins:22},qqTotalCommands:123}}}));
 await page.evaluate(()=>openGrowth79('annual-test-source'));await page.locator('#growth79Dialog .growth-tabs107 [data-growth-annual]').click();
 await page.locator('[data-ar-action="autofill"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).source==='当前档案与站内年度统计');
 assert.equal((await draft()).ratingStart,'15.25');assert.equal((await draft()).ratingPeak,'17.23');assert.equal((await draft()).tiles[1].value,'42 天');
 await tab('style');await checkTrophy('云端佩戴','gold');
 await page.locator('[data-ar-trophy="云端限定"]').waitFor();
 assert.equal(await page.locator('[data-ar-trophy="云端佩戴"]').count(),1);
 await click('[data-ar-trophy="云端限定"]');await checkTrophy('云端限定','platina');
 await trophyMode('custom');await trophyMode('owned');
 await page.locator('[data-ar-trophy="云端限定"][aria-pressed="true"]').waitFor();
 assert.equal(trophyLoads,1);
 await tab('stats');await page.locator('[data-ar-annual-tile="0"]').click();await page.locator('#ar-stat-picker[open]').waitFor();await page.locator('#ar-stat-picker button').filter({hasText:'QQ 指令'}).click();
 assert.equal((await draft()).tiles[0].value,'123 次');
 await tab('style');await layout('sheet');await tab('stats');
 for(const n of [3,4,5,6])await fill('answer'+n,'手写回答 '+n);
 await action('autofill');await page.waitForFunction(()=>!document.querySelector('[data-ar-action="autofill"]').disabled);
 const filled=await draft();
 assert.deepEqual([filled.ratingStart,filled.ratingEnd,filled.ratingPeak],['15.25','17.01','17.23']);
 assert.match(filled.answer1,/15\.25.*17\.01.*17\.23/);
 for(const n of [3,4,5,6])assert.equal(filled['answer'+n],'手写回答 '+n);
 assert.ok(filled.playerName&&filled.avatarUrl&&filled.top10[0].songId&&filled.top10[1].avatarId&&filled.top10[3].songId&&filled.top10[4].songId);
 assert.equal(filled.top10[3].songId,await page.evaluate(()=>String(rows.filter(r=>r.played&&r.level_index!==5&&Number.isFinite(r.score)).sort((a,b)=>b.rating-a.rating||b.score-a.score)[0].id)));
 assert.equal(filled.top10[4].badge,'累计 × 37');
 await page.unroute('**/api/annual/summary?**');await page.route('**/api/annual/summary?**',r=>r.fulfill({status:503,json:{error:'temporarily unavailable'}}));
 await page.locator('[data-ar-action="autofill"]').click();await page.waitForFunction(()=>document.querySelector('.ar-status').textContent.includes('暂不可用'));
 await page.unroute('**/api/annual/summary?**');await page.route('**/api/annual/summary?**',r=>r.fulfill({json:{ok:true,hasData:false}}));
 await page.locator('[data-ar-action="autofill"]').click();assert.match(await page.locator('.ar-status').textContent(),/暂无站内统计/);
 await page.unroute('**/api/annual/summary?**');
 let releaseSummary;const summaryGate=new Promise(resolve=>releaseSummary=resolve);
 await page.route('**/api/annual/summary?**',async r=>{await summaryGate;await r.fulfill({json:{hasData:true,summary:{ratingJourney:{start:1,peak:2},activeDays:999}}});});
 await page.locator('[data-ar-action="autofill"]').click();await fill('playerName','统计请求期间的手动编辑');await fill('answer1','自己填写的 Rating');releaseSummary();
 await page.waitForFunction(()=>!document.querySelector('[data-ar-action="autofill"]').disabled);assert.equal((await draft()).playerName,'统计请求期间的手动编辑');assert.notEqual((await draft()).ratingStart,'1.00');assert.equal((await draft()).answer1,'自己填写的 Rating');
 await action('example');await waitRender();
 await tab('style');await trophyMode('owned');
 // All six required geometries, both data personas, Classic and Clean light/dark.
 for(const persona of ['guest','authenticated']){
  await page.evaluate(({persona,user})=>{siteUser=persona==='guest'?null:user;cloudSources=persona==='guest'?[]:[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];activate(persona==='guest'?demoAccount():window.__annualProfileFixture);setAccountBtnLabel(persona==='guest'?'登录 / 注册':user.display_name);applyAccessUI();}, {persona,user:account});
  assert.equal(await page.evaluate(()=>!!siteUser),persona==='authenticated');
  for(const [style,theme,scheme] of [['classic','xvx','light'],['classic','paradiselost','dark'],['clean','xvx','light'],['clean','paradiselost','dark']]){
   await page.evaluate(async({style,theme,scheme})=>{localStorage.setItem('chuni-art-theme',theme);applyVisualTheme();await window.DeepChuniCleanUI174.setStyle(style);window.DeepChuniCleanUI174.setScheme(scheme);},{style,theme,scheme});
   for(const report of Object.keys(themes)){
    await tab('style');await click(`[data-ar-theme="${report}"]`);await waitRender();
    assert.equal(await page.locator('#ar-canvas').getAttribute('data-theme'),report);
    for(const [w,h] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
     await page.setViewportSize({width:w,height:h});
     for(const name of ['style','stats','highlights','decor']){
      await tab(name);
      if(name==='decor')await page.locator('#ar-select-layer').selectOption('0');
      assert.ok(await page.locator('.ar-tabs button').evaluateAll(tabs=>tabs.length===4&&tabs.every(t=>getComputedStyle(t).whiteSpace==='nowrap'&&t.offsetTop===tabs[0].offsetTop)));
      const geometry=await page.evaluate(()=>{
       const d=document.getElementById('annualReportDialog'),rect=q=>d.querySelector(q).getBoundingClientRect();
       const btn=rect('[data-ar-action="save"]'),editor=rect('.ar-editor'),preview=rect('.ar-preview'),bar=rect('.ar-preview-bar');
       const workspace=d.querySelector('.ar-workspace'),title=d.querySelector('h2');
       const controls='input,select,textarea,.ar-tabs,.ar-tabs button,.ar-themes,.ar-themes button,.ar-themes span,.ar-edit-card,.ar-editor-body,.ar-parts button,.ar-tools button,.ar-characters button,.ar-draft-actions button,.ar-slots,.ar-layer-choice,.ar-editor,.ar-preview-zone,.ar-preview-bar,.ar-preview-bar button,.ar-trophy-head,.ar-trophy-tools,.ar-trophies,.ar-trophies button';
       return {page:document.documentElement.scrollWidth-innerWidth,dialog:d.scrollWidth-d.clientWidth,workspace:workspace.scrollWidth-workspace.clientWidth,
        button:btn.bottom<=innerHeight&&btn.left>=0,headerHeight:rect('.dialoghead').height,titleHeight:rect('h2').height,titleOverflow:title.scrollWidth-title.clientWidth,
        editorHeight:editor.height,columns:preview.right<=editor.left,barVisible:bar.bottom<=rect('.ar-actions').top+1,
        overflow:[...d.querySelectorAll(controls)].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+1&&e.tagName!=='INPUT'&&e.tagName!=='TEXTAREA').map(e=>e.className||e.outerHTML.slice(0,100))};
      });
      assert.equal(geometry.page,0,`${persona}/${style}/${theme}/${report}/${w}x${h}/${name} page overflow`);assert.equal(geometry.dialog,0,JSON.stringify(geometry));assert.equal(geometry.workspace,0,JSON.stringify(geometry));assert.ok(geometry.button,'Export must stay visible');assert.deepEqual(geometry.overflow,[]);
      assert.equal(geometry.columns,w>=960||w>=600&&h<=500,JSON.stringify(geometry));
      assert.ok(geometry.editorHeight>=180&&geometry.barVisible,`${w}×${h} ${JSON.stringify(geometry)}`);
      assert.ok(geometry.headerHeight<76&&geometry.titleHeight<30&&geometry.titleOverflow<=1,'Header must stay a compact single line: '+JSON.stringify(geometry));
      if(name==='decor')await action('done');
      if(report==='xvx'&&process.env.SAVE_ANNUAL_PREVIEWS==='1'&&persona==='authenticated'&&name==='style'&&[375,1440].includes(w)){await page.screenshot({path:path.join(previewDir,`annual-studio-${style}-${scheme}-${w}.png`)});}
     }
    }
   }
  }
 }
 // Literal UTF-8 source strings: no replacement characters, including Chinese labels.
 for(const f of ['src/annual-report.js','src/annual-report.css']){const source=await readFile(f,'utf8');assert.ok(!source.includes('\ufffd'),f+' contains replacement characters');}
 assert.deepEqual(errors,[],'Unexpected browser errors: '+errors.join('; '));
 await ctx.close();console.log('PASS annual-report-browser: lazy loading, stacked dialogs, editable drafts, 6 themes × 3 layouts × 3 opacities, showcase, decoration history, sticker export, owned and custom trophies, ink contrast, metallic badges, PNG, autofill, 2 personas × 4 skins × 6 themes × 6 viewports × 4 tabs');
}finally{await browser.close();await server.close();}
