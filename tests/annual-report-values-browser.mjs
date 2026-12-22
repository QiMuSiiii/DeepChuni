import assert from 'node:assert/strict';
import {studio,run} from './annual-report-studio.mjs';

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
await run('annual-report-values-browser: charts to choose from, typed scores and Rating, name suggestions',[charts],[names]);
