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

// 4. Non-exact custom site trophies map by category to their matching Prism Canvas design (ZERO SVG plaques, ZERO raster <img>)
const fallbackCases=[
 [{id:'st_img',name:'星耀课题王者',description:'【课题专属】一期完赛奖励',assetUrl:'/api/collectibles/asset/abc',plateTone:null,fxPreset:'foil-sweep',rarity:'legendary',sourceTag:'challenge_exclusive'},'course','moon',6,'rainbow'],
 [{id:'st_course_peak',name:'三曲连打挑战',description:'课题完赛',plateTone:'gold',fxPreset:'course-crest',rarity:'rare',sourceTag:'challenge_exclusive'},'course','peak',4,'gold'],
 [{id:'st_egg',name:'隐藏彩蛋大师',description:'【隐藏彩蛋】达成神秘条件',plateTone:'gold',fxPreset:'holo-prism',rarity:'epic',sourceTag:'general'},'easter','password',1,'gold'],
 [{id:'st_master',name:'理论制霸者',description:'单曲理论达成',plateTone:'platina',fxPreset:'none',rarity:'rare',sourceTag:'general'},'mastery','max',1,'platina'],
 [{id:'st_ev',name:'周年先行纪念',description:'限定活动',assetUrl:'/api/collectibles/asset/def',plateTone:null,fxPreset:'star-glint',rarity:'limited',sourceTag:'event'},'event','cup',1,'ultima'],
 [{id:'st_custom',name:'管理员自定义上传称号',description:'',assetUrl:'/api/collectibles/asset/xyz',plateTone:null,fxPreset:'gilded-bevel',rarity:'common',sourceTag:'shop'},'standard','dev',1,null],
 [{id:'st_plain',name:'普通商店自定义称号',description:'',plateTone:null,fxPreset:'none',rarity:'common',sourceTag:'shop'},'standard','beta',1,null]
];
for(const [item,expectedCat,expectedPrismId,expectedTier,expectedTone] of fallbackCases){
 const spec=win.resolveSiteTrophySpec(item);
 assert.equal(spec.theme,'prism',`every site trophy must use prism engine for ${item.name}`);
 assert.equal(spec.matchKind,'category',`fallback category matchKind for ${item.name}`);
 assert.equal(spec.category,expectedCat,`category mismatch for ${item.name}`);
 assert.equal(spec.prismId,expectedPrismId,`prismId mismatch for ${item.name}`);
 assert.equal(spec.prismTier,expectedTier,`prismTier mismatch for ${item.name}`);
 assert.equal(spec.prismText,item.name,`preserves custom title name for ${item.name}`);
 assert.equal(spec.canShine,true,`fallback Prism trophy supports native hover shine for ${item.name}`);
 if(expectedTone)assert.equal(spec.tone,expectedTone,`tone mismatch for ${item.name}`);
 assert.equal(win.resolveSiteTrophySpec(item,{exactOnly:true}),null,`exactOnly returns null for non-exact ${item.name}`);
 const out=win.renderSiteTrophyHtml(item,{compact:false});
 assert.ok(!/<img\b/i.test(out),`no raster <img> for ${item.name}`);
 assert.ok(!/<svg\b/i.test(out),`no cheap inline <svg> plaque fallback for ${item.name}`);
 assert.ok(out.includes(`dc-site-trophy is-code is-prism prism-${expectedPrismId}`),`uses Prism classes for ${item.name}`);
 assert.ok(out.includes('<canvas class="dc-st-prism-canvas"'),`renders Prism <canvas> for ${item.name}`);
 assert.ok(out.includes(`data-prism-id="${expectedPrismId}"`),`sets data-prism-id for ${item.name}`);
 assert.ok(out.includes(`data-prism-tier="${expectedTier}"`),`sets data-prism-tier for ${item.name}`);
 assert.ok(out.includes(`data-prism-text="${item.name}"`),`sets data-prism-text for ${item.name}`);
 assert.ok(out.includes(`data-trophy-category="${expectedCat}"`),`sets data-trophy-category for ${item.name}`);
 const compactOut=win.renderSiteTrophyHtml(item,{compact:true,dense:true});
 assert.ok(compactOut.includes('is-compact')&&compactOut.includes('<canvas class="dc-st-prism-canvas"'),`compact mode uses same Prism canvas for ${item.name}`);
}

// Official game titles must NOT match exactOnly (keeps annual report official plates untouched)
assert.equal(win.resolveSiteTrophySpec({name:'Legend of X-VERSE-X'},{exactOnly:true}),null);
assert.equal(win.resolveSiteTrophySpec({name:'NEW COMER'},{exactOnly:true}),null);
assert.ok(win.resolveSiteTrophySpec({name:'黑胶首发'},{exactOnly:true})?.prismId==='first100');

// 5. XSS safety & empty guard (both exact and fallback Prism paths)
assert.equal(win.renderSiteTrophyHtml(null),'');
assert.equal(win.renderSiteTrophyHtml({name:''}),'');
const xssOut=win.renderSiteTrophyHtml({name:'<img src=x onerror=alert(1)>',plateTone:'gold',fxPreset:'foil-sweep'});
assert.ok(!xssOut.includes('<img '),`XSS payload must be escaped: ${xssOut}`);
assert.ok(xssOut.includes('&lt;img src=x onerror=alert(1)&gt;'));
const xssPrism=win.renderSiteTrophyHtml({id:'prism-first100-1',name:'<img src=x onerror=alert(1)>'});
assert.ok(!xssPrism.includes('<img '),`Prism XSS payload must be escaped: ${xssPrism}`);
assert.ok(xssPrism.includes('&lt;img src=x onerror=alert(1)&gt;'));

// 6. All 30 Xmas studio trophies (5 styles × 6 tiers) + normalized ID forms + default name fallback + fxEnabled:false + XSS safety
assert.equal(typeof win.drawXmasSiteTrophy,'function','exports window.drawXmasSiteTrophy');
assert.equal(typeof win.renderXmasSiteTrophy,'function','exports window.renderXmasSiteTrophy');

const xmasCatalog=[
 ['prism-snow','chamfer',['初雪降落时','橱窗里的雪花球','冰晶折射的圣夜','星穹降雪时刻','琉璃雪殿的回响','圣夜星穹·万晶同辉']],
 ['rosegold-bell','arch',['晚风里的铃铛','金色丝带系礼盒','烛火映照圣堂','瑰金星盘报佳音','子夜十二声圣钟','伯利恒星·圣颂终章']],
 ['mithril-pine','slant',['踏雪入冬林','松枝上的银霜','寒夜极渊松影','秘银雪脊行者','冻星划破极夜','冬至秘银·霜刃绝巅']],
 ['crimson-holly','shard',['炉火边的新乐谱','绯红冬青绕门环','炽夜红绒华尔兹','绯曜碎晶狂想曲','红莲圣夜终幕前','绯曜圣夜·烬火称王']],
 ['aurora-sleigh','aurora',['极夜初现微光','驯鹿踏过星轨','极光漫过雪原','圣夜流光之翼','全息极夜协奏曲','极光圣翼·圣夜传说']]
];

for(const [styleId,shape,names] of xmasCatalog){
 names.forEach((titleName,idx)=>{
  const tier=idx+1;
  const item={
   id:`xmas-${styleId}-${tier}`,
   type:'site_trophy',
   name:titleName,
   description:'三谱各达 1,009,000 分（测试 Prism mirror/suite 回退不应命中）',
   assetUrl:'/api/collectibles/asset/xmas-dummy',
   rarity:tier>=6?'legendary':tier>=4?'epic':'rare',
   sourceTag:'challenge_exclusive',
   fxEnabled:true
  };
  const spec=win.resolveSiteTrophySpec(item);
  assert.equal(spec.theme,'xmas',`${item.id} must resolve to xmas theme`);
  assert.equal(spec.renderer,'xmas-studio',`${item.id} must use xmas-studio renderer`);
  assert.equal(spec.xmasStyle,styleId,`${item.id} style mismatch`);
  assert.equal(spec.xmasTier,tier,`${item.id} tier mismatch`);
  assert.equal(spec.xmasFrameShape,shape,`${item.id} frame shape mismatch`);
  assert.equal(spec.xmasText,titleName,`${item.id} name mismatch`);
  assert.equal(spec.prismId,null,`${item.id} must NOT resolve as Prism mirror/suite`);
  assert.equal(win.resolveSiteTrophySpec(item,{exactOnly:true})?.theme,'xmas',`${item.id} exactOnly resolves to xmas`);
  const html=win.renderSiteTrophyHtml(item,{compact:false});
  assert.ok(!/<img\b/i.test(html),`${item.id} outputs zero raster <img>`);
  assert.ok(html.includes(`dc-site-trophy is-code is-xmas xmas-style-${styleId} xmas-shape-${shape} xmas-tier-${tier}`),`${item.id} uses xmas classes`);
  assert.ok(!html.includes('is-prism'),`${item.id} must NOT carry is-prism class`);
  assert.ok(html.includes('data-trophy-theme="xmas"'),`${item.id} sets data-trophy-theme="xmas"`);
  assert.ok(html.includes('data-trophy-renderer="xmas-studio"'),`${item.id} sets data-trophy-renderer="xmas-studio"`);
  assert.ok(html.includes(`<canvas class="dc-st-xmas-canvas" width="600" height="88" data-xmas-style="${styleId}" data-xmas-tier="${tier}"`),`${item.id} renders 600x88 xmas canvas`);
  assert.ok(html.includes('dc-xmas-fx-sheen'),`${item.id} includes sheen FX layer`);
  if(tier>=5)assert.ok(html.includes('dc-xmas-fx-prism'),`${item.id} tier ${tier} includes prism/aurora FX layer`);
  if(tier>=4)assert.ok(html.includes('dc-xmas-sparkles'),`${item.id} tier ${tier} includes sparkle FX layer`);
 });
}

// Normalized ID variants (uppercase, underscores, collectible: prefix, missing name -> default name)
const xmasVariants=[
 [{id:'XMAS-PRISM-SNOW-6'},'prism-snow',6,'圣夜星穹·万晶同辉'],
 [{id:'xmas_rosegold_bell_6',name:''},'rosegold-bell',6,'伯利恒星·圣颂终章'],
 [{id:'collectible:xmas-mithril-pine-4',name:'自定义秘银名'},'mithril-pine',4,'自定义秘银名'],
 [{id:'site_trophy:XMAS.CRIMSON_HOLLY.2'},'crimson-holly',2,'绯红冬青绕门环'],
 [{id:'dev/xmas:aurora-sleigh:5'},'aurora-sleigh',5,'全息极夜协奏曲']
];
for(const [item,expectedStyle,expectedTier,expectedText] of xmasVariants){
 const spec=win.resolveSiteTrophySpec(item);
 assert.equal(spec.theme,'xmas',`variant ${item.id} must match xmas`);
 assert.equal(spec.xmasStyle,expectedStyle,`variant ${item.id} style`);
 assert.equal(spec.xmasTier,expectedTier,`variant ${item.id} tier`);
 assert.equal(spec.xmasText,expectedText,`variant ${item.id} text`);
 const out=win.renderSiteTrophyHtml(item,{compact:true,dense:true});
 assert.ok(out.includes(`data-xmas-style="${expectedStyle}"`),`variant ${item.id} renders xmas html`);
 assert.ok(out.includes(`data-xmas-text="${expectedText}"`),`variant ${item.id} preserves text`);
 assert.ok(out.includes('is-compact'),`variant ${item.id} applies compact`);
}

// Xmas fxEnabled:false & XSS safety
const xmasFxOff=win.renderSiteTrophyHtml({id:'xmas-aurora-sleigh-6',name:'极光圣翼·圣夜传说',fxEnabled:false});
assert.ok(xmasFxOff.includes('dc-st-fx-off'),'xmas fxEnabled:false adds dc-st-fx-off');
const xmasXss=win.renderSiteTrophyHtml({id:'xmas-prism-snow-6',name:'<img src=x onerror=alert(1)>'});
assert.ok(!xmasXss.includes('<img '),`Xmas XSS payload must be escaped: ${xmasXss}`);
assert.ok(xmasXss.includes('&lt;img src=x onerror=alert(1)&gt;'));

// 7. Xmas plateTone matching + priority over id + custom name preservation
{
 const customViaTone={
  id:'custom-trophy-uuid-001',
  type:'site_trophy',
  name:'圣夜极光自定义称号',
  plateTone:'xmas-aurora-sleigh-6',
  fxPreset:'holo-prism',
  rarity:'legendary',
  sourceTag:'event'
 };
 const spec=win.resolveSiteTrophySpec(customViaTone);
 assert.equal(spec.theme,'xmas','plateTone xmas-* resolves to xmas theme');
 assert.equal(spec.renderer,'xmas-studio','plateTone xmas-* uses xmas-studio renderer');
 assert.equal(spec.xmasStyle,'aurora-sleigh','plateTone xmas-* style');
 assert.equal(spec.xmasTier,6,'plateTone xmas-* tier');
 assert.equal(spec.xmasFrameShape,'aurora','plateTone xmas-* shape');
 assert.equal(spec.xmasText,'圣夜极光自定义称号','plateTone xmas-* preserves custom name');
 assert.equal(spec.prismId,null,'plateTone xmas-* must not fall back to prism');
 const html=win.renderSiteTrophyHtml(customViaTone,{compact:false});
 assert.ok(html.includes('data-trophy-theme="xmas"')&&html.includes('data-trophy-renderer="xmas-studio"'),'renders xmas-studio attributes');
 assert.ok(html.includes('data-xmas-style="aurora-sleigh"')&&html.includes('data-xmas-tier="6"'),'renders aurora-sleigh tier 6');
 assert.ok(html.includes('data-xmas-text="圣夜极光自定义称号"'),'renders custom name text');
 assert.ok(!html.includes('is-prism')&&!/<img\b/i.test(html),'no prism class or raster img');

 // plateTone takes priority over existing xmas-* id
 const overrideXmasId={
  id:'xmas-prism-snow-1',
  type:'site_trophy',
  name:'切换风格保文案',
  plateTone:'xmas-aurora-sleigh-6'
 };
 const overrideSpec=win.resolveSiteTrophySpec(overrideXmasId);
 assert.equal(overrideSpec.theme,'xmas');
 assert.equal(overrideSpec.renderer,'xmas-studio');
 assert.equal(overrideSpec.xmasStyle,'aurora-sleigh','plateTone overrides xmas id style');
 assert.equal(overrideSpec.xmasTier,6,'plateTone overrides xmas id tier');
 assert.equal(overrideSpec.xmasText,'切换风格保文案','custom name preserved when overriding xmas id');

 // plateTone takes priority over existing prism-* id
 const overridePrismId={
  id:'prism-first100-1',
  type:'site_trophy',
  name:'黑胶切换圣诞款',
  plateTone:'xmas-rosegold-bell-5'
 };
 const overridePrismSpec=win.resolveSiteTrophySpec(overridePrismId);
 assert.equal(overridePrismSpec.theme,'xmas');
 assert.equal(overridePrismSpec.renderer,'xmas-studio');
 assert.equal(overridePrismSpec.xmasStyle,'rosegold-bell','plateTone overrides prism id');
 assert.equal(overridePrismSpec.xmasTier,5,'plateTone overrides prism tier');
 assert.equal(overridePrismSpec.xmasText,'黑胶切换圣诞款');

 // Legacy xmas-* id with non-xmas plateTone still resolves via id and keeps custom name
 const legacyRenamed={
  id:'xmas-crimson-holly-4',
  type:'site_trophy',
  name:'改名不丢红莲样式',
  plateTone:'gold'
 };
 const legacySpec=win.resolveSiteTrophySpec(legacyRenamed);
 assert.equal(legacySpec.theme,'xmas');
 assert.equal(legacySpec.xmasStyle,'crimson-holly');
 assert.equal(legacySpec.xmasTier,4);
 assert.equal(legacySpec.xmasText,'改名不丢红莲样式');

 // Empty name with xmas plateTone falls back to default style name
 const emptyNameSpec=win.resolveSiteTrophySpec({id:'custom-empty-1',name:'',plateTone:'xmas-mithril-pine-3'});
 assert.equal(emptyNameSpec.theme,'xmas');
 assert.equal(emptyNameSpec.xmasStyle,'mithril-pine');
 assert.equal(emptyNameSpec.xmasTier,3);
 assert.equal(emptyNameSpec.xmasText,'寒夜极渊松影');
}

// 9. All 60 curated shop pure-code titles (shop-cg-01..30 + shop-gm-01..30)
{
 assert.equal(typeof win.drawGeminiShopTrophy,'function','exports window.drawGeminiShopTrophy');
 for(let i=1;i<=30;i++){
  const code='shop-cg-'+String(i).padStart(2,'0');
  const spec=win.resolveSiteTrophySpec({id:'v-cg-'+i,type:'site_trophy',name:'',plateTone:code,rarity:'rare',sourceTag:'shop'});
  assert.equal(spec.theme,'prism',`${code} renders through Prism engine`);
  assert.equal(spec.renderer,'shop-cg',`${code} renderer is shop-cg`);
  assert.equal(spec.matchKind,'exact',`${code} matchKind is exact`);
  assert.equal(spec.shopCode,code,`${code} carries shopCode`);
  assert.ok(spec.shopCgId>=1&&spec.shopCgId<=66,`${code} maps to valid shopCgId`);
  assert.ok(spec.prismText.length>0,`${code} falls back to default name`);
  const html=win.renderSiteTrophyHtml({id:'v-cg-'+i,type:'site_trophy',name:spec.prismText,plateTone:code,rarity:'rare',sourceTag:'shop'});
  assert.ok(html.includes(`data-shop-cg="${spec.shopCgId}"`),`${code} emits data-shop-cg`);
  assert.ok(html.includes('<canvas class="dc-st-prism-canvas"'),`${code} renders canvas`);
  assert.ok(!/<img\b|<svg\b/i.test(html),`${code} emits zero raster/svg`);
 }
 for(let i=1;i<=30;i++){
  const code='shop-gm-'+String(i).padStart(2,'0');
  const spec=win.resolveSiteTrophySpec({id:'v-gm-'+i,type:'site_trophy',name:'',plateTone:code,rarity:'epic',sourceTag:'shop'});
  assert.equal(spec.theme,'shop-gm',`${code} resolves to shop-gm theme`);
  assert.equal(spec.renderer,'shop-gm',`${code} renderer is shop-gm`);
  assert.equal(spec.matchKind,'exact',`${code} matchKind is exact`);
  assert.equal(spec.gmIndex,i,`${code} gmIndex matches`);
  assert.equal(spec.gmSeries,Math.floor((i-1)/3),`${code} gmSeries matches`);
  assert.equal(spec.gmTier,((i-1)%3)+1,`${code} gmTier matches`);
  assert.ok(spec.prismText.length>0,`${code} falls back to default name`);
  const html=win.renderSiteTrophyHtml({id:'v-gm-'+i,type:'site_trophy',name:'自定义'+i,plateTone:code,rarity:'epic',sourceTag:'shop'});
  assert.ok(html.includes(`data-shop-gm="${i}"`),`${code} emits data-shop-gm`);
  assert.ok(html.includes('data-prism-text="自定义'+i+'"'),`${code} preserves custom name`);
  assert.ok(html.includes('<canvas class="dc-st-prism-canvas"'),`${code} renders canvas`);
  assert.ok(!/<img\b|<svg\b/i.test(html),`${code} emits zero raster/svg`);
 }
}

console.log('PASS site-trophy-render: 100% Prism + 30 Xmas + 60 Shop pure-canvas engines, plateTone priority, zero SVG/raster fallbacks, exactOnly guard, fxEnabled/compact/dense, XSS guard.');
