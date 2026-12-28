// Shared by the annual-report browser tests: the test server, the canvas text probe and the editor shortcuts.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

export const annualSource=new TextDecoder('utf-8',{fatal:true}).decode(await readFile('src/annual-report.js'));
export const themes=vm.runInNewContext(annualSource.slice(annualSource.indexOf('const THEMES='),annualSource.indexOf('const DIFFICULTIES='))+';THEMES');
const luminance=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
export const hexRgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
export const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
// Exercise the actual heading before opening any modal (including the longest Clean title).
export async function checkHeading(page, signedIn){
 const sizes=[[320,568],[375,812],[376,812],[390,844],[812,375],[768,1024],[1024,768],[1440,900]];
 for(const theme of ['xvx','luminous','mate','sun','new','paradiselost','crystal','amazon','star','air','origin','light','dark']){
  const clean=theme==='light'||theme==='dark';
  await page.evaluate(async({theme,clean})=>{
   if(clean){
    const ui=window.DeepChuniCleanUI174;
    await window.ensureCss198('clean','cleanUiCss198');
    if(!ui.isActive())ui.setStyle('clean');
    ui.setScheme(theme);
    ui.syncView('versions');
   }else{
    localStorage.setItem('chuni-art-theme',theme);
    applyVisualTheme();
    await window.ensureThemeCss198(theme);
   }
  },{theme,clean});
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   const state=await page.locator('.workspace-heading').evaluate(row=>{
    const title=row.querySelector('h1'),badge=getComputedStyle(title,'::after');
    const report=row.querySelector('#annualReportTopBtn'),box=report.getBoundingClientRect();
    const topBind=row.querySelector('#quickBindTopBtn226');
    const heading=row.getBoundingClientRect(),h=title.getBoundingClientRect();
    const buttons=[...row.querySelectorAll(':scope > button')].filter(b=>b.offsetWidth);
    const aligned=buttons.every(b=>{
     const r=b.getBoundingClientRect();
     return Math.abs(r.top-box.top)<1&&r.height===box.height&&b.scrollWidth<=b.clientWidth
      &&getComputedStyle(b).borderRadius===getComputedStyle(report).borderRadius;
    });
    return {
     theme:document.body.dataset.cleanScheme||document.body.dataset.artTheme,
     text:title.textContent,hidden:h.width<=1&&h.height<=1&&getComputedStyle(title).display!=='none',
     titleVisible:h.width>1&&h.right<=box.left&&title.scrollWidth<=title.clientWidth,
     color:getComputedStyle(title).color,badge:badge.content,badgeColor:badge.color,
     label:report.textContent,height:box.height,left:box.left-heading.left,aligned,
     weights:buttons.map(b=>getComputedStyle(b).fontWeight),
     sameShadow:getComputedStyle(report).boxShadow===getComputedStyle(row.querySelector('#globalSync')).boxShadow,
     right:heading.right-buttons.at(-1).getBoundingClientRect().right,
     ids:buttons.map(b=>b.id),mode:!!row.querySelector('#modeLabel').offsetWidth,
     bindShortcutHidden:Boolean(topBind)&&getComputedStyle(topBind).display==='none'&&topBind.getClientRects().length===0,
     overflow:Math.max(row.scrollWidth-row.clientWidth,document.documentElement.scrollWidth-innerWidth)
    };
   });
   const note=JSON.stringify({signedIn,theme,width,state});
   assert.equal(state.theme,theme,note);
   assert.equal(state.label,'我的年度报告');
   assert.equal(state.height,height<=500&&width>height?26:34,note);
   assert.equal(state.weights[0],'800',note);
   if(signedIn){
    assert.equal(state.weights.at(-1),'800',note);
    assert.ok(state.sameShadow,note);
   }
   assert.ok(state.aligned&&state.overflow===0,note);
   assert.equal(state.bindShortcutHidden,true,note);
   const controls=['annualReportTopBtn'];
   if(!clean)controls.push('appearanceBtn');
   if(signedIn)controls.push('globalSync');
   assert.deepEqual(state.ids,controls,note);
   if(signedIn||!clean)assert.ok(Math.abs(state.right)<1,note);
   if(width<=760||signedIn)assert.equal(state.mode,false,note);
   if(!signedIn&&width===1440)assert.equal(state.mode,true,note);
   if(clean){
    assert.equal(state.text,'收藏品进度',note);
    assert.ok(state.titleVisible,note);
   }else{
    assert.equal(state.text,'DeepChuni',note);
    assert.ok(state.hidden&&Math.abs(state.left)<1,note);
    assert.match(state.badge,/^".+"$/,note);
    if(['origin','star','paradiselost'].includes(theme)){
     assert.ok(luminance(state.color.match(/\d+/g).map(Number))>.75,note);
     assert.ok(luminance(state.badgeColor.match(/\d+/g).map(Number))>.55,note);
    }
   }
  }
 }
 await page.evaluate(()=>{
  window.DeepChuniCleanUI174.syncView('profile');
  localStorage.setItem('chuni-art-theme','xvx');
  window.DeepChuniCleanUI174.setStyle('classic');
 });
}

export const server=await previewServer();
export const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined),headless:true});
export const previewDir=path.join(os.tmpdir(),'opencode');
export const errors=[];
export const SIZES={sheet:[1920,1080],poster:[1080,1920],card:[1080,1350]};
export const uploadFile=async page=>({name:'transparent.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1024;c.height=640;const g=c.getContext('2d');g.fillStyle='#ef1987';g.fillRect(120,80,800,480);return c.toDataURL().split(',')[1];
}),'base64')});
// Each part works in its own browser context, so independent parts run side by side.
export async function studio(){
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 // Measure actual glyph bounds and sample the backing immediately before each draw.
 // Keep the probe out of production and associate readings with the committed canvas.
 await page.addInitScript(()=>{
  const proto=CanvasRenderingContext2D.prototype;
  const fill=proto.fillText,draw=proto.drawImage;
  const swatch=document.createElement('canvas');swatch.width=swatch.height=1;
  const ink=swatch.getContext('2d',{willReadFrequently:true});
  const pixel=(ctx,x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
  proto.fillText=function(str,x,y,...args){
   const c=this.canvas;
   if(str&&!c.id&&((c.width===1080&&[1350,1920].includes(c.height))||(c.width===1920&&c.height===1080))){
    const m=this.measureText(str);
    const left=x-m.actualBoundingBoxLeft,right=x+m.actualBoundingBoxRight,top=y-m.actualBoundingBoxAscent,bottom=y+m.actualBoundingBoxDescent;
    const samples=[];
    for(const f of [.08,.3,.5,.7,.92]){
     const xx=Math.floor(left+(right-left)*f),yy=Math.floor((top+bottom)/2);
     ink.setTransform(1,0,0,1,-xx,-yy);ink.fillStyle=this.fillStyle;ink.fillRect(xx,yy,1,1);
     samples.push([pixel(ink,0,0),pixel(this,xx,yy)]);
    }
    (c.reportText??=[]).push({str,left,right,top,bottom,samples});
   }
   return fill.call(this,str,x,y,...args);
  };
  proto.drawImage=function(src,...args){
   if(src.reportText){
    this.canvas.reportText=src.reportText;
    this.canvas.reportSticker=src.reportSticker;
    // The visible preview is a reduced copy, so keep the finished picture it was made from.
    this.canvas.reportFull=src;
   }
   if(src instanceof HTMLImageElement&&src.src.includes('/theme/trophy-')){
    this.canvas.reportSticker={path:new URL(src.src).pathname,rect:args.slice(-4)};
   }
   return draw.call(this,src,...args);
  };
 });
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
 const visit=async suffix=>{await page.goto(server.url+suffix,{waitUntil:'networkidle'});await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);};
 const click=selector=>page.locator(selector).first().click({timeout:6000});
 const action=name=>click(`[data-ar-action="${name}"]`);
 const tab=name=>click(`[data-ar-tab="${name}"]`);
 const layout=async name=>{await tab('style');await click(`[data-ar-layout="${name}"]`);};
 const theme=async name=>{await tab('style');await click(`[data-ar-theme="${name}"]`);};
 const fill=(name,value)=>page.locator(`[data-ar-field="${name}"]`).fill(value);
 const setRange=(key,value)=>page.locator(`[data-ar-field="${key}"]`).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
 const waitRender=()=>page.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true',{},{timeout:20000});
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')));
 const openSlot=i=>page.locator(`[data-ar-slot="${i}"]`).evaluate(b=>{if(b.getAttribute('aria-expanded')!=='true')b.click();});
 const reset=async()=>{await action('reset');assert.equal(await page.locator('[data-ar-action="reset"]').innerText(),'确认清空');await action('reset');await waitRender();};
 // Every text on the finished picture stays inside the panels, never overlaps other text and stays readable.
 async function inspect(note=''){
  await waitRender();
  const {boxes,width,height,name}=await page.locator('#ar-canvas').evaluate(c=>({boxes:c.reportText,width:c.reportFull.width,height:c.reportFull.height,name:c.dataset.layout}));
  assert.deepEqual([width,height],SIZES[name]);
  assert.ok(boxes.length>6,'Canvas text probe must observe the finished picture');
  for(const [i,b] of boxes.entries()){
   const where=note+' '+JSON.stringify({name,b});
   assert.ok(b.left>=60&&b.right<=width-60&&b.top>=52&&b.bottom<=height-34,'Too close to the edge '+where);
   for(const prev of boxes.slice(0,i))assert.ok(b.left>=prev.right||b.right<=prev.left||b.bottom<=prev.top||b.top>=prev.bottom,'Text collision '+note+JSON.stringify([prev,b]));
   for(const [ink,bg] of b.samples)assert.ok(contrast(ink,bg)>=4.5,'Contrast '+where);
  }
  return boxes.map(b=>b.str);
 }
 // Opens the report from the page the player starts on.
 const start=async()=>{await visit('/');await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();};
 return {ctx,page,requests,visit,start,click,action,tab,layout,theme,fill,setRange,waitRender,draft,openSlot,reset,inspect};
}
// Lanes run side by side, the steps of a lane one after another. Two lanes keep a file well inside the runner's limit.
export async function run(summary,...lanes){
 try{
  await Promise.all(lanes.map(async steps=>{for(const step of steps){const start=Date.now();await step();console.log(step.name+' '+((Date.now()-start)/1000).toFixed(1)+'s');}}));
  assert.deepEqual(errors,[],'Unexpected browser errors: '+errors.join('; '));
  console.log('PASS '+summary);
 }finally{await browser.close();await server.close();}
}
