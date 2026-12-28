// Page list for scripts/dx-style-golden.mjs: which themes, viewports and page states are captured.
// Every capture starts from a fresh browser profile (no login, the built-in demo player), so what
// each state shows depends only on the build.
//
// A state is reached from the freshly loaded home page by `open` (run in the page), and undone by
// `close` before the next state. `ready` is a selector that exists once the state is open: a state
// whose `ready` is missing on both sides is reported and fails the run (exit 2), since a changed
// button or id would otherwise silently capture the previous state again.

// Visual themes: the eleven classic art themes plus the clean UI in its light and dark scheme.
// `storage` is written to localStorage before the page loads (theme-boot181.js reads it).
const ART = ['xvx', 'mate', 'luminous', 'sun', 'new', 'paradiselost', 'crystal', 'amazon', 'star', 'air', 'origin'];
export const THEMES = [
  ...ART.map((id) => ({ id, storage: { 'chuni-art-theme': id } })),
  { id: 'clean-light', storage: { 'chuni-ui-style': 'clean', 'chuni-clean-scheme': 'light' } },
  { id: 'clean-dark', storage: { 'chuni-ui-style': 'clean', 'chuni-clean-scheme': 'dark' } },
];

// The viewports every UI change must cover (docs/UI_DESIGN_SYSTEM.md section 6).
export const VIEWPORTS = [
  { id: '320x568', width: 320, height: 568 },
  { id: '375x812', width: 375, height: 812 },
  { id: '812x375', width: 812, height: 375 },
  { id: '768x1024', width: 768, height: 1024 },
  { id: '1024x768', width: 1024, height: 768 },
  { id: '1440x900', width: 1440, height: 900 },
];

const tab = (name) => ({ id: 'tab-' + name, open: `document.querySelector('.tab[data-tab="${name}"]')?.click()`, ready: `.tab.active[data-tab="${name}"]` });
const dialog = (id, button) => ({
  id: 'dialog-' + id,
  open: `document.querySelector('${button}')?.click()`,
  ready: `#${id}[open]`,
  close: `document.querySelectorAll('dialog[open]').forEach((d) => d.close())`,
});

// Switches the guest demo player (#guestDemoPreset) and opens a tab; close restores the previous player.
const demo = (preset, tabName) => ({
  id: `demo-${preset.replace(/^sample-/, '')}`,
  open: `(() => { const s = document.querySelector('#guestDemoPreset'); if (!s) return; window.__sgDemo = s.value; s.value = '${preset}'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('.tab[data-tab="${tabName}"]')?.click(); })()`,
  ready: `#guestDemoPreset option[value="${preset}"]:checked`,
  close: `(() => { const s = document.querySelector('#guestDemoPreset'); if (s && window.__sgDemo) { s.value = window.__sgDemo; s.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('.tab[data-tab="profile"]')?.click(); })()`,
});

// Main tabs, then the dialogs a visitor can open from the home page.
export const STATES = [
  { id: 'home', ready: '.tab.active[data-tab="profile"]' },
  tab('records'),
  {
    id: 'records-filter',
    open: `(() => {
      document.querySelector('.tab[data-tab="records"]').click();
      if (innerWidth <= 760) document.querySelector('#mobileFilterBtn').click();
      else document.querySelector('#filterCollapseBtn[aria-expanded="false"]')?.click();
    })()`,
    ready: '#filterPanel .op-mode-group .statechoices',
    close: `document.querySelector(innerWidth <= 760 ? '#closeFilters' : '#filterCollapseBtn[aria-expanded="true"]')?.click()`,
  },
  tab('op'),
  tab('versions'),
  tab('calculator'),
  tab('community'),
  tab('leaderboard'),
  {
    id: 'dialog-leaderboardSettings',
    open: `(async () => {
      await ensureChunk198('lb-settings');
      const guest = siteUser;
      try {
        siteUser = {preferences: {leaderboard: {boards: {song: 'anonymous'}}}};
        window.openLeaderboardSettings();
      } finally { siteUser = guest; }
    })()`,
    ready: '#leaderboardSettings[open]',
    close: `document.querySelector('#leaderboardSettings')?.close()`,
  },
  tab('games'),
  dialog('helpDialog', '#helpBtn'),
  {
    id: 'dialog-versionImpactDialog',
    open: `openVersionImpact()`,
    ready: '#versionImpactDialog[open]',
    close: `document.querySelectorAll('dialog[open]').forEach((d) => d.close())`,
  },
  dialog('appearanceDialog', '#appearanceBtn'),
  dialog('accountsDialog', '#accountsBtn'),
  dialog('siteAccountDialog', '#bindBtn'),
  dialog('toolboxDialog', '#openToolboxBtn'),
  dialog('feedbackDialog', '#siteFeedbackBtn'),
  {
    id: 'dialog-storyArchive',
    open: `window.openStoryArchive139?.('relation/shinonome')`,
    ready: '#storyArchiveDialog139[open]',
    close: `document.querySelectorAll('dialog[open]').forEach((d) => d.close())`,
  },
  // The home page with reduced motion switched on from its own button.
  {
    id: 'home-lowmotion',
    open: `document.querySelector('#appearanceDialog #motionBtn')?.click()`,
    ready: 'body.lowmotion',
    close: `document.querySelector('#appearanceDialog #motionBtn')?.click()`,
  },
  // Other built-in demo players: gold board on the OP tab, and the 无底板虹极 rating card on home.
  demo('sample-gold', 'op'),
  demo('sample-extreme92', 'profile'),
  {
    id: 'dialog-detailDialog',
    open: `(document.querySelector('.tab[data-tab="records"]')?.click(), document.querySelector('#cards [data-key], #cards .card, #cards article')?.click())`,
    ready: '#detailDialog[open]',
    close: `document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.querySelector('.tab[data-tab="profile"]')?.click()`,
  },
];

// Two plan sizes.
// - Smoke (the default, for local runs within the memory and time budget, about 85 states): the
//   main themes × a phone, a landscape phone and a desktop viewport × the pages and dialogs with the
//   most layout.
// - Full (`--full`, about 230 states; run on CI): every theme, viewport and state at least once.
//   Layout rules are mostly shared by all classic themes, so the whole width range runs on X-VERSE-X
//   and the clean UI; the other themes mostly change colours and decoration, so they run on fewer
//   viewports and states.
const PHONE = '375x812', DESKTOP = '1440x900';
const ALL = STATES.map((s) => s.id);
// The states whose layout differs most between widths (long lists, grids, the largest dialogs).
const LAYOUT = ['home', 'tab-records', 'tab-op', 'demo-gold', 'dialog-detailDialog', 'dialog-toolboxDialog'];
const SMOKE = {
  themes: ['xvx', 'paradiselost', 'clean-light', 'clean-dark'],
  viewports: [PHONE, '812x375', DESKTOP],
  states: [...LAYOUT, 'tab-versions'],
};
const FULL_SCOPE = {
  xvx: { [PHONE]: ALL, [DESKTOP]: ALL, other: LAYOUT },
  'clean-light': { [PHONE]: ALL, [DESKTOP]: ALL, other: LAYOUT },
  mate: { [PHONE]: LAYOUT, [DESKTOP]: ALL },
  paradiselost: { [PHONE]: LAYOUT, [DESKTOP]: ALL },
  'clean-dark': { [PHONE]: LAYOUT, [DESKTOP]: ALL },
};
const OTHER_THEMES = { [PHONE]: ['home', 'tab-op'], [DESKTOP]: ['home', 'tab-op'] };

function planStates(themeId, viewportId, full) {
  if (!full) return SMOKE.themes.includes(themeId) && SMOKE.viewports.includes(viewportId) ? SMOKE.states : [];
  const scope = FULL_SCOPE[themeId] || OTHER_THEMES;
  return scope[viewportId] || scope.other || [];
}

// Jobs: one per theme and viewport (one page load), each with the states to capture.
// `themes` and `viewports` filter the plan; `states` replaces it: those states on every theme and
// viewport that is left.
export function plan({ themes, viewports, states, full = false } = {}) {
  const out = [];
  for (const theme of THEMES) {
    if (themes && !themes.includes(theme.id)) continue;
    for (const viewport of VIEWPORTS) {
      if (viewports && !viewports.includes(viewport.id)) continue;
      const ids = states || planStates(theme.id, viewport.id, full);
      const list = STATES.filter((s) => ids.includes(s.id));
      if (list.length) out.push({ theme, viewport, states: list });
    }
  }
  return out;
}

// Subtrees whose content is not a function of the build (live clocks, animated canvases) are left
// out of the style comparison and blacked out in screenshots.
export const MASK = ['canvas', 'video', 'iframe'];

// Text that page timers rewrite (the daily countdown ticks every second): when it was rendered
// depends on which clock step a lazy chunk landed in, so its digits differ between runs, and with
// them the width of its box and its parents. Before each capture, every digit in these elements is
// replaced by 0 on both sides; the element itself is still compared.
export const FREEZE_TEXT = ['#dailyCountdown197 b'];
