# VORTEX OPS: Zero Hour

A complete 3D browser FPS built with Three.js, plain HTML/CSS and ES modules. No build step, no backend.

**Play live:** https://priyanshu-mishra2009.github.io/nothing/

## Features

- **3D first-person engine** — WebGL rendering, pointer-lock mouse look, AABB collision, stairs, elevated perches, jump and crouch.
- **Five modes** — Free-For-All, Sniper Only, Gun Race (every kill upgrades your weapon), Thirst (health drains, kills heal) and Zero Gravity.
- **Three arenas** — Abandoned Complex, Neon Cyber-Street and Desert Outpost, each with cover, ramps, sniper perches and health/ammo pickups.
- **Arsenal** — VK-7 Assault Rifle, Breacher Shotgun, Longbow Rail-Sniper, MK-II Heavy Pistol and the rare Golden Gun. All have 3D first-person viewmodels, recoil, muzzle flash and ADS zoom.
- **Skins** — five weapon finishes bought with reward points from matches.
- **Smart bots** — pathfinding, strafing, cover-seeking and reloading. Difficulty: Rookie, Veteran, Nightmare.
- **Tactical HUD** — mini-radar, hitmarkers, directional damage arcs, kill feed, live FPS/ping counter and a sniper scope overlay.
- **Procedural audio** — all sounds (guns, reloads, footsteps, hitmarkers, explosions) are made with the Web Audio API. No audio files.
- **Local leaderboards** — simulated global board plus your own saved matches, stored in `localStorage`.
- **Portal UI** — dark gaming hub with mode cards, loadout picker, controls guide and leaderboard.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| Left Click | Fire |
| Right Click | ADS zoom |
| Wheel / `1` `2` `3` | Switch weapon |
| `R` | Reload |
| `G` | Frag grenade |
| `H` | Medkit (+50 HP) |
| `C` | Crouch (hold) |
| `Space` | Jump |
| `Esc` / `Tab` | Pause and release the mouse |
| `M` | Toggle radar |

## Run locally

Serve the folder with any static file server (ES modules need HTTP):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. Three.js loads from jsDelivr through the import map in `index.html`.

## Project layout

```
index.html          portal page, HUD markup, import map
css/style.css       portal theme and game HUD styles
js/main.js          entry point (starts the game + portal)
js/game.js          game engine, modes, HUD, input, match flow
js/maps.js          arena definitions, world builder, navigation grid
js/weapons.js       weapon stats, skins, first-person viewmodels
js/ai.js            bot AI, difficulty scaling
js/audio.js         procedural Web Audio sound effects
js/ui.js            portal UI, skins shop, leaderboards (localStorage)
```

## Deployment

The site is fully static. GitHub Pages serves it from the `main` branch root (`/`).

## License

MIT
