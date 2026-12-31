import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {annualSource,themes,hexRgb,contrast,server,SIZES,uploadFile,checkHeading,studio,run} from './annual-report-studio.mjs';

// Guard the intended light/dark split and worst-case glass contrast, even if artwork fails.
assert.ok(!annualSource.includes('\ufffd'),'Annual report must contain clean UTF-8');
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
assert.ok(!annualCss.includes('\ufffd'));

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
 const entries=await page.locator('[data-ar-slot] b').allTextContents();assert.deepEqual(entries.slice(0,4),['最喜欢的角色','最喜欢的歌','最喜欢的谱师','明年想推的歌']);
 assert.equal(entries[4],'单曲 Rating 最高');for(const label of entries.slice(4))assert.ok(first.includes(label),label+' is listed and on the picture');
 assert.equal(await page.locator('[data-ar-slot].is-empty').count(),3);
 assert.equal(await page.locator('[data-ar-field$=".text"]').count(),4);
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
 assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(),32);
 assert.equal(await page.locator('#toolboxDialog [data-toolbox-id="motion-labels"][data-toolbox-cat="practice"]').count(),1);
 assert.equal(await page.locator('#toolboxDialog .toolbox-item[data-toolbox-cat="export"]').count(),6);
 await click('[data-toolbox-id="annual-report"]');
 await page.locator('#annualReportDialog[open]').waitFor();
 assert.ok(await page.locator('#toolboxDialog').evaluate(d=>d.open));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>DialogStack.top().id==='toolboxDialog');
 await page.keyboard.press('Escape');
 // Both trophy surfaces retain their real game lists alongside site trophies.
 for(const [width,height] of [[320,568],[1440,900]]){
  await page.setViewportSize({width,height});
  await click('#editProfile');await click('#toggleTrophyPicker238');
  assert.equal(await page.locator('#trophySourceBar353').count(),0,'profile trophy picker uses unified color/category pills without split source tabs');
  assert.equal(await page.locator('#profileEditor #trophyColorBar226 [data-tp-color="site"]').count(),0,'guest hides site trophy color chip when none owned');
  assert.equal(await page.locator('#profileEditor').evaluate(d=>d.scrollWidth-d.clientWidth),0);
  await click('#toggleTrophyPicker238');await page.keyboard.press('Escape');
  await click('#openToolboxBtn');await click('[data-toolbox-id="trophyGuide158"]');
  await page.locator('#trophyCat').selectOption('site');
  await page.waitForFunction(()=>{const t=document.querySelector('#trophyGrid158 .tp353-site-placeholder')?.textContent||'';return /活动与商店|站内专属称号/.test(t)&&!/正在读取/.test(t);});
  assert.match(await page.locator('#trophyGrid158 .tp353-site-placeholder').innerText(),/活动与商店|站内专属称号/);
  assert.equal(await page.locator('#trophyGuideDialog158').evaluate(d=>d.scrollWidth-d.clientWidth),0);
  assert.ok(await page.locator('#trophyGuideDialog158 .dialoghead').evaluate(h=>h.querySelector('button').offsetWidth<90&&h.offsetHeight<70),'The close button of the trophy list keeps its own width');
  await page.locator('#trophyCat').selectOption('all');assert.equal(await page.locator('#trophyGrid158 .tp353-site-placeholder').count(),0);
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
 assert.deepEqual(await page.locator('.ar-editor-body [data-ar-field]').evaluateAll(all=>all.filter(e=>e.type!=='checkbox').map(e=>e.dataset.arField)),['playerName','playerMeta','level','reborn','plays','ratingNow','ratingStart','rating2026']);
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
 assert.equal(await page.locator('.ar-slot-form [data-ar-field="picks.1.note"]').count(),0,'A remark is only offered instead of the score');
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
 if(order.artist){
  await caption(1).fill(order.artist);await page.waitForFunction(a=>[...document.querySelectorAll('.ar-song-hit small')].some(e=>e.textContent.includes('曲师 '+a)),order.artist);
  const byName=await hit.evaluateAll(all=>all.map(b=>!/ · (曲师|谱师) /.test(b.querySelector('small').textContent)));assert.deepEqual(byName,[...byName].sort((a,b)=>b-a),'Titles and aliases come before artists');
 }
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
 await click('[data-ar-step="-1"]');assert.equal(await caption(2).inputValue(),'ロシェ＠ペンギン');
 assert.ok((await inspect()).includes('ペンギン'),'Katakana words are not split across lines');
 await openSlot(0);await action('library');await page.locator('#mascotGallery[open] [data-choose-avatar]').first().waitFor();
 const avatarId=await page.locator('#mascotGallery [data-choose-avatar]').first().getAttribute('data-choose-avatar');
 await click('#mascotGallery [data-choose-avatar]');assert.equal((await draft()).picks[0].avatarId,avatarId);
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog');
 assert.equal(await page.locator('.ar-kinds [aria-pressed="true"]').innerText(),'立绘');
 // Every title is offered as a button; the rarer ones come with a click.
 const listed=(await draft()).picks.length,last=listed-1;await openSlot(last);assert.ok(await page.locator('[data-ar-step="1"]').isDisabled());
 await action('more-titles');
 const offered=await page.locator('[data-ar-title]').evaluateAll(all=>all.map(b=>b.dataset.arTitle));
 for(const title of ['游玩次数最多','推得最久的歌','最牛逼的分','最遗憾的分','想要 AJ 的歌','想要 AJC 的歌','想要 FC 的歌','想要 SSS+ 的歌','想要 SSS 的歌','最喜欢的谱面','最迷惑的谱面','最迷惑的歌','想要一直','一休尼','年度之最'])assert.ok(offered.includes(title),title);
 for(const title of ['最牛逼的分','一休尼'])await click(`[data-ar-title="${title}"]`);
 assert.deepEqual((await draft()).picks.map(v=>v.label).slice(listed),['最牛逼的分','一休尼']);
 await click('[data-ar-title="一休尼"]');assert.equal((await draft()).picks.length,listed+1,'An empty entry can be taken off again');
 await openSlot(listed);await page.locator('#ar-slot-upload').setInputFiles(upload);
 await page.waitForFunction(i=>document.querySelector(`[data-ar-slot="${i}"] img`)?.naturalWidth===400,listed);
 await action('slot-text');assert.equal((await draft()).picks[listed].imageData,'');assert.equal(await page.locator('.ar-kinds [aria-pressed="true"]').innerText(),'歌曲 / 文字');
 await action('delete-slot');assert.equal((await draft()).picks.length,listed);
 await openSlot(3);await fill('picks.3.caption','x');await action('clear-slot');assert.deepEqual((({label,caption})=>[label,caption])((await draft()).picks[3]),['明年想推的歌','']);
 // Every region can pick from the newest catalogue. A song the player's region does not have yet shows its chart only.
 const newest=await page.evaluate(async()=>{const data=await fetchQueryCatalog('jp',defaultConstantVersion('jp')),known=new Set(rows.map(r=>r.id));return {region:libraryRegion,...data.songs.find(v=>!known.has(v.id)&&v.title.length>7&&v.difficulties.some(d=>d.difficulty===3))};});
 assert.equal(newest.region,'cn');await openSlot(3);await caption(3).fill(newest.title);await click(`[data-ar-song="${newest.id}"][data-ar-level="3"]`);
 pick=(await draft()).picks[3];assert.deepEqual([pick.songId,pick.caption],[String(newest.id),newest.title]);assert.match(pick.badge,/^MAS [\d.]+$/);assert.match(await page.locator('.ar-slot-extra').innerText(),/显示难度/);
 // Entries filled from the scores sit in the same list. What is removed stays away, also after opening the report again.
 const follows=async()=>(await draft()).picks.filter(v=>['rating','sssp','aj','ajc','plays','gain'].includes(v.auto)).map(v=>v.label),filled=await follows();assert.ok(filled.length>1);
 await openSlot(4);await action('delete-slot');assert.deepEqual(await follows(),filled.slice(1));assert.ok(!(await inspect()).includes(filled[0]));
 await openSlot(4);await caption(4).fill('换成自己写的');assert.deepEqual(await follows(),filled.slice(2));
 while(await page.locator('[data-ar-slot]').count()){await openSlot(0);await action('delete-slot');}
 const reopen=async()=>{await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());return inspect();};
 assert.ok(!(await reopen()).includes('年度之最'));assert.deepEqual((await draft()).picks,[]);
 await click(`[data-ar-title="${filled[0]}"]`);assert.ok((await reopen()).includes(filled[0]),'A title the scores can answer is filled in again');assert.deepEqual(await follows(),[filled[0]]);
 // The numbers appear in the order in which they were chosen.
 await tab('info');const order4=['ajc','op','aj','sssp'];for(const on of await page.locator('[data-ar-stat][aria-pressed="true"]').evaluateAll(all=>all.map(b=>b.dataset.arStat)))await click(`[data-ar-stat="${on}"]`);
 while(await page.locator('[data-ar-remove-tile]').count())await click('[data-ar-remove-tile]');
 for(const key of order4)await click(`[data-ar-stat="${key}"]`);
 const tiles=(await draft()).tiles;assert.deepEqual(tiles.map(t=>t.auto),order4);assert.deepEqual(await page.locator('[data-ar-stat] .ar-order').evaluateAll(all=>all.map(e=>[e.parentElement.dataset.arStat,e.textContent]).sort((a,b)=>a[1]-b[1]).map(v=>v[0])),order4);
 shown=await inspect();const places=tiles.map(t=>shown.indexOf(t.value));assert.ok(places[0]>=0);assert.deepEqual(places,[...places].sort((a,b)=>a-b));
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
 // Every redraw replaces the handles, so a position is only read once the picture is finished.
 const handle=page.locator('[data-ar-layer="6"]'),centre=async target=>{await waitRender();const box=await target.boundingBox();return [box.x+box.width/2,box.y+box.height/2];},mid=await centre(handle);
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
 // A sticker can hang over every edge, straight or turned. The part that is left is enough to pull it back.
 const surface=await page.locator('.ar-surface').boundingBox(),grab=async()=>{
  await waitRender();const box=await handle.boundingBox(),points=[];for(let i=1;i<40;i++)for(let j=1;j<40;j++)points.push([box.x+box.width*i/40,box.y+box.height*j/40]);
  return page.evaluate(points=>points.find(([x,y])=>document.elementFromPoint(x,y)?.dataset.arLayer==='6'),points);
 };
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]]){
  const from=await grab();await page.mouse.move(...from);await page.mouse.down();await page.mouse.move(from[0]+dx*surface.width*1.5,from[1]+dy*surface.height*1.5,{steps:5});await page.mouse.up();
  await waitRender();const {x,y}=(await draft()).layers[6],out={x,y},note=JSON.stringify([dx,dy,out]),box=await handle.boundingBox();
  if(dx)assert.ok(dx<0?box.x<surface.x-20:box.x+box.width>surface.x+surface.width+20,'Over the edge '+note);if(dy)assert.ok(dy<0?box.y<surface.y-20:box.y+box.height>surface.y+surface.height+20,'Over the edge '+note);
  const [turnAt,removeAt]=[await centre(page.locator('[data-ar-grip="turn"]')),await centre(page.locator('[data-ar-grip="remove"]'))];assert.ok(Math.hypot(turnAt[0]-removeAt[0],turnAt[1]-removeAt[1])>=26,'The grips do not cover each other '+note);
  assert.equal(await page.locator('.ar-preview').evaluate(e=>e.scrollWidth-e.clientWidth),0,'The preview does not grow');
  const back=await grab();assert.ok(back,'Still within reach '+note);await page.mouse.move(...back);await page.mouse.down();await page.mouse.move(back[0]+(.5-out.x)*surface.width,back[1]+(.5-out.y)*surface.height,{steps:5});await page.mouse.up();
  const home=(await draft()).layers[6];assert.ok(Math.abs(home.x-.5)<.02&&Math.abs(home.y-.5)<.02,JSON.stringify([out,home.x,home.y]));
 }
 await waitRender();const placed=(await draft()).layers[6];
 await action('duplicate');assert.equal((await draft()).layers.length,8);await action('delete');assert.equal((await draft()).layers.length,7);
 await page.locator('#ar-select-layer').selectOption('6');
 const sample=()=>page.locator('#ar-canvas').evaluate((c,l)=>{const f=c.reportFull;return [...f.getContext('2d').getImageData(f.width*l.x,f.height*l.y,1,1).data];},placed);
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
await run('annual-report-browser: lazy loading, profile autofill, crisp preview, instant large view, draft migration, search order, stickers by mouse and keyboard, export',[filling],[stickers,texts]);
