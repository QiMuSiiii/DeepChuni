import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {themes,previewDir,SIZES,studio,run} from './annual-report-studio.mjs';

const pictures=new Set();
async function everyTheme(names){
 const {ctx,page,requests,visit,layout,theme,setRange,waitRender,draft,inspect}=await studio();
 // Ten charts with the different score effects, a long name and four notes: the fullest picture a player gets.
 await visit('/');
 await page.evaluate(()=>{
  const charts=rows.filter(r=>r.played&&r.level_index===3),picks=[...charts.filter(r=>r.full_combo==='alljustice'&&r.score<1010000).slice(0,4),...charts.filter(r=>r.score>=1009000&&r.full_combo==='fullcombo').slice(0,3),...charts.filter(r=>r.score===1010000).slice(0,3)];
  localStorage.setItem('chuni-annual-report-draft:v1',JSON.stringify({schema:2,edited:['playerName'],playerName:'星野★小奏',picks:[0,4,7,1,5,8,2,6,9,3].map((k,i)=>({label:'第 '+(i+1)+' 项',songId:String(picks[k].id),level:'3',caption:picks[k].title})),notes:[1,2,3,4].map(n=>({title:'今年的话 '+n,text:'日中英 Latin 混排，夏天终于打到了 SSS+！'.repeat(n)}))}));
 });
 await page.evaluate(()=>window.openAnnualReportDialog());await waitRender();const rating=(await draft()).ratingNow;let shown;
 // Every theme in three layouts, with the artwork off and at full strength.
 for(const name of names){
  await theme(name);
  for(const size of Object.keys(SIZES)){
   await layout(size);
   for(const opacity of [0,1]){
    await setRange('bgOpacity',opacity);shown=await inspect(`${name}/${opacity}`);
    for(const str of ['星野★小奏',rating,'年度之最','deepchuni.xyz',new Date().toLocaleDateString('zh-CN').replaceAll('/','.')])assert.ok(shown.some(v=>v.endsWith(str)),str);
   }
   assert.ok(requests.includes(`/theme/${themes[name].bg}-${size==='sheet'?'pc':'mobile'}`));
   const url=await page.locator('#ar-canvas').evaluate(c=>c.toDataURL());pictures.add(url.slice(-5000));
   if(process.env.SAVE_ANNUAL_PREVIEWS==='1'){await mkdir(previewDir,{recursive:true});await writeFile(path.join(previewDir,`annual-${size}-${name}.png`),Buffer.from(url.split(',')[1],'base64'));}
  }
 }
 await ctx.close();
}
const names=Object.keys(themes),half=Math.ceil(names.length/2);
await run('annual-report-themes-browser: 11 themes × 3 layouts, artwork off and at full strength',[function firstHalf(){return everyTheme(names.slice(0,half));}],[function secondHalf(){return everyTheme(names.slice(half));}]);
assert.equal(pictures.size,33,'Every theme and layout must be distinct');
