import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {localDB} from '../scripts/local-db.mjs';
const client=await readFile(new URL('../src/domain.js',import.meta.url),'utf8')+'\n'+await readFile(new URL('../src/csv-import.js',import.meta.url),'utf8');
const parse=vm.runInNewContext(client+';parseScoreCSV');
const data=parse('\ufeff曲目ID,曲名,难度,等级,定数,分数,评级,FC/AJ,FULL CHAIN\r\n3,"曲,名",MASTER,14,14.0,"1,009,500",SSS+,alljustice,fullchain\r\n4,未游玩,MASTER,14,14.0,,未游玩,,\r\n');assert.equal(data.scores.length,1);assert.equal(data.scores[0].score,1009500);assert.equal(data.scores[0].full_combo,'alljustice');assert.equal(data.skipped,1);
const history=parse(`id,song_name,level_index,score,full_combo,full_chain
03,历史曲目,3,1009000,fullcombo,
3,历史曲目,3,1008000,alljustice,fullchain2
3,历史曲目,3,1009000,fullcombo,fullchain
3,历史曲目,4,1006000,,
3,历史曲目,WORLD'S END,1007000,,`);
assert.equal(history.merged,2);assert.equal(history.scores.length,3);
assert.equal(history.scores[0].score,1009000);assert.equal(history.scores[0].full_combo,'alljustice');assert.equal(history.scores[0].full_chain,'fullchain');
assert.equal(history.scores[2].level_index,5);assert.equal(history.scores[2].song_name,'历史曲目');
assert.throws(()=>parse('id,level_index,score\n3,-3,1009000'),/无效/);
assert.throws(()=>parse('id,song_name,level_index,score\n\n3,"两\n行",3,1000000\n4,无效,3,1010001'),/第 5 行/);
assert.throws(()=>parse('id,level_index,score\n3,3,1010001'),/无效/);assert.throws(()=>parse('id,score\n3,1000000'),/缺少/);
const worker=(await import('../dist/server/index.js')).default,DB=localDB(),env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
async function call(path,method='GET',data=null,cookie=''){const response=await worker.fetch(new Request('https://fixture.test'+path,{method,headers:{Origin:'https://fixture.test',...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);return {response,data:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]}}
try{const record={id:3,level_index:3,score:1009000,full_combo:'alljustice',full_chain:null};assert.equal((await call('/api/import/csv','POST',{scores:[record]})).response.status,401);const a=await call('/api/auth/register','POST',{username:'csv_owner',password:'example long password'}),b=await call('/api/auth/register','POST',{username:'csv_other',password:'example long password'});const created=await call('/api/import/csv','POST',{name:'我的成绩',scores:history.scores},a.cookie);assert.equal(created.response.status,200);const id=created.data.sourceId;assert.equal(created.data.player.rating,null);assert.equal(created.data.meta.provider,'CSV 导入');assert.equal((await call('/api/sources/'+id,'GET',null,b.cookie)).response.status,404);const saved=(await call('/api/sources/'+id,'GET',null,a.cookie)).data.scores;assert.equal(saved[0].score,1009000);assert.equal(saved[0].full_combo,'alljustice');assert.equal(saved[0].full_chain,'fullchain');assert.equal(saved[2].level_index,5);assert.equal(saved[2].song_name,'历史曲目');assert.equal((await call('/api/sources/'+id+'/sync','POST',{},a.cookie)).response.status,400);assert.equal((await call('/api/import/csv','POST',{scores:[record,record]},a.cookie)).response.status,400);assert.equal((await call('/api/sources/'+id,'DELETE',null,a.cookie)).response.status,200);console.log('Passed: CSV history merging, best score and lamps, WORLD’S END archival, row errors, login, account ownership and persistence.')}finally{DB.close()}
