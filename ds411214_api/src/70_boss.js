// ===========================================================================
//  BOSS  --  MIKU, THE OUTER DOLL
//  Six attacks, 10,800 ticks: Nonspell / Spell / Nonspell / Spell / Nonspell /
//  Spell.  Each attack is a list of sub-phases; every sub-phase has its own
//  boss motion (a "dance route") and its own fire pattern, and the boss always
//  glides (never teleports) from the previous position into the new route.
//  Sub-phases are visible: a chime, a sparkle ring, and a change of density.
// ===========================================================================
function ph(dur, x, y, fire) { return { dur: dur, x: x, y: y, fire: fire }; }

const ATTACKS = [
  // =================================================================== A1 NS
  {
    name: 'Layered Shells', kind: 'NS', dur: 1500, hp: 510,
    phases: [
      ph(1500,
        function (t) { return 240 + Math.sin(t * 0.0135) * 150; },
        function (t) { return 130 + Math.sin(t * 0.031) * 16; },
        function (t, local) {
          if (t >= 26 && t % 96 === 0) {
            const ring = (t / 96) | 0;
            fireRing(boss.x, boss.y + 12, 24, 1.75, 'doll', { start: (ring & 1 ? PI / 24 : 0) + t * 0.0009 });
          }
          if (t % 48 === 24) fireAimedFan(boss.x, boss.y + 12, 3, 0.22, 3.15, 'rice');
          if (t % 240 === 132) fireAimedFan(boss.x, boss.y + 12, 5, 0.40, 4.3, 'shard');
        }),
    ],
  },
  // =================================================================== A2 S
  {
    name: 'Nested Doll Spiral', kind: 'S', dur: 2100, hp: 720,
    phases: [
      // P1 -- three-arm clockwise spiral
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.0085) * 118; },
        function (t) { return 128 + Math.sin(t * 0.023) * 14; },
        function (t, local) {
          if (local >= 26 && local % 6 === 0) {
            const a = -local * 0.092;
            for (let i = 0; i < 3; i++) fire(boss.x, boss.y + 12, a + i * TAU / 3, 2.15, 'doll');
          }
        }),
      // P2 -- breather: the spiral stops, two slow rings, a soft aimed shard
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.0085) * 56; },
        function (t) { return 96; },
        function (t, local) {
          if (local === 0) fireRing(boss.x, boss.y + 12, 18, 1.05, 'orb');
          if (local === 190) fireRing(boss.x, boss.y + 12, 14, 1.15, 'orb', { start: PI / 14 });
          if (local % 130 === 60) fireAimedFan(boss.x, boss.y + 12, 2, 0.16, 2.6, 'shard');
        }),
      // P3 -- counter-rotating spiral + nesting dolls that split open
      ph(525,
        function (t) { return 240 + Math.cos(t * 0.011) * 126; },
        function (t) { return 140 + Math.sin(t * 0.011) * 34; },
        function (t, local) {
          if (local >= 22 && local % 7 === 0) {
            const a = PI - local * 0.10;
            fire(boss.x, boss.y + 12, a, 2.5, 'doll');
            fire(boss.x, boss.y + 12, a + PI, 2.5, 'doll');
          }
          if (local >= 40 && local % 145 === 0) {
            fireFan(boss.x, boss.y + 12, PI / 2, 2, 0.55, 1.15, 'dollBig',
              { split: { at: 78, n: 5, speed: 1.6, type: 'shard', start: local * 0.01 } });
          }
        }),
      // P4 -- tempo change: the spiral flips direction every 60 ticks
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.014) * 140; },
        function (t) { return 134 + Math.sin(t * 0.028) * 28; },
        function (t, local) {
          if (local >= 18 && local % 6 === 0) {
            const dir = ((local / 60) | 0) % 2 ? 1 : -1;
            boss.mem.a = (boss.mem.a === undefined ? 0 : boss.mem.a + dir * 0.11 * 6);
            for (let i = 0; i < 4; i++) fire(boss.x, boss.y + 12, boss.mem.a + i * TAU / 4, 2.0, 'doll');
          }
          if (local % 175 === 90) fireRing(boss.x, boss.y + 12, 12, 1.5, 'star', { start: local * 0.006 });
        }),
    ],
  },
  // =================================================================== A3 NS
  {
    name: 'Spool Tension', kind: 'NS', dur: 1500, hp: 520,
    phases: [
      ph(1500,
        function (t) { return 240 + Math.sin(t * 0.021) * 130; },
        function (t) { return 118 + Math.sin(t * 0.05) * 8; },
        function (t, local) {
          if (t % 46 === 22) fireAimedFan(boss.x, boss.y + 12, 4, 0.26, 3.15, 'rice');
          if (t % 170 === 85) {
            // two threads drop in from above the field, 30px apart
            for (let k = 0; k < 4; k++) {
              fire(boss.x - 104, -18 - k * 30, PI / 2, 1.85, 'rice');
              fire(boss.x + 104, -18 - k * 30, PI / 2, 1.85, 'rice');
            }
          }
          if (t % 320 === 160) fireRing(boss.x, boss.y + 12, 10, 1.65, 'star', { start: t * 0.004 });
        }),
    ],
  },
  // =================================================================== A4 S
  {
    name: 'Mirror Dolls: Pas de Deux', kind: 'S', dur: 2100, hp: 720,
    mirror: true,
    phases: [
      // P1 -- two mirrored fans sweep a corridor down the middle
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.019) * 96; },
        function (t) { return 132 + Math.cos(t * 0.019) * 18; },
        function (t, local) {
          if (t % 20 === 0) {
            const a = 0.62 + 0.42 * Math.sin(t * 0.021);
            fireFan(boss.x, boss.y + 12, PI / 2 + a, 3, 0.13, 2.3, 'doll');
            fireFan(VIEW_W - boss.x, boss.y + 12, PI / 2 - a, 3, 0.13, 2.3, 'doll');
          }
        }),
      // P2 -- breather: the two images arc past each other, two slow rings
      ph(525,
        function (t) { return 240 + Math.cos(t * 0.016) * 110; },
        function (t) { return 120 + Math.sin(t * 0.02) * 22; },
        function (t, local) {
          if (local === 0) fireRing(boss.x, boss.y + 12, 16, 1.10, 'orb');
          if (local === 200) fireRing(VIEW_W - boss.x, boss.y + 12, 14, 1.15, 'orb', { start: PI / 14 });
          if (local % 90 === 40) {
            fireAimedFan(boss.x, boss.y + 12, 2, 0.14, 2.7, 'shard');
            fireAimedFan(VIEW_W - boss.x, boss.y + 12, 2, 0.14, 2.7, 'shard');
          }
        }),
      // P3 -- the mirror wall: a falling curtain with one moving gap
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.012) * 34; },
        function (t) { return 88; },
        function (t, local) {
          if (local % 175 === 0 && local < 300) {
            const gapX = 240 + Math.sin(local * 0.026 + 1.0) * 140;
            fireCurtain(-16, 1.3, 'doll', gapX, 124, 27);
          }
          if (local % 105 === 50) fireAimedFan(VIEW_W - boss.x, boss.y + 12, 2, 0.16, 2.6, 'rice');
        }),
      // P4 -- swap sides on the beat with crossing diagonal fans
      ph(525,
        function (t) { return 240 + Math.sin(t * 0.031) * 120; },
        function (t) { return 126 + Math.sin(t * 0.062) * 16; },
        function (t, local) {
          if (local >= 36 && t % 26 === 0) {
            fireFan(boss.x, boss.y + 12, PI / 2 - 0.55, 2, 0.10, 2.3, 'note');
            fireFan(VIEW_W - boss.x, boss.y + 12, PI / 2 + 0.55, 2, 0.10, 2.3, 'note');
          }
          if (local % 175 === 90) fireRing(boss.x, boss.y + 12, 12, 1.5, 'star', { start: local * 0.01 });
        }),
    ],
  },
  // =================================================================== A5 NS
  {
    name: 'Gramophone Overload', kind: 'NS', dur: 1500, hp: 520,
    phases: [
      ph(1500,
        function (t) { return 240 + Math.sin(t * 0.016) * 70; },
        function (t) { return 128 + Math.sin(t * 0.05) * 10; },
        function (t, local) {
          if (t % 54 === 24) fireAimedFan(boss.x, boss.y + 12, 4, 0.32, 2.95, 'note');
          if (t % 92 === 50) {
            const side = ((t / 100) | 0) & 1 ? 1 : -1;
            const wallX = side > 0 ? VIEW_W - 8 : 8;
            const refl = clamp(2 * wallX - player.x, -260, VIEW_W + 260);
            const a = Math.atan2(player.y - boss.y - 12, refl - boss.x);
            fire(boss.x, boss.y + 12, a, 2.6, 'doll', { bounce: 3 });
            fire(boss.x, boss.y + 12, a + 0.30 * side, 2.35, 'doll', { bounce: 2 });
          }
          if (t % 160 === 100) fireRing(boss.x, boss.y + 12, 16, 1.6, 'orb', { start: t * 0.003 });
        }),
    ],
  },
  // =================================================================== A6 S
  {
    name: 'All Layers Open', kind: 'S', dur: 2100, hp: 740,
    phases: [
      // P1 -- slow shell walls + a two-arm note spiral
      ph(420,
        function (t) { return 240 + Math.sin(t * 0.013) * 120; },
        function (t) { return 130 + Math.sin(t * 0.03) * 12; },
        function (t, local) {
          if (local >= 40 && local % 120 === 0) {
            fireRing(boss.x, boss.y + 12, 32, 1.55, 'doll', { start: local * 0.0022 });
          }
          if (local >= 30 && local % 10 === 0) {
            const a = local * 0.055;
            fire(boss.x, boss.y + 12, a, 1.9, 'note');
            fire(boss.x, boss.y + 12, a + PI, 1.9, 'note');
          }
        }),
      // P2 -- nesting: big shells unfold into shards
      ph(420,
        function (t) { return 240 + Math.cos(t * 0.014) * 90; },
        function (t) { return 118; },
        function (t, local) {
          if (local >= 20 && local % 90 === 0 && local < 240) {
            fireFan(boss.x, boss.y + 12, PI / 2, 7, 1.1, 1.28, 'dollBig',
              { split: { at: 76, n: 5, speed: 1.55, type: 'shard', start: local * 0.01 } });
          }
          if (local % 45 === 20) fireAimedFan(boss.x, boss.y + 12, 3, 0.20, 3.05, 'rice');
        }),
      // P3 -- breather: quiet rise, two slow rings
      ph(420,
        function (t) { return 240; },
        function (t) { return 86; },
        function (t, local) {
          if (local === 60) fireRing(boss.x, boss.y + 12, 20, 1.2, 'orb');
          if (local === 250) fireRing(boss.x, boss.y + 12, 20, 1.25, 'orb', { start: PI / 20 });
          if (local > 320 && local % 130 === 0) fireAimedFan(boss.x, boss.y + 12, 2, 0.14, 2.7, 'shard');
        }),
      // P4 -- both hands of the dance at once
      ph(420,
        function (t) { return 240 + Math.sin(t * 0.026) * 136; },
        function (t) { return 132 + Math.sin(t * 0.052) * 26; },
        function (t, local) {
          if (local >= 20 && local % 8 === 0) {
            const a = local * 0.06;
            for (let i = 0; i < 2; i++) {
              fire(boss.x, boss.y + 12, a + i * PI, 2.05, 'doll');
              fire(boss.x, boss.y + 12, -a + i * PI + 0.4, 2.05, 'doll');
            }
            fire(boss.x, boss.y + 12, PI / 2 + Math.sin(local * 0.05) * 0.5, 2.6, 'rice');
          }
          if (local % 150 === 90) fireRing(boss.x, boss.y + 12, 18, 1.55, 'star', { start: local * 0.008 });
        }),
      // P5 -- the final layer: tightest spiral + ricochets + a closing ring
      ph(420,
        function (t) { return 240 + Math.cos(t * 0.031) * 110; },
        function (t) { return 126 + Math.cos(t * 0.062) * 20; },
        function (t, local) {
          if (local >= 16 && local % 5 === 0) {
            const a = local * 0.075;
            for (let i = 0; i < 3; i++) fire(boss.x, boss.y + 12, a + i * TAU / 3, 2.25, 'doll');
          }
          // a second, counter-rotating hand closes the lanes
          if (local >= 40 && local % 9 === 0) {
            const a = -local * 0.06 + 0.7;
            fire(boss.x, boss.y + 12, a, 2.0, 'orb');
            fire(boss.x, boss.y + 12, a + PI, 2.0, 'orb');
          }
          if (local % 48 === 20) {
            const a = Math.atan2(player.y - boss.y, (boss.x < 240 ? VIEW_W - 30 : 30) - boss.x);
            fire(boss.x, boss.y + 12, a, 2.35, 'orb', { bounce: 3 });
            fire(boss.x, boss.y + 12, a + 0.4, 2.1, 'orb', { bounce: 2 });
          }
          if (local % 150 === 90) fireRing(boss.x, boss.y + 12, 26, 1.72, 'doll', { start: local * 0.003 });
        }),
    ],
  },
];

const BOSS_TOTAL = (function () {
  let n = 0;
  for (const a of ATTACKS) n += a.dur;
  return n;
})();

function bossBody() { return { x: boss.x, y: boss.y + 10, r: 27 }; }

function startAttack(i) {
  const atk = ATTACKS[i];
  boss.phase = i;
  boss.timer = 0;
  boss.hp = atk.hp;
  boss.maxHp = atk.hp;
  boss.mem = {};
  boss.phKey = -1;
  boss.mirror = !!atk.mirror;
  currentAttackName = atk.name;
  attackDecl = 96;
  bannerText = (atk.kind === 'S' ? 'SPELL CARD' : 'NONSPELL') + ' - ' + atk.name.toUpperCase();
  bannerTimer = 130;
  bannerKind = atk.kind === 'S' ? 2 : 1;
  sfx('spell');
  addRing(boss.x, boss.y, 12, 110, 26, atk.kind === 'S' ? PAL.gold : PAL.pinkL);
  burst(boss.x, boss.y, atk.kind === 'S' ? PAL.goldL : PAL.pinkL, 14, 2.4, 30);
  audioSetTrack(i === 5 ? 'final' : 'boss');
}

function updateBoss() {
  const atk = ATTACKS[boss.phase];
  const t = boss.timer;

  // ---- which sub-phase are we in, and how far into it? -------------------
  let phIdx = 0, local = t, sum = 0;
  for (let i = 0; i < atk.phases.length; i++) {
    if (t >= sum && t < sum + atk.phases[i].dur) { phIdx = i; local = t - sum; break; }
    sum += atk.phases[i].dur;
    phIdx = i; local = t - sum;
  }
  const key = boss.phase * 16 + phIdx;
  if (boss.phKey !== key) {
    boss.phKey = key;
    boss.px = boss.x; boss.py = boss.y;
    boss.mem = {};
    if (phIdx > 0) {
      sfx('phase');
      addRing(boss.x, boss.y, 8, 60, 20, PAL.goldL);
      burst(boss.x, boss.y, PAL.goldL, 8, 1.8, 20);
    }
  }
  const P = atk.phases[phIdx];
  // glide from where the boss was to the new route (never a teleport)
  const k = smoothstep(local / 52);
  boss.x = clamp(lerp(boss.px, P.x(t), k), 46, VIEW_W - 46);
  boss.y = clamp(lerp(boss.py, P.y(t), k), 112, 320);   // never under the HUD plate

  // mirrored second image for A4
  if (atk.mirror) {
    bossMirror.on = true;
    bossMirror.x = VIEW_W - boss.x;
    bossMirror.y = boss.y;
  } else {
    bossMirror.on = false;
  }

  P.fire(t, local);

  boss.timer++;
  if (attackDecl > 0) attackDecl--;

  // ---- end of the attack: HP emptied, or the countdown hit zero ----------
  if (boss.hp <= 0 || boss.timer >= atk.dur) {
    const broken = boss.hp <= 0;
    boss.hp = Math.max(0, boss.hp);
    if (broken) {
      // a shell actually broken open (not just timed out) is worth celebrating
      score += 4000 + Math.round(atk.dur * 3);
      bannerText = 'SHELL BROKEN - ' + atk.name.toUpperCase();
      bannerTimer = 96; bannerKind = 3;
      sfx('kill');
      addRing(boss.x, boss.y, 10, 180, 30, PAL.goldL);
      burst(boss.x, boss.y, PAL.goldL, 18, 3.0, 34);
      screenShake = 8;
    } else {
      bannerText = 'SHELL HELD - ' + atk.name.toUpperCase();
      bannerTimer = 80; bannerKind = 3;
    }
    if (boss.phase >= ATTACKS.length - 1) {
      endBossFight();
    } else {
      startAttack(boss.phase + 1);
    }
  }
}

function endBossFight() {
  boss.active = false;
  gameState = 'clear';
  clearClock = 0;
  bossMirror.on = false;
  score += 20000 + player.lives * 10000;
  sfx('bossdown');
  audioSetTrack('clear');
  burst(boss.x, boss.y, PAL.goldL, 24, 3.4, 50);
  addRing(boss.x, boss.y, 14, 220, 40, PAL.goldL);
  for (let i = bullets.length - 1; i >= 0; i--) {
    addSpark(bullets[i].x, bullets[i].y, 0, -1.2, PAL.goldL, 20);
    removeBullet(i);
  }
}

// ---- render -------------------------------------------------------------
function renderBoss(g) {
  if (gameState !== 'boss' && !dialogueState.active) return;
  if (!boss.active && gameState === 'boss') return;
  const bob = Math.sin(currentTick * 0.05) * 3;
  const y = boss.y + bob;

  // aura: concentric hard-pixel discs behind the doll (a glow, never a box)
  for (let i = 0; i < 4; i++) {
    const r = 46 - i * 9;
    glowDisc(g, boss.x, y, r, i < 2 ? PAL.violet : PAL.tealDD, 0.05 + i * 0.035);
  }
  if (bossMirror.on) {
    drawSpr(g, 'miku', bossMirror.x, y, 0.55);
    g.fillStyle = css(PAL.blueL, 0.25);
    g.fillRect(Math.round(bossMirror.x - 26), Math.round(y - 30), 52, 60);
  }
  drawSpr(g, 'miku', boss.x, y);
  if (bossDrag > 0) {
    bossDrag--;
    drawSpr(g, 'miku', boss.x, y, 0.5);
  }
  if (attackDecl > 0 && (currentTick & 4)) {
    g.fillStyle = css(PAL.cream, 0.55);
    g.fillRect(Math.round(boss.x - 10), Math.round(y - 34), 20, 2);
  }
}
