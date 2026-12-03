# Senbonzakura ~ A Thousand Blossoms Bloom

Danmaku stage built on the supplied engine skeleton. One file, no network, no build step:
open `index.html` in a browser.

- Song reference: "Senbonzakura" (Kurosa-P, Hatsune Miku, 2011) — Taisho-roman festival night.
- Player: Kagamine Rin. Boss: Hatsune Miku, keeper of the thousand blossoms.
- Seed 42 · 10 stage waves · 12-line dialogue · 6 boss attacks (NS, S, NS, S, NS, S).
- Timeline: 6,900 stage ticks + 11,200 boss ticks = 18,100 (5:01) plus untimed dialogue.

## Controls

| key | action |
|-----|--------|
| arrows / WASD | move |
| Z / space | shoot, advance dialogue |
| shift | focus (slow, tight shot, hitbox ring) |
| P | pause |
| M | mute |
| R | restart |

## Layout

```
index.html          generated deliverable (single file, textures inlined)
src/                readable sources, concatenated in ORDER by tools/build.py
  shell.html        html shell + css
  00_core.js        header, PRNG, core loop, input, assets
  10_util.js        bullets, particles, decor
  20_player.js      player and shots
  30_waves.js       enemy system + 10 waves
  40_boss.js        boss + 6 attacks
  50_dialogue.js    conversation
  60_render.js      60/75_audio.js  70_ui.js  80_main.js
assets/             source PNGs (quantized to 80 colours + base64 at build time)
tools/
  art_lib.py        drawing helpers (ink contours, woodblock fills, grain)
  gen_art.py        boss + player sprites
  gen_art2.py       enemies, bullets, background, branches
  build.py          source -> index.html
  harness.js        runs the game headless in node (stubbed canvas)
  sim.js / probe.js dodging-bot simulation for pattern balance
  determinism.js    same-seed replay hash check
  shot.py           headless firefox frame capture at any tick
  verify.py         structural checklist
```

## Tooling

```bash
python3 tools/gen_art.py && python3 tools/gen_art2.py   # regenerate textures
python3 tools/build.py                                  # rebuild index.html
python3 tools/verify.py                                 # structural + determinism checks
node tools/sim.js                                       # dodging bot over the full run
python3 tools/shot.py 1500 /tmp/frame.png               # capture a tick
```
