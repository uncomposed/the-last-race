// The Astrocade screens around the shipped game: the start card, the leaderboard, About, and edit mode.
// The game's own screens (campaign list, daily card, how to play, debrief, awards) are unchanged and reached from here.
// The board is Astrocade's one native board, and it counts wins: campaign maps won plus days the daily was won.
// Private by default: a player is on the board only after pressing Post once; after that a new win updates it.
import {PFP, store, flush} from './platform.js';

const OPT = 'pf-astro-board';
const X = () => PFP.X;
const esc = s => X().gmEsc(s);
const L = () => window.lib || null;

export function wins() {
  const GS = X().GS(); let n = 0;
  for (const k of Object.keys(GS.won || {})) if (GS.won[k]) n++;
  for (const d of Object.keys(GS.days || {})) if (GS.days[d] && GS.days[d].won) n++;
  return n;
}
const mapsWon = () => { const GS = X().GS(); return GS.prog[0] + GS.prog[1] + GS.prog[2]; };

function muted() { const b = document.getElementById('btn-mute'); return b && b.getAttribute('aria-pressed') === 'false'; }
const ICON = {
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.3 9.4a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.3" fill="currentColor"/></svg>',
  board: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20v-6h4v6M10 20V8h4v12M15 20v-9h4v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  awards: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5A3.5 3.5 0 0 1 16.5 10M12 13v4M8 21h8M9 17h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  about: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.4" fill="currentColor"/></svg>',
  snd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path class="w" d="M15.5 8.5c1.6 2 1.6 5 0 7M18.5 6c3 3.4 3 8.6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="x" d="M15.5 9l5 6M20.5 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};

// the start card: the name, one line, one big action, and a row of icons for everything else (Astrocade: layered screens, little text)
// the next campaign map not yet won, or null when all nine are
function nextMap() { const GS = X().GS(); for (let a = 1; a <= 3; a++) { const p = GS.prog[a - 1]; if (p < 3) return [a, p + 1]; } return null; }

// first run: the How to play animation plays on its own, then the tutorial race, then Act 1 Map 1. One tap at most.
let tourT = 0;
function tour() {
  X().gmShow('<div class="pf-tour"><p class="eyebrow">How to play</p><h1>Five things, thirty seconds</h1><div id="pf-tour-slot"></div>' +
    '<div class="pf-main"><button class="primary pf-play" type="button" data-pf="tut"><span>Try it</span><small>Tutorial race</small></button>' +
    '<button type="button" data-pf="skip"><span>Skip</span><small>Straight to the race</small></button></div></div>');
  const t = X().makeTour(); document.getElementById('pf-tour-slot').appendChild(t.el); t.show();
  clearTimeout(tourT);
  tourT = setTimeout(() => { if (t.el.isConnected && t.el.offsetParent !== null) tut(); }, 33000);  /* one full loop, then the practice race starts by itself */
}
// the first run: a five-second wordless intro, then the tutorial starts by itself (tap to start it sooner)
function intro() {
  // no watch-only intro (Cole, 2026-12-18: a demo that looks like the game but ignores you reads as broken): the first screen is the real race
  tut();
}
function tut() { clearTimeout(tourT); X().TUT.start(1); }
// Play: straight into the next map, racing (no map list, no map card)
function play() {
  if (!X().TUT.done()) return intro();
  const n = nextMap(); if (!n) return X().gmCamp();
  X().gmCampRace(n[0], n[1]); X().go();
}

let firstShow = true;
function start() {
  if (firstShow) { firstShow = false; if (!X().TUT.done()) return intro(); }
  const GS = X().GS(), any = mapsWon() > 0, D = X().gmDailyOf(X().gmToday()), d = GS.days[D.date];
  let next = '';
  for (let a = 1; a <= 3 && !next; a++) { const p = GS.prog[a - 1]; if (p < 3) next = 'Act ' + a + ' · Map ' + (p + 1); }
  const lanes = [0, 1, 2, 3].map(i => '<i class="pfh-lab l' + i + '"></i>').join('');
  X().gmShow(
    '<div class="pf-start">' +
    '<div class="pf-hero" aria-hidden="true"><div class="pfh-track">' + lanes + '<b class="pfh-box b1"></b><b class="pfh-box b2"></b><b class="pfh-flag"></b></div></div>' +
    '<p class="eyebrow">A game about an AI race</p><h1 class="gm-logo pf-logo">The Last Race</h1><p class="pf-tag">Pacing the Frontier</p>' +
    '<p class="pf-line">Get there first. Stay in the race. Don\'t end it for everyone.</p>' +
    '<div class="pf-main">' +
    (GS.end
      ? '<button class="primary pf-play" type="button" data-pf="free"><span>Free play</span><small>A new track each race' + (GS.free ? ' · ' + GS.free + ' won' : '') + '</small></button>' +
        '<button type="button" data-pf="maps"><span>Campaign</span><small>Replay a map</small></button>'
      : '<button class="primary pf-play" type="button" data-pf="play"><span>' + (any ? 'Continue' : 'Play') + '</span>' + (any && next ? '<small>' + next + '</small>' : '<small>' + mapsWon() + ' of 9 maps won</small>') + '</button>') +
    '<button class="pf-tcode" type="button" data-pf="code"><span>Track code</span><small>Race a friend\'s track</small></button>' +
    '<button class="pf-daily" type="button" data-gm="daily"><span>Daily</span><small>' + (d && d.won ? 'Won today · ' + d.best.toFixed(1) + ' s' : esc(D.map.title)) + '</small></button>' +
    '</div>' +
    '<nav class="pf-icons">' +
    '<button type="button" data-pf="tour">' + ICON.help + '<span>How to</span></button>' +
    '<button type="button" data-pf="board">' + ICON.board + '<span>Board</span></button>' +
    '<button type="button" data-gm="awards">' + ICON.awards + '<span>' + esc(X().achLabel().replace(/^Awards /, '')) + '</span></button>' +
    '<button type="button" data-pf="about">' + ICON.about + '<span>About</span></button>' +
    '<button type="button" data-pf="snd" class="pf-snd" aria-pressed="' + (muted() ? 'false' : 'true') + '">' + ICON.snd + '<span>' + (muted() ? 'Off' : 'Sound') + '</span></button>' +
    '</nav></div>');
}

async function board() {
  const n = wins(), opted = store.getItem(OPT) === '1';
  X().gmShow('<p class="eyebrow">Leaderboard</p><h1>Wins</h1><p class="gm-sub">Campaign maps won, plus days you won the daily.</p>' +
    '<div class="pf-me"><span>You</span><b>' + n + '</b>' + (opted ? '<em id="pf-rank">On the board</em>' : n ? '<button type="button" class="primary" data-pf="post">Post my wins</button>' : '<em>Win a map to post</em>') + '</div>' +
    '<ol class="pf-lb" id="pf-lb"><li class="pf-wait">Loading</li></ol>' +
    '<p class="gm-sub">' + (opted ? 'New wins update your entry.' : 'You are not on the board until you post. Your Astrocade name shows beside your wins.') + '</p>' +
    '<div class="gm-btns"><button type="button" data-gm="home">Back</button></div>');
  let r = null;
  try { r = L() && await L().getTopNEntriesFromLeaderboard(10); } catch (e) { r = null; }
  fill(r);
}
function fill(r) {
  const ol = document.getElementById('pf-lb'); if (!ol) return;
  const es = r && Array.isArray(r.entries) ? r.entries : null;
  if (!es) { ol.innerHTML = '<li class="pf-wait">The board did not load. Try again later.</li>'; return; }
  if (!es.length) { ol.innerHTML = '<li class="pf-wait">Nobody has posted yet.</li>'; return; }
  ol.innerHTML = es.map((e, i) => '<li><span class="pf-rk">' + (i + 1) + '</span><span class="pf-nm">' + esc(e.username || 'Player') + '</span><b>' + Number(e.score) + '</b></li>').join('');
  const rk = document.getElementById('pf-rank'); if (rk && typeof r.userRank === 'number') rk.textContent = 'Rank ' + r.userRank;
}
async function post() {
  store.setItem(OPT, '1'); flush();
  const btn = document.querySelector('[data-pf="post"]'); if (btn) { btn.disabled = true; btn.textContent = 'Posting'; }
  let r = null;
  try { r = await L().addPlayerScoreToLeaderboard(wins(), 10); } catch (e) { r = null; }
  if (!r) { if (btn) { btn.disabled = false; btn.textContent = 'Try again'; } store.removeItem(OPT); return; }
  board();
}

function about() {
  X().gmShow('<p class="eyebrow">About</p><h1>A cartoon of an AI race</h1>' +
    '<p>You run one of four AI labs racing to the finish. Running moves you; building grows your sight, height and top speed. Fall into a box and the dice roll, and a bad roll ends the world for every lab.</p>' +
    '<h2>What it does not show</h2><p>It is made for intuition. It is not evidence and it is not a prediction. The maps and rivals were made by hand, every number is a game convention, and the dice are only dice.</p>' +
    '<h2>Further reading</h2><ul class="pf-read"><li>AI 2027 <small>ai-2027.com</small></li><li>AI 2040: Plan A <small>ai-2040.com</small></li><li>80,000 Hours on risks from AI <small>80000hours.org</small></li></ul>' +
    '<p class="gm-sub">Source, Apache-2.0: github.com/uncomposed/the-last-race</p>' +
    '<div class="gm-btns"><button type="button" class="primary" data-gm="home">Back</button></div>');
}

// after every debrief: a win the player chose to post updates the board
function after(R, won) {
  if (won && store.getItem(OPT) === '1' && L()) { try { const p = L().addPlayerScoreToLeaderboard(wins()); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  // less reading on the end card: the fall lines and "What this map was" fold under one Details line, closed
  const gm = document.getElementById('gm'), lines = gm.querySelector('.gm-lines'), h2 = [...gm.querySelectorAll('h2')].find(h => /What this map was/.test(h.textContent));
  if ((lines || h2) && !gm.querySelector('.pf-more')) {
    const d = document.createElement('details'); d.className = 'pf-more'; d.innerHTML = '<summary>Details</summary>';
    const anchor = lines || h2; anchor.parentNode.insertBefore(d, anchor);
    if (lines) d.appendChild(lines);
    if (h2) { const ps = []; let n = h2.nextElementSibling; while (n && n.tagName === 'P') { ps.push(n); n = n.nextElementSibling; } d.appendChild(h2); ps.forEach(x => d.appendChild(x)); }
  }
  // awards you haven't earned live on the Awards screen, not on the end card: one quiet link to it
  const btns0 = document.querySelector('#gm .gm-btns');
  if (btns0 && !document.querySelector('#gm .pf-awl')) { const a = document.createElement('button'); a.type = 'button'; a.className = 'gm-link pf-awl'; a.setAttribute('data-gm', 'awards'); a.innerHTML = ICON.awards + '<span>' + esc(X().achLabel()) + ' · see all</span>'; btns0.parentNode.insertBefore(a, btns0); }
  // a won campaign map or daily offers a share card (Astrocade's share sheet; older apps lack lib.share)
  last = {mode: R.mode, won, t: X().raceT(), title: R.map && R.map.title, date: R.date, act: R.map && R.map.act, slot: R.map && R.map.slot, seed: R.seed, tries: R.tries, from: R.from};
  if (R.mode === 'free') freeEnd(R, won);
  if (won && (R.mode === 'camp' || R.mode === 'daily' || R.mode === 'free') && L() && L().share && !document.querySelector('#gm .pf-share')) {
    const btns = document.querySelector('#gm .gm-btns');
    if (btns && !document.querySelector('#gm .pf-share')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pf-share'; b.setAttribute('data-pf', 'share'); b.textContent = 'Share'; btns.parentNode.insertBefore(b, btns); }
  }
}

// ---- free play's end card: the track code always shows, so any track can be passed on; a win on the first try is a big moment
function freeEnd(R, won) {
  const gm = document.getElementById('gm'), code = X().trackCode(R.seed), first = won && R.tries === 1, res = gm.querySelector('.gm-res'), GS = X().GS();
  if (first && res) {
    const c = document.createElement('div'); c.className = 'pf-oneshot';
    c.innerHTML = '<b>First try!</b><span>Track ' + code + ' won on your first go. Make a friend try it.</span>';
    res.parentNode.insertBefore(c, res.nextSibling); confetti(gm);
    try { L() && L().haptics && L().haptics.play('success'); } catch (e) {}
  }
  const btns = gm.querySelector('.gm-btns');
  if (btns) {
    const t = document.createElement('p'); t.className = 'pf-code'; t.innerHTML = 'Track code <b>' + code + '</b>' + (won && R.tries > 1 ? ' · won on try ' + R.tries : '');
    btns.parentNode.insertBefore(t, btns);
    if (won && L() && L().share) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pf-share' + (first ? ' primary pf-brag' : ''); b.setAttribute('data-pf', 'share');
      b.textContent = first ? 'Brag: send this track' : 'Share this track'; btns.parentNode.insertBefore(b, first ? t : btns);
    }
    // free play is a reward for finishing the campaign: a friend who came in with a code gets the campaign, not endless new tracks
    if (!GS.end) { const nx = btns.querySelector('[data-pf="freenext"]'); if (nx) { nx.setAttribute('data-pf', 'play'); nx.textContent = 'Play the campaign'; } }
  }
}
function confetti(host) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'pf-confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['--a', '--b', '--c', '--ink'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.cssText = 'left:' + (Math.random() * 100) + '%;background:var(' + cols[i % 4] + ');animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;--dx:' + ((Math.random() - 0.5) * 160).toFixed(0) + 'px;--r:' + ((Math.random() - 0.5) * 1440).toFixed(0) + 'deg';
    box.appendChild(p);
  }
  (host.closest('#pf-root') || document.body).appendChild(box); setTimeout(() => box.remove(), 3200);
}
// ---- a friend's track: type the code from their message or picture
function codeCard(err, val) {
  X().gmShow('<p class="eyebrow">Free play</p><h1>Track code</h1><p class="gm-sub">Race the exact track a friend sent: same rivals, same dice.</p>' +
    '<form class="pf-codef" id="pf-codef"><input id="pf-codei" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" placeholder="ABC-123" value="' + esc(val || '') + '" aria-label="Track code">' +
    (err ? '<p class="pf-err" role="alert">' + esc(err) + '</p>' : '') +
    '<div class="gm-btns"><button class="primary" type="submit">Race it</button><button type="button" data-gm="home">Back</button></div></form>');
  const f = document.getElementById('pf-codef'), i = document.getElementById('pf-codei');
  f.addEventListener('submit', e => { e.preventDefault(); const sd = X().codeSeed(i.value); if (sd === null) return codeCard('That code has six letters and numbers, like ABC-123.', i.value); X().freeRace(sd, 'code'); });
  setTimeout(() => i.focus(), 50);
}

// ---- the share card: 720 x 1080, the preview's PLAY button covers x 79-641, y 940-1041, so nothing goes there
let last = null;
function cssv(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function shareCard() {
  const GS = X().GS(), c = document.createElement('canvas'); c.width = 720; c.height = 1080;
  const g = c.getContext('2d'), ink = cssv('--ink') || '#E8ECF2', mute = cssv('--muted') || '#93A0B2', a = cssv('--a') || '#3CC3C5', b = cssv('--b') || '#F0A04B';
  const D = "'Pixelify Sans','Courier New',monospace", B = "'Instrument Sans',system-ui,sans-serif", M = "'IBM Plex Mono',monospace";
  g.fillStyle = cssv('--bg') || '#0E1218'; g.fillRect(0, 0, 720, 1080);
  g.strokeStyle = cssv('--line') || '#2B3442'; g.lineWidth = 2; for (let x = -1080; x < 720; x += 36) { g.globalAlpha = .25; g.beginPath(); g.moveTo(x, 1080); g.lineTo(x + 1080, 0); g.stroke(); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.fillStyle = mute; g.font = '500 26px ' + M; g.fillText('THE LAST RACE · PACING THE FRONTIER', 360, 90);
  let head, big, sub, foot = '';
  if (last && last.mode === 'free') {
    const code = X().trackCode(last.seed), first = last.tries === 1;
    head = 'Track ' + code; big = first ? 'FIRST TRY' : 'WON'; sub = last.t.toFixed(1) + ' s' + (first ? ', no restarts' : ' · try ' + last.tries) + '. Beat it?';
    g.fillStyle = cssv('--surface') || '#161C26'; g.fillRect(150, 565, 420, 120); g.strokeStyle = b; g.lineWidth = 4; g.strokeRect(150, 565, 420, 120);
    g.fillStyle = mute; g.font = '500 24px ' + M; g.fillText('TRACK CODE', 360, 603);
    g.fillStyle = b; g.font = '700 60px ' + M; g.fillText(code, 360, 665);
    foot = 'Open the game, tap Track code, type it in.';
  } else if (last && last.mode === 'daily') {
    const d = GS.days[last.date] || {};
    head = 'Daily · ' + last.date; big = (d.best || last.t).toFixed(1) + ' s';
    sub = 'Won on try ' + (d.tries || 1) + ' · ' + (last.title || ''); foot = 'Same map, same dice for everyone today.';
  } else {
    const n = GS.prog[0] + GS.prog[1] + GS.prog[2];
    head = 'Campaign'; big = n + ' of 9'; sub = GS.end ? 'Every map won. The race is over.' : 'maps won · just won ' + (last && last.title ? last.title : '');
    for (let i = 0; i < 9; i++) {  // nine squares, one per map, in three acts
      const won = GS.prog[Math.floor(i / 3)] > i % 3, x = 360 - 4.5 * 64 + i * 64 + Math.floor(i / 3) * 12 - 12;
      g.fillStyle = won ? a : 'transparent'; g.strokeStyle = won ? a : mute; g.lineWidth = 4;
      g.fillRect(x, 560, 48, 48); g.strokeRect(x, 560, 48, 48);
    }
    foot = 'Get there first. Stay in the race. Don\'t end it for everyone.';
  }
  g.fillStyle = b; g.font = '700 46px ' + D; g.fillText(head, 360, 260);
  g.fillStyle = ink; g.font = '700 ' + (big.length > 6 ? 110 : 150) + 'px ' + D; g.fillText(big, 360, 440);
  g.fillStyle = ink; g.font = '600 34px ' + B; wrap(g, sub, 360, 520, 600, 42);
  g.fillStyle = mute; g.font = '400 28px ' + B; wrap(g, foot, 360, 740, 600, 38);
  // four little labs on a track, the game's mark
  g.fillStyle = mute; g.fillRect(90, 880, 540, 4);
  [a, b, cssv('--c') || '#A58BEE', cssv('--d') || '#F2708F'].forEach((col, i) => { g.fillStyle = col; g.fillRect(150 + i * 120, 840, 36, 36); });
  return c;
}
function wrap(g, t, x, y, w, lh) { const ws = String(t || '').split(' '); let line = ''; for (const word of ws) { const tl = line ? line + ' ' + word : word; if (g.measureText(tl).width > w && line) { g.fillText(line, x, y); y += lh; line = word; } else line = tl; } if (line) g.fillText(line, x, y); }
async function share() {
  if (!L() || !L().share) return;
  const GS = X().GS(), n = GS.prog[0] + GS.prog[1] + GS.prog[2], daily = last && last.mode === 'daily';
  const d = daily ? GS.days[last.date] || {} : null;
  if (last && last.mode === 'free') {
    const code = X().trackCode(last.seed), first = last.tries === 1;
    try { await L().share({image: shareCard(), title: first ? 'First try on track ' + code : 'I beat track ' + code,
      description: 'A race between AI labs. Enter the track code to race the same track, same rivals, same dice.',
      text: (first ? 'I beat track ' + code + ' on my first try' : 'I beat track ' + code + ' in ' + last.t.toFixed(1) + ' s') + ' in The Last Race. Tap Track code, enter ' + code + '. Can you?'}); } catch (e) {}
    return;
  }
  try {
    await L().share({image: shareCard(), title: daily ? 'I won today\'s daily in ' + (d.best || last.t).toFixed(1) + ' s' : 'I won ' + n + ' of 9 maps',
      description: 'A race between AI labs: get there first, stay in the race, don\'t end it for everyone.',
      text: daily ? 'Daily ' + last.date + ': ' + (d.best || last.t).toFixed(1) + ' s on try ' + (d.tries || 1) + '. Beat it?' : 'The Last Race: ' + n + ' of 9 maps won. Can you finish it?'});
  } catch (e) {}
}

let EDIT = null, keyBlock = null;
export function setMode(mode) {
  const on = mode === 'edit';
  if (on && !EDIT) {
    EDIT = document.createElement('div'); EDIT.className = 'pf-edit';
    EDIT.innerHTML = '<div><b>Edit mode</b><span>The race runs in Play mode. This game has no settings to edit.</span></div>';
    PFP.root().appendChild(EDIT);
    keyBlock = e => { e.stopImmediatePropagation(); };
    window.addEventListener('keydown', keyBlock, true); window.addEventListener('keyup', keyBlock, true);
  } else if (!on && EDIT) {
    EDIT.remove(); EDIT = null;
    window.removeEventListener('keydown', keyBlock, true); window.removeEventListener('keyup', keyBlock, true);
  }
}

export function installShell() {
  PFP.start = start;
  PFP.after = after;
  PFP.root().addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pf]'); if (!b || b.disabled) return;
    const a = b.getAttribute('data-pf');
    try { X().snd.unlock(); } catch (er) {}
    if (a === 'board') board(); else if (a === 'post') post(); else if (a === 'about') about();
    else if (a.startsWith('camp:')) { const [, ca, cs] = a.split(':'); X().gmCampRace(+ca, +cs); X().go(); }  // straight into racing: no map card
    else if (a === 'free' || a === 'freenext') X().freeRace(); else if (a === 'freeagain') X().freeRace(X().race().seed);
    else if (a === 'share') share(); else if (a === 'code') codeCard();
    else if (a === 'play') play(); else if (a === 'maps') X().gmCamp(); else if (a === 'tour') intro(); else if (a === 'tut') tut();
    else if (a === 'skip') { clearTimeout(tourT); store.setItem('pf-tut-done', 'skipped'); const GS = X().GS(); GS.help = true; X().gmSave(); play(); }
    else if (a === 'snd') { const m = document.getElementById('btn-mute'); if (m) m.click(); start(); }
  });
}
