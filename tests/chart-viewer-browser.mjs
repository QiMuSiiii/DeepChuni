import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import preview from '../src/chart-preview.json' with {type:'json'};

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

 // Exercise the packaged viewer and its actual parser, with an in-memory publication.
 // Synthetic SUS #BPM01:120, #00008:01, #00112:14 packed by MuniPlay c6f96f7
 // as 0063_03 revision 2 with a test-only zero key. No production charts or audio.
 const sample=Buffer.from('TUNLRQJwt1zrnQZDXrea7yIJUlkPEMBVx72QvFMqmnM7hL0PF3atisMuHZk9TqJizy/T7MOrJelSnm/HCsuCmq4Lopp/rASIbijqSbdyWWtGiAaMIj3RgPk0THRHyHSgUnbr5fuMsFyxt9utTrAqvwvL+68ByHq79fpcN7m7BDer4s5KwafUFzm1fbpHijjukZxRkg==','base64');
 const revisions=['1','2'].map(revision=>({revision,version:'MATE',date:'2026-01-01'}));
 const song={id:'0063',title:'Sample',artist:'Sample',music:null,charts:[0,1,2,3,4].map(difficulty=>({
  id:'0063_0'+difficulty,difficulty,level:'12',designer:'Sample',revisions
 }))};
 const prefix='chart-kit/'+preview.kit+'/';
 server.env.CHART_KIT_VERSION=preview.kit;
 server.env.MUNIPLAY_CHART_MASTER_KEY='00'.repeat(32);
 server.env.SOCIAL_IMAGES={
  head:async key=>key===prefix+'VERSION.json'?{size:1}:null,
  async get(key){
   if(key===prefix+'assets/manifest.json')return Response.json({atlases:{picture:{metadata:'atlases/picture-notes.json'}},ribbons:{metadata:'atlases/ribbons.json'}});
   if(key===prefix+'songs/0063.json')return Response.json(song);
   if(key===prefix+'charts/manifest.json')return Response.json([{id:'0063_03',revision:'2'}]);
   if(key===prefix+'charts/6ee9c319d0866ae664b4b20cf179b2b53fcc5ac7765544f417f98d524867d73b.mck')return new Response(sample);
   return null;
  }
 };
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',r=>{const path=new URL(r.url()).pathname;if(!r.ok()&&(path.startsWith('/chart-kit/')||path==='/api/chart-key'))errors.push([path,r.status()]);});
 await page.reload({waitUntil:'networkidle'});
 await page.waitForFunction(version=>session79.chartKit===version&&current?.demoScope&&!queryBusy,preview.kit);
 await page.evaluate(()=>DeepChuniArcade151.openChartViewer({songId:63,diff:3}));
 const viewer=page.locator('.kit-stage .viewer[data-ready]');
 await viewer.waitFor().catch(async error=>{
  console.error('Viewer load:',errors,await page.locator('#chartViewerBody152').innerText());
  throw error;
 });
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
 await viewer.locator('button[data-view="preview"]').click();
 const player=viewer.locator('muni-player');
 await player.waitFor();
 await page.waitForFunction(element=>element.player?.getHudSongInfo().jacketImage?.width>0,await player.elementHandle());
 assert.equal(await player.evaluate(element=>element.player.getHudSongInfo().jacketUrl),'/jacket/63');
}finally{
 await browser.close();
 await server.close();
}
