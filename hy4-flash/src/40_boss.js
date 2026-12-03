// ============================================================================
//  BOSS - Hatsune Miku, the Mesmerizer : six attacks, NS/S/NS/S/NS/S
// ============================================================================

const ATKS = [
  { type: 'nonspell', name: 'Mic Check', sub: '~ Spotlight March', time: 1500, hp: 1150 },
  { type: 'spell',    name: 'Spiral Candy', sub: '~ One More Time', time: 1900, hp: 1450 },
  { type: 'nonspell', name: 'Metronome', sub: '~ Tick Tock Barrage', time: 1600, hp: 1250 },
  { type: 'spell',    name: 'Hypno Waltz', sub: '~ Eyes On Me', time: 2000, hp: 1550 },
  { type: 'nonspell', name: 'Rehearsal Rush', sub: '~ Cylinder', time: 1700, hp: 1300 },
  { type: 'spell',    name: 'Mesmerizer', sub: '~ Eternal Spiral', time: 2100, hp: 1700 },
];

function startBoss() {
  state = 'boss';
  if (player.lives < 5) player.lives++;
  boss.active = true;
  boss.t = 0;
  boss.gap = 0;
  boss.x = 240; boss.y = 118;
  startAttack(0);
}

function startAttack(i) {
  const a = ATKS[i];
  boss.phase = i;
  boss.timer = 0;
  boss.attackTime = 0;
  boss.attackDur = a.time;
  boss.hp = a.hp;
  boss.maxHp = a.hp;
  currentAttackName = a.name + ' ' + a.sub;
  currentAttackSub = a.type;
  if (a.type === 'spell') {
    cardText('SPELL CARD', a.name + ' ' + a.sub, 170);
    sfxCard();
  } else {
    bigText(a.name, a.sub, 90);
    sfxWave();
  }
}

function finishAttack() {
  bullets = [];
  beams = [];
  spark(boss.x, boss.y, '#b8fff4', 26, 4.2, { sz: 3.0, life: 26 });
  shockwave(boss.x, boss.y, 12, 130, '#ff9ad2', 22);
  sfxPop();
  if (boss.phase >= ATKS.length - 1) {
    state = 'clear';
    boss.active = false;
    bigText('STAGE CLEARED', 'Press R to play again', 9999);
    sfxClear();
  } else {
    boss.gap = 54;
  }
}

// --- attack implementations -------------------------------------------------
const inWindow = (t, a, b) => t >= a && t < b;

function atk1(t) {
  const a = t * 0.012;
  boss.x = 240 + 152 * Math.sin(a);
  boss.y = 108 + Math.sin(t * 0.026) * 9;
  if (t < 52) return;
  if (t % 48 === 0) fan(boss.x, boss.y + 16, 5, aimedAng(boss.x, boss.y), 0.66, 2.05, 'b_star');
  if (t % 132 === 54) ring(boss.x, boss.y, 12, t * 0.03, 1.62, 'b_orb');
}

function atk2(t) {
  const phase = clamp(Math.floor((t - 50) / 600), 0, 2);
  const dir = phase % 2 ? -1 : 1;
  const breathe = inWindow(t, 560, 640) || inWindow(t, 1160, 1240) || inWindow(t, 1760, 1840);
  boss.x = 240 + 116 * Math.sin(t * 0.016);
  boss.y = 112 + 26 * Math.sin(t * 0.032);
  if (t < 46) return;
  const every = breathe ? 22 : 9;
  if (t % every === 0) {
    const spd = 1.8 + phase * 0.14;
    for (let arm = 0; arm < 4; arm++)
      B(boss.x, boss.y, dir * t * 0.049 + arm * Math.PI/2, spd, arm % 2 ? 'b_candy' : 'b_star');
  }
  if (!breathe && t % 150 === 75) ring(boss.x, boss.y, 14, t * 0.02, 1.62, 'b_ring');
}

function atk3(t) {
  boss.x = 240 + Math.sin(t * 0.02) * 12;
  boss.y = 98 + Math.sin(t * 0.04) * 6;
  const breathe = inWindow(t, 360, 400) || inWindow(t, 720, 760) || inWindow(t, 1080, 1120) || inWindow(t, 1440, 1480);
  if (t < 40) return;
  if (!breathe) {
    if (t % 56 === 0) {
      const left = (Math.floor(t / 56) % 2) === 0;
      const ex = left ? 6 : W - 6;
      fan(ex, 146, 3, aimedAng(ex, 146), 0.42, 2.2, left ? 'b_note' : 'b_eye');
    }
    if (t % 120 === 0) {
      const gap = 240 + 130 * Math.sin(t * 0.019);
      curtainRow(176, gap, 78, 'b_orb', 1.9);
    }
  } else if (t % 40 === 0) {
    B(boss.x, boss.y + 20, Math.PI/2, 1.35, 'b_orb');
  }
  if (t % 180 === 90) ring(boss.x, boss.y, 16, t * 0.018, 1.58, 'b_ring');
}

function atk4(t) {
  boss.x = 240 + 148 * Math.sin(t * 0.017);
  boss.y = 110 + 18 * Math.sin(t * 0.05);
  const phase = clamp(Math.floor((t - 40) / 630), 0, 2);
  const breathe = inWindow(t, 640, 710) || inWindow(t, 1270, 1340) || inWindow(t, 1900, 1970);
  if (t < 40 || breathe) {
    if (t > 40 && t % 26 === 0) B(boss.x, boss.y + 14, Math.PI/2 + Math.sin(t*0.02)*0.2, 1.3, 'b_orb');
    return;
  }
  if (phase === 0) {
    // Ring Waltz: one big ring on each beat, small aimed notes between.
    if (t % 90 === 0) {
      for (let i = 0; i < 16; i++) B(boss.x, boss.y, i * Math.PI*2/16 + t*0.011, 1.72, 'b_eye');
    }
    if (t % 45 === 22) fan(boss.x, boss.y + 12, 3, aimedAng(boss.x, boss.y), 0.34, 2.3, 'b_note');
  } else if (phase === 1) {
    // Eye Walls: two inward rows whose gap tracks the dancing boss.
    if (t % 100 === 0) {
      const gap = boss.x + 40 * Math.sin(t * 0.03);
      for (let x = BX0; x <= BX1; x += 22) {
        if (Math.abs(x - gap) < 62) continue;
        B(x, 150, 0, 2.05, 'b_eye');
        B(x, 214, 0, 2.05, 'b_candy');
      }
    }
    if (t % 50 === 25) aimed(boss.x, boss.y + 16, 2.55, 'b_shard');
  } else {
    // Spiral Waltz: three arms that reverse half-way through.
    const dir = t < 1600 ? 1 : -1;
    if (t % 11 === 0) {
      const spd = t < 1600 ? 1.92 : 2.12;
      for (let arm = 0; arm < 3; arm++)
        B(boss.x, boss.y, dir * t * 0.044 + arm * Math.PI*2/3, spd, arm === 0 ? 'b_eye' : 'b_candy');
    }
    if (t % 120 === 60) ring(boss.x, boss.y, 12, -t * 0.02, 1.6, 'b_ring');
  }
}

function atk5(t) {
  boss.x = 240 + 120 * Math.sin(t * 0.011);
  boss.y = 104 + Math.sin(t * 0.024) * 8;
  const breathe = inWindow(t, 340, 390) || inWindow(t, 680, 730) || inWindow(t, 1020, 1070) || inWindow(t, 1360, 1410);
  if (t < 40) return;
  if (breathe) {
    if (t % 24 === 0) B(boss.x, boss.y + 16, Math.PI/2, 1.3, 'b_orb');
    return;
  }
  // scanning beam made of fast bolts
  if (t % 16 === 0) {
    const sweep = Math.sin(t * 0.024) * 0.62;
    B(boss.x, boss.y + 16, Math.PI/2 + sweep, 2.65, 'b_bolt');
  }
  if (t % 90 === 36) fan(boss.x, boss.y + 14, 5, aimedAng(boss.x, boss.y), 0.72, 2.1, 'b_shard');
}

function atk6(t) {
  // figure-eight dance route
  boss.x = 240 + 132 * Math.sin(t * 0.018);
  boss.y = 106 + 30 * Math.sin(t * 0.036);
  const breathe = inWindow(t, 560, 660) || inWindow(t, 1120, 1220) || inWindow(t, 1680, 1780);
  let dir = 1;
  if (t >= 660 && t < 1220) dir = -1;
  if (t >= 1220) dir = 1;
  if (t < 42) return;

  if (breathe) {
    if (t % 26 === 0) B(boss.x, boss.y + 16, Math.PI/2 + Math.sin(t*0.02)*0.12, 1.25, 'b_orb');
    return;
  }

  // six-arm core spiral: wide, readable lanes between arms
  if (t % 10 === 0) {
    const spd = 1.92 + (t > 1220 ? 0.16 : 0);
    for (let arm = 0; arm < 5; arm++)
      B(boss.x, boss.y, dir * t * 0.043 + arm * Math.PI*2/5, spd, arm % 2 ? 'b_candy' : 'b_star');
  }
  // aimed pressure, telegraphed by its steady clock
  if (t % 56 === 0) fan(boss.x, boss.y + 12, 3, aimedAng(boss.x, boss.y), 0.36, 2.4, 'b_eye');
  // moving wall with a single, clearly visible gap
  if (t === 300 || t === 820 || t === 1340 || t === 1860) {
    const gap = 240 + 150 * Math.sin(t * 0.02);
    curtainRow(boss.y + 34, gap, 70, 'b_shard', 2.1);
  }
  if (t % 180 === 90) ring(boss.x, boss.y, 14, t * 0.024, 1.66, 'b_ring');
}

const ATK_FNS = [atk1, atk2, atk3, atk4, atk5, atk6];

function updateBoss() {
  boss.t++;
  if (boss.gap > 0) {
    boss.gap--;
    boss.x += (240 - boss.x) * 0.06;
    boss.y += (110 - boss.y) * 0.06;
    if (boss.gap === 0) startAttack(boss.phase + 1);
    return;
  }
  if (boss.flash > 0) boss.flash--;
  boss.timer++;
  boss.attackTime++;
  ATK_FNS[boss.phase](boss.attackTime);
  if (boss.hp <= 0 || boss.timer >= boss.attackDur) finishAttack();
}
