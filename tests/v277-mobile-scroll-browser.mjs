import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({...devices['Pixel 7']});
 const page=await context.newPage();
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&!queryBusy);
 const tabs=await page.locator('[data-tab]').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.tab))]);
 for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
  await page.setViewportSize({width,height});
  for(const tab of tabs){
   await page.locator(`[data-tab="${tab}"]`).first().evaluate(node=>node.click());
   const result=await page.evaluate(()=>{
    const root=document.scrollingElement;
    window.scrollTo(120,0);
    const distance=window.scrollX;
    window.scrollTo(0,0);
    return {distance,scrollWidth:root.scrollWidth,layoutWidth:document.documentElement.clientWidth};
   });
   assert.ok(result.distance===0&&result.scrollWidth<=width+1&&result.layoutWidth===width,JSON.stringify({width,height,tab,...result}));
  }

  const limit=await page.evaluate(()=>{
   const wide=document.createElement('div');
   wide.style.width='calc(100% + 160px)';
   wide.style.height='14px';
   document.body.append(wide);
   const strip=document.createElement('div');
   strip.style.cssText='width:160px;overflow-x:auto';
   strip.innerHTML='<div style="width:400px;height:10px"></div>';
   document.body.append(strip);
   window.scrollTo(100,0);
   strip.scrollLeft=100;
   // Mobile Chromium can enlarge innerWidth and pan the visual viewport even with scrollX === 0.
   const result={x:window.scrollX,visualX:window.visualViewport.pageLeft,width:document.documentElement.clientWidth,innerWidth,scrollWidth:document.documentElement.scrollWidth,overscroll:getComputedStyle(document.documentElement).overscrollBehaviorX,strip:strip.scrollLeft};
   wide.remove();strip.remove();window.scrollTo(0,0);
   return result;
  });
  assert.deepEqual(limit,{x:0,visualX:0,width,innerWidth:width,scrollWidth:width,overscroll:'none',strip:100},`${width}×${height}: stop viewport scrolling and keep nested scroll`);
 }
 console.log('PASS v277 mobile scrolling: eight tabs, six viewports, and nested scroll preserved.');
}finally{
 await browser.close();
 await server.close();
}
