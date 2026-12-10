import {mkdirSync as mkdirValidation} from 'node:fs';mkdirValidation('.work/validation/v78',{recursive:true});
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin='https://deepchuni.xyz',out='.work/validation/v78';
const secret=JSON.parse(await fs.readFile('.work/cloudflare-private/secrets.json','utf8'));
const admin={Authorization:'Bearer '+secret.ADMIN_TOKEN,Origin:origin,'Content-Type':'application/json'};
const username='qa78_'+randomBytes(5).toString('hex');
const report={status:'RUNNING',url:origin,entryChecks:[],pageErrors:[],realAuthorization:'No real-user consent or records accessed by this test'};
let browser,userId;
async function adminCall(path,method='GET',data){const response=await fetch(origin+path,{method,headers:admin,...(data?{body:JSON.stringify(data)}:{})});return {status:response.status,data:await response.json()};}
try{
 const build=await(await fetch(origin+'/api/build')).json();
 assert.equal(build.version,'v78');assert.deepEqual(build,JSON.parse(await fs.readFile('build-info.json','utf8')));report.build=build;
 const html=await fetch(origin);assert.equal(html.headers.get('Referrer-Policy'),'same-origin');assert.ok(html.headers.get('Content-Security-Policy').includes("form-action 'self' https://auth.diving-fish.com;"));
 const script=await(await fetch(origin+'/app.js?v='+build.appRevision)).text();assert.equal(createHash('sha256').update(script).digest('hex').slice(0,16),build.appRevision);
 const before=await adminCall('/api/admin/console/overview');assert.equal(before.status,200);report.countsBefore=before.data.stats;
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});
 const page=await context.newPage();page.on('pageerror',e=>report.pageErrors.push(e.message));
 await page.goto(origin);await page.waitForFunction(()=>typeof current!=='undefined'&&!!current&&!!queryCatalog&&!queryBusy);
 await page.locator('#siteAccountBtn').click();await page.locator('#switchAuth').click();
 await page.locator('#siteUsername').fill(username);await page.locator('#sitePassword').fill(randomBytes(20).toString('hex'));
 await page.locator('#authSubmit').click();await page.waitForFunction(()=>typeof siteUser!=='undefined'&&!!siteUser&&current?.empty);
 userId=await page.evaluate(()=>siteUser.id);report.registration='PASS: browser form registered and signed in to a new empty account';
 for(const entry of ['account','binding-dialog','landing','desktop-account']){
  if(entry==='desktop-account')await page.setViewportSize({width:1440,height:900});
  if(entry==='account'||entry==='desktop-account')await page.locator('#siteAccountBtn').click();
  else if(entry==='binding-dialog'){await page.locator('#siteAccountBtn').click();await page.locator('#accountBind').click();}
  else await page.goto(origin+'/api/oauth/fish/start');
  const selector=entry.includes('account')?'#accountFishOAuth':entry==='binding-dialog'?'#fishOAuthBind':'form button';
  const waiting=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/oauth/fish/start'&&r.request().method()==='POST');
  await page.locator(selector).click();const response=await waiting;
  assert.equal(response.status(),302);const headers=await response.request().allHeaders();assert.equal(headers.origin,origin);assert.equal(headers['sec-fetch-mode'],'navigate');
  const auth=new URL(response.headers().location);assert.equal(auth.origin,'https://auth.diving-fish.com');assert.equal(auth.searchParams.get('scope'),'openid profile chunithm.records.read');assert.equal(auth.searchParams.get('redirect_uri'),origin+'/oauth/fish/callback');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
  await page.waitForURL(url=>url.origin===auth.origin&&url.pathname==='/login');
  report.entryChecks.push({entry,status:response.status(),nativeOrigin:headers.origin,providerLoginReached:true});
  // Cancel safely without signing in to the provider or consenting to real data access.
  await page.goto(origin+'/oauth/fish/callback?'+new URLSearchParams({state:auth.searchParams.get('state'),error:'access_denied'}));
  await page.waitForFunction(()=>typeof siteUser!=='undefined'&&!!siteUser&&current?.empty&&!queryBusy);
 }
 assert.deepEqual(report.pageErrors,[]);report.status='PASS';
}finally{
 await browser?.close();
 if(userId){const removed=await adminCall('/api/admin/delete-user','POST',{userId,confirmName:username});assert.equal(removed.status,200);report.temporaryAccountRemoved=true;}
 const after=await adminCall('/api/admin/console/overview');assert.equal(after.status,200);report.countsAfter=after.data.stats;
 await fs.writeFile(out+'/production-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
