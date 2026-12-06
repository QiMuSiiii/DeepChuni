// Embedded mobile browsers keep visible game effects, with cheaper background surfaces.
(()=>{
 const mobile=matchMedia('(max-width:760px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),embedded=/(?:\bQQ\/|MQQBrowser|MicroMessenger)/i.test(navigator.userAgent);
 function environment(){document.body.classList.toggle('webview-render101',embedded&&mobile.matches);document.body.classList.toggle('mobile-render104',mobile.matches);}
 let previous=null;
 function sync(){const low=document.body.classList.contains('lowmotion')||reduce.matches;if(low===previous)return;previous=low;window.__perf85?.syncViewportAnimations();observeScoreMotion89();}
 environment();sync();new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 if(mobile.addEventListener)mobile.addEventListener('change',environment);else mobile.addListener(environment);
 if(reduce.addEventListener)reduce.addEventListener('change',sync);else reduce.addListener(sync);
})();
