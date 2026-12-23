import assert from 'node:assert/strict';
import {studio,run,uploadFile,SIZES} from './annual-report-studio.mjs';

const hits='.ar-song-results .ar-song-hit',namesOf=page=>page.locator(hits+'[data-ar-name]').evaluateAll(all=>all.map(b=>b.dataset.arName));
// Songs that fit a title equally well can be swapped, and a score can be typed over the one of the profile.
async function charts(){
 const {ctx,page,start,action,fill,draft,openSlot,inspect}=await studio();
 await start();
 const reopen=async()=>{await page.keyboard.press('Escape');if(await page.locator('#annualReportDialog').evaluate(d=>d.open))await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());return inspect();};
 const at=(await draft()).picks.findIndex(v=>v.auto==='sssp'),pick=async()=>(await draft()).picks[at];
 const expected=await page.evaluate(()=>{
  const all=rows.filter(r=>r.played&&r.level_index!==5&&Number.isFinite(r.constant)&&r.score>=1009000),top=Math.max(...all.map(r=>r.constant));
  return all.filter(r=>r.constant===top).map(r=>r.id+':'+r.level_index).sort();
 });
 await openSlot(at);const options=page.locator('[data-ar-option]');assert.ok(expected.length>2);assert.equal(await options.count(),expected.length);
 const seen=[];for(let i=0;i<expected.length;i++){await options.nth(i).click();const v=await pick();seen.push(v.songId+':'+v.level);assert.equal(v.auto,'sssp','It still follows the scores');}
 assert.deepEqual([...seen].sort(),expected,'Every chart that fits can be chosen');assert.equal(await page.locator('[data-ar-option][aria-pressed="true"]').count(),1);
 const last=await pick();assert.ok((await reopen()).join('').includes(last.caption.slice(0,6)));assert.equal((await pick()).songId,last.songId,'The choice stays');
 // The form starts with the profile's score. A typed one replaces it, on the picture as well, and can be taken back.
 await openSlot(at);const score=page.locator(`[data-ar-field="picks.${at}.score"]`),lamp=page.locator(`[data-ar-field="picks.${at}.lamp"]`),profile=[await score.inputValue(),await lamp.inputValue()],restore=page.locator('[data-ar-action="profile-score"]');
 assert.deepEqual(profile,[last.score,last.lamp]);assert.ok(Number(profile[0])>=1009000);assert.ok(await restore.isHidden());
 await score.fill('１,００９,９５１');await lamp.selectOption('AJ');assert.match((await pick()).badge,/ · 1,009,951 AJ$/);assert.ok((await inspect('typed score')).includes('1,009,951'));
 assert.ok((await reopen()).includes('1,009,951'),'A typed score is not read again');await openSlot(at);
 // AJC and the full score belong together.
 await score.fill('1010000');assert.equal(await lamp.inputValue(),'AJC');await lamp.selectOption('FC');assert.equal(await score.inputValue(),'');await lamp.selectOption('AJC');assert.equal(await score.inputValue(),'1010000');
 await score.fill('1010001');await score.blur();assert.match(await page.locator('.ar-status').innerText(),/1,010,000/);assert.ok(!(await pick()).badge.includes('1,010,001'));
 await action('profile-score');assert.deepEqual([await score.inputValue(),await lamp.inputValue()],profile);assert.equal((await pick()).manual,false);
 // A song without a score takes a typed one too, and loses it together with the song.
 const fresh=await page.evaluate(()=>{const r=rows.find(r=>!r.played&&r.level_index===3)||rows.find(r=>r.level_index===3);return {id:r.id,played:!!r.played};});
 await openSlot(1);await fill('picks.1.caption',String(fresh.id));await page.locator(`[data-ar-song="${fresh.id}"][data-ar-level="3"]`).click();
 await fill('picks.1.score','1008888');await page.locator('[data-ar-field="picks.1.lamp"]').selectOption('FC');assert.match((await draft()).picks[1].badge,/^MAS [\d.]+ · 1,008,888 FC$/);
 await fill('picks.1.caption','只是文字');assert.deepEqual((({score,lamp,manual,badge})=>[score,lamp,manual,badge])((await draft()).picks[1]),['','',false,'']);
 await ctx.close();
}
// Names of chart designers and artists are suggested while typing, and the current Rating can be typed.
async function names(){
 const {ctx,page,start,click,tab,fill,draft,openSlot,inspect}=await studio();
 await start();
 const suggest=async(i,query,name)=>{await fill(`picks.${i}.caption`,query);await page.waitForFunction(name=>[...document.querySelectorAll('.ar-song-results [data-ar-name]')].some(b=>b.dataset.arName===name),name);return namesOf(page);};
 const designer=await page.evaluate(()=>{const n=new Map();for(const r of rows)if(/^[A-Za-z]{5,}$/.test(r.note_designer||''))n.set(r.note_designer,(n.get(r.note_designer)||0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0][0];});
 await openSlot(2);assert.equal((await suggest(2,designer.slice(0,4).toLowerCase(),designer)).includes(designer),true);
 assert.ok(await page.locator(hits).first().evaluate(b=>!!b.dataset.arName),'Where a designer is asked for, names lead');
 const penguins=await suggest(2,'ペンギン',(await page.evaluate(()=>{const n=new Map();for(const r of rows)if(/^ロシェ[@＠]ペンギン$/.test(r.note_designer||''))n.set(r.note_designer,(n.get(r.note_designer)||0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0][0];})));
 assert.match(penguins[0],/^ロシェ[@＠]ペンギン$/,'The designer with the most charts leads');assert.equal(new Set(penguins.map(v=>v.normalize('NFKC'))).size,penguins.length,'One entry for full-width and half-width spellings');
 await page.waitForFunction(()=>typeof creatorSearchMatch103==='function');await suggest(2,'企鹅',penguins[0]);
 await page.locator(hits+'[data-ar-name]').first().click();assert.deepEqual((({caption,songId})=>[caption,songId])((await draft()).picks[2]),[penguins[0],'']);assert.ok((await inspect('designer')).join('').includes('ペンギン'));
 // In any other entry the songs found by title stay in front.
 const artist=await page.evaluate(()=>rows.map(r=>r.artist).find(a=>/^[A-Za-z]{5,}$/.test(a||'')&&!rows.some(r=>r.title.toLowerCase().includes(a.toLowerCase()))));
 await openSlot(3);assert.ok((await suggest(3,artist,artist)).includes(artist));
 // Rating.
 await tab('info');const now=page.locator('#ar-ratingNow'),own=await now.inputValue();assert.match(own,/^1\d\.\d\d$/);
 await now.fill('16.666');await now.blur();assert.equal(await now.inputValue(),'16.66');assert.ok((await inspect('typed rating')).includes('16.66'));
 await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());assert.ok((await inspect()).includes('16.66'),'A typed Rating is not read again');
 await tab('info');await now.fill('');await now.blur();assert.equal(await now.inputValue(),own,'Emptying it goes back to the profile');assert.ok(!(await draft()).edited.includes('ratingNow'));assert.ok((await inspect()).includes(own));
 await ctx.close();
}
// Every song the game has had can be found, with its artist and designer. The numbers stay with the songs that are counted without the removed ones.
async function removedSongs(){
 const {ctx,page,requests,start,fill,draft,openSlot,inspect}=await studio();
 await start();const tiles=(await draft()).tiles,small=b=>b.locator('small').innerText();
 // Expectations come from the catalogues themselves: what is only on removed songs, and how much there is without them.
 const {song,artist,designer,works}=await page.evaluate(async()=>{
  const v=defaultConstantVersion('jp'),[all,now]=await Promise.all([fetchQueryCatalog('jp_all',v),fetchQueryCatalog('jp',v)]),norm=t=>searchNorm173(t||'');
  const live=[queryCatalog,baseCatalog,now].flatMap(c=>[...(c.songs||[]),...(c.worldsEndSongs||[])]),ids=new Set(live.map(s=>s.id)),gone=all.songs.filter(s=>s.deleted&&!ids.has(s.id));
  const charts=new Map(),count=new Map();
  for(const s of live)for(const d of s.difficulties){const k=s.id+':'+d.difficulty;if(!charts.has(k))charts.set(k,d.note_designer);}
  for(const r of rows)charts.set(r.id+':'+r.level_index,r.note_designer);
  for(const n of charts.values())if(norm(n))count.set(norm(n),(count.get(norm(n))||0)+1);
  const artists=new Set(live.map(s=>norm(s.artist))),titles=new Set(live.map(s=>norm(s.title))),plain=/^[A-Za-z]{5,}$/;
  const of=n=>gone.filter(s=>s.difficulties.some(d=>d.note_designer===n)).length,shared=[...new Set(gone.flatMap(s=>s.difficulties.map(d=>d.note_designer)))].filter(n=>plain.test(n)&&count.get(norm(n))).sort((a,b)=>of(b)-of(a))[0];
  return {song:gone.filter(s=>s.title.length>5&&!titles.has(norm(s.title))&&s.difficulties.some(d=>d.difficulty===3)).map(s=>({id:s.id,title:s.title}))[0],
   artist:gone.map(s=>s.artist).find(a=>plain.test(a)&&!artists.has(norm(a))),designer:shared,works:count.get(norm(shared))};
 });
 assert.ok(song&&artist&&designer&&works,JSON.stringify({song,artist,designer,works}));
 const pick=async(id,level,query)=>{await fill('picks.1.caption',query);const hit=page.locator(`[data-ar-song="${id}"][data-ar-level="${level}"]`);await hit.waitFor();await hit.click();return (await draft()).picks[1];};
 await openSlot(1);let v=await pick(song.id,3,song.title);
 assert.deepEqual([v.songId,v.caption,v.score],[String(song.id),song.title,'']);assert.match(v.badge,/^MAS [\d.]+$/);assert.ok((await inspect('removed song')).join('').includes(song.title.slice(0,5)));
 // Songs that were only ever WORLD'S END, and charts no catalogue has any more, use the jacket of the song they were made from.
 const old=await page.evaluate(async()=>{await ensureLiveFittedConstantsClient188();return fittedWeMeta209(8273);});
 v=await pick(8273,5,old.title);assert.deepEqual([v.badge,v.origin],['WE '+old.level,String(old.origin_id)]);await inspect('old WORLD\'S END');
 assert.ok(requests.includes('/jacket/'+old.origin_id)&&!requests.includes('/jacket/8273'));
 // A name that is only on removed songs has no number beside it, and the number beside the others does not grow.
 const name=n=>page.locator(`.ar-song-results [data-ar-name="${n}"]`);
 await fill('picks.1.caption',artist);await name(artist).waitFor();assert.equal(await small(name(artist)),'曲师');
 await openSlot(2);await fill('picks.2.caption',designer);await name(designer).waitFor();assert.equal(await small(name(designer)),`谱师 · ${works} 张谱面`);
 assert.deepEqual((await draft()).tiles,tiles,'The numbers do not change');
 await ctx.close();
}
// Titles are arranged by choosing them, and what is inside a frame can be moved on the picture.
async function arranging(){
 const {ctx,page,start,click,action,tab,fill,draft,openSlot,setRange,waitRender,layout}=await studio();
 await start();
 const title=name=>click(`[data-ar-title="${name}"]`),labels=async()=>(await draft()).picks.map(v=>v.label),numbered=()=>page.locator('.ar-titles [data-ar-pick]').evaluateAll(all=>all.map(b=>[b.dataset.arTitle,Number(b.querySelector('.ar-order').textContent)]).sort((a,b)=>a[1]-b[1]).map(v=>v[0]));
 const before=await labels();assert.deepEqual(await numbered(),before);
 await openSlot(1);await fill('picks.1.caption','写好的内容');await setRange('picks.1.scale',1.5);
 // Taken off and chosen again: last on the picture, with everything that was in it.
 await title('最喜欢的歌');assert.deepEqual(await labels(),before.filter(v=>v!=='最喜欢的歌'));assert.equal(await page.locator('.ar-slot-form').count(),0);
 await title('最喜欢的歌');assert.deepEqual(await labels(),[...before.filter(v=>v!=='最喜欢的歌'),'最喜欢的歌']);assert.deepEqual(await numbered(),await labels());
 const last=async()=>(await draft()).picks.at(-1);assert.deepEqual((({caption,scale})=>[caption,scale])(await last()),['写好的内容',1.5]);
 await title('单曲 Rating 最高');await title('单曲 Rating 最高');assert.equal((await last()).auto,'rating','An entry filled from the scores still follows them');
 await title('');await page.locator('.ar-slot-form [data-ar-field$=".label"]').fill('自己的标题');await page.locator('.ar-slot-form [data-ar-field$=".caption"]').fill('内容');
 await title('自己的标题');assert.equal(await page.locator('[data-ar-title="自己的标题"]').getAttribute('aria-pressed'),'false');await title('自己的标题');assert.equal((await last()).caption,'内容');
 while((await labels()).length<10)await page.locator('.ar-titles [data-ar-title]:not([data-ar-title=""])[aria-pressed="false"]').first().click();
 assert.equal(await page.locator('.ar-titles [data-ar-title][aria-pressed="false"]:enabled').count(),0,'Ten entries at most');
 // The frame of the open entry can be dragged, scaled and turned, by pointer, keyboard and sliders.
 const at=(await labels()).indexOf('最喜欢的角色'),place=async()=>{const {scale,angle,dx,dy}=(await draft()).picks[at];return {scale,angle,dx,dy};},frame=page.locator('[data-ar-adjust="move"]');
 for(const name of ['sheet','poster']){
  await layout(name);await tab('content');await openSlot(at);await waitRender();await action('reset-place');await waitRender();
  await frame.scrollIntoViewIfNeeded();const box=await frame.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+box.width*.25,y-box.height*.2,{steps:4});await page.mouse.up();
  const moved=await place();assert.ok(Math.abs(moved.dx-.25)<.03&&Math.abs(moved.dy+.2)<.03,JSON.stringify(moved));assert.equal(moved.scale,1);
 }
 await waitRender();const grip=await page.locator('.ar-grip[data-ar-adjust="turn"]').boundingBox();
 await page.mouse.move(grip.x+11,grip.y+11);await page.mouse.down();await page.mouse.move(grip.x-20,grip.y+70,{steps:4});await page.mouse.up();
 const turned=await place();assert.ok(turned.scale>1.05&&turned.angle>5,JSON.stringify(turned));assert.equal(await page.locator(`[data-ar-field="picks.${at}.angle"]`).inputValue(),String(turned.angle),'The sliders follow');
 await waitRender();await frame.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press(']');const keyed=await place();assert.ok(keyed.dx>turned.dx&&keyed.angle===turned.angle+5);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();assert.deepEqual(await place(),keyed,'The place is kept');
 await openSlot((await labels()).indexOf('单曲 Rating 最高'));await waitRender();assert.equal(await frame.count(),0,'A jacket always fills its frame');
 await ctx.close();
}
// Level, stars and the number of plays come from the profile and can be typed.
async function player(){
 const {ctx,page,start,tab,fill,draft,layout,inspect}=await studio();
 await start();
 const reopen=async plays=>{await page.keyboard.press('Escape');await page.evaluate(plays=>{current.player.total_play_count=plays;window.openAnnualReportDialog();},plays);return (await inspect('player')).join('|');};
 assert.ok(!(await inspect()).join('|').includes('总游玩'),'Not shown when nobody knows it');
 assert.ok((await reopen(6789)).includes('总游玩 |6,789| 次'));
 await tab('info');const profile=await page.evaluate(()=>[String(current.player.level),String(current.player.reborn_count)]),values=()=>page.locator('#ar-level,#ar-reborn').evaluateAll(all=>all.map(e=>e.value));assert.deepEqual(await values(),profile);
 await fill('level','87');await fill('reborn','6');await fill('plays','１２,３４５');await fill('playerMeta','紫谱专精');await page.locator('#ar-playerMeta').blur();
 for(const name of ['sheet','poster','card']){await layout(name);const shown=await inspect('typed '+name);for(const str of ['87','6','12,345','紫谱专精'])assert.ok(shown.includes(str),name+' '+str);}
 const typed=await reopen(6789);assert.ok(typed.includes('12,345')&&!typed.includes('6,789'),'Typed values stay');
 await tab('info');await fill('plays','很多');await page.locator('#ar-plays').blur();assert.match(await page.locator('.ar-status').innerText(),/整数/);
 await fill('plays','');await fill('level','');await page.locator('#ar-level').blur();assert.deepEqual(await values(),profile,'Emptying the level goes back to the profile');assert.ok(!(await inspect()).join('|').includes('总游玩'));
 assert.ok(!(await draft()).edited.includes('level'));await ctx.close();
}
// Three presets hold whole reports, uploads included, and nothing is replaced without asking.
async function presets(){
 const {ctx,page,start,action,tab,fill,theme,layout,draft,openSlot,waitRender}=await studio();
 await start();
 const button=(slot,act)=>page.locator(`#ar-presets [data-slot="${slot}"][data-ar-preset="${act}"]`),label=slot=>page.locator('.ar-preset').nth(slot-1);
 // The message comes first; the list is up to date once its buttons work again.
 const said=text=>page.waitForFunction(text=>document.querySelector('#ar-presets .ar-status').textContent.includes(text)&&!document.querySelector('#ar-presets [data-ar-preset]:disabled'),text);
 const open=async()=>{await waitRender();await action('presets');await page.locator('#ar-presets[open]').waitFor();},closed=()=>page.waitForFunction(()=>!document.querySelector('#ar-presets').open);
 await open();assert.deepEqual(await page.locator('.ar-preset .btn').allInnerTexts(),['保存当前报告','保存当前报告','保存当前报告']);
 await page.keyboard.press('Escape');await closed();assert.equal(await page.evaluate(()=>DialogStack.top().id),'annualReportDialog','Only the presets close');
 await tab('info');await fill('playerName','第一份');await tab('content');await openSlot(1);await page.locator('#ar-slot-upload').setInputFiles(await uploadFile(page));
 await page.waitForFunction(()=>document.querySelector('[data-ar-slot="1"] img')?.naturalWidth===400);await waitRender();const first=await draft();
 await open();await button(1,'save').click();await said('已保存到预设 1');assert.equal(await page.locator('.ar-preset img').evaluate(i=>i.naturalWidth),480);
 await page.keyboard.press('Escape');await closed();await tab('info');await fill('playerName','第二份');await theme('mate');await layout('poster');const second=await draft();
 await open();await button(3,'save').click();await said('已保存到预设 3');
 // The report on screen is preset 3, so loading another one loses nothing. After a change it asks first.
 await button(1,'load').click();await closed();await waitRender();assert.deepEqual(await draft(),first);assert.ok(first.picks[1].imageData.length>100);
 await tab('info');await fill('playerName','没有保存');await open();await button(3,'load').click();assert.equal(await button(3,'load').innerText(),'确认替换');assert.equal((await draft()).playerName,'没有保存');
 await button(3,'load').click();await closed();await waitRender();assert.deepEqual(await draft(),second);
 // Overwriting and deleting ask as well, and a question goes away when another button is pressed.
 await tab('info');await fill('playerName','第三份');await open();await button(1,'save').click();assert.equal(await button(1,'save').innerText(),'确认覆盖');await button(3,'remove').click();assert.equal(await button(1,'save').innerText(),'覆盖');assert.equal(await button(3,'remove').innerText(),'确认删除');
 await button(3,'remove').click();await said('已删除预设 3');assert.equal(await label(3).locator('img').count(),0);await button(1,'save').click();await button(1,'save').click();await said('已保存到预设 1');
 await page.setViewportSize({width:375,height:812});for(const name of ['.ar-preset','.ar-preset .btn'])assert.ok(await page.locator(name).evaluateAll(all=>all.every(e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.left>=d.left&&r.right<=d.right&&e.scrollWidth<=e.clientWidth;})),name);
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>current&&!queryBusy);await page.evaluate(()=>window.openAnnualReportDialog());await action('reset');await action('reset');await open();
 await button(1,'load').click();await button(1,'load').click();await closed();await waitRender();assert.equal((await draft()).playerName,'第三份','Presets survive a reload');
 await ctx.close();
}
// The board worn on the home page lies behind the player in all three layouts, and the player can leave it out.
async function possessionBoard(){
 const {ctx,page,requests,visit,tab,layout,theme,waitRender,draft,inspect}=await studio();
 await visit('/');const toggle=page.locator('#ar-showBoard');
 const wear=async id=>{await page.evaluate(id=>{activate(demoAccount(id));window.openAnnualReportDialog();},id);await waitRender();};
 // On a dark theme only the board is bright, so the colour right behind the name tells whether it is there.
 const behind=async note=>{
  await inspect(note);const name=(await draft()).playerName;
  return page.locator('#ar-canvas').evaluate((c,name)=>c.reportText.find(b=>b.str===name).samples.map(([,bg])=>Math.max(...bg)),name);
 };
 for(const board of ['silver','gold','platina','rainbow']){
  await wear('sample-'+board);await theme('paradiselost');
  assert.deepEqual((({board,showBoard})=>[board,showBoard])(await draft()),[board,true]);
  for(const size of Object.keys(SIZES)){
   const note=board+' '+size;await layout(size);await tab('info');
   const on=await behind(note);assert.ok(on.every(v=>v>200),note+' '+on);
   await toggle.uncheck();const off=await behind(note+' off');assert.ok(off.every(v=>v<110),note+' off '+off);
   await toggle.check();
  }
  await page.keyboard.press('Escape');
 }
 // The choice is kept, and a player without a board is not offered one.
 await wear('sample-gold');await tab('info');await toggle.uncheck();await page.keyboard.press('Escape');
 await wear('sample-gold');await tab('info');assert.equal(await toggle.isChecked(),false);await toggle.check();await page.keyboard.press('Escape');
 await wear('sample-extreme92');await tab('info');assert.equal((await draft()).board,'');assert.equal(await toggle.count(),0);
 const none=await behind('no board');assert.ok(none.every(v=>v<110),'no board '+none);
 assert.equal(requests.includes('/chunks/export.js'),false,'The board does not need the sticker workshop');
 await ctx.close();
}
await run('annual-report-values-browser: charts to choose from, typed scores and player details, name suggestions, removed songs, order and placement of entries, presets, possession board',[charts,player,presets],[names,removedSongs,arranging,possessionBoard]);
