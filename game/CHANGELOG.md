# v2.3.0

- The whole script is rewritten, with a distinct voice for every character.
- Ilse's scene in Act II is much fuller, and a new main-path scene introduces Dr. Oda Fenn.
- You choose what to say in key scenes, and one answer is remembered later.
- Twelve short radio exchanges play as you explore.
- The Helldiver steps to a natural distance and faces whoever is speaking.
- A clear mouse pointer in menus, the map, pages and scenes.

---

# v2.2.1

- The Helldiver walks and runs like a person: feet plant and roll from heel to toe, legs straighten and push off, heels kick up, and the stride is half as fast and twice as long.
- The body follows: he leans into a run, turns at the hips and shoulders, lowers the rifle to a carry when not shooting, and settles with a small step when he stops.
- Smoother jumping, crouch-walking and ladder climbing.

---

# v2.2.0

- Desktop versions for Windows, macOS and Linux that play offline, with full screen and a quit option.
- Full screen is available in desktop browsers from the menu.
- New download page.

---

# v2.1.1

- Touch: stratagem codes work again, now with large arrow buttons and a readable code list. Aim with the right stick and let go to throw; a dotted arc shows where the beacon lands.
- Touch: pushing the stick up stands you up from prone again.
- Touch: tutorial hints no longer sit under the controls.
- Controllers get the same beacon arc.

---

# v2.1.0

- The story now runs through the main path: three quiet scenes, one per act, and a full ending.
- Project Silence has a motive, hinted at from the first radio call.
- Mission Control and the captain of the SES Judgment of Dawn are separate characters with their own portraits. New characters: Ilse and Nell Marren.
- Story messages wait for a lull in the fighting and survive deaths, lifts and reloads.
- New mission log in the pause menu for rereading every transmission and record.

---

# v2.0.3

- Reworked the Helldiver to read clearly as standard-issue armor: winged skull shoulder, helmet crest and brow, breathing mask, yellow trim and a yellow-hemmed cape. The radio portrait, shelter drawing and icon match.

---

# v2.0.2

- Phones and tablets: double-tap zoom, pinch zoom, long-press menus, text selection and pull-to-refresh no longer interrupt play.
- The game pauses and saves on calls, app switches, rotation and the back button, and no control stays held down.
- Controls keep clear of the notch and home bar, the screen stays awake, and the game can run full screen or from the home screen.
- Fixed sound failing to start on iPhone and iPad.

---

# v2.0.1

- New animated radio portraits for every speaker, including the Overseer, the facility loudspeaker and recovered records.
- Long radio lines no longer reflow while they type out.

---

# v2.0.0

- Rebuilt the whole campaign on a new engine in `overhaul/`: three connected maps, tactical combat, stratagems, three bosses, new art and jointed animation.
- Rebindable keyboard, mouse and controller, plus touch, with prompts that follow the device in use.
- Saves from version 1 do not carry over.

---

## v1.0.17 — Radio Portrait Upgrade

- Eight new native 64×64, reduced-palette 16-bit-style portraits for Mission Control, the playable Helldiver, Shelter Twelve's survivor representative, Automaton command, the Warden, the Reactor Sentinel, shipboard technical/archival feeds, and anonymous intercepted broadcasts.
- Portrait selection follows dialogue speaker identity rather than showing one generic faction icon; unconfirmed intercepted transmissions remain visually unidentified until the story reveals their source.
- Rebuilt the left radio card with the character's face, source-specific accent and channel identification.
- Gameplay, campaign route, original soundtrack, mobile controls and save data unchanged.
- Artwork generated specifically for this project's game; source sprite sheet not included in compact release.

## v1.0.16 — Independent mouse aiming
- Fixed keyboard movement/jump interrupting mouse aim; hover-aim and firing are independent.
- Mouse cursor now controls rifle aim during locomotion and jumping, not only when clicking.
- Preserved touch-stick aiming and controller input priority.

## v1.0.14 — Liberty Day soundtrack
- Added the third original composition as title/victory anthem, with no normal-combat music switching.
- Crossfade and mobile audio mixing preserved; full campaign unchanged.

# v1.0.13 — MOBILE UX REFINEMENT // PHASE 5

Added saved mobile-control presets (left/right-handed, size, opacity), a drag-to-steer directional pad, optional input haptics, optional 30 FPS battery saver, responsive one-row landscape equipment controls, touch music volume in options, and quick return/reset buttons. Preserved double-tap zoom prevention and simultaneous touch actions. Campaign, original soundtrack and earlier four visual/UX phases remain intact. See `RELEASE_NOTES_v1.0.13.md`.

---

# v1.0.12 — ENVIRONMENTAL ATMOSPHERE // PHASE 4

Eight world-space atmosphere scenes now include ventilation fans, drive systems, coolant droplets, steam and dust, status-responsive light fixtures, and sector-specific story dressing. Low-detail environment effects can be enabled and remembered; reduced-effects also calms background motion and flickering. All original gameplay, music and mobile controls are preserved. See `RELEASE_NOTES_v1.0.12.md`.

---

# v1.0.11 — MISSION INTERFACE // PHASE 3

Rebuilt title, pause, victory, HUD, objective tracker, and sector map with consistent visual hierarchy. Added pointer/keyboard/controller navigation, saved-checkpoint reset confirmation, world-pausing map, enhanced status prompts, browser settings for reduced effects and tutorial hints, and updated touch layout. Preserves the full eight-area campaign and original soundtrack. See `RELEASE_NOTES_v1.0.11.md`.

---

# v1.0.10 — HELLDIVER ART & ANIMATION // PHASE 2

Increased readable run-cycle leg travel, added shoulder-anchored cape motion, redesigned four airborne and horizontal tactical-dive poses, kept the helmet/visor facing forward, introduced a separate standing fire pose, and made rifle/bullet/muzzle alignment follow body movement. Added asset/screenshot state regression tests. No campaign or music changes. See `RELEASE_NOTES_v1.0.10.md`.

---

# v1.0.9 — VISUAL SYSTEM CLEANUP // PHASE 1

Standardized eight sector color palettes and platform silhouettes, reduced background noise, restored concept-art legibility in old sectors, marked gap edges, standardized in-world interaction signals, and differentiated hazardous water from safe cyan elements. No game rules or soundtrack edits. See RELEASE_NOTES_v1.0.9.md and VISUAL_STYLE_GUIDE.md.

---

# v1.0.8 — ACT III // THE SURVIVORS BELOW

Added three playable environments, six story logs, Act III story/dialogue and ending, quest gates, persistent chapter state, and new backdrop art. Fixed one-way platform collision. See RELEASE_NOTES_v1.0.8.md and ACT_III_FIELD_GUIDE.md.

---

# v1.0.7 — Continuous Main Theme

- **Cup of Liber-tea** now loops throughout exploration and ordinary combat, with no transitions when enemies appear/disappear.
- **By Order of High Command** is reserved for Warden and Sentinel boss encounters. The boss cue holds for 6.5 seconds after losing proximity to avoid repeated changes near encounter boundaries.
- The main theme's playhead is never reset when entering or leaving a fight; it continues quietly behind boss music and returns smoothly.
- Radio dialogue continues to duck the active track; pause and background tabs remain silent; music volume/toggle and iPad touch audio remain intact.
- Updated the Godot companion music policy and the browser music tests. Browser media playback still requires a user gesture on iPad.

---

# v1.0.6 — Original Soundtrack Integration

- Added `Cup of Liber-tea` as the combat composition and `By Order of High Command` for the Warden/Sentinel bosses.
- Converted original stereo WAV masters into optimized, crossfade-seamed 192 kbps MP3 game assets.
- Kept the quieter existing exploration underscore, with dynamic fades between music states and radio-dialogue ducking.
- Added master music level slider (browser storage) alongside the existing music toggle.
- Added a Web Audio gain mixer for reliable iPad Safari volume control after user input.
- Updated Godot companion music source references (engine runtime unverified).
- Preserved v1.0.5 movement, dive, Automaton scale, and touch controls.

---

# v1.0.5 — Movement and Automaton Scale

- Added 4 painted jump keyframes, improved jump-jet posing, and 4 dedicated dive keyframes for right/left facings.
- Dive action now has crouch, airborne launch, travel, recovery, and matching horizontal/vertical momentum.
- Replaced the old dive's upright sprite/shifting behavior with a horizontal prone pose and dynamic collision box.
- Scaled 7 Automaton ground-unit variants and coordinated enemy hitboxes, threat detection, optics, firing positions and melee ranges.
- Kept drones and turrets smaller by design and preserved existing Hulk-class bosses.
- Preserved browser touch controls, save compatibility, two-act progression, character rifle aim and environmental depth fixes.
- Updated editable Godot companion; engine execution remains unverified.
