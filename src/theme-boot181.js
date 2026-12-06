(()=>{
 try{
  if(location.pathname==='/qq-bot/render')return;
  const VALID=['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin'];
  const COLORS={xvx:'#eef4ff',mate:'#fff7ed',luminous:'#f0f9ff',sun:'#fef9c3',new:'#e0f2fe',paradiselost:'#0f1024',crystal:'#ecfeff',amazon:'#dcfce7',star:'#0b1224',air:'#e0f2fe',origin:'#161214'};
  const resolveAuto=ver=>{
   const v=Number(ver);
   if(v>=25000)return 'mate';
   if(v>=23000)return 'xvx';
   if(v>=22000)return 'luminous';
   if(v>=21000)return 'sun';
   if(v>=20000)return 'new';
   if(v>=15000)return 'paradiselost';
   if(v>=14000)return 'crystal';
   if(v>=13000)return 'amazon';
   if(v>=12000)return 'star';
   if(v>=11000)return 'air';
   if(v>0)return 'origin';
   return 'xvx';
  };
  let pref='auto',ver=24527,uiStyle='classic',cleanScheme=null,lowMotion=false,copyrightSafe=false;
  try{
   const q=new URLSearchParams(location.search).get('ui');
   if(q==='clean'||q==='classic')uiStyle=q;
   else if(localStorage.getItem('chuni-ui-style')==='clean')uiStyle='clean';
   const cs=localStorage.getItem('chuni-clean-scheme');
   if(cs==='light'||cs==='dark')cleanScheme=cs;
   const p=localStorage.getItem('chuni-art-theme');
   if(p==='auto'||VALID.includes(p))pref=p;
   const cv=Number(localStorage.getItem('chuni-constant-version'));
   if(Number.isFinite(cv)&&cv>0)ver=cv;
   lowMotion=localStorage.getItem('chuni-low-motion')==='true';
   copyrightSafe=localStorage.getItem('chuni-copyright-safe')==='1';
  }catch{}
  const classicTheme=pref==='auto'?resolveAuto(ver):pref;
  const isClean=uiStyle==='clean';
  const sysDark=typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
  const resolvedScheme=cleanScheme||(sysDark?'dark':'light');
  const effectiveTheme=isClean?(resolvedScheme==='dark'?'paradiselost':'xvx'):classicTheme;
  const root=document.documentElement;
  root.dataset.artTheme=effectiveTheme;
  root.dataset.artPreference=pref;
  if(isClean){
   root.dataset.uiStyle='clean';
   root.dataset.cleanScheme=resolvedScheme;
  }else{
   delete root.dataset.uiStyle;
   delete root.dataset.cleanScheme;
  }
  if(copyrightSafe)root.dataset.copyrightSafe='1';
  else delete root.dataset.copyrightSafe;
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta){
   meta.content=isClean?(resolvedScheme==='dark'?'#0b1120':'#f8fafc'):(COLORS[effectiveTheme]||'#fbc900');
  }
  const csMeta=document.querySelector('meta[name="color-scheme"]');
  if(csMeta){
   csMeta.content=isClean?(cleanScheme||'light dark'):'light dark';
  }
  try{
   document.cookie='chuni_art_theme='+encodeURIComponent(classicTheme)+'; Path=/; Max-Age=31536000; SameSite=Lax';
   document.cookie='chuni_ui_style='+encodeURIComponent(uiStyle)+'; Path=/; Max-Age=31536000; SameSite=Lax';
   document.cookie='chuni_clean_scheme='+encodeURIComponent(cleanScheme||'')+'; Path=/; Max-Age=31536000; SameSite=Lax';
  }catch{}
  const applyBody=()=>{
   const b=document.body;
   if(!b)return false;
   if(b.dataset.artTheme!==effectiveTheme)b.dataset.artTheme=effectiveTheme;
   if(b.dataset.artPreference!==pref)b.dataset.artPreference=pref;
   if(isClean){
    b.dataset.uiStyle='clean';
    b.dataset.cleanScheme=resolvedScheme;
   }else{
    delete b.dataset.uiStyle;
    delete b.dataset.cleanScheme;
   }
   if(lowMotion&&!b.classList.contains('lowmotion'))b.classList.add('lowmotion');
   if(!isClean&&effectiveTheme!=='xvx'){
    const logoSrc='/theme/art-'+effectiveTheme+'-logo';
    const bImg=b.querySelector('.brand>img');
    if(bImg&&bImg.getAttribute('src')!==logoSrc)bImg.setAttribute('src',logoSrc);
    const fImg=b.querySelector('.footer-identity img');
    if(fImg&&fImg.getAttribute('src')!==logoSrc)fImg.setAttribute('src',logoSrc);
   }
   return true;
  };
  if(!applyBody()&&typeof MutationObserver==='function'){
   const mo=new MutationObserver(()=>{
    if(applyBody()&&document.querySelector('.footer-identity img'))mo.disconnect();
   });
   mo.observe(root,{childList:true,subtree:true});
   document.addEventListener('DOMContentLoaded',()=>{applyBody();mo.disconnect();},{once:true});
  }
 }catch{}
})();
