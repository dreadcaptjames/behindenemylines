'use strict';
// Copies the web game into app/, laid out as the website lays it out, and checks the two versions agree.
const fs = require('fs'), path = require('path'), here = path.join(__dirname, '..'), game = path.join(here, '../game'), out = path.join(here, 'app');
const shown = /Version ([\d.]+)'/.exec(fs.readFileSync(path.join(game, 'overhaul/js/ui.js'), 'utf8'))?.[1], want = require('../package.json').version;
if (shown?.split('.').concat('0').slice(0, 3).join('.') !== want) { console.error(`The title screen says ${shown} but desktop/package.json says ${want}.`); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'audio'), { recursive: true });
fs.cpSync(path.join(game, 'overhaul/js'), path.join(out, 'play/js'), { recursive: true }); for (const f of ['index.html', 'icon.png', 'manifest.webmanifest']) fs.copyFileSync(path.join(game, 'overhaul', f), path.join(out, 'play', f));
for (const f of ['liberty_day_anthem', 'cup_of_liber_tea_combat', 'by_order_of_high_command_boss']) fs.copyFileSync(path.join(game, 'audio', f + '.mp3'), path.join(out, 'audio', f + '.mp3'));
console.log('Prepared version ' + want);
