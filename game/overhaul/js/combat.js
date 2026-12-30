'use strict';
// Combat: particles, projectiles, armour, explosions and stratagems.
const FX = {
  l: [],
  add(o) { if (this.l.length > (settings.lowFx ? 220 : 560)) this.l.shift(); o.max = o.life; this.l.push(o); },
  spark(x, y, vx, vy, c = '#ffd27a', life = .35) { this.add({ k: 'spark', x, y, vx, vy, g: 420, c, life }); },
  sparks(x, y, n, a, sp = 190, c) { for (let i = 0; i < n; i++) { const q = a + rand(-.9, .9), v = rand(.3, 1) * sp; this.spark(x, y, Math.cos(q) * v, Math.sin(q) * v, c || pick(['#ffd27a', '#ff9a40', '#fff2cc']), rand(.15, .45)); } },
  dust(x, y, n, dir) { for (let i = 0; i < n; i++) this.add({ k: 'puff', x: x + rand(-6, 6), y: y - rand(3), vx: dir * rand(10, 50) + rand(-22, 22), vy: -rand(4, 24), g: -10, r: rand(2, 4), gr: 9, c: '150,138,122', a: .3, life: rand(.3, .7) }); },
  smoke(x, y, n, sp = 20, c = '60,60,62') { for (let i = 0; i < n; i++) this.add({ k: 'puff', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: rand(-sp, sp), vy: rand(-sp, sp * .3) - 14, g: -26, r: rand(3, 6), gr: 14, c, a: .5, life: rand(.6, 1.6) }); },
  fire(x, y, n, sp) { for (let i = 0; i < n; i++) { const a = rand(6.28), v = rand(sp); this.add({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: -60, r: rand(4, 10), life: rand(.2, .55) }); } },
  ring(x, y, r, c = '255,210,150') { this.add({ k: 'ring', x, y, vx: 0, vy: 0, g: 0, r, c, life: .28 }); },
  blood(x, y, d) { for (let i = 0; i < 8; i++) this.add({ k: 'bit', x, y, vx: (d || 0) * rand(30, 120) + rand(-50, 50), vy: -rand(20, 130), g: 560, c: '#a3261c', s: rand(1, 2.4), life: rand(.4, .9), b: 0 }); },
  jet(x, y) { for (let i = 0; i < 3; i++) this.add({ k: 'fire', x: x + rand(-3, 3), y, vx: rand(-20, 20), vy: rand(130, 240), g: 0, r: rand(2, 5), life: rand(.1, .24) }); if (Math.random() < .4) this.smoke(x, y + 14, 1, 16, '120,120,124'); },
  casing(x, y, f, kind) { this.add({ k: 'bit', x, y, vx: -f * rand(40, 95), vy: kind ? -20 : -rand(110, 190), g: 620, c: kind ? '#59646b' : '#e2b24a', s: kind ? 4 : 1.6, life: 2.2, b: .35, rot: rand(6), vr: rand(-16, 16) }); },
  muzzle(x, y, a, k = 1) { this.add({ k: 'flash', x, y, vx: 0, vy: 0, g: 0, a, r: 9 + k * 8, life: .05 }); Light.add(x, y, 90 + k * 40, '255,200,110', 1); if (Math.random() < .5) this.smoke(x, y, 1, 8, '130,130,130'); },
  gibs(e, big, dir) {
    const cols = ['#3b3e42', '#62666a', '#303337', '#8f918c', '#a92c1c'], n = big ? 13 : 8, h = e.h || 40;
    for (let i = 0; i < n; i++) { const s = big ? rand(4, 11) : rand(3, 7); this.add({ k: 'gib', x: e.x + rand(-.4, .4) * (e.w || 20), y: e.y - rand(.1, 1) * h, vx: rand(-110, 110) + dir * 90, vy: -rand(60, 280), g: 700, c: cols[i % 5], s, q: [rand(.6, 1), rand(.4, 1), rand(.5, 1), rand(.4, 1)], rot: rand(6), vr: rand(-12, 12), life: rand(3, 6), b: .3, hot: rand(.5, 1.4) }); }
    this.add({ k: 'gib', head: 1, x: e.x, y: e.y - h, vx: rand(-60, 60) + dir * 100, vy: -rand(160, 300), g: 700, c: '#8f918c', s: 6, q: [1, 1, 1, 1], rot: 0, vr: rand(-10, 10), life: 6, b: .4, hot: 1 });
  },
  update(dt) {
    const w = game.world;
    for (const f of this.l) {
      f.life -= dt; f.vy += f.g * dt; const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
      if (f.b !== undefined) { if (w.solidPx(nx, f.y)) f.vx *= -.4; else f.x = nx; if (w.solidPx(f.x, ny)) { if (Math.abs(f.vy) > 60) f.vy *= -f.b; else { f.vy = 0; f.g = 0; } f.vx *= .6; if (f.vr) f.vr *= .5; } else f.y = ny; }
      else { f.x = nx; f.y = ny; }
      if (f.vr) f.rot += f.vr * dt; if (f.gr) { f.r += f.gr * dt; f.vx *= 1 - 2 * dt; } if (f.hot > 0) { f.hot -= dt; if (Math.random() < dt * 9) this.smoke(f.x, f.y, 1, 6); }
    }
    this.l = this.l.filter(f => f.life > 0);
  },
  draw(g, front) {
    for (const f of this.l) {
      if (f.x < cam.x - 60 || f.x > cam.x + W + 60 || f.y < cam.y - 80 || f.y > cam.y + H + 80) continue; const u = f.life / f.max;
      const glow = f.k === 'spark' || f.k === 'fire' || f.k === 'flash' || f.k === 'ring'; if (glow !== front) continue;
      if (f.k === 'spark') { g.strokeStyle = f.c; g.globalAlpha = Math.min(1, u * 2); g.lineWidth = 1; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x - f.vx * .022, f.y - f.vy * .022); g.stroke(); }
      else if (f.k === 'puff') { g.globalAlpha = f.a * u; g.fillStyle = `rgb(${f.c})`; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
      else if (f.k === 'fire') { g.globalAlpha = Math.min(1, u * 1.6); g.fillStyle = u > .7 ? '#fff3c4' : u > .42 ? '#ffb547' : u > .2 ? '#e2571f' : '#5b2a1c'; g.beginPath(); g.arc(f.x, f.y, f.r * (.4 + u * .7), 0, 7); g.fill(); }
      else if (f.k === 'ring') { g.globalAlpha = u; g.strokeStyle = `rgb(${f.c})`; g.lineWidth = 1 + u * 4; g.beginPath(); g.arc(f.x, f.y, f.r * (1 - u * u), 0, 7); g.stroke(); }
      else if (f.k === 'flash') { g.save(); g.translate(f.x, f.y); g.rotate(f.a); poly(g, '#ffb547', 0, -3, f.r, 0, 0, 3); poly(g, '#ffb547', 1, 0, 6, -f.r * .45, 5, 0, 6, f.r * .45); poly(g, '#fff6d8', 0, -1.6, f.r * .7, 0, 0, 1.6); g.restore(); }
      else { g.globalAlpha = Math.min(1, f.life * 1.5); g.save(); g.translate(f.x, f.y - 1); g.rotate(f.rot || 0); const s = f.s; if (f.k === 'gib') { if (f.head) { poly(g, '#8f918c', -5, 2, -5, -3, -1, -6, 4, -5, 5, 1, 2, 5); poly(g, '#1a1c1f', 0, -2, 5, -2, 4, 1, 1, 1); } else { poly(g, OUT, -s * f.q[0] - 1, -s * f.q[1] - 1, s * f.q[2] + 1, -s * f.q[3] - 1, s * f.q[0] + 1, s * f.q[1] + 1, -s * f.q[2] - 1, s * f.q[3] + 1); poly(g, f.c, -s * f.q[0], -s * f.q[1], s * f.q[2], -s * f.q[3], s * f.q[0], s * f.q[1], -s * f.q[2], s * f.q[3]); } } else { g.fillStyle = f.c; g.fillRect(-s / 2, -s / 2, s, Math.max(1, s * .7)); } g.restore(); }
      g.globalAlpha = 1;
    }
  }
};

// ---------------------------------------------------------------- hits
const segCircle = (ax, ay, bx, by, c) => { // fraction along a-b where it enters the circle
  const dx = bx - ax, dy = by - ay, fx = ax - c.x, fy = ay - c.y, A = dx * dx + dy * dy || 1e-6, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - c.r * c.r; if (C <= 0) return 0;
  const D = B * B - 4 * A * C; if (D < 0) return null; const t = (-B - Math.sqrt(D)) / (2 * A); return t >= 0 && t <= 1 ? t : null;
};
const zonesOf = e => e.type === 'strider' ? striderZones(e) : BOSSES[e.type] ? BOSSES[e.type].zones(e) : e.type === 'crawler' ? [{ p: 'body', x: e.x, y: e.y - 7, r: 9, ar: 0, k: 1 }] : e.type === 'pylon' ? [{ p: 'body', x: e.x, y: e.y - 14, r: 11, ar: 0, k: 1 }, { p: 'body', x: e.x, y: e.y - 32, r: 10, ar: 0, k: 1 }] : e.type === 'turret' ? [{ p: 'body', x: e.x, y: e.y - 16, r: 12, ar: 1, k: 1 }, { p: 'head', x: e.x - e.face * 9, y: e.y - 18, r: 6, ar: 0, k: 2 }] : e.type === 'drone' ? [{ p: 'body', x: e.x, y: e.y - 1, r: 12, ar: 0, k: 1 }] : botZones(e);
function hitZone(e, z, s, x, y) {
  const f = s.pen > z.ar ? 1 : s.pen === z.ar ? .4 : 0; e.alert = Math.max(e.alert || 0, 5); e.lastX = game.p.x;
  if (z.p === 'ion') { FX.ring(x, y, 14, '120,200,255'); if (Math.random() < .3) Snd.play('clink', .7, x); game.hitmark('armor'); return; }
  if (!f || (z.k === 0 && s.pen < 3)) { FX.sparks(x, y, 5, Math.atan2(-s.vy, -s.vx), 220); Snd.play('clink', 1, x); game.hitmark('armor'); if (z.p === 'shield') e.shield -= s.dmg * .12; return; }
  if (z.p === 'shield') { e.shield = 0; FX.gibs({ x, y: y + 10, w: 20, h: 30 }, false, Math.sign(s.vx)); hurtEnemy(e, s.dmg * .5, s.poise, Math.sign(s.vx)); return; }
  const n = s.dmg * f * (z.k || 1), crit = z.k >= 2;
  if (z.p === 'rider') { e.rider -= n; e.flash = .6; FX.sparks(x, y, 5, Math.atan2(-s.vy, -s.vx), 160); Snd.play('hit', 1, x); game.hitmark('hit'); if (e.rider <= 0) { FX.gibs({ x: e.x, y: e.y - 50, w: 12, h: 26 }, false, Math.sign(s.vx)); e.hp = 0; killEnemy(e, Math.sign(s.vx)); } return; }
  if (z.p === 'gun') { e.gun -= n * 1.4; if (e.gun <= 0) { FX.gibs({ x, y, w: 26, h: 20 }, true, 0); explodeFx(x, y, 40); e.stag = 1.6; e.act = 'idle'; e.wind = 0; e.shotsLeft = 0; game.toast('AUTOCANNON DESTROYED'); } }
  FX.sparks(x, y, crit ? 9 : 4, Math.atan2(-s.vy, -s.vx), crit ? 240 : 150, crit ? '#ffe28a' : undefined); if (crit) FX.smoke(x, y, 1, 10); Snd.play(crit ? 'crit' : 'hit', 1, x); game.hitmark(f < 1 ? 'armor' : crit ? 'crit' : 'hit'); hurtEnemy(e, n, s.poise * (crit ? 1.8 : 1), Math.sign(s.vx));
}
function hurtEnemy(e, n, poise = 0, dir = 0) {
  if (e.dead || e.ion > 0) return; e.hp -= n; e.flash = .55; e.poise = (e.poise || 0) + poise; e.alert = Math.max(e.alert || 0, 5); const lim = BOTS[e.type]?.poise ?? (e.type === 'strider' ? 7 : e.boss ? (e.type === 'warden' ? 26 : 60) : e.type === 'crawler' || e.still ? 99 : 3);
  if (e.poise >= lim && !(e.stag > 0) && !e.noStag) { e.poise = 0; e.stag = e.boss ? 1.1 : .5; e.wind = 0; e.shotsLeft = 0; e.flare = 0; e.swing = 0; if (e.boss) { e.act = 'idle'; e.actT = 1.1; } if (!e.fly && e.type !== 'turret' && !e.boss) e.vx = dir * 70; }
  if (e.hp <= 0) killEnemy(e, dir);
}
function killEnemy(e, dir = 0) {
  if (e.dead) return; e.dead = true; game.kills++; if (e.id !== undefined) game.killed.add(e.id); const big = !['trooper', 'officer', 'drone', 'sniper', 'husk', 'crawler', 'pylon'].includes(e.type);
  FX.gibs(e, big, dir); FX.fire(e.x, e.y - e.h * .5, big ? 16 : 7, big ? 130 : 80); FX.smoke(e.x, e.y - e.h * .5, big ? 9 : 4, 30); Snd.play('boom', big ? .7 : .35, e.x); Light.add(e.x, e.y - 25, big ? 170 : 100, '255,160,80', 1); cam.shake = Math.max(cam.shake, big ? 5 : 2);
  if (big) game.stop = Math.max(game.stop, .05); if (Math.random() < (big ? .55 : .22)) game.props.push({ type: 'ammo', x: e.x, y: e.y - 20, vx: 0, vy: -130, small: true, w: 10, h: 8, phys: true });
  if (e.type === 'crawler') game.props.push({ type: 'blast', x: e.x, y: e.y, fuse: .05 }); if (e.type === 'flamer') game.props.push({ type: 'blast', x: e.x, y: e.y - 12, fuse: .1 }); if (e.boss) BOSSES[e.type].down(e);
}
function explodeFx(x, y, r) { FX.fire(x, y, Math.min(34, 8 + r * .3), r * 2.1); FX.smoke(x, y, Math.min(20, 5 + r * .14), r * .7); FX.sparks(x, y, 14, -Math.PI / 2, r * 4.5); FX.ring(x, y, r); Light.add(x, y, r * 3.4, '255,180,95', 1); game.lights.push({ x, y, r: r * 3.2, c: '255,150,70', life: .3 }); cam.shake = Math.max(cam.shake, clamp(r * .085 * (1 - Math.abs(x - game.p.x) / 900), 0, 12)); if (r > 48 && Math.abs(x - game.p.x) < 340) Input.rumble(Math.min(1, r / 110), .3, 220); Snd.play(r > 90 ? 'bigboom' : 'boom', clamp(r / 75, .4, 1.1), x); }
function explode(x, y, r, dmg, o = {}) {
  explodeFx(x, y, r); const p = game.p, w = game.world; alertNear(x, y, 380);
  for (const e of game.enemies) { if (e.dead || (e.boss && !e.awake)) continue; const d = Math.hypot(e.x - x, e.y - e.h * .5 - y) - e.w * .5; if (d > r) continue; const heavy = !['trooper', 'officer', 'drone', 'berserker', 'turret', 'sniper', 'husk', 'crawler', 'pylon'].includes(e.type), k = (1 - Math.max(0, d) / r * .65) * (heavy && !(o.pen >= 3) ? .45 : 1); if (o.team !== 1) { if (e.shield > 0) e.shield -= dmg * k * (o.pen >= 3 ? 2 : .6); if (e.type === 'strider' && o.pen >= 2) e.rider -= dmg * k; hurtEnemy(e, dmg * k, dmg / 32, Math.sign(e.x - x)); if (e.type === 'strider' && e.rider <= 0 && !e.dead) killEnemy(e, Math.sign(e.x - x)); } }
  const pd = Math.hypot(p.x - x, p.y - p.h * .5 - y); if (pd < r && !w.ray(x, y - 4, p.x, p.y - p.h * .5)) damagePlayer(Math.min(85, dmg * (1 - pd / r * .8) * (o.team === 1 ? 1 : .3)) * (p.stance === 2 ? .6 : 1), Math.sign(p.x - x));
  for (const q of game.props) if (q.type === 'barrel' && !q.gone && Math.hypot(q.x - x, q.y - 10 - y) < r + 6) q.fuse = Math.min(q.fuse ?? 9, rand(.05, .22));
  const R = r * .62, x0 = Math.floor((x - R) / T), x1 = Math.floor((x + R) / T), y0 = Math.floor((y - R) / T), y1 = Math.floor((y + R) / T);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (w.get(i, j) === CRATE && Math.hypot(i * T + 8 - x, j * T + 8 - y) < R + 6) { w.t[j * w.w + i] = EMPTY; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) w.chunks.delete(Math.floor((i + a) / 16) + ',' + Math.floor((j + b) / 16)); for (let k = 0; k < 4; k++) FX.add({ k: 'gib', x: i * T + 8, y: j * T + 8, vx: rand(-130, 130), vy: -rand(60, 220), g: 700, c: pick(['#565b45', '#6f7557', '#d0a437']), s: rand(2, 5), q: [1, .6, .9, .7], rot: 0, vr: rand(-12, 12), life: rand(1, 2.4), b: .3 }); }
}
function updateShots(dt) {
  const w = game.world, p = game.p;
  for (const s of game.shots) {
    s.life -= dt; if (s.life <= 0) { if (s.rocket) boom(s); s.done = true; continue; }
    if (s.flame) { if (Math.random() < .6) FX.fire(s.x, s.y, 1, 26); Light.add(s.x, s.y, 60, '255,130,50', .6); } if (s.lob) s.vy += 420 * dt;
    if (s.rocket) { s.smokeT = (s.smokeT || 0) - dt; if (s.smokeT < 0) { s.smokeT = .025; FX.smoke(s.x, s.y, 1, 6, '110,108,104'); } Light.add(s.x, s.y, 60, '255,150,70', .9); }
    const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, wall = w.ray(s.x, s.y, nx, ny), L = Math.hypot(nx - s.x, ny - s.y) || 1; let best = wall ? wall.d / L : 2, hit = null, z = null;
    for (const q of game.props) if (q.type === 'barrel' && !q.gone) { const t = segCircle(s.x, s.y, nx, ny, { x: q.x, y: q.y - 11, r: 9 }); if (t !== null && t < best) { best = t; hit = q; z = null; } }
    if (s.team === 0) for (const e of game.enemies) { if (e.dead || Math.abs(e.x - s.x) > 140 || (e.boss && !e.awake)) continue; for (const c of zonesOf(e)) { const t = segCircle(s.x, s.y, nx, ny, c); if (t !== null && t < best) { best = t; hit = e; z = c; } } }
    else if (p.dead <= 0) for (let k = 0; k < 2; k++) { const c = p.stance === 2 ? { x: p.x + (k ? 11 : -8) * p.face, y: p.y - 7, r: 7 } : { x: p.x, y: p.y - p.h * (k ? .28 : .72), r: p.h * .2 + 1 }; const t = segCircle(s.x, s.y, nx, ny, c); if (t !== null && t < best && p.inv <= .1) { best = t; hit = p; z = null; } }
    if (best <= 1) {
      const x = lerp(s.x, nx, best), y = lerp(s.y, ny, best); s.done = true; if (s.rocket) { if (z) hitZone(hit, z, s, x, y); s.x = x; s.y = y; boom(s); continue; }
      if (s.plasma) { if (z) hitZone(hit, z, s, x, y); explodeFx(x, y, 22); for (const e of game.enemies) if (!e.dead && e !== hit && Math.hypot(e.x - x, e.y - e.h * .5 - y) < 34 + e.w * .5) hurtEnemy(e, 18, .3, Math.sign(s.vx)); if (Math.hypot(p.x - x, p.y - 20 - y) < 26) damagePlayer(9, Math.sign(p.x - x)); if (hit?.type === 'barrel') hit.fuse ??= .04; continue; }
      if (!hit) { FX.sparks(x, y, 3, Math.atan2(-s.vy, -s.vx), 110, s.team ? '#ff6a45' : undefined); if (Math.random() < .4) FX.dust(x, y, 1, 0); }
      else if (hit === p) damagePlayer(s.dmg, Math.sign(s.vx)); else if (z) hitZone(hit, z, s, x, y); else { hit.hp = (hit.hp ?? 30) - s.dmg; if (hit.hp <= 0) hit.fuse ??= .04; FX.sparks(x, y, 4, Math.atan2(-s.vy, -s.vx), 150); }
    } else { s.x = nx; s.y = ny; }
  }
  game.shots = game.shots.filter(s => !s.done);
  function boom(s) { explode(s.x, s.y, s.team ? 52 : 62, s.team ? s.dmg : 170, { team: s.team, pen: s.team ? 1 : 3 }); }
}
function throwGrenade(p) { const m = heroSolve(p).sh; game.thrown.push({ k: 'nade', x: p.x + m[0] * p.face, y: p.y + m[1] - 4, vx: Math.cos(p.aim) * 330 + p.vx * .4, vy: Math.sin(p.aim) * 330 - 90, t: 1.7, rot: 0 }); p.recoil = 1; Snd.play('jump'); }
function throwBall(p) { const m = heroSolve(p).sh; game.thrown.push({ k: 'ball', id: p.ball, x: p.x + m[0] * p.face, y: p.y + m[1] - 4, vx: Math.cos(p.aim) * 380 + p.vx * .4, vy: Math.sin(p.aim) * 380 - 80, t: 5, rot: 0, dir: Math.cos(p.aim) < 0 ? -1 : 1 }); p.ball = null; p.cd = .3; p.recoil = 1; Snd.play('jump'); }
function updateThrown(dt) {
  const w = game.world;
  for (const o of game.thrown) {
    o.t -= dt; o.vy += 720 * dt; o.rot += o.vx * dt * .06; const nx = o.x + o.vx * dt, ny = o.y + o.vy * dt;
    if (w.solidPx(nx, o.y)) o.vx *= o.k === 'ball' ? -.15 : -.45; else o.x = nx;
    const below = o.vy > 0 && w.standable(Math.floor(o.x / T), Math.floor(ny / T)) && Math.floor(ny / T) > Math.floor((o.y - .5) / T);
    if (w.solidPx(o.x, ny) || below) { if (o.k === 'ball' && o.vy > 0) { o.y = Math.floor(ny / T) * T; landBeacon(o); o.t = -9; o.done = true; continue; } if (Math.abs(o.vy) > 70) Snd.play('clink', .5, o.x); o.vy *= -.38; o.vx *= .68; } else o.y = ny;
    if (o.k === 'nade' && o.t <= 0) { explode(o.x, o.y - 4, 86, 190, { team: 0, pen: 2 }); o.done = true; } else if (o.t <= 0 || o.y > w.h * T) { o.done = true; if (o.k === 'ball') game.strat.cds[o.id] = 0; }
  }
  game.thrown = game.thrown.filter(o => !o.done);
}

// ---------------------------------------------------------------- stratagems
const STRATS = {
  resupply:  { name: 'RESUPPLY', code: 'DDUR', delay: 2.6, cd: 55, col: '92,200,255', flag: 'field', pod: true },
  precision: { name: 'ORBITAL PRECISION STRIKE', code: 'RRU', delay: 2.3, cd: 32, col: '255,70,45', flag: 'field' },
  eagle:     { name: 'EAGLE AIRSTRIKE', code: 'URDR', delay: 1.5, cd: 26, col: '255,70,45', flag: 'comms' },
  eat:       { name: 'EXPENDABLE ANTI-TANK', code: 'DDLUR', delay: 2.4, cd: 38, col: '92,200,255', flag: 'comms', pod: true },
  ems:       { name: 'ORBITAL EMS STRIKE', code: 'RRLD', delay: 1.3, cd: 20, col: '110,200,255', flag: 'emp' },
  sentry:    { name: 'MACHINE GUN SENTRY', code: 'DURRU', delay: 2.4, cd: 60, col: '92,200,255', flag: 'comms', pod: true }
};
const stratList = () => Object.keys(STRATS).filter(k => game.flags[STRATS[k].flag]);
function updateStrat(dt) {
  const S = game.strat, I = Input, p = game.p; for (const k in S.cds) { const o = S.cds[k]; S.cds[k] = Math.max(0, o - dt); if (o > 0 && !S.cds[k]) { Snd.play('ready', .7); game.toast(STRATS[k].name + ' READY'); } }
  if (I.tap('strat') && p.dead <= 0 && !p.ladder) { if (p.ball) p.ball = null; else if (!stratList().length) game.toast('NO SIGNAL // STRATAGEMS OFFLINE'); else { S.open = !S.open; S.seq = ''; Snd.play('radio'); } }
  if (S.open) for (const [a, c] of [['up', 'U'], ['down', 'D'], ['left', 'L'], ['right', 'R']]) if (I.tap(a)) {
    const seq = S.seq + c, m = stratList().filter(k => STRATS[k].code.startsWith(seq)); if (!m.length) { S.seq = ''; S.bad = .3; Snd.play('badkey'); break; }
    S.seq = seq; Snd.play('key'); const k = m.find(q => STRATS[q].code === seq); if (k) { S.open = false; if (S.cds[k] > 0) { game.toast(`${STRATS[k].name} // ${Math.ceil(S.cds[k])}S`); Snd.play('badkey'); } else { p.ball = k; S.cds[k] = STRATS[k].cd; Snd.play('ready'); } } break;
  }
  S.bad = Math.max(0, (S.bad || 0) - dt);
  for (const b of game.beacons) {
    b.t -= dt; const s = STRATS[b.id]; Light.add(b.x, b.y - 8, 70, s.col, .8); if (b.t < .85 && !b.snd) { b.snd = true; Snd.play('incoming', 1, b.x); }
    if (b.t <= 0) { b.done = true;
      if (b.id === 'precision') { game.lights.push({ x: b.x, y: b.y - 60, r: 500, c: '255,220,170', life: .4 }); game.stop = Math.max(game.stop, .06); explode(b.x, b.y - 8, 112, 1150, { team: 0, pen: 4 }); FX.dust(b.x, b.y, 24, 0); }
      else if (b.id === 'ems') emsBlast(b.x, b.y - 20, 175);
      else if (b.id === 'eagle') for (let i = 0; i < 6; i++) game.bombs.push({ x: b.x + b.dir * (i - 1.5) * 42, t: i * .09 + .05 });
      else game.pods.push({ id: b.id, x: b.x, y: cam.y - 200, ty: b.y, vy: 1150 }); }
  }
  game.beacons = game.beacons.filter(b => !b.done);
  for (const b of game.bombs) { b.t -= dt; if (b.t <= 0) { b.done = true; explode(b.x, game.world.skyTop(b.x) - 6, 68, 300, { team: 0, pen: 3 }); } } game.bombs = game.bombs.filter(b => !b.done);
  for (const q of game.pods) { q.y += q.vy * dt; Light.add(q.x, q.y, 120, '255,170,90', 1); FX.fire(q.x, q.y - 40, 2, 40); if (q.y >= q.ty) { q.done = true; explode(q.x, q.ty - 4, 44, 340, { team: 0, pen: 4 }); game.props.push({ type: 'pod', id: q.id, x: q.x, y: q.ty, uses: 2, life: q.id === 'sentry' ? 24 : 90, aimL: 0, face: 1, cd: .6 }); } } game.pods = game.pods.filter(q => !q.done);
}
function landBeacon(o) {
  const s = STRATS[o.id], top = game.world.skyTop(o.x); if (top < o.y - 20 && game.flags.bore && o.id === 'eagle') { game.strat.cds[o.id] = 1; game.toast('NO AIRSPACE UNDERGROUND // EAGLE HOLDING'); Snd.play('badkey'); return; }
  if (top < o.y - 20 && !game.flags.bore) { game.strat.cds[o.id] = 2; game.toast('OVERHEAD COVER // STRATAGEM NEEDS OPEN SKY'); Snd.play('badkey'); return; }
  game.beacons.push({ id: o.id, x: o.x, y: o.y, t: s.delay, dir: o.dir }); Snd.play('radio'); game.toast(s.name + ' INBOUND');
}
function emsBlast(x, y, r) { // stuns machines, drops shields, shorts barriers and lasers
  for (let i = 0; i < 3; i++) FX.ring(x, y, r * (1 - i * .22), '140,215,255'); FX.sparks(x, y, 34, -1.57, 380, '#bfeaff'); game.lights.push({ x, y, r: r * 2.2, c: '110,200,255', life: .5 }); cam.shake = Math.max(cam.shake, 6); Snd.play('ems', 1, x); game.emsT = 7; game.emsAt = [x, y, r + 60];
  for (const e of game.enemies) if (!e.dead && !(e.boss && !e.awake) && Math.hypot(e.x - x, e.y - e.h * .5 - y) < r + e.w * .5) { if (e.type === 'shield') e.shield = Math.min(e.shield, 60); BOSSES[e.type]?.ems ? BOSSES[e.type].ems(e) : (e.stag = Math.max(e.stag, 4.5), e.wind = 0, e.shotsLeft = 0, e.swing = 0); }
  for (const q of game.props) if (q.type === 'gate' && q.ion && !q.isOpen && Math.hypot(q.x - x, q.y - 40 - y) < r + 30) { setGate(q, true); FX.sparks(q.x, q.y - 40, 40, -1.57, 300, '#bfeaff'); game.toast('ION BARRIER DOWN'); saveGame(); }
}
function sentryStep(q, dt) {
  q.life -= dt; q.cd -= dt; q.recoil = damp(q.recoil || 0, 0, 14, dt); let best = null, bd = 380; for (const e of game.enemies) { if (e.dead || (e.boss && !e.awake)) continue; const d = Math.hypot(e.x - q.x, e.y - e.h * .6 - (q.y - 24)); if (d < bd && !game.world.ray(q.x, q.y - 24, e.x, e.y - e.h * .6)) { bd = d; best = e; } }
  if (best) { const a = Math.atan2(best.y - best.h * .62 - (q.y - 24), best.x - q.x); q.face = Math.cos(a) < 0 ? -1 : 1; q.aimL = damp(q.aimL, Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), 14, dt); if (q.cd <= 0) { q.cd = .1; q.recoil = 1; const x = q.x + Math.cos(a) * 22, y = q.y - 24 + Math.sin(a) * 22; game.shots.push({ x, y, vx: Math.cos(a + rand(-.04, .04)) * 850, vy: Math.sin(a + rand(-.04, .04)) * 850, team: 0, dmg: 13, pen: 2, poise: .2, life: .6 }); Snd.play('rifle', .5, q.x); FX.muzzle(x, y, a, .5); } }
}
