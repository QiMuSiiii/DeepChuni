import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
// Headless Chrome on Windows can record only a WebM header if hardware encoding is unavailable.
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true,args:['--disable-gpu','--disable-accelerated-video-encode']});
try{
 const page=await browser.newPage({viewport:{width:375,height:812}});
 page.setDefaultTimeout(12000);
 const errors=[],uploads=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>typeof current!=='undefined'&&!queryBusy&&queryCatalog);
 await page.click('#openToolboxBtn');
 await page.click('[data-toolbox-id=handcam]');
 const cover=page.locator('#handcamCover[open]'),frame=page.locator('#handcamFrameDialog[open]');
 await cover.locator('[data-hc-export]:enabled').waitFor();
 await cover.locator('[data-hc-tab=background]').click();

 // A silent two-colour recording distinguishes a seek from a first-frame grab.
 const clip=await page.evaluate(async()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=160;canvas.height=90;
  const stream=canvas.captureStream(20),chunks=[];
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
  const done=new Promise((resolve,reject)=>{
   recorder.ondataavailable=e=>chunks.push(e.data);
   recorder.onstop=resolve;
   recorder.onerror=e=>reject(e.error);
  });
  recorder.start();
  for(let i=0;i<16;i++){
   ctx.fillStyle=i<8?'red':'blue';
   ctx.fillRect(0,0,160,90);
   await new Promise(resolve=>setTimeout(resolve,80));
  }
  recorder.stop();
  await done;
  stream.getTracks().forEach(t=>t.stop());
  return [...new Uint8Array(await new Blob(chunks).arrayBuffer())];
 });
 page.on('request',r=>{
  if(!['GET','HEAD'].includes(r.method())||r.url().includes('handcam-test.webm'))uploads.push(r.method()+' '+r.url());
 });
 const take=frame.locator('[data-take-frame]:enabled');
 const openVideo=async()=>{
  const chooser=page.waitForEvent('filechooser');
  await cover.locator('[data-action=file]').click();
  await (await chooser).setFiles({name:'handcam-test.webm',mimeType:'video/webm',buffer:Buffer.from(clip)});
  await take.waitFor();
 };
 const pixel=()=>cover.locator('.hc-stage canvas').evaluate(c=>[...c.getContext('2d').getImageData(0,0,1,1).data]);
 await openVideo();
 await frame.locator('input[type=range]').evaluate(slider=>{
  slider.value=Number(slider.max)*.9;
  slider.dispatchEvent(new Event('input',{bubbles:true}));
 });
 await take.waitFor();
 const time=()=>frame.locator('video').evaluate(v=>v.currentTime);
 const selected=await time();
 await frame.locator('[data-seconds="-0.1"]').click();
 await take.waitFor();
 assert.ok(Math.abs(selected-(await time())-.1)<.005,'step back by 0.1 seconds');
 await take.click();
 await cover.locator('[data-range=zoom]').waitFor();
 await cover.locator('[data-hc-export]:enabled').waitFor();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
 const chosen=await pixel();
 assert.ok(chosen[2]>180&&chosen[0]<30,'the cover contains the selected blue frame');
 await openVideo();
 await page.keyboard.press('Escape');
 await frame.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>DialogStack.top().id),'handcamCover');
 assert.deepEqual(await pixel(),chosen,'cancel preserves the previous frame');
 assert.deepEqual(uploads,[],'video selection and frame capture stay on the device');
 assert.deepEqual(errors,[]);
 console.log('PASS handcam local video, seeking, capture and cancel');
}finally{await browser.close();await server.close();}
