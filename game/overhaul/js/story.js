'use strict';
// Story: the radio queue, the quiet scenes, the mission log and the ending.
//
// The thread, for anyone writing more of it: Project Silence turns colonists into soldiers who obey a radio signal,
// fitted with Automaton hardware so that witnesses blame the enemy. Relay Delta-9 carried the signal. Shelter Twelve
// cut it to save themselves. Mission Control sends the Helldiver to repair it, and the Helldiver does.
const CAP = ['command', 'SES JUDGMENT OF DAWN'], CTL = ['control', 'MISSION CONTROL'], HD = ['helldiver', 'HELLDIVER'], SUB = ['subject', 'SUBJECT 88'], SH = ['survivor', 'SHELTER TWELVE'];

// ---------------------------------------------------------------- radio
// Story lines wait for a lull and survive deaths, lifts and reloads. Urgent ones (equipment, boss taunts) play at once.
function say(lines, now = false) {
  const l = lines.map(q => ({ who: q[0], name: q[1], text: q[2], now })); if (!now) { game.radio.push(...l); return; }
  let i = game.radio.findIndex(r => r.t === undefined && !r.now); if (i < 0) i = game.radio.length; game.radio.splice(i, 0, ...l);
}
function inFight() { const p = game.p; if (game.boss || game.event) return true; return game.enemies.some(e => !e.dead && !e.still && (e.see || e.wind > 0 || e.shotsLeft > 0 || (e.type === 'crawler' && e.alert > 0) || (e.swing > 0)) && Math.abs(e.x - p.x) < 520 && Math.abs(e.y - p.y) < 300); }
function logLine(r) { if (r.who === 'record') return; if (!game.heard.some(h => h.text === r.text)) game.heard.push({ who: r.who, name: r.name, text: r.text, act: game.act }); }
const readTime = r => 2.3 + r.text.length * .06;
function updateRadio(dt) {
  game.lull = inFight() ? 0 : (game.lull || 0) + dt; const r = game.radio[0]; if (!r || game.p.dead > 0 || (game.strat.open && Input.device === 'touch')) return;
  if (r.t === undefined) { if (!r.now && game.lull < 1.1) return; r.t = 0; Snd.play('radio'); logLine(r); }
  r.t += dt; if (r.t > readTime(r) || (Input.tap('ok') && r.t > .25)) game.radio.shift();
}
const radioHeld = () => game.radio.length > 0 && game.radio[0].t === undefined;

// ---------------------------------------------------------------- scenes
// A scene stops the fight, frames the moment and moves on when the player does.
const SCENES = {
  lift: { act: 1, when: (p, F) => F.warden && p.x > 249 * T && p.y > 40 * T, at: [253, 42], lines: [
    [...HD, 'The lift log is still running. Colonists sent down: two thousand, one hundred and fourteen. Colonists brought up: none.'],
    [...CAP, 'That cannot be right. Those people were evacuated. I signed the report myself.'],
    [...CTL, 'Helldiver, your mission is complete. The relay is carrying again. Step away from the lift and wait for extraction.'],
    [...CAP, 'Control, there are two thousand names on that log.'],
    [...CTL, 'Judgment of Dawn, clear this channel.'],
    [...HD, 'Nobody has come up in eleven days. I am going down.']],
    world(g, t) { const x = 253 * T, y = 38 * T + Math.sin(t * 2); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(80,220,200,.13)'; g.beginPath(); g.moveTo(x + 28, 41 * T); g.lineTo(x + 40, 41 * T); g.lineTo(x + 46, y + 14); g.lineTo(x - 46, y + 14); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(6,30,34,.9)'; g.fillRect(x - 48, y - 30, 96, 44); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(150,255,235,.95)'; g.fillRect(x - 48, y - 30, 96, 1); g.font = '700 9px Arial'; g.textAlign = 'center'; g.fillText('DOWN  2114', x, y - 14); g.fillStyle = 'rgba(255,120,90,.95)'; g.fillText('UP  0', x, y - 1); g.fillStyle = 'rgba(150,255,235,.5)'; for (let i = 0; i < 8; i++) g.fillRect(x - 42 + i * 11, y + 6, 4 + hash(i + Math.floor(t * 3)) * 5, 1); g.restore(); } },
  cells: { act: 2, when: (p, F) => F.ev_cells && p.x > 90 * T && p.x < 126 * T && p.y < 24 * T, at: [101, 19], lines: [
    [...SUB, 'Is it over? It was quiet for eleven days. Then the voice came back on, and all of us stood up.'],
    [...HD, 'The relay. I turned the relay back on.'],
    [...SUB, 'My name is Ilse Marren. I poured steel. I am saying it while I still have it.'],
    [...HD, 'Who did this to you?'],
    [...SUB, 'The ones who came to evacuate us. They give you machine parts, so that whoever finds you will blame the machines.'],
    [...SUB, 'Some of us got to Shelter Twelve. They cut the relay to stop the voice. My daughter is with them. She counts the trains.'],
    [...CAP, 'Control. What is Project Silence?'],
    [...CTL, 'A question you are not cleared to ask.'],
    [...SUB, 'Tell her my name. She will know you are real if you know my name.']] },
  booth: { act: 3, when: p => p.x > 218.5 * T && p.x < 226 * T && p.y > 47 * T, at: [222, 48], lines: [
    [...HD, 'A recording booth. Evacuation messages, one for every train.'],
    ['speaker', 'EVACUATION SERVICE // TAKE 31', 'Welcome aboard. Please remain seated. You are being taken to safety.'],
    ['speaker', 'EVACUATION SERVICE // TAKE 32', 'Welcome aboard. Please... no, again. How many cars are left? Fine. Keep rolling.'],
    [...HD, 'I know that voice. Control. It has been you the whole time.'],
    [...CTL, 'We are losing this war one volunteer at a time. Silence gives us soldiers who do not question, do not tire, and do not come home in boxes on the evening news.'],
    [...CTL, 'The Automaton invasion gave us cover. The relay gave us command. Nine more colonies are ready, and you have already switched it on.'],
    [...HD, 'They were not volunteers.'],
    [...CAP, 'Control, this is Judgment of Dawn. We heard all of that. So did my crew.'],
    [...CTL, 'Then you all understand what you are part of. The Overseer will finish this. Shelter Twelve ends tonight.']] },
  end: { act: 3, at: [316, 49], lines: [
    [...SH, 'We told the children every train meant rescue. After a while we were only saying it for ourselves.'],
    ['child', 'NELL MARREN', 'Did you come on a train? Is my mum with you? She pours steel.'],
    [...HD, 'She gave me her name to bring to you. Ilse Marren. She is how I found this door.'],
    ['child', 'NELL MARREN', 'That is her. That is really her name.'],
    [...SH, 'The transmitter still works. It reaches everything the relay does. What do we say?'],
    ['helldiver', 'HELLDIVER // ALL SHIPS, ALL CHANNELS', 'This is Delta-9. The colonists were not evacuated. They were taken, by us. I am sending you the proof, and I am sending you their names.'],
    [...CTL, 'Cut that transmission. Judgment of Dawn, you will fire on that shelter. That is an order.'],
    [...CAP, 'Judgment of Dawn, to all ships. We are refusing that order, and we are repeating that broadcast. Who is with us?'],
    [...CAP, 'Listen to that, Helldiver. That is every ship in the sector. The shuttles are on their way. Real ones, this time.']],
    world(g, t) { if (Scene.i < 5) return; const x = 311 * T, y = 46 * T, k = Scene.i > 6 ? 2 : 1; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const u = (t * .45 * k + i / 6) % 1; g.strokeStyle = `rgba(255,220,130,${(1 - u) * .55})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, u * 300, 0, 7); g.stroke(); } g.restore(); Light.add(x, y, 260, '255,220,140', .6); },
    then: () => Epilogue.start() }
};
const Scene = {
  id: null, i: 0, t: 0, bars: 0,
  get cur() { return this.id ? SCENES[this.id] : null; },
  ready(id) { const p = game.p, s = SCENES[id]; return !this.id && s.act === game.act && !game.flags['sc_' + id] && s.when?.(p, game.flags) && p.dead <= 0 && p.ground && p.dive <= 0 && !p.ladder && !game.strat.open && !game.boss && !game.event; },
  check() { // begins once the shooting stops and the radio has had its say
    if (this.id) return; for (const id in SCENES) if (SCENES[id].when && this.ready(id) && game.lull > .8 && !game.radio.length) return this.start(id);
  },
  start(id) { const p = game.p; this.id = id; this.i = 0; this.t = 0; p.vx = 0; p.ball = null; p.reload = 0; setStance(p, 0); const x = this.cur.at[0] * T; if (Math.abs(x - p.x) > 30) p.face = Math.sign(x - p.x); p.aim = p.face > 0 ? .5 : Math.PI - .5; game.shots = game.shots.filter(s => s.team === 0); game.hint = ''; game.near = null; Snd.play('radio'); this.note(); },
  note() { const [who, name, text] = this.cur.lines[this.i]; logLine({ who, name, text }); },
  next() { if (this.t < .2) return; const full = this.cur.lines[this.i][2].length / 52; if (this.t < full) { this.t = full + .01; return; } this.i++; this.t = 0; if (this.i >= this.cur.lines.length) return this.finish(); Snd.play('radio'); this.note(); },
  skip() { while (++this.i < this.cur.lines.length) this.note(); this.finish(); }, // nothing is lost: every line is kept in the mission log
  finish() { const id = this.id, s = this.cur; game.flags['sc_' + id] = true; this.id = null; Input.mute = new Set([...Input.keys, ...Input.padDown]); saveGame(); s.then?.(); },
  update(dt) {
    const p = game.p, I = Input, s = this.cur; this.t += dt; game.t += dt; if (I.tap('pause') || I.tap('back')) return this.skip(); if (I.tap('ok') || I.tap('use')) { this.next(); if (!this.id) return; }
    p.vy = Math.min(600, p.vy + MOVE.grav * dt); p.vx = 0; game.world.move(p, dt); p.recoil = damp(p.recoil, 0, 13, dt); p.holster = damp(p.holster, 1, 5, dt); heroPose(p, dt); for (const e of game.enemies) { e.flash = 0; e.move = damp(e.move, 0, 8, dt); } FX.update(dt);
    const w = game.world, tx = lerp(p.x, s.at[0] * T, .62) - W / 2, ty = lerp(p.y - 24, s.at[1] * T, .5) - H * .46; cam.x = clamp(damp(cam.x, tx, 2.6, dt), 0, w.w * T - W); cam.y = clamp(damp(cam.y, ty, 2.6, dt), 0, w.h * T - H); cam.shake = 0; cam.kick = 0;
  },
  draw(dt) { // letterbox and one line at a time
    this.bars = damp(this.bars, this.id ? 1 : 0, 6, dt); if (this.bars < .01) return; const b = 74 * this.bars; R('#040507', 0, 0, 1280, b); R('#040507', 0, 720 - b * 2.25, 1280, b * 2.25); if (!this.id) return;
    const [who, name, text] = this.cur.lines[this.i], shown = Math.floor(this.t * 52), L = wrap(text, 31, 830), x = 178; Face.draw(who, x, 567, game.t, shown < text.length); txt(name, x + 158, 597, 24, FACE_COL[who]); let n = shown; L.slice(0, 3).forEach((l, i) => { txt(l.slice(0, Math.max(0, n)), x + 158, 633 + i * 33, 31, PALE, 'left', 600); n -= l.length + 1; });
    const touch = Input.device === 'touch', pad = Input.device === 'pad', ok = touch ? 'Tap' : pad ? tokenLabel('B0') : 'ENTER or click', no = touch ? '' : `      ${pad ? tokenLabel('B1') : 'ESC'} to skip`; if (shown >= text.length) txt(`${ok} to continue${no}`, 1246, 48, 21, DIM, 'right', 600); txt(`${this.i + 1} / ${this.cur.lines.length}`, 34, 48, 21, DIM, 'left', 600); if (touch) { R('rgba(255,255,255,.12)', 620, 16, 150, 44); txt('Skip', 695, 46, 23, PALE, 'center'); }
  },
  press(x, y, touch) { if (touch && x > 620 && x < 770 && y < 70) this.skip(); else this.next(); }
};

// ---------------------------------------------------------------- the ending
const Epilogue = {
  i: 0, t: 0, lines: [],
  start() {
    saveGame(); game.noSave = true; game.state = 'epilogue'; this.i = 0; this.t = 0; const all = game.intel.size >= Object.keys(LOGS).length;
    this.lines = [
      'The signal stopped at 06:12. Across Site Zero, everyone it had been holding upright sat down, and was still.',
      'Fourteen people were flown out of Delta-9. Six of them were children. One of them counted the engines.',
      'Super Earth called the broadcast an Automaton forgery. Nobody with family on a colony believed it.',
      all ? 'With every record recovered from the site, the tribunal had no need to ask who gave the order.' : 'The tribunal asked who gave the order. Too many of the records were still down there in the dark.',
      'Eight of the nine other sites were opened by the ships that had been sent to guard them.',
      'The ninth has gone quiet.',
      'The Helldiver was listed as killed in action. Again.'];
    game.act = 1; game.flags = { ...game.flags }; build(); game.enemies = []; game.radio = []; game.dawn = true; game.props = game.props.filter(q => q.y > 28 * T || q.x < 52 * T || q.x > 79 * T); game.props.push({ type: 'refugees', x: 68 * T, y: 27 * T, w: 14, h: 14 }); const j = game.p.jet; game.p = newPlayer(59 * T, 27 * T); game.p.jet = j; game.p.aim = -.2; capeInit(game.p); cam.x = 30 * T; cam.y = 27 * T - 236; Air.cur = null; Music.cue = 'title'; game.fade = 1.2; game.card = '';
  },
  update(dt) {
    game.t += dt; this.t += dt; const p = game.p, I = Input; p.ground = true; p.holster = 1; heroPose(p, dt); FX.update(dt); const u = clamp((game.t - (this.t0 ??= game.t)) / 26, 0, 1); cam.x = lerp(30 * T, 47 * T + 8, u * u * (3 - 2 * u)); cam.y = 27 * T - 236; cam.shake = cam.kick = 0;
    if ((this.t > 7.2 || (this.t > .5 && (I.tap('ok') || I.tap('use')))) ) this.next(); if (I.tap('pause') || I.tap('back')) this.finish();
  },
  next() { if (this.t < .5) return; this.t = 0; if (++this.i >= this.lines.length) this.finish(); },
  finish() { this.t0 = undefined; game.dawn = false; game.state = 'end'; Menu.i = 0; },
  world(g, t) { // real shuttles, at last
    const a = t - (this.t0 ?? t); for (const [k, d] of [[0, 0], [1, 5], [2, 9]]) { const u = clamp((a - d) / 17, 0, 1), e = 1 - Math.pow(1 - u, 3), x = lerp(1900, 1030 + k * 170, e), y = lerp(60, 27 * T - (k ? 190 - k * 24 : 118), e) + Math.sin(t * 1.4 + k) * 4, z = k ? .6 : 1; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-z, z); const c = ['#15191d', '#c4c7bf', '#eef0e8']; poly(g, c[0], -78, 2, -60, -22, 40, -26, 82, -4, 74, 14, -66, 16); poly(g, '#8f938e', -74, 1, -58, -19, 39, -23, 77, -4, 71, 11, -64, 13); poly(g, c[1], -72, 0, -58, -19, 39, -23, 74, -5, 40, 1, -40, 2); poly(g, c[2], -58, -19, 39, -23, 56, -14, -60, -15); poly(g, '#6d726e', -66, 9, 72, 7, 70, 11, -64, 13); poly(g, c[0], -76, 0, -90, -24, -78, -26, -58, -14); poly(g, '#b9bdb6', -76, -2, -87, -22, -79, -24, -61, -13); for (const x of [-30, -2, 26]) box(g, 'rgba(0,0,0,.22)', x, -20, 1, 30); poly(g, '#ffb978', 71, 11, 77, -4, 74, -3, 68, 10); poly(g, '#17303c', 44, -18, 68, -6, 50, -4, 40, -8); box(g, '#f2b929', -60, 4, 118, 3); for (let i = 0; i < 6; i++) box(g, '#ffd98a', -48 + i * 14, -8, 8, 5); for (const q of [-52, 38]) { box(g, c[0], q - 9, 11, 18, 8); poly(g, 'rgba(150,215,255,.8)', q - 6, 19, q + 6, 19, q, 36 + Math.sin(t * 40 + q) * 6); } g.restore(); Light.add(x, y + 24, 150 * z, '190,225,255', .7); }
  },
  draw() { const s = this.lines[Math.min(this.i, this.lines.length - 1)], L = wrap(s, 33, 900); R('#040507', 0, 0, 1280, 74); R('#040507', 0, 560, 1280, 160); ui.globalAlpha = clamp(Math.min(this.t * 1.6, (7.2 - this.t) * 2.2), 0, 1); L.forEach((l, i) => txt(l, 640, 640 - (L.length - 1) * 20 + i * 42, 33, PALE, 'center', 600)); ui.globalAlpha = 1; },
  dawnSky(g) { const q = g.createLinearGradient(0, 40, 0, H); q.addColorStop(0, 'rgba(60,90,140,.30)'); q.addColorStop(.5, 'rgba(255,170,110,.38)'); q.addColorStop(1, 'rgba(255,225,160,.62)'); g.fillStyle = q; g.fillRect(0, 0, W, H); const s = g.createRadialGradient(250, 258, 4, 250, 258, 210); s.addColorStop(0, 'rgba(255,250,215,1)'); s.addColorStop(.12, 'rgba(255,230,165,.85)'); s.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
};

// ---------------------------------------------------------------- mission log
const Journal = {
  open: false, tab: 'radio', cur: null, top: 0, sel: 0, items: [], capture: null,
  show() { this.open = true; this.cur = null; this.setTab(game.heard.length ? 'radio' : 'records'); }, close() { this.open = false; },
  setTab(t) { this.tab = t; this.sel = t === 'radio' ? Math.max(0, game.heard.length - 1) : Math.max(0, Object.keys(LOGS).findIndex(k => game.intel.has(k))); this.top = Math.max(0, this.sel - 8); this.cur = 'row'; },
  rows() { return this.tab === 'radio' ? game.heard.map(h => ({ ...h, label: h.name, sub: h.text })) : Object.entries(LOGS).map(([k, v]) => { const act = k[0] === 'l' ? 1 : k[0] === 'b' ? 2 : 3, has = game.intel.has(k); return { who: 'record', name: v[0], text: has ? v[1] : `Not recovered. It is somewhere in Act ${['', 'I', 'II', 'III'][act]}.`, act, label: has ? v[0] : 'Missing record', dim: !has }; }); },
  build() {
    const rows = this.rows(), n = 9; this.sel = clamp(this.sel, 0, Math.max(0, rows.length - 1)); this.top = clamp(this.top, Math.max(0, this.sel - n + 1), Math.max(0, Math.min(this.sel, rows.length - n))); const L = [['tabradio', 330, 'Transmissions', 'radio'], ['tabrecords', 540, 'Records', 'records']].map(([id, x, label, t]) => ({ id, x, y: 82, w: 200, h: 42, label, on: this.tab === t, act: () => this.setTab(t) }));
    rows.slice(this.top, this.top + n).forEach((r, i) => { const k = this.top + i; L.push({ id: 'row' + k, row: k, x: 60, y: 148 + i * 53, w: 430, h: 47, r, act: () => { this.sel = k; } }); }); L.push({ id: 'back', x: 60, y: 646, w: 200, h: 46, label: 'Back', act: () => this.close() }); if (rows.length > n) { L.push({ id: 'up', x: 300, y: 646, w: 90, h: 46, label: 'Up', act: () => this.scroll(-n) }, { id: 'dn', x: 400, y: 646, w: 90, h: 46, label: 'Down', act: () => this.scroll(n) }); } this.items = L; return rows;
  },
  scroll(d) { const n = this.rows().length; this.sel = clamp(this.sel + d, 0, Math.max(0, n - 1)); this.top = clamp(this.top + d, 0, Math.max(0, n - 9)); },
  at: (x, y) => Journal.items.find(i => x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h),
  update() { const I = Input; if (I.tap('back') || I.tap('pause') || I.tap('ok')) { Snd.play('key'); return this.close(); } if (I.tap('down')) { this.scroll(0); this.sel = Math.min(this.rows().length - 1, this.sel + 1); Snd.play('key'); } if (I.tap('up')) { this.sel = Math.max(0, this.sel - 1); Snd.play('key'); } if (I.tap('left') || I.tap('right')) { this.setTab(this.tab === 'radio' ? 'records' : 'radio'); Snd.play('key'); } },
  draw() {
    const rows = this.build(), r = rows[this.sel]; R('rgba(6,9,11,.95)', 0, 0, 1280, 720); txt('MISSION LOG', 60, 60, 46, GOLD, 'left', 800); txt(this.tab === 'radio' ? `${rows.length} heard` : `${game.intel.size} of ${rows.length} recovered`, 1220, 56, 24, DIM, 'right', 600);
    for (const i of this.items) { const cur = i.row === this.sel && i.row !== undefined; R(cur ? GOLD : i.on ? '#3d4a50' : 'rgba(255,255,255,.08)', i.x, i.y, i.w, i.h); if (i.r) { const fit = (s, w, n) => { ui.font = F(n, 600); if (ui.measureText(s).width <= w) return s; while (s.length && ui.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }; txt(fit(i.r.label, 370, 20), i.x + 12, i.y + (i.r.sub ? 21 : 30), 20, cur ? INK : i.r.dim ? DIM : FACE_COL[i.r.who] || PALE); if (i.r.sub) txt(fit(i.r.sub, 400, 18), i.x + 12, i.y + 40, 18, cur ? INK : DIM, 'left', 600); txt(['', 'I', 'II', 'III'][i.r.act], i.x + i.w - 12, i.y + 21, 18, cur ? INK : DIM, 'right'); } else txt(i.label, i.x + i.w / 2, i.y + 29, 22, PALE, 'center'); }
    if (r) { Face.draw(r.dim ? 'unknown' : r.who, 560, 160, game.t, false); txt(r.dim ? 'MISSING RECORD' : r.name, 716, 196, 30, r.dim ? DIM : FACE_COL[r.who] || GOLD); wrap(r.text, 31, 640).forEach((l, i) => txt(l, 560, 350 + i * 42, 31, r.dim ? DIM : PALE, 'left', 600)); } else txt('Nothing heard yet.', 560, 200, 30, DIM, 'left', 600);
    if (Input.device !== 'touch') txt(Input.device === 'pad' ? 'Up and down to read, left and right to switch' : 'Arrow keys to read and switch, ESC to go back', 1220, 676, 21, DIM, 'right', 600);
  }
};
const panel = () => Controls.open ? Controls : Journal.open ? Journal : null; // whichever full-screen page is showing

// ---------------------------------------------------------------- the people and things in the scenes
Object.assign(Face, {
  control(g, t, o) { // never quite in the light
    this.room(g, '#d8dbd6', '#8f9694', '255,255,255', t); for (let i = 0; i < 5; i++) box(g, 'rgba(255,255,255,.55)', 3 + i * 13, 0, 8, 64); poly(g, '#b08a2a', 32, 4, 44, 12, 32, 34, 20, 12); poly(g, '#e6c56a', 32, 8, 40, 13, 32, 28, 24, 13); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) poly(g, '#b08a2a', 32 + s * 12, 12 + k * 4, 32 + s * (30 - k * 5), 8 + k * 5, 32 + s * (26 - k * 5), 13 + k * 5, 32 + s * 12, 15 + k * 4);
    const c = '#14171c'; poly(g, c, 2, 64, 8, 51, 24, 45, 40, 45, 56, 51, 62, 64); poly(g, '#2a2f38', 40, 45, 56, 51, 62, 64, 57, 64, 50, 53); poly(g, '#f0f0ec', 27, 45, 37, 45, 33, 58, 31, 58); poly(g, '#7d1d1d', 31, 47, 33, 47, 34, 60, 32, 62, 30, 60); poly(g, '#0d0f13', 20, 14, 26, 8, 39, 8, 45, 15, 45, 29, 42, 38, 36, 46, 28, 46, 22, 38, 19, 28); poly(g, '#8a6a58', 40, 14, 45, 16, 45, 29, 42, 38, 37, 45, 39, 34, 41, 26); poly(g, '#26282d', 20, 14, 26, 8, 39, 8, 44, 13, 40, 15, 26, 14);
    for (const x of [22, 34]) { box(g, '#39404a', x, 24, 9, 6); box(g, `rgba(235,245,255,${.72 + .15 * Math.sin(t * .9)})`, x + 1, 25, 7, 4); } box(g, '#39404a', 31, 25, 3, 1); if (o.blink > .5) { box(g, '#aab6c2', 23, 25, 7, 4); box(g, '#aab6c2', 35, 25, 7, 4); } box(g, '#5a3a32', 29, 39, 8, 1 + o.talk * 2); box(g, '#f2b929', 14, 55, 5, 2); box(g, '#f2b929', 14, 58, 5, 2);
  },
  subject(g, t, o) { // Ilse Marren, half replaced
    this.room(g, '#24363c', '#0a1114', '190,240,255', t); for (const [a, b] of [[8, 14], [50, 20], [56, 8]]) cable(g, a, 0, b, 26, 12, '#1a262b', 3); poly(g, '#3a352c', 4, 64, 10, 52, 23, 46, 41, 46, 54, 52, 60, 64); poly(g, '#5a5348', 7, 64, 12, 54, 24, 48, 32, 48, 32, 64); poly(g, '#3b3e42', 34, 48, 42, 48, 55, 54, 59, 64, 36, 64); poly(g, '#8f918c', 42, 48, 55, 54, 59, 64, 54, 64, 49, 55); box(g, 'rgba(255,90,60,.8)', 40, 56, 5, 2);
    poly(g, '#4a3326', 16, 40, 16, 18, 24, 7, 38, 6, 42, 12, 30, 14, 22, 24, 20, 40); this.head(g, ['#6d5a52', '#a08c80', '#c8b6a6'], { ...o, hair: '#4a3326', brow: -2, iris: '#5a7a86', mouth: 7, soft: 1, talk: o.talk * .8 }); poly(g, '#4a3326', 19, 26, 19, 13, 27, 6, 34, 6, 33, 13, 26, 17, 22, 26);
    poly(g, '#15171a', 33, 6, 41, 8, 47, 16, 47, 30, 43, 40, 36, 46, 35, 38, 34, 24); poly(g, '#3b3e42', 34, 8, 40, 9.4, 45.6, 16.6, 45.6, 29.6, 42, 39, 37, 44, 36.4, 37, 35.4, 24); poly(g, '#8f918c', 39, 9.4, 45.6, 16.6, 45.6, 24, 43, 20, 40, 13); box(g, '#0b0c0e', 36, 24, 8, 6); const p = .55 + .4 * Math.sin(t * 1.4); box(g, `rgba(255,74,38,${o.blink > .5 ? .1 : p})`, 38, 26, 4, 2); for (let i = 0; i < 3; i++) box(g, '#15171a', 38 + i * 2, 35, 1, 5); g.strokeStyle = '#7a2a22'; g.lineWidth = 1; g.beginPath(); g.moveTo(33.6, 8); g.lineTo(34.4, 24); g.lineTo(35.4, 38); g.stroke();
  },
  child(g, t, o) { // Nell
    this.room(g, '#3a2814', '#120c07', '255,190,100', t); for (let i = 0; i < 5; i++) Light.glow(g, 8 + i * 13, 5 + Math.sin(i * 2) * 2, 6 + Math.sin(t * 2 + i), ['255,190,90', '255,130,90', '150,225,150', '150,190,255'][i % 4], .8);
    poly(g, '#8a5a18', 12, 64, 16, 54, 26, 49, 38, 49, 48, 54, 52, 64); poly(g, '#d9a02c', 14, 64, 18, 55, 27, 51, 37, 51, 46, 55, 50, 64); poly(g, '#f6cf6a', 38, 51, 46, 55, 50, 64, 45, 64); for (let i = 0; i < 3; i++) box(g, '#8a5a18', 31, 54 + i * 4, 2, 2);
    g.save(); g.translate(0, 4); poly(g, '#33190e', 15, 32, 15, 16, 23, 7, 41, 7, 49, 16, 49, 32, 45, 36, 19, 36); for (const s of [13, 47]) { g.fillStyle = '#33190e'; g.beginPath(); g.ellipse(s + 2, 35, 4, 7, 0, 0, 7); g.fill(); box(g, '#c0563c', s, 28, 4, 2); } g.save(); g.translate(32, 28); g.scale(.94, .9); g.translate(-32, -27); this.head(g, ['#8a5640', '#cb9170', '#f3c4a2'], { ...o, hair: '#33190e', brow: -2, iris: '#5a7a86', mouth: 6, soft: 1 }); g.restore(); poly(g, '#33190e', 18, 22, 19, 12, 26, 7, 40, 7, 46, 12, 46, 22, 42, 17, 32, 18, 24, 16); poly(g, '#5a3018', 36, 8, 43, 11, 45, 19, 40, 15); box(g, 'rgba(150,80,60,.5)', 23, 33, 3, 1); box(g, 'rgba(150,80,60,.5)', 39, 33, 3, 1); g.restore();
  }
});
Object.assign(FACE_COL, { control: '#e8ecea', subject: '#9fd8ea', child: '#ffd36a' });
{ const under = drawProp; drawProp = function (g, q, t) {
  if (q.type === 'ilse') { const F = game.flags, on = F.sc_cells || F.ev_cells; if (!on) return; const live = !F.sc_cells, b = live ? Math.sin(t * 1.3) * .6 : 0, C = BC, look = live && game.p.x < q.x ? -1 : 1; drawActor(g, q.x, q.y + 1, look, 96, a => { limb(a, [-4, -7], [7, -10], 5.4, 5, '#4a443a'); limb(a, [7, -10], [13, -2], 4.6, 4, '#38332c'); limb(a, [-5, -6], [4, -3], 5.4, 5, C.m); limb(a, [4, -3], [15, -2], 4.4, 4, C.l); poly(a, '#5a5348', -10, -3, 0, -3, 1, -18 + b, -2, -23 + b, -8, -23 + b, -11, -16); poly(a, C.m, -4, -22 + b, 0, -20 + b, 2, -12, -2, -9); box(a, live ? '#ff5a3a' : '#3a1a14', -2, -17 + b, 2, 3); limb(a, [-4, -20 + b], [3, -13 + b], 4, 3.6, '#5a5348'); limb(a, [3, -13 + b], [9, -9], 3.4, 3, '#a08c80'); a.save(); a.translate(-4, -28 + b); a.rotate(live ? 0 : .5); poly(a, '#4a3326', -6, 5, -6, -4, -1, -7, 3, -5, 1, -2, -2, 0, -2, 6); poly(a, '#a08c80', -2, 4, -2, -3, 1, -5, 4, -3, 4, 1, 2, 5); poly(a, C.m, -2, -5, 2, -6, 4, -3, 1, -2.4); if (live) box(a, '#ff5a3a', 2, -1.6, 2, 1.4); a.restore(); }, { rim: '#c8eef6' }); if (live) Light.add(q.x, q.y - 24, 90, '190,240,255', .7); return; }
  if (q.type === 'booth') { const x = Math.round(q.x), y = Math.round(q.y), c = ['#120509', '#4c2832', '#a06470']; if (x < cam.x - 90 || x > cam.x + W + 90) return; g.save(); g.translate(x, y); bevel(g, -34, -70, 68, 70, c); px(g, '#0a0608', -28, -64, 56, 34); g.fillStyle = 'rgba(190,240,255,.16)'; g.fillRect(-28, -64, 56, 34); for (let i = 0; i < 14; i++) box(g, `rgba(150,255,215,${game.flags.sc_booth ? .25 : .9})`, -25 + i * 3.7, -38 - Math.abs(Math.sin(t * 6 + i * 1.7)) * (Scene.id === 'booth' && [1, 2].includes(Scene.i) ? 20 : 3), 2, 2 + Math.abs(Math.sin(t * 6 + i * 1.7)) * (Scene.id === 'booth' && [1, 2].includes(Scene.i) ? 20 : 3)); box(g, OUT, -3, -30, 2, 14); g.fillStyle = '#8f918c'; g.beginPath(); g.arc(-2, -32, 4, 0, 7); g.fill(); box(g, '#5a5d60', -5, -33, 6, 1); bevel(g, -30, -16, 60, 16, c); for (let i = 0; i < 7; i++) box(g, i === 2 ? '#ff5a3a' : c[2], -25 + i * 8, -11, 4, 3); box(g, game.flags.sc_booth ? '#5a1f14' : '#ff5a3a', 20, -78, 9, 5); g.restore(); Light.add(q.x, q.y - 46, 90, '190,240,255', .6); return; }
  return under(g, q, t);
}; }
