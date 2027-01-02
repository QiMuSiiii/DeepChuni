import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chartViewerRelease} from '../src/chart-kit-assets.mjs';
import {dropCommentLines,fittedTableSource} from '../src/client-compaction.mjs';
const root=new URL('../',import.meta.url);
const readSrcFile=name=>readFile(new URL('src/'+name,root),'utf8').then(s=>s.replace(/\r\n/g,'\n'));
// src/domain.js carries the catalog release schedule from src/releases.json (single data source).
const releasesJson=JSON.stringify(JSON.parse(await readSrcFile('releases.json')));
const RELEASES_MARKER='/*@releases.json*/{releases:[]}';
const {pinned,...viewer}=await chartViewerRelease();
const readSrc=async name=>{
 const text=await readSrcFile(name);
 if(name==='chart-kit-viewer.js'||name==='chart-kit-server.js'){
  const {modules,...preview}=JSON.parse(await readSrcFile('chart-preview.json'));
  const config=name==='chart-kit-server.js'?{...preview,modules,viewer,pinned}:{...preview,viewer};
  return text.replace('/*@chart-we-map*/{}',JSON.stringify(JSON.parse(await readSrcFile('chart-we-map.json'))))
   .replace('/*@chart-preview*/{}',JSON.stringify(config));
 }
 if(name!=='domain.js')return text;
 if(!text.includes(RELEASES_MARKER))throw new Error('src/domain.js is missing the releases.json marker');
 return text.replace(RELEASES_MARKER,releasesJson);
};
let page=await readSrc('page.html');
const cssFiles=[
 'base.css','progress.css','xverse.css','pearl.css','record.css','footer.css','features.css','refactor.css',
 'player-polish.css','upgrade16.css','upgrade17.css','upgrade18.css','upgrade22.css','evolution.css',
 'avatars.css','progress-motion.css','theory.css','possession.css','interface67.css','interface68.css',
 'interface69.css','interface70.css','interface71.css','social100.css','rich-text.css','interface76.css','interface79.css',
 'interface80.css','interface81.css','interface82.css','interface83.css','interface84.css','interface85.css',
 'interface86.css','interface87.css','interface88.css','interface89.css','interface90.css','interface91.css',
 'interface93.css','interface95.css','interface96.css','interface99.css','social101.css','performance101.css',
 'interface102.css','performance104.css','features105.css','features107.css','design-system114.css','overhaul139.css','arcade-hud141.css',
 'unslop155.css','core-polish198.css','polish164.css','theme-xvx203.css','field-visibility.css','penguin-dressup244.css','todo264.css','ui-system.css'
];
const splitCssMap198={
 handcam:['handcam.css','handcam-media.css'],
 'annual-report':'annual-report.css',
 'plate-progress':'plate-progress.css',
 'collectibles-fx':'collectibles-fx.css',
 'activity-hub':'activity-hub.css',
 teams:'teams.css',
 challenges:'challenges.css',
 'constant-change':'constant-change.css',
 luminous:'theme-luminous142.css',
 sun:'theme-sun142.css',
 new:'theme-new142.css',
 crystal:'theme-crystal142.css',
 amazon:'theme-amazon142.css',
 star:'theme-star142.css',
 air:'theme-air164.css',
 origin:'theme-origin164.css',
 clean:'clean-ui174.css',
 arcade:'arcade-hud151.css',
 mp:'mp-rooms189.css',
 encyclopedia:'encyclopedia158.css',
 pcm:'profile-card-maker.css',
 ch143:'constant-history143.css',
 stories:'story-archive.css'
};
const compactCss198=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*\n\s*/g,'\n').replace(/\n{2,}/g,'\n').trim();
const CSS_LAYER_ORDER='@layer boot,field-visibility,mobile-filter-underlay,chart-history-credit,legacy,tokens,base,components,themes,utilities;';
const wrapLegacyCssLayer=src=>{
 const s=compactCss198(src);
 if(!s)return '';
 const out=[];
 let segStart=0,depth=0,str=null,esc=false;
 const pushLegacy=chunk=>{
  const t=chunk.trim();
  if(!t)return;
  if(/(?:^|[\s};])@(?:charset|import)\b/i.test(t))throw new Error('Legacy CSS cannot contain top-level @charset or @import inside @layer legacy');
  out.push('@layer legacy{\n'+t+'\n}');
 };
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(str){if(esc)esc=false;else if(c==='\\')esc=true;else if(c===str)str=null;continue;}
  if(c==='"'||c==="'"){str=c;continue;}
  if(depth===0&&c==='@'&&s.startsWith('@layer',i)&&(i===0||/[\s};]/.test(s[i-1]))&&/[\s{]/.test(s[i+6]||'')){
   pushLegacy(s.slice(segStart,i));
   let j=i+6,ld=0,lstr=null,lesc=false,inBlock=false;
   for(;j<s.length;j++){
    const ch=s[j];
    if(lstr){if(lesc)lesc=false;else if(ch==='\\')lesc=true;else if(ch===lstr)lstr=null;continue;}
    if(ch==='"'||ch==="'"){lstr=ch;continue;}
    if(ch==='{'){ld++;inBlock=true;}
    else if(ch==='}'){ld--;if(inBlock&&ld===0){j++;break;}}
    else if(ch===';'&&!inBlock){j++;break;}
   }
   out.push(s.slice(i,j).trim());
   segStart=j;
   i=j-1;
   continue;
  }
  if(c==='{')depth++;
  else if(c==='}')depth--;
 }
 pushLegacy(s.slice(segStart));
 return out.join('\n');
};
const css=CSS_LAYER_ORDER+'\n'+wrapLegacyCssLayer((await Promise.all(cssFiles.map(readSrc))).join('\n'));
const splitCssBuilt198={};
const themeCssRevs={};
for(const [name,file] of Object.entries(splitCssMap198)){
 const raw=wrapLegacyCssLayer((await Promise.all([].concat(file).map(readSrc))).join('\n'));
 splitCssBuilt198[name]=raw;
 themeCssRevs[name]=createHash('sha256').update(raw).digest('hex').slice(0,16);
}
const renderRegistrySrc=await readSrc('render-registry.js');
const renderRegistryMeta=new Function(renderRegistrySrc+'\nreturn {protocolVersion:RENDER_PROTOCOL_VERSION,supportedProtocols:[...RENDER_SUPPORTED_PROTOCOLS],supportedKinds:[...RENDER_KIND_LIST]};')();
const boardArtSrc=await readSrc('board-art.js');
const shareExportSrc=await readSrc('share-export.js');
// 导出的选择与模型代码只有导出弹窗、名片工坊和 QQ 机器人渲染用到，整份随 /chunks/export.js 按需加载，不进首屏 app.js。
const levelExportSrc=await readSrc('level-export99.js');
const tools67Src=await readSrc('tools67.js');
const tools67DlgStart=tools67Src.indexOf('async function openRecommendations(');
if(tools67DlgStart<=0)throw new Error('Missing openRecommendations anchor in src/tools67.js');
const tools67Domain=tools67Src.slice(0,tools67DlgStart);
const tools67Chunk=tools67Src.slice(tools67DlgStart);
const random68Src=await readSrc('random68.js');
const random68DlgStart=random68Src.indexOf('function openRandomSet(');
if(random68DlgStart<=0)throw new Error('Missing openRandomSet anchor in src/random68.js');
const random68Domain=random68Src.slice(0,random68DlgStart);
const random68Chunk=random68Src.slice(random68DlgStart);
const csvImportSrc=await readSrc('csv-import.js');
const csvStatusStart=csvImportSrc.indexOf('function csvImportSummary(');
const csvStatusEnd=csvImportSrc.indexOf('async function importScoreCSV(',csvStatusStart);
if(csvStatusStart<=0||csvStatusEnd<=csvStatusStart)throw new Error('Missing csvImportSummary anchors in src/csv-import.js');
const csvStatusSel=csvImportSrc.slice(csvStatusStart,csvStatusEnd);
const csvImportChunk=csvImportSrc.slice(0,csvStatusStart)+csvImportSrc.slice(csvStatusEnd);
const importReviewSrc=await readSrc('import-review.js');
const importReviewBodyStart=importReviewSrc.indexOf('function compactFileImportPlayer(');
if(importReviewBodyStart<=0)throw new Error('Missing compactFileImportPlayer anchor in src/import-review.js');
const importReviewHead=importReviewSrc.slice(0,importReviewBodyStart);
const importReviewChunk=importReviewSrc.slice(importReviewBodyStart);
const fittedConstantsRaw188=(await readSrc('fitted-constants188.json')).trim();
let app=fittedTableSource(JSON.parse(fittedConstantsRaw188))+'\n'+renderRegistrySrc+'\n'+(await readSrc('domain.js'))+'\n'+await readSrc('trophies109.js')+'\n'+await readSrc('performance-domain104.js')+'\n'+await readSrc('search104.js')+'\n'+await readSrc('score-domain.js')+'\n'+await readSrc('dialog-stack.js')+'\n'+await readSrc('drag-scroll.js')+'\n'+(await readSrc('app.js'))+'\n'+(await readSrc('features.js'))+'\n'+(await readSrc('refactor-domain.js'))+'\n'+(await readSrc('insights-domain.js'))+'\n'+(await readSrc('merge-domain.js'))+'\n'+csvStatusSel+'\n'+importReviewHead+'\n'+(await readSrc('catalog-columns.js'))+'\n'+(await readSrc('refactor.js'))+'\n'+(await readSrc('theme-controller.js'))+'\n'+(await readSrc('evolution.js'))+'\n'+await readSrc('theory71.js')+'\n'+tools67Domain+'\n'+random68Domain+'\n'+await readSrc('interface67.js')+'\n'+await readSrc('score-editor.js')+'\n'+(await readSrc('avatar-domain.js'))+'\n'+(await readSrc('avatars.js'));
// A changed calculation bundle must never reuse an old script URL.
app+='\n'+await readSrc('migration73.js');
app+='\n'+await readSrc('wishes96.js');
app+='\n'+await readSrc('lxns79.js');
app+='\n'+await readSrc('performance84.js');
app+='\n'+await readSrc('performance85.js');
app+='\n'+await readSrc('interface87.js');
app+='\n'+await readSrc('motion89.js');
app+='\n'+await readSrc('character-rank112.js');
app+='\n'+await readSrc('tools91.js');
app+='\n'+await readSrc('account93.js');
app+='\n'+await readSrc('account-center.js');
app+='\n'+await readSrc('visits97.js');
app+='\n'+await readSrc('rich-text.js');
for(const file of ['social-media100.js','social-shared100.js','social100.js'])app+='\n'+await readSrc(file);
app+='\n'+await readSrc('performance101.js');
app+='\n'+await readSrc('op-contribution101.js');
app+='\n'+await readSrc('interface102.js');
app+='\n'+await readSrc('perf-cache105.js');
app+='\n'+await readSrc('source-plan.js');
app+='\n'+await readSrc('features105.js');
app+='\n'+await readSrc('features107.js');
app+='\n'+await readSrc('arcade-core151.js');
app+='\n'+await readSrc('motion-search.js');
app+='\n'+await readSrc('penguin-dressup244.js');
app+='\n'+await readSrc('chunk-loader198.js');
app+='\n'+await readSrc('clean-ui174.js');
const chunkJsDefs198={
 handcam:['handcam-source.js','handcam-materials.js','handcam-media.js','handcam-art.js','handcam.js'],
 'annual-report':['board-art.js','sticker-drag.js','annual-report.js'],
 'plate-progress':['plate-progress.js'],
 'activity-hub':['site-trophy-render.js','activity-hub.js'],
 teams:['teams.js'],
 'team-navigation':['team-navigation.js'],
 challenges:['challenges.js'],
 'constant-change':['constant-change-domain.js','constant-change.js'],
 pinyin:['vendor/pinyin-pro-3.27.0.js'],
 'creator-search':['creator-search103.js'],
 'qqbot-render':['qqbot-help-commands.js','qqbot-render150.js'],
 arcade:['chart-kit-viewer.js','chart-viewer151.js','games-chartle151.js','games-guess151.js','tierlist-bingo151.js'],
 mp:['mp-rooms189.js'],
 encyclopedia:['encyclopedia158.js'],
 stories:['story-archive139.js'],
 ch143:['constant-history143.js'],
 insights198:['growth-combined.js','growth-records.js','insights198.js'],
 'lb-settings':['leaderboard-settings.js','privacy-settings.js'],
 toolbox:['toolbox-dialog.js'],
 'trophy-picker':['trophy-picker109.js'],
 'rich-text-editor':['rich-text-editor.js']
};
const chunkJsBuilt198={};
const chunkJsRevs={};
chunkJsBuilt198.export=[boardArtSrc,shareExportSrc,levelExportSrc,await readSrc('profile-card-art.js'),await readSrc('sticker-drag.js'),await readSrc('profile-card-maker.js'),"if(typeof window.__dcHookExport107==='function')window.__dcHookExport107();\nif(typeof window.__dcHookExport198==='function')window.__dcHookExport198();"].join('\n');
chunkJsRevs.export=createHash('sha256').update(chunkJsBuilt198.export).digest('hex').slice(0,16);
chunkJsBuilt198.community='const CHUNIREC_SONG_IDS91='+await readSrc('chunirec-search91.json')+';\n'+await readSrc('community.js');
chunkJsRevs.community=createHash('sha256').update(chunkJsBuilt198.community).digest('hex').slice(0,16);
chunkJsBuilt198.tools=[tools67Chunk,random68Chunk].join('\n');
chunkJsRevs.tools=createHash('sha256').update(chunkJsBuilt198.tools).digest('hex').slice(0,16);
chunkJsBuilt198.import=[csvImportChunk,await readSrc('json-import.js'),await readSrc('play-files.js'),importReviewChunk,await readSrc('play-import.js'),await readSrc('server-assign.js'),await readSrc('manual-scores.js'),await readSrc('source-export.js')].join('\n');
chunkJsRevs.import=createHash('sha256').update(chunkJsBuilt198.import).digest('hex').slice(0,16);
for(const [name,files] of Object.entries(chunkJsDefs198)){
 const code=(await Promise.all(files.map(readSrc))).join('\n');
 chunkJsBuilt198[name]=code;
 chunkJsRevs[name]=createHash('sha256').update(code).digest('hex').slice(0,16);
}
const storyRaw139=await readSrc('chunithm-stories139.json');
const storyRevision=createHash('sha256').update(storyRaw139).digest('hex').slice(0,16);
const sdvxinRaw151=await readSrc('sdvxin-charts151.json');
const sdvxinRevision=createHash('sha256').update(sdvxinRaw151).digest('hex').slice(0,16);
const chartleRaw151=await readSrc('chartle-slices151.json');
const chartleRevision=createHash('sha256').update(chartleRaw151).digest('hex').slice(0,16);
let chartleCropsRaw152='{"version":1,"charts":{}}';
try{chartleCropsRaw152=await readSrc('chartle-crops151.json');}catch{}
const chartleCropsRevision=createHash('sha256').update(chartleCropsRaw152).digest('hex').slice(0,16);
let trophyGuideRaw158='{"v":1,"items":[]}';
try{trophyGuideRaw158=await readSrc('trophy-guide158.json');}catch{}
const trophyGuideRevision=createHash('sha256').update(trophyGuideRaw158).digest('hex').slice(0,16);
let songIntelRaw158='{"index":{"v":1,"items":[]},"chunks":{}}';
try{songIntelRaw158=await readSrc('song-intel158.json');}catch{}
const songIntelRevision=createHash('sha256').update(songIntelRaw158).digest('hex').slice(0,16);
const themeBootRaw181=await readSrc('theme-boot181.js');
const themeBootRevision=createHash('sha256').update(themeBootRaw181).digest('hex').slice(0,16);
let penguinWardrobeRaw244='{"v":244,"count":0,"items":[]}';
try{penguinWardrobeRaw244=await readSrc('penguin-wardrobe244.json');}catch{}
const penguinWardrobeRevision=createHash('sha256').update(penguinWardrobeRaw244).digest('hex').slice(0,16);
const hashRaw223=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const catalogRaw223=await readSrc('catalog-24000.json');
const deletedSongsJpRaw223=await readSrc('deleted-songs-jp.json');
const regionAvailabilityRaw223=await readSrc('region-availability164.json');
const historySnapshotsRaw223=await readSrc('history-snapshots.json');
const aliasesRaw223=await readSrc('aliases.json');
const pinyinRaw223=await readSrc('pinyin.json');
const jacketIndexRaw223=await readSrc('jacket-index.json');
const coursesRaw223=await readSrc('courses.json');
const mapsRaw223=await readSrc('maps.json');
const profileTrophiesRaw223=await readSrc('profile-trophies.json');
const trophyCatalogRaw223=await readSrc('trophy-catalog109.json');
const catalogDataHashes={
 'catalog-24000':hashRaw223(catalogRaw223),
 'deleted-songs-jp':hashRaw223(deletedSongsJpRaw223),
 'region-availability164':hashRaw223(regionAvailabilityRaw223),
 'history-snapshots':hashRaw223(historySnapshotsRaw223),
 'aliases':hashRaw223(aliasesRaw223),
 'pinyin':hashRaw223(pinyinRaw223),
 'song-intel158':songIntelRevision,
 'sdvxin-charts151':sdvxinRevision,
 'chartle-slices151':chartleRevision,
 'chartle-crops151':chartleCropsRevision,
 'trophy-guide158':trophyGuideRevision,
 'trophy-catalog109':hashRaw223(trophyCatalogRaw223),
 'profile-trophies':hashRaw223(profileTrophiesRaw223),
 'courses':hashRaw223(coursesRaw223),
 'maps':hashRaw223(mapsRaw223),
 'jacket-index':hashRaw223(jacketIndexRaw223),
 'penguin-wardrobe244':penguinWardrobeRevision
};
// `data` changes the app revision with the bundled data, so that clients check their stored copies.
app='const CLIENT_ASSET_REVS141='+JSON.stringify({data:hashRaw223(JSON.stringify(catalogDataHashes)),story:storyRevision,sdvxin:sdvxinRevision,chartle:chartleRevision,chartleCrops:chartleCropsRevision,trophyGuide:trophyGuideRevision,songIntel:songIntelRevision,themeBoot:themeBootRevision,penguinWardrobe:penguinWardrobeRevision,themeCss:themeCssRevs,chunks:chunkJsRevs})+';\n'+dropCommentLines(app);
const appRevision=createHash('sha256').update(app).digest('hex').slice(0,16);
const cssRevision=createHash('sha256').update(css).digest('hex').slice(0,16);
page=page.replace(/\/app\.js\?v=[^"\s]+/,'/app.js?v='+appRevision);
page=page.replace(/\/app\.css\?v=[^"\s]+/,'/app.css?v='+cssRevision);
page=page.replace(/\/theme-boot\.js\?v=[^"\s]+/,'/theme-boot.js?v='+themeBootRevision);
const release=JSON.parse(await readFile(new URL('VERSION.json',root),'utf8'));
const buildInfo={...release,appRevision,cssRevision,themeBootRevision,themeCssRevs,chunkJsRevs,storyRevision,sdvxinRevision,chartleRevision,chartleCropsRevision,trophyGuideRevision,songIntelRevision,penguinWardrobeRevision,catalogDataHashes,interfaceRevision:createHash('sha256').update(page).digest('hex').slice(0,16)};
const jacketThumbs90=JSON.parse(await readSrc('jacket-thumbs90.json'));
const themeManifest=JSON.parse(await readSrc('theme-assets.json'));
const theme={};for(const [key,item] of Object.entries(themeManifest)){theme[key]={type:item.type,b64:(await readFile(new URL('src/assets/'+item.file,root))).toString('base64')}}
let profileAssets={};try{profileAssets=JSON.parse(await readSrc('profile-assets.json'));}catch{}
for(const [key,item]of Object.entries(profileAssets.assets||{})){theme[key]={type:item.type,b64:(await readFile(new URL('src/assets/'+item.file,root))).toString('base64')};}
for(const [key,item]of Object.entries(profileAssets.characterFrames||{})){theme['profile-character-'+key]={type:item.type,b64:(await readFile(new URL('src/assets/'+item.file,root))).toString('base64')};}
const mathSource=await readSrc('app.js');
const serverMath=mathSource.slice(mathSource.indexOf('function sumOP('),mathSource.indexOf('const RATING_TIERS='));
const trophies=JSON.parse(await readSrc('profile-trophies.json'));
const snapshot=JSON.parse(await readSrc('catalog-24000.json'));
const runtimeAssets=JSON.parse(await readSrc('runtime-assets.json'));
// Build lean Chromium render bundle & auto-calculate deterministic renderRevision from actual outputs + render-node service files.
const renderAppCore=mathSource.slice(0,mathSource.indexOf("$('#bindBtn').onclick="));
const features107Src=await readSrc('features107.js');
const features107Cut=features107Src.indexOf('function renderComboQueryPanel107()');
const features107ShareStart=features107Src.indexOf('function installComboShareSelection107(){');
const features107ShareEnd=features107Src.indexOf('// PART 4: Map Rewards',features107ShareStart);
if(features107Cut<=0||features107ShareStart<=0||features107ShareEnd<=features107ShareStart)throw new Error('Missing combo/shareExportSelection anchors in src/features107.js');
const renderCombo107=features107Src.slice(0,features107Cut)+'\n'+features107Src.slice(features107ShareStart,features107ShareEnd)+'\nwindow.DeepChuni107={getDeletedRows:getDeletedRows107,parseComboCommand:parseComboCommand107,setComboLimit:n=>{const v=Number(n);if(Number.isInteger(v)&&v>=1&&v<=200)comboState107.limit=v;},computeComboB50Rows:computeComboB50Rows107,isComboActive:isComboActive107,comboSummaryLabel:comboSummaryLabel107,isOneJusticeAJ:isOneJusticeAJ108,resetCombo:resetComboState107};\n})();';
const renderFontsCss=compactCss198(await readSrc('render-fonts.css'));
const renderFontsRev=createHash('sha256').update(renderFontsCss).digest('hex').slice(0,16);
const renderBundle=[
 'const FITTED_CONSTANTS188={v:221,m:{},src:{}};',
 renderRegistrySrc,
 await readSrc('domain.js'),
 // Website-only categories do not participate in the standalone game renderer.
 (await readSrc('trophies109.js')).replace(/^ *\/\*@site-only\*\/.*\n/gm,''),
 await readSrc('performance-domain104.js'),
 await readSrc('creator-search103.js'),
 await readSrc('score-domain.js'),
 renderAppCore,
 await readSrc('refactor-domain.js'),
 await readSrc('avatar-domain.js'),
 await readSrc('theme-controller.js'),
 await readSrc('render-runtime-shim.js'),
 boardArtSrc,
 await readSrc('share-export.js'),
 await readSrc('level-export99.js'),
 await readSrc('profile-card-art.js'),
 renderCombo107,
 await readSrc('site-trophy-render.js'),
 await readSrc('qqbot-help-commands.js'),
 await readSrc('qqbot-render150.js')
].join('\n');
const renderBundleRev=createHash('sha256').update(renderBundle).digest('hex').slice(0,16);
const renderShell=(await readSrc('render-shell.html'))
 .replace('__RENDER_FONTS_REV__',renderFontsRev)
 .replace('__RENDER_BUNDLE_REV__',renderBundleRev);
const renderStaticAssets=new Map();
const renderStaticManifest={theme:{},asset:{}};
for(const [k,item] of Object.entries(theme)){
 const buf=Buffer.from(item.b64,'base64');
 const sha=createHash('sha256').update(buf).digest('hex');
 renderStaticManifest.theme[k]={type:item.type,file:sha,bytes:buf.byteLength};
 if(!renderStaticAssets.has(sha))renderStaticAssets.set(sha,buf);
}
for(const [k,item] of Object.entries(runtimeAssets)){
 if(!item?.b64||String(item.type||'').startsWith('application/json')||String(item.type||'').startsWith('text/'))continue;
 const buf=Buffer.from(item.b64,'base64');
 const sha=createHash('sha256').update(buf).digest('hex');
 renderStaticManifest.asset[k]={type:item.type,file:sha,bytes:buf.byteLength};
 if(!renderStaticAssets.has(sha))renderStaticAssets.set(sha,buf);
}
const renderStaticManifestJson=JSON.stringify(renderStaticManifest,null,2)+'\n';
const renderServiceHash=createHash('sha256');
try{
 const svcEntries=(await readdir(new URL('services/render-node/',root),{withFileTypes:true}))
  .filter(e=>e.isFile()&&(/^(?:Dockerfile(?:\.[a-z0-9_-]+)?|package(?:-lock)?\.json)$/.test(e.name)||e.name.endsWith('.mjs')))
  .map(e=>e.name)
  .sort();
 for(const name of svcEntries){
  const raw=(await readFile(new URL('services/render-node/'+name,root),'utf8')).replace(/\r\n/g,'\n');
  renderServiceHash.update(name+'\n'+raw+'\n');
 }
}catch{}
const renderServiceRev=renderServiceHash.digest('hex').slice(0,16);
const renderStaticRev=createHash('sha256').update(renderStaticManifestJson).digest('hex').slice(0,16);
const renderRevision=createHash('sha256')
 .update([
  'bundle:'+renderBundleRev,
  'shell:'+createHash('sha256').update(renderShell).digest('hex').slice(0,16),
  'fonts:'+renderFontsRev,
  'static:'+renderStaticRev,
  'service:'+renderServiceRev
 ].join('|'))
 .digest('hex')
 .slice(0,16);
buildInfo.renderRevision=renderRevision;
buildInfo.renderBundleRevision=renderBundleRev;
buildInfo.renderStaticRevision=renderStaticRev;
buildInfo.renderServiceRevision=renderServiceRev;
buildInfo.renderProtocolVersion=renderRegistryMeta.protocolVersion;
buildInfo.renderSupportedProtocols=renderRegistryMeta.supportedProtocols;
buildInfo.renderSupportedKinds=renderRegistryMeta.supportedKinds;
const storyBundle139=JSON.parse(storyRaw139);
runtimeAssets['chunithm-story-index']={type:'application/json; charset=utf-8',b64:Buffer.from(JSON.stringify(storyBundle139.index)).toString('base64')};
for(const [shardKey,shardObj] of Object.entries(storyBundle139.shards||{})){
 runtimeAssets['chunithm-stories-'+shardKey]={type:'application/json; charset=utf-8',b64:Buffer.from(JSON.stringify(shardObj)).toString('base64')};
}
runtimeAssets['sdvxin-charts151']={type:'application/json; charset=utf-8',b64:Buffer.from(sdvxinRaw151).toString('base64')};
runtimeAssets['chartle-slices151']={type:'application/json; charset=utf-8',b64:Buffer.from(chartleRaw151).toString('base64')};
runtimeAssets['chartle-crops151']={type:'application/json; charset=utf-8',b64:Buffer.from(chartleCropsRaw152).toString('base64')};
runtimeAssets['trophy-guide158']={type:'application/json; charset=utf-8',b64:Buffer.from(trophyGuideRaw158).toString('base64')};
runtimeAssets['penguin-wardrobe244']={type:'application/json; charset=utf-8',b64:Buffer.from(penguinWardrobeRaw244).toString('base64')};
runtimeAssets['theme-boot181']={type:'text/javascript; charset=utf-8',b64:Buffer.from(themeBootRaw181).toString('base64')};
runtimeAssets['open-api-docs-js']={type:'text/javascript; charset=utf-8',b64:Buffer.from(await readSrc('open-api-docs228.js')).toString('base64')};
runtimeAssets['direct-sync-docs-js']={type:'text/javascript; charset=utf-8',b64:Buffer.from(await readSrc('direct-sync-docs231.js')).toString('base64')};
for(const [name,raw] of Object.entries(splitCssBuilt198)){
 runtimeAssets['theme-css-'+name]={type:'text/css; charset=utf-8',b64:Buffer.from(raw).toString('base64')};
}
for(const [name,code] of Object.entries(chunkJsBuilt198)){
 runtimeAssets['chunk-js-'+name]={type:'text/javascript; charset=utf-8',b64:Buffer.from(code).toString('base64')};
}
const songIntelBundle158=JSON.parse(songIntelRaw158);
runtimeAssets['song-intel-index158']={type:'application/json; charset=utf-8',b64:Buffer.from(JSON.stringify(songIntelBundle158.index||{v:1,items:[]})).toString('base64')};
for(const [chunkKey,chunkObj] of Object.entries(songIntelBundle158.chunks||{})){
 runtimeAssets['song-intel-chunk158-'+chunkKey]={type:'application/json; charset=utf-8',b64:Buffer.from(JSON.stringify(chunkObj)).toString('base64')};
}
const coursesData=JSON.parse(await readSrc('courses.json'));
const deletedSongsJpData=JSON.parse(await readSrc('deleted-songs-jp.json'));
const regionAvailability164=JSON.parse(await readSrc('region-availability164.json'));
const mapsData=JSON.parse(await readSrc('maps.json'));
// Keep MuniPlay's original module isolated from the concatenated Worker.
const keyModule=await readSrc('vendor/key-endpoint.js');
const keyBody=keyModule.replace(/export\s*\{\s*(\w+) as createRateLimiter,\s*(\w+) as handleKeyRequest\s*\};?\s*$/, 'return {createRateLimiter:$1,handleKeyRequest:$2};');
if(keyBody===keyModule)throw Error('Unexpected MuniPlay key module exports');
const chartKeyModule='const chartKeys=(()=>{'+keyBody+'})();\n';
const worker='const BUILD_INFO='+JSON.stringify(buildInfo)+';\nconst HTML='+JSON.stringify(page)+';\nconst APP='+JSON.stringify(app)+';\nconst CSS='+JSON.stringify(css)+';\nconst RENDER_FONTS_CSS='+JSON.stringify(renderFontsCss)+';\nconst THEME_ASSETS='+JSON.stringify(theme)+';\nlet CATALOG='+JSON.stringify(snapshot)+';\nconst ASSETS='+JSON.stringify(runtimeAssets)+';\nlet COURSES_DATA='+JSON.stringify(coursesData)+';\nlet DELETED_SONGS_JP='+JSON.stringify(deletedSongsJpData)+';\nlet REGION_AVAILABILITY164='+JSON.stringify(regionAvailability164)+';\nlet MAPS_DATA='+JSON.stringify(mapsData)+';\nlet PROFILE_TROPHIES='+JSON.stringify(trophies)+';\nconst FITTED_CONSTANTS188='+fittedConstantsRaw188+';\nlet PINYIN='+pinyinRaw223+';\nlet BUILTIN_ALIASES='+aliasesRaw223+';\nconst CHUNIREC_SNAPSHOT='+await readSrc('chunirec-snapshot.json')+';\nlet HISTORY_SNAPSHOTS='+historySnapshotsRaw223+';\nlet JACKET_INDEX='+JSON.stringify(JSON.parse(jacketIndexRaw223))+';\nconst JACKET_THUMBS90='+JSON.stringify(jacketThumbs90)+';\nconst FISH_CHART_INDEX='+await readSrc('fish-chart-index.json')+';\nconst AVATAR_CATALOG='+await readSrc('avatar-catalog.json')+';\nlet OWNED_TROPHY_CATALOG109='+trophyCatalogRaw223+';\nconst CHUNISUPPORT_MAP='+await readSrc('chunisupport-map.json')+';\nconst CHUNISUPPORT_SNAPSHOT='+await readSrc('chunisupport-snapshot.json')+';\nconst CHUNISUPPORT_EXTRA221='+await readSrc('chunisupport-extra221.json')+';\nconst FITTED_DELETED_FROZEN221='+await readSrc('fitted-deleted-frozen221.json')+';\n'+renderRegistrySrc+'\n'+await readSrc('render-client.js')+'\n'+await readSrc('r2-catalog223.js')+'\n'+await readSrc('avatar-server.js')+'\n'+await readSrc('score-domain.js')+'\n'+await readSrc('score-server.js')+'\n'+await readSrc('server-view-server.js')+'\n'+await readSrc('fish-records77.js')+'\n'+await readSrc('fish-oauth77.js')+'\n'+await readSrc('wishes-server.js')+'\n'+serverMath+'\n'+await readSrc('domain.js')+'\n'+await readSrc('playlog-server.js')+'\n'+await readSrc('play-history-server.js')+'\n'+await readSrc('growth-history-server.js')+'\n'+await readSrc('lxns79-server.js')+'\n'+await readSrc('growth79-server.js')+'\n'+await readSrc('read-cache99.js')+'\n'+await readSrc('rich-text.js')+'\n'+await readSrc('social100-server.js')+'\n'+await readSrc('trophies109.js')+'\n'+await readSrc('trophy-server109.js')+'\n'+await readSrc('user-collections-server.js')+'\n'+await readSrc('community-server109.js')+'\n'+await readSrc('chunisupport-refresh130.js')+'\n'+await readSrc('fitted-model221.js')+'\n'+await readSrc('fitted-refresh221.js')+'\n'+await readSrc('creator-search103.js')+'\n'+await readSrc('telemetry222.js')+'\n'+await readSrc('alias-audit222.js')+'\n'+await readSrc('qqbot-help-commands.js')+'\n'+await readSrc('qqbot132.js')+'\n'+await readSrc('qqbot-v231.js')+'\n'+await readSrc('qqbot149.js')+'\n'+await readSrc('partner-api.js')+'\n'+await readSrc('mp-rooms189-server.js')+'\n'+await readSrc('constant-history143-server.js')+'\n'+await readSrc('direct-sync224.js')+'\n'+await readSrc('rinnet-server.js')+'\n'+await readSrc('annual231.js')+'\n'+await readSrc('open-api228.js')+'\n'+await readSrc('dev-handoff-server.js')+'\n'+await readSrc('catalog-columns.js')+'\n'+await readSrc('collectibles-server.js')+'\n'+await readSrc('challenges-server.js')+'\n'+await readSrc('team-activity-rules.js')+'\n'+await readSrc('teams-server.js')+'\n'+await readSrc('motion-labels-server.js')+'\n'+chartKeyModule+await readSrc('chart-kit-server.js')+'\n'+await readSrc('server.js');
await mkdir(new URL('worker/',root),{recursive:true});
await writeFile(new URL('worker/index.js',root),worker);
await writeFile(new URL('build-info.json',root),JSON.stringify(buildInfo,null,2)+'\n');
const renderBuildInfo={
 version:release.version,
 date:release.date,
 renderRevision,
 renderBundleRevision:renderBundleRev,
 renderStaticRevision:renderStaticRev,
 renderServiceRevision:renderServiceRev,
 protocolVersion:renderRegistryMeta.protocolVersion,
 supportedProtocols:renderRegistryMeta.supportedProtocols,
 supportedKinds:renderRegistryMeta.supportedKinds,
 staticAssetCount:renderStaticAssets.size
};
await mkdir(new URL('dist/render/app/',root),{recursive:true});
await mkdir(new URL('dist/render/static-assets/',root),{recursive:true});
await writeFile(new URL('dist/render/app/render-bundle.js',root),renderBundle);
await writeFile(new URL('dist/render/app/render-shell.html',root),renderShell);
await writeFile(new URL('dist/render/app/render-fonts.css',root),renderFontsCss);
await writeFile(new URL('dist/render/app/static-manifest.json',root),renderStaticManifestJson);
await writeFile(new URL('dist/render/app/render-build-info.json',root),JSON.stringify(renderBuildInfo,null,2)+'\n');
for(const [sha,buf] of renderStaticAssets){
 await writeFile(new URL('dist/render/static-assets/'+sha,root),buf);
}
