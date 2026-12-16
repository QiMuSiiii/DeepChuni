// DeepChuni v240 · LXNS (Mantine AppShell) Clean Skin Controller
// Zero cloned tab DOM, zero MutationObserver: relocates the single semantic nav.tabs into a crisp
// LXNS-style left sidebar (desktop fixed 256px / mobile slide-over drawer) and removes the mascot card.
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof document==='undefined')return;
 if(location.pathname==='/qq-bot/render')return;

 const STYLE_KEY='chuni-ui-style';
 const SCHEME_KEY='chuni-clean-scheme';
 const darkMq=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;

 const VIEW_META={
  profile:{title:'个人主页',sub:'玩家资料、Rating 与总 OP 概览'},
  records:{title:'乐曲成绩',sub:'B50 分表、全部谱面与最近游玩'},
  op:{title:'分类 OP',sub:'按等级、难度、版本与曲风追踪进度'},
  versions:{title:'收藏品进度',sub:'版本制霸称号与地图进度追踪'},
  community:{title:'统计数据',sub:'站内与站外谱面达成率对照'},
  calculator:{title:'计算器',sub:'单谱 OP 与单曲 Rating 精确测算'},
  leaderboard:{title:'排行榜',sub:'站内 OP、Rating、单曲与角色排行'},
  games:{title:'小游戏',sub:'每日挑战、单人猜歌与多人联机房'}
 };

 // Tabler-style crisp 18px line icons (exact Mantine / LXNS aesthetic)
 const ICONS={
  menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg>',
  profile:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
  records:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  op:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15v2m4-7v7m4-11v11m4-6v6"/></svg>',
  versions:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5"/></svg>',
  community:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M4 15l4-5 4 3 4-6 4 4"/></svg>',
  calculator:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>',
  leaderboard:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3"/></svg>',
  games:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.5" width="19" height="11" rx="4"/><path d="M7.5 10v4m-2-2h4m5.5-1h.01M17 13h.01"/></svg>',
  'mixed-b50':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/></svg>',
  rating:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  'op-advice':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>',
  todo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
  export:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/></svg>',
  toolbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5 5 0 0 1-6.9 6.9l-6.6 6.6a2.1 2.1 0 0 1-3-3l6.6-6.6a5 5 0 0 1 6.9-6.9l-3.1 3.1z"/></svg>',
  players:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 11.5a3 3 0 1 0 0-6M21 19a5 5 0 0 0-3.5-4.8"/></svg>',
  wish:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-8.5 8.5 8.6 8.6 0 0 1-3.8-.9L3 21l1.4-5.2A8.5 8.5 0 1 1 21 12z"/></svg>',
  help:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.8 2.1c-.9.5-1.3 1-1.3 1.9v.5"/><path d="M12 17.5h.01"/></svg>'
 };

 let active=false;
 let drawerOpen=false;
 let savedMotionBeforeClean=null;
 let shellMounted=false;
 let navOrigParent=null;
 let navOrigNext=null;
 let quickOrigParent=null;
 let quickOrigNext=null;
 let brandOrigText='';
 let headingOrigText='';
 let activeViewKey='profile';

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

 function setDrawerOpen(next){
  drawerOpen=Boolean(next&&active);
  document.body?.classList.toggle('clean-drawer-open240',drawerOpen);
  const btn=document.getElementById('lxnsDrawerBtn240');
  if(btn){
   btn.setAttribute('aria-expanded',String(drawerOpen));
   btn.setAttribute('aria-label',drawerOpen?'关闭导航菜单':'打开导航菜单');
   btn.innerHTML=drawerOpen?ICONS.close:ICONS.menu;
  }
  const bd=document.getElementById('lxnsBackdrop240');
  if(bd)bd.hidden=!drawerOpen;
 }

 function syncThemeIconButton(){
  const btn=document.getElementById('lxnsThemeBtn240');
  if(!btn)return;
  const resolved=resolveScheme(readScheme());
  const isDark=resolved==='dark';
  btn.innerHTML=isDark?ICONS.sun:ICONS.moon;
  btn.title=isDark?'切换为浅色模式':'切换为深色模式';
  btn.setAttribute('aria-label',isDark?'切换为浅色模式':'切换为深色模式');
 }

 function syncViewHeading(view){
  if(view)activeViewKey=view;
  if(!active)return;
  const h1=document.querySelector('.workspace-heading h1');
  if(!h1)return;
  if(!headingOrigText)headingOrigText=h1.textContent||'DeepChuni';
  const curTab=activeViewKey||document.querySelector('nav.tabs .tab.active')?.dataset?.tab||'profile';
  const meta=VIEW_META[curTab]||VIEW_META.profile;
  if(h1.textContent!==meta.title)h1.textContent=meta.title;
 }

 function runSidebarTool(toolId){
  setDrawerOpen(false);
  if(toolId==='toolbox'){
   if(typeof openToolboxDialog==='function')openToolboxDialog();
   return;
  }
  if(toolId==='export'){
   if(typeof openShareExport==='function')openShareExport('b50');
   return;
  }
  if(toolId==='players'){
   document.getElementById('accountsBtn')?.click();
   return;
  }
  if(toolId==='wish'){
   document.getElementById('siteFeedbackBtn')?.click();
   return;
  }
  if(toolId==='help'){
   document.getElementById('helpBtn')?.click();
   return;
  }
  if(typeof runHomeTool==='function'){
   runHomeTool(toolId);
  }
 }

 function mountLxnsShell(){
  if(shellMounted)return;
  const head=document.querySelector('body > header .head');
  const brand=head?.querySelector('.brand');
  const headRight=head?.querySelector('.headright');
  const sidebar=document.getElementById('sidebar');
  const nav=document.querySelector('nav.tabs');
  if(!head||!brand||!sidebar||!nav)return;
  shellMounted=true;

  // 1. Mobile drawer toggle button (left of brand, just like LXNS)
  if(!document.getElementById('lxnsDrawerBtn240')){
   const menuBtn=document.createElement('button');
   menuBtn.type='button';
   menuBtn.id='lxnsDrawerBtn240';
   menuBtn.className='lxns-icon-btn240 lxns-drawer-btn240';
   menuBtn.setAttribute('aria-controls','sidebar');
   menuBtn.setAttribute('aria-expanded','false');
   menuBtn.setAttribute('aria-label','打开导航菜单');
   menuBtn.innerHTML=ICONS.menu;
   menuBtn.onclick=()=>setDrawerOpen(!drawerOpen);
   head.prepend(menuBtn);
  }

  // 2. Brand icon + concise title + subtle game badge
  const brandSpan=brand.querySelector('span:not(.lxns-brand-badge240)');
  if(brandSpan){
   if(!brandOrigText)brandOrigText=brandSpan.textContent||'DeepChuni | 深度查分';
   brandSpan.textContent='DeepChuni';
  }
  if(!brand.querySelector('.lxns-whale-ico240')){
   const ico=document.createElement('img');
   ico.className='lxns-whale-ico240';
   ico.src='/favicon-192.png';
   ico.alt='';
   ico.setAttribute('aria-hidden','true');
   ico.width=26;ico.height=26;
   brand.prepend(ico);
  }
  if(!brand.querySelector('.lxns-brand-badge240')){
   const badge=document.createElement('span');
   badge.className='lxns-brand-badge240';
   badge.textContent='中二节奏';
   brand.append(badge);
  }

  // 3. LXNS signature soft-blue Light/Dark toggle icon button in header right
  if(headRight&&!document.getElementById('lxnsThemeBtn240')){
   const tBtn=document.createElement('button');
   tBtn.type='button';
   tBtn.id='lxnsThemeBtn240';
   tBtn.className='lxns-icon-btn240 lxns-theme-btn240';
   tBtn.onclick=()=>{
    const cur=resolveScheme(readScheme());
    applyScheme(cur==='dark'?'light':'dark',{persist:true});
   };
   const accBtn=document.getElementById('siteAccountBtn');
   if(accBtn&&accBtn.parentElement===headRight)headRight.insertBefore(tBtn,accBtn);
   else headRight.append(tBtn);
  }
  syncThemeIconButton();

  // 4. Mobile drawer backdrop
  if(!document.getElementById('lxnsBackdrop240')){
   const bd=document.createElement('div');
   bd.id='lxnsBackdrop240';
   bd.className='lxns-backdrop240';
   bd.hidden=true;
   bd.onclick=()=>setDrawerOpen(false);
   document.body.append(bd);
  }

  // 5. Build LXNS navigation rail inside #sidebar & relocate the real nav.tabs into it
  let rail=document.getElementById('lxnsNavRail240');
  if(!rail){
   rail=document.createElement('div');
   rail.id='lxnsNavRail240';
   rail.className='lxns-nav-rail240';
   rail.innerHTML=
    `<div class="lxns-nav-scroll240">`+
     `<div class="lxns-nav-group240" data-lxns-slot="tabs"></div>`+
     `<hr class="lxns-nav-divider240">`+
     `<div class="lxns-nav-label240">常用工具</div>`+
     `<div class="lxns-nav-group240" role="group" aria-label="常用工具">`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="mixed-b50"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS['mixed-b50']}</span><span>自定义分表</span></button>`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="rating"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.rating}</span><span>推 Rating 建议</span></button>`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="op"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS['op-advice']}</span><span>补 OP 建议</span></button>`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="todo"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.todo}</span><span>待打清单</span></button>`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="export"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.export}</span><span>导出成绩图</span></button>`+
      `<button type="button" class="lxns-nav-link240" data-lxns-tool="toolbox"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.toolbox}</span><span>全部工具箱</span></button>`+
     `</div>`+
    `</div>`+
    `<div class="lxns-nav-foot240">`+
     `<div class="lxns-foot-links240">`+
      `<button type="button" class="lxns-foot-btn240" data-lxns-tool="players"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.players}</span><span>切换玩家</span></button>`+
      `<button type="button" class="lxns-foot-btn240" data-lxns-tool="wish"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.wish}</span><span>许愿箱</span></button>`+
      `<button type="button" class="lxns-foot-btn240" data-lxns-tool="help"><span class="lxns-nav-ico240" aria-hidden="true">${ICONS.help}</span><span>帮助文档</span></button>`+
     `</div>`+
     `<div class="lxns-foot-skin240" data-lxns-slot="skin"></div>`+
    `</div>`;
   rail.querySelectorAll('[data-lxns-tool]').forEach(btn=>{
    btn.onclick=()=>runSidebarTool(btn.dataset.lxnsTool);
   });
   sidebar.prepend(rail);
  }

  // Move real nav.tabs (preserving .tabs-shell if present) into the sidebar primary slot
  const navNode=nav.parentElement?.classList.contains('tabs-shell')?nav.parentElement:nav;
  const tabSlot=rail.querySelector('[data-lxns-slot="tabs"]');
  if(tabSlot&&navNode.parentElement!==tabSlot){
   navOrigParent=navNode.parentElement;
   navOrigNext=navNode.nextSibling;
   tabSlot.append(navNode);
  }

  // Decorate each real .tab button with crisp Tabler icon + close mobile drawer on click
  nav.querySelectorAll('.tab[data-tab]').forEach(btn=>{
   const key=btn.dataset.tab;
   if(!btn.querySelector('.lxns-nav-ico240')&&ICONS[key]){
    const ico=document.createElement('span');
    ico.className='lxns-nav-ico240';
    ico.setAttribute('aria-hidden','true');
    ico.innerHTML=ICONS[key];
    btn.prepend(ico);
   }
   if(!btn.dataset.lxnsClickBound240){
    btn.dataset.lxnsClickBound240='1';
    btn.addEventListener('click',()=>{
     if(!active)return;
     setDrawerOpen(false);
     syncViewHeading(key);
     if(window.scrollY>120)window.scrollTo({top:0,behavior:'auto'});
    });
   }
  });

  // Move #skinQuickBar200 cleanly into sidebar footer (zero clutter in top page heading!)
  const quickBar=document.getElementById('skinQuickBar200');
  const skinSlot=rail.querySelector('[data-lxns-slot="skin"]');
  if(quickBar&&skinSlot&&quickBar.parentElement!==skinSlot){
   quickOrigParent=quickBar.parentElement;
   quickOrigNext=quickBar.nextSibling;
   skinSlot.append(quickBar);
  }

  syncViewHeading();
 }

 function unmountLxnsShell(){
  setDrawerOpen(false);
  if(!shellMounted)return;
  shellMounted=false;

  // Restore real nav.tabs back to its exact original place in main section
  const nav=document.querySelector('nav.tabs');
  if(nav){
   nav.querySelectorAll('.lxns-nav-ico240').forEach(el=>el.remove());
   const navNode=nav.parentElement?.classList.contains('tabs-shell')?nav.parentElement:nav;
   if(navOrigParent){
    if(navOrigNext&&navOrigNext.parentElement===navOrigParent)navOrigParent.insertBefore(navNode,navOrigNext);
    else navOrigParent.prepend(navNode);
   }
  }
  navOrigParent=null;navOrigNext=null;

  // Restore #skinQuickBar200 back to .workspace-heading
  const quickBar=document.getElementById('skinQuickBar200');
  if(quickBar&&quickOrigParent){
   if(quickOrigNext&&quickOrigNext.parentElement===quickOrigParent)quickOrigParent.insertBefore(quickBar,quickOrigNext);
   else quickOrigParent.append(quickBar);
  }
  quickOrigParent=null;quickOrigNext=null;

  // Remove injected LXNS chrome cleanly
  document.getElementById('lxnsNavRail240')?.remove();
  document.getElementById('lxnsDrawerBtn240')?.remove();
  document.getElementById('lxnsThemeBtn240')?.remove();
  document.getElementById('lxnsBackdrop240')?.remove();
  document.querySelector('body > header .brand .lxns-whale-ico240')?.remove();
  document.querySelector('body > header .brand .lxns-brand-badge240')?.remove();

  // Restore classic brand & heading text
  const brandSpan=document.querySelector('body > header .brand span');
  if(brandSpan&&brandOrigText)brandSpan.textContent=brandOrigText;
  const h1=document.querySelector('.workspace-heading h1');
  if(h1&&headingOrigText)h1.textContent=headingOrigText;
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
  if(metaTheme)metaTheme.content=resolved==='dark'?'#1a1b1e':'#ffffff';
  syncThemeIconButton();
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
   mountLxnsShell();
   applyScheme(schemePref,{persist:false});
  }else{
   unmountLxnsShell();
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
   `<button type="button" class="skin-seg-btn200" data-skin-scheme="system" aria-pressed="${cur===null}" title="跟随系统（${sysText}）">自动</button>`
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
   `<button type="button" class="btn small skin-exit-btn200" id="skinExitClean200" title="切回街机 11 主题">切回街机主题</button>`;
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
    `<div class="skin-block-head200"><strong>界面皮肤</strong><span>随时切换风格，功能与数据一致</span></div>`+
    `<div class="skin-mode-grid200" role="group" aria-label="界面皮肤切换">`+
     `<button type="button" class="skin-mode-card200${!active?' is-active':''}" data-skin-style="classic" aria-pressed="${!active}"><b>街机 11 主题</b><small>历代 CHUNITHM 官方美术与场景</small></button>`+
     `<button type="button" class="skin-mode-card200${active?' is-active':''}" data-skin-style="clean" aria-pressed="${active}"><b>极简清爽皮肤</b><small>落雪风格左侧导航，无角色干扰</small></button>`+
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
  panel.innerHTML=
   `<div class="toolbox-exp-row174">`+
    `<div class="toolbox-exp-copy174">`+
     `<div class="toolbox-exp-titleline239"><label for="cleanUiSwitch174"><strong>极简清爽皮肤</strong></label><span class="toolbox-exp-tag174">浅色 / 深色 / 自动</span></div>`+
     `<small>落雪风格左侧导航菜单，无角色干扰，随时可切回街机 11 主题。</small>`+
    `</div>`+
    `<label class="clean-switch-control174 is-fallback" aria-label="切换极简清爽皮肤">`+
     `<input type="checkbox" id="cleanUiSwitch174" ${active?'checked':''}>`+
     `<span class="clean-switch-slider174" aria-hidden="true"></span>`+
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
  syncThemeIconButton();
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

  document.addEventListener('keydown',e=>{
   if(typeof DialogStack!=='undefined'&&DialogStack.hasOpen())return;
   if(e.key==='Escape'&&drawerOpen)setDrawerOpen(false);
  });

  if(darkMq){
   const onMqChange=()=>{
    if(readScheme()===null){
     applyScheme(null,{persist:false});
    }else{
     syncAllControls();
    }
   };
   if(typeof darkMq.addEventListener==='function')darkMq.addEventListener('change',onMqChange);
   else if(typeof darkMq.addListener==='function')darkMq.addListener(onMqChange);
  }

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
  setDrawerOpen,
  syncView:syncViewHeading,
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
