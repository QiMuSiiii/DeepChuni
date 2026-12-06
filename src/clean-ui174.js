// DeepChuni v200 · Pure-CSS Single-Skeleton Clean Skin Controller
// Zero cloned DOM, zero MutationObserver mirroring loops: styles the single semantic DOM via [data-ui-style="clean"] & <meta name="color-scheme">.
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof document==='undefined')return;
 if(location.pathname==='/qq-bot/render')return;

 const STYLE_KEY='chuni-ui-style';
 const SCHEME_KEY='chuni-clean-scheme';
 const darkMq=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;

 let active=false;
 let savedMotionBeforeClean=null;
 let nativeSwitchSupported=null;

 function supportsNativeSwitch(){
  if(nativeSwitchSupported!==null)return nativeSwitchSupported;
  try{
   const el=document.createElement('input');
   el.type='checkbox';
   el.setAttribute('switch','');
   nativeSwitchSupported=('switch' in el);
  }catch{
   nativeSwitchSupported=false;
  }
  return nativeSwitchSupported;
 }

 function syncSkinCookies(style,scheme){
  try{
   document.cookie='chuni_ui_style='+encodeURIComponent(style==='clean'?'clean':'classic')+'; Path=/; Max-Age=31536000; SameSite=Lax';
   const sc=(scheme==='light'||scheme==='dark')?scheme:'';
   document.cookie='chuni_clean_scheme='+encodeURIComponent(sc)+'; Path=/; Max-Age=31536000; SameSite=Lax';
  }catch{}
 }

 function readStyle(){
  try{
   const q=new URLSearchParams(location.search).get('ui');
   if(q==='clean'||q==='classic')return q;
   return localStorage.getItem(STYLE_KEY)==='clean'?'clean':'classic';
  }catch{
   return 'classic';
  }
 }

 function readScheme(){
  try{
   const v=localStorage.getItem(SCHEME_KEY);
   return (v==='light'||v==='dark')?v:null;
  }catch{
   return null;
  }
 }

 function resolveScheme(pref){
  if(pref==='light'||pref==='dark')return pref;
  return darkMq?.matches?'dark':'light';
 }

 function systemSchemeLabel(){
  return darkMq?.matches?'当前深色':'当前浅色';
 }

 function applyScheme(pref,opts={}){
  const persist=opts.persist!==false;
  const normalized=(pref==='light'||pref==='dark')?pref:null;
  if(persist){
   try{
    if(normalized)localStorage.setItem(SCHEME_KEY,normalized);
    else localStorage.removeItem(SCHEME_KEY);
   }catch{}
  }
  syncSkinCookies(active?'clean':'classic',normalized);
  const resolved=resolveScheme(normalized);
  const metaColorScheme=document.querySelector('meta[name="color-scheme"]');
  if(metaColorScheme){
   metaColorScheme.content=active?(normalized||'light dark'):'light dark';
  }
  if(!active){
   delete document.documentElement.dataset.cleanScheme;
   delete document.body?.dataset?.cleanScheme;
   syncAllControls();
   return;
  }
  document.documentElement.dataset.cleanScheme=resolved;
  if(document.body)document.body.dataset.cleanScheme=resolved;
  // Pin underlying base theme to match Clean scheme (xvx for light, paradiselost for dark) so no inverted theme rules leak
  const cleanBaseTheme=resolved==='dark'?'paradiselost':'xvx';
  document.documentElement.dataset.artTheme=cleanBaseTheme;
  if(document.body)document.body.dataset.artTheme=cleanBaseTheme;
  document.getElementById('artThemeCss198')?.remove();
  const metaTheme=document.querySelector('meta[name="theme-color"]');
  if(metaTheme)metaTheme.content=resolved==='dark'?'#0b1120':'#f8fafc';
  syncAllControls();
 }

 function applyStyle(style,opts={}){
  const wantClean=style==='clean';
  const persist=opts.persist!==false;
  const schemePref=readScheme();
  if(persist){
   try{localStorage.setItem(STYLE_KEY,wantClean?'clean':'classic');}catch{}
  }
  syncSkinCookies(wantClean?'clean':'classic',schemePref);
  active=wantClean;
  const root=document.documentElement;
  const body=document.body;
  if(wantClean){
   if(typeof window.ensureCss198==='function')window.ensureCss198('clean','cleanUiCss198');
   root.dataset.uiStyle='clean';
   if(body)body.dataset.uiStyle='clean';
   if(body&&savedMotionBeforeClean===null){
    savedMotionBeforeClean=body.classList.contains('lowmotion');
   }
   if(body)body.classList.add('lowmotion');
   applyScheme(schemePref,{persist:false});
  }else{
   delete root.dataset.uiStyle;
   delete root.dataset.cleanScheme;
   if(body){
    delete body.dataset.uiStyle;
    delete body.dataset.cleanScheme;
    if(savedMotionBeforeClean!==null){
     body.classList.toggle('lowmotion',savedMotionBeforeClean);
     savedMotionBeforeClean=null;
    }
   }
   const metaColorScheme=document.querySelector('meta[name="color-scheme"]');
   if(metaColorScheme)metaColorScheme.content='light dark';
   if(typeof applyVisualTheme==='function')applyVisualTheme();
   syncAllControls();
  }
  if(typeof updateThemeNavigation==='function')updateThemeNavigation();
  if(opts.announce&&typeof toast==='function'){
   toast(wantClean?'已切换至极简清爽皮肤':'已切回经典街机主题');
  }
 }

 function schemeButtonsHtml(){
  const cur=readScheme();
  const sysText=systemSchemeLabel();
  return (
   `<button type="button" class="skin-seg-btn200" data-skin-scheme="light" aria-pressed="${cur==='light'}">浅色</button>`+
   `<button type="button" class="skin-seg-btn200" data-skin-scheme="dark" aria-pressed="${cur==='dark'}">深色</button>`+
   `<button type="button" class="skin-seg-btn200" data-skin-scheme="system" aria-pressed="${cur===null}" title="跟随系统（${sysText}）">自动 · ${sysText.slice(2)}</button>`
  );
 }

 function wireSchemeButtons(container){
  container.querySelectorAll('[data-skin-scheme]').forEach(btn=>{
   btn.onclick=()=>{
    const v=btn.dataset.skinScheme;
    if(!active)applyStyle('clean',{persist:true,announce:false});
    applyScheme(v==='system'?null:v,{persist:true});
   };
  });
 }

 function syncQuickBar(){
  const bar=document.getElementById('skinQuickBar200');
  if(!bar)return;
  bar.hidden=!active;
  if(!active)return;
  bar.innerHTML=
   `<div class="skin-scheme-seg200" role="group" aria-label="极简皮肤色彩方案">${schemeButtonsHtml()}</div>`+
   `<button type="button" class="btn small skin-exit-btn200" id="skinExitClean200">切回街机主题</button>`;
  wireSchemeButtons(bar);
  const exitBtn=bar.querySelector('#skinExitClean200');
  if(exitBtn)exitBtn.onclick=()=>applyStyle('classic',{persist:true,announce:true});
 }

 function mountAppearance(){
  const host=document.getElementById('skinStyleMount200');
  if(!host)return;
  const curScheme=readScheme();
  const sysText=systemSchemeLabel();
  host.innerHTML=
   `<div class="skin-block200">`+
    `<div class="skin-block-head200"><strong>界面皮肤</strong><span>即时切换风格，保留全部功能与数据</span></div>`+
    `<div class="skin-mode-grid200" role="group" aria-label="界面皮肤切换">`+
     `<button type="button" class="skin-mode-card200${!active?' is-active':''}" data-skin-style="classic" aria-pressed="${!active}"><b>街机 11 主题</b><small>历代 CHUNITHM 官方美术与动态场景</small></button>`+
     `<button type="button" class="skin-mode-card200${active?' is-active':''}" data-skin-style="clean" aria-pressed="${active}"><b>极简清爽皮肤</b><small>零动效扁平高对比，专注数据阅读</small></button>`+
    `</div>`+
    `<div class="skin-scheme-row200"${active?'':' hidden'}>`+
     `<span class="skin-scheme-label200">色彩方案 <small>（系统：${sysText}）</small></span>`+
     `<div class="skin-scheme-seg200" role="group" aria-label="极简皮肤色彩方案">`+
      `<button type="button" class="skin-seg-btn200" data-skin-scheme="light" aria-pressed="${curScheme==='light'}">浅色</button>`+
      `<button type="button" class="skin-seg-btn200" data-skin-scheme="dark" aria-pressed="${curScheme==='dark'}">深色</button>`+
      `<button type="button" class="skin-seg-btn200" data-skin-scheme="system" aria-pressed="${curScheme===null}">跟随系统（${sysText}）</button>`+
     `</div>`+
    `</div>`+
   `</div>`;
  host.querySelectorAll('[data-skin-style]').forEach(btn=>{
   btn.onclick=()=>{
    const next=btn.dataset.skinStyle==='clean'?'clean':'classic';
    if((next==='clean')===active)return;
    applyStyle(next,{persist:true,announce:true});
   };
  });
  wireSchemeButtons(host);
 }

 function mountToolbox(bodyArg,dlgArg){
  const dlg=dlgArg||document.getElementById('toolboxDialog');
  const body=bodyArg||dlg?.querySelector('.insight-body');
  if(!body)return;
  body.querySelector('.toolbox-exp-panel174')?.remove();
  const panel=document.createElement('section');
  panel.className='toolbox-exp-panel174';
  panel.setAttribute('aria-label','界面皮肤');
  const useNative=supportsNativeSwitch();
  panel.innerHTML=
   `<div class="toolbox-exp-head174"><span class="toolbox-exp-tag174">界面风格</span><span class="toolbox-exp-note174">随时切换，数据与功能 100% 一致</span></div>`+
   `<div class="toolbox-exp-row174">`+
    `<div class="toolbox-exp-copy174">`+
     `<label for="cleanUiSwitch174"><strong>极简清爽皮肤（浅色 / 深色 / 自动）</strong></label>`+
     `<small>零动效扁平高对比皮肤，随时可在此或「外观设置」切回街机 11 主题。</small>`+
    `</div>`+
    `<label class="clean-switch-control174 ${useNative?'is-native':'is-fallback'}" aria-label="切换极简清爽皮肤">`+
     `<input type="checkbox" id="cleanUiSwitch174" ${useNative?'switch':''} ${active?'checked':''}>`+
     (useNative?'':'<span class="clean-switch-slider174" aria-hidden="true"></span>')+
    `</label>`+
   `</div>`;
  body.append(panel);
  const input=panel.querySelector('#cleanUiSwitch174');
  if(input){
   input.onchange=()=>{
    const nextClean=input.checked;
    if(dlg?.open)dlg.close();
    applyStyle(nextClean?'clean':'classic',{persist:true,announce:true});
   };
  }
 }

 function syncAllControls(){
  syncQuickBar();
  mountAppearance();
  const sw=document.getElementById('cleanUiSwitch174');
  if(sw)sw.checked=active;
 }

 function init(){
  const initialStyle=readStyle();
  if(initialStyle==='clean'){
   applyStyle('clean',{persist:false,announce:false});
  }else{
   active=false;
   syncSkinCookies('classic',readScheme());
   syncAllControls();
  }

  if(darkMq){
   const onMqChange=()=>{
    // Never remove stored explicit override; only update resolved scheme when in System mode.
    if(readScheme()===null){
     applyScheme(null,{persist:false});
    }else{
     syncAllControls();
    }
   };
   if(typeof darkMq.addEventListener==='function')darkMq.addEventListener('change',onMqChange);
   else if(typeof darkMq.addListener==='function')darkMq.addListener(onMqChange);
  }

  // Keep multiple browser tabs synchronized without polling
  window.addEventListener('storage',e=>{
   if(e.key===STYLE_KEY){
    const next=e.newValue==='clean'?'clean':'classic';
    if((next==='clean')!==active)applyStyle(next,{persist:false,announce:false});
   }else if(e.key===SCHEME_KEY){
    const next=(e.newValue==='light'||e.newValue==='dark')?e.newValue:null;
    applyScheme(next,{persist:false});
   }
  });
 }

 window.DeepChuniCleanUI174={
  isActive:()=>active,
  setStyle:(s)=>applyStyle(s,{persist:true,announce:true}),
  setScheme:(s)=>applyScheme(s,{persist:true}),
  getScheme:readScheme,
  resolvedScheme:()=>resolveScheme(readScheme()),
  mountToolbox,
  mountAppearance,
  sync:syncAllControls
 };

 if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',init,{once:true});
 }else{
  init();
 }
})();
