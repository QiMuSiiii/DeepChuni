// Modal stack and layered dismissal.
const DialogStack = (() => {
 const stack = [];
 const promoting = new WeakMap();
 const layers = new WeakMap();
 let promoSeq = 0;

 const sync = () => {
  for (let i = stack.length - 1; i >= 0; i--) {
   if (!stack[i] || stack[i].open === false) stack.splice(i, 1);
  }
 };

 const top = () => {
  sync();
  if (stack.length) return stack[stack.length - 1];
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
   const openList = document.querySelectorAll('dialog[open]');
   return openList.length ? openList[openList.length - 1] : null;
  }
  return null;
 };

 const open = (dlg, opts = {}) => {
  if (!dlg) return dlg;
  if (opts && opts.backdropClose === false && dlg.dataset) {
   dlg.dataset.noBackdropClose = '1';
  }
  if (opts && typeof opts.onCancelLayer === 'function') {
   layers.set(dlg, opts.onCancelLayer);
  }
  sync();
  if (dlg.open) {
   if (stack[stack.length - 1] === dlg) return dlg;
   const token = ++promoSeq;
   promoting.set(dlg, token);
   try {
    if (typeof dlg.close === 'function') dlg.close();
   } catch {}
   setTimeout(() => {
    if (promoting.get(dlg) === token) promoting.delete(dlg);
   }, 0);
  }
  const prev = stack.length ? stack[stack.length - 1] : null;
  const idx = stack.indexOf(dlg);
  if (idx !== -1) stack.splice(idx, 1);
  // Screen readers announce a dialog by its heading. Dialogs that rebuild their content lose the link, so check every time.
  if (typeof dlg.getAttribute === 'function' && typeof document !== 'undefined' && !dlg.getAttribute('aria-label') && !document.getElementById?.(dlg.getAttribute('aria-labelledby') || '')) {
   const heading = dlg.querySelector('.dialoghead h2, h2');
   if (heading) {
    if (!heading.id) heading.id = (dlg.id || 'dialog') + '-title';
    dlg.setAttribute('aria-labelledby', heading.id);
   }
  }
  if (typeof dlg.showModal === 'function') dlg.showModal();
  // Native showModal focuses the first control, which is usually 「关闭」 in the
  // head; start on the dialog itself instead so Enter/Space cannot dismiss it.
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  if (active && typeof active.closest === 'function' && active.closest('.dialoghead') && active.closest('dialog') === dlg && typeof dlg.focus === 'function') {
   if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1');
   dlg.focus({ preventScroll: true });
  }
  stack.push(dlg);
  if (prev && prev !== dlg && typeof prev.__onChildDialogOpen === 'function') {
   try { prev.__onChildDialogOpen(dlg); } catch {}
  }
  return dlg;
 };

 const close = (dlg, returnValue) => {
  if (!dlg) return;
  promoting.delete(dlg);
  const idx = stack.indexOf(dlg);
  if (idx !== -1) stack.splice(idx, 1);
  if (dlg.open && typeof dlg.close === 'function') {
   if (returnValue !== undefined) dlg.close(returnValue);
   else dlg.close();
  }
 };

 const closeAll = () => {
  sync();
  for (let i = stack.length - 1; i >= 0; i--) close(stack[i]);
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
   const rest = [...document.querySelectorAll('dialog[open]')];
   for (let i = rest.length - 1; i >= 0; i--) close(rest[i]);
  }
 };

 const isPromoting = dlg => Boolean(dlg && promoting.has(dlg));

 const hasOpen = () => {
  sync();
  if (stack.some(d => d && d.open)) return true;
  return typeof document !== 'undefined' && typeof document.querySelector === 'function' && Boolean(document.querySelector('dialog[open]'));
 };

 const registerLayer = (dlg, peelFn) => {
  if (dlg && typeof peelFn === 'function') layers.set(dlg, peelFn);
 };

 if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  let downTarget = null;
  const isOutside = (d, ev) => {
   if (!d || typeof d.getBoundingClientRect !== 'function') return false;
   const r = d.getBoundingClientRect();
   return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
  };
  document.addEventListener('close', e => {
   const dlg = e.target;
   if (!dlg || dlg.tagName !== 'DIALOG') return;
   const token = promoting.get(dlg);
   if (token) {
    queueMicrotask(() => {
     if (promoting.get(dlg) === token) promoting.delete(dlg);
    });
    return;
   }
   if (dlg.open) return;
   const idx = stack.indexOf(dlg);
   if (idx !== -1) stack.splice(idx, 1);
  }, true);
  document.addEventListener('pointerdown', e => {
   if (e.button !== 0 || e.isPrimary === false) { downTarget = null; return; }
   const t = top();
   downTarget = (t && e.target === t && t.dataset?.noBackdropClose !== '1' && isOutside(t, e)) ? t : null;
  }, true);
  document.addEventListener('pointerup', e => {
   if (e.button !== 0 || e.isPrimary === false) { downTarget = null; return; }
   const t = top();
   const hit = downTarget && downTarget === t && e.target === t && t.dataset?.noBackdropClose !== '1' && isOutside(t, e);
   downTarget = null;
   if (hit) close(t);
  }, true);
  document.addEventListener('pointercancel', () => { downTarget = null; }, true);
  document.addEventListener('cancel', e => {
   const dlg = e.target;
   if (!dlg || dlg.tagName !== 'DIALOG') return;
   const peel = layers.get(dlg);
   if (peel && peel()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
   const pop = dlg.querySelector?.('.export-multi-pop316.is-open-fallback316');
   if (pop) { pop.classList.remove('is-open-fallback316'); e.preventDefault(); e.stopImmediatePropagation(); return; }
   const det = dlg.querySelector?.('details[open][data-esc-peel], #adviceOptions93[open], .direct-local-fold226[open], .account-danger-card127[open]');
   if (det) { det.open = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
   dlg.addEventListener('cancel', ev => {
    if (!ev.defaultPrevented) { ev.preventDefault(); close(dlg); }
   }, { once: true });
  }, true);
 }

 return { open, close, closeAll, top, isPromoting, hasOpen, registerLayer };
})();
if (typeof window !== 'undefined') window.DialogStack = DialogStack;
