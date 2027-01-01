'use strict';
// Player: weighty movement, dive-to-prone, magazines and stims.
const GUNS = {
  liberator: { name: 'AR-23 LIBERATOR', mag: 30, mags: 7, rate: .094, dmg: 21, pen: 1, spread: .022, kick: .55, reload: 1.35, snd: 'rifle', pellets: 1, speed: 900, auto: true, poise: .34 },
  breaker: { name: 'SG-225 BREAKER', mag: 13, mags: 6, rate: .2, dmg: 13, pen: 1, spread: .1, kick: 1.1, reload: 1.6, snd: 'shotgun', pellets: 8, speed: 820, auto: true, poise: .3, life: .3 },
  scorcher: { name: 'PLAS-1 SCORCHER', mag: 14, mags: 5, rate: .26, dmg: 46, pen: 2, spread: .012, kick: .9, reload: 1.7, snd: 'plasma', pellets: 1, speed: 560, auto: true, poise: 1.1, plasma: true },
  eat: { name: 'EAT-17 ANTI-TANK', mag: 1, mags: 0, rate: 1, dmg: 520, pen: 4, spread: 0, kick: 2.6, reload: 0, snd: 'launcher', pellets: 1, speed: 620, rocket: true, poise: 9 }
};
const MOVE = { run: 152, aim: 104, crouch: 66, prone: 34, accel: 1150, brake: 1500, air: 720, jump: 338, grav: 930, jet: 330 };
function newPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, w: 14, h: 42, face: 1, ground: false, step: 0, aim: 0, hp: maxHp(), max: maxHp(), stam: 100, stims: 2, nades: 3, jet: false, jetUsed: 0,
    guns: ['liberator'], cur: 0, ammo: { liberator: 30, breaker: 13, scorcher: 14, eat: 1 }, mags: { liberator: 6, breaker: 4, scorcher: 4, eat: 0 }, held: 'liberator', cd: 0, reload: 0, reloadMax: 1, bloom: 0, recoil: 0,
    stance: 0, dive: 0, inv: 0, coyote: 0, buffer: 0, drop: 0, ladder: false, climbPhase: 0, stimT: 0, healT: 0, phase: 0, flash: 0, land: 0, hurtT: 0, dead: 0, holster: 0, ball: null,
    pose: { hx: 0, hy: -20, lean: .06, ff: [5, 0, 0], fb: [-5, 0, 0], climb: 0 } };
}
const stanceH = p => p.dive > 0 || p.stance === 2 ? 15 : p.stance === 1 ? 29 : 42;
function setStance(p, s) {
  const h = s === 2 ? 15 : s === 1 ? 29 : 42; if (h > p.h && !game.world.boxFree(p.x, p.y - .1, p.w, h)) return false;
  p.stance = s; p.h = h; return true;
}
const curGun = p => GUNS[p.guns[p.cur]];

function updatePlayer(p, dt) {
  const w = game.world, I = Input, strat = game.strat.open;
  for (const k of ['cd', 'inv', 'coyote', 'buffer', 'drop', 'flash', 'land', 'hurtT']) p[k] = Math.max(0, p[k] - dt);
  p.recoil = damp(p.recoil, 0, 13, dt); p.bloom = damp(p.bloom, 0, 5, dt);
  if (p.dead > 0) { p.vx = damp(p.vx, 0, 3, dt); p.vy = Math.min(700, p.vy + MOVE.grav * dt); w.move(p, dt, { noStep: true }); p.stance = 2; p.h = 15; heroPose(p, dt); return; }
  // --- aiming
  const mz = heroSolve(p).sh, ox = p.x + mz[0] * p.face, oy = p.y + mz[1];
  const stick = I.device === 'pad' ? I.padAim : I.device === 'touch' && (I.touchAim || I.throwAim !== null) ? I.touchAim?.a ?? I.throwAim : null;
  if (stick !== null) p.aim = (settings.assist && !p.ball && assistAim(ox, oy, stick, .17, .65)) || stick;
  else if (I.mouseAim()) p.aim = Math.atan2(I.mouse.y + cam.y - oy, I.mouse.x + cam.x - ox);
  else { const f = p.face > 0 ? 0 : Math.PI, lift = p.ball ? .6 : I.down('up') && !p.ladder ? .8 : 0, to = (!lift && (settings.assist || I.device === 'keys') && assistAim(ox, oy, f, 1.1, 1)) || (p.face > 0 ? -lift : Math.PI + lift); p.aim += angDiff(to, p.aim) * (1 - Math.exp(-14 * dt)); }
  const freeAim = stick !== null || I.mouseAim();
  const mv = strat ? 0 : (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0);
  if (p.dive <= 0 && !p.ladder) { if (freeAim) p.face = Math.cos(p.aim) < 0 ? -1 : 1; else if (mv) { if (mv !== p.face) p.aim = mv > 0 ? 0 : Math.PI; p.face = mv; } }
  else if (p.dive > 0) { p.face = p.diveDir; if (Math.cos(p.aim) * p.face < 0) p.aim = p.face > 0 ? 0 : Math.PI; }
  if (p.stance === 2 && p.dive <= 0 && p.ground) { const l = Math.atan2(Math.sin(p.aim), Math.abs(Math.cos(p.aim))), c = clamp(l, -.85, .2); p.aim = p.face > 0 ? c : Math.PI - c; }
  const firing = (I.down('fire') || I.tap('fire')) && !strat;
  // --- ladder
  const tx = Math.floor(p.x / T), onL = w.get(tx, Math.floor((p.y - 8) / T)) === LADDER, underL = w.get(tx, Math.floor((p.y + 2) / T)) === LADDER;
  if (!strat && !p.ladder && p.dive <= 0 && ((I.down('up') && onL) || (I.down('down') && underL && p.ground))) { p.ladder = true; setStance(p, 0); p.vx = 0; if (!onL) p.y += 4; }
  if (p.ladder) {
    p.x = damp(p.x, tx * T + 8, 20, dt); const c = strat ? 0 : (I.down('down') ? 1 : 0) - (I.down('up') ? 1 : 0); const ny = p.y + c * 104 * dt;
    if (c > 0 && w.solidPx(p.x, ny)) { p.ladder = false; p.y = Math.floor(ny / T) * T; } else p.y = ny;
    p.climbPhase += Math.abs(c) * dt * 11; p.vx = 0; p.vy = 0; p.ground = false; p.jetUsed = 0; if (c && Math.floor(p.climbPhase / Math.PI) !== Math.floor((p.climbPhase - dt * 11) / Math.PI)) Snd.play('step', .8);
    if (w.get(tx, Math.floor((p.y - 6) / T)) !== LADDER && c < 0) { p.ladder = false; p.y = Math.ceil((p.y - 6) / T) * T; p.ground = true; }
    if (!onL && !underL) p.ladder = false;
    if (I.tap('jump')) { p.ladder = false; p.vy = mv ? -230 : 0; p.vx = mv * 150; p.coyote = 0; Snd.play('jump'); }
    heroPose(p, dt); return;
  }
  // --- dive: brief protection at launch, then you land prone
  if (I.tap('dive') && !strat && p.dive <= 0 && p.stam >= 30 && p.stimT <= 0) {
    p.stam -= 30; p.diveDir = mv || p.face; p.face = p.diveDir; p.dive = .62; p.inv = Math.max(p.inv, .3); p.vx = p.diveDir * 290; p.vy = p.ground ? -178 : Math.min(p.vy, -70); p.ground = false; p.stance = 2; p.h = 15; p.y -= 8; if (!w.boxFree(p.x, p.y, p.w, p.h)) p.y += 8;
    p.reload = 0; Snd.play('dive'); FX.dust(p.x, p.y + 6, 9, -p.diveDir);
  }
  if (p.dive > 0) {
    p.dive -= dt; p.vx = damp(p.vx, p.ground ? 0 : p.diveDir * 250, p.ground ? 7 : 2, dt); if (p.ground && p.dive < .4) { if (p.dive > .1) FX.dust(p.x, p.y, 7, -p.diveDir); p.dive = Math.min(p.dive, .1); }
    if (p.dive <= 0) { p.proneT = .12; }
  } else {
    // --- stance
    if (p.ground && !strat) {
      if (I.tap('prone')) setStance(p, p.stance === 2 ? 0 : 2);
      else if (I.down('down') && !I.down('jump')) { if (p.stance === 0) setStance(p, 1); }
      else if (p.stance === 1) setStance(p, 0);
      else if (p.stance === 2 && (I.tap('up') || (p.proneT !== undefined && (p.proneT -= dt) < 0 && mv && I.down(mv > 0 ? 'right' : 'left')))) { if (setStance(p, 0) || setStance(p, 1)) p.proneT = undefined; }
    } else if (!p.ground && p.stance && p.dive <= 0) setStance(p, 0);
    const slow = p.stimT > 0 || p.reload > 0, back = mv && mv !== p.face, max = p.stance === 2 ? MOVE.prone : p.stance === 1 ? MOVE.crouch : firing || back || slow ? MOVE.aim : MOVE.run;
    const acc = p.ground ? (mv && Math.sign(p.vx) !== -mv ? MOVE.accel : MOVE.brake) : MOVE.air, target = mv * max;
    p.lockT = Math.max(0, (p.lockT || 0) - dt); if (p.lockT <= 0) p.vx += clamp(target - p.vx, -acc * dt, acc * dt);
    // --- jump: buffered, forgiving at ledges, height follows how long you hold
    if (I.tap('jump') && !strat) p.buffer = .12; if (p.ground) { p.coyote = .1; p.jetUsed = 0; }
    // --- magnetic grips: cling, slide slowly, kick off
    p.cling = game.flags.grip && !p.ground && mv && p.wallSide === mv && p.vy > -60 && w.solidPx(p.x + mv * (p.w / 2 + 3), p.y - 20) ? mv : 0; if (p.cling) { p.vy = Math.min(p.vy, 58); p.gripT = .12; p.gripSide = mv; p.jetUsed = 0; if (Math.random() < .3) FX.sparks(p.x + mv * 7, p.y - 24, 1, -1.5, 70, '#d9a8ff'); } p.gripT = Math.max(0, (p.gripT || 0) - dt);
    if (p.buffer > 0) {
      if (I.down('down') && p.ground && w.standable(tx, Math.floor((p.y + 2) / T))) { p.drop = .2; p.buffer = 0; p.ground = false; p.y += 2; }
      else if (p.coyote > 0 && (p.stance < 2 || setStance(p, 0))) { setStance(p, 0); p.vy = -MOVE.jump; p.buffer = p.coyote = 0; p.jumpHeld = true; p.ground = false; Snd.play('jump'); FX.dust(p.x, p.y, 5, 0); }
      else if (p.gripT > 0) { p.vy = -MOVE.jump * .98; p.vx = -p.gripSide * 185; p.lockT = .13; p.gripT = 0; p.buffer = 0; p.jumpHeld = true; Snd.play('jump'); Snd.play('clink', .5); FX.dust(p.x + p.gripSide * 7, p.y - 10, 6, -p.gripSide); }
      else if (p.jet && p.jetUsed < (game.flags.jet2 ? 2 : 1)) { p.vy = -MOVE.jet; p.jetUsed++; p.buffer = 0; p.jetT = .32; p.jumpHeld = false; Snd.play('jet'); cam.shake = Math.max(cam.shake, 2); }
    }
    if (p.jumpHeld && !I.down('jump') && p.vy < -120) { p.vy = -120; p.jumpHeld = false; } if (p.vy > 0) p.jumpHeld = false;
    p.stam = Math.min(100, p.stam + (p.stance ? 34 : 24) * dt);
  }
  if (p.jetT > 0) { p.jetT -= dt; FX.jet(p.x - p.face * 9, p.y - 18); Light.add(p.x, p.y - 8, 90, '255,190,90', .9); }
  p.vy = Math.min(620, p.vy + MOVE.grav * dt * (p.vy > 0 ? 1.12 : 1)); const px = p.x, pg = p.ground; w.move(p, dt, { drop: p.drop > 0 }); p.wallSide = p.wall;
  if (p.ground && !pg && p.fall > 130) { p.land = clamp(p.fall / 620, .2, 1); Snd.play('land', p.land); FX.dust(p.x, p.y, Math.round(p.land * 9), 0); cam.shake = Math.max(cam.shake, p.land * 2.4); }
  const dist = (p.x - px) * p.face; const old = p.phase; p.phase += dist / (p.stance === 2 ? 16 : strideOf(Math.abs(p.vx))); p.push = damp(p.push || 0, clamp((p.vx - (p.lastVx || 0)) / dt / 1300, -1, 1) * p.face, 9, dt); p.lastVx = p.vx; p.shotAgo = (p.shotAgo ?? 9) + dt;
  if (p.ground && p.stance < 2 && Math.floor(p.phase * 2) !== Math.floor(old * 2) && Math.abs(p.vx) > 40) { Snd.play('step'); if (Math.abs(p.vx) > 120) FX.dust(p.x - p.face * 5, p.y, 2, -p.face); }
  if (p.y > w.h * T + 60) damagePlayer(999, 0);
  // --- weapons
  const gun = curGun(p), key = p.guns[p.cur]; p.held = p.ball ? 'ball' : key; const loose = !p.ball && p.reload <= 0 && p.ground && p.stance === 0 && !firing && p.shotAgo > (freeAim ? 1.1 : .5), sprint = clamp((Math.abs(p.vx) - 110) / 42, 0, 1); p.holster = damp(p.holster, strat || p.dive > .1 ? .55 : loose ? sprint * (freeAim ? .3 : .5) : 0, firing ? 30 : 9, dt); // the rifle drops to a carry when running and not shooting
  if (!strat) {
    for (const [a, i] of [['w1', 0], ['w2', 1], ['w3', 2], ['w4', 3]]) if (I.tap(a) && p.guns[i] && i !== p.cur) switchGun(p, i);
    if (I.tap('swap') && p.guns.length > 1) switchGun(p, (p.cur + 1) % p.guns.length);
    if (I.tap('stim')) useStim(p);
    if (I.tap('grenade') && p.stimT <= 0) { if (p.nades > 0) { p.nades--; throwGrenade(p); } else game.toast('NO GRENADES'); }
    if (I.tap('reload') && !p.ball) startReload(p);
    if (p.ball) { if (I.device === 'touch' ? I.throwAim !== null : I.tap('fire')) throwBall(p); I.throwAim = null; }
    else if (firing && p.cd <= 0 && p.reload <= 0 && p.stimT <= 0 && (gun.auto || I.tap('fire'))) {
      if (p.ammo[key] > 0) fireGun(p, gun, key); else if (!startReload(p)) { p.cd = .25; Snd.play('empty'); }
    }
  }
  if (p.reload > 0) { p.reload -= dt; const r = 1 - p.reload / p.reloadMax; if (r > .2 && !p.magOut) { p.magOut = true; Snd.play('magout'); FX.casing(p.x + p.face * 8, p.y - 26, p.face, 'mag'); } if (p.reload <= 0) { p.ammo[key] = gun.mag; p.mags[key]--; Snd.play('magin'); } }
  if (p.stimT > 0) { p.stimT -= dt; if (p.stimT <= 0) { p.healT = 1.6; Snd.play('stim'); } }
  if (p.healT > 0) { p.healT -= dt; p.hp = Math.min(p.max, p.hp + 62 * dt); if (Math.random() < .4) FX.spark(p.x + rand(-8, 8), p.y - rand(40), 0, -30, '#7ff5c8', .5); }
  heroPose(p, dt);
}
function switchGun(p, i) { p.cur = i; p.reload = 0; p.cd = .22; p.holster = 1; Snd.play('magout', .7); }
function startReload(p) {
  const k = p.guns[p.cur], g = GUNS[k]; if (p.reload > 0 || p.ammo[k] >= g.mag || !g.reload) return false; if (p.mags[k] <= 0) { game.toast('NO MAGAZINES // FIND AMMO OR CALL A RESUPPLY'); return false; }
  p.reload = p.reloadMax = g.reload * (p.stance === 2 ? 1.12 : 1); p.magOut = false; return true;
}
function useStim(p) { if (p.stimT > 0 || p.healT > 0) return; if (p.hp >= p.max) return game.toast('VITALS ALREADY AT FULL'); if (p.stims <= 0) return game.toast('NO STIMS'); p.stims--; p.stimT = .55; p.reload = 0; }
function fireGun(p, gun, key) {
  p.shotAgo = 0; p.holster = 0; p.ammo[key]--; p.cd = gun.rate; const m = heroMuzzle(p), steady = p.stance === 2 ? .3 : p.stance === 1 ? .6 : 1, move = Math.abs(p.vx) > 40 ? 1.7 : 1, sp = (gun.spread + p.bloom * .05) * steady * move;
  const s = heroSolve(p).sh; if (game.world.ray(p.x + s[0] * p.face, p.y + s[1], m.x, m.y)) { m.x = p.x + s[0] * p.face; m.y = p.y + s[1]; }
  for (let i = 0; i < gun.pellets; i++) { const a = p.aim + (gun.pellets > 1 ? rand(-gun.spread, gun.spread) : rand(-sp, sp)); game.shots.push({ x: m.x, y: m.y, vx: Math.cos(a) * gun.speed, vy: Math.sin(a) * gun.speed, team: 0, dmg: gun.dmg, pen: gun.pen, poise: gun.poise, life: gun.life || .9, rocket: gun.rocket, plasma: gun.plasma }); }
  p.bloom = Math.min(1.6, p.bloom + gun.kick * .45 * steady); p.recoil = Math.min(1.5, p.recoil + gun.kick); p.flash = .05; Input.rumble(gun.kick > 1 ? .5 : 0, Math.min(1, gun.kick * .4), 60); cam.shake = Math.max(cam.shake, gun.kick * 1.5); cam.kick = -p.face * gun.kick * 1.4;
  if (gun.kick > 1) p.vx -= Math.cos(p.aim) * gun.kick * (p.ground ? 26 : 52); Snd.play(gun.snd); FX.muzzle(m.x, m.y, p.aim, gun.kick); if (!gun.rocket) FX.casing(p.x + p.face * 5, p.y - 30, p.face); alertNear(p.x, p.y, 330);
  if (key === 'eat') { p.guns.splice(p.cur, 1); p.cur = 0; FX.smoke(p.x - Math.cos(p.aim) * 22, m.y, 12, 40); }
}
function damagePlayer(n, from, o = {}) {
  const p = game.p; if (p.dead > 0 || game.state !== 'play' || game.god || (p.inv > 0 && n < 900)) return false;
  p.hp -= n * (game.flags.armor ? .75 : 1); p.hurtT = .3; p.inv = .1; cam.shake = Math.max(cam.shake, 3 + n * .1); game.vignette = 1; Input.rumble(.7, .4, 140 + Math.min(200, n * 4)); Snd.play('hurt'); FX.blood(p.x, p.y - p.h * .6, from); if (from) { p.vx += from * Math.min(140, n * 4); }
  if (n >= 24 && o.knock !== false && p.dive <= 0) p.vy = Math.min(p.vy, -120); p.stimT = 0;
  if (p.hp <= 0) { p.hp = 0; p.dead = 2.6; p.ball = null; game.strat.open = false; p.ladder = false; p.dive = 0; p.vy = -190; p.vx = (from || -p.face) * 120; game.deaths++; Snd.play('boom', .5); } return true;
}
// The pose is a set of targets per state; easing between them is what sells the weight.
function heroPose(p, dt) {
  const s = p.pose, t = game.t, sp = Math.abs(p.vx), dir = Math.sign(p.vx) === p.face ? 1 : -1; let hx = 0, hy = -21.4 + Math.sin(t * 1.9) * .3, lean = .05 + Math.sin(t * 1.9 - .6) * .012, twist = 0, moving = false, ff = [6, 0, 0], fb = [-5, 0, 0], k = 17, fk = 20;
  if (p.ground && sp <= 12 && p.stance === 0) hx = Math.sin(t * .55) * .7; // weight drifts from one leg to the other
  if (p.dead > 0) { hy = -4; lean = -1.5; ff = [14, -1, 0]; fb = [17, 0, .4]; k = 9; }
  else if (p.ladder) { const c = Math.sin(p.climbPhase), q = c * Math.abs(c) ** .35; hx = -2.4; hy = -19.6 - Math.abs(Math.cos(p.climbPhase)) * 1.4; lean = .1; twist = c * .8; ff = [6.4, -6 - q * 5.4, -.1 + Math.max(0, -q) * .35]; fb = [6.4, -6 + q * 5.4, -.1 + Math.max(0, q) * .35]; k = 24; fk = 30; }
  else if (p.dive > 0 && !p.ground) { const u = clamp((.62 - p.dive) / .5, 0, 1); hy = -10; lean = lerp(1.05, 1.62, u); ff = [-14, -6 + u * 4, 1]; fb = [-19, -11 + u * 7, 1.1]; k = 26; fk = 26; }
  else if (p.stance === 2) { const c = sp > 5 ? Math.sin(p.phase * Math.PI * 2) * 3 : 0; hx = -4; hy = -5; lean = 1.42 - clamp(-Math.sin(p.aim), 0, .7) * .35; ff = [-20 + c, 0, 1.2]; fb = [-23 - c, 0, 1.2]; k = 15; }
  else if (p.cling) { hy = -19; lean = -.12; hx = 1; ff = [8, -10, -.5]; fb = [7, -2, -.6]; k = 24; }
  else if (!p.ground) { const v = p.vy; const w = clamp(sp / 150, 0, 1) * (dir > 0 ? 1 : .4), fall = clamp((v + 200) / 420, 0, 1), up = Math.sin(t * 7) * .6 * fall; hy = -21.4; lean = lerp(.1 + .16 * w, .02, fall); twist = .8 * (1 - fall * .5); k = 13; fk = 12; ff = [lerp(6 + 3 * w, 7 + 2 * w, fall), lerp(-11, -1.5, fall) + up, lerp(.3, -.22, fall)]; fb = [lerp(-5 - 7 * w, -6 - 3 * w, fall), lerp(-6, -3.5, fall) - up, lerp(.95, .45, fall)]; // drive knee up, trailing leg long, then both reach for the ground
    if (p.jetT > 0) { ff = [3, -4, .5]; fb = [-6, -2, .7]; lean = .26; } }
  else if (sp > 10) { const low = p.stance === 1, g = gait(p.phase, sp, low); moving = true; ff = g.ff; fb = g.fb; twist = g.twist; hy = (low ? -14.4 : lerp(-21, -20.6, g.run)) + g.rise; hx = dir * (.6 * g.run + g.surge); lean = (low ? .4 : .04) + g.lean * dir; k = 30; }
  else if (p.stance === 1) { hy = -12.5; lean = .32; ff = [8, 0, 0]; fb = [-6, 0, .5]; }
  if (p.land > 0 && p.ground && p.stance < 2) { hy += Math.sin(Math.min(1, p.land * 1.3) * Math.PI * .5) * 8 * p.land; lean += p.land * .28; } if (p.hurtT > 0 && p.dead <= 0) lean -= .3 * p.hurtT / .3; lean -= p.recoil * .035; if (p.stimT > 0) lean += .2;
  if (p.ground && p.stance < 2 && p.dead <= 0) lean += (p.push || 0) * .17; // lean into a start, sit back into a stop
  s.go = damp(s.go || 0, moving ? 1 : 0, moving ? 15 : 11, dt); if (moving) fk = lerp(18, 130, s.go); else if (p.ground && p.stance < 2 && !p.ladder && p.dead <= 0) for (const [f, o] of [[ff, s.ff], [fb, s.fb]]) { const d = Math.abs(f[0] - o[0]); if (d > 1.2) { f[1] = -Math.min(3.4, d * .5); f[2] = .22; } } // settle with a small step, never a slide
  s.twist = damp(s.twist || 0, twist, 20, dt); s.head = damp(s.head ?? hy, hy, moving ? 7 : 14, dt);
  s.hx = damp(s.hx, hx, k, dt); s.hy = damp(s.hy, hy, k, dt); s.lean = damp(s.lean, lean, k, dt); s.climb = p.ladder ? 1 : 0;
  for (let i = 0; i < 3; i++) { s.ff[i] = damp(s.ff[i], ff[i], fk, dt); s.fb[i] = damp(s.fb[i], fb[i], fk, dt); }
  capeStep(p, dt, game.world.outdoors(p.x, p.y - 20) ? -1.1 - Math.sin(t * .8) * .9 : 0);
}
