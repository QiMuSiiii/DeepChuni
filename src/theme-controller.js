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
 const preference=readArtThemePreference(),theme=resolvedArtTheme(preference),name=artThemeDisplayName(theme);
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
 const tools=document.querySelector('#constantTools');
 if(tools&&!tools.querySelector('[data-art-theme-control]')){const label=document.createElement('label');label.className='art-theme-control';label.innerHTML='美术 <select data-art-theme-control aria-label="美术风格">'+artThemeOptions()+'</select>';tools.append(label);}
 const dialog=document.querySelector('#appearanceDialog');
 if(dialog&&!dialog.querySelector('[data-art-theme-control]')){const block=document.createElement('div');block.className='appearance-theme';block.innerHTML='<label class="art-theme-control">美术风格 <select data-art-theme-control aria-label="背景美术风格">'+artThemeOptions()+'</select></label><p>「自动」会随当前定数版本智能切换至对应历代官方主题（X-VERSE-X / MATE / LUMINOUS / SUN / NEW / PARADISE LOST / CRYSTAL / AMAZON / STAR / AIR / ORIGIN）；手动指定后会一直保留你的偏好。</p>';const anchor=dialog.querySelector('#skinStyleMount200')||dialog.querySelector('.dialoghead')||dialog.querySelector('form');if(anchor)anchor.after(block);else dialog.prepend(block);}
 document.querySelectorAll('[data-art-theme-control]').forEach(control=>{control.value=preference;});
 if(!document.body.dataset.themeControlsReady){document.body.dataset.themeControlsReady='1';document.addEventListener('change',event=>{if(!event.target.matches?.('[data-art-theme-control]'))return;const value=event.target.value;if(!ART_THEME_VALUES117.includes(value))return;try{localStorage.setItem('chuni-art-theme',value);}catch{}applyVisualTheme();});window.addEventListener('resize',updateThemeNavigation,{passive:true});}
 updateThemeNavigation();
}
if(typeof document!=='undefined'&&document.body&&globalThis.location?.pathname!=='/qq-bot/render'&&!globalThis.__dcLeanRenderShell){applyVisualTheme();}
