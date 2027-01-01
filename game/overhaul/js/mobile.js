'use strict';
// Phones and tablets: keeps the system's own gestures out of the game, and pauses safely when they win anyway.
const Mobile = {
  touch: false, lock: null, portrait: false, guarded: false,
  pause(why) { // for anything that takes the player away: calls, app switches, rotation, the back button
    Input.clear(); if (game.state !== 'play') return false; game.map = false; game.state = 'pause'; Menu.i = 0; if (why) game.toast(why, 2); return true;
  },
  // Safari ignores the page's no-zoom setting, so double-tap, pinch, long-press and pull-to-refresh are refused here.
  // Pointer events still arrive, so the game's own controls are unaffected.
  block() {
    const no = e => { if (e.cancelable !== false && !e.target?.closest?.('a[href]')) e.preventDefault(); }, opt = { passive: false, capture: true };
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, no, opt);
    // Sound may only start inside these events on iPhone and iPad.
    for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, () => { Snd.init(); Music.init(); if (this.wantFull) { this.wantFull = false; this.full(); } }, { capture: true, passive: true });
    const v = window.visualViewport, meta = document.querySelector('meta[name=viewport]'); if (v && meta) v.addEventListener('resize', () => { if (v.scale > 1.01) { const c = meta.content; meta.content = c + ',minimum-scale=1'; setTimeout(() => meta.content = c, 60); } }); // undo a zoom that slipped through, such as an accessibility gesture
  },
  interruptions() {
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); saveGame(); Snd.ctx?.suspend?.().catch?.(() => {}); } else { last = performance.now(); Snd.ctx?.resume?.().catch?.(() => {}); this.awake(); } });
    addEventListener('pagehide', () => { this.pause(); saveGame(); });
    const turned = () => { const p = innerHeight > innerWidth; if (p !== this.portrait) { this.portrait = p; if (this.touch) this.pause(); } }; this.portrait = innerHeight > innerWidth; addEventListener('resize', turned); addEventListener('orientationchange', turned);
    addEventListener('popstate', () => { this.guarded = false; if (panel()) panel().close(); else if (game.map) game.map = false; else if (!this.pause()) return; this.guard(); }); // back closes or pauses first, and leaves only from a menu
  },
  guard() { if (!this.touch || this.guarded) return; try { history.pushState({ bel: 1 }, ''); this.guarded = true; } catch (e) { /* not allowed in some embeds */ } },
  async awake() { // stop the screen dimming when only the sticks are held
    if (game.state !== 'play' || !this.touch || this.lock || this.asking || !navigator.wakeLock) return; this.asking = true; try { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => this.lock = null); } catch (e) { /* refused on low battery */ } this.asking = false;
  },
  sleep() { this.lock?.release?.().catch?.(() => {}); this.lock = null; },
  canFull: () => !!window.desktop || !!(document.documentElement?.requestFullscreen || document.documentElement?.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false,
  askFull() { if (Input.device === 'touch') this.wantFull = true; else this.full(); }, // phones only allow it as the finger lifts
  homeTip: () => Mobile.touch && !Mobile.canFull() && !navigator.standalone && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches,
  isFull: () => window.desktop ? window.desktop.isFull() : !!(document.fullscreenElement || document.webkitFullscreenElement),
  async full() { if (window.desktop) return window.desktop.setFull(!window.desktop.isFull()); const d = document.documentElement; try { if (this.isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen()); if (this.touch) await screen.orientation?.lock?.('landscape'); else await navigator.keyboard?.lock?.(['Escape']); } } catch (e) { /* orientation lock is Android only */ } },
  tick() { const on = game.state === 'play'; if (on) { this.guard(); this.awake(); } else if (this.lock) this.sleep(); },
  init() { this.touch = navigator.maxTouchPoints > 0 || !!matchMedia('(pointer:coarse)').matches; if (!document.addEventListener) return; this.block(); this.interruptions(); if (this.touch) setInterval(() => this.tick(), 400); if (window.desktop) setInterval(() => window.desktop.playing(game.state === 'play'), 2000); }
};
