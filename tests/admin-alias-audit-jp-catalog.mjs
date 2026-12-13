import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
import playerApp from '../worker/index.js';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const ADMIN_TOKEN='local-alias-jp-admin-token';
const combinedApp={
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.pathname==='/admin'||url.pathname.startsWith('/admin/')||url.pathname.startsWith('/api/admin/')){
   const r=await adminConsole(request,env,ctx);
   if(r)return r;
  }
  return playerApp.fetch(request,env,ctx);
 }
};
const server=await previewServer({
 app:combinedApp,
 overrides:{ADMIN_TOKEN}
});
const browser=await chromium.launch({channel:'chrome',headless:true});

try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 const login=await ctx.request.post(server.url+'/api/admin/console/login',{
  headers:{Origin:server.url},
  data:{token:ADMIN_TOKEN}
 });
 assert.equal(login.status(),200,await login.text());

 // 1. Full JP catalog list & facets
 const allRes=await ctx.request.get(server.url+'/api/admin/console/aliases/songs?size=20');
 assert.equal(allRes.status(),200,await allRes.text());
 const allData=await allRes.json();
 assert.equal(allData.catalogRegion,'jp');
 assert.ok(allData.totalSongs>=2000,`expected JP catalog >= 2000 songs, got ${allData.totalSongs}`);
 assert.ok(allData.facets.versions.some(v=>Number(v.version)===25000&&/MATE/i.test(v.label)),'facets must include JP MATE (25000)');
 assert.ok(allData.facets.versions.some(v=>Number(v.version)===24500&&/X-VERSE-X/i.test(v.label)),'facets must include X-VERSE-X (24500)');
 assert.ok(allData.facets.levels.every(lv=>lv==='WE'||/^\d+\+?$/.test(lv)),'level facet keeps standard levels + WE only');
 assert.ok(!allData.facets.genres.includes('原创')&&allData.facets.genres.includes('ORIGINAL'),'genres normalized to JP labels');

 // 2. Filter by JP MATE (25000) version
 const mateRes=await ctx.request.get(server.url+'/api/admin/console/aliases/songs?version=25000&size=50');
 assert.equal(mateRes.status(),200);
 const mateData=await mateRes.json();
 assert.ok(mateData.total>=50,`expected >= 50 MATE songs, got ${mateData.total}`);
 assert.ok(mateData.rows.every(r=>r.version===25000&&!r.isDeleted),'MATE active songs have version=25000 and isDeleted=false');

 // 3. Search & mutate alias on a JP-only MATE song (#3088)
 const jpSongRes=await ctx.request.get(server.url+'/api/admin/console/aliases/songs?q=3088');
 assert.equal(jpSongRes.status(),200);
 const jpSongData=await jpSongRes.json();
 const song3088=jpSongData.rows.find(r=>r.id===3088);
 assert.ok(song3088,'JP-only MATE song #3088 must exist in alias audit');
 assert.equal(song3088.version,25000);
 assert.equal(song3088.isDeleted,false);

 const addRes=await ctx.request.post(server.url+'/api/admin/console/aliases/song',{
  headers:{Origin:server.url},
  data:{action:'add',songId:3088,alias:'爱斯克林测试别名'}
 });
 assert.equal(addRes.status(),200,await addRes.text());
 const addJson=await addRes.json();
 assert.ok(addJson.effectiveAliases.includes('爱斯克林测试别名'));

 const pubAliases=await (await ctx.request.get(server.url+'/api/aliases?fast=1')).json();
 const pub3088=pubAliases.aliases.find(a=>Number(a.id)===3088);
 assert.ok(pub3088?.aliases?.includes('爱斯克林测试别名'),'JP song alias must sync immediately to /api/aliases');

 // 4. Deleted JP song keeps isDeleted=true
 const delRes=await ctx.request.get(server.url+'/api/admin/console/aliases/songs?q=0&size=20');
 assert.equal(delRes.status(),200);
 const delData=await delRes.json();
 const song0=delData.rows.find(r=>r.id===0);
 assert.ok(song0&&song0.isDeleted===true,'JP deleted song #0 keeps isDeleted=true');

 // 5. Admin UI renders JP catalog heading & MATE version filter cleanly
 const errors=[];
 const page=await ctx.newPage();
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(server.url+'/admin#aliases',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#aliasSongVersion222',{timeout:15000});
 const kpiText=await page.locator('.stats-grid').first().innerText();
 assert.match(kpiText,/日服曲库总曲目/);
 assert.ok(await page.locator('#aliasSongVersion222 option[value="25000"]').count()===1,'admin UI version dropdown has MATE 25000');
 await page.locator('#aliasSongVersion222').selectOption('25000');
 await page.waitForFunction(()=>document.querySelectorAll('tbody tr').length>0&&document.body.innerText.includes('MATE'));
 assert.deepEqual(errors,[],'no admin UI pageerror');

 console.log(`admin-alias-audit-jp-catalog: PASS (totalSongs=${allData.totalSongs}, mate25000=${mateData.total}, song3088 synced)`);
}finally{
 await browser.close();
 await server.close();
}
