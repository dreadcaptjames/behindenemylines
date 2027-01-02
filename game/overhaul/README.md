# Behind Enemy Lines, version 2

A ground-up rebuild, and the version published on GitHub Pages. The original game remains in `../browser-demo` for reference.

## Direction, chosen by the project owner

- **Feel:** tactical and weighty, in the Helldivers manner.
- **World:** the eight areas become large connected maps, and new abilities open earlier places.
- **Art:** full visual redesign with a Metroid-like atmosphere: a strong colour identity per zone, dense environmental detail, one landmark per area. Creatures and set pieces are original, not borrowed.

## Status

The whole campaign is playable, from landing to Shelter Twelve. Each act is one connected map, and lifts join them in both directions.

| Act | Areas | New abilities | Boss |
| --- | --- | --- | --- |
| I, Colony Delta-9 | surface colony, maintenance sublevel, archive | jump jets, arc cutter, stratagems | Warden |
| II, Blacksite Zero | intake, containment cells, power wing, reactor | bore beacons, EMS strike, magnetic grips, plasma gun | Reactor Sentinel |
| III, The Survivors Below | freight line, pumpworks, conversion works, shelter | twin-burn jets | Overseer Engine |

## Play and test

Open `index.html` in a browser; there is no build step.

    node tests/test_reachability.js   # explores all three maps with the real movement physics
    node tests/test_controls.js       # bindings, device switching, controls screen
    node tests/test_rules.js          # combat, stratagems, saving, the boss, random play

## Files in `js/`, in load order

| File | Holds |
| --- | --- |
| `core.js` | settings, maths, synthesised sound, music |
| `bindings.js` | keyboard, mouse, controller and touch input, presets, rebinding, controls screen |
| `world.js` | tiles, collision, sky, lighting |
| `rig.js` | skeletons, inverse kinematics, character drawing, hit zones |
| `scenery.js` | zone palettes, terrain and wall art, landmarks, atmosphere |
| `gait.js` | walking and running: stride, foot plant, body motion |
| `player.js` | movement, stances, weapons, poses |
| `combat.js` | particles, projectiles, armour, explosions, stratagems |
| `enemies.js` | enemy behaviour, drops, the Warden |
| `act1.js` | the Act I map, plus records and interactable objects for every act |
| `bosses.js` | boss fights, crawlers and husks, lasers, wave fights |
| `act2.js`, `act3.js` | the later maps, their landmarks and story |
| `ui.js` | HUD, menus, map screen |
| `portraits.js` | animated radio portraits |
| `script.js` | all scenes, replies, radio exchanges and records, with notes on each voice |
| `story.js` | radio queue, story scenes, mission log, ending; its header explains the plot |
| `mobile.js` | blocks system gestures, handles interruptions, full screen and wake lock |
| `main.js` | loop, saving, camera, rendering, touch controls |
