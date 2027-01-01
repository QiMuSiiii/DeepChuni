import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import preview from '../src/chart-preview.json' with {type:'json'};
import { chartViewerRelease } from '../src/chart-kit-assets.mjs';

const server=await previewServer({overrides:{
 CHART_KIT_VERSION:'fixture',MUNIPLAY_CHART_MASTER_KEY:randomBytes(32).toString('hex'),CHART_VIEWER:'all'
}});
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined)});
try{
 const page=await browser.newPage({viewport:{width:375,height:812}});
 // Observe the generic embed contract before loading the packaged viewer below.
 await page.route('**/chart-kit/fixture/sdk/viewer.js',route=>route.fulfill({contentType:'text/javascript',body:`
 export class ChartViewer{
  constructor(host,options){window.embed=options;window.fsActive=false;}
  open(target){window.opened=target;}
  openSongList(){window.picker=true;}
  isFullscreen(){return window.fsActive;}
  async exitFullscreen(){window.fsActive=false;window.embed.onFullscreenChange?.({active:false,mode:null,method:null});}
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
 assert.equal(await page.evaluate(()=>window.embed.musicUrl({music:'0063'})),'/chart-kit/music/0063.audio.json');
 assert.equal(await page.evaluate(()=>window.embed.musicUrl({music:''})),null);
 await page.evaluate(()=>{
  window.fsActive=true;
  window.embed.onFullscreenChange({active:true,mode:'preview',method:'pseudo'});
 });
 const bars=page.locator('#chartViewerDialog152 :is(.dialoghead,.kit-info)[inert]');
 assert.equal(await bars.count(),2);
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>window.fsActive),false);
 assert.equal(await bars.count(),0);
 assert.equal(await page.locator('#chartViewerDialog152').evaluate(d=>d.open),true);
 await page.evaluate(()=>window.embed.onSettings({speed:8}));
 await page.locator('#chartViewerCloseBtn152').click();
 await page.waitForFunction(()=>window.destroyed);
 assert.equal(await page.locator('#detailDialog').isVisible(),true);
 await page.evaluate(()=>DeepChuniArcade151.openChartViewer({weId:'315'}));
 await page.waitForFunction(()=>window.opened.id==='8330_05');
 assert.deepEqual(await page.evaluate(()=>window.embed.settings),{speed:8});
 await page.evaluate(()=>{
  rows.unshift({id:8330,level_index:5,score:1009500,played:true,full_combo:'alljustice'});
  window.embed.onChange({
   song:{id:'8330',title:'ヤババイナ',artist:'さたぱんP',music:'2924',charts:[{id:'8330_05',difficulty:5,level:'狂 ☆☆☆'}]},
   chart:{id:'8330_05',difficulty:5,level:'狂 ☆☆☆'},
   revision:{revision:'1',version:'MATE',date:'2026-09-17',precision:'exact'}
  });
 });
 assert.equal(await page.locator('#chartViewerDialog152 .kit-caption strong').textContent(),'WE 狂 ☆☆☆ · ヤババイナ');
 assert.match(await page.locator('#chartViewerDialog152 .kit-caption .cv151-myscore').textContent(),/1,009,500.*AJ/);
 await page.evaluate(()=>DeepChuniArcade151.openChartViewer());
 await page.waitForFunction(()=>window.picker);

 // Real viewer and overview, synthetic one-tap chart. No key, music or R2 data needed.
 const {folder}=await chartViewerRelease();
 const base=server.url+'/chart-kit/'+preview.kit+'/'+folder;
 server.env.CHART_KIT_VERSION=preview.kit;
 await page.route(base+'/sdk/chart.js',route=>route.fulfill({contentType:'text/javascript',body:`
  export * from './chart.js?original';
  export async function loadSong(){
   const revisions=['1','2'].map(revision=>({revision,version:'MATE',date:'2026-01-01'}));
   return {id:'0063',title:'Sample',artist:'Sample',music:null,charts:[0,1,2,3,4].map(difficulty=>({
    id:'0063_0'+difficulty,difficulty,level:'12',designer:'Sample',revisions
   }))};
  }
  export async function loadChart(){
   const tap={id:0,bar:1,tick:0,resTick:384,msec:2000,lane:2,width:4,timelineId:0};
   return {
    header:{format:'sus',difficulty:3,bpmDef:[120,120,120,120],metDef:[4,4],resolution:384,clkDef:384},
    bpmTable:[{bar:0,tick:0,resTick:0,bpm:120,msec:0}],meters:[{bar:0,tick:0,denom:4,num:4,barTicks:384}],
    soflanIntervals:[],soflanTimelines:{},dcmIntervals:[],slideAreas:[],clicks:[],
    barLines:[0,1,2,3].map(bar=>({bar,tick:0,msec:bar*2000,isMajor:true,timelineId:0})),
    notes:[{...tap,tag:'TAP',kind:'TAP',noteType:0,endBar:1,endTick:0,endResTick:384,endMsec:2000,endLane:2,endWidth:4}],
    judgeTicks:[{...tap,noteId:0,category:'TAP',judgeGroup:'TAP',frame:120,countsInTotal:true,gaugeWeight:100}],
    judgeCounts:{tap:1,hld:0,sld:0,air:0,flk:0,mne:0,all:1},firstMsec:2000,finalMsec:2000,firstRes:384,finalRes:384
   };
  }
 `}));
 await page.evaluate(version=>{
  session79.chartKit=version;
  DeepChuniArcade151.openChartViewer({songId:63,diff:3});
 },preview.kit);
 const viewer=page.locator('.kit-stage .viewer[data-ready]');
 await viewer.waitFor();
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  const layout=await viewer.locator('.overview-viewport').evaluate(async viewport=>{
   const v=viewport.getRootNode().host.getRootNode().querySelector('.viewer');
   const heights=[];
   for(let i=0;i<10;i++){
    await new Promise(requestAnimationFrame);
    if(i>=5)heights.push(viewport.clientHeight);
   }
   return {heights:[...new Set(heights)],overflow:['.head','.transport'].filter(s=>{
    const row=v.querySelector(s);return row.scrollWidth>row.clientWidth+1;
   })};
  });
  assert.deepEqual(layout.overflow,[],`${width}×${height} toolbar overflow`);
  assert(layout.heights.length===1&&layout.heights[0]>0,`${width}×${height} unstable chart height: ${layout.heights}`);
 }
 await viewer.getByRole('button',{name:'播放设置'}).click();
 await page.keyboard.press('Escape');
 assert.equal(await viewer.locator('.sheet').isVisible(),false);
 assert(await viewer.isVisible());
}finally{
 await browser.close();
 await server.close();
}
