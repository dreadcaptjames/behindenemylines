'use strict';
// Act I map: colony surface, relay tower, maintenance sublevel and hidden archive in one connected space.
// Coordinates are tiles; entities stand on the floor row they name.
const ACTS = {}, act = () => ACTS[game.act];
const LOGS = {
  l1: ['COLONY BLACK BOX 01', 'Evacuation request denied. Reason given: Relay Delta-9 priority classified.'],
  l2: ['FOUNDRY SHIFT LOG', 'They stopped shipping steel out in spring. Now it all goes down the freight lift, and nobody comes back up to say why.'],
  l3: ['MAINTENANCE DIRECTIVE 03', 'Cutter supply moved to the lower works. Archive access remains sealed by order.'],
  l4: ['DELTA-9 RECORD // CLASSIFIED', 'Relay shut down from the inside at 04:17 by a colony engineer. Reason given: to stop the voice.'],
  l5: ['EMERGENCY BROADCAST 07', 'Civilian evac shuttles were recalled. A SEAF officer sealed the lower tunnels.'],
  l6: ['UNSENT MESSAGE', 'If you find this, the children are below, past the reactor. Do not repair the relay. Please, whatever they told you.']
};
const LAVA = '255,120,40', WARM = '255,190,120', COLD = '150,205,225', RED = '255,70,50', TEAL = '110,230,215';
function buildAct1() {
  const w = new World(264, 78), S = SOLID, G = 44, f = w.fill.bind(w), P = (x, y, n) => f(x, y, n, 1, PLAT), L = (x, y, h) => f(x, y, 1, h, LADDER), C = (x, y, a, b) => f(x, y, a, b, CRATE), carve = (x, y, a, b) => f(x, y, a, b, EMPTY);
  const ents = [], E = (type, x, y, o) => ents.push(['e', type, x * T + 8, y * T, o]), Q = (type, x, y, o) => ents.push(['p', type, x * T + 8, y * T, o]), lamp = (x, y, r, c, a = .8, fl = false) => { w.lights.push({ x: x * T + 8, y: y * T + 6, r, c, a, f: fl }); };
  f(0, G, 264, 34, S, 0);
  // --- landing zone
  f(0, 0, 3, G, S, 0); f(3, 26, 2, 18, S, 0); f(5, 36, 1, 8, S, 0); f(20, 43, 15, 1, S, 0); f(24, 42, 10, 1, S, 0); C(31, 40, 1, 2);
  carve(36, 44, 12, 3); f(36, 45, 1, 2, S, 0); f(37, 46, 1, 1, S, 0); f(47, 45, 1, 2, S, 0); f(46, 46, 1, 1, S, 0);
  Q('wreck', 13, 44); Q('check', 17, 44, { id: 0 }); E('trooper', 40, 47, { beat: 26 }); E('trooper', 45, 47, { beat: 14 }); Q('barrel', 42, 47); Q('ammo', 27, 42); lamp(13, 41, 120, LAVA, .7, true); lamp(42, 44, 110, LAVA, .5, true);
  // --- habitat block
  w.back(53, 28, 24, 16, 1); f(51, 27, 28, 1, S, 1); f(52, 28, 1, 12, S, 1); f(77, 28, 1, 12, S, 1); f(53, 36, 24, 1, S, 1); L(73, 36, 8); L(56, 27, 9); f(51, 26, 1, 1, S, 1); f(78, 26, 1, 1, S, 1);
  C(63, 42, 2, 2); E('trooper', 67, 44, { beat: 50 }); E('trooper', 63, 36, { beat: 50 }); Q('barrel', 69, 44); Q('stim', 59, 36); Q('log', 69, 36, { id: 'l1' }); Q('term', 66, 27, { id: 'field', label: 'FIELD TRANSMITTER' }); Q('ammo', 71, 27);
  lamp(58, 38, 130, WARM, .75, true); lamp(70, 38, 130, WARM, .7); lamp(60, 30, 120, WARM, .7); lamp(70, 30, 120, WARM, .6, true); lamp(66, 24, 90, TEAL, .6);
  // --- siege trench
  carve(84, 44, 14, 6); L(84, 44, 6); L(97, 44, 6); P(87, 44, 3); P(92, 44, 3); Q('check', 81, 44, { id: 1 }); E('trooper', 87, 50, { beat: 30 }); E('trooper', 91, 50, { beat: 30 }); E('trooper', 95, 50, { beat: 20 }); Q('barrel', 89, 50); Q('barrel', 93, 50); E('officer', 100, 44, { beat: 14, called: true }); Q('nades', 86, 50); lamp(90, 47, 130, LAVA, .5, true);
  // --- foundry
  w.back(103, 20, 27, 27, 2); f(101, 19, 31, 1, S, 2); f(102, 20, 1, 20, S, 2); f(130, 20, 1, 20, S, 2); carve(112, 44, 6, 3); w.lava = [[112 * T, 118 * T, 45.6 * T, 47 * T]]; P(114, 41, 2);
  P(104, 38, 9); L(105, 38, 6); P(114, 35, 2); P(117, 32, 11); L(126, 26, 6); P(109, 26, 18); E('berserker', 123, 44, { beat: 40 }); E('trooper', 122, 32, { beat: 50 }); E('trooper', 109, 38, { beat: 26 }); E('turret', 118, 26); Q('jet', 111, 26); Q('log', 127, 32, { id: 'l2' }); Q('ammo', 107, 44); Q('barrel', 120, 32);
  lamp(114, 45, 190, LAVA, 1, true); lamp(108, 28, 120, WARM, .7); lamp(122, 28, 120, WARM, .6); lamp(127, 40, 100, WARM, .6); lamp(108, 40, 90, WARM, .5);
  // --- relay tower
  w.back(140, 5, 17, 39, 3); P(141, 38, 8); P(148, 32, 8); P(140, 26, 8); P(148, 20, 8); P(140, 14, 8); P(142, 9, 14); Q('check', 132, 44, { id: 2 }); Q('term', 153, 9, { id: 'comms', label: 'RELAY DELTA-9' }); Q('ammo', 145, 26); Q('stim', 154, 20); E('drone', 150, 28); E('drone', 143, 18); E('trooper', 152, 20, { beat: 30 }); E('devastator', 151, 44, { beat: 40 }); Q('mast', 148, 9);
  lamp(148, 6, 150, RED, .6, true); lamp(144, 36, 90, COLD, .5); lamp(152, 30, 90, COLD, .5); lamp(144, 24, 90, COLD, .5); lamp(152, 18, 90, COLD, .5);
  // --- the wall and its gate
  f(160, 0, 3, 40, S, 1); f(160, 40, 3, 4, DOOR); Q('gate', 161, 44, { id: 'gate', x0: 160, y0: 40, w: 3, h: 4, open: 'comms' }); lamp(158, 39, 80, RED, .7);
  // --- security perimeter
  f(172, 43, 11, 1, S, 0); f(174, 42, 6, 1, S, 0); C(176, 40, 1, 2); Q('check', 166, 44, { id: 3 }); E('devastator', 178, 42, { beat: 30 }); E('trooper', 171, 44, { beat: 30 }); f(184, 38, 14, 1, S, 1); w.back(185, 39, 12, 5, 1); C(183, 41, 1, 3); C(182, 42, 1, 2); E('rocketeer', 192, 38, { beat: 40 }); E('shield', 191, 44, { beat: 40 }); Q('ammo', 187, 38); Q('barrel', 188, 44); Q('log', 195, 44, { id: 'l5' }); Q('stim', 194, 38); E('strider', 205, 44, { beat: 60 }); E('officer', 202, 44, { beat: 30 }); E('trooper', 208, 44, { beat: 30 }); Q('barrel', 200, 44); Q('ammo', 209, 44); carve(212, 44, 4, 34); w.back(212, 45, 4, 33, 4);
  lamp(190, 40, 110, WARM, .7, true); lamp(200, 42, 90, LAVA, .5, true);
  // --- Warden arena
  f(220, 0, 2, 40, S, 1); f(258, 0, 6, G, S, 1); P(226, 39, 6); P(249, 39, 6); P(236, 35, 9); Q('check', 218, 44, { id: 4 }); Q('ammo', 228, 44); Q('ammo', 252, 44); Q('gate', 221, 44, { id: 'arena', x0: 220, y0: 40, w: 2, h: 4, start: 'open' }); Q('lift', 255, 44, { to: 2, need: 'warden', label: 'Descend to Blacksite Zero' }); w.arena = [222 * T, 258 * T]; E('warden', 247, 44, { l: 222 * T, r: 258 * T }); lamp(231, 36, 120, RED, .5); lamp(251, 36, 120, RED, .5);
  // --- maintenance sublevel
  carve(134, 44, 3, 20); L(135, 44, 20); carve(132, 54, 10, 10); w.back(134, 45, 3, 9, 4); w.back(132, 54, 10, 10, 4); carve(142, 58, 14, 6); w.back(142, 58, 14, 6, 4); carve(147, 64, 5, 2); w.water = [[147 * T, 152 * T, 64.5 * T, 66 * T]]; Q('check', 139, 64, { id: 5 }); E('berserker', 154, 64, { beat: 20 });
  carve(156, 48, 22, 22); w.back(156, 48, 22, 22, 4); f(156, 64, 4, 6, S, 3); f(156, 63, 0, 0, S); P(162, 60, 6); P(169, 56, 7); P(162, 53, 5); L(161, 64, 6); P(174, 67, 4); E('berserker', 170, 70, { beat: 50 }); E('trooper', 165, 60, { beat: 26 }); E('drone', 166, 51); Q('gun', 173, 56, { id: 'breaker' }); Q('ammo', 175, 70); Q('nades', 163, 53);
  carve(178, 59, 12, 5); w.back(178, 59, 12, 5, 4); E('shield', 186, 64, { beat: 20 }); Q('log', 180, 64, { id: 'l3' }); carve(190, 54, 12, 10); w.back(190, 54, 12, 10, 4); C(193, 62, 1, 2); E('turret', 199, 64); E('trooper', 195, 64, { beat: 20 }); Q('cutter', 197, 64); Q('stim', 200, 64);
  for (const [x, y] of [[137, 56], [149, 60], [166, 50], [172, 62], [184, 60], [196, 56]]) lamp(x, y, 135, WARM, .75, x === 149 || x === 172); lamp(149, 64, 90, COLD, .7, true);
  for (let x = 130; x < 204; x++) for (let y = 45; y < 74; y++) if (w.t[y * w.w + x] === S) w.mat[y * w.w + x] = 3;
  // --- tunnel and hidden archive, a loop back to the habitat
  carve(98, 59, 34, 5); w.back(98, 59, 34, 5, 4); f(129, 59, 2, 5, DOOR); Q('gate', 130, 64, { id: 'tunnel', x0: 129, y0: 59, w: 2, h: 5, open: 'cutter', cut: true }); carve(59, 45, 2, 9); carve(57, 54, 41, 10); w.back(59, 45, 2, 9, 5); w.back(57, 54, 41, 10, 5); L(59, 45, 19); f(59, 44, 2, 1, DOOR); Q('gate', 60, 44, { id: 'hatch', x0: 59, y0: 44, w: 2, h: 1, open: 'cutter', cut: true });
  carve(44, 59, 13, 5); w.back(44, 59, 13, 5, 5); f(55, 59, 2, 5, DOOR); Q('gate', 56, 64, { id: 'ion1', x0: 55, y0: 59, w: 2, h: 5, ion: true, cut: true }); Q('vital', 47, 64, { id: 'v1' }); lamp(49, 60, 120, TEAL, .7);
  P(68, 60, 6); P(77, 57, 7); C(88, 62, 1, 2); E('trooper', 104, 64, { beat: 30 }); E('trooper', 112, 64, { beat: 30 }); E('turret', 90, 64); E('devastator', 82, 64, { beat: 30 }); E('trooper', 72, 60, { beat: 20 }); Q('armor', 80, 57); Q('log', 64, 64, { id: 'l4' }); Q('log', 95, 64, { id: 'l6' }); Q('ammo', 101, 64); Q('barrel', 115, 64);
  for (const [x, y, c] of [[64, 56, TEAL], [80, 54, TEAL], [93, 56, TEAL], [106, 60, WARM], [122, 60, WARM]]) lamp(x, y, 145, c, .7, x === 93);
  for (let x = 42; x < 100; x++) for (let y = 45; y < 68; y++) if (w.t[y * w.w + x] === S) w.mat[y * w.w + x] = 4;
  w.ents = ents; w.start = { x: 10 * T, y: G * T }; furnish(w);
  for (const l of w.lights) if ([WARM, COLD, TEAL].includes(l.c)) l.c = ZONES[zonePx(l.x, l.y)].glow; // lamps take their zone's colour
  return w;
}
ACTS[1] = {
  build: buildAct1, name: 'COLONY DELTA-9', card: 'ACT I: COLONY DELTA-9', sky: true, hint: true, returnAt: { x: 253 * T, y: 44 * T },
  zone: (i, j) => j > 46 && i >= 130 && i < 206 ? 'sub' : j > 51 && i >= 98 && i < 130 ? 'tunnel' : ((j > 51 && i >= 42) || (j > 44 && i > 57 && i < 62)) && i < 98 ? 'vault' : i < 51 ? 'waste' : i < 80 ? 'hab' : i < 101 ? 'trench' : i < 132 ? 'foundry' : i < 160 ? 'relay' : i < 219 ? 'perim' : 'warden',
  deep: [['vault', 42, 45, 98, 78], ['tunnel', 98, 45, 130, 78], ['sub', 130, 45, 206, 78]],
  land: [{ id: 'wreck', x: 21 * T, y: 24 * T, w: 220, h: 290 }, { id: 'crucible', x: 111 * T, y: 20 * T, w: 128, h: 130 }, { id: 'specimen', x: 163 * T, y: 61 * T, w: 176, h: 146 }, { id: 'oracle', x: 86 * T, y: 54 * T, w: 160, h: 160 }, { id: 'idol', x: 231 * T, y: 30 * T - 6, w: 330, h: 240 }],
  boss: { x0: 227, x1: 257, y0: 20, y1: 46, need: 'comms', gate: 'arena', arena: [222, 258], line: ['warden', 'WARDEN', 'Unauthorized lifeform. Extermination protocol engaged.'] },
  area(x, y) { const i = x / T, j = y / T; if (j > 47 && i > 130) return 'MAINTENANCE WORKS'; if (j > 50.5 && i > 98) return 'SERVICE TUNNEL'; if (j > 50.5) return 'HIDDEN ARCHIVE'; return i < 50 ? 'LANDING ZONE' : i < 80 ? 'HABITAT BLOCK C' : i < 101 ? 'SIEGE TRENCH' : i < 132 ? 'FOUNDRY' : i < 160 ? 'RELAY DELTA-9' : i < 220 ? 'SECURITY PERIMETER' : 'WARDEN GROUNDS'; },
  objective() {
  const F = game.flags; if (!F.field) return ['Get a signal: reach the transmitter on the habitat roof', [66, 26]]; if (!F.jet) return ['Search the foundry for jump-jet thrusters', [111, 25]]; if (!F.comms) return ['Climb the relay tower and restore the uplink', [153, 8]];
  if (!F.warden) return [game.boss ? 'Destroy the Warden' : 'Break through the perimeter to the Warden', [230, 43]]; return ['Take the sealed lift below the Warden grounds', [255, 43]];
  }
};
const areaName = (x, y) => act().area(x, y), objective = () => act().objective();
// ---------------------------------------------------------------- props
const USE = {
  term: q => !game.flags[q.id], log: q => !game.intel.has(q.id), jet: () => !game.flags.jet, gun: () => !game.p.guns.includes('breaker') && !game.flags.breaker, armor: () => !game.flags.armor, cutter: () => !game.flags.cutter,
  gate: q => !q.isOpen && q.id !== 'arena', lift: q => !q.need || game.flags[q.need], vital: q => !game.flags[q.id], ems: () => !game.flags.emp, grip: () => !game.flags.grip, jet2: () => !game.flags.jet2, scorch: () => !game.flags.scorch, refugees: () => true, pod: q => q.uses > 0 && q.id !== 'sentry'
};
const LABEL = { log: 'Read record', jet: 'Take jump-jet thrusters', gun: 'Take SG-225 Breaker', armor: 'Take reinforced plating', cutter: 'Take arc cutter', vital: 'Take vitality implant', ems: 'Take EMS beacon codes', grip: 'Take magnetic grips', jet2: 'Take twin-burn regulator', scorch: 'Take PLAS-1 Scorcher', refugees: 'Open Shelter Twelve' };
const labelOf = q => q.type === 'term' ? (q.verb || 'Restore') + ' ' + q.label.toLowerCase() : q.type === 'lift' ? q.label : q.type === 'gate' ? (q.ion ? 'Ion barrier: needs an EMS strike' : q.msg ? q.msg : q.cut ? (game.flags.cutter ? 'Cut through bulkhead' : 'Sealed: needs an arc cutter') : 'Locked: restore the relay') : q.type === 'pod' ? (q.id === 'eat' ? 'Take anti-tank launcher' : 'Take supplies') : LABEL[q.type];
function setGate(q, open) { q.isOpen = open; for (let j = q.y0; j < q.y0 + q.h; j++) for (let i = q.x0; i < q.x0 + q.w; i++) game.world.t[j * game.world.w + i] = open ? EMPTY : DOOR; if (open && q.id === 'hatch') { game.world.fill(59, 44, 1, 1, LADDER); game.world.fill(60, 44, 1, 1, PLAT); } }
function useProp(q) {
  const F = game.flags, p = game.p, S = (...l) => say(l, ['technician', 'record'].includes(l[0][0])); Snd.play('pickup');
  if (q.type === 'term') {
    if (q.id === 'pb' && !F.sc_doctor) { Scene.start('doctor'); return; }
    F[q.id] = true; Snd.play('ready'); if (TERMS[q.id]) TERMS[q.id](S, q); else if (q.id === 'field') S([...CAP, 'Helldiver? You are listed as killed in action. I have your letter half written.'], [...HD, 'Is it a good letter?'], [...CAP, 'It is a standard letter. Listen, I can give you resupply and one orbital gun from here. Mark that trench and stand well back.']);
    else { S([...CTL, 'Carrier signal confirmed. The relay is transmitting again. Thank you, Helldiver. You are in good hands.'], [...LOST, 'No. No, no. Who is up there? Turn it off. Please, turn it off, they are all standing up.'], [...CAP, 'What was that?'], [...CTL, 'Interference.'], [...CAP, 'You have Eagle, anti-tank and a sentry now. There is a Warden past that gate. Its front plate stops a rifle. The vents on its back do not.']); }
  } else if (q.type === 'log') { game.intel.add(q.id); S(['record', LOGS[q.id][0], LOGS[q.id][1]]); }
  else if (q.type === 'jet') { F.jet = p.jet = true; S(['technician', 'THRUSTERS ONLINE', `Press ${keyName('jump')} again in the air to burn. One burn per jump; it recharges when you land.`]); }
  else if (q.type === 'gun') { F.breaker = true; p.guns.splice(1, 0, 'breaker'); switchGun(p, 1); S(['technician', 'SG-225 BREAKER', 'Drum-fed shotgun. Devastating up close, useless at range. Switch weapons with ' + keyName('swap') + '.']); }
  else if (q.type === 'armor') { F.armor = true; p.hp = p.max; S(['technician', 'REINFORCED PLATING', 'You now take a quarter less damage. Someone hid this here for a soldier who never came.']); }
  else if (q.type === 'cutter') { F.cutter = true; S(['technician', 'ARC CUTTER', 'It will open sealed bulkheads: one in the service tunnel west of the shaft, one in the habitat floor.']); }
  else if (q.type === 'vital') { F[q.id] = true; p.max = maxHp(); p.hp = p.max; S(['technician', 'VITALITY IMPLANT', 'Maximum health increased. Whoever this was meant for never got to use it.']); }
  else if (q.type === 'ems') { F.emp = true; S(['technician', 'ORBITAL EMS STRIKE', 'New stratagem. It stuns machines, collapses energy shields and shorts out ion barriers. Even old ones, up in the colony.']); }
  else if (q.type === 'grip') { F.grip = true; S(['technician', 'MAGNETIC GRIPS', 'Push against a wall in the air to cling to it. Jump to kick off. Keep going and you can climb anything.']); }
  else if (q.type === 'jet2') { F.jet2 = true; S(['technician', 'TWIN-BURN REGULATOR', 'Your thrusters can now fire twice before you land.']); }
  else if (q.type === 'scorch') { F.scorch = true; p.guns = p.guns.filter(k => k !== 'eat'); p.guns.push('scorcher'); switchGun(p, p.guns.length - 1); S(['technician', 'PLAS-1 SCORCHER', 'Plasma rounds that burst on impact and burn through medium armour. Do not fire it at your own feet.']); }
  else if (q.type === 'refugees') { F.finished = true; Scene.start('end'); return; }
  else if (q.type === 'gate' && q.msg) { Snd.play('badkey'); game.toast(q.msg.toUpperCase()); return; }
  else if (q.type === 'gate' && q.ion) { Snd.play('badkey'); game.toast('ION BARRIER // THROW AN EMS BEACON NEARBY'); return; }
  else if (q.type === 'gate') { if (q.cut && F.cutter) { setGate(q, true); FX.sparks(q.x, q.y - 30, 40, -1.5, 260); Snd.play('door'); cam.shake = 4; } else { Snd.play('badkey'); game.toast(q.cut ? 'BULKHEAD SEALED // ARC CUTTER REQUIRED' : 'GATE LOCKED // RESTORE RELAY DELTA-9'); return; } }
  else if (q.type === 'pod') { q.uses--; if (q.id === 'eat') { p.guns = p.guns.filter(k => k !== 'eat'); p.guns.push('eat'); p.ammo.eat = 1; switchGun(p, p.guns.length - 1); } else refill(p, 1); if (!q.uses) q.life = 5; }
  else if (q.type === 'lift') { if (q.to === 2 && !F.sc_lift) { Scene.start('lift'); return; } goAct(q.to, q.back); return; }
  saveGame();
}
const maxHp = () => 100 + ['v1', 'v2', 'v3'].filter(k => game.flags[k]).length * 25;
const TERMS = {};
function refill(p, k) { for (const g of ['liberator', 'breaker', 'scorcher']) p.mags[g] = Math.min(GUNS[g].mags, p.mags[g] + Math.ceil(GUNS[g].mags * k)); p.stims = Math.min(4, p.stims + Math.ceil(2 * k)); p.nades = Math.min(4, p.nades + Math.ceil(2 * k)); }
function updateProps(dt) {
  const p = game.p, w = game.world; let near = null, nd = 40;
  for (const q of game.props) {
    if (q.phys) { q.vy += 700 * dt; w.move(q, dt); }
    if (q.fuse !== undefined && !q.gone && (q.fuse -= dt) <= 0) { q.gone = true; if (q.type === 'blast') { explode(q.x, q.y - 8, 54, 34, { team: 1 }); continue; } explode(q.x, q.y - 10, 74, 210, { team: 0, pen: 2 }); game.lights.push({ x: q.x, y: q.y - 6, r: 90, c: LAVA, life: 5 }); continue; }
    const d = Math.hypot(q.x - p.x, q.y - 16 - (p.y - 20));
    if (q.type === 'ammo' && !q.gone && d < 24) { const k = p.guns[p.cur] === 'eat' ? 'liberator' : p.guns[p.cur], n = q.small ? 1 : 3; if (p.mags[k] < GUNS[k].mags) { p.mags[k] = Math.min(GUNS[k].mags, p.mags[k] + n); q.gone = true; game.toast('+' + n + (n > 1 ? ' MAGAZINES' : ' MAGAZINE'), 1.1); Snd.play('pickup'); } }
    else if (q.type === 'stim' && !q.gone && d < 24 && p.stims < 4) { p.stims++; q.gone = true; game.toast('+1 STIM', 1.1); Snd.play('pickup'); }
    else if (q.type === 'nades' && !q.gone && d < 24 && p.nades < 4) { p.nades = 4; q.gone = true; game.toast('GRENADES FULL', 1.1); Snd.play('pickup'); }
    else if (q.type === 'check' && d < 44 && game.check.id !== q.id && p.dead <= 0) { game.check = { id: q.id, x: q.x, y: q.y }; game.toast('CHECKPOINT // ' + areaName(q.x, q.y - 20)); p.hp = p.max; p.stims = Math.max(2, p.stims); saveGame(); Snd.play('ready'); }
    else if (q.type === 'gate' && q.open && !q.cut && !q.isOpen && game.flags[q.open]) { setGate(q, true); Snd.play('door'); }
    if (q.life !== undefined) { if (q.id === 'sentry') sentryStep(q, dt); else q.life -= dt; if (q.life <= 0) { q.gone = true; if (q.id === 'sentry') explodeFx(q.x, q.y - 12, 26); } }
    if (USE[q.type]?.(q) && d < (q.type === 'gate' ? 56 : nd) && (!near || d < nd)) { near = q; nd = d; }
  }
  game.props = game.props.filter(q => !q.gone); game.near = p.dead > 0 ? null : near; if (near && Input.tap('use') && !game.strat.open) useProp(near);
  // hazards
  game.hazT = Math.max(0, (game.hazT || 0) - dt); for (const [a, b, y] of w.lava || []) { if (p.x > a - 4 && p.x < b + 4 && p.y > y + 4 && p.y < y + 60 && !game.hazT) { game.hazT = .35; damagePlayer(24, 0, {}); p.vy = -300; FX.fire(p.x, p.y, 8, 70); } for (const e of game.enemies) if (e.x > a && e.x < b && e.y > y + 4 && e.y < y + 60) hurtEnemy(e, 300 * dt, 0); }
  for (const [a, b, y, bot, fl] of w.water || []) if (!(fl && game.flags[fl]) && p.x > a && p.x < b && p.y > y + 2 && p.y < bot + 4 && !game.hazT) { game.hazT = .5; damagePlayer(13, 0, { knock: false }); FX.sparks(p.x, y, 10, -1.5, 180, '#bfeaff'); }
}
let drawProp = function (g, q, t) {
  const x = Math.round(q.x), y = Math.round(q.y); if (x < cam.x - 90 || x > cam.x + W + 90) return; g.save(); g.translate(x, y); const hov = Math.sin(t * 2.4 + x) * 1.5;
  switch (q.type) {
    case 'barrel': box(g, OUT, -8, -21, 16, 21); box(g, '#7c2a1b', -7, -20, 14, 19); box(g, '#b8442b', -7, -20, 4, 19); box(g, '#4d1911', -7, -14, 14, 1); box(g, '#4d1911', -7, -7, 14, 1); poly(g, '#f2b929', 0, -13, 4, -8, -4, -8); break;
    case 'ammo': if (q.small) { box(g, OUT, -6, -7, 12, 7); box(g, '#6f7557', -5, -6, 10, 5); box(g, '#f2b929', -2, -5, 4, 2); } else { box(g, OUT, -11, -13, 22, 13); box(g, '#565b45', -10, -12, 20, 11); box(g, '#7f8664', -10, -12, 20, 2); box(g, '#f2b929', -6, -8, 12, 3); box(g, '#22281d', -10, -4, 20, 1); } break;
    case 'nades': box(g, OUT, -9, -10, 18, 10); box(g, '#4a4f3c', -8, -9, 16, 8); for (const k of [-4, 0, 4]) { g.fillStyle = '#c3cbb0'; g.beginPath(); g.arc(k, -9, 2, 0, 7); g.fill(); } break;
    case 'stim': box(g, OUT, -8, -15, 16, 15); box(g, '#d9ddd6', -7, -14, 14, 13); box(g, '#2f9c7a', -2, -12, 4, 9); box(g, '#2f9c7a', -5, -9, 10, 3); break;
    case 'check': { const on = game.check.id === q.id; box(g, OUT, -7, -5, 14, 5); box(g, '#434c53', -6, -4, 12, 3); box(g, '#59646b', -1, -44, 2, 40); poly(g, on ? '#f2b929' : '#4b5358', 1, -44, 18 + Math.sin(t * 3 + x) * 2, -41, 17 + Math.sin(t * 3 + x + 1) * 2, -31, 1, -29); box(g, on ? '#7ee0d0' : '#a3341f', -4, -3, 3, 1); break; }
    case 'wreck': poly(g, OUT, -26, 2, -20, -52, 4, -62, 22, -46, 16, 2); poly(g, '#3b444a', -24, 2, -18, -50, 4, -60, 20, -45, 14, 2); poly(g, '#59646b', -18, -50, 4, -60, 20, -45, 17, -43, 3, -56, -16, -47); poly(g, '#0c0e10', -10, 0, -8, -36, 8, -38, 8, 0); box(g, '#f2b929', -17, -24, 7, 5); box(g, '#f2b929', 10, -24, 5, 5); if (Math.random() < .06) FX.smoke(x + 5, y - 58, 1, 8); break;
    case 'term': { const on = game.flags[q.id]; box(g, OUT, -12, -32, 24, 32); box(g, '#343d43', -11, -31, 22, 30); box(g, '#59646b', -11, -31, 22, 2); box(g, '#0b1518', -8, -27, 16, 12); g.fillStyle = on ? '#7ee0d0' : '#f2b929'; for (let i = 0; i < 3; i++) g.fillRect(-6, -25 + i * 3, 5 + ((t * 6 + i * 3) % 7), 1); box(g, on ? '#7ee0d0' : '#a3341f', -8, -11, 16, 2); box(g, '#59646b', 10, -58, 1, 28); g.strokeStyle = '#8d999e'; g.lineWidth = 1; g.beginPath(); g.arc(10, -58, 7, .5, 2.8); g.stroke(); break; }
    case 'mast': box(g, '#2a353b', -3, -60, 6, 60); g.strokeStyle = '#59646b'; g.lineWidth = 2; g.beginPath(); g.arc(0, -52, 22, .4, 2.7); g.stroke(); box(g, Math.sin(t * 3) > 0 ? '#ff5a3a' : '#5a1f14', -2, -64, 4, 4); break;
    case 'log': if (USE.log(q)) { box(g, OUT, -7, -14 + hov, 14, 12); box(g, '#c7731f', -6, -13 + hov, 12, 10); box(g, '#0c0e10', -4, -11 + hov, 8, 5); box(g, '#ffd27a', -3, -10 + hov, 5, 1); } break;
    case 'jet': case 'armor': case 'cutter': case 'gun': case 'vital': case 'ems': case 'grip': case 'jet2': case 'scorch': if (USE[q.type](q)) { box(g, OUT, -14, -7, 28, 7); box(g, '#434c53', -13, -6, 26, 5); box(g, '#f2b929', -13, -6, 26, 1); g.translate(0, -20 + hov); if (q.type === 'jet') { box(g, OUT, -8, -10, 16, 18); box(g, '#5b666d', -7, -9, 6, 14); box(g, '#5b666d', 1, -9, 6, 14); box(g, '#f2b929', -6, -5, 4, 3); box(g, '#f2b929', 2, -5, 4, 3); } else if (q.type === 'armor') { poly(g, OUT, -10, -9, 10, -9, 8, 6, 0, 11, -8, 6); poly(g, '#59646b', -8, -7, 8, -7, 6, 5, 0, 9, -6, 5); box(g, '#f2b929', -5, -3, 10, 2); } else if (q.type === 'gun') drawGun(g, 'breaker'); else if (q.type === 'scorch') drawGun(g, 'scorcher'); else if (q.type === 'vital') { poly(g, OUT, 0, 9, -11, -2, -10, -9, -4, -11, 0, -7, 4, -11, 10, -9, 11, -2); poly(g, '#ff5a6e', 0, 7, -9, -2, -8, -8, -4, -9, 0, -5, 4, -9, 8, -8, 9, -2); box(g, '#ffd0d4', -6, -7, 3, 2); } else if (q.type === 'ems') { box(g, OUT, -7, -9, 14, 16); box(g, '#2c5f78', -6, -8, 12, 14); box(g, '#8feaff', -4, -6, 8, 2); poly(g, '#8feaff', 1, -3, -3, 2, 0, 2, -1, 5, 3, 0, 0, 0); } else if (q.type === 'grip') { for (const s of [-1, 1]) { box(g, OUT, s * 6 - 5, -7, 10, 14); box(g, '#59646b', s * 6 - 4, -6, 8, 12); box(g, '#c78bff', s * 6 - 3, -2, 6, 3); } } else if (q.type === 'jet2') { box(g, OUT, -9, -9, 18, 16); box(g, '#5b666d', -8, -8, 16, 14); box(g, '#ff9a40', -6, -4, 5, 7); box(g, '#ff9a40', 1, -4, 5, 7); } else { box(g, OUT, -10, -4, 20, 9); box(g, '#c7731f', -9, -3, 11, 7); box(g, '#8d999e', 2, -2, 7, 3); box(g, '#bfeaff', 9, -2, 3, 3); } } break;
    case 'gate': if (!q.isOpen && q.ion) { const X = q.x0 * T - x, Y = q.y0 * T - y, a = q.w * T, b = q.h * T; for (const o of [Y, Y + b - 7]) { box(g, OUT, X - 2, o, a + 4, 7); box(g, '#59646b', X - 1, o + 1, a + 2, 5); } g.globalAlpha = .5 + .15 * Math.sin(t * 11); box(g, '#3aa7ff', X + 4, Y + 7, a - 8, b - 14); g.globalAlpha = 1; g.strokeStyle = '#d8f4ff'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); for (let o = 7; o <= b - 7; o += 6) g.lineTo(X + a * (.3 + k * .2) + Math.sin(t * 19 + o + k * 2) * 3, Y + o); g.stroke(); } Light.add(q.x, q.y - b / 2, 90, '80,170,255', .9); } else if (!q.isOpen) { const X = q.x0 * T - x, Y = q.y0 * T - y, a = q.w * T, b = q.h * T; box(g, '#1b2125', X, Y, a, b); box(g, '#4a555b', X + 2, Y, a - 4, b); if (q.h > 1) for (let k = 4; k < b; k += 12) { box(g, '#2a3238', X + 2, Y + k, a - 4, 3); } for (let k = 0; k < Math.max(a, 8); k += 8) box(g, k % 16 ? '#1b1d1f' : '#d0a437', X + k, Y + (q.h > 1 ? b / 2 - 3 : 2), 8, 5); box(g, '#ff5a3a', X + a / 2 - 2, Y + 3, 4, 2); } break;
    case 'lift': box(g, OUT, -20, -52, 40, 52); box(g, '#343d43', -18, -50, 36, 50); box(g, '#11181b', -13, -44, 26, 44); box(g, '#59646b', -1, -44, 2, 44); box(g, USE.lift(q) ? '#7ee0d0' : '#a3341f', -10, -48, 20, 2); break;
    case 'pod': if (q.id === 'sentry') { box(g, OUT, -9, -3, 18, 3); limb(g, [-6, 0], [0, -16], 3, 3, '#434c53'); limb(g, [6, 0], [0, -16], 3, 3, '#434c53'); g.translate(0, -24); g.scale(q.face, 1); g.rotate(q.aimL); box(g, OUT, -11, -7, 22, 13); box(g, '#59646b', -10, -6, 20, 11); box(g, '#f2b929', -8, -3, 7, 3); const k = -(q.recoil || 0) * 3; box(g, '#14181b', 9 + k, -4, 13, 3); box(g, '#14181b', 9 + k, 1, 13, 3); } else { poly(g, OUT, -13, 0, -11, -38, 0, -46, 11, -38, 13, 0); poly(g, '#434c53', -11, 0, -9, -37, 0, -44, 9, -37, 11, 0); poly(g, '#8d999e', -9, -37, 0, -44, 9, -37, 7, -35, 0, -41, -7, -35); box(g, '#0c0e10', -7, -30, 14, 22); for (let i = 0; i < q.uses; i++) box(g, q.id === 'eat' ? '#717b58' : '#5cc8ff', -5 + i * 6, -27, 4, 16); box(g, '#f2b929', -11, -5, 22, 2); } break;
  }
  g.restore();
};
