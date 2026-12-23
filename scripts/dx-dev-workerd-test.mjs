// Run after build:cloudflare. Reuse Wrangler's pinned Miniflare/workerd, not Node fetch
// shims. Both Workers and databases are local; no production credentials or traffic.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {devConfig} from '../.github/dev/config.mjs';
import {buildDevSeedSql} from '../.github/dev/seed.mjs';
import {localDB} from './local-db.mjs';

const bin=process.env.WRANGLER_BIN;
const {Miniflare,convertV4MiniflareOptions}=createRequire(resolve(bin))('miniflare');
const dir=await mkdtemp(join(tmpdir(),'dc-runtime-'));
const cfg=devConfig({name:'deepchuni-dev-db',uuid:'00000000-0000-0000-0000-000000000000'},'a'.repeat(40));
const devOrigin=cfg.vars.PUBLIC_ORIGIN, prodOrigin='https://deepchuni.xyz';
const runtime={compatibility_date:cfg.compatibility_date,compatibility_flags:cfg.compatibility_flags};
async function bundled(name,main){
 const config=join(dir,name+'.json');
 await writeFile(config,JSON.stringify({...runtime,name,main:resolve(main)}));
 // On Windows npm's .bin shim is a shell script, not an executable.
 const command=process.platform==='win32' ? [process.execPath,resolve(bin,'../../wrangler/bin/wrangler.js')] : [bin];
 execFileSync(command[0],[...command.slice(1),'deploy','--dry-run','--config',config,'--outdir',join(dir,name)],{stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false'}});
 return {name,compatibilityDate:runtime.compatibility_date,compatibilityFlags:runtime.compatibility_flags,
  modulesRoot:join(dir,name),modules:[{type:'ESModule',path:join(dir,name,'entry.js')}],
  serviceBindings:{ASSETS:asset},d1Databases:{DB:name+'-db'},r2Buckets:{SOCIAL_IMAGES:name+'-images'}};
}
async function asset(request){
 const body=await readFile(join('deploy/cloudflare/public',new URL(request.url).pathname)).catch(()=>null);
 return new Response(body,{status:body?200:404});
}
function cookie(res,name){
 const item=res.headers.getSetCookie().find(s=>s.startsWith(name+'='));
 assert.ok(item && /HttpOnly/i.test(item) && /Secure/i.test(item) && !/Domain=/i.test(item),name);
 return item.split(';')[0];
}
let mf;
try {
 const dev=await bundled('dev','.github/dev/entry.mjs');
 const prod=await bundled('prod','deploy/cloudflare/entry.mjs');
 mf=new Miniflare(convertV4MiniflareOptions({cf:false,workers:[
  {...dev,routes:[devOrigin+'/*'],bindings:{...cfg.vars,DATA_KEY:'2'.repeat(64)},outboundService:'prod',durableObjects:{MP_ROOMS_DO:'MpRoomDurableObject199'}},
  {...prod,routes:[prodOrigin+'/*'],bindings:{PUBLIC_ORIGIN:prodOrigin,DATA_KEY:'1'.repeat(64)},outboundService:()=>new Response(null,{status:503})}
 ]}));
 // Use the routed HTTP entrypoint rather than the internal binding proxy for native Origin headers.
 const dispatch=(url,init)=>mf.dispatchFetch(url,init);
 const db=await mf.getD1Database('DB','dev'),source=await mf.getD1Database('DB','prod');
 // Use SQLite's parsed DDL after all journal migrations (including multi-line triggers).
 const schema=localDB();
 const {results}=await schema.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name!='local_migrations' ORDER BY rowid").all();
 schema.close();
 for(const target of [db,source]){
  await target.batch(results.map(({sql})=>target.prepare(sql)));
  await target.prepare('INSERT OR IGNORE INTO leaderboard_privacy_revision(id,revision) VALUES(1,0)').run();
  await target.prepare('INSERT OR IGNORE INTO social_image_usage100(id) VALUES(1)').run();
 }
 await db.batch(buildDevSeedSql().split('\n').filter(s=>s.startsWith('INSERT')).map(s=>db.prepare(s)));
 const reg=await dispatch(prodOrigin+'/api/auth/register',{method:'POST',headers:{Origin:prodOrigin,'Content-Type':'application/json'},body:JSON.stringify({username:'runtime_fixture',password:crypto.randomUUID()})});
 if(reg.status!==201)console.error('Local fixture registration:',reg.status,(await reg.clone().json().catch(()=>({}))).code);
 assert.equal(reg.status,201);
 const session=cookie(reg,'chuni_session'),{user}=await reg.json();
 const scores=Array.from({length:3500},(_,i)=>({id:1+(i>>2),level_index:i%4,score:1005000+i,full_combo:'fullcombo'}));
 const player={name:'WorkerdPlayer',rating:16.95,friend_code:'6666666666666'};
 for(const [index,provider] of ['lxns','direct','fish'].entries()){
  const payload={player,scores,characters:Array.from({length:750},(_,i)=>({id:i+1,level:5})),meta:{version:24527}};
  await source.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at)
   VALUES(?,?,?,?,?,?,?,?,?)`).bind('source-'+index,user.id,provider,provider,player.friend_code,'fixture-only',JSON.stringify(payload),JSON.stringify({player,cnOp:114000,scoreCount:scores.length}),Date.now()-index*1000).run();
 }
 await source.prepare("UPDATE users SET active_source_id='source-0' WHERE id=?").bind(user.id).run();
 await source.prepare("INSERT INTO user_showcase199(user_id,handle,showcase_enabled,updated_at) VALUES(?,'runtime-alice',1,?)").bind(user.id,Date.now()).run();
 await source.prepare("INSERT INTO source_trophies109(source_id,trophy_id,trophy) SELECT 'source-0',value->>'$.id',value FROM json_each(?)").bind(JSON.stringify(Array.from({length:2500},(_,i)=>({id:i+1,name:'Fixture '+i,color:'gold'})))).run();
 const get=(p,opts={})=>dispatch(devOrigin+p,{...opts,redirect:'manual'});
 await Promise.all(['/api/leaderboard?type=op','/api/leaderboard?type=op','/api/leaderboard?type=rating','/api/feedbacks','/api/announcements','/u/runtime-alice','/u/dev-rival-ace'].map(async p=>{
  const r=await get(p);assert.equal(r.status,200,p);assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
  if(p.startsWith('/api/leaderboard'))assert.equal((await r.json()).mirrorSource,'prod-public');
  if(p==='/u/runtime-alice')assert.match(r.headers.get('content-security-policy'),/script-src 'none'/);
 }));
 // Brotli from the build passes both Workers without being compressed twice.
 for(const origin of [devOrigin,prodOrigin])for(const file of ['/app.js','/app.css'])for(const accept of ['gzip, deflate, br, zstd','gzip']){
  const r=await dispatch(origin+file,{headers:{'Accept-Encoding':accept}});
  assert.equal(r.status,200);assert.equal(r.headers.get('vary')||'',accept==='gzip'?'':'Accept-Encoding',origin+file+' '+accept);
  assert.ok(await r.text()===await readFile('deploy/cloudflare/public'+file,'utf8'),origin+file+' '+accept);
 }
 const stats='/api/community?format=compact';
 assert.equal((await get(stats)).headers.get('x-community-source'),'dev-mirror-prod');
 assert.equal((await get(stats)).headers.get('x-community-source'),'dev-mirror-edge');
 const start=await get('/api/dev-handoff/start',{method:'POST',headers:{Origin:devOrigin}});
 assert.equal(start.status,303);
 const nonce=cookie(start,'__Host-dc_dev_handoff_nonce'),url=new URL(start.headers.get('Location'));
 assert.equal(url.origin,prodOrigin);
 const consent=await dispatch(url.href,{headers:{Cookie:session}});
 assert.equal(consent.headers.get('referrer-policy'),'same-origin');
 const csrf=cookie(consent,'__Host-dc_dev_auth_csrf');
 const approval=await dispatch(prodOrigin+'/dev-authorize',{method:'POST',redirect:'manual',headers:{Origin:prodOrigin,Cookie:session+'; '+csrf},
  body:new URLSearchParams({...Object.fromEntries(url.searchParams),intent:'approve',include_scores:'1',csrf:csrf.split('=')[1]}).toString()});
 assert.equal(approval.status,303);
 const cb=new URL(approval.headers.get('Location'));assert.equal(cb.origin,devOrigin);
 const done=await get(cb.pathname+cb.search,{headers:{Cookie:nonce}});
 assert.equal(done.status,303);assert.match(done.headers.get('Location'),/linked=prod-snapshot/);
 assert.equal(done.headers.getSetCookie().length,2);
 const headers={Cookie:cookie(done,'chuni_session')};assert.notEqual(headers.Cookie,session);
 const login=await (await get('/api/session',{headers})).json();
 assert.equal(login.sources.length,3);assert.equal(login.user.admin_access,false);
 const primary=await (await get('/api/sources/'+login.activeSourceId,{headers})).json();
 assert.equal(primary.scores.length,3500);assert.equal(primary.characters.length,750);
 assert.ok(!JSON.stringify(primary).includes(player.friend_code));
 assert.equal((await db.prepare('SELECT count(*) n FROM source_trophies109 WHERE source_id=?').bind(login.activeSourceId).first()).n,2500);
 assert.equal((await db.prepare('SELECT count(*) n FROM leaderboard_charts107 WHERE source_id=?').bind(login.activeSourceId).first()).n,3500);
 for(const p of ['/api/qq-bot/connection','/api/partner/v1/event','/api/internal/render-assets/a'])assert.equal((await get(p)).status,403);
 console.log('PASS dual workerd PKCE, cookies, Cache API, concurrent mirrors, 3×3500 scores, 750 characters, 2500 trophies');
} finally {
 await mf?.dispose();
 await rm(dir,{recursive:true,force:true});
}
