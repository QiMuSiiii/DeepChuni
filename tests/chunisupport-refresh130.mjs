import assert from 'node:assert/strict';
import worker,{runChunisupportRefresh130} from '../worker/index.js';

const files=new Map();
const bucket={
 async get(key){return files.has(key)?new Response(files.get(key)):null;},
 async put(key,data){files.set(key,data);},
 async delete(keys){for(const key of keys)files.delete(key);}
};
const env={SOCIAL_IMAGES:bucket,CHUNISUPPORT_TOKEN:'test-token'};
const calls=[],waits=[],batchSizes=[];
const step={
 async do(name,options,action){
  const before=calls.length;
  const result=await (action||options)();
  if(name.startsWith('Fetch batch'))batchSizes.push(calls.length-before);
  return result;
 },
 async sleep(name,duration){waits.push(duration);}
};
const pull=async(url,options)=>{
 assert.match(url,/^https:\/\/api\.chunisupport\.net\/v1\/songs\/[a-f0-9]{16}\/stats\//i);
 assert.equal(options.headers.Authorization,'Bearer test-token');
 assert.equal(options.redirect,'manual');
 calls.push(url);
 if(calls.length===103)return new Response(null,{status:429});
 if(calls.length===25)return new Response(null,{status:404});
 return Response.json({stats:[{rating_band:'ALL',player_count:12,average_score:1000111,rank:{sss:1}}]});
};
const summary=await runChunisupportRefresh130(env,'refresh-fixture-130',step,{fetchFn:pull,pause:async()=>{}});
assert.equal(summary.chartCount,512);
assert.equal(summary.refreshedCount,511);
assert.equal(summary.retainedCount,1);
assert.equal(calls.length,513);
assert.ok(batchSizes.every(n=>n<=128));
assert.deepEqual(waits,Array(4).fill('16 minutes'));
assert.deepEqual([...files.keys()],['statistics/chunisupport/latest.json.gz']);
const reply=await worker.fetch(new Request('https://test.invalid/api/community/chunisupport?band=all'),env);
const data=await reply.json();
assert.equal(data.updatedAt,summary.retrievedAt);
assert.equal(data.charts.filter(chart=>chart.avg===1000111).length,511);
const saved=files.get('statistics/chunisupport/latest.json.gz');
await assert.rejects(()=>runChunisupportRefresh130(env,'rejected-fixture-130',step,{
 fetchFn:async()=>new Response(null,{status:401}),pause:async()=>{}
}),/拒绝了只读令牌/);
assert.equal(files.get('statistics/chunisupport/latest.json.gz'),saved);
console.log('PASS v130: authenticated refresh, quota pacing, previous data retained, valid R2 snapshot served, rejected token safe.');
