# VORTEX OPS — Zero Hour: ZERO HOUR — RECRUIT TRIALS

Story campaign for the connected 5-zone training campus from Prompt 3 (WORLD.md). Each mission uses one campus zone in sequence. The campaign sits on top of the existing arena/bot modes, lobby UI, SWAS auto-scaler, and CrazyGames SDK v3 fallback. It does not replace them.

## Premise

You are a sharp-shooting recruit with reckless discipline. A top-ranked rival recruit is also in the trials. The five mission beats are timed recruit trials. Win fast to finish on top of the class.

## Campaign Beats (30–45 mins total, under 8 mins per mission)

1. Mission 1 — Outdoor Range: Pass the Range Test
   - Zone: Outdoor Range (WORLD.md).
   - Objective: hit timed target drills faster than the rival's benchmark.
   - Fail state: time the drills too slowly or miss too many timed targets.
   - Reward: weapon skin + calling card.

2. Mission 2 — Shoot House: Clear the Shoot House
   - Zone: Shoot House (WORLD.md).
   - Objective: breach and clear targets without hitting civilian/no-shoot cutouts.
   - Fail state: hit a no-shoot cutout or fail to clear the house before time runs out.
   - Reward: weapon skin + calling card.

3. Mission 3 — Night Training Area: Night Ops
   - Zone: Night Training Area (WORLD.md).
   - Objective: navigate low-visibility floodlight zones and eliminate patrol bots.
   - Fail state: lose too many targets or fail to clear the patrol route in time.
   - Reward: weapon skin + calling card.

4. Mission 4 — Urban Mock Village: Squad Exercise
   - Zone: Urban Mock Village (WORLD.md).
   - Objective: push through NIET/KP-style alleys with allied bots against the rival's squad.
   - Fail state: allied flank fails or squad objective not met in time.
   - Reward: weapon skin + calling card.

5. Mission 5 — The Final Exam: The Final Exam Building
   - Zone: Final Exam Building (WORLD.md).
   - Objective: multi-tier breach and extraction showdown to finish top of the class.
   - Fail state: fail the extraction or finish below the required rank.
   - Reward: campaign completion skin + calling card.

## Mission Objectives

Each mission has a clear 5-second objective shown in the HUD when it starts:
- A one-line objective text.
- A short time or score target where applicable.
- A live progress indicator.

## Fail States

- Missed timed targets.
- Hit civilian/no-shoot cutouts.
- Run out of time.
- Failed squad/extract objective.

Fail ends the mission with a short debrief line and the option to retry.

## Rewards

- Weapon skins per mission.
- Calling cards per mission.
- Campaign completion reward after Mission 5.
- Rewards are persisted and mirrored to the existing CrazyGames save helper when active.

## Save Schema

Versioned localStorage save: `vortex_campaign_v1`.

Minimal schema:
```
{
  version: 1,
  chapters: {
    1: { completed: true, bestTime: 214.3, rewardsClaimed: true },
    2: { completed: true, bestTime: 312.1, rewardsClaimed: true },
    3: { completed: false },
    4: { completed: false },
    5: { completed: false }
  },
  completed: false,
  lastMission: 1,
  unlockedAt: "2026-02-02T10:15:00Z"
}
```

- `chapters` is keyed by mission number.
- `completed` is true only after Mission 5.
- Save is written in localStorage and mirrored via the existing CrazyGames save helper when the SDK is active.

## Storytelling, Cutscenes & Audio

- Radio/instructor/rival subtitle lines trigger on zone or event triggers.
- Each line is under 15 words.
- Lines are always skippable with Space or Esc and never block movement.
- Camera-rail flyovers are brief and under 15 seconds.
- Flyovers use CSS letterbox bars and smooth FOV curves.
- No GPU Depth of Field in flyovers. Intel i3 stays at 60 FPS.

Dynamic Web Audio music cues:
- intro theme
- stealth/night pulse
- climax tension
- full victory theme

Music cues automatically duck under subtitle dialogue and hit markers.

## Chapter Select

- A Chapter Select menu unlocks in the lobby once the campaign is started.
- Completed chapters are saved in versioned localStorage.
- Chapter Select mirrors saves to the existing CrazyGames save helper when active.
- Chapter Select loads the matching campaign mission directly.

## Ending

- After Mission 5, play a skippable camera flyover over the campus.
- Show clean end credits.
- Credits are skippable.
- End state returns to the lobby with campaign completion saved.

## Implementation Notes

- Campaign is a game-mode layer on top of existing modes. It does not remove Free-For-All, Sniper Only, Gun Race, Thirst, or Zero Gravity.
- Campaign missions reuse the existing world builder, bot AI, weapons, HUD, SWAS, and audio.
- Subtitles use the existing HUD text path.
- Flyovers use a simple camera path with a CSS letterbox overlay and a smooth FOV curve. No post-processing Depth of Field.
- Music cues are generated with the existing Web Audio setup in `js/audio.js`.
- Save schema uses the existing localStorage path and the existing CrazyGames save mirror in `js/crazygames.js`.

## Verification Plan

1. Run `node --check` on all JS files.
2. One fast smoke check: lobby, Chapter Select, and all 5 campaign missions, with zero console/WebGL errors.
3. Do not run multi-round headless visual scoring loops. The software WebGL runner is too slow for that.
4. Commit and push to `origin main` and list exact files changed.

## Reference

Prompt adapted from 3dai.in / https://vi3w.in/guides/fps-game-ai-prompt. Keep this reference for Prompt 4.
