// ============================================================================
//  LAGTRAIN — Hatsune Miku, the 5:00 Conductor: 6 boss attacks (NS S NS S NS S)
// ============================================================================
// Every emitter is anchored on the boss (or a visible orbiting gear / the
// crossing-gate rail at the top edge / a telegraphed train entering from a side
// edge).  Nothing materialises mid-screen and nothing is deleted in mid-air:
// bullets leave across an edge or shatter into sparkles when a spell breaks.

function bossAimedFan(n, spread, speed, kind, jitter) {
  const a = playerAngle(boss.x, boss.y + 12, jitter || 0);
  fanBullets(boss.x, boss.y + 14, a, n, spread, speed, kind, {});
}
function bossRing(n, speed, kind, offset) {
  ringBullets(boss.x, boss.y + 6, n, speed, kind, offset || 0, {}, 0, 0);
}
function emitFence(row, speed) {
  // Crossing-gate rail row: 15 rail bullets across the full width, one-cell
  // gap (~60 px) zig-zagging 2..8..2 so the player weaves left-right.
  const g = 2 + zigIndex(row);
  for (let i = 0; i < 15; i++) {
    if (i === g) continue;
    shootBullet(4 + i * 34, -14, Math.PI / 2, speed, 'rail', { margin: 30 });
  }
}
const FENCE_WALK = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 3, 2, 1];
function zigIndex(row) {
  // gap cell (offset 2) walks by at most two cells per row: 2,3,4,5,6,5,4,3,
  // 2,4,6,5,4,3. A two-cell jump (68 px) is crossable at normal speed in the
  // 25-tick row interval; the read is "unfocus to hop, focus to thread".
  const r = ((row % FENCE_WALK.length) + FENCE_WALK.length) % FENCE_WALK.length;
  return FENCE_WALK[r];
}

function bossPos(key, t) {
  switch (key) {
    case 'ns1':
      return { x: 240 + 120 * Math.sin(t * 0.0085), y: 118 + 16 * Math.sin(t * 0.017) };
    case 's1':
      if (t < 1440) return { x: 240 + 70 * Math.sin(t * 0.0105), y: 126 + 22 * Math.sin(t * 0.021) };
      if (t < 1620) return { x: 240, y: 120 };
      return { x: 240 + 55 * Math.sin((t - 1620) * 0.012), y: 124 + 18 * Math.sin(t * 0.024) };
    case 'ns2':
      return { x: 240 + 140 * Math.sin(t * 0.009), y: 108 + 8 * Math.sin(t * 0.02) };
    case 's2':
      if (t < 840) return { x: 240 + 100 * Math.sin(t * 0.007), y: 124 + 14 * Math.sin(t * 0.014) };
      if (t < 1020) return { x: 240, y: 120 };
      if (t < 1560) return { x: 240 + 130 * Math.sin(t * 0.012), y: 126 };
      return { x: 240 + 80 * Math.sin((t - 1560) * 0.016), y: 120 + 16 * Math.sin(t * 0.02) };
    case 'ns3':
      return { x: 240 + 150 * Math.sin(t * 0.010), y: 112 + 10 * Math.sin(t * 0.021) };
    case 's3':
      if (t < 540) return { x: 240 + 90 * Math.sin(t * 0.009), y: 126 + 16 * Math.sin(t * 0.018) };
      if (t < 660) return { x: 240, y: 120 };
      if (t < 1260) return { x: 240 + 60 * Math.sin((t - 660) * 0.008), y: 112 };
      if (t < 1380) return { x: 240, y: 120 };
      if (t < 1920) return { x: 240 + 95 * Math.sin((t - 1380) * 0.011), y: 128 + 14 * Math.sin(t * 0.02) };
      if (t < 2010) return { x: 240, y: 120 };
      return { x: 240 + 70 * Math.sin((t - 2010) * 0.014), y: 122 + 12 * Math.sin(t * 0.025) };
  }
  return { x: 240, y: 120 };
}

// --- attack 1 (NS): Platform 5:00 — steady announcement fans and rings ------
function atkNS1(t) {
  const p = t % 80;
  if (p === 4 || p === 20 || p === 36 || p === 52) bossAimedFan(6, 0.56, 2.6, 'drop', 0.04);
  if (p === 60) bossRing(26, 2.05, 'drop', ((t / 80) | 0) * 0.19 + 0.05);
  if (p === 68) bossRing(12, 1.7, 'gear', ((t / 80) | 0) * 0.11 + 0.2);
  if (p === 74) bossAimedFan(3, 0.42, 4.2, 'spark', 0.02);
}

// --- attack 2 (Spell): Eternity Sign 「Delayed Departure」 -------------------
// A clock-hand spokes / tick-tock layered fans / orbiting gears / 3s stop / chimes
function atkS1(t) {
  const cx = boss.x, cy = boss.y + 6;
  if (t < 480) {
    const th = t * 0.009;
    if (t % 5 === 0) {
      shootBullet(cx, cy, th, 2.5, 'tick', {});
      shootBullet(cx, cy, th, 3.6, 'tick', {});
      shootBullet(cx, cy, th + Math.PI, 2.5, 'tick', {});
      shootBullet(cx, cy, th + Math.PI, 3.6, 'tick', {});
    }
    if (t % 60 === 40) bossRing(16, 1.95, 'gear', ((t / 60) | 0) * 0.31);
    if (t % 48 === 24) bossAimedFan(4, 0.34, 3.3, 'tick', 0.03);
  } else if (t < 960) {
    const tb = t - 480;
    const q = tb % 18;
    // tick-tock: fast volley then slow volley along the same aim line
    if (q === 0) bossAimedFan(10, 0.78, 3.7, 'spark', 0.03);
    if (q === 9) bossAimedFan(10, 0.78, 1.9, 'tick', 0.03);
    if (tb % 60 === 40) bossRing(16, 2.1, 'gear', ((tb / 60) | 0) * 0.2);
  } else if (t < 1440) {
    const tc = t - 960;
    const a1 = tc * 0.036, a2 = a1 + Math.PI;
    const e1x = boss.x + Math.cos(a1) * 64, e1y = boss.y + 6 + Math.sin(a1) * 40;
    const e2x = boss.x + Math.cos(a2) * 64, e2y = boss.y + 6 + Math.sin(a2) * 40;
    if (tc % 20 === 0) {
      ringBullets(e1x, e1y, 10, 2.15, 'gear', tc * 0.02, {}, 0, 0);
      ringBullets(e2x, e2y, 10, 2.15, 'gear', tc * 0.02 + Math.PI / 10, {}, 0, 0);
    }
    if (tc % 70 === 30) bossAimedFan(4, 0.34, 2.85, 'tick', 0.02);
  } else if (t >= 1620) {
    const td = t - 1620;
    const th = t * 0.018;
    if (t % 6 === 0) {
      const sp = ((t / 6) | 0) % 2 === 0 ? 2.6 : 3.25;
      shootBullet(cx, cy, th, sp, 'tick', {});
      shootBullet(cx, cy, th + TAU / 3, sp, 'tick', {});
      shootBullet(cx, cy, th + (TAU * 2) / 3, sp, 'tick', {});
    }
    const q = td % 100;
    if (q === 0 || q === 7 || q === 14) {
      const idx = q === 0 ? 0 : (q === 7 ? 1 : 2);
      bossRing(18, [1.8, 2.15, 2.5][idx], 'bubble', td * 0.004);
      if (q === 0) sfx('chime');
    }
    if (td % 64 === 32) bossAimedFan(4, 0.36, 3.35, 'tick', 0.02);
  }
  // t in [1440,1620): the clock stops — no emissions (3 s breather)
}

// --- attack 3 (NS): Crossing Gate — zig-zag rail fences with a 2-cell gap ---
function atkNS2(t) {
  const inRow = t % 25;
  if (inRow === 15) G.gateWarn = 10;
  if (inRow === 0) emitFence(Math.floor(t / 25), 2.9);
  if (t % 56 === 34) bossAimedFan(6, 0.5, 3.1, 'ticket', 0.03);
  if (t % 110 === 80) bossRing(20, 2.05, 'ticket', ((t / 110) | 0) * 0.23);
  if (t % 150 === 120) bossAimedFan(2, 0.24, 4.1, 'spark', 0.02);
}

// --- attack 4 (Spell): Rain Sign 「Umbrella Downpour」 ----------------------
// fan rain / umbrella arcs / 3s dry spell / slanted X rain / twirl finale
function atkS2(t) {
  const cx = boss.x, cy = boss.y + 8;
  if (t < 420) {
    if (t % 10 === 0) {
      for (let k = 0; k < 8; k++) {
        const ang = Math.PI / 2 + (k - 3.5) * 0.26 + 0.08 * Math.sin(t * 0.02);
        shootBullet(cx, cy, ang, (k % 2 === 0) ? 2.45 : 3.2, 'rain', {});
      }
    }
    if (t % 74 === 50) bossRing(18, 1.95, 'bubble', ((t / 74) | 0) * 0.23);
    if (t % 36 === 18) bossAimedFan(2, 0.22, 3.25, 'spark', 0.03);
  } else if (t < 840) {
    const tb = t - 420;
    if (tb % 40 === 0) {
      for (let i = 0; i < 15; i++) {
        const ang = 0.68 + (i / 14) * 1.78;
        shootBullet(cx, cy, ang, 1.8, 'bubble', {});
        shootBullet(cx, cy, ang, 2.45, 'bubble', {});
      }
      sfx('splash');
    }
    if (tb % 40 === 20) bossAimedFan(6, 0.5, 3.0, 'rain', 0.03);
  } else if (t >= 1020 && t < 1560) {
    const tc = t - 1020;
    // two umbrella-corner emitters tilted inward: the streams cross as an X
    const lx = boss.x - 48, ly = boss.y + 4;
    const rx = boss.x + 48, ry = boss.y + 4;
    if (tc % 5 === 0) {
      const sw = 0.1 * Math.sin(tc * 0.02);
      shootBullet(lx, ly, Math.PI / 2 + 0.34 + sw, 2.65, 'rain', {});
      shootBullet(lx, ly, Math.PI / 2 + 0.34 + sw, 3.2, 'rain', {});
      shootBullet(lx, ly, Math.PI / 2 + 0.06 + sw, 2.65, 'rain', {});
      shootBullet(rx, ry, Math.PI / 2 - 0.34 - sw, 2.65, 'rain', {});
      shootBullet(rx, ry, Math.PI / 2 - 0.34 - sw, 3.2, 'rain', {});
      shootBullet(rx, ry, Math.PI / 2 - 0.06 - sw, 2.65, 'rain', {});
    }
    if (tc % 100 === 60) {
      ringBullets(cx, cy, 24, 2.0, 'bubble', ((tc / 100) | 0) * 0.35 + 0.1, {}, 24, 3);
    }
  } else if (t >= 1560) {
    const td = t - 1560;
    if (td % 8 === 0) {
      for (let k = 0; k < 6; k++) {
        const ang = Math.PI / 2 + (k - 2.5) * 0.22 + 0.12 * Math.sin(td * 0.015);
        shootBullet(cx, cy, ang, (k >= 1 && k <= 4) ? 3.35 : 2.8, 'rain', {});
      }
    }
    if (td % 90 < 64 && td % 4 === 0) {
      const th = td * 0.036;
      shootBullet(cx, cy, th, 2.5, 'rain', {});
      shootBullet(cx, cy, th + Math.PI, 3.1, 'rain', {});
    }
    if (td % 44 === 22) bossAimedFan(2, 0.24, 3.35, 'spark', 0.03);
  }
  // t in [840,1020): dry spell — 3 s breather with no emissions
}

// --- attack 5 (NS): Last Train Rush — telegraphed trains across two lanes ---
function atkNS3(t) {
  // crossing train rush: three lanes of telegraphed trains with alternating
  // directions leave two moving safe windows; bullets press from above.
  const cyc = Math.floor(t / 140);
  const inC = t % 140;
  if (inC === 0) {
    const flip = cyc % 2 === 0 ? 1 : -1;
    warnTrain(480, flip, 34);
    warnTrain(520, -flip, 34);
    warnTrain(560, flip, 34);
  }
  if (t % 16 === 8) bossAimedFan(6, 0.58, 3.2, 'rail', 0.04);
  if (t % 36 === 22) bossRing(20, 2.1, 'ticket', ((t / 36) | 0) * 0.17);
  if (t % 36 === 32) bossAimedFan(2, 0.24, 4.2, 'spark', 0.02);
}

// --- attack 6 (Spell, final): Lag Sign 「The 5:00 That Never Comes」 --------
// 5:00 counter-spokes / 2s stop / 5:01 gates+trains / 2s stop /
// 5:02 gears+rain / 1.5s stop / 5:03 finale (spokes, gapped rings, rain, train)
function atkS3(t) {
  const cx = boss.x, cy = boss.y + 8;
  if (t < 540) {
    const th = t * 0.015;
    if (t % 5 === 0) {
      shootBullet(cx, cy, th, 2.5, 'tick', {});
      shootBullet(cx, cy, th, 3.25, 'tick', {});
      shootBullet(cx, cy, -th, 3.25, 'tick', {});
      shootBullet(cx, cy, -th, 2.5, 'tick', {});
    }
    if (t % 28 === 14) { bossAimedFan(7, 0.54, 3.25, 'rain', 0.03); bossAimedFan(2, 0.2, 4.2, 'spark', 0.02); }
    if (t % 64 === 40) ringBullets(cx, cy, 24, 2.0, 'tick', ((t / 64) | 0) * 0.3, {}, 24, 3);
  } else if (t >= 660 && t < 1260) {
    const tc = t - 660;
    if (tc % 25 === 15) G.gateWarn = 10;
    if (tc % 25 === 0) emitFence(Math.floor(tc / 25), 2.9);
    if (tc === 50) { warnTrain(480, 1, 36); warnTrain(560, -1, 36); }
    if (tc === 270) { warnTrain(560, -1, 36); warnTrain(480, 1, 36); }
    if (tc % 44 === 26) bossAimedFan(6, 0.52, 3.1, 'ticket', 0.03);
    if (tc % 80 === 56) bossRing(18, 2.05, 'ticket', ((tc / 80) | 0) * 0.2);
    if (tc % 100 === 80) bossAimedFan(2, 0.22, 4.15, 'spark', 0.02);
  } else if (t >= 1380 && t < 1920) {
    const tc = t - 1380;
    const a1 = tc * 0.036;
    const e1x = boss.x + Math.cos(a1) * 64, e1y = boss.y + 6 + Math.sin(a1) * 40;
    const e2x = boss.x + Math.cos(a1 + Math.PI) * 64, e2y = boss.y + 6 + Math.sin(a1 + Math.PI) * 40;
    if (tc % 24 === 0) {
      ringBullets(e1x, e1y, 9, 2.2, 'gear', tc * 0.02, {}, 0, 0);
      ringBullets(e2x, e2y, 9, 2.2, 'gear', tc * 0.02 + Math.PI / 9, {}, 0, 0);
    }
    if (tc % 6 === 0) {
      for (let k = 0; k < 6; k++) {
        const ang = Math.PI / 2 + (k - 2.5) * 0.22 + 0.12 * Math.sin(tc * 0.015);
        shootBullet(cx, cy + 4, ang, (k >= 1 && k <= 4) ? 3.3 : 2.75, 'rain', {});
      }
    }
    if (tc % 28 === 14) bossAimedFan(3, 0.26, 4.15, 'spark', 0.03);
  } else if (t >= 2010) {
    const td = t - 2010;
    if (td === 80) warnTrain(545, -1, 36);
    if (td === 250) warnTrain(480, 1, 36);
    if (td % 5 === 0) {
      const th = td * 0.02;
      shootBullet(cx, cy, th, 2.5, 'tick', {});
      shootBullet(cx, cy, th + Math.PI, 2.5, 'tick', {});
      shootBullet(cx, cy, -th, 3.25, 'tick', {});
      shootBullet(cx, cy, -th + Math.PI, 3.25, 'tick', {});
    }
    if (td % 64 === 26) {
      const k = Math.floor(td / 64);
      ringBullets(cx, cy, 24, 2.2, 'tick', k * 0.55, {}, 24, 4);
    }
    if (td % 10 === 0) {
      for (let k = 0; k < 6; k++) {
        const ang = Math.PI / 2 + (k - 2.5) * 0.22 + 0.1 * Math.sin(td * 0.02);
        shootBullet(cx, cy, ang, (k >= 1 && k <= 4) ? 3.4 : 2.8, 'rain', {});
      }
    }
    if (td % 22 === 11) bossAimedFan(3, 0.28, 4.2, 'spark', 0.02);
  }
  // t in [540,660), [1260,1380), [1920,2010): clock stops — breathers
}

const BOSS_ATTACKS = { ns1: atkNS1, s1: atkS1, ns2: atkNS2, s2: atkS2, ns3: atkNS3, s3: atkS3 };

function startBossAttack(i) {
  G.bossAtk = i;
  const info = ATTACKS[i];
  boss.active = true; boss.visible = true;
  boss.invuln = 1; boss.hitFlash = 0;
  boss.hp = info.hp; boss.maxHp = info.hp;
  boss.phase = i + 1;
  boss.attackKey = info.key;
  if (i === 0) {
    // the 5:00 loop resets as the Conductor steps onto the platform clock
    if (player.lives < 3 || player.bombs < 3) {
      player.lives = Math.max(player.lives, 3);
      player.bombs = Math.max(player.bombs, 3);
      addFloater(player.x, player.y - 30, '5:00 RESET', COL.teal, 70);
      addRing(player.x, player.y, COL.teal, 16, 3.2, 2, 24);
    }
  }
  G.bossT = 0;
  G.declareT = info.spell ? 110 : 70;
  G.declareTotal = G.declareT;
  G.declareInfo = { index: i, name: info.name, spell: info.spell };
  G.declareT0 = currentTick;
  currentAttackName = info.name;
  G.gateWarn = 0;
  audioSetMode(i === 5 ? 'final' : 'boss');
  sfx(info.spell ? 'spell' : 'nonspell');
}

function updateDeclaration() {
  // The Conductor's announcement: the level clock is frozen, the boss glides
  // to the opening spot, and the previous attack's bullets finish shattering.
  if (G.declareT > 0) {
    G.declareT--;
    boss.invuln = 1;
    const p = bossPos(ATTACKS[G.bossAtk].key, 0);
    boss.x += clamp(p.x - boss.x, -2.6, 2.6);
    boss.y += clamp(p.y - boss.y, -2.6, 2.6);
    if (G.gateWarn > 0) G.gateWarn--;
    updateBullets();
    updateParticles();
  }
}

function damageBoss(dmg, hx, hy) {
  if (G.mode !== 'boss' || G.declareT > 0 || !boss.active || boss.invuln > 0) return;
  boss.hp -= dmg;
  boss.hitFlash = 3;
  G.score += 2;
  if (fxRng.next() < 0.5) addParticle(hx, hy, fxRng.range(-0.6, 0.6), fxRng.range(-1, 0.2), 10, COL.warm, 2, 0, 1);
  if (boss.hp <= 0) boss.hp = 0;
}

function updateBoss() {
  const info = ATTACKS[G.bossAtk];
  const t = G.bossT;
  boss.invuln = 0;
  if (boss.hitFlash > 0) boss.hitFlash--;
  if (G.gateWarn > 0) G.gateWarn--;
  // smooth pursuit of the attack's choreography (never teleports)
  const p = bossPos(info.key, t);
  boss.x += clamp(p.x - boss.x, -2.4, 2.4);
  boss.y += clamp(p.y - boss.y, -2.4, 2.4);
  BOSS_ATTACKS[info.key](t);
  updateTrainWarnings();
  updateEnemies();
  updateBullets();
  updateParticles();
  boss.timer = t + 1;
  G.bossT++;
  stageTime++;
  if (boss.hp <= 0) { boss.active = false; endBossAttack(true); }
  else if (G.bossT >= info.timeout) { boss.active = false; endBossAttack(false); }
}

function endBossAttack(captured) {
  const info = ATTACKS[G.bossAtk];
  G.attacksCleared++;
  if (captured) {
    G.attacksCaptured++;
    G.score += 10000 + Math.max(0, info.timeout - G.bossT) * 5;
    addFloater(boss.x, boss.y - 42, 'CAPTURED!', COL.warm, 70);
    sfx('capture');
  } else {
    G.score += 2500;
    addFloater(boss.x, boss.y - 42, info.spell ? 'SPELL BROKEN' : 'SURVIVED', COL.mist, 70);
    sfx('timeout');
  }
  G.bossSurvived = !captured;
  addBurst(boss.x, boss.y, captured ? COL.warm : COL.mist, 28, 3.4, 3, 32);
  addRing(boss.x, boss.y, COL.cream, 22, 5.2, 2, 26);
  clearBullets(true, true); // spell break: every bullet (even trains) shatters
  G.shake = 8;
  if (G.bossAtk >= ATTACKS.length - 1) {
    startClear();
  } else {
    startBossAttack(G.bossAtk + 1);
  }
}

function startClear() {
  G.mode = 'clear';
  G.clearT = 0;
  G.clearTicks = stageTime;
  G.clearBonus = G.bossSurvived ? 'timeout' : 'capture';
  boss.active = false;
  pShots = [];
  clearBullets(true, true);
  audioSetMode('clear');
  sfx('clear');
}
