// Admin console: account list, per-user detail, source unbinding, password reset, account deletion.
// Auth: a single shared token. Cookie is set once from ?token=, so the token does not stay in the URL.
import {createHash, pbkdf2Sync, randomBytes, timingSafeEqual} from 'node:crypto';
import {readFileSync, unlinkSync, existsSync} from 'node:fs';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const COOKIE = 'chuni_admin';
const MAX_ATTEMPTS = 6;
const ATTEMPT_WINDOW = 15 * 60 * 1000;
const PAGE_SIZE = 20;
// Keys of the year records a source or an account can have. D1 limits LIKE patterns to 50 bytes, so they are listed.
const yearKeys = (prefix, id) => Array.from({length: new Date().getUTCFullYear() - 2022}, (_, i) => `${prefix}${2024 + i}:${id}`);
const forgetKeys = (env, keys) => env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys));

// Same parameters as app.mjs passwordHash(): PBKDF2-SHA256, 100000 iterations, 32 bytes, hex.
export const passwordHash = (password, saltHex) =>
  pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), 100000, 32, 'sha256').toString('hex');

const newSalt = () => randomBytes(32).toString('hex');
const newPassword = (len = 12) => {
  const buf = randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i += 1) out += ALPHABET[buf[i] % ALPHABET.length];
  return out;
};
const cookieValue = token => createHash('sha256').update(token).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const stamp = ts => (ts ? new Date(ts + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : '—');

const attempts = new Map();
function tooMany(ip) {
  const now = Date.now();
  const row = attempts.get(ip);
  if (!row || now > row.resetAt) return false;
  return row.count >= MAX_ATTEMPTS;
}
function noteFailure(ip) {
  const now = Date.now();
  const row = attempts.get(ip);
  if (!row || now > row.resetAt) attempts.set(ip, {count: 1, resetAt: now + ATTEMPT_WINDOW});
  else row.count += 1;
}

// Recent admin actions, newest first. In-memory only: a restart clears it.
const LOG_LIMIT = 80;
const actionLog = [];
function logAction(entry) {
  actionLog.unshift({ts: Date.now(), ...entry});
  if (actionLog.length > LOG_LIMIT) actionLog.length = LOG_LIMIT;
}

function parseCookie(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

const PAGE = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>账号管理 · DeepChuni</title>
<style>
:root{--ink:#1f2126;--muted:#6d7079;--line:#e3e4e8;--bg:#f5f5f7;--gold:#e8b400;--red:#c0392b;--green:#1e7a42}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 "Segoe UI","Noto Sans SC",system-ui,sans-serif}
header{background:#fff;border-bottom:1px solid var(--line);padding:14px 24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
h1{font-size:17px;margin:0;letter-spacing:-.2px}
.stats{display:flex;gap:22px;margin-left:auto;flex-wrap:wrap}
.stat b{display:block;font-size:18px;line-height:1.2}
.stat span{font-size:12px;color:var(--muted)}
main{max-width:1180px;margin:20px auto 60px;padding:0 24px}
.bar{display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap;align-items:center}
input[type=search],input[type=text]{flex:1;min-width:200px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#fff}
button{padding:9px 15px;border:1px solid var(--line);border-radius:8px;background:#fff;font:inherit;font-weight:600;cursor:pointer}
button:hover{background:#f0f1f4}
button.gold{background:var(--gold);border-color:var(--gold);color:#2a2200}
button.danger{border-color:#e3b6b1;color:var(--red)}
button.danger:hover{background:#fdf2f1}
button.mini{padding:5px 10px;font-size:12px;font-weight:600}
button:disabled{opacity:.5;cursor:wait}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line);font-size:13px;white-space:nowrap}
th{background:#fafafb;font-size:12px;color:var(--muted);font-weight:600}
tr:last-child td{border-bottom:none}
tbody tr:hover{background:#fafbfd;cursor:pointer}
td.name{font-weight:600}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--muted)}
.pill{display:inline-block;padding:2px 8px;border-radius:99px;background:#eef0f4;font-size:12px}
.pill.on{background:#e6f6ec;color:var(--green)}
.pill.warn{background:#fdf2f1;color:var(--red)}
.empty{padding:36px;text-align:center;color:var(--muted);background:#fff;border:1px solid var(--line);border-radius:10px}
.note{margin-top:16px;font-size:12px;color:var(--muted);line-height:1.8}
.pager{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px;color:var(--muted)}
.pager button{padding:6px 12px}
dialog{border:none;border-radius:12px;padding:0;max-width:520px;width:calc(100% - 32px);box-shadow:0 18px 50px rgba(0,0,0,.22);max-height:88vh;overflow:auto}
dialog::backdrop{background:rgba(20,22,28,.45)}
.dlg{padding:20px 22px 22px}
.dlg h2{margin:0 0 4px;font-size:16px}
.dlg p{margin:0 0 12px;color:var(--muted);font-size:13px}
.pw{display:flex;gap:8px;align-items:center;margin:12px 0}
.pw code{flex:1;padding:10px 12px;background:#f4f5f7;border:1px solid var(--line);border-radius:8px;font:600 16px ui-monospace,Consolas,monospace;letter-spacing:1px;user-select:all}
.err{color:var(--red);font-size:13px;min-height:18px}
.row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
.kv{display:grid;grid-template-columns:88px 1fr;gap:6px 12px;font-size:13px;margin-bottom:16px}
.kv dt{color:var(--muted)}
.kv dd{margin:0;word-break:break-all}
.src{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line);font-size:13px}
.src:first-of-type{border-top:none}
.src .who{flex:1;min-width:0}
.src .who b{display:block;font-size:13px}
.src .who span{font-size:11px;color:var(--muted)}
h3{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin:18px 0 8px}
.danger-zone{border:1px solid #efd6d3;background:#fdf9f8;border-radius:10px;padding:12px 14px;margin-top:18px}
.danger-zone p{margin:0 0 10px;color:#8a4a42;font-size:12px}
.log{margin-top:26px;font-size:12px;color:var(--muted)}
.log h3{margin:0 0 8px}
.log ul{margin:0;padding:0;list-style:none}
.log li{padding:5px 0;border-top:1px solid var(--line);display:flex;gap:10px}
.log li span:first-child{font-family:ui-monospace,Consolas,monospace;color:#9a9da6;flex:none}
.data-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:9px;margin:0 0 14px}
.data-sum div{background:#f7f8fa;border-radius:8px;padding:8px 10px}
.data-sum b{display:block;font-size:15px;line-height:1.3}
.data-sum span{font-size:11px;color:var(--muted)}
.scroll{max-height:42vh;overflow:auto;border:1px solid var(--line);border-radius:8px;background:#fff}
.scroll table{border:none;border-radius:0}
.scroll thead th{position:sticky;top:0;z-index:1;background:#fafafb}
.scroll td{font-size:12px;padding:7px 10px}
.d0{color:#1e7a42}.d1{color:#a87900}.d2{color:#c0392b}.d3{color:#7b3fb5}.d4{color:#2b6cb0}.d5{color:#6d7079}
.nav-tabs{display:flex;gap:10px;margin:0 0 16px;border-bottom:1px solid var(--line);padding-bottom:12px}
.tab-btn{padding:8px 16px;border:1px solid var(--line);border-radius:8px;background:#fff;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.tab-btn.active{background:var(--ink);color:#fff;border-color:var(--ink)}
.tab-btn .badge{display:inline-block;padding:1px 7px;font-size:11px;border-radius:99px;background:#eef0f4;color:#475569}
.tab-btn.active .badge{background:rgba(255,255,255,.25);color:#fff}
.fb-tag{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:600}
.fb-pub{background:#dcfce7;color:#166534}
.fb-priv{background:#f1f5f9;color:#475569}
.fb-anon{background:#fef3c7;color:#92400e}
.fb-content{white-space:pre-wrap;word-break:break-all;font-size:13px;max-width:440px;line-height:1.5}
@media(max-width:680px){th:nth-child(3),td:nth-child(3),th:nth-child(5),td:nth-child(5){display:none}}
</style></head><body>
<header><h1>账号管理</h1><div class="stats" id="stats"></div></header>
<main>
<div class="nav-tabs">
  <button type="button" class="tab-btn active" id="tabUsers">👥 账号与数据源</button>
  <button type="button" class="tab-btn" id="tabFeedbacks">💬 许愿箱 <span class="badge" id="fbBadge">0</span></button>
</div>

<div id="panelUsers">
  <div class="bar"><input type="search" id="q" placeholder="搜索用户名 / 昵称 / QQ" autocomplete="off"><button class="gold" id="go">搜索</button><button id="reload">刷新</button><button id="exportBtn">导出备份</button></div>
  <div id="list"></div>
  <div class="pager" id="pager"></div>
  <div class="log"><h3>最近操作</h3><ul id="logs"></ul></div>
  <div class="note">点击任意一行查看账号详情。后台不显示玩家的成绩明细、落雪/水鱼密钥和加密内容；解绑数据源会同时清除该源的样本数据。</div>
</div>

<div id="panelFeedbacks" style="display:none">
  <div class="bar">
    <select id="fbFilter" style="padding:9px 12px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#fff">
      <option value="all">全部意见</option>
      <option value="private">仅开发者私信</option>
      <option value="public">仅公开意见</option>
      <option value="anon">匿名意见</option>
    </select>
    <button id="fbReload">刷新意见</button>
  </div>
  <div id="fbList"></div>
  <div class="note">玩家在前端“许愿箱”提交的所有反馈均汇聚于此。即使玩家勾选匿名，开发者在后台仍可核查提交账号与来源 IP；点击删除可移除垃圾或违规留言。</div>
</div>
</main>

<dialog id="dlgUser"><div class="dlg" id="dlgUserBody"></div></dialog>

<dialog id="dlgData"><div class="dlg" id="dlgDataBody"></div></dialog>

<dialog id="dlgPw"><div class="dlg"><h2>新密码</h2><p id="dlgFor"></p>
<div class="pw"><code id="dlgPwValue"></code><button id="copy">复制</button></div>
<div class="err" id="dlgErr"></div>
<div class="row"><button id="closePw">关闭</button></div></div></dialog>

<script>
const state={q:'',page:1,size:20};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n==null?'—':new Date(n+8*3600e3).toISOString().slice(0,16).replace('T',' ');
const PROVIDER={lxns:'落雪',fish:'水鱼',manual:'手动录入',csv:'CSV 导入',qq:'QQ'};

async function call(path,opt){
  const r=await fetch(path,Object.assign({credentials:'same-origin',headers:{'Content-Type':'application/json'}},opt||{}));
  const t=await r.text();let j={};try{j=JSON.parse(t)}catch{}
  if(!r.ok)throw new Error(j.error||('请求失败 '+r.status));
  return j;
}

function render(data){
  const d=document.getElementById('list'), p=document.getElementById('pager');
  if(!data.users.length){
    d.innerHTML='<div class="empty">没有匹配的账号</div>';
    p.innerHTML='';
    return;
  }
  d.innerHTML='<table><thead><tr><th>用户名</th><th>昵称</th><th>注册时间</th><th>数据源</th><th>最后同步</th><th>QQ</th></tr></thead><tbody>'+
    data.users.map(u=>'<tr data-id="'+esc(u.id)+'"><td class="name">'+esc(u.username)+'</td><td>'+esc(u.display_name||'')+
      '</td><td class="mono">'+fmt(u.created_at)+'</td><td><span class="pill'+(u.source_count?' on':'')+'">'+(u.source_count||0)+
      '</span></td><td class="mono">'+fmt(u.last_sync)+'</td><td class="mono">'+esc(u.qq||'—')+'</td></tr>').join('')+'</tbody></table>';
  d.querySelectorAll('tr[data-id]').forEach(tr=>tr.onclick=()=>openUser(tr.dataset.id));
  const total=Math.max(1,Math.ceil(data.total/data.size));
  p.innerHTML='<button id="prev"'+(state.page<=1?' disabled':'')+'>上一页</button>'+
    '<span>第 '+state.page+' / '+total+' 页 · 共 '+data.total+' 个账号</span>'+
    '<button id="next"'+(state.page>=total?' disabled':'')+'>下一页</button>';
  document.getElementById('prev').onclick=()=>{if(state.page>1){state.page--;load()}};
  document.getElementById('next').onclick=()=>{if(state.page<total){state.page++;load()}};
}

async function load(){
  document.getElementById('go').disabled=true;
  try{
    const d=await call('/api/admin/users?q='+encodeURIComponent(state.q)+'&page='+state.page+'&size='+state.size);
    render(d);
  }catch(e){
    document.getElementById('list').innerHTML='<div class="empty">'+esc(e.message)+'</div>';
    document.getElementById('pager').innerHTML='';
  }finally{document.getElementById('go').disabled=false}
}

async function stats(){
  try{const s=await call('/api/admin/stats');
    document.getElementById('stats').innerHTML=
      '<div class="stat"><b>'+s.users+'</b><span>账号总数</span></div>'+
      '<div class="stat"><b>'+s.bound+'</b><span>已绑定数据源</span></div>'+
      '<div class="stat"><b>'+s.week+'</b><span>近 7 天新增</span></div>'+
      '<div class="stat"><b>'+s.active+'</b><span>活跃会话</span></div>'+
      '<div class="stat"><b>'+(s.feedbacks||0)+'</b><span>许愿箱</span></div>';
    if(s.feedbacks!=null)document.getElementById('fbBadge').textContent=s.feedbacks;
  }catch{}
}

let feedbacksData=[];
async function loadFeedbacks(){
  const d=document.getElementById('fbList');
  d.innerHTML='<div class="empty">加载意见列表中…</div>';
  try{
    const res=await call('/api/admin/feedbacks');
    feedbacksData=res.feedbacks||[];
    document.getElementById('fbBadge').textContent=feedbacksData.length;
    renderFeedbacks();
  }catch(e){
    d.innerHTML='<div class="empty" style="color:var(--red)">加载失败：'+esc(e.message)+'</div>';
  }
}

function renderFeedbacks(){
  const d=document.getElementById('fbList');
  const filter=document.getElementById('fbFilter').value;
  let list=feedbacksData;
  if(filter==='private')list=list.filter(f=>!f.is_public);
  else if(filter==='public')list=list.filter(f=>f.is_public);
  else if(filter==='anon')list=list.filter(f=>f.is_anonymous);

  if(!list.length){
    d.innerHTML='<div class="empty">当前筛选下暂无许愿箱</div>';
    return;
  }

  let html='<table><thead><tr><th>ID</th><th>提交时间</th><th>提交账号 (真实/匿名)</th><th>可见范围</th><th>意见内容</th><th>操作</th></tr></thead><tbody>';
  for(const f of list){
    const timeStr=esc(f.created_at||'').slice(0,19).replace('T',' ');
    const userStr=esc(f.username||'游客/未登录')+(f.is_anonymous?(' <span class="fb-tag fb-anon">代号: '+esc(f.anon_avatar_name||'角色')+'</span>'):'');
    const ipStr=f.client_ip?('<div class="mono" style="font-size:11px">'+esc(f.client_ip)+'</div>'):'';
    const pubBadge=f.is_public?'<span class="fb-tag fb-pub">公开展示</span>':'<span class="fb-tag fb-priv">私密·仅开发者</span>';
    html+='<tr>'+
      '<td class="mono">#'+f.id+'</td>'+
      '<td>'+timeStr+'</td>'+
      '<td><b>'+userStr+'</b>'+ipStr+'</td>'+
      '<td>'+pubBadge+'</td>'+
      '<td class="fb-content">'+esc(f.content)+'</td>'+
      '<td><button type="button" class="danger mini" onclick="deleteFeedback('+f.id+')">删除</button></td>'+
    '</tr>';
  }
  html+='</tbody></table>';
  d.innerHTML=html;
}

window.deleteFeedback=async function(id){
  if(!confirm('确认删除第 #'+id+' 条反馈记录？此操作无法撤销。'))return;
  try{
    await call('/api/admin/feedback/delete',{method:'POST',body:JSON.stringify({id})});
    feedbacksData=feedbacksData.filter(f=>f.id!==id);
    document.getElementById('fbBadge').textContent=feedbacksData.length;
    renderFeedbacks();
    loadLogs();
  }catch(e){alert('删除失败：'+e.message)}
};

document.getElementById('tabUsers').onclick=()=>{
  document.getElementById('tabUsers').classList.add('active');
  document.getElementById('tabFeedbacks').classList.remove('active');
  document.getElementById('panelUsers').style.display='';
  document.getElementById('panelFeedbacks').style.display='none';
};
document.getElementById('tabFeedbacks').onclick=()=>{
  document.getElementById('tabFeedbacks').classList.add('active');
  document.getElementById('tabUsers').classList.remove('active');
  document.getElementById('panelUsers').style.display='none';
  document.getElementById('panelFeedbacks').style.display='';
  loadFeedbacks();
};
document.getElementById('fbFilter').onchange=renderFeedbacks;
document.getElementById('fbReload').onclick=loadFeedbacks;

async function loadLogs(){
  try{
    const d=await call('/api/admin/logs');
    const ul=document.getElementById('logs');
    ul.innerHTML=d.logs.length?d.logs.map(l=>'<li><span>'+fmt(l.ts)+'</span><span>'+esc(l.text)+'</span></li>').join(''):'<li><span>—</span><span>暂无操作记录</span></li>';
  }catch{}
}

async function openUser(id){
  const dlg=document.getElementById('dlgUser'), body=document.getElementById('dlgUserBody');
  body.innerHTML='<p>加载中…</p>';
  dlg.showModal();
  try{
    const d=await call('/api/admin/user?id='+encodeURIComponent(id));
    const u=d.user;
    body.innerHTML=
      '<h2>'+esc(u.username)+'</h2><p>'+esc(u.display_name||'')+'</p>'+
      '<dl class="kv"><dt>用户 ID</dt><dd class="mono">'+esc(u.id)+'</dd>'+
      '<dt>注册时间</dt><dd>'+fmt(u.created_at)+'</dd>'+
      '<dt>QQ</dt><dd>'+esc(u.qq||'—')+'</dd>'+
      '<dt>登录方式</dt><dd>'+esc(u.methods.join(' / ')||'密码')+'</dd>'+
      '<dt>活跃会话</dt><dd>'+u.sessions+' 个</dd></dl>'+
      '<h3>绑定数据源（'+(d.sources.length)+'）</h3>'+
      (d.sources.length?d.sources.map(s=>
        '<div class="src"><div class="who"><b>'+esc(PROVIDER[s.provider]||s.provider)+' · '+esc(s.friend_code||'—')+'</b>'+
        '<span>模式 '+esc(s.mode)+' · 同步于 '+fmt(s.synced_at)+'</span></div>'+
        '<button class="mini" data-view="'+esc(s.id)+'">数据</button>'+
        '<button class="mini danger" data-unbind="'+esc(s.id)+'" data-label="'+esc((PROVIDER[s.provider]||s.provider)+' '+s.friend_code)+'">解绑</button></div>').join('')
        :'<p style="color:#6d7079;font-size:13px">尚未绑定任何数据源</p>')+
      '<div class="danger-zone"><p>危险操作不可撤销：重置密码会让该账号在所有设备退出；删除账号会连同绑定数据与样本一起清除。</p>'+
      '<div class="row" style="justify-content:flex-start"><button id="btnReset">重置密码</button><button class="danger" id="btnDelete">删除账号</button></div></div>'+
      '<div class="err" id="dlgUserErr"></div>'+
      '<div class="row"><button id="closeUser">关闭</button></div>';
    document.getElementById('closeUser').onclick=()=>dlg.close();
    body.querySelectorAll('[data-unbind]').forEach(b=>b.onclick=()=>unbind(b.dataset.unbind,b.dataset.label,b));
    body.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>openData(b.dataset.view));
    document.getElementById('btnReset').onclick=()=>reset(u.id,u.username,event.target);
    document.getElementById('btnDelete').onclick=()=>delUser(u.id,u.username,event.target);
  }catch(e){
    body.innerHTML='<p class="err">'+esc(e.message)+'</p><div class="row"><button id="closeUser">关闭</button></div>';
    document.getElementById('closeUser').onclick=()=>dlg.close();
  }
}

const DIFFNAME=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA','WE'];
let dataRows=[], dataCatalog=null;

async function ensureCatalog(){
  if(dataCatalog)return dataCatalog;
  const sc=new URLSearchParams(location.search).get('sharecode')||'';
  try{
    const r=await fetch('/api/catalog?sharecode='+encodeURIComponent(sc),{credentials:'same-origin'});
    const j=await r.json();
    dataCatalog=new Map();
    for(const s of (j.songs||[]))for(const d of (s.difficulties||[]))dataCatalog.set(s.id+':'+d.difficulty,s.title);
  }catch{dataCatalog=new Map()}
  return dataCatalog;
}

function renderDataRows(filter){
  const tbody=document.getElementById('dataRows');
  if(!tbody)return;
  const f=String(filter||'').trim().toLowerCase();
  const list=f?dataRows.filter(r=>String(r.title).toLowerCase().includes(f)||String(r.id).includes(f)):dataRows;
  const LIMIT=300;
  tbody.innerHTML=list.slice(0,LIMIT).map(r=>{
    const mark=r.full_combo==='alljusticecritical'?'<span class="pill on">AJC</span>'
      :r.full_combo==='alljustice'?'<span class="pill on">AJ</span>'
      :r.full_combo==='fullcombo'?'<span class="pill">FC</span>':'';
    return '<tr><td>'+esc(r.title)+'</td><td class="d'+r.level_index+'">'+(DIFFNAME[r.level_index]||r.level_index)+
      '</td><td class="mono">'+r.score+'</td><td>'+mark+'</td></tr>';
  }).join('')||'<tr><td colspan="4" style="text-align:center;color:#6d7079">没有匹配的成绩</td></tr>';
  document.getElementById('dataCount').textContent='显示 '+Math.min(list.length,LIMIT)+' / 共 '+dataRows.length+' 条'+(f?'（已筛选）':'');
}

async function openData(sourceId){
  const dlg=document.getElementById('dlgData'), body=document.getElementById('dlgDataBody');
  body.innerHTML='<p>加载中…</p>'; dlg.showModal();
  try{
    const d=await call('/api/admin/source?id='+encodeURIComponent(sourceId));
    const cat=await ensureCatalog();
    const st=d.stats;
    dataRows=(d.scores||[]).map(r=>({...r,title:r.song_name||cat.get(r.id+':'+r.level_index)||('#'+r.id)})).sort((a,b)=>b.score-a.score);
    const dist=[0,1,2,3,4,5].filter(k=>st.byDiff[k]).map(k=>DIFFNAME[k]+' '+st.byDiff[k]).join(' · ')||'—';
    body.innerHTML=
      '<h2>上传数据</h2><p>'+esc(d.username)+' · '+esc(PROVIDER[d.source.provider]||d.source.provider)+' '+esc(d.source.friend_code||'')+'</p>'+
      '<div class="data-sum">'+
        '<div><b>'+st.total+'</b><span>成绩条数</span></div>'+
        '<div><b>'+st.sssp+'</b><span>SSS+</span></div>'+
        '<div><b>'+st.sss+'</b><span>SSS</span></div>'+
        '<div><b>'+st.aj+'</b><span>AJ</span></div>'+
        '<div><b>'+st.fc+'</b><span>FC</span></div>'+
        '<div><b>'+st.avg+'</b><span>平均分</span></div>'+
      '</div>'+
      '<dl class="kv">'+
        '<dt>玩家名</dt><dd>'+esc(d.player&&d.player.name||'—')+'</dd>'+
        '<dt>Rating</dt><dd>'+esc(d.player&&d.player.rating!=null?d.player.rating:'—')+'</dd>'+
        '<dt>曲库版本</dt><dd>'+esc(d.meta&&d.meta.version!=null?d.meta.version:'—')+' · '+esc(d.meta&&d.meta.region||'—')+'</dd>'+
        '<dt>读取时间</dt><dd>'+esc(d.meta&&d.meta.readAt?String(d.meta.readAt).replace('T',' ').slice(0,16):'—')+'</dd>'+
        '<dt>难度分布</dt><dd>'+esc(dist)+'</dd>'+
      '</dl>'+
      (d.meta&&Array.isArray(d.meta.warnings)&&d.meta.warnings.length?'<p class="err" style="color:#8a4a42">'+d.meta.warnings.map(esc).join('<br>')+'</p>':'')+
      '<h3>成绩明细</h3>'+
      '<input type="search" id="dataQ" placeholder="搜索曲名或曲目 ID" style="margin-bottom:8px">'+
      '<div class="scroll"><table><thead><tr><th>曲目</th><th>难度</th><th>分数</th><th>标记</th></tr></thead><tbody id="dataRows"></tbody></table></div>'+
      '<p class="note" id="dataCount"></p>'+
      '<div class="row"><button id="closeData">关闭</button></div>';
    document.getElementById('closeData').onclick=()=>dlg.close();
    document.getElementById('dataQ').oninput=e=>renderDataRows(e.target.value);
    renderDataRows('');
  }catch(e){
    body.innerHTML='<p class="err">'+esc(e.message)+'</p><div class="row"><button id="closeData">关闭</button></div>';
    document.getElementById('closeData').onclick=()=>dlg.close();
  }
}

async function unbind(sourceId,label,btn){
  if(!confirm('解绑「'+label+'」？\\n该数据源的样本记录会一并删除，玩家需要重新绑定才能恢复。'))return;
  btn.disabled=true;btn.textContent='处理中';
  try{
    await call('/api/admin/unbind',{method:'POST',body:JSON.stringify({sourceId})});
    document.getElementById('dlgUser').close();
    load();stats();loadLogs();
  }catch(e){alert(e.message);btn.disabled=false;btn.textContent='解绑'}
}

async function delUser(id,name,btn){
  const typed=prompt('删除账号「'+name+'」不可恢复。\\n请输入用户名确认：');
  if(typed===null)return;
  if(typed.trim()!==name){alert('输入的用户名不匹配，已取消');return}
  btn.disabled=true;btn.textContent='处理中';
  try{
    await call('/api/admin/delete-user',{method:'POST',body:JSON.stringify({userId:id,confirmName:typed.trim()})});
    document.getElementById('dlgUser').close();
    load();stats();loadLogs();
  }catch(e){alert(e.message);btn.disabled=false;btn.textContent='删除账号'}
}

async function reset(id,name,btn){
  if(!confirm('重置「'+name+'」的密码？该账号会在所有设备上退出登录。'))return;
  if(btn){btn.disabled=true;btn.textContent='处理中'}
  try{
    const r=await call('/api/admin/reset-password',{method:'POST',body:JSON.stringify({userId:id})});
    document.getElementById('dlgFor').textContent='账号 '+r.username+' 的新密码，请立即告知对方：';
    document.getElementById('dlgPwValue').textContent=r.password;
    document.getElementById('dlgErr').textContent='';
    document.getElementById('dlgPw').showModal();
    loadLogs();
  }catch(e){alert(e.message)}
  finally{if(btn){btn.disabled=false;btn.textContent='重置密码'}}
}

document.getElementById('go').onclick=()=>{state.q=document.getElementById('q').value.trim();state.page=1;load()};
document.getElementById('q').addEventListener('keydown',e=>{if(e.key==='Enter'){state.q=e.target.value.trim();state.page=1;load()}});
document.getElementById('reload').onclick=()=>{load();stats();loadLogs()};
document.getElementById('exportBtn').onclick=()=>{
  const a=document.createElement('a');
  a.href='/api/admin/export';
  a.download='';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(loadLogs,1500);
};
document.getElementById('closePw').onclick=()=>document.getElementById('dlgPw').close();
document.getElementById('copy').onclick=async()=>{
  const t=document.getElementById('dlgPwValue').textContent;
  try{await navigator.clipboard.writeText(t);document.getElementById('copy').textContent='已复制';setTimeout(()=>document.getElementById('copy').textContent='复制',1500)}
  catch{document.getElementById('dlgErr').textContent='复制失败，请手动选择'}
};
stats();load();loadLogs();
</script></body></html>`;

// ---- minimal store-only ZIP writer (no dependency, no compression) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function zipStore(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const data = f.data;
    const crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);   // UTF-8 filename flag
    lh.writeUInt16LE(0, 8);        // store
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);
    parts.push(lh, name, data);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0x21, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(data.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(name.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, name);
    offset += 30 + name.length + data.length;
  }
  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...parts, cdBuf, eocd]);
}

function json(res, status, data, extra = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body),...extra});
  res.end(body);
}

function sendPage(res, extra = {}) {
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(PAGE),
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'",
    ...extra});
  res.end(PAGE);
}

async function readJson(req) {
  const parts = [];
  for await (const chunk of req) parts.push(chunk);
  try { return JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { return {}; }
}

// Adds real login tracking (count + last login) without touching app.mjs.
// The columns live in the database and are maintained by a trigger, so upgrading app.mjs
// never loses the data. Runs once per process; every step is idempotent.
let loginTrackingReady = false;
async function ensureLoginTracking(env) {
  if (loginTrackingReady || !env.DB) return;
  try {
    const cols = await env.DB.prepare('PRAGMA table_info(users)').all();
    const names = (cols.results || []).map(c => c.name);
    if (!names.includes('login_count')) {
      await env.DB.prepare('ALTER TABLE users ADD COLUMN login_count INTEGER NOT NULL DEFAULT 0').run();
    }
    if (!names.includes('last_login_at')) {
      await env.DB.prepare('ALTER TABLE users ADD COLUMN last_login_at INTEGER').run();
    }
    // Backfill once from existing sessions (the only historical evidence available).
    await env.DB.prepare(`UPDATE users SET
        login_count = (SELECT COUNT(*) FROM sessions s WHERE s.user_id = users.id),
        last_login_at = (SELECT MAX(s.expires_at) - 2592000000 FROM sessions s WHERE s.user_id = users.id)
      WHERE login_count = 0
        AND EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = users.id)`).run();
    await env.DB.prepare(`CREATE TRIGGER IF NOT EXISTS users_login_count
      AFTER INSERT ON sessions
      BEGIN
        UPDATE users
          SET login_count = COALESCE(login_count, 0) + 1,
              last_login_at = CAST(strftime('%s','now') AS INTEGER) * 1000
          WHERE id = NEW.user_id;
      END`).run();
    loginTrackingReady = true;
    console.log('[admin] login tracking ready');
  } catch (err) {
    console.error('[admin] login tracking init failed:', err && err.message);
  }
}

/**
 * Returns true when the request was handled here.
 */
export async function adminHandler(req, res, {env, token, clientIP, sharecodeQuery}) {
  const url = new URL(req.url, 'http://internal');
  const path = url.pathname;
  if (path !== '/admin' && !path.startsWith('/api/admin/')) return false;

  const ip = clientIP || 'unknown';
  const authorized = safeEqual(parseCookie(req, COOKIE), cookieValue(token));

  if (path === '/admin') {
    const given = url.searchParams.get('token') || '';
    if (!authorized) {
      if (tooMany(ip)) { res.writeHead(429, {'Content-Type':'text/plain; charset=utf-8'}); res.end('尝试过于频繁，请 15 分钟后再试'); return true; }
      if (!given || !safeEqual(given, token)) {
        noteFailure(ip);
        res.writeHead(401, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
        res.end('<!doctype html><meta charset="utf-8"><p style="font:15px system-ui;padding:40px">需要管理令牌。访问 /admin?sharecode=…&amp;token=… 进入。</p>');
        return true;
      }
      const qs = new URLSearchParams();
      if (sharecodeQuery) qs.set('sharecode', sharecodeQuery);
      const cookie = `${COOKIE}=${cookieValue(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200`;
      res.writeHead(302, {Location: '/admin' + (qs.toString() ? '?' + qs.toString() : ''), 'Set-Cookie': cookie, 'Cache-Control':'no-store'});
      res.end();
      return true;
    }
    sendPage(res);
    return true;
  }

  // API: require cookie or bearer token
  const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!authorized && !(bearer && safeEqual(bearer, token))) {
    json(res, 401, {error:'需要管理令牌'});
    return true;
  }

  await ensureLoginTracking(env);

  try {
    if (path === '/api/admin/stats') {
      const users = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
      const bound = await env.DB.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM sources').first();
      const week = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at > ?').bind(Date.now() - 7 * 864e5).first();
      const active = await env.DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE expires_at > ?').bind(Date.now()).first();
      let fbCount = 0;
      try {
        const fbRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM feedbacks').first();
        fbCount = fbRow?.n || 0;
      } catch {}
      json(res, 200, {users: users?.n || 0, bound: bound?.n || 0, week: week?.n || 0, active: active?.n || 0, feedbacks: fbCount});
      return true;
    }

    if (path === '/api/admin/feedbacks') {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS feedbacks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, username TEXT, content TEXT NOT NULL, is_public INTEGER NOT NULL DEFAULT 0, is_anonymous INTEGER NOT NULL DEFAULT 0, anon_avatar_id TEXT, anon_avatar_name TEXT, created_at TEXT NOT NULL, client_ip TEXT)').run();
      const rows = await env.DB.prepare('SELECT f.*,u.username AS real_username,u.display_name AS real_display_name FROM feedbacks f LEFT JOIN users u ON u.id=f.user_id ORDER BY f.id DESC LIMIT 300').all();
      json(res, 200, {feedbacks: rows.results || []});
      return true;
    }

    if (path === '/api/admin/feedback/delete' && req.method === 'POST') {
      const payload = await readJson(req);
      const id = Number(payload.id);
      if (!id) { json(res, 400, {error:'缺少 ID'}); return true; }
      await env.DB.prepare('DELETE FROM feedbacks WHERE id=?').bind(id).run();
      logAction({text: `删除反馈记录 #${id} · ${ip}`});
      json(res, 200, {ok:true, id});
      return true;
    }

    if (path === '/api/admin/users') {
      const q = String(url.searchParams.get('q') || '').trim().slice(0, 32);
      const size = Math.min(100, Math.max(5, Number(url.searchParams.get('size')) || PAGE_SIZE));
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const offset = (page - 1) * size;
      const allowed={registered:'u.created_at',last_login:'u.last_login_at',last_visit:'u.last_visit_at',last_sync:'last_sync',last_bound:'last_bound'};
      const sort=Object.hasOwn(allowed,url.searchParams.get('sort'))?url.searchParams.get('sort'):'registered';
      const direction=url.searchParams.get('direction')==='asc'?'ASC':'DESC';
      const order=allowed[sort];
      const like = `%${q}%`;
      const where = q ? 'WHERE u.username LIKE ? OR u.display_name LIKE ? OR u.qq LIKE ?' : '';
      const countArgs = q ? [like, like, like] : [];
      const listArgs = q ? [like, like, like, size, offset] : [size, offset];
      const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS n FROM users u ${where}`).bind(...countArgs).first();
      const rows = await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.created_at,u.qq,u.login_count,u.last_login_at,u.last_visit_at,
          COALESCE(src.source_count,0) AS source_count,COALESCE(src.bound_source_count,0) AS bound_source_count,src.last_sync,src.last_bound
          FROM users u LEFT JOIN (
           SELECT user_id,COUNT(*) AS source_count,SUM(provider!='manual') AS bound_source_count,
            MAX(CASE WHEN provider!='manual' AND synced_at>0 THEN synced_at END) AS last_sync,
            MAX(CASE WHEN provider!='manual' THEN bound_at END) AS last_bound FROM sources GROUP BY user_id
          ) src ON src.user_id=u.id ${where} ORDER BY (${order} IS NULL) ASC,${order} ${direction},u.created_at DESC,u.id ASC LIMIT ? OFFSET ?`).bind(...listArgs).all();
      json(res, 200, {users: rows.results || [], total: totalRow?.n || 0, page, size, sort, direction:direction.toLowerCase()});
      return true;
    }

    if (path === '/api/admin/user') {
      const id = String(url.searchParams.get('id') || '').slice(0, 64);
      const u = await env.DB.prepare('SELECT id,username,display_name,created_at,qq,login_count,last_login_at,last_visit_at FROM users WHERE id=?').bind(id).first();
      if (!u) { json(res, 404, {error:'账号不存在'}); return true; }
      const src = await env.DB.prepare('SELECT id,provider,mode,friend_code,synced_at,bound_at FROM sources WHERE user_id=? ORDER BY synced_at DESC').bind(id).all();
      const ids = await env.DB.prepare('SELECT provider,subject,created_at FROM identities WHERE user_id=?').bind(id).all();
      const sess = await env.DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=? AND expires_at>?').bind(id, Date.now()).first();
      const methods = (ids.results || []).map(r => (r.provider === 'qq' ? 'QQ' : r.provider === 'lxns' ? '落雪' : r.provider));
      const times=(src.results||[]).filter(s=>s.provider!=='manual'&&s.bound_at!=null).map(s=>Number(s.bound_at));
      const syncTimes=(src.results||[]).filter(s=>s.provider!=='manual'&&Number(s.synced_at)>0).map(s=>Number(s.synced_at));
      json(res, 200, {user: {...u, methods, sessions: sess?.n || 0,last_sync:syncTimes.length?Math.max(...syncTimes):null,last_bound:times.length?Math.max(...times):null}, sources: src.results || [], identities: ids.results || []});
      return true;
    }

    if (path === '/api/admin/source') {
      const id = String(url.searchParams.get('id') || '').slice(0, 64);
      const row = await env.DB.prepare(`SELECT s.id,s.provider,s.mode,s.friend_code,s.synced_at,s.payload,u.username
        FROM sources s JOIN users u ON u.id=s.user_id WHERE s.id=?`).bind(id).first();
      if (!row) { json(res, 404, {error:'数据源不存在'}); return true; }
      let p = {};
      try { p = JSON.parse(row.payload || '{}'); } catch { p = {}; }
      let scores = Array.isArray(p.scores) ? p.scores : [];
      // Manual entries store a {records:{"songId:diff":{...}}} map instead of a scores array.
      if (!scores.length && p.records && typeof p.records === 'object') {
        scores = Object.entries(p.records).map(([k, v]) => {
          const [sid, diff] = String(k).split(':');
          return {
            id: v && v.id != null ? v.id : Number(sid),
            level_index: v && v.level_index != null ? v.level_index : Number(diff),
            score: v && v.score,
            full_combo: v && v.full_combo || null,
            full_chain: v && v.full_chain || null,
            song_name: v && v.song_name || null,
          };
        });
      }
      const byDiff = {};
      let sssp = 0, sss = 0, fc = 0, aj = 0, sum = 0;
      for (const s of scores) {
        const d = Number(s.level_index);
        byDiff[d] = (byDiff[d] || 0) + 1;
        const sc = Number(s.score) || 0;
        sum += sc;
        if (sc >= 1009000) sssp += 1;
        if (sc >= 1007500) sss += 1;
        if (s.full_combo) fc += 1;
        if (s.full_combo === 'alljustice' || s.full_combo === 'alljusticecritical') aj += 1;
      }
      json(res, 200, {
        source: {id: row.id, provider: row.provider, mode: row.mode, friend_code: row.friend_code, synced_at: row.synced_at},
        username: row.username,
        player: p.player || null,
        meta: p.meta || null,
        stats: {
          total: scores.length, byDiff, sssp, sss, aj, fc,
          avg: scores.length ? Math.round(sum / scores.length) : 0,
          recents: Array.isArray(p.recents) ? p.recents.length : 0,
        },
        scores: scores.map(s => ({
          id: s.id, level_index: s.level_index, score: s.score,
          full_combo: s.full_combo || null, full_chain: s.full_chain || null,
          song_name: s.song_name || null,
        })),
      });
      return true;
    }

    if (path === '/api/admin/unbind' && req.method === 'POST') {
      const payload = await readJson(req);
      const sourceId = String(payload.sourceId || '').slice(0, 64);
      const row = await env.DB.prepare('SELECT id,user_id,provider,friend_code FROM sources WHERE id=?').bind(sourceId).first();
      if (!row) { json(res, 404, {error:'该数据源不存在'}); return true; }
      await env.DB.batch([
        forgetKeys(env, yearKeys('annual_source:', row.id)),
        env.DB.prepare('DELETE FROM sources WHERE id=?').bind(row.id)
      ]);
      logAction({text: `解绑 ${row.provider} ${row.friend_code}（用户 ${row.user_id.slice(0, 8)}）· ${ip}`});
      json(res, 200, {ok:true});
      return true;
    }

    if (path === '/api/admin/delete-user' && req.method === 'POST') {
      const payload = await readJson(req);
      const userId = String(payload.userId || '').slice(0, 64);
      const confirmName = String(payload.confirmName || '');
      const row = await env.DB.prepare('SELECT id,username FROM users WHERE id=?').bind(userId).first();
      if (!row) { json(res, 404, {error:'账号不存在'}); return true; }
      if (confirmName !== row.username) { json(res, 400, {error:'确认用的用户名不匹配'}); return true; }
      const owned = (await env.DB.prepare('SELECT id FROM sources WHERE user_id=?').bind(row.id).all()).results || [];
      // Sources the player removed earlier: their yearly records went into the history that was kept.
      const archiveKey = 'growth_arch238:' + row.id;
      const kept = await env.DB.prepare('SELECT DISTINCT source_id AS id FROM play_imports WHERE user_id=? AND source_id IS NOT NULL').bind(row.id).all().catch(() => null);
      const archived = await env.DB.prepare("SELECT DISTINCT json_extract(j.value,'$.sourceId') AS id FROM qq_bot_contexts149,json_each(spec) j WHERE qq_id=?").bind(archiveKey).all().catch(() => null);
      owned.push(...kept?.results || [], ...(archived?.results || []).filter(s => s.id));
      await env.DB.batch([
        forgetKeys(env, [archiveKey, ...yearKeys('annual231:', row.id), ...owned.flatMap(s => yearKeys('annual_source:', s.id))]),
        env.DB.prepare('DELETE FROM users WHERE id=?').bind(row.id)
      ]);
      logAction({text: `删除账号 ${row.username} · ${ip}`});
      json(res, 200, {ok:true, username: row.username});
      return true;
    }

    if (path === '/api/admin/reset-password' && req.method === 'POST') {
      const payload = await readJson(req);
      const userId = String(payload.userId || '').slice(0, 64);
      const row = await env.DB.prepare('SELECT id,username FROM users WHERE id=?').bind(userId).first();
      if (!row) { json(res, 404, {error:'账号不存在'}); return true; }
      const password = newPassword();
      const salt = newSalt();
      const hash = passwordHash(password, salt);
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET password_hash=?,password_salt=?,password_login_enabled=1 WHERE id=?').bind(hash, salt, row.id),
        env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(row.id),
      ]);
      logAction({text: `重置密码 ${row.username} · ${ip}`});
      console.log(`[admin] password reset for ${row.username} from ${ip}`);
      json(res, 200, {ok:true, username: row.username, password});
      return true;
    }

    if (path === '/api/admin/export') {
      const tables = ['users', 'sessions', 'sources', 'identities', 'oauth_states', 'auth_attempts', 'samples', 'sample_charts', 'external_auth_states', 'source_health', 'source_snapshots', 'upstream_limiter', 'lookup_cache'];
      const counts = {};
      for (const t of tables) {
        try {
          const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first();
          counts[t] = r?.n ?? 0;
        } catch { counts[t] = null; }
      }
      const tmp = `./data/export-${Date.now()}.sqlite`;
      let dbBuf = null;
      try {
        await env.DB.prepare(`VACUUM INTO '${tmp}'`).run();
        dbBuf = readFileSync(tmp);
      } catch (e) {
        console.error('[admin] vacuum into failed:', e && e.message);
      } finally {
        try { if (existsSync(tmp)) unlinkSync(tmp); } catch { /* ignore */ }
      }
      if (!dbBuf) {
        try { dbBuf = readFileSync('./data/chuni.sqlite'); } catch { /* ignore */ }
      }
      if (!dbBuf) { json(res, 500, {error:'数据库文件不可读'}); return true; }

      const files = [{name: 'chuni.sqlite', data: dbBuf}];
      if (existsSync('./data/encryption.key')) {
        files.push({name: 'encryption.key', data: readFileSync('./data/encryption.key')});
      }
      files.push({
        name: 'manifest.json',
        data: Buffer.from(JSON.stringify({
          exportedAt: new Date().toISOString(),
          app: 'DeepChuni | 深度查分',
          tables: counts,
          dataKeySource: process.env.DATA_KEY ? 'env DATA_KEY' : 'encryption.key',
          note: 'chuni.sqlite 与 encryption.key 必须一起保存：缺 key 时 sources.credentials 无法解密，玩家需重新绑定。',
        }, null, 2), 'utf8'),
      });

      const zip = zipStore(files);
      const stampName = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 19).replace(/[-:T]/g, '');
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="chuni-backup-${stampName}.zip"`,
        'Content-Length': zip.length,
        'Cache-Control': 'no-store',
      });
      res.end(zip);
      logAction({text: `导出备份 ${(zip.length / 1024).toFixed(0)} KB（${counts.users ?? '?'} 个账号）· ${ip}`});
      return true;
    }

    if (path === '/api/admin/logs') {
      json(res, 200, {logs: actionLog.slice(0, 40)});
      return true;
    }

    json(res, 404, {error:'未知接口'});
  } catch (err) {
    console.error('[admin]', err && err.message);
    json(res, 500, {error:'操作失败，请稍后重试'});
  }
  return true;
}
