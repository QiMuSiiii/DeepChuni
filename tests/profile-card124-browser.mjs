import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const production=process.env.DEEPCHUNI_VALIDATION_URL;
const server=production?null:await previewServer();
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const out='.work/validation/v124';
const report={origin:production?'production':'local',themes:[],layouts:[],masks:[],pageErrors:[]};
await mkdir(out,{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 await context.addInitScript(()=>{
  Object.defineProperty(navigator,'share',{value:async({files})=>window.sharedCard={size:files[0].size,type:files[0].type}});
  Object.defineProperty(navigator,'canShare',{value:()=>true});
  Object.defineProperty(navigator,'clipboard',{value:{write:async items=>{
   const png=await items[0].getType('image/png');window.copiedCard=png.size;
  }}});
 });
 const page=await context.newPage();
 page.on('pageerror',e=>report.pageErrors.push(e.message));
 await page.goto(production||server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog);
 const originalAvatar=await page.locator('#editAvatar img').getAttribute('src');
 const open=async()=>{
  // v264 dialog stack: closing the card maker returns to the still-open toolbox.
  if(!await page.locator('#toolboxDialog[open]').count())await page.locator('#openToolboxBtn').click();
  await page.locator('[data-toolbox-id=share]').click();
 };
 const dialog=page.locator('#profileCardMaker'),signature=dialog.locator('[data-card-signature]');
 const save=dialog.locator('[data-card-save]'),canvas=dialog.locator('canvas');
 const waitReady=()=>page.waitForFunction(()=>document.querySelector('#profileCardMaker[open] [data-card-save]')?.disabled===false);
 const layer=kind=>dialog.locator('[data-card-layer='+kind+']');
 const positions=kind=>layer(kind).first().evaluate(el=>({left:el.style.left,top:el.style.top,transform:el.style.transform}));
 const fingerprint=async()=>createHash('sha256').update(await canvas.evaluate(node=>node.toDataURL())).digest('hex');
 const close=async()=>{
  await dialog.locator('.dialoghead button').click();
  // Back on the toolbox (v264 dialog stack); close it too so the page is reachable.
  if(await page.locator('#toolboxDialog[open]').count())await page.locator('#toolboxDialog .dialoghead button').click();
 };
 const tab=kind=>dialog.locator('[data-card-tab='+kind+']').click();
 const setting=key=>dialog.locator('[data-card-setting='+key+']');
 const addText=async value=>{await signature.fill(value);await dialog.locator('[data-card-add-text]').click();};
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));

 await open();
 await waitReady();
 const blank=await fingerprint();
 await setting('background').selectOption('grid');
 await frame();
 assert.notEqual(await fingerprint(),blank);
 await tab('name');
 await setting('name').fill('测试玩家');
 await setting('nameFont').selectOption('serif');
 await setting('nameColor').selectOption('#2970d5');
 await tab('rating');
 await setting('rating').fill('16.88');
 await tab('text');
 await addText('今夜也来推分');
 await layer('signature').first().waitFor();
 const start=await positions('signature');
 await layer('signature').first().press('ArrowRight');
 await page.waitForFunction(left=>document.querySelector('[data-card-layer=signature]').style.left!==left,start.left);
 assert.notEqual(await fingerprint(),blank);
 await dialog.locator('[data-card-text-color]').selectOption('#d42444');
 await addText('第二条文字');
 assert.equal(await layer('signature').count(),2);
 await dialog.locator('[data-card-layer-select]').selectOption('0');
 assert.equal(await signature.inputValue(),'今夜也来推分');
 // By hand: the corner grip scales and turns, the sticker may hang over the edge, and the grips stay in reach.
 const mid=async l=>{const b=await l.boundingBox();return [b.x+b.width/2,b.y+b.height/2];};
 const dragTo=async(l,to)=>{const [x,y]=await mid(l);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move((x+to[0])/2,(y+to[1])/2);await page.mouse.move(...to);await page.mouse.up();await frame();};
 const chosen=dialog.locator('.card-maker-layer.is-selected'),grip=name=>dialog.locator('[data-card-grip='+name+']');
 await chosen.scrollIntoViewIfNeeded();
 const size=async()=>Number.parseFloat(await dialog.locator('[data-card-scale-label]').textContent()),wasSize=await size();
 const [cx,cy]=await mid(chosen),[gx,gy]=await mid(grip('turn'));
 await dragTo(grip('turn'),[cx+(gx-cx)*1.4,cy+(gy-cy)*1.4]);
 assert.ok(await size()>wasSize*1.2,'the grip makes it larger: '+await size());
 const card=await dialog.locator('.card-maker-stage').boundingBox();
 await dragTo(chosen,[card.x+4,card.y+card.height/2]);
 const over=await chosen.boundingBox();
 assert.ok(over.x<card.x-10&&over.x+over.width>card.x,'it hangs over the edge of the card: '+JSON.stringify([over,card]));
 for(const name of ['turn','remove']){const [x,y]=await mid(grip(name));assert.ok(x>=card.x-6&&x<=card.x+card.width+6&&y>=card.y-6&&y<=card.y+card.height+6,name+' stays in reach');}
 await chosen.press(']');await frame();
 assert.match(await chosen.evaluate(el=>el.style.transform),/rotate\(5deg\)/);
 await dragTo(chosen,[card.x+card.width/2,card.y+card.height/2]);
 await dialog.locator('.cm-exact > summary').click();
 await dialog.locator('[data-card-layer-select]').selectOption('0');
 const configure=async(selector,value)=>dialog.locator(selector).evaluate((input,value)=>{
  input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));
 },value);
 await configure('[data-card-scale]',135);
 await configure('[data-card-angle]',30);
 await frame();
 assert.match((await positions('signature')).transform,/rotate\(30deg\)/);
 assert.equal(await dialog.locator('[data-card-scale-label]').innerText(),'135%');
 await dialog.getByRole('button',{name:'向上移动'}).click();

 await tab('parts');
 for(const category of ['battle','class','notes','balloon']){
  await dialog.locator('[data-card-part-type]').selectOption(category);
  await dialog.locator('[data-card-add-part]').click();
 }
 await waitReady();
 assert.equal(await layer('part').count(),4);

 await tab('character');
 await dialog.locator('[data-card-choose]').click();
 await page.locator('#avatarLibrarySearch').fill('penguin-regeneration');
 await page.locator('#mascotGallery [data-choose-avatar=penguin-regeneration]').click();
 await waitReady();
 await layer('character').first().waitFor();
 const startCharacter=await positions('character');
 await layer('character').first().scrollIntoViewIfNeeded();
 const rect=await layer('character').first().boundingBox(),x=Math.floor(rect.x+rect.width/2),y=Math.floor(rect.y+rect.height/2);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-28,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForFunction(left=>document.querySelector('[data-card-layer=character]').style.left!==left,startCharacter.left);
 const moved=await positions('character');
 report.touchDrag=moved;
 await dialog.locator('[data-card-crop-card=portrait]').click();
 await dialog.locator('[data-card-choose]').click();
 await page.locator('#avatarLibrarySearch').fill('avatar-blue-whale-reference');
 await page.locator('#mascotGallery [data-choose-avatar=avatar-blue-whale-reference]').click();
 await waitReady();
 assert.equal(await layer('character').count(),2);
 assert.equal(await dialog.locator('[data-card-count]').textContent(),'8 个图层');
 // Hanging far over the top of the banner, a tall sticker is still partly on the poster after the switch.
 await configure('[data-card-scale]',200);
 await dialog.locator('.cm-nudge-up').evaluate(button=>{for(let i=0;i<150;i++)button.click();});
 await dialog.locator('[data-card-layout-btn=poster]').click();
 await waitReady();await frame();
 const poster=await dialog.locator('.card-maker-stage').boundingBox(),tall=await layer('character').nth(1).boundingBox();
 assert.ok(tall.y<poster.y&&tall.y+tall.height>poster.y+8,'it stays partly on the card: '+JSON.stringify([tall,poster]));
 await dialog.locator('[data-card-undo]').click();
 await waitReady();

 await tab('background');
 const themes=['xvx','mate','paradiselost'];
 let previous='';
 for(const theme of themes){
  const button=dialog.locator('[data-card-theme='+theme+']');
  await button.click();
  await waitReady();
  await frame();
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  const hash=await fingerprint();
  assert.notEqual(hash,previous);
  previous=hash;report.themes.push(theme);
 }
 await dialog.locator('[data-card-share]').click();
 const sharePane=dialog.locator('#profileCardShare');
 assert.match(await sharePane.getByRole('link',{name:'打开 X'}).getAttribute('href'),/^https:\/\/x\.com\/intent\/post/);
 await sharePane.locator('[data-card-native]').click();
 await page.waitForFunction(()=>window.sharedCard?.type==='image/png');
 await waitReady();
 await sharePane.locator('[data-card-copy]').click();
 await page.waitForFunction(()=>window.copiedCard>1024);
 await waitReady();
 await dialog.locator('[data-card-share]').click();
 const previewPNG=await fingerprint();
 const downloadPromise=page.waitForEvent('download');
 await save.click();
 const download=await downloadPromise,png=await readFile(await download.path());
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1600,360]); // v236: default banner layout (poster stays 1280x720)
 assert.match(download.suggestedFilename(),/名片\.png$/);
 assert.equal(createHash('sha256').update('data:image/png;base64,'+png.toString('base64')).digest('hex'),previewPNG,'PNG matches the preview');
 report.png={width:1280,height:720,bytes:png.length};
 if(!production)await writeFile(out+'/custom-card-fixture.png',png);

 await dialog.locator('[data-card-reset]').click();
 await waitReady();
 assert.equal(await dialog.locator('[data-card-count]').textContent(),'0 个图层');
 await dialog.locator('[data-card-undo]').click();
 await waitReady();
 assert.equal(await dialog.locator('[data-card-count]').textContent(),'8 个图层');
 await dialog.locator('[data-card-redo]').click();
 await waitReady();
 assert.equal(await dialog.locator('[data-card-count]').textContent(),'0 个图层');
 await dialog.locator('[data-card-undo]').click();
 await waitReady();
 await dialog.locator('[data-card-draft]').click();
 await close();
 assert.equal(await page.locator('#editAvatar img').getAttribute('src'),originalAvatar);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy&&queryCatalog);
 await open();
 await waitReady();
 assert.equal(await setting('name').inputValue(),'测试玩家');
 assert.equal(await setting('rating').inputValue(),'16.88');
 assert.equal(await layer('signature').count(),2);
 assert.deepEqual(await positions('character'),moved);
 await dialog.locator('[data-card-layer-select]').selectOption('7');
 await dialog.locator('[data-card-remove]').click();
 assert.equal(await layer('character').count(),1);
 for(const width of production?[390]:[320,360,390,1440]){
  await page.setViewportSize({width,height:844});
  const overflow=await dialog.evaluate(el=>el.scrollWidth-el.clientWidth);
  assert.ok(overflow<=1,JSON.stringify({width,overflow}));
  report.layouts.push({width,overflow});
  if(width===390&&!production)await dialog.screenshot({path:out+'/390-card-maker.png',animations:'disabled'});
 }
 if(!production){
  await tab('text');
  await signature.fill('无限图层校验');
  await dialog.locator('[data-card-add-text]').evaluate(button=>{for(let i=0;i<51;i++)button.click();});
  assert.equal(await dialog.locator('[data-card-count]').textContent(),'58 个图层');
  assert.equal(await dialog.locator('[data-card-add-text]').isDisabled(),false);
  await dialog.locator('[data-card-standard]').click();
  await page.waitForFunction(()=>document.querySelector('#shareExportDialog[open] #shareExportDownload')?.disabled===false);
  assert.equal(await dialog.evaluate(el=>el.open),true);
  await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
  assert.equal(await dialog.evaluate(el=>el.open),true);
  await close();
  await page.evaluate(()=>{
   localStorage.setItem('chuni-profile-card:guest:'+current.key,JSON.stringify({
    theme:'mate',signature:'旧版草稿',character:'penguin-regeneration',
    positions:{signature:{x:92,y:481},character:{x:922,y:426}}
   }));
  });
  await open();await waitReady();
  assert.equal(await dialog.locator('[data-card-count]').textContent(),'2 个图层');
  assert.match(await layer('signature').first().getAttribute('aria-label'),/^旧版草稿，方向键移动/);
  await close();
 }else await close();
 await page.setViewportSize({width:390,height:844});
 report.demoNames=[];
 const names=['虹底','虹极底','白金底','金底','银底','虹极','上虹玩家','新手','全理论值'];
 const presets=production?[['sample-rainbow',names[0]],['theory-versex',names.at(-1)]]:
  ['sample-rainbow','sample-kiwami','sample-platina','sample-gold','sample-silver','sample-extreme92','sample-entry92','sample-15892','theory-versex'].map((id,i)=>[id,names[i]]);
 for(const [id,name] of presets){
  await page.locator('#guestDemoPreset').selectOption(id);
  await page.waitForFunction(id=>current?.demoId===id&&!queryBusy,id);
  assert.equal(await page.locator('.compact-name h2').innerText(),'演示数据 · '+name);
  report.demoNames.push(name);
 }
 await page.locator('#homeClassEmblemBtn120').click();
 const course=page.locator('#versionCourseHost120');
 await course.locator('.course-item').first().waitFor();
 assert.equal(await page.locator('[data-tab=versions]').innerText(),'收藏品进度');
 assert.doesNotMatch(await course.innerText(),/稳过|可冲|扣血风险|短板明显|套段位/);
 assert.equal(await course.locator('.course-tiers [data-course-tier]').count(),6);
 assert.ok(await course.locator('.course-row').count());
 await page.locator('[data-tab=records]').click();
 await page.locator('[data-record-view=b50]').click();
 await page.locator('#exportScoreSheet87').click();
 const themeRow=page.locator('#shareExportThemeGroup108 > button');
 // 主题卡片收在「主题」按钮的弹出层里，首屏只占一个按钮。
 await page.locator('#shareExportThemeBtn').click();
 await themeRow.last().waitFor();
 report.exportWidths=[];
 for(const width of production?[390]:[320,360,390,1440]){
  await page.setViewportSize({width,height:844});
  const layout=await themeRow.evaluateAll(buttons=>buttons.map(button=>({x:button.offsetLeft,y:button.offsetTop,w:button.offsetWidth})));
  assert.equal(layout.length,12); // v234 added the mystery theme
  assert.equal(new Set(layout.map(x=>x.y)).size,4,JSON.stringify(layout));
  assert.equal(new Set(layout.map(x=>x.x)).size,3,JSON.stringify(layout));
  report.exportWidths.push(width);
 }
 await page.keyboard.press('Escape');
 await page.locator('#shareExportThemePop').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>document.querySelector('#shareExportDialog').open),true,'Esc closes the theme popover before the export dialog');
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 if(!production){
  await page.locator('[data-tab=profile]').click();
  await page.evaluate(()=>{
   current={...current,key:'fixture-privacy123',preferences:{hideFriendCode:true},player:{...current.player,name:'名片测试',friend_code:123456789012345,level:54,reborn_count:6}};
   demo=false;siteUser={id:'fixture-privacy-user123',preferences:{leaderboard:{hideLevel:true}}};
   renderHome();
  });
  for(const width of [320,360,390,1440]){
   await page.setViewportSize({width,height:844});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const layout=await page.evaluate(()=>{
    const measure=(value,button)=>{
     const dots=document.querySelector(value+' .home-private-dots').getBoundingClientRect();
     const eye=document.querySelector(button).getBoundingClientRect();
     return {x:dots.left,w:dots.width,h:dots.height,gap:eye.left-dots.right,eyeX:eye.left,eyeW:eye.width};
    };
    return [measure('#homeFriendCodeText','#toggleFriendCodeBtn'),measure('#homeLevelValue','#toggleLevelBtn')];
   });
   assert.deepEqual(layout[0],layout[1],JSON.stringify({width,layout}));
   assert.ok(layout[0].gap>=0&&layout[0].gap<=6,JSON.stringify(layout));
   report.masks.push({width,layout});
   if(width===390)await page.locator('#profilePage .compact-player').screenshot({path:out+'/390-aligned-privacy.png',animations:'disabled'});
  }
  await page.locator('#toggleFriendCodeBtn').click();
  assert.equal(await page.locator('#homeFriendCodeText').innerText(),'123456789012345');
  await page.locator('#toggleFriendCodeBtn').click();
  assert.equal(await page.locator('#homeFriendCodeText .home-private-dots').count(),1);
 }
 assert.deepEqual(report.pageErrors,[]);
 await writeFile(out+(production?'/online-card-maker.json':'/card-maker-browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS 50-layer editor, sharing, migration, PNG, demo names, progress and one-row export styles');
}finally{await browser.close();await server?.close();}
