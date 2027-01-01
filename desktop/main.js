'use strict';
// Desktop shell: opens the same game files as the web version, from disk, with no network access.
const { app, BrowserWindow, Menu, ipcMain, powerSaveBlocker, protocol, screen, session } = require('electron');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'app'), START = 'game://local/play/index.html', SMOKE = process.env.BEL_SMOKE || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
if (SMOKE) app.setPath('userData', path.join(SMOKE, 'profile'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); for (const s of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'no-proxy-server']) app.commandLine.appendSwitch(s);
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND'); // the browser engine itself cannot look up any address, even before the page loads
// A fixed origin of its own keeps saves in one place, whatever folder the app runs from.
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

function serve(req) {
  const url = new URL(req.url), file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname))), type = TYPES[path.extname(file)];
  if (url.host !== 'local' || !file.startsWith(ROOT + path.sep) || !type || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
  const data = fs.readFileSync(file), h = { 'content-type': type, 'accept-ranges': 'bytes', 'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'" }, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m) return new Response(data, { headers: { ...h, 'content-length': String(data.length) } });
  const a = m[1] ? +m[1] : Math.max(0, data.length - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1; // songs loop by seeking, which needs ranges
  if (a > b) return new Response('', { status: 416, headers: { 'content-range': `bytes */${data.length}` } });
  return new Response(data.subarray(a, b + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${b}/${data.length}`, 'content-length': String(b - a + 1) } });
}

let win = null; const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function readState() { try { const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')); return s && typeof s === 'object' ? s : {}; } catch { return {}; } }
function open() {
  const s = readState(), area = screen.getPrimaryDisplay().workArea, seen = Number.isFinite(s.x) && screen.getAllDisplays().some(d => s.x < d.bounds.x + d.bounds.width - 80 && s.x + s.width > d.bounds.x + 80 && s.y >= d.bounds.y - 10 && s.y < d.bounds.y + d.bounds.height - 80); // ignore a monitor that is gone
  const width = Math.min(s.width || 1280, area.width), height = Math.min(s.height || 720, area.height);
  win = new BrowserWindow({ width, height, ...(seen ? { x: s.x, y: s.y } : {}), minWidth: 640, minHeight: 360, useContentSize: !s.width, backgroundColor: '#07090b', title: 'Behind Enemy Lines', fullscreen: !!s.full && !SMOKE, autoHideMenuBar: true, show: false, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, devTools: !app.isPackaged, spellcheck: false } });
  win.once('ready-to-show', () => win.show()); win.on('page-title-updated', e => e.preventDefault());
  for (const t of ['enter-full-screen', 'leave-full-screen']) win.on(t, () => win.webContents.send('full', win.isFullScreen()));
  win.on('close', () => { const b = win.getNormalBounds(); try { fs.writeFileSync(stateFile(), JSON.stringify({ ...b, full: win.isFullScreen() })); } catch { /* read-only profile */ } }); win.on('closed', () => win = null);
  const web = win.webContents; web.setWindowOpenHandler(() => ({ action: 'deny' })); web.on('will-navigate', (e, url) => { if (url !== START) e.preventDefault(); });
  web.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; const cmd = process.platform === 'darwin' ? k.meta : k.control; if (k.key === 'F11' || (k.alt && k.key === 'Enter') || (process.platform === 'darwin' && k.control && k.meta && k.key.toLowerCase() === 'f')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } else if (cmd && ['r', 'w', '+', '-', '=', '0', 'p'].includes(k.key.toLowerCase())) e.preventDefault(); }); // no reload, close or zoom by a slip of the hand
  win.loadURL(START); if (SMOKE) smoke(win).catch(e => finish({ ok: false, error: String(e) }));
}
ipcMain.on('full', (e, on) => win?.setFullScreen(!!on)); ipcMain.on('quit', () => app.quit()); ipcMain.handle('isFull', () => !!win?.isFullScreen());
let awake = null; ipcMain.on('playing', (e, on) => { if (on && awake === null) awake = powerSaveBlocker.start('prevent-display-sleep'); else if (!on && awake !== null) { powerSaveBlocker.stop(awake); awake = null; } });

// BEL_SMOKE=<folder> starts the real app, plays for a few seconds, writes result.json and a screenshot, and exits.
function finish(r) { fs.mkdirSync(SMOKE, { recursive: true }); fs.writeFileSync(path.join(SMOKE, 'result.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); app.exit(r.ok ? 0 : 1); }
async function smoke(w) {
  const web = w.webContents, errors = [], run = code => web.executeJavaScript(code, true), wait = ms => new Promise(r => setTimeout(r, ms)); setTimeout(() => finish({ ok: false, error: 'timed out', errors }), 60000).unref();
  web.on('console-message', e => { if (['error', 3].includes(e.level)) errors.push(e.message); }); await new Promise(r => web.once('did-finish-load', r)); await wait(800);
  const saved = await run(`!!store.get('save')`); if (saved) await run('loadGame()'); else await run('newGame(); game.god = true; game.p.stims = 3; saveGame()');
  await run('Snd.init(); Music.init()'); w.focus(); web.sendInputEvent({ type: 'keyDown', keyCode: 'D' }); await wait(1500);
  const from = await run('game.p.x'), t0 = Date.now(), g0 = await run('game.time'); while (Date.now() - t0 < 35000 && !(await run('game.time > 1.6 && Object.values(Music.tracks).every(t => t.a.readyState > 1)'))) await wait(250); // build machines without a graphics card run slowly, so wait for progress, not a fixed time
  web.sendInputEvent({ type: 'keyUp', keyCode: 'D' }); await wait(600); const speed = +((await run('game.time') - g0) / ((Date.now() - t0) / 1000)).toFixed(2), gpu = app.getGPUFeatureStatus()['2d_canvas'];
  const r = await run(`({ state: game.state, seconds: +game.time.toFixed(1), walked: Math.round(game.p.x - game.check.x), audio: Snd.ctx && Snd.ctx.state, songs: Object.values(Music.tracks).filter(t => t.a.readyState > 1 && !t.a.error && t.a.seekable.length && t.a.seekable.end(0) > 100).length, desktop: !!window.desktop, quit: (game.state = 'title', menuItems().some(m => m[0] === 'Quit game')), gamepads: typeof navigator.getGamepads })`);
  const img = await web.capturePage(); fs.mkdirSync(SMOKE, { recursive: true }); fs.writeFileSync(path.join(SMOKE, 'screen.png'), img.toPNG()); w.webContents.session.flushStorageData(); await wait(300);
  finish({ ok: !errors.length && r.state === 'play' && r.seconds > 1 && r.walked > 20 && from > 0 && r.songs === 3 && r.desktop && r.quit, resumed: saved, ...r, speed, gpu, errors, packaged: app.isPackaged, platform: process.platform, arch: process.arch, version: app.getVersion() });
}

if (!SMOKE && !app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    const ses = session.defaultSession; ses.setSpellCheckerEnabled(false); ses.webRequest.onBeforeRequest((d, go) => go({ cancel: !/^(game|data|blob|devtools):/.test(d.url) })); // nothing ever leaves the computer
    protocol.handle('game', serve); ses.setPermissionRequestHandler((w, p, ok) => ok(['fullscreen', 'keyboardLock', 'pointerLock', 'screen-wake-lock'].includes(p)));
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }, { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'togglefullscreen' }] }]) : null);
    open(); app.on('activate', () => { if (!win) open(); });
  }); app.on('window-all-closed', () => app.quit());
}
