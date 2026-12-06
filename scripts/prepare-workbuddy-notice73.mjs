import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..'),file='C:/Users/Cheems/WorkBuddy/2026-10-25-13-46-29/app.mjs',out=path.join(root,'.work/workbuddy73');await fs.mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),before=await fs.readFile(file);let code=before.toString();
const constants={};for(const name of ['HTML','APP','BUILD_INFO']){const re=new RegExp('(^|\\n)const '+name+'=(.*);(?=\\r?\\n)');const m=code.match(re);if(!m)throw Error('Missing '+name);constants[name]={value:JSON.parse(m[2]),re};}
if(constants.APP.value.includes('mountLegacyMigration'))throw Error('Migration patch is already present; inspect before replacing');
const app=constants.APP.value+'\n'+await fs.readFile(path.join(root,'src/migration73.js'),'utf8'),appRevision=sha(app).slice(0,16),html=constants.HTML.value.replace(/\/app\.js\?v=[^"\s]+/,'/app.js?v='+appRevision),info={...constants.BUILD_INFO.value,appRevision,interfaceRevision:sha(html).slice(0,16),deploymentPatch:'migration73'};
for(const [name,value]of Object.entries({APP:app,HTML:html,BUILD_INFO:info}))code=code.replace(constants[name].re,(_,prefix)=>prefix+'const '+name+'='+JSON.stringify(value)+';');
// Only these three constants change; the old server, database and all business code stay intact.
const strip=s=>s.replace(/(^|\n)const (HTML|APP|BUILD_INFO)=.*;(?=\r?\n)/g,'$1const $2=REMOVED;');if(strip(code)!==strip(before.toString()))throw Error('Unexpected business-code change');
await fs.writeFile(path.join(out,'original-app.mjs'),before);await fs.writeFile(path.join(out,'app.mjs'),code);
const report={source:file,originalSHA256:sha(before),patchedSHA256:sha(code),originalBuild:constants.BUILD_INFO.value,patchedBuild:info,onlyConstantsChanged:['APP','HTML','BUILD_INFO'],sourceDirectoryModified:false};await fs.writeFile(path.join(out,'patch-verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
