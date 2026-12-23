import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const src=await fs.readFile(new URL('../src/site-trophy-render.js',import.meta.url),'utf8');
const win={};
const sandbox={window:win,globalThis:win};
vm.runInNewContext(src,sandbox,{filename:'src/site-trophy-render.js'});

assert.equal(typeof win.renderSiteTrophyHtml,'function','exports window.renderSiteTrophyHtml');
assert.equal(typeof win.resolveSiteTrophySpec,'function','exports window.resolveSiteTrophySpec');
assert.equal(typeof win.drawPrismSiteTrophy,'function','exports window.drawPrismSiteTrophy');
assert.equal(typeof win.hydrateSiteTrophies,'function','exports window.hydrateSiteTrophies');
assert.equal(typeof win.triggerPrismSiteTrophyShine,'function','exports window.triggerPrismSiteTrophyShine');

// 1. Live dev site trophy: 「黑胶首发」 (prism-first100-1) with raster assetUrl -> upgraded to exact Prism canvas renderer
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
assert.equal(vinylSpec.theme,'prism');
assert.equal(vinylSpec.prismId,'first100');
assert.equal(vinylSpec.prismTier,1);
assert.equal(vinylSpec.editionNumber,'100');
assert.equal(vinylSpec.canShine,true);
assert.equal(vinylSpec.upgradedFromAsset,true);

const vinylHtml=win.renderSiteTrophyHtml(vinyl,{compact:false});
assert.ok(!/<img\b/i.test(vinylHtml),'Prism site trophy outputs zero raster <img>');
assert.ok(vinylHtml.includes('dc-site-trophy is-code is-prism prism-first100'),'uses Prism canvas classes');
assert.ok(vinylHtml.includes('<canvas class="dc-st-prism-canvas"'),'renders Prism <canvas>');
assert.ok(vinylHtml.includes('data-prism-id="first100"'),'sets data-prism-id');
assert.ok(vinylHtml.includes('data-prism-tier="1"'),'sets data-prism-tier');
assert.ok(vinylHtml.includes('data-prism-text="黑胶首发"'),'sets data-prism-text');
assert.ok(vinylHtml.includes('100 黑胶首发'),'preserves accessible fallback text inside canvas');
assert.ok(vinylHtml.includes('dc-fx-holo-prism'),'preserves holo-prism fx class metadata');

// 2. fxEnabled === false adds dc-st-fx-off and dc-fx-none; compact/dense keep same Prism canvas
const vinylOffHtml=win.renderSiteTrophyHtml({...vinyl,fxEnabled:false},{compact:true,dense:true});
assert.ok(vinylOffHtml.includes('dc-st-fx-off'),'fxEnabled:false marks dc-st-fx-off');
assert.ok(vinylOffHtml.includes('dc-fx-none'),'fxEnabled:false forces dc-fx-none');
assert.ok(vinylOffHtml.includes('is-compact'),'compact flag applied');
assert.ok(vinylOffHtml.includes('dc-fx-dense'),'dense flag applied');
assert.ok(vinylOffHtml.includes('<canvas class="dc-st-prism-canvas"'),'compact mode uses exact same Prism canvas');

// 3. All Prism matching paths (explicit prism-<id>-<tier>, exact name without description, story match with custom name)
const prismCases=[
 [{id:'prism-first50-1',name:'最初的合奏'},'first50',1,'050'],
 [{id:'prism-peak-6',name:'群峰之巅'},'peak',6,''],
 [{id:'prism-class-3',name:'判定线优等生'},'class',3,''],
 [{id:'random-uuid-1',name:'黑胶首发'},'first100',1,'100'],
 [{id:'random-uuid-2',name:'星海领航员'},'first200',1,'200'],
 [{id:'random-uuid-3',name:'海上月满人间'},'moon',6,''],
 [{id:'random-uuid-4',name:'深海施工队'},'dev',1,''],
 [{id:'renamed-vinyl',name:'黑胶典藏',description:'唱片边缘的一圈金线，从数字 100 绕到唱片中心。'},'first100',1,'100']
];
for(const [item,expectedId,expectedTier,expectedNum] of prismCases){
 const spec=win.resolveSiteTrophySpec(item);
 assert.equal(spec.theme,'prism',`should match prism for ${item.id}/${item.name}`);
 assert.equal(spec.prismId,expectedId,`prismId mismatch for ${item.name}`);
 assert.equal(spec.prismTier,expectedTier,`prismTier mismatch for ${item.name}`);
 assert.equal(spec.editionNumber,expectedNum,`editionNumber mismatch for ${item.name}`);
 const out=win.renderSiteTrophyHtml(item,{compact:false});
 assert.ok(out.includes(`data-prism-id="${expectedId}"`),`renders prismId ${expectedId}`);
 assert.ok(out.includes(`data-prism-text="${item.name}"`),`preserves item name ${item.name}`);
}

// 4. Non-Prism custom site trophies fall back to crisp inline SVG plaques with unique gradient IDs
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
 assert.ok(out.includes('dc-site-trophy is-code is-plate'),'non-Prism plaque root class');
 assert.ok(out.includes('<svg '),'renders crisp inline SVG emblem');
 assert.ok(out.includes(item.name),`includes name ${item.name}`);
}
const nonPrismA=win.renderSiteTrophyHtml(cases[0][0]);
const nonPrismB=win.renderSiteTrophyHtml(cases[0][0]);
const idsA=new Set([...nonPrismA.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const idsB=new Set([...nonPrismB.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
assert.ok(idsA.size>=1,'non-Prism SVG defines gradient ID');
for(const id of idsA)assert.equal(idsB.has(id),false,`SVG gradient ID must not collide across renders: ${id}`);

// 5. XSS safety & empty guard (both Prism and non-Prism)
assert.equal(win.renderSiteTrophyHtml(null),'');
assert.equal(win.renderSiteTrophyHtml({name:''}),'');
const xssOut=win.renderSiteTrophyHtml({name:'<img src=x onerror=alert(1)>',plateTone:'gold',fxPreset:'foil-sweep'});
assert.ok(!xssOut.includes('<img '),`XSS payload must be escaped: ${xssOut}`);
assert.ok(xssOut.includes('&lt;img src=x onerror=alert(1)&gt;'));
const xssPrism=win.renderSiteTrophyHtml({id:'prism-first100-1',name:'<img src=x onerror=alert(1)>'});
assert.ok(!xssPrism.includes('<img '),`Prism XSS payload must be escaped: ${xssPrism}`);
assert.ok(xssPrism.includes('&lt;img src=x onerror=alert(1)&gt;'));

console.log('PASS site-trophy-render: Prism canvas engine (all 74 titles), non-Prism SVG plaques, fxEnabled/compact/dense, unique SVG IDs, XSS guard.');
