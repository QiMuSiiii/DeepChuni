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
 for(const el of dialog.querySelectorAll('dd,.ccg-note,.ccg-status,.ccg-scope button,.ccg-constant,.ccg-rating,.ccg-op,.ccg-diff')){
  const b=rect(el);
  if(b.width&&(b.right>bounds.right||el.scrollWidth>el.clientWidth+1))problems.push(['clipped',el.className||el.tagName,el.textContent.trim().slice(0,40),el.scrollWidth,el.clientWidth]);
 }
 for(const row of dialog.querySelectorAll('.ccg-row')){
  const cells=[...row.children].slice(1).map(rect).filter(b=>b.width);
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
  const home=await page.evaluate(()=>fixed(profileScopedMetrics().rating.value));
  const stats=await page.locator('.ccg-stats').innerText();
  assert.ok(stats.includes(home+' →'),'starts from the Rating shown on the home page: '+stats);
  assert.match(await page.locator('.ccg-note').innerText(),/N20 会清空/);
  assert.match(await page.locator('.ccg-missing summary').innerText(),/只在 中二节奏2027 有定数：\d+ 首，未参与比较/);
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
  assert.equal(await rows(),60);
  await page.click('.ccg-more');
  assert.ok(await rows()>60);
  assert.equal(await page.locator('.ccg-more').isVisible(),false);
  await page.selectOption('[data-filter="direction"]','down');
  assert.ok(await rows()>0);
  assert.equal(await page.locator('.ccg-constant .is-up').count(),0);
  await page.selectOption('[data-filter="diffs"]','3,4');
  assert.equal(await page.locator('.ccg-diff:not(.diff-3):not(.diff-4)').count(),0);
  await page.selectOption('[data-filter="direction"]','');
  await page.selectOption('[data-filter="diffs"]','0');
  await page.selectOption('[data-filter="level"]',await page.locator('[data-filter="level"] option').nth(1).getAttribute('value'));
  assert.equal(await page.locator('.ccg-list').innerText(),'没有符合条件的谱面');

  await page.selectOption('[data-version="after"]','24527');
  await settled(page);
  assert.match(await page.locator('.ccg-result').innerText(),/两个版本的定数完全相同/);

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
  assert.doesNotMatch(await page.locator('.ccg-stats').innerText(),/Rating|玩家 OP/);
  assert.equal(await page.locator('[data-scope="played"]').isDisabled(),true);
  assert.ok(await page.locator('.ccg-row').count()>0);
  await page.context().close();
 }
 const failures=[];
 for(const theme of THEMES){
  const page=await visit({},theme.storage);
  await page.evaluate(()=>openVersionImpact());
  await settled(page);
  for(const {id,width,height} of VIEWPORTS){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const problems=await page.evaluate(inspect);
   if(problems.length)failures.push([theme.id,id,problems.slice(0,4)]);
  }
  await page.context().close();
 }
 assert.deepEqual(failures,[]);
 assert.deepEqual(errors,[]);
 console.log('PASS constant-change-browser: starting Rating, stacked dialogs, filters, late and failed requests, no-score account, 13 themes x 6 viewports.');
}finally{
 await browser.close();
 await server.close();
}
