// This module is bundled for dev only. Do not export the production scheduled handler or Workflow.
import worker from '../../deploy/cloudflare/workflow-entry.mjs';
export { MpRoomDurableObject199 } from '../../deploy/cloudflare/workflow-entry.mjs';

const external = /^\/(?:oauth|qq-bot|api\/(?:internal|partner|qq-bot|direct-sync|oauth|sync|account\/lxns|collections\/lxns|lookup\/lxns))(?:\/|$)/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.origin !== 'https://dev.deepchuni.xyz') return new Response(null, { status: 421 });
    const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'X-DeepChuni-Dev': env.DEV_REVISION };
    const bindOrSync = request.method === 'POST' && (
      url.pathname === '/api/sources' || /^\/api\/sources\/[^/]+\/sync$/.test(url.pathname)
      || url.pathname === '/api/public/preview-b50'
    );
    if (external.test(url.pathname) || bindOrSync) {
      return Response.json({ error: '测试站未接入此服务' }, { status: 403, headers });
    }
    const response = await worker.fetch(request, env, ctx);
    if (response.webSocket) return response;
    const result = new Response(response.body, response);
    for (const [name, value] of Object.entries(headers)) result.headers.set(name, value);
    const csp = result.headers.get('Content-Security-Policy');
    if (csp) result.headers.set('Content-Security-Policy', csp.replace(/connect-src [^;]+/, "connect-src 'self' wss://dev.deepchuni.xyz"));
    return result;
  }
};
