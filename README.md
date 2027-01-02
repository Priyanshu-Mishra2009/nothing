# VORTEX OPS: Zero Hour

A 3D browser FPS built with Three.js, plain HTML/CSS and ES modules. No build step, no backend.

**Play live:** https://priyanshu-mishra2009.github.io/nothing/

## Features

- **Photoreal procedural 3D world** — every material is generated in JS as canvas PBR textures (map, roughness, bump, metalness): wet cracked asphalt with reflective puddles, weathered brick warehouses with lit windows, concrete, corrugated rusted shipping containers, hazard-striped jersey barriers, wooden supply crates, oil drums, wrecked cars, graffiti decals and street lamps. `FogExp2` haze, warm shadow-casting sun, sky dome, PMREM image-based reflections, additive sun shafts, and ACES Filmic tone mapping with bloom + vignette post-processing (graceful fallback to direct render when WebGL2 post-processing is not available).
- **Detailed first-person weapons** — multi-part receivers, Picatinny rails with teeth, holographic red-dot sights with a glowing reticle, gloved hands and sleeves. Dynamic shell casings, barrel smoke, muzzle flash light, wall sparks and bullet-hole decals.
- **Articulated 3D soldiers** — camo-textured bots with helmets, visors, backpacks and rifles. Walk animation, hit flinch and a collapse animation on elimination.
- **SWAS (Smart WebGL Adaptive Scaling)** — `js/swas.js` samples raw frame time in rolling 60-frame windows and scales pixel ratio, shadow map size, puddle reflection strength, particle density and bloom. Manual Low / Medium / High / Ultra presets live in Settings.
- **Tactical HUD** — circular mini-radar with walls, pickups and red enemy blips; top-center FPS / ping pill; colored killfeed with weapon icons; bottom-left mode label, green HP bar with heart icon and blue AP armor bar with shield icon; bottom-right large ammo counter with bullet pips, grenade count and reload bar; X hitmarkers, directional damage arcs, sniper scope overlay and hurt vignette.
- **Portal layout** — top nav tabs (`PLAY NOW`, `WEAPONS`, `MAPS`, `LEADERBOARDS`, `SETTINGS`) with a live FPS badge; left sidebar with quick loadout (Assault / Sniper / Close-Quarter hot-swap), current server selector, leaderboard rating and controls card.
- **Gameplay feel** — weapon sway, sprint FOV kick (Shift), ADS zoom with sensitivity scaling, screen shake on hits and grenades, metallic body-hit tick and headshot chime, smart strafing / cover-seeking bots.
- **Nine arenas** — Abandoned Complex, Neon Cyber-Street, Desert Outpost, three Varanasi maps (BHU Temple Grounds, Dashashwamedh Ghat, Manikarnika Burning Ghat), plus **Kashi Vishwanath Corridor** (pillared sandstone corridor with glowing brass diyas and marigold garlands), **NIET Greater Noida Campus** (glass-and-ACP academic blocks, walkways, courtyards and campus signage) and **Overcast Tactical Range & Warehouse** (plywood killhouse, concrete rooms, sandbags and wet asphalt).
- **Five modes, skins, leaderboards** — Free-For-All, Sniper Only, Gun Race, Thirst and Zero Gravity. Reward points unlock weapon skins; profiles, settings and leaderboards are saved to `localStorage` and mirrored to the CrazyGames data module when the SDK is present.
- **CrazyGames SDK v3** — `js/crazygames.js` loads the SDK with a timeout and falls back to a local stub offline. It sends `gameplayStart` / `gameplayStop` / `happytime`, supports midgame and rewarded ads (mutes audio, locks input, resumes cleanly) and mirrors cloud saves.
- **Procedural audio** — all sounds are generated with the Web Audio API. No audio files.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| `Shift` | Sprint |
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

Then open `http://localhost:8000/`. Three.js and its post-processing add-ons load from jsDelivr through the import map in `index.html`.

## Project layout

```
index.html          portal page, HUD markup, import map
css/style.css       portal theme and tactical HUD styles
js/main.js          entry point (starts the game + portal)
js/game.js          game engine, modes, HUD, input, post-processing, combat effects, match flow
js/crazygames.js    CrazyGames SDK v3 wrapper: lifecycle, ads, cloud/local save fallback
js/maps.js          arena definitions (9 maps), PBR world builder, props, sky, puddles, navigation grid
js/textures.js      procedural PBR texture, decal, sky and camo generators
js/weapons.js       weapon stats, skins, first-person viewmodels
js/ai.js            articulated bot AI, difficulty scaling
js/audio.js         procedural Web Audio sound effects
js/swas.js          SWAS adaptive graphics controller
js/ui.js            portal UI, tabs, settings, skins shop, leaderboards (localStorage)
```

## Deployment

The site is fully static. GitHub Pages serves it from the `main` branch root (`/`).

## License

MIT
