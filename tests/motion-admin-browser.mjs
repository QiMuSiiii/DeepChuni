// Exercise the read-only revision UI across six viewport shapes. The server
// suite separately verifies authentication, scoped lookup and durable writes.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const base='http://127.0.0.1:4192';
const listing={id:'06e285e5-25f0-4392-aa7d-802a3f84b450',userId:'446e7606-baf3-4250-819d-11d1277bedd6',
 username:'<img src=x>',displayName:'小企鹅',chartTitle:'Calamity Fortune',chartKey:'504-3',
 geometrySha256:'a'.repeat(64),batchStart:true,
 measures:[5,6,7,11],revision:3,createdAt:1770437800000,noteCount:2,anchorCount:1};
const record={...listing,
 changes:[{measure:5,noteId:0,ms:12900,kind:'tap',before:{hand:'L',subPrimitive:'press',fingers:['L3']},
   after:{hand:'R',subPrimitive:'join',fingers:['R2','R3'],comment:'<script>alert(1)</script>',verified:true}},
   {measure:7,noteId:1,ms:14700,kind:'slide',
    before:{hand:'L',slideRelays:[{},{ignoreMotion:false},{}]},
    after:{hand:'L',slideRelays:[{},{ignoreMotion:true},{ignoreMotion:true}]}}],
 anchorChanges:[{measure:6,id:'point',hand:'L',ms:13343,before:null,after:{x:4,zCm:12,deckV:.5}}]
};
const assets=new Map([['/admin',['html','text/html']],['/admin/assets/app.js',['js','text/javascript']],['/admin/assets/style.css',['css','text/css']]]);
const log=[],errors=[];
const id=i=>'06e285e5-25f0-4392-aa7d-'+String(i).padStart(12,'0');
const history=count=>Array.from({length:count},(_,i)=>({...listing,id:i?id(count-i):listing.id,
 revision:count-i,createdAt:listing.createdAt-i*60000}));
const regular=history(104),large=history(237);
// Four saves cross the cursor boundary. Two revisions later in the list
// share one save ID because they came from one batched upload.
for(const rows of [regular,large]){
 for(const i of [48,49,50,60])rows[i].batchStart=false;
 rows[50].createdAt=rows[49].createdAt;
 rows[60].saveId=rows[61].saveId=id(800);
}
const boundaries=history(8);
for(const r of boundaries)r.batchStart=false;
boundaries[0].userId=id(700);
boundaries[1].chartKey='504-2';
boundaries[2].geometrySha256='b'.repeat(64);
boundaries[3].revision+=1;
boundaries[4].batchStart=true;
boundaries[6].createdAt=boundaries[5].createdAt-300001;
boundaries[7].createdAt=boundaries[6].createdAt-300000;
const cursor=r=>r.createdAt+':'+r.id;
let failPage=true;
try{
 const page=await browser.newPage();
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),path=url.pathname;
  if(url.origin!==base)return route.abort();
  if(assets.has(path)){
   const [ext,type]=assets.get(path);
   const body=await readFile(new URL('../src/admin73.'+ext,import.meta.url));
   return route.fulfill({contentType:type+';charset=utf-8',body});
  }
  const respond=v=>route.fulfill({json:{ok:true,...v}});
  if(path==='/api/admin/console/session')return respond({authenticated:true,mode:'account',displayName:'测试管理员'});
  if(path==='/api/admin/console/motion-labels'){
   const p=url.searchParams;
   log.push(p);
   const user=p.get('user');
   if(user==='过期')return route.fulfill({status:401,json:{error:'登录失效'}});
   if(user==='重试'&&p.has('cursor')&&failPage){
    failPage=false;return route.fulfill({status:500,json:{error:'分页暂不可用'}});
   }
   const rows=user==='空'?[]:user==='边界'?boundaries:user==='多页'?large:regular;
   const from=p.has('cursor')?rows.findIndex(r=>cursor(r)===p.get('cursor'))+1:0;
   if(p.has('cursor')&&!from)return route.fulfill({status:400,json:{error:'无效游标'}});
   const end=from+Number(p.get('limit'));
   const items=rows.slice(from,end);
   if(user==='小企鹅'&&from)items.unshift(rows[from-1]); // defensive duplicate
   return respond({items,total:rows.length,nextCursor:end<rows.length?cursor(rows[end-1]):null});
  }
  if(path.startsWith('/api/admin/console/motion-labels/')){
   const r=regular.find(x=>x.id===path.split('/').at(-1));
   if(r)return respond({item:{...record,...r}});
  }
  return route.fulfill({status:404});
 });
 await page.goto(base+'/admin#motion-labels');
 const row=page.locator('.motion-save').first(),dialog=page.locator('#motionHistoryDetails');
 const progress=page.locator('.motion-feedback'),groups=page.locator('.motion-group');
 const loaded=(shown,total)=>progress.filter({hasText:shown+' / '+total+' 条修订'}).waitFor();
 await loaded(104,104);
 assert.match(await progress.innerText(),/103 次保存/);
 assert.deepEqual(log.map(p=>p.get('cursor')),[null,cursor(regular[49]),cursor(regular[99])]);
 assert.equal(await groups.count(),2);
 const four=groups.first();
 assert.match(await four.innerText(),/共保存 4 次/);
 assert.match(await groups.last().innerText(),/共保存 1 次 · 2 条修订/);
 await four.click();
 assert.equal(await four.getAttribute('aria-expanded'),'true');
 const saves=four.locator('..').locator('.motion-save');
 assert.equal(await saves.count(),4);
 for(const [i,r] of regular.slice(48,52).entries()){
  const saved=saves.nth(i);
  assert.match(await saved.innerText(),new RegExp('修订 '+r.revision));
  await saved.click();
  await dialog.getByText(r.id,{exact:false}).waitFor();
  await page.keyboard.press('Escape');
 }
 await four.click();
 assert.equal(await saves.first().isVisible(),false);
 assert.equal(await page.locator('[data-view="motion-labels"]').getAttribute('aria-current'),'page');
 assert.match(await row.innerText(),/5–7、11/);
 assert.equal(await row.locator('img').count(),0);
 const form=page.locator('.motion-filters');
 await form.locator('[name="user"]').fill('小企鹅');
 await form.locator('[name="measure"]').fill('5');
 await form.locator('[name="chartKey"]').fill('504-3');
 await form.locator('[name="from"]').fill('2026-01-01T00:00');
 await form.locator('[name="to"]').fill('2026-12-31T23:59');
 await Promise.all([page.waitForResponse(r=>r.url().includes('measure=5')),form.locator('[type="submit"]').click()]);
 await loaded(104,104);
 assert.equal(log.length,6);
 for(const q of log.slice(3)){
  assert.deepEqual([q.get('user'),q.get('chartKey'),q.get('measure'),q.get('limit')],['小企鹅','504-3','5','50']);
  assert.ok(+q.get('from')>0&&+q.get('to')>+q.get('from'));
 }
 assert.deepEqual(log.slice(3).map(p=>p.get('cursor')),[null,cursor(regular[49]),cursor(regular[99])]);
 assert.equal(await page.locator('.motion-revisions > div').count(),100);
 const overflow=el=>el.scrollWidth-el.clientWidth;
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  const key=width+'x'+height;
  await page.setViewportSize({width,height});
  for(const sel of ['html','.motion-history','.motion-filters','.motion-record','.motion-group'])
   assert((await page.locator(sel).evaluateAll(els=>Math.max(...els.map(el=>el.scrollWidth-el.clientWidth))))<=1,key+' overflow '+sel);
  await row.click();
  await dialog.locator('.motion-pair').first().waitFor();
  assert.equal(await dialog.locator('script, img').count(),0);
  assert.equal(await dialog.locator('li').count(),3);
  const pair=dialog.locator('.motion-pair').last().locator('div');
  assert.doesNotMatch(await pair.first().innerText(),/忽略/,key);
  assert.match(await pair.last().innerText(),/共 3 段 · 忽略第 2–3 段动作/,key);
  const text=await dialog.innerText();
  assert.match(text,/独立指压/,key);assert.match(text,/右手 · 并指拍/,key);assert.match(text,/腕轨 L/,key);
  await dialog.locator('summary').first().click();
  assert((await dialog.evaluate(overflow))<=1,key+' detail overflow');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
 }
 async function query(user){
  await form.locator('[name="user"]').fill(user);
  await form.locator('[type="submit"]').click();
 }
 await query('边界');
 await loaded(8,8);
 assert.equal(await groups.count(),1,'only the last two saves exactly five minutes apart can merge');
 assert.match(await groups.first().innerText(),/修订 1–2/);
 assert.equal(await page.locator('.motion-save').count(),6);
 await query('重试');
 await page.getByText('分页暂不可用',{exact:false}).waitFor();
 assert.equal(await page.locator('.motion-save').count(),48);
 await page.getByRole('button',{name:'重试',exact:true}).click();
 await loaded(100,104);
 assert.equal(log.at(-1).get('cursor'),cursor(regular[49]));
 await page.setViewportSize({width:320,height:568});
 await query('多页');
 await loaded(50,237);
 const pager=page.locator('.motion-paging');
 assert((await pager.evaluate(overflow))<=1,'mobile paging overflow');
 assert((await page.locator('.motion-history').evaluate(overflow))<=1,'mobile load-all overflow');
 await groups.first().click();
 await pager.scrollIntoViewIfNeeded();
 await loaded(100,237);
 assert.equal(await groups.first().getAttribute('aria-expanded'),'true');
 assert.equal(await saves.count(),4,'expanded group is extended across the cursor');
 await page.getByRole('button',{name:'加载全部',exact:true}).click();
 await loaded(237,237);
 assert.deepEqual(log.filter(p=>p.get('user')==='多页').map(p=>p.get('cursor')),
  [null,...[49,99,149,199].map(i=>cursor(large[i]))]);
 assert.equal(await pager.isVisible(),false);
 await groups.last().click();
 const everyRow=page.locator('.motion-save');
 assert.equal(await everyRow.count(),237);
 const revisions=await everyRow.evaluateAll(rows=>rows.map(el=>Number(el.textContent.match(/修订 (\d+)/)[1])));
 assert.deepEqual(revisions,large.map(r=>r.revision),'all saves stay accessible in newest-first order');
 await query('空');
 await page.getByText('没有符合条件的标记记录。').waitFor();
 await form.locator('[type="reset"]').click();
 await loaded(104,104);
 assert(!log.at(-1).has('user'));
 assert(!log.at(-1).has('measure'));
 await query('过期');
 await page.locator('#loginPanel').waitFor();
 assert.equal(await page.locator('.motion-history').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS motion revision history, grouped saves, all pages, filters, retry, session expiry and escaped diffs in six viewports');
}finally{await browser.close()}
