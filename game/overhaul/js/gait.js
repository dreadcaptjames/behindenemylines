'use strict';
// Human locomotion for the Helldiver. Feet are planted in the world and carry the body over them:
// heel strike, roll, toe-off, heel kicked up behind, knee driven through, leg reaching for the next step.
// Distances are pixels, x is forward, y is down, and one unit of phase is two steps.
const LEG = [10.1, 10.6]; // thigh and shin
const along = (pts, v) => { let i = 0; while (i < pts.length - 2 && v > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], u = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return a.map((q, k) => lerp(q, b[k], u)); };
//            speed, stride, contact share, bounce, knee lift, lean
const PACE = [[0, 26, .66, .5, .25, .02], [50, 44, .60, 1, .4, .05], [104, 66, .44, 1.5, .75, .14], [152, 88, .34, 2.1, 1, .29], [300, 130, .30, 2.4, 1.1, .34]];
const strideOf = v => along(PACE, v)[1];
// A smooth curve through keyframes [time, x, lift, pitch].
function spline(keys, t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(keys.length - 1, i + 2)], h = c[0] - b[0], u = clamp((t - b[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  return [1, 2, 3].map(k => { const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * h, m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * h; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1; });
}
const rollOn = (sole, pitch, px) => { const c = Math.cos(pitch), s = Math.sin(pitch); return [sole + px - (px * c - 3.4 * s), 3.4 - (px * s + 3.4 * c), pitch]; }; // foot pivoting on its heel or toe, which stays put
function footAt(u, L, duty, drive) { // ankle x, height above standing (negative is up), pitch; u 0 is heel strike
  u = ((u % 1) + 1) % 1; const reach = L * duty, sole = w => reach * .46 - reach * w, toeOff = .5 + .45 * drive, strike = -.2 - .16 * (1 - drive);
  const plant = w => w < .16 ? rollOn(sole(w), strike * (1 - w / .16), -4.6) : w > .58 ? rollOn(sole(w), toeOff * Math.pow((w - .58) / .42, 1.5), 6) : [sole(w), 0, 0];
  if (u < duty) return plant(u / duty);
  const a = plant(1), b = plant(0), w = (u - duty) / (1 - duty), h = drive; // swing
  return spline([[-.12, a[0] + reach * .14, a[1] + 1.2, a[2] - .25], [0, ...a], [.2, a[0] + 1.5 * h, lerp(-4.5, -9, h), lerp(.7, 1.25, h)], [.42, lerp(-3, -6.5, h), lerp(-4, -10.5, h), lerp(.35, .95, h)], [.66, lerp(4, 5.5, h), lerp(-2, -7.5, h), lerp(-.05, .25, h)], [.87, b[0] + lerp(.6, 2.6, h), lerp(-1.6, -2.8, h), lerp(-.34, -.2, h)], [1, ...b], [1.1, b[0] - reach * .1, b[1] + .4, b[2] + .1]], w);
}
function gait(phase, v, crouch) { // everything the body does for one moment of the stride
  const [, L, duty, bounce, drive, lean] = along(PACE, v), d = crouch ? drive * .45 : drive, mid = duty * .46, run = clamp((v - 70) / 60, 0, 1), c = Math.cos((phase - mid) * Math.PI * 4);
  return {
    ff: footAt(phase, L, duty, d), fb: footAt(phase + .5, L, duty, d),
    rise: lerp(-1, 1, run) * c * bounce * (crouch ? .5 : 1),                         // walkers vault over the planted leg, runners sink onto it
    twist: Math.cos((phase - .04) * Math.PI * 2) * lerp(.7, 1, run),                  // hips turn with the leading leg, shoulders against it
    surge: Math.sin((phase - mid) * Math.PI * 4) * .5, lean, run
  };
}
