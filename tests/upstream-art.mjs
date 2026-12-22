import {readFileSync} from 'node:fs';
// Character art and headshots come from these sites; the server only passes the images through. Answers
// for them with a bundled PNG, so a test that shows avatars needs no internet. Call it after any other
// fixture that replaces fetch. Returns a function that undoes it.
const HOSTS=['chunithm.sega.jp','assets2.lxns.net','static.wikitide.net'];
const png=readFileSync(new URL('../src/assets/class-emblem/classemblem_medal_01.png',import.meta.url));
export function stubUpstreamArt(){
 const next=globalThis.fetch;
 globalThis.fetch=async(input,init)=>HOSTS.includes(new URL(input instanceof Request?input.url:String(input),'http://local.test').hostname)
  ?new Response(png,{headers:{'Content-Type':'image/png','Content-Length':String(png.length)}}):next(input,init);
 return ()=>{globalThis.fetch=next;};
}
