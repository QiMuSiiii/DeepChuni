import app from './app.mjs';
import {adminConsole,isBoundAdmin} from './admin-console.mjs';
export default {async fetch(request,env,ctx){
 const url=new URL(request.url),admin=url.pathname==='/admin'||url.pathname.startsWith('/admin/')||url.pathname.startsWith('/api/admin/');
 if(url.protocol==='http:'){url.protocol='https:';return new Response(null,{status:308,headers:{Location:url.href,'Cache-Control':'no-store'}});}
 if(url.pathname==='/healthz')return Response.json({status:'ok'});
 if(admin){
  return adminConsole(request,env,ctx);
 }
 const response=await app.fetch(request,env,ctx);
 if(url.pathname==='/api/session'&&response.ok){const data=await response.json();if(data.user)data.user.admin_access=isBoundAdmin(data.user,env);return Response.json(data,{status:response.status,headers:response.headers});}
 return response;
}};
