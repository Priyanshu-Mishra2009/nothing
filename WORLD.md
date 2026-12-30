# VORTEX OPS — Zero Hour: World Structure Plan

Connected 5-zone training campus for Intel i3 (60 FPS), built from the existing box-based world builder and the 9-map pipeline. No HDRI cubemap stalls, no external GLB streaming, and every zone uses procedural canvas textures + merged/instanced geometry.

## Zones

- 1) Shoot House — breach/CQB entry, overhead gantry + beacon. Tight angled rooms, doors, knee walls, low gantry along the entry axis with a rotating beacon light. Spawn near the breach door; exit leads to Outdoor Range via a side gate.
- 2) Outdoor Range — long lanes, firing-line tower. Three parallel lanes with berms, a tall firing-line observation tower, lane barriers, barrel props, and a cross-lane shortcut behind the berms. Leads to Urban Mock Village through a rear access gate.
- 3) Urban Mock Village — NIET/KP-style facades and alleys, clock + water tower. Facade blocks with repeating window strips, alley choke points, a central clock tower and a water tower on the east edge. Overlook angles from the tower. Leads to Night Training Area through a covered alley gate.
- 4) Night Training Area — floodlight masts, low-vis fog, emissive markers. Open training ground with tall floodlight masts, low-bearing emissive lane markers, berms and cover blocks, and fog/mood tuned toward cool blue-green. Leads to Final Exam Building through a guarded access corridor.
- 5) Final Exam Building — multi-tier extraction/objective hall, broadcast spire. Multi-level atrium with tiered balconies, stairs/ramps between levels, objective hall at ground, and a broadcast spire landmark above the roofline.

## Layout (ASCII top-down, approximate)

North
  +------------------------------------------------+
  | 1) Shoot House        2) Outdoor Range         |
  | [breach door] ----[side gate]---- lanes ------- |
  | gantry/beacon       tower                     gate|
  +---|------------------------------------[back gate]-+
      | 3) Urban Mock Village
      | facades + alleys, clock tower (C), water tower (W)
      |                                       +--[alley gate]---+
      |                                       | 4) Night Training|
      |                                       | floodlight masts|
      |                                       | emissive markers|
      |                                       |             [corridor gate]
      +---------------------------------------+----------------+
                                                    | 5) Final Exam Building
                                                    | atrium + tiers
                                                    | broadcast spire (S) above roof
                                                    +----------------

Approx zone footprint: each zone roughly 80-120 m across. Connecting lanes/gates are short 6-10 m corridors so travel reads as one continuous campus.

## Landmarks

- Shoot House: overhead gantry + rotating beacon light.
- Outdoor Range: firing-line observation tower.
- Urban Mock Village: clock tower + water tower.
- Night Training Area: floodlight masts + emissive lane markers.
- Final Exam Building: broadcast spire above the roofline.

## Soft Gating, POIs & Chunked Activation

- Each zone is visible from the previous zone through the connecting gate and skyline landmarks. No hard invisible wall; soft progression by checkpoints/unlocks.
- 1-2 lightweight POIs every ~20-40 m of travel: shortcuts, intel pickups, overlook angles. Use pooled/instanced props so POIs do not allocate at runtime.
- Distance-based sector activation:
  - Keep current sector + adjacent sectors enabled.
  - Disable far sectors.
  - Cap instanced foliage/rocks and use LOD + fog cutoff so activation changes stay under 50 ms on Intel i3.

## Mood Shifts, Minimap & Checkpoints

- Each zone gets a distinct lighting/fog/sky mood:
  - Shoot House: warm indoor-lit CQB, tighter fog, daytime sky visible at breach.
  - Outdoor Range: bright open daylight, long-range haze, hard sun.
  - Urban Mock Village: mid-day bright facade mood with softer sky, ambient glass reflections.
  - Night Training Area: cool blue-green night mood, floodlight pools, low-vis fog, emissive markers.
  - Final Exam Building: mixed atrium mood with brighter upper-tier sky visible through the spire.
- HUD minimap: compact minimap with zones, POIs, player position, and discovered landmarks.
- Discovered-landmark fast travel: once a landmark POI is reached, it unlocks as a fast-travel target and is persisted.
- Checkpoints: persisted in localStorage and mirrored to the CrazyGames data module when present. Checkpoint progress is zone-aware so a player can resume at the last unlocked zone/gate.

## Bots & Cover

- Bots use zone-specific cover nodes (walls, berms, pillars, facade corners, alley chokes). No clipping into walls. Cover nodes are registered per zone and validated against the nav grid from the existing `buildNav` pathing.
- Bot nav is reused from the existing arena builder: each zone defines blockers/boxes and the nav grid is rebuilt per zone. Transition gates are walkable corridors so bots and player move without respawning per zone.

## Implementation Notes

- World scales through the existing `buildWorld` + `buildNav` pipeline in `js/maps.js`, with new map defs added to `MAP_DEFS`/`MAP_IDS`.
- Static world geometry uses merged geometries and InstancedMesh for repeated props (pillars, berms, barrels, facade window strips, floodlight masts, water tower tiers).
- Procedural canvas textures only; no external textures or GLB.
- Sector activation state is owned by the game loop; far sectors are deactivated by hiding/removing their group and resetting owned-material/texture usage if needed.
- Zone mood is set by map def `light`, `sky`, `fog`, `fogDensity`, `theme`, and `sunPos`, same as existing maps.

## Verification Plan

1. Read the current smoke test log first.
2. `node --check` on modified JS files.
3. Smoke test across the 5 campus zones for zero console/WebGL errors.
4. Commit and push when ready. List exact files changed.
