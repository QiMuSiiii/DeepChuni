import fs from 'node:fs/promises';
export async function fishFixture(){
 const issuer='https://auth.diving-fish.com',scope='openid profile chunithm.records.read',pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'browser77',use:'sig',alg:'RS256'},catalog=JSON.parse(await fs.readFile('src/catalog-24000.json','utf8')),song=catalog.songs.find(s=>s.difficulties.some(d=>d.difficulty===3)),original=globalThis.fetch;
 const fixture={clientId:'browser-client77',secret:'browser-fixture-secret77',auth:null,refreshes:0,restore:()=>globalThis.fetch=original};
 globalThis.fetch=async(input,init={})=>{
  const u=new URL(typeof input==='string'?input:input.url);
  if(u.origin===issuer){
   if(u.pathname==='/.well-known/openid-configuration')return Response.json({issuer,authorization_endpoint:issuer+'/oauth/authorize',token_endpoint:issuer+'/oauth/token',userinfo_endpoint:issuer+'/oauth/userinfo',jwks_uri:issuer+'/.well-known/jwks.json'});
   if(u.pathname==='/.well-known/jwks.json')return Response.json({keys:[jwk]});
   if(u.pathname==='/oauth/token'){
    const p=new URLSearchParams(init.body),refresh=p.get('grant_type')==='refresh_token';if(p.get('client_secret')!==fixture.secret)throw Error('fixture secret mismatch');if(refresh)fixture.refreshes++;
    const head=Buffer.from(JSON.stringify({alg:'RS256',kid:'browser77'})).toString('base64url'),body=Buffer.from(JSON.stringify({iss:issuer,aud:fixture.clientId,sub:'fixture77-water-user',exp:Date.now()/1000+900,iat:Math.floor(Date.now()/1000),nonce:fixture.auth?.get('nonce')})).toString('base64url'),signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(head+'.'+body));
    return Response.json({token_type:'Bearer',access_token:'browser-fixture-access77',refresh_token:'browser-fixture-refresh77-'+fixture.refreshes,expires_in:900,scope,id_token:head+'.'+body+'.'+Buffer.from(signature).toString('base64url')});
   }
   if(u.pathname==='/oauth/userinfo')return Response.json({sub:'fixture77-water-user',preferred_username:'fish_browser77'});
   throw Error('unknown fish OAuth fixture endpoint');
  }
  if(u.origin==='https://www.diving-fish.com'&&u.pathname==='/api/chunithmprober/player/records')return Response.json({username:'fish_browser77',nickname:'水鱼授权浏览器测试 · 非真实玩家',rating:16.5,records:{best:[{mid:song.id,title:song.title,level_index:3,score:1009000,fc:'alljustice'}],r10:[]}});
  if(u.origin==='https://maimai.lxns.net')throw Error('fixture uses bundled catalogue');
  return original(input,init);
 };
 return fixture;
}
