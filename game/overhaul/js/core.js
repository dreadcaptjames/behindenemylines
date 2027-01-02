'use strict';
// Core: constants, maths, input (keyboard, mouse, gamepad, touch) and sound.
const W = 640, H = 360, T = 16;               // world view in pixels, tile size
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); // frame-rate independent easing
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const store = {
  get(k, d) { try { const v = localStorage.getItem('bel2_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bel2_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  del(k) { try { localStorage.removeItem('bel2_' + k); } catch (e) { /* private mode */ } }
};
const settings = Object.assign({ music: .6, sfx: .8, shake: true, lowFx: false, assist: true, rumble: true, keyAim: 'mouse', southpaw: false }, store.get('settings', {}));

// ---------------------------------------------------------------- sound
// Weapons and impacts are synthesised, so every shot varies slightly.
const Snd = {
  ctx: null, out: null, buf: null, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = settings.sfx;
      const comp = this.ctx.createDynamicsCompressor(); this.out.connect(comp); comp.connect(this.ctx.destination);
      const n = this.ctx.sampleRate; this.buf = this.ctx.createBuffer(1, n, n);
      const d = this.buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  noise(dur, type, f0, f1, vol, dly = 0) {
    const c = this.ctx, t = c.currentTime + dly, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.buf; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0 * rand(.92, 1.08), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * .8); s.stop(t + dur + .02);
  },
  tone(type, f0, f1, dur, vol, dly = 0) {
    const c = this.ctx, t = c.currentTime + dly, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .02);
  },
  play(name, vol = 1, x) {
    if (!this.ctx || !SOUNDS[name]) return;
    const now = this.ctx.currentTime; if (now - (this.last[name] ?? -1) < .025) return; this.last[name] = now;
    if (x !== undefined) vol *= clamp(1.25 - Math.abs(x - (cam.x + W / 2)) / 620, 0, 1);
    if (vol > .01) SOUNDS[name](vol, this);
  }
};
const SOUNDS = {
  rifle: (v, s) => { s.noise(.10, 'bandpass', 1900, 500, .5 * v); s.tone('square', 210, 55, .07, .2 * v); s.noise(.22, 'lowpass', 900, 120, .16 * v); },
  shotgun: (v, s) => { s.noise(.2, 'lowpass', 2600, 200, .75 * v); s.tone('square', 150, 38, .13, .32 * v); },
  launcher: (v, s) => { s.noise(.5, 'lowpass', 1500, 90, .8 * v); s.tone('sawtooth', 120, 30, .3, .3 * v); },
  laser: (v, s) => { s.tone('sawtooth', 920, 190, .13, .13 * v); s.noise(.07, 'highpass', 2600, 1200, .1 * v); },
  rocket: (v, s) => s.noise(.6, 'bandpass', 700, 1500, .35 * v),
  boom: (v, s) => { s.noise(.9, 'lowpass', 1300, 45, 1 * v); s.tone('sine', 110, 26, .6, .8 * v); s.noise(.12, 'highpass', 1500, 800, .3 * v); },
  bigboom: (v, s) => { s.noise(1.8, 'lowpass', 1900, 35, 1.2 * v); s.tone('sine', 85, 20, 1.2, 1 * v); },
  clink: (v, s) => { s.tone('triangle', rand(2300, 3300), 1500, .09, .16 * v); s.noise(.03, 'highpass', 4000, 3000, .1 * v); },
  hit: (v, s) => { s.noise(.06, 'bandpass', 1100, 500, .3 * v); s.tone('square', 320, 120, .05, .09 * v); },
  crit: (v, s) => { s.noise(.09, 'bandpass', 2100, 700, .35 * v); s.tone('triangle', 1250, 420, .12, .2 * v); },
  hurt: (v, s) => { s.noise(.16, 'lowpass', 800, 160, .6 * v); s.tone('sawtooth', 170, 70, .16, .2 * v); },
  step: (v, s) => s.noise(.05, 'lowpass', 420, 140, .16 * v),
  stomp: (v, s) => { s.noise(.2, 'lowpass', 260, 50, .6 * v); s.tone('sine', 70, 30, .18, .4 * v); },
  jump: (v, s) => s.noise(.12, 'bandpass', 380, 760, .14 * v),
  jet: (v, s) => s.noise(.4, 'bandpass', 500, 1700, .4 * v),
  dive: (v, s) => s.noise(.25, 'bandpass', 900, 260, .3 * v),
  land: (v, s) => s.noise(.12, 'lowpass', 340, 80, .4 * v),
  magout: (v, s) => { s.noise(.04, 'bandpass', 2300, 1300, .25 * v); s.tone('square', 500, 260, .03, .06 * v); },
  magin: (v, s) => { s.noise(.05, 'bandpass', 1500, 900, .35 * v); s.noise(.04, 'highpass', 3000, 2000, .18 * v, .16); },
  empty: (v, s) => s.tone('square', 900, 600, .03, .07 * v),
  stim: (v, s) => { s.noise(.3, 'highpass', 3000, 5200, .14 * v); s.tone('sine', 420, 840, .35, .12 * v); },
  pickup: (v, s) => { s.tone('triangle', 620, 640, .08, .18 * v); s.tone('triangle', 930, 940, .13, .18 * v, .07); },
  key: (v, s) => s.tone('square', 1050, 1000, .04, .07 * v),
  badkey: (v, s) => s.tone('square', 210, 150, .16, .12 * v),
  ready: (v, s) => [660, 880, 1100].forEach((f, i) => s.tone('square', f, f, .07, .07 * v, i * .07)),
  alert: (v, s) => { s.tone('sawtooth', 330, 520, .18, .12 * v); s.tone('sawtooth', 520, 330, .2, .1 * v, .18); },
  saw: (v, s) => { s.tone('sawtooth', 130, 165, .16, .11 * v); s.noise(.14, 'bandpass', 1700, 1900, .08 * v); },
  charge: (v, s) => s.tone('sawtooth', 90, 420, .7, .16 * v),
  siren: (v, s) => { for (let i = 0; i < 3; i++) s.tone('square', 440, 660, .3, .06 * v, i * .34); },
  radio: (v, s) => { s.noise(.06, 'bandpass', 1800, 1600, .12 * v); s.tone('square', 1300, 1250, .05, .04 * v, .05); },
  door: (v, s) => { s.noise(.7, 'lowpass', 500, 120, .4 * v); s.tone('sawtooth', 60, 80, .6, .15 * v); },
  plasma: (v, s) => { s.tone('sawtooth', 1300, 170, .16, .15 * v); s.noise(.14, 'bandpass', 2600, 700, .3 * v); },
  ems: (v, s) => { s.tone('sawtooth', 60, 1900, .35, .2 * v); s.tone('square', 1900, 90, .7, .12 * v, .3); s.noise(.8, 'highpass', 5000, 900, .3 * v, .2); },
  husk: (v, s) => { s.tone('sawtooth', rand(170, 230), 95, .3, .1 * v); s.noise(.22, 'bandpass', 700, 380, .18 * v); },
  beam: (v, s) => { s.tone('sawtooth', 240, 210, .22, .12 * v); s.noise(.2, 'highpass', 3500, 3000, .08 * v); },
  incoming: (v, s) => s.tone('sine', 1700, 320, .8, .14 * v)
};
// The three original songs: Liberty Day on the title, Cup of Liber-tea in play, High Command for bosses.
const Music = {
  tracks: {}, cue: 'title', started: false,
  init() {
    if (this.started) { for (const k in this.tracks) if (this.tracks[k].a.paused) this.tracks[k].a.play().catch(() => {}); return; } this.started = true; // a refused start is retried on the next press
    const base = document.documentElement.dataset.audio || '../audio/';
    const files = { title: 'liberty_day_anthem.mp3', main: 'cup_of_liber_tea_combat.mp3', boss: 'by_order_of_high_command_boss.mp3' };
    for (const k in files) {
      const a = new Audio(base + files[k]); a.loop = true; a.preload = 'auto';
      const tr = this.tracks[k] = { a, level: 0, gain: null };
      if (Snd.ctx) try { const src = Snd.ctx.createMediaElementSource(a); tr.gain = Snd.ctx.createGain(); tr.gain.gain.value = 0; src.connect(tr.gain); tr.gain.connect(Snd.ctx.destination); } catch (e) { tr.gain = null; }
      a.volume = tr.gain ? 1 : 0; a.play().catch(() => {});
    }
  },
  update(dt, duck) {
    for (const k in this.tracks) {
      const tr = this.tracks[k], want = k === this.cue ? .42 * settings.music * duck : 0;
      tr.level = damp(tr.level, want, 2, dt); if (tr.gain) tr.gain.gain.value = tr.level; else tr.a.volume = clamp(tr.level, 0, 1);
    }
  }
};

// Who is speaking: [portrait, name]. Every line of dialogue starts with one of these.
const HD = ['helldiver', 'HELLDIVER'], CAP = ['command', 'CAPTAIN ROURKE'], CTL = ['control', 'MISSION CONTROL'], ILSE = ['subject', 'ILSE MARREN'], DOC = ['doctor', 'DR. ODA FENN'], MARA = ['survivor', 'MARA SOL'], NELL = ['child', 'NELL MARREN'], LOST = ['unknown', 'UNKNOWN TRANSMISSION'];
