import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const baseline = process.argv.includes('--baseline');
const out = '.work/validation/v128';
await fs.mkdir(out, {recursive:true});
if(process.argv.includes('--compare')){
  const results={v127:[],v128:[]};
  for(let trial=0;trial<3;trial++){
    for(const version of trial%2?['v128','v127']:['v127','v128']){
      const args=[process.argv[1],...(version==='v127'?['--baseline']:[])];
      const run=spawnSync(process.execPath,args,{stdio:'pipe',encoding:'utf8',timeout:120000});
      if(run.status!==0)throw Error(run.stderr||run.stdout||'Performance run failed');
      const file=out+'/'+(version==='v127'?'before':'after')+'.json';
      const result=JSON.parse(await fs.readFile(file));
      results[version].push(result);
      console.log(version+' run '+(trial+1)+' completed');
    }
  }
  await fs.writeFile(out+'/performance-series.json',JSON.stringify(results,null,2)+'\n');
  process.exit(0);
}
const reference = process.env.DEEPCHUNI_BASELINE_RUNTIME || '.work/experience-v127.mjs';
const server = await previewServer(baseline?{app:(await import(pathToFileURL(resolve(reference)).href)).default}:{});
const browser = await chromium.launch({channel:'chrome', headless:true});
const build=await (await fetch(server.url+'/api/build')).json();
assert.equal(build.version,baseline?'v127':'v128');
const report = {fixture:'local demo, Chrome, 390x844, motion on',build, pages:{}, errors:[]};
const framePair = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
try {
  const page = await browser.newPage({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(server.url);
  await page.waitForFunction(() => current?.demoScope && queryCatalog && !queryBusy);
  await page.evaluate(() => {
    window.timings128 = {};
    for (const name of ['renderGroups','renderFilteredProgress','profileTrophyRows108','renderHome','applyEvolution','versionProgressRows','renderTitleSongs','renderVersionPage','renderRankingList','renderCards','setupFilters','externalRows108','renderExternalTable108','applyAccessUI','renderComboQueryPanel107','renderConstantTools105','renderDeletedFilterControl108','renderFilterActions','analysisRows','renderOverview','profileScopedMetrics','renderHealth','setRows','renderHomeNextGoals','preferences']) {
      const fn = window[name];
      if (typeof fn !== 'function') continue;
      window[name] = function(...args) {
        const start = performance.now();
        try {return fn.apply(this,args);}
        finally {window.timings128[name] = (window.timings128[name] || 0) + performance.now()-start;}
      };
    }
  });
  for (const tab of ['profile','op','records','versions','calculator','leaderboard','community']) {
    await page.locator('nav [data-tab="'+tab+'"]').click();
    if (tab==='community') await page.waitForSelector('#externalTableWrap [data-external-chart]');
    await framePair(page);
    report.pages[tab] = await page.evaluate(tab => {
      window.timings128 = {};
      const samples = [];
      for (let i=0;i<5;i++) {
        const start = performance.now();
        if (tab==='community') renderExternalTable108();
        else render();
        document.body.getBoundingClientRect();
        samples.push(Math.round((performance.now()-start)*10)/10);
      }
      return {medianMs:samples.slice().sort((a,b)=>a-b)[2], samples,
        top:Object.entries(window.timings128).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([fn,total])=>[fn,Math.round(total/5)]),
        overflow:document.documentElement.scrollWidth-innerWidth};
    },tab);
    if(tab==='community'){
      report.pageFlipMs=await page.evaluate(()=>{
        const times=[],firstKeys=[];
        for(let i=0;i<6;i++){
          const start=performance.now();
          document.getElementById(i%2?'externalPrev108':'externalNext108').click();
          document.body.getBoundingClientRect();
          times.push(performance.now()-start);
          firstKeys.push(document.querySelector('[data-external-chart]').dataset.externalChart);
        }
        if(new Set(firstKeys).size!==2)throw Error('Statistics page did not change');
        times.sort((a,b)=>a-b);
        return Math.round((times[2]+times[3])*5)/10;
      });
    }
    if(tab==='op'){
      const cdp=await page.context().newCDPSession(page);
      for(const throttle of [1,4]){
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle});
        await page.locator('.composite-folder').first().scrollIntoViewIfNeeded();
        await framePair(page);
        report[throttle===1?'scroll':'scroll4x'] = await page.evaluate(async()=>{
          const times=[]; const startY=scrollY;
          let last;
          for(let i=0;i<180;i++){
            const now=await new Promise(requestAnimationFrame);
            if(last!==undefined) times.push(now-last);
            last=now;window.scrollTo(0,startY+i*18);
          }
          times.sort((a,b)=>a-b);
          return {frames:times.length,p95Ms:Math.round(times[Math.floor(times.length*.95)]),over33ms:times.filter(v=>v>33.4).length};
        });
      }
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
      await page.locator('.composite-folder').first().scrollIntoViewIfNeeded();
      await framePair(page);
      await page.evaluate(()=>{
        const samples=[];
        const state={start:scrollY,previous:null,samples,raf:0};
        function sample(time){if(state.previous!==null)samples.push(time-state.previous);state.previous=time;state.raf=requestAnimationFrame(sample);}
        window.swipeSample128=state;
        state.raf=requestAnimationFrame(sample);
      });
      for(let swipe=0;swipe<3;swipe++){
        const point=y=>[{x:175,y,radiusX:4,radiusY:4,force:0.7,id:1}];
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(633)});
        for(let step=1;step<=15;step++){
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(633-step*31)});
          await new Promise(done=>setTimeout(done,16));
        }
        await new Promise(done=>setTimeout(done,100));
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      report.touchScroll=await page.evaluate(()=>{
        const state=window.swipeSample128;cancelAnimationFrame(state.raf);
        const times=state.samples.sort((a,b)=>a-b);
        return {distance:Math.round(scrollY-state.start),frames:times.length,p95Ms:Math.round(times[Math.floor(times.length*.95)]),over33ms:times.filter(v=>v>33.4).length};
      });
      assert.ok(report.touchScroll.distance>1000&&report.touchScroll.frames>15,JSON.stringify(report.touchScroll));
      await cdp.detach();
      report.paint=await page.evaluate(()=>{
        const effects={},blurred=[];
        for(const el of document.querySelectorAll('body *')){
          const r=el.getBoundingClientRect();
          if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight)continue;
          if(getComputedStyle(el).backdropFilter!=='none')blurred.push([el.id,el.className]);
        }
        for(const a of document.getAnimations()){
          if(a.playState!=='running')continue;
          const k=a.animationName||'transition';effects[k]=(effects[k]||0)+1;
        }
        return {effects,blurred};
      });
    }
    if(!report.content)report.content={};
    if(tab==='op')report.content.op=await page.locator('.folder-op strong').allTextContents();
    if(tab==='versions')report.content.trophies=await page.locator('[data-title-progress]').evaluateAll(nodes=>nodes.map(el=>[el.dataset.titleProgress,el.dataset.titleState,el.textContent.trim()]));
    if(tab==='community')report.content.external=await page.locator('[data-external-chart]').evaluateAll(nodes=>nodes.map(el=>[el.dataset.externalChart,el.querySelector('.sample-avg126')?.textContent]));
    if(['op','versions','community'].includes(tab)){
      if(tab==='op')await page.locator('.folder-head').first().evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-66));
      else await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:out+'/'+(baseline?'before':'after')+'-'+tab+'.png'});
    }
  }
  assert.deepEqual(report.errors,[]);
  assert.ok(Object.values(report.pages).every(p=>p.overflow===0));
  assert.ok(report.content.op.length&&report.content.trophies.length&&report.content.external.length);
  if(!baseline){
    const before=JSON.parse(await fs.readFile(out+'/before.json'));
    assert.deepEqual(report.content,before.content,'OP, trophy results and public statistic rows');
  }
} finally {
  await fs.writeFile(out+'/'+(baseline?'before':'after')+'.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
  await server.close();
}
console.log(JSON.stringify(report));
