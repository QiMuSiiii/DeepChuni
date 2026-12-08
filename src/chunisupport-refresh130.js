const CHUNISUPPORT_LIVE_KEY130='statistics/chunisupport/latest.json.gz';
const CHUNISUPPORT_BATCH_SIZE130=128;
const CHUNISUPPORT_STATS_URL130='https://api.chunisupport.net/v1/songs/';

function readSupportGzip130(stream){
 return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json();
}
async function writeSupportGzip130(bucket,key,payload){
 const input=new Response(JSON.stringify(payload));
 const bytes=await new Response(input.body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 await bucket.put(key,bytes,{httpMetadata:{contentType:'application/gzip'}});
}
function normalizeSupportBands130(payload){
 if(!Array.isArray(payload?.stats))return null;
 const bands={};
 for(const entry of payload.stats){
  const label=entry?.rating_band;
  if(typeof label!=='string'||!/^(?:ALL|\d{1,2}\.\d\+?)$/.test(label)||!Number.isSafeInteger(entry.player_count)||entry.player_count<0)continue;
  const clean=group=>Object.fromEntries(Object.entries(group||{}).filter(([,count])=>Number.isSafeInteger(count)&&count>=0));
  bands[label]={players:entry.player_count,avg:Number.isFinite(entry.average_score)?entry.average_score:null,
   median:Number.isFinite(entry.median_score)?entry.median_score:null,rank:clean(entry.rank),combo:clean(entry.combo),clear:clean(entry.clear)};
 }
 return Object.hasOwn(bands,'ALL')?bands:null;
}

export async function runChunisupportRefresh130(env,instanceId,step,{fetchFn=(url,options)=>fetch(url,options),pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const token=String(env.CHUNISUPPORT_TOKEN||'').trim(),bucket=env.SOCIAL_IMAGES;
 if(!token||!bucket)throw Error('ChuniSupport 只读令牌或私有 R2 存储未配置');
 const prefix='statistics/chunisupport/staging/'+encodeURIComponent(instanceId)+'/';
 const targets=await step.do('Load snapshot coverage',async()=>{
  const base=await embeddedChunisupportSnapshot108();
  return Object.values(base.charts).flatMap(({id,difficulty})=>{
   const remoteId=CHUNISUPPORT_MAP.byOfficialId?.[id],diff=CHUNISUPPORT_DIFFS[difficulty];
   return /^[a-f0-9]{16}$/i.test(remoteId||'')&&diff?[[id,difficulty,remoteId,diff]]:[];
  });
 });
 if(!targets.length)throw Error('ChuniSupport 快照中没有已匹配的谱面');
 const chunks=[];
 let offset=0,refreshed=0;
 try{
  for(let slot=0;offset<targets.length&&slot<10;slot++){
   const first=offset,key=prefix+slot+'.json.gz';
   chunks.push(key);
   const result=await step.do('Fetch batch '+(slot+1),{retries:{limit:0,delay:'1 second'}},async()=>{
    const charts={};
    let consumed=0,consecutiveErrors=0;
    for(const [id,difficulty,remoteId,diff] of targets.slice(first,first+CHUNISUPPORT_BATCH_SIZE130)){
     let bands=null,response,issue;
     try{
      response=await fetchFn(CHUNISUPPORT_STATS_URL130+remoteId+'/stats/'+diff,{
       headers:{Accept:'application/json',Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000),redirect:'manual'
      });
      if(response.ok)bands=normalizeSupportBands130(await response.json());
     }catch(error){issue=String(error?.message||error).replaceAll(token,'[redacted]').slice(0,120);}
     if(response?.status===429){await response.body?.cancel();break;}
     if(response?.status===401||response?.status===403){await response.body?.cancel();throw Error('ChuniSupport 拒绝了只读令牌（'+response.status+'）');}
     if(response&&!response.ok)await response.body?.cancel();
     if(bands||response?.status===404)consecutiveErrors=0;
     else if(++consecutiveErrors>=4)throw Error('ChuniSupport 连续读取失败：'+(issue||(response?.ok?'统计格式异常':'HTTP '+response?.status)));
     consumed++;
     if(bands)charts[id+':'+difficulty]={id,difficulty,bands};
     await pause(240);
    }
    if(Object.keys(charts).length)await writeSupportGzip130(bucket,key,charts);
    return {consumed,refreshed:Object.keys(charts).length};
   });
   offset+=result.consumed;
   refreshed+=result.refreshed;
   if(offset<targets.length&&slot<9)await step.sleep('Wait for quota window '+(slot+1),'16 minutes');
  }
  if(offset!==targets.length||refreshed<Math.ceil(targets.length*0.9))throw Error('ChuniSupport 更新覆盖不足，继续使用此前的快照');
  return await step.do('Publish snapshot',async()=>{
   const previous=await readLiveChunisupport130(bucket)||await embeddedChunisupportSnapshot108();
   const charts={...previous.charts};
   for(const key of chunks){
    const chunk=await bucket.get(key);
    if(chunk)Object.assign(charts,await readSupportGzip130(chunk.body));
   }
   const summary={retrievedAt:new Date().toISOString(),source:CHUNISUPPORT_STATS_URL130,
    chartCount:Object.keys(charts).length,refreshedCount:refreshed,retainedCount:Object.keys(charts).length-refreshed};
   await writeSupportGzip130(bucket,CHUNISUPPORT_LIVE_KEY130,{...summary,charts});
   return summary;
  });
 }finally{
  if(chunks.length)await step.do('Clear staging files',()=>bucket.delete(chunks));
 }
}

async function readLiveChunisupport130(bucket){
 const object=await bucket?.get(CHUNISUPPORT_LIVE_KEY130);
 if(!object)return null;
 const data=await readSupportGzip130(object.body);
 return data?.retrievedAt&&data?.charts?data:null;
}
