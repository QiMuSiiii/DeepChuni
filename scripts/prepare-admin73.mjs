import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
const parts={};for(const [key,file]of Object.entries({ADMIN_HTML:'html',ADMIN_CSS:'css',ADMIN_JS:'js'}))parts[key]=await fs.readFile('src/admin73.'+file,'utf8');
const release=JSON.parse(await fs.readFile('VERSION.json','utf8'));
parts.ADMIN_HTML=parts.ADMIN_HTML.replace(/管理控制台 · v\d+/,'管理控制台 · '+release.version).replace('<button data-view="feedback"','<button data-view="announcements">公告管理</button><button data-view="feedback"');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/social100.css','utf8');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/rich-text.css','utf8');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/social101.css','utf8');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/collectibles-fx.css','utf8');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/admin-collectibles.css','utf8');
parts.ADMIN_CSS+='\n'+await fs.readFile('src/admin-challenges.css','utf8');
parts.ADMIN_JS=(await fs.readFile('src/rich-text.js','utf8'))+'\n'+await fs.readFile('src/rich-text-editor.js','utf8')+'\n'+(await fs.readFile('src/social-media100.js','utf8'))+'\n'+await fs.readFile('src/social-shared100.js','utf8')+'\n'+parts.ADMIN_JS+'\n'+await fs.readFile('src/admin-ops222.js','utf8')+'\n'+await fs.readFile('src/site-trophy-render.js','utf8')+'\n'+await fs.readFile('src/admin-collectibles.js','utf8')+'\n'+await fs.readFile('src/admin-challenges.js','utf8')+'\n'+await fs.readFile('src/admin-social100.js','utf8');
await fs.writeFile('deploy/cloudflare/admin-assets.mjs',Object.entries(parts).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';').join('\n'));
await fs.writeFile('deploy/cloudflare/admin-score-domain.mjs',(await fs.readFile('src/score-domain.js','utf8'))+'\nexport {applyScoreOverrides};\n');
const names={};const histories=JSON.parse(await fs.readFile('src/history-snapshots.json','utf8'));
for(const record of Object.values(histories)){const data=JSON.parse(gunzipSync(Buffer.from(record.gzip,'base64')));for(const s of data.songs)names[s.id]=s.title||s.name;}
await fs.writeFile('deploy/cloudflare/admin-song-names.mjs','export const ADMIN_SONG_NAMES='+JSON.stringify(names)+';\n');
