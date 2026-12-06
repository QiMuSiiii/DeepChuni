import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
import {localImageBucket100} from '../scripts/social-bucket100.mjs';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
export async function previewServer({app=worker,overrides={}}={}){
 const DB=localDB();
 const localChartsDir=fileURLToPath(new URL('../data/sdvxin-charts',import.meta.url));
 const localSocialDir=fileURLToPath(new URL('../.work/preview-social',import.meta.url));
 const env={ASSETS:jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url)),SOCIAL_IMAGES:localImageBucket100(localSocialDir,localChartsDir),DB,DATA_KEY:'67'.repeat(32),LXNS_CATALOG_VERSION:'24000',...overrides};
 const server=http.createServer(async(req,res)=>{try{
  const chunks=[];for await(const c of req)chunks.push(c);
  const init={method:req.method,headers:req.headers};if(!['GET','HEAD'].includes(req.method)){init.body=Buffer.concat(chunks);init.duplex='half';}
  const response=await app.fetch(new Request('http://127.0.0.1:'+server.address().port+req.url,init),env,{waitUntil:p=>p.catch(()=>{})});
  const headers=new Headers(response.headers);if(headers.has('Set-Cookie'))headers.set('Set-Cookie',headers.get('Set-Cookie').replace('; Secure',''));
  res.writeHead(response.status,Object.fromEntries(headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end('Test preview failed');}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {url:'http://127.0.0.1:'+server.address().port,DB,env,close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));DB.close();}};
}
