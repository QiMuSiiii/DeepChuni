// The published chart viewer is offline. Use a fresh profile with no WebGL
// or imported media and exercise the editor's own fallback.
import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

// Meter the Web Audio output bus. Keep only the peak, never a recording.
function watchOutput(){
 if(!location.pathname.startsWith('/motion/'))return;
 const meter=window.builtinMeter={peak:0,hits:0};
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  if(this.buffer?.duration<.5)meter.hits++;
  return result;
 };
 AudioNode.prototype.connect=function(output,...args){
  const result=connect.call(this,output,...args);
  if(output===this.context.destination){
   const analyzer=this.context.createAnalyser();
   analyzer.fftSize=1024;
   const bins=new Uint8Array(analyzer.frequencyBinCount);
   connect.call(this,analyzer);
   setInterval(()=>{
    analyzer.getByteFrequencyData(bins);
    meter.peak=Math.max(meter.peak,...bins);
   },25);
  }
  return result;
 };
}

// Check pixels from the rendered layers, independent of the renderer flag.
function pixels(wrap){
 function sample(selectors,height){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=height;
  const ctx=canvas.getContext('2d');
  for(const el of wrap.querySelectorAll(selectors)){
   if(el.clientWidth&&el.width&&el.height)ctx.drawImage(el,0,0,canvas.width,height);
  }
  return ctx.getImageData(0,0,canvas.width,height).data;
 }
 const road=sample('#official-screen,#lxnsOverlay',216),deck=sample('#official-deck',96);
 let dark=0,line=0,skin=0,hash=0;
 for(let y=0;y<216;y++){
  let bright=0;
  for(let x=0;x<384;x++){
   const i=4*(384*y+x),r=road[i],g=road[i+1],b=road[i+2];
   if(road[i+3]<200)continue;
   if((r+2*g+b)/4<112)dark++;
   hash=(Math.imul(hash,31)+r+2*g+3*b)>>>0;
   // The projected line crosses roughly the central 61% of the screen.
   if(y>=192&&y<=207&&x>74&&x<310&&r+g+b>385)bright++;
  }
  line=Math.max(line,bright);
 }
 for(let i=0;i<deck.length;i+=4){
  const r=deck[i],g=deck[i+1],b=deck[i+2];
  if(deck[i+3]>150&&r>140&&r-g>14&&g>95&&g-b>7)skin++;
 }
 return {dark:dark/(384*216),line,skin,hash};
}

const output=path.resolve(import.meta.dirname,'../.work/motion-builtin-stage');
const server=await previewServer();
const browser=await chromium.launch({
 channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),
 args:['--disable-webgl']
});
const owner=randomUUID(),token=randomBytes(32).toString('hex');
async function run(player,declared){
 const mode=declared?'builtin':'local',name=(player?'player':'guest')+'-'+mode,errors=[],media=[];
 // Use a synthetic release with no SDK modules. A self-host without a
 // release keeps the local-only editor and its optional import controls.
 server.env.CHART_KIT_VERSION=declared?'offline-test':'';
 server.env.MUNIPLAY_CHART_MASTER_KEY=declared?'00'.repeat(32):'';
 const page=await browser.newPage({
  hasTouch:player,viewport:player?{width:390,height:844}:{width:1440,height:900},serviceWorkers:'block'
 });
 page.setDefaultTimeout(15000);
 if(player)await page.context().addCookies([{url:server.url,name:'chuni_session',value:token}]);
 await page.addInitScript(watchOutput);
 await page.routeWebSocket('**/*',socket=>socket.close());
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(request.resourceType()==='media'||/\.(mp3|ogg|wav|flac|m4a)$/i.test(url.pathname)||
    /^\/(?:chart-kit\/music|api\/studio|motion\/local-media)\//.test(url.pathname)){
   media.push(url.pathname);
   return route.abort();
  }
  if(url.pathname.startsWith('/chart-kit/')||url.pathname==='/api/chart-key'){
   return route.fulfill({status:503,body:'Offline preview fixture'});
  }
  return url.origin===server.url?route.continue():route.abort();
 });
 page.on('pageerror',e=>errors.push(e.message));
 page.on('filechooser',()=>errors.push('Unexpected media picker'));
 page.on('dialog',async d=>{errors.push('Unexpected dialog');await d.dismiss()});
 const hit=el=>player?el.tap():el.click();
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&!document.body.classList.contains('app-loading'));
 assert.equal(await page.evaluate(()=>siteUser?.id??null),player?owner:null);
 await hit(page.getByRole('button',{name:/^(打开)?工具箱$/}));
 await hit(page.locator('#toolboxDialog [data-toolbox-id="motion-labels"]'));
 const frame=page.frameLocator('#motionWorkbench');
 const wrap=frame.locator('#lxnsWrap[data-renderer="'+mode+'"]');
 const noMedia=frame.locator('#audioStatus[data-state="none"]');
 await frame.locator('#song').filter({hasText:'B.B.K.K.B.K.K.'}).waitFor();
 await noMedia.waitFor({state:'attached'});
 await wrap.waitFor();
 const child=page.frame({url:server.url+'/motion/index.html'});
 assert(child);
 assert.equal(await child.evaluate(()=>!!document.createElement('canvas').getContext('webgl')),false);
 assert.equal(await frame.locator('dialog[open]').count(),0);
 if(declared)assert(await frame.locator('#mediaPanel').evaluate(el=>el.hidden));
 assert(await frame.locator('#official-deck').isVisible());
 const first=await wrap.evaluate(pixels);
 console.log(name,'initial image',first);
 await page.screenshot({path:path.join(output,name+'.png')});
 assert(first.dark>.35,'Blank fallback stage');
 assert(first.line>110,'Judgment line is missing');
 assert(first.skin>400,'Hand geometry is missing');
 const play=frame.locator('#play');
 async function checkPlay(){
  const before=await child.evaluate(()=>{
   window.builtinMeter.peak=0;
   return {time:+document.getElementById('seek').value,hits:window.builtinMeter.hits};
  });
  await hit(play);
  await child.waitForFunction(({time,hits})=>+document.getElementById('seek').value>time+450&&
   window.builtinMeter.hits>hits&&window.builtinMeter.peak>0,before);
  assert.equal(await frame.locator('dialog[open]').count(),0);
  await hit(play);
  assert.equal(await play.getAttribute('aria-pressed'),'false');
  console.log(name,'output',await child.evaluate(()=>window.builtinMeter));
 }
 await checkPlay();
 assert.notEqual((await wrap.evaluate(pixels)).hash,first.hash,'The stage did not advance');
 await hit(frame.locator('#choose'));
 await frame.locator('#query').fill('Solstånd');
 await hit(frame.locator('#results .entry[data-key="710-3"]'));
 await frame.locator('#song').filter({hasText:'Solstånd'}).waitFor();
 await noMedia.waitFor({state:'attached'});
 await wrap.waitFor();
 await checkPlay();
 assert.deepEqual(errors,[]);
 assert.deepEqual(media,[]);
 await page.close();
}
try{
 await mkdir(output,{recursive:true});
 await server.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,'','',?)")
  .bind(owner,'motionstage','Motion Stage',Date.now()).run();
 await server.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(createHash('sha256').update(token).digest('hex'),owner,Date.now()+180000).run();
 await run(false,true);
 await run(true,true);
 await run(false,false);
 console.log('PASS offline fallback, hands, judgment line and live hits with no imports or WebGL');
}finally{
 await browser.close();
 await server.close();
}
