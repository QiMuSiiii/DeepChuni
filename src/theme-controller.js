// The visual theme is independent of score calculations and source ownership.
const ART_THEME_VALUES117=['auto','xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin'];
const ART_THEME_META142={
 xvx:'X-VERSE-X',
 mate:'MATE',
 luminous:'LUMINOUS',
 sun:'SUN',
 new:'NEW',
 paradiselost:'PARADISE LOST',
 crystal:'CRYSTAL',
 amazon:'AMAZON',
 star:'STAR',
 air:'AIR',
 origin:'ORIGIN'
};
function readArtThemePreference(){try{const value=localStorage.getItem('chuni-art-theme');return ART_THEME_VALUES117.includes(value)?value:'auto';}catch{return 'auto';}}
function resolvedArtTheme(preference=readArtThemePreference(),version=constantVersion){
 if(preference!=='auto')return ART_THEME_VALUES117.includes(preference)?preference:'xvx';
 const v=Number(version);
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
}
function artThemeOptions(){return '<option value="auto">自动</option>'+ART_THEME_VALUES117.slice(1).map(id=>'<option value="'+id+'">'+ART_THEME_META142[id]+'</option>').join('');}
function artThemeDisplayName(theme){return ART_THEME_META142[theme]||'X-VERSE-X';}
let navOverflowRaf85=0;
function syncThemeNavigation85(){const nav=document.querySelector('.tabs');if(!nav)return;let shell=nav.parentElement;if(!shell.classList.contains('tabs-shell')){shell=document.createElement('div');shell.className='tabs-shell';nav.before(shell);shell.append(nav);nav.addEventListener('scroll',updateThemeNavigation,{passive:true});}const next=nav.scrollWidth>nav.clientWidth+4&&nav.scrollLeft+nav.clientWidth<nav.scrollWidth-4?'true':'false';if(shell.dataset.overflow!==next)shell.dataset.overflow=next;}
function updateThemeNavigation(){if(typeof requestAnimationFrame!=='function'){syncThemeNavigation85();return;}if(navOverflowRaf85)return;navOverflowRaf85=requestAnimationFrame(()=>{navOverflowRaf85=0;syncThemeNavigation85();});}
const ART_THEME_COLORS181={xvx:'#eef4ff',mate:'#fff7ed',luminous:'#f0f9ff',sun:'#fef9c3',new:'#e0f2fe',paradiselost:'#0f1024',crystal:'#ecfeff',amazon:'#dcfce7',star:'#0b1224',air:'#e0f2fe',origin:'#161214'};
function syncThemeCookie181(theme){
 try{if(typeof document!=='undefined'&&ART_THEME_VALUES117.includes(theme)&&theme!=='auto')document.cookie='chuni_art_theme='+encodeURIComponent(theme)+'; Path=/; Max-Age=31536000; SameSite=Lax';}catch{}
}
function applyVisualTheme(){
 if(typeof document==='undefined'||!document.body)return;
 if(document.documentElement?.dataset?.uiStyle==='clean'){updateThemeNavigation();return;}
 const preference=readArtThemePreference();
 const bootTheme=preference==='auto'&&document.body.classList.contains('app-loading')&&document.documentElement.dataset.artTheme;
 const theme=bootTheme||resolvedArtTheme(preference),name=artThemeDisplayName(theme);
 if(document.body.dataset.artTheme!==theme)document.body.dataset.artTheme=theme;
 if(document.documentElement&&document.documentElement.dataset.artTheme!==theme)document.documentElement.dataset.artTheme=theme;
 if(document.body.dataset.artPreference!==preference)document.body.dataset.artPreference=preference;
 if(document.documentElement&&document.documentElement.dataset.artPreference!==preference)document.documentElement.dataset.artPreference=preference;
 if(typeof window.ensureThemeCss198==='function')window.ensureThemeCss198(theme);
 syncThemeCookie181(theme);
 const metaColor=document.querySelector('meta[name="theme-color"]');
 if(metaColor&&ART_THEME_COLORS181[theme])metaColor.content=ART_THEME_COLORS181[theme];
 const logo=document.querySelector('.brand>img');if(logo){const src='/theme/art-'+theme+'-logo';if(logo.getAttribute('src')!==src)logo.src=src;logo.alt='DeepChuni | 深度查分 · '+name;}
 const footerLogo=document.querySelector('.footer-identity img');if(footerLogo){const fsrc='/theme/art-'+theme+'-logo';if(footerLogo.getAttribute('src')!==fsrc)footerLogo.src=fsrc;}
 const dialog=document.querySelector('#appearanceDialog');
 if(dialog&&!dialog.querySelector('[data-art-theme-control]')){const block=document.createElement('div');block.className='appearance-row appearance-theme';block.innerHTML='<label class="appearance-label" for="appearanceArtTheme">版本主题</label><div class="appearance-field"><select id="appearanceArtTheme" data-art-theme-control>'+artThemeOptions()+'</select><small>「自动」跟随当前定数版本切换主题</small></div>';const anchor=dialog.querySelector('#skinStyleMount200')||dialog.querySelector('.dialoghead')||dialog.querySelector('form');if(anchor)anchor.after(block);else dialog.prepend(block);}
 document.querySelectorAll('[data-art-theme-control]').forEach(control=>{control.value=preference;});
 if(!document.body.dataset.themeControlsReady){document.body.dataset.themeControlsReady='1';document.addEventListener('change',event=>{if(!event.target.matches?.('[data-art-theme-control]'))return;const value=event.target.value;if(!ART_THEME_VALUES117.includes(value))return;try{localStorage.setItem('chuni-art-theme',value);}catch{}applyVisualTheme();});window.addEventListener('resize',updateThemeNavigation,{passive:true});}
 updateThemeNavigation();
}
if(typeof document!=='undefined'&&document.body&&globalThis.location?.pathname!=='/qq-bot/render'&&!globalThis.__dcLeanRenderShell){applyVisualTheme();}
