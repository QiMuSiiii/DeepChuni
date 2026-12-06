import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const files=await Promise.all(['domain.js','app.js','refactor-domain.js'].map(f=>readFile('src/'+f,'utf8')));
const c=vm.createContext({localStorage:{getItem:()=>null},console,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]}});
vm.runInContext(files[0]+'\n'+files[1].slice(0,files[1].indexOf("$('#bindBtn').onclick="))+'\n'+files[2],c);
const run=s=>vm.runInContext(s,c);
c.fixture=[{id:1,level_index:3,level:'14',constant:14,rating:16,score:1007500,op:80,maxOp:85,title:'B'}, {id:2,level_index:3,level:'14+',constant:14.5,rating:17,score:1009000,op:84,maxOp:87.5,title:'C'}, {id:3,level_index:4,level:'15',constant:15,rating:null,score:null,op:null,maxOp:90,title:'A'}];
for(const [field,asc,desc]of [['rating','1,2,3','2,1,3'],['score','1,2,3','2,1,3'],['op','1,2,3','2,1,3'],['constant','1,2,3','3,2,1'],['level','1,2,3','3,2,1'],['title','3,1,2','2,1,3']]){
 assert.equal(run(`fixture.slice().sort((a,b)=>compareScoreRows(a,b,'${field}','asc')).map(r=>r.id).join(',')`),asc,field+' ascending');
 assert.equal(run(`fixture.slice().sort((a,b)=>compareScoreRows(a,b,'${field}','desc')).map(r=>r.id).join(',')`),desc,field+' descending');
}
c.levels=['14','15+','14+','15'];
assert.equal(run("levels.slice().sort((a,b)=>compareCategoryValues(a,b,'level','desc')).join(',')"),'15+,15,14+,14');
assert.equal(run("levels.slice().sort((a,b)=>compareCategoryValues(a,b,'level','asc')).join(',')"),'14,14+,15,15+');
c.constants=['未知定数','14.5','13.5'];
assert.equal(run("constants.slice().sort((a,b)=>compareCategoryValues(a,b,'constant','asc')).join(',')"),'13.5,14.5,未知定数');
c.titleRows=[{id:1,constant:13,level_index:3},{id:2,constant:15,level_index:3},{id:3,constant:1,level_index:0},{id:4,constant:null,level_index:3}];
assert.equal(run("sortTitleEntries(titleRows,'asc',true).map(r=>r.id).join(',')"),'1,2,4,3');
assert.equal(run("sortTitleEntries(titleRows,'desc',true).map(r=>r.id).join(',')"),'2,1,4,3');
console.log('Passed: ascending/descending for six score fields, missing values last, category 15+/15 ordering in both directions, and purple-first version sorting.');
