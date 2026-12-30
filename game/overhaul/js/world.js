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
    for (let j = cy * 16 - 1; j < cy * 16 + 17; j++) for (let i = cx * 16 - 1; i < cx * 16 + 17; i++) this.drawTile(g, i, j);
    this.chunks.set(key, c); if (this.chunks.size > 60) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  }
  bgAt(i, j) { return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.bg[j * this.w + i]; }
  drawBack(g, i, j) {
    const b = this.bgAt(i, j); if (!b) return;
    const x = i * T, y = j * T, r = hash(i * 7 + j * 131), P = BACKS[b];
    if (b === 3) { // open lattice tower
      g.strokeStyle = P[1]; g.lineWidth = 2; if (i % 4 === 0) { g.fillStyle = P[1]; g.fillRect(x, y, 4, T); g.fillStyle = P[2]; g.fillRect(x, y, 1, T); }
      if (j % 4 === 0) { g.fillStyle = P[1]; g.fillRect(x, y, T, 3); }
      if (i % 4 === 0 && j % 4 === 0) { g.globalAlpha = .75; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 64, y + 64); g.moveTo(x + 64, y); g.lineTo(x, y + 64); g.stroke(); g.globalAlpha = 1; }
      return;
    }
    g.fillStyle = P[0]; g.fillRect(x, y, T, T);
    const px = i % 4, py = j % 4;
    if (px === 0) { g.fillStyle = P[1]; g.fillRect(x, y, 1, T); g.fillStyle = P[2]; g.fillRect(x + 1, y, 1, T); }
    if (py === 0) { g.fillStyle = P[1]; g.fillRect(x, y, T, 1); g.fillStyle = P[2]; g.fillRect(x, y + 1, T, 1); }
    if (px === 0 && py === 0) { g.fillStyle = P[2]; g.fillRect(x + 4, y + 4, 1, 1); g.fillStyle = P[1]; g.fillRect(x + 6, y + 24, 10, 1); }
    const big = hash(Math.floor(i / 4) * 17 + Math.floor(j / 4) * 53 + b);
    if (big > .72 && px > 0 && py === 2) { g.fillStyle = P[1]; for (let k = 2; k < 14; k += 4) g.fillRect(x, y + k, T, 2); }          // louvres
    if (big < .16 && px === 2) { g.fillStyle = P[1]; g.fillRect(x + 3, y, 8, T); g.fillStyle = P[2]; g.fillRect(x + 4, y, 2, T); }      // riser pipe
    if (b === 1 && big > .3 && big < .46 && px > 0 && py > 0 && py < 3) { g.fillStyle = r > .4 ? '#3c4b52' : '#1a262d'; g.fillRect(x + 2, y + 2, 12, 12); g.fillStyle = '#586b70'; g.fillRect(x + 2, y + 2, 12, 1); } // dead windows
    if (b === 5 && px > 0 && py > 0) { g.fillStyle = '#0d1b21'; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = r > .82 ? '#3f8f8a' : '#1d3b42'; g.fillRect(x + 3, y + 4, 10, 2); g.fillRect(x + 3, y + 9, 7, 2); } // archive racks
    if (r > .93) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 3, y, 5, T); }
    // contact shadow under ceilings and beside walls
    if (this.solid(i, j - 1)) { const s = g.createLinearGradient(0, y, 0, y + T); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x, y, T, T); }
  }
  drawTile(g, i, j) {
    const v = this.get(i, j); if (!v || i < 0 || j < 0 || j >= this.h || i >= this.w || v === DOOR) return;
    const x = i * T, y = j * T, m = this.mat[j * this.w + i], r = hash(i * 31 + j * 97), r2 = hash(i * 13 + j * 71 + 5);
    if (v === LADDER) {
      g.fillStyle = '#0c1013'; g.fillRect(x + 1, y, 4, T); g.fillRect(x + 11, y, 4, T); g.fillStyle = '#a98a3c'; g.fillRect(x + 2, y, 2, T); g.fillRect(x + 12, y, 2, T);
      for (let k = 2; k < T; k += 5) { g.fillStyle = '#0c1013'; g.fillRect(x + 3, y + k, 10, 3); g.fillStyle = '#8d8f88'; g.fillRect(x + 4, y + k, 8, 1); } return;
    }
    if (v === PLAT) {
      g.fillStyle = '#0b0f13'; g.fillRect(x, y, T, 7); g.fillStyle = '#8e9a98'; g.fillRect(x, y, T, 1); g.fillStyle = '#4b585c'; g.fillRect(x, y + 1, T, 3);
      g.fillStyle = '#0b0f13'; for (let k = 1; k < T; k += 4) g.fillRect(x + k, y + 2, 2, 1); g.fillStyle = '#2b363b'; g.fillRect(x, y + 5, T, 1);
      if (i % 3 === 0) { g.strokeStyle = '#2b363b'; g.beginPath(); g.moveTo(x + 2, y + 6); g.lineTo(x + 8, y + 12); g.lineTo(x + 14, y + 6); g.stroke(); } return;
    }
    if (v === CRATE) {
      const top = this.get(i, j - 1) !== CRATE;
      g.fillStyle = '#10130f'; g.fillRect(x, y, T, T); g.fillStyle = '#565b45'; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = '#6f7557'; g.fillRect(x + 1, y + 1, 14, top ? 3 : 1);
      g.fillStyle = '#3c402f'; g.fillRect(x + 3, y + 6, 10, 7); g.fillStyle = '#d0a437'; g.fillRect(x + 5, y + 8, 6, 2); g.fillStyle = '#23261c'; g.fillRect(x + 1, y + 13, 14, 2); return;
    }
    const up = this.solid(i, j - 1), dn = this.solid(i, j + 1), lf = this.solid(i - 1, j), rt = this.solid(i + 1, j);
    if (m === 0) { // rock and packed ash
      const deep = clamp((j - 44) / 26, 0, 1), col = [lerp(48, 24, deep), lerp(47, 27, deep), lerp(51, 33, deep)].map(n => Math.round(n + r * 5));
      g.fillStyle = `rgb(${col})`; g.fillRect(x, y, T, T);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + Math.floor(r * 10), y + Math.floor(r2 * 12), 6, 3); g.fillRect(x + Math.floor(r2 * 12), y + Math.floor(r * 9), 3, 5);
      g.fillStyle = 'rgba(190,200,210,.07)'; g.fillRect(x + Math.floor(r2 * 11), y + Math.floor(r * 13), 5, 1);
      if (!up) {
        g.fillStyle = '#8c8074'; g.fillRect(x, y, T, 2); g.fillStyle = '#5f574f'; g.fillRect(x, y + 2, T, 2 + Math.floor(r * 3)); g.fillStyle = '#b3a591'; g.fillRect(x + Math.floor(r * 9), y, 5, 1);
        if (r > .7) { g.fillStyle = '#4d4741'; g.fillRect(x + 3, y - 3, 6, 3); g.fillStyle = '#7b7066'; g.fillRect(x + 4, y - 3, 3, 1); }
        if (r2 > .85) { g.strokeStyle = '#6d5b45'; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 6, y - 7); g.moveTo(x + 9, y); g.lineTo(x + 12, y - 5); g.stroke(); }
      }
    } else { // plated structure
      const M = MATS[m]; g.fillStyle = M[0]; g.fillRect(x, y, T, T);
      if ((i + (j >> 1)) % 2 === 0) { g.fillStyle = M[1]; g.fillRect(x, y, 1, T); } if (j % 2 === 0) { g.fillStyle = M[1]; g.fillRect(x, y, T, 1); }
      g.fillStyle = M[2]; if (j % 2 === 0) g.fillRect(x + 1, y + 1, T - 1, 1); if (r > .6) g.fillRect(x + 3, y + 5, 2, 2);
      if (r2 > .8) { g.fillStyle = 'rgba(120,62,30,.35)'; g.fillRect(x + 5, y + 2, 3, 12); }
      if (!up) { g.fillStyle = M[3]; g.fillRect(x, y, T, 2); g.fillStyle = M[1]; g.fillRect(x, y + 2, T, 2); }
    }
    g.fillStyle = 'rgba(0,0,0,.5)';
    if (!dn) g.fillRect(x, y + T - 3, T, 3);
    if (!lf) { g.fillRect(x, y, 1, T); g.fillStyle = 'rgba(200,210,215,.16)'; g.fillRect(x + 1, y, 1, T); }
    if (!rt) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + T - 2, y, 2, T); }
  }
  draw(g) {
    const x0 = Math.floor(cam.x / 256), x1 = Math.floor((cam.x + W) / 256), y0 = Math.floor(cam.y / 256), y1 = Math.floor((cam.y + H) / 256);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (i >= 0 && j >= 0) g.drawImage(this.chunk(i, j), i * 256, j * 256);
  }
  reveal(x, y) {
    const cw = Math.ceil(this.w / 4), cx = Math.floor(x / 64), cy = Math.floor(y / 64);
    for (let j = cy - 2; j <= cy + 2; j++) for (let i = cx - 4; i <= cx + 4; i++) if (i >= 0 && i < cw && j >= 0 && j * cw + i < this.seen.length) this.seen[j * cw + i] = 1;
  }
}
//            base       seam       light     top edge
const MATS = [null, ['#3a4449', '#1e262b', '#56646a', '#a7b3b0'], ['#443a36', '#241c1a', '#66564c', '#c08a52'], ['#3b4440', '#1d2522', '#57665d', '#9db49b'], ['#26373d', '#122026', '#3d5860', '#7fc0bd']];
const BACKS = [null, ['#222d33', '#161f24', '#2f3d44'], ['#2b2321', '#1b1514', '#3b2f2b'], ['', '#2a353b', '#46555c'], ['#1c2624', '#111917', '#2a3834'], ['#142229', '#0b161b', '#20353d']];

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
