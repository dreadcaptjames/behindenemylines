'use strict';
// Enemy behaviour: patrol, investigate noise, telegraph, fire in bursts, call for reinforcements.
let nextId = 0;
function spawn(type, x, y, o = {}) {
  const c = BOTS[type], S = { strider: { hp: 420, w: 34, h: 74, rider: 80 }, turret: { hp: 130, w: 24, h: 26 }, drone: { hp: 62, w: 24, h: 18, fly: true, home: [x, y] }, warden: { hp: 9000, w: 56, h: 96, gun: 700, boss: true, awake: false }, sentinel: { hp: 11000, w: 84, h: 74, boss: true, awake: false }, overseer: { hp: 13500, w: 90, h: 80, boss: true, awake: false, fly: true }, crawler: { hp: 34, w: 16, h: 12 }, pylon: { hp: 190, w: 18, h: 40, still: true } }[type] || { hp: c.hp, w: c.w, h: c.h };
  const e = Object.assign({ type, x, y, vx: 0, vy: 0, face: -1, phase: rand(), alert: 0, wind: 0, cd: rand(.4, 1.2), aimL: 0, stag: 0, flash: 0, recoil: 0, move: 0, step: 0, px: x }, S, o); e.max = e.hp; if (type === 'shield') e.shield = 280; game.enemies.push(e); return e;
}
function alertNear(x, y, r) { for (const e of game.enemies) if (!e.dead && !(e.alert > 0) && Math.hypot(e.x - x, e.y - y) < r) { e.alert = 3; e.lastX = x; e.heard = true; } }
const muzzleOf = e => e.type === 'strider' ? striderMuzzle(e) : e.type === 'warden' ? wardenMuzzle(e) : e.type === 'sentinel' ? sentinelMuzzle(e) : e.type === 'overseer' ? { x: e.x + Math.cos(worldAim(e)) * 34, y: e.y - 6 + Math.sin(e.aimL) * 34 } : e.type === 'turret' ? { x: e.x + Math.cos(e.aimL) * 23 * e.face, y: e.y - 18 + Math.sin(e.aimL) * 23 } : e.type === 'drone' ? { x: e.x + (3 + Math.cos(e.aimL) * 10) * e.face, y: e.y + 5 + Math.sin(e.aimL) * 10 } : botMuzzle(e);
const worldAim = e => e.face > 0 ? e.aimL : Math.PI - e.aimL;
function sees(e) {
  const p = game.p; if (p.dead > 0) return false; const dx = p.x - e.x, d = Math.abs(dx); if (d > 430 || Math.abs(p.y - e.y) > 260) return false; if (!(e.alert > 0) && Math.sign(dx) !== e.face && d > 60) return false; if (!(e.alert > 0) && d > (p.stance === 2 ? 150 : p.stance === 1 ? 240 : 330)) return false;
  return !game.world.ray(e.x, e.y - e.h * .8, p.x, p.y - p.h * .75);
}
function ledge(e, dir, depth) { const w = game.world, x = Math.floor((e.x + dir * (e.w / 2 + 8)) / T), y = Math.floor((e.y + 2) / T); for (let j = -1; j < depth; j++) if (w.solid(x, y + j) || w.standable(x, y + j)) return false; return true; }
function fireBot(e, c) {
  const m = muzzleOf(e), p = game.p, sp = .035 + (p.stance === 2 ? .05 : 0) + (Math.abs(p.vx) > 120 ? .03 : 0), a = worldAim(e) + rand(-sp, sp), rk = e.type === 'rocketeer'; e.recoil = 1; if (e.type === 'flamer') { for (let i = 0; i < 2; i++) { const q = a + rand(-.13, .13), v = rand(230, 320); game.shots.push({ x: m.x, y: m.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, team: 1, dmg: c.dmg, life: rand(.36, .52), flame: true }); } Light.add(m.x, m.y, 130, '255,140,50', 1); if (Math.random() < .5) Snd.play('jet', .6, e.x); return; } if (e.type === 'sniper') { if (!game.world.solidPx(m.x, m.y)) game.shots.push({ x: m.x, y: m.y, vx: Math.cos(worldAim(e)) * 980, vy: Math.sin(worldAim(e)) * 980, team: 1, dmg: c.dmg, life: 1 }); Snd.play('launcher', .7, e.x); FX.muzzle(m.x, m.y, a, 1.4); return; }
  if (game.world.solidPx(m.x, m.y)) return; game.shots.push({ x: m.x, y: m.y, vx: Math.cos(a) * (rk ? 235 : 350), vy: Math.sin(a) * (rk ? 235 : 350), team: 1, dmg: c.dmg, life: 2.4, rocket: rk }); FX.sparks(m.x, m.y, 2, a, 80, '#ff6a45'); Light.add(m.x, m.y, 70, '255,90,60', .9); Snd.play(rk ? 'rocket' : 'laser', .8, e.x);
}
function aimAt(e, dt, k = 6) { const p = game.p, m = muzzleOf(e), dx = Math.abs(p.x - e.x), a = clamp(Math.atan2(p.y - p.h * .55 - m.y, Math.max(20, dx - 14)), -1, 1); e.aimL = damp(e.aimL, a, k, dt); }
const STRIDER = { burst: 7, gap: .1, wind: .8, cd: 2, dmg: 13 }, TURRET = { burst: 4, gap: .14, wind: .55, cd: 1.6, dmg: 11 }, DRONE = { burst: 2, gap: .16, wind: .5, cd: 1.8, dmg: 9 };
function updateEnemies(dt) {
  const p = game.p;
  for (const e of game.enemies) {
    if (e.dead) continue; if (!e.boss && (Math.abs(e.x - p.x) > 900 || Math.abs(e.y - p.y) > 520)) continue; if (e.boss && !e.awake) continue;
    e.flash = Math.max(0, e.flash - dt * 6); e.recoil = damp(e.recoil, 0, 12, dt); e.stag = Math.max(0, e.stag - dt); e.cd -= dt; e.poise = Math.max(0, (e.poise || 0) - dt * .8); const was = e.alert; e.alert = Math.max(0, e.alert - dt);
    if (BOSSES[e.type]) { BOSSES[e.type].update(e, dt); continue; } if (e.still) continue; if (e.type === 'crawler') { updateCrawler(e, dt); continue; }
    const see = sees(e); e.see = see; if (see) { if (was <= 0 || e.heard) { if (!e.spotted) { e.mark = .7; Snd.play('alert', .7, e.x); alertNear(e.x, e.y, 170); } e.spotted = true; e.heard = false; } e.alert = 6; e.lastX = p.x; } e.mark = Math.max(0, (e.mark || 0) - dt);
    if (e.type === 'drone') { updateDrone(e, see, dt); continue; }
    if (e.type === 'turret') { gunner(e, TURRET, see, dt); if (see && !(e.wind > 0)) e.face = p.x < e.x ? -1 : 1; continue; }
    const c = BOTS[e.type] || STRIDER, spd = c.speed || 46; let want = 0; const dist = Math.abs(p.x - e.x), to = Math.sign((e.alert > 0 ? (see ? p.x : e.lastX) : e.x) - e.x) || e.face;
    if (e.stag > 0) want = 0;
    else if (c.melee) { want = berserk(e, see, to, dist, spd, dt); }
    else if (e.flare > 0) { e.flare -= dt; if (Math.random() < .5) FX.spark(e.x + e.face * 3, e.y - 62, rand(-30, 30), -rand(40, 120), '#ff5a3a', .5); Light.add(e.x, e.y - 60, 110, '255,60,40', .9); if (e.flare <= 0) { e.flare = 0; dropship(e.x); } }
    else if (e.alert > 0) {
      const R = c.range || 200; if (e.type === 'officer' && see && !e.called && game.world.outdoors(e.x, e.y - 30) && game.world.skyTop(e.x) >= e.y - 8 && game.dropCd <= 0) { e.called = true; e.flare = 2; e.wind = 0; game.toast('COMMISSAR CALLING A BOT DROP // STOP IT', 2.4); Snd.play('siren', 1, e.x); }
      else if (e.wind > 0 || e.shotsLeft > 0) want = 0; else if (!see) want = Math.abs(e.lastX - e.x) > 24 ? to * spd : 0; else want = dist > R ? to * spd : dist < R * .42 ? -to * spd * .7 : 0;
      if (!(e.wind > 0) && !(e.shotsLeft > 0)) e.face = to; gunner(e, c, see, dt); if (e.wind > 0 && e.crouch === undefined) e.crouch = 0; e.crouchT = e.type === 'trooper' && (e.wind > 0 || e.shotsLeft > 0) && hash(e.px) > .5 ? 1 : 0;
    } else { // patrol a short beat
      e.wait = (e.wait || 0) - dt; if (e.wait <= 0) { want = e.face * spd * .42; if (Math.abs(e.x + e.face * 20 - e.px) > (e.beat ?? 70) || ledge(e, e.face, 1) || e.wall === e.face) { e.wait = rand(.8, 2.2); e.face *= -1; want = 0; } } e.aimL = damp(e.aimL, .12, 4, dt); e.crouchT = 0;
    }
    e.crouch = damp(e.crouch || 0, e.crouchT || 0, 9, dt);
    if (want && e.ground && ledge(e, Math.sign(want), c.melee ? 12 : e.alert > 0 && e.type !== 'strider' ? 4 : 1)) want = 0;
    if (want && e.wall === Math.sign(want) && e.ground && ['trooper', 'officer', 'berserker', 'husk'].includes(e.type) && e.alert > 0) { e.vy = -330; e.ground = false; }
    e.move = damp(e.move, want, 7, dt); e.vx = e.stag > 0 ? damp(e.vx, 0, 6, dt) : e.move; e.vy = Math.min(620, e.vy + 930 * dt); const ox = e.x, air = !e.ground; game.world.move(e, dt);
    if (air && e.ground && e.fall > 260) { FX.dust(e.x, e.y, 8, 0); Snd.play('stomp', .6, e.x); }
    const big = e.w > 24, o = e.phase; e.phase += (e.x - ox) * e.face / (big ? (e.type === 'strider' ? 60 : 44) : 36); if (big && e.ground && Math.floor(e.phase * 2) !== Math.floor(o * 2)) { Snd.play('stomp', .45, e.x); FX.dust(e.x, e.y, 2, 0); if (dist < 260) cam.shake = Math.max(cam.shake, .8); }
    if (e.y > game.world.h * T + 50) killEnemy(e);
  }
  game.enemies = game.enemies.filter(e => !e.dead);
}
function gunner(e, c, see, dt) {
  if (e.stag > 0) return; aimAt(e, dt, e.type === 'sniper' && e.wind > 0 ? (e.wind < .28 ? 0 : 7) : e.wind > 0 ? 2.2 : e.shotsLeft > 0 ? 1.1 : 7);
  if (e.shotsLeft > 0) { e.shotT -= dt; if (e.shotT <= 0) { fireBot(e, c); e.shotT = c.gap; if (--e.shotsLeft === 0) e.cd = c.cd * rand(.8, 1.25); } }
  else if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.wind = 0; e.shotsLeft = c.burst; e.shotT = 0; } }
  else if (see && e.cd <= 0) { const n = game.enemies.filter(q => q.wind > 0 || q.shotsLeft > 0).length; if (n < 3) { e.wind = c.wind; } else e.cd = .3; } // only a few may fire together
}
function berserk(e, see, to, dist, spd, dt) {
  const p = game.p; if (!(e.alert > 0)) { e.wait = (e.wait || 0) - dt; if (e.wait > 0) return 0; if (Math.abs(e.x + e.face * 20 - e.px) > (e.beat ?? 60) || ledge(e, e.face, 1) || e.wall === e.face) { e.wait = 1.4; e.face *= -1; return 0; } return e.face * spd * .3; }
  if (Math.random() < dt * 5) Snd.play(e.type === 'husk' ? 'husk' : 'saw', .6, e.x);
  if (e.swing > 0) { const o = e.swing; e.swing -= dt * 1.9; if (o > .5 && e.swing <= .5) { if (Math.abs(p.x - e.x - e.face * 22) < 34 && Math.abs(p.y - e.y) < 46 && damagePlayer(BOTS[e.type].dmg, e.face)) FX.sparks(p.x, p.y - 24, 12, -1.5, 200); } return e.swing > .5 ? e.face * spd * 1.25 : 0; }
  e.face = to; if (see && dist < (e.type === 'husk' ? 42 : 48) && Math.abs(p.y - e.y) < 50 && e.cd <= 0) { e.swing = 1; e.cd = .95; Snd.play(e.type === 'husk' ? 'husk' : 'saw', 1, e.x); return 0; } return Math.abs((see ? p.x : e.lastX) - e.x) > 20 ? to * spd : 0;
}
function updateDrone(e, see, dt) {
  const p = game.p, tx = e.alert > 0 ? p.x - Math.sign(p.x - e.x || 1) * 120 : e.home[0] + Math.sin(game.t * .5 + e.px) * 50, ty = (e.alert > 0 ? p.y - 105 : e.home[1]) + Math.sin(game.t * 2 + e.px) * 9;
  e.vx = damp(e.vx, clamp((tx - e.x) * 1.6, -95, 95) * (e.stag > 0 ? .2 : 1), 2.5, dt); e.vy = damp(e.vy, clamp((ty - e.y) * 1.8, -80, 80) + (e.stag > 0 ? 60 : 0), 3, dt);
  for (const o of game.enemies) if (o !== e && o.type === 'drone' && Math.hypot(o.x - e.x, o.y - e.y) < 46) e.vx += Math.sign(e.x - o.x || 1) * 160 * dt;
  const w = game.world; if (!w.solidPx(e.x + e.vx * dt + Math.sign(e.vx) * 14, e.y)) e.x += e.vx * dt; if (!w.solidPx(e.x, e.y + e.vy * dt + Math.sign(e.vy) * 12)) e.y += e.vy * dt; e.face = (e.alert > 0 ? p.x < e.x : e.vx < 0) ? -1 : 1; gunner(e, DRONE, see, dt); Light.add(e.x, e.y + 8, 46, '110,190,255', .5);
}
function dropship(x, units = ['trooper', 'trooper', 'berserker']) { game.dropCd = 45; game.ships.push({ x: x + 640, tx: x, y: game.world.skyTop(x) - 175, t: 0, st: 0, units: [...units] }); game.toast('AUTOMATON DROPSHIP INBOUND', 2.4); Snd.play('siren'); }
function updateShips(dt) {
  game.dropCd = Math.max(0, game.dropCd - dt); for (const s of game.ships) { s.t += dt; if (s.st === 0) { s.x = damp(s.x, s.tx, 1.5, dt); if (Math.abs(s.x - s.tx) < 14) { s.st = 1; s.d = .4; } } else if (s.st === 1) { s.d -= dt; if (s.d <= 0) { s.d = .45; const u = s.units.shift(); if (u) { const e = spawn(u, s.x + rand(-34, 34), s.y + 60, { alert: 8, lastX: game.p.x, spotted: true, drop: true }); e.vy = 60; } else s.st = 2; } } else { s.x -= dt * (60 + (s.v = (s.v || 0) + dt * 260)); s.y -= dt * 40; if (s.x < cam.x - 300) s.done = true; } Light.add(s.x, s.y + 24, 150, '255,70,45', .7); } game.ships = game.ships.filter(s => !s.done);
}
function drawShip(g, s) {
  g.save(); g.translate(Math.round(s.x), Math.round(s.y + Math.sin(s.t * 2) * 3)); const C = BC; for (const x of [-62, 62]) { poly(g, 'rgba(255,120,60,.75)', x - 9, 14, x + 9, 14, x, 30 + rand(12)); poly(g, C.d, x - 15, -12, x + 15, -12, x + 12, 15, x - 12, 15); poly(g, C.l, x - 15, -12, x + 15, -12, x + 14, -9, x - 14, -9); }
  poly(g, C.d, -78, -6, -40, -26, 46, -26, 82, -4, 50, 12, -50, 12); poly(g, C.m, -70, -7, -38, -22, 44, -22, 74, -5, 46, 6, -46, 6); poly(g, C.l, -38, -22, 44, -22, 50, -19, -44, -19); box(g, C.red, -20, -14, 40, 9); box(g, C.d, -28, 10, 56, 12); box(g, C.glow, -76, -4, 6, 3); box(g, '#ffb060', -24, 19, 48, 2); g.restore();
}

// ---------------------------------------------------------------- Warden
// Pattern: face it down, dodge, then get behind while it is slow to turn.
function updateWarden(e, dt) {
  const p = game.p, w = game.world, dx = p.x - e.x, dist = Math.abs(dx), rage = e.hp < e.max * .5; if (rage && !e.rage) { e.rage = true; e.stag = 1.3; e.act = 'idle'; explodeFx(e.x, e.y - 90, 50); say([['warden', 'WARDEN', 'Core breach detected. Restraint protocols released.']], true); }
  for (const [f, u] of [[.7, ['trooper', 'trooper']], [.36, ['berserker', 'trooper']]]) if (e.hp < e.max * f && !(e.calls ||= {})[f]) { e.calls[f] = true; dropship(clamp(p.x, e.l + 90, e.r - 90), u); }
  e.raise = damp(e.raise || 0, e.act === 'slam' && e.actT > 0 ? 1 : 0, e.act === 'slam' ? 8 : 5, dt); e.slam = damp(e.slam || 0, e.act === 'slam' && e.actT <= 0 ? 1 : 0, 26, dt); e.crouch = damp(e.crouch || 0, e.stag > 0 ? .8 : e.act === 'charge' && e.wind > 0 ? .6 : 0, 8, dt); e.lean = damp(e.lean || 0, e.act === 'charge' ? .3 : e.stag > 0 ? .25 : 0, 7, dt);
  let want = 0; const spd = rage ? 1.3 : 1;
  if (Math.random() < dt * (rage ? 16 : 5)) FX.smoke(e.x - e.face * 28, e.y - 100, 1, 12, rage ? '120,70,40' : '70,70,72'); Light.add(e.x - e.face * 30, e.y - 66, 90, '255,110,50', .7);
  if (e.stag > 0) { if (Math.random() < .3) FX.sparks(e.x + rand(-30, 30), e.y - rand(20, 90), 2, -1.5, 160); }
  else if (!e.act || e.act === 'idle') {
    if (Math.sign(dx) !== e.face) { e.turn = (e.turn || 0) + dt * spd; if (e.turn > .95) { e.face *= -1; e.turn = 0; } } else { e.turn = 0; want = dist > 150 ? e.face * 46 * spd : 0; } aimAt(e, dt, 4); e.actT = (e.actT ?? 1) - dt * spd;
    if (e.actT <= 0 && Math.sign(dx) === e.face) { const o = dist < 105 ? ['slam', 'slam', 'charge'] : e.gun > 0 ? ['cannon', 'sweep', 'charge'] : ['charge', 'charge', 'slam']; let a = pick(o); if (a === e.lastAct) a = pick(o); e.lastAct = e.act = a; if (a === 'cannon' || a === 'sweep') { e.wind = .8 / spd; e.shotsLeft = a === 'sweep' ? 16 : 9; e.sweep = a === 'sweep'; } else if (a === 'charge') { e.wind = .85 / spd; e.actT = 1.7; Snd.play('charge', 1, e.x); } else { e.actT = .72 / spd; Snd.play('charge', .6, e.x); } }
  } else if (e.act === 'cannon' || e.act === 'sweep') {
    if (e.wind > 0) { e.wind -= dt; e.sweep ? e.aimL = damp(e.aimL, -.32, 6, dt) : aimAt(e, dt, 4); if (e.wind <= 0) { e.wind = 0; e.shotT = 0; } }
    else { if (e.sweep) e.aimL += dt * .42 * spd; e.shotT -= dt; if (e.shotT <= 0) { e.shotT = e.sweep ? .085 : .15; const m = wardenMuzzle(e), a = worldAim(e) + rand(-.025, .025); game.shots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, team: 1, dmg: 14, life: 2 }); e.recoil = 1; Snd.play('laser', 1.2, e.x); Snd.play('stomp', .5, e.x); Light.add(m.x, m.y, 100, '255,110,60', 1); if (--e.shotsLeft <= 0) { e.act = 'idle'; e.actT = 1.1; } } }
  } else if (e.act === 'charge') {
    if (e.wind > 0) { e.wind -= dt; FX.dust(e.x - e.face * 16, e.y, 1, -e.face); if (e.wind <= 0) e.wind = 0; }
    else { want = e.face * 285 * spd; e.actT -= dt; if (dist < 46 && Math.abs(p.y - e.y) < 88) damagePlayer(34, e.face); const hitWall = e.x < e.l + 34 || e.x > e.r - 34; if (hitWall || e.actT <= 0) { e.act = 'idle'; e.actT = .9; if (hitWall) { e.stag = 1.9; cam.shake = 9; Snd.play('boom', .9, e.x); FX.dust(e.x, e.y, 20, 0); e.move = 0; } } }
  } else if (e.act === 'slam') {
    const o = e.actT; e.actT -= dt; if (o > 0 && e.actT <= 0) { const x = e.x + e.face * 44; cam.shake = 9; Snd.play('boom', .9, x); FX.dust(x, e.y, 18, 0); FX.sparks(x, e.y - 4, 12, -1.5, 240); if (Math.abs(p.x - x) < 48 && p.y > e.y - 60) damagePlayer(38, e.face); for (const d of [-1, 1]) game.waves.push({ x, y: e.y, d, life: 1.25 }); } if (e.actT < -.75) { e.act = 'idle'; e.actT = .55; }
  }
  e.move = damp(e.move, want, e.act === 'charge' ? 6 : 4, dt); e.vx = e.move; e.vy = Math.min(600, e.vy + 930 * dt); const ox = e.x, o = e.phase; w.move(e, dt); e.x = clamp(e.x, e.l + 28, e.r - 28); e.phase += (e.x - ox) * e.face / 84; if (Math.floor(e.phase * 2) !== Math.floor(o * 2)) { Snd.play('stomp', 1, e.x); FX.dust(e.x, e.y, 6, 0); cam.shake = Math.max(cam.shake, 2.4); }
}
function updateWaves(dt) { const p = game.p; for (const v of game.waves) { v.life -= dt; v.x += v.d * 250 * dt; if (Math.random() < .8) { FX.dust(v.x, v.y, 1, v.d); FX.spark(v.x, v.y - 3, v.d * 50, -rand(60, 170), '#ff9a40', .3); } Light.add(v.x, v.y - 6, 60, '255,130,60', .7); if (Math.abs(p.x - v.x) < 13 && p.y > v.y - 14) damagePlayer(20, v.d); if (game.world.solidPx(v.x + v.d * 8, v.y - 8)) v.life = 0; } game.waves = game.waves.filter(v => v.life > 0); }
function drawEnemy(g, e) {
  Light.add(e.x, e.y - e.h * .55, e.boss ? 150 : 74, '215,205,200', .5); // keeps silhouettes clear in tinted rooms
  const o = { flash: e.flash, rim: mix(ZONES[zonePx(e.x, e.y - 20)].plate[3], '#ffffff', .25) }, y = e.y + e.step + 1; if ((e.boss && !e.awake) || e.x < cam.x - 90 || e.x > cam.x + W + 90 || e.y < cam.y - 20 || e.y - 110 > cam.y + H) return;
  if (BOSSES[e.type]) BOSSES[e.type].draw(g, e, y, o); else if (e.type === 'crawler') drawActor(g, e.x, y, e.face, 64, q => drawCrawler(q, e), o); else if (e.type === 'pylon') drawActor(g, e.x, y, 1, 96, q => drawPylon(q, e), o); else if (e.type === 'husk') drawActor(g, e.x, y, e.face, 128, q => drawHusk(q, e), o); else if (e.type === 'strider') drawActor(g, e.x, y, e.face, 160, q => drawStrider(q, e), o); else if (e.type === 'turret') drawActor(g, e.x, y, e.face, 96, q => drawTurret(q, e), o); else if (e.type === 'drone') drawActor(g, e.x, e.y, e.face, 80, q => drawDrone(q, e), o); else drawActor(g, e.x, y, e.face, 128, q => drawBot(q, e), o);
}
