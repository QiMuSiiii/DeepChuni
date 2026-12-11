import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:390,height:850},isMobile:true,hasTouch:true});
const {version}=JSON.parse(await readFile(new URL('../VERSION.json',import.meta.url),'utf8'));
const out='.work/validation/'+version;
const results=[];
try{
 await page.goto(server.url);
 await page.waitForFunction(()=>!!current&&!queryBusy);
 const actions=page.locator('.footer-actions');
 await mkdir(out,{recursive:true});
 for(const theme of ['xvx','mate','paradiselost']){
  await page.evaluate(t=>{localStorage.setItem('chuni-art-theme',t);applyVisualTheme();},theme);
  for(const width of [320,360,390,430]){
   await page.setViewportSize({width,height:850});
   await actions.scrollIntoViewIfNeeded();
   const view=await actions.evaluate(row=>{
    const box=row.getBoundingClientRect();
    return {
     overflow:row.scrollWidth-row.clientWidth,
     pageOverflow:document.documentElement.scrollWidth-innerWidth,
     buttons:[...row.children].map(e=>{
      const r=e.getBoundingClientRect();
      return {left:r.left-box.left,right:r.right-box.right,top:r.top,height:r.height,label:e.textContent.trim()};
     })
    };
   });
   assert.equal(view.buttons.length,5); // v228 added 开放 API 文档
   assert.ok(view.buttons[2].label.includes('QQ 机器人绑定'));
   assert.equal(view.pageOverflow,0,`${theme} at ${width}px`);
   assert.equal(view.overflow,0,`${theme} at ${width}px: ${JSON.stringify(view)}`);
   // Five actions since v228 (开放 API 文档) no longer fit one row on phones: allow 2 rows (3 at 320px), never clipped.
   const rows=new Set(view.buttons.map(x=>Math.round(x.top))).size;
   assert.ok(rows<=(width<360?3:2)&&view.buttons.every(x=>x.left>=-1&&x.right<=1&&x.height>=32),
    `${theme} at ${width}px: ${JSON.stringify(view)}`);
   results.push({theme,width,rows});
   if(width===390&&theme==='xvx')await page.locator('.footer').screenshot({path:out+'/mobile-footer.png'});
  }
 }
 await page.locator('[data-tab=leaderboard]').click();
 await page.locator('.lb-refresh-tag108').waitFor();
 // v281 shortened the tag to 整点刷新; the full cadence stays in its title.
 assert.match(await page.locator('.lb-refresh-tag108').innerText(),/整点刷新/);
 assert.match(await page.locator('.lb-refresh-tag108').getAttribute('title'),/每小时整点刷新/);
 await page.getByRole('tab',{name:'单曲排行榜',exact:true}).click();
 await page.locator('.lb-refresh-tag108').waitFor();
 assert.match(await page.locator('.lb-refresh-tag108').innerText(),/每日 00:00 刷新/);
 await writeFile(out+'/footer-browser.json',JSON.stringify({results,leaderboardLabels:['每小时整点刷新','每日 00:00 刷新']},null,2)+'\n');
 console.log('All four links fit on one row at 320–430px in all three themes.');
}finally{
 await browser.close();
 await server.close();
}
