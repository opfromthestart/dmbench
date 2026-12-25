# qwen435B — *Kagerou Daze ~ Serpent of the Endless Dusk*

A complete `danmaku_bench` implementation: one self-contained `index.html`
(HTML + CSS + JS inline, zero external assets, zero network). Open it in any
modern browser and play.

## The fantasy

You are **Kido Tsubomi** (Eye of Stillness), walking the riverbank at dusk as
the heatstroke wave rolls through the town. The cicadas are wrong, the street
lamps sweep like interrogators, and at the end of the bank **Momo Kisaragi**
(Heatstroke Eye) is holding an impromptu idol concert that the whole town's
bad decisions are feeding. Ten waves of mekanakucity-flavoured danmaku, ten
lines of argument, then six attacks from a boss who will not stop performing.

- **Player**: Kido — tiny 2.5 px hitbox (white dot in focus mode), 3 lives, 3 bombs.
- **Boss**: Momo Kisaragi — 6 attacks, each with its own HP pool *and* tick budget.
- **Theme mechanics**: wiggling snake bullets (Sasururring Sun-Snake), mekakushi-eye
  homing gazes, streetlamp spotlight sweeps, popping note bullets, heat-haze drift,
  idol hearts/stars, and a final "Eternal Kagerou Loop" that rewinds its own phases.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | move |
| Z (hold) | shoot (autofire while held) |
| Shift (hold) | focus: slow, precise, tighter shot spread, visible hitbox |
| X | bomb (clears bullets, damages everything, brief invulnerability) |
| Z during dialogue | fast-forward / advance line |
| R on end screens | refresh to replay |
| M | mute |

## Structure (matches the brief exactly)

- **Stage**: 7,200 ticks (2:00), 10 named waves, each with distinct spawn
  placement / movement / bullet behaviour. Several waves constrain movement
  (lamp sweeps, snake-wall gaps, the Constrictor's rings) without sealing dodges.
- **Dialogue**: clock frozen, semi-transparent box, portraits, typewriter text,
  10 lines of back-and-forth between Kido and Momo.
- **Boss**: 10,800 attack ticks (3:00) + declaration freezes, in the mandated
  order Nonspell → Spell → Nonspell → Spell → Nonspell → Spell:
  1. *Dusk Patrol* (NS) — patrol fans + timed rings
  2. *Heat Sign "Sasurring Sun-Snake"* (S) — weaving snake spirals, mid-breather
  3. *Spotlight Sweep* (NS) — sweeping beams + notes that pop into rings
  4. *Idol Sign "Curtain Call Fever"* (S) — verse / chorus / finale sections
  5. *Heatstroke Swarm* (NS) — lane snakes + drifting haze pressure
  6. *Daze Sign "Eternal Kagerou Loop"* (S) — looping phases with a rewind,
     ending in a gapped great ring; hardest, strictly dodgeable
- **Runtime**: stage + attack budgets = exactly 18,000 ticks; the clock reads
  ~18,650 (≈5:10) at clear because spell declarations and the death sequence
  also run on it — inside the 16k–20k target.

## Determinism

`Math.random()` appears nowhere. Every random draw comes from the seeded PRNG
(`SEED = 42`). Rendering never consumes randomness. Same seed + same inputs =
identical run (verified by replaying two full god-runs and comparing traces).

## Audio

Fully procedural Web Audio: three step-sequenced tracks (stage / dialogue /
boss) over oscillator + noise synthesis, plus SFX for shots, hits, deaths,
bombs, declarations and phase changes. Nothing is sampled; the audio scheduler
only reads `audioCtx.currentTime`, so it never feeds back into gameplay state.

## Repository layout

```
index.html        <- the deliverable (built; open this)
src/              <- readable sources, concatenated by tools/build.sh
tools/build.sh    <- rebuilds index.html from src/
tools/harness.js  <- headless DOM/canvas/audio stubs for node
tools/sim.js      <- auto-play dodge AI (difficulty/fairness probe)
tools/verify.js   <- structural + determinism checks (run: node tools/verify.js)
tools/shots.js    <- headless-chromium screenshot capture (visual review)
tools/shots/      <- captured frames of every section
```

## Verification performed

- `node tools/verify.js` — all checks pass: no `Math.random`, single-file HTML,
  god-run reaches STAGE CLEARED, dialogue freezes the clock, six attacks in
  NS,S,NS,S,NS,S order, every attack produces bullets, timeout total = 18,645,
  HP-kill path ends attacks early, deterministic replay, 10 waves summing to
  7,200, 10 dialogue lines.
- `node tools/sim.js` — dodge AI (grid planner + reactive repulsion + panic
  bombs) reaches tick ~7,190 of the stage on three lives; deaths are spread
  across waves rather than clustered, i.e. no undodgeable wall.
- `tools/shots.js` — 21 screenshots in real headless Chromium with zero page
  errors; every wave, dialogue, all six attacks and both end screens reviewed.

## Balance notes

Mid-stage waves (4–6) were iterated against the dodge-AI probe: snake-jab speed
and range, lamp sweep spacing/arc, homing-gaze turn rate and volley size, and
wisp counts were each trimmed until the probe could traverse the stage, which
keeps wave 1–10 pressure on a "hard but fair" curve for a first-time human
player with focus, bombs and retries available.