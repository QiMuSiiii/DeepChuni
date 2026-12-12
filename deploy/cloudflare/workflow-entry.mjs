import {DurableObject,WorkflowEntrypoint} from 'cloudflare:workers';
import {connect as cfTcpConnect} from 'cloudflare:sockets';
import app from './entry.mjs';
import {refreshScheduledLeaderboards136,runChunisupportRefresh130,qq199CleanupOldR2Cache,refreshDailyFittedConstants221,refreshCommunityBucketsScheduled227,recomputeAfterRelease265} from './app.mjs';

globalThis.__dcTcpConnect=cfTcpConnect;

export default {
 fetch:app.fetch,
 async scheduled(controller,env){
  if(controller.cron==='0 20 * * *'){
   try{
    const cleaned=await qq199CleanupOldR2Cache(env,controller.scheduledTime,{retentionMs:24*3600_000,maxDeletes:1000});
    console.info('Daily R2 cleanup',cleaned);
   }catch(error){
    console.error('Daily R2 cleanup failed',String(error?.stack||error));
   }
   return;
  }
  if(controller.cron==='0 17 * * *'){
   try{
    const result=await refreshDailyFittedConstants221(env,{now:controller.scheduledTime});
    console.info('Daily fitted constants refreshed',result.summary);
   }catch(error){
    console.error('Daily fitted constants refresh failed',String(error?.stack||error));
   }
   return;
  }
  if(controller.cron!=='0 * * * *')return;
  // Catalog releases go live on the hour (CN 23:00 UTC, International 22:00 UTC): recompute
  // stored OP / board metrics before the leaderboards are rebuilt.
  try{
   const rec=await recomputeAfterRelease265(env,controller.scheduledTime);
   if(!rec.skipped)console.info('Release recompute',rec);
  }catch(error){
   console.error('Release recompute failed',String(error?.stack||error));
  }
  const snapshots=await refreshScheduledLeaderboards136(env,controller.scheduledTime);
  console.info('Scheduled leaderboards refreshed',snapshots);
  try{
   const comm=await refreshCommunityBucketsScheduled227(env);
   console.info('Scheduled community buckets refreshed',comm);
  }catch(error){
   console.error('Scheduled community buckets refresh failed',String(error?.stack||error));
  }
 }
};

export class ChunisupportRefresh130 extends WorkflowEntrypoint {
 async run(event,step){return runChunisupportRefresh130(this.env,event.instanceId,step);}
}

// DeepChuni v199 · Per-Room Durable Object with WebSocket Hibernation
// Zero idle duration billing via acceptWebSocket() + auto-response ping/pong.
export class MpRoomDurableObject199 extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  try{
   if(typeof this.ctx.setWebSocketAutoResponse==='function'&&typeof WebSocketRequestResponsePair==='function'){
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
   }
  }catch{}
 }

 async fetch(request){
  const url=new URL(request.url);
  if(url.pathname==='/ws'&&request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   const code=String(url.searchParams.get('code')||'').toUpperCase().slice(0,8);
   const pid=String(url.searchParams.get('pid')||'').slice(0,48);
   const name=String(url.searchParams.get('name')||'').slice(0,36);
   const pair=new WebSocketPair();
   const [client,server]=Object.values(pair);
   this.ctx.acceptWebSocket(server,pid?[pid]:[]);
   try{
    server.serializeAttachment({code,pid,name,connectedAt:Date.now()});
   }catch{}
   try{
    server.send(JSON.stringify({type:'hello',code,serverNow:Date.now()}));
   }catch{}
   return new Response(null,{status:101,webSocket:client});
  }
  if(url.pathname==='/notify'&&request.method==='POST'){
   let payload={};
   try{payload=await request.json();}catch{}
   const frame=JSON.stringify({
    type:'room_update',
    rev:Number(payload?.rev)||0,
    kind:String(payload?.kind||'update'),
    deleted:Boolean(payload?.deleted),
    serverNow:Date.now()
   });
   const sockets=this.ctx.getWebSockets();
   for(const ws of sockets){
    try{ws.send(frame);}catch{try{ws.close(1011,'send failed');}catch{}}
   }
   return Response.json({ok:true,delivered:sockets.length});
  }
  if(url.pathname==='/presence'){
   return Response.json({ok:true,sockets:this.ctx.getWebSockets().length});
  }
  return new Response('Not found',{status:404});
 }

 async webSocketMessage(ws,message){
  if(typeof message!=='string'||message.length>16384)return;
  if(message==='ping'){try{ws.send('pong');}catch{}return;}
  let msg;
  try{msg=JSON.parse(message);}catch{return;}
  if(!msg||typeof msg!=='object')return;
  if(msg.type==='ping'){try{ws.send(JSON.stringify({type:'pong',serverNow:Date.now()}));}catch{}return;}
  const meta=(typeof ws.deserializeAttachment==='function'?ws.deserializeAttachment():null)||{};
  if(msg.type==='stroke_live'&&msg.stroke&&typeof msg.stroke==='object'){
   const st=msg.stroke;
   const pts=Array.isArray(st.pts)?st.pts.slice(0,220).map(n=>Math.round(Number(n)||0)):[];
   if(pts.length<2)return;
   const relay=JSON.stringify({
    type:'stroke_live',
    pid:meta.pid||'',
    stroke:{
     c:String(st.c||'#111827').slice(0,24),
     w:Math.max(1,Math.min(48,Math.round(Number(st.w)||6))),
     pts
    },
    serverNow:Date.now()
   });
   for(const peer of this.ctx.getWebSockets()){
    if(peer===ws)continue;
    try{peer.send(relay);}catch{}
   }
  }
 }

 async webSocketClose(ws,code,reason){
  try{ws.close(code||1000,reason||'closed');}catch{}
 }

 async webSocketError(ws){
  try{ws.close(1011,'socket error');}catch{}
 }
}
