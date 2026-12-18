// A five-second, almost wordless intro (Cole, 2026-12-18: "a quick animation demonstrating build vs run and the triangle ... ~5 seconds").
// One beat each: Run moves you into a wall; slide to Build and you stop while Build flows through the triangle to Height and you grow;
// slide back to Run and you hop the wall. Drawn on a canvas in the game's colours. The first run plays it, then the tutorial starts.
const T = 5600;  // ms for one pass
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const seg = (t, a, b) => ease((t - a) / (b - a));
function v(n, d) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d; }

export function makeIntro(onDone) {
  const W = 364, H = 470, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.className = 'pf-intro'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const dpr = Math.min(4, (window.devicePixelRatio || 1) * 1.8); cv.width = W * dpr; cv.height = H * dpr;
  const C = {bg: v('--bg', '#0E1218'), ink: v('--ink', '#E8ECF2'), mute: v('--muted', '#93A0B2'), line: v('--line', '#2B3442'), surf: v('--surface', '#161C25'),
    a: v('--a', '#3CC3C5'), b: v('--b', '#F0A04B'), c: v('--c', '#A58BEE'), run: v('--run', '#3C6592'), runInk: v('--run-ink', '#F4F7FB')};
  const F = "'Pixelify Sans','Courier New',monospace", M = "'IBM Plex Mono',monospace";
  let t0 = 0, raf = 0, done = false;

  function frame(now) {
    if (!cv.isConnected) return;
    if (!t0) t0 = now;
    const t = Math.min(T, now - t0);
    draw(t);
    if (t >= T && !done) { done = true; setTimeout(() => { if (cv.isConnected) onDone && onDone(); }, 350); return; }
    raf = requestAnimationFrame(frame);
  }
  // timeline (ms): 0-1300 run to the wall and bonk; 1500-2100 slide to Build; 2100-3500 Build flows to Height, you grow;
  // 3600-4100 slide back to Run; 4100-5300 run and hop the wall
  function draw(t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const build = t < 1500 ? 0 : t < 3600 ? seg(t, 1500, 2100) : 1 - seg(t, 3600, 4100);  // 0 = all Run, 1 = mostly Build
    const grow = seg(t, 2300, 3400);                                                         // height grown
    // ---- the track
    const GY = 170, wallX = 230, wallH = 64, x0 = 30;
    let x;
    if (t < 1300) x = x0 + (wallX - 26 - x0) * seg(t, 0, 1300) ** 0.9;
    else if (t < 4100) x = wallX - 26;
    else x = wallX - 26 + (W - 30 - (wallX - 26)) * seg(t, 4100, 5300);
    const bonk = t > 1250 && t < 1550 ? Math.sin((t - 1250) / 300 * Math.PI) * 9 : 0;
    const col = 22 + grow * 58;                                   // the lab's column: its height
    const hopP = t > 4250 && t < 4950 ? (t - 4250) / 700 : -1;
    const hop = hopP >= 0 ? Math.sin(hopP * Math.PI) * 30 : 0;
    g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY); g.stroke();
    g.fillStyle = C.ink; g.fillRect(wallX, GY - wallH, 8, wallH);                                    // the wall
    g.fillStyle = C.ink; g.fillRect(W - 22, GY - 70, 2, 70); g.fillStyle = v('--d', '#F2708F'); g.beginPath(); g.moveTo(W - 20, GY - 70); g.lineTo(W - 4, GY - 63); g.lineTo(W - 20, GY - 56); g.fill();
    const working = t > 1500 && t < 4100, bob = working ? Math.sin(t / 70) * 2 : Math.abs(Math.sin(t / 110)) * -3;  // always moving: a run bounce, or a busy jitter while it builds
    const lx = x - bonk, top = GY - col - hop + bob;
    // ground marks that slide past while it runs
    g.strokeStyle = C.line; g.lineWidth = 2; const off = (t < 1300 ? x : t > 4100 ? x : wallX - 26) % 24;
    for (let gx = -off; gx < W; gx += 24) { g.beginPath(); g.moveTo(gx, GY + 8); g.lineTo(gx + 8, GY + 8); g.stroke(); }
    g.strokeStyle = C.c; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.strokeRect(lx - 9, top + 20, 18, col - 20 + hop); g.setLineDash([]);  // the column
    g.fillStyle = C.a; g.fillRect(lx - 11, top - 2, 22, 22); g.fillStyle = C.bg; g.fillRect(lx - 6, top + 5, 4, 4); g.fillRect(lx + 2, top + 5, 4, 4);  // the lab
    if (working && grow > 0 && grow < 1) { for (let i = 0; i < 4; i++) { const a = t / 90 + i * 1.6; g.fillStyle = C.c; g.globalAlpha = 0.5 + 0.5 * Math.sin(a * 2); g.fillRect(lx + Math.cos(a) * 18 - 2, top + 8 + Math.sin(a) * 10 - 2, 4, 4); } g.globalAlpha = 1; }  // growing sparkles
    if (t > 1250 && t < 1700) { g.fillStyle = C.ink; g.font = '700 20px ' + F; g.textAlign = 'center'; g.globalAlpha = 1 - seg(t, 1450, 1700); g.fillText('!', lx + 2, top - 10); g.globalAlpha = 1; }
    if (t < 1300 || t > 4100) { g.strokeStyle = C.mute; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(lx - 18 - i * 7, top + 6 + i * 5); g.lineTo(lx - 26 - i * 7, top + 6 + i * 5); g.stroke(); } }  // speed lines
    // ---- the Run/Build bar
    const by = 200, bw = W - 20, bh = 46, split = 1 - (0.08 + 0.62 * build);   // Run share
    g.fillStyle = C.surf; g.fillRect(10, by, bw, bh);
    g.fillStyle = C.run; g.fillRect(10, by, bw * split, bh);
    g.fillStyle = C.b; g.globalAlpha = 0.25; g.fillRect(10 + bw * split, by, bw * (1 - split), bh); g.globalAlpha = 1;
    g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(10, by, bw, bh);
    const hx = 10 + bw * split; g.fillStyle = C.ink; g.fillRect(hx - 5, by - 4, 10, bh + 8);
    g.font = '700 20px ' + F; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.runInk; if (split > 0.25) g.fillText('\u{1F3C3} Run', 22, by + bh / 2);
    g.textAlign = 'right'; g.fillStyle = C.ink; if (split < 0.85) g.fillText('Build \u{1F528}', W - 22, by + bh / 2); g.textBaseline = 'alphabetic';
    // a finger on the handle while it moves
    if ((t > 1350 && t < 2250) || (t > 3450 && t < 4250)) { g.globalAlpha = 0.9; g.fillStyle = C.ink; g.beginPath(); g.arc(hx + 4, by + bh + 22, 11, 0, 7); g.fill(); g.fillRect(hx - 1, by + bh + 8, 10, 14); g.globalAlpha = 1; }
    // ---- the triangle: Build flows in, the dot sits at Height
    const cx = W / 2, ty = 312, th = 96, tw = 128;
    const V = [[cx, ty], [cx - tw / 2 * 1.1, ty + th], [cx + tw / 2 * 1.1, ty + th]];  // Height top, Sight left, Max speed right
    g.beginPath(); g.moveTo(...V[0]); g.lineTo(...V[1]); g.lineTo(...V[2]); g.closePath(); g.fillStyle = C.line; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.strokeStyle = C.mute; g.lineWidth = 2; g.stroke();
    [[V[0], C.c], [V[1], C.a], [V[2], C.b]].forEach(([p, c]) => { g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); });
    g.font = '700 15px ' + M; g.textAlign = 'center'; g.fillStyle = C.c; g.fillText('\u2B06\uFE0F Height', V[0][0], V[0][1] - 12);
    g.font = '500 12px ' + M; g.fillStyle = C.mute; g.textAlign = 'left'; g.fillText('\u{1F441}\uFE0F Sight', V[1][0] - 22, V[1][1] + 20); g.textAlign = 'right'; g.fillText('\u{1F4A8} Max speed', V[2][0] + 30, V[2][1] + 20);
    const mid = [cx, ty + th * 0.66], dp = seg(t, 2100, 2500), dot = [mid[0] + (V[0][0] - mid[0]) * dp * 0.6, mid[1] + (V[0][1] - mid[1]) * dp * 0.6];
    // Build flowing: dots from the Build side of the bar into the triangle, then up to the column
    if (t > 2100 && t < 3500) {
      for (let i = 0; i < 10; i++) {
        const p = ((t - 2100) / 600 + i / 10) % 1, sx = 10 + bw * (split + (1 - split) / 2), sy = by + bh;
        const fx = sx + (dot[0] - sx) * p, fy = sy + (dot[1] - sy) * p;
        g.fillStyle = C.b; g.globalAlpha = 1; g.beginPath(); g.arc(fx, fy, 5, 0, 7); g.fill(); g.globalAlpha = 1;
      }
    }
    if (working) { const pr = (t % 700) / 700; g.strokeStyle = C.c; g.globalAlpha = 1 - pr; g.lineWidth = 3; g.beginPath(); g.arc(dot[0], dot[1], 10 + pr * 22, 0, 7); g.stroke(); g.globalAlpha = 1; }  // a ring pulsing out of the dot
    g.fillStyle = C.ink; g.beginPath(); g.arc(dot[0], dot[1], 9, 0, 7); g.fill(); g.strokeStyle = C.bg; g.lineWidth = 3; g.stroke();
    if (t > 2000 && t < 2600) { g.fillStyle = C.ink; g.globalAlpha = 0.9; g.beginPath(); g.arc(dot[0] + 14, dot[1] + 16, 10, 0, 7); g.fill(); g.globalAlpha = 1; }  // the finger on the dot
    // the Height meter fills
    const mx = 40, my = 452, mw = W - 80;
    g.fillStyle = C.surf; g.fillRect(mx, my, mw, 10); g.fillStyle = C.c; g.fillRect(mx, my, mw * (0.15 + 0.7 * grow), 10);
    // a playback line along the bottom, so it reads as a clip that is playing
    g.fillStyle = C.line; g.fillRect(0, H - 3, W, 3); g.fillStyle = C.ink; g.fillRect(0, H - 3, W * t / T, 3);
  }
  return {el: cv, play() { cancelAnimationFrame(raf); t0 = 0; done = false; raf = requestAnimationFrame(frame); }};
}
