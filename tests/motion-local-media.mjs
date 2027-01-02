// Optional local-only integration test. MOTION_LOCAL_MEDIA points at a user's
// lxns-cache folder. Chromium runs with a fresh profile and no remote requests.
import assert from 'node:assert/strict';
import {mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

// Observe the actual gain path to the output. The only values returned to
// the test are source counts and peak spectral magnitudes. No audio is saved.
function installMeters(){
 if(!location.pathname.startsWith('/motion/'))return;
 const stats=window.motionMediaStats={track:{starts:0,peak:0},effects:{starts:0,peak:0}};
 const connections=new WeakMap(),meters=new WeakSet();
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 AudioNode.prototype.connect=function(output,...args){
  const result=connect.call(this,output,...args);
  if(output instanceof AudioNode)connections.set(this,output);
  return result;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  if(!this.buffer)return result;
  let output=this;
  for(let i=0;i<10&&output&&connections.get(output)!==this.context.destination;i++)output=connections.get(output);
  if(!output||connections.get(output)!==this.context.destination)return result;
  const group=this.buffer.duration>45?stats.track:stats.effects;
  group.starts++;
  if(meters.has(output))return result;
  meters.add(output);
  const meter=output.context.createAnalyser();
  meter.fftSize=512;
  const bins=new Uint8Array(meter.frequencyBinCount);
  connect.call(output,meter);
  const timer=setInterval(()=>{
   meter.getByteFrequencyData(bins);
   group.peak=Math.max(group.peak,...bins);
   if(group.peak>0||output.context.state==='closed')clearInterval(timer);
  },30);
  return result;
 };
}

async function check(folder){
 assert((await stat(folder)).isDirectory());
 const browser=await chromium.launch({
  channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),
  args:['--enable-unsafe-swiftshader']
 });
 const server=await previewServer();
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const errors=[],forbidden=[];
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(installMeters);
  await page.routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.protocol==='blob:'||url.protocol==='data:')return route.continue();
   if(url.origin!==server.url)return route.abort();
   if(/^\/(?:api\/(?:studio|jacket|music)|motion\/local-media)\//.test(url.pathname)||/\.(mp3|ogg|wav|flac|m4a)$/i.test(url.pathname)||
     (!['GET','HEAD'].includes(req.method())&&req.frame().url().startsWith(server.url+'/motion/'))){
    forbidden.push(req.method()+' '+url.pathname);
    return route.abort();
   }
   return route.continue();
  });
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&!document.body.classList.contains('app-loading'));
  await page.locator('#openToolboxBtn').click();
  const host=page.locator('#motionWorkbenchDialog[open]');
  const frame=page.frameLocator('#motionWorkbench');
  const title=frame.locator('#song'),settings=frame.locator('#settings[open]');
  const ready=async(id=3)=>{
   try{
    await frame.locator('#lxnsWrap[data-renderer="lxns"]').waitFor({timeout:45000});
    await frame.locator('#audioStatus[data-state="local"]').filter({hasText:new RegExp('^'+id+'\\.')}).waitFor({state:'attached'});
   }catch(error){
    console.error('Local preview state',await frame.locator('#lxnsStatus, #mediaSummary, #audioStatus').allTextContents(),errors,forbidden);
    throw error;
   }
  };
  const open=async()=>{
   await page.locator('#toolboxDialog[open] [data-toolbox-id="motion-labels"]').click();
   await title.filter({hasText:'B.B.K.K.B.K.K.'}).waitFor();
  };
  const closeSettings=async()=>{
   if(await settings.isVisible())await settings.locator('[data-close]').click();
  };
  const close=async()=>{
   await host.locator('.close').click();
   await host.waitFor({state:'detached'});
  };
  await open();
  await frame.locator('#settingsButton').click();
  await frame.locator('#mediaFolder').setInputFiles(folder);
  await frame.locator('#mediaSummary').filter({hasText:/已导入|当前/}).waitFor({state:'attached',timeout:45000});
  await closeSettings();
  await ready();
  await frame.locator('#sectionStrip button[data-m="9"]').click();
  const seek=frame.locator('#seek'),play=frame.locator('#play');
  const before=Number(await seek.inputValue());
  await play.click();
  const child=page.frame({url:server.url+'/motion/index.html'});
  assert(child);
  try{
   await child.waitForFunction(()=>window.motionMediaStats.track.peak>0&&window.motionMediaStats.effects.peak>0);
  }finally{
   console.log('Local audio meters',await child.evaluate(()=>window.motionMediaStats));
  }
  await child.waitForFunction(ms=>Number(document.querySelector('#seek').value)>ms+250,before);
  await play.click();
  const output=path.resolve(import.meta.dirname,'../.work/motion-local-media');
  await mkdir(output,{recursive:true});
  await page.screenshot({path:path.join(output,'preview.png')});
  await frame.locator('#choose').click();
  await frame.locator('#query').fill('Just You');
  await frame.locator('#results [data-key="1014-3"]').click();
  await title.filter({hasText:'Just You'}).waitFor();
  await ready(1014);
  await close();
  await open();
  await ready();
  await frame.locator('#settingsButton').click();
  await frame.locator('#clearMedia').click();
  await frame.locator('#audioStatus[data-state="local"]').waitFor({state:'detached'});
  await closeSettings();
  await close();
  await open();
  await frame.locator('#audioStatus[data-state="none"]').waitFor({state:'attached'});
  assert.equal(await frame.locator('#lxnsWrap').getAttribute('data-renderer')==='lxns',false);
  assert.deepEqual(forbidden,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS local LXNS folder, playback and SFX, chart switching, IndexedDB restore and removal');
 }finally{
  await browser.close();
  await server.close();
 }
}

if(process.env.MOTION_LOCAL_MEDIA)await check(path.resolve(process.env.MOTION_LOCAL_MEDIA));
else console.log('SKIP local media preview (set MOTION_LOCAL_MEDIA to your own lxns-cache directory)');
