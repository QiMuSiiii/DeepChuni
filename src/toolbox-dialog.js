// 「工具箱」工作台弹窗：按需分包 toolbox，点击「工具箱」或「＋」时加载，不占首屏 /app.js 预算。
(function(){
const TOOLBOX_CATEGORIES=[
 {id:'push',label:'推分与规划',short:'推分'},
 {id:'practice',label:'抽曲与谱面',short:'抽曲与谱面'},
 {id:'export',label:'分表与导图',short:'分表与导图'},
 {id:'archive',label:'资料与装扮',short:'资料与装扮'},
 {id:'social',label:'查分与社区',short:'查分与社区'}
];
const TOOLBOX_META={
 handcam:{cat:'export',order:6.5,kw:'手元 视频 封面 制作 截帧 立绘 曲绘 导图 cover'},
 'annual-report':{cat:'export',order:7,kw:'年报 年度报告 年度总结 回顾 海报 导图 2025 2026'},
 challenges:{cat:'practice',order:2.5,kw:'挑战 课题 recent 连续 奖励 截图 人工 审核 活动'},
 rating:{cat:'push',order:1,kw:'b30 n20 b50 rt 推分 推荐 收益'},
 op:{cat:'push',order:2,kw:'overpower 超越之力 sss aj 达成率 推分'},
 todo:{cat:'push',order:3,kw:'todo 清单 目标 计划 待办'},
 sandbox:{cat:'push',order:4,kw:'b30 n20 b50 试算 模拟 门槛 沙盘'},
 growth:{cat:'push',order:5,kw:'战报 出勤 快照 曲线 历史 进度'},
 versions:{cat:'push',order:6,kw:'升降 改定数 版本 对比 影响'},
 random:{cat:'practice',order:1,kw:'抽歌 随选 roll 练习 出勤'},
 courses:{cat:'practice',order:2,kw:'course 段位 课题 认定 考核'},
 courseRandom:{cat:'practice',order:3,kw:'course 段位 随机 抽曲 挑战'},
 'chart-viewer':{cat:'practice',order:4,kw:'sdvx 谱面 预览 座学 双指 缩放'},
 'motion-labels':{cat:'practice',order:4.5,kw:'谱面标记 手法 指法 标注 左右手 小节 motion'},
 bingo:{cat:'practice',order:5,kw:'bingo 九宫格 连线 出勤 挑战'},
 'guess-hub':{cat:'practice',order:6,kw:'wordle chartle 猜歌 看谱 曲绘 开字母 娱乐'},
 'mixed-b50':{cat:'export',order:1,kw:'b30 n20 混合 拟合 组合 筛选 分表'},
 'b50-export':{cat:'export',order:2,kw:'b30 n20 b50 混合 拟合 导图 图片 生成 分表 成绩分表'},
 scores:{cat:'export',order:3,kw:'定数表 等级 定数范围 分数 列表 成绩 叠加 不分组 导图 图片'},
 'op-report':{cat:'export',order:5,kw:'overpower 分类 长图 进度 导图'},
 tierlist:{cat:'export',order:6,kw:'梯度表 tiermaker 排行 评级 导图 夯 人上人 拉完了'},
 maps:{cat:'archive',order:1,kw:'跑图 解禁 区域 奖励 课题曲'},
 trophyGuide158:{cat:'archive',order:2,kw:'title 牌子 获取 条件 图鉴'},
 songIntel158:{cat:'archive',order:3,kw:'曲库 百科 背景 别名 解禁'},
 storyArchive:{cat:'archive',order:4,kw:'剧情 传记 世界观 小说 档案'},
 penguinDressup:{cat:'archive',order:5,kw:'avatar 换装 衣服 配饰 造型'},
 share:{cat:'archive',order:6,kw:'资料卡 卡片 签名 立绘 分享'},
 lookup:{cat:'social',order:1,kw:'lxns 落雪 好友码 查别人 公开'},
 teams:{cat:'social',order:1.5,kw:'team 小队 队伍 战队 队内课题 留言板 打卡 排行'},
 rivals199:{cat:'social',order:2,kw:'pk 1v1 踩头 对决 比较 散点 复仇 胜负'},
 showcase199:{cat:'social',order:3,kw:'主页 代表作 分享 个人页'},
 'qq-bot':{cat:'social',order:4,kw:'bot 大肥鹅 群 关联 绑定'},
 'cmd-guide':{cat:'social',order:5,kw:'help 帮助 命令 语法 机器人'},
 feedback:{cat:'social',order:6,kw:'wish 反馈 建议 报错 留言 社区'}
};
const TOOLBOX_ICON_SHAPES={
 handcam:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>',
 'annual-report':'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v4h8V3M8 16v-3M12 16v-6M16 16v-4M8 19h8"/>',
 challenges:'<path d="M6 3v18"/><path d="M6 4h11l-2.4 4.2L17 12.5H6"/>',
 rating:'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
 op:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
 todo:'<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3.5 6 1.6 1.6L7.8 5M3.5 12l1.6 1.6L7.8 11"/><circle cx="5.4" cy="18" r="1.4"/>',
 sandbox:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
 growth:'<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
 versions:'<path d="m8 7 4-4 4 4M12 3v18M8 17l4 4 4-4"/>',
 random:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
 courses:'<path d="M12 3 4.5 6v5.5c0 4.8 3.2 8.7 7.5 9.8 4.3-1.1 7.5-5 7.5-9.8V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
 courseRandom:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 'chart-viewer':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M5.2 9h2.2M10.9 13.5h2.2M16.6 8h2.2M10.9 7.5h2.2"/>',
 'motion-labels':'<path d="M12 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5M6 9h4M6 13h2M19 3l2 2-10 10-3 1 1-3z"/>',
 bingo:'<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
 'guess-hub':'<rect x="2.5" y="6.5" width="19" height="11" rx="4"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="15" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="17.6" cy="13" r="1.1" fill="currentColor" stroke="none"/>',
 'mixed-b50':'<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M14 17h6M17 14v6"/>',
 'b50-export':'<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/>',
 scores:'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9h17M3.5 14.5h17M9.5 9v11.5"/>',
 'op-report':'<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
 tierlist:'<path d="M4 6.5h3M10 6.5h10M4 12h3M10 12h8M4 17.5h3M10 17.5h6"/>',
 maps:'<path d="m3 6 6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5V6Z"/><path d="M9 3.5V18M15 6v14.5"/>',
 trophyGuide158:'<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a2 2 0 0 0 0 4H7M17 6h2.5a2 2 0 0 1 0 4H17M12 13v4M8.5 20h7"/>',
 songIntel158:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.3"/>',
 storyArchive:'<path d="M2.5 5.5c2.5-1 5.5-1 9.5 1 4-2 7-2 9.5-1v13c-2.5-1-5.5-1-9.5 1-4-2-7-2-9.5-1v-13Z"/><path d="M12 6.5v13"/>',
 penguinDressup:'<path d="M12 6a2 2 0 1 1 2-2c0 1.3-2 1.7-2 3l8.5 5.5a1.5 1.5 0 0 1-.8 2.8H4.3a1.5 1.5 0 0 1-.8-2.8L12 7"/>',
 share:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5.5 16c.7-1.5 1.8-2.2 3-2.2s2.3.7 3 2.2M14 9.5h4.5M14 13h3.5"/>',
 lookup:'<circle cx="10" cy="8.5" r="3.5"/><path d="M4 19c1.2-3 3.4-4.5 6-4.5"/><circle cx="17.5" cy="16.5" r="2.5"/><path d="m19.5 18.5 2 2"/>',
 teams:'<path d="M12 2.8 19 6v5.2c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3.2Z"/><path d="M12 7.5 15 11.2 12 15 9 11.2 12 7.5Z"/>',
 rivals199:'<path d="M4 19 19 4M14 4h5v5M4 5l6 6M14 14l6 6M15 20h5v-5"/>',
 showcase199:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="m12 8.2 1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4L12 8.2Z"/>',
 'qq-bot':'<rect x="4" y="6" width="16" height="12" rx="3"/><path d="M12 3v3M9 11.5v1M15 11.5v1M9.5 15h5"/>',
 'cmd-guide':'<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7.5 9.5 3 2.5-3 2.5M12.5 14.5h4"/>',
 feedback:'<path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H8.5L4 21v-3.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5Z"/>',
 _default:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6M12 9v6"/>'
};
// Tools that leave the toolbox for a page/route close it; every other tool opens its own dialog stacked
// on top, so closing that dialog lands back in the toolbox instead of dropping the user to the page.
const TOOLBOX_NAV_TOOLS=new Set(['mixed-b50','guess-hub','qq-bot','cmd-guide','challenges','teams']);

function toolboxIconSvg(id){
 return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(TOOLBOX_ICON_SHAPES[id]||TOOLBOX_ICON_SHAPES._default)+'</svg>';
}
function toolboxMetaFor(item){
 return TOOLBOX_META[item?.id]||{cat:'social',order:900,kw:''};
}
function orderedToolboxItems(){
 const catRank=new Map(TOOLBOX_CATEGORIES.map((c,i)=>[c.id,i]));
 return visibleHomeTools().map((t,idx)=>({t,idx,m:toolboxMetaFor(t)})).sort((a,b)=>{
  const ca=catRank.get(a.m.cat)??99,cb=catRank.get(b.m.cat)??99;
  return (ca-cb)||(a.m.order-b.m.order)||(a.idx-b.idx);
 }).map(x=>x.t);
}
function toolboxPendingTodoCount(){
 const n=globalThis.DeepChuni105?.getPendingTodoCount?.();
 return Number.isInteger(n)&&n>0?n:0;
}
function bindToolboxPendingGuards(d){
 if(!d||d.dataset.toolboxGuardBound)return;
 d.dataset.toolboxGuardBound='1';
 d.addEventListener('cancel',e=>{
  if(typeof d.__pendingToolCancel==='function'){
   e.preventDefault();
   d.__pendingToolCancel();
  }
 });
 d.addEventListener('close',()=>{
  if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 });
 document.addEventListener('close',e=>{
  if(d.open&&e.target&&e.target!==d&&e.target.tagName==='DIALOG'&&typeof d.__refreshToolboxGrid==='function'){
   d.__refreshToolboxGrid();
  }
 },true);
 d.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   const tag=e.target?.tagName;
   if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
   const inp=d.querySelector('#toolboxSearchInput');
   if(inp){e.preventDefault();inp.focus();}
  }
 });
}
function runToolboxTool(d,id,btn){
 if(TOOLBOX_NAV_TOOLS.has(id)){if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();d.close();runHomeTool(id);return;}
 if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 const before=new Set(document.querySelectorAll('dialog[open]'));
 const opened=()=>[...document.querySelectorAll('dialog[open]')].some(x=>x!==d&&!before.has(x));
 const guard={cancelled:false};
 globalThis.__dcLazyToolGuard198=guard;
 let ret;
 try{ret=runHomeTool(id);}finally{globalThis.__dcLazyToolGuard198=null;}
 if(opened())return;
 if(ret&&typeof ret.then==='function'){
  let done=false,badge=null;
  if(btn){
   btn.disabled=true;
   btn.setAttribute('aria-busy','true');
   const head=btn.querySelector('.toolbox-item-head');
   if(head){badge=document.createElement('span');badge.className='toolbox-loading-badge';badge.textContent='加载中…';head.append(badge);}
  }
  const finish=()=>{
   if(done)return;
   done=true;
   if(d.__pendingToolCancel===cancelPending)d.__pendingToolCancel=null;
   if(d.__onChildDialogOpen===finish)d.__onChildDialogOpen=null;
   if(btn){btn.disabled=false;btn.removeAttribute('aria-busy');}
   if(badge)badge.remove();
  };
  const cancelPending=()=>{
   guard.cancelled=true;
   finish();
  };
  d.__pendingToolCancel=cancelPending;
  d.__onChildDialogOpen=finish;
  ret.then(()=>{finish();},err=>{
   const wasCancelled=guard.cancelled;
   finish();
   if(!wasCancelled){
    const msg=typeof friendlyErrorMessage==='function'?friendlyErrorMessage(err,'工具模块加载失败，请检查网络后重试'):'工具模块加载失败，请检查网络后重试';
    toast(msg);
   }
  });
 }
}
function openToolboxDialogImpl(editShortcuts=false){
 const wantEditShortcuts=editShortcuts===true;
 const d=insightDialog('toolboxDialog','工具箱'),body=d.querySelector('.insight-body');
 d.classList.add('toolbox-dialog');
 body.classList.add('toolbox-body');
 bindToolboxPendingGuards(d);
 if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 let activeCat='all',searchQuery='';
 const normQ=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
 const matchTool=(t,qTokens)=>{
  const meta=toolboxMetaFor(t);
  if(activeCat!=='all'&&meta.cat!==activeCat)return false;
  if(!qTokens.length)return true;
  const hay=normQ(`${t.label} ${t.shortLabel} ${t.desc} ${meta.kw||''}`);
  const hayCompact=hay.replace(/\s+/g,'');
  return qTokens.every(tok=>hay.includes(tok)||hayCompact.includes(tok));
 };
 body.innerHTML=`
  <div class="toolbox-toolbar">
   <div class="toolbox-cats" role="tablist" aria-label="工具分类">
    <button type="button" class="toolbox-cat-pill is-active" role="tab" aria-selected="true" data-toolbox-cat="all">全部</button>
    ${TOOLBOX_CATEGORIES.map(c=>`<button type="button" class="toolbox-cat-pill" role="tab" aria-selected="false" data-toolbox-cat="${c.id}">${esc(c.short)}</button>`).join('')}
   </div>
   <div class="toolbox-search-wrap">
    <svg class="toolbox-search-ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>
    <input type="search" id="toolboxSearchInput" class="toolbox-search-input" placeholder="搜索工具或关键词…" aria-label="搜索工具" autocomplete="off">
   </div>
  </div>
  <div class="toolbox-scroll"></div>
  <div class="toolbox-custom-panel${wantEditShortcuts?' is-editing':''}">
   <div class="toolbox-custom-head"><strong>自定义首页快捷 3 项</strong><button type="button" class="btn small" id="resetHomeShortcuts">恢复默认</button></div>
   <div class="toolbox-slot-grid"></div>
  </div>`;
 const scrollHost=body.querySelector('.toolbox-scroll');
 const slotGrid=body.querySelector('.toolbox-slot-grid');
 const searchInput=body.querySelector('#toolboxSearchInput');
 const catBtns=[...body.querySelectorAll('[data-toolbox-cat]')];
 const renderSlots=()=>{
  const pinned=getHomeShortcuts();
  const sorted=orderedToolboxItems();
  const slotOptions=(selectedId)=>TOOLBOX_CATEGORIES.map(cat=>{
   const groupItems=sorted.filter(t=>toolboxMetaFor(t).cat===cat.id);
   if(!groupItems.length)return '';
   return `<optgroup label="${esc(cat.label)}">${groupItems.map(t=>`<option value="${t.id}"${t.id===selectedId?' selected':''}>${esc(t.shortLabel)}</option>`).join('')}</optgroup>`;
  }).join('');
  slotGrid.innerHTML=[0,1,2].map(idx=>`<div class="toolbox-slot-field"><span id="toolboxSlotLbl${idx}">第 ${idx+1} 位</span><select class="toolbox-slot-select" data-slot-index="${idx}" aria-labelledby="toolboxSlotLbl${idx}">${slotOptions(pinned[idx])}</select></div>`).join('');
  slotGrid.querySelectorAll('.toolbox-slot-select').forEach(sel=>{
   sel.onchange=()=>{
    const idx=Number(sel.dataset.slotIndex),nextVal=sel.value;
    const cur=getHomeShortcuts(),prevVal=cur[idx],otherIdx=cur.indexOf(nextVal);
    if(otherIdx!==-1&&otherIdx!==idx)cur[otherIdx]=prevVal;
    cur[idx]=nextVal;
    setHomeShortcuts(cur);
    renderSlots();
    renderGrid();
   };
  });
 };
 const renderGrid=()=>{
  const pinned=getHomeShortcuts();
  const sorted=orderedToolboxItems();
  const qTokens=normQ(searchQuery).split(/\s+/).filter(Boolean);
  const matched=sorted.filter(t=>matchTool(t,qTokens));
  const pendingTodos=toolboxPendingTodoCount();
  catBtns.forEach(b=>{
   const on=b.dataset.toolboxCat===activeCat;
   b.classList.toggle('is-active',on);
   b.setAttribute('aria-selected',String(on));
  });
  if(!matched.length){
   scrollHost.innerHTML=`<div class="toolbox-empty" role="status"><span>未找到匹配的工具</span><button type="button" class="btn small" id="toolboxResetFilter">显示全部工具</button></div>`;
   const clr=scrollHost.querySelector('#toolboxResetFilter');
   if(clr)clr.onclick=()=>{activeCat='all';searchQuery='';searchInput.value='';renderGrid();searchInput.focus();};
   return;
  }
  const showSectionHeads=activeCat==='all';
  const chunks=[];
  for(const cat of TOOLBOX_CATEGORIES){
   const items=matched.filter(t=>toolboxMetaFor(t).cat===cat.id);
   if(!items.length)continue;
   if(showSectionHeads)chunks.push(`<div class="toolbox-section-head" data-toolbox-section="${cat.id}"><span class="toolbox-section-title">${esc(cat.label)}</span></div>`);
   for(const t of items){
    const slotIdx=pinned.indexOf(t.id);
    const isNav=TOOLBOX_NAV_TOOLS.has(t.id);
    const todoBadge=t.id==='todo'&&pendingTodos>0?`<span class="toolbox-todo-badge" data-toolbox-todo-count>${pendingTodos} 待打</span>`:'';
    const pinBadge=slotIdx>=0?`<span class="toolbox-pin-badge">快捷 ${slotIdx+1}</span>`:(isNav?'<span class="toolbox-nav-hint" aria-hidden="true">↗</span>':'');
    const tipAttr=t.desc?` title="${esc(t.desc)}"`:'';
    chunks.push(`<button type="button" class="btn toolbox-item${slotIdx>=0?' pinned':''}" data-toolbox-id="${t.id}" data-toolbox-cat="${cat.id}"${tipAttr}><span class="toolbox-item-head"><span class="toolbox-item-ico" aria-hidden="true">${toolboxIconSvg(t.id)}</span><strong>${t.icon?t.icon+' ':''}${esc(t.label)}</strong>${todoBadge}${pinBadge}</span></button>`);
   }
  }
  scrollHost.innerHTML=`<div class="toolbox-grid">${chunks.join('')}</div>`;
  scrollHost.querySelectorAll('[data-toolbox-id]').forEach(btn=>{
   btn.onclick=()=>runToolboxTool(d,btn.dataset.toolboxId,btn);
  });
 };
 catBtns.forEach(btn=>{
  btn.onclick=()=>{
   activeCat=btn.dataset.toolboxCat||'all';
   scrollHost.scrollTop=0;
   renderGrid();
  };
 });
 searchInput.oninput=()=>{
  searchQuery=searchInput.value||'';
  scrollHost.scrollTop=0;
  renderGrid();
 };
 const resetBtn=body.querySelector('#resetHomeShortcuts');
 if(resetBtn)resetBtn.onclick=()=>{setHomeShortcuts(HOME_DEFAULT_SHORTCUTS);renderSlots();renderGrid();};
 if(typeof DialogStack!=='undefined'){
  DialogStack.registerLayer(d,()=>{
   if(typeof d.__pendingToolCancel==='function'){d.__pendingToolCancel();return true;}
   if(searchQuery||activeCat!=='all'){
    activeCat='all';searchQuery='';searchInput.value='';scrollHost.scrollTop=0;renderGrid();
    return true;
   }
   return false;
  });
 }
 renderSlots();
 renderGrid();
 d.__refreshToolboxGrid=renderGrid;
 if(globalThis.DeepChuni105?.getPendingTodoCount?.()===null&&typeof globalThis.DeepChuni105?.loadTodos==='function'){
  globalThis.DeepChuni105.loadTodos().then(()=>{if(d.open)renderGrid();}).catch(()=>{});
 }
 if(wantEditShortcuts){
  const panel=body.querySelector('.toolbox-custom-panel');
  panel.scrollIntoView({block:'nearest'});
  panel.querySelector('select')?.focus({preventScroll:true});
 }else{
  d.scrollTop=0;
  body.scrollTop=0;
  scrollHost.scrollTop=0;
 }
 return d;
}
function openMotionWorkbench(){
 if(document.getElementById('motionWorkbenchDialog')?.open)return;
 const dlg=document.createElement('dialog');
 dlg.id='motionWorkbenchDialog';
 dlg.innerHTML='<div class="dialoghead"><h2>谱面标记</h2><span role="status">正在载入…</span><button type="button" class="textbtn close">关闭</button></div>';
 const frame=document.createElement('iframe');
 frame.id='motionWorkbench';
 frame.title='谱面标记工作区';
 frame.src='/motion/index.html';
 const caption=dlg.querySelector('[role="status"]');
 const key=crypto.getRandomValues(new Uint32Array(2)).join('-');
 let dirty=false;
 const session=()=>typeof siteUser!=='undefined'&&Boolean(siteUser);
 function update(){
  caption.textContent=dirty?'尚未保存':session()?'':'登录后可保存';
 }
 function requestExit(){
  if(!dirty)DialogStack.close(dlg);
  else{
   frame.focus();
   frame.contentWindow.postMessage({type:'motion-exit'},location.origin);
  }
  return true;
 }
 function receive(event){
  if(!dlg.open||event.origin!==location.origin||event.source!==frame.contentWindow)return;
  const msg=event.data;
  if(msg?.type==='motion-ready'){
   frame.contentWindow.postMessage({type:'motion-session',loggedIn:session()},location.origin);
   update();
  }else if(msg?.type==='motion-dirty'&&typeof msg.dirty==='boolean'){
   dirty=msg.dirty;
   update();
  }else if(msg?.type==='motion-request-exit')requestExit();
  else if(msg?.type==='motion-close')DialogStack.close(dlg);
 }
 function enter(){
  history.pushState({...history.state,motionWorkbenchKey:key},'');
 }
 function onBack(){
  if(!dlg.open||history.state?.motionWorkbenchKey===key)return;
  if(dirty)enter();
  requestExit();
 }
 function beforeLeave(event){
  if(dirty){event.preventDefault();event.returnValue=true}
 }
 dlg.querySelector('.close').addEventListener('click',requestExit);
 dlg.addEventListener('close',()=>{
  if(dlg.open||DialogStack.isPromoting(dlg))return;
  window.removeEventListener('message',receive);
  window.removeEventListener('popstate',onBack);
  window.removeEventListener('beforeunload',beforeLeave);
  dlg.remove();
  if(history.state?.motionWorkbenchKey===key)history.back();
 },{once:true});
 window.addEventListener('message',receive);
 window.addEventListener('popstate',onBack);
 window.addEventListener('beforeunload',beforeLeave);
 dlg.append(frame);
 document.body.append(dlg);
 DialogStack.open(dlg,{backdropClose:false,onCancelLayer:requestExit});
 enter();
}
globalThis.__openMotionWorkbench=openMotionWorkbench;
globalThis.__openToolboxDialogImpl=openToolboxDialogImpl;
})();
