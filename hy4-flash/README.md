# Mesmerizer ~ A Spiral That Never Ends

A single-file, offline bullet-hell stage built on the supplied engine skeleton.
Open `index.html` in a modern browser — no build step, no network requests.

- **Setting:** 32ki's "Mesmerizer" — a neon stage that spirals its audience into a trance.
- **Player:** Kagamine Len, breaking the spell with a golden baton.
- **Boss:** Hatsune Miku, the Mesmerizer, microphone in hand.
- **Motifs:** spiral candies, hypno-eyes, pocket watches, music notes, spotlights, stars.
- **Seed 42 · 10 stage waves · 12 dialogue lines · 6 boss attacks (NS, S, NS, S, NS, S).**
- **Timeline:** 7,200 stage ticks + 10,800 boss ticks + five 54-tick inter-phase
  breaths = 18,270 gameplay ticks (~5:02), plus untimed dialogue.

## Controls

| key | action |
|-----|--------|
| arrows / WASD | move |
| Z / Space | shoot, advance dialogue |
| Shift | focus (slow, tight shot, visible hitbox) |
| X | bomb (3 stocks; clears bullets and damages the boss) |
| P | pause |
| M | mute |
| R | restart |

Three starting lives, plus one extend at wave 6, wave 9 and on entering the boss.

## Layout

```
index.html          deliverable: HTML + CSS + JS + all textures inlined as data URIs
src/
  shell.html        html shell / CSS
  00_core.js        header, PRNG, input, state, timeline comment
  10_util.js        bullets, curtains, telegraphed beams, particles
  20_player.js      movement, shots, bombs, collision, graze
  30_waves.js       enemies + ten named waves
  40_boss.js        boss movement + six attacks
  50_dialogue.js    twelve-line conversation
  60_render.js      sprites, backdrop, effects
  70_ui.js          HUD, dialogue box, banners, game-over / clear
  75_audio.js       procedural Web Audio music and SFX
  80_main.js        update loop and asset loading
tools/
  art_lib.py        drawing helpers (supersampled flat/ink style)
  gen_art.py        generates all 16 PNG textures
  build.py          src/ + assets/ -> index.html
  verify.py         structural + determinism + runtime checklist
  harness.js        headless JS harness (stubbed canvas)
  determinism.js    same-seed replay hash check
  sim.js            heuristic dodging bot for balance checks
  shot.py           headless Firefox frame capture at any tick
assets/             16 source PNG textures
```

## Tooling

```bash
python3 tools/gen_art.py          # regenerate textures
python3 tools/build.py            # rebuild index.html
python3 tools/verify.py           # structural + runtime checks (PASS)
node tools/determinism.js         # determinism check
node tools/sim.js                 # dodging-bot balance report
python3 tools/shot.py 6400 /tmp/frame.png
```
