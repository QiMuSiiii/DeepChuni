import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const {version}=JSON.parse(await fs.readFile(new URL('../VERSION.json',import.meta.url),'utf8'));
const out='.work/validation/'+version;
await fs.mkdir(out,{recursive:true});
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={errors:[],layouts:[]};
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(()=>current?.demoScope&&queryCatalog&&!queryBusy);
  const tab=id=>page.locator('nav [data-tab="'+id+'"]').click();
  await tab('op');
  report.stableOp=await page.evaluate(()=>{
    const comparison=document.querySelector('.op-scope-comparison details');
    comparison.open=true;
    const previous=document.querySelector('#progress').firstElementChild;
    render();
    return comparison.isConnected&&comparison.open&&document.querySelector('#progress').firstElementChild===previous;
  });
  assert.ok(report.stableOp,'An open summary survives an unrelated refresh.');
  await tab('community');
  await page.waitForSelector('[data-external-chart]');
  await page.selectOption('#externalPageSize108','all');
  report.progressive=await page.evaluate(()=>{
    const wrap=document.querySelector('#externalTableWrap');
    const keys=()=>Array.from(wrap.querySelectorAll('[data-external-chart]'),row=>row.dataset.externalChart);
    const first=keys(),more=wrap.querySelector('.external-more');
    more.click();more.click();
    const extended=keys(),expected=externalRows108().filtered.map(row=>row.key);
    renderExternalTable108();
    const stable=wrap.querySelector('.external-more')===more&&keys().length===extended.length;
    document.querySelector('#externalDirection108').click();more.click();
    const sorted=keys(),newExpected=externalRows108().filtered.map(row=>row.key);
    return {first:first.length,extended:extended.length,total:expected.length,stable,
      sameOrder:extended.every((key,i)=>key===expected[i]),size:new Set(extended).size,
      sorted:sorted.every((key,i)=>key===newExpected[i]),restarted:!more.isConnected&&sorted.length===first.length};
  });
  assert.equal(report.progressive.first,40);
  assert.equal(report.progressive.extended,120);
  assert.equal(report.progressive.size,120);
  assert.ok(report.progressive.total>6000&&report.progressive.stable&&report.progressive.sameOrder&&report.progressive.sorted&&report.progressive.restarted);
  await page.selectOption('#externalPageSize108','25');
  await page.selectOption('#externalLevel108','15+');
  await page.selectOption('#externalDiff108','0');
  assert.equal(await page.locator('#externalLevel108').inputValue(),'');
  assert.equal(await page.locator('[data-external-chart]').count(),25);
  assert.ok(await page.locator('[data-external-chart]').evaluateAll(rows=>rows.every(r=>r.dataset.diff==='0')));
  await page.selectOption('#externalDiff108','all');
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:844});
    for(const theme of ['xvx','mate','paradiselost']){
      await page.evaluate(t=>{localStorage.setItem('chuni-art-theme',t);applyVisualTheme();},theme);
      for(const target of ['op','versions','records','community','calculator','profile','leaderboard']){
        await tab(target);
        const result=await page.evaluate(()=>({theme:document.body.dataset.artTheme,
          overflow:document.documentElement.scrollWidth-innerWidth,
          current:document.querySelector('nav.tabs .active')?.dataset.tab,
          ink:getComputedStyle(document.body).getPropertyValue('--ds-ink').trim()}));
        assert.equal(result.theme,theme);
        assert.equal(result.current,target);
        if(result.overflow)result.outside=await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width&&r.right>innerWidth&&!el.closest('.tabs,dialog,svg');
        }).slice(0,14).map(el=>[el.tagName,el.className,Math.round(el.getBoundingClientRect().right)]));
        assert.equal(result.overflow,0,JSON.stringify({width,theme,target,...result}));
        report.layouts.push({width,target,...result});
        if(width===390&&target==='community'&&theme!=='xvx'){
          await page.evaluate(()=>scrollTo(0,0));
          await page.screenshot({path:out+'/mobile-'+theme+'.png'});
        }
      }
    }
  }
  assert.equal(new Set(report.layouts.map(item=>item.ink)).size,3);
  await tab('community');
  await page.locator('[data-community-mode=local]').click();
  await page.waitForFunction(()=>!!communityData);
  // This isolated fixture only exercises rendering. It is never submitted as a player sample.
  report.localFixture=await page.evaluate(()=>{
    communityData={sampleCount:12,minimum:3,version:24000,charts:rows.filter(r=>r.level_index===3).slice(0,101).map((r,i)=>({
      id:r.id,difficulty:r.level_index,played:12,average:990000+i,low:980000,high:1000000,best_count:i%12,
      sssp:1,sss:2,ssp:3,ss:1,sp:1,s:0,ajc:0,aj_only:1,fc_only:3
    }))};
    showCommunity();
    const mode=document.querySelector('#localSamplePageSize');
    mode.value='all';mode.dispatchEvent(new Event('change'));
    const root=document.querySelector('#communityResult'),more=root.querySelector('.external-more');
    const count=()=>root.querySelectorAll('[data-sample-chart]').length;
    const first=count();
    more.click();showCommunity();
    const stable=more.isConnected;
    more.click();
    const keys=Array.from(root.querySelectorAll('[data-sample-chart]'),row=>row.dataset.sampleChart);
    return {first,stable,total:count(),unique:new Set(keys).size,finished:!more.isConnected};
  });
  assert.deepEqual(report.localFixture,{first:40,stable:true,total:101,unique:101,finished:true});
  assert.deepEqual(report.errors,[]);
  report.passed=true;
} finally {
  await fs.writeFile(out+'/interactions.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
  await server.close();
}
console.log('Passed theme/layout matrix on seven pages, OP summary state, progressive statistics order and filter invalidation.');
