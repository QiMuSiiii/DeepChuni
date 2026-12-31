// Refresh the isolated, MIT-licensed editor from a trusted checkout.
// Usage: node scripts/sync-motion.mjs ../DeepChuni-Motion
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
assert(process.argv[2],'Specify a DeepChuni-Motion source checkout');
const source=path.resolve(process.argv[2]),target=path.resolve(import.meta.dirname,'../src/motion');
const seen=new Set();
async function copy(rel){
 if(seen.has(rel))return;
 assert(/^[\w./-]+$/.test(rel)&&!rel.includes('..')&&!rel.includes('local-v4')&&(/\.(css|mjs)$/.test(rel)||rel==='LICENSE'),rel);
 seen.add(rel);
 const body=await fs.readFile(path.join(source,rel),'utf8');
 await fs.mkdir(path.dirname(path.join(target,rel)),{recursive:true});
 await fs.writeFile(path.join(target,rel),body);
 if(rel.endsWith('.mjs'))for(const [,dep] of body.matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.\.?\/[^'"]+\.mjs)['"]/g)){
  await copy(path.posix.normalize(path.posix.join(path.posix.dirname(rel),dep)));
 }
}
const html=await fs.readFile(path.join(source,'labeler/index.html'),'utf8');
await copy('LICENSE');
for(const [,file] of html.matchAll(/(?:src|href)="\/(labeler\/[^"]+\.(?:mjs|css))"/g))await copy(file);
// The module worker is loaded via new URL(..., import.meta.url), not a static import.
await copy('labeler/motion-worker.mjs');
await fs.writeFile(path.join(target,'workbench.txt'),html.replaceAll('"/labeler/','"/motion/labeler/'));
console.log('Synced files:',seen.size);
