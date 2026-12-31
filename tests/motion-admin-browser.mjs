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
   if(p.get('user')==='空')return respond({items:[],nextCursor:null});
   return respond(p.has('cursor')?{items:[{...listing,revision:2}],nextCursor:null}:{items:[listing],nextCursor:'1770437800000:'+listing.id});
  }
  if(path==='/api/admin/console/motion-labels/'+listing.id)return respond({item:record});
  return route.fulfill({status:404});
 });
 await page.goto(base+'/admin#motion-labels');
 const row=page.locator('.motion-record'),dialog=page.locator('#motionHistoryDetails');
 await row.waitFor();
 assert.equal(await page.locator('[data-view="motion-labels"]').getAttribute('aria-current'),'page');
 assert.match(await row.innerText(),/5–7、11/);
 assert.equal(await row.locator('img').count(),0);
 const form=page.locator('.motion-filters');
 await form.locator('[name="user"]').fill('小企鹅');
 await form.locator('[name="measure"]').fill('5');
 await form.locator('[name="chartKey"]').fill('504-3');
 await Promise.all([page.waitForResponse(r=>r.url().includes('measure=5')),form.locator('[type="submit"]').click()]);
 const q=log.at(-1);
 assert.deepEqual([q.get('user'),q.get('chartKey'),q.get('measure')],['小企鹅','504-3','5']);
 await page.locator('.motion-paging button').last().click();
 await page.locator('.motion-record',{hasText:'修订 2'}).waitFor();
 assert.equal(log.at(-1).get('cursor'),'1770437800000:'+listing.id);
 await page.locator('.motion-paging button').first().click();
 await page.locator('.motion-record',{hasText:'修订 3'}).waitFor();
 const overflow=el=>el.scrollWidth-el.clientWidth;
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  const key=width+'x'+height;
  await page.setViewportSize({width,height});
  for(const sel of ['html','.motion-history','.motion-filters','.motion-record'])
   assert((await page.locator(sel).evaluate(overflow))<=1,key+' overflow '+sel);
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
 await form.locator('[name="user"]').fill('空');
 await form.locator('[type="submit"]').click();
 await page.getByText('没有符合条件的标记记录。').waitFor();
 await form.locator('[type="reset"]').click();
 await row.waitFor();
 assert(!log.at(-1).has('user'));
 assert.deepEqual(errors,[]);
 console.log('PASS motion revision list, filters, cursor, escaped diff and anchor history in six viewports');
}finally{await browser.close()}
