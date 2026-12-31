'use strict';
// Main loop, saving, camera, rendering order and touch controls.
const canvas = document.getElementById('game'); canvas.width = 1280; canvas.height = 720; ui = canvas.getContext('2d', { alpha: false });
const scene = mkCanvas(W, H), sg = scene.getContext('2d', { alpha: false });
const game = {
  act: 1, maps: {}, emsT: 0, heard: [], lull: 0,
  state: 'title', t: 0, time: 0, world: null, p: null, enemies: [], shots: [], thrown: [], props: [], beacons: [], bombs: [], pods: [], ships: [], waves: [], lights: [], radio: [], flags: {}, intel: new Set(), killed: new Set(), check: { id: 0 }, strat: { open: false, seq: '', cds: {} }, kills: 0, deaths: 0, stop: 0, vignette: 0, dropCd: 0, boss: null, hint: '',
  toast(s, t = 1.9) { this.note = s; this.noteT = t; document.getElementById('status').textContent = s; }, hitmark(k) { if (!(this.hm?.t > .1 && this.hm.k === 'crit')) this.hm = { k, t: .13 }; }
};
function build() {
  const w = game.world = act().build(); for (const k of ['enemies', 'shots', 'thrown', 'props', 'beacons', 'bombs', 'pods', 'ships', 'waves', 'lights']) game[k] = []; FX.l = []; game.boss = null; game.bossShow = 1; game.dropCd = 0; game.strat = { open: false, seq: '', cds: {} }; let id = game.act === 1 ? 0 : game.act * 1000; game.emsT = 0; game.event = null; if (game.maps[game.act]) [...game.maps[game.act]].forEach((c, i) => { if (c === '1') w.seen[i] = 1; });
  for (const [kind, type, x, y, o] of w.ents) { const n = id++; if (kind === 'e') { if (!game.killed.has(n)) spawn(type, x, y, { ...o, id: n }); } else { const q = { type, x, y, w: 14, h: 14, vx: 0, vy: 0, ...o }; game.props.push(q); if (type === 'gate' && (o.start === 'open' || (game.flags['cut_' + o.id]) || (o.open && !o.cut && game.flags[o.open]))) setGate(q, true); } }
}
function newGame() {
  Object.assign(game, { flags: {}, intel: new Set(), killed: new Set(), kills: 0, deaths: 0, time: 0, act: 1, maps: {}, heard: [], radio: [], noSave: false, dawn: false }); Scene.id = null; store.del('save'); build(); const s = game.world.start; game.check = { id: 0, x: s.x + 30, y: s.y }; game.p = newPlayer(s.x + 56, s.y); snapCam(); game.state = 'play'; Music.cue = 'main'; game.p.vy = 0;
  say([['command', 'SES JUDGMENT OF DAWN', 'Relay Delta-9 went dark eleven days ago. Two thousand colonists, and not one distress call.'], ['control', 'MISSION CONTROL', 'Restore the relay. That is the whole of your mission. Ignore anything the locals broadcast.'], ['command', 'SES JUDGMENT OF DAWN', 'You are coming in blind, with no support until you find a transmitter. Good luck down there.']]);
}
function saveGame() { if (!game.p || game.state === 'title' || game.noSave) return; for (const q of game.props) if (q.type === 'gate' && q.cut && q.isOpen) game.flags['cut_' + q.id] = true; game.maps[game.act] = [...game.world.seen].join(''); const p = game.p; store.set('save', { v: 3, heard: game.heard, radio: game.radio.map(({ who, name, text, now }) => ({ who, name, text, now })), act: game.act, maps: game.maps, flags: game.flags, intel: [...game.intel], killed: [...game.killed], check: game.check, kills: game.kills, deaths: game.deaths, time: game.time, guns: p.guns.filter(g => g !== 'eat'), mags: p.mags, stims: p.stims, nades: p.nades }); }
function goAct(n, back) { // lifts join the acts both ways
  const p = game.p; saveGame(); game.act = n; build(); const at = back ? act().returnAt : game.world.start; p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.ball = null; p.hp = p.max; p.stims = Math.max(2, p.stims); p.mags.liberator = Math.max(5, p.mags.liberator); capeInit(p); game.check = { id: 0, x: at.x, y: at.y }; snapCam(); Air.cur = null; game.fade = 1.6; game.card = act().card; Snd.play('door'); if (!game.flags['seen' + n]) { game.flags['seen' + n] = true; say(act().intro || []); } saveGame();
}
function loadGame() {
  const s = store.get('save'); if (!s) return; for (const [k, seen] of [['lift', (s.act || 1) > 1], ['cells', s.flags.ev_cells && !(s.act === 2 && s.check.id === 2)], ['booth', !!s.flags.shelter]]) if (seen && (s.v || 1) < 3) s.flags['sc_' + k] = true; // saves from before the scenes existed
  Scene.id = null; game.noSave = false; game.dawn = false; Object.assign(game, { heard: s.heard || [], radio: s.radio || [], act: s.act || 1, maps: s.maps || (s.seen ? { 1: s.seen } : {}), flags: s.flags, intel: new Set(s.intel), killed: new Set(s.killed), check: s.check, kills: s.kills, deaths: s.deaths, time: s.time }); build(); const p = game.p = newPlayer(s.check.x, s.check.y); p.guns = s.guns; Object.assign(p.mags, s.mags); p.mags.eat = 0; p.mags.liberator = Math.max(4, p.mags.liberator); p.stims = Math.max(2, s.stims); p.nades = s.nades; p.jet = !!s.flags.jet; snapCam(); game.state = 'play'; Music.cue = 'main'; game.toast('MISSION RESUMED');
}
function respawn() { // enemies you destroyed stay destroyed; ammunition is topped up to a fair minimum
  const o = game.p, seen = game.world.seen; if (game.radio[0]) game.radio[0].t = undefined; build(); // an interrupted message starts over
  game.world.seen = seen; const p = game.p = newPlayer(game.check.x, game.check.y); p.guns = o.guns.filter(g => g !== 'eat'); p.mags = o.mags; p.mags.liberator = Math.max(5, p.mags.liberator); p.mags.breaker = Math.max(3, p.mags.breaker); p.stims = Math.max(2, o.stims); p.nades = Math.max(2, o.nades); p.jet = o.jet; Music.cue = 'main'; snapCam(); p.inv = 1.5; FX.dust(p.x, p.y, 16, 0); saveGame();
}
function toTitle() { game.state = 'title'; game.radio = []; game.noSave = false; game.dawn = false; Scene.id = null; Menu.i = 0; Menu.conf = false; Music.cue = 'title'; titleScene(); }
function titleScene() { game.act = 1; game.maps = {}; game.flags = {}; game.killed = new Set(); game.intel = new Set(); build(); game.enemies = []; game.p = newPlayer(66 * T, 27 * T); game.p.jet = true; game.p.aim = 0; cam.x = 66 * T - 440; cam.y = 27 * T - 232; }
function snapCam() { const p = game.p; cam.x = clamp(p.x - W / 2, 0, game.world.w * T - W); cam.y = clamp(p.y - 215, 0, game.world.h * T - H); }
function updateCam(dt) {
  const p = game.p, w = game.world, look = Input.mouseAim() ? (Input.mouse.x - W / 2) * .26 : p.face * 62, ly = Input.mouseAim() ? (Input.mouse.y - H / 2) * .2 : Math.sin(p.aim) * 30; let tx = p.x + look - W / 2; const ty = p.y - 212 + ly + (p.vy > 300 ? 40 : 0);
  if (game.boss) tx = clamp(lerp(tx, (p.x + game.boss.x) / 2 - W / 2, .4), act().boss.arena[0] * T - 32, act().boss.arena[1] * T + 32 - W);
  cam.x = clamp(damp(cam.x, tx, 6, dt), 0, w.w * T - W); cam.y = clamp(damp(cam.y, ty, p.ground || p.ladder ? 7 : 5, dt), 0, w.h * T - H); cam.shake = damp(cam.shake, 0, 7, dt); cam.kick = damp(cam.kick, 0, 14, dt);
}
const HINTS = [ // contextual teaching: shown where first needed, never again once done
  [q => q.p.x < 24 * T && game.time > 1, () => Input.device === 'touch' ? `${settings.touchFlip ? 'Right' : 'Left'} stick moves. ${settings.touchFlip ? 'Left' : 'Right'} stick aims, and fires when pushed out.` : Input.device === 'pad' ? `Left stick moves, right stick aims. ${keyName('fire')} fires, ${keyName('jump')} jumps.` : `${keyName('left')} and ${keyName('right')} to move, ${keyName('jump')} to jump. ${settings.keyAim === 'auto' ? keyName('fire') + ' fires, and aim finds targets for you.' : 'Aim with the mouse, ' + keyName('fire').toLowerCase() + ' to fire.'}`],
  [q => q.p.x > 25 * T && q.p.x < 35 * T, () => `${keyName('dive')} dives. You cannot be hit as you launch, and landing prone steadies your aim.`],
  [q => q.p.x > 36 * T && q.p.x < 50 * T, () => 'Aim for the head. Red barrels explode.'], [q => q.p.x > 53 * T && q.p.x < 60 * T && q.p.y > 38 * T && q.p.y < 45 * T, () => `Ladders: hold ${keyName('up')} or ${keyName('down')}`],
  [q => game.flags.field && !game.flags.used && q.p.y < 30 * T && q.p.x < 80 * T, () => `${keyName('strat')} opens stratagems. Enter right, right, up${Input.device === 'pad' ? ' on the D-pad' : ''}. Then throw the beacon into the trench.`],
  [q => q.p.hp < 45 && q.p.stims > 0, () => `${keyName('stim')} uses a stim`], [q => q.p.x > 164 * T && q.p.x < 176 * T && q.p.y < 46 * T, () => 'Heavy armour deflects rifle fire. Shoot the head, get behind, or bring explosives.']
];
let acc = 0;
function step(dt) {
  game.t += dt; const p = game.p; game.time += dt; updateStrat(dt); updatePlayer(p, dt); if (p.ball && !game.flags.used) game.flags.used = true; updateProps(dt); updateEnemies(dt); updateShots(dt); updateThrown(dt); updateShips(dt); updateWaves(dt); FX.update(dt); updateRadio(dt); game.world.reveal(p.x, p.y - 20); Scene.check();
  for (const l of game.lights) l.life -= dt; game.lights = game.lights.filter(l => l.life > 0); game.hint = act().hint ? HINTS.find(h => h[0](game))?.[1]() || '' : act().hints?.find(h => h[0](game.p, game.flags))?.[1]() || ''; game.emsT = Math.max(0, game.emsT - dt); updateHazards(dt); updateEvents(dt);
  if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(); }
  const boss = game.enemies.find(e => e.boss), B = act().boss; if (boss && !boss.awake && p.x > B.x0 * T && p.x < B.x1 * T && p.y > B.y0 * T && p.y < B.y1 * T && p.ground && (!B.need || game.flags[B.need])) { boss.awake = true; game.boss = boss; boss.actT = 1.6; setGate(game.props.find(q => q.id === B.gate), false); game.bossShow = 1; Music.cue = 'boss'; Snd.play('door'); cam.shake = 7; say([B.line], true); }
}
function render(dt) {
  const w = game.world, p = game.p, g = sg, t = game.t, sh = settings.shake ? cam.shake : cam.shake * .15, ox = cam.x, oy = cam.y; cam.x = Math.round(clamp(cam.x + rand(-sh, sh) + (settings.shake ? cam.kick : 0), 0, w.w * T - W)); cam.y = Math.round(clamp(cam.y + rand(-sh, sh), 0, w.h * T - H));
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; if (act().sky) Sky.draw(g, t, 44 * T); else { g.fillStyle = '#040507'; g.fillRect(0, 0, W, H); } g.translate(-cam.x, -cam.y); Air.update(dt); if (game.dawn) Light.amb = [250, 226, 200]; Air.back(g); w.draw(g); for (const m of w.mods) moduleLive(g, m, t); drawRide(g, t); for (const l of act().land) landLive(g, l, t); Air.vines(g, t);
  for (const s of game.ships) drawShip(g, s); for (const q of game.props) drawProp(g, q, t);
  drawHazards(g, t); for (const [a, b, y, bot] of w.lava || []) if (b > cam.x && a < cam.x + W) { g.fillStyle = '#e2571f'; g.fillRect(a, y, b - a, bot - y); g.fillStyle = '#ffd27a'; for (let x = a; x < b; x += 6) g.fillRect(x, y + Math.sin(t * 2 + x * .2) * 1.5, 5, 2); g.fillStyle = '#ff8f35'; for (let i = 0; i < 7; i++) g.fillRect(a + ((i * 37 + t * 9) % (b - a - 8)), y + 6 + (i % 3) * 5, 8, 2); if (Math.random() < .25) FX.spark(rand(a, b), y, rand(-20, 20), -rand(40, 130), '#ffb547', .7); }
  for (const e of game.enemies) drawEnemy(g, e);
  if (Scene.id && game.state === 'play') SCENES[Scene.id].world?.(g, t); if (game.state === 'epilogue') Epilogue.world(g, t); FX.draw(g, false);
  if (p.dead <= 0 || p.dead > 0) drawActor(g, p.x, p.y + p.step + 1, p.face, 128, q => drawHero(q, p, t), { rim: mix(ZONES[Air.zone()].plate[3], '#8d999e', .35), under: (q, x, y) => drawCape(q, p, x, y), alpha: p.inv > .4 && Math.floor(t * 12) % 2 ? .5 : 1, flash: p.hurtT > .2 ? .5 : 0 });
  for (const q of w.water || []) { const [a, b, y0, bot, fl] = q; if (fl) q[5] = damp(q[5] ?? (game.flags[fl] ? 1 : 0), game.flags[fl] ? 1 : 0, .8, dt); const y = lerp(y0, bot, q[5] || 0); if (b <= cam.x || a >= cam.x + W || bot - y < 3) continue; g.fillStyle = 'rgba(50,140,150,.42)'; g.fillRect(a, y, b - a, bot - y); g.fillStyle = 'rgba(170,255,240,.10)'; for (let k = 0; k < 9; k++) g.fillRect(cam.x + ((k * 83 + t * 13) % W), y + 8 + (k * 29) % Math.max(10, bot - y - 8), 30, 1); g.strokeStyle = '#d6f6ff'; g.lineWidth = 1; g.beginPath(); for (let x = a; x <= b; x += 5) g.lineTo(x, y + (Math.random() < .3 ? rand(-6, 2) : 0)); g.stroke(); }
  for (const o of game.thrown) { g.save(); g.translate(o.x, o.y - 3); g.rotate(o.rot); if (o.k === 'nade') { box(g, OUT, -4, -4, 8, 8); box(g, '#7b8660', -3, -3, 6, 6); box(g, Math.floor(o.t * 8) % 2 ? '#ff5a3a' : '#ffd27a', -1, -1, 2, 2); } else drawGun(g, 'ball', { lit: STRATS[o.id].col.startsWith('255') }); g.restore(); }
  for (const q of game.pods) { box(g, OUT, q.x - 11, q.y - 42, 22, 42); box(g, '#434c53', q.x - 10, q.y - 41, 20, 40); box(g, '#ffb547', q.x - 9, q.y - 2, 18, 6); }
  const lights = [...w.lights, ...game.lights.map(l => ({ ...l, a: Math.min(1, l.life * 3) }))]; Light.add(p.x + p.face * 26, p.y - 28, 130, '190,196,200', .5); Light.apply(g, lights, t); Light.dyn = []; Air.shafts(g, t); Air.fog(g, t);
  // emissive pass: things that make their own light
  for (const l of w.lights) if (l.x > cam.x - 60 && l.x < cam.x + W + 60) Light.glow(g, l.x, l.y, 16, l.c, .5 * (l.a ?? 1));
  for (const [a, b, y] of w.lava || []) if (b > cam.x && a < cam.x + W) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, y - 60, 0, y + 6); q.addColorStop(0, 'rgba(255,110,40,0)'); q.addColorStop(1, 'rgba(255,110,40,.4)'); g.fillStyle = q; g.fillRect(a, y - 60, b - a, 66); g.restore(); }
  for (const e of game.enemies) { if (e.dead || (e.boss && !e.awake) || e.x < cam.x - 60 || e.x > cam.x + W + 60 || e.y < cam.y - 20 || e.y - 110 > cam.y + H) continue; if (e.wind > 0 && !BOTS[e.type]?.melee && !BOSSES[e.type]?.ownTell && !(e.act === 'charge')) { const m = muzzleOf(e), a = worldAim(e), hit = w.ray(m.x, m.y, m.x + Math.cos(a) * 420, m.y + Math.sin(a) * 420), L = hit ? hit.d : 420; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,80,50,${.2 + .25 * Math.random()})`; g.lineWidth = 1; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + Math.cos(a) * L, m.y + Math.sin(a) * L); g.stroke(); g.restore(); Light.glow(g, m.x, m.y, 12, '255,170,90', .9); } const z = zonesOf(e), h = z.find(q => q.p === 'eye' || q.p === 'head' || q.p === 'rider'); if (h) Light.glow(g, h.x + e.face * 3, h.y, e.boss ? 18 : 7, '255,70,40', .45); if (e.type === 'warden') Light.glow(g, z.find(q => q.p === 'vent').x, z.find(q => q.p === 'vent').y, 26, '255,120,50', .55 + .2 * Math.sin(t * 7)); }
  for (const s of game.shots) { if (s.flame) continue; if (s.plasma) { Light.glow(g, s.x, s.y, 16, '120,255,200', .9); g.fillStyle = '#e8fff4'; g.beginPath(); g.arc(s.x, s.y, 3, 0, 7); g.fill(); continue; } const a = Math.atan2(s.vy, s.vx), L = s.rocket ? 8 : s.team ? 9 : 15; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = s.team ? '#ff5a36' : '#ffd98a'; g.lineWidth = s.team ? 3 : 1.6; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - Math.cos(a) * L, s.y - Math.sin(a) * L); g.stroke(); if (s.team) { g.strokeStyle = '#ffe2c4'; g.lineWidth = 1; g.stroke(); } g.restore(); if (s.team) Light.glow(g, s.x, s.y, 11, '255,70,40', .6); if (s.rocket) { poly(g, '#8f918c', s.x + Math.cos(a) * 6, s.y + Math.sin(a) * 6, s.x - Math.sin(a) * 3, s.y + Math.cos(a) * 3, s.x - Math.cos(a) * 7, s.y - Math.sin(a) * 7, s.x + Math.sin(a) * 3, s.y - Math.cos(a) * 3); } }
  for (const b of game.beacons) { const s = STRATS[b.id]; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${s.col},${.25 + .15 * Math.sin(t * 20)})`; g.fillRect(b.x - 2, cam.y, 4, b.y - cam.y); g.fillStyle = `rgba(${s.col},.1)`; g.fillRect(b.x - 7, cam.y, 14, b.y - cam.y); if (b.id === 'precision' && b.t < .14) { g.fillStyle = '#fff'; g.fillRect(b.x - 9, cam.y, 18, b.y - cam.y); } g.restore(); Light.glow(g, b.x, b.y - 4, 22, s.col, .9); }
  if (p.dead <= 0) { const j = heroSolve(p); Light.glow(g, p.x + (j.head[0] + 5) * p.face, p.y + j.head[1], 7, '255,180,60', .5); if (p.ball) Light.glow(g, p.x + j.muzzle[0] * p.face, p.y + j.muzzle[1], 14, STRATS[p.ball].col, .9); }
  FX.draw(g, true);
  Air.motes(g, t); Air.foreground(g); Air.finish(g);
  cam.x = ox; cam.y = oy; ui.imageSmoothingEnabled = false; ui.drawImage(scene, 0, 0, 1280, 720);
  if (panel()) panel().draw(); else if (game.state === 'title') drawTitle(t); else { if (game.state === 'play' && !game.map && !Scene.id) drawHUD(dt); if (game.state === 'play' && !game.map) Scene.draw(dt); if (game.state === 'epilogue') Epilogue.draw(); if (game.map) drawMapScreen(); else if (game.state === 'pause') drawPause(); else if (game.state === 'end') drawEnd(); } if (game.fade > 0) { game.fade -= dt; R(`rgba(4,5,7,${clamp(game.fade * 1.1, 0, 1)})`, 0, 0, 1280, 720); ui.globalAlpha = clamp(game.fade * 2, 0, 1); txt(game.card || '', 640, 372, 64, GOLD, 'center', 800); ui.globalAlpha = 1; }
}
let last = 0, slow = .016;
function tick(dt) { // one displayed frame
  Input.poll(); if (panel()) { panel().update(dt); if (game.state === 'title') { game.t += dt; heroPose(game.p, dt); } } else if (game.state === 'title') { game.t += dt; const p = game.p; p.ground = true; heroPose(p, dt); FX.update(dt); updateMenu(); } else if (game.state === 'pause' || game.state === 'end') { if ((Input.tap('pause') || Input.tap('back')) && game.state === 'pause') game.state = 'play'; else updateMenu(); }
  else if (game.state === 'epilogue') Epilogue.update(dt); else if (Scene.id) Scene.update(dt);
  else if (game.map) { if (Input.tap('map') || Input.tap('pause') || Input.tap('back')) game.map = false; } else if (Input.tap('pause')) { game.state = 'pause'; Menu.i = 0; } else if (Input.tap('map')) game.map = true;
  else if (game.stop > 0) game.stop -= dt; else { step(dt); updateCam(dt); }
  Music.update(dt, game.state === 'pause' || document.hidden ? .15 : Scene.id || game.radio[0]?.t !== undefined ? .5 : 1); render(dt);
}
function frame(ms) { requestAnimationFrame(frame); if (document.hidden) { last = ms; return; } const dt = Math.min((ms - last) / 1000 || .016, .034); last = ms; tick(dt); slow = damp(slow, dt, .5, dt); if (slow > .027 && !settings.lowFx && game.t > 6) { settings.lowFx = true; game.toast('DETAIL LOWERED FOR SMOOTHER PLAY'); } } // not saved, so a faster device is unaffected

// ---------------------------------------------------------------- events
const toView = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
const wake = () => { Snd.init(); Music.init(); };
let lastMouse = [0, 0];
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; if (Math.hypot(e.clientX - lastMouse[0], e.clientY - lastMouse[1]) < 3) return; lastMouse = [e.clientX, e.clientY]; // ignore desk jitter while playing on a controller
  [Input.mouse.x, Input.mouse.y] = toView(e); Input.mouse.seen = true; Input.setDevice('keys');
  if (panel()) { const i = panel().at(Input.mouse.x * 2, Input.mouse.y * 2); if (i && !panel().capture) panel().cur = i.id; } else if (game.state !== 'play') { const i = menuHit(Input.mouse.x, Input.mouse.y); if (i >= 0) Menu.i = i; }
});
let touchAt = -1e9; // presses: touch arrives as pointer events, the mouse as mouse events, because only those report a second button while one is held
function pressAt(e, touch) {
  canvas.focus({ preventScroll: true }); wake(); const [x, y] = toView(e), tok = 'Mouse' + (e.button || 0); Input.setDevice(touch ? 'touch' : 'keys');
  if (panel()) { if (Controls.capture) { if (touch) Controls.capture = null; else if (Controls.capture.d === 'kb') Controls.take(tok); return; } const i = panel().at(x * 2, y * 2); if (i) { panel().cur = i.id; Snd.play('key'); i.act(); } return; }
  if (game.state === 'epilogue') return Epilogue.next(); if (Scene.id && game.state === 'play') return Scene.press(x * 2, y * 2, touch);
  if (game.map) { game.map = false; return; } if (game.state !== 'play') { const i = menuHit(x, y); if (i >= 0) { Menu.i = i; Snd.play('ready', .6); menuItems()[i][1](); } return; } if (touch) return;
  Input.mouse.x = x; Input.mouse.y = y; Input.mouse.seen = true; Input.keys.add(tok); Input.fresh.add(tok);
}
canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { e.preventDefault(); touchAt = performance.now(); pressAt(e, true); } });
canvas.addEventListener('mousedown', e => { e.preventDefault(); if (performance.now() - touchAt > 900) pressAt(e, false); });
addEventListener('mouseup', e => Input.keys.delete('Mouse' + e.button));
canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('auxclick', e => e.preventDefault());
let wheelAt = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); const tok = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; if (Controls.capture) { if (Controls.capture.d === 'kb') Controls.take(tok); return; } if (Journal.open) { if (performance.now() - wheelAt > 60) { wheelAt = performance.now(); Journal.scroll(e.deltaY < 0 ? -1 : 1); } return; } if (game.state === 'play' && performance.now() - wheelAt > 140) { wheelAt = performance.now(); Input.fresh.add(tok); } }, { passive: false }); // one notch, one switch, even on a trackpad
addEventListener('keydown', e => {
  const code = e.code || e.key; if (Controls.capture) { e.preventDefault(); if (!e.repeat) Controls.key(code, e); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; wake(); if (!e.repeat && e.key.length === 1 && !e.shiftKey) layout[code] = e.key.toUpperCase();
  if (/^(Space|Arrow|Tab|Enter|Backspace|Slash|Quote|Numpad)/.test(code)) e.preventDefault(); if (!e.repeat) { Input.fresh.add(code); Input.keys.add(code); } Input.setDevice('keys'); // presses are queued, so a tap shorter than one frame still counts
});
addEventListener('keyup', e => Input.keys.delete(e.code || e.key)); addEventListener('blur', () => Mobile.pause());

(function touchControls() {
  Mobile.init(); if (!Mobile.touch) return; const root = document.getElementById('touch'); root.hidden = false; Input.setDevice('touch'); applyTouch();
  const stick = (id, fn) => { const el = document.getElementById(id), knob = el.firstElementChild; let pid = null; const mv = e => { const r = el.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } knob.style.transform = `translate(${x * 60}%,${y * 60}%)`; fn(x, y, true); }; el.addEventListener('pointerdown', e => { wake(); Input.setDevice('touch'); pid = e.pointerId; el.setPointerCapture(pid); mv(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === pid) mv(e); }); const up = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; fn(0, 0, false); }; Input.resets.push(() => { pid = null; knob.style.transform = ''; }); el.addEventListener('lostpointercapture', up); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); };
  stick('move', (x, y) => Object.assign(Input.touch, { left: x < -.35, right: x > .35, up: y < -.6, down: y > .6 })); stick('aim', (x, y, on) => { const d = Math.hypot(x, y); Input.touchAim = on && d > .2 ? { a: Math.atan2(y, x), fire: d > .55 } : null; });
  root.querySelectorAll('button[data-a]').forEach(b => { const a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); Input.setDevice('touch'); Input.touch[a] = true; Input.press(a); b.classList.add('on'); }); Input.resets.push(() => b.classList.remove('on')); for (const v of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(v, () => { Input.touch[a] = false; b.classList.remove('on'); }); }); setInterval(() => root.classList.toggle('play', game.state === 'play' && !game.map && !Scene.id && Input.device === 'touch'), 150);
})();
titleScene(); requestAnimationFrame(frame);
