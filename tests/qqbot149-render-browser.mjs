import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {previewServer} from './preview-server.mjs';
import {chromium} from 'playwright';

const secret='synthetic-long-image-test-secret';
const server=await previewServer({overrides:{QQ_BOT_SECRET:secret}});
const browser=await chromium.launch({channel:'chrome',headless:true});
const sign=spec=>{
 const payload=Buffer.from(JSON.stringify({...spec,exp:Date.now()+300000})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update(payload).digest('hex');
};
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(server.url+'/qq-bot/render',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof qq150BrowserRender==='function');
 assert.equal(await page.evaluate(()=>current),null,'renderer should avoid booting a demo account');

 const fixture=await page.evaluate(async()=>{
  const cat=await fetchQueryCatalog('jp',25000);
  const all=chartsForCatalog(cat).filter(r=>r.level_index===3&&!r.opLocked);
  const collect=(list,n)=>list.slice(0,n).map(row=>({id:row.id,level_index:row.level_index,score:1009900,full_combo:'alljustice'}));
  return {scores:[...collect(all.filter(r=>r.version===25000),75),...collect(all.filter(r=>r.version<24000),145)],player:{name:'合成出图测试'}};
 });
 assert.ok(fixture.scores.length>=210);
 await server.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES('render-fixture','render-fixture','Render','','',1)").run();
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('render-source','render-fixture','json','json','test','',?,1)").bind(JSON.stringify(fixture)).run();
 const fixture2={scores:fixture.scores.slice(0,25).map(r=>({...r,score:1010000,full_combo:'alljusticecritical'})),player:{name:'合成出图测试2'}};
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('render-source-2','render-fixture','fish','fish','test2','',?,2)").bind(JSON.stringify(fixture2)).run();
 const cases=[
  {kind:'constants',level:'13+',region:'jp',version:25000,page:3},
  {kind:'constants',level:'13',region:'jp',version:14500,difficulty:3},
  {kind:'level',level:'13',region:'jp',version:25000,sourceId:'render-source',ascending:true,page:2},
  {kind:'level',level:'13+',region:'jp',version:25000,sourceId:'render-source',difficulty:3},
  {kind:'b50',region:'jp',version:25000,sourceId:'render-source'},
  {kind:'b50',mixed:true,mode:'mixed50',sheetCount:50,region:'cn',version:25000,sourceId:'render-source',mergeStrategy:'best',mergeSourceIds:['render-source','render-source-2']},
  {kind:'combo',region:'jp',version:25000,sourceId:'render-source',command:'AJ50',expectedTotal:50},
  {kind:'combo',region:'jp',version:25000,sourceId:'render-source',command:'b40',sheetCount:40,expectedTotal:40},
  {kind:'combo',region:'jp',version:25000,sourceId:'render-source',command:'b200',sheetCount:200,expectedTotal:200},
  {kind:'op',region:'jp',version:25000,sourceId:'render-source',level:'13+'},
  {kind:'category',grouping:'定数',region:'jp',version:25000,sourceId:'render-source',page:4}
 ];
 const results=[];
 for(const spec of cases){
  const start=performance.now();
  const result=await page.evaluate(token=>qq150BrowserRender({token}),sign(spec));
  const bytes=Buffer.from(result.base64,'base64');
  assert.equal(result.contentType,'image/jpeg');
  assert.ok(bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217,'valid JPEG markers');
  assert.ok(bytes.length>=8000&&bytes.length<=4_500_000,`${spec.kind} unexpected image size`);
  assert.ok(result.total>0&&result.width>0&&result.height>0);
  assert.equal(result.page,undefined);
  assert.equal(result.pages,undefined);
  assert.doesNotMatch(result.label,/第.+页/);
  if(result.groups)assert.equal(result.groups.reduce((sum,[,count])=>sum+count,0),result.total);
  if(spec.kind==='level'||spec.kind==='constants'){
   const expected=await page.evaluate(async s=>{
    const cat=await fetchQueryCatalog(s.region,s.version);
    const all=rowsForCharts(chartsForCatalog(cat),[],{},s.version);
    return new Set(all.filter(row=>String(row.level)===s.level&&row.level_index>=0&&row.level_index<5&&(s.difficulty==null||row.level_index===s.difficulty)).map(chartKey)).size;
   },spec);
   assert.equal(result.total,expected,'all matching charts must be shown');
   if(!spec.difficulty)assert.ok(result.total>81&&result.groups.length>1,'fixture should exceed the old limit');
  }
  if(spec.kind==='b50'){
   if(spec.mixed)assert.deepEqual(result.groups,[['全曲混合 B50',50]]);
   else assert.deepEqual(result.groups,[['OLD BEST 30',30],['NEW BEST 20',20]]);
  }
  if(spec.kind==='combo')assert.equal(result.total,spec.expectedTotal||50);
  if(spec.kind==='category')assert.ok(result.total>8,'grouped OP must fit on one image');
  const {base64,...info}=result;
  results.push({...info,kind:spec.kind,bytes:bytes.length,ms:Math.round(performance.now()-start)});
 }
 // Region and version scopes (moved from v151-arcade-charts-commands-browser): CN levels run LV10–15+ (12 groups), JP constants reach 16.x,
 // and the per-version song list is grouped under the chosen constant edition.
 const render=spec=>page.evaluate(token=>qq150BrowserRender({token}),sign(spec));
 assert.equal((await render({kind:'category',grouping:'等级',region:'cn',version:24527,sourceId:'render-source'})).total,12,'CN category level OP covers LV10 to 15+');
 assert.ok((await render({kind:'category',grouping:'定数',region:'jp',version:25000,sourceId:'render-source'})).total>=50,'JP category constant OP covers 10.0–16.x');
 const verOrigin=await render({kind:'version-songs',songVersion:10000,songVersionName:'ORIGIN',region:'jp',version:24500,difficulties:null,sourceId:''});
 assert.ok(verOrigin.total>=90,'ORIGIN song list: '+verOrigin.total);assert.match(verOrigin.label,/ORIGIN.*X-VERSE-X/);
 const verCryP=await render({kind:'version-songs',songVersion:14500,songVersionName:'CRYSTAL PLUS',region:'jp',version:24500,difficulties:null,sourceId:''});
 assert.ok(verCryP.total>=60,'CRYSTAL PLUS song list: '+verCryP.total);assert.match(verCryP.label,/CRYSTAL PLUS.*X-VERSE-X/);
 // OP% colours map the official 70/80/90/95 bands (opPctTier) onto the render palette.
 assert.deepEqual(await page.evaluate(()=>[69.99,70,79.99,80,90,94.99,95,99.8].map(p=>qq151OpTierVisual(p,false).id)),['white','silver','silver','gold','platina','platina','rainbow','rainbow']);
 const help=await render({kind:'help',group:true,region:'cn',version:24527,theme:'xvx',sourceId:''});
 assert.equal(help.width,1440,'help infographic width');assert.ok(help.height>3000&&help.height<4600,'help infographic height: '+help.height);
 assert.deepEqual(await page.evaluate(()=>[...document.fonts].filter(f=>f.family.includes('DeepChuni Help SC')).map(f=>f.weight+' '+f.status).sort()),['500 loaded','700 loaded'],'help image draws with its own font');assert.match(help.label,/一图流/);
 await assert.rejects(page.evaluate(token=>qq150BrowserRender({token}),sign({kind:'b50',region:'jp',version:25000})),/请先绑定/);
 assert.deepEqual(errors,[]);
 console.log('PASS QQ full single-image rendering '+JSON.stringify(results));
}finally{
 await browser.close();
 await server.close();
}
