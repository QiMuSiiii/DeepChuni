import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const vmCtx=vm.createContext({});
const run=source=>vm.runInContext(source,vmCtx);
const [domain,merge,features,levelExport]=await Promise.all(['domain','merge-domain','features105','level-export99'].map(file=>readFile('src/'+file+'.js','utf8')));
const radarStart=features.indexOf('function radarSortItems106(');
const radarEnd=features.indexOf('function effectiveRadarRating106(');
run(domain+'\n'+merge+'\n'+features.slice(radarStart,radarEnd)+'\n'+levelExport);
const api=async path=>{
 const res=await worker.fetch(new Request('https://fixture.test'+path),{});
 assert.equal(res.status,200);
 return res.json();
};
vmCtx.chunirecData=await api('/api/community/chunirec');
const band=await api('/api/community/chunisupport?band=16.8');
const zeg=band.charts.find(row=>row.id===2570&&row.difficulty===3);
assert.equal(zeg.median,996972);
assert.equal(zeg.avg,996450);
assert.equal(Math.round(vmCtx.chunirecData.charts.find(row=>row.title==='ZegalltA'&&row.difficulty===3).counts.sss/11796*100),40);
vmCtx.scoreRows=[
 {id:2570,title:'ZegalltA',level_index:3,level:'15',constant:15.2,played:true,score:1007737},
 {id:10,title:'At cutoff',level_index:3,level:'14',constant:14.1,played:true,score:975000},
 {id:11,title:'Below cutoff',level_index:3,level:'14',constant:14.9,played:true,score:974999},
 {id:12,title:'BEST only',level_index:3,level:'15',constant:15.1,played:true,score:1009100},
 {id:13,title:'All-region stats only',level_index:3,level:'15',constant:15.1,played:true,score:1010000}
];
vmCtx.externalBand=[zeg,...[10,11].map(id=>({id,difficulty:3,avg:1000000,median:1000100,players:10,sss:2,sssp:1,max:1}))];
vmCtx.chunirecData.bestStats.bands['16.8'].push(
 {title:'ZegalltA',difficulty:3,rank:5,avgScore:1009999},
 {title:'BEST only',difficulty:3,rank:8,avgScore:1008000}
);
vmCtx.chunirecData.charts.push({title:'All-region stats only',difficulty:3,players:1200,counts:{sss:100,sssp:20}});
const strong=run(`computeChunirecGapRadar105(scoreRows,'3','strong',{playerRating:16.8,bandKey:'16.8',supportBandKey:'16.8',supportCharts:externalBand})`);
const row=strong.find(item=>item.id===2570);
assert.deepEqual([row.peerMedian,row.peerAvg,row.sssRate,row.ssspRate,row.scoreDelta,row.peerSource,row.peerBand],[996972,996450,0,0,10765,'support','16.8']);
const best=strong.find(item=>item.id===12);
assert.deepEqual([best.peerAvg,best.sssRate,best.ssspRate,best.peerSource],[1008000,undefined,undefined,'rec']);
assert.ok(!strong.some(item=>item.id===13));
const weak=run(`computeChunirecGapRadar105(scoreRows,'3','weak',{bandKey:'16.8',supportCharts:externalBand})`);
assert.deepEqual(Array.from(weak,item=>item.id),[10]);
vmCtx.local={sampleCount:10,charts:[10,11].map(id=>({id,difficulty:3,average:1000000,played:10,sss:2,sssp:1,max_score:1}))};
const local=run(`findGapRadarCharts(scoreRows,local,50,'weak')`);
assert.deepEqual(Array.from(local,item=>[item.id,item.peerSSSRate]),[[10,.4]]);

vmCtx.exportRows=Array.from({length:785},(_,i)=>({
 id:i+1,level_index:i%5,level:String(1+i%15),constant:1+i%15,
 title:'Fixture '+i,score:1000000+i,played:i<780
}));
vmCtx.exportRows.push({id:999,level_index:5,level:'15',score:1010000,played:true});
for(const order of ['asc','desc']){
 const model=run(`levelExportSelection99(exportRows,'all-score-${order}')`);
 assert.equal(model.groups.length,1);
 assert.equal(model.levelCounts.total,785);
 assert.equal(model.levelCounts.played,780);
 assert.equal(model.groups[0].rows[0].score,order==='asc'?1000000:1000779);
 assert.ok(model.groups[0].rows.slice(-5).every(row=>!row.played));
 vmCtx.model=model;
 const pages=[1,2,3].map(n=>run('levelExportImagePage(model,'+n+')'));
 assert.deepEqual(pages.map(p=>p.groups[0].rows.length),[384,384,17]);
 assert.deepEqual(pages.flatMap(p=>Array.from(p.groups[0].rows,row=>row.id)),Array.from(model.groups[0].rows,row=>row.id));
 for(const page of pages){
  vmCtx.page=page;
  const g=run('levelCanvasGeometry99(page)');
  assert.ok(g.outputWidth>1000&&g.outputWidth*g.outputHeight<16777216&&g.outputHeight<=15801);
 }
}

await mkdir('.work/validation/v129',{recursive:true});
await writeFile('.work/validation/v129/radar-regression.json',JSON.stringify({
 screenshotReproduced:{median:zeg.median,oldDisplayedSssRate:40},
 corrected:{mean:row.peerAvg,sssRate:row.sssRate,ssspRate:row.ssspRate,difference:row.scoreDelta},
 bestOnlyRatesUnavailable:true,weakThresholdBothSources:975000,exportOrders:['asc','desc'],allChartsAcrossImages:true
},null,2)+'\n');
console.log('PASS v129: ZegalltA source data, BEST fallback, both weak cutoffs, and global score orders across every PNG.');
