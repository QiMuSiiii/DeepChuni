// Stand-ins for the score sites 落雪 and 水鱼, whose answers a test can change between two syncs. The personal token
// names the player. Binding and syncing run through the real Worker; nothing leaves the machine.
import {readFileSync} from 'node:fs';
const songs=JSON.parse(readFileSync(new URL('../src/catalog-24000.json',import.meta.url),'utf8')).songs;
export function upstreams(){
 const original=globalThis.fetch,players=new Map(),charts=songs.flatMap(s=>s.difficulties.filter(d=>d.difficulty===3).map(d=>({id:s.id,title:s.title})));
 const held=(site,token)=>players.get(site+':'+token)||players.get(token)||{scores:[]};
 const data=value=>Response.json({success:true,code:200,data:value});
 globalThis.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url),headers=new Headers(init.headers);
  if(url.origin==='https://www.diving-fish.com'){
   const token=headers.get('Import-Token'),{scores,name}=held('fish',token);
   return Response.json({username:'fish_'+token,nickname:name||'水鱼 '+token,rating:15,records:{best:scores.map(r=>({mid:r.chart.id,title:r.chart.title,level_index:r.level??3,score:r.score,fc:r.mark||''})),r10:[]}});
  }
  if(url.origin!=='https://maimai.lxns.net')return original(input,init);
  const token=headers.get('X-User-Token'),player=held('lxns',token);
  if(url.pathname.endsWith('/user/chunithm/player'))return data({name:player.name||'落雪 '+token,friend_code:1e11+[...token].reduce((n,c)=>n*31%1e10+c.charCodeAt(0),7),rating:15,rating_possession:'none',...player.profile});
  if(url.pathname.endsWith('/user/chunithm/player/scores'))return data(player.scores.map(r=>({id:r.chart.id,song_name:r.chart.title,level_index:r.level??3,score:r.score,full_combo:r.mark||null,full_chain:null,clear:'clear'})));
  if(url.pathname.endsWith('/trend'))return data(player.trend?.[url.searchParams.get('version')]||[]);
  return Response.json({success:false,code:404,message:'not part of this test'},{status:404});
 };
 // `who` is a token for both sites, or one site's as `lxns:token` and `fish:token`.
 return {charts,set:(who,scores,more={})=>players.set(who,{...players.get(who),...more,scores}),restore:()=>{globalThis.fetch=original;}};
}
