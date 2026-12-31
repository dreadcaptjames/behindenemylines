'use strict';
// Input: keyboard, mouse, controller and touch feed one set of actions.
// Keys are stored by physical position (KeyboardEvent.code), so WASD sits in the right place on any layout.
const ACTIONS = [ // id, label, devices it can be bound on (k keyboard and mouse, p controller)
  ['left', 'Move left', 'k'], ['right', 'Move right', 'k'], ['up', 'Climb / stand up', 'k'], ['down', 'Crouch / go down', 'k'], ['jump', 'Jump and jets', 'kp'], ['dive', 'Dive', 'kp'], ['prone', 'Go prone', 'kp'], ['fire', 'Fire', 'kp'], ['reload', 'Reload', 'kp'], ['grenade', 'Grenade', 'kp'],
  ['stim', 'Stim', 'kp'], ['use', 'Use', 'kp'], ['strat', 'Stratagems', 'kp'], ['swap', 'Next weapon', 'kp'], ['w1', 'Weapon 1', 'k'], ['w2', 'Weapon 2', 'k'], ['w3', 'Weapon 3', 'k'], ['w4', 'Weapon 4', 'k'], ['map', 'Map', 'kp'], ['pause', 'Pause', 'kp']
];
const actionsFor = d => ACTIONS.filter(a => a[2].includes(d === 'pad' ? 'p' : 'k')).map(a => a[0]);
const PRESETS = {
  kb: {
    'WASD and mouse': { aim: 'mouse', left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], jump: ['Space'], dive: ['ShiftLeft', 'ShiftRight'], prone: ['KeyC'], fire: ['Mouse0', 'KeyF'], reload: ['KeyR'], grenade: ['KeyG', 'Mouse2'], stim: ['KeyV'], use: ['KeyE'], strat: ['KeyQ'], swap: ['KeyX', 'WheelDown'], w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], w4: ['Digit4'], map: ['KeyM', 'Tab'], pause: ['KeyP'] },
    'Left-handed mouse': { aim: 'mouse', left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['ShiftRight', 'Numpad0'], dive: ['Slash', 'Numpad1'], prone: ['Period'], fire: ['Mouse0'], reload: ['Semicolon', 'Numpad4'], grenade: ['Mouse2'], stim: ['KeyL', 'Numpad5'], use: ['Enter', 'Numpad3'], strat: ['Quote', 'Numpad2'], swap: ['Comma', 'WheelDown'], w1: ['Digit7'], w2: ['Digit8'], w3: ['Digit9'], w4: ['Digit0'], map: ['KeyM', 'KeyO'], pause: ['KeyP'] },
    'Keyboard only': { aim: 'auto', left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['KeyZ', 'Space'], dive: ['KeyC'], prone: ['ShiftLeft'], fire: ['KeyX'], reload: ['KeyS'], grenade: ['KeyF'], stim: ['KeyV'], use: ['KeyD'], strat: ['KeyA'], swap: ['KeyQ'], w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], w4: ['Digit4'], map: ['KeyM', 'Tab'], pause: ['KeyP'] }
  },
  pad: { // fire and dive sit under the index fingers, so the right thumb can stay on the aiming stick
    'Standard': { south: false, jump: ['B0'], prone: ['B1'], reload: ['B2'], use: ['B3'], strat: ['B4'], dive: ['B5'], grenade: ['B6'], fire: ['B7'], map: ['B8'], pause: ['B9'], swap: ['B15', 'B11'], stim: ['B12'] },
    'Thumbs on sticks': { south: false, jump: ['B4'], dive: ['B5'], strat: ['B6'], fire: ['B7'], prone: ['B10'], grenade: ['B11'], use: ['B0'], stim: ['B1'], reload: ['B2'], swap: ['B3'], map: ['B8'], pause: ['B9'] },
    'Left-handed': { south: true, fire: ['B6'], grenade: ['B7'], dive: ['B4'], strat: ['B5'], jump: ['B12'], prone: ['B15'], reload: ['B14'], use: ['B13'], stim: ['B0'], swap: ['B2', 'B10'], map: ['B8'], pause: ['B9'] }
  }
};
const clonePreset = (d, n) => { const o = {}; for (const a of actionsFor(d === 'pad' ? 'pad' : 'keys')) o[a] = [...(PRESETS[d][n][a] || [])]; return o; };
const Binds = {
  kb: null, pad: null, kbName: 'WASD and mouse', padName: 'Standard',
  load() {
    const s = store.get('binds', {}) || {}; for (const [d, dev, name] of [['kb', 'keys', 'kbName'], ['pad', 'pad', 'padName']]) { const def = Object.keys(PRESETS[d])[0]; this[name] = typeof s[name] === 'string' ? s[name] : def; const o = this[d] = clonePreset(d, PRESETS[d][this[name]] ? this[name] : def); if (s[d] && typeof s[d] === 'object') for (const a of actionsFor(dev)) if (Array.isArray(s[d][a])) o[a] = s[d][a].filter(k => typeof k === 'string' && k.length < 24).slice(0, 2); }
  },
  save() { store.set('binds', { kb: this.kb, pad: this.pad, kbName: this.kbName, padName: this.padName }); },
  preset(d, n) { this[d] = clonePreset(d, n); this[d + 'Name'] = n; if (d === 'kb') settings.keyAim = PRESETS.kb[n].aim; else settings.southpaw = PRESETS.pad[n].south; store.set('settings', settings); this.save(); },
  // A clash is settled by trading places, so no action silently loses its key.
  assign(d, action, slot, token) {
    const m = this[d], old = m[action][slot]; let note = ''; if (old === token) return '';
    if (m[action].includes(token)) { m[action].reverse(); this.save(); return ''; }
    const other = Object.keys(m).find(a => a !== action && m[a].includes(token)); m[action][slot] = token; m[action] = m[action].filter(Boolean);
    if (other) { const i = m[other].indexOf(token); if (old) { m[other][i] = old; note = `${ACT_LABEL[other]} moved to ${tokenLabel(old)}`; } else { m[other].splice(i, 1); note = m[other].length ? `${tokenLabel(token)} was on ${ACT_LABEL[other]}, which keeps ${tokenLabel(m[other][0])}` : `${ACT_LABEL[other]} now needs a key`; } }
    this[d + 'Name'] = 'Custom'; this.save(); return note;
  },
  clear(d, action, slot) { if (this[d][action].length > slot) { this[d][action].splice(slot, 1); this[d + 'Name'] = 'Custom'; this.save(); } }
};
const ACT_LABEL = Object.fromEntries(ACTIONS.map(a => [a[0], a[1]]));

// ---------------------------------------------------------------- names shown on screen
const KEY_NAMES = { Space: 'SPACE', ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT', Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSPACE', CapsLock: 'CAPS', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', ArrowUp: 'UP', ArrowDown: 'DOWN', Mouse0: 'LEFT CLICK', Mouse1: 'MIDDLE CLICK', Mouse2: 'RIGHT CLICK', Mouse3: 'MOUSE 4', Mouse4: 'MOUSE 5', WheelUp: 'WHEEL UP', WheelDown: 'WHEEL DOWN', Escape: 'ESC' };
const PAD_NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'L3', 'R3', 'D-PAD UP', 'D-PAD DOWN', 'D-PAD LEFT', 'D-PAD RIGHT', 'GUIDE'],
  sony: ['CROSS', 'CIRCLE', 'SQUARE', 'TRIANGLE', 'L1', 'R1', 'L2', 'R2', 'CREATE', 'OPTIONS', 'L3', 'R3', 'D-PAD UP', 'D-PAD DOWN', 'D-PAD LEFT', 'D-PAD RIGHT', 'PS', 'TOUCHPAD'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'MINUS', 'PLUS', 'L3', 'R3', 'D-PAD UP', 'D-PAD DOWN', 'D-PAD LEFT', 'D-PAD RIGHT', 'HOME']
};
const padKind = id => /054c|playstation|dualshock|dualsense|wireless controller/i.test(id) && !/xbox/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-?con/i.test(id) ? 'nintendo' : 'xbox';
const layout = Object.create(null); // what each physical key prints on this person's keyboard
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((v, k) => layout[k] ??= v.toUpperCase())).catch(() => {}); } catch (e) { /* not supported */ }
function tokenLabel(t) {
  if (!t) return ''; if (/^B\d+$/.test(t)) return PAD_NAMES[Input.padKind][+t.slice(1)] || 'BUTTON ' + (+t.slice(1) + 1);
  return KEY_NAMES[t] || layout[t] || t.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();
}
const TOUCH_NAMES = { use: 'USE', strat: 'STRAT', stim: 'STIM', grenade: 'NADE', reload: 'RLD', jump: 'JUMP', dive: 'DIVE', swap: 'SWAP', fire: 'AIM STICK', prone: 'STICK DOWN', down: 'STICK DOWN', up: 'STICK UP', left: 'STICK LEFT', right: 'STICK RIGHT', map: 'MAP' };
const PAD_MOVE = { left: 'STICK LEFT', right: 'STICK RIGHT', up: 'STICK UP', down: 'STICK DOWN' };
const keyName = a => Input.device === 'touch' ? TOUCH_NAMES[a] || a.toUpperCase() : Input.device === 'pad' ? PAD_MOVE[a] || tokenLabel(Binds.pad[a]?.[0]) || 'UNBOUND' : tokenLabel(Binds.kb[a]?.[0]) || 'UNBOUND';

// ---------------------------------------------------------------- live state
const DIRS = { left: 1, right: 1, up: 1, down: 1 };
const MENU_KEYS = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], ok: ['Enter', 'Space', 'NumpadEnter'], back: ['Escape', 'Backspace'] };
const Input = {
  keys: new Set(), fresh: new Set(), padDown: new Set(), padFresh: new Set(), mute: new Set(), held: {}, tapped: {}, touch: {}, queue: new Set(), mouse: { x: W / 2, y: H / 2, seen: false },
  padAim: null, touchAim: null, throwAim: null, device: 'keys', padKind: 'xbox', padIndex: null, ctx: 'menu',
  tap(a) { return !!this.tapped[a]; }, down(a) { return !!this.held[a]; }, press(a) { this.queue.add(a); },
  mouseAim() { return this.device === 'keys' && this.mouse.seen && settings.keyAim !== 'auto'; },
  context: () => panel() || Scene.id || game.state !== 'play' || game.map ? 'menu' : game.strat.open ? 'code' : 'play',
  readPad() {
    const pads = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false), busy = p => p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > .5), pad = pads.find(busy) || pads.find(p => p.index === this.padIndex) || pads[0], now = new Set(); this.padAim = null; this.padObj = pad || null; // whichever controller was touched last is the one in use
    if (pad) {
      if (this.padIndex !== pad.index) { this.padIndex = pad.index; this.padKind = padKind(pad.id || ''); }
      pad.buttons.forEach((b, i) => { if (b.pressed || b.value > .45) now.add('B' + i); }); const ax = i => pad.axes[i] || 0, sw = settings.southpaw, [mx, my, lx, ly] = sw ? [ax(2), ax(3), ax(0), ax(1)] : [ax(0), ax(1), ax(2), ax(3)];
      if (mx < -.35) now.add('left'); if (mx > .35) now.add('right'); if (my < -.6 && Math.abs(my) > Math.abs(mx)) now.add('up'); if (my > .6 && Math.abs(my) > Math.abs(mx)) now.add('down');
      if (Math.hypot(lx, ly) > .3) this.padAim = Math.atan2(ly, lx); if (now.size || this.padAim !== null) this.setDevice('pad');
    } else if (this.padIndex !== null) { this.padIndex = null; if (this.device === 'pad') { this.setDevice('keys'); if (game.state === 'play') { game.state = 'pause'; Menu.i = 0; } game.toast('CONTROLLER DISCONNECTED', 3); } }
    this.padFresh = new Set([...now].filter(t => !this.padDown.has(t))); this.padDown = now;
  },
  setDevice(d) { if (this.device !== d) { this.device = d; document.body?.setAttribute?.('data-device', d); } },
  poll() {
    this.readPad(); if (Controls.capture) { Controls.feedPad(this.padFresh); this.fresh.clear(); this.queue.clear(); this.held = {}; this.tapped = {}; return; }
    const ctx = this.context(), menu = ctx === 'menu'; if (menu !== (this.ctx === 'menu')) for (const t of [...this.keys, ...this.padDown]) if (!this.fresh.has(t)) this.mute.add(t); this.ctx = ctx; // a press that closed a menu must not also act in the game
    for (const t of this.mute) if (!this.keys.has(t) && !this.padDown.has(t)) this.mute.delete(t);
    const set = {}, add = (a, ...l) => { (set[a] ||= []).push(...l); };
    if (menu) { for (const a in MENU_KEYS) add(a, ...MENU_KEYS[a]); for (const [a, i] of [['up', 12], ['down', 13], ['left', 14], ['right', 15], ['ok', 0], ['back', 1]]) add(a, 'B' + i); for (const a in DIRS) add(a, a); if (Scene.id || game.state === 'epilogue') add('use', ...Binds.kb.use, ...Binds.pad.use); for (const a of ['map', 'pause']) add(a, ...Binds.kb[a].filter(k => !Object.values(MENU_KEYS).flat().includes(k)), ...Binds.pad[a]); add('pause', 'Escape', 'B9'); }
    else {
      for (const a in Binds.kb) add(a, ...Binds.kb[a]); for (const a in DIRS) add(a, a); add('pause', 'Escape', 'B9'); // these two always pause, whatever is rebound
      if (ctx === 'code') { for (const [a, k, i] of [['up', 'ArrowUp', 12], ['down', 'ArrowDown', 13], ['left', 'ArrowLeft', 14], ['right', 'ArrowRight', 15]]) add(a, k, 'B' + i); for (const a in Binds.pad) add(a, ...Binds.pad[a].filter(t => !['B12', 'B13', 'B14', 'B15'].includes(t))); } // the D-pad enters codes here, and is free for shortcuts the rest of the time
      else for (const a in Binds.pad) add(a, ...Binds.pad[a]); if (!Object.values(Binds.kb).flat().includes('Enter')) add('ok', 'Enter');
    }
    const names = new Set([...Object.keys(set), ...Object.keys(this.held), ...Object.keys(this.touch)]); for (const a of names) { const l = set[a] || [], live = t => (this.keys.has(t) || this.padDown.has(t)) && !this.mute.has(t); const now = l.some(live) || !!this.touch[a] || (a === 'fire' && !!this.touchAim?.fire); this.tapped[a] = l.some(t => (this.fresh.has(t) || this.padFresh.has(t)) && !(this.mute.has(t) && !this.fresh.has(t))) || this.queue.has(a) || (!!this.touch[a] && !this.held[a]) || (a === 'fire' && now && !this.held[a] && !!this.touchAim?.fire); this.held[a] = now; }
    for (const a of this.queue) this.tapped[a] = true; this.queue.clear(); this.fresh.clear();
  },
  resets: [], clear() { this.keys.clear(); this.fresh.clear(); this.queue.clear(); this.resets.forEach(f => f()); this.touch = {}; this.touchAim = null; this.throwAim = null; },
  rumble(strong, weak, ms) { if (!settings.rumble || this.device !== 'pad') return; try { this.padObj?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch (e) { /* not supported */ } }
};
// Gentle help for sticks and keys: bends aim toward a visible enemy that is already nearly lined up.
function assistAim(ox, oy, a, cone, pull) {
  let best = null, bs = 9; for (const e of game.enemies) { if (e.dead || (e.boss && !e.awake)) continue; const y = e.y - (e.fly ? 0 : e.h * .62), d = Math.hypot(e.x - ox, y - oy); if (d > 420 || d < 12) continue; const q = Math.atan2(y - oy, e.x - ox), k = Math.abs(angDiff(q, a)); if (k > cone || k + d / 900 > bs || game.world.ray(ox, oy, e.x, y)) continue; bs = k + d / 900; best = q; } return best === null ? null : a + angDiff(best, a) * pull;
}

// ---------------------------------------------------------------- controls screen
const Controls = {
  open: false, tab: 'keys', cur: null, capture: null, note: '', noteT: 0, items: [],
  show() { this.open = true; this.tab = Input.device; this.cur = null; this.note = ''; }, close() { this.open = false; this.capture = null; },
  say(s) { this.note = s; this.noteT = 4.5; },
  build() { // every button on the screen, with its place; drawing, mouse, keys, controller and touch all use this list
    const L = [], B = (id, x, y, w, h, label, act, o = {}) => L.push({ id, x, y, w, h, label, act, ...o }); ['keys', 'pad', 'touch'].forEach((t, i) => B('tab' + t, 330 + i * 210, 82, 200, 42, ['Keyboard and mouse', 'Controller', 'Touch'][i], () => { this.tab = t; this.cur = 'tab' + t; }, { on: this.tab === t }));
    const d = this.tab === 'pad' ? 'pad' : 'kb', flip = k => () => { settings[k] = !settings[k]; store.set('settings', settings); };
    if (this.tab !== 'touch') {
      const acts = actionsFor(this.tab), n = Math.ceil(acts.length / 2), h = this.tab === 'pad' ? 54 : 41; acts.forEach((a, i) => { const x = i < n ? 60 : 660, y = 146 + (i % n) * h; for (const s of [0, 1]) { const t = Binds[d][a][s]; B(a + s, x + 236 + s * 164, y, 156, h - 7, this.capture?.a === a && this.capture.s === s ? 'Press now' : tokenLabel(t) || (s ? '+' : 'Not set'), () => { this.capture = { d, a, s: Math.min(s, Binds[d][a].length), t: 6 }; Input.fresh.clear(); }, { bind: [d, a, s], row: s ? null : [ACT_LABEL[a], x, y + h / 2 + 4, !Binds[d][a].length], dim: !t, hot: this.capture?.a === a && this.capture.s === s }); } });
      const y = 574, names = Object.keys(PRESETS[d]), nm = Binds[d + 'Name']; B('preset', 60, y, 400, 44, 'Layout: ' + nm, () => { const k = names[(names.indexOf(nm) + 1) % names.length]; Binds.preset(d, k); this.say(PRESET_NOTE[k]); });
      if (d === 'kb') B('aim', 480, y, 330, 44, 'Aim: ' + (settings.keyAim === 'auto' ? 'automatic' : 'mouse'), () => { settings.keyAim = settings.keyAim === 'auto' ? 'mouse' : 'auto'; store.set('settings', settings); }); else { B('assist', 480, y, 240, 44, 'Aim assist: ' + (settings.assist ? 'on' : 'off'), flip('assist')); B('rumble', 740, y, 220, 44, 'Vibration: ' + (settings.rumble ? 'on' : 'off'), flip('rumble')); B('south', 980, y, 240, 44, 'Swap sticks: ' + (settings.southpaw ? 'on' : 'off'), flip('southpaw')); }
    } else { B('mirror', 340, 210, 600, 56, 'Sides: ' + (settings.touchFlip ? 'aim on the left, move on the right' : 'move on the left, aim on the right'), () => { flip('touchFlip')(); applyTouch(); }); B('size', 340, 286, 600, 56, `Button size: ${Math.round((settings.touchSize || 1) * 100)}%`, () => { settings.touchSize = (settings.touchSize || 1) >= 1.25 ? .85 : Math.round(((settings.touchSize || 1) + .1) * 100) / 100; store.set('settings', settings); applyTouch(); }); B('fade', 340, 362, 600, 56, `Button opacity: ${Math.round((settings.touchFade || .9) * 100)}%`, () => { settings.touchFade = (settings.touchFade || .9) >= .99 ? .4 : Math.min(1, Math.round(((settings.touchFade || .9) + .15) * 100) / 100); store.set('settings', settings); applyTouch(); }); B('assist', 340, 438, 600, 56, 'Aim assist: ' + (settings.assist ? 'on' : 'off'), flip('assist')); }
    B('back', 60, 638, 200, 46, 'Back', () => this.close()); this.items = L; if (!L.some(i => i.id === this.cur)) this.cur = this.tab === 'touch' ? 'mirror' : L.find(i => i.bind).id;
  },
  at(x, y) { return this.items.find(i => x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h); },
  update(dt) {
    this.noteT = Math.max(0, this.noteT - dt); if (this.capture) { this.capture.t -= dt; if (this.capture.t <= 0) { this.capture = null; this.say('Cancelled'); } return; } this.build(); const I = Input, c = this.items.find(i => i.id === this.cur);
    if (I.tap('back') || I.tap('pause')) return this.close(); if (I.tap('ok')) { Snd.init(); Snd.play('key'); c.act(); this.build(); return; }
    for (const [a, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (I.tap(a)) { let b = null, bs = 1e9; for (const q of this.items) { if (q === c) continue; const vx = q.x + q.w / 2 - c.x - c.w / 2, vy = q.y + q.h / 2 - c.y - c.h / 2, f = vx * dx + vy * dy, s = Math.abs(vx * dy) + Math.abs(vy * dx); if (f < 8 || (dx && s > 30)) continue; const k = f + s * (dx ? 3 : .7); if (k < bs) { bs = k; b = q; } } if (b) { this.cur = b.id; Snd.play('key'); } }
  },
  take(token) { // a key, click or button arrived while waiting for one
    const c = this.capture; if (!c) return; this.capture = null; const note = Binds.assign(c.d, c.a, c.s, token); this.say(note || `${ACT_LABEL[c.a]} is now ${tokenLabel(token)}`); Input.mute.add(token); Snd.play('ready', .6); this.build();
  },
  feedPad(fresh) { const t = [...fresh].find(k => /^B\d+$/.test(k)); if (t && this.capture.d === 'pad') this.take(t); },
  key(code, e) { // returns true when the key was used by the screen itself
    const c = this.capture; if (!c) return false; if (code === 'Escape') { this.capture = null; this.say('Cancelled'); Input.mute.add('Escape'); } else if (code === 'Delete' || code === 'Backspace') { Binds.clear(c.d, c.a, c.s); this.capture = null; this.say('Cleared'); Input.mute.add(code); } else if (c.d === 'pad') this.say('Press a button on the controller, or ESC to cancel'); else if (/^(Control|Alt|Meta|OS|F\d)/.test(code)) this.say('The browser reserves that key. Try another.'); else { if (e?.key?.length === 1) layout[code] = e.key.toUpperCase(); this.take(code); } return true;
  },
  draw() {
    this.build(); R('rgba(6,9,11,.95)', 0, 0, 1280, 720); txt('CONTROLS', 60, 60, 46, GOLD, 'left', 800); const pad = Input.padObj; if (this.tab === 'pad') txt(pad ? { xbox: 'Xbox-style controller', sony: 'PlayStation controller', nintendo: 'Nintendo controller' }[Input.padKind] + ' connected' : 'No controller found. Connect one and press any button.', 1220, 56, 22, pad ? '#6ef0c0' : DIM, 'right', 600);
    for (const i of this.items) { const cur = i.id === this.cur; if (i.row) txt(i.row[0], i.row[1], i.row[2], 23, i.row[3] ? WARN : PALE, 'left', 600); R(i.hot ? '#7a2c1c' : cur ? GOLD : i.on ? '#3d4a50' : i.dim ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.12)', i.x, i.y, i.w, i.h); let n = i.h > 45 ? 23 : 20; ui.font = F(n); const w = ui.measureText(i.label).width; if (w > i.w - 14) n = Math.floor(n * (i.w - 14) / w); txt(i.label, i.x + i.w / 2, i.y + i.h / 2 + n * .35, n, i.hot ? '#fff' : cur ? INK : i.dim ? DIM : PALE, 'center'); }
    const c = this.capture; txt(c ? `Press a ${c.d === 'pad' ? 'controller button' : 'key or mouse button'} for ${ACT_LABEL[c.a].toLowerCase()}. ESC cancels, DELETE clears. ${Math.ceil(c.t)}` : this.noteT > 0 ? this.note : this.tab === 'touch' ? 'These apply when you play by touch.' : this.tab === 'pad' ? 'Movement and aim use the sticks. The D-pad enters stratagem codes.' : 'Stratagem codes use your movement keys or the arrow keys. ESC always pauses.', 1220, 668, 22, c || this.noteT > 0 ? GOLD : DIM, 'right', 600);
  }
};
const PRESET_NOTE = { 'WASD and mouse': 'Left hand moves, right hand aims', 'Left-handed mouse': 'Arrow keys or numpad on the right, mouse on the left', 'Keyboard only': 'Arrows move, and aim finds targets for you', 'Standard': 'Face buttons act, shoulders fire, dive and throw', 'Thumbs on sticks': 'Jump, dive and fire without leaving the sticks', 'Left-handed': 'Sticks and triggers swapped' };
function applyTouch() { const r = document.getElementById('touch'); if (!r?.classList) return; r.classList.toggle('flip', !!settings.touchFlip); r.style.setProperty('--s', settings.touchSize || 1); r.style.setProperty('--o', settings.touchFade || .9); }
Binds.load();
