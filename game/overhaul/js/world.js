'use strict';
// World: tile grid, collision, prerendered terrain, parallax sky and lighting.
const EMPTY = 0, SOLID = 1, PLAT = 2, LADDER = 3, CRATE = 4, DOOR = 5;
const cam = { x: 0, y: 0, shake: 0, kick: 0 };

class World {
  constructor(w, h) {
    this.w = w; this.h = h; this.t = new Uint8Array(w * h); this.mat = new Uint8Array(w * h); this.bg = new Uint8Array(w * h);
    this.seen = new Uint8Array(Math.ceil(w / 4) * Math.ceil(h / 4)); this.chunks = new Map(); this.lights = [];
  }
  get(x, y) { return x < 0 || x >= this.w ? SOLID : y < 0 || y >= this.h ? EMPTY : this.t[y * this.w + x]; }
  fill(x, y, w, h, v, m) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) {
      this.t[j * this.w + i] = v; if (m !== undefined) this.mat[j * this.w + i] = m;
    }
    this.chunks.clear();
  }
  back(x, y, w, h, v) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < this.w && j >= 0 && j < this.h) this.bg[j * this.w + i] = v; }
  solid(x, y) { const v = this.get(x, y); return v === SOLID || v === CRATE || v === DOOR; }
  solidPx(x, y) { return this.solid(Math.floor(x / T), Math.floor(y / T)); }
  standable(x, y) { const v = this.get(x, y); return v === PLAT || (v === LADDER && this.get(x, y - 1) !== LADDER); }
  boxFree(x, y, w, h) {
    const x0 = Math.floor((x - w / 2) / T), x1 = Math.floor((x + w / 2 - .01) / T), y0 = Math.floor((y - h) / T), y1 = Math.floor((y - .01) / T);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (this.solid(i, j)) return false;
    return true;
  }
  // Moves a body {x,y=feet,vx,vy,w,h,ground}. Steps of one tile are climbed and descended without jumping.
  move(b, dt, opt = {}) {
    let dx = b.vx * dt, dy = b.vy * dt; const was = b.ground; b.wall = 0;
    while (Math.abs(dx) > .0001) {
      const s = clamp(dx, -6, 6); dx -= s;
      if (this.boxFree(b.x + s, b.y, b.w, b.h)) { b.x += s; continue; }
      const up = (Math.ceil(b.y / T - .01) - 1) * T;
      if (b.ground && !opt.noStep && b.y - up <= T + .5 && this.boxFree(b.x + s, up, b.w, b.h)) { b.step = (b.step || 0) + (b.y - up); b.y = up; b.x += s; continue; }
      b.wall = Math.sign(s); b.x = s > 0 ? Math.floor((b.x + b.w / 2 + s) / T) * T - b.w / 2 - .01 : Math.ceil((b.x - b.w / 2 + s) / T) * T + b.w / 2 + .01;
      if (!this.boxFree(b.x, b.y, b.w, b.h)) b.x -= s; b.vx = 0; break;
    }
    b.ground = false;
    if (dy >= 0) {
      while (true) {
        const s = Math.min(dy, 8), ny = b.y + s, row = Math.floor(ny / T), top = row * T;
        const x0 = Math.floor((b.x - b.w / 2) / T), x1 = Math.floor((b.x + b.w / 2 - .01) / T);
        let hit = false;
        for (let i = x0; i <= x1; i++) if (this.solid(i, row) || (!opt.drop && b.y <= top + .5 && this.standable(i, row))) hit = true;
        if (hit && ny >= top) { b.y = top; b.fall = b.vy; b.vy = 0; b.ground = true; break; }
        b.y = ny; dy -= s; if (dy <= 0) break;
      }
      if (!b.ground && was && !opt.drop && !opt.noStep) { // stay glued to descending steps
        const row = Math.floor((b.y + T + 1) / T);
        for (let i = Math.floor((b.x - b.w / 2) / T); i <= Math.floor((b.x + b.w / 2 - .01) / T); i++)
          if (this.solid(i, row) && row * T - b.y <= T + 1) { b.step = (b.step || 0) - (row * T - b.y); b.y = row * T; b.vy = 0; b.ground = true; break; }
      }
    } else while (dy < 0) {
      const s = Math.max(dy, -8); dy -= s;
      if (this.boxFree(b.x, b.y + s, b.w, b.h)) b.y += s; else { b.y = Math.ceil((b.y + s - b.h) / T) * T + b.h + .01; b.vy = 0; break; }
    }
    b.step = damp(b.step || 0, 0, 16, dt);
  }
  ray(ax, ay, bx, by) { // first solid point between a and b, or null
    const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 5));
    for (let i = 1; i <= n; i++) { const x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n); if (this.solidPx(x, y)) return { x, y, d: d * i / n }; }
    return null;
  }
  skyTop(x) { for (let y = 0; y < this.h; y++) if (this.solid(Math.floor(x / T), y) || this.get(Math.floor(x / T), y) === PLAT) return y * T; return this.h * T; }
  outdoors(x, y) { return !this.bg[clamp(Math.floor(y / T), 0, this.h - 1) * this.w + clamp(Math.floor(x / T), 0, this.w - 1)]; }

  // ------------------------------------------------------------ terrain art
  chunk(cx, cy) {
    const key = cx + ',' + cy; let c = this.chunks.get(key); if (c) return c;
    c = mkCanvas(256, 256); const g = c.getContext('2d'); g.translate(-cx * 256, -cy * 256);
    for (let j = cy * 16 - 1; j < cy * 16 + 17; j++) for (let i = cx * 16 - 1; i < cx * 16 + 17; i++) this.drawBack(g, i, j);
    const X = cx * 256, Y = cy * 256, hit = (x, y, w, h) => x < X + 256 && x + w > X && y < Y + 256 && y + h > Y;
    for (const m of this.mods || []) if (hit(m.x - 10, m.y - 10, 120, 90)) drawModule(g, m);
    for (const l of act().land) if (hit(l.x - 60, l.y - 50, l.w + 120, l.h + 100)) landStatic(g, l);
    for (const d of this.deco || []) if (hit(d.x - 50, d.y - 70, 100, 140)) drawDeco(g, d);
    for (let j = cy * 16 - 1; j < cy * 16 + 17; j++) for (let i = cx * 16 - 1; i < cx * 16 + 17; i++) this.drawTile(g, i, j);
    for (const m of this.buried || []) if (hit(m.x - 10, m.y - 20, 160, 120)) drawBuried(g, m);
    this.chunks.set(key, c); if (this.chunks.size > 60) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  }
  bgAt(i, j) { return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.bg[j * this.w + i]; }
  draw(g) {
    const x0 = Math.floor(cam.x / 256), x1 = Math.floor((cam.x + W) / 256), y0 = Math.floor(cam.y / 256), y1 = Math.floor((cam.y + H) / 256);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (i >= 0 && j >= 0) g.drawImage(this.chunk(i, j), i * 256, j * 256);
  }
  reveal(x, y) {
    const cw = Math.ceil(this.w / 4), cx = Math.floor(x / 64), cy = Math.floor(y / 64);
    for (let j = cy - 2; j <= cy + 2; j++) for (let i = cx - 4; i <= cx + 4; i++) if (i >= 0 && i < cw && j >= 0 && j * cw + i < this.seen.length) this.seen[j * cw + i] = 1;
  }
}
// ---------------------------------------------------------------- sky
const Sky = {
  layers: null,
  build() {
    const sky = mkCanvas(W, H), g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H);
    [[0, '#0e1b26'], [.3, '#1d3743'], [.55, '#53605c'], [.72, '#b06a3a'], [.88, '#e38a3e'], [1, '#f0a552']].forEach(s => gr.addColorStop(...s)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(200,220,230,${hash(i) * .5})`; g.fillRect(hash(i + 9) * W, hash(i + 77) * 130, 1, 1); }
    // shattered moon, cut on its own layer so the sky shows cleanly through the break
    const mc = mkCanvas(140, 140), m = mc.getContext('2d'); m.fillStyle = '#6d8186'; m.beginPath(); m.arc(60, 70, 50, 0, 7); m.fill(); m.globalCompositeOperation = 'source-atop'; m.fillStyle = '#9db0b0'; m.beginPath(); m.arc(52, 62, 44, 0, 7); m.fill();
    m.fillStyle = '#7f9397'; for (const [x, y, r] of [[36, 50, 9], [64, 78, 12], [42, 88, 5], [60, 40, 5], [22, 72, 4]]) { m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); }
    m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.moveTo(92, 0); m.lineTo(76, 44); m.lineTo(96, 60); m.lineTo(80, 92); m.lineTo(104, 140); m.lineTo(140, 140); m.lineTo(140, 0); m.fill(); m.globalCompositeOperation = 'source-over';
    m.fillStyle = '#7f9397'; for (const [x, y, r] of [[106, 46, 8], [118, 70, 5], [101, 92, 7], [125, 52, 3], [114, 104, 3]]) { m.beginPath(); m.moveTo(x, y - r); m.lineTo(x + r, y); m.lineTo(x, y + r); m.lineTo(x - r * .7, y); m.fill(); }
    const halo = g.createRadialGradient(452, 88, 30, 452, 88, 150); halo.addColorStop(0, 'rgba(150,185,190,.22)'); halo.addColorStop(1, 'rgba(150,185,190,0)'); g.fillStyle = halo; g.fillRect(290, 0, 350, 250); g.drawImage(mc, 392, 18);
    for (let i = 0; i < 46; i++) { const x = hash(i + 60) * W, y = 118 + hash(i + 21) * 120, r = 14 + hash(i + 4) * 34; g.fillStyle = `rgba(255,150,80,${.03 + hash(i) * .06})`; g.beginPath(); g.ellipse(x, y + 5, r * 2.1, r * .34, 0, 0, 7); g.fill(); g.fillStyle = `rgba(16,24,32,${.10 + hash(i + 2) * .16})`; g.beginPath(); g.ellipse(x, y, r * 2, r * .36, 0, 0, 7); g.fill(); } // cloud banks lit from below
    for (let i = 0; i < 26; i++) { const y = 110 + hash(i + 3) * 170, w = 90 + hash(i + 8) * 220; g.fillStyle = `rgba(18,22,26,${.05 + hash(i) * .12})`; g.beginPath(); g.ellipse(hash(i + 40) * W, y, w, 5 + hash(i + 5) * 12, 0, 0, 7); g.fill(); }
    const mk = (seed, base, col, lite, fn) => { const c = mkCanvas(1280, H + 200), q = c.getContext('2d'); q.fillStyle = col; fn(q, seed, base, col, lite); return c; };
    const ridge = (q, seed, base, col, lite) => {
      q.beginPath(); q.moveTo(0, H + 200);
      for (let x = 0; x <= 1280; x += 16) { const a = x / 1280 * Math.PI * 2; q.lineTo(x, base + Math.sin(a * 3 + seed) * 18 + Math.sin(a * 7 + seed) * 11 + (hash(x % 1280 + seed) - .5) * 13); }
      q.lineTo(1280, H + 200); q.fill();
    };
    const city = (q, seed, base, col, lite) => {
      let x = 0, n = 0;
      while (x < 1230) {
        const w = 26 + hash(seed + n) * 62, h = 40 + hash(seed + n * 3) * 120, y = base - h; q.fillStyle = col; q.fillRect(x, y, w, H + 260); q.fillStyle = lite; q.fillRect(x, y, w, 1); q.fillRect(x, y, 1, h);
        const k = hash(seed + n * 7);
        if (k > .72) { q.fillStyle = col; q.fillRect(x + w * .3, y - 46, 10, 48); q.fillRect(x + w * .3 - 2, y - 48, 14, 4); q.fillStyle = '#c33a22'; q.fillRect(x + w * .3 + 4, y - 50, 2, 2); }
        else if (k > .45) { q.fillStyle = col; q.fillRect(x + w * .5, y - 26, 2, 26); q.fillRect(x + w * .5 - 7, y - 19, 16, 1); }
        else if (k < .2) { q.fillStyle = col; q.beginPath(); q.moveTo(x, y); q.lineTo(x + w * .4, y - 20); q.lineTo(x + w * .55, y - 5); q.lineTo(x + w, y); q.fill(); }
        for (let a = 0; a < w - 10; a += 8) for (let b = 10; b < h; b += 11) if (hash(seed + n * 31 + a * 3 + b) > .86) { q.fillStyle = hash(a + b + n) > .5 ? 'rgba(255,150,60,.55)' : 'rgba(170,60,40,.5)'; q.fillRect(x + 4 + a, y + b, 3, 4); }
        x += w + hash(seed + n * 5) * 26; n++;
      }
    };
    this.layers = { sky, l: [[mk(2, 268, '#6b4c3d', '', ridge), .05], [mk(11, 290, '#3c3738', '#6b5246', city), .12], [mk(47, 320, '#1e272d', '#3b4a50', city), .24]] };
  },
  draw(g, t, groundY) {
    if (!this.layers) this.build();
    g.drawImage(this.layers.sky, 0, 0);
    // distant artillery lights the horizon
    const f = Math.sin(t * 1.3) * Math.sin(t * 3.7 + 1) * Math.sin(t * .6); if (f > .45) { const x = (hash(Math.floor(t * .7)) * W), q = g.createRadialGradient(x, 270, 4, x, 270, 150); q.addColorStop(0, `rgba(255,170,90,${(f - .45) * .8})`); q.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = q; g.fillRect(0, 100, W, H); }
    const dy = groundY - (cam.y + H);
    if (game.dawn) return Epilogue.dawnSky(g); const z = Air.zone(); g.save(); g.globalCompositeOperation = 'lighter';
    if (z === 'relay' || z === 'hab') { const b = hash(Math.floor(t * 1.6)), on = b > .93 ? 1 - (t * 1.6 % 1) : 0; if (on > 0) { g.fillStyle = `rgba(150,190,240,${on * .22})`; g.fillRect(0, 0, W, H); g.strokeStyle = `rgba(210,230,255,${on})`; g.lineWidth = 1.5; g.beginPath(); let x = b * 7919 % W, y = 0; g.moveTo(x, y); while (y < 230) { x += (hash(y + b * 99) - .5) * 38; y += 17; g.lineTo(x, y); } g.stroke(); } } // storm
    else for (let k = 0; k < 3; k++) { const x = ((k * 310 + 90 - cam.x * .1) % 900 + 900) % 900 - 120, a = -1.57 + Math.sin(t * .22 + k * 2.1) * .55, q = g.createLinearGradient(x, 290, x + Math.cos(a) * 330, 290 + Math.sin(a) * 330); q.addColorStop(0, 'rgba(255,176,110,.26)'); q.addColorStop(1, 'rgba(255,176,110,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, 290); g.lineTo(x + Math.cos(a - .07) * 340, 290 + Math.sin(a - .07) * 340); g.lineTo(x + Math.cos(a + .07) * 340, 290 + Math.sin(a + .07) * 340); g.fill(); } // searchlights
    g.restore();
    for (const [c, k] of this.layers.l) {
      const x = -((cam.x * k) % 1280), y = clamp(dy * k * .6 + 0, -160, 190);
      g.drawImage(c, x, y); if (x + 1280 < W) g.drawImage(c, x + 1280, y);
      const hz = g.createLinearGradient(0, 110, 0, H); hz.addColorStop(0, 'rgba(190,105,58,0)'); hz.addColorStop(1, 'rgba(190,105,58,.2)'); g.fillStyle = hz; g.fillRect(0, 110, W, H);
    }
  }
};

// ---------------------------------------------------------------- lighting
const Light = {
  c: mkCanvas(W / 2, H / 2), g: null, spr: {}, dyn: [],
  sprite(col) {
    if (this.spr[col]) return this.spr[col];
    const c = mkCanvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(.35, `rgba(${col},.45)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return this.spr[col] = c;
  },
  add(x, y, r, col, a = 1) { if (x + r > cam.x && x - r < cam.x + W && y + r > cam.y && y - r < cam.y + H) this.dyn.push([x, y, r, col, a]); },
  amb: [120, 128, 140],
  apply(g, lights, t) {
    this.g ??= this.c.getContext('2d'); const q = this.g; q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = `rgb(${this.amb.map(Math.round)})`; q.fillRect(0, 0, W / 2, H / 2);
    q.globalCompositeOperation = 'lighter'; q.scale(.5, .5); q.translate(-cam.x, -cam.y);
    const put = ([x, y, r, col, a]) => { q.globalAlpha = clamp(a, 0, 1); q.drawImage(this.sprite(col), x - r, y - r, r * 2, r * 2); };
    for (const l of lights) if (l.x + l.r > cam.x && l.x - l.r < cam.x + W && l.y + l.r > cam.y && l.y - l.r < cam.y + H) put([l.x, l.y, l.r, l.c, (l.a ?? .8) * (l.f ? .75 + .25 * Math.sin(t * 9 + l.x) * Math.sin(t * 23 + l.y) : 1)]);
    this.dyn.forEach(put);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(this.c, 0, 0, W, H); g.restore();
  },
  glow(g, x, y, r, col, a = .6) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a, 0, 1); g.drawImage(this.sprite(col), x - r, y - r, r * 2, r * 2); g.restore(); }
};
