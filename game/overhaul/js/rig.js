'use strict';
// Rigs: every character is a jointed skeleton solved each frame, not a sprite sheet.
// Local space faces +x with the origin at the feet; y is negative upwards.
const OUT = '#07090c';
function ik(ax, ay, tx, ty, l1, l2, bend) {
  const d = clamp(Math.hypot(tx - ax, ty - ay), Math.abs(l1 - l2) + .1, l1 + l2 - .05), a = Math.atan2(ty - ay, tx - ax);
  const k = a + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { a: [ax, ay], k: [ax + Math.cos(k) * l1, ay + Math.sin(k) * l1], e: [ax + Math.cos(a) * d, ay + Math.sin(a) * d] };
}
function limb(g, a, b, w1, w2, col, hi) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(t), ny = Math.cos(t);
  g.fillStyle = col; g.beginPath(); g.moveTo(a[0] + nx * w1 / 2, a[1] + ny * w1 / 2); g.lineTo(b[0] + nx * w2 / 2, b[1] + ny * w2 / 2); g.lineTo(b[0] - nx * w2 / 2, b[1] - ny * w2 / 2); g.lineTo(a[0] - nx * w1 / 2, a[1] - ny * w1 / 2); g.fill();
  g.beginPath(); g.arc(a[0], a[1], w1 / 2, 0, 7); g.arc(b[0], b[1], w2 / 2, 0, 7); g.fill();
  if (hi) { const s = nx > 0 || (nx === 0 && ny < 0) ? 1 : -1; g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0] + nx * s * (w1 / 2 - 1), a[1] + ny * s * (w1 / 2 - 1)); g.lineTo(b[0] + nx * s * (w2 / 2 - 1), b[1] + ny * s * (w2 / 2 - 1)); g.stroke(); }
}
function poly(g, col, ...p) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
const box = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

// Actors are drawn to a small buffer first so each gets a clean outline, rim light and hit flash.
const Buf = { a: mkCanvas(256, 256), b: mkCanvas(256, 256) };
Buf.ga = Buf.a.getContext('2d'); Buf.gb = Buf.b.getContext('2d');
function drawActor(g, x, y, face, size, fn, o = {}) {
  const a = Buf.ga, b = Buf.gb, ox = size / 2, oy = Math.round(size * .74), ix = Math.floor(x), iy = Math.floor(y);
  a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, size, size); a.translate(ox, oy); if (o.under) o.under(a, x, y);
  a.scale(face, 1); fn(a);
  const tint = col => { b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, size, size); b.drawImage(Buf.a, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, size, size); };
  const put = (c, dx, dy) => g.drawImage(c, 0, 0, size, size, ix - ox + dx, iy - oy + dy, size, size);
  if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (o.ghost) { tint(o.ghost); put(Buf.b, 0, 0); g.globalAlpha = 1; return; }
  tint(OUT); put(Buf.b, -1, 0); put(Buf.b, 1, 0); put(Buf.b, 0, 1); put(Buf.b, 0, -1);
  if (o.rim) { tint(o.rim); put(Buf.b, 0, 0); }
  put(Buf.a, 0, o.rim ? 1 : 0);
  if (o.flash > 0) { tint('#fff4d8'); g.globalAlpha = clamp(o.flash, 0, .85); put(Buf.b, 0, 0); }
  g.globalAlpha = 1;
}
// Walk cycle for one foot. t is 0-1 through the stride; planted for the first half.
const stepFoot = (t, len, lift) => { t = ((t % 1) + 1) % 1; return t < .5 ? [lerp(len, -len, t * 2), 0, 0] : [lerp(-len, len, (t - .5) * 2), -Math.sin((t - .5) * Math.PI * 2) * lift, Math.sin((t - .5) * Math.PI * 2) * .5]; };

// ---------------------------------------------------------------- guns
function drawGun(g, kind, o = {}) { // origin at the grip, barrel along +x
  if (kind === 'liberator') {
    box(g, '#14181c', -9, -3, 8, 3); box(g, '#14181c', -9, -2, 3, 5); box(g, '#2f363c', -2, -4, 12, 5); box(g, '#59646b', -2, -4, 12, 1);
    box(g, '#1b2025', 10, -3, 8, 2); box(g, '#0e1114', 16, -4, 3, 4); box(g, '#f2b929', 0, -2, 3, 1); box(g, '#14181c', 0, -6, 6, 2); box(g, '#7ee0d0', 5, -6, 1, 1); box(g, '#14181c', -1, 1, 2, 4);
    if (!o.noMag) { box(g, '#22282d', 4, 1, 4, 6); box(g, '#48525a', 4, 1, 1, 6); }
  } else if (kind === 'breaker') {
    box(g, '#14181c', -9, -3, 8, 5); box(g, '#3a3129', -2, -4, 11, 6); box(g, '#7b654b', -2, -4, 11, 1); box(g, '#1b2025', 9, -4, 9, 4); box(g, '#59646b', 9, -4, 9, 1); box(g, '#14181c', -1, 2, 2, 4);
    if (!o.noMag) { g.fillStyle = '#22282d'; g.beginPath(); g.arc(6, 4, 4, 0, 7); g.fill(); box(g, '#d14b2c', 5, 3, 2, 2); }
  } else if (kind === 'scorcher') {
    box(g, '#14181c', -9, -3, 8, 5); box(g, '#2c3b44', -2, -5, 13, 7); box(g, '#7fa0ac', -2, -5, 13, 1); box(g, '#14181c', 11, -4, 7, 4); box(g, '#8affc8', 1, -3, 7, 2); box(g, '#8affc8', 16, -3, 2, 2); box(g, '#14181c', -1, 2, 2, 4); if (!o.noMag) { box(g, '#22282d', 4, 2, 5, 5); box(g, '#8affc8', 5, 4, 3, 1); }
  } else if (kind === 'eat') {
    box(g, '#48503a', -14, -6, 32, 6); box(g, '#717b58', -14, -6, 32, 1); box(g, '#1b2025', 16, -7, 4, 8); box(g, '#1b2025', -16, -7, 3, 8); box(g, '#f2b929', 4, -5, 3, 4); box(g, '#14181c', 0, -9, 5, 3); box(g, '#14181c', -1, 0, 2, 4);
  } else if (kind === 'ball') { g.fillStyle = '#20272c'; g.beginPath(); g.arc(4, -2, 4, 0, 7); g.fill(); g.fillStyle = o.lit ? '#ff5a3a' : '#5cc8ff'; g.beginPath(); g.arc(4, -2, 2, 0, 7); g.fill(); }
}

// ---------------------------------------------------------------- Helldiver
const HC = { ink: '#0b0d10', suit: '#191c21', suitF: '#111317', plate: '#343941', plateF: '#20242a', hi: '#8a929b', gold: '#ffc61a', goldD: '#c98f12', goldF: '#8f6812', visor: '#ffb02e' };
// Standard-issue Helldiver: black plate, yellow trim, winged skull on the shoulder, yellow-hemmed cape.
function heroSolve(p) { // joints in local space from the smoothed pose
  const s = p.pose, sl = Math.sin(s.lean), cl = Math.cos(s.lean), hip = [s.hx, s.hy];
  const at = (u, f) => [hip[0] + sl * u + cl * f, hip[1] - cl * u + sl * f];
  const la = Math.atan2(Math.sin(p.aim), Math.abs(Math.cos(p.aim))), rl = p.reload > 0 ? Math.sin(clamp(1 - p.reload / p.reloadMax, 0, 1) * Math.PI) : 0;
  const tw = s.twist || 0, sway = (s.go || 0) * .05 * tw, ang = la - rl * .45 - p.recoil * .05 + (p.holster || 0) * .9 + sway, sh = at(11 + Math.abs(tw) * .3, -tw * 1.3), k = p.recoil;
  const c = Math.cos(ang), n = Math.sin(ang), grip = [sh[0] + c * (7 - k * 2.2) - n * 2.5, sh[1] + n * (7 - k * 2.2) + c * 2.5];
  const gp = (x, y) => [grip[0] + c * x - n * y, grip[1] + n * x + c * y];
  const len = { liberator: 19, breaker: 18, scorcher: 18, eat: 20, ball: 5 }[p.held] || 19;
  return { hip, at, sh, ang, grip, gp, neck: at(14, 0), head: (h => [h[0], h[1] + clamp(((s.head ?? s.hy) - s.hy) * .55, -1.4, 1.4)])(at(18, 1.5)), tw, muzzle: gp(len, -2.5), rl };
}
const heroMuzzle = p => { const j = heroSolve(p); return { x: p.x + j.muzzle[0] * p.face, y: p.y + p.step + j.muzzle[1] }; };
function drawHero(g, p, t) {
  const s = p.pose, j = heroSolve(p), C = HC, at = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const leg = (f, far) => {
    const q = ik(j.hip[0] + (far ? 1 : -1) * (1 - j.tw * 1.5), j.hip[1] + (far ? 1 : -1) * j.tw * .3, f[0], f[1] - 3, ...LEG, -1), P = far ? C.plateF : C.plate, Y = far ? C.goldF : C.gold, H = far ? 0 : C.hi;
    limb(g, q.a, q.k, 7, 5.4, far ? C.suitF : C.suit); limb(g, q.k, q.e, 5.4, 4.4, far ? C.suitF : C.suit);
    limb(g, at(q.a, q.k, .18), at(q.a, q.k, .72), 6.6, 5.6, P); limb(g, at(q.k, q.e, .24), at(q.k, q.e, .84), 6, 5, P, H);
    for (const [a, b, u, v, o] of [[q.a, q.k, .2, .74, .9], [q.k, q.e, .3, .86, 1.1]]) { const m = at(a, b, u), n = at(a, b, v), r = Math.atan2(n[1] - m[1], n[0] - m[0]), x = Math.sin(r) * o, y = -Math.cos(r) * o; g.strokeStyle = Y; g.lineWidth = 1.8; g.beginPath(); g.moveTo(m[0] + x, m[1] + y); g.lineTo(n[0] + x, n[1] + y); g.stroke(); } // stripes down the thigh and shin
    g.save(); g.translate(...q.k); g.rotate(Math.atan2(q.e[1] - q.a[1], q.e[0] - q.a[0]) - Math.PI / 2); poly(g, C.ink, -2.2, -3.6, 3.6, -3.6, 4.4, 0, 3, 3.8, -1.6, 3.6); poly(g, Y, -1.2, -2.6, 2.9, -2.6, 3.5, 0, 2.3, 2.8, -.8, 2.6); if (!far) box(g, '#ffe680', .6, -2.4, 2, 1.2); g.restore();
    g.save(); g.translate(q.e[0], q.e[1]); g.rotate(f[2] || 0); poly(g, far ? '#0e1013' : '#1b1e23', -4.6, -1.8, 1.6, -2.6, 6.4, .8, 6.6, 3.4, -4.8, 3.4); poly(g, P, .6, -2.2, 5.6, .8, 5.8, 1.8, .6, .2); box(g, far ? '#23272c' : '#6b737b', -4.6, 2.6, 11, .9); g.restore();
  };
  leg(s.fb, true);
  // far arm supports the weapon, or works the magazine during a reload
  const r = p.reload > 0 ? 1 - p.reload / p.reloadMax : 0;
  let hand = p.held === 'ball' ? [j.sh[0] + 6, j.sh[1] + 7] : j.gp(p.held === 'eat' ? 7 : 10, 0);
  if (r > 0) { const mag = j.gp(6, 4), belt = [j.hip[0] + 3, j.hip[1] + 1], k = r < .25 ? r / .25 : r < .5 ? 1 : r < .75 ? 1 - (r - .5) / .25 : 0; hand = [lerp(mag[0], belt[0], k), lerp(mag[1], belt[1], k)]; }
  if (s.climb > .5) hand = [7, j.sh[1] - 5 - Math.sin(p.climbPhase) * 5];
  const fa = ik(j.sh[0] + 2 + j.tw * 2.4, j.sh[1] + 1, hand[0], hand[1], 8, 8.5, 1); limb(g, fa.a, fa.k, 5.2, 4.2, C.suitF); limb(g, fa.k, fa.e, 4.8, 3.8, C.plateF); band(fa, .3, C.goldF, 5); g.fillStyle = C.ink; g.beginPath(); g.arc(...fa.e, 2.3, 0, 7); g.fill();
  if (r > .28 && r < .8) box(g, '#48525a', fa.e[0] - 1, fa.e[1] - 2, 4, 6);
  // backpack, chest and belt
  g.save(); g.translate(j.hip[0], j.hip[1]); g.rotate(s.lean);
  if (p.jet) { box(g, C.ink, -13, -15.5, 8, 15); box(g, C.plate, -12.4, -15, 6.6, 13); box(g, C.hi, -12.4, -15, 6.6, 1.4); box(g, C.gold, -11.4, -11.4, 2, 2.4); box(g, C.gold, -11.4, -7.8, 2, 2.4); box(g, C.ink, -12.4, -1.4, 3, 3); box(g, C.ink, -8.8, -1.4, 3, 3); }
  else { box(g, C.ink, -11.4, -14.6, 6.6, 12.4); box(g, C.plate, -10.8, -14, 5.4, 11); box(g, C.hi, -10.8, -14, 5.4, 1.3); box(g, C.gold, -10, -10.8, 1.8, 2.2); box(g, C.gold, -10, -7.6, 1.8, 2.2); }
  poly(g, C.suit, -5, 2, 5, 2, 6, -8, 5, -14, -5, -14, -6, -8);
  poly(g, C.plate, -5.6, -5, 6.2, -5, 7.8, -9.6, 5.6, -14.4, -5, -14.4, -6.6, -10); poly(g, C.hi, -5, -14.4, 5.6, -14.4, 6.5, -13, -5, -13.2);
  poly(g, C.gold, 1, -11.6, 6.9, -12.4, 7.7, -10, 5.4, -8.8, 1, -9.4); box(g, C.plateF, -5, -3.6, 10.4, 2); // yellow collar plate
  box(g, C.ink, -6, -1.6, 12.4, 3); box(g, C.gold, 1.6, -1.5, 3.4, 2.6); box(g, '#5c450f', 2.5, -.7, 1.6, 1); box(g, C.plate, -5.4, -.8, 4, 4); box(g, C.hi, -5.4, -.8, 4, .8);
  g.restore();
  leg(s.ff, false);
  // helmet: crest stripe, ear guard, heavy brow over an amber visor, breathing mask
  g.save(); g.translate(j.head[0], j.head[1] - .4); g.rotate(clamp(s.lean * .15 + j.ang * .45, -.6, .5));
  poly(g, C.ink, -6.6, 3.2, -7, -2.4, -4.4, -6.8, 1, -7.8, 5.2, -5.4, 7.6, -3.2, 7.2, 3, 5.4, 6, -2, 6, -4.6, 4.6);
  poly(g, C.plate, -5.8, 2, -6, -2.4, -3.8, -5.9, 1, -6.8, 4.6, -4.6, 5, -3, -1, -2.6, -1, 4.4, -4, 3.6); poly(g, C.hi, -3.6, -5.7, -1.4, -6.4, -2.4, -4.4, -4.6, -3);
  poly(g, C.gold, -1.6, -6.6, 1.2, -7.4, 4.4, -5.2, 5, -3.4, 2.8, -3.4, 1.6, -5); // crest
  poly(g, C.hi, .4, -3.7, 7.8, -3.9, 7.8, -2.6, .4, -2.4);
  poly(g, '#8a4a08', .8, -2.4, 6.9, -2.6, 6.8, 1.2, 3, 1.4, .8, .4); poly(g, C.visor, 1.6, -2.1, 6.9, -2.3, 6.8, .8, 3.4, 1); poly(g, '#fff3c0', 4, -2, 6.8, -2.2, 6.7, -.6, 4.2, -.4);
  poly(g, '#23272d', .4, 1.4, 3, 2, 7, 1.6, 6.6, 4.4, 4.8, 5.4, .6, 5); box(g, '#6b737b', 2, 2.8, 1, 1.8); box(g, '#6b737b', 4, 2.8, 1, 1.8); box(g, C.ink, 5.6, 2.8, 1, 1.6);
  g.fillStyle = C.gold; g.beginPath(); g.arc(-2.6, 0, 2, 0, 7); g.fill(); box(g, C.ink, -3.4, -.6, 1.8, 1.8);
  g.restore();
  // weapon, then near arm over it
  if (p.stimT > 0) { const h = [j.sh[0] + 5, j.sh[1] + 9], n = ik(j.sh[0], j.sh[1], h[0], h[1], 8, 8.5, 1); near(n); box(g, '#5ff0c0', h[0], h[1] - 2, 5, 2); return; }
  if (s.climb < .5) { g.save(); g.translate(...j.grip); g.rotate(j.ang); drawGun(g, p.held, { noMag: r > .18 && r < .78, lit: true }); g.restore(); }
  const nh = s.climb > .5 ? [7, j.sh[1] - 5 + Math.sin(p.climbPhase) * 5] : j.gp(0, 2); near(ik(j.sh[0], j.sh[1], nh[0], nh[1], 8, 8.5, 1));
  function band(q, u, c, w) { const m = at(q.k, q.e, u), a = Math.atan2(q.e[1] - q.k[1], q.e[0] - q.k[0]); g.save(); g.translate(...m); g.rotate(a); box(g, c, -1, -w / 2, 2.2, w); g.restore(); }
  function near(n) {
    limb(g, n.a, n.k, 5.8, 4.8, C.suit); limb(g, n.k, n.e, 5.2, 4.4, C.plate, C.hi); band(n, .22, C.gold, 5.4); g.fillStyle = C.ink; g.beginPath(); g.arc(...n.e, 2.6, 0, 7); g.fill(); box(g, C.goldD, n.e[0] - .4, n.e[1] - 1.6, 1.4, 2.6);
    // the shoulder plate carries the winged skull, large enough to read at a glance
    g.save(); g.translate(j.sh[0] - .6, j.sh[1] + .2); g.rotate(s.lean + j.ang * .18);
    poly(g, C.ink, -6.4, 6.2, -6.8, -1.8, -4, -6.4, 1.4, -6.8, 5.6, -3.6, 6.2, 6.2); poly(g, '#262a31', -5.4, 4.2, -5.7, -1.6, -3.4, -5.3, 1.2, -5.7, 4.6, -3, 5.2, 4.2); poly(g, C.plate, -5.4, -1.6, -3.4, -5.3, 1.2, -5.7, 4.4, -3.2, 1, -4, -3, -3.4); poly(g, C.hi, -3.4, -5.3, 1.2, -5.7, 3, -4.4, 1, -4.8, -3, -4.5); poly(g, C.gold, -5.5, 3.2, 5.2, 3.2, 5.4, 5.6, -5.6, 5.6); poly(g, '#ffe680', 1, 3.2, 5.2, 3.2, 5.2, 4.1, 1, 4.1); g.restore();
    const sx = Math.round(j.sh[0]) - 3, sy = Math.round(j.sh[1]) - 3; g.fillStyle = C.gold; for (const [x, y, w] of [[1, 0, 3], [0, 1, 5], [0, 2, 1], [2, 2, 1], [4, 2, 1], [0, 3, 5], [1, 4, 1], [3, 4, 1], [-1, 1, 1], [5, 1, 1]]) g.fillRect(sx + x, sy + y, w, 1); // the skull stays on whole pixels, so it never smears
  }
}
// Cape: a verlet cloth strip in world space, so running, falling and diving all move it.
function capeInit(p) { p.cape = Array.from({ length: 7 }, (_, i) => ({ x: p.x - p.face * 3, y: p.y - 34 + i * 4.5, px: p.x - p.face * 3, py: p.y - 34 + i * 4.5 })); }
function capeStep(p, dt, wind) {
  if (!p.cape) capeInit(p); const j = heroSolve(p), a = j.at(13, -4), c = p.cape; const ax = p.x + a[0] * p.face, ay = p.y + p.step + a[1];
  if (Math.hypot(c[0].x - ax, c[0].y - ay) > 90) { capeInit(p); return; }
  c[0].x = c[0].px = ax; c[0].y = c[0].py = ay; const f = Math.min(1, dt * 60);
  for (let i = 1; i < c.length; i++) { const q = c[i], vx = (q.x - q.px) * .9, vy = (q.y - q.py) * .92; q.px = q.x; q.py = q.y; q.x += vx * f - p.face * .16 * f + wind * i * .035 * f; q.y += vy * f + (.30 + Math.sin(game.t * 13 - i * 1.1) * .012 * Math.min(12, Math.abs(p.vx) * .08) * i) * f;
    if (p.pose.lean > .9 && p.ground) { q.x = lerp(q.x, ax - p.face * i * 4, .3); q.y = lerp(q.y, Math.min(p.y - 5, ay + i * .8), .3); q.py = q.y; } } // lies flat along the back when prone
  for (let k = 0; k < 4; k++) for (let i = 1; i < c.length; i++) {
    const m = c[i - 1], n = c[i], dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy) || 1, e = (d - 4.4) / d; if (i > 1) { m.x += dx * e * .5; m.y += dy * e * .5; n.x -= dx * e * .5; n.y -= dy * e * .5; } else { n.x -= dx * e; n.y -= dy * e; }
    if (n.y > p.y - 1) n.y = p.y - 1; const back = ax - p.face * (1 + i * .7); if ((n.x - back) * p.face > 0 && p.pose.lean < .9) n.x = lerp(n.x, back, .6);
  }
}
function drawCape(g, p, x, y) { // black cloth, soft folds, yellow hem and leading edge
  const c = p.cape; if (!c) return; const L = [], R = [], n = c.length - 1;
  for (let i = 0; i <= n; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], t = Math.atan2(b.y - a.y, b.x - a.x), w = 2.8 + i * .86; L.push([c[i].x - x - Math.sin(t) * w, c[i].y - y + Math.cos(t) * w]); R.push([c[i].x - x + Math.sin(t) * w, c[i].y - y - Math.cos(t) * w]); }
  const top = p.face > 0 ? R : L, low = p.face > 0 ? L : R, mid = u => top.map((q, i) => [lerp(q[0], low[i][0], u), lerp(q[1], low[i][1], u)]), path = (A, B, col) => { g.fillStyle = col; g.beginPath(); A.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); [...B].reverse().forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); };
  path(top, low, '#17191e'); path(mid(.08), mid(.26), '#343942'); path(mid(.46), mid(.58), '#2a2e36'); path(mid(.3), mid(.38), '#0c0e11'); path(mid(.66), mid(.74), '#0c0e11'); path(mid(.87), low, '#ffc61a');
  const cut = (A, u) => [[lerp(A[n - 1][0], A[n][0], u), lerp(A[n - 1][1], A[n][1], u)], A[n]]; path(cut(top, .15), cut(low, .15), '#ffc61a'); path(cut(mid(.3), .15), cut(mid(.42), .15), '#c98f12'); path(cut(mid(.64), .15), cut(mid(.74), .15), '#c98f12');
}

// ---------------------------------------------------------------- Automatons
const BC = { d: '#1a1c1f', m: '#3b3e42', l: '#62666a', h: '#a3a6a4', red: '#a92c1c', glow: '#ff4a26', bone: '#8f918c' };
const BOTS = {
  trooper:    { hp: 58, w: 16, h: 44, l1: 11, l2: 12, hip: 21, tl: 14, lw: 3.4, speed: 62, range: 190, burst: 3, gap: .13, wind: .5, cd: 1.7, dmg: 11, poise: 1, name: 'TROOPER' },
  officer:    { hp: 95, w: 16, h: 46, l1: 11, l2: 12, hip: 21, tl: 15, lw: 3.6, speed: 66, range: 230, burst: 2, gap: .2, wind: .55, cd: 1.9, dmg: 13, poise: 1, name: 'COMMISSAR' },
  berserker:  { hp: 210, w: 26, h: 58, l1: 14, l2: 14, hip: 25, tl: 20, lw: 6, speed: 104, range: 20, burst: 0, cd: 1, dmg: 26, poise: 3, melee: true, name: 'BERSERKER' },
  devastator: { hp: 270, w: 30, h: 62, l1: 15, l2: 15, hip: 27, tl: 22, lw: 7, speed: 40, range: 210, burst: 5, gap: .11, wind: .7, cd: 2.1, dmg: 13, poise: 4, name: 'DEVASTATOR' },
  rocketeer:  { hp: 270, w: 30, h: 62, l1: 15, l2: 15, hip: 27, tl: 22, lw: 7, speed: 38, range: 260, burst: 3, gap: .3, wind: .95, cd: 3.2, dmg: 30, poise: 4, name: 'ROCKET DEVASTATOR' },
  flamer:     { hp: 300, w: 30, h: 62, l1: 15, l2: 15, hip: 27, tl: 22, lw: 7, speed: 58, range: 112, burst: 26, gap: .05, wind: .65, cd: 1.7, dmg: 7, poise: 5, name: 'SCORCHER', sight: 150 },
  sniper:     { hp: 80, w: 16, h: 46, l1: 11, l2: 12, hip: 21, tl: 15, lw: 3.2, speed: 48, range: 400, burst: 1, gap: .1, wind: 1.25, cd: 2.6, dmg: 40, poise: 1, name: 'MARKSMAN' },
  husk:       { hp: 74, w: 15, h: 44, l1: 11, l2: 12, hip: 21, tl: 14, lw: 3.6, speed: 142, range: 20, burst: 0, cd: .8, dmg: 16, poise: 1, melee: true, name: 'HUSK' },
  shield:     { hp: 300, w: 32, h: 62, l1: 15, l2: 15, hip: 27, tl: 22, lw: 7, speed: 44, range: 150, burst: 8, gap: .09, wind: .75, cd: 2.4, dmg: 11, poise: 6, name: 'HEAVY DEVASTATOR' }
};
function botSolve(e) {
  const c = BOTS[e.type], mv = e.move || 0, run = clamp(Math.abs(mv) / 60, 0, 1.4), big = c.lw > 5;
  const st = big ? 11 : 8 + run * 3, f1 = stepFoot(e.phase, st, big ? 6 : 7), f2 = stepFoot(e.phase + .5, st, big ? 6 : 7), idle = clamp(run * 3, 0, 1);
  const sx = big ? 8 : 5, ff = [lerp(sx, f1[0], idle), f1[1] * idle, f1[2] * idle], fb = [lerp(-sx, f2[0], idle), f2[1] * idle, f2[2] * idle];
  const bob = Math.abs(Math.sin(e.phase * Math.PI * 2)) * idle * (big ? 2.5 : 1.6), cr = (e.crouch || 0) * c.hip * .32;
  const lean = (c.lean || .08) + run * (c.melee ? .32 : .1) - (e.stag > 0 ? .4 * Math.min(1, e.stag * 3) : 0) - (e.recoil || 0) * .06 + Math.sin(game.t * 2 + e.x) * .012;
  const hip = [0, -c.hip + bob + cr], s = Math.sin(lean), k = Math.cos(lean), at = (u, f) => [hip[0] + s * u + k * f, hip[1] - k * u + s * f];
  return { c, ff, fb, hip, lean, at, sh: at(c.tl * .82, 0), head: at(c.tl + (big ? 3 : 6), big ? 5 : 2), ang: e.aimL || 0 };
}
function botMuzzle(e) {
  const j = botSolve(e), big = j.c.lw > 5, c = Math.cos(j.ang), s = Math.sin(j.ang), base = e.type === 'rocketeer' ? j.at(j.c.tl + 5, -4) : [j.sh[0] + 6, j.sh[1] + (big ? 7 : 4)], L = e.type === 'rocketeer' ? 10 : big ? 22 : 18;
  return { x: e.x + (base[0] + c * L) * e.face, y: e.y + base[1] + s * L };
}
function botZones(e) {
  const j = botSolve(e), c = j.c, big = c.lw > 5, W = q => [e.x + q[0] * e.face, e.y + q[1]], z = [];
  const add = (p, q, r, ar, k) => { const w = W(q); z.push({ p, x: w[0], y: w[1], r, ar, k }); };
  if (e.type === 'shield' && e.shield > 0) for (const u of [-6, 8, 21]) add('shield', j.at(u, 19), 9, 3, 0);
  add('head', j.head, big ? 5.5 : 6, 0, big ? 3.2 : 2.6);
  add('body', j.at(c.tl * .6, 0), big ? 13 : 8, big && e.type !== 'berserker' ? 2 : 0, 1);
  if (e.type === 'berserker') add('core', j.at(4, 3), 6, 0, 2.2); if (big && e.type !== 'berserker') add('back', j.at(12, -12), e.type === 'flamer' ? 10 : 8, 0, e.type === 'flamer' ? 3 : 2);
  add('body', j.at(0, 0), big ? 9 : 6, 0, .8); add('leg', [j.ff[0], -c.hip * .45], big ? 7 : 5, big ? 1 : 0, .7); add('leg', [j.fb[0], -c.hip * .45], big ? 7 : 5, big ? 1 : 0, .7); return z;
}
function drawBot(g, e) {
  const j = botSolve(e), c = j.c, big = c.lw > 5, C = BC, eye = e.wind > 0 ? '#ffe9b0' : C.glow, ty = e.type;
  const leg = (f, far) => {
    const q = ik(j.hip[0] + (far ? 2 : -2), j.hip[1], f[0], f[1] - 3, c.l1, c.l2, -1), m = far ? '#232629' : C.m, l = far ? 0 : C.l;
    if (big) { limb(g, q.a, q.k, c.lw + 2, c.lw, m, l); limb(g, q.k, q.e, c.lw - 1, c.lw + 1, far ? '#1b1d20' : '#303337', l); g.fillStyle = far ? '#15171a' : C.d; g.beginPath(); g.arc(...q.k, 3.6, 0, 7); g.fill(); g.fillStyle = far ? '#4c1a14' : C.red; g.beginPath(); g.arc(...q.k, 1.6, 0, 7); g.fill(); poly(g, far ? '#17191c' : C.m, q.e[0] - 7, q.e[1] + 3.4, q.e[0] - 5, q.e[1] - 2, q.e[0] + 4, q.e[1] - 2, q.e[0] + 9, q.e[1] + 3.4); if (!far) box(g, C.l, q.e[0] - 5, q.e[1] - 2, 9, 1); }
    else { limb(g, q.a, q.k, c.lw, c.lw - .6, m, l); limb(g, q.k, q.e, 2, 2, C.d); limb(g, [lerp(q.k[0], q.e[0], .15), lerp(q.k[1], q.e[1], .15)], [lerp(q.k[0], q.e[0], .7), lerp(q.k[1], q.e[1], .7)], 4, 3, m, l); g.fillStyle = far ? '#4c1a14' : C.red; g.beginPath(); g.arc(...q.k, 1.7, 0, 7); g.fill(); poly(g, far ? '#17191c' : C.l, q.e[0] - 4, q.e[1] + 3.4, q.e[0] - 2, q.e[1], q.e[0] + 3, q.e[1], q.e[0] + 6, q.e[1] + 3.4); }
  };
  const arm = (tx, ty2, far, w) => { const a = big ? 11 : 8, q = ik(j.sh[0] + (far ? 3 : -1), j.sh[1], tx, ty2, a, a, 1); limb(g, q.a, q.k, w, w - 1, far ? '#232629' : C.m, far ? 0 : C.l); limb(g, q.k, q.e, w - 1, w - .5, far ? '#1b1d20' : '#303337', far ? 0 : C.l); g.fillStyle = C.d; g.beginPath(); g.arc(...q.k, w * .42, 0, 7); g.fill(); return q; };
  if (ty === 'flamer') { g.save(); g.translate(...j.hip); g.rotate(j.lean); for (const o of [0, 7]) { box(g, '#5a2410', -24 + o, -27, 8, 21); box(g, '#d8622a', -23 + o, -26, 6, 19); box(g, '#ffb070', -23 + o, -26, 2, 19); } g.restore(); }
  const ca = Math.cos(j.ang), sa = Math.sin(j.ang), gx = (x, y) => [j.sh[0] + 6 + ca * x - sa * y, j.sh[1] + (big ? 7 : 4) + sa * x + ca * y];
  const swing = e.swing > 0 ? Math.sin(clamp(e.swing, 0, 1) * Math.PI) : 0;
  leg(j.fb, true);
  if (ty === 'berserker') { const b = Math.sin(game.t * 5 + e.x) * 2 * (1 - swing); saw(arm(...[j.sh[0] + 13 + swing * 7, j.sh[1] + 9 - b - swing * 12], true, 7).e, .35 - swing * .9, true); }
  else if (!big && ty !== 'officer') arm(...gx(8, 1), true, 3);
  g.save(); g.translate(...j.hip); g.rotate(j.lean);
  if (big) {
    box(g, C.d, -5, -8, 10, 9); box(g, C.red, -3, -5, 6, 1.4); g.fillStyle = '#101214'; g.fillRect(-14, -21, 6, 13); box(g, e.stag > 0 ? '#ffd27a' : '#ff6a35', -13, -18, 3, 2); box(g, '#ff6a35', -13, -14, 3, 2);
    if (ty === 'berserker') { poly(g, C.m, -9, -7, -10, -17, -6, -23, 7, -23, 11, -15, 7, -7); poly(g, C.l, -6, -23, 7, -23, 9, -20, -7, -20); poly(g, C.d, 0, -7, 8, -8, 8, -3, 1, -2); box(g, C.glow, 3, -6, 4, 3); }
    else { poly(g, C.m, -10, -6, -12, -16, -9, -25, 9, -25, 14, -17, 10, -6); poly(g, C.l, -9, -25, 9, -25, 11, -22, -10, -22); poly(g, '#2a2d30', -4, -8, 9, -8, 11, -15, -2, -15); box(g, C.red, 2, -13, 6, 3); box(g, C.h, -8, -20, 3, 1); box(g, '#15171a', -9, -9, 4, 1); }
  } else {
    limb(g, [0, 0], [1, -8], 3, 3, C.d); poly(g, C.d, -3, 1, 4, 1, 3, -3, -2, -3); poly(g, C.m, -4, -5, 5, -5, 7, -11, 4, -14.5, -5, -14.5, -6, -10); poly(g, C.l, -5, -14.5, 4, -14.5, 5.5, -12.5, -5, -12.8); box(g, C.red, 1, -10, 4, 2); box(g, C.d, -2, -8, 5, 1); box(g, '#101214', -8, -13, 4, 7);
    if (ty === 'officer') { poly(g, '#7d1d12', -5, -14, -13, 6, -9, 9, -3, -4); poly(g, '#b5331f', -5, -14, -13, 6, -11, 7, -4, -10); box(g, C.d, -7, -26, 1, 12); box(g, C.glow, -7.5, -27, 2, 2); }
  }
  g.restore();
  // head: a bare metal skull, sunk into the collar on heavies
  g.save(); g.translate(...j.head); g.rotate(j.ang * .4 + (e.stag > 0 ? -.3 : 0));
  if (big) { poly(g, C.bone, -4, 3, -4, -3, -1, -5, 4, -4, 5, 0, 4, 4); poly(g, C.d, 0, -2.4, 5.2, -2.4, 5, .8, 1, .8); box(g, eye, 2, -1.8, 3, 1.8); box(g, C.d, 1, 2, 3.6, 1); }
  else { poly(g, C.bone, -4.5, 1, -4.5, -3.5, -1.5, -6, 3, -5.5, 5, -2, 4.5, 1.5, 3, 5, 0, 5, -1.5, 2); poly(g, C.h, -1.5, -6, 3, -5.5, 4, -4, -3, -4); poly(g, C.d, .5, -2.6, 5, -2.6, 4.8, .4, 1.4, .4); box(g, eye, 2, -2, 2.6, 1.8); box(g, C.d, 1, 2.6, 3, .8); box(g, C.d, 1.8, 2.4, .7, 2.4); if (ty === 'officer') poly(g, C.red, -4.6, -3.4, -2, -7.4, 3.6, -7, 5.4, -3.6); }
  g.restore();
  leg(j.ff, false);
  if (ty === 'berserker') { const b = Math.sin(game.t * 5 + e.x + 2) * 2 * (1 - swing); saw(arm(j.sh[0] + 9 + swing * 13, j.sh[1] + 13 + b - swing * 15, false, 8).e, .5 - swing * 1.3); pauldron(); }
  else if (big) {
    if (ty === 'rocketeer') for (const d of [-5, 5]) { g.save(); g.translate(...j.at(c.tl + 5, d - 4)); g.rotate(j.lean * .5 + j.ang * .5); box(g, d < 0 ? '#282b2e' : C.m, -7, -7, 14, 12); box(g, C.l, -7, -7, 14, 1); for (let a = 0; a < 2; a++) box(g, e.wind > 0 ? '#ffd27a' : C.red, 5, -5 + a * 5, 3, 3); g.restore(); }
    const h = gx(9, 1); arm(h[0], h[1], false, 7); g.save(); g.translate(...gx(0, 0)); g.rotate(j.ang); const k = -(e.recoil || 0) * 3; box(g, C.d, -3 + k, -5, 15, 9); box(g, C.l, -3 + k, -5, 15, 1.4); box(g, '#101214', 11 + k, -3, 11, 4); box(g, C.red, 2 + k, -2, 5, 2); if (e.wind > 0) box(g, '#ffd27a', 21 + k, -2, 2, 2); if (ty === 'flamer') { box(g, '#d8622a', 4, 4, 10, 3); box(g, '#7fd6ff', 23, -4, 3, 3); } g.restore(); pauldron();
    if (ty === 'shield' && e.shield > 0) { g.save(); g.translate(...j.at(8, 20)); g.rotate(j.lean * .4); poly(g, '#26292c', -3, 22, -3, -20, 2, -25, 6, -18, 6, 18, 2, 24); poly(g, C.l, 2, -25, 6, -18, 6, 18, 4, 20, 4, -18); box(g, C.red, -1, -8, 4, 14); if (e.shield < 120) { g.strokeStyle = '#ffb060'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -14); g.lineTo(4, -4); g.lineTo(0, 6); g.stroke(); } g.restore(); }
  } else {
    const flare = ty === 'officer' && e.flare > 0, h = flare ? [j.sh[0] + 3, j.sh[1] - 15] : gx(1, 2); g.save(); g.translate(...(flare ? h : gx(0, 0))); g.rotate(flare ? -1.5 : j.ang); const k = -(e.recoil || 0) * 2;
    if (flare) { box(g, C.red, 0, -2, 8, 3); box(g, '#ffd27a', 7, -2, 2, 3); } else { box(g, C.d, -5 + k, -3, 14, 4); box(g, C.l, -5 + k, -3, 14, 1); box(g, '#101214', 9 + k, -2, 9, 2); box(g, C.red, 0 + k, -1, 4, 1); box(g, C.d, 2 + k, 1, 3, 4); if (ty === 'sniper') { box(g, '#101214', 17 + k, -2, 13, 2); box(g, C.l, 1 + k, -6, 8, 2); box(g, '#ff4a26', 8 + k, -6, 2, 2); } if (e.wind > 0) box(g, '#ffd27a', (ty === 'sniper' ? 29 : 17) + k, -2, 2, 2); }
    g.restore(); arm(h[0], h[1], false, 3.6); g.save(); g.translate(...j.sh); poly(g, C.m, -4, 2, -4, -2, -1, -4, 3, -3, 4, 1); poly(g, C.l, -4, -2, -1, -4, 3, -3, 3, -2); g.restore();
  }
  function pauldron() { g.save(); g.translate(...j.sh); g.rotate(j.lean); poly(g, '#2a2d30', -9, 6, -9, -3, -4, -8, 5, -7, 8, 0, 6, 7); poly(g, C.m, -8, 4, -8, -3, -3.6, -7, 4.6, -6, 6.6, 0, 4, 4); poly(g, C.h, -8, -3, -3.6, -7, 4.6, -6, 5, -5, -3, -5.6, -7, -2); if (ty === 'berserker') { poly(g, C.l, -7, -4, -9, -12, -4, -7); poly(g, C.l, -1, -7, 0, -14, 3, -7); } else box(g, C.red, -4, -1, 6, 2); g.restore(); }
  function saw(q, a, far) { g.save(); g.translate(...q); g.rotate(a); box(g, far ? '#1c1e21' : C.m, -3, -4, 8, 8); poly(g, far ? '#26292c' : C.l, 4, -4, 20, -3, 23, 0, 20, 3, 4, 4); box(g, C.d, 5, -1, 15, 2); g.fillStyle = far ? '#4c4f52' : '#d8d8d0'; const o = (game.t * 40) % 4; for (let i = 0; i < 4; i++) { g.fillRect(5 + i * 4 + o, -5, 2, 2); g.fillRect(8 + i * 4 - o, 3, 2, 2); } g.restore(); }
}
// Scout strider: digitigrade walker with an exposed rider behind a front plate.
function striderSolve(e) {
  const mv = clamp(Math.abs(e.move || 0) / 40, 0, 1), f1 = stepFoot(e.phase, 15, 10), f2 = stepFoot(e.phase + .5, 15, 10);
  const ff = [lerp(9, f1[0], mv), f1[1] * mv], fb = [lerp(-9, f2[0], mv), f2[1] * mv], hip = [0, -44 + Math.abs(Math.sin(e.phase * Math.PI * 2)) * 3 * mv + (e.crouch || 0) * 9 + (e.stag > 0 ? 5 : 0)];
  return { ff, fb, hip, tilt: (e.stag > 0 ? -.2 : 0) + Math.sin(e.phase * Math.PI * 4) * .04 * mv };
}
const striderMuzzle = e => { const j = striderSolve(e), a = e.aimL || 0; return { x: e.x + (14 + Math.cos(a) * 15) * e.face, y: e.y + j.hip[1] + 2 + Math.sin(a) * 15 }; };
function striderZones(e) {
  const j = striderSolve(e), z = (p, x, y, r, ar, k) => ({ p, x: e.x + x * e.face, y: e.y + y, r, ar, k }), h = j.hip[1];
  return [z('plate', 16, h - 8, 9, 3, 0), z('plate', 16, h - 21, 7, 3, 0), ...(e.rider > 0 ? [z('rider', -5, h - 30, 8, 0, 1), z('rider', -7, h - 19, 7, 0, 1)] : []), z('body', 0, h - 4, 12, 2, 1), z('leg', lerp(0, j.ff[0], .5) - 6, h * .5, 7, 1, 1.4), z('leg', lerp(0, j.fb[0], .5) - 6, h * .5, 7, 1, 1.4)];
}
function drawStrider(g, e) {
  const j = striderSolve(e), C = BC;
  const leg = (f, far) => { const q = ik(j.hip[0], j.hip[1] + 4, f[0] - 2, f[1] - 12, 20, 20, 1), A = [f[0], f[1] - 2], m = far ? '#232629' : C.m; limb(g, q.a, q.k, 8, 6, m, far ? 0 : C.l); limb(g, q.k, q.e, 5, 4, far ? '#1b1d20' : '#303337', far ? 0 : C.l); limb(g, q.e, A, 5, 4, m); g.fillStyle = far ? '#4c1a14' : C.red; g.beginPath(); g.arc(...q.k, 2.6, 0, 7); g.fill(); poly(g, far ? '#17191c' : C.l, A[0] - 7, A[1] + 2.4, A[0] - 3, A[1] - 2, A[0] + 4, A[1] - 2, A[0] + 10, A[1] + 2.4); };
  leg(j.fb, true); g.save(); g.translate(...j.hip); g.rotate(j.tilt);
  if (e.rider > 0) { g.save(); g.translate(-6, -13); poly(g, C.m, -4, 2, 5, 2, 6, -7, 3, -11, -5, -11); poly(g, C.l, -5, -11, 3, -11, 4, -9, -5, -9); g.translate(1, -16); poly(g, C.bone, -4.5, 1, -4.5, -3.5, -1.5, -6, 3, -5.5, 5, -2, 4.5, 1.5, 3, 5, 0, 5); poly(g, C.d, .5, -2.6, 5, -2.6, 4.8, .4, 1.4, .4); box(g, C.glow, 2, -2, 2.6, 1.8); g.restore(); limb(g, [-4, -20], [9, -16], 3, 3, C.m); }
  poly(g, C.m, -15, 5, -17, -7, -12, -13, 10, -13, 14, -5, 11, 6); poly(g, C.l, -12, -13, 10, -13, 12, -10, -14, -10); box(g, C.d, -10, -5, 14, 6); box(g, C.red, -8, -4, 5, 2); box(g, '#101214', -20, -9, 5, 9); box(g, '#ff6a35', -20, -6, 2, 3);
  poly(g, '#2a2d30', 9, 4, 11, -26, 17, -31, 22, -24, 23, -2, 17, 5); poly(g, C.l, 17, -31, 22, -24, 23, -2, 20, 0, 19, -23, 14, -28); box(g, C.red, 13, -17, 5, 8); box(g, C.h, 14, -5, 2, 1);
  g.save(); g.translate(14, 4); g.rotate(e.aimL || 0); const k = -(e.recoil || 0) * 3; box(g, C.d, -4 + k, -3, 12, 6); box(g, C.l, -4 + k, -3, 12, 1); box(g, '#101214', 8 + k, -2, 8, 3); if (e.wind > 0) box(g, '#ffd27a', 15 + k, -2, 2, 3); g.restore(); g.restore(); leg(j.ff, false);
}
function drawTurret(g, e) {
  const C = BC, k = -(e.recoil || 0) * 3; poly(g, C.d, -13, 0, -8, -9, 8, -9, 13, 0); poly(g, C.m, -9, -3, -6, -11, 6, -11, 9, -3); box(g, C.l, -6, -11, 12, 1); g.save(); g.translate(0, -17); g.rotate(e.aimL || 0);
  poly(g, C.m, -11, 5, -11, -5, -5, -9, 7, -8, 10, -2, 8, 5); poly(g, C.l, -11, -5, -5, -9, 7, -8, 8, -6, -5, -7); box(g, e.wind > 0 ? '#ffe9b0' : C.glow, 1, -5, 5, 2); box(g, '#101214', 9 + k, -4, 14, 3); box(g, '#101214', 9 + k, 1, 14, 3); box(g, C.l, 9 + k, -4, 14, 1); box(g, C.red, -8, 0, 6, 2); g.restore();
}
function drawDrone(g, e) {
  const C = BC; g.save(); g.rotate(clamp((e.vx || 0) * e.face * .003, -.3, .3)); for (const s of [-1, 1]) { box(g, C.d, s * 13 - 5, -4, 10, 5); box(g, C.l, s * 13 - 5, -4, 10, 1); poly(g, '#7fd6ff', s * 13 - 3, 1, s * 13 + 3, 1, s * 13, 6 + rand(4)); }
  poly(g, C.m, -11, 1, -8, -7, 6, -8, 12, -2, 7, 5, -6, 5); poly(g, C.l, -8, -7, 6, -8, 8, -6, -8, -5); box(g, e.wind > 0 ? '#ffe9b0' : C.glow, 5, -4, 4, 3); box(g, C.red, -6, -1, 5, 2); g.save(); g.translate(2, 5); g.rotate(e.aimL || 0); box(g, '#101214', 0, -1, 10, 3); g.restore(); g.restore();
}
// The Warden: act boss. Front plating shrugs off rifles; the furnace vents on its back do not.
function wardenSolve(e) {
  const mv = clamp(Math.abs(e.move || 0) / 50, 0, 1), f1 = stepFoot(e.phase, 18, 13), f2 = stepFoot(e.phase + .5, 18, 13), sl = e.slam || 0;
  const hip = [0, -44 + Math.abs(Math.sin(e.phase * Math.PI * 2)) * 4 * mv + (e.crouch || 0) * 14], lean = .1 + mv * .14 + (e.lean || 0), s = Math.sin(lean), k = Math.cos(lean);
  return { ff: [lerp(14, f1[0], mv), f1[1] * mv, f1[2] * mv], fb: [lerp(-12, f2[0], mv), f2[1] * mv, f2[2] * mv], hip, lean, at: (u, f) => [hip[0] + s * u + k * f, hip[1] - k * u + s * f], sl };
}
const wardenMuzzle = e => { const j = wardenSolve(e), b = j.at(30, 10), a = e.aimL || 0; return { x: e.x + (b[0] + Math.cos(a) * 40) * e.face, y: e.y + b[1] + 4 + Math.sin(a) * 40 }; };
function wardenZones(e) {
  const j = wardenSolve(e), z = (p, q, r, ar, k) => ({ p, x: e.x + q[0] * e.face, y: e.y + q[1], r, ar, k });
  return [...(e.gun > 0 ? [z('gun', j.at(24, 34), 10, 1, .5), z('gun', j.at(28, 18), 10, 1, .5)] : []), z('eye', j.at(44, 14), 6, 0, 1.4), z('vent', j.at(26, -27), 13, 0, 2.4), z('vent', j.at(12, -24), 10, 0, 2.4), z('body', j.at(26, 2), 24, 3, 1), z('body', j.at(6, 0), 15, 2, 1), z('leg', [j.ff[0], -22], 11, 2, .8), z('leg', [j.fb[0], -22], 11, 2, .8)];
}
function drawWarden(g, e) {
  const j = wardenSolve(e), C = BC, hot = e.rage ? '#ffb347' : '#ff6a35';
  const leg = (f, far) => { const q = ik(j.hip[0] + (far ? 5 : -5), j.hip[1], f[0], f[1] - 5, 22, 23, -1), m = far ? '#232629' : C.m; limb(g, q.a, q.k, 17, 13, m, far ? 0 : C.l); limb(g, q.k, q.e, 11, 15, far ? '#1b1d20' : '#33363a', far ? 0 : C.l); g.fillStyle = far ? '#15171a' : C.d; g.beginPath(); g.arc(...q.k, 7, 0, 7); g.fill(); g.fillStyle = far ? '#4c1a14' : C.red; g.beginPath(); g.arc(...q.k, 3, 0, 7); g.fill(); poly(g, far ? '#17191c' : C.m, q.e[0] - 13, q.e[1] + 5.4, q.e[0] - 10, q.e[1] - 4, q.e[0] + 8, q.e[1] - 4, q.e[0] + 17, q.e[1] + 5.4); if (!far) { box(g, C.l, q.e[0] - 10, q.e[1] - 4, 18, 1.5); box(g, C.d, q.e[0] + 4, q.e[1], 2, 5); } };
  const sh = j.at(34, -4); leg(j.fb, true);
  { // far arm: autocannon
    const b = j.at(30, 10), a = e.aimL || 0, h = [b[0] + Math.cos(a) * 16, b[1] + 4 + Math.sin(a) * 16], q = ik(sh[0] + 6, sh[1], h[0], h[1], 17, 17, 1); limb(g, q.a, q.k, 12, 10, '#232629'); limb(g, q.k, q.e, 10, 9, '#1b1d20');
    g.save(); g.translate(b[0], b[1] + 4); g.rotate(a); const k = -(e.recoil || 0) * 6; if (e.gun > 0) { box(g, '#232629', -2 + k, -9, 26, 16); box(g, C.l, -2 + k, -9, 26, 2); box(g, '#0d0f11', 24 + k, -6, 17, 4); box(g, '#0d0f11', 24 + k, 0, 17, 4); box(g, C.red, 5 + k, -3, 9, 3); if (e.wind > 0) { box(g, '#ffe9b0', 39 + k, -6, 3, 10); } } else { box(g, '#1b1d20', -2, -6, 14, 10); box(g, '#ff8a40', 10, -3, 3, 3); } g.restore();
  }
  g.save(); g.translate(...j.hip); g.rotate(j.lean);
  poly(g, C.d, -13, 3, 14, 3, 15, -10, -13, -10); box(g, C.red, -4, -5, 10, 3);
  box(g, '#101214', -34, -42, 16, 38); for (let i = 0; i < 4; i++) { box(g, hot, -32, -38 + i * 8, 9, 3); box(g, '#ffe0a0', -31, -37 + i * 8, 5, 1); } box(g, C.m, -32, -54, 6, 14); box(g, C.m, -24, -51, 5, 11); box(g, C.l, -32, -54, 6, 2);
  poly(g, C.m, -20, -8, -24, -28, -18, -49, 8, -54, 25, -40, 26, -20, 15, -7); poly(g, C.l, -18, -49, 8, -54, 25, -40, 22, -39, 7, -50, -16, -45); poly(g, '#2a2d30', -4, -10, 14, -10, 23, -21, 22, -30, -2, -30); box(g, C.d, 2, -26, 14, 2); box(g, C.d, 2, -21, 14, 2); box(g, C.red, -14, -38, 9, 9); poly(g, '#d8d4c8', -12, -36, -7, -36, -7, -32, -9.5, -30, -12, -32); box(g, C.d, -11, -34.5, 1.4, 1.4); box(g, C.d, -8.6, -34.5, 1.4, 1.4);
  poly(g, C.d, 4, -48, 22, -44, 24, -37, 5, -39); box(g, e.wind > 0 ? '#ffe9b0' : C.glow, 13, -45, 9, 4); for (const [x, y] of [[-20, -25], [-16, -12], [12, -12], [20, -24]]) box(g, C.h, x, y, 2, 2); g.restore();
  leg(j.ff, false);
  { // near arm: crushing claw
    const sl = j.sl, h = [sh[0] + lerp(16, 26, sl) - (e.raise || 0) * 14, sh[1] + lerp(26, 44, sl) - (e.raise || 0) * 58], q = ik(sh[0], sh[1], h[0], h[1], 25, 26, 1); limb(g, q.a, q.k, 14, 12, C.m, C.l); limb(g, q.k, q.e, 12, 16, '#33363a', C.l); g.fillStyle = C.d; g.beginPath(); g.arc(...q.k, 6, 0, 7); g.fill();
    g.save(); g.translate(...q.e); g.rotate(Math.atan2(q.e[1] - q.k[1], q.e[0] - q.k[0])); box(g, C.d, -3, -8, 9, 16); poly(g, C.l, 5, -9, 20, -7, 25, -1, 14, -3); poly(g, C.l, 5, 9, 20, 7, 25, 1, 14, 3); box(g, C.red, -1, -4, 4, 8); g.restore();
    g.save(); g.translate(...sh); g.rotate(j.lean); poly(g, '#2a2d30', -17, 11, -18, -8, -8, -17, 9, -15, 15, -1, 11, 13); poly(g, C.m, -15, 7, -16, -7, -7, -15, 8, -13, 12, -1, 8, 8); poly(g, C.h, -16, -7, -7, -15, 8, -13, 9, -11, -6, -12, -14, -5); box(g, C.red, -9, -3, 13, 3); box(g, C.gold ?? '#c9951f', -9, 2, 13, 1); g.restore();
  }
}
