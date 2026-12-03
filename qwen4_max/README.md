# Matryoshka ~ Nesting City

A playable ~5-minute Touhou-style danmaku stage built on the `danmaku_bench`
engine skeleton. Single self-contained `index.html` — no network requests, no
build step, no external assets. Open it in any modern browser and play.

## Lore

Set inside a pop-art **Nesting City** inspired by Hachi's vocal-synth duet
**"Matryoshka"** (Hatsune Miku & GUMI): a city that folds shut like a nesting
doll, trapping every voice inside.

- **Player:** Hatsune Miku, riding her leek.
- **Boss:** GUMI, the Dollmaker, who keeps the city closed.
- **Motifs:** matryoshka dolls that hatch into smaller dolls (the signature
  splitting-bullet mechanic), wind-up toy soldiers, carousel horses, juggling
  clowns, boomboxes, graffiti stars, confetti — and the other Vocaloids
  (Rin, Len, Luka, KAITO, MEIKO) trapped inside dolls as enemies.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move |
| Z / Space | Shoot (hold); also advances dialogue |
| Shift | Focus: slow movement, tight shot, visible hitbox |
| P | Pause |
| M | Mute |
| R | Restart after GAME OVER / STAGE CLEARED |

## Structure (seed 42, 60 ticks/s, ~18,100 ticks ≈ 5:01)

- **Stage — 140 s, 10 waves:** Wind-up Scouts → Twin Dolls → Boombox Alley →
  Luka Carousel → Soldier Parade → Juggling Clowns → MEIKO Vanguard →
  Graffiti Taggers → KAITO Doll Wall → Matryoshka Rush.
- **Dialogue — 15 s** (gameplay frozen, not counted in stage time): 10 lines,
  Miku vs GUMI, semi-transparent box with portraits and typewriter text.
- **Boss — ~146 s, exactly 6 attacks (NS, S, NS, S, NS, S):**
  1. NS *Wind-up Patrol* — aimed fans + rings
  2. S **Doll Sign 「Matryoshka」** — big dolls hatch into dolls hatch into pellets; petal breathers
  3. NS *Carousel Crossfire* — orbiting horse emitters, tangential spirals
  4. S **Circus Sign 「Karakuri Carnival」** — gravity-arc juggling cascade, tempo A/B/breather/C
  5. NS *Graffiti Storm* — paint fans + crossing corner streams
  6. S **City Sign 「Nesting Metropolis」** — final: rotating doll rings + petal curtains with a roaming safe gap + aimed confetti, regular breathers

Each attack ends on HP depletion or timeout. HUD shows boss HP, phase pips,
spell countdown, lives, graze, score, and the current attack name.

## Determinism

All gameplay randomness comes from the seeded PRNG (`SEED = 42`); the built-in
unseeded random function is never used. No wall-clock drives gameplay — every
spawn, path, and pattern keys off `currentTick` / `stageTime` / entity age.
Decorative texture and audio noise use a separate PRNG so they never perturb
the gameplay sequence. Same seed + same inputs = identical run (verified by
`tools/sim_test.js`).

## Audio

Fully procedural Web Audio score (150 BPM carnival-minor: oom-pah bass,
staccato square lead, music-box plucks, accordion stabs, noise drums) with
distinct stage / dialogue / boss / final-spell arrangements, plus SFX for
shots, hits, doll hatching, grazes, deaths, spell declarations, and fanfares.
Starts on first keypress; M mutes.

## Tests (dev tools, not needed to play)

```sh
node tools/sim_test.js all     # structure, runtime budget, determinism, crude-dodger fairness
node tools/dodge_test.js all   # model-predictive dodger: per-wave / per-attack survival
node tools/shots.js            # headless-chromium screenshots of every section (needs puppeteer-core)
```

`window.__DMB` is a small dev hook (tick fast-forward, state snapshot, god mode,
boss-attack jump) used by the tools above; it does not affect normal play.