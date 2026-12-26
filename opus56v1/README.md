# Three O'Clock Revolution

A five-minute bullet-hell stage inspired by the Vocaloid song "Daughter of Evil".
MEIKO, the red swordswoman, storms the palace of RIN and her servant twin, LEN.
The art is stained glass, and the score is an original waltz: 1 bar = 60 ticks = 1 second, so bullets move on the beat.

**To play:** open `index.html` in a modern browser. It is one file, works offline, and needs no build step.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move |
| Z / Space | Shoot, start, next dialogue line |
| Shift | Focus: slow and precise, stronger forward fire |
| P | Pause (leaving the window also pauses) |
| R / F5 | Play again after GAME OVER or STAGE CLEARED |

Only the white dot on MEIKO can be hit. Unfocused fire includes seeking shards; focused fire does more damage straight ahead.
You start with 3 lives. A heart drops from the chandelier, the cannon, and the first two spells.

## Structure

| Time | Section |
| --- | --- |
| 0:00-2:22 | Ten waves: roses, cavalry, teapots, halberd drill, hedge maze, chandelier, clockwork, masquerade, letters, last gate |
| (clock stopped) | Dialogue, 11 lines |
| 2:22-about 5:00 | RIN: Nonspell, Spell, Nonspell, Spell, Nonspell, Spell |

| Attack | Limit | How to read it |
| --- | --- | --- |
| Tantrum I "Kneel!" | 22 s | Three rings a bar: straight, curling left, curling right |
| Clock Sign "The Hour of Tea Strikes Three" | 31 s | Orbit ahead of the minute hand and round the tip of the hour hand; rest while the bell rings |
| Tantrum II "Let Them Eat Brioche" | 22 s | Weave the pinwheel while buns drop in arcs |
| Blade Sign "Guillotine Minuet" | 33 s | Leave the red lanes on the beat; landed blades stay as walls; rest while petals fall |
| Tantrum III "Mirror, Flatter Me" | 22 s | Shards bounce once off the side walls and turn blue |
| Twin Sign "Last Waltz of Daughter and Servant" | 43 s | Crowns step on beat one, blue roses on beats two and three; then pinwheels, bells, and both together |

## Code

Everything is in `index.html`, in this order: the benchmark's base engine, art, engine, stage waves, dialogue, boss, music, update, render, core loop (unmodified).
All gameplay randomness comes from `rng` (seed 42), and patterns run on `stageTime`, so the same seed and inputs give the same run. A second seeded generator, `fxRng`, drives only sparks and dust.
