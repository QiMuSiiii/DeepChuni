import fs from 'node:fs/promises';
export async function lxnsFixture79(){
 const issuer='https://maimai.lxns.net',scope='openid profile read_player',pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture79',alg:'RS256',use:'sig'},catalog=JSON.parse(await fs.readFile('src/catalog-24000.json','utf8')),song=catalog.songs.find(s=>s.difficulties.some(d=>d.difficulty===3)),original=globalThis.fetch;
 const state={clientId:'fixture-client79',secret:'fixture-secret79',developer:'fixture-developer79',auth:null,subject:'lxns-subject79',score:1009000,refreshes:0,exchanges:0,reads:0,failRefresh:false,failRecords:false,variant:'',calls:[],song,restore:()=>globalThis.fetch=original};
 const response=data=>Response.json({success:true,code:200,data});
 globalThis.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url);if(url.origin!==issuer)return original(input,init);state.calls.push({path:url.pathname,method:init.method||'GET'});
  if(url.pathname==='/.well-known/openid-configuration')return Response.json({issuer,authorization_endpoint:issuer+'/oauth/authorize',token_endpoint:issuer+'/api/v0/oauth/token',userinfo_endpoint:issuer+'/api/v0/oauth/userinfo',jwks_uri:issuer+'/.well-known/jwks.json'});
  if(url.pathname==='/.well-known/jwks.json')return Response.json({keys:[jwk]});
  if(url.pathname==='/api/v0/oauth/token'){
   const p=new URLSearchParams(init.body),refresh=p.get('grant_type')==='refresh_token';if(refresh){state.refreshes++;if(state.failRefresh)throw new TypeError('isolated connection interruption');}else{state.exchanges++;if(p.get('code_verifier')==null)throw Error('missing PKCE');}
   if(p.get('client_secret')!==state.secret)throw Error('fixture client authentication');
   const now=Date.now()/1000,head=Buffer.from(JSON.stringify({alg:'RS256',kid:'fixture79'})).toString('base64url'),claims={iss:state.variant==='issuer'?'https://wrong.invalid':issuer,aud:state.variant==='audience'?'wrong-client':state.clientId,sub:state.subject,iat:Math.floor(now),exp:state.variant==='expired'?now-3600:now+900,nonce:state.variant==='nonce'?'wrong-nonce':state.auth?.get('nonce')},body=Buffer.from(JSON.stringify(claims)).toString('base64url'),sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(head+'.'+body));
   return Response.json({token_type:'Bearer',access_token:'fixture-access79',refresh_token:'fixture-refresh79-'+state.refreshes,expires_in:900,scope:state.variant==='scope'?'openid profile':scope,id_token:head+'.'+body+'.'+Buffer.from(sig).toString('base64url')});
  }
  if(url.pathname==='/api/v0/oauth/userinfo')return Response.json({sub:state.variant==='userinfo'?'other-subject':state.subject,name:'落雪测试身份 · 非真实玩家',preferred_username:'fixture_owner79'});
  if(url.pathname==='/api/v0/chunithm/song/list')throw Error('use packaged catalogue');
  if(url.pathname.match(/\/chunithm\/(trophy|character|plate|icon)\/list$/)){const type=url.pathname.split('/').at(-2),key={trophy:'trophies',character:'characters',plate:'plates',icon:'icons'}[type];return Response.json({[key]:[{id:101,name:'测试收藏品 · 非真实资料'}]});}
  if(url.pathname.includes('/chunithm/player')){
   const record={id:song.id,song_name:song.title,level_index:3,score:state.score,rating:15.5,full_combo:'alljustice',upload_time:'2026-11-13T03:00:00Z',play_time:'2026-11-12T15:00:00Z'};
   if(url.pathname.endsWith('/score/history'))return response(Array.from({length:25},(_,i)=>({...record,score:1000000+i*100,upload_time:new Date(Date.UTC(2026,10,12,i)).toISOString()})));
   if(url.pathname.endsWith('/scores')){state.reads++;return state.failRecords?Response.json({error:'fixture unavailable'},{status:503}):response(url.pathname.startsWith('/api/v0/user/')?[record]:[{id:song.id,song_name:song.title,level_index:3,rank:'sss',full_combo:'alljustice'}]);}
   if(url.pathname.endsWith('/bests'))return response({bests:[record],new_bests:[],selections:[]});
   if(url.pathname.endsWith('/recents'))return response([record]);
   if(url.pathname.endsWith('/characters'))return response([{id:480,name:'明坂 芹菜',level:107,is_favorite:true},{id:500,name:'天王洲 なずな',level:52},{id:9999999,name:'测试装备角色',level:47},{id:0,name:'チュウニペンギン',level:3}]);
   if(url.pathname.endsWith('/trend'))return response(url.searchParams.get('version')==='23000'?[{rating:16.9,date:'2026-08-30T00:00:00Z'}]:[{rating:15.4,date:'2026-11-12T00:00:00Z'},{rating:15.5,date:'2026-11-13T00:00:00Z'}]);
   if(url.pathname.endsWith('/heatmap'))return response({'2026-11-12':4,'2026-11-13':7});
   if(url.pathname.match(/\/(?:trophy|character|plate|icon)\/\d+$/))return response({id:101,name:'测试收藏品',required:[{rank:'sss',difficulties:[3],songs:[{id:song.id,title:song.title}]}]});
   return response({name:'落雪完整成绩测试 · 非真实玩家',friend_code:123456789012345,rating:15.5,upload_time:'2026-11-12T15:00:00Z',rating_possession:'normal',level:12,character:state.character||{id:9999999,level:47}});
  }
  throw Error('Unexpected isolated LXNS endpoint '+url.pathname);
 };
 return state;
}
