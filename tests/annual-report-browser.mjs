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
assert.deepEqual(Object.keys(themes),['mate','xvx','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin'],'One theme for each edition of the site');
for(const [key,t] of Object.entries(themes)){
 assert.equal(t.mode,['paradiselost','star','origin'].includes(key)?'dark':'light');
 const [r,g,b,alpha]=t.card.match(/[\d.]+/g).map(Number);
 for(const under of [0,255]){
  const background=[r,g,b].map(v=>v*alpha+under*(1-alpha));
  for(const [ink,min] of [['ink',7],['muted',4.5],['label',4.5]])assert.ok(contrast(hexRgb(t[ink]),background)>=min,`${key}/${ink} glass contrast`);
 }
}
// The picture uses the two faces Hind really has. Any other weight mixes thin digits with bold Chinese.
const drawing=annualSource.slice(annualSource.indexOf('// Canvas primitives.'));
assert.deepEqual([...drawing.matchAll(/(?:t\.(?:muted|ink|label)|onLabel\(t\)|ink|'#[0-9a-f]{6}'),(\d00)\b/g)].map(m=>m[1]).filter(w=>!['500','700'].includes(w)),[]);
assert.ok(annualSource.indexOf("'Microsoft YaHei'")>0&&!/Yu Gothic|Hiragino/.test(annualSource),'Chinese fonts are not preceded by Japanese ones');
const annualCss=await readFile('src/annual-report.css','utf8');
assert.match(annualCss,/^@layer components \{/);
assert.doesNotMatch(annualCss,/!important|:not\(#_/);

// Exercise the actual heading before opening any modal (including the longest Clean title).
async function checkHeading(page, signedIn){
 const sizes=[[320,568],[375,812],[376,812],[390,844],[812,375],[768,1024],[1024,768],[1440,900]];
 for(const theme of ['xvx','luminous','mate','sun','new','paradiselost','crystal','amazon','star','air','origin','light','dark']){
  const clean=theme==='light'||theme==='dark';
  await page.evaluate(async({theme,clean})=>{
   if(clean){
    const ui=window.DeepChuniCleanUI174;
    await window.ensureCss198('clean','cleanUiCss198');
    if(!ui.isActive())ui.setStyle('clean');
    ui.setScheme(theme);
    ui.syncView('versions');
   }else{
    localStorage.setItem('chuni-art-theme',theme);
    applyVisualTheme();
    await window.ensureThemeCss198(theme);
   }
  },{theme,clean});
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   const state=await page.locator('.workspace-heading').evaluate(row=>{
    const title=row.querySelector('h1'),badge=getComputedStyle(title,'::after');
    const report=row.querySelector('#annualReportTopBtn'),box=report.getBoundingClientRect();
    const heading=row.getBoundingClientRect(),h=title.getBoundingClientRect();
    const buttons=[...row.querySelectorAll(':scope > button')].filter(b=>b.offsetWidth);
    const aligned=buttons.every(b=>{
     const r=b.getBoundingClientRect();
     return Math.abs(r.top-box.top)<1&&r.height===box.height&&b.scrollWidth<=b.clientWidth
      &&getComputedStyle(b).borderRadius===getComputedStyle(report).borderRadius;
    });
    return {
     theme:document.body.dataset.cleanScheme||document.body.dataset.artTheme,
     text:title.textContent,hidden:h.width<=1&&h.height<=1&&getComputedStyle(title).display!=='none',
     titleVisible:h.width>1&&h.right<=box.left&&title.scrollWidth<=title.clientWidth,
     color:getComputedStyle(title).color,badge:badge.content,badgeColor:badge.color,
     label:report.textContent,height:box.height,left:box.left-heading.left,aligned,
     weights:buttons.map(b=>getComputedStyle(b).fontWeight),
     sameShadow:getComputedStyle(report).boxShadow===getComputedStyle(row.querySelector('#globalSync')).boxShadow,
     right:heading.right-buttons.at(-1).getBoundingClientRect().right,
     ids:buttons.map(b=>b.id),mode:!!row.querySelector('#modeLabel').offsetWidth,
     overflow:Math.max(row.scrollWidth-row.clientWidth,document.documentElement.scrollWidth-innerWidth)
    };
   });
   const note=JSON.stringify({signedIn,theme,width,state});
   assert.equal(state.theme,theme,note);
   assert.equal(state.label,'我的年度报告');
   assert.equal(state.height,height<=500&&width>height?26:34,note);
   assert.equal(state.weights[0],'800',note);
   if(signedIn){
    assert.equal(state.weights.at(-1),'800',note);
    assert.ok(state.sameShadow,note);
   }
   assert.ok(state.aligned&&state.overflow===0,note);
   const controls=['annualReportTopBtn'];
   if(!clean)controls.push('appearanceBtn');
   if(signedIn)controls.push('quickBindTopBtn226','globalSync');
   assert.deepEqual(state.ids,controls,note);
   if(signedIn||!clean)assert.ok(Math.abs(state.right)<1,note);
   if(width<=760||signedIn)assert.equal(state.mode,false,note);
   if(!signedIn&&width===1440)assert.equal(state.mode,true,note);
   if(clean){
    assert.equal(state.text,'收藏品进度',note);
    assert.ok(state.titleVisible,note);
   }else{
    assert.equal(state.text,'DeepChuni',note);
    assert.ok(state.hidden&&Math.abs(state.left)<1,note);
    assert.match(state.badge,/^".+"$/,note);
    if(['origin','star','paradiselost'].includes(theme)){
     assert.ok(luminance(state.color.match(/\d+/g).map(Number))>.75,note);
     assert.ok(luminance(state.badgeColor.match(/\d+/g).map(Number))>.55,note);
    }
   }
  }
 }
 await page.evaluate(()=>{
  window.DeepChuniCleanUI174.syncView('profile');
  localStorage.setItem('chuni-art-theme','xvx');
  window.DeepChuniCleanUI174.setStyle('classic');
 });
}

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
const previewDir=path.join(os.tmpdir(),'opencode');
const errors=[];
const SIZES={sheet:[1920,1080],poster:[1080,1920],card:[1080,1350]};
const uploadFile=async page=>({name:'transparent.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1024;c.height=640;const g=c.getContext('2d');g.fillStyle='#ef1987';g.fillRect(120,80,800,480);return c.toDataURL().split(',')[1];
}),'base64')});
// Each part works in its own browser context, so independent parts run side by side.
async function studio(){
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
   if(src.reportText){
    this.canvas.reportText=src.reportText;
    this.canvas.reportSticker=src.reportSticker;
    // The visible preview is a reduced copy, so keep the finished picture it was made from.
    this.canvas.reportFull=src;
   }
   if(src instanceof HTMLImageElement&&src.src.includes('/theme/trophy-')){
    this.canvas.reportSticker={path:new URL(src.src).pathname,rect:args.slice(-4)};
   }
   return draw.call(this,src,...args);
  };
 });
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
 const visit=async suffix=>{await page.goto(server.url+suffix,{waitUntil:'networkidle'});await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);};
 const click=selector=>page.locator(selector).first().click({timeout:6000});
 const action=name=>click(`[data-ar-action="${name}"]`);
 const tab=name=>click(`[data-ar-tab="${name}"]`);
 const layout=async name=>{await tab('style');await click(`[data-ar-layout="${name}"]`);};
 const theme=async name=>{await tab('style');await click(`[data-ar-theme="${name}"]`);};
 const fill=(name,value)=>page.locator(`[data-ar-field="${name}"]`).fill(value);
 const setRange=(key,value)=>page.locator(`[data-ar-field="${key}"]`).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
 const waitRender=()=>page.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true',{},{timeout:20000});
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')));
 const openSlot=i=>page.locator(`[data-ar-slot="${i}"]`).evaluate(b=>{if(b.getAttribute('aria-expanded')!=='true')b.click();});
 const reset=async()=>{await action('reset');assert.equal(await page.locator('[data-ar-action="reset"]').innerText(),'确认清空');await action('reset');await waitRender();};
 // Every text on the finished picture stays inside the panels, never overlaps other text and stays readable.
 async function inspect(note=''){
  await waitRender();
  const {boxes,width,height,name}=await page.locator('#ar-canvas').evaluate(c=>({boxes:c.reportText,width:c.reportFull.width,height:c.reportFull.height,name:c.dataset.layout}));
  assert.deepEqual([width,height],SIZES[name]);
  assert.ok(boxes.length>6,'Canvas text probe must observe the finished picture');
  for(const [i,b] of boxes.entries()){
   const where=note+' '+JSON.stringify({name,b});
   assert.ok(b.left>=60&&b.right<=width-60&&b.top>=52&&b.bottom<=height-34,'Too close to the edge '+where);
   for(const prev of boxes.slice(0,i))assert.ok(b.left>=prev.right||b.right<=prev.left||b.bottom<=prev.top||b.top>=prev.bottom,'Text collision '+note+JSON.stringify([prev,b]));
   for(const [ink,bg] of b.samples)assert.ok(contrast(ink,bg)>=4.5,'Contrast '+where);
  }
  return boxes.map(b=>b.str);
 }
 // Opens the report from the page the player starts on.
 const start=async()=>{await visit('/');await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();};
 return {ctx,page,requests,visit,start,click,action,tab,layout,theme,fill,setRange,waitRender,draft,openSlot,reset,inspect};
}
async function filling(){
 const {ctx,page,requests,visit,start,click,action,tab,layout,theme,fill,waitRender,draft,openSlot,reset,inspect}=await studio();
 const lazyPaths=['/chunks/annual-report.js','/theme-css/annual-report.css','/api/fitted-constants'];
 for(const suffix of ['/?ui=clean','/']){
  await visit(suffix);
  assert.equal(await page.evaluate(()=>window.DeepChuniCleanUI174.isActive()),suffix.includes('clean'));
  assert.equal(await page.evaluate(()=>!!(session79?.devSite||document.documentElement.dataset.deepchuniDev)),false);
  await page.locator('.workspace-heading > #annualReportTopBtn').waitFor();
 }
 await checkHeading(page,false);
 assert.deepEqual(requests.filter(p=>lazyPaths.includes(p)),[],'Boot and skin changes must stay lazy');
 await page.locator('#annualReportTopBtn').click();
 await page.locator('#annualReportDialog[open]').waitFor();
 await waitRender();
 const upload=await uploadFile(page);
 // The first open is already a finished report made from the current profile.
 assert.equal(await page.locator('#ar-title').innerText(),'年度报告');
 assert.equal(requests.includes('/chunks/export.js'),false,'Opening the report does not load the sticker workshop');
 assert.ok(requests.includes('/chunks/annual-report.js')&&requests.includes('/theme-css/annual-report.css'));
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 const player=await page.evaluate(()=>({name:profilePlayerName(),level:String(current.player.level),reborn:String(current.player.reborn_count)}));
 const first=await inspect('first open');
 for(const str of [player.name,'Lv.',player.level,player.reborn,'Rating','玩家 OP','年度之最'])assert.ok(first.includes(str),str);
 // It opens on everything the player can fill in, with the empty entries marked as such.
 assert.equal(await page.locator('[data-ar-tab][aria-selected="true"]').innerText(),'内容');
 assert.deepEqual(await page.locator('[data-ar-slot] b').allTextContents(),['最喜欢的角色','最喜欢的歌','最喜欢的谱师','明年想推的歌']);
 assert.equal(await page.locator('[data-ar-slot].is-empty').count(),3);
 assert.equal(await page.locator('[data-ar-field$=".text"]').count(),4);assert.equal(await page.locator('[data-ar-best]').count(),6);
 for(const name of ['undo','redo','example','autofill'])assert.equal(await page.locator(`[data-ar-action="${name}"]`).count(),0,name+' was removed');
 // Title and close button sit in the middle of the head.
 const head=await page.locator('#annualReportDialog .dialoghead').evaluate(h=>{const [box,button]=[h,h.querySelector('button')].map(e=>e.getBoundingClientRect());return button.top-box.top-(box.bottom-parseFloat(getComputedStyle(h).borderBottomWidth)-button.bottom);});
 assert.ok(Math.abs(head)<=1,'dialog head is off centre by '+head);
 // The preview bitmap matches its displayed size instead of being shrunk by CSS.
 for(const name of Object.keys(SIZES)){
  await layout(name);await waitRender();
  const shown=await page.locator('#ar-canvas').evaluate(c=>({bitmap:c.width,ratio:c.height/c.width,css:c.getBoundingClientRect().width,dpr:devicePixelRatio}));
  assert.ok(Math.abs(shown.bitmap-Math.min(SIZES[name][0],shown.css*shown.dpr))<=1,JSON.stringify(shown));
  assert.ok(Math.abs(shown.ratio-SIZES[name][1]/SIZES[name][0])<.01,JSON.stringify(shown));
  assert.ok((await inspect(name)).includes(player.name));
 }
 await layout('sheet');
 // Opening the large view is immediate: repeated clicks on a slow device cannot queue more opens.
 await waitRender();
 assert.deepEqual(await page.evaluate(()=>{
  const open=document.querySelector('[data-ar-action="zoom"]');open.click();
  const box=document.querySelector('#ar-lightbox'),state=[box.open];
  open.click();open.click();document.querySelector('.ar-lb-close').click();state.push(box.open);
  return state;
 }),[true,false]);
 await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog','A closed large view stays closed');
 await action('zoom');
 const picture=page.locator('#ar-lightbox canvas'),fit=await picture.boundingBox();
 assert.equal(await picture.evaluate(c=>c.width),1920);
 await picture.click();assert.ok((await picture.boundingBox()).width>fit.width*1.2);
 assert.ok(await page.locator('.ar-lb-close').evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;}),'The close button stays reachable while zoomed');
 await picture.click();assert.ok(Math.abs((await picture.boundingBox()).width-fit.width)<2);
 await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');
 // The bitmap is released when the close event arrives, a moment after the dialog is gone.
 await page.waitForFunction(()=>document.querySelector('#ar-lightbox canvas').width===0);
 // Trophies: a pictured title is drawn from the game asset, and the default comes back on reset.
 const sticker=await page.evaluate(()=>{
  const trophy=trophyData.find(t=>t.art&&t.name==='Spirit of ORIGIN');
  const original=current.player.trophySub1;current.player.trophySub1=trophy;
  return {name:trophy.name,path:themeURL(trophy.art),original};
 });
 await tab('info');await page.locator('#ar-trophy-search').fill(sticker.name);
 await click('.ar-trophies [data-ar-trophy-art]');await waitRender();
 assert.equal((await draft()).trophyArt,sticker.path);
 const drawn=await page.locator('#ar-canvas').evaluate(c=>c.reportSticker);
 assert.equal(drawn.path,new URL(sticker.path,server.url).pathname);
 await page.evaluate(original=>{current.player.trophySub1=original;},sticker.original);
 await reset();assert.notEqual((await draft()).trophyArt,sticker.path);
 await page.keyboard.press('Escape');
 // Home shortcut and toolbox entries.
 const shortcuts=['annual-report','rating','op'];
 assert.deepEqual(await page.evaluate(ids=>setHomeShortcuts(ids),shortcuts),shortcuts);
 await click('#homeAnnualReport');await page.locator('#annualReportDialog[open]').waitFor();await page.keyboard.press('Escape');
 await click('#openToolboxBtn');
 await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
 assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(),30);
 assert.equal(await page.locator('#toolboxDialog .toolbox-item[data-toolbox-cat="export"]').count(),6);
 await click('[data-toolbox-id="annual-report"]');
 await page.locator('#annualReportDialog[open]').waitFor();
 assert.ok(await page.locator('#toolboxDialog').evaluate(d=>d.open));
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
  assert.ok(await page.locator('#trophyGuideDialog158 .dialoghead').evaluate(h=>h.querySelector('button').offsetWidth<90&&h.offsetHeight<70),'The close button of the trophy list keeps its own width');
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
 // Player details. Values that come from the game are shown or hidden, never typed.
 await tab('info');
 assert.deepEqual(await page.locator('.ar-editor-body [data-ar-field]').evaluateAll(all=>all.filter(e=>e.type!=='checkbox').map(e=>e.dataset.arField)),['playerName','playerMeta','ratingStart','rating2026']);
 await fill('playerName','星野★小奏');await fill('playerMeta','常驻上海');
 const rating=(await draft()).ratingNow;assert.match(rating,/^\d+\.\d\d$/);
 let shown=await inspect('details');
 for(const str of ['星野★小奏','常驻上海',player.level,player.reborn,rating])assert.ok(shown.includes(str),str);
 await page.locator('#ar-showLevel').uncheck();shown=await inspect();assert.ok(!shown.includes('Lv.')&&!shown.includes(player.level));
 await page.locator('#ar-showLevel').check();
 await page.locator('#ar-showRating').uncheck();assert.ok(!(await inspect()).includes(rating));await page.locator('#ar-showRating').check();
 // The Rating at the start of the year and at the end of 中二节奏2026 can be typed for any data source.
 await fill('ratingStart','１６.1');await fill('rating2026','17.129');await page.locator('#ar-rating2026').blur();
 assert.deepEqual([await page.locator('#ar-ratingStart').inputValue(),await page.locator('#ar-rating2026').inputValue()],['16.10','17.12']);
 shown=await inspect('typed rating');for(const str of ['年初 16.10  →  中二节奏2026 结算 17.12（+1.02）','2026 结算','当前'])assert.ok(shown.includes(str),str);
 await fill('ratingStart','很高');await page.locator('#ar-ratingStart').blur();assert.match(await page.locator('.ar-status').innerText(),/请填数字/);
 assert.ok(!(await inspect('invalid rating')).some(v=>v.includes('很高')));
 await fill('ratingStart','16.10');
 // The avatar can be any character of the site, and goes back to the profile's own.
 const avatar=()=>page.locator('.ar-avatar img').getAttribute('src'),own=await avatar();
 await action('avatar');await page.locator('#mascotGallery[open] [data-choose-avatar]').first().waitFor();
 const portrait=await page.locator('#mascotGallery [data-choose-avatar]').evaluateAll(all=>all.map(b=>b.dataset.chooseAvatar).find(id=>!/^(mascot-0|custom-)/.test(id)));
 await click(`#mascotGallery [data-choose-avatar="${portrait}"]`);
 assert.equal((await draft()).avatarId,portrait);assert.notEqual(await avatar(),own);
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 await action('profile-avatar');assert.equal((await draft()).avatarId,'');assert.equal(await avatar(),own);
 const stats=()=>page.locator('[data-ar-stat][aria-pressed="true"]').count();
 assert.equal(await stats(),4);assert.ok(await page.locator('[data-ar-stat=""]').isDisabled(),'Four tiles fill the row');
 await click('[data-ar-stat="ajc"]');assert.equal(await stats(),3);
 await click('[data-ar-stat=""]');await fill('tiles.3.label','年度出勤');await fill('tiles.3.value','68 天');
 assert.equal(await page.locator('.ar-tile').count(),1,'Only the tile the player added has fields');
 shown=await inspect();assert.ok(shown.includes('年度出勤')&&shown.includes('68 天')&&!shown.includes('理论值'));
 // Blank sections are left out of the picture instead of printing placeholders.
 assert.ok(!shown.includes('今年最大的遗憾'));
 await tab('content');await fill('notes.1.text','没能再和大家合打一遍 Air。');
 shown=await inspect();assert.ok(shown.includes('今年最大的遗憾')&&!shown.includes('明年的目标'));
 for(const i of [0,2,3])await fill(`notes.${i}.text`,'日中英 Latin 混排，夏天终于打到了 SSS+！'.repeat(i+1));
 await fill('notes.3.title','给朋友');assert.ok((await inspect()).includes('给朋友'));
 // Entries the player fills in: song, plain text, character and upload share one form.
 const song=await page.evaluate(()=>rows.find(r=>r.played&&r.level_index===3&&r.score&&r.id>0));
 const caption=i=>page.locator(`[data-ar-field="picks.${i}.caption"]`),hit=page.locator('.ar-song-hit');
 await openSlot(1);assert.equal(await page.locator('.ar-kinds > *').evaluateAll(all=>new Set(all.map(e=>e.offsetWidth+'x'+e.offsetHeight)).size),1,'Song, character and upload have equal rank');
 await caption(1).fill(String(song.id));await click(`[data-ar-song="${song.id}"][data-ar-level="3"]`);
 let pick=(await draft()).picks[1];assert.equal(pick.caption,song.title);assert.match(pick.badge,/^MAS .*\d/);
 assert.equal(await page.locator('.ar-slot-form').count(),1,'The form stays open for the next entry');
 assert.equal(await page.locator('.ar-slot-form [data-ar-field="picks.1.note"]').count(),0,'A score is not editable');
 const score=song.score.toLocaleString('en-US'),times=list=>list.filter(v=>v===score).length,withScore=times(await inspect());assert.ok(withScore>0);
 await page.locator('[data-ar-field="picks.1.showScore"]').uncheck();await fill('picks.1.note','差一个 Justice');
 shown=await inspect();assert.ok(times(shown)===withScore-1&&shown.includes('差一个 Justice'),'A remark takes the place of a hidden score');
 await page.locator('[data-ar-field="picks.1.showScore"]').check();
 const searches=await page.evaluate(()=>{
  const alias=[...aliasIndex].find(([id,a])=>a?.some(v=>v.length>1)&&rows.some(r=>Number(r.id)===Number(id)));
  const roman=Object.entries(pinyinData).find(([id,a])=>Array.isArray(a)&&a.some(v=>/^[a-z]{3,}$/i.test(v))&&rows.some(r=>String(r.id)===id));
  return [{id:alias[0],query:alias[1].find(v=>v.length>1)},{id:roman[0],query:roman[1].find(v=>/^[a-z]{3,}$/i.test(v))}];
 });
 for(const q of searches){await caption(1).fill(q.query);await page.locator(`[data-ar-song="${q.id}"]`).first().waitFor();}
 // Title matches come first, then artists, then chart designers. Played and harder charts lead within a song.
 const order=await page.evaluate(()=>{
  const titled=rows.find(r=>r.title==='Hyperion')?.title||rows.find(r=>/^[A-Za-z]{6,}$/.test(r.title)).title;
  const artist=rows.map(r=>r.artist).find(a=>/^[A-Za-z]{5,}$/.test(a||'')&&!rows.some(r=>r.title.toLowerCase().includes(a.toLowerCase())));
  return {titled,artist};
 });
 await caption(1).fill(order.titled);await page.waitForFunction(t=>document.querySelector('.ar-song-hit strong')?.textContent===t,order.titled);
 const found=await hit.evaluateAll(all=>all.map(b=>({title:b.querySelector('strong').textContent,level:Number(b.dataset.arLevel),small:b.querySelector('small').textContent})));
 const same=found.filter(v=>v.title===order.titled),constant=v=>parseFloat(v.small.split(' ')[1]),scoredFirst=same.map(v=>/\d,\d{3}/.test(v.small));
 assert.deepEqual(found.slice(0,same.length),same,'Exact titles lead');assert.deepEqual(scoredFirst,[...scoredFirst].sort((a,b)=>b-a),'Played charts lead');
 const playedLevels=same.filter((_,i)=>scoredFirst[i]).map(constant);assert.deepEqual(playedLevels,[...playedLevels].sort((a,b)=>b-a),'Harder charts lead');
 if(order.artist){await caption(1).fill(order.artist);await page.waitForFunction(a=>document.querySelector('.ar-song-hit small')?.textContent.includes('曲师 '+a),order.artist);}
 // Typing over a chosen song turns the entry into plain text.
 assert.deepEqual((({songId,level,badge})=>[songId,level,badge])((await draft()).picks[1]),['','','']);
 // Escape peels the search results, then the slot form, before the dialog itself.
 await caption(1).fill(order.titled);await hit.first().waitFor();
 await page.keyboard.press('ArrowDown');assert.ok(await hit.first().evaluate(b=>b===document.activeElement));await page.keyboard.press('ArrowUp');
 await page.keyboard.press('Escape');assert.ok(await page.locator('.ar-song-results').isHidden());
 await page.keyboard.press('Escape');assert.equal(await page.locator('.ar-slot-form').count(),0);
 assert.ok(await page.locator('#annualReportDialog').evaluate(d=>d.open));
 // Next and previous keep the form in place, and Enter moves on as well.
 await openSlot(1);await caption(1).fill('没有这首歌 xyz');await page.waitForFunction(()=>/没有匹配/.test(document.querySelector('.ar-song-results').textContent));
 assert.ok((await inspect()).some(v=>v.includes('没有这首歌')),'Free text is drawn as it is');
 const step=()=>page.locator('[data-ar-step="1"]').boundingBox().then(b=>Math.round(b.y)),from=await step();
 await click('[data-ar-step="1"]');assert.equal(await step(),from);assert.ok(await caption(2).evaluate(e=>e===document.activeElement));
 await page.keyboard.type('ロシェ＠ペンギン');await page.keyboard.press('Enter');assert.ok(await caption(3).evaluate(e=>e===document.activeElement));
 assert.ok(await page.locator('[data-ar-step="1"]').isDisabled());await click('[data-ar-step="-1"]');assert.equal(await caption(2).inputValue(),'ロシェ＠ペンギン');
 assert.ok((await inspect()).includes('ペンギン'),'Katakana words are not split across lines');
 await openSlot(0);await action('library');await page.locator('#mascotGallery[open] [data-choose-avatar]').first().waitFor();
 const avatarId=await page.locator('#mascotGallery [data-choose-avatar]').first().getAttribute('data-choose-avatar');
 await click('#mascotGallery [data-choose-avatar]');assert.equal((await draft()).picks[0].avatarId,avatarId);
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.equal(await page.locator('.ar-kinds [aria-pressed="true"]').innerText(),'立绘');
 // Titles are chosen first and then filled in one after another.
 await action('choose-titles');
 const offered=await page.locator('[data-ar-title]').evaluateAll(all=>all.map(b=>b.dataset.arTitle));
 for(const title of ['游玩次数最多','推得最久的歌','最牛逼的分','最遗憾的分','想要 AJ 的歌','想要 AJC 的歌','想要 FC 的歌','想要 SSS+ 的歌','想要 SSS 的歌','最喜欢的谱面','最迷惑的谱面','最迷惑的歌','想要一直','一休尼','年度之最'])assert.ok(offered.includes(title),title);
 for(const title of ['最牛逼的分','一休尼'])await click(`[data-ar-title="${title}"]`);
 assert.deepEqual((await draft()).picks.map(v=>v.label).slice(4),['最牛逼的分','一休尼']);
 await click('[data-ar-title="一休尼"]');assert.equal((await draft()).picks.length,5,'An empty entry can be taken off again');
 await click('[data-ar-title="最喜欢的角色"]');assert.match(await page.locator('.ar-status').innerText(),/已经填了/);assert.equal((await draft()).picks.length,5);
 await action('fill-slots');assert.equal(await page.locator('[data-ar-slot][aria-expanded="true"] b').innerText(),'明年想推的歌','Filling starts at the first empty entry');
 await openSlot(4);await page.locator('#ar-slot-upload').setInputFiles(upload);
 await page.waitForFunction(()=>document.querySelector('[data-ar-slot="4"] img')?.naturalWidth===400);
 await action('slot-text');assert.equal((await draft()).picks[4].imageData,'');assert.equal(await page.locator('.ar-kinds [aria-pressed="true"]').innerText(),'歌曲 / 文字');
 await action('delete-slot');assert.equal((await draft()).picks.length,4);
 await openSlot(3);await fill('picks.3.caption','x');await action('clear-slot');assert.deepEqual((({label,caption})=>[label,caption])((await draft()).picks[3]),['明年想推的歌','']);
 // Entries read from the scores can only be shown or hidden.
 const best=page.locator('[data-ar-best][aria-pressed="true"]').first(),bestKey=await best.getAttribute('data-ar-best'),bestLabel=await best.locator('b').innerText();
 assert.ok((await inspect()).includes(bestLabel));
 await click(`[data-ar-best="${bestKey}"]`);assert.ok(!(await inspect()).includes(bestLabel));assert.deepEqual((await draft()).off,[bestKey]);
 await click(`[data-ar-best="${bestKey}"]`);assert.ok((await inspect()).includes(bestLabel));
 await tab('style');assert.deepEqual((await page.locator('[data-ar-theme]').evaluateAll(all=>all.map(e=>e.dataset.arTheme))).slice(0,2),['mate','xvx']);
 assert.equal(await page.locator('[data-ar-field="showCredit"]').count(),0);assert.match(await page.locator('[data-ar-theme="mate"] img').last().getAttribute('src'),/art-mate-logo/);
 await ctx.close();
}
async function stickers(){
 const {ctx,page,requests,start,click,action,tab,fill,setRange,waitRender,draft}=await studio();
 await start();
 const upload=await uploadFile(page);
 // Stickers.
 await tab('decor');await page.locator('[data-ar-category]').first().waitFor();
 assert.ok(requests.includes('/chunks/export.js'));
 await action('library');await page.locator('#mascotGallery[open]').waitFor();
 await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top()?.id==='annualReportDialog');
 assert.equal((await draft()).layers.length,0);
 await action('library');await click('#mascotGallery [data-choose-avatar]');
 await page.locator('#ar-layers-0-variant').selectOption('portrait');
 await click('[data-ar-part="EX TAP"]');
 for(const cat of ['balloon','class','battle']){await click(`[data-ar-category="${cat}"]`);await click('[data-ar-part]');}
 await action('add-text');await fill('layers.5.value','贴纸测试');await click('[data-ar-color="#2970d5"]');
 await page.locator('#ar-sticker-upload').setInputFiles(upload);
 await page.waitForFunction(()=>document.querySelectorAll('.ar-layers [data-ar-layer]').length===7);await waitRender();
 let layers=(await draft()).layers;
 assert.deepEqual(layers.map(l=>l.kind),['character','part','part','part','part','text','image']);
 assert.equal(layers[0].variant,'portrait');assert.equal(layers[1].value,'EX TAP');assert.equal(layers[5].color,'#2970d5');assert.equal(layers[6].aspect,1.6);
 const handle=page.locator('[data-ar-layer="6"]'),centre=async target=>{const box=await target.boundingBox();return [box.x+box.width/2,box.y+box.height/2];},mid=await centre(handle);
 await page.mouse.move(...mid);await page.mouse.down();await page.mouse.move(mid[0]+95,mid[1]-41,{steps:6});await page.mouse.up();
 await page.waitForFunction(x=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[6].x>x+.02,layers[6].x);
 const dragged=(await draft()).layers[6];assert.ok(dragged.y<layers[6].y);
 await handle.focus();await page.keyboard.press('ArrowRight');assert.ok((await draft()).layers[6].x>dragged.x);
 // Size and angle are changed on the picture itself: with the corner grip, the keyboard or two fingers.
 assert.equal(await page.locator('[data-ar-field$=".scale"],[data-ar-field$=".angle"]').count(),0);
 const before=(await draft()).layers[6],turn=await centre(page.locator('[data-ar-grip="turn"]')),at=await centre(handle);
 await page.mouse.move(...turn);await page.mouse.down();await page.mouse.move(at[0]+(turn[0]-at[0])*1.5,at[1]+(turn[1]-at[1])*1.5,{steps:4});await page.mouse.up();
 const grown=(await draft()).layers[6];assert.ok(Math.abs(grown.scale/before.scale-1.5)<.08&&grown.angle===0,JSON.stringify(grown));
 const v=[(turn[0]-at[0])*1.5,(turn[1]-at[1])*1.5],rad=-32*Math.PI/180;await page.mouse.move(at[0]+v[0],at[1]+v[1]);await page.mouse.down();
 await page.mouse.move(at[0]+v[0]*Math.cos(rad)-v[1]*Math.sin(rad),at[1]+v[0]*Math.sin(rad)+v[1]*Math.cos(rad),{steps:5});await page.mouse.up();
 assert.ok(Math.abs((await draft()).layers[6].angle+32)<=2);
 await page.waitForTimeout(300);assert.ok(await handle.evaluate(b=>b===document.activeElement),'The sticker keeps the focus after a redraw');
 const turned=(await draft()).layers[6];await page.keyboard.press(']');await page.keyboard.press('-');
 await setRange('layers.6.opacity',.85);await action('flip');
 const moved=(await draft()).layers[6];assert.deepEqual([moved.flipX,moved.angle,moved.opacity],[true,turned.angle+5,.85]);assert.ok(moved.scale<turned.scale);
 await action('lower');assert.equal((await draft()).layers[5].kind,'image');await action('raise');
 await action('duplicate');assert.equal((await draft()).layers.length,8);await action('delete');assert.equal((await draft()).layers.length,7);
 await page.locator('#ar-select-layer').selectOption('6');
 const sample=()=>page.locator('#ar-canvas').evaluate((c,l)=>{const f=c.reportFull;return [...f.getContext('2d').getImageData(f.width*l.x,f.height*l.y,1,1).data];},moved);
 await page.locator('#ar-layers-6-depth').selectOption('back');await waitRender();const behind=await sample();
 await page.locator('#ar-layers-6-depth').selectOption('front');await waitRender();const front=await sample();
 assert.notDeepEqual(front,behind);assert.ok(front[0]>190&&front[1]<90);
 // Saved files match the preview exactly, at full size.
 const save=async()=>{const wait=page.waitForEvent('download');await action('save');const file=await wait;return {file,png:await readFile(await file.path())};};
 const {file,png}=await save();
 assert.equal(file.suggestedFilename(),'DeepChuni_AnnualReport_2026.png');
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080]);
 assert.equal(await page.evaluate(async data=>{
  const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
  const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d');g.drawImage(img,0,0);
  const a=g.getImageData(0,0,1920,1080).data,b=document.querySelector('#ar-canvas').reportFull.getContext('2d').getImageData(0,0,1920,1080).data;
  return a.findIndex((v,i)=>v!==b[i]);
 },png.toString('base64')),-1,'Export must reproduce every preview pixel');
 // Stickers can be moved while another tab is open, without leaving it.
 await tab('content');const free=await centre(handle),x=(await draft()).layers[6].x;await page.mouse.move(...free);await page.mouse.down();await page.mouse.move(free[0]-40,free[1],{steps:4});await page.mouse.up();
 assert.ok((await draft()).layers[6].x<x);assert.equal(await page.locator('[data-ar-tab="content"]').getAttribute('aria-selected'),'true');
 await tab('decor');await page.locator('#ar-select-layer').selectOption('6');
 // With a sticker selected the first click on the picture deselects, the next one enlarges it.
 await page.locator('.ar-open').click({position:{x:3,y:3}});assert.equal(await page.locator('#ar-select-layer').inputValue(),'-1');
 assert.equal(await page.locator('#ar-lightbox[open]').count(),0);
 await page.locator('.ar-open').click({position:{x:3,y:3}});await page.locator('#ar-lightbox[open]').waitFor();await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');
 // Drafts survive a reload.
 const saved=await draft();
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();
 for(const key of ['playerName','playerMeta','ratingNow','tiles','notes','layers','picks','off'])assert.deepEqual((await draft())[key],saved[key],key);
 await tab('decor');for(let i=saved.layers.length-1;i>=0;i--){await page.locator('#ar-select-layer').selectOption(String(i));if(i%2)await action('delete');else await click('[data-ar-grip="remove"]');}
 assert.equal((await draft()).layers.length,0);
 await ctx.close();
}
const pictures=new Set();
async function everyTheme(names){
 const {ctx,page,requests,visit,layout,theme,setRange,waitRender,draft,inspect}=await studio();
 // Ten charts with the different score effects, a long name and four notes: the fullest picture a player gets.
 await visit('/');
 await page.evaluate(()=>{
  const charts=rows.filter(r=>r.played&&r.level_index===3),picks=[...charts.filter(r=>r.full_combo==='alljustice'&&r.score<1010000).slice(0,4),...charts.filter(r=>r.score>=1009000&&r.full_combo==='fullcombo').slice(0,3),...charts.filter(r=>r.score===1010000).slice(0,3)];
  localStorage.setItem('chuni-annual-report-draft:v1',JSON.stringify({schema:2,edited:['playerName'],playerName:'星野★小奏',picks:[0,4,7,1,5,8,2,6,9,3].map((k,i)=>({label:'第 '+(i+1)+' 项',songId:String(picks[k].id),level:'3',caption:picks[k].title})),notes:[1,2,3,4].map(n=>({title:'今年的话 '+n,text:'日中英 Latin 混排，夏天终于打到了 SSS+！'.repeat(n)}))}));
 });
 await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();const rating=(await draft()).ratingNow;let shown;
 // Every theme in three layouts, with the artwork off and at full strength.
 for(const name of names){
  await theme(name);
  for(const size of Object.keys(SIZES)){
   await layout(size);
   for(const opacity of [0,1]){
    await setRange('bgOpacity',opacity);shown=await inspect(`${name}/${opacity}`);
    for(const str of ['星野★小奏',rating,'年度之最','deepchuni.xyz',new Date().toLocaleDateString('zh-CN').replaceAll('/','.')])assert.ok(shown.some(v=>v.endsWith(str)),str);
   }
   assert.ok(requests.includes(`/theme/${themes[name].bg}-${size==='sheet'?'pc':'mobile'}`));
   const url=await page.locator('#ar-canvas').evaluate(c=>c.toDataURL());pictures.add(url.slice(-5000));
   if(process.env.SAVE_ANNUAL_PREVIEWS==='1'){await mkdir(previewDir,{recursive:true});await writeFile(path.join(previewDir,`annual-${size}-${name}.png`),Buffer.from(url.split(',')[1],'base64'));}
  }
 }
 await ctx.close();
}
async function texts(){
 const {ctx,page,start,click,action,tab,layout,theme,fill,draft,openSlot,reset,inspect}=await studio();
 await start();
 const upload=await uploadFile(page);
 // Custom title plates.
 await theme('xvx');await tab('info');const rating=(await draft()).ratingNow;await click('[data-ar-stat="ajc"]');await click('[data-ar-stat=""]');
 await click('[data-ar-trophy-mode="custom"]');await fill('trophyText','踏过星河');
 const plates=['rainbow','platina','gold','silver','copper','normal','ultima'];
 assert.deepEqual(await page.locator('#ar-trophyStyle option').evaluateAll(options=>options.map(o=>o.value)),plates);
 for(const tone of plates){await page.locator('#ar-trophyStyle').selectOption(tone);assert.ok((await inspect(tone)).includes('踏过星河'));}
 // Very long input still stays inside its panel, and the editor says which note was cut.
 await fill('trophyText','非常长的中文称号'.repeat(25));await fill('playerName','超长玩家名字星空'.repeat(24));await fill('playerMeta','東京中文Wg'.repeat(40));
 for(const key of ['label','value','caption'])await fill('tiles.3.'+key,'123,456,789,'.repeat(8));
 await tab('content');await openSlot(3);for(const key of ['label','caption','note'])await fill('picks.3.'+key,'極端Wyg'.repeat(40));
 await fill('notes.0.text','中文与 Latin words 混排，每一次出勤都值得纪念。\n'.repeat(60));
 await tab('style');await fill('title','長い字W'.repeat(60));
 for(const size of Object.keys(SIZES)){await layout(size);await inspect('extreme');assert.match(await page.locator('.ar-status').innerText(),/「今年最大的成就」.*文字太长/);}
 // Clipboard and its fallbacks.
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async items=>{const blob=await items[0].getType('image/png');window.__annualCopiedPng={type:blob.type,size:blob.size};}}}));
 await action('copy');await page.waitForFunction(()=>window.__annualCopiedPng?.size>10000);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async()=>{throw new Error('denied');}}}));
 const fallback=page.waitForEvent('download');await action('copy');await fallback;await page.waitForFunction(()=>/不支持复制/.test(document.querySelector('.ar-status').textContent));
 const ua=await page.evaluate(()=>navigator.userAgent);
 await page.evaluate(()=>Object.defineProperty(navigator,'userAgent',{configurable:true,value:'MicroMessenger AnnualReportTest'}));
 await action('save');await page.locator('#wechatSaveOverlay127[open] img').waitFor();
 await page.keyboard.press('Escape');await page.waitForFunction(()=>DialogStack.top().id==='annualReportDialog');await page.evaluate(value=>Object.defineProperty(navigator,'userAgent',{configurable:true,value}),ua);
 // Local avatar uploads stay local; the profile avatar can be restored.
 await tab('info');await page.locator('#ar-avatar-upload').setInputFiles(upload);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).avatarData.startsWith('data:image/'));
 await action('profile-avatar');assert.equal((await draft()).avatarData,'');
 await reset();
 // A draft from the previous version keeps everything the player wrote.
 await page.evaluate(()=>{
  localStorage.setItem('chuni-annual-report-draft:v1',JSON.stringify({theme:'mate',layout:'poster',year:'2026',showCredit:false,title:'2026中二结算报告吧！',playerName:'老玩家',source:'玩家自填',
   ratingStart:'16.00',ratingEnd:'17.00',keyword:'我的年度关键词',tags:'#紫谱专精',q4:'自定义遗憾',answer4:'糊了',summaryText:'一年总结',nextGoal:'全 SSS+',thanks:'机厅朋友',
   tiles:[{label:'玩家 OP',value:'1',caption:''},{label:'年度出勤',value:'68 天',caption:''}],milestones:[{date:'3月',text:'首破 17'}],
   songs:[{role:'年度本命曲',title:'Air',songId:'317',levelConst:'MAS 13.4',score:'1,009,000',lamp:'AJ',note:'听到前奏就想进机厅'}],
   top10:[{label:'最喜欢的歌曲Top1',songId:'751',caption:'Grievous Lady',badge:''}]}));
 });
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);await page.evaluate(()=>window.openAnnualReportDialog());const migratedText=await inspect('migrated'),migrated=await draft();
 assert.ok(migratedText.some(v=>v.endsWith('deepchuni.xyz')),'The site and the date are always on the picture');assert.equal('showCredit' in migrated,false);
 assert.deepEqual([migrated.schema,migrated.theme,migrated.layout,migrated.playerName,migrated.playerMeta],[2,'mate','poster','老玩家','#紫谱专精']);
 assert.deepEqual([migrated.ratingStart,migrated.rating2026,migrated.ratingNow],['16.00','17.00',rating],'Typed ratings stay, the current one is read again');
 assert.deepEqual(migrated.notes.map(n=>n.text),['3月 首破 17\n《Air》听到前奏就想进机厅','糊了','全 SSS+','一年总结\n感谢：机厅朋友']);
 assert.equal(migrated.notes[1].title,'自定义遗憾');assert.deepEqual(migrated.tiles.map(t=>t.value),['68 天']);
 assert.deepEqual(migrated.picks.slice(0,2).map(v=>[v.label,v.caption,v.level]),[['最喜欢的歌曲Top1','Grievous Lady',''],['年度本命曲','Air','3']]);
 await reset();await page.keyboard.press('Escape');
 // A draft the previous version filled from the profile: what was changed afterwards stays, what was filled in is read again.
 const refilled=async change=>{
  await page.evaluate(change=>localStorage.setItem('chuni-annual-report-draft:v1',JSON.stringify({theme:'mate',layout:'sheet',year:'2026',title:'2026中二结算报告吧！',playerName:profilePlayerName(),source:'当前档案与站内年度统计',
   ratingStart:'15.25',ratingEnd:'17.01',annualSummary:{ratingJourney:{start:15.25,current:17.01}},trophyMode:'owned',trophyText:'NEW COMER',trophyStyle:'normal',trophyArt:'',tiles:[],songs:[],top10:[{label:null,caption:null}],...change})),change);
  await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);await page.evaluate(()=>window.openAnnualReportDialog());await inspect('refilled');return draft();
 };
 let kept=await refilled({});assert.deepEqual(kept.edited,[]);assert.deepEqual([kept.ratingStart,kept.rating2026],['','']);
 kept=await refilled({playerName:'改过的名字',ratingStart:'16.10',ratingEnd:'16.90',trophyText:'选过的称号',trophyStyle:'gold'});
 assert.deepEqual([kept.playerName,kept.ratingStart,kept.rating2026,kept.trophyText,kept.trophyStyle],['改过的名字','16.10','16.90','选过的称号','gold']);
 kept=await refilled({ratingStart:'16.10',annualSummary:null});assert.deepEqual([kept.ratingStart,kept.rating2026],['16.10',''],'The Rating of the day is not taken for the 2026 result');
 await reset();await page.keyboard.press('Escape');
 await ctx.close();
}
async function signedIn(){
 const {ctx,page,visit,start,click,action,tab,fill,draft,openSlot,reset,inspect}=await studio();
 await visit('/');let shown;
 // Signed-in profile with site records.
 const registration=await page.request.post(server.url+'/api/auth/register',{headers:{Origin:server.url},data:{username:'annual_studio_test',password:'annual-studio-test-2026',displayName:'年报测试玩家'}});assert.equal(registration.status(),201);
 const account=(await (await page.request.get(server.url+'/api/session')).json()).user;assert.ok(account?.id);
 await page.evaluate(user=>{
  siteUser=user;cloudSources=[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];
  const fixtureScores=rows.filter(r=>r.played&&r.level_index===3).slice(0,8).map((r,i)=>({id:r.id,level_index:r.level_index,score:r.score,full_combo:r.full_combo,play_count:i===2?37:1}));
  window.__annualProfileFixture={...current,key:'cloud-annual-test-source',ownerId:user.id,sourceId:'annual-test-source',demo:false,demoScope:null,demoId:null,empty:false,player:{...current.player,name:user.display_name},preferences:{...current.preferences,displayName:user.display_name},meta:{...current.meta,provider:'浏览器测试档案'},scores:fixtureScores};
  activate(window.__annualProfileFixture);setAccountBtnLabel(user.display_name);applyAccessUI();renderAccountCenter();
 },account);
 await checkHeading(page,true);
 const summary={ratingJourney:{start:15.25,peak:17.23,current:17.01,monthlyPeak:{1:15.25,6:16.4,12:17.23}},activeDays:42,longestStreak:8,syncStats:{totalSnapshots:23,totalUpdatedCharts:456,totalOpGain:4321.5},minigames:{dailyPlays:31,dailyWins:22},qqTotalCommands:123};
 let respond=r=>r.fulfill({json:{ok:true,hasData:true,summary}});
 await page.route('**/api/annual/summary?**',r=>respond(r));
 // 中二节奏2026 ended on 2026-09-10; anything after that belongs to the next version.
 const trend=[['2026-01-05',16.02],['2026-04-02',16.55],['2026-08-30',17.17],['2026-09-20',15.1]].map(([date,value])=>({date:date+'T04:00:00Z',rating:value}));
 let trendPoints=[];const trendRequests=[];
 await page.route('**/api/sources/annual-test-source/growth?**',r=>{
  const query=new URL(r.request().url()).searchParams;if(query.get('kind')==='trend')trendRequests.push(query.get('version'));
  return r.fulfill({json:query.get('version')==='23000'?{ok:true,data:trendPoints}:{points:[]}});
 });
 const statusIs=text=>page.waitForFunction(text=>document.querySelector('.ar-status')?.textContent.includes(text),text);
 // A failed request keeps the profile data, and the next open tries again.
 respond=r=>r.fulfill({status:503,json:{error:'temporarily unavailable'}});
 await page.evaluate(()=>openGrowth79('annual-test-source'));await page.locator('#growth79Dialog .growth-tabs107 [data-growth-annual]').click();
 await page.waitForFunction(()=>document.querySelector('.ar-status')?.textContent==='已读取当前档案');assert.equal((await draft()).playerName,'年报测试玩家');await page.keyboard.press('Escape');
 respond=r=>r.fulfill({json:{ok:true,hasData:false}});
 await page.evaluate(()=>window.openAnnualReportDialog());await statusIs('没有其他记录');await page.keyboard.press('Escape');
 // Records that arrive while the player is typing leave that field and its focus alone.
 trendPoints=trend;let release;const gate=new Promise(resolve=>release=resolve);
 respond=async r=>{await gate;await r.fulfill({json:{ok:true,hasData:true,summary}});};
 await page.evaluate(()=>window.openAnnualReportDialog());await tab('info');
 await fill('playerName','正在输入的名字');release();
 await statusIs('和 2026 年记录');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.arField),'playerName','Typing keeps its focus');
 const ratings=d=>[d.playerName,d.ratingStart,d.rating2026,d.ratingNow];
 let filled=await draft();assert.deepEqual(ratings(filled),['正在输入的名字','16.02','17.17','17.01']);
 assert.ok(trendRequests.includes('23000'));
 await reset();filled=await draft();assert.deepEqual(ratings(filled),['年报测试玩家','16.02','17.17','17.01']);
 assert.ok(filled.tiles.some(t=>t.label==='今年 OP 增长'&&t.value==='+4,321.50'));
 shown=await inspect('records');assert.ok(shown.includes('1 月')&&shown.includes('12 月'),'Monthly records draw the Rating curve');
 assert.ok(shown.includes('年初 16.02  →  中二节奏2026 结算 17.17（+1.15）'));
 // Other providers keep no Rating history, so nothing is claimed about the end of 中二节奏2026.
 await page.keyboard.press('Escape');trendRequests.length=0;
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-other-source',provider:'divingfish'}));activate({...window.__annualProfileFixture,key:'cloud-annual-other-source',sourceId:'annual-other-source'});window.openAnnualReportDialog();});
 await statusIs('和 2026 年记录');filled=await draft();
 assert.deepEqual([filled.ratingStart,filled.rating2026,filled.ratingNow],['','','17.01']);assert.deepEqual(trendRequests,[]);
 assert.ok(!(await inspect('no history')).some(v=>v.includes('2026 结算')));
 // What the player types there stays when the profile is read again.
 await tab('info');await fill('rating2026','16.88');await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());
 await statusIs('和 2026 年记录');assert.equal((await draft()).rating2026,'16.88');assert.ok((await inspect('typed for another provider')).some(v=>v.includes('中二节奏2026 结算 16.88')||v.includes('2026 结算 16.88')));
 await reset();
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-test-source',provider:'lxns'}));activate(window.__annualProfileFixture);window.openAnnualReportDialog();});await statusIs('和 2026 年记录');
 await tab('info');await click('[data-ar-stat="played"], [data-ar-stat][aria-pressed="true"]');await click('[data-ar-stat="qq"]');
 assert.ok((await draft()).tiles.some(t=>t.value==='123 次'));
 // A chosen title that the scores can answer starts with that answer, and replaces the automatic entry.
 const playCount=async()=>(await inspect('play count')).filter(v=>v==='累计 37 次').length,plays='[data-ar-title="游玩次数最多"]';
 assert.equal(await playCount(),0,'A song is shown once among the automatic entries');
 await tab('content');await action('choose-titles');await click(plays);assert.equal(await playCount(),1);await click(plays);assert.equal(await playCount(),0);
 for(const key of ['rating','sssp','aj'])if(await page.locator(`[data-ar-best="${key}"]`).getAttribute('aria-pressed')==='true')await click(`[data-ar-best="${key}"]`);
 assert.equal(await playCount(),1);assert.ok(await page.locator('[data-ar-best="plays"]').isEnabled());
 await click(plays);assert.equal(await playCount(),1);assert.ok(await page.locator('[data-ar-best="plays"]').isDisabled());
 // Hidden level preference is respected by a new report.
 await page.evaluate(()=>{siteUser={...siteUser,preferences:{...siteUser.preferences,leaderboard:{hideLevel:true}}};});
 await reset();assert.equal((await draft()).showLevel,false);assert.ok(!(await inspect('private')).includes('Lv.'));
 await tab('decor');await page.locator('[data-ar-category]').first().waitFor();await action('library');await click('#mascotGallery [data-choose-avatar]');
 // All six required geometries, both data personas, Classic and Clean light/dark.
 for(const persona of ['guest','authenticated']){
  await page.evaluate(({persona,user})=>{siteUser=persona==='guest'?null:user;cloudSources=persona==='guest'?[]:[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];activate(persona==='guest'?demoAccount():window.__annualProfileFixture);setAccountBtnLabel(persona==='guest'?'登录 / 注册':user.display_name);applyAccessUI();},{persona,user:account});
  for(const [style,art,scheme] of [['classic','xvx','light'],['classic','paradiselost','dark'],['clean','xvx','light'],['clean','paradiselost','dark']]){
   await page.evaluate(async({style,art,scheme})=>{localStorage.setItem('chuni-art-theme',art);applyVisualTheme();await window.DeepChuniCleanUI174.setStyle(style);window.DeepChuniCleanUI174.setScheme(scheme);},{style,art,scheme});
   for(const [w,h] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
    await page.setViewportSize({width:w,height:h});
    for(const name of ['content','info','style','decor']){
     await tab(name);
     if(name==='content')await openSlot(1);
     if(name==='decor')await page.locator('#ar-select-layer').selectOption('0');
     const g=await page.evaluate(()=>{
      const d=document.getElementById('annualReportDialog'),box=e=>e.getBoundingClientRect(),title=d.querySelector('h2');
      const visible=[...d.querySelectorAll('select,textarea,button,.ar-field,.ar-section,.ar-tile,.ar-slots,.ar-editor-body')].filter(e=>box(e).width&&!e.closest('.ar-preview'));
      return {page:document.documentElement.scrollWidth-innerWidth,dialog:d.scrollWidth-d.clientWidth+d.scrollTop,body:d.querySelector('.ar-editor-body').scrollWidth-d.querySelector('.ar-editor-body').clientWidth,
       editor:box(d.querySelector('.ar-editor-body')).height,preview:box(d.querySelector('.ar-preview')).height,
       footer:[...d.querySelectorAll('.ar-actions button')].every(b=>box(b).bottom<=innerHeight&&box(b).left>=0&&box(b).right<=innerWidth),
       tabs:[...d.querySelectorAll('.ar-tabs button')].every((t,i,all)=>t.offsetTop===all[0].offsetTop&&t.scrollWidth<=t.clientWidth+1),
       title:title.scrollWidth-title.clientWidth,overflow:visible.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.id||e.textContent.slice(0,20))};
     });
     const note=JSON.stringify({persona,style,scheme,w,h,name,g});
     assert.ok(g.page===0&&g.dialog===0&&g.body<=0&&g.footer&&g.tabs&&g.title<=1,note);
     assert.ok(g.editor>=120&&g.preview>=140,'Both panes stay usable '+note);
     assert.deepEqual(g.overflow,[],note);
     if(process.env.SAVE_ANNUAL_PREVIEWS==='1'&&persona==='authenticated'&&[375,1440].includes(w)){await mkdir(previewDir,{recursive:true});await page.screenshot({path:path.join(previewDir,`annual-editor-${style}-${scheme}-${w}-${name}.png`)});}
    }
   }
  }
 }
 await ctx.close();
}
async function onPhone(){
 // On a phone: searching scrolls the editor column only, and two fingers scale and rotate a sticker.
 const phone=await (await browser.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true})).newPage();phone.on('pageerror',e=>errors.push(e.message));
 await phone.goto(server.url+'/');await phone.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);await phone.evaluate(()=>window.openAnnualReportDialog());
 await phone.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true');
 await phone.locator('[data-ar-slot="1"]').tap();await phone.locator('[data-ar-field="picks.1.caption"]').fill('a');await phone.locator('.ar-song-hit').first().waitFor();
 assert.equal(await phone.locator('#annualReportDialog').evaluate(d=>d.scrollTop),0);await phone.locator('.ar-song-hit').first().tap();
 assert.ok(await phone.evaluate(()=>{const body=document.querySelector('.ar-editor-body').getBoundingClientRect(),next=document.querySelector('[data-ar-step="1"]').getBoundingClientRect();return next.top>=body.top&&next.bottom<=body.bottom&&next.height>=40;}),'The next button is in reach after a song was chosen');
 await phone.locator('[data-ar-tab="decor"]').tap();await phone.locator('[data-ar-part="EX TAP"]').tap();await phone.locator('.ar-grip').first().waitFor();
 const layer=()=>phone.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[0]),still=await layer();
 const area=await phone.locator('[data-ar-layer="0"]').boundingBox(),px=area.x+area.width/2,py=area.y+area.height/2,cdp=await phone.context().newCDPSession(phone);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 await touch('touchStart',[[px,py]]);await touch('touchStart',[[px,py],[px+60,py]]);for(let i=1;i<=6;i++)await touch('touchMove',[[px,py],[px+60+i*5,py+i*10]]);await touch('touchEnd',[]);
 await phone.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[0].angle>20);assert.ok((await layer()).scale>still.scale*1.4);
 await phone.context().close();
}
try{
 const names=Object.keys(themes),half=Math.ceil(names.length/2);
 await Promise.all([filling(),(async()=>{await stickers();await texts();})(),(async()=>{await signedIn();await onPhone();})(),everyTheme(names.slice(0,half)),everyTheme(names.slice(half))]);
 assert.equal(pictures.size,33,'Every theme and layout must be distinct');
 const css=await readFile('src/annual-report.css','utf8');assert.ok(!css.includes('\ufffd'));
 assert.deepEqual(errors,[],'Unexpected browser errors: '+errors.join('; '));
 console.log('PASS annual-report-browser: lazy loading, profile autofill, crisp preview, instant large view, draft migration, search order, 11 themes × 3 layouts, stickers by mouse, keyboard and touch, export, 2 personas × 4 skins × 6 viewports × 4 tabs');
}finally{await browser.close();await server.close();}
