import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';
import {THEMES,VIEWPORTS} from '../scripts/dx-style-golden-pages.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true});
const errors=[];
const ready=()=>!!current&&!!queryCatalog&&!queryBusy;
async function visit(options={},storage={}){
 const context=await browser.newContext({viewport:{width:1280,height:860},...options});
 await context.addInitScript(items=>{for(const [k,v] of Object.entries(items))localStorage.setItem(k,v);},storage);
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(ready);
 await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 return page;
}
const settled=page=>page.waitForFunction(()=>{const host=document.querySelector('#versionImpactDialog .ccg-result');return host?.innerHTML&&!host.hasAttribute('aria-busy');});
const openDialogs=page=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id));

function inspect(){
 const dialog=document.querySelector('#versionImpactDialog'),body=dialog.querySelector('.ccg-body'),problems=[];
 const rect=el=>el.getBoundingClientRect(),bounds=rect(dialog);
 if(bounds.left<0||bounds.right>innerWidth||bounds.bottom>innerHeight||body.scrollWidth>body.clientWidth+1)problems.push(['overflow',bounds.toJSON(),body.scrollWidth,body.clientWidth]);
 const ctx=document.createElement('canvas').getContext('2d');
 for(const el of dialog.querySelectorAll('select')){
  const cs=getComputedStyle(el),text=el.selectedOptions[0].text;ctx.font=cs.font;
  const need=ctx.measureText(text).width+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)+18;
  if(need>rect(el).width)problems.push(['select too narrow',text,need,rect(el).width]);
 }
 for(const el of dialog.querySelectorAll('.ccg-headline span,.ccg-groups span,.ccg-mean,.ccg-note,.ccg-compare h3,.ccg-cell,.ccg-rank,.ccg-cell-song small,.ccg-views button,.ccg-scope button,.ccg-constant,.ccg-rating,.ccg-last,.ccg-diff')){
  const b=rect(el);
  if(b.width&&(b.right>bounds.right||el.scrollWidth>el.clientWidth+1))problems.push(['clipped',el.className||el.tagName,el.textContent.trim().slice(0,40),el.scrollWidth,el.clientWidth]);
 }
 for(const row of dialog.querySelectorAll('.ccg-row,.ccg-cell')){
  const cells=[...row.children].slice(row.matches('.ccg-row')?1:0).map(rect).filter(b=>b.width);
  cells.forEach((a,i)=>cells.slice(i+1).forEach(b=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)problems.push(['overlap',row.innerText]);}));
 }
 return problems;
}

try{
 {
  // Toolbox -> 定数变化 -> 谱面详情 stack up, and Escape goes back one level at a time.
  const page=await visit();
  await page.click('#openToolboxBtn');
  await page.click('[data-toolbox-id="versions"]');
  await settled(page);
  // Both averages start from the lists on the records page.
  const means=await page.evaluate(()=>{
   const mean=l=>opFixed(l.reduce((n,r)=>n+ratingUnits(r.rating),0)/(l.length*100),4),scope=ratingScope(libraryRegion,constantVersion);
   return {all:mean(customBest(rows,30,scope.version)),version:mean(b50Selection.bests)};
  });
  assert.notEqual(means.all,means.version);
  const top=await page.locator('.ccg-views').boundingBox();
  for(const view of ['version','all']){
   await page.click(`.ccg-views [data-view="${view}"]`);
   assert.ok((await page.locator('.ccg-mean').innerText()).includes(means[view]),view+' starts from '+means[view]);
   assert.match(await page.locator('.ccg-headline').innerText(),/^\d+ 张改了定数：/);
   assert.equal((await page.locator('.ccg-views').boundingBox()).y,top.y,'the tabs stay in place');
  }
  // Both complete lists stand side by side, marked the same way as the rows above them.
  const columns=await page.evaluate(()=>[...document.querySelectorAll('.ccg-compare section')].map(s=>[s.querySelector('h3').textContent,...[...s.querySelectorAll('.ccg-cell')].map(c=>c.dataset.chart)]));
  const site=await page.evaluate(()=>customBest(rows,30,ratingScope(libraryRegion,constantVersion).version).map(chartKey));
  assert.deepEqual(columns[0],['中二节奏2027',...site]);
  assert.equal(columns[1][0],'MATE PLUS');
  assert.equal(new Set(columns[1]).size,31);
  assert.equal(await page.locator('.ccg-compare section:first-child .is-up,.ccg-compare section:first-child .is-down').count(),await page.locator('.ccg-row').evaluateAll(rows=>rows.filter(r=>!r.innerText.includes('进 B30')).length));
  assert.deepEqual((await openDialogs(page)).sort(),['toolboxDialog','versionImpactDialog']);
  await page.locator('.ccg-row').first().click();
  await page.waitForSelector('#detailDialog[open]');
  for(const left of [2,1]){await page.keyboard.press('Escape');await page.waitForFunction(n=>document.querySelectorAll('dialog[open]').length===n,left);}
  assert.deepEqual(await openDialogs(page),['toolboxDialog']);
  await page.context().close();
 }
 {
  const page=await visit();
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  const rows=()=>page.locator('.ccg-row').count();
  assert.ok(await rows()<=60,'B30 views list only affected charts');
  await page.click('.ccg-views [data-view="songs"]');
  assert.equal(await rows(),60);
  await page.click('.ccg-more');
  assert.ok(await rows()>60);
  while(await page.locator('.ccg-more').isVisible())await page.click('.ccg-more');
  assert.equal(await page.locator('[data-scope="played"]').innerText(),`打过的 ${await rows()}`);
  await page.selectOption('[data-filter="kind"]','定数降');
  assert.ok(await rows()>0);
  assert.equal(await page.locator('.ccg-constant .is-up').count(),0);
  await page.selectOption('[data-filter="diffs"]','3,4');
  assert.equal(await page.locator('.ccg-diff:not(.diff-3):not(.diff-4)').count(),0);
  await page.selectOption('[data-filter="kind"]','日服已删');
  assert.ok(await rows()>0);
  assert.deepEqual([...new Set(await page.locator('.ccg-constant em').allInnerTexts())],['日服已删']);
  await page.selectOption('[data-filter="kind"]','');
  await page.selectOption('[data-filter="diffs"]','0');
  await page.selectOption('[data-filter="level"]',await page.locator('[data-filter="level"] option').nth(1).getAttribute('value'));
  assert.equal(await page.locator('.ccg-list').innerText(),'没有符合条件的谱面');

  await page.selectOption('[data-version="after"]','24527');
  await settled(page);
  assert.match(await page.locator('.ccg-result').innerText(),/两个版本的曲目和定数完全相同/,'the chosen view stays when the version changes');
  await page.click('.ccg-views [data-view="all"]');
  assert.match(await page.locator('.ccg-headline').innerText(),/定数都相同/);
  assert.equal(await rows(),0);
  assert.equal(await page.locator('.ccg-cell').count(),60);

  // A slow answer for an earlier choice must not replace the current one.
  await page.route('**/api/catalog/query?*constantVersion=22000*',async route=>{await new Promise(r=>setTimeout(r,600));await route.continue();});
  const slow=page.waitForResponse('**/api/catalog/query?*constantVersion=22000*');
  await page.selectOption('[data-version="after"]','22000');
  await page.selectOption('[data-version="after"]','25000');
  await settled(page);
  const shown=await page.locator('.ccg-result').innerText();
  await slow;await page.waitForTimeout(200);
  assert.equal(await page.locator('.ccg-result').innerText(),shown);
  await page.context().close();
 }
 {
  const page=await visit();
  const broken='**/api/catalog/query?*constantVersion=25500*';
  await page.route(broken,route=>route.abort());
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  assert.equal(await page.locator('.ccg-result [role="alert"]').count(),1);
  await page.unroute(broken);
  await page.click('.ccg-result button');
  await page.waitForSelector('.ccg-row');

  await page.context().close();
 }
 {
  // The code is loaded on demand: a failed download is reported instead of doing nothing.
  const page=await visit();
  await page.route('**/chunks/constant-change.js*',route=>route.abort());
  await page.evaluate(()=>document.querySelector('.tab[data-tab="calculator"]').click());
  await page.click('#calculatorImpact');
  await page.waitForFunction(()=>/加载失败|网络/.test(document.querySelector('#toast')?.textContent||''));
  assert.deepEqual(await openDialogs(page),[]);
  await page.context().close();
 }
 {
  // Signed in without scores: only the chart changes are shown.
  const page=await visit({viewport:{width:390,height:844}});
  const response=await page.request.post(server.url+'/api/auth/register',{headers:{Origin:server.url},data:{username:'constant_change',password:'local-constant-change'}});
  assert.equal(response.status(),201);
  await page.reload();
  await page.waitForFunction(()=>!!siteUser&&!!current&&!!catalog);
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());return openVersionImpact();});
  await settled(page);
  assert.equal(await page.locator('.ccg-views,.ccg-mean').count(),0);
  assert.equal(await page.locator('[data-scope="played"]').isDisabled(),true);
  assert.ok(await page.locator('.ccg-row').count()>0);
  await page.context().close();
 }
 {
  // The wording follows the launch dates and the servers, in both directions.
  const page=await visit();
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  const read=async(from,to)=>{
   await page.evaluate(([from,to])=>{const [a,b]=document.querySelectorAll('.ccg-versions select');a.value=from;b.value=to;b.onchange();},[from,to]);
   await settled(page);
   await page.click('.ccg-views [data-view="songs"]');
   const songs=await page.evaluate(()=>({headline:document.querySelector('.ccg-headline')?.innerText.replace(/\s+/g,' ')||'',groups:[...document.querySelectorAll('.ccg-groups span')].map(e=>e.textContent.split(' ')[0]),filter:[...document.querySelectorAll('[data-filter="kind"] option')].map(o=>o.text)}));
   assert.deepEqual(songs.groups.length?songs.filter.slice(-songs.groups.length):[],songs.groups,'summary and filter use the same words');
   for(const name of songs.groups){
    await page.selectOption('[data-filter="kind"]',name);
    assert.deepEqual([...new Set(await page.locator('.ccg-constant em').allInnerTexts())],[name]);
   }
   await page.click('.ccg-views [data-view="all"]');
   return {...songs,b30:await page.locator('.ccg-groups span').allTextContents(),marks:await page.evaluate(()=>[...new Set([...document.querySelectorAll('.ccg-rank em[title]')].map(e=>e.textContent+' '+e.title))])};
  };
  let r=await read('23026','24527');
  assert.match(r.headline,/张改了定数：升 \d+ 张，降 \d+ 张/);assert.deepEqual(r.groups,['新增']);assert.deepEqual(r.marks,[]);
  r=await read('24527','23026');
  assert.match(r.headline,/张定数不同 旧版更高 \d+ 张，更低 \d+ 张/);assert.deepEqual(r.groups,['旧版尚未收录']);
  assert.match(r.b30.join(),/^旧版尚未收录 \d+ 张$/);assert.deepEqual(r.marks,['未收 旧版尚未收录']);
  r=await read('25500','24527');
  assert.match(r.headline,/国服更高/);assert.deepEqual(r.groups,['国服仍收录']);
  r=await read('23026','25000');
  assert.deepEqual(r.groups,['国服未收录']);
  // The note under the result says which songs are listed, and when the two sides use different Rating formulas.
  await read('24527','25500');
  assert.match(await page.locator('.ccg-panel~.ccg-note').innerText(),/只列国服曲库里的歌/);
  assert.doesNotMatch(await page.locator('.ccg-summary .ccg-note').innerText(),/算法/);
  await read('15500','24527');
  assert.match(await page.locator('.ccg-summary .ccg-note').innerText(),/两边 Rating 算法不同/);
  // 中二节奏2027 opened after the Japanese MATE although its constants are older.
  r=await read('24527','25000');
  assert.match(r.headline,/张定数不同 日服更高/);assert.deepEqual(r.groups,[]);

  await page.evaluate(()=>{document.querySelector('#versionImpactDialog').close();const s=document.querySelector('#libraryRegion');s.value='jp';s.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(()=>libraryRegion==='jp'&&!!queryCatalog&&!queryBusy);
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  assert.deepEqual((await read('25000','25500')).groups,['新增','已删除','旧版缺定数']);
  assert.deepEqual((await read('25500','25000')).groups,['旧版尚未收录','旧版仍收录','旧版缺定数']);
  assert.deepEqual((await read('24527','23000')).groups,['右侧未收录','左侧未收录'],'the Japanese library does not know what the Chinese versions had');
  await page.context().close();
 }
 const failures=[];
 for(const theme of THEMES){
  const page=await visit({},theme.storage);
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  for(const {id,width,height} of VIEWPORTS){
   await page.setViewportSize({width,height});
   for(const view of ['all','version','songs']){
    await page.evaluate(v=>{document.querySelector(`.ccg-views [data-view="${v}"]`).click();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},view);
    const problems=await page.evaluate(inspect);
    if(problems.length)failures.push([theme.id,id,view,problems.slice(0,4)]);
   }
  }
  // Looking back at an older version has the longest wording.
  await page.evaluate(()=>{const [a,b]=document.querySelectorAll('.ccg-versions select');a.value='24527';b.value='23026';b.onchange();});
  await settled(page);
  for(const {id,width,height} of VIEWPORTS.filter(v=>v.width<500)){
   await page.setViewportSize({width,height});
   for(const view of ['all','songs']){
    await page.evaluate(v=>{document.querySelector(`.ccg-views [data-view="${v}"]`).click();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},view);
    const problems=await page.evaluate(inspect);
    if(problems.length)failures.push([theme.id,id,view+' backward',problems.slice(0,4)]);
   }
  }
  await page.context().close();
 }
 assert.deepEqual(failures,[]);
 assert.deepEqual(errors,[]);
 console.log('PASS constant-change-browser: B30 averages, stacked dialogs, filters, late and failed requests, no-score account, 13 themes x 6 viewports.');
}finally{
 await browser.close();
 await server.close();
}
