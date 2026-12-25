# deepseek411214 — MESMERIZER ~ Midnight Hypnosis Hour

A complete `danmaku_bench` implementation: **one self-contained `index.html`**
(HTML + CSS + JS inline, zero external assets, zero network requests, no build
step at play time). Open `index.html` in any modern browser and play.

Setting inspired by **“Mesmerizer”** (Satsuki / 32ki, Hatsune Miku & Kasane
Teto): the player is **Kasane Teto** (chimera, red drills, not buying any of
it) fighting **Hatsune Miku**, the sweet-voiced host of the *Midnight Hypnosis
Hour*. Visual motifs follow the song and the cast: hypnotic spirals and giant
eyes, CRT televisions, playing-card soldiers, candy / lollipops, carousel
horses, marionettes on strings, boomboxes and microphones — plus a stage framed
by red velvet curtains under sweeping spotlights.

## Controls

| key | action |
|---|---|
| Arrows / WASD | move |
| Z / Space | shoot (hold) · confirm / advance dialogue · start |
| Shift | focus: slow, precise, tighter shot spread, visible hitbox |
| X | spell bomb: clears bullets around Teto, damages enemies/boss, brief invulnerability |
| P | pause (freezes the level clock and suspends audio) |
| M | mute |
| R | restart (on STAGE CLEARED / GAME OVER) |

## Structure (matches the brief exactly)

- **Stage — 7,200 ticks (2:00), 10 named waves**: Test Pattern, Static Cling,
  Card Trick, Sound Check, Lollipop Rain, Carousel Run, Marionette Strings,
  Channel Flip, Broadcast Tower (mini-boss microphone), Season Finale.
  Spawn placement, movement and bullet behaviour differ per wave; movement is
  constrained by bullet walls with moving gaps (Card Trick / Season Finale),
  candy columns that cut the field into lanes (Lollipop Rain) and telegraph-
  aimed marionette strings (Marionette Strings), always with a fair dodge.
- **Dialogue — 12 lines** of back-and-forth between Teto and Miku, portraits,
  typewriter text, semi-transparent box. The level clock is frozen and the
  dialogue only advances on player input (Z / Space / Enter); first press
  completes the line, second press moves on — nothing is ever auto-skipped.
- **Boss — 10,800 pattern ticks (3:00) + 350 declaration ticks = 3:05**, six
  attacks in the mandated order **NS, S, NS, S, NS, S**:
  1. *Test Pattern Panic* (Nonspell, 1200) — counter-rotating 4-spoke spiral of
     hypno orbs with direction flips + aimed rice fans.
  2. *Hypnotic Carousel* (Spell, 2400) — five named sub-phases with 60-tick
     breathers: Carousel Spokes → Left Round → Right Round → Twin Carousel →
     Finale Trot → Curtain Call.
  3. *Channel Surfer* (Nonspell, 1200) — three broadcast channels cycling every
     100 ticks (aimed static / rotating-gap ring / spiral switch) with a
     screen-flip flash on every change.
  4. *Spotlight Serenade* (Spell, 2400) — six spotlight poses (Crosswalk, Left
     Sweep, Right Sweep, Center Cross, Low Left Waltz, Curtain Call); the boss
     glides between spotlights that are telegraphed by a pulsing ring, with a
     breather at every move.
  5. *Feedback Loop* (Nonspell, 1200) — twin counter-rotating spirals whose
     rotation flips every 300 ticks (with a visual pulse) + aimed fans + gapped
     rings.
  6. *MESMERIZER: Infinite Hypnosis* (final Spell, 2400) — five sub-phases
     separated by breathers: Kaleidoscope (eyes), Card Shuffle (descending
     card walls with a moving gap, telegraphed), Carousel Waltz (boss circles
     while a heart spiral turns), Mesmerizer’s Eye (slow big eye orbs + note
     spiral), Grand Finale.
- **Runtime**: stage 7,200 + boss 11,150 = **18,350 ticks ≈ 5:06**, inside the
  16,000–20,000 target. Dialogue does not count on the clock.
- **End states**: clear `STAGE CLEARED!` screen and `GAME OVER` screen, both
  with stats and instructions to refresh (F5) or press R; GAME OVER also offers
  Z to continue and retry the current wave / attack.

## Determinism

`Math.random()` appears nowhere in the file (not even for cosmetic noise — the
audio noise buffer uses a fixed LCG and render-side animation uses an integer
hash). All gameplay randomness comes from the seeded `PRNG` (`SEED = 42`).
Physics and pattern logic use `currentTick` / `stageTime` only; the loop
accelerator is the only user of `performance.now()`. Rendering never consumes
`rng`. Same seed + same inputs = identical run (verified by hashing two runs
plus a render-interleaved run).

## UX & readability

- **Hitbox**: Teto’s hitbox is a 2.6 px white dot with a red ring, drawn ABOVE
  bullets so it is never hidden; focusing adds a rotating teal tick ring, a
  14 px focus ring and a dotted graze ring. Bullet hitboxes are the bright
  cores of the sprites (and every bullet has a white core for readability).
- **HUD**: lives (hearts), spell bombs (teal stars), score, boss HP bar with
  10 % notches and sub-phase ticks (or stage progress), 6 phase stars (or 10
  wave squares), the current attack / wave name, and — only in the boss fight —
  the spell-card countdown with a SPELL / NONSPELL tag. Bottom band: graze,
  level clock, FOCUS indicator, seed.
- **Feedback**: bullet-wall telegraphs (sparkle rows + teal gap marker),
  marionette string warning rays, spotlight destination markers, muzzle glows,
  damage flashes, screen shake, confetti, spells declarations, sub-phase
  banners, hit invulnerability shield, bomb rings.
- **Audio**: fully procedural Web Audio (no samples): seven sequenced tracks —
  title, stage, dialogue, boss, boss2 (final spell), stage-clear fanfare, game
  over — with square/saw leads, triangle bass, arps, pads, noise drums and a
  feedback delay, plus ~20 SFX (shots, hits, explosions, graze, spell
  declaration, break, bomb, pose chime, player hit, death, dialogue blips,
  select).

## Repository layout

```
index.html            the deliverable (built; open this in a browser)
src/                  readable sources, concatenated in filename order by tools/build.py
  00_head.js          header comment, PRNG, core loop, input, state
  10_util.js          math, hash, sprite decoder, 5x7 pixel font
  15_sprites_data.js  generated pixel-art data (RLE)
  20_audio.js         audio graph, instruments, 7 tracks, SFX
  30_bullets.js       bullet / shot / particle pools + pattern helpers
  40_player.js        Teto: movement, focus, shots, bomb, hitbox, render
  50_enemies.js       enemy system (TV, boombox, card, lollipop, horse, puppet, lamp, mic)
  60_waves.js         enemy AIs + the ten waves
  70_boss.js          boss movement, six attacks, sub-phases, render
  80_dialogue.js      twelve-line conversation, typewriter, portraits
  85_bg.js            stage / title / six boss backdrops + animated motifs
  90_ui.js            HUD, banners, title, pause, clear / game-over screens
  95_main.js          state machine, update(), render(), debug hooks, boot
assets/               sprite masters (PNG) + contact sheets for review
tools/
  art_lib.py, gen_art.py   pixel-art generator -> assets/*.png + src/15_sprites_data.js
  build.py                 src/ -> index.html
  harness.js               headless DOM/canvas stubs; loads index.html into a node vm
  verify.js                structural + determinism + fairness checks (85 checks)
  sim.js                   dodge-bot balance simulator (strong / slow / weak bots)
  shots.js + shots_list.js headless-Chromium (CDP) screenshot capture + fps probe
  audiotest.js             headless-Chromium audio smoke test (graph, tracks, SFX, pause, mute)
  playtest.js              headless-Chromium key-driven playtest through real input events
  shots/                   captured frames of every section
```

## Verification performed

```bash
python3 tools/gen_art.py      # regenerate sprites + RLE data
python3 tools/build.py        # rebuild index.html
node tools/verify.js          # 85 checks: structure, determinism, fairness, HUD, pause, damage
node tools/sim.js             # balance table for waves / attacks (add --weak / --slow / --shoot / --full)
node tools/shots.js           # capture 37 screenshots + measure frame times in real Chromium
node tools/audiotest.js       # real Chromium audio: graph, track switches, SFX, pause, mute
node tools/playtest.js        # real Chromium, real key events: move, shoot, score, pause
```

Results at submission time:

- `verify.js`: **85 passed, 0 failed** — 10 waves contiguous over 0–7200, 12
  dialogue lines, 6 attacks NS,S,NS,S,NS,S with unique names, pattern budget
  10,800 + declarations, final level time 18,350 ticks, dialogue freezes the
  clock at 7,200, field empty at the dialogue hand-off, every attack spawns
  pressure, every spell breather fires nothing new, no bullet ever appears
  without a visible emitter / telegraph, determinism hashes identical across
  repeats and with rendering interleaved, HP-kill path ends an attack early,
  pause freezes / resumes, 0 lives → dying → GAME OVER → continue / restart.
- `sim.js (strong bot)`: takes **0 hits** through all waves and all six attacks
  (patterns are dodgeable), peak 100–260 bullets on screen, no wave longer than
  ~90 ticks without bullets, spell-card breathers respected.
- `sim.js (weak bot, 13-tick reaction latency)`: takes 1–3 hits per wave and
  dies during most boss attacks — the difficulty is real, but every section is
  survivable (terminal in `--full --shoot`, which clears the whole stage on 3
  lives with score 274k / graze 440).
- `shots.js`: 37 screenshots of every wave, dialogue, attack, declaration,
  pause and end screen; fps probe during the final spell (≈200 bullets):
  **avg 16.67 ms, worst 16.8 ms** (locked 60 fps) in headless Chromium.
- `audiotest.js`: AudioContext running, stage → boss → boss2 → clear → over
  track switches observed, all 17 SFX triggered, P suspends / resumes the
  context, M mutes, **0 exceptions, 0 console errors**.
- `playtest.js` (live rAF loop, real key events): title → Z starts the stage,
  held Z fires shots, arrows move the player (240 → 123), score/graze/bullets
  update, P freezes and resumes the level clock, 0 exceptions.

Balance snapshot (strong dodge-bot, full run with shooting): clears the stage
at t = 18,350 with 3 lives, score 274,056, graze 440. Boss peak bullets per
attack: 100 / 263 / 94 / 160 / 131 / 225; longest bullet-free stretch inside a
spell card is a deliberate breather (or the pause between spotlight poses).
