# The Lost One's Blackboard

A stage-4 style danmaku set in the classroom of Neru's *The Lost One's Weeping*. Everyone has gone home, Rin is still at
the blackboard with a question that has no answer, and Len has come to fetch her. Everything is drawn in chalk.

**Play:** open `index.html` in a browser (it works from disk, offline). Keep the `assets/` folder next to it.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move |
| Z / Space (hold) | Shoot, advance dialogue |
| Shift | Move slowly |
| P | Pause (losing focus also pauses) |
| X | Red Pen, when the gauge is full: for 5 seconds your shots rub out bullets |
| Left / Right on the title | Choose any wave or boss attack to practise |
| Z / R after a run | Retry that section / restart (or refresh the page) |

- Only the white dot on Len can be hit. On bullets, the white core is the part that hurts.
- Grazing fills the Red Pen gauge. Stars give an extra life at 40 and then every 80; fly to the top to collect them all.
- Dotted chalk lines are always drawn before something fast arrives.

## Structure

One run is about 17,000 to 19,900 ticks at 60 per second, not counting dialogue.

| Part | What happens |
| --- | --- |
| Stage, ticks 0 to 8,832 | Homeroom (paper planes), Arithmetic (digit columns), Geometry (growing triangles), Penmanship (pencil walls), Drafting (rolling hoops), Roll Call (repeat the bells), Trigonometry (sine corridor), Art Class (Miku and GUMI), P.E. (dodgeballs), Final Exam (red pen) |
| Dialogue | 10 lines, game clock stopped |
| Boss: Kagamine Rin | Carry the One, *Exam Sign "Can You Solve This?"*, Long Division, *Graph Sign "A Rose Drawn After School"*, Eight Segments, *Roller Sign "Flatten the Answer Sheet"* |

Waves start on bar lines of the 150 BPM stage song, and boss attacks on bar lines of the 180 BPM boss song.

## Files

- `index.html`: the whole game, in the order base engine, core systems, waves, boss, audio, rendering, core loop.
- `assets/`: sprites, handwriting, portraits and backgrounds. The music and sounds are synthesised in the page.
- `tools/`: not needed to play.
  - `make_art.py` redraws `assets/` (needs Python with pycairo, numpy and Pillow).
  - `sim.js` play-tests the real game script without a browser: `node sim.js run`, `oracle`, `spots`, `same`.
  - `browser.js` plays it in headless Firefox and takes screenshots: `node browser.js play out`, `node browser.js shots out 13:200`.

Original art, music and dialogue. The school chime in the music is the traditional Westminster tune, and the Japanese
title is set in Noto Sans CJK (OFL). Characters belong to Crypton Future Media (Rin, Len, Miku) and Internet Co. (GUMI).
