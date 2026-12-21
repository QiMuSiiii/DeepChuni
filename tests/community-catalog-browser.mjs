import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Keep the real catalogs and public snapshots. Only the local cohort is synthetic.
 const columns=['id','difficulty','played','score_total','low','high','best_count','max_score','sssp','sss','ssp','ss','sp','s','fc_only','aj_only','ajc','b30_count'];
 let pending=true;
 const fixture=(id,diff=3)=>[id,diff,8,8000000,991000,1009000,id===136?3:7,0,1,1,1,1,4,0,1,0,0,id===136?2:id===3?0:1];
 const charts=[...Array.from({length:60},(_,i)=>fixture(i+1)),fixture(136),fixture(136,2),fixture(3069)];
 await page.route(url=>url.pathname==='/api/community',route=>{
  requests.push(new URL(route.request().url()).searchParams.get('version'));
  if(pending){
   pending=false;
   return route.fulfill({json:{sampleCount:10,minimum:3,columns,charts:charts.map(c=>[...c.slice(0,-1),null])}});
  }
  return route.fulfill({json:{sampleCount:10,minimum:3,columns,charts}});
 });
 const csv=async button=>{
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(button).click()]);
  const text=await readFile(await file.path(),'utf8');
  assert.ok(text.startsWith('\ufeff'),'CSV must include a UTF-8 BOM');
  const [header,...records]=text.slice(1).split('\r\n').map(line=>Array.from(line.matchAll(/"((?:[^"]|"")*)"(?=,|$)/g),m=>m[1].replaceAll('""','"')));
  return records.map(values=>{
   assert.equal(values.length,header.length);
   return Object.fromEntries(header.map((key,i)=>[key,values[i]]));
  });
 };
 const byId=(data,id)=>data.find(row=>row.曲目ID===String(id));
 const local=id=>page.locator('[data-sample-chart="'+id+':3"]');
 const external=id=>page.locator('[data-external-chart="'+id+':3"]');
 const checkConstant=async (row,expected)=>{
  assert.equal(await row.locator('.external-chart-constant109').textContent(),expected);
 };
 const checkPages=async (attribute,next,records)=>{
  const ids=()=>page.locator('tr['+attribute+']').evaluateAll((rows,attribute)=>rows.map(row=>row.getAttribute(attribute).split(':')[0]),attribute);
  const first=await ids();
  assert.equal(first.length,20);
  await page.locator(next).click();
  const second=await ids();
  assert.ok(second.length>0);
  assert.deepEqual([...first,...second],records.slice(0,20+second.length).map(r=>r.曲目ID));
 };
 const checkSorted=(records,dir)=>{
  assert.ok(records.length>20);
  assert.ok(records.every(r=>r.难度==='MASTER'&&r.定数!==''));
  for(let i=1;i<records.length;i++)assert.ok((Number(records[i].定数)-Number(records[i-1].定数))*dir>=0);
 };
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=community]').click();
 await page.locator('[data-external-chart]').first().waitFor();
 await page.selectOption('#externalDiff108','3');
 await page.selectOption('#externalPageSize108','20');
 await page.locator('[data-external-sort="level"]').click();
 const jp=await csv('#externalExport108');
 checkSorted(jp,-1);
 assert.ok(jp.every(r=>r.曲库==='日服'&&r.定数版本==='25500'));
 assert.equal(Number(byId(jp,136).定数),14);
 assert.equal(Number(byId(jp,3069).定数),15.2);
 assert.equal(byId(jp,9),undefined);
 await checkPages('data-external-chart','#externalNext108',jp);
 await page.locator('#externalSearch108').fill('Äventyr');
 await checkConstant(external(136),'14.0');
 const subset=await csv('#externalExport108');
 assert.deepEqual(subset,[byId(jp,136)]);
 assert.ok(Number(subset[0].玩家数)>0);

 await page.locator('[data-community-mode=local]').click();
 await page.getByText('正在补算 B30 采用率',{exact:false}).waitFor();
 assert.equal(await page.locator('#localSampleExport').isDisabled(),true);
 assert.equal(await page.locator('[data-stat=b30_count] .community-value').first().textContent(),'补算中');
 await page.locator('#communityLoadStatus').waitFor({state:'hidden'});
 assert.ok(requests.length>=2,'Partial response must be retried without a manual refresh');
 await checkConstant(local(136),'13.8');
 assert.equal(await local(3069).count(),0);
 assert.equal(await local(9).count(),0);
 assert.equal(await local(136).locator('[data-stat=b30_count] .community-value').textContent(),'20.00%');
 assert.doesNotMatch(await page.locator('#communityResult').innerText(),/B50/);
 await page.selectOption('#localSampleDiff','3');
 await page.selectOption('#localSamplePageSize','20');
 await page.locator('[data-sort-local="level"]').click();
 await page.locator('[data-sort-local="level"]').click();
 const cn=await csv('#localSampleExport');
 checkSorted(cn,1);
 assert.equal(byId(cn,136).定数,'13.8');
 assert.equal(byId(cn,136).B30采用数,'2');
 assert.equal(byId(cn,3)['B30采用率(%)'],'0.00');
 assert.equal(byId(cn,136)['B30采用率(%)'],'20.00');
 assert.ok(Object.keys(cn[0]).every(k=>!k.includes('B50')));
 await checkPages('data-sample-chart','#localSampleNext',cn);
 await page.selectOption('#localSampleLevel','13+');
 assert.ok((await csv('#localSampleExport')).every(r=>r.等级==='13+'));
 await checkConstant(local(136),'13.8');
 await page.selectOption('#localSampleLevel','');
 await page.selectOption('#localSamplePageSize','50');

 // Exercise the player's real controls, including catalog switches with the cohort cached.
 const change=async (control,value,key)=>{
  await page.locator('[data-tab=records]').click();
  if(value===true)await page.locator(control).check();
  else await page.selectOption(control,value);
  await page.waitForFunction(k=>!queryBusy&&queryCatalog?.meta?.queryKey===k,key);
  await page.locator('[data-tab=community]').click();
  await page.locator('[data-community-mode=local]').click();
  await local(136).waitFor();
 };
 await change('#constantVersion','15500','cn:15500');
 await checkConstant(local(136),'12.6');
 assert.equal(byId(await csv('#localSampleExport'),136).定数,'12.6');
 await page.locator('[data-community-mode=chunirec]').click();
 await checkConstant(external(136),'14.0');
 assert.deepEqual(await csv('#externalExport108'),subset);
 await change('#libraryRegion','jp','jp:25500');
 await checkConstant(local(136),'14.0');
 await checkConstant(local(3069),'15.2');
 assert.equal(await local(9).count(),0);
 await change('#includeDeletedToggle164',true,'jp_all:25500');
 await checkConstant(local(9),'12.0');
 assert.equal(byId(await csv('#localSampleExport'),9).曲目,'情熱大陸');
 await page.locator('[data-community-mode=chunirec]').click();
 await page.locator('#externalSearch108').fill('');
 await page.locator('#externalNext108').waitFor();
 assert.deepEqual(await csv('#externalExport108'),jp);
 assert.ok(requests.length>0&&requests.every(v=>v==='24000'),'Display version must not change the stored sample version');
 assert.deepEqual(errors,[]);
 console.log('PASS community catalogs, B30 adoption, historical constants and filtered, sorted multi-page CSV downloads');
}finally{
 await browser.close();
 await server.close();
}
