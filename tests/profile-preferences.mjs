// The profile card's settings: what the editor saves, what the page then shows, and what the server keeps.
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {frontend} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';

const elements=new Map();
function element(selector){
 if(!elements.has(selector))elements.set(selector,{innerHTML:'',textContent:'',value:'',checked:false,disabled:false,hidden:false,style:{setProperty(){}},dataset:{},files:[],classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute:()=>null,removeAttribute(){},appendChild:x=>x,append(){},prepend(){},before(){},after(){},remove(){},insertAdjacentHTML(){},insertAdjacentElement(){},addEventListener(){},closest:()=>null,querySelector:()=>null,querySelectorAll:()=>[],close(){},showModal(){},focus(){}});
 return elements.get(selector);
}
const storage=new Map(),store={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const document={querySelector:element,querySelectorAll:()=>[],getElementById:id=>element('#'+id),createElement:()=>element('new'),addEventListener(){},body:element('body'),documentElement:element('html')};
const window={addEventListener(){},removeEventListener(){}};
const {context,run}=frontend(['avatars.js','features.js','refactor-domain.js','trophies109.js','source-plan.js','refactor.js'],{before:frontendSupport67,globals:{window,document,localStorage:store,sessionStorage:store,requestAnimationFrame:f=>f(),matchMedia:()=>({matches:false,addEventListener(){}})}});
// The server's answer to a save: what it was sent, as stored.
const sent=[];
context.api=async(path,options={})=>{sent.push({path,method:options.method||'GET',body:options.body&&JSON.parse(options.body)});return path.endsWith('/preferences')?{preferences:JSON.parse(options.body)}:{};};
run(`toast=()=>{};render=()=>{};show=()=>{};siteUser={id:'owner',preferences:{}};catalog={meta:{version:24000},versions:[{version:24000}],genres:[],songs:[]};charts=[];rows=[];cloudSources=[{id:'s1'}];
 current={key:'cloud-s1',sourceId:'s1',time:0,player:{name:'Fixture',rating:16,friend_code:'123456789012345',rating_possession:'gold'},scores:[],provider:'lxns',meta:{provider:'落雪',readAt:'2026-01-01T00:00:00Z'},preferences:{avatar:'character-2410'}}`);
const CODE='123456789012345',home=()=>element('#profilePage').innerHTML,editorHtml=()=>[...elements.values()].map(e=>e.innerHTML).find(html=>html.includes('id="profileHideFriendCode"'));
const offered=()=>/id="profileHideFriendCode" checked/.test(editorHtml());

// The friend code is hidden until its owner chooses to show it.
assert.equal(run('preferences().hideFriendCode'),true);
assert.equal(run('sidebarFriendCodeText(current)'),'好友码 ••••••');
run('renderHome()');assert.ok(!home().includes(CODE),'the home page hides it too');
run('profileEditor()');assert.equal(offered(),true,'the editor shows the current choice');

// Clearing the box and saving sends the choice, and the sidebar, home page and next edit follow it.
const save=async({hide,board})=>{element('#profileHideFriendCode').checked=hide;element('#boardSelect').value=board;await element('#saveProfile').onclick();assert.equal(element('#profileSaveError').textContent,'');return sent.at(-1);};
run("settingsDraft.avatar='character-7750'"); // as the character library does
let request=await save({hide:false,board:'silver'});
assert.deepEqual([request.path,request.method,request.body.hideFriendCode],['/api/sources/s1/preferences','PATCH',false]);
assert.equal(element('#playerCode').textContent,'好友码 '+CODE);
assert.ok(home().includes(CODE));
// The same save moves the avatar, the partner beside the page and the card's board to the new choice.
assert.equal(element('#partnerName').textContent,'Rebellion · 不动绝音');
assert.match(element('#partnerArt').src,/character-7750/);assert.match(element('#avatar').src,/character-7750/);
assert.equal(run('preferences().board'),'silver');
assert.ok(home().includes(`<span>${run("BOARD_LABELS['silver']")}</span>`),'the card names its board');
assert.ok(!home().includes(`<span>${run("BOARD_LABELS['gold']")}</span>`));
run('profileEditor()');assert.equal(offered(),false);
request=await save({hide:true,board:'gold'});
assert.equal(request.body.hideFriendCode,true);
assert.equal(element('#playerCode').textContent,'好友码 ••••••');assert.ok(!home().includes(CODE));
assert.ok(home().includes(`<span>${run("BOARD_LABELS['gold']")}</span>`));
// Without a friend code there is nothing to show.
assert.equal(run("sidebarFriendCodeText({player:{},key:'x'},{hideFriendCode:false})"),'好友码 未提供');

// The server keeps the choice, also when a later save does not mention it.
const DB=localDB(),env={DB,DATA_KEY:'cd'.repeat(32),LXNS_CATALOG_VERSION:'24000'},origin='https://profile.test';
const call=async(path,method='GET',body,cookie='')=>{const r=await worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(){}});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],data:await r.json()};};
try{
 const {cookie}=await call('/api/auth/register','POST',{username:'profile_owner',password:'profile fixture password'});
 const {cookie:stranger}=await call('/api/auth/register','POST',{username:'profile_other',password:'profile fixture password'});
 const {id}=await DB.prepare("SELECT id FROM users WHERE username='profile_owner'").first();
 await DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,?,?,?)').bind('s1',id,'lxns','personal',CODE,'fixture',JSON.stringify({player:{name:'Fixture',rating:16,friend_code:CODE},scores:[]}),Date.now()).run();
 const patch=async(body,as=cookie)=>call('/api/sources/s1/preferences','PATCH',body,as),kept=async()=>JSON.parse((await DB.prepare("SELECT preferences FROM sources WHERE id='s1'").first()).preferences);
 // Never chosen means hidden, so a save that does not mention it must not reveal the code.
 const unset=await patch({displayName:'Never chosen'});assert.equal(unset.status,200,JSON.stringify(unset.data));assert.equal(unset.data.preferences.hideFriendCode,true);assert.equal((await kept()).hideFriendCode,true);
 for(const hide of [false,true]){
  const saved=await patch({hideFriendCode:hide});assert.equal(saved.status,200,JSON.stringify(saved.data));assert.equal(saved.data.preferences.hideFriendCode,hide);assert.equal((await kept()).hideFriendCode,hide);
  const later=await patch({displayName:'Renamed '+hide});assert.equal(later.status,200,JSON.stringify(later.data));assert.equal(later.data.preferences.hideFriendCode,hide,'a save without the field keeps it');assert.equal((await kept()).displayName,'Renamed '+hide);
 }
 // The editor's own request is accepted as it is.
 const editor=await patch(request.body);assert.equal(editor.status,200,JSON.stringify(editor.data));assert.deepEqual([editor.data.preferences.hideFriendCode,editor.data.preferences.avatar],[true,'character-7750']);
 assert.equal((await patch({hideFriendCode:false},stranger)).status,404,'only the owner changes it');
 assert.equal((await kept()).hideFriendCode,true);
}finally{DB.close();}
console.log('PASS profile-preferences: friend code hidden by default, saved from the editor and kept by the server; avatar, partner and board follow the save.');
