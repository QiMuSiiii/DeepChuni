// Lab helper added to every page the lab serves (never part of the product). Reports what the page
// shows, repeats actions from the other side, and picks an element for feedback.
(() => {
  const self = document.currentScript, side = self.dataset.side, lab = `${location.protocol}//${location.hostname}:${self.dataset.lab}`;
  // The same random draws on both sides after each entry, so recommendations and draws can be compared.
  let seed = Number(sessionStorage.getItem('__lab:seed')) || 1;
  Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const errors = [], failed = [];
  const note = (list, text) => { list.push(String(text).slice(0, 200)); if (list.length > 8) list.shift(); report(); };
  addEventListener('error', (e) => note(errors, e.message || 'resource'));
  addEventListener('unhandledrejection', (e) => note(errors, e.reason?.message || e.reason));
  const realFetch = window.fetch;
  window.fetch = async (...args) => {
    const url = String(args[0]?.url || args[0]);
    try { const r = await realFetch(...args); if (r.status >= 400) note(failed, `${r.status} ${url}`); return r; } catch (e) { if (e?.name !== 'AbortError') note(failed, `${e?.name} ${url}`); throw e; }
  };
  if (parent === window) return;

  // id when unique, otherwise a :nth-of-type path, so the same control is found in both versions.
  function pathOf(el) {
    const parts = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (n.id && document.querySelectorAll('#' + CSS.escape(n.id)).length === 1) { parts.unshift('#' + CSS.escape(n.id)); break; }
      const same = [...n.parentElement?.children || [n]].filter((x) => x.tagName === n.tagName);
      parts.unshift(n.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(n) + 1})` : ''));
    }
    return parts.join('>');
  }
  const send = (type, data) => parent.postMessage({ lab: type, side, ...data }, lab);
  const snapshot = () => ({
    tab: document.querySelector('.tab.active')?.textContent.trim() || document.title, tabId: document.querySelector('.tab.active')?.dataset.tab || '',
    dialogs: [...document.querySelectorAll('dialog[open]')].map((d) => d.querySelector('h1,h2,h3')?.textContent.trim().slice(0, 40) || d.id),
    path: location.pathname + location.search + location.hash, scroll: Math.round(scrollY), width: innerWidth, height: innerHeight, errors: [...errors], failed: [...failed],
  });
  let timer = 0, last = '';
  function report() { clearTimeout(timer); timer = setTimeout(() => { const s = snapshot(), t = JSON.stringify(s); if (t !== last) { last = t; send('state', { page: s }); } }, 120); }

  // Actions by the person on this side are offered to the other side.
  const isLab = (e) => !e.isTrusted || !document.hasFocus();
  addEventListener('click', (e) => { if (picking || isLab(e) || !(e.target instanceof Element)) return; send('act', { act: { kind: 'click', path: pathOf(e.target) } }); setTimeout(report, 60); }, true);
  addEventListener('change', (e) => { if (isLab(e) || !e.target.matches?.('input,select,textarea') || e.target.type === 'password' || e.target.type === 'file') return; const t = e.target; send('act', { act: { kind: 'value', path: pathOf(t), value: t.value, checked: t.checked } }); }, true);
  addEventListener('input', (e) => { if (isLab(e) || !e.target.matches?.('input[type=search],input[type=text],input:not([type]),input[type=number],input[type=range],textarea')) return; send('act', { act: { kind: 'value', path: pathOf(e.target), value: e.target.value } }); }, true);
  let scrollTimer = 0, quiet = 0;
  addEventListener('scroll', (e) => {
    if (performance.now() < quiet) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { const el = e.target === document ? document.scrollingElement : e.target; if (!el) return; send('act', { act: { kind: 'scroll', path: e.target === document ? '' : pathOf(el), y: el.scrollTop, x: el.scrollLeft } }); report(); }, 60);
  }, { capture: true, passive: true });

  function perform(act) {
    const el = act.path ? document.querySelector(act.path) : document.scrollingElement;
    if (!el) return send('miss', { act });
    if (act.kind === 'click') el.click?.() ?? el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    else if (act.kind === 'scroll') { quiet = performance.now() + 250; el.scrollTo({ top: act.y, left: act.x, behavior: 'instant' }); }
    else if (act.kind === 'value') {
      if ('checked' in act && ['checkbox', 'radio'].includes(el.type)) { if (el.checked === act.checked) return; el.checked = act.checked; } else el.value = act.value;
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    report();
  }

  let picking = false, box = null;
  function pick(on) {
    picking = on;
    if (!on) { box?.remove(); box = null; return; }
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;pointer-events:none;border:2px solid #ff2d78;background:#ff2d7822;z-index:2147483647';
    (document.querySelector('dialog[open]:last-of-type') || document.body).append(box);
  }
  addEventListener('pointermove', (e) => { if (!picking || !box) return; const r = document.elementFromPoint(e.clientX, e.clientY)?.getBoundingClientRect(); if (r) Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }, true);
  addEventListener('click', (e) => { if (!picking) return; e.preventDefault(); e.stopImmediatePropagation(); const t = document.elementFromPoint(e.clientX, e.clientY); pick(false); send('picked', { element: `${pathOf(t)} 「${(t.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}」` }); }, true);

  addEventListener('message', (e) => {
    if (e.origin !== lab) return;
    const m = e.data || {};
    if (m.lab === 'perform') perform(m.act);
    else if (m.lab === 'tab') document.querySelector(`.tab[data-tab="${CSS.escape(m.tab)}"]`)?.click();
    else if (m.lab === 'pick') pick(m.on);
    else if (m.lab === 'report') { last = ''; report(); }
  });
  addEventListener('keydown', (e) => { if (e.altKey && ['KeyX', 'KeyF'].includes(e.code)) { e.preventDefault(); send('key', { key: e.code }); } }, true);
  addEventListener('DOMContentLoaded', () => {
    const wanted = sessionStorage.getItem('__lab:tab'); sessionStorage.removeItem('__lab:tab');
    // The site attaches its handlers and picks the player after loading; try until the tab is open.
    if (wanted && wanted !== 'profile') { let tries = 0; const open = setInterval(() => { const t = document.querySelector(`.tab[data-tab="${CSS.escape(wanted)}"]`); if (!t || t.classList.contains('active') || ++tries > 40) return clearInterval(open); t.click(); }, 250); }
    const notes = sessionStorage.getItem('__lab:notes'); sessionStorage.removeItem('__lab:notes');
    if (notes) send('notes', { notes: JSON.parse(notes) });
    new MutationObserver(report).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'class'] });
    report();
  });
})();
