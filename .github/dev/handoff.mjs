// Dev-only PKCE client. No production bindings. Session issuance and all imported data
// share a single D1 transaction; one-time authorization state is consumed separately.
const encoder = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2,'0')).join('');
const randomHex = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = s => crypto.subtle.digest('SHA-256', encoder.encode(s));
const hash = async s => hex(await digest(s));
const nonceName = secure => secure ? '__Host-dc_dev_handoff_nonce' : 'dc_dev_handoff_nonce';
const nonceCookie = (value,secure) => `${nonceName(secure)}=${value}; Path=/; HttpOnly;${secure?' Secure;':''} SameSite=Lax; Max-Age=${value?600:0}`;
const privateHeaders = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};

function cookie(request,name) {
  const values = (request.headers.get('Cookie') || '').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
  return values.length === 1 ? values[0].slice(name.length+1) : '';
}

function issuer(url,env) {
  if (['localhost','127.0.0.1','dev.deepchuni.xyz'].includes(url.hostname) && env.PROD_MIRROR_ORIGIN) {
    const test = new URL(env.PROD_MIRROR_ORIGIN);
    if (test.origin === 'https://prod.test' || (url.protocol==='http:' && test.protocol==='http:' && ['localhost','127.0.0.1'].includes(test.hostname))) return test.origin;
  }
  return 'https://deepchuni.xyz';
}

function fail(url,code) {
  // No exception messages, upstream bodies, SQL parameters, user IDs or callback URLs.
  console.warn('[dev-handoff]', code);
  const reason = code==='ACCOUNT_CHANGED' ? '账号不一致，请退出测试站后重新授权' :
    code==='EXCHANGE_HTTP_413' ? '快照超出容量，请取消勾选成绩导入后登录' :
    code==='START_RATE_LIMIT' ? '请求过于频繁，请稍后再试' : '授权未完成，请重新发起';
  const target = new URL('/',url);
  target.searchParams.set('authError',`${reason}（${code}）`);
  return new Response(null,{status:303,headers:{...privateHeaders,Location:target.href+'#profile'}});
}

async function currentUser(request,db) {
  const token = cookie(request,'chuni_session');
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').bind(await hash(token),Date.now()).first();
  return row?.user_id || null;
}

// Use a conditional increment so even a cold isolate cannot repeatedly write a blocked bucket.
let prune = 0;
async function start(request,url,env) {
  if (request.method!=='POST') return Response.json({error:'请通过页面按钮发起授权'},{status:405});
  if (request.headers.get('Origin')!==url.origin || request.headers.get('Sec-Fetch-Site')==='cross-site') return Response.json({error:'请在本站页面发起授权'},{status:403});
  const db=env.DB, now=Date.now();
  const key=await hash('handoff-start:'+(request.headers.get('CF-Connecting-IP')||'preview'));
  const allowed=await db.prepare(`INSERT INTO auth_attempts(attempt_key,count,expires_at) VALUES(?,1,?)
    ON CONFLICT(attempt_key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,
    expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
    WHERE count<20 OR expires_at<=? RETURNING count`).bind(key,now+900000,now,now,now).first();
  if (!allowed) return fail(url,'START_RATE_LIMIT');
  const state=randomHex(), nonce=randomHex();
  // Only the browser has the nonce. D1 stores neither the nonce nor the verifier.
  const verifier=await hash(`pkce:${state}:${nonce}`);
  const challenge=btoa(String.fromCharCode(...new Uint8Array(await digest(verifier)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const ops=[db.prepare('INSERT INTO external_auth_states(state_hash,user_id,verifier,expires_at) VALUES(?,?,?,?)')
    .bind(await hash(`handoff:${state}:${nonce}`),await currentUser(request,db),'prod_deepchuni',now+600000)];
  if (++prune%20===1) {
    ops.push(db.prepare('DELETE FROM external_auth_states WHERE expires_at<?').bind(now));
    ops.push(db.prepare('DELETE FROM auth_attempts WHERE expires_at<?').bind(now-3600000));
  }
  await db.batch(ops);
  const target=new URL('/dev-authorize',issuer(url,env));
  target.search=new URLSearchParams({state,code_challenge:challenge,code_challenge_method:'S256'});
  return new Response(null,{status:303,headers:{...privateHeaders,Location:target.href,'Set-Cookie':nonceCookie(nonce,url.protocol==='https:')}});
}

// Compare with the current DB rows *inside* the transaction, never with an index
// fetched before a competing refresh. EXCEPT also handles a newly empty collection.
function indexOps(db,id,syncedAt,trophies) {
  const charts = `WITH scores AS (
    SELECT j.value->>'$.id' song,j.value->>'$.level_index' diff,j.value->>'$.score' score,
      CASE j.value->>'$.full_combo' WHEN 'alljusticecritical' THEN 3 WHEN 'alljustice' THEN 2 WHEN 'fullcombo' THEN 1 ELSE 0 END lamp
    FROM sources s,json_each(s.payload,'$.scores') j WHERE s.id=? AND j.value->>'$.level_index' BETWEEN 0 AND 4
  )`;
  const ops=[
    db.prepare(`${charts} DELETE FROM leaderboard_charts107 WHERE source_id=? AND (song_id,difficulty) NOT IN (SELECT song,diff FROM scores)`).bind(id,id),
    db.prepare(`${charts} INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp)
      SELECT ?,song,diff,MAX(score),CASE MAX(score*4+lamp)%4 WHEN 3 THEN 'alljusticecritical' WHEN 2 THEN 'alljustice' WHEN 1 THEN 'fullcombo' ELSE '' END
      FROM scores GROUP BY song,diff ON CONFLICT(source_id,song_id,difficulty) DO UPDATE SET score=excluded.score,lamp=excluded.lamp
      WHERE score!=excluded.score OR lamp!=excluded.lamp`).bind(id,id),
    db.prepare('INSERT OR REPLACE INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(id,syncedAt),
    db.prepare(`DELETE FROM source_trophies109 WHERE source_id=? AND trophy_id NOT IN (SELECT value FROM json_each(?))`).bind(id,JSON.stringify(trophies.map(t=>t[0])))
  ];
  for (let i=0;i<trophies.length;i+=500) {
    ops.push(db.prepare(`INSERT INTO source_trophies109(source_id,trophy_id,trophy)
      SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?) WHERE true
      ON CONFLICT(source_id,trophy_id) DO UPDATE SET trophy=excluded.trophy WHERE trophy!=excluded.trophy`).bind(id,JSON.stringify(trophies.slice(i,i+500))));
  }
  return ops;
}

async function importAccount(snapshot,expected,db) {
  const now=Date.now(), ops=[];
  const account=await db.prepare(`SELECT u.id,u.active_source_id FROM identities i JOIN users u ON u.id=i.user_id
    WHERE i.provider='prod_deepchuni' AND i.subject=?`).bind(snapshot.prodSubject).first();
  // Logging in is not permission to link a different account (including an admin).
  if (expected && account?.id!==expected) return null;
  const uid=account?.id || crypto.randomUUID();
  if (!account) {
    const prefs={leaderboard:{mode:'off',hideLevel:true},...snapshot.user.preferences,syncWriteLxns:false};
    ops.push(db.prepare(`INSERT INTO users(id,username,display_name,password_hash,password_salt,password_login_enabled,preferences_json,created_at)
      VALUES(?,?,?,?,?,0,?,?)`).bind(uid,'dev_'+randomHex().slice(0,16),snapshot.user.displayName,randomHex(),randomHex(),JSON.stringify(prefs),now));
    ops.push(db.prepare("INSERT INTO identities(provider,subject,user_id,created_at) VALUES('prod_deepchuni',?,?,?)").bind(snapshot.prodSubject,uid,now));
    ops.push(db.prepare('INSERT INTO leaderboard_privacy_revision(id,revision) VALUES(1,1) ON CONFLICT(id) DO UPDATE SET revision=revision+1'));
  }
  const existing=account ? (await db.prepare(`SELECT id,provider,friend_code,mode,synced_at,json_extract(payload,'$.meta.devFingerprint') AS fingerprint
    FROM sources WHERE user_id=? AND provider!='manual'`).bind(uid).all()).results : [];
  const ids=[];
  if (snapshot.includeScores) {
    // Retire v1 copies containing raw identifiers only after explicit re-import, in the same transaction.
    for (const old of existing.filter(s=>s.mode==='prod-snapshot' && !s.fingerprint)) {
      ops.push(db.prepare("DELETE FROM sources WHERE id=? AND user_id=? AND mode='prod-snapshot'").bind(old.id,uid));
    }
  }
  for (const src of snapshot.sources) {
    const {originalProvider:provider,snapshotKey:key,syncedAt,payload,trophies}=src;
    if (!['lxns','fish','direct','rinnet','shironet','munet','json','csv'].includes(provider) || !/^snap-[a-f0-9]{32}$/.test(key) || !Array.isArray(payload?.scores) || !Array.isArray(trophies)) throw Error('format');
    const old=existing.find(s=>s.provider===provider && s.friend_code===key);
    if (old && old.mode!=='prod-snapshot') throw Error('source collision');
    const id=old?.fingerprint ? old.id : crypto.randomUUID();
    ids.push(id);
    const fingerprint=await hash(JSON.stringify(src));
    if (old?.fingerprint===fingerprint) continue;
    const data=JSON.stringify({...payload,meta:{...payload.meta,devSnapshot:true,devFingerprint:fingerprint}});
    const summary=JSON.stringify(src.summaryMeta),prefs=JSON.stringify(src.preferences);
    if (encoder.encode(data+summary+prefs).length>1800000) throw Error('size');
    // A changed mode, owner or newer concurrent refresh must fail the batch, not update a live source.
    ops.push(db.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at,bound_at)
      VALUES(?,?,?,'prod-snapshot',?,'',?,?,?,?,0,1,?,?)
      ON CONFLICT(id) DO UPDATE SET payload=CASE WHEN sources.mode='prod-snapshot' AND sources.user_id=excluded.user_id AND sources.synced_at<=excluded.synced_at THEN excluded.payload ELSE NULL END,
      summary_meta=excluded.summary_meta,source_tag=excluded.source_tag,synced_at=excluded.synced_at,sample_eligible=0,sample_opted_out=1`)
      .bind(id,uid,provider,key,data,summary,prefs,src.sourceTag,syncedAt,now));
    ops.push(db.prepare("INSERT OR REPLACE INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?)").bind(id,now,now));
    ops.push(...indexOps(db,id,syncedAt,trophies));
  }
  const active=existing.find(s=>s.id===account?.active_source_id);
  const selected=ids[snapshot.activeSourceIndex] || ids[0];
  const finalId=active && active.mode!=='prod-snapshot' ? active.id : selected || (active?.fingerprint || !snapshot.includeScores ? active?.id : null);
  if (snapshot.includeScores && (account?.active_source_id||null)!==(finalId||null)) {
    ops.push(db.prepare('UPDATE users SET active_source_id=? WHERE id=? AND active_source_id IS ?').bind(finalId||null,uid,account?.active_source_id||null));
  }
  if (snapshot.todos.length) {
    const todos=snapshot.todos.map(t=>({...t,id:crypto.randomUUID()}));
    ops.push(db.prepare(`INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,baseline_score,status,resolved_score,note,created_at,updated_at,resolved_at)
      SELECT value->>'$.id',?,value->>'$.song_id',value->>'$.difficulty',value->>'$.target_type',value->>'$.target_value',value->>'$.baseline_score',value->>'$.status',value->>'$.resolved_score',value->>'$.note',value->>'$.created_at',value->>'$.updated_at',value->>'$.resolved_at'
      FROM json_each(?) WHERE NOT EXISTS (SELECT 1 FROM user_todos WHERE user_id=?)`).bind(uid,JSON.stringify(todos),uid));
  }
  const sc=snapshot.showcase;
  if (sc) ops.push(db.prepare(`INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at)
    VALUES(?,CASE WHEN EXISTS(SELECT 1 FROM user_showcase199 WHERE handle=?) THEN NULL ELSE ? END,0,0,?,?,?) ON CONFLICT(user_id) DO NOTHING`)
    .bind(uid,sc.handle,sc.handle||null,sc.bio,JSON.stringify(sc.pinnedCharts),now));
  // Keep scheduled leaderboard semantics; do not evict unrelated D1 or isolate caches.
  const token=randomHex();
  ops.push(db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),uid,now+2592000000));
  const results=await db.batch(ops);
  if (results.some(r=>r.success===false)) throw Error('batch');
  return {token,source:finalId};
}

async function callback(request,url,env) {
  const secure=url.protocol==='https:', state=url.searchParams.get('state'), code=url.searchParams.get('code');
  const nonce=cookie(request,nonceName(secure)),cancel=url.searchParams.get('cancel')==='1';
  if (![state,nonce,...(cancel?[]:[code])].every(s=>/^[a-f0-9]{64}$/.test(s))) return fail(url,'CALLBACK_PARAMS');
  const row=await env.DB.prepare(`DELETE FROM external_auth_states WHERE state_hash=? AND expires_at>? AND verifier='prod_deepchuni' RETURNING user_id`)
    .bind(await hash(`handoff:${state}:${nonce}`),Date.now()).first();
  if (!row) return fail(url,'STATE_EXPIRED');
  const headers=new Headers({...privateHeaders,'Set-Cookie':nonceCookie('',secure)});
  if (cancel) {
    headers.set('Location',url.origin+'/?dev_handoff=cancelled');
    return new Response(null,{status:303,headers});
  }
  if (row.user_id!==await currentUser(request,env.DB)) return fail(url,'ACCOUNT_CHANGED');
  let snapshot;
  const signal=AbortSignal.timeout(15000);
  try {
    const response=await fetch(issuer(url,env)+'/api/dev-handoff/exchange',{
      method:'POST',redirect:'manual',signal,headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({code,code_verifier:await hash(`pkce:${state}:${nonce}`)})
    });
    if (response.status>=300 && response.status<400) return fail(url,'EXCHANGE_REDIRECT');
    if (!response.ok) return fail(url,'EXCHANGE_HTTP_'+response.status);
    const text=await response.text();
    if (encoder.encode(text).length>3200000) return fail(url,'EXCHANGE_LIMIT');
    try { snapshot=JSON.parse(text); } catch { return fail(url,'EXCHANGE_BAD_JSON'); }
  } catch (error) {
    return fail(url,signal.aborted || ['TimeoutError','AbortError'].includes(error.name)?'EXCHANGE_TIMEOUT':'EXCHANGE_RUNTIME');
  }
  if (!snapshot?.ok || snapshot.version!==2 || !/^[a-f0-9]{64}$/.test(snapshot.prodSubject) || !snapshot.user?.displayName ||
      !Array.isArray(snapshot.sources) || snapshot.sources.length>4 || !Array.isArray(snapshot.todos) || snapshot.todos.length>200 ||
      (!snapshot.includeScores && (snapshot.sources.length || snapshot.todos.length || snapshot.showcase))) return fail(url,'EXCHANGE_BAD_PAYLOAD');
  try {
    const imported=await importAccount(snapshot,row.user_id,env.DB);
    if (!imported) return fail(url,'ACCOUNT_CHANGED');
    const dest=new URL('/?linked=prod-snapshot#profile',url);
    if (imported.source) dest.searchParams.set('source',imported.source);
    headers.set('Location',dest.href);
    headers.append('Set-Cookie',`chuni_session=${imported.token}; Path=/; HttpOnly;${secure?' Secure;':''} SameSite=Lax; Max-Age=2592000`);
    return new Response(null,{status:303,headers});
  } catch { return fail(url,'IMPORT_FAILED'); }
}

export async function handleDevHandoffClient(request,env,url) {
  try {
    if (url.pathname==='/api/dev-handoff/start') return await start(request,url,env);
    if (url.pathname==='/api/dev-handoff/callback' && request.method==='GET') return await callback(request,url,env);
    return null;
  } catch { return fail(url,'STATE_RUNTIME'); }
}
