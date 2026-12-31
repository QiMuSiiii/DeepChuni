// Deploy the same-origin annotation app separately from the main JS bundle.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const root=path.resolve(import.meta.dirname,'..');

// Keep both entry names stable within a single content-addressed directory.
// The app resolves its module worker relative to import.meta.url, so a
// worker-only edit must also change the URL of the importing app.
async function bundleWorkbench(code,destination){
 const {outputFiles}=await build({
  absWorkingDir:code,entryPoints:['labeler/app.mjs','labeler/motion-worker.mjs'],
  bundle:true,splitting:true,format:'esm',platform:'browser',target:'es2022',
  outdir:'bundle',entryNames:'[name]',chunkNames:'shared-[hash]',outExtension:{'.js':'.mjs'},
  write:false,minify:true,charset:'utf8'
 });
 const files=outputFiles.map(f=>({name:path.basename(f.path),bytes:f.contents}))
  .sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 const hash=createHash('sha256');
 for(const {name,bytes} of files)hash.update(name+'\0'+bytes.length+'\0').update(bytes);
 const revision=hash.digest('hex'),base='/motion/bundle/'+revision+'/';
 const folder=path.resolve(destination,'bundle'),output=path.join(folder,revision);
 await fs.mkdir(output,{recursive:true});
 await Promise.all(files.map(f=>fs.writeFile(path.join(output,f.name),f.bytes)));
 const tags=files.filter(f=>f.name.startsWith('shared-'))
  .map(f=>'<link rel="modulepreload" href="'+base+f.name+'">');
 tags.push('<script type="module" src="'+base+'app.mjs"></script>');
 const html=await fs.readFile(path.join(code,'workbench.txt'),'utf8');
 const entry='<script type="module" src="/motion/labeler/app.mjs"></script>';
 assert(html.includes(entry),'Missing motion workbench entry');
 await fs.writeFile(path.join(destination,'workbench.txt'),html.replace(entry,tags.join('\n')));
 // A local rebuild reuses the output folder. Ship only the current bundle.
 for(const item of await fs.readdir(folder,{withFileTypes:true})){
  if(!item.isDirectory()||item.name===revision||!/^[a-f0-9]{64}$/.test(item.name))continue;
  const stale=path.resolve(folder,item.name);
  assert.equal(path.dirname(stale),folder);
  await fs.rm(stale,{recursive:true});
 }
}

export async function prepareMotionAssets(target){
 const code=path.join(root,'src/motion'),input=path.join(root,'src/motion-library');
 const destination=path.join(target,'motion');
 await fs.mkdir(path.join(destination,'data'),{recursive:true});
 const manifest=JSON.parse(await fs.readFile(path.join(input,'catalog.json'),'utf8'));
 const pending=new Map(manifest.tracks.map(t=>[t.chartKey,t]));
 assert.equal(pending.size,3642);
 for(const file of (await fs.readdir(input)).filter(k=>/^group-\d+\.gz$/.test(k))){
  const entries=JSON.parse(gunzipSync(await fs.readFile(path.join(input,file)),{maxOutputLength:32*1024*1024}));
  await Promise.all(entries.map(item=>{
   const track=pending.get(item.chartKey);
   assert(/^[1-9]\d{0,5}-[234]$/.test(item.chartKey)&&pending.delete(item.chartKey));
   assert(/^[a-f0-9]{64}$/.test(item.geometrySha256));
   if(track.geometrySha256!==undefined)assert.equal(track.geometrySha256,item.geometrySha256);
   track.geometrySha256=item.geometrySha256;
   assert(item.measureStartsMs.length>1&&item.notes.length>0);
   // Combo includes sustain ticks. The annotation packet contains one
   // entry per selectable note, with potentially non-contiguous ids.
   assert.equal(new Set(item.notes.map(row=>row[0])).size,item.notes.length);
   track.labelTotal=item.notes.length;
   if(item.decisions)assert.equal(item.decisions.length,item.notes.length);
   return fs.writeFile(path.join(destination,'data',item.chartKey+'.json'),JSON.stringify(item));
  }));
 }
 assert.equal(pending.size,0);
 await fs.writeFile(path.join(destination,'catalog.json'),JSON.stringify(manifest));
 await fs.cp(code,destination,{recursive:true,filter:p=>!path.extname(p)||/\.(mjs|css)$/.test(p)});
 await bundleWorkbench(code,destination);
}
