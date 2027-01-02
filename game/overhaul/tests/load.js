// Loads the game's own scripts into Node with a stub canvas, so tests use the real physics and rules.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load() {
  const noop = () => {}, grad = { addColorStop: noop }, ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 10 }) : /Gradient/.test(String(k)) ? () => grad : noop, set: (o, k, v) => (o[k] = v, true) });
  const el = () => ({ getContext: () => ctx, addEventListener: noop, style: {}, focus: noop, toDataURL: () => '', dataset: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }), mem = {};
  const sb = { console, Math, setInterval: noop, requestAnimationFrame: noop, addEventListener: noop, matchMedia: () => ({ matches: false }), navigator: {}, Image: class {}, Audio: class { play() { return Promise.resolve(); } }, localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = v, removeItem: k => delete mem[k] }, document: { createElement: el, getElementById: el, documentElement: { dataset: {} }, hidden: false } };
  sb.window = sb; vm.createContext(sb);
  const dir = path.join(__dirname, '../js'), src = ['core', 'bindings', 'world', 'rig', 'scenery', 'gait', 'player', 'combat', 'enemies', 'act1', 'bosses', 'act2', 'act3', 'ui', 'portraits', 'script', 'story', 'mobile', 'main'].map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n').replace(/'use strict';/g, '');
  vm.runInContext(src, sb); return { run: code => vm.runInContext(code, sb) };
};
