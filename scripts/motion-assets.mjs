// Deploy the same-origin annotation app separately from the main JS bundle.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');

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
 await fs.cp(code,destination,{recursive:true,filter:p=>!path.extname(p)||/\.(mjs|css|txt)$/.test(p)});
}
