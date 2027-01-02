// Same-origin SDK doubles only. The real editor builds and feeds the 120 Hz
// replay. The fixture consumes it but never requests music, keys or assets.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import preview from '../src/chart-preview.json' with {type:'json'};
import {previewServer} from './preview-server.mjs';

const charts=`
import {parseChart} from '/motion/labeler/core/prefill.mjs';
export const keyFrom=()=>()=>{throw Error('Unexpected key request')};
export async function loadSong(base,id){
 return {id,charts:[{id:id+'-2',difficulty:2,revisions:[{revision:1}]}]};
}
export async function loadChart(_,id){
 if(id!=='3-2')throw Error('Wrong difficulty');
 const {chartText}=await (await fetch('/motion/data/3-2.json')).json();
 const {activeNotes,durationMs}=await parseChart(chartText);
 const notes=activeNotes.filter(p=>['tap','hold','slide','flick'].includes(p.kind)).map(p=>({
  kind:p.kind.toUpperCase(),lane:p.l,width:p.r-p.l+1,msec:p.ms
 }));
 const judgeTicks=notes.map((p,id)=>({...p,id,noteId:id,category:p.kind,countsInTotal:true}));
 return {header:{waveOffsetMs:0},notes,judgeTicks,finalMsec:durationMs};
}`;

const player=`
const log=window.mockMuni={plays:0,seeks:[],loads:0};
export async function loadGameAssetPack(){return {manifest:{}}}
class Simulation {
 constructor(chart){this.chart=chart;this.index=0;this.contacts=0}
 getChart(){return this.chart}
 getSnapshot(){
  const n=this.index;
  return {judgedCount:n,totalCount:this.chart.judgeTicks.length,counts:{jhv:0,jcr:n,jus:0,atk:0,mis:0},
   combo:n,maxCombo:n,score:n,gauge:0};
 }
 step(frame,input){
  if(frame===.5)log.halfFrame=true;
  if(input.touch.groundMask)this.contacts++;
  const ticks=this.chart.judgeTicks,judgeEvents=[];
  while(ticks[this.index]?.msec<=frame*1000/60)
   judgeEvents.push({tickId:this.index++,frame,grade:3,deltaFrame:0});
  return {snapshot:this.getSnapshot(),judgeEvents};
 }
 exportReplay(){return {contacts:this.contacts}}
}
export class MuniPlayer {
 constructor(canvas,o){
  this.options=o.playOptions;log.input=[o.enableKeyboard,o.enableCanvasPointer];
  log.initialHud=o.arcadeHudVisible&&o.hudCanvas?.id==='stageHudCanvas';
 }
 setAssetPack(){} setAutoResult(){} setArcadeHudVisible(value){log.hud=value} on(){} destroy(){}
 async load(data,music){this.data=data;log.music=music;log.loads++}
 getSimulationEngine(){return new Simulation(this.data)}
 getBaseChart(){return this.data}
 getPlayOptions(){return this.options}
 setPresentationOptions(o){Object.assign(this.options,o);log.speed=o.speed}
 setMode(mode,replay){log.mode=mode;log.contacts=replay.contacts}
 getRenderer(){return {}}
 getAudioEngine(){return this}
 setBgmVolume(){} setMasterSeVolume(){} setMusicOffsetMs(){}
 getPlaybackRate(){return this.rate??1}
 setPlaybackRate(rate){this.rate=rate}
 getState(){return this.playing?'playing':'paused'}
 seek(ms){this.pos=ms;this.started=performance.now();log.seeks.push(ms)}
 getMediaMs(){return (this.pos??0)+(this.playing?performance.now()-this.started:0)}
 async play(){this.started=performance.now();this.playing=true;log.plays++}
 pause(){this.pos=this.getMediaMs();this.playing=false}
}`;

async function checkJudgmentNavigation(page,engine){
 await page.locator('[data-pane=monitor]').click();
 assert.equal(await page.locator('#judgeSource').innerText(),engine==='muni'?'MuniPlay':'内置判定');
 const read=()=>page.evaluate(()=>{
  const [index,total]=document.getElementById('judgeRank').textContent.split('/').map(Number);
  const counts=[...document.querySelectorAll('#judgment b')].slice(0,4).reduce((n,b)=>n+Number(b.textContent),0);
  return {index,total,ms:+document.getElementById('seek').value,counts};
 });
 const next=page.locator('#nextJudgment'),prev=page.locator('#prevJudgment');
 await next.click();
 const a=await read();
 assert(a.index>0&&a.index<a.total,engine+' navigation shows the resolved frame index');
 await next.click();
 const b=await read();
 assert.equal(b.index,a.index+1);
 assert.equal(b.total,a.total);
 assert(b.ms>a.ms&&b.counts>a.counts,'each step should expose newly resolved judgments');
 if(engine==='muni'){
  const ms=await page.evaluate(()=>window.mockMuni.seeks.at(-1));
  assert(Math.abs(ms-b.ms)<1,'the SDK clock must follow the selected judgment');
  assert(Math.abs(ms*.12-Math.round(ms*.12))<1e-6,'resolution snaps to a 120 Hz replay frame');
 }
 await prev.click();
 assert.deepEqual(await read(),a,'back returns to the previous resolved frame');
 await page.locator('[data-pane=editing]').click();
}

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined)});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 let native=false;
 const root='/chart-kit/'+preview.kit+'/'+preview.sdk+'/';
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.routeWebSocket('**/*',socket=>socket.close());
 await page.route('**/*',route=>{
  const {origin,pathname}=new URL(route.request().url());
  if(origin!==server.url)return route.abort();
  if(pathname==='/api/motion-labels/preview')return route.fulfill({json:{ok:true,version:native?preview.kit:'fixture'}});
  if(native&&pathname===root+'chart.js')return route.fulfill({contentType:'text/javascript',body:charts+
    "export function songStage(song,diff){return diff===2?{id:'000004'}:null}"});
  if(native&&pathname===root+'chunks/engine-hLlUEXjW.js')return route.fulfill({contentType:'text/javascript',
    body:'const log={};'+player.slice(player.indexOf('class Simulation'),player.indexOf('export class MuniPlayer'))+
      'export {Simulation as S};Simulation.prototype.exportReplay=function(){return {contacts:this.contacts,worker:true}}'});
  if(native&&pathname===root+'player.js')return route.fulfill({contentType:'text/javascript',body:player+`
    MuniPlayer.prototype.setMode=function(mode,replay){log.mode=mode;log.contacts=replay.contacts;log.worker=replay.worker};
    MuniPlayer.prototype.setStageId=function(id){log.stage=id};
    MuniPlayer.prototype.setHudSongInfo=function(info){Object.assign(log.song??={},info)};
    MuniPlayer.prototype.getRenderer=function(){return {setAssetPack(p){if(!p)log.cleared=true}}};
    export async function previewPack(base,path,stage,hud,signal){
      log.path=path;log.pending=true;
      if(!log.loaded)await new Promise(resolve=>window.completePack=resolve);
      log.loaded=true;
      return {stageScenes:stage?{[stage]:{}}:{},hudLayout:hud};
    }`});
  if(pathname==='/chart-kit/fixture/sdk/chart.js')return route.fulfill({contentType:'text/javascript',body:charts});
  if(pathname==='/chart-kit/fixture/sdk/player.js')return route.fulfill({contentType:'text/javascript',body:player});
  if(pathname.startsWith('/chart-kit/')||pathname==='/api/chart-key'||route.request().resourceType()==='media'){
   errors.push(pathname);return route.abort();
  }
  return route.continue();
 });
 await page.goto(server.url+'/motion/index.html?chart=3-2');
 await page.locator('#lxnsWrap[data-renderer="muni"]').waitFor();
 await page.locator('#judgment[data-engine="muni"]').waitFor({state:'attached'});
 await checkJudgmentNavigation(page,'muni');
 const log=await page.evaluate(()=>window.mockMuni);
 assert.deepEqual(log.input,[false,false]);
 assert.equal(log.halfFrame,true,'120 Hz replay must include the half-frame sample');
 assert.equal(log.music,null);assert.equal(log.mode,'replay');assert(log.contacts>0);
 assert.equal(log.initialHud,true);
 assert.equal(log.hud,true);
 assert(await page.locator('#stageHudCanvas').isVisible());
 await page.locator('#stageHud').uncheck();
 assert.equal(await page.evaluate(()=>window.mockMuni.hud),false);
 assert(await page.locator('#stageHudCanvas').isHidden());
 await page.reload();
 await page.locator('#lxnsWrap[data-renderer="muni"]').waitFor();
 assert.equal(await page.evaluate(()=>window.mockMuni.hud),false);
 await page.locator('#stageHud').check();
 assert(await page.locator('#stageHudCanvas').isVisible());
 await page.locator('#speed10').click();
 assert.equal(await page.evaluate(()=>window.mockMuni.speed),10);
 await page.locator('#seek').fill('12000');
 await page.waitForFunction(()=>window.mockMuni.seeks.at(-1)===12000);
 const play=page.locator('#play');
 await play.click();
 await page.waitForFunction(()=>window.mockMuni.plays>0&&+document.querySelector('#seek').value>12200);
 await play.click();
 assert.equal(await play.getAttribute('aria-pressed'),'false');
 for(const [keys,h,technique] of [['i','L','thumb'],['Shift+o','R','ring'],['o','L','ring'],['Shift+i','R','thumb']]){
  await page.keyboard.press(keys);
  const preset=page.locator('.qa-row [data-quick='+technique+'][data-hand='+h+']');
  assert.equal(await preset.getAttribute('aria-pressed'),'true',keys);
  await page.keyboard.press('Control+z');
 }
 assert.equal(await page.locator('#judgment').getAttribute('data-engine'),'muni');

 // Song 710 exists, but only difficulty 2 is published in our SDK fixture.
 await page.locator('#choose').click();
 await page.locator('#query').fill('Solstånd');
 await page.locator('.entry[data-key="710-3"]').click();
 await page.locator('#song').filter({hasText:'Solstånd'}).waitFor();
 await page.locator('#lxnsWrap[data-renderer="builtin"]').waitFor();
 assert(await page.locator('#stageHudCanvas').isHidden());
 await page.locator('#judgment[data-engine="builtin"]').waitFor({state:'attached'});
 await checkJudgmentNavigation(page,'builtin');
 assert.match(await page.locator('#audioStatus').getAttribute('title'),/该难度未发布/);
 assert.equal(await page.evaluate(()=>window.mockMuni.loads),1);
 const before=await page.evaluate(()=>[+document.querySelector('#seek').value,window.mockMuni.plays]);
 await play.click();
 await page.waitForFunction(ms=>+document.querySelector('#seek').value>ms+200,before[0]);
 await play.click();
 assert.equal(await page.evaluate(()=>window.mockMuni.plays),before[1],'fallback must release the SDK clock');
 native=true;
 let release;
 const stalled=new Promise(resolve=>{release=resolve});
 await page.route(server.url+'/api/motion-labels/preview',async route=>{
  await stalled;return route.fulfill({json:{ok:true,version:preview.kit}});
 },{times:1});
 await page.goto(server.url+'/motion/index.html?chart=3-2');
 await page.locator('#review:enabled').waitFor();
 await page.locator('#choose:enabled').waitFor();
 assert.equal(await page.evaluate(()=>!!window.mockMuni),false,'the slow version response cannot gate editing');
 release();
 await page.waitForFunction(()=>window.mockMuni?.pending);
 assert.equal(await page.locator('#judgment').getAttribute('data-engine'),'muni','editing must not wait for graphics');
 const after=await page.evaluate(()=>window.mockMuni);
 assert.equal(after.path,preview.assets);
 assert.equal(after.song.difficultyName,'EXPERT');
 assert.equal(after.initialHud,false,'never show the placeholder HUD while native assets load');
 assert.equal(after.mode,'replay');
 assert(after.contacts>0);
 assert.equal(after.worker,true,'the pinned simulator must run in the module worker');
 await page.evaluate(()=>window.completePack());
 await page.locator('#stageSceneLabel[data-load=ready]').waitFor();
 assert.equal(await page.evaluate(()=>window.mockMuni.stage),'000004');
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768]]){
  await page.setViewportSize({width,height});
  await page.locator('body.touch-editor').waitFor();
  await page.locator('#settingsButton').click();
  await page.locator('#stageScene').scrollIntoViewIfNeeded();
  assert(await page.locator('#settings').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'settings overflow at '+width);
  await page.locator('#settings [data-close]').click();
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('body:not(.touch-editor)').waitFor();
 assert(await page.locator('#stageHudCanvas').isVisible());
 await page.locator('#stageScene').uncheck();
 await page.waitForFunction(()=>window.mockMuni.cleared&&window.mockMuni.stage===null);
 assert(await page.locator('#stageHudCanvas').isVisible(),'stage can be disabled independently');
 await page.locator('#stageHud').uncheck();
 assert(await page.locator('#stageHudCanvas').isHidden());
 await page.reload();
 await page.locator('#lxnsWrap[data-renderer=muni]').waitFor();
 assert.equal(await page.locator('#stageScene').isChecked(),false);
 assert.equal(await page.locator('#stageHud').isChecked(),false);
 assert.deepEqual(errors,[]);
 console.log('PASS MuniPlay replay, speed, seek, playback and missing-difficulty fallback (mock SDK, no music)');
}finally{
 await browser.close();
 await server.close();
}
