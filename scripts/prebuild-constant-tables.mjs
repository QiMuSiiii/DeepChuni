// Pre-render one full JPEG per public constant-table version and level.
// Usage: node scripts/prebuild-constant-tables.mjs [--versions=12500,13500] [--levels=13,14+] [--region=jp] [--out=dir] [--dry=true]
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {previewServer} from '../tests/preview-server.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'..');
const argv=Object.fromEntries(process.argv.slice(2).map(a=>{const [k,...v]=a.replace(/^--/,'').split('=');return [k,v.join('=')];}));
const versions=argv.versions?argv.versions.split(',').map(Number):[12500,13500,14500,15500,20000,20500,21000,21500,22000,22500,23000,24000,24500,25000];
const region=argv.region||'jp';
const out=path.resolve(root,argv.out||'.work/constant-tables-full-v150');
const dry=argv.dry==='true';
const force=argv.force==='true';

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const manifest=[];
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(server.url+'/qq-bot/render',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof qq150BrowserRender==='function',null,{timeout:30000});
 await fs.mkdir(out,{recursive:true});
 for(const version of versions){
  const levels=argv.levels?argv.levels.split(','):await page.evaluate(async ({version,region})=>{
   const data=await fetchQueryCatalog(region,version);
   const set=new Set();
   for(const song of data.songs||[])for(const d of song.difficulties||[])if(/^\d{1,2}\+?$/.test(String(d.level||'')))set.add(String(d.level));
   return [...set].sort((a,b)=>parseInt(a)-parseInt(b)||(a.endsWith('+')?1:0)-(b.endsWith('+')?1:0));
  },{version,region});
  for(const level of levels){
   const name=[region,version,level.replace('+','p'),'all'].join('-')+'.jpg';
   const imagePath=path.join(out,name),infoPath=path.join(out,name.replace(/\.jpg$/,'.json'));
   if(!dry&&!force&&await fs.stat(imagePath).catch(()=>null)){
    const info=await fs.readFile(infoPath,'utf8').then(JSON.parse).catch(()=>null);
    if(info?.total){manifest.push(info);continue;}
   }
   const result=await page.evaluate(publicSpec=>qq150BrowserRender({publicSpec}),
    {kind:'constants',region,version,level,difficulty:null});
   const {base64,total,width,height,missingJackets}=result;
   const bytes=Buffer.from(base64,'base64');
   const info={name,region,version,level,total,width,height,missingJackets,bytes:bytes.length};
   manifest.push(info);
   if(!dry){
    await fs.writeFile(imagePath,bytes);
    await fs.writeFile(infoPath,JSON.stringify(info,null,2)+'\n');
   }
   console.log(name,total,'charts',width+'×'+height,(bytes.length/1048576).toFixed(1)+' MiB');
  }
 }
 await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('generated',manifest.length,'tables into',out);
}finally{await browser.close();await server.close();}
