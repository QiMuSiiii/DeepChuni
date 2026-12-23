const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)];
const TABS = { profile: '个人主页', records: '乐曲成绩', op: '分类 OP', versions: '收藏品进度', community: '统计数据', calculator: '计算器', leaderboard: '排行榜', games: '小游戏' };
const saved = JSON.parse(localStorage.getItem('lab-ui') || '{}');
const ui = { view: 'split', player: 'climber', tab: 'profile', viewport: '375x812', theme: 'xvx', mirror: true, ...saved };
// A reproduction link opens the lab in exactly the reported situation.
const link = new URLSearchParams(location.hash.slice(1));
for (const k of ['view', 'player', 'tab', 'viewport', 'theme']) if (link.has(k)) ui[k] = link.get(k);
let S = null, active = 'next', builds = {}, pages = {}, picked = '';
const remember = () => { localStorage.setItem('lab-ui', JSON.stringify(ui)); history.replaceState(null, '', '#' + new URLSearchParams({ view: ui.view, player: ui.player, tab: ui.tab, viewport: ui.viewport, theme: ui.theme })); };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const frame = (side) => $(`article[data-side=${side}] iframe`);
const siteOrigin = (side) => `${location.protocol}//${location.hostname}:${S.ports[side]}`;

let messageTimer;
function say(text, bad = false) { const m = $('#message'); m.textContent = text; m.classList.toggle('bad', bad); m.hidden = false; clearTimeout(messageTimer); messageTimer = setTimeout(() => { m.hidden = true; }, bad ? 9000 : 3500); }
async function api(method, name, body) {
  const res = await fetch('/api/' + name + (method === 'GET' && body ? '?' + new URLSearchParams(body) : ''), { method, ...(method === 'POST' ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) } : {}) });
  const data = await res.json(); if (!res.ok) throw new Error(data.error); return data;
}
const run = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { say(e.message, true); } };

function enter(sides = ['base', 'next'], extra = {}) {
  const seed = Math.floor(Math.random() * 1e9) + 1;
  for (const side of sides) {
    if (!S || !['ready', 'building', 'stale'].includes(S[side].status)) continue;
    pages[side] = null;
    frame(side).src = `${siteOrigin(side)}/__lab/enter?` + new URLSearchParams({ player: ui.player, theme: ui.theme, tab: ui.tab, seed, ...extra });
  }
}

// ---------- rendering ----------

const fillSelect = (el, entries, value) => { el.innerHTML = entries.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); el.value = value; };

function layout() {
  const v = S.options.viewports.find((x) => x.id === ui.viewport) || S.options.viewports[1];
  for (const f of $$('iframe')) { f.style.width = v.width + 'px'; f.style.height = v.height + 'px'; }
  $('#stage').classList.toggle('one', ui.view !== 'split');
  for (const a of $$('article')) { a.classList.toggle('shown', a.dataset.side === ui.view); a.style.width = v.width + 2 + 'px'; }
  for (const b of $$('#view button')) b.setAttribute('aria-pressed', b.dataset.view === ui.view);
  if (ui.view !== 'split') active = ui.view;
}

function describe(p) { return [S.options.regions[p.region], p.rating ? p.rating.toFixed(2) : '无成绩', p.sources.map((s) => S.options.kinds[s.kind].label).join('+') || '未绑定'].join(' · '); }

function render() {
  const o = S.options;
  $('#players').innerHTML = `<button class="player" data-id="guest" aria-pressed="${ui.player === 'guest'}">游客<small>未登录，内置演示玩家</small></button>` + S.players.map((p) => `<button class="player" data-id="${p.id}" aria-pressed="${p.id === ui.player}" title="${esc(describe(p))}">${esc(p.name)}<small>${esc(p.note || describe(p))}</small></button>`).join('');
  const p = S.players.find((x) => x.id === ui.player);
  $('#detail').hidden = !p;
  if (p) $('#detail').innerHTML = `<h2>${esc(p.name)}</h2><div>${esc(describe(p))} · ${esc(o.goals[p.goal])} · ${esc(o.merges[p.merge])}</div>
    <div class="row"><button data-do="step" title="再玩一次，然后在页面里同步">再玩一次</button><small>已多玩 ${p.step} 次</small></div>
    ${p.sources.map((s, i) => `<div class="src"><b>${esc(o.kinds[s.kind].label)}</b> <small>${[s.lag ? `落后 ${s.lag} 次` : '最新', s.coverage < 1 ? `覆盖 ${Math.round(s.coverage * 100)}%` : '', s.noLamps ? '缺点灯' : ''].filter(Boolean).join(' · ')}</small>
      <div class="row">${['direct', 'json'].includes(s.kind) ? `<button data-do="push" data-i="${i}">推送</button>` : `<select data-do="fault" data-i="${i}" aria-label="上游状态">${Object.entries(o.faults).map(([k, l]) => `<option value="${k}"${k === s.fault ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`}<a href="/score-file?id=${p.id}&index=${i}" download>成绩文件</a></div></div>`).join('')}
    <div class="row"><button data-do="edit">编辑</button><button data-do="copy">复制</button><button data-do="reset" title="删除两侧的账号和本地设置，按档案重新创建">重置</button><button data-do="delete">${o.presets.includes(p.id) ? '恢复预设' : '删除'}</button></div>`;
  const ver = (k, name) => { const s = S[k], i = s.info; return `<div class="field"><b>${name}</b><span>${i ? `${esc(i.version)} · ${esc(i.sha)}${i.dirty ? ' + 改动' : ''}` : esc(s.status)}</span></div>${i ? `<small>${esc(i.subject)}</small>` : ''}${s.status === 'building' ? '<div>正在构建…</div>' : ''}${s.error ? `<div class="bad">${s.status === 'stale' ? '新改动构建失败，仍在显示上一个可用版本。\n' : ''}${esc(s.error)}</div>` : ''}`; };
  $('#versions').innerHTML = ver('base', '基线') + ver('next', '候选') + '<div class="row"><button data-do="base">更换基线</button><button data-do="rebuild">重新构建</button></div>';
  for (const k of ['base', 'next']) { const i = S[k].info, a = $(`article[data-side=${k}]`); $('.ver', a).textContent = i ? `${i.version} · ${i.sha}${i.dirty ? ' + 改动' : ''}${S[k].status === 'stale' ? ' · 新构建失败' : ''}` : '准备中'; $('a', a).href = `${siteOrigin(k)}/__lab/enter?` + new URLSearchParams({ player: ui.player, theme: ui.theme, tab: ui.tab }); }
  $('#delay').value = String(S.net.delay); $('#fail').value = S.net.fail;
}

const events = new EventSource('/events');
// A link from saved feedback first puts the player back as it was when the feedback was written.
const restored = link.has('fb') ? api('GET', 'feedback').then((list) => { const p = list.find((i) => i.id === link.get('fb'))?.context.player; return p && api('POST', 'player', p); }).catch((e) => say(e.message, true)) : null;
events.onmessage = async (e) => {
  await restored;
  const first = !S; S = JSON.parse(e.data);
  if (first) {
    fillSelect($('#tab'), Object.entries(TABS), ui.tab); fillSelect($('#viewport'), S.options.viewports.map((v) => [v.id, v.id.replace('x', '×')]), ui.viewport); fillSelect($('#theme'), S.options.themes.map((t) => [t, t]), ui.theme);
    $('#mirror').checked = ui.mirror;
    if (ui.player !== 'guest' && !S.players.some((p) => p.id === ui.player)) ui.player = 'guest';
    layout();
  }
  for (const k of ['base', 'next']) { const at = S[k].info?.at; if (at && builds[k] !== at) { const known = builds[k]; builds[k] = at; enter([k]); if (known) say(`${k === 'next' ? '候选' : '基线'}版已更新`); } }
  render();
};
events.onerror = () => say('实验室服务没有响应，正在重新连接…', true);

// ---------- actions ----------

function choosePlayer(id) { ui.player = id; remember(); render(); enter(); }
$('#players').onclick = (e) => { const b = e.target.closest('.player'); if (b) choosePlayer(b.dataset.id); };
$('#view').onclick = (e) => { const v = e.target.dataset.view; if (v) { ui.view = v; remember(); layout(); } };
function flip() { ui.view = ui.view === 'next' || (ui.view === 'split' && active === 'next') ? 'base' : 'next'; remember(); layout(); frame(ui.view).focus(); }
$('#flip').onclick = flip;
$('#tab').onchange = (e) => { ui.tab = e.target.value; remember(); for (const k of ['base', 'next']) frame(k).contentWindow.postMessage({ lab: 'tab', tab: ui.tab }, siteOrigin(k)); };
$('#viewport').onchange = (e) => { ui.viewport = e.target.value; remember(); layout(); };
$('#theme').onchange = (e) => { ui.theme = e.target.value; remember(); enter(); render(); };
$('#mirror').onchange = (e) => { ui.mirror = e.target.checked; remember(); };
$('#reload').onclick = () => enter();
$('#delay').onchange = $('#fail').onchange = run(async () => { await api('POST', 'net', { delay: $('#delay').value, fail: $('#fail').value }); enter(); });
$('#crowd').onclick = run(async (e) => { e.target.disabled = true; say('正在创建其他玩家，约需一分钟…'); try { const r = await api('POST', 'crowd', { count: 30 }); const err = r.base.error || r.next.error; if (err) throw new Error(err); say('已填充。排行榜会在下次打开时重算'); } finally { $('#crowd').disabled = false; } });
$('#newPlayer').onclick = () => editPlayer({ name: '', region: 'cn', rating: 15.5, charts: 500, goal: 'rating', merge: 'single', sources: [{ kind: 'lxns' }] }, true);
$('#versions').onclick = run(async (e) => {
  if (e.target.dataset.do === 'rebuild') await api('POST', 'rebuild');
  if (e.target.dataset.do === 'base') { const ref = prompt('基线版本（分支、标签或提交）', 'origin/main'); if (ref) { say('正在构建基线…'); await api('POST', 'base', { ref }); } }
});
$('#detail').onchange = run(async (e) => { if (e.target.dataset.do === 'fault') { await api('POST', 'player/fault', { id: ui.player, index: Number(e.target.dataset.i), fault: e.target.value }); say('已设置，下次同步时生效'); } });
$('#detail').onclick = run(async (e) => {
  const what = e.target.dataset.do, p = S.players.find((x) => x.id === ui.player); if (!what || !p) return;
  if (what === 'step') { await api('POST', 'player/step', { id: p.id }); say('上游已有新成绩，在页面里点「同步」读取；直连和 JSON 点「推送」'); }
  if (what === 'push') { const r = await api('POST', 'push', { id: p.id, index: Number(e.target.dataset.i) }); const err = r.base.error || r.next.error; if (err) throw new Error(err); say('两侧都已收到推送'); enter(); }
  if (what === 'edit') editPlayer(p, false);
  if (what === 'copy') editPlayer({ ...p, name: p.name + ' 2', step: 0 }, true);
  if (what === 'reset') enter(undefined, { reset: 1, clean: 1 });
  if (what === 'delete') { await api('POST', 'player/delete', { id: p.id }); if (!S.options.presets.includes(p.id)) choosePlayer('guest'); else enter(); }
});

// ---------- player editor ----------

let editing = null;
const sourceRow = (s, region) => `<tr><td><select name="kind">${Object.entries(S.options.kinds).filter(([, k]) => region !== 'intl' || k.regions.includes('intl')).map(([k, v]) => `<option value="${k}"${k === s.kind ? ' selected' : ''}>${v.label}</option>`).join('')}</select></td><td><input name="lag" type="number" min="0" max="10" value="${s.lag || 0}"></td><td><input name="coverage" type="number" min="0" max="100" value="${Math.round((s.coverage ?? 1) * 100)}"></td><td><input name="noLamps" type="checkbox"${s.noLamps ? ' checked' : ''}></td><td><button type="button" data-remove>移除</button></td></tr>`;
function editPlayer(p, isNew) {
  const d = $('#playerDialog'), f = $('form', d);
  editing = { ...p, id: isNew ? 'p' + Date.now().toString(36) : p.id, ...(isNew ? { seed: '' } : {}) };
  $('h2', d).textContent = isNew ? '新建玩家' : '编辑玩家';
  for (const [k, o] of [['region', 'regions'], ['goal', 'goals'], ['merge', 'merges']]) fillSelect(f.elements[k], Object.entries(S.options[o]), p[k]);
  for (const k of ['name', 'rating', 'charts', 'note']) f.elements[k].value = p[k] ?? '';
  $('#sourceRows tbody').innerHTML = p.sources.map((s) => sourceRow(s, p.region)).join('');
  d.showModal();
}
$('#addSource').onclick = () => $('#sourceRows tbody').insertAdjacentHTML('beforeend', sourceRow({ kind: 'direct' }, $('#playerDialog form').elements.region.value));
$('#sourceRows').onclick = (e) => { if ('remove' in e.target.dataset) e.target.closest('tr').remove(); };
$('#playerDialog form').onsubmit = run(async (e) => {
  e.preventDefault();
  const f = e.target, sources = $$('#sourceRows tbody tr').map((tr, i) => ({ kind: $('[name=kind]', tr).value, lag: Number($('[name=lag]', tr).value), coverage: Number($('[name=coverage]', tr).value) / 100, noLamps: $('[name=noLamps]', tr).checked, fault: editing.sources[i]?.fault }));
  const p = await api('POST', 'player', { ...editing, name: f.elements.name.value, region: f.elements.region.value, goal: f.elements.goal.value, merge: f.elements.merge.value, note: f.elements.note.value, rating: f.elements.rating.value, charts: f.elements.charts.value, sources });
  $('#playerDialog').close(); choosePlayer(p.id);
});
for (const b of $$('[data-close]')) b.onclick = () => b.closest('dialog').close();

// ---------- feedback ----------

async function loadFeedback() { const list = await api('GET', 'feedback'); $('#fbList').innerHTML = list.length ? list.map((i) => `<div class="fb"><small>${esc(new Date(i.at).toLocaleString('zh-CN'))} · ${{ open: '待处理', done: '已处理', wontfix: '不处理' }[i.status]} · ${esc(i.context.page?.tab || '')} · <a href="${esc(i.context.link)}&fb=${i.id}" target="_blank">复现</a></small><p>${esc(i.text)}</p>${i.reply ? `<p><b>答复</b> ${esc(i.reply)}</p>` : ''}</div>`).join('') : '<p class="hint">还没有反馈</p>'; }
function openFeedback() {
  const page = pages[active], names = { base: '基线', next: '候选' };
  $('#fbWhere').textContent = `${names[active]} · ${page ? [page.tab, ...page.dialogs].join(' › ') : '页面未就绪'}${picked ? ' · ' + picked : ''}`;
  if (!$('#feedbackDialog').open) $('#feedbackDialog').showModal();
  run(loadFeedback)();
}
$('#feedback').onclick = () => { picked = ''; openFeedback(); };
$('#pickElement').onclick = () => { $('#feedbackDialog').close(); say('点一下页面里的元素'); for (const k of ['base', 'next']) frame(k).contentWindow.postMessage({ lab: 'pick', on: true }, siteOrigin(k)); };
$('#feedbackDialog form').onsubmit = run(async (e) => {
  e.preventDefault();
  const page = pages[active] ? { ...pages[active], element: picked } : null, player = S.players.find((p) => p.id === ui.player) || null;
  const url = new URL(location.href); url.hash = new URLSearchParams({ view: active, player: ui.player, tab: page?.tabId || ui.tab, viewport: ui.viewport, theme: ui.theme });
  await api('POST', 'feedback', { text: e.target.elements.text.value, context: { side: active, page, player, viewport: ui.viewport, theme: ui.theme, link: url.href } });
  e.target.reset(); picked = ''; $('#feedbackDialog').close(); say('已记录');
});

// ---------- messages from the pages ----------

addEventListener('message', (e) => {
  const m = e.data || {}; if (!S || !m.side || e.origin !== siteOrigin(m.side)) return;
  const other = m.side === 'base' ? 'next' : 'base';
  if (m.lab === 'state') { pages[m.side] = m.page; if (m.page.tabId && m.side === active) { ui.tab = m.page.tabId; $('#tab').value = ui.tab; remember(); } }
  else if (m.lab === 'act') { active = m.side; if (ui.mirror) frame(other).contentWindow.postMessage({ lab: 'perform', act: m.act }, siteOrigin(other)); }
  else if (m.lab === 'miss' && m.act.kind === 'click') say(`${m.side === 'next' ? '候选' : '基线'}版没有对应的控件，未同步这次点击`);
  else if (m.lab === 'picked') { active = m.side; picked = m.element; for (const k of ['base', 'next']) frame(k).contentWindow.postMessage({ lab: 'pick', on: false }, siteOrigin(k)); openFeedback(); }
  else if (m.lab === 'notes') say(m.notes.join('\n'), true);
  else if (m.lab === 'key') m.key === 'KeyX' ? flip() : openFeedback();
});
addEventListener('keydown', (e) => { if (!e.altKey) return; if (e.code === 'KeyX') { e.preventDefault(); flip(); } if (e.code === 'KeyF') { e.preventDefault(); picked = ''; openFeedback(); } });
