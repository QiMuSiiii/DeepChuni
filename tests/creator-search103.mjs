import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';
import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
import {createHash} from 'node:crypto';
const read=path=>fs.readFile('src/'+path,'utf8');
const app=await read('app.js'),features=await read('features.js');
const context=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]}});
vm.runInContext((await read('vendor/pinyin-pro-3.27.0.js'))+'\n'+await read('domain.js')+'\n'+await read('creator-search103.js')+'\n'+pageScripts(['app.js'])+'\n'+features.replace(/\ninit\(\);\s*$/,'')+'\nconst CHUNIREC_SONG_IDS91={};\n'+await read('community.js'),context);
const run=code=>vm.runInContext(code,context);
run(`var master103={id:701,level_index:3,title:'Fixture',artist:'sasakure. UK x DECO*27',note_designer:'ロシェ＠ペンギン supported by ぴちネコ'};
 var expert103={...master103,level_index:2,note_designer:'譜面-100号'};
 var ultimate103={...master103,level_index:4,note_designer:'サイバーじゃこレモン'};
 var tj103={id:702,level_index:3,title:'Another Fixture',artist:'TJ.hangneil + Atomic Sphere feat.Annabel',note_designer:'Techno Kitchen'};`);
for(const q of ['sskr','SSKR','sasakureuk','sasakure. UK','曲师:sskr','artist:sskr','企鹅','企鵝','谱师：企鹅','桃子猫','桃子貓','taozimao','pichineko'])assert.equal(run(`searchMatch(master103,${JSON.stringify(q)})`),true,q);
for(const q of ['企鹅','桃子猫','柠檬','谱师:企鹅'])assert.equal(run(`searchMatch(expert103,${JSON.stringify(q)})`),false,'same song difficulty must not inherit '+q);
for(const q of ['柠檬','檸檬','ningmeng','谱师:柠檬','じゃこレモン'])assert.equal(run(`searchMatch(ultimate103,${JSON.stringify(q)})`),true,q);
for(const q of ['天津红牛','天津紅牛','tianjinhongniu','TJ.hangneil','曲师:天津红牛'])assert.equal(run(`searchMatch(tj103,${JSON.stringify(q)})`),true,q);
for(const q of ['sskr','sasakure.UK','曲师:sskr'])assert.equal(run(`searchMatch(tj103,${JSON.stringify(q)})`),true,'sasakure.UK <-> TJ.hangneil bidirectional: '+q);
for(const q of ['天津红牛','TJ.hangneil','曲师:天津红牛'])assert.equal(run(`searchMatch(master103,${JSON.stringify(q)})`),true,'TJ.hangneil <-> sasakure.UK bidirectional: '+q);
assert.equal(run("searchMatch({...master103,artist:'Other',note_designer:'Other'},'sskr')"),false,'metadata changes must invalidate the index');
assert.equal(run("searchMatch({...master103,title:'企鹅',note_designer:'Other'},'谱师:企鹅')"),false,'scoped credit search cannot match the title');
assert.equal(run("searchMatch({...master103,note_designer:'Other'},'谱师:')"),false);
run("aliasIndex.set(701,['别名测试']);pinyinData[701]=['fixture pinyin'];searchIndex.clear();");
for(const q of ['fixture','701','别名测试','fixturepinyin'])assert.equal(run(`searchMatch(master103,${JSON.stringify(q)})`),true,q);
run(`catalog={songs:[{id:701,title:'Fixture',artist:master103.artist,difficulties:[{difficulty:3,note_designer:master103.note_designer},{difficulty:2,note_designer:expert103.note_designer}]}]};var publicMaster103={id:'hash-only',title:'Fixture',reading:'',difficulty:3};var publicExpert103={...publicMaster103,difficulty:2};`);
assert.equal(run("chunirecSearchMatch91(publicMaster103,'企鹅')"),true);
assert.equal(run("chunirecSearchMatch91(publicExpert103,'企鹅')"),false);
assert.equal(run("chunirecSearchMatch91(publicMaster103,'曲师:sskr')"),true);
assert.equal(run("chunirecSearchMatch91(publicMaster103,'谱师:桃子猫')"),true);
run("catalog={songs:[...catalog.songs,{id:703,title:'Fixture',artist:'Unknown artist',difficulties:[{difficulty:3,note_designer:'Other designer'}]}]};");
assert.equal(run("chunirecSearchMatch91(publicMaster103,'企鹅')"),false,'ambiguous title IDs cannot invent creator metadata');
assert.equal(run("chunirecSearchMatch91(publicMaster103,'sskr')"),false);
const native=JSON.parse(await read('catalog-24000.json'));context.native=native;
const counts=run(`Object.fromEntries(['sskr','天津红牛','桃子猫','企鹅','柠檬'].map(q=>[q,chartsForCatalog(native).filter(r=>searchMatch(r,q)).length]))`);
for(const n of Object.values(counts))assert.ok(n>0);assert.ok(counts['企鹅']>50);
// v143 comprehensive positive, negative & performance assertions on real catalog
const v143Report=run(`(()=>{
 const all=chartsForCatalog(native);
 const byDesigner=q=>all.filter(r=>searchMatch(r,'谱师:'+q));
 const byArtist=q=>all.filter(r=>searchMatch(r,'曲师:'+q));
 const lemonCharts=byDesigner('柠檬');
 const peachCharts=byDesigner('桃子猫');
 const jackCharts=byDesigner('Jack');
 const takanashiCharts=byDesigner('小鸟游');
 const d100Charts=byDesigner('100号');
 const onokenCharts=byArtist('onoken');
 const oguniCharts=byArtist('大国奏音');
 const camelliaCharts=byArtist('山茶花');
 const xiCharts=byArtist('xi');
 const wacCharts=byArtist('wac');
 const iceCharts=byArtist('ice');
 const mitsuCharts=byArtist('光吉猛修');
 const sskrCharts=byArtist('sskr');
 const tjCharts=byArtist('天津红牛');
 // Warm performance benchmark across entire 5,700+ chart catalog
 const t0=Date.now();
 const perfHits=all.filter(r=>searchMatch(r,'谱师:柠檬')).length+all.filter(r=>searchMatch(r,'曲师:sskr')).length;
 const elapsedMs=Date.now()-t0;
 return {
  lemonCount:lemonCharts.length,
  lemonHasAcidGod:lemonCharts.some(r=>/Acid God/i.test(r.title)&&/MONSTER/i.test(r.note_designer||'')),
  peachHasMsn:peachCharts.some(r=>/MSИ-00100/i.test(r.note_designer||'')),
  peachHasRBlackjack:peachCharts.some(r=>/R-BLACKJACK/i.test(r.note_designer||'')),
  jackNoRBlackjack:!jackCharts.some(r=>/R-BLACKJACK/i.test(r.note_designer||'')),
  jackNoJackyLemon:!jackCharts.some(r=>/JACKY LEMON/i.test(r.note_designer||'')),
  takanashiHasOpHx:takanashiCharts.some(r=>/Op\\.hx/i.test(r.note_designer||'')),
  d100HasCodeFf9c:d100Charts.some(r=>/C0DE\\s*FF9C/i.test(r.note_designer||'')),
  d100NoMsn:!d100Charts.some(r=>/MSИ-00100/i.test(r.note_designer||'')),
  onokenHasOwlTree:onokenCharts.some(r=>/owl/i.test(r.artist||'')&&/tree/i.test(r.artist||'')),
  onokenNoOguni:!onokenCharts.some(r=>/大国奏音/.test(r.artist||'')&&!/onoken|owl/i.test(r.artist||'')),
  oguniNoOwlTree:!oguniCharts.some(r=>/owl/i.test(r.artist||'')&&/tree/i.test(r.artist||'')),
  camelliaHasChineseAlias:camelliaCharts.some(r=>/李\\s*龟琍椏|かめりあ|Camellia/i.test(r.artist||'')),
  xiCount:xiCharts.length,
  xiNoToxic:!xiCharts.some(r=>/TOXIC|Exitium|Dixie|MAXION/i.test(r.artist||'')&&!/\\bxi\\b/i.test(r.artist||'')),
  wacNoWacca:!wacCharts.some(r=>/WACCA/i.test(r.artist||'')&&!/\\bwac\\b/i.test(r.artist||'')),
  iceHasBrother:iceCharts.some(r=>/光吉猛修の弟/.test(r.artist||'')),
  iceNoAlice:!iceCharts.some(r=>/ALiCE/i.test(r.artist||'')&&!/\\bice\\b/i.test(r.artist||'')),
  mitsuNoBrother:!mitsuCharts.some(r=>/光吉猛修の弟/.test(r.artist||'')),
  sskrEqualsTj:sskrCharts.length===tjCharts.length&&sskrCharts.length>0,
  perfHits,
  elapsedMs
 };
})()`);
assert.ok(v143Report.lemonCount>=70,'柠檬 should match >=70 charts: '+v143Report.lemonCount);
assert.equal(v143Report.lemonHasAcidGod,true,'柠檬 -> Acid God MONSTER');
assert.equal(v143Report.peachHasMsn,true,'桃子猫 -> MSИ-00100');
assert.equal(v143Report.peachHasRBlackjack,true,'桃子猫 -> R-BLACKJACK');
assert.equal(v143Report.jackNoRBlackjack,true,'Jack must not match R-BLACKJACK');
assert.equal(v143Report.jackNoJackyLemon,true,'Jack must not match JACKY LEMON');
assert.equal(v143Report.takanashiHasOpHx,true,'小鸟游 -> Op.hx');
assert.equal(v143Report.d100HasCodeFf9c,true,'100号 -> C0DE FF9C');
assert.equal(v143Report.d100NoMsn,true,'100号 must not match MSИ-00100');
assert.equal(v143Report.onokenHasOwlTree,true,'onoken <-> owl*tree');
assert.equal(v143Report.onokenNoOguni,true,'onoken must not mix 大国奏音');
assert.equal(v143Report.oguniNoOwlTree,true,'大国奏音 must not mix owl*tree');
assert.equal(v143Report.camelliaHasChineseAlias,true,'山茶花 -> Camellia / 李 龟琍椏');
assert.ok(v143Report.xiCount>0&&v143Report.xiNoToxic,'xi must match xi without TOXIC/Exitium/Dixie/MAXION');
assert.equal(v143Report.wacNoWacca,true,'wac must not match WACCA');
assert.equal(v143Report.iceHasBrother,true,'Ice -> 光吉猛修の弟');
assert.equal(v143Report.iceNoAlice,true,'ice must not match ALiCE');
assert.equal(v143Report.mitsuNoBrother,true,'光吉猛修 must not match 光吉猛修の弟');
assert.equal(v143Report.sskrEqualsTj,true,'sskr <-> 天津红牛 bidirectional parity');
assert.ok(v143Report.elapsedMs<200,'full catalog warm creator search fast: '+v143Report.elapsedMs+'ms');
const response=await worker.fetch(new Request('https://test.local/api/jackets/manifest'),{}),manifest=await response.json();
assert.equal(response.status,200);assert.ok(Object.keys(manifest.files).length>=1738);assert.match(response.headers.get('Cache-Control'),/public/);
for(const path of Object.values(manifest.files))assert.match(path,/^\/_jackets\/[a-f0-9]{64}\.webp$/);
const assetPath=Object.values(manifest.files)[0],env={ASSETS:jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url))};
const cover=await worker.fetch(new Request('https://test.local'+assetPath),env),coverBytes=Buffer.from(await cover.arrayBuffer());
assert.equal(cover.status,200);assert.equal(cover.headers.get('Content-Type'),'image/webp');assert.match(cover.headers.get('Cache-Control'),/immutable/);
assert.equal(createHash('sha256').update(coverBytes).digest('hex'),assetPath.split('/').at(-1).split('.')[0]);
const head=await worker.fetch(new Request('https://test.local'+assetPath,{method:'HEAD'}),env);assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
await fs.mkdir('.work/validation/v103',{recursive:true});await fs.writeFile('.work/validation/v103/creator-domain.json',JSON.stringify({status:'PASS',fixtureOnly:true,checks:['five aliases and native credits','case/fullwidth punctuation and pinyin','collaborations','difficulty-specific indexes','metadata changes','scoped fields','title alias and pinyin compatibility','public hashed IDs mapped by title and difficulty','ambiguous public metadata omitted','public static jacket manifest without DB access'],realCatalogCounts:counts,jacketManifestEntries:Object.keys(manifest.files).length},null,2)+'\n');
console.log('PASS creator-search103: '+JSON.stringify({counts,jackets:Object.keys(manifest.files).length}));
