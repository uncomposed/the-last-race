// The Astrocade frame for the shipped game: a 720 x 1280 portrait iframe with no browser storage and no network.
//  - the game lays out as a 400 x 711 phone inside #pf-root, scaled 1.8x to fill the frame, so its phone layout and touch sizes carry over
//  - store stands in for localStorage: it lives in memory, loads from the player's Astrocade save slot at start, and saves back a moment after each change
//  - PFP is the small bridge the game's own code calls (patched in by build.mjs): media queries, pixel ratio, and the shell's hooks
export const SCALE = 1.8, VW = 400, VH = 1280 / SCALE;
const lib = () => window.lib || null;

// ---- storage: one save slot per player; the ghost store and the old board's keys are never kept
const mem = new Map();
const KEEP = k => !/^pf-(ghost|lb)/.test(k);
let saveT = 0;
function queue() { clearTimeout(saveT); saveT = setTimeout(flush, 700); }
export function flush() {
  clearTimeout(saveT);
  const kv = {}; for (const [k, v] of mem) if (KEEP(k)) kv[k] = v;
  try { const p = lib() && lib().saveUserGameState({v: 1, kv}); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
export const store = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(String(k), String(v)); if (KEEP(String(k))) queue(); },
  removeItem: k => { mem.delete(String(k)); queue(); },
  clear: () => { mem.clear(); queue(); },
  key: i => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
export async function loadState() {
  const L = lib(); if (!L || !L.getUserGameState) return;
  try {
    const r = await Promise.race([L.getUserGameState(), new Promise(res => setTimeout(() => res(null), 8000))]);
    const kv = r && r.state && r.state.kv;
    if (kv && typeof kv === 'object') for (const k of Object.keys(kv)) if (typeof kv[k] === 'string') mem.set(k, kv[k]);
  } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}

// ---- media queries: the frame is a portrait phone. Width queries are fixed on at build time; these are the ones the game asks in code
function fixed(q, matches) { return {matches, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; }}; }
export function touchy() {
  const L = lib();
  if (L && typeof L.shouldUseTouchControls === 'function') { try { return !!L.shouldUseTouchControls(); } catch (e) {} }
  return !!(window.matchMedia && window.matchMedia('(hover:none) and (pointer:coarse)').matches);
}
function mm(q) {
  const s = String(q).replace(/\s+/g, '');
  if (s.includes('max-width:600px')) return fixed(q, true);
  if (s === '(orientation:landscape)and(max-height:540px)') return fixed(q, false);
  if (s === '(hover:none)and(pointer:coarse)') return fixed(q, touchy());
  return window.matchMedia(q);
}

// ---- the root: everything the game draws lives here
let ROOT = null, SCROLL = null;
export function mountRoot(css, markup) {
  for (const href of ['https://cdn.jsdelivr.net/npm/@fontsource/pixelify-sans@5/500.css', 'https://cdn.jsdelivr.net/npm/@fontsource/pixelify-sans@5/700.css',
    'https://cdn.jsdelivr.net/npm/@fontsource/instrument-sans@5/400.css', 'https://cdn.jsdelivr.net/npm/@fontsource/instrument-sans@5/600.css',
    'https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5/400.css', 'https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5/500.css']) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
  }
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.documentElement.classList.add('pf-astro');
  if (touchy()) document.documentElement.classList.add('pf-touch');  // touch players: no keyboard numbers on the triangle
  ROOT = document.createElement('div'); ROOT.id = 'pf-root';
  SCROLL = document.createElement('div'); SCROLL.id = 'pf-scroll';
  ROOT.appendChild(SCROLL); document.body.appendChild(ROOT);
  const tmp = document.createElement('div'); tmp.innerHTML = markup;
  const main = tmp.querySelector('main'); SCROLL.appendChild(main);
  while (tmp.firstChild) ROOT.appendChild(tmp.firstChild);  /* the game screens (#gm) cover the root, outside the scroller */
  // a link would navigate the frame away from the game: links stay as text
  ROOT.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) e.preventDefault(); }, true);
  // the game sets body classes (playing, chill...): mirror nothing, they already sit on body above the root
}
// the effects layer draws in the root's own units (400 wide), but the browser measures in frame pixels: these two convert
Element.prototype.pfRect = function () {
  const r = this.getBoundingClientRect(), o = ROOT ? ROOT.getBoundingClientRect() : {left: 0, top: 0};
  const left = (r.left - o.left) / SCALE, top = (r.top - o.top) / SCALE, width = r.width / SCALE, height = r.height / SCALE;
  return {left, top, width, height, right: left + width, bottom: top + height, x: left, y: top};
};
SVGGraphicsElement.prototype.pfCTM = function () {
  const m = this.getScreenCTM(); if (!m) return null;
  const o = ROOT ? ROOT.getBoundingClientRect() : {left: 0, top: 0};
  return {a: m.a / SCALE, b: m.b / SCALE, c: m.c / SCALE, d: m.d / SCALE, e: (m.e - o.left) / SCALE, f: (m.f - o.top) / SCALE};
};

const hooks = {};
export const PFP = {
  mm,
  dpr: () => Math.min(4, (window.devicePixelRatio || 1) * SCALE),
  vw: () => VW, vh: () => VH,
  root: () => ROOT,
  touch: touchy,
  expose(o) { Object.assign(hooks, o); },
  get X() { return hooks; },
  start: null, after() {}, help: null,
  // haptics for the player's own physical moments: the game calls sfx with no options only for the player's lab (rivals and the recap pass a pan)
  buzz(n, o) {
    if (o) return;
    const p = {land: 'tick', crash: 'thud', strike: 'thud', scrape: 'warning', fall: 'error', dissolved: 'error', extinct: 'error', win: 'success', first: 'tap'}[n];
    if (p) { try { window.lib && window.lib.haptics && window.lib.haptics.play(p); } catch (e) {} }
  },
};
