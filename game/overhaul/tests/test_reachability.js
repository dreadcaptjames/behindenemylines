// Explores the whole Act I map with real movement physics: walking, jumping, jump jets and ladders.
// Proves the critical path is possible, that ability gates hold, and that no spot traps the player.
const assert = require('assert'), g = require('./load')();
g.run(`
function explore(from, jet, gates) {
  const w = buildAct1(); game.world = w; for (const [k, t, x, y, o] of w.ents) if (t === 'gate' && (gates.includes(o.id) || o.start === 'open')) setGate({ ...o }, true);
  const key = (x, y) => Math.floor(x / T) + ',' + Math.round(y / T), start = key(from[0] * T + 8, from[1] * T), seen = new Map([[start, [from[0] * T + 8, from[1] * T]]]), q = [start], edges = [];
  const lava = (x, y) => w.lava.some(([a, b, l]) => x > a - 4 && x < b + 4 && y > l + 4 && y < l + 60);
  const land = (k, b) => { const n = key(b.x, b.y); edges.push([k, n]); if (!seen.has(n)) { seen.set(n, [b.x, b.y]); q.push(n); } };
  const sim = (k, x, y, dir, jump, jetAt, drop) => { const b = { x, y, vx: 0, vy: jump ? -MOVE.jump : 0, w: 14, h: 42, ground: !jump && !drop, step: 0 }; let used = false; if (drop) b.y += 2;
    for (let i = 0; i < 260; i++) { const t = i / 60; b.vx += Math.max(-MOVE.accel / 60, Math.min(MOVE.accel / 60, dir * MOVE.run - b.vx)); if (jet && jump && !used && t >= jetAt) { b.vy = -MOVE.jet; used = true; } b.vy = Math.min(620, b.vy + MOVE.grav / 60 * (b.vy > 0 ? 1.12 : 1)); w.move(b, 1 / 60, { drop: drop && i < 12 }); if (b.y > w.h * T || lava(b.x, b.y)) return;
      const tx = Math.floor(b.x / T), ty = Math.floor((b.y - 8) / T); if (w.get(tx, ty) === LADDER && i > 2) land(k, { x: tx * T + 8, y: (ty + 1) * T });
      if (b.ground && i > 1) { land(k, b); if (jump || drop || i > 14) return; } } };
  while (q.length) { const k = q.shift(), [x, y] = seen.get(k), tx = Math.floor(x / T), ty = Math.round(y / T);
    for (const d of [-1, 1]) { sim(k, x, y, d, false, 9); for (const j of jet ? [9, .12, .3, .42] : [9]) sim(k, x, y, d, true, j); } for (const j of jet ? [9, .36] : [9]) sim(k, x, y, 0, true, j); if (w.standable(tx, ty)) sim(k, x, y, 0, false, 9, true);
    if (w.get(tx, ty - 1) === LADDER || w.get(tx, ty) === LADDER) for (const s of [-1, 1]) { const n = ty + s; if ((w.get(tx, n - 1) === LADDER || w.get(tx, n) === LADDER) && !w.solid(tx, n - 1)) land(k, { x: tx * T + 8, y: n * T }); } }
  return { seen, edges, start, near: (x, y) => [...seen.values()].some(([a, b]) => Math.hypot(a - x * T - 8, b - y * T) < 34) };
}
// Every reached spot must lead to at least one checkpoint, or the player would be stuck there.
function traps(r, checks) { const back = new Map(); for (const [a, b] of r.edges) (back.get(b) || back.set(b, []).get(b)).push(a); const ok = new Set(), q = []; for (const [k, [x, y]] of r.seen) if (checks.some(c => Math.hypot(x - c[0] * T - 8, y - c[1] * T) < 40)) { ok.add(k); q.push(k); } while (q.length) for (const a of back.get(q.shift()) || []) if (!ok.has(a)) { ok.add(a); q.push(a); } return [...r.seen.keys()].filter(k => !ok.has(k)); }
`);
const S = '[13,44]', checks = '[[17,44],[81,44],[132,44],[166,44],[218,44],[139,64]]';
const r = (jet, gates) => { g.run(`globalThis.RES = explore(${S}, ${jet}, ${JSON.stringify(gates)})`); return (x, y) => g.run(`RES.near(${x},${y})`); };
const trapped = () => g.run(`traps(RES, ${checks}).join(' ')`);
let at = r(false, []); // fresh drop, no equipment
assert(at(66, 27), 'roof transmitter reachable on foot'); assert(at(111, 26), 'jump jets reachable on foot'); assert(!at(153, 9), 'relay needs jump jets'); assert(!at(170, 44), 'gate holds'); assert(!at(80, 57), 'archive sealed'); assert.equal(trapped(), '', 'no traps on foot');
at = r(true, []); assert(at(153, 9), 'relay reachable with jets'); assert(at(197, 64), 'arc cutter reachable'); assert(at(173, 56), 'shotgun reachable'); assert(!at(170, 44), 'wall cannot be jumped'); assert(!at(80, 57), 'archive still sealed'); assert.equal(trapped(), '', 'no traps with jets');
at = r(true, ['gate', 'tunnel', 'hatch']); for (const [x, y, n] of [[230, 44, 'arena'], [255, 44, 'lift'], [80, 57, 'armour'], [195, 44, 'broadcast'], [95, 64, 'message'], [64, 64, 'record'], [194, 38, 'bunker roof']]) assert(at(x, y), n + ' reachable'); assert.equal(trapped(), '', 'no traps with everything open');
console.log('PASS: critical path possible, gates hold, no spot traps the player');
