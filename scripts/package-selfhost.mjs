import {copyJacketAssets90} from './jacket-assets90.mjs';
import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
await copyFile(new URL('worker/index.js',root),new URL('deploy/standalone/app.mjs',root));
const release=JSON.parse(await readFile(new URL('VERSION.json',root),'utf8'));
for(const name of ['CHANGELOG.md','build-info.json']){
  if(existsSync(new URL(name,root)))await copyFile(new URL(name,root),new URL('deploy/standalone/'+name,root));
}
for(const [name,archiveSub] of [
  ['UPDATE_LOG_'+release.version+'.md','docs/archive/update-logs/'],
  ['HANDOVER_'+release.version+'.md','docs/archive/handovers/']
]){
  const src=existsSync(new URL(name,root))?new URL(name,root):new URL(archiveSub+name,root);
  if(existsSync(src))await copyFile(src,new URL('deploy/standalone/'+name,root));
}
for(const name of ['STANDALONE_'+release.version+'.md','WORKBUDDY_UPDATE_'+release.version+'.md']){
  if(existsSync(new URL('docs/deployment/'+name,root)))await copyFile(new URL('docs/deployment/'+name,root),new URL('deploy/standalone/'+name,root));
}
// Source information accompanies the compiled, self-contained server.
await copyFile(new URL('docs/art-sources.md',root),new URL('deploy/standalone/ART-SOURCES.md',root));
if (existsSync(new URL('src/admin.mjs', root))) {
  await copyFile(new URL('src/admin.mjs', root), new URL('deploy/standalone/admin.mjs', root));
}
console.log('Standalone Node/HTTPS deployment directory prepared.');
await copyFile(new URL('scripts/social-bucket100.mjs',root),new URL('deploy/standalone/social-bucket100.mjs',root));

await writeFile(new URL('deploy/standalone/db.mjs',root),(await readFile(new URL('scripts/local-db.mjs',root),'utf8')).replaceAll("../drizzle/","./drizzle/"));
const {cp}=await import('node:fs/promises');await cp(new URL('drizzle/',root),new URL('deploy/standalone/drizzle/',root),{recursive:true,filter:src=>!/[\\/]d1-applied([\\/]|$)/.test(src)});

// The admin bundles are generated (not tracked): build them here so `npm run build && npm run package:selfhost`
// works on a fresh clone without build:cloudflare.
await import('./prepare-admin73.mjs');
for(const name of ['admin-console.mjs','admin-assets.mjs','admin-score-domain.mjs','admin-song-names.mjs'])await copyFile(new URL('deploy/cloudflare/'+name,root),new URL('deploy/standalone/'+name,root));

await copyFile(new URL('scripts/jacket-assets90.mjs',root),new URL('deploy/standalone/jacket-assets90.mjs',root));
await copyJacketAssets90(JSON.parse(await readFile(new URL('src/jacket-thumbs90.json',root),'utf8')),new URL('src/assets/jackets90/',root),new URL('deploy/standalone/public/_jackets/',root));
