// Shared rules for presentation settings and custom lists. No game thresholds are inferred here.
const CONSTANT_VERSIONS_DESC=[...CONSTANT_VERSIONS].reverse();
function constantVersionOptionsHtml216(selectedVersion=null,labelFn=null){
 const escFn=typeof esc==='function'?esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=typeof labelFn==='function'?labelFn:(v=>typeof versionLabel==='function'?versionLabel(v):String(v?.title||v?.version||''));
 const sel=selectedVersion==null?null:Number(selectedVersion);
 const groups=[
  {label:'国服现行',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version===24527||v.version===23026)},
  {label:'新框世代 · NEW – MATE PLUS (11代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version>=20000&&!v.baseVersion)},
  {label:'旧框世代 · ORIGIN – PL (12代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version<20000)}
 ];
 return groups.map(g=>`<optgroup label="${escFn(g.label)}">${g.items.map(v=>`<option value="${v.version}"${sel===v.version?' selected':''}>${escFn(fmt(v))}</option>`).join('')}</optgroup>`).join('');
}
const BOARD_ORDER=['none','silver','gold','platina','rainbow','kiwami'];
function demoIdentity(a){return !!a&&(a.key==='demo'||String(a.key).startsWith('demo-'))}
function previewIdentity197(a){return !!a&&(a.previewOnly===true||String(a.key||'').startsWith('preview197-'))}
function canViewAccount(a,user,sources=[]){if(!a)return false;if(!user)return demoIdentity(a)||previewIdentity197(a);if(demoIdentity(a)||previewIdentity197(a))return false;return a.empty?a.ownerId===user.id:a.sourceId?sources.some(s=>s.id===a.sourceId):a.ownerId===user.id;}
function titleRequirements(trophy,all,index=null){const map=index||new Map(all.map(r=>[chartKey(r),r])),requirements=new Map(),threshold={s:975000,sp:990000,ss:1000000,ssp:1005000,sss:1007500,sssp:1009000};for(const rule of trophy.required||[])for(const song of rule.songs||[])for(const d of rule.difficulties||[]){const key=song.id+':'+d,r=map.get(key),rankOK=!rule.rank||!!r&&(Number.isFinite(r.score)?r.score>=threshold[rule.rank]:(threshold[r.rank]||0)>=threshold[rule.rank]),lampOK=!rule.full_combo||!!r&&(rule.full_combo==='alljustice'?aj(r):rule.full_combo==='fullcombo'?fc(r):r.full_combo===rule.full_combo),success=!!r&&rankOK&&lampOK,old=requirements.get(key);requirements.set(key,{...r,id:song.id,title:r?.title||song.title,level_index:d,constant:r?.constant??null,achieved:success&&(old?.achieved??true),requirement:[rule.rank?.toUpperCase().replace('P','+'),rule.full_combo==='alljustice'?'AJ':rule.full_combo==='fullcombo'?'FC':rule.full_combo==='alljusticecritical'?'AJC':''].filter(Boolean).join(' + ')});}return [...requirements.values()].sort((a,b)=>(a.level_index===3?0:1)-(b.level_index===3?0:1)||(b.constant??-1)-(a.constant??-1)||b.level_index-a.level_index||a.id-b.id);}
function titleAchievement(trophy,all,index=null){const entries=titleRequirements(trophy,all,index),purple=entries.filter(r=>r.level_index===3),complete=entries.filter(r=>r.achieved).length,confirmed=purple.length>0&&purple.every(r=>r.achieved);return {entries,complete,total:entries.length,purpleComplete:purple.filter(r=>r.achieved).length,purpleTotal:purple.length,confirmed,achieved:entries.length>0&&complete===entries.length};}
function compareCategoryValues(a,b,dimension,direction='desc'){
 const value=s=>{if(dimension==='level'){const n=parseFloat(s);return Number.isFinite(n)?n+(String(s).includes('+')?.5:0):null;}if(['constant','version','diff'].includes(dimension)){const n=Number(s);return Number.isFinite(n)?n:null;}if(dimension==='genre'&&typeof genreOrderIndex108==='function')return genreOrderIndex108(s);return String(s);};
 return compareSortValues(value(a),value(b),dimension==='genre'?(direction==='asc'?'desc':'asc'):direction);
}
function sortTitleEntries(entries,direction='desc',purpleFirst=false){return [...entries].sort((a,b)=>(purpleFirst?(a.level_index===3?0:1)-(b.level_index===3?0:1):0)||compareSortValues(a.constant,b.constant,direction)||(b.level_index??0)-(a.level_index??0)||a.id-b.id);}

function unlockedBoard(player,earnedBoard='none'){
 const norm=v=>typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(v):(BOARD_ORDER.includes(String(v||'').trim().toLowerCase())?String(v).trim().toLowerCase():'none');
 const a=norm(player?.rating_possession),b=norm(earnedBoard);
 return BOARD_ORDER[Math.max(BOARD_ORDER.indexOf(a),BOARD_ORDER.indexOf(b))]||'none';
}
function allowedBoards(unlocked){return BOARD_ORDER.slice(0,Math.max(0,BOARD_ORDER.indexOf(unlocked))+1)}
function validBoardChoice(choice,unlocked){
 const allowed=allowedBoards(unlocked);
 const norm=v=>typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(v):(BOARD_ORDER.includes(String(v||'').trim().toLowerCase())?String(v).trim().toLowerCase():'none');
 const c=norm(choice);
 if(allowed.includes(c))return c;
 // A previously equipped higher board is clamped to what the scores currently prove.
 return unlocked||'none';
}
// Old demo preferences could cache `none` before the scoped scores were ready.
// Equip the computed board by default, but respect an explicit choice in the editor.
function demoBoardPreferences(account,p={}){if(!demoIdentity(account))return p;const unlocked=unlockedBoard(account.player);return {...p,board:p.demoBoardManual===true?validBoardChoice(p.board,unlocked):unlocked};}
function customBest(all,count,maxVersion=null){
 const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const cutoff=maxVersion!=null&&Number.isFinite(Number(maxVersion))?Number(maxVersion):null;
 return [...new Map(all.filter(r=>r.played&&Number.isFinite(r.score)&&Number.isFinite(r.rating)&&r.constant!==null&&(cutoff===null||(r.chartVersion??r.version)<=cutoff)).map(r=>[chartKey(r),r])).values()].sort((a,b)=>floorU(b.rating)-floorU(a.rating)||b.rating-a.rating||b.score-a.score||a.id-b.id||a.level_index-b.level_index).slice(0,count);
}
function completionMarks(s){if(!s.n)return {combo:null,rank:null};const combo=s.ajc===s.n?'alljusticecritical':s.ac===s.n?'alljustice':s.cc===s.n?'fullcombo':null;let rank=null;for(const k of ['sssp','sss','ssp','ss','sp','s']){if((['sssp','sss','ssp','ss','sp','s'].slice(0,['sssp','sss','ssp','ss','sp','s'].indexOf(k)+1).reduce((n,r)=>n+(s.counts[r]||0),0))===s.n){rank=k;break}}return {combo,rank}}
const DEMO_SAMPLES=[
 {id:'sample-rookie',name:'白菜起步',style:'rookie',board:'none',level:25,avatar:'mascot-4600',description:'低难度练习',class_emblem:{base:1,medal:1},trophy:{id:1001,name:'CHUNITHM 初心者',color:'normal'}},
 {id:'sample-return',name:'咕咕回归',style:'returning',board:'none',level:184,avatar:'irodori-sd-03',description:'回归练习',class_emblem:{base:2,medal:1},trophy:{id:1002,name:'久しぶりの音ゲー',color:'copper'}},
 {id:'sample-expert',name:'红谱收藏家',style:'expert',board:'none',level:278,avatar:'character-11460',description:'红谱专精',class_emblem:{base:2,medal:2},trophy:{id:1003,name:'EXPERT MASTER',color:'silver'}},
 {id:'sample-master',name:'紫谱修行',style:'master',board:'none',level:345,avatar:'character-11790',description:'紫谱推进',class_emblem:{base:3,medal:3},trophy:{id:1004,name:'紫譜の求道者',color:'silver'}},
 {id:'sample-ultima',name:'黑谱登山客',style:'ultima',board:'none',level:482,avatar:'character-7750',description:'高难度推进',class_emblem:{base:4,medal:4},trophy:{id:1005,name:'ULTIMA Climber',color:'gold'}},
 {id:'sample-fc',name:'全连收集中',style:'combo',board:'none',level:519,avatar:'irodori-sd-06',description:'全连收集',class_emblem:{base:4,medal:3},trophy:{id:1006,name:'FULL COMBO COLLECTOR',color:'gold'}},
 {id:'sample-silver',name:'蓝海清单',style:'silver',board:'silver',level:625,avatar:'mascot-0',description:'全曲 S',class_emblem:{base:4,medal:4},trophy:{id:5005,name:'CHUNITHM NEW ログイン50日達成！',color:'silver'}},
 {id:'sample-gold',name:'黄金巡回',style:'gold',board:'gold',target:.978,level:724,avatar:'character-14420',description:'全曲 S+',class_emblem:{base:5,medal:5},trophy:{id:5006,name:'CHUNITHM NEW ログイン100日達成！',color:'gold'}},
 {id:'sample-platina',name:'白金旅人',style:'platina',board:'platina',target:.992,level:836,avatar:'irodori-sd-08',description:'全曲 SS',class_emblem:{base:6,medal:5},trophy:{id:5007,name:'CHUNITHM NEW ログイン150日達成！',color:'platina'}},
 {id:'sample-rainbow',name:'虹光企鹅',style:'rainbow',board:'rainbow',target:.997,level:1016,avatar:'avatar-blue-whale-reference',description:'全曲 SSS',class_emblem:{base:6,medal:6},trophy:{id:5010,name:'CHUNITHM NEW ログイン300日達成！',color:'rainbow'}},
 {id:'sample-kiwami',name:'虹极星辉',previewLabel:'虹极底',style:'kiwami',board:'kiwami',target:.9978,level:1482,avatar:'uni-character',description:'全曲 SSS · 虹(極)展示',class_emblem:{base:6,medal:6},trophy:{id:5010,name:'CHUNITHM NEW ログイン300日達成！',color:'rainbow'}}
];
const RATING_DEMOS92=[
 {id:'sample-extreme92',name:'虹极进阶',previewLabel:'无底板虹极',style:'rating-profile',targetRating:17.10,board:'none',level:580,avatar:'character-7750',description:'高难度推进',class_emblem:{base:6,medal:6}},
 {id:'sample-entry92',name:'初入彩虹',previewLabel:'无底板刚上虹玩家',style:'rating-profile',targetRating:16.00,board:'none',level:360,avatar:'character-11790',description:'刚到 16.00',class_emblem:{base:5,medal:4}},
 {id:'sample-15892',name:'稳步前行',previewLabel:'15.8玩家',style:'rating-profile',targetRating:15.80,board:'none',level:280,avatar:'character-11460',description:'Rating 15.80',class_emblem:{base:4,medal:4}}
];
const DEMO_PREVIEW_ORDER92=['sample-rainbow','sample-kiwami','sample-platina','sample-gold','sample-silver','sample-extreme92','sample-entry92','sample-15892','theory-versex'];
const DEMO_HOME_LABELS={
 'sample-rainbow':'虹底','sample-kiwami':'虹极底','sample-platina':'白金底','sample-gold':'金底','sample-silver':'银底',
 'sample-extreme92':'虹极','sample-entry92':'上虹玩家','sample-15892':'新手','theory-versex':'全理论值'
};
const DEMO_PRESETS=[...[...DEMO_SAMPLES,...RATING_DEMOS92].map(p=>({...p,sample:true})),{id:'theory-versex',name:'全理论值',theoretical:true,board:'rainbow',score:1010000,lamp:'alljusticecritical',avatar:'avatar-verse-x-god',description:'全谱理论值'},{id:'perfect',name:'全理论值',board:'rainbow',score:1010000,lamp:'alljusticecritical'},{id:'high',name:'高水平虹',board:'rainbow',score:1009800,lamp:'alljustice'},{id:'entry',name:'刚上虹',board:'rainbow',score:1009700,lamp:'alljustice'},{id:'platina',name:'白金',board:'platina',score:1009000,lamp:'alljustice'},{id:'gold',name:'金',board:'gold',score:1006000,lamp:'fullcombo'},{id:'silver',name:'银',board:'silver',score:1001000,lamp:'fullcombo'},{id:'regular',name:'进阶玩家',board:'none',score:990000,lamp:null},{id:'beginner',name:'新手',board:'none',score:965000,lamp:null}];
function isTheoreticalDemo(a){return demoIdentity(a)&&DEMO_PRESETS.some(p=>p.id===a.demoId&&p.theoretical);}
function demoPresetLabel(p){return p.previewLabel||(p.theoretical?'全理论值':({silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底',kiwami:'虹极底'}[p.board]))||p.name;}
function personalDemoPresets(){return DEMO_PREVIEW_ORDER92.map(id=>DEMO_PRESETS.find(p=>p.id===id));}
function resolvePersonalDemoPreset(id){
 const migrated={perfect:'sample-rainbow',high:'sample-rainbow',entry:'sample-entry92',platina:'sample-platina',gold:'sample-gold',silver:'sample-silver',regular:'sample-15892',beginner:'sample-15892','sample-expert':'sample-15892','sample-master':'sample-entry92','sample-ultima':'sample-extreme92'}[id]||id;
 return personalDemoPresets().find(p=>p.id===migrated)||personalDemoPresets()[0];
}
// Progress-only records use local IDs. They never claim an official trophy ID or unlock.
function versionProgressTrophies(original,source,region){
 const base=original.filter(t=>region!=='cn'||!/^\w+ of X-VERSE(?:-X)?$/.test(t.name));
 if(region==='cn'||!source)return base;
 const tiers=[['Spirit',{rank:'s'}],['Tribute',{rank:'sss'}],['Legend',{full_combo:'alljustice'}]];
 return [...base,...[24000,24500].flatMap(version=>{
  const name=version===24000?'X-VERSE':'X-VERSE-X';
  const songs=(source.songs||[]).filter(s=>s.version===version&&!s.disabled).map(s=>({id:s.id,title:s.title}));
  return tiers.filter(([tier])=>!base.some(t=>t.name===tier+' of '+name)).map(([tier,condition])=>({
   id:'jp-progress-'+version+'-'+tier.toLowerCase(),name:tier+' of '+name,progressOnly:true,region,art:'trophy-'+(version===24000?'xverse':'xversex')+'-'+tier.toLowerCase(),
   required:[{difficulties:[0,1,2,3],...condition,songs}],
   sourceURL:source.meta?.sourceURL,sourceVersion:source.meta?.version
  }));
 })];
}
function demoBoardFor(records,op,ratingValue,version=24500){return computeEarnedPossessionBoard108(records,op?.pct,ratingValue,version);}
// Anonymized real-player empirical chart model (generated by scripts/build-demo-real-model.mjs
// from 1,600+ real DeepChuni players, hybrid fitted constants & Chunirec; zero PII).
const DEMO_REAL_CHART_PACKED='q:1tz6u,1:2rdrb,1:5649z,m:5zeab,1:3c8bg,1:61q1q,6:3op7z,1:4va48,2f:55eyt,1:23t3c,1:3vjt6,6:4yck9,1:4lpgr,7:8623c,1:5gs9v,1:5fxpw,6:2rorn,1:4w8q1,f:4bvgw,1:49mxq,7:3chsp,1:5hnxc,1:6c03r,m:2ror7,1:3ndpf,1:4i6nl,1a:6dyxc,1:4l1v6,f:3e5uu,1:31ir2,1:62pki,e:55eyt,1:4tkay,1:54d1q,6:3xcf7,1:4kqp3,1:6yzxh,m:3lekw,1:4k4kd,v:4fdwk,1:3o4mg,1:5gdmf,6:17i1z,1:3yfxp,7:257p8,1:32xde,1:3y1rk,6:5p63a,1:3n47w,1:54rbz,6:40mx7,1:5s0ta,f:4jifs,1:4kypj,7:4bvh2,1:4ueeg,7:257oa,1:3n2np,1:54zza,1a:5o5qw,1:22pmc,1:6y93s,e:6x3wx,1:4vbjb,7:6b8yc,1:55rml,7:4j13z,1:4afg1,1:4us1f,6:86238,1:3nfam,7:6cavr,1:30f8r,1:3b7zh,6:51onj,1:5gvfd,7:5cx77,1:2p0dm,1:53sip,6:55ez0,1:4uyvy,7:3e5um,1:4aik5,7:7utjm,1:3c3lc,7:2k849,1:2po2z,1:54jdx,6:5eac7,1:58vw1,7:7953p,1:4uu5m,1:5fg83,6:66byu,1:22mg9,1:613xf,6:4gu1i,1:2pg6i,1:4th5v,6:4kfmi,1:3y9o1,1:4v206,6:4fdvw,1:54uft,f:7jl04,1:2dv01,7:4s45x,1:6290y,f:6lvdh,1:3bnsh,7:257oy,1:2gg8e,1:4kawa,12:55eyx,1:63iu0,7:5zeab,1:3nrx8,1:552cf,6:5qr0x,1:4x7lc,7:55ez0,1:56zve,7:2ror6,1:3y9nm,7:4vl09,1:5t15s,7:1tz4p,1:49wdi,7:4quc4,1:2etrb,1:3xtuz,6:1iqqp,1:3d2cq,7:4baxh,1:63foh,7:30opw,1:49wdg,1:4vzlc,6:4hvyt,1:2pstf,1:4v57k,6:4s7bq,1:3byui,1:5q3ab,6:6e6ts,1:49i7k,7:5odn1,1:4v57c,7:32xd8,1:4kfuf,7:2gg7f,1:3xau6,7:5dhqq,1:2zzg0,7:3zz8m,1:49n3n,7:5cx7d,1:3y06m,1:4jdym,6:6d3bl,1:1scoi,13:5oahh,1:4k4ke,1:5en1c,6:7c7io,1:57319,7:1iqku,1:493xa,f:52yhd,1:3yhi8,7:2zt4l,1:2qey4,1:5fr3o,6:4irkg,1:6ebkq,7:2e1g1,1:4alns,7:6lvde,1:4vl0g,7:4lu6v,1:4a7fn,7:78cgk,1:6ew4f,13:2rorc,1:4an8j,n:4md5i,1:4jqcf,7:52fip,1:3y9lo,1:4iuqn,6:4tfkm,1:49ezg,7:5337n,1:4k3f1,7:2ggd4,1:4vxpw,7:17i1p,1:3zgdo,7:40n1g,1:62ri4,7:257qa,1:4aox8,f:6x3x5,1:2pg6h,1:4te06,6:3wwrr,1:49y0j,7:17i5g,1:3osa5,7:47ytz,1:5gylc,1:5pqsf,6:17i1k,1:56e0k,7:5immr,1:4vhuo,1:5dwv1,6:4qg3v,1:3bkm5,7:6amtx,1:55wdt,7:5261k,1:30f8p,1:4iwfe,6:32xam,1:3zeos,7:63nkc,1:56909,1:53j16,6:6amtw,1:3z6sx,7:3m8m0,1:3nfaj,1:49omg,12:32xjk,1:3yqzv,7:55eyy,1:5slcs,7:4h8a5,1:5h3sq,1:4vib7,6:1nsb3,1:4v6se,7:2jsb1,1:56fc2,f:3hhy3,1:30ai1,1:5g4ru,e:1iqld,1:4k33k,7:32xdb,1:31p2h,1:61uzw,6:3pegd,1:3oh9q,1:4urjp,6:4kkd6,1:3c200,1:54o9v,6:5ps7m,1:5t15r,1:5rbkx,6:57vgv,1:3ynto,7:6p15j,1:4veoy,f:3pegh,1:48jlj,1:4u4ae,u:54d1t,1:493x9,7:2ddl9,1:49mw5,7:55ez3,1:3y04g,1:5qmal,6:3y08o,1:4lanp,7:55eyy,1:6ouu4,13:6amtp,1:63iu2,7:4hz4w,1:49a98,1:55x4j,e:5cx72,1:4vhuo,7:52fik,1:56ihp,7:7utji,1:63nkq,7:7utjj,1:5h1r2,7:7jkzx,1:5s0t5,7:5pkb6,1:6o8tm,8:55i4m,7:32xd7,1:566bf,7:4ycpi,1:3zmlk,7:3xs7q,1:4jc89,7:6lvda,1:55q1m,7:6amtw,1:4vd3y,7:4vuhu,1:4uayf,7:4bvh3,1:4l6i0,7:2quqz,1:2qxwp,1:62fhq,6:3vxy0,1:3n5ss,1:54bmn,6:5zklt,1:55i59,n:6amtq,1:63m3i,f:3dt9n,1:3c6r2,1:5fing,6:5p992,1:5s3z0,7:6amtw,1:4972z,7:6zket,1:5hkpo,o:54emc,8:53u2t,7:5cx77,1:4jztp,7:3yxgx,1:4vvef,7:60xp1,1:4vhuj,f:5ufq1,1:49i5h,7:5o5qs,1:4uvqb,7:4xtly,1:56v52,7:32xdg,1:3d0s4,7:49jsg,1:4lgc5,7:62al3,1:56c67,7:6arkn,1:56tnh,7:55wgm,1:4jgx6,7:6erdb,1:4ufxc,1:5gqvw,e:5zeb5,1:4k9j0,1:5gdx6,6:6x3x9,1:3y4v3,1:6djc9,6:4kqot,1:4kyr5,1b:4jk0l,1:62wpq,f:5fp58,1:4uq4v,f:59l3c,1:3mwax,1:476h8,6:6amtx,1:4v0gu,7:6lvde,1:55jrz,f:3zswt,1:4jx9w,7:5cx71,1:4uu57,7:4xlox,1:4uvu3,1:5go25,6:86238,1:555i2,7:52yhf,1:5690b,7:6b5sc,1:4t6g5,7:6cvf7,1:5gish,f:6amtm,1:5rbiw,7:54g7n,1:53r57,7:3kmd8,1:4jc3d,7:3e5up,1:49i7i,7:7utji,1:4v0gp,7:5v3f2,1:4uu57,7:4btw2,1:4kazs,7:4uknx,1:4k7qa,7:7jl02,1:3xvdo,7:4knix,1:6368z,7:78cgc,1:5hnvd,7:55rmc,1:4uhi9,7:8hamj,1:61q1l,f:5zea7,1:4v0gq,7:6x3wv,1:4v6u9,7:8hamn,1:6el22,f:5o5qn,1:63key,f:7mivg,1:4v0go,7:7utjg,1:55mvu,7:70u8l,1:4v0gt,7:2rorp,1:3ym91,7:4mw7s,1:62k2n,7:4uu4z,1:5r3vr,7:60o40,1:62ryy,7:6amtv,1:6dnvg,7:40n1b,1:49gof,7:4il8z,1:6zkf3,f:4bvh9,1:5sq3o,7:5zpcg,1:4uvq4,1:6y2tv,6:7utji,1:5qqzd,7:7kf10,1:56tjx,7:257ok,1:3yb6x,7:3e5un,1:4lb8m,7:4bvh8,1:4vbjb,7:60w7p,1:5qr50,7:5o5ql,1:4um8o,f:5302d,1:48o4l,1:6z7oz,6:7jl06,1:3yj34,1:4jluu,e:62ryo,1:5hct6,7:4a13q,1:6nw2l,7:3e5ue,1:4jwo8,7:6x3x1,1:5rz8h,7:78fm7,1:62c61,7:4bvh1,1:49my1,7:6amu1,1:4kcgu,1:56lnl,6:5gfm6,1:48ppc,n:94ff1,1:5px5s,1b:4u6fs,1:6eeqm,7:3l8a5,1:6dw8t,1:558my,6:257s1,1:4k4ml,1:48wb1,6:6ed5e,1:6290h,7:6z9cf,1:4u3a6,7:4ufx0,1:3c6sl,1:4uier,6:5vg4d,1:4uss3,7:40mzi,1:490vi,1:4jyb0,6:4bvgz,1:5rmlc,8:558n9,7:2rorv,1:3onje,7:5o5qm,1:5reqj,7:4u043,1:4ja2f,7:6lvd9,1:5gyl4,7:5o5qq,1:493x9,1:5ejob,6:6amty,1:48ra5,1:4jwx1,6:5o5qp,1:4u1p9,1:5g4m5,6:2rovp,1:4ur3u,1:4jvhx,6:6ts5o,1:6oq3c,7:40mxi,1:4v6wb,7:6x3wv,1:498nv,7:7utjf,1:62ryy,7:6x3ws,1:6oxzs,7:5d89a,1:4kvff,7:6m39r,1:55a8t,7:5cx70,1:4hz6m,7:5rz7x,1:4igpu,2n:4lfyp,1:5gfmj,1r:61de8,1:6366y,7:52972,1:6d4wr,f:6at59,1:5sjrw,f:48d1w,1:6eza5,8:71blz,7:2roww,1:4kisg,7:5hcsy,1:62zve,7:3norh,1:56c83,g:56wp0,7:3ny8q,1:3yntx,7:3pee1,1:3cen6,7:7aptd,1:4adr7,7:3yqz9,1:5sgm6,f:7utqn,1:4vpr0,7:546q8,1:7al23,7:5zfv2,1:4v3mi,7:4bvh2,1:5il25,7:78yks,1:4jv2y,7:93rpq,1:5gqop,7:5qcv6,1:4vbl8,1:5rmul,6:3xb3v,1:4ukje,f:32xew,1:4k9gw,7:4wi6r,1:55mzz,7:63x1s,1:62iho,7:5w26q,1:6z9cv,f:5hpga,1:5hs1l,7:6egb4,1:5h064,7:3nc41,1:56al9,7:7utjt,1:5hfz2,7:4wro2,1:4u9rc,7:78cge,1:5soih,7:7jkzy,1:4uj31,1:5euqd,m:8hamm,1:5sjrt,7:6x3wv,1:62dr1,7:6lvda,1:5hnvd,7:498np,1:55f1m,7:4sc28,1:5rxnf,7:3xtyv,1:4wdf7,f:5hr12,1:5gp2w,f:40bv8,1:4veqo,f:7utjf,1:4uxeq,7:4972m,1:4j128,f:6x3wv,1:709p6,13:3e604,1:5h3fr,13:3pedz,1:6dsm9,7:5zqxa,1:56gwr,7:4ie0n,1:5hbw9,1:4wulz,6:4i8pp,1:4kcj2,7:4qg3y,1:5rd3s,7:4qg3w,1:5qb6i,7:4sn4o,1:6ojs1,7:6q32r,1:490rq,7:655al,1:5r5b5,7:61wcv,1:4u3fq,1:5fmjv,6:7jkzw,1:4kcgr,7:5rg97,1:4uyxt,7:7utji,1:62wpl,1:7klck,6:86232,1:5soih,7:4fqj1,1:543ku,7:47spx,1:4ihdj,7:3w7hv,1:4jnli,f:86231,1:63iu1,7:7utqn,1:5hhjt,7:7jkzz,1:5rswr,7:55wcz,1:5fti5,7:5o5qt,1:5giwg,7:7xi8e,1:5542u,1b:5zytz,1:4izhh,1:4uzxv,6:8j1u6,1:56al9,7:7jkzv,1:5gp3t,7:5girx,1:56n8d,7:8haml,1:6eeqi,7:55ez0,1:70cv4,f:4n47v,1:56ihq,1:4v3mp,6:7jkzy,1:5r6sc,7:3xfp8,1:4vmk5,7:3nv4v,1:4jrw2,7:5t5xy,1:4k1pv,7:5il1r,1:4jdr7,7:47pcf,1:4i3xe,7:49jq7,1:4kmb8,7:4lyxe,1:4usmf,7:40n2u,1:4jzw0,7:3pee6,1:4ur58,o:53vnq,7:5qj2r,1:6eo7w,7:3ob31,1:6dr1e,7:7utjh,1:6no60,7:7jkzv,1:63axk,f:5o5qk,1:4uj4r,7:73fgx,1:79xgc,7:8hamj,1:5g4k9,f:6y66o,1:7aeqj,7:3onj2,1:4tbg8,7:4ycjz,1:6dnvf,7:7utjj,1:6dfyz,7:6x3wt,1:5fy8o,7:369e3,1:4unts,7:565u4,1:4vbj2,7:6myvm,1:5qkps,7:6ygwf,1:5gcgw,7:5cx71,1:5rl0a,f:3peds,1:48mjp,7:4v21e,1:6d50e,7:5qkzz,1:4vd3x,7:3z59d,1:4978y,7:3thcd,1:5gp3u,g:53kli,7:44t1s,1:6zcka,7:3e601,1:49bzn,7:6ckcu,1:5hpg9,7:3yz03,1:4l3hu,13:61xxs,1:5rsyy,7:6nl3o,1:6e599,7:7utjg,1:62ot4,7:6lvd9,1:5h1qz,f:5pnh2,1:7b2fx,7:8hamt,1:6cx26,1j:5gh73,1:5h6hs,v:4n42o,1:4anak,v:5pdzi,1:6ejh5,7:6gh01,1:6p5wb,7:4m239,1:5gfud,7:6amto,1:5h6hj,n:3e5uu,1:4ud2u,f:32fx9,1:5rujm,1j:257o4,1:5r6zv,7:3e5up,1:4wc32,7:3pehj,1:62v52,7:55eyy,1:7ajh6,7:3pedx,1:4vhww,7:490ut,1:492co,7:32xaw,1:5qpep,7:5tk42,1:6ojry,7:6m9l9,1:4vd3t,7:55eyx,1:7c7iv,7:51one,1:5rpui,7:59l3f,1:62909,7:3xciy,1:54z5j,o:534sm,f:52new,1:5rw2g,7:5rrbf,1:5hct4,7:52ney,1:4kx0h,7:59l3f,1:6nxnc,1:552bp,6:49urx,1:54xnl,7:51one,1:4jlls,7:3y062,1:4knn2,f:2gg7i,1:62yai,7:6lvdo,1:62lnk,7:8623c,1:5fn6p,1:4t99j,6:1tz4n,1:6f40t,1:46io7,e:3e5ue,1:4vg9r,7:3e5u5,1:4vbj0,13:2gg7h,1:4taun,g:53m6d,8:54sud,7:55eyv,1:62yaf,7:51oni,1:6zcik,7:5r8cr,1:61usa,7:326fe,1:5qntl,g:217us,7:55eyy,1:6o5jr,7:1iqlj,1:552jw,7:2pd01,1:4wf1i,g:543k7,7:6bikv,1:5gcgw,7:55eyy,1:7a8f1,7:48es6,1:4kiul,7:4qvwv,1:4jti4,n:3nor5,1:5rhup,7:52wwc,1:5ruho,7:55eyz,1:7a0ig,7:59l3d,1:625uj,1j:51ong,1:5qu57,7:4in4k,1:4vl2h,7:624cu,1:4v0iq,7:4hudz,1:4ufjp,7:3nv7b,1:4vmk0,7:54jlp,1:63lfh,1b:3pei0,1:5g1ru,7:17i1z,1:4jtnx,7:55ez1,1:6dyxn,7:49wda,1:6ycvv,1:4uepf,6:55eyv,1:6of12,f:3m0xb,1:4kb1w,7:4kvf4,1:6ooik,7:5zeab,1:6oi6z,f:5o8wg,1:5h1qx,7:55eyx,1:7wkrc,7:4ycjy,1:56yi4,7:55eyy,1:6e23d,3b:78cgt,1:5fotf,7:55eyu,1:4uyvb,7:6x3xa,1:61lb4,7:6nl0n,1:5h1re,7:7jl0d,1:5gp40,f:55eyt,1:46s5k,n:7jl0a,1:4u6fx,7:8623f,1:62ale,7:6xogu,1:6zcil,7:8623f,1:6dxcu,7:6x3x9,1:62zvm,7:4976y,1:55bzn,7:56s2u,1:4unw0,7:4bvjk,1:5fj7e,7:6lvdn,1:5fb1x,7:8hamu,1:5qmi6,13:3zuk0,1:5516f,7:4bvlj,1:56ard,7:5r5b3,1:6o62e,1:6o9ow,6:7jl3v,1:4ucrh,f:6lvdq,1:49gkl,f:93rq1,1:5fifz,7:6x3x5,1:6d1r2,7:8sj6i,1:54rbz,7:7jl09,1:79vrw,f:78cgs,1:62wpt,7:7utjt,1:55i5a,7:8623e,1:4k4kf,7:78cgs,1:7ajhd,7:6x3x1,1:4vd42,7:7utjv,1:48g9t,7:6amu3,1:5gqou,7:7utjq,1:5q25l,7:6x3x5,1:54ug0,7:4ss8s,1:61scd,7:8623f,1:6cx2b,7:6amu5,1:4tsa3,7:5ge1r,1:5gub8,7:7utju,1:550z1,7:6nhwg,1:4jyd1,7:8hamz,1:54z6r,7:78cgr,1:4v21r,7:6lvdj,1:4u1r9,7:6amtv,1:4ts80,7:8623a,1:546zp,7:78cgo,1:5fwo9,f:6amu6,1:4u9lw,7:61deg,1:4uj57,7:47ks7,1:54sho,7:4n410,1:54rnc,f:6y144,1:4j8yv,7:6lvdr,1:4k9b6,7:8hamz,1:5g7q6,n:5r0iy,1:4l0bt,1:5f1bb,6:6lvdq,1:54huw,7:6o0t8,1:5q8ms,1j:3l6oc,1:6z9cr,7:3zpr4,1:61tx5,7:6g7ij,1:639co,7:6x3wt,1:5ra1o,7:46vbj,1:4i751,7:3zd66,1:4usz7,7:8hamk,1:4jllq,7:6lvd8,1:6o2e2,7:4u80k,1:5rt25,7:53x8x,1:4vhul,7:53qxb,1:62ot6,8:8lv7r,7:6amto,1:6el22,7:55bta,1:6p7h7,7:3ysjz,1:6nw2i,7:5cx70,1:555k0,7:6amtp,1:55dei,7:6p2q2,1:5qvq1,8:53hfq,f:3lerj,1:4soan,7:257sv,1:4jnax,7:3crei,1:4izwa,7:2rot6,1:6nrlh,7:4bh95,1:7axyu,7:6x3wr,1:5flnd,7:4hkwd,1:6znks,7:5cx70,1:4jlln,7:443re,1:5fti0,n:32xav,1:5g7tv,f:3yknu,1:4vbow,8:53u2u,7:51onk,1:5gx48,7:78e17,1:3x7ot,7:78cgf,1:5gyl8,f:6d9n8,1:7ardr,n:7124t,1:5r57e,7:4kclw,1:4th9j,7:5cx76,1:48bl4,7:51ong,1:6o8po,7:54r9r,1:5g034,7:40mxq,1:4u20l,7:49jw8,1:55urb,n:6172r,1:6d4wt,7:32xej,1:5srs1,7:7utjh,1:6cqop,7:5zea3,1:5fdp5,7:3x01i,1:55mk8,7:7kolp,1:5qu5h,7:5o5qp,1:55uuh,7:6c33g,1:4urn3,7:47ywj,1:4jzsh,n:40mxe,1:4tkf5,7:5zea4,1:4j5w8,7:66djg,1:6o2jf,f:40mxg,1:70efx,7:32fx6,1:5qyzo,7:78cge,1:48zal,7:3e5xu,1:5etb9,1:55ez4,6:4v3mb,1:56qi7,n:4v21q,1:5rl0q,7:2ror1,1:4ub6r,7:49t7g,1:4hlkn,f:3pedy,1:62ph3,7:5o5r6,1:622wl,1:62tbr,n:3vt3b,13:6dnvg,1:7ad5w,7:6dedz,1:63vh9,7:6x3x1,1:5s8po,7:59a13,1:4hg98,1:6cixa,6:4btyn,1:4js37,1:5fx2r,6:6b956,1:4tr0v,7:78cgj,1:5g9ay,7:48w2t,1:4uek4,7:488fp,1:5rltk,7:4uxin,1:4kkky,7:86236,1:5rml7,7:4swm4,1:56fc6,7:8hqfk,1:5hb8f,7:6amty,1:55mxv,7:7a3ro,1:5r57l,7:6xxxr,1:486w9,7:3z0km,1:4js18,7:3peg7,1:473so,7:3e5yk,1:4uyyf,7:56ln7,1:4tysp,7:5o5sj,1:4tsq9,7:5ezkq,1:480h7,7:5g1ed,1:3wyb0,7:5zyu0,1:5rsyq,7:6x3wy,1:553z4,7:5zqxp,1:55lb9,1:4v21y,6:6bfa1,1:4k7q5,7:793bp,1:6pgyj,7:6apzo,1:5rbiy,7:40aat,1:56147,7:615i1,1:6zciq,7:6yk2f,1:5gh7i,f:86jgz,1:55q1o,7:6bc46,1:6nsws,7:86235,1:4ts84,7:86238,1:63iu9,7:5oopd,1:48z6r,7:7utjp,1:5gnj9,7:65251,1:5fzzk,w:53pc5,7:6xbte,1:5fijg,7:6b5sh,1:4j13w,n:4k1jw,1:6d73r,f:47sml,1:4uktw,f:7l4ba,1:6e0m3,7:7jl05,1:7lov2,f:79ct5,1:7ahwg,7:8sj67,1:63671,7:7utjm,1:5g2zg,7:7jl03,1:7amn1,7:6y13n,1:63lzv,7:78fm7,1:62qe2,7:4b7xe,1:5hr3b,7:6amtt,1:493xg,7:5g7yu,1:56wpx,7:6213n,1:4uctk,7:54mld,1:48rp1,7:3w7fy,1:4jxx0,7:6m9le,1:61rmi,n:7buvq,1:5r0gv,7:7utqs,1:7vxij,7:6c0ft,1:5sn95,1:5ju7n,7:464g7,7:86238,1:6331c,f:8sj66,1:4vxnj,f:5ewok,1:6d9mj,7:7jl76,1:79vvi,7:6amxu,1:6e6y6,7:6lvdo,1:5ezhh,7:6amu3,1:4j7fo,f:3ox3l,1:48d7r,7:6x43z,1:49oj1,7:78cgf,1:618nt,1r:6emms,1:7a5b1,7:3e608,1:4v9yj,7:2rova,1:4jqib,7:55eyx,1:6ctug,7:3e633,1:4t99f,7:4lslr,1:5gisd,7:55eyz,1:56k2l,7:59l3h,1:6znoe,7:4sids,1:4uqzq,7:48ufx,1:4uy7p,v:55ez0,1:6obz0,7:3pee1,1:6q335,v:3y0a2,1:61gji,7:55eyw,1:79kuy,7:3e5ud,1:634o1,7:59l3f,1:6e59a,7:4rw98,1:6z7rt,7:3pedq,1:56fbz,7:w9hu,1:5gtul,7:5cx70,1:4ii3l,7:55eyy,1:62lni,7:55eyv,1:701sn,7:4bp58,1:54d5p,7:57qq3,1:49mxy,7:3jfh3,1:5h080,7:2v0uk,1:57h99,7:56zuz,1:6oaag,7:55eyz,1:87jvc,7:2ror1,1:5rhui,7:3y087,1:4vbna,7:55eyy,1:7ltne,7:5frwt,1:55wd8,7:3pedn,1:4uu58,7:78cgg,1:4uqzg,7:59l3d,1:6dee5,7:4yck0,1:4t6cp,n:3zeok,1:5ftnp,7:3e5u7,1:63316,7:40mx9,1:7wxej,n:32xd2,1:4vujw,7:3xnl3,1:54tyw,7:55eyv,1:62lnc,7:55eyx,1:5r0gr,7:55ez1,1:5s5ju,v:45rte,1:703le,7:55eyz,1:5gtuh,7:8623h,1:5rgbo,7:7ajt9,1:55okp,7:3m2e2,1:4jyb2,7:54t2y,1:4veuu,7:53xof,1:553wc,7:51onu,1:49dgj,7:4g1ll,1:4tlwn,7:4qg48,1:5fcha,7:3hmoi,1:4jgv6,f:60we5,1:5qkn2,7:3e5w8,1:62tps,7:3m2ac,1:5pxd6,7:3ypgp,1:62q9i,7:3n2ns,1:4vugj,7:1tz4z,1:56qg9,7:1tz4w,1:4vw2s,n:1rtzm,1:5gkgz,f:6x3xe,1:5qmhu,7:7utjw,1:4ub6q,7:6lvds,1:3x65k,7:7jl0b,1:54l0i,7:78cij,1:4tvqo,7:4j169,1:4senv,n:3pein,1:4jk57,7:49ldh,1:4jfg6,7:4sdx2,1:5q7p8,n:6zfsv,1:4k7qn,f:60ug2,1:6ctuu,7:3zswl,1:6ooil,7:78ch1,1:5rd47,7:5hbcg,1:5hsod,7:4lfzd,1:47z04,7:5f5wy,1:5q2t9,7:5ec6y,1:4ieuz,7:56v6o,1:54dv9,7:7utln,1:5exyd,7:6amu2,1:489yk,7:78cgv,1:4jwo9,7:6lvfk,1:6y75o,7:78yoy,1:5qt4m,7:4j2uy,1:4imt6,f:5o5rc,1:4v9yc,7:86242,1:6o3zc,7:6x3xi,1:6ce1x,7:78ch4,1:5fn6w,7:55eyv,1:5rjex,f:78cgv,1:6nq09,7:7jl0j,1:55rmp,7:7utk3,1:61i5e,7:7utjx,1:4t4q4,7:6amu5,1:3y6g9,7:6amu7,1:55lf1,7:8626z,1:4v0h3,7:6lvdq,1:4ur3k,7:8623j,1:4jv8w,f:3wovl,1:479j1,f:6x3x8,1:5ezhf,7:4y9eb,1:5gvhl,7:51ong,1:550rg,7:7utk4,1:6o3z7,7:5gh9k,1:4v59u,7:8623i,1:4vbj8,7:5gcmd,1:54y5w,7:4tfy2,1:4txdi,v:4bvgw,1:4u1p6,1j:4782q,1:54j0a,7:7jl02,1:6c7to,7:7jkzw,1:627iz,7:3np14,1:4vewp,7:4sfeh,1:55y61,7:5qb6b,1:55i59,7:6amtt,1:4vd3u,1:5ffj5,6:4k4k0,1:5g7ru,7:6x3wv,1:5r0o2,7:51ong,1:4u04a,7:3xlw7,1:54o8e,7:4hz4m,1:55oxe,7:40mxo,1:5gm1z,7:32xej,1:4tsj0,7:3ma6w,1:4w0ta,7:5erkf,1:6dhjv,7:7m32m,1:6odg9,7:5t7gs,1:5qyxm,7:5oy6o,1:55t7n,7:8622z,1:61rmh,7:5q3f8,1:54o4r,7:3yctt,1:5hhrv,7:4uxcr,1:4iv3n,7:5693w,1:4kb1u,7:48dbs,1:4w1wy,7:51on9,1:531mu,7:86230,1:4tau2,7:4h3iu,1:5g4mb,7:5hma6,1:5rjfg,7:60ufj,1:6ot95,7:3o9ex,1:4jyk4,7:3kofz,1:4tlvg,7:5o5qy,1:4j143,7:4qg46,1:4ilb8,7:5oidx,1:489wh,7:5zeaa,1:4uj35,7:5qkrp,1:61lmf,7:5s8pv,1:5gvw9,f:2qf1f,1:613jx,f:2rows,1:4l6ln,f:4hr8g,1:4ucz5,7:8623n,1:6p5yb,7:479o4,1:5rzst,7:6amtv,1:5gqov,1:6yh1z,6:5qb6a,1:5gniy,7:6lvd9,1:5s8pk,7:8hamn,1:4vhui,7:3lhqw,1:54mlq,7:5dwqi,1:4sy62,7:4t1v2,1:5fmig,5in:51on9,1:60hy,7:51on9,1:5572e,1r:2rovo,1:5r3qp,1j:2royf,1:4km1q,7:2ggbv,1:5rd4a,7:4x5w3,1:5r8h6,n:32ntk,1:6du8v,7:2gg83,1:4wjty,7:3pedq,1:5g4kb,1:5qyax,6:32xb4,1:6e59j,7:4n40h,1:5sf18,f:2rov9,1:4ke5r,7:257tv,1:62nae,7:3xdzi,1:5tan1,7:2gg7h,1:56lpb,7:59l3e,1:5h062,8:54sue,7:4iq8r,1:4urna,7:40n3v,1:4xtvf,7:5uu0t,1:3yr3q,7:3e5ub,1:5g694,7:56s2g,1:6z4l7,f:4bcip,1:5rgvm,7:56dzu,1:4j4bu,7:4n40m,1:5i0md,7:6055b,1:631ge,7:67aq7,1:5gnsd,7:5w26m,1:54xlv,7:3moeu,1:4jzze,7:2jsbq,1:48jhp,7:6lvd9,1:61mvt,7:3xkh9,1:4k0fr,7:47hx9,1:4ilyy,f:43z16,1:4u3e0,7:4iroi,1:55a7u,7:1tz4u,1:3nti9,7:22plv,1:5gqp3,7:4k1ee,1:480f8,7:93rpr,1:5qece,7:3awwp,1:4unxj,7:2xkij,1:3z9y9,7:4kpbu,1:56sxm,7:257op,1:5690l,7:2y51x,1:4974v,7:w9ic,1:3n5t1,7:2g202,1:555pv,7:2gg7s,1:3nfab,7:1iql3,1:4jn6o,7:2f7yx,1:3nwo1,7:2mjvc,1:3ypeo,7:4vjmd,1:4jv4z,7:51on9,1:55t6u,7:51on8,1:2xfra,7:51on9,1:55jpi,7:5cx6t,1:55urp,7:51ona,1:56n7q,n:3jwut,1:62n8e,f:7lamq,1:6p93z,7:4jv2n,1:56ihn,7:3zd7f,1:55aef,7:7utjf,1:6ot94,7:3x1cg,1:6d07x,7:53u3b,1:4vxtb,7:4r3td,1:5qpgb,7:47nri,1:6e0ii,7:4b4lx,1:5sgrx,f:54o81,1:5gp2y,7:3irrv,1:4k01d,7:51ono,1:4l9nt,7:4f95e,1:546wa,7:4wwh0,1:62vee,7:3ma6i,1:62gwp,f:40n15,1:6z1ie,8:5ejuv,7:55eyt,1:7asy1,7:321tg,1:4ugcb,f:257ot,1:4vo6l,7:2r129,1:5giuc,7:32xas,1:5hxcs,f:51onc,1:6ccgp,7:4lkp8,1:5f7dp,f:6x3wy,1:53vog,7:5zm6q,1:6c9v6,7:6x3x0,1:548bn,7:2royp,1:5fp2x,n:59bm2,1:6obvd,7:3e68b,1:55roh,7:51onc,1:5r57c,7:52z6s,1:4i8za,7:4iwmb,1:5514l,7:4hug3,1:4uyno,7:51osu,1:493xi,7:53o8i,1:4jgtx,7:54uhy,1:5gu0i,f:3jyfh,1:56n8k,7:8thxo,1:6o2e2,7:610r0,1:5665r,7:59jiq,1:62h9l,7:1ga36,1:6oom5,7:6x3x2,1:5h085,7:3cbgv,1:62c9q,7:5o5qm,1:5fc4a,7:3xlw6,1:62h2e,7:51onk,1:61wgq,7:3pedu,1:4v8fe,7:53ei6,1:4rph9,f:3nwza,1:4ubcm,7:5ph69,1:5sak9,f:4vjnd,1:4vo50,v:3e5ut,1:5h6k3,7:54gqf,1:54w8l,7:3wfh0,1:55i7g,7:2rov0,1:49lf5,7:1iqll,1:4woiy,7:32xb2,1:5ia00,7:2rp07,1:4wlcu,7:257os,1:4w76y,7:3oe1n,1:6odlv,7:48d1s,1:5gfmk,7:2ror3,1:61wd6,7:8622z,1:6d3bu,7:4n40f,1:6chbd,7:4atjt,1:4v59i,7:2gg7m,1:5ey3v,f:6x3wp,1:5q1r2,7:6nce7,1:4keyf,7:6amu1,1:5euqy,7:6amts,1:5f90j,7:4twya,1:5fork,7:61x16,1:4jik7,n:6pv6e,1:7x7g9,f:3oe6m,1:4untn,7:6bepp,1:4hhfh,7:2fnrn,1:6o74v,n:32xb4,1:5gvhi,1:53r0q,6:6nz7y,1:6cvfe,f:7juho,1:6dmgb,7:93rpx,1:8u4h5,7:3pee4,1:62c6a,7:1tz4s,1:5t92b,7:6oykc,1:54qex,7:2ror7,1:4v6w3,7:5fw59,1:4jjzq,7:4teb0,1:4l3hu,7:55eyw,1:61q1l,7:5o5qo,1:4umao,7:53b4c,1:4iuqj,7:58phm,1:5690f,7:6mw8g,1:4upmd,7:1tz4v,1:4j164,7:1qrs2,1:4k65j,7:55gyp,1:4k1ke,7:4vhwa,1:55lf2,7:3kvto,1:4ucvl,7:4yck0,1:61go6,7:403yo,1:63673,7:55eyv,1:5qec8,7:4wy3l,1:56cqg,n:30v10,1:5h0da,7:3aqkx,1:55zmm,7:7oqa7,1:5gly3,7:57x1m,1:5ge1m,7:3y6hl,1:54bgf,7:6lvd8,1:5q8a2,7:5fdr3,1:641fa,7:6bv2k,1:49mvy,7:5f20j,1:5gqnp,v:3d3wz,1:5rhum,7:2gga0,1:55i7h,n:61h17,1:5g2yl,7:3vzio,1:53z1m,7:5o5ql,1:4v25k,7:3p3dn,1:488fo,7:3vod3,1:54z6n,7:4qsr8,1:5g4ke,7:3e5uc,1:54sv4,7:40dgb,1:5g7qd,f:5jle9,1:61mxs,7:55eyy,1:6o5lq,7:4j01m,1:4jkqj,7:4v0gi,1:4iltd,7:60jrv,1:49t7y,7:5elaq,1:55ai3,7:4v8on,1:4ttrr,7:4y7tj,1:548dg,7:6x3wr,1:7lk4c,7:7utji,1:5frxc,7:5cx72,1:5r0gt,7:5o5qr,1:49gkp,7:63j18,1:6o5iz,7:48gfq,1:4vsvj,7:537lr,1:4v20m,8:3wzrc,f:4w8pg,1:4v6sk,7:4bh9v,1:7lins,7:6x40p,1:5qcth,7:1iql9,1:54sv3,7:23day,1:4jrx9,7:1iql1,1:549wd,7:2o36b,1:5gfmo,7:1tz4m,1:5f7dt,7:3e5xw,1:54zak,7:6fac0,1:4kaxu,1r:5cx71,1:6dxcs,7:4kfma,1:49ezh,7:8ib0f,1:6eo8a,7:495k2,1:574og,7:6erko,1:4lr1j,7:6dehl,1:62wrt,7:2a6at,1:4kh9p,7:7utjf,1:5qhi0,7:5e446,1:4taud,7:5fsc4,1:54p4q,7:55zs5,1:4u3ue,7:5rswh,1:5q9wr,7:49len,1:6c9vd,7:4fyfq,1:6o8rq,7:3v8k5,1:4upet,7:5zeac,1:3y3ac,7:4qg45,1:6d9v1,7:7utjl,1:48xns,7:5r8mv,1:4y46r,7:55eys,1:54bgm,7:55eys,1:458uf,7:55eys,1:55jpi,7:55eyr,1:2m5mu,f:53klv,1:614fk,7:4il90,1:54sv5,7:5zead,1:5fzvn,7:4knol,1:4l0ms,7:5dkwf,1:4jwtn,v:8622y,1:6yot5,7:5o5qr,1:4uu5h,7:4tss5,1:48ohl,7:4a95p,1:4ke40,7:4rpxy,1:555m0,7:4gfti,1:475db,7:3tslx,1:4iuud,7:627xl,1:54poa,7:5ev4z,1:54aig,7:6x3x2,1:6e8kl,7:52sb6,1:8trkw,7:8ta1j,1:7wjc3,7:58j6i,1:6pan7,7:3ox0i,1:55jxq,7:464gc,1:54o6a,7:55eys,1:3c6q0,7:7jkzy,1:5q9lt,7:5cx76,1:48203,7:4vo7r,1:48eqz,7:6amty,1:3mrkz,7:5p98v,1:5fn6n,7:55i56,1:56rz4,7:3nqcf,1:4kfms,7:46tqw,1:5gish,7:2ggbm,1:3xcl5,1:47jf3,6:6m4ux,1:5hejq,7:6amtm,1:4jajc,7:4lbfl,1:4tbzw,f:308wc,1:550rh,7:546q5,1:6ch96,7:3zo7x,1:5fk13,f:5sgly,1:6bpyz,7:63m36,1:61qen,7:4szrl,1:5gisd,7:46axd,1:61t99,7:28q31,1:61wd7,7:6x3wt,1:5rbj1,7:3785p,1:6d3bv,7:3l89c,1:567hh,7:62kkn,1:4ith1,f:4u9nl,1:483uf,7:5cx75,1:49jqf,7:48y0o,1:4ibqy,7:4hx17,1:4usja,7:5eo1q,1:4tipl,7:3vpxy,1:54hsp,7:51one,1:45zte,7:600eu,1:4k31c,7:405k1,1:54rld,7:8622x,1:6yqe0,7:4iuxv,1:4uw1j,7:3z294,1:4vl6b,7:3e60b,1:4kj08,7:40mxn,1:5qvty,7:3xp5p,1:4vd6a,7:4kaxz,1:5here,7:4rbpz,1:549wn,7:4vl5k,1:4uk8q,7:4a7fj,1:4u2kd,7:4m251,1:5hg4v,7:4kavm,1:4atm6,f:6lvda,1:4kynd,f:5q4ur,1:31iqi,7:5iw4c,1:4v3mt,7:5dssy,1:49ezn,7:6o8sy,1:5fwz1,7:56aqd,1:4jang,7:6lvdh,1:6ciuc,7:862ad,1:562r1,7:6lvdg,1:4u6g3,7:6lvdc,1:6ctuo,7:51onm,1:5ermo,7:5fc3z,1:5gm0b,7:5o5qr,1:87f6q,7:6mfwy,1:4t4kg,1z:56lnq,1:54raj,7:55ooc,1:54jqx,7:5oc4a,1:5fyem,7:5fm0f,1:4ul2w,7:4u6nj,1:4jnsq,n:w9j3,1:3xqrg,1b:62qe0,1:6ze3k,7:4h23f,1:5g02x,f:4ak4d,1:4l4z1,7:4wbzc,1:4kb76,7:4w5p8,1:626uy,7:7kl1b,1:4unp4,7:6d6j9,1:6d7so,f:56fdj,1:4ksdn,7:4fh1w,1:47cpz,7:6amtv,1:55q1x,7:4f7ki,1:4ktv6,7:5gmd0,1:4usj7,7:51onr,1:3mey0,7:4s5zp,1:4jrzk,7:4jwve,1:4ko6t,7:40n16,1:4wbvx,7:5fzte,1:7ad7m,7:3u9sb,1:61t99,7:2za59,1:5g68z,7:6lvdl,1:5f2p0,7:78cip,1:5fajv,1:54bqf,6:4u3do,1:55anr,7:4n44a,1:5gs9x,g:4hjbc,7:55eyt,1:6yk1z,7:6x418,1:4uo1j,n:6x40x,1:5gkgy,7:6lvdf,1:53xb8,7:60wvl,1:5fhtq,7:3cw2p,1:4khrq,7:3wyci,1:46vwa,7:6bamz,1:490tr,7:60bq9,1:6nkmy,7:4ke7f,1:6o0sa,7:5r3mn,1:5gh7s,7:4g36f,1:4kh7m,7:5edcm,1:48o4x,7:4fs3z,1:6ckf0,7:55mvq,1:5ghb7,7:6x3wy,1:6z679,7:6lvh6,1:4t1o5,7:4tyqx,1:4ivat,7:6xie2,1:4k9f7,7:7vc1h,1:55q0p,7:9f096,1:4jfa1,7:6zsf1,1:62jln,f:55eyt,1:6o749,n:4wxzo,1:48xno,7:70cum,1:49jqd,7:5zeab,1:3w8wz,7:5e2ea,1:495ir,7:7utjn,1:5gkd9,7:31qqr,1:49ol3,7:2v0uj,1:5exy6,7:7utlh,1:61b07,7:4qg41,1:4jv58,7:6amxe,1:3nrzg,7:78cgi,1:3xcfe,7:5zefo,1:4jqcw,7:4kqsn,1:4ivnc,f:5o5qp,1:4tiqo,n:78cga,1:54o86,7:6x47n,1:4jnci,7:4qo0f,1:625up,7:9q8ss,1:79yxm,1b:4vl88,1:4wsvn,7:5qqz5,1:4i3vl,7:495v9,1:4jjzs,7:48kyy,1:624c0,7:4g013,1:6o75d,7:6csbb,1:4uepb,f:5f47o,1:6249u,n:5699i,1:543jt,7:5cxas,1:5gyng,7:6ftao,1:55mw0,7:7vkpf,1:4vl83,7:55eys,1:79yx3,v:51oni,1:7abkt,1j:4bvh8,1:5s3zd,7:6x3x5,1:4iwdi,7:6lvdd,1:5r21s,7:48pur,1:485a3,7:4irkg,1:6z4nz,7:61v0w,1:4kfmo,7:4ug66,1:4kylk,7:5f4h0,1:4umex,f:5qg0k,1:54htd,7:8sj6b,1:70cv6,7:6x3wy,1:7wnxb,7:865eg,1:63u24,7:94il2,1:7l7j7,7:8623a,1:6ytk3,7:51opg,1:55y08,f:5e40t,1:55zn7,7:622z3,1:6chb2,7:53m6o,1:6484c,f:7y0wj,1:6ccio,7:55xxx,1:3z21z,7:78cgl,1:48d2r,7:4qg44,1:56lnq,7:5hyxm,1:6zjqx,7:4t63a,1:62dv0,f:6lvde,1:4ueco,7:8han3,1:79q27,7:5rrmr,1:4jv73,7:6ptlb,1:4uzw4,7:4vpyd,1:3zd89,7:5f7qi,1:4tkag,7:3pemy,1:55tdb,7:6lvit,1:4umb2,7:7jl00,1:4k7qe,7:61lar,1:4twmv,7:4uhuy,1:4inax,7:710np,1:62cac,7:6cm4y,1:3ycts,f:7kf14,1:4jtpu,7:7utjl,1:4unvo,7:3yhnd,1:49f3g,7:4gnq3,1:3yxbe,7:6x44a,1:48z6w,7:4ur6w,1:48gjd,7:3lw9o,1:5rujy,7:5cx74,1:4vpr5,7:51onh,1:4tfku,f:8haml,1:54d27,7:51oo0,1:2p0dv,7:5r60m,1:5gnga,7:6bygd,1:4tvw7,7:6c68q,1:4tipl,7:6bx1y,1:4jipc,f:6amtx,1:4idf5,7:7cdu8,1:4jn8y,7:51te7,1:61731,7:5zeac,1:53450,7:6d82c,1:6c4je,7:78cjy,1:62nab,7:7aa33,1:5r5gx,7:4s7ch,1:3mf0f,7:5zeai,1:3bvp1,7:4qxng,1:2ecdw,7:5zeai,1:4ieyd,7:5rzby,1:4j0za,7:6amu1,1:49i9f,7:6lvdi,1:55f02,7:603ko,1:4tp2t,7:86237,1:3n12k,7:6x3wz,1:4jrxm,7:7utjq,1:3wrvv,7:93rpt,1:5fasu,7:5zea9,1:3cg8a,7:4ifp7,1:4vugl,7:6an18,1:5fyig,7:61f4p,1:55f93,7:6cam4,1:4v6rb,7:5gsgo,1:4jzw0,7:78ch2,1:6c6bc,7:78cgr,1:4uvqn,7:87f35,1:61q24,1:5ge3m,m:5fqnh,1:49f5m,f:6amxl,1:3y1rd,7:7utnc,1:54ohk,7:5gyss,1:5qyv3,7:5qkrl,1:6nmkd,f:78cgj,1:3lstm,7:6b4mx,1:4jwaj,7:6x3yx,1:4ii7s,7:5cx7a,1:5qskn,7:5hfz3,1:62omy,7:51uzi,1:5qkqf,7:6amu4,1:4i7sq,7:8623b,1:6bylz,7:5zeft,1:46kae,7:5zeai,1:54582,7:6noq7,1:4ighl,v:93rpx,1:61q1z,7:78kd4,1:4jdux,7:5hpjv,1:49a9m,7:6dja4,1:5qszd,7:6amzf,1:5q7i2,7:6x49j,1:4jqev,7:78t0s,1:5qhh8,f:6lvdm,1:6z9cy,7:6lvdb,1:6caxv,7:4wlh1,1:6d3az,7:8hk41,1:54hyq,7:6cclv,1:4k6d1,7:5o61a,1:6ebmt,7:5cx77,1:4uskl,7:4t6g8,1:4ikqk,v:78co6,1:6dd18,7:6m52h,1:6nri1,7:60w0k,1:4uyy8,7:5s2hh,1:5qhmb,7:86231,1:54w0z,7:93rpr,1:61169,7:6x3x4,1:3bfw1,7:6amu0,1:4iofp,7:6amtu,1:3mey9,7:93rpw,1:54xv8,7:8hams,1:53ewk,f:5q5pv,1:54sqj,7:4qg43,1:4ucrl,7:9f09e,1:8ujvl,7:78cgf,1:5fots,7:8sj6d,1:5giur,7:6cvf7,1:3y81h,7:4j2ql,1:4jss8,7:78zhw,1:4i3ug,f:5pkxj,1:4ium2,7:7vd6e,1:4l96g,7:4gng9,1:4v9x2,7:6lvdg,1:6zkf6,7:9q8ss,1:4ixwi,n:62v8s,1:6civ1,7:7jlbc,1:6nzp9,7:5pcgw,1:4ksc7,7:6d43c,1:4th4s,7:8hnh5,1:5r8j6,f:7jl5e,1:6caw2,f:7k190,1:4tqyb,13:6amtv,1:6clyc,7:6x42l,1:550ru,f:7jl0g,1:61t7y,7:8sjbq,1:5g7sj,7:7jl07,1:6c690,7:54o4e,1:489ym,7:7jl09,1:5eq0b,1:4uj59,e:55eys,1:62k20,7:9q8sv,1:4iust,7:1makz,1:60w6o,f:7jl0a,1:61y0a,1:54l9m,6:8sj6p,1:7aa3w,1:9r3n8,e:55eyu,1:3mgi2,1:61urx,6:5cx7a,1:7w9uu,1:6z1ka,6:51zps,1:87jxe,7:8htqz,1:4ukrz,1:621iv,6:9rk7j,1:5r21t,7:7jl08,1:56zvq,7:7jl72,1:7l4bk,7:380ti,1:54xq4,7:5cxb8,1:55n07,7:6lvfm,1:4uo1n,7:78ta2,1:541oe,7:6ok49,1:54pa6,7:7wmmz,1:6cvem,7:7vo2n,1:79u66,7:51onf,1:7lndt,f:93rpx,1:4t99q,7:6drhb,1:616il,7:6bbf8,1:4tt4o,7:8hase,1:5qz3s,7:51v4s,1:55a9r,7:7utjs,1:3y1q5,7:7utjs,1:4if7d,7:78cih,1:55wft,7:7kwt8,1:6by4c,7:60wvk,1:4iodz,7:61yap,1:54rr1,1:4klf8,6:6amu3,1:5fk31,7:8sja0,1:54o6i,7:8623a,1:610tl,7:9q93o,1:5gh9o,7:6x40l,1:62165,1:5h0hi,6:79whj,1:54g71,7:7utjr,1:5q9m2,7:9q93q,1:5h6lw,7:9q8t3,1:6yyum,7:6xnmf,1:47r1o,1b:7jl06,1:4jc8o,7:79v35,1:54lq0,7:8iftj,1:6181k,7:6cizb,1:5h5fb,f:531n1,1:6yv6p,f:9q93j,1:62c9w,7:51onh,1:7l926,7:51or4,1:55uwd,7:7vbf6,1:555ke,7:5f709,1:4maye,7:862ad,1:5g7w3,7:8hamw,1:6olgt,f:6amtt,1:55eux,7:6b97t,1:4j2lz,7:93rpv,1:4kx2n,7:8hatz,1:4jqi7,1:5qdfc,6:7jl3t,1:61acv,7:8hams,1:62tm4,7:7jl01,1:4tlww,7:7wo9p,1:63coo,7:8u121,1:5suwl,f:55eys,1:4t2x3,8:6yya0,8:3lg5k,8:4t2x3,7:8sj69,1:610x4,7:52lxy,1:61y2c,7:9q8t1,1:4jrxl,7:8hamu,1:5qm98,n:55yg7,1:4tn3v,7:86glx,1:5qp88,7:5zead,1:5fhti,7:86tg3,1:4u8ad,7:7vg6j,1:4u7zq,7:4ujlb,1:4u1o6,7:5572k,1:61fai,f:86234,1:4toqe,13:55eys,1:6cvka,n:527mb,1:54xlz,7:7k45s,1:4vupj,f:9q8sv,1:548ml,7:8hamp,1:556ia,7:78cgf,1:4stin,7:9f09d,1:5gfzk,f:7aae1,1:55e62,13:6x42d,1:54ewi,7:51on8,1:2wzyg,n:870ye,1:55e9m,7:5zeac,1:5fwo5,7:5o5qo,1:4usko,7:7w6i2,1:4tlve,7:78v8k,1:4ip17,7:8icwi,1:5rwa9,7:3wqns,1:4ux9t,7:53hfx,1:6o0v3,7:5sonr,1:5smew,7:8hamm,1:53goe,7:6x3x7,1:5flm7,1:5pvm1,6:8628r,1:5qvzq,n:78cgo,1:6d0h8,7:8623e,1:56oxh,7:7vity,1:6oigd,7:51onl,1:62k4k,7:51onn,1:6cynb,f:9q8yl,1:7w6pn,7:9q9ay,1:5gpbv,1:55iv0,6:78cpp,1:6cfuj,7:51onq,1:6yzzj,7:51owl,1:4uyzw,1:6bpq2,6:862c5,1:4uvvy,7:51onp,1:3lw19,1:6bjp5,6:9q8yh,1:4tqrd,7:9q902,1:5ejvx,7:87iqi,1:53j0e,7:7lkm6,1:559j1,7:78cgi,1:53hgq,7:94504,1:6n14m,7:6an2r,1:5gj22,f:8i1uc,1:6blks,7:7utjm,1:4tb21,7:8tjo8,1:559tn,7:8623b,1:4kkfs,7:6x3wy,1:480hk,7:78cgt,1:5fnb3,7:5zehj,1:4858b,7:47l4l,1:4tfjr,7:9f0ii,1:4u3jm,7:7utjt,1:79jhs,7:9q8ye,1:5sjzu,7:93ryq,1:5q586,7:9q8ye,1:46u7u,7:6ys9n,1:5rchn,7:6amtv,1:5f6ex,7:4h94h,1:4t7n9,7:51onk,1:5edtd,7:9rdzl,1:6ybef,7:55eyt,1:6nhzf,7:7jlat,1:862zz,7:55eyt,1:55n0t,7:55eyx,1:94kyl,7:55eyw,1:6ywpn,7:55eyt,1:5qeh5,7:8has8,1:5gctz,7:9q8sz,1:61do7,7:8sj86,1:4tvg7,7:62tuq,1:4tng6,7:51p3l,1:7jsmr,n:55fgq,1:7aip8,f:9q8wm,1:6zb56,7:79zx2,1:54dmh,7:863ws,1:6n0vh,7:9q8st,1:6n8j1,7:9f09e,1:54gfg,7:6xnry,1:4suzu,7:55fif,1:87c4c,7:55fbg,1:558vc,7:8lf67,1:5ra02,7:6f9ax,1:4t97z,7:7jl90,1:875yf,7:5zea6,1:94x28,7:537ye,1:5fkk0,7:55eyt,1:4uu8f,7:9fmmg,1:5470w,7:51onb,1:4u0k0,7:54xvz,1:54kls,7:55eys,1:4iq6k,7:52ozs,1:543rk,7:55eyt,1:5gfpo,7:55eyt,1:4u1sb,7:55eyt,1:53fv0,7:55eys,1:4snd7,7:55eys,1:62qmj,7:6b7nw,1:53npt,7:5eis0,1:4hnv4,7:799mv,1:3xh5a,7:3khu9,1:4uln3,7:7vedn,1:6dqj4,7:55eyu,1:5et56,7:6x4ay,1:6ov4y,7:51p3e,1:7ks4j,7:55eyx,1:79xcc,1:7lv66,6:55eyw,1:6cm4x,7:55eyw,1:6nxw1,7:55eyv,1:5qhho,7:55eyr,1:5pcei,7:55eyu,1:6yn7y,7:55f7p,1:55rm6,1:49lcg,6:55eyt,1:46k98,1:53sr3,6:5gtu0,1:4tp5b,7:55eys,1:4739r,7:55eyu,1:6ov9s,7:4vxmy,1:54nf5,7:51on9,1:2x9fz,7:5337q,1:52pcf,7:52ci0,1:7kvgw,7:55eys,1:54xu6,7:55eyu,1:62iha,7:51tdy,1:3bklp,7:524g7,1:46tqm,7:51ona,1:60glr,7:5301x,1:3mjny,7:6eo7g,1:5ga8g,7:793bd,1:4k7ta,7:4rlcd,1:4j6tr,7:55eyt,1:5f8y4,8:4hekr,8:7aeq2,7:55eys,1:4ic3x,7:55eyr,1:4usju,7:55eyt,1:615hn,7:51ona,1:479jf,7:6nxmv,1:5rjyo,8:6yfbe,7:369dz,1:95nnw,n:56igy,1:5fci7,8:5ert7,8:6c364,8:4sah7,8:5egi3,8:6bk0b,7:3xp1q,1:4x3ik,7:53coy,1:4tyq2,8:5ezgp,8:4ho21,8:956a1,7:51on9,1:5ebre,8:8iscp,8:7wcuh,8:6cb2l,8:7l91l,7:52s5i,1:4hi8f,7:4iqfk,1:4mv0t,7:5q28e,1:4j9zj,7:55eyr,1:56oss,8:53fv1,7:55eys,1:6n3po,7:6xv4e,1:4l8jx,8:8hwqw,8:5q1or,8:53mff,8:5f2mg,7:546pu,1:55q16,8:46ozu,8:6ytjd,8:7lnex,7:7jweg,1:4tmds,7:55eyr,1:55wgd,7:51on9,1:6mw26,7:60oge,1:4uafj,7:4iwnl,1:4ttcg,1:4xh70,6:543pt,1:4mwjx,7:46nps,1:4judq,8:5ptsb,7:539j9,1:6ymc1,7:57ymf,1:48dam,7:6mssp,1:49opb,7:3jh1k,1:6d7o1,7:55eyr,1:6yb9r,7:5p3bk,1:4kbgw,7:6bki2,1:4t24w,7:6y1qj,1:4stxt,8:6oi6j,8:7mx3e,1:5rrbf,7:5f8y2,7:55eyr,1:48mj3,8:7bjt7,7:55wcj,1:6chu6,7:55eys,1:548ni,7:55eyr,1:61zpp,7:55xxf,1:5h6ks,7:55eys,1:5fknk,7:55eys,1:7m1hq,7:55eys,1:887po,g:89clo,7:55eys,1:9ilu2,7:55eyt,1:6p2vi,7:54l53,1:5qrww,7:55eys,1:4t30t,7:55eys,1:7mu2z,7:55c1x,1:60zkc,7:3wis1,1:4uc7j,1:4y826,6:55eys,1:5fybz,g:5rbii,8:7x6vd,8:9iccp,7:55eyv,1:70r2l,7:55eyt,1:6pfd9,7:55eyt,1:9t1xn,f:55eys,1:7m1ot,7:55eys,1:54bkc,1:6c6hb,6:55eyt,1:476do,1:538eo,6:55eyt,1:4ucsw,8:8w009,7:88kp9,1:5f5ea,7:8u62z,1:4to0h,7:55eyt,1:5pyts,7:55eyt,1:46tsg,7:54tj9,1:551vx,7:55eys,1:5fwr2,7:6y98p,1:5q5jl,7:55eyu,1:5pec1,8:612j3,7:53shy,1:4taz5,7:55eyt,1:6n11t,7:7wpxo,1:4slhu,7:55eys,1:7mhfz,7:55eyu,1:6ye6o,7:55eyu,1:54w3y,7:55eys,1:4upe8,7:54l54,1:4iwnk,8:88nez,8:7xbrg,8:6e9zd,7:9ryvd,1:4tr7z,8:6ozk9,8:6dslm,8:7ybyg,7:55eys,1:6z0ep,f:54xxl,1:6zrip,7:561hh,1:79hxt,7:55f7o,1:54psf,7:53gcm,1:5ewr4,7:55q0z,1:5s8um,8:4tken,7:8ivie,1:4isgf,7:55eyr,1:55jpm,7:55eyr,1:6ylvu,7:55rlv,1:5rogd,8:96xhk,8:6p1l8,7:55eyt,1:7bdl8,g:7yc3u,7:55gsm,1:4tr81,7:55eys,1:5q234,7:55f7p,1:6molt,7:52m2v,1:7agsv,8:7xszs,7:55eyr,1:5rkzw,8:4if0t,7:55f7n,1:4humn,7:55eyr,1:6euj0,7:55f7o,1:6ceoc,8:8jz0p,8:6dslp,8:62ars,8:6chmz,7:60thj,1:5f77y,8:9t3ig,7:55i4w,1:6n2kr,8:60qa1,7:55dms,1:5fcsu,7:54qkk,1:5fqml,8:6nmyz,7:554p1,1:4u8jx,7:38hfs,1:48oek,8:6dvrd,1:5gxzg,6:53u2v,1:53jf5,8:88v7u,8:8v2tk,8:54suf,7:55i4w,1:6yr65,8:6c556,7:54d1i,1:5fdw1,7:55eys,1:6f43y,f:55eyu,1:6p18u,7:55eyt,1:79es1,1j:55ez4,1:44op2,8:55eys,g:55eyr,8:55eyr,8:55eyr,8:51p1h,8:55eyr,8:55eyr,8:5zeiu,7:55eyq,1:5dlty,7:55ez4,1:7jmkk,7:55ez4,1:78vt2,8:51on8,8:5q8ee,8:55eyr,8:78cg4,g:8hb7q,8:55eyr,1:51zyd,7:55eys,8:55ez4,8:55ez4,8:55eys,8:55eyr,8:55eys,7:55ez4,1:6x45h,20:4s32e,cg:51ow4,8:7vo92,8:55ez4,1b:55eyq,1:4rvra';
let demoRealChartMapCache=null;
function demoRealChartMap(){
 if(demoRealChartMapCache)return demoRealChartMapCache;
 demoRealChartMapCache=new Map();
 if(!DEMO_REAL_CHART_PACKED)return demoRealChartMapCache;
 let k=0;
 for(const part of DEMO_REAL_CHART_PACKED.split(',')){
  const sep=part.indexOf(':');
  if(sep<=0)continue;
  k+=parseInt(part.slice(0,sep),36);
  demoRealChartMapCache.set(k,parseInt(part.slice(sep+1),36));
 }
 return demoRealChartMapCache;
}
function demoChartProfileVec(c){
 const m=demoRealChartMap(),id=Number(c.id),d=Number(c.level_index);
 const v=m.get(id*8+d);
 if(v==null&&d<=1){
  const mv=m.get(id*8+3);
  if(mv!=null)return {pop:(mv&63)/63,b30:0,hard:0,ajBias:0};
 }
 if(v==null){
  const fit=typeof fittedConstantValue188==='function'?fittedConstantValue188(id,d,'hyb'):null;
  const hard=Number.isFinite(fit)&&Number.isFinite(c.constant)?Math.max(-0.85,Math.min(0.95,fit-c.constant)):0;
  return {pop:0.32,b30:0.12,hard,ajBias:0};
 }
 return {pop:(v&63)/63,b30:((v>>>6)&31)/31,hard:(((v>>>11)&255)-128)/100,ajBias:(((v>>>19)&31)-16)/16};
}
// Stable chart seeds keep demos reproducible when sorting or adding songs.
function demoChartSeed(chart){let n=(Number(chart.id)*2654435761+Number(chart.level_index)*2246822519)>>>0;n^=n>>>16;n=Math.imul(n,3266489917)>>>0;return (n^(n>>>13))>>>0;}
function demoPresetSeed(str){let h=2166136261>>>0;const s=String(str||'demo');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
function demoMix32(a,b,c){let x=(Math.imul(a^0x9e3779b9,0x85ebca6b)+Math.imul(b^0xc2b2ae35,0x27d4eb2f)+Math.imul(c+1,0x165667b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d)>>>0;x^=x>>>15;x=Math.imul(x,0x846ca68b)>>>0;return (x^(x>>>16))>>>0;}
function demoU01(pSeed,id,d,stream){return (demoMix32(pSeed^(stream*0x9e3779b1),id,d)+0.5)/4294967296;}
function demoGauss(pSeed,id,d){const u1=Math.max(1e-6,demoU01(pSeed,id,d,11)),u2=demoU01(pSeed,id,d,17);return Math.max(-2.25,Math.min(2.25,Math.sqrt(-2*Math.log(u1))*Math.cos(6.283185307179586*u2)));}
function demoLerp(x,knots){
 if(x<=knots[0][0])return knots[0][1];
 for(let i=1;i<knots.length;i++){
  if(x<=knots[i][0]){const [x0,y0]=knots[i-1],[x1,y1]=knots[i];return y0+(y1-y0)*((x-x0)/(x1-x0));}
 }
 const [x0,y0]=knots[knots.length-2],[x1,y1]=knots[knots.length-1];
 return y1+(y1-y0)*((x-x1)/Math.max(0.1,x1-x0));
}
function demoChartNotes(c){
 const raw=typeof c.notes==='number'?c.notes:c.notes?.total;
 const n=Number(raw);
 if(Number.isSafeInteger(n)&&n>=100&&n<20000)return n;
 const d=Number(c.level_index),cv=Number.isFinite(c.constant)?c.constant:12;
 if(d===0)return Math.round(280+cv*35);
 if(d===1)return Math.round(450+cv*50);
 if(d===2)return Math.round(600+cv*85);
 return Math.round(900+Math.max(0,cv-10)*320);
}
// Enforce real CHUNITHM note-count physics: no impossible 1-Justice void, 1-Attack cap on FC, 1-Miss cap on clear.
function demoFinalizeScoreLamp(rawScore,wantLamp,notes,floor=0){
 const n=Math.max(100,notes||1600);
 const oneJ=1010000-Math.ceil(10000/n);
 const oneA=1010000-Math.ceil(510000/n);
 const oneM=1010000-Math.ceil(1010000/n);
 let score=Math.max(Math.max(600000,floor),Math.min(1010000,Math.round(rawScore)));
 let lamp=wantLamp;
 if(lamp==='alljusticecritical'||score>=1010000)return {score:1010000,full_combo:'alljusticecritical'};
 if(lamp==='alljustice'){
  if(score<1000000)lamp=score>=975000?'fullcombo':null;
  else{
   const target=Math.min(oneJ,score);
   const j=Math.max(1,Math.round((1010000-target)*n/10000));
   score=Math.max(Math.max(1000000,floor),Math.min(oneJ,Math.floor(1010000-j*10000/n)));
   return {score,full_combo:'alljustice'};
  }
 }
 if(lamp==='fullcombo'){
  if(score>oneA)score=Math.max(floor,oneA-Math.round(Math.max(0,(score-oneA)*0.15)));
  if(score<950000)lamp=null;
  else{
   if(score>oneJ&&score<1010000)score=oneJ;
   return {score:Math.max(Math.max(500000,floor),score),full_combo:'fullcombo'};
  }
 }
 if(score>oneM)score=Math.max(floor,Math.min(oneM,score));
 if(score>oneJ&&score<1010000)score=oneJ;
 return {score,full_combo:null};
}
const DEMO_EMPIRICAL_PROFILES={
 'sample-15892':{
  play:{0:0.06,1:0.09,2:0.25,4:0.14,m:[[11,0.36],[13.0,0.48],[14.0,0.56],[14.5,0.34],[15.0,0.12],[15.5,0.04]]},
  bas:[1008950,1050,0.04,0.74,0.93],adv:[1003500,3100,0.01,0.24,0.48],
  exp:[[8,1005600],[11,1001600],[12.5,999200],[13.5,995600],[14.5,987500]],expSd:3700,
  mas:[[11,1004500],[12.5,1003200],[13.2,1001600],[13.8,999200],[14.2,996000],[14.6,991200],[15.0,985000],[15.4,978600],[15.8,972500]],masSd:3700,
  b30Push:[13.3,14.5,5800],
  ajcK:[[10,0.04],[12.0,0.01],[12.8,0]],
  ajK:[[10,0.16],[12.5,0.06],[13.4,0.015],[14.0,0]],
  fcK:[[10,0.34],[12.5,0.18],[13.5,0.08],[14.3,0.025],[15.0,0]]
 },
 'sample-entry92':{
  play:{0:0.06,1:0.09,2:0.23,4:0.20,m:[[11,0.40],[13.0,0.52],[14.2,0.62],[14.8,0.44],[15.1,0.18],[15.5,0.06]]},
  bas:[1009100,1000,0.06,0.76,0.93],adv:[1004200,2900,0.01,0.26,0.50],
  exp:[[8,1006400],[11,1002800],[12.5,1000600],[13.5,997400],[14.5,990500]],expSd:3400,
  mas:[[11,1005400],[12.5,1004000],[13.2,1002600],[13.8,1000600],[14.2,998000],[14.6,994000],[15.0,988800],[15.4,983200],[15.8,977400]],masSd:3500,
  b30Push:[13.6,14.8,5600],
  ajcK:[[10,0.06],[12.2,0.015],[13.0,0]],
  ajK:[[10,0.22],[12.5,0.09],[13.6,0.02],[14.3,0]],
  fcK:[[10,0.40],[12.5,0.22],[13.8,0.11],[14.6,0.035],[15.2,0]]
 },
 'sample-extreme92':{
  play:{0:0.05,1:0.07,2:0.18,4:0.68,m:[[11,0.44],[13.0,0.60],[14.5,0.78],[15.1,0.90],[15.5,0.80]]},
  bas:[1009550,600,0.40,0.90,0.96],adv:[1007500,1750,0.16,0.58,0.72],
  exp:[[8,1008500],[11,1006200],[12.5,1004800],[13.5,1003000],[14.5,1000400]],expSd:2200,
  mas:[[11,1008100],[12.5,1007500],[13.5,1006600],[14.2,1005900],[14.8,1005100],[15.1,1004400],[15.4,1001500],[15.6,998200],[15.9,994000]],masSd:1900,
  b30Push:[14.7,15.5,4400],
  ajcK:[[10,0.10],[12.5,0.025],[13.4,0.004],[14.0,0]],
  ajK:[[10,0.50],[12.5,0.34],[13.5,0.18],[14.2,0.07],[14.8,0.015],[15.2,0]],
  fcK:[[10,0.68],[12.5,0.54],[13.5,0.40],[14.4,0.25],[15.0,0.13],[15.4,0.03],[15.7,0.005]]
 },
 'sample-silver':{
  boardTargetOp:96.55,floor:975000,
  play:{0:0.12,1:0.15,2:0.28,4:1,m:[[11,1]]},
  bas:[1009350,720,0.22,0.86,0.95],adv:[1006400,2000,0.06,0.44,0.62],
  exp:[[8,1007800],[11,1005000],[12.5,1003200],[13.5,1001000],[14.5,997500]],expSd:2300,
  mas:[[11,1009650],[12.5,1009250],[13.5,1008650],[14.2,1007850],[14.8,1006400],[15.1,1003800],[15.4,998200],[15.6,991500],[15.9,983500]],masSd:1350,
  b30Push:[14.6,15.3,1400],
  ajcK:[[10,0.34],[12.0,0.18],[13.0,0.06],[13.8,0]],
  ajK:[[10,0.88],[12.5,0.76],[13.5,0.58],[14.2,0.34],[14.8,0.12],[15.2,0.02],[15.45,0]],
  fcK:[[10,0.94],[12.5,0.88],[13.5,0.76],[14.4,0.58],[15.0,0.34],[15.4,0.08],[15.7,0.01]]
 },
 'sample-gold':{
  boardTargetOp:98.25,floor:990000,
  play:{0:0.18,1:0.22,2:0.36,4:1,m:[[11,1]]},
  bas:[1009650,500,0.34,0.92,0.97],adv:[1007900,1400,0.14,0.68,0.82],
  exp:[[8,1008600],[11,1006600],[12.5,1005200],[13.5,1003400],[14.5,1000800]],expSd:1750,
  mas:[[11,1009910],[12.5,1009760],[13.5,1009480],[14.2,1009080],[14.8,1008400],[15.1,1007300],[15.4,1004000],[15.6,999200],[15.9,994500]],masSd:860,
  b30Push:[14.8,15.5,800],
  ajcK:[[10,0.64],[12.5,0.44],[13.6,0.22],[14.3,0.06],[14.7,0]],
  ajK:[[10,0.98],[12.8,0.95],[13.8,0.88],[14.4,0.74],[14.9,0.46],[15.2,0.18],[15.45,0.025],[15.6,0]],
  fcK:[[10,0.99],[13.0,0.97],[14.0,0.93],[14.6,0.84],[15.1,0.64],[15.45,0.25],[15.7,0.04]]
 },
 'sample-platina':{
  boardTargetOp:99.18,floor:1000000,
  play:{0:0.26,1:0.30,2:0.46,4:1,m:[[11,1]]},
  bas:[1009800,360,0.42,0.95,0.985],adv:[1008700,1050,0.22,0.78,0.89],
  exp:[[8,1009100],[11,1007900],[12.5,1006900],[13.5,1005600],[14.5,1003500]],expSd:1250,
  mas:[[11,1009985],[12.5,1009950],[13.5,1009870],[14.2,1009720],[14.8,1009420],[15.1,1008950],[15.4,1007050],[15.6,1004200],[15.9,1001800]],masSd:480,
  b30Push:[14.9,15.5,450],
  ajcK:[[10,0.88],[12.8,0.74],[13.8,0.50],[14.4,0.26],[14.9,0.08],[15.2,0]],
  ajK:[[10,0.998],[13.0,0.992],[14.0,0.975],[14.6,0.92],[15.0,0.74],[15.25,0.42],[15.5,0.08],[15.65,0]],
  fcK:[[10,0.999],[13.5,0.992],[14.5,0.96],[15.0,0.88],[15.4,0.48],[15.7,0.12]]
 },
 'sample-rainbow':{
  boardTargetOp:99.60,floor:1007500,
  play:{0:0.86,1:0.86,2:0.90,4:1,m:[[11,1]]},
  bas:[1009910,220,0.54,0.97,0.995],adv:[1009420,620,0.32,0.90,0.96],
  exp:[[8,1009600],[11,1009050],[12.5,1008500],[13.5,1007900],[14.5,1007000]],expSd:700,
  mas:[[11,1009996],[12.5,1009990],[13.5,1009972],[14.2,1009920],[14.8,1009790],[15.1,1009560],[15.38,1009180],[15.55,1008460],[15.9,1007850]],masSd:210,
  b30Push:[15.0,15.55,160],
  ajcK:[[10,0.98],[13.2,0.94],[14.2,0.84],[14.8,0.62],[15.1,0.30],[15.32,0.08],[15.48,0]],
  ajK:[[10,0.999],[13.8,0.997],[14.6,0.99],[15.0,0.95],[15.28,0.78],[15.48,0.42],[15.68,0.10],[15.85,0]],
  fcK:[[10,0.999],[14.2,0.996],[14.9,0.985],[15.3,0.92],[15.6,0.64],[15.8,0.30],[15.98,0.14]]
 },
 'sample-kiwami':{
  boardTargetOp:99.82,floor:1007500,
  play:{0:0.92,1:0.92,2:0.95,4:1,m:[[11,1]]},
  bas:[1009970,120,0.76,0.992,0.998],adv:[1009750,350,0.54,0.96,0.988],
  exp:[[8,1009880],[11,1009560],[12.5,1009260],[13.5,1008900],[14.5,1008400]],expSd:400,
  mas:[[11,1010000],[12.5,1009998],[13.5,1009996],[14.2,1009990],[14.8,1009975],[15.15,1009930],[15.4,1009810],[15.6,1009540],[15.9,1009050]],masSd:105,
  b30Push:[15.1,15.6,90],
  ajcK:[[10,0.998],[13.8,0.994],[14.5,0.98],[15.0,0.92],[15.28,0.76],[15.5,0.46],[15.66,0.14],[15.76,0]],
  ajK:[[10,0.9998],[14.8,0.999],[15.25,0.994],[15.5,0.96],[15.7,0.78],[15.86,0.44],[15.98,0.10],[16.08,0]],
  fcK:[[10,0.9998],[15.2,0.999],[15.55,0.98],[15.78,0.92],[15.94,0.72],[16.08,0.40]]
 }
};
function demoSamplePlayed(p,c){
 const prof=DEMO_EMPIRICAL_PROFILES[p.id];
 const constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 if(prof){
  if(d>=3&&prof.boardTargetOp)return true;
  const vec=demoChartProfileVec(c),pSeed=demoPresetSeed(p.id),u=demoU01(pSeed,c.id,d,3);
  const baseP=d===3?demoLerp(constant,prof.play.m):(prof.play[d]??0.25);
  if(baseP>=0.999)return true;
  const popMult=d<=1?(0.45+1.15*vec.pop):(0.52+0.98*vec.pop);
  let prob=baseP*popMult;
  if(d>=3&&prof.b30Push&&constant>=prof.b30Push[0]&&constant<=prof.b30Push[1]&&vec.b30>0.25){
   prob=Math.min(0.96,prob+vec.b30*0.42);
  }
  return u<Math.max(0.02,Math.min(0.98,prob));
 }
 const seed=demoChartSeed(c);
 if(p.style==='rookie')return d<=1&&seed%4!==0||d===2&&constant<=10&&seed%3===0||d>=3&&constant<=11&&seed%11===0;
 if(p.style==='returning')return (Number(c.chartVersion||c.version)<24000?seed%10<8:seed%10<3)&&(constant<=13.7||seed%7===0);
 if(p.style==='expert')return d<=2||d===3&&constant<=12.9&&seed%4!==0||d===4&&seed%13===0;
 if(p.style==='master')return d<=2&&seed%5!==0||d===3&&(constant<=13.7||seed%3===0)||d===4&&seed%8===0;
 if(p.style==='ultima')return d===4||d===3&&seed%10<4||d<=2&&seed%10<3;
 return true;
}
function demoSampleResult(p,c,calibrated=0){
 const prof=DEMO_EMPIRICAL_PROFILES[p.id];
 const constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 const vec=demoChartProfileVec(c),effC=constant+(constant>=15.6&&vec.hard<0?vec.hard*0.45:vec.hard),notes=demoChartNotes(c);
 if(prof){
  const pSeed=demoPresetSeed(p.id),z=demoGauss(pSeed,c.id,d),uL=demoU01(pSeed,c.id,d,29);
  if(d===0||d===1){
   const [muBase,sd,pAjc,pAj,pFc]=d===0?prof.bas:prof.adv;
   const mu=d===1?muBase-Math.max(0,constant-7)*550:muBase-Math.max(0,constant-4)*120;
   const raw=mu+z*sd;
   const ajcThr=pAjc*(raw>=1009500?1.35:0.45);
   const want=uL<ajcThr?'alljusticecritical':uL<Math.max(ajcThr,pAj*(raw>=1006500?1.05:0.45))?'alljustice':uL<pFc&&raw>=980000?'fullcombo':null;
   return demoFinalizeScoreLamp(want==='alljusticecritical'?1010000:raw,want,notes);
  }
  const calib=Number.isFinite(calibrated)?calibrated:0;
  const calibWeight=prof.boardTargetOp?Math.max(0,Math.min(1,(15.32-effC)/0.95)):1;
  const effShift=calib*calibWeight;
  let mu,sd;
  if(d===2){
   mu=demoLerp(effC-effShift*0.35,prof.exp);sd=prof.expSd;
  }else{
   mu=demoLerp(effC-effShift,prof.mas);
   sd=prof.masSd*(effC>=15.2?1.15:effC<=13.0?0.65:1.0);
   if(prof.b30Push&&constant>=prof.b30Push[0]&&constant<=prof.b30Push[1]&&vec.b30>0.12){
    const mid=(prof.b30Push[0]+prof.b30Push[1])/2,half=(prof.b30Push[1]-prof.b30Push[0])/2+0.1;
    const bell=Math.max(0,1-Math.abs(constant-mid)/half);
    if(demoU01(pSeed,c.id,d,41)<0.35+0.55*vec.b30)mu+=prof.b30Push[2]*vec.b30*(0.45+0.55*bell);
   }
  }
  let raw=mu+z*sd;
  const floor=d>=3&&prof.floor?prof.floor:0;
  if(floor){
   const margin=floor>=1007500?360:floor>=1000000?1100:1600;
   if(raw<floor+margin)raw=floor+25+(margin-25)*Math.exp((raw-(floor+margin))/Math.max(800,margin*2.1));
  }
  const lampC=effC-effShift*0.75;
  const ajMult=Math.exp(vec.ajBias*0.45+z*0.25);
  let pAjc=Math.max(0,demoLerp(lampC,prof.ajcK));
  let pAj=Math.max(0,demoLerp(lampC,prof.ajK));
  let pFc=Math.max(0,demoLerp(lampC,prof.fcK));
  if(effC>=prof.ajcK[prof.ajcK.length-1][0])pAjc=0;
  if(effC>=prof.ajK[prof.ajK.length-1][0])pAj=0;
  pAjc=raw<1009100?0:Math.min(0.992,pAjc*Math.min(1.35,ajMult));
  pAj=raw<(effC<=13.2?1005200:1006800)?0:Math.min(0.998,Math.max(pAjc,pAj*Math.min(1.25,ajMult)));
  pFc=raw<995000?0:Math.min(0.999,Math.max(pAj,pFc*Math.min(1.2,Math.exp(vec.ajBias*0.25+z*0.15))));
  if(raw>=1009990&&pAjc>0.05)pAjc=Math.max(pAjc,0.85);
  const want=uL<pAjc?'alljusticecritical':uL<pAj?'alljustice':uL<pFc?'fullcombo':null;
  const oneJ=1010000-Math.ceil(10000/Math.max(100,notes));
  return demoFinalizeScoreLamp(want==='alljusticecritical'?1010000:Math.min(raw,oneJ),want,notes,floor);
 }
 // Remaining archival sample styles (rookie / returning / expert / master / ultima / combo)
 const pSeed=demoPresetSeed(p.id),z=demoGauss(pSeed,c.id,d),uL=demoU01(pSeed,c.id,d,29);
 let score=990000,lamp=null;
 if(p.style==='rookie')score=995000-Math.max(0,effC-5)*11500+z*5200;
 else if(p.style==='returning')score=1004500-Math.max(0,effC-10)*9500+z*3600;
 else if(p.style==='expert')score=(d===2?1008200-Math.max(0,effC-10)*1200:1003500-Math.max(0,effC-11)*10500)+z*2600;
 else if(p.style==='master')score=1006500-Math.max(0,effC-12)*7200+z*2800;
 else if(p.style==='ultima')score=1008500-Math.max(0,effC-14.2)*4600+z*1800;
 else if(p.style==='combo'){score=1007800-Math.max(0,effC-11)*7500+z*2600;lamp=score>=990000&&uL<0.72?'fullcombo':null;}
 const want=lamp||(score>=1008500&&uL<0.28?'alljustice':score>=994000&&uL<0.22?'fullcombo':null);
 const oneJ=1010000-Math.ceil(10000/Math.max(100,notes));
 return demoFinalizeScoreLamp(Math.min(score,oneJ),want,notes);
}
// Calibrate only synthetic preview scores; the canonical Rating & OP formulas are unchanged.
const demoOffsetCache92=new Map();
function demoCatalogOrderFreeSig(list){
 let x=0,s=0;
 for(const c of list){
  const h=demoMix32(Number(c.id)||0,Number(c.level_index)||0,Math.round((Number(c.constant)||0)*100)^Number(c.chartVersion??c.version??0));
  x=(x^h)>>>0;s=(s+h)>>>0;
 }
 return list.length+':'+x.toString(36)+':'+s.toString(36);
}
function demoCalibShift(preset,all,version,options){
 const prof=DEMO_EMPIRICAL_PROFILES[preset.id];
 if(!prof)return 0;
 const isBoard=Number.isFinite(prof.boardTargetOp);
 if(!isBoard&&!Number.isFinite(preset.targetRating))return 0;
 const played=all.filter(c=>demoSamplePlayed(preset,c));
 const signature=[preset.id,options.region||'cn',version,demoCatalogOrderFreeSig(played)].join('|');
 if(demoOffsetCache92.has(signature))return demoOffsetCache92.get(signature);
 const target=isBoard?prof.boardTargetOp:(preset.targetRating+0.0025);
 const value=shift=>{
  const recs=played.map(c=>{const r=demoSampleResult(preset,c,shift);return {...c,...r,played:true,rating:rating(c.constant,r.score,version),op:power(c.constant,r.score,r.full_combo)};});
  if(isBoard){
   const map=new Map(recs.map(r=>[chartKey(r),r]));
   const comp=all.map(c=>map.get(chartKey(c))||{...c,played:false,score:null,op:0});
   return calculateOP(comp,true).pct;
  }
  return (options.region==='jp'?profileRating(recs,version).value:nationalProfileRating(recs).value)??0;
 };
 let lo=-1.4,hi=1.4;
 for(let i=0;i<20;i++){
  const mid=(lo+hi)/2;
  if(value(mid)>=target)hi=mid;else lo=mid;
 }
 if(!isBoard){
  let v=value(hi);
  for(let step=0;step<8&&v<preset.targetRating+0.0004;step++){hi+=0.006;v=value(hi);}
  for(let step=0;step<8&&v>=preset.targetRating+0.0096;step++){hi-=0.004;v=value(hi);}
 }
 if(demoOffsetCache92.size>=48)demoOffsetCache92.clear();
 demoOffsetCache92.set(signature,hi);
 return hi;
}
function demoBuildRealisticRecents(preset,allCharts,scoreMap,weScores){
 const pSeed=demoPresetSeed((preset.id||'demo')+':recents');
 const chartByKey=new Map(allCharts.map(c=>[chartKey(c),c]));
 const prefC=Number.isFinite(preset.targetRating)?preset.targetRating-2.0:preset.board==='silver'?14.4:preset.board==='gold'?14.8:preset.board==='platina'?15.0:(preset.board==='rainbow'||preset.board==='kiwami')?15.2:13.8;
 const scored=[];
 for(const [k,r] of scoreMap){
  const c=chartByKey.get(k);
  if(!c)continue;
  const d=c.level_index,cv=Number.isFinite(c.constant)?c.constant:12;
  const vec=demoChartProfileVec(c);
  const diffW=d===3?1.0:d===4?0.82:d===2?0.28:0.06;
  const dist=Math.abs(cv-prefC);
  const bandW=Math.exp(-0.5*(dist/1.4)*(dist/1.4));
  const weight=diffW*(0.35+0.65*bandW)*(0.5+0.9*vec.pop);
  const u=demoU01(pSeed,c.id,d,73);
  scored.push({r,rank:-Math.log(Math.max(1e-6,u))/Math.max(0.01,weight)});
 }
 scored.sort((a,b)=>a.rank-b.rank);
 const picked=scored.slice(0,48).map(x=>x.r);
 // Include at most 2 realistic WORLD'S END plays if available
 if(weScores.length){
  const wePicked=[...weScores].sort((a,b)=>demoU01(pSeed,a.id,5,79)-demoU01(pSeed,b.id,5,79)).slice(0,Math.min(2,50-picked.length));
  for(const w of wePicked)picked.splice(Math.min(picked.length,11+Math.floor(demoU01(pSeed,w.id,5,83)*26)),0,w);
 }
 // Fill up to 50 if catalog is tiny
 if(picked.length<50){
  for(const r of scoreMap.values()){
   if(picked.length>=50)break;
   if(!picked.includes(r))picked.push(r);
  }
 }
 // Cluster timestamps into natural 3-4 song arcade credits across recent days
 let cursorMs=Date.UTC(2026,11,24,12,40,0);
 return picked.slice(0,50).map((r,i)=>{
  if(i>0){
   const uT=demoU01(pSeed,r.id,r.level_index,97+i);
   const stepSec=i%4===0?(i%12===0?Math.round(54000+uT*72000):Math.round(900+uT*2100)):Math.round(165+uT*75);
   cursorMs-=stepSec*1000;
  }
  return {...r,play_time:new Date(cursorMs).toISOString()};
 });
}
function buildDemo(preset,all,version,options={}){
 const hasEmpirical=Boolean(preset.sample&&DEMO_EMPIRICAL_PROFILES[preset.id]);
 let entryScore=hasEmpirical?demoCalibShift(preset,all,version,options):preset.score;
 if(!hasEmpirical&&(['entry','gold','platina'].includes(preset.id)||preset.target)){
  const songs=new Map();for(const c of all.filter(c=>c.level_index===3||c.level_index===4))if(Number.isFinite(c.constant))songs.set(c.id,Math.max(songs.get(c.id)||0,c.constant));
  const constants=[...songs.values()],denom=constants.reduce((n,c)=>n+(c+3)*5,0),lamp=preset.id==='gold'||preset.style==='gold'?.5:1,target=preset.target||{entry:.9951,platina:.991,gold:.976}[preset.id],base=constants.reduce((n,c)=>n+(c+2)*5+lamp,0);
  if(constants.length)entryScore=Math.min(1009999,Math.ceil(1007500+(target*denom-base)/(constants.length*.0015)));
 }
 const scores=all.filter(c=>{
  if(preset.sample)return demoSamplePlayed(preset,c);
  const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14;
  if(preset.id==='regular')return constant<=10||constant<=14.4&&seed%10!==0||constant>14.4&&seed%5===0;
  if(preset.id==='beginner')return constant<=7||constant<=11.4&&seed%4!==0||constant>11.4&&seed%7===0;
  return true;
 }).map(c=>{
  if(preset.sample)return {id:c.id,level_index:c.level_index,...demoSampleResult(preset,c,entryScore),full_chain:null};
  const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14;let score=preset.score,lamp=preset.lamp;
  if(preset.id==='high')score=c.id%3===0?1009990:1010000;
  if(['entry','platina','gold'].includes(preset.id))score=entryScore;
  if(preset.id==='silver')score=1000000+(c.id*23)%5000;
  if(preset.id==='regular'){
   const base=constant<=10?1007800:constant<=12?1002500:constant<=13.4?996000:constant<=14.4?982000:950000;
   score=Math.max(900000,Math.min(1009999,base+(seed%16001)-8000));
   lamp=score>=1000000&&seed%7===0?'alljustice':score>=975000&&seed%3===0?'fullcombo':null;
  }
  if(preset.id==='beginner'){
   const base=constant<=7?995000:constant<=10?973000:constant<=12?943000:900000;
   score=Math.max(750000,Math.min(1009999,base+(seed%30001)-15000));
   lamp=score>=1000000&&seed%19===0?'alljustice':score>=950000&&seed%7===0?'fullcombo':null;
  }
  if(lamp==='alljustice'&&score<1000000)lamp=score>=975000?'fullcombo':null;
  if(score===1010000)lamp='alljusticecritical';
  return {id:c.id,level_index:c.level_index,score,full_combo:lamp,full_chain:null};
 });
 const map=new Map(scores.map(c=>[chartKey(c),c])),complete=all.map(c=>{const r=map.get(chartKey(c));return {...c,...r,played:!!r,score:r?.score??null,rating:r?rating(c.constant,r.score,version):null,op:r?power(c.constant,r.score,r.full_combo):0};});
 const op=calculateOP(complete,true),jp=options.region==='jp';
 // CN keeps the native XV + XVX new-song pool. A single XVX pool can be empty
 // in the source catalog and wrongly reduce a qualified demo's Rating below 16.
 const demoRating=(jp?profileRating(complete,version).value:options.nationalRating??nationalProfileRating(complete).value)??0;
 const board=demoBoardFor(complete.filter(r=>Number.isFinite(r.constant)),op,demoRating,version),region=jp?'日服':'国服';
 const totalLevel=preset.level??(preset.id==='regular'?624:80);
 const demoClassEmblem=preset.class_emblem||(preset.theoretical||board==='rainbow'||board==='kiwami'?{base:6,medal:6}:board==='platina'?{base:6,medal:5}:board==='gold'?{base:5,medal:5}:board==='silver'?{base:4,medal:4}:{base:3,medal:2});
 // v207: Also generate realistic WORLD'S END play records for demo accounts (zero impact on regular OP / official Rating!)
 const weSource207=options.source||(typeof queryCatalog==='object'?queryCatalog:null)||(typeof baseCatalog==='object'?baseCatalog:null)||(typeof catalog==='object'?catalog:null);
 const isWeSong207=s=>s&&!s.disabled&&(Number(s.id)>=8000||(s.difficulties||[]).some(d=>d.difficulty===5));
 const weSongList207=(Array.isArray(weSource207?.worldsEndSongs)&&weSource207.worldsEndSongs.length)
  ?weSource207.worldsEndSongs
  :[...((weSource207?.songs||[]).filter(isWeSong207)),...(typeof baseCatalog==='object'&&baseCatalog!==weSource207&&Array.isArray(baseCatalog?.worldsEndSongs)?baseCatalog.worldsEndSongs:[]),...((typeof baseCatalog==='object'&&baseCatalog!==weSource207?(baseCatalog?.songs||[]):[]).filter(isWeSong207))];
 const weScores207=[];
 const seenWe207=new Set();
 for(const s of weSongList207){
  const wid=Number(s.id);
  if(!Number.isSafeInteger(wid)||wid<8000||seenWe207.has(wid))continue;
  const wd=(s.difficulties||[]).find(d=>d.difficulty===5);
  if(!wd)continue;
  seenWe207.add(wid);
  const fitConst=typeof fittedConstantValue188==='function'?fittedConstantValue188(wid,5,'hyb',s):null;
  const effConst=Number.isFinite(fitConst)?fitConst:(wd.star?11.5+Number(wd.star)*0.75:14.2);
  const pseudo={id:wid,level_index:5,constant:effConst,level:wd.level||'WE',version:s.version||version,notes:wd.notes};
  if(preset.sample&&!preset.theoretical&&!DEMO_EMPIRICAL_PROFILES[preset.id]?.boardTargetOp&&(demoU01(demoPresetSeed(preset.id),wid,5,53)>=0.42))continue;
  if(preset.sample&&!preset.theoretical&&DEMO_EMPIRICAL_PROFILES[preset.id]?.boardTargetOp&&!['sample-rainbow','sample-kiwami'].includes(preset.id)&&(demoU01(demoPresetSeed(preset.id),wid,5,53)>=0.65))continue;
  if(preset.theoretical||(Number(preset.score)>=1010000&&preset.lamp==='alljusticecritical')){
   weScores207.push({id:wid,level_index:5,score:1010000,full_combo:'alljusticecritical',full_chain:null});
  }else if(preset.sample){
   weScores207.push({id:wid,level_index:5,...demoSampleResult(preset,pseudo,entryScore),full_chain:null});
  }else{
   const seed=demoChartSeed(pseudo);
   const baseSc=preset.score||1005000;
   const sc=Math.max(850000,Math.min(1010000,baseSc+(seed%2401)-1200));
   const lp=sc===1010000?'alljusticecritical':sc>=1007500&&seed%3===0?'alljustice':sc>=1000000&&seed%2===0?'fullcombo':null;
   weScores207.push({id:wid,level_index:5,score:sc,full_combo:lp,full_chain:null});
  }
 }
 const finalScores207=weScores207.length?scores.concat(weScores207):scores;
 const recents=demoBuildRealisticRecents(preset,all,map,weScores207);
 return {key:'demo-'+preset.id,demoId:preset.id,player:{name:'演示 · '+preset.name,level:totalLevel%100,reborn_count:Math.floor(totalLevel/100),rating:demoRating,rating_possession:board==='none'?'normal':board,class_emblem:demoClassEmblem,trophy:preset.trophy||(preset.theoretical?{id:9999,name:'ALL JUSTICE CRITICAL 覇王',color:'rainbow'}:{id:1000,name:'CHUNITHM プレイヤー',color:'normal'})},scores:finalScores207,recents,time:Date.now(),meta:{provider:'演示数据',version,region,readAt:new Date().toISOString(),warnings:[]},demoOP:op};
}

function recentStatusNote(){return '';}

function hasRecentView(a){return demoIdentity(a)||!!a?.recents?.length||['ready','empty','stale'].includes(a?.meta?.recentsStatus);}
