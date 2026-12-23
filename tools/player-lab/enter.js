// Switches this origin to another simulated player: keeps each player's local settings apart, applies
// the chosen theme, then opens the site. Runs on /__lab/enter only.
(async () => {
  const boot = window.__labBoot, STORE = '__lab:store:', WHO = '__lab:player';
  const previous = localStorage.getItem(WHO), own = (k) => k.startsWith('__lab:');
  const keys = Object.keys(localStorage).filter((k) => !own(k));
  if (previous !== boot.id || boot.reset) {
    if (previous) try { localStorage.setItem(STORE + previous, JSON.stringify(Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])))); } catch {}
    for (const k of keys) localStorage.removeItem(k);
    sessionStorage.clear();
    if (boot.reset) localStorage.removeItem(STORE + boot.id);
    for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(STORE + boot.id) || '{}'))) localStorage.setItem(k, v);
    localStorage.setItem(WHO, boot.id);
  }
  if (boot.storage) {
    for (const k of ['chuni-art-theme', 'chuni-ui-style', 'chuni-clean-scheme']) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(boot.storage)) localStorage.setItem(k, v);
  }
  if (boot.clean) {
    for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister();
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
    for (const d of await indexedDB.databases?.() || []) indexedDB.deleteDatabase(d.name);
  }
  sessionStorage.setItem('__lab:seed', boot.seed);
  if (boot.tab) sessionStorage.setItem('__lab:tab', boot.tab);
  if (boot.notes.length) sessionStorage.setItem('__lab:notes', JSON.stringify(boot.notes));
  location.replace(boot.next);
})();
