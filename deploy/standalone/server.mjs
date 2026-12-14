import {jacketAssets90} from './jacket-assets90.mjs';
import http from 'node:http';
import app from './app.mjs';
import {adminConsole,isBoundAdmin} from './admin-console.mjs';
import {localDB} from './db.mjs';
import {localImageBucket100} from './social-bucket100.mjs';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
mkdirSync('./data',{recursive:true});
if(!process.env.DATA_KEY&&!existsSync('./data/encryption.key'))writeFileSync('./data/encryption.key',randomBytes(32).toString('hex'),{mode:0o600});
const env={ASSETS:jacketAssets90(new URL('./public/_jackets/',import.meta.url)),DB:localDB('./data/chuni.sqlite'),DATA_KEY:process.env.DATA_KEY||readFileSync('./data/encryption.key','utf8').trim(),PASSWORD_PEPPER:process.env.PASSWORD_PEPPER,SESSION_SECRET:process.env.SESSION_SECRET,LXNS_CATALOG_VERSION:process.env.LXNS_CATALOG_VERSION||'24000',LXNS_CLIENT_ID:process.env.LXNS_CLIENT_ID,LXNS_CLIENT_SECRET:process.env.LXNS_CLIENT_SECRET,LXNS_DEVELOPER_TOKEN:process.env.LXNS_DEVELOPER_TOKEN,PUBLIC_ORIGIN:process.env.PUBLIC_ORIGIN,FISH_CLIENT_ID:process.env.FISH_CLIENT_ID,FISH_CLIENT_SECRET:process.env.FISH_CLIENT_SECRET,QQ_CLIENT_ID:process.env.QQ_CLIENT_ID,QQ_CLIENT_SECRET:process.env.QQ_CLIENT_SECRET,CHUNISUPPORT_TOKEN:process.env.CHUNISUPPORT_TOKEN,QQ_BOT_APP_ID:process.env.QQ_BOT_APP_ID,QQ_BOT_SECRET:process.env.QQ_BOT_SECRET,QQ_BOT_LINKS:process.env.QQ_BOT_LINKS};

const localChartsDir=process.env.LOCAL_CHARTS_DIR||(existsSync('./data/sdvxin-charts')?'./data/sdvxin-charts':existsSync('../../data/sdvxin-charts')?'../../data/sdvxin-charts':'./data/sdvxin-charts');
env.SOCIAL_IMAGES=localImageBucket100('./data/social-images',localChartsDir);
env.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES=process.env.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES;
const port = Number(process.env.PORT || 3000);
const configuredOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : null;
const trustProxy = process.env.TRUST_PROXY === '1';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
env.ADMIN_TOKEN=ADMIN_TOKEN;env.ADMIN_USER_ID=process.env.ADMIN_USER_ID;env.ADMIN_USERNAME=process.env.ADMIN_USERNAME;
const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/healthz') {
      res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end('{"status":"ok"}');
      return;
    }
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) {
      res.writeHead(400); res.end('Invalid request target'); return;
    }
    if (req.url?.split('?')[0] === '/sw.js') {
      res.writeHead(200, {'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
      res.end('self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>{e.waitUntil(self.registration.unregister())});');
      return;
    }
    const host = req.headers.host || `localhost:${port}`;
    const origin = configuredOrigin || `http://${host}`;
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    }
    // The container exposes only the reverse proxy. Ignore client-supplied Cloudflare identity.
    headers.delete('cf-connecting-ip');
    const clientIP = trustProxy
      ? String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
    headers.set('cf-connecting-ip', clientIP);

    const init = {method:req.method, headers};
    if (!['GET','HEAD'].includes(req.method)) {
      const parts = []; let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > (req.url.split('?')[0]==='/api/social/images'?3400000:2200000)) { res.writeHead(413); res.end('Request too large'); return; }
        parts.push(part);
      }
      init.body = Buffer.concat(parts); init.duplex = 'half';
    }
    const request = new Request(origin + req.url, init);
    const admin = req.url.split('?')[0]==='/admin'||req.url.startsWith('/admin/')||req.url.startsWith('/api/admin/');
    let response = admin?await adminConsole(request,env):await app.fetch(request, env, {waitUntil:p=>p.catch(()=>{})});
    if(req.url.split('?')[0]==='/api/session'&&response.ok){const data=await response.json();if(data.user)data.user.admin_access=isBoundAdmin(data.user,env);response=Response.json(data,{status:response.status,headers:response.headers});}
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (req.method === 'HEAD') res.end();
    else res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(502, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:'服务暂时不可用，请稍后重试'}));
  }
});
server.requestTimeout = 75000;
server.headersTimeout = 15000;
server.listen(port,'0.0.0.0',()=>console.log(`CHUNI RECORD listening on ${port}`));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
