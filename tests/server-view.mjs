// Which sources a player sees: by server, for the website and the bot alike.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8'),domain=read('domain');
const api=new Function(domain.slice(domain.indexOf('const SERVER_NAMES='),domain.indexOf('const REGION_PROFILES='))+'\n'+domain.slice(domain.indexOf('const GAME_SERVERS='),domain.indexOf('function isFullChain('))+'\n'+read('score-domain').replace(/^export /gm,'')
 +';return {personalSourceChoice,serverViewState,serverViewFields,serverViewSince,legacyServerView,personalSourceSig,NEW_USER_PREFERENCES};')();
const source=(id,server,bound)=>({id,server,bound}),L=source('lx','cn',1),F=source('fi','cn',2),R=source('ri','rinnet',3),J=source('js',null,4),all=[J,R,F,L];
const pick=(prefs,sources=all,active,view)=>{const {view:shown,tabs,mode,sourceId,sourceIds}=api.personalSourceChoice(prefs,sources,active,view);return {view:shown,tabs,mode,sourceId,sourceIds};};
const fresh=()=>JSON.parse(api.NEW_USER_PREFERENCES),plan=(mode,order,enabled=order)=>({mode,order,enabled});
const save=(prefs,sources,state)=>{const {choice:_,...fields}=api.serverViewFields(prefs,sources,null,state);return {...prefs,...fields};};

test('a new player sees 国服 put together from all its sources, or the server bound first',()=>{
 assert.deepEqual(pick(fresh()),{view:'cn',tabs:['cn','rinnet','source:js','all'],mode:'best',sourceId:'lx',sourceIds:['lx','fi','manual']});
 assert.deepEqual(pick(fresh(),[R,source('mu','munet',2)]),{view:'munet',tabs:['rinnet','munet','all'],mode:'best',sourceId:'mu',sourceIds:['mu','manual']});
 // The website and the bot name different sources as the one in use; the server of entered scores must not follow that.
 const two=[R,source('mu','munet',2)];for(const active of [null,'ri','mu'])assert.deepEqual(pick(fresh(),two,active).sourceIds,['mu','manual']);
 assert.deepEqual(pick(fresh(),[L]).tabs,['cn'],'综合 needs more than one server');
 assert.deepEqual(pick(fresh(),all,null,'all').sourceIds,['lx','fi','ri','js','manual']);
 assert.deepEqual(pick(fresh(),[]),{view:'',tabs:[],mode:'best',sourceId:undefined,sourceIds:['manual']});
});
test('older choices keep exactly their sources, order and way of merging',()=>{
 const single=id=>({personalSource:{mode:'single',sourceId:id,sourceIds:[]}});
 assert.deepEqual(pick(single('fi')),{view:'cn',tabs:['cn','rinnet','source:js','all'],mode:'single',sourceId:'fi',sourceIds:[]});
 assert.equal(pick(single('ri')).view,'rinnet');
 assert.equal(pick(single('js')).view,'source:js');
 const national={personalSource:{mode:'primary_fill',plan:plan('primary_fill',['fi','manual','lx','ri','js'],['fi','manual','lx'])}};
 assert.deepEqual(pick(national),{view:'cn',tabs:['cn','rinnet','source:js','all'],mode:'primary_fill',sourceId:'fi',sourceIds:['fi','manual','lx']});
 const across={personalSource:{mode:'best',plan:plan('best',['ri','lx','fi','js','manual'],['ri','lx'])}};
 assert.deepEqual([pick(across).view,pick(across).sourceIds],['all',['ri','lx']]);
 // Never chosen: the source in use, by itself.
 assert.deepEqual([pick({},all,'fi').mode,pick({},all,'fi').sourceId],['single','fi']);
 assert.deepEqual(pick({qqBotSource:{mode:'best',sourceId:'fi',sourceIds:['fi','lx']}}).sourceIds,['fi','lx']);
});
test('manual scores that took no part still do not; looking at them alone becomes their server',()=>{
 const left=pick({personalSource:{mode:'best',plan:plan('best',['lx','fi','manual'],['lx','fi'])}},[L,F]);
 assert.deepEqual([left.view,left.sourceIds],['cn',['lx','fi']]);
 const alone=pick({personalSource:{mode:'single',sourceId:'lx',manualOnly:true}},[L,F]);
 assert.deepEqual([alone.view,alone.sourceIds],['cn',['lx','fi','manual']]);
});
test('entered scores without a server wait for theirs while it is not bound',()=>{
 const prefs={serverView:{view:'cn',servers:{},manual:'rinnet'}};
 for(const sources of [[L,F,R],[L,F]])assert.equal(api.personalSourceChoice(prefs,sources).manual,'rinnet');
});
test('switching servers keeps the settings of each, and a source bound later takes part',()=>{
 let prefs=save(fresh(),[L,F,R],{...api.serverViewState(fresh(),[L,F,R]),view:'cn',servers:{cn:{mode:'best',order:['fi','lx'],off:['lx']}}});
 assert.deepEqual(pick(prefs,[L,F,R]).sourceId,'fi');
 prefs=save(prefs,[L,F,R],{...api.serverViewState(prefs,[L,F,R]),view:'rinnet'});
 assert.equal(pick(prefs,[L,F,R]).view,'rinnet');
 prefs=save(prefs,[L,F,R],{...api.serverViewState(prefs,[L,F,R]),view:'cn'});
 const direct=source('di','cn',9);
 assert.deepEqual(pick(prefs,[L,F,R,direct]).sourceIds,['fi','di','manual']);
});
test('what an open older page or the bot writes afterwards counts',()=>{
 const sources=[L,F,R],prefs=save(fresh(),sources,{...api.serverViewState(fresh(),sources),view:'rinnet'});
 const later={...prefs,personalSource:{mode:'single',sourceId:'lx',sourceIds:[],plan:prefs.personalSource.plan}};
 assert.deepEqual([pick(later,sources).view,pick(later,sources).mode,pick(later,sources).sourceId],['cn','single','lx']);
});
test('without any source there is nothing to show, whatever was chosen before',()=>{
 for(const prefs of [{mergeStrategy:'best'},{personalSource:{mode:'primary_fill',sourceId:'lx',plan:plan('primary_fill',['lx','manual'])}},{personalSource:{mode:'single',sourceId:'lx',manualOnly:true}}])
  assert.deepEqual([pick(prefs,[]).view,pick(prefs,[]).tabs],['',[]]);
});
test('an older command counts again after a source was bound, and leaves the other servers alone',()=>{
 // As qqbot132.js saves it.
 const bot=(prefs,sources,choice)=>{const next={...prefs,personalSource:choice};return {...next,serverView:{...api.serverViewSince(api.serverViewState(prefs,sources,choice.sourceId),api.legacyServerView(next,sources,choice.sourceId)),sig:api.personalSourceSig(next)}};};
 const only=id=>({mode:'single',sourceId:id,sourceIds:[]}),D=source('di','cn',9);
 let prefs=bot(fresh(),[L,F,R],only('fi'));
 assert.deepEqual(pick(prefs,[L,F,R,D]).sourceIds,['fi','di'],'a source bound later takes part');
 prefs=bot(prefs,[L,F,R,D],only('fi'));assert.deepEqual([pick(prefs,[L,F,R,D]).mode,pick(prefs,[L,F,R,D]).sourceId],['single','fi']);
 prefs=bot(prefs,[L,F,R,D],only('ri'));assert.equal(pick(prefs,[L,F,R,D]).view,'rinnet');
 assert.equal(pick(prefs,[L,F,R,D],null,'cn').sourceId,'fi','国服 is still what was chosen for it');
});
test('putting servers together by an older command leaves the settings of each one',()=>{
 const own={mode:'primary_fill',order:['fi','lx','manual'],off:['lx']},prefs={personalSource:{mode:'best',sourceId:'lx',sourceIds:['lx','ri'],plan:plan('best',['lx','ri','fi','manual'],['lx','ri'])},serverView:{view:'cn',servers:{cn:own},sig:'?'}};
 const state=api.serverViewState(prefs,[L,F,R]);assert.deepEqual([state.view,state.servers.cn],['all',own]);assert.deepEqual(pick(prefs,[L,F,R]).sourceIds,['lx','ri']);
});
test('who went back to one source finds the order and way of merging as they were',()=>{
 const {plan:kept,mode,sourceId}=api.personalSourceChoice({personalSource:{mode:'single',sourceId:'lx',plan:plan('primary_fill',['fi','lx','manual'],['fi','lx'])}},[L,F]);
 assert.deepEqual([mode,sourceId,kept],['single','lx',{mode:'primary_fill',order:['fi','lx','manual'],enabled:['lx']}]);
});
test('a removed server falls back to one that is left',()=>{
 const prefs=save(fresh(),[L,R],{...api.serverViewState(fresh(),[L,R]),view:'rinnet'});
 assert.equal(pick(prefs,[L]).view,'cn');
});
test('entered scores take part in the server they name, and those without one where they always did',()=>{
 const prefs=save(fresh(),[L,R],api.serverViewState(fresh(),[L,R]));
 assert.deepEqual(pick(prefs,[L,R],null,'rinnet').sourceIds,['ri','manual']);
 // Whoever left them out keeps them out, whatever the server they would belong to.
 const alone={personalSource:{mode:'single',sourceId:'ri',sourceIds:[]}};
 assert.deepEqual(pick(alone,[L,R]),{view:'rinnet',tabs:['cn','rinnet','all'],mode:'single',sourceId:'ri',sourceIds:[]});
});
