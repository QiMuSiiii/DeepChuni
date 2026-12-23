// A valid session counts on page load server-side; foreground activity keeps it fresh.
let visitRequest97=null,visitAttempt97=0,visitOwner97=null;
const VISIT_FIRST_HEARTBEAT_MS142=60000,VISIT_STEADY_HEARTBEAT_MS142=300000;
function recordForegroundVisit97(){
 if(!siteUser||document.visibilityState!=='visible'||navigator.onLine===false)return;
 const owner=siteUser.id,now=Date.now();if(visitOwner97!==owner){visitOwner97=owner;visitAttempt97=0;}
 if(visitRequest97||now-visitAttempt97<30000)return;
 visitAttempt97=now;
 visitRequest97=fetch('/api/account/visit',{method:'POST',credentials:'same-origin',cache:'no-store'}).then(r=>{if(!r.ok&&visitOwner97===owner)visitAttempt97=0;return r.text();}).catch(()=>{if(visitOwner97===owner)visitAttempt97=0;}).finally(()=>{visitRequest97=null;});
 return visitRequest97;
}
function scheduleVisitHeartbeat142(delay){
 setTimeout(()=>{
  recordForegroundVisit97();
  scheduleVisitHeartbeat142(VISIT_STEADY_HEARTBEAT_MS142);
 },delay);
}
document.addEventListener('visibilitychange',recordForegroundVisit97);
for(const event of ['focus','pageshow','online'])window.addEventListener(event,recordForegroundVisit97);
scheduleVisitHeartbeat142(VISIT_FIRST_HEARTBEAT_MS142);
