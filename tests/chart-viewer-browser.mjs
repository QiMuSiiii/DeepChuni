import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server=await previewServer({overrides:{
 CHART_KIT_VERSION:'fixture',MUNIPLAY_CHART_MASTER_KEY:randomBytes(32).toString('hex'),CHART_VIEWER:'all'
}});
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined)});
try{
 const page=await browser.newPage({viewport:{width:375,height:812}});
 // Observe the public embed contract without shipping the kit or any song data to CI.
 await page.route('**/chart-kit/fixture/sdk/viewer.js',route=>route.fulfill({contentType:'text/javascript',body:`
 export class ChartViewer{
  constructor(host,options){window.embed=options;}
  open(target){
   window.opened=target;
   if(target.musicId!=null)window.embed.onChange({
    song:{id:'0063',title:'Fixture'},chart:{difficulty:target.difficulty},revision:{version:'fixture',revision:'2'}
   });
  }
  getOverview(){return {centerTime:()=>12345};}
  pause(){}
  openSongList(){window.picker=true;}
  destroy(){window.destroyed=true;}
 }`}));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>session79.chartKit&&current?.demoScope&&!queryBusy);
 assert.equal(await page.evaluate(()=>!!window.embed),false);
 await page.evaluate(()=>detail(rows.find(r=>r.id==63&&r.level_index===0)));
 await page.locator('#detailViewChartBtn151').click();
 await page.waitForFunction(()=>window.opened);
 assert.deepEqual(await page.evaluate(()=>window.opened),{musicId:63,difficulty:0});
 assert.equal(await page.evaluate(()=>!!window.picker),false);
 assert.equal(await page.evaluate(()=>window.embed.songList.jacketUrl({id:'0063'})),'/jacket/63');
 await page.locator('[data-study]').click();
 await page.locator('.kit-mark button').click();
 await page.locator('.kit-study .dialoghead button').click();
 await page.evaluate(()=>{
  const hash=DeepChuniChartStudy198.encodeStudyHash({v:2,s:63,d:0,b:[['书签 1','左手','',null,null,null,12345]]});
  DeepChuniArcade151.openChartViewer({studyHash:hash});
 });
 await page.waitForFunction(()=>window.opened.ms===12345);
 await page.locator('[data-study]').click();
 await page.locator('[data-import]').click();
 assert.equal(await page.locator('.kit-mark-row').count(),1);
 await page.locator('.kit-study .dialoghead button').click();
 await page.evaluate(()=>window.embed.onSettings({speed:8}));
 await page.evaluate(()=>{window.destroyed=false;});
 await page.locator('#chartViewerCloseBtn152').click();
 await page.waitForFunction(()=>window.destroyed);
 assert.equal(await page.locator('#detailDialog').isVisible(),true);
 await page.evaluate(()=>DeepChuniArcade151.openChartViewer({weId:'315'}));
 await page.waitForFunction(()=>window.opened.id==='8330_05');
 assert.deepEqual(await page.evaluate(()=>window.embed.settings),{speed:8});
 await page.evaluate(()=>DeepChuniArcade151.openChartViewer());
 await page.waitForFunction(()=>window.picker);
 const [old,current]=await page.evaluate(()=>{
  const {encodeStudyHash,decodeStudyHash}=DeepChuniChartStudy198;
  return [1,2].map(v=>decodeStudyHash(encodeStudyHash({v,s:63,d:0,r:'2',m:1,
   b:Array(25).fill(['开头','左手','批注',0,0,2,1234])})));
 });
 assert.equal(old.bookmarks.length,24);
 assert.equal(old.bookmarks[0].rx,0);
 assert.equal(old.bookmarks[0].ms,undefined);
 assert.equal(current.bookmarks[0].ms,1234);
 assert.equal(current.diff,0);
 assert.equal(current.revision,'2');
}finally{
 await browser.close();
 await server.close();
}
