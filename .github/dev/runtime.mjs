// Core dev-site Worker wrapper for https://dev.deepchuni.xyz.
// Architecturally enforces prod isolation, unlocks safe personal-token/direct-sync/handoff flows,
// and overlays Edge-cached public production data without ever forwarding cookies or secrets.

import { handleDevMirror } from './mirror.mjs';
import { handleDevHandoffClient } from './handoff.mjs';

const BLOCKED_ALWAYS = /^\/(?:qq-bot|api\/(?:internal|partner|qq-bot|account\/lxns|collections\/lxns|lookup\/lxns|admin\/console\/(?:resync-rinnet|qqbot|cloudflare)))(?:\/|$)/;
const BLOCKED_DIRECT_PROXY = /^\/api\/direct-sync\/(?:cloud-ticket|cloud-redeem|clash\.yaml|shadowrocket\.conf)(?:\/|$)/;
const OAUTH_ROUTE = /^\/(?:api\/)?oauth\/(lxns|fish|qq)(?:\/|$)/;
const ALLOWED_DEV_SYNC_MODES = new Set(['fish', 'personal']);

function rewriteCspForDev(csp, env) {
  const selfOrigin = String(env?.PUBLIC_ORIGIN || 'https://dev.deepchuni.xyz').trim().replace(/\/$/, '');
  const wsOrigin = selfOrigin.replace(/^http(s?):/, 'ws$1:');
  const prodOrigin = String(env?.PROD_MIRROR_ORIGIN || 'https://deepchuni.xyz').trim().replace(/\/$/, '');
  let out = csp.replace(/connect-src [^;]+/, `connect-src 'self' ${wsOrigin}`);
  if (/form-action [^;]+/.test(out)) {
    out = out.replace(/form-action ([^;]+)/, (_, list) =>
      list.includes(prodOrigin) ? `form-action ${list}` : `form-action ${list} ${prodOrigin}`
    );
  }
  return out;
}

function decorateResponse(response, headers, env) {
  if (response.webSocket) return response;
  const result = new Response(response.body, response);
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined && value !== null) result.headers.set(name, String(value));
  }
  const csp = result.headers.get('Content-Security-Policy');
  if (csp) result.headers.set('Content-Security-Policy', rewriteCspForDev(csp, env));
  return result;
}

async function readJsonForGuard(request) {
  const limit = new URL(request.url).pathname === '/api/direct-sync/push' ? 18 * 1024 * 1024 : 16000;
  const reader=request.body?.getReader(), decoder=new TextDecoder();
  let size=0, raw='';
  while(reader){
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>limit){await reader.cancel();return {tooLarge:true};}
    raw+=decoder.decode(value,{stream:true});
  }
  raw+=decoder.decode();
  let parsed = null;
  try { parsed = JSON.parse(raw || '{}'); } catch { parsed = null; }
  return { raw, parsed };
}

function cloneJsonRequest(request, payloadObj) {
  const headers = new Headers(request.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.delete('Content-Length');
  return new Request(request.url, {
    method: request.method,
    headers,
    body: JSON.stringify(payloadObj)
  });
}

function isOAuthBlocked(pathname, env) {
  const m = pathname.match(OAUTH_ROUTE);
  if (!m) return false;
  const provider = m[1];
  if (provider === 'lxns') return !(env?.LXNS_CLIENT_ID && env?.LXNS_CLIENT_SECRET);
  if (provider === 'fish') return !(env?.FISH_CLIENT_ID && env?.FISH_CLIENT_SECRET);
  return true; // QQ OAuth is always disabled on dev
}

export function createDevWorker(worker) {
  return {
    async fetch(request, env = {}, ctx = {}) {
      const url = new URL(request.url);
      const expectedOrigin = String(env.PUBLIC_ORIGIN || 'https://dev.deepchuni.xyz').replace(/\/$/, '');
      if (url.origin !== expectedOrigin) return new Response(null, { status: 421 });

      const headers = {
        'X-Robots-Tag': 'noindex, nofollow',
        'X-DeepChuni-Dev': String(env.DEV_REVISION || 'dev')
      };

      if (url.pathname === '/robots.txt' && (request.method === 'GET' || request.method === 'HEAD')) {
        return new Response(request.method === 'HEAD' ? null : 'User-agent: *\nDisallow: /\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600', ...headers }
        });
      }

      // 1. Architecturally blocked production integrations & external side-effect endpoints
      if (BLOCKED_ALWAYS.test(url.pathname) || BLOCKED_DIRECT_PROXY.test(url.pathname) || isOAuthBlocked(url.pathname, env)) {
        return Response.json({ error: '测试站未接入此生产服务' }, { status: 403, headers });
      }

      // Ensure dev guard flags are always present in worker env
      const devEnv = { ...env, DEV_SITE: '1', DISABLE_LXNS_WRITEBACK: '1' };

      // 2. Production-to-Dev PKCE authorized login & read-only snapshot handoff
      if (url.pathname.startsWith('/api/dev-handoff/')) {
        const handoffRes = await handleDevHandoffClient(request, devEnv, url);
        if (handoffRes) return decorateResponse(handoffRes, headers, devEnv);
        return Response.json({ error: '接口不存在' }, { status: 404, headers });
      }

      // 3. Guarded personal-token sync, public fish preview, and direct-sync write-back kill-switch
      // Cookie-based direct sync runs before the main router's origin guard.
      if (request.method==='POST' && url.pathname.startsWith('/api/direct-sync/') &&
          !(url.pathname==='/api/direct-sync/push' && (/^Bearer\s+\S/i.test(request.headers.get('Authorization')||'') || request.headers.get('x-deepchuni-sync-token')?.trim())) &&
          request.headers.get('Origin')!==url.origin) return Response.json({error:'请在本站页面提交操作'},{status:403,headers});
      let forwardReq = request;
      if (request.method === 'POST' && url.pathname === '/api/public/preview-b50') {
        const { raw, parsed, tooLarge } = await readJsonForGuard(request);
        if (tooLarge) return Response.json({error:'请求内容过大'},{status:413,headers});
        const provider = parsed?.provider === 'lxns' ? 'lxns' : 'fish';
        if (provider === 'lxns') {
          return Response.json(
            { error: '测试站未接入落雪开发者密钥，请改用水鱼用户名预览或使用正式站账号授权登录' },
            { status: 403, headers }
          );
        }
        forwardReq = new Request(request.url, { method: request.method, headers: request.headers, body: raw });
      } else if (request.method === 'POST' && (url.pathname === '/api/sources' || url.pathname === '/api/sync')) {
        const { raw, parsed, tooLarge } = await readJsonForGuard(request);
        if (tooLarge) return Response.json({error:'请求内容过大'},{status:413,headers});
        const mode = parsed?.mode;
        if (!ALLOWED_DEV_SYNC_MODES.has(mode)) {
          return Response.json(
            { error: '测试站仅开放个人令牌同步（水鱼 Import-Token / 落雪个人密钥）、直连 HTML、文件导入与正式站只读快照授权；私服卡号与开发者密钥已隔离' },
            { status: 403, headers }
          );
        }
        forwardReq = new Request(request.url, { method: request.method, headers: request.headers, body: raw });
      } else if (request.method === 'POST' && url.pathname === '/api/direct-sync/push') {
        const { raw, parsed, tooLarge } = await readJsonForGuard(request);
        if (tooLarge) return Response.json({error:'请求内容过大'},{status:413,headers});
        if (parsed && typeof parsed === 'object') {
          // Hard kill-switch: never allow dev direct-sync push to write back to LXNS
          parsed.syncWriteLxns = false;
          forwardReq = cloneJsonRequest(request, parsed);
        } else {
          forwardReq = new Request(request.url, { method: request.method, headers: request.headers, body: raw });
        }
      }

      // 4. Edge-cached public production mirror & hybrid leaderboard/social overlay
      const mirrored = await handleDevMirror(forwardReq, devEnv, ctx, url, (req, e, c) => worker.fetch(req, e, c));
      if (mirrored) return decorateResponse(mirrored, headers, devEnv);

      // 5. Local dev Worker execution
      const response = await worker.fetch(forwardReq, devEnv, ctx);
      if (response.webSocket) return response;

      if (url.pathname === '/api/session' && response.ok) {
        try {
          const data = await response.clone().json();
          if (data.user) data.devHandoffRefresh = Boolean(await devEnv.DB.prepare("SELECT 1 FROM identities WHERE provider='prod_deepchuni' AND user_id=?").bind(data.user.id).first());
          data.devSite = true;
          data.devRevision = String(devEnv.DEV_REVISION || '');
          data.devHandoffEnabled = true;
          const outHeaders = new Headers(response.headers);
          for (const [name, value] of Object.entries(headers)) outHeaders.set(name, value);
          return new Response(JSON.stringify(data), { status: response.status, headers: outHeaders });
        } catch {}
      }

      return decorateResponse(response, headers, devEnv);
    }
  };
}
