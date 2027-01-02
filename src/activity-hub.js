// DeepChuni 「活动与商店」 Player Hub (lazy chunk: activity-hub)
// Sub-tabs: 挑战课题 | 商店 | 我的站内收藏品 | 每日任务
(function(){
'use strict';

const DIFF_LABELS=['BAS','ADV','EXP','MAS','ULT','WE'];
const LAMP_LABELS={'':'不限',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const RARITY_LABELS={common:'普通',rare:'稀有',epic:'史诗',legendary:'传说',limited:'限定'};
const SOURCE_LABELS={challenge_exclusive:'课题限定',shop:'商店常驻',event:'活动限定',general:'站内收藏'};
const TYPE_LABELS={all:'全部',site_trophy:'站内称号',avatar:'头像',avatar_frame:'头像框',profile_badge:'主页徽章'};
const SUB_LABELS={pending:'待人工审核',approved:'人工审核通过',rejected:'已驳回'};
const LEDGER_REASON_LABELS={daily_checkin:'每日签到',daily_streak:'连续签到奖励',daily_sync:'每日同步',daily_chartle:'每日猜歌',shop:'商店兑换',challenge:'挑战课题奖励',duplicate_refund:'重复藏品返还'};
const COIN_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 10.5c0-1.1 1.3-2 3-2s3 .9 3 2-1.3 2-3 2-3 .9-3 2 1.3 2 3 2 3-.9 3-2"/></svg>';
const CHECKIN_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="m9 15 2 2 4-4"/></svg>';

const state={
 host:null,
 tab:'challenges',
 currencyName:'企鹅币',
 balance:0,
 challenges:[],
 selectedChallengeId:null,
 clearWalls:new Map(),
 clearWallRequested:new Set(),
 wallExpanded:false,
 shopListings:[],
 shopCat:'all',
 shopSeries:'',
 tryOn:{},
 tryOnFx:true,
 vaultItems:[],
 equipped:{},
 ledger:[],
 dailyCheckin:null,
 checkingIn:false,
 vaultCat:'all',
 vaultSeries:'',
 loading:false,
 buyingId:null,
 confirmBuyId:null,
 accountUid:null,
 refreshError:''
};

const hEsc=s=>typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dcFxCls(it){
 if(typeof window.dcCollectibleFxClass==='function')return window.dcCollectibleFxClass(it);
 const f=it?.fxEnabled===false?'none':String(it?.fxPreset||'none');
 return 'dc-fx-'+(['none','foil-sweep','gilded-bevel','holo-prism','star-glint','course-crest'].includes(f)?f:'none');
}
window.renderAvatarFrameHtml=function(inner,frame,{size='md',dense=false}={}){
 if(!frame?.assetUrl)return inner;
 return `<span class="dc-avatar-frame-wrap is-${size} ${dcFxCls(frame)}${dense?' dc-fx-dense':''}">${inner}<img class="dc-avatar-frame-img" src="${hEsc(frame.assetUrl)}" alt="" aria-hidden="true" loading="lazy" decoding="async"></span>`;
};
window.renderProfileBadgeHtml=function(b,{dense=false}={}){
 if(!b||!b.name)return '';
 const img=b.assetUrl?`<img class="dc-profile-badge-img" src="${hEsc(b.assetUrl)}" alt="" aria-hidden="true" loading="lazy" decoding="async">`:'';
 return `<span class="dc-profile-badge ${dcFxCls(b)}${dense?' dc-fx-dense':''}" title="${hEsc(b.name)}">${img}<span>${hEsc(b.name)}</span></span>`;
};

function fmtTime(ts){
 if(!ts)return '';
 try{return new Date(Number(ts)).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});}
 catch{return '';}
}

async function fetchJson(url,method='GET',payload=undefined){
 const res=await fetch(url,{
  method,
  credentials:'same-origin',
  cache:'no-store',
  headers:payload!==undefined?{'Content-Type':'application/json'}:{},
  ...(payload!==undefined?{body:JSON.stringify(payload)}:{})
 });
 let data={};
 try{data=await res.json();}catch{}
 if(!res.ok)throw new Error(data?.error||'请求失败，请稍后重试');
 return data;
}

function songReqBadgesHtml(s){
 const badges=[];
 if(s?.minScore!=null&&s.minScore!==''&&Number.isFinite(Number(s.minScore))){
  badges.push(`<span class="ah-req-badge is-score">≥ ${Number(s.minScore).toLocaleString('en-US')}</span>`);
 }
 const lamp=s?.minLamp?String(s.minLamp).trim().toLowerCase():'';
 if(lamp){
  const lampCls=lamp==='fullcombo'?' is-fc':lamp==='alljustice'?' is-aj':lamp==='alljusticecritical'?' is-ajc':'';
  badges.push(`<span class="ah-req-badge is-lamp${lampCls}">${hEsc(LAMP_LABELS[lamp]||lamp)}</span>`);
 }
 return badges.join('');
}

function tierCondParts(t,songs=[]){
 const parts=[];
 if(t.minTotalScore!=null&&t.minTotalScore!=='')parts.push({kind:'general',text:'总分 ≥ '+Number(t.minTotalScore).toLocaleString('en-US')});
 if(t.minPerSongScore!=null&&t.minPerSongScore!=='')parts.push({kind:'general',text:'单曲 ≥ '+Number(t.minPerSongScore).toLocaleString('en-US')});
 const tierLamp=t.minLamp?String(t.minLamp).trim().toLowerCase():'';
 if(tierLamp)parts.push({kind:'general',text:'全曲 '+(LAMP_LABELS[tierLamp]||tierLamp)});
 const rawRules=t.songRules;
 const ruleEntries=Array.isArray(rawRules)
  ?rawRules.map(sr=>[sr&&sr.songId!=null?sr.songId+':'+sr.difficulty:'',sr])
  :(rawRules&&typeof rawRules==='object'?Object.entries(rawRules):[]);
 if(ruleEntries.length){
  const diffsById=new Map();
  for(const s of (songs||[])){
   const sid=String(s.id);
   if(!diffsById.has(sid))diffsById.set(sid,new Set());
   diffsById.get(sid).add(Number(s.difficulty));
  }
  const byKey=new Map();
  for(const s of (songs||[])){
   const key=s.id+':'+s.difficulty;
   const multiDiff=(diffsById.get(String(s.id))?.size||0)>1;
   const diffTxt=DIFF_LABELS[Number(s.difficulty)]||'MAS';
   byKey.set(key,multiDiff?`${s.title} (${diffTxt})`:s.title);
  }
  for(const [key,sr] of ruleEntries){
   if(!sr||typeof sr!=='object')continue;
   const sp=[];
   if(sr.minScore!=null&&sr.minScore!==''&&Number.isFinite(Number(sr.minScore))){
    sp.push('≥ '+Number(sr.minScore).toLocaleString('en-US'));
   }
   const srLamp=sr.minLamp?String(sr.minLamp).trim().toLowerCase():'';
   if(srLamp)sp.push(LAMP_LABELS[srLamp]||srLamp);
   if(!sp.length)continue;
   const fallbackId=sr.songId!=null?sr.songId:String(key||'').split(':')[0];
   const label=byKey.get(key)||sr.title||(fallbackId?('#'+fallbackId):String(key||''));
   const req=sp.join(' ');
   parts.push({kind:'song',label,req,text:label+' '+req});
  }
 }
 return parts;
}

function tierCondText(t,songs=[]){
 const parts=tierCondParts(t,songs);
 return parts.length?parts.map(p=>p.text).join(' · '):'连续完成指定曲目';
}

function tierCondHtml(t,songs=[]){
 const parts=tierCondParts(t,songs);
 if(!parts.length)return '<span class="ah-tier-rule">连续完成指定曲目</span>';
 return parts.map(p=>{
  if(p.kind==='song'){
   return `<span class="ah-tier-rule is-song-rule">${hEsc(p.label)} <span class="ah-tier-rule-req">${hEsc(p.req)}</span></span>`;
  }
  return `<span class="ah-tier-rule">${hEsc(p.text)}</span>`;
 }).join('<span class="ah-tier-sep" aria-hidden="true"> · </span>');
}
function challengeAvailability(ch){
 const now=Date.now();
 if(ch.status&&ch.status!=='active')return {open:false,label:ch.status==='paused'?'已暂停':'已结束'};
 if(ch.startsAt&&Number(ch.startsAt)>now)return {open:false,label:'未开始'};
 if(ch.endsAt&&Number(ch.endsAt)<now)return {open:false,label:'已截止'};
 return {open:true,label:''};
}

function renderItemStage(it,dense=false){
 if(!it)return '';
 if(it.type==='site_trophy'&&typeof window.renderSiteTrophyHtml==='function'){
  return window.renderSiteTrophyHtml(it,{compact:false,dense});
 }
 if(it.type==='profile_badge'&&typeof window.renderProfileBadgeHtml==='function'){
  return window.renderProfileBadgeHtml(it,{dense});
 }
 if(it.type==='avatar_frame'&&it.assetUrl&&typeof window.renderAvatarFrameHtml==='function'){
  const base=`<img class="ah-passport-av" src="/asset/penguin" alt="">`;
  return window.renderAvatarFrameHtml(base,it,{size:'md',dense});
 }
 if(it.assetUrl){
  return `<img class="ah-stage-img" src="${hEsc(it.thumbUrl||it.assetUrl)}" alt="${hEsc(it.name)}" loading="lazy" decoding="async">`;
 }
 return `<span class="ah-pill">${hEsc(it.name)}</span>`;
}

function mergedPreviewEquipment(){
 const base={...(state.equipped||{})};
 for(const [slot,item] of Object.entries(state.tryOn||{})){
  if(item)base[slot]={...item,fxEnabled:state.tryOnFx};
 }
 return base;
}

function renderMiniPassportHtml(isShopDock){
 const eq=isShopDock?mergedPreviewEquipment():(state.equipped||{});
 const name=(typeof profilePlayerName==='function'?profilePlayerName():null)||siteUser?.display_name||'玩家预览';
 const baseAv=eq.avatar?.assetUrl||(typeof avatarHeadURL==='function'&&typeof preferences==='function'?avatarHeadURL(preferences()):'/asset/penguin');
 const avInner=`<img class="ah-passport-av" src="${hEsc(baseAv)}" alt="预览头像">`;
 const avHtml=eq.avatar_frame&&typeof window.renderAvatarFrameHtml==='function'
  ?window.renderAvatarFrameHtml(avInner,eq.avatar_frame,{size:'md'})
  :avInner;
 const trophyHtml=eq.site_trophy&&typeof window.renderSiteTrophyHtml==='function'
  ?window.renderSiteTrophyHtml(eq.site_trophy,{compact:true})
  :'<span class="ah-card-desc">未佩戴站内称号</span>';
 const badgeHtml=eq.profile_badge&&typeof window.renderProfileBadgeHtml==='function'
  ?window.renderProfileBadgeHtml(eq.profile_badge)
  :'';
 const tryingKeys=Object.keys(state.tryOn).filter(k=>state.tryOn[k]);
 return `<section class="ah-dock" aria-label="${isShopDock?'购前实时试戴预览':'我的当前装扮'}">
  <div class="ah-passport-mini">
   <div class="ah-passport-av-box">${avHtml}</div>
   <div class="ah-passport-meta">
    <div class="ah-passport-name"><span>${hEsc(name)}</span>${badgeHtml}${isShopDock&&tryingKeys.length?'<span class="ah-pill is-warn">试戴中</span>':''}</div>
    <div>${trophyHtml}</div>
   </div>
  </div>
  <div class="ah-dock-controls">
   ${isShopDock?`<label class="ah-chip"><input type="checkbox" id="ahTryOnFxToggle" ${state.tryOnFx?'checked':''}> <span>预览特效</span></label>`:''}
   ${isShopDock&&tryingKeys.length?'<button type="button" class="ah-btn" data-ah-reset-tryon>还原装扮</button>':''}
   ${!isShopDock?'<button type="button" class="ah-btn" data-ah-open-ledger>收支明细</button>':''}
  </div>
 </section>`;
}

async function loadClearWall(chId){
 if(!chId)return;
 state.clearWallRequested.add(chId);
 try{
  const d=await fetchJson('/api/challenges/'+encodeURIComponent(chId)+'/clear-wall');
  state.clearWalls.set(chId,d.entries||[]);
  render();
 }catch{}
}

function revealSelectedCourseTab(){
 if(!state.host||!state.selectedChallengeId)return;
 const nav=state.host.querySelector('.ah-course-nav');
 const activeTab=nav?.querySelector('.ah-course-tab[aria-selected="true"]');
 if(!nav||!activeTab)return;
 const navLeft=nav.scrollLeft;
 const navRight=navLeft+nav.clientWidth;
 const tabLeft=activeTab.offsetLeft;
 const tabRight=tabLeft+activeTab.offsetWidth;
 if(tabLeft<navLeft+12){
  nav.scrollLeft=Math.max(0,tabLeft-12);
 }else if(tabRight>navRight-12){
  nav.scrollLeft=Math.max(0,tabRight-nav.clientWidth+12);
 }
}

function renderChallengesView(){
 if(!state.challenges.length){
  return '<div class="ah-empty">现在没有进行中的课题，有新课题时会显示在这里。</div>';
 }
 if(!state.selectedChallengeId||!state.challenges.some(c=>c.id===state.selectedChallengeId)){
  state.selectedChallengeId=state.challenges[0].id;
 }
 const selCh=state.challenges.find(c=>c.id===state.selectedChallengeId)||state.challenges[0];
 if(!state.clearWallRequested.has(selCh.id)){
  loadClearWall(selCh.id);
 }

 const courseNavHtml=`<div class="ah-course-nav" role="tablist" aria-label="挑战课题列表">${state.challenges.map(ch=>{
  const grants=Array.isArray(ch.myGrants)?ch.myGrants:[];
  const gSet=new Set(grants.map(g=>g.tierId));
  if(ch.myCompletion?.tierId)gSet.add(ch.myCompletion.tierId);
  const avail=challengeAvailability(ch);
  const selected=ch.id===selCh.id;
  const metaHtml=!avail.open
   ?`<span class="ah-course-tab-meta is-closed">${hEsc(avail.label)}</span>`
   :(gSet.size?`<span class="ah-course-tab-meta is-ok">${gSet.size}/${(ch.tiers||[]).length}</span>`:'');
  return `<button type="button" class="ah-course-tab${selected?' is-active':''}${avail.open?'':' is-closed'}" role="tab" id="ahCourseTab-${hEsc(ch.id)}" data-ah-course="${hEsc(ch.id)}" aria-selected="${selected?'true':'false'}" tabindex="${selected?'0':'-1'}" title="${hEsc(ch.title)}"><span class="ah-course-tab-title">${hEsc(ch.title)}</span>${metaHtml}</button>`;
 }).join('')}</div>`;

 const ch=selCh;
 const grants=Array.isArray(ch.myGrants)?ch.myGrants:[];
 const grantedSet=new Set(grants.map(g=>g.tierId));
 if(ch.myCompletion?.tierId)grantedSet.add(ch.myCompletion.tierId);
 const k=Number(ch.pickCount)||ch.songs.length;
 const n=ch.songs.length;
 const ruleLabel=k<n?`${n}选${k} · 连续Recent`:`${n}曲连打 · 连续Recent`;
 const songsHtml=(ch.songs||[]).map(s=>{
  const diff=Number(s.difficulty)||0;
  const reqHtml=songReqBadgesHtml(s);
  return `<div class="ah-song">
   <img class="ah-song-jacket" src="/jacket/${encodeURIComponent(s.id)}" alt="" loading="lazy" decoding="async">
   <div class="ah-song-info">
    <span class="ah-song-title" title="${hEsc(s.title)}">${hEsc(s.title)}</span>
    <span class="ah-song-meta"><span class="ah-diff d-${diff}">${DIFF_LABELS[diff]||'MAS'}</span>${s.level?`<span>${hEsc(s.level)}</span>`:''}${reqHtml}</span>
   </div>
  </div>`;
 }).join('');

 let nextMarked=false;
 const tiersHtml=(ch.tiers||[]).map(t=>{
  const ok=grantedSet.has(t.id);
  const isNext=!ok&&!nextMarked;
  if(isNext)nextMarked=true;
  const cols=Array.isArray(t.collectibles)?t.collectibles:[];
  const chips=cols.map(c=>c.type==='site_trophy'&&typeof window.renderSiteTrophyHtml==='function'
   ?window.renderSiteTrophyHtml(c,{compact:true,dense:true})
   :`<span class="ah-reward-chip" title="${hEsc(c.name)}">${c.assetUrl?`<img src="${hEsc(c.thumbUrl||c.assetUrl)}" alt="">`:''}<span>${hEsc(c.name)}</span></span>`).join('')
   +(Number(t.currencyAmount)>0?`<span class="ah-reward-chip is-coin">+${Number(t.currencyAmount)} ${hEsc(state.currencyName)}</span>`:'')
   +(!cols.length&&!Number(t.currencyAmount)&&t.reward?`<span class="ah-reward-chip">${hEsc(t.reward)}</span>`:'');
  return `<div class="ah-tier${ok?' is-unlocked':''}${isNext?' is-next':''}">
   <div class="ah-tier-top">
    <span class="ah-tier-name">${hEsc(t.name)}</span>
    ${ok?'<span class="ah-pill is-ok">已解锁</span>':(isNext?'<span class="ah-pill is-warn">下一目标</span>':'<span class="ah-pill">未达标</span>')}
   </div>
   <div class="ah-tier-cond">${tierCondHtml(t,ch.songs)}</div>
   <div class="ah-tier-rewards">${chips}</div>
  </div>`;
 }).join('');

 const avail=challengeAvailability(ch);
 const latestSub=(ch.mySubmissions||[])[0]||null;
 const subBadge=latestSub?`<span class="ah-pill ${latestSub.status==='approved'?'is-ok':latestSub.status==='pending'?'is-warn':''}">${hEsc(SUB_LABELS[latestSub.status]||latestSub.status)}${latestSub.reviewNote?' · '+hEsc(latestSub.reviewNote):''}</span>`:'';
 const bestText=ch.myCompletion?.bestScore!=null?`我的最高连打：${Number(ch.myCompletion.bestScore).toLocaleString('en-US')}（已解锁 ${grantedSet.size}/${(ch.tiers||[]).length} 档）`:(grantedSet.size?`已解锁 ${grantedSet.size}/${(ch.tiers||[]).length} 档`:'同步可信数据源自动判定，高分一次解锁全部达标档位');
 const descText=ch.description||'同步可信数据源连续完成下方指定曲目，自动按连打成绩与达成状态解锁对应档位奖励。';
 const songCountMeta=k<n?`${n} 选 ${k}`:`共 ${n} 首`;
 const tierCountMeta=grantedSet.size?`已解锁 ${grantedSet.size} / ${(ch.tiers||[]).length} 档`:`共 ${(ch.tiers||[]).length} 档`;

 const cardHtml=`<article class="ah-card${avail.open?'':' is-closed'}" data-ah-ch-card="${hEsc(ch.id)}">
  <div class="ah-card-head">
   <div>
    <h3 class="ah-card-title">${hEsc(ch.title)}</h3>
   </div>
   <div class="ah-badges">
    <span class="ah-pill">${hEsc(ruleLabel)}</span>
    ${ch.strictOrder?'<span class="ah-pill is-warn">严格顺序</span>':''}
    ${!avail.open?`<span class="ah-pill is-warn">${hEsc(avail.label)}</span>`:''}
    <span class="ah-pill is-ok">${Number(ch.clearCount||0)} 人通关</span>
    ${ch.startsAt&&Number(ch.startsAt)>Date.now()?`<span class="ah-pill">开始 ${hEsc(fmtTime(ch.startsAt))}</span>`:''}
    ${ch.endsAt?`<span class="ah-pill">截止 ${hEsc(fmtTime(ch.endsAt))}</span>`:''}
   </div>
  </div>
  <section class="ah-section ah-section-desc" aria-label="课题说明">
   <div class="ah-section-head"><h4>课题说明</h4></div>
   <div class="ah-card-desc ah-challenge-desc${window.DeepRichText?.isRichStored(ch.description)?' is-rich rte-body':''}">${window.DeepRichText?DeepRichText.renderHtml(descText):hEsc(descText)}</div>
  </section>
  <section class="ah-section ah-section-songs" aria-label="组曲">
   <div class="ah-section-head"><h4>组曲</h4><span class="ah-section-meta">${hEsc(songCountMeta)}</span></div>
   <div class="ah-songs">${songsHtml}</div>
  </section>
  <section class="ah-section ah-section-tiers" aria-label="各档位">
   <div class="ah-section-head"><h4>各档位</h4><span class="ah-section-meta">${hEsc(tierCountMeta)}</span></div>
   <div class="ah-tier-rail">${tiersHtml}</div>
  </section>
  <div class="ah-card-foot">
   <span class="ah-card-desc">${hEsc(bestText)} ${subBadge}</span>
   <div class="ah-actions">
    <button type="button" class="ah-btn is-primary" data-ah-proof="${hEsc(ch.id)}" ${avail.open?'':'disabled'}>${avail.open?'上传截图人工审核':hEsc(avail.label)}</button>
   </div>
  </div>
 </article>`;

 const resolveWallTierTrophy=(entry,chObj)=>{
  if(entry?.highestTierTrophy)return entry.highestTierTrophy;
  const tiers=Array.isArray(chObj?.tiers)?chObj.tiers:[];
  const tier=tiers.find(t=>entry?.highestTierId&&t.id===entry.highestTierId)
   ||tiers.find(t=>entry?.highestTierName&&t.name===entry.highestTierName)
   ||null;
  const item=(tier?.collectibles||[]).find(c=>c&&c.type==='site_trophy')||null;
  return item?{...item,fxEnabled:true}:null;
 };
 const wallEntries=state.clearWalls.get(selCh.id)||[];
 const shownWall=state.wallExpanded?wallEntries:wallEntries.slice(0,5);
 const wallRowsHtml=!shownWall.length
  ?'<div class="ah-empty">暂无通关记录，成为首位登榜玩家吧。</div>'
  :`<div class="ah-wall-rows dc-fx-dense">${shownWall.map(e=>{
   const eq=e.equipped||{};
   const rankNum=Number(e.rank||1);
   const board=['none','silver','gold','platina','rainbow','kiwami'].includes(e.board)?e.board:'none';
   const avSrc=eq.avatar?.assetUrl||e.avatarUrl||'/asset/penguin';
   const avInner=`<img class="ah-wall-av" src="${hEsc(avSrc)}" alt="" loading="lazy">`;
   const avHtml=eq.avatar_frame&&typeof window.renderAvatarFrameHtml==='function'
    ?window.renderAvatarFrameHtml(avInner,eq.avatar_frame,{size:'sm',dense:true})
    :avInner;
   const tierTrophy=resolveWallTierTrophy(e,selCh);
   const tierTrophyHtml=tierTrophy&&typeof window.renderSiteTrophyHtml==='function'
    ?window.renderSiteTrophyHtml(tierTrophy,{compact:true,dense:true})
    :'';
   const badgeHtml=eq.profile_badge&&typeof window.renderProfileBadgeHtml==='function'
    ?window.renderProfileBadgeHtml(eq.profile_badge,{dense:true})
    :'';
   const tierCount=Number(e.clearedTierCount||1);
   const tierLabel=e.highestTierName||`${tierCount} 档`;
   const tierChipHtml=tierTrophyHtml
    ?`<span class="ah-wall-tier-chip" title="最高达成档位 · ${hEsc(tierLabel)}">${tierCount}档</span>`
    :'';
   const subSlotHtml=tierTrophyHtml
    ?`<div class="ah-wall-trophy" title="最高达成档位 · ${hEsc(tierLabel)}">${tierTrophyHtml}</div>`
    :`<span class="ah-wall-tier-pill" title="最高达成档位 · ${hEsc(tierLabel)}">${hEsc(tierLabel)}</span>`;
   return `<div class="ah-wall-row board-${board}${e.isMe?' is-me':''}" data-rank="${rankNum}">
    <span class="ah-wall-rank${rankNum<=3?' is-top-'+rankNum:''}">#${rankNum}</span>
    <div class="ah-wall-av-slot">${avHtml}</div>
    <div class="ah-wall-name"><b>${hEsc(e.displayName||'玩家')}</b>${badgeHtml}${e.isMe?'<span class="ah-wall-me">我</span>':''}${tierChipHtml}</div>
    <strong class="ah-wall-score-val">${e.bestScore!=null?Number(e.bestScore).toLocaleString('en-US'):'人工认证'}</strong>
    <div class="ah-wall-sub">
     ${subSlotHtml}
     <small class="ah-wall-time">${hEsc(fmtTime(e.bestUpdatedAt||e.firstClearAt))}</small>
    </div>
   </div>`;
  }).join('')}</div>`;

 return `<div class="ah-ch-wrap">
  ${courseNavHtml}
  <div class="ah-ch-layout" role="tabpanel" aria-labelledby="ahCourseTab-${hEsc(selCh.id)}">
   <div class="ah-ch-list">${cardHtml}</div>
   <aside class="ah-wall" aria-label="课题通关墙">
    <div class="ah-wall-head">
     <h3>通关墙</h3>
     <span class="ah-pill">${wallEntries.length} 人</span>
    </div>
    ${wallRowsHtml}
    ${wallEntries.length>5?`<button type="button" class="ah-btn" data-ah-wall-toggle>${state.wallExpanded?'收起榜单':'展开全部 ('+wallEntries.length+')'}</button>`:''}
   </aside>
  </div>
 </div>`;
}

function renderSeriesGrid(rows,key,readItem,renderCard,chips,empty){
 const groups=new Map();
 for(const row of rows){
  const item=readItem(row),id=item?.seriesId||'none';
  if(!groups.has(id))groups.set(id,{id,name:item?.seriesName||'未分系列',rows:[]});
  groups.get(id).rows.push(row);
 }
 if(!groups.has(state[key]))state[key]='';
 // Preserve shelf order within each series, with uncategorized items last.
 const ordered=[...groups.values()].sort((a,b)=>Number(a.id==='none')-Number(b.id==='none'));
 const show=ordered.some(g=>g.id!=='none');
 const picker=show?`<select aria-label="按系列筛选" class="ah-series-filter" data-ah-series="${key}">
   <option value="">全部系列</option>${ordered.map(g=>`<option value="${hEsc(g.id)}" ${state[key]===g.id?'selected':''}>${hEsc(g.name)}（${g.rows.length}）</option>`).join('')}
  </select>`:'';
 const cards=ordered.filter(g=>!state[key]||g.id===state[key]).map(g=>
  (show?`<h3 class="ah-series-title">${hEsc(g.name)}<span>${g.rows.length} 件</span></h3>`:'')+g.rows.map(renderCard).join('')
 ).join('');
 return `<div class="ah-series-tools"><div class="ah-chips">${chips}</div>${picker}</div>`+
  (cards?`<div class="ah-grid">${cards}</div>`:empty);
}

function renderShopView(){
 const filtered=state.shopListings.filter(l=>state.shopCat==='all'||l.item?.type===state.shopCat);
 const chips=Object.entries(TYPE_LABELS).map(([k,lbl])=>`<button type="button" class="ah-chip${state.shopCat===k?' is-active':''}" data-ah-shop-cat="${k}">${lbl}</button>`).join('');
 const grid=renderSeriesGrid(filtered,'shopSeries',l=>l.item,l=>{
   const it=l.item||{};
   const isTrying=state.tryOn[it.type]?.id===it.id;
   const soldOut=l.stock!=null&&Number(l.stock)<=0;
   const confirming=state.confirmBuyId===l.id;
   let cta='';
   if(l.owned)cta='<span class="ah-pill is-ok">已拥有</span>';
   else if(soldOut)cta='<span class="ah-pill">已售罄</span>';
   else if(confirming)cta=`<button type="button" class="ah-btn is-primary" data-ah-buy-confirm="${hEsc(l.id)}" ${state.buyingId===l.id?'disabled':''}>确认支付 ${Number(l.price)}</button>`;
   else cta=`<button type="button" class="ah-btn is-primary" data-ah-buy="${hEsc(l.id)}">${Number(l.price)} ${hEsc(state.currencyName)}</button>`;
   return `<article class="ah-item-card${isTrying?' is-trying':''}" data-ah-try="${hEsc(l.id)}">
    <div class="ah-item-stage">${renderItemStage(it)}</div>
    <div class="ah-item-info">
     <div class="ah-item-name" title="${hEsc(it.name)}">${hEsc(it.name)}</div>
     <div class="ah-item-desc" title="${hEsc(it.description||'')}">${hEsc(it.description||TYPE_LABELS[it.type]||'站内藏品')}</div>
    </div>
    <div class="ah-badges">
     <span class="ah-pill">${hEsc(RARITY_LABELS[it.rarity]||it.rarity||'普通')}</span>
     ${it.sourceTag==='challenge_exclusive'?'<span class="ah-pill is-exclusive">课题复刻</span>':''}
     ${l.stock!=null?`<span class="ah-pill">余 ${Number(l.stock)}</span>`:''}
    </div>
    <div class="ah-item-foot">
     <span class="ah-card-desc">点卡片试戴</span>
     ${cta}
    </div>
   </article>`;
  },chips,'<div class="ah-empty">该分类下暂无上架商品。</div>');
 return renderMiniPassportHtml(true)+grid;
}

function renderVaultView(){
 const filtered=state.vaultItems.filter(it=>state.vaultCat==='all'||it.type===state.vaultCat);
 const chips=Object.entries(TYPE_LABELS).map(([k,lbl])=>`<button type="button" class="ah-chip${state.vaultCat===k?' is-active':''}" data-ah-vault-cat="${k}">${lbl}</button>`).join('');
 const grid=renderSeriesGrid(filtered,'vaultSeries',it=>it,it=>{
   const eqSlot=state.equipped?.[it.type];
   const isEq=eqSlot?.id===it.id;
   const fxOn=isEq?eqSlot.fxEnabled!==false:true;
   const equippable=['site_trophy','avatar','avatar_frame','profile_badge'].includes(it.type);
   return `<article class="ah-item-card${isEq?' is-equipped':''}" data-ah-equip-card="${hEsc(it.id)}">
    <div class="ah-item-stage">${renderItemStage(it)}</div>
    <div class="ah-item-info">
     <div class="ah-item-name" title="${hEsc(it.name)}">${hEsc(it.name)}</div>
     <div class="ah-item-desc">${hEsc(SOURCE_LABELS[it.sourceTag]||TYPE_LABELS[it.type]||'收藏品')}</div>
    </div>
    <div class="ah-item-foot">
     ${equippable?`<button type="button" class="ah-btn${isEq?'':' is-primary'}" data-ah-equip="${hEsc(it.id)}" data-ah-slot="${hEsc(it.type)}">${isEq?'卸下':'一键装备'}</button>`:'<span class="ah-pill">收藏中</span>'}
     ${isEq&&it.fxPreset&&it.fxPreset!=='none'?`<button type="button" class="ah-btn" data-ah-fx-toggle="${hEsc(it.id)}" data-ah-slot="${hEsc(it.type)}">${fxOn?'关特效':'开特效'}</button>`:''}
    </div>
   </article>`;
  },chips,`<div class="ah-empty">${siteUser?'尚未解锁该分类藏品，去完成挑战课题或在商店兑换吧。':'请先登录账号查看你的站内收藏柜。'}</div>`);
 return renderMiniPassportHtml(false)+grid;
}

function renderDailyTasksView(){
 const dc=state.dailyCheckin||{dayKey:'',checkedIn:false,reward:null,checkedInAt:null};
 const coin=hEsc(state.currencyName),reward=Number(dc.reward||0),bonus=Number(dc.bonus||0),streak=Number(dc.streak||0);
 const got=`${reward}${bonus?` + 连签奖励 ${bonus}`:''} ${state.currencyName}`;
 const streakNote=!dc.streakDays?''
  :bonus?`已连续签到 ${streak} 天，连签奖励已到账。`
  :streak?`已连续签到 ${streak} 天，再签 ${dc.streakDays-streak%dc.streakDays} 天额外获得 ${dc.streakBonus} ${state.currencyName}。`
  :`每连续签到 ${dc.streakDays} 天，额外获得 ${dc.streakBonus} ${state.currencyName}。`;
 const range=dc.rewardMax?`${dc.rewardMin}～${dc.rewardMax} `:'';
 const loggedIn=Boolean(typeof siteUser!=='undefined'&&siteUser);
 const checkedIn=loggedIn&&Boolean(dc.checkedIn);
 const dayText=dc.dayKey?`北京时间 ${dc.dayKey} · 每日 00:00 刷新`:'按北京时间（UTC+8）每日 00:00 刷新';
 let actionHtml='';
 if(!loggedIn){
  actionHtml=`<div class="ah-daily-action">
   <span class="ah-pill">需要登录</span>
   <button type="button" class="ah-btn is-primary" data-ah-daily-login>登录后签到</button>
  </div>`;
 }else if(checkedIn){
  actionHtml=`<div class="ah-daily-action">
   <span class="ah-pill is-ok">今日已签到</span>
   <button type="button" class="ah-btn" disabled data-ah-daily-checkin-done>已签到</button>
  </div>`;
 }else{
  actionHtml=`<div class="ah-daily-action">
   <button type="button" class="ah-btn is-primary" data-ah-daily-checkin ${state.checkingIn?'disabled':''}>${state.checkingIn?'签到中…':'签到领'+coin}</button>
  </div>`;
 }
 const metaNote=!loggedIn
  ?'请先登录本站账号后领取每日签到奖励。'
  :checkedIn
  ?(dc.checkedInAt?`今日已于 ${fmtTime(dc.checkedInAt)} 签到，获得 ${got}，明天 00:00 后可再次签到。`:`今日已签到，获得 ${got}。`)
  :`每天可签到一次，随机获得 ${range}${state.currencyName}，立即到账。`;
 return `<section class="ah-daily-wrap" aria-label="每日任务">
  <div class="ah-daily-head">
   <h3>每日任务</h3>
   <span class="ah-card-desc">${hEsc(dayText)}</span>
  </div>
  <div class="ah-daily-list">
   <article class="ah-daily-card${checkedIn?' is-done':''}" data-ah-daily-card="daily_checkin">
    <div class="ah-daily-main">
     <span class="ah-daily-ico" aria-hidden="true">${CHECKIN_SVG}</span>
     <div class="ah-daily-info">
      <div class="ah-daily-title-row">
       <h4>每日签到</h4>
       <span class="ah-reward-chip is-coin">+${checkedIn?reward+bonus+' ':range}${coin}</span>
      </div>
      <p class="ah-card-desc">${hEsc(metaNote)}</p>
      ${streakNote?`<p class="ah-card-desc" data-ah-streak>${hEsc(streakNote)}</p>`:''}
     </div>
    </div>
    ${actionHtml}
   </article>
  </div>
 </section>`;
}

function render(){
 if(!state.host)return;
 const devTeamsOn=typeof isDevSite==='function'&&isDevSite();
 if(state.tab==='teams'&&!devTeamsOn)state.tab='challenges';
 const subtabs=[['challenges','挑战课题'],['shop','商店'],['vault','我的站内收藏品'],['daily','每日任务'],...(devTeamsOn?[['teams','小队']]:[])]
  .map(([k,lbl])=>`<button type="button" class="ah-subtab${state.tab===k?' is-active':''}" data-ah-tab="${k}" aria-pressed="${state.tab===k}">${lbl}</button>`).join('');
 const bodyHtml=state.tab==='teams'&&devTeamsOn
  ?'<div id="ahTeamsHost" class="ah-teams-host"><div class="ah-empty">正在加载小队模块…</div></div>'
  :state.loading&&!state.challenges.length&&!state.shopListings.length&&!state.dailyCheckin
  ?'<div class="ah-empty">正在读取活动与商店数据…</div>'
  :state.tab==='shop'?renderShopView():state.tab==='vault'?renderVaultView():state.tab==='daily'?renderDailyTasksView():renderChallengesView();

 state.host.innerHTML=`<div class="ah-shell">
  <header class="ah-topbar">
   <h2>活动与商店</h2>
   <nav class="ah-subtabs" aria-label="活动与商店栏目">${subtabs}</nav>
   <button type="button" class="ah-coin-pill" data-ah-open-ledger title="查看${hEsc(state.currencyName)}收支明细">
    ${COIN_SVG}
    <span class="ah-coin-name">${hEsc(state.currencyName)}</span>
    <b>${Number(state.balance||0).toLocaleString('en-US')}</b>
   </button>
  </header>
  ${state.refreshError?`<div class="ah-error-banner" role="alert"><span>${hEsc(state.refreshError)}</span><button type="button" class="ah-btn" data-ah-retry>重试</button></div>`:''}
  ${bodyHtml}
 </div>`;
 window.DeepRichText?.paint(state.host);
 bindEvents();
 if(state.tab==='challenges')revealSelectedCourseTab();
 if(state.tab==='teams'&&typeof window.ensureTeamsChunk==='function'){
  window.ensureTeamsChunk().then(()=>{
   const host=state.host?.querySelector('#ahTeamsHost');
   if(host&&state.tab==='teams')window.DeepChuniTeams?.mountHubView(host);
  }).catch(()=>{
   const host=state.host?.querySelector('#ahTeamsHost');
   if(host&&state.tab==='teams')host.innerHTML='<div class="ah-empty">小队模块加载失败，请刷新重试。</div>';
  });
 }
}

function openLedgerDialog(){
 if(typeof insightDialog!=='function')return;
 const dlg=insightDialog('activityLedgerDialog',state.currencyName+'收支明细');
 const body=dlg.querySelector('.insight-body');
 if(!siteUser){body.innerHTML='<p class="ah-empty">请先登录账号查看流水记录。</p>';return;}
 const rows=state.ledger||[];
 body.innerHTML=!rows.length
  ?'<p class="ah-empty">暂无收支记录。完成每日签到、挑战课题或商店兑换后将自动记录在此。</p>'
  :`<div class="ah-ledger-list">${rows.map(r=>`<div class="ah-ledger-row"><div><b>${hEsc(LEDGER_REASON_LABELS[r.reason]||r.reason||'流水')}</b><div class="ah-card-desc">${hEsc(fmtTime(r.createdAt))}</div></div><span class="ah-ledger-delta ${r.delta>=0?'is-pos':'is-neg'}">${r.delta>=0?'+':''}${Number(r.delta)}</span></div>`).join('')}</div>`;
}

const blobToBase64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||'').split(',')[1]||'');r.onerror=()=>rej(new Error('读取失败'));r.readAsDataURL(blob);});
async function encodeCanvas(cv,q){
 const t=(m,qq)=>new Promise(r=>cv.toBlob(b=>r(b),m,qq));
 let b=await t('image/webp',q);
 if(!b||b.type!=='image/webp')b=await t('image/jpeg',q);
 return b||await t('image/png');
}
async function compressProof(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('仅支持 JPG / PNG / WebP 截图');
 if(file.size>10*1024*1024)throw new Error('原始图片须小于 10MB');
 const url=URL.createObjectURL(file);
 try{
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('无法读取图片'));i.src=url;});
  const s=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight));
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.naturalWidth*s));cv.height=Math.max(1,Math.round(img.naturalHeight*s));
  cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
  let full=null;for(const q of [0.86,0.74,0.58]){full=await encodeCanvas(cv,q);if(full&&full.size<=2*1024*1024)break;}
  const th=document.createElement('canvas'),ts=Math.min(1,480/Math.max(cv.width,cv.height));
  th.width=Math.max(1,Math.round(cv.width*ts));th.height=Math.max(1,Math.round(cv.height*ts));
  th.getContext('2d').drawImage(cv,0,0,th.width,th.height);
  const thumb=await encodeCanvas(th,0.78);
  return {payload:{data:await blobToBase64(full),mime:full.type,thumbnail:await blobToBase64(thumb),thumbMime:thumb.type,sourceSize:file.size},previewUrl:URL.createObjectURL(thumb)};
 }finally{URL.revokeObjectURL(url);}
}

function openProofDialog(ch){
 if(!siteUser){typeof toast==='function'&&toast('请先登录后再上传游玩截图');return;}
 if(typeof insightDialog!=='function')return;
 const dlg=insightDialog('activityProofDialog','上传游玩截图 · '+ch.title);
 const body=dlg.querySelector('.insight-body');
 const uploads=[];
 const tierOpts=(ch.tiers||[]).map(t=>`<option value="${hEsc(t.id)}">${hEsc(t.name)}（${hEsc(tierCondText(t,ch.songs))}）</option>`).join('');
 body.innerHTML=`<form class="ah-upload-form" id="ahProofForm">
  <label>申请的档位（高档通过后，低档一起算完成）<select class="select" id="ahProofTier">${tierOpts}</select></label>
  <label>上传游玩结算截图（最多 3 张）<input type="file" id="ahProofFile" accept="image/jpeg,image/png,image/webp" multiple></label>
  <div class="ah-upload-thumbs" id="ahProofThumbs"></div>
  <label>补充说明（可选）<input type="text" id="ahProofNote" maxlength="200" placeholder="例如：落雪未拉到 Recent，附 3 连打结算图"></label>
  <p class="note" id="ahProofStatus" role="status"></p>
  <button type="submit" class="ah-btn is-primary" id="ahProofSubmit">提交人工审核</button>
 </form>`;
 const thumbsEl=body.querySelector('#ahProofThumbs');
 const statusEl=body.querySelector('#ahProofStatus');
 const renderThumbs=()=>{
  thumbsEl.innerHTML=uploads.map((u,i)=>`<div class="ah-upload-thumb"><img src="${hEsc(u.previewUrl)}" alt=""><button type="button" data-rm="${i}" aria-label="移除">×</button></div>`).join('');
  thumbsEl.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{uploads.splice(Number(b.dataset.rm),1);renderThumbs();}));
 };
 body.querySelector('#ahProofFile').addEventListener('change',async e=>{
  const files=[...(e.target.files||[])].slice(0,3-uploads.length);
  e.target.value='';
  for(const f of files){
   statusEl.textContent='正在压缩并上传截图…';
   try{
    const {payload,previewUrl}=await compressProof(f);
    const up=await fetchJson('/api/challenges/proof-image','POST',payload);
    uploads.push({id:up.id,previewUrl});
    renderThumbs();
    statusEl.textContent=`已上传 ${uploads.length} / 3 张截图`;
   }catch(err){statusEl.textContent=err.message;}
  }
 });
 body.querySelector('#ahProofForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!uploads.length){statusEl.textContent='请至少上传 1 张游玩截图';return;}
  const btn=body.querySelector('#ahProofSubmit');
  btn.disabled=true;statusEl.textContent='正在提交审核…';
  try{
   await fetchJson('/api/challenges/'+encodeURIComponent(ch.id)+'/submissions','POST',{
    targetTierId:body.querySelector('#ahProofTier').value,
    note:body.querySelector('#ahProofNote').value.trim(),
    imageIds:uploads.map(u=>u.id)
   });
   dlg.close();
   typeof toast==='function'&&toast('截图已提交，等待审核');
   refresh();
  }catch(err){statusEl.textContent=err.message;btn.disabled=false;}
 });
}

function bindEvents(){
 if(!state.host)return;
 state.host.querySelectorAll('[data-ah-tab]').forEach(b=>b.addEventListener('click',()=>{
  state.tab=b.dataset.ahTab;
  state.confirmBuyId=null;
  render();
 }));
 state.host.querySelectorAll('[data-ah-open-ledger]').forEach(b=>b.addEventListener('click',openLedgerDialog));
 state.host.querySelectorAll('[data-ah-course]').forEach(b=>b.addEventListener('click',()=>{
  const nextId=b.dataset.ahCourse;
  if(!nextId||nextId===state.selectedChallengeId)return;
  state.selectedChallengeId=nextId;
  state.wallExpanded=false;
  render();
  loadClearWall(nextId);
 }));
 const courseNav=state.host.querySelector('.ah-course-nav');
 if(courseNav){
  courseNav.addEventListener('keydown',e=>{
   const tabs=[...courseNav.querySelectorAll('[role="tab"]')];
   if(tabs.length<2)return;
   const idx=tabs.indexOf(document.activeElement);
   if(idx<0)return;
   let nextIdx=-1;
   if(e.key==='ArrowRight')nextIdx=(idx+1)%tabs.length;
   else if(e.key==='ArrowLeft')nextIdx=(idx-1+tabs.length)%tabs.length;
   else if(e.key==='Home')nextIdx=0;
   else if(e.key==='End')nextIdx=tabs.length-1;
   if(nextIdx>=0){
    e.preventDefault();
    tabs[nextIdx].focus();
   }
  });
 }
 state.host.querySelectorAll('[data-ah-wall]').forEach(b=>b.addEventListener('click',()=>{
  state.selectedChallengeId=b.dataset.ahWall;
  state.wallExpanded=false;
  render();
  loadClearWall(state.selectedChallengeId);
 }));
 state.host.querySelectorAll('[data-ah-wall-toggle]').forEach(b=>b.addEventListener('click',()=>{
  state.wallExpanded=!state.wallExpanded;
  render();
 }));
 state.host.querySelectorAll('[data-ah-proof]').forEach(b=>b.addEventListener('click',()=>{
  if(b.disabled)return;
  const ch=state.challenges.find(c=>c.id===b.dataset.ahProof);
  if(ch&&challengeAvailability(ch).open)openProofDialog(ch);
 }));
 state.host.querySelectorAll('[data-ah-retry]').forEach(b=>b.addEventListener('click',()=>refresh()));
 state.host.querySelectorAll('[data-ah-shop-cat]').forEach(b=>b.addEventListener('click',()=>{
  state.shopCat=b.dataset.ahShopCat;state.confirmBuyId=null;render();
 }));
 const series=state.host.querySelector('[data-ah-series]');
 if(series)series.onchange=()=>{
  const key=state.tab==='shop'?'shopSeries':'vaultSeries';
  state[key]=series.value;state.confirmBuyId=null;render();
 };
 state.host.querySelectorAll('[data-ah-vault-cat]').forEach(b=>b.addEventListener('click',()=>{
  state.vaultCat=b.dataset.ahVaultCat;render();
 }));
 const fxToggle=state.host.querySelector('#ahTryOnFxToggle');
 if(fxToggle)fxToggle.addEventListener('change',()=>{state.tryOnFx=fxToggle.checked;render();});
 state.host.querySelectorAll('[data-ah-reset-tryon]').forEach(b=>b.addEventListener('click',()=>{
  state.tryOn={};render();
 }));
 state.host.querySelectorAll('[data-ah-try]').forEach(card=>card.addEventListener('click',e=>{
  if(e.target.closest('button'))return;
  const listing=state.shopListings.find(l=>l.id===card.dataset.ahTry);
  if(listing?.item){state.tryOn[listing.item.type]=listing.item;render();}
 }));
 state.host.querySelectorAll('[data-ah-buy]').forEach(b=>b.addEventListener('click',e=>{
  e.stopPropagation();
  if(!siteUser){typeof toast==='function'&&toast('请先登录后再兑换商品');return;}
  state.confirmBuyId=b.dataset.ahBuy;
  render();
 }));
 state.host.querySelectorAll('[data-ah-buy-confirm]').forEach(b=>b.addEventListener('click',async e=>{
  e.stopPropagation();
  const id=b.dataset.ahBuyConfirm;
  if(state.buyingId)return;
  state.buyingId=id;
  render();
  try{
   const res=await fetchJson('/api/shop/buy','POST',{listingId:id,requestKey:(crypto?.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random())});
   state.balance=res.balance;
   if(typeof session79!=='undefined'&&session79?.devEconomy)session79.devEconomy.balance=res.balance;
   state.confirmBuyId=null;
   typeof toast==='function'&&toast(`兑换成功：${res.item?.name||'收藏品'}！已放入「我的站内收藏品」`);
   await refresh();
  }catch(err){
   typeof toast==='function'&&toast(err.message||'购买失败');
  }finally{
   state.buyingId=null;
   render();
  }
 }));
 state.host.querySelectorAll('[data-ah-equip]').forEach(b=>b.addEventListener('click',async e=>{
  e.stopPropagation();
  const id=b.dataset.ahEquip,slot=b.dataset.ahSlot;
  const isEq=state.equipped?.[slot]?.id===id;
  b.disabled=true;
  try{
   const res=await fetchJson('/api/collectibles/equip','POST',{slot,itemId:isEq?null:id,fxEnabled:true});
   state.equipped=res.equipped||{};
   window.DeepChuniRefreshEquipped?.(state.equipped);
   typeof toast==='function'&&toast(isEq?'已卸下装扮':'已装备至个人主页与榜单');
   render();
  }catch(err){typeof toast==='function'&&toast(err.message||'操作失败');b.disabled=false;}
 }));
 state.host.querySelectorAll('[data-ah-fx-toggle]').forEach(b=>b.addEventListener('click',async e=>{
  e.stopPropagation();
  const id=b.dataset.ahFxToggle,slot=b.dataset.ahSlot;
  const nextFx=state.equipped?.[slot]?.fxEnabled===false;
  b.disabled=true;
  try{
   const res=await fetchJson('/api/collectibles/equip','POST',{slot,itemId:id,fxEnabled:nextFx});
   state.equipped=res.equipped||{};
   window.DeepChuniRefreshEquipped?.(state.equipped);
   render();
  }catch(err){typeof toast==='function'&&toast(err.message||'切换失败');b.disabled=false;}
 }));
 state.host.querySelectorAll('[data-ah-daily-login]').forEach(b=>b.addEventListener('click',()=>{
  if(typeof renderAccountCenter==='function')renderAccountCenter();
  if(typeof show==='function')show('siteAccountDialog');
 }));
 state.host.querySelectorAll('[data-ah-daily-checkin]').forEach(b=>b.addEventListener('click',async()=>{
  if(state.checkingIn)return;
  if(typeof siteUser==='undefined'||!siteUser){
   typeof toast==='function'&&toast('请先登录后再签到');
   return;
  }
  state.checkingIn=true;
  render();
  try{
   const res=await fetchJson('/api/collectibles/daily-checkin','POST',{});
   state.balance=Number(res.balance??state.balance);
   if(res.currencyName)state.currencyName=res.currencyName;
   if(typeof session79!=='undefined'&&session79){
    session79.devEconomy={...(session79.devEconomy||{}),balance:state.balance,currencyName:state.currencyName};
   }
   state.dailyCheckin=res;
   if(res.claimed&&res.awarded>0){
    state.ledger=[...(res.bonus?[{id:'streak-'+res.dayKey,delta:res.bonus,reason:'daily_streak',refId:res.dayKey,createdAt:res.checkedInAt}]:[]),{id:'checkin-'+res.dayKey,delta:res.awarded,reason:'daily_checkin',refId:res.dayKey,createdAt:res.checkedInAt||Date.now()},...(state.ledger||[])];
    typeof toast==='function'&&toast(res.bonus?`连续签到 ${res.streak} 天！获得 ${res.awarded+res.bonus} ${state.currencyName}，含连签奖励 ${res.bonus}`:`签到成功，获得 ${res.awarded} ${state.currencyName} · ${res.luck}`);
   }else{
    typeof toast==='function'&&toast(`今日已签到，获得过 ${res.reward+res.bonus} ${state.currencyName}`);
   }
  }catch(err){
   typeof toast==='function'&&toast(err.message||'签到失败，请稍后重试');
  }finally{
   state.checkingIn=false;
   render();
  }
 }));
}

async function refresh(){
 const curUid=(typeof siteUser!=='undefined'&&siteUser?.id)||null;
 if(state.accountUid!==curUid){
  state.accountUid=curUid;
  state.shopSeries=state.vaultSeries='';
  state.balance=0;
  state.vaultItems=[];
  state.equipped={};
  state.ledger=[];
  state.dailyCheckin=null;
  state.tryOn={};
  state.confirmBuyId=null;
 }
 state.loading=true;
 state.refreshError='';
 state.clearWallRequested.clear();
 render();
 try{
  const [chRes,shopRes,meRes]=await Promise.allSettled([
   fetchJson('/api/challenges'),
   fetchJson('/api/shop'),
   fetchJson('/api/collectibles/me')
  ]);
  const errs=[];
  if(chRes.status==='fulfilled'&&chRes.value){
   state.challenges=chRes.value.challenges||[];
   if(chRes.value.summary&&typeof window.__updateHomeChallengeBadge==='function'){
    window.__updateHomeChallengeBadge(chRes.value.summary,state.challenges);
   }
   if(chRes.value.currencyName)state.currencyName=chRes.value.currencyName;
   if(chRes.value.balance!=null)state.balance=Number(chRes.value.balance)||0;
  }else if(chRes.status==='rejected')errs.push('课题数据加载失败');
  if(shopRes.status==='fulfilled'&&shopRes.value){
   state.shopListings=shopRes.value.listings||[];
   if(shopRes.value.currencyName)state.currencyName=shopRes.value.currencyName;
   if(shopRes.value.balance!=null)state.balance=Number(shopRes.value.balance)||0;
  }else if(shopRes.status==='rejected')errs.push('商店数据加载失败');
  if(meRes.status==='fulfilled'&&meRes.value){
   state.vaultItems=meRes.value.items||[];
   state.equipped=meRes.value.equipped||{};
   state.ledger=meRes.value.ledger||[];
   if(meRes.value.dailyCheckin)state.dailyCheckin=meRes.value.dailyCheckin;
   if(meRes.value.currencyName)state.currencyName=meRes.value.currencyName;
   if(meRes.value.balance!=null)state.balance=Number(meRes.value.balance)||0;
   if(typeof session79!=='undefined'&&session79&&curUid){
    session79.devEconomy={...(session79.devEconomy||{}),balance:state.balance,currencyName:state.currencyName,equipped:state.equipped};
   }
   window.DeepChuniRefreshEquipped?.(state.equipped);
  }else if(meRes.status==='rejected')errs.push('收藏数据加载失败');
  if(errs.length)state.refreshError=errs.join(' · ')+'，请稍后重试';
  if(state.selectedChallengeId)loadClearWall(state.selectedChallengeId);
 }finally{
  state.loading=false;
  render();
 }
}

window.DeepChuniActivityHub={
 mount(container,subTab){
  state.host=container;
  if(subTab&&['challenges','shop','vault','daily','teams'].includes(subTab))state.tab=subTab;
  render();
  return refresh();
 },
 openTab(subTab){
  if(['challenges','shop','vault','daily','teams'].includes(subTab))state.tab=subTab;
  render();
 },
 openChallenge(id){
  state.tab='challenges';
  state.selectedChallengeId=id;
  state.wallExpanded=false;
  render();
  loadClearWall(id);
 },
 refresh
};
})();
