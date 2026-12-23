// DeepChuni Dev-Site · Pure-Code Resolution-Independent Site Trophy Renderer
// Shared by Activity Hub, Profile Card (all 3 slots), Unified Trophy Picker,
// Encyclopedia, Leaderboard, Lookup, and Admin Console Preview.
(function(){
'use strict';

const VALID_FX=new Set(['none','foil-sweep','gilded-bevel','holo-prism','star-glint','course-crest']);
const VALID_TONES=new Set(['normal','copper','bronze','silver','gold','platina','platinum','rainbow','staff','ultima']);
const VALID_RARITIES=new Set(['common','rare','epic','legendary','limited']);
const FALLBACK_TONES=['platina','gold','rainbow','silver'];

let svgUid=0;
const nextUid=p=>`${p}${++svgUid}`;
const hEsc=s=>typeof esc==='function'
 ?esc(s)
 :String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function hashText(str){
 let h=2166136261;
 for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
 return h>>>0;
}

function normalizeTone(raw,rarity,sourceTag,name){
 const t=String(raw||'').trim().toLowerCase();
 if(VALID_TONES.has(t)){
  if(t==='bronze')return 'copper';
  if(t==='platinum')return 'platina';
  return t;
 }
 if(rarity==='limited')return 'ultima';
 if(rarity==='legendary')return 'rainbow';
 if(rarity==='epic')return 'gold';
 if(rarity==='rare')return 'platina';
 if(sourceTag==='challenge_exclusive')return 'gold';
 if(sourceTag==='event')return 'platina';
 return FALLBACK_TONES[hashText(String(name||'site-trophy'))%FALLBACK_TONES.length];
}

function dcCollectibleFxClass(it){
 const raw=it?.fxEnabled===false?'none':String(it?.fxPreset||'none').trim().toLowerCase();
 return 'dc-fx-'+(VALID_FX.has(raw)?raw:'none');
}

function resolveSiteTrophySpec(it){
 const id=String(it?.id||'').trim();
 const name=String(it?.name||'').trim();
 const desc=String(it?.description||'').trim();
 const text=`${id} ${name} ${desc}`;
 const rarityRaw=String(it?.rarity||'common').trim().toLowerCase();
 const rarity=VALID_RARITIES.has(rarityRaw)?rarityRaw:'common';
 const sourceTag=String(it?.sourceTag||'general').trim().toLowerCase();
 const fxEnabled=it?.fxEnabled!==false;
 const fxRaw=String(it?.fxPreset||'none').trim().toLowerCase();
 const fxPreset=VALID_FX.has(fxRaw)?fxRaw:'none';
 const tone=normalizeTone(it?.plateTone,rarity,sourceTag,name);

 let theme='standard';
 if(id==='prism-first100-1'||/黑胶首发|first\s*100|创站纪念.*黑胶/i.test(text)){
  theme='vinyl';
 }else if(sourceTag==='challenge_exclusive'||fxPreset==='course-crest'||/课题|段位|コース|王者|挑战|试炼/i.test(text)){
  theme='course';
 }else if(/隐藏|彩蛋|神秘|秘密|秘境|星耀|星河|星芒/i.test(text)){
  theme='easter';
 }else if(/理论|理論|制霸|制覇|全正|AJ|FC|SSS|巅峰|顶点/i.test(text)){
  theme='mastery';
 }else if(sourceTag==='event'||rarity==='limited'||/纪念|記念|首发|限定|周年|创站|活动|联动/i.test(text)){
  theme='event';
 }

 const numMatch=theme==='vinyl'?desc.match(/\b(\d{2,4})\b/):null;
 const editionNumber=theme==='vinyl'?(numMatch?numMatch[1]:'100'):'';

 return {
  id,
  name,
  theme,
  tone,
  rarity,
  sourceTag,
  fxEnabled,
  fxPreset,
  fxClass:dcCollectibleFxClass(it),
  editionNumber,
  upgradedFromAsset:Boolean(it?.assetUrl)
 };
}

function renderVinylSiteTrophy(spec,{compact=false,dense=false}={}){
 const gNum=nextUid('dcVnG');
 const gRim=nextUid('dcVnR');
 const gDisc=nextUid('dcVnD');
 const gLbl=nextUid('dcVnL');
 const gWingL=nextUid('dcVnWL');
 const gWingR=nextUid('dcVnWR');
 const gArc=nextUid('dcVnA');

 const classes=[
  'dc-site-trophy',
  'is-code',
  'theme-vinyl',
  'tone-'+spec.tone,
  spec.fxClass,
  'dc-rarity-'+spec.rarity,
  compact?'is-compact':'',
  dense?'dc-fx-dense':'',
  spec.fxEnabled?'':'dc-st-fx-off'
 ].filter(Boolean).join(' ');

 const num=hEsc(spec.editionNumber||'100');
 const title=hEsc(spec.name);

 return `<span class="${classes}" data-trophy-theme="vinyl" data-trophy-rarity="${hEsc(spec.rarity)}" data-trophy-source="${spec.upgradedFromAsset?'upgraded-art':'code'}" title="${title}">`+
  `<span class="dc-st-bezel">`+
   `<span class="dc-st-stage">`+
    `<span class="dc-st-vinyl-left" aria-hidden="true">`+
     `<svg class="dc-st-vinyl-wing-svg" viewBox="0 0 96 40" preserveAspectRatio="none">`+
      `<defs>`+
       `<linearGradient id="${gWingL}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#17071f"/><stop offset="56%" stop-color="#2c103b"/><stop offset="100%" stop-color="#210a2d"/></linearGradient>`+
       `<linearGradient id="${gArc}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff4b8"/><stop offset="48%" stop-color="#f2c144"/><stop offset="100%" stop-color="#c98515"/></linearGradient>`+
      `</defs>`+
      `<path d="M0,0 L76,0 Q92,20 76,40 L0,40 Z" fill="url(#${gWingL})"/>`+
      `<path d="M53,-6 A38,38 0 0,1 53,46 M59,-6 A34,34 0 0,1 59,46 M65,-6 A30,30 0 0,1 65,46 M71,-6 A26,26 0 0,1 71,46" fill="none" stroke="rgba(246,196,132,0.22)" stroke-width="1"/>`+
      `<path d="M77,0 Q93,20 77,40" fill="none" stroke="url(#${gArc})" stroke-width="3.2"/>`+
      `<path d="M83,0 Q99,20 83,40" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="4.2"/>`+
     `</svg>`+
     `<svg class="dc-st-vinyl-num-svg" viewBox="0 0 64 26">`+
      `<defs>`+
       `<linearGradient id="${gNum}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffce0"/><stop offset="44%" stop-color="#ffe072"/><stop offset="68%" stop-color="#e59e24"/><stop offset="100%" stop-color="#fff1a6"/></linearGradient>`+
      `</defs>`+
      `<g transform="translate(4,0) skewX(-11)">`+
       `<text x="31" y="21" text-anchor="middle" font-size="21" font-weight="800" letter-spacing="-0.6" fill="#0d0414" opacity="0.76" transform="translate(1.2,1.4)">${num}</text>`+
       `<text x="31" y="21" text-anchor="middle" font-size="21" font-weight="800" letter-spacing="-0.6" fill="url(#${gNum})" stroke="#6b3e06" stroke-width="0.65" paint-order="stroke">${num}</text>`+
      `</g>`+
     `</svg>`+
    `</span>`+
    `<span class="dc-st-title">${title}</span>`+
    `<span class="dc-st-vinyl-right" aria-hidden="true">`+
     `<svg class="dc-st-vinyl-wing-svg" viewBox="0 0 92 40" preserveAspectRatio="none">`+
      `<defs>`+
       `<linearGradient id="${gWingR}" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#17071f"/><stop offset="56%" stop-color="#2e113d"/><stop offset="100%" stop-color="#1f0a2b"/></linearGradient>`+
      `</defs>`+
      `<path d="M92,0 L18,0 Q2,20 18,40 L92,40 Z" fill="url(#${gWingR})"/>`+
      `<path d="M38,-6 A38,38 0 0,0 38,46 M32,-6 A34,34 0 0,0 32,46 M26,-6 A30,30 0 0,0 26,46" fill="none" stroke="rgba(246,196,132,0.22)" stroke-width="1"/>`+
      `<path d="M11,0 Q-5,20 11,40" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="4.2"/>`+
      `<path d="M17,0 Q1,20 17,40" fill="none" stroke="url(#${gArc})" stroke-width="3.2"/>`+
     `</svg>`+
     `<span class="dc-st-vinyl-disc-slot">`+
      `<svg class="dc-st-vinyl-disc" viewBox="0 0 36 36">`+
       `<defs>`+
        `<linearGradient id="${gRim}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff8cc"/><stop offset="35%" stop-color="#f7ca4d"/><stop offset="68%" stop-color="#b87312"/><stop offset="100%" stop-color="#fde68a"/></linearGradient>`+
        `<radialGradient id="${gDisc}" cx="45%" cy="35%" r="65%"><stop offset="0%" stop-color="#3c1b4a"/><stop offset="58%" stop-color="#1c0925"/><stop offset="100%" stop-color="#110518"/></radialGradient>`+
        `<linearGradient id="${gLbl}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b98"/><stop offset="48%" stop-color="#d6245e"/><stop offset="100%" stop-color="#8b103c"/></linearGradient>`+
       `</defs>`+
       `<circle cx="18" cy="18" r="16.4" fill="url(#${gDisc})" stroke="url(#${gRim})" stroke-width="2.2"/>`+
       `<path d="M18,18 L8,5 A16,16 0 0,1 19,2 Z M18,18 L28,31 A16,16 0 0,1 17,34 Z" fill="rgba(255,244,214,0.22)"/>`+
       `<circle cx="18" cy="18" r="13.4" fill="none" stroke="rgba(255,220,160,0.28)" stroke-width="0.65"/>`+
       `<circle cx="18" cy="18" r="11.2" fill="none" stroke="rgba(255,220,160,0.22)" stroke-width="0.65"/>`+
       `<circle cx="18" cy="18" r="9.4" fill="url(#${gLbl})" stroke="url(#${gRim})" stroke-width="1.2"/>`+
       `<path d="M12,13.5 A7.5,7.5 0 0,1 22.5,11.8" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.1" stroke-linecap="round"/>`+
       `<circle cx="18" cy="18" r="4.1" fill="#1e0a29" stroke="url(#${gRim})" stroke-width="1.5"/>`+
       `<circle cx="18" cy="18" r="1.4" fill="#fff7d6"/>`+
      `</svg>`+
      `<svg class="dc-st-spark is-a" viewBox="0 0 14 14"><path d="M7 0L8.6 5.4L14 7L8.6 8.6L7 14L5.4 8.6L0 7L5.4 5.4Z" fill="#ffffff"/></svg>`+
      `<svg class="dc-st-spark is-b" viewBox="0 0 12 12"><path d="M6 0L7.3 4.7L12 6L7.3 7.3L6 12L4.7 7.3L0 6L4.7 4.7Z" fill="#fef08a"/></svg>`+
     `</span>`+
    `</span>`+
    `<span class="dc-st-vinyl-thread" aria-hidden="true"></span>`+
    `<span class="dc-st-sheen" aria-hidden="true"></span>`+
   `</span>`+
  `</span>`+
 `</span>`;
}

function archetypeEmblemSvg(theme){
 const g=nextUid('dcEm');
 if(theme==='course'){
  return `<svg class="dc-st-emblem" viewBox="0 0 20 20" aria-hidden="true">`+
   `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff9d6"/><stop offset="52%" stop-color="#f5bd38"/><stop offset="100%" stop-color="#b4690e"/></linearGradient></defs>`+
   `<path d="M3.2 14.2L2.2 6.6L6.4 9.6L10 3.8L13.6 9.6L17.8 6.6L16.8 14.2Z" fill="url(#${g})" stroke="currentColor" stroke-opacity="0.32" stroke-width="0.8" stroke-linejoin="round"/>`+
   `<rect x="3.5" y="15.2" width="13" height="2" rx="1" fill="url(#${g})"/>`+
   `<circle cx="10" cy="11.2" r="1.4" fill="#ffffff" opacity="0.9"/>`+
  `</svg>`;
 }
 if(theme==='easter'){
  return `<svg class="dc-st-emblem" viewBox="0 0 20 20" aria-hidden="true">`+
   `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#fde047"/><stop offset="100%" stop-color="#f472b6"/></linearGradient></defs>`+
   `<path d="M9.5 1.8L11.5 7.5L17.2 9.5L11.5 11.5L9.5 17.2L7.5 11.5L1.8 9.5L7.5 7.5Z" fill="url(#${g})" stroke="currentColor" stroke-opacity="0.28" stroke-width="0.7" stroke-linejoin="round"/>`+
   `<path d="M15.8 2.2L16.5 4.2L18.5 4.9L16.5 5.6L15.8 7.6L15.1 5.6L13.1 4.9L15.1 4.2Z" fill="#ffffff" opacity="0.92"/>`+
  `</svg>`;
 }
 if(theme==='mastery'){
  return `<svg class="dc-st-emblem" viewBox="0 0 20 20" aria-hidden="true">`+
   `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#6366f1"/></linearGradient></defs>`+
   `<polygon points="10,2 17,10 10,18 3,10" fill="url(#${g})" stroke="currentColor" stroke-opacity="0.34" stroke-width="0.9" stroke-linejoin="round"/>`+
   `<polygon points="10,5.2 13.8,10 10,14.8 6.2,10" fill="#ffffff" opacity="0.58"/>`+
   `<path d="M10 2V18M3 10H17" stroke="#ffffff" stroke-opacity="0.46" stroke-width="0.7"/>`+
  `</svg>`;
 }
 if(theme==='event'){
  return `<svg class="dc-st-emblem" viewBox="0 0 20 20" aria-hidden="true">`+
   `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff8d6"/><stop offset="50%" stop-color="#fb923c"/><stop offset="100%" stop-color="#db2777"/></linearGradient></defs>`+
   `<circle cx="10" cy="8.8" r="5.6" fill="url(#${g})" stroke="currentColor" stroke-opacity="0.3" stroke-width="0.8"/>`+
   `<path d="M7.2 13.6L5.8 18.2L10 16.3L14.2 18.2L12.8 13.6" fill="none" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`+
   `<path d="M10 5.3L11.1 7.7L13.5 8.8L11.1 9.9L10 12.3L8.9 9.9L6.5 8.8L8.9 7.7Z" fill="#ffffff"/>`+
  `</svg>`;
 }
 return `<svg class="dc-st-emblem" viewBox="0 0 20 20" aria-hidden="true">`+
  `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="52%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#818cf8"/></linearGradient></defs>`+
  `<polygon points="10,2.6 16.4,10 10,17.4 3.6,10" fill="url(#${g})" stroke="currentColor" stroke-opacity="0.3" stroke-width="0.9"/>`+
  `<polygon points="10,6.2 13.2,10 10,13.8 6.8,10" fill="#ffffff" opacity="0.62"/>`+
 `</svg>`;
}

function archetypeTailSvg(theme){
 if(theme==='course'){
  return '<svg class="dc-st-tail" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4L9 9L4 14M10 4L15 9L10 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 }
 if(theme==='easter'){
  return '<svg class="dc-st-tail" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2.5L10.3 7.7L15.5 9L10.3 10.3L9 15.5L7.7 10.3L2.5 9L7.7 7.7Z" fill="currentColor"/></svg>';
 }
 if(theme==='mastery'){
  return '<svg class="dc-st-tail" viewBox="0 0 18 18" aria-hidden="true"><polygon points="9,3 14.5,9 9,15 3.5,9" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="2" fill="currentColor"/></svg>';
 }
 return '<svg class="dc-st-tail" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 9H13M9 5L13 9L9 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function renderSiteTrophyHtml(it,{compact=false,dense=false}={}){
 if(!it||!it.name)return '';
 const spec=resolveSiteTrophySpec(it);
 if(spec.theme==='vinyl')return renderVinylSiteTrophy(spec,{compact,dense});

 const classes=[
  'dc-site-trophy',
  'is-code',
  'is-plate',
  'theme-'+spec.theme,
  'tone-'+spec.tone,
  spec.fxClass,
  'dc-rarity-'+spec.rarity,
  compact?'is-compact':'',
  dense?'dc-fx-dense':'',
  spec.fxEnabled?'':'dc-st-fx-off'
 ].filter(Boolean).join(' ');

 const title=hEsc(spec.name);
 return `<span class="${classes}" data-trophy-theme="${hEsc(spec.theme)}" data-trophy-rarity="${hEsc(spec.rarity)}" data-trophy-source="${spec.upgradedFromAsset?'upgraded-art':'plate'}" title="${title}">`+
  `<span class="dc-st-bezel">`+
   `<span class="dc-st-stage">`+
    `<span class="dc-st-facets" aria-hidden="true"></span>`+
    `<span class="dc-st-emblem-slot" aria-hidden="true">${archetypeEmblemSvg(spec.theme)}</span>`+
    `<span class="dc-st-title">${title}</span>`+
    `<span class="dc-st-tail-slot" aria-hidden="true">${archetypeTailSvg(spec.theme)}</span>`+
    `<span class="dc-st-sheen" aria-hidden="true"></span>`+
   `</span>`+
  `</span>`+
 `</span>`;
}

if(typeof window!=='undefined'){
 window.dcCollectibleFxClass=dcCollectibleFxClass;
 window.resolveSiteTrophySpec=resolveSiteTrophySpec;
 window.renderSiteTrophyHtml=renderSiteTrophyHtml;
}
})();
