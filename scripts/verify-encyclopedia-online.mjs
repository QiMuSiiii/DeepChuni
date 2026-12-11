import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const read = async name => JSON.parse(await readFile(new URL('../' + name, import.meta.url), 'utf8'));
const build = await read('build-info.json');
const intel = await read('src/song-intel158.json');
const guide = await read('src/trophy-guide158.json');
const assets = [['song-intel-index158',intel.index],['trophy-guide158',guide],...Object.entries(intel.chunks).map(([key,data])=>['song-intel-chunk158-'+key,data])];

async function get(url) {
  for (let attempt=0; attempt<3; attempt++) {
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(35000)});
      assert.equal(response.status,200,url);
      return await response.text();
    } catch(error) {
      if(attempt===2)throw error;
    }
  }
}

const result={build,domains:{}, indexRows:intel.index.count,detailIds:Object.values(intel.chunks).reduce((n,part)=>n+Object.keys(part).length,0),trophies:guide.count};
for (const origin of ['https://deepchuni.xyz','https://deepchuni.qimusi.workers.dev']) {
  assert.deepEqual(JSON.parse(await get(origin+'/api/build')),build);
  const hashes={};
  for(let start=0; start<assets.length; start+=3) {
    await Promise.all(assets.slice(start,start+3).map(async ([key,data])=>{
      const rev=build[key==='trophy-guide158'?'trophyGuideRevision':'songIntelRevision'];
      const body=await get(origin+'/asset/'+key+'?v='+rev);
      assert.deepEqual(JSON.parse(body),data,key);
      assert.ok(!/fdshijing|baobao-owo|曲目导览/i.test(body),key);
      hashes[key]=createHash('sha256').update(body).digest('hex');
    }));
  }
  result.domains[origin]=hashes;
}
const out=new URL('../.work/validation/'+build.version+'/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('online-check.json',out),JSON.stringify({...result,verifiedAt:new Date().toISOString()},null,2)+'\n');
console.log('Verified both production builds and all 22 encyclopedia assets against local data.');
