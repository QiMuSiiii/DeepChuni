// The viewer ships separately from the sealed chart release and the motion simulator.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export const vendorDir=path.resolve(import.meta.dirname,'vendor/chart-kit');
const runtime=/^(?:sdk\/(?:viewer|chart|overview|player|chunks\/[\w-]+)\.js|assets\/atlases\/(?:[\w-]+\/)*[\w-]+\.(?:webp|json|webp\.json))$/;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function readViewerFiles(source){
 const manifest=await readFile(path.join(source,'VERSION.json'));
 const {commit,files:hashes}=JSON.parse(manifest);
 assert(/^[a-f0-9]{7,40}$/.test(commit));
 const files=new Map();
 for(const file of Object.keys(hashes).filter(name=>runtime.test(name)).sort()){
  const bytes=await readFile(path.join(source,file));
  assert.equal(sha(bytes),hashes[file],`Chart kit digest mismatch: ${file}`);
  files.set(file,bytes);
 }
 for(const file of ['sdk/viewer.js','sdk/chart.js','sdk/player.js','sdk/overview.js','assets/atlases/ribbons.json','assets/atlases/ribbons.webp.json']){
  assert(files.has(file),`Missing chart viewer asset: ${file}`);
 }
 assert.equal(JSON.parse(files.get('assets/atlases/ribbons.json')).bundle,'atlases/ribbons.webp.json');
 return {commit,files,manifest};
}

export async function writeViewerFiles(dir,files){
 for(const [file,bytes] of files){
  const dest=path.join(dir,file);
  await mkdir(path.dirname(dest),{recursive:true});
  await writeFile(dest,bytes);
 }
}

// Only c6f96f7: keep the upstream distribution intact and pin the adapted bytes below.
function adaptViewer(files){
 const view=[...files.keys()].find(name=>name.startsWith('sdk/chunks/view-'));
 // Measuring the viewport *after* the toolbar changes makes it oscillate around 500px.
 const height='this.height||this.element.clientHeight';
 const panel=files.get(view).toString();
 assert.equal(panel.split(height).length,3,'Expected both overview layout checks');
 files.set(view,Buffer.from(panel.replaceAll(height,'this.element.clientHeight')));
 // With the site title outside the SDK, flex:1 otherwise squeezes the difficulty row.
 const viewer=files.get('sdk/viewer.js').toString();
 const compact='.viewer[data-compact]:not([data-short]) .picks{';
 const narrow='.viewer[data-narrow] .transport{';
 assert(viewer.includes(compact)&&viewer.includes(narrow));
 // Mirror the SDK openPreview fix until the next kit sync. The HUD draws a decoded image.
 const hud='s.setHudSongInfo({title:g.title';
 const ready='this.playerChart=a,this.say("preview"';
 assert(viewer.includes(hud)&&viewer.includes(ready));
 files.set('sdk/viewer.js',Buffer.from(viewer
  .replace(hud,'const jacketUrl=this.options.jacketUrl?.(g)??null;s.setHudSongInfo({jacketUrl,jacketImage:null,title:g.title')
  .replace(ready,`this.playerChart=a;
   if(jacketUrl){
    const image=new Image();
    image.crossOrigin="anonymous";
    image.onload=()=>{if(!this.destroyed&&this.playerChart===a)s.setHudSongInfo({jacketImage:image})};
    image.src=jacketUrl;
   }
   this.say("preview"`)
  .replace(compact,compact+'flex-basis:100%;')
  .replace(narrow,'.viewer[data-narrow] .seek{min-width:0}'+narrow)));
}

export async function chartViewerRelease(publicDir){
 const {commit,files}=await readViewerFiles(vendorDir);
 if(commit==='c6f96f7')adaptViewer(files);
 const pinned=Object.fromEntries([...files].map(([name,bytes])=>[name,sha(bytes)]));
 const folder='viewer-'+sha(JSON.stringify(pinned)).slice(0,16);
 if(publicDir)await writeViewerFiles(path.join(publicDir,'chart-kit',folder),files);
 return {commit,folder,pinned};
}
