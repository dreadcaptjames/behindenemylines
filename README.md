# HELLDIVERS: BEHIND ENEMY LINES

**An unofficial, fan-made, pixel-art action adventure set in the HELLDIVERS universe.**

*Behind Enemy Lines* is a cinematic, side-scrolling Metroidvania about a lone Helldiver fighting through an Automaton-held colony. What begins as a military operation becomes a search for the people left behind, uncovering encrypted transmissions, abandoned installations, and the truth buried beneath the surface.

## Operation Dead Signal

The colony has gone quiet. Automaton forces occupy its industrial corridors, communications are fractured, and distress signals point to something still alive deep underground.

As the Helldiver, you push through enemy patrols, restore critical systems, penetrate fortified facilities, and follow the trail of survivors. Radio transmissions from Super Earth, hostile machines, and the colony's inhabitants build a story that unfolds alongside the mission.

## The Game

- **Three acts, three connected maps.** The surface colony, Blacksite Zero and the tunnels to Shelter Twelve, joined by lifts you can ride both ways. New abilities open earlier places.
- **Tactical combat.** Dive, crouch and go prone. Armor deflects rifle fire, so aim for weak points, flank, or bring explosives. Reloading discards the magazine.
- **Stratagems.** Enter directional codes under fire to call in orbital strikes, supplies, anti-tank launchers, EMS strikes and sentries.
- **Three boss fights:** the Warden, the Reactor Sentinel and the Overseer.
- **Atmospheric pixel art.** Every area has its own palette, machinery, growth and landmark, with jointed animation for every character.
- **Play your way.** Rebindable keyboard, mouse and controller, plus touch. Prompts follow whichever device you are using.

## Original Soundtrack

Three original compositions give the campaign its musical identity:

- **Cup of Liber-tea** — the continuous theme for exploration and regular combat.
- **By Order of High Command** — music for the boss encounters.
- **Liberty Day** — the title-screen and mission-victory theme.

## Play

**[Play Behind Enemy Lines in your browser](https://dreadcaptjames.github.io/behindenemylines/)**

## Install

Free desktop versions for Windows, macOS and Linux are on the **[download page](https://dreadcaptjames.github.io/behindenemylines/download/)**. They play offline and keep their own saves.

## Development

The game is in [`game/overhaul/`](game/overhaul/) and has no build step; its [README](game/overhaul/README.md) covers the files and tests. The music comes from `game/audio`.

Pushing a change under `game/` to `main` publishes it to GitHub Pages. The desktop app in [`desktop/`](desktop/) wraps the same files; `.github/workflows/desktop.yml` builds it and launches it on all three systems. A push to `main` with a new version number also creates a GitHub release with the installers. The version is set in `desktop/package.json` and on the title screen in `ui.js`, and the build stops if they differ. Everything else in `game/` is the original v1.0.17 game and its Godot prototype, kept for reference and no longer published. The release ZIPs, `release-parts/`, and the top-level `mobile/` folder are historical archives.

---

*HE​​LLDIVERS: Behind Enemy Lines* is an independent, unofficial fan project and is not affiliated with or endorsed by Arrowhead Game Studios or Sony Interactive Entertainment. HELLDIVERS and related names, designs, and setting belong to their respective rights holders.
