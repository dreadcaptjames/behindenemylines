# Overhaul (in progress)

A ground-up rebuild of the game. The published game in `../browser-demo` is untouched, and the Pages workflow does not deploy this folder yet.

## Direction, chosen by the project owner

- **Feel:** tactical and weighty, in the Helldivers manner.
- **World:** the eight areas become large connected maps, and new abilities open earlier places.
- **Art:** full visual redesign with a Metroid-like atmosphere: a strong colour identity per zone, dense environmental detail, one landmark per area. Creatures and set pieces are original, not borrowed.

## Status

Act I is playable from landing to the Warden: the surface colony, maintenance sublevel and hidden archive are one map. Acts II and III are not started. Key rebinding from the old version is not ported yet, and the radio portraits are still the old art.

## Play and test

Open `index.html` in a browser; there is no build step.

    node tests/test_reachability.js   # explores the map with the real movement physics
    node tests/test_rules.js          # combat, stratagems, saving, the boss, random play

## Files in `js/`, in load order

| File | Holds |
| --- | --- |
| `core.js` | input, synthesised sound, music |
| `world.js` | tiles, collision, sky, lighting |
| `rig.js` | skeletons, inverse kinematics, character drawing, hit zones |
| `scenery.js` | zone palettes, terrain and wall art, landmarks, atmosphere |
| `player.js` | movement, stances, weapons, poses |
| `combat.js` | particles, projectiles, armour, explosions, stratagems |
| `enemies.js` | enemy behaviour, drops, the Warden |
| `act1.js` | the Act I map, records and interactable objects |
| `ui.js` | HUD, menus, map screen |
| `main.js` | loop, saving, camera, rendering, touch controls |
