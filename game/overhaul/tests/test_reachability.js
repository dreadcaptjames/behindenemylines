// Explores each act's whole map with real movement physics: walking, jumping, jump jets, ladders and wall climbing.
// Proves the critical path is possible, that ability gates hold, and that no spot traps the player.
// Usage: node test_reachability.js [act]   (no argument runs all three)
const assert = require('assert'), g = require('./load')();
g.run(`
function explore(actNo, from, o) {
  game.act = actNo; game.flags = o.flags || {}; const w = act().build(); game.world = w; for (const [k, t, x, y, q] of w.ents) if (t === 'gate' && (o.gates.includes(q.id) || q.start === 'open' || (q.open && !q.cut && game.flags[q.open]))) setGate({ ...q }, true);
  const key = (x, y, s = '') => s + Math.floor(x / T) + ',' + Math.round(y / T), start = key(from[0] * T + 8, from[1] * T), seen = new Map([[start, [from[0] * T + 8, from[1] * T]]]), q = [start], edges = [];
  const bad = (x, y) => (w.lava || []).some(([a, b, l, bot]) => x > a - 4 && x < b + 4 && y > l + 4 && y < bot + 20) || (o.dry && (w.water || []).some(([a, b, l, bot, f]) => f && !game.flags[f] && x > a && x < b && y > l + 2 && y < bot + 4));
  const land = (k, x, y, s) => { const n = key(x, y, s); edges.push([k, n]); if (!seen.has(n)) { seen.set(n, [x, y, s]); q.push(n); } };
  const sim = (k, x, y, dir, jump, jetAt, drop, kick) => { const b = { x, y, vx: kick ? -kick * 185 : 0, vy: kick ? -MOVE.jump * .98 : jump ? -MOVE.jump : 0, w: 14, h: 42, ground: !jump && !drop && !kick, step: 0 }; let used = false; if (drop) b.y += 2;
    for (let i = 0; i < 300; i++) { const t = i / 60; if (!kick || t > .13) b.vx += Math.max(-MOVE.accel / 60, Math.min(MOVE.accel / 60, dir * MOVE.run - b.vx)); if (o.jet && (jump || kick) && !used && t >= jetAt) { b.vy = -MOVE.jet; used = true; } b.vy = Math.min(620, b.vy + MOVE.grav / 60 * (b.vy > 0 ? 1.12 : 1)); w.move(b, 1 / 60, { drop: drop && i < 12 }); if (b.y > w.h * T || bad(b.x, b.y)) return;
      const tx = Math.floor(b.x / T), ty = Math.floor((b.y - 8) / T); if (w.get(tx, ty) === LADDER && i > 2) land(k, tx * T + 8, (ty + 1) * T);
      if (o.grip && !b.ground && dir && b.wall === dir && b.vy > -60 && i > 4 && w.solidPx(b.x + dir * 10, b.y - 20)) { land(k, b.x, b.y, dir > 0 ? 'R' : 'L'); return; }
      if (b.ground && i > 1) { land(k, b.x, b.y); if (jump || drop || kick || i > 14) return; } } };
  while (q.length) { const k = q.shift(), [x, y, s] = seen.get(k), tx = Math.floor(x / T), ty = Math.round(y / T);
    if (s) { const d = s === 'R' ? 1 : -1; for (const dir of [d, -d]) for (const j of o.jet ? [9, .3] : [9]) sim(k, x, y, dir, false, j, false, d); sim(k, x - d, y, 0, false, 9, true); continue; }
    for (const d of [-1, 1]) { sim(k, x, y, d, false, 9); for (const j of o.jet ? [9, .12, .3, .42] : [9]) sim(k, x, y, d, true, j); } for (const j of o.jet ? [9, .36] : [9]) sim(k, x, y, 0, true, j); if (w.standable(tx, ty)) sim(k, x, y, 0, false, 9, true);
    if (w.get(tx, ty - 1) === LADDER || w.get(tx, ty) === LADDER) for (const s of [-1, 1]) { const n = ty + s; if ((w.get(tx, n - 1) === LADDER || w.get(tx, n) === LADDER) && !w.solid(tx, n - 1)) land(k, tx * T + 8, n * T); } }
  return { seen, edges, near: (x, y) => [...seen.values()].some(([a, b]) => Math.hypot(a - x * T - 8, b - y * T) < 34) };
}
// Every reached spot must lead back to a checkpoint, or the player would be stuck there.
function traps(r) { const checks = game.world.ents.filter(e => e[1] === 'check').map(e => [e[2], e[3]]), back = new Map(); for (const [a, b] of r.edges) (back.get(b) || back.set(b, []).get(b)).push(a); const ok = new Set(), q = []; for (const [k, [x, y]] of r.seen) if (checks.some(c => Math.hypot(x - c[0], y - c[1]) < 40)) { ok.add(k); q.push(k); } while (q.length) for (const a of back.get(q.shift()) || []) if (!ok.has(a)) { ok.add(a); q.push(a); } return [...r.seen.keys()].filter(k => !ok.has(k)); }
`);
const go = (act, from, o) => { g.run(`globalThis.RES = explore(${act}, ${JSON.stringify(from)}, ${JSON.stringify({ gates: [], ...o })})`); return (x, y) => g.run(`RES.near(${x},${y})`); };
const noTraps = n => assert.equal(g.run("traps(RES).join(' ')"), '', 'trapped: ' + n), yes = (at, l) => { for (const [x, y, n] of l) assert(at(x, y), 'should reach ' + n); }, no = (at, l) => { for (const [x, y, n] of l) assert(!at(x, y), 'should NOT reach ' + n); };
// Every pickup, record, terminal and lift must be reachable once everything is open.
const all = (at, act) => { for (const [t, x, y, id] of g.run(`game.world.ents.filter(e => e[0] === 'p' && !['gate', 'barrel', 'mast', 'wreck', 'ilse'].includes(e[1])).map(e => [e[1], (e[2] - 8) / T, e[3] / T, e[4]?.id])`)) assert(at(x, y), `act ${act}: ${t} ${id ?? ''} at ${x},${y} unreachable`); };
const RUNS = {
  1() {
    const S = [13, 44]; let at = go(1, S, {}); yes(at, [[66, 27, 'roof transmitter'], [111, 26, 'jump jets']]); no(at, [[153, 9, 'relay without jets'], [170, 44, 'past the gate'], [80, 57, 'archive']]); noTraps('on foot');
    at = go(1, S, { jet: true }); yes(at, [[153, 9, 'relay'], [197, 64, 'arc cutter'], [173, 56, 'shotgun']]); no(at, [[170, 44, 'over the wall'], [80, 57, 'archive']]); noTraps('with jets');
    at = go(1, S, { jet: true, gates: ['gate', 'tunnel', 'hatch'] }); no(at, [[47, 64, 'ion vault']]); at = go(1, S, { jet: true, gates: ['gate', 'tunnel', 'hatch', 'ion1'] }); all(at, 1); noTraps('all open');
  },
  2() {
    const S = [10, 26]; let at = go(2, S, { jet: true }); yes(at, [[25, 26, 'uplink']]); no(at, [[47, 26, 'intake']]); noTraps('arrival');
    at = go(2, S, { jet: true, flags: { bore: 1 } }); yes(at, [[108, 22, 'EMS'], [102, 38, 'junction Alpha'], [92, 31, 'plasma gun']]); no(at, [[146, 38, 'junction Beta'], [35, 16, 'vitality'], [155, 38, 'reactor']]); noTraps('before EMS');
    at = go(2, S, { jet: true, flags: { bore: 1, ev_cells: 1, sc_cells: 1 }, gates: ['ion4'] }); yes(at, [[146, 38, 'junction Beta']]); no(at, [[155, 38, 'reactor']]); noTraps('after EMS');
    at = go(2, S, { jet: true, flags: { bore: 1, ev_cells: 1, sc_cells: 1, power: 1 }, gates: ['ion2', 'ion3', 'ion4'] }); yes(at, [[151, 82, 'magnetic grips'], [195, 82, 'chimney foot']]); no(at, [[220, 56, 'reactor heart without grips']]); noTraps('reactor');
    at = go(2, S, { jet: true, grip: true, flags: { bore: 1, ev_cells: 1, sc_cells: 1, power: 1 }, gates: ['ion2', 'ion3', 'ion4'] }); all(at, 2); noTraps('all open');
  },
  3() {
    const S = [11, 29], K = { jet: true, grip: true }; let at = go(3, S, K); yes(at, [[62, 29, 'freight node']]); no(at, [[74, 29, 'platform']]); noTraps('arrival');
    at = go(3, S, { ...K, dry: true, flags: { freight: 1, ev_train: 1 } }); yes(at, [[191, 29, 'Pump Alpha dry'], [120, 18, 'Pump Beta dry']]); no(at, [[176, 52, 'conversion works']]); at = go(3, S, { ...K, flags: { freight: 1, ev_train: 1 } }); noTraps('in the water');
    at = go(3, S, { ...K, flags: { freight: 1, ev_train: 1, pumps: 1 } }); yes(at, [[222, 52, 'recording booth']]); no(at, [[249, 35, 'shelter comms before the booth scene']]); noTraps('at the booth');
    at = go(3, S, { ...K, flags: { freight: 1, ev_train: 1, pumps: 1, sc_booth: 1 } }); yes(at, [[249, 35, 'shelter comms']]); no(at, [[279, 52, 'quarantine line']]); noTraps('drained');
    at = go(3, S, { ...K, flags: { freight: 1, ev_train: 1, pumps: 1, sc_booth: 1, shelter: 1 } }); yes(at, [[279, 52, 'Overseer arena']]); no(at, [[316, 52, 'refuge early']]);
    at = go(3, S, { ...K, flags: { freight: 1, ev_train: 1, pumps: 1, sc_booth: 1, shelter: 1, overseer: 1 }, gates: ['ion5'] }); all(at, 3); noTraps('all open');
  }
};
for (const n of process.argv[2] ? [process.argv[2]] : [1, 2, 3]) { RUNS[n](); console.log(`PASS: act ${n} can be completed, gates hold, everything is reachable, nothing traps the player`); }
