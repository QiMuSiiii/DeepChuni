// How the scores grew before the first sync, out of imported files.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL(`../src/${name}.js`,import.meta.url),'utf8');
const historyProgress=new Function(read('domain')+read('growth-history-server')+';return historyProgress;')();
const minute=60000,at=n=>1750000000000+n*minute;
const cols=rows=>({t:rows.map(r=>at(r[0])),id:rows.map(r=>r[1]),lv:rows.map(r=>r[2]),sc:rows.map(r=>r[3]),fc:rows.map(r=>r[4]||0)});
const doc=({plays=[],marks=[],counts={}})=>({plays:cols(plays),marks:cols(marks),counts});
const sorted=rows=>[...rows].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);

test('the first upload is stock, later ones and better plays are progress',()=>{
 const {start,base,events}=historyProgress([doc({
  marks:[[100,1,3,1000000],[104,2,3,990000],[500,1,3,1005000,1],[900,1,3,1004000,2]],
  plays:[[50,3,3,970000],[60,3,3,960000],[400,3,3,980000]]
 })]);
 assert.equal(start,at(50));
 // Uploads of one batch are a few minutes apart.
 assert.deepEqual(sorted(base),[[1,3,1000000,0],[2,3,990000,0],[3,3,970000,0]],'nobody knows what was played before the first upload');
 assert.deepEqual(events,[[at(400),3,3,980000,0],[at(500),1,3,1005000,1],[at(900),1,3,1005000,2]],
  'a lower score is no progress, its better lamp is');
});
test('a chart whose plays are not all in the file starts with its first known play',()=>{
 const plays=[[10,1,3,900000],[20,1,3,950000],[10,2,3,900000],[20,2,3,950000]];
 const {base,events}=historyProgress([doc({plays,counts:{'1:3':2,'2:3':7}})]);
 assert.deepEqual(base,[[2,3,900000,0]]);
 assert.deepEqual(events.map(e=>e.slice(1,4)),[[1,3,900000],[1,3,950000],[2,3,950000]]);
});
test("files of one server add up, whatever their order, and WORLD'S END is left out",()=>{
 const a=doc({plays:[[10,1,3,900000],[30,1,3,960000]],counts:{'1:3':2}}),b=doc({plays:[[20,1,3,950000],[25,4,5,1000000],[30,1,3,960000]],counts:{'1:3':3}});
 const one=historyProgress([a,b]),two=historyProgress([b,a]);
 assert.deepEqual(one,two);
 assert.deepEqual(one.events.map(e=>e.slice(1,4)),[[1,3,900000],[1,3,950000],[1,3,960000]]);
});
test('the first upload of a later file is progress where an earlier file knew less',()=>{
 const early=doc({marks:[[0,1,3,980000]]}),late=doc({marks:[[50000,1,3,1000000],[50000,2,3,990000],[60000,2,3,1000000]]});
 for(const docs of [[early,late],[late,early]]){
  const {base,events}=historyProgress(docs);
  assert.deepEqual(sorted(base),[[1,3,980000,0],[2,3,990000,0]]);
  assert.deepEqual(events.map(e=>e.slice(0,4)),[[at(50000),1,3,1000000],[at(60000),2,3,1000000]]);
 }
});
test('files together tell when a server was updated',()=>{
 const plays=[[10,1,3,900000]],on=versions=>({...doc({plays}),...(versions?{versions}:{})});
 assert.equal(historyProgress([on()]).versions,undefined);
 // The second file has no plays between the update and minute 40, so the first one knows the update earlier.
 assert.deepEqual(historyProgress([on([[at(40),24000]]),on(),on([[at(10),22500],[at(30),24000]])]).versions,[[at(10),22500],[at(30),24000]]);
});
