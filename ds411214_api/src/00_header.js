// ===========================================================================
//  MATRYOSHKA  --  "Inner Layer / Outer Shell"
//  A Touhou-style danmaku stage built on the danmaku_bench base engine.
//  Setting  : the nested doll-world of the vocal-synth song "Matryoshka"
//             (Neru, 2012 -- Hatsune Miku / GUMI).  Every layer of the world
//             is a doll, and every doll contains a smaller one.
//  Player   : GUMI (Megpoid) -- the diver, green hair, amber goggles; she
//             carries two little matryoshka "options" that keep time with her.
//  Boss     : Hatsune Miku as the OUTER DOLL -- a matryoshka-shelled idol with
//             teal twin-tails, who opens one shell per spell card.
//  Motifs   : matryoshka dolls, gramophones, sewing spools and threads, mirror
//             frames, music notes, star sparkles, nested rings.
// ===========================================================================
//  SEED: 42
//  All gameplay randomness comes from the engine PRNG `rng` (seeded 42).
//  Not one call to the browser's random source anywhere: physics, spawning
//  and every pattern read `currentTick` / `stageTime` only, so the same seed
//  plus the same inputs always produces the same run.
//
//  CONTROLS
//    Arrows / WASD ........ move
//    Z / Space ............ shoot (hold)
//    Shift ................ focus: slow movement, tight strong shots and a
//                           clearly drawn hitbox reticle
//    P .................... pause / resume (also suspends the audio context)
//    M .................... mute / unmute
//    Z / Space / Enter .... advance dialogue, confirm on title / over screens
//    R .................... restart after GAME OVER or STAGE CLEARED
//
//  STAGE STRUCTURE  (level clock = stageTime, 60 ticks/sec, dialogue excluded)
//    00000-07200 (0:00-2:00)  STAGE  -- 10 waves x 720 ticks
//        0-720    W1  First Layer ....... five red dolls, aimed 3-way fans
//      720-1440   W2  Gramophone Row ... 3 gramophones, counter-rotating spirals
//     1440-2160   W3  Thread Curtains .. spools + dolls; needle lanes
//     2160-2880   W4  Mirror Twins ..... side sweepers, opposed rice fans
//     2880-3600   W5  Bouncing Shells .. wall-bouncing dolls + spiral top
//     3600-4320   W6  Carousel ......... orbiting ring of dolls, rotating fans
//     4320-5040   W7  Spiral Loom ...... sweeping spiral arms + aimed rice
//     5040-5760   W8  Nest Unfolding ... columns of small dolls + gramophone
//     5760-6480   W9  Crossed Threads .. X-shaped needle curtains, moving gap
//     6480-7200   W10 Matryoshka Gate .. full mixed finale
//    07200            DIALOGUE -- 10 lines, GUMI vs MIKU.  The level clock is
//                     frozen (the base engine returns before stageTime++ while
//                     dialogueState.active), so dialogue costs no level time.
//                     Lines type on, Z/Space/Enter advances, and each line
//                     auto-advances a moment after it finishes typing so the
//                     scene can never stall or be skipped by accident.
//    07200-18000 (2:00-5:00) BOSS -- exactly 6 attacks, 10800 ticks total,
//                     order Nonspell / Spell / Nonspell / Spell / Nonspell /
//                     Spell.  Each attack owns its own HP bar and countdown:
//        07200-08700  A1  Nonspell  "Layered Shells"        (NS, 1500 t)
//        08700-10800  A2  Spell     "Nested Doll Spiral"    (S , 2100 t)
//        10800-12300  A3  Nonspell  "Spool Tension"         (NS, 1500 t)
//        12300-14400  A4  Spell     "Mirror Dolls: Pas de Deux" (S, 2100 t)
//        14400-15900  A5  Nonspell  "Gramophone Overload"   (NS, 1500 t)
//        15900-18000  A6  Spell     "All Layers Open"       (S , 2100 t)
//                     An attack ends when its HP is emptied OR its countdown
//                     reaches zero, so a full run is 18,000 ticks (5:00) when
//                     the player survives to the timers and ~16,400-17,600
//                     when every shell is actually broken open.
//
//  LIVES     : 4 (a shell or wave costs one; GAME OVER offers Z to continue)
//
//  MEDIA     : every sprite, background tile, glyph and sound is generated at
//              boot in this file (pixel rasteriser + Web Audio) -- the page
//              makes no network requests and needs no external asset.
// ===========================================================================
