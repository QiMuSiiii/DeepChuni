import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const src=await fs.readFile(new URL('../src/site-trophy-render.js',import.meta.url),'utf8');
const win={};
const sandbox={window:win,globalThis:win};
vm.runInNewContext(src,sandbox,{filename:'src/site-trophy-render.js'});

assert.equal(typeof win.renderSiteTrophyHtml,'function','exports window.renderSiteTrophyHtml');
assert.equal(typeof win.resolveSiteTrophySpec,'function','exports window.resolveSiteTrophySpec');

// 1. Live dev site trophy: 「黑胶首发」 (prism-first100-1) with raster assetUrl -> upgraded to bespoke vinyl pure-code SVG!
const vinyl={
 id:'prism-first100-1',
 type:'site_trophy',
 name:'黑胶首发',
 description:'【创站纪念】前 100 位注册用户 · 唱片边缘的一圈金线，从数字 100 绕到唱片中心。',
 assetUrl:'/api/collectibles/asset/f75024c7-49d1-4353-af19-478b9562b301',
 plateTone:'platina',
 fxPreset:'holo-prism',
 rarity:'epic',
 sourceTag:'event',
 fxEnabled:true
};
const vinylSpec=win.resolveSiteTrophySpec(vinyl);
assert.equal(vinylSpec.theme,'vinyl');
assert.equal(vinylSpec.editionNumber,'100');
assert.equal(vinylSpec.upgradedFromAsset,true);

const vinylHtml=win.renderSiteTrophyHtml(vinyl,{compact:false});
assert.ok(!/<img\b/i.test(vinylHtml),'vinyl site trophy outputs zero raster <img>');
assert.ok(vinylHtml.includes('dc-site-trophy is-code theme-vinyl'),'uses pure-code vinyl classes');
assert.ok(vinylHtml.includes('dc-st-vinyl-disc'),'contains spinning vinyl disc SVG');
assert.ok(vinylHtml.includes('>100<'),'renders edition numeral 100');
assert.ok(vinylHtml.includes('黑胶首发'),'renders trophy title');
assert.ok(vinylHtml.includes('dc-fx-holo-prism'),'preserves holo-prism fx class');

// 2. fxEnabled === false adds dc-st-fx-off and dc-fx-none
const vinylOffHtml=win.renderSiteTrophyHtml({...vinyl,fxEnabled:false},{compact:true,dense:true});
assert.ok(vinylOffHtml.includes('dc-st-fx-off'),'fxEnabled:false marks dc-st-fx-off');
assert.ok(vinylOffHtml.includes('dc-fx-none'),'fxEnabled:false forces dc-fx-none');
assert.ok(vinylOffHtml.includes('is-compact'),'compact flag applied');
assert.ok(vinylOffHtml.includes('dc-fx-dense'),'dense flag applied');

// 3. Unique SVG gradient IDs across consecutive renders (prevents DOM ID collisions in 3-slot stack & picker)
const vinylHtml2=win.renderSiteTrophyHtml(vinyl,{compact:false});
const ids1=new Set([...vinylHtml.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const ids2=new Set([...vinylHtml2.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
assert.ok(ids1.size>=5,'vinyl SVG defines gradient IDs');
for(const id of ids1)assert.equal(ids2.has(id),false,`SVG gradient ID must not collide across renders: ${id}`);

// 4. All archetypes & custom-image fallback (no plateTone, arbitrary admin-uploaded image)
const cases=[
 [{id:'st_img',name:'星耀课题王者',description:'【课题专属】一期完赛奖励',assetUrl:'/api/collectibles/asset/abc',plateTone:null,fxPreset:'foil-sweep',rarity:'legendary',sourceTag:'challenge_exclusive'},'course','rainbow'],
 [{id:'st_egg',name:'隐藏彩蛋大师',description:'【隐藏彩蛋】达成神秘条件',plateTone:'gold',fxPreset:'holo-prism',rarity:'epic',sourceTag:'general'},'easter','gold'],
 [{id:'st_master',name:'理论制霸者',description:'单曲理论达成',plateTone:'platina',fxPreset:'none',rarity:'rare',sourceTag:'general'},'mastery','platina'],
 [{id:'st_ev',name:'周年先行纪念',description:'限定活动',assetUrl:'/api/collectibles/asset/def',plateTone:null,fxPreset:'star-glint',rarity:'limited',sourceTag:'event'},'event','ultima'],
 [{id:'st_custom',name:'管理员自定义上传称号',description:'',assetUrl:'/api/collectibles/asset/xyz',plateTone:null,fxPreset:'gilded-bevel',rarity:'common',sourceTag:'shop'},'standard',null]
];
for(const [item,expectedTheme,expectedTone] of cases){
 const spec=win.resolveSiteTrophySpec(item);
 assert.equal(spec.theme,expectedTheme,`theme mismatch for ${item.name}`);
 if(expectedTone)assert.equal(spec.tone,expectedTone,`tone mismatch for ${item.name}`);
 const out=win.renderSiteTrophyHtml(item,{compact:false});
 assert.ok(!/<img\b/i.test(out),`no raster <img> for ${item.name}`);
 assert.ok(out.includes('dc-site-trophy is-code'),'pure-code root class');
 assert.ok(out.includes('<svg '),'renders crisp inline SVG emblem');
 assert.ok(out.includes(item.name),`includes name ${item.name}`);
}

// 5. XSS safety & empty guard
assert.equal(win.renderSiteTrophyHtml(null),'');
assert.equal(win.renderSiteTrophyHtml({name:''}),'');
const xssOut=win.renderSiteTrophyHtml({name:'<img src=x onerror=alert(1)>',plateTone:'gold',fxPreset:'foil-sweep'});
assert.ok(!xssOut.includes('<img '),`XSS payload must be escaped: ${xssOut}`);
assert.ok(xssOut.includes('&lt;img src=x onerror=alert(1)&gt;'));

console.log('PASS site-trophy-render: bespoke vinyl, archetypes, custom-image fallback, fxEnabled/compact/dense, unique SVG IDs, XSS guard.');
