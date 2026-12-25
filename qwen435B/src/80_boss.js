// ============================================================================
//  BOSS — Momo Kisaragi & the Heatstroke Eye. Six attacks in the mandated
//  order: Nonspell, Spell, Nonspell, Spell, Nonspell, Spell.
//  Every attack has a tick budget (the HUD countdown) and an HP pool; either
//  ending advances the fight. Spells open with a declaration freeze (their
//  breather) and contain mid-pattern breathers. All patterns reuse motifs
//  taught earlier so the final card reads as "hard but fair".
// ============================================================================
const ATKS = [
  { kind: 'NS', name: 'Dusk Patrol', dur: 1400, hp: 2700 },
  { kind: 'S', name: 'Heat Sign "Sasurring Sun-Snake"', dur: 2000, hp: 3900 },
  { kind: 'NS', name: 'Spotlight Sweep', dur: 1550, hp: 3000 },
  { kind: 'S', name: 'Idol Sign "Curtain Call Fever"', dur: 2100, hp: 4200 },
  { kind: 'NS', name: 'Heatstroke Swarm', dur: 1650, hp: 3300 },
  { kind: 'S', name: 'Daze Sign "Eternal Kagerou Loop"', dur: 2100, hp: 4200 },
];

let cardBannerT = 0;   // spell declaration banner timer
let bossDeadT = -1;    // death-sequence counter (-1 = not dying)

function startBoss(phase) {
  state = ST.BOSS;
  dialogueState.active = false; // defensive: never carry the box into the fight
  boss.active = true;
  boss.dying = false;
  boss.x = 240; boss.y = -60;
  bullets.length = 0;
  enemies.length = 0;
  items.length = 0;
  stopTrack();
  startTrack('boss');
  beginAttack(phase || 0);
}

function beginAttack(i) {
  const a = ATKS[i];
  boss.phase = i;
  boss.maxHp = a.hp;
  boss.hp = a.hp;
  boss.atkT = 0;
  boss.vuln = false;
  boss.declareT = a.kind === 'S' ? 110 : 55;
  boss.dashX = 240;
  currentAttackName = (a.kind === 'S' ? 'Spell Card — ' : 'Nonspell — ') + a.name;
  if (a.kind === 'S') { cardBannerT = 110; SFX.declare(); }
  else SFX.phase();
  // per-attack scratch state
  boss.st = { spin: 0, sweepT: -1, sweepDir: 1, lastRing: 0, gapA: 0, beamA: 0, beamA2: Math.PI };
}

function endAttack(killedByHp) {
  const a = ATKS[boss.phase];
  score += killedByHp ? (a.kind === 'S' ? 3000 : 1000) : 200;
  SFX.phase();
  // card-broken flash: the field clears as Momo recomposes herself
  for (let i = 0; i < bullets.length; i += 2) {
    const b = bullets[i];
    addFx({ type: 'p', x: b.x, y: b.y, vx: rng.range(-1, 1), vy: rng.range(-1.4, 0), color: '#ffd9a0', life: 18, size: 2 });
  }
  bullets.length = 0;
  ringFx(boss.x, boss.y, a.kind === 'S' ? '#ff8fc2' : '#ffca7a', 160, 26);
  if (boss.phase >= ATKS.length - 1) {
    // final card down: death sequence, then STAGE CLEARED
    boss.dying = true;
    bossDeadT = 0;
    stopTrack();
  } else {
    beginAttack(boss.phase + 1);
  }
}

function updateBoss() {
  if (state !== ST.BOSS || !boss.active) return;

  // --- death sequence ---
  if (boss.dying) {
    bossDeadT++;
    if (bossDeadT % 7 === 0 && bossDeadT < 110) {
      const ex = boss.x + rng.range(-34, 34), ey = boss.y + rng.range(-40, 40);
      burst(ex, ey, rng.next() < 0.5 ? '#ff8fc2' : '#ffd94a', 12, 4, 30);
      ringFx(ex, ey, '#ffffff', 60, 16);
      SFX.boom(false);
      shake = Math.max(shake, 4);
    }
    if (bossDeadT === 112) {
      burst(boss.x, boss.y, '#ffffff', 40, 6.5, 50);
      ringFx(boss.x, boss.y, '#ffd94a', 300, 40);
      SFX.boom(true);
      shake = 14;
    }
    if (bossDeadT >= 150) {
      state = ST.CLEAR; endT = 0;
      score += player.lives * 10000 + bombs * 3000;
      SFX.clear();
    }
    return;
  }

  // --- declaration freeze: card announce doubles as the breather ---
  if (boss.declareT > 0) {
    boss.declareT--;
    boss.y = lerp(boss.y, 118, 0.08);
    boss.x = lerp(boss.x, 240, 0.08);
    if (boss.declareT === 0) boss.vuln = true;
    return;
  }
  boss.vuln = true;
  boss.atkT++;
  const a = ATKS[boss.phase];

  // --- movement ---
  switch (boss.phase) {
    case 0: // patrol sway
      boss.x = 240 + Math.sin(boss.atkT * 0.017) * 128;
      boss.y = 116 + Math.sin(boss.atkT * 0.037) * 18;
      break;
    case 1: // sun-snake figure-eight, slow and regal
      boss.x = 240 + Math.sin(boss.atkT * 0.011) * 92;
      boss.y = 124 + Math.sin(boss.atkT * 0.022) * 30;
      break;
    case 2: // dasher: glide to a new mark every 140 ticks (smooth, no teleports)
      if (boss.atkT % 140 === 0) boss.dashX = rng.range(90, 390);
      boss.x = lerp(boss.x, boss.dashX, 0.07);
      boss.y = 110 + Math.sin(boss.atkT * 0.05) * 10;
      break;
    case 3: { // fever: sway, but hold centre during the bridge (posing)
      const sec = feverSection(boss.atkT);
      if (sec === 3) { boss.x = lerp(boss.x, 240, 0.1); boss.y = lerp(boss.y, 112, 0.1); }
      else {
        boss.x = 240 + Math.sin(boss.atkT * 0.02) * 100;
        boss.y = 116 + Math.sin(boss.atkT * 0.043) * 16;
      }
      break;
    }
    case 4: // swarm: quick darty hover
      boss.x = 240 + Math.sin(boss.atkT * 0.031) * 140;
      boss.y = 104 + Math.sin(boss.atkT * 0.052) * 12;
      break;
    case 5: { // loop: slow drift; centres during rewinds
      const rw = loopRewind(boss.atkT);
      if (rw >= 0) { boss.x = lerp(boss.x, 240, 0.12); boss.y = lerp(boss.y, 112, 0.12); }
      else {
        boss.x = 240 + Math.sin(boss.atkT * 0.008) * 72;
        boss.y = 118 + Math.sin(boss.atkT * 0.016) * 22;
      }
      break;
    }
  }

  // --- attack director ---
  switch (boss.phase) {
    case 0: fireA1(); break;
    case 1: fireA2(); break;
    case 2: fireA3(); break;
    case 3: fireA4(); break;
    case 4: fireA5(); break;
    case 5: fireA6(); break;
  }

  // --- timeout end ---
  if (boss.atkT >= a.dur) endAttack(false);
}

// ---------------------------------------------------------------------------
// A1 · Nonspell "Dusk Patrol" — repetitive aimed pressure + side rings.
function fireA1() {
  const t = boss.atkT, st = boss.st;
  if (t % 26 === 0) fan(boss.x, boss.y + 22, 5, 0.55, 3.1, 'snake', 5.5);
  if (t % 97 === 0) {
    st.lastRing += 0.35;
    ring(boss.x, boss.y, 16, 2.1, st.lastRing, 'orbo', 4.2);
  }
}

// ---------------------------------------------------------------------------
// A2 · Spell "Sasurring Sun-Snake" — rotating twin (then triple) serpent
// spirals; every ~620t the arms "shed": a 100-tick breather where spawning
// stops but the dance keeps turning. Speed/arms escalate per cycle.
function fireA2() {
  const t = boss.atkT;
  const CYCLE = 620, ACTIVE = 520;
  const cyc = Math.floor(t / CYCLE), local = t % CYCLE;
  if (local >= ACTIVE) return; // shed breather — no new bullets
  const arms = cyc >= 2 ? 3 : 2;
  const every = cyc >= 3 ? 3 : (cyc >= 2 ? 4 : 5);
  const dirn = cyc % 2 === 0 ? 1 : -1;
  const spd = 2.35 + cyc * 0.16;
  if (local % every === 0) {
    const base = t * 0.052 * dirn + cyc * 0.7;
    for (let arm = 0; arm < arms; arm++) {
      const a = base + arm * TAU / arms;
      spawnBullet({ x: boss.x, y: boss.y + 8, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, type: 'snake', r: 5.5 });
    }
  }
  if (cyc >= 3 && local % 84 === 40) fan(boss.x, boss.y + 20, 5, 0.6, 2.9, 'orbo', 4.2);
}

// ---------------------------------------------------------------------------
// A3 · Nonspell "Spotlight Sweep" — dashing marksman: sweeping beams of light
// plus falling mic-notes that pop into rings on the river below.
function fireA3() {
  const t = boss.atkT, st = boss.st;
  if (t % 46 === 0) {
    spawnBullet({ x: boss.x + rng.range(-10, 10), y: boss.y + 26, vx: 0, vy: 1.7, type: 'note', r: 5, life: 150, data: { pop: true } });
  }
  if (st.sweepT >= 0) {
    st.sweepT++;
    const k = st.sweepT / 80;
    const a = lerp(st.a0, st.a1, k);
    if (st.sweepT % 3 === 0 && st.sweepT < 78) {
      spawnBullet({ x: boss.x + Math.cos(a) * 16, y: boss.y + Math.sin(a) * 16, vx: Math.cos(a) * 3.6, vy: Math.sin(a) * 3.6, type: 'spot', r: 4.4 });
    }
    if (st.sweepT > 80) { st.sweepT = -1; }
  } else if (t % 210 === 105) {
    st.sweepT = 0;
    const mid = angTo(boss.x, boss.y, player.x, player.y);
    if (st.sweepDir > 0) { st.a0 = mid - 1.0; st.a1 = mid + 1.0; }
    else { st.a0 = mid + 1.0; st.a1 = mid - 1.0; }
    st.sweepDir *= -1;
  }
}

// ---------------------------------------------------------------------------
// A4 · Spell "Curtain Call Fever" — a song in five sections:
//   intro (heart-grid breather) → verse (corner beams + star rain) →
//   chorus (staggered rings + crossing snake lines) → bridge (freeze + one
//   telegraphed fan) → finale (double spiral + gapped rings).
function feverSection(t) {
  if (t < 360) return 0;
  if (t < 840) return 1;
  if (t < 1320) return 2;
  if (t < 1560) return 3;
  return 4;
}
function fireA4() {
  const t = boss.atkT, st = boss.st;
  const sec = feverSection(t);
  const local = t - [0, 360, 840, 1320, 1560][sec];
  if (sec === 0) { // intro: lazy heart grid, breather to reset position
    if (local % 26 === 0) {
      const gx = 60 + ((local / 26) % 7) * 60;
      spawnBullet({ x: gx + rng.range(-8, 8), y: -14, vx: 0, vy: 0.95, type: 'heart', r: 5.5, data: { ph: rng.range(0, TAU) } });
    }
  } else if (sec === 1) { // verse: two slow oscillating corner searchlights + star rain
    st.beamA += 0.012; st.beamA2 += 0.012;
    if (local % 6 === 0) {
      const aL = Math.PI / 2 + Math.sin(st.beamA) * 0.85;
      const aL2 = Math.PI / 2 + Math.sin(st.beamA2 + 2.1) * 0.85;
      beamShot(70, -8, aL, 3.0);
      beamShot(70, -8, aL2, 3.0);
      beamShot(W - 70, -8, Math.PI - aL, 3.0);
      beamShot(W - 70, -8, Math.PI - aL2, 3.0);
    }
    if (local % 8 === 0) {
      spawnBullet({ x: boss.x, y: boss.y + 16, vx: rng.range(-1.1, 1.1), vy: 2.5, type: 'star', r: 5 });
    }
  } else if (sec === 2) { // chorus: staggered-speed rings + crossing snake lines
    if (local % 52 === 0) {
      const n = (local / 52) % 2 === 0 ? 20 : 24;
      const s = (local / 52) % 2 === 0 ? 2.0 : 2.8;
      ring(boss.x, boss.y + 10, n, s, local * 0.11, 'orbo', 4.2);
    }
    if (local % 34 === 17) {
      const band = [170, 300, 430][Math.floor(local / 34) % 3];
      spawnBullet({ x: -16, y: band, vx: 2.6, vy: 0, type: 'snake', r: 5.5 });
      spawnBullet({ x: W + 16, y: band + 26, vx: -2.6, vy: 0, type: 'snake', r: 5.5 });
    }
  } else if (sec === 3) { // bridge: silence, then ONE telegraphed fan
    if (local === 150) fan(boss.x, boss.y + 20, 9, 1.5, 3.0, 'star', 5);
  } else { // finale: double spiral + rings with a readable gap
    st.spin += 0.09;
    if (local % 6 === 0) {
      for (let arm = 0; arm < 2; arm++) {
        const a = st.spin + arm * Math.PI;
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, type: arm === 0 ? 'snake' : 'star', r: 5 });
      }
    }
    if (local % 120 === 60) {
      st.gapA = angTo(boss.x, boss.y, player.x, player.y); // gap faces where you are — honest escape
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n + local * 0.05;
        let d = Math.abs(a - st.gapA); if (d > Math.PI) d = TAU - d;
        if (d < 0.5) continue; // ~3-bullet-wide safe lane
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 2.3, vy: Math.sin(a) * 2.3, type: 'orbo', r: 4.2 });
      }
    }
  }
}
function beamShot(ox, oy, ang, spd) {
  spawnBullet({ x: ox + Math.cos(ang) * 14, y: oy + Math.sin(ang) * 14, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, type: 'spot', r: 4.2 });
}

// ---------------------------------------------------------------------------
// A5 · Nonspell "Heatstroke Swarm" — coherent snake-lane swarms pour down in
// clusters; haze orbs drift between them; aimed fans punctuate every 300t.
function fireA5() {
  const t = boss.atkT;
  const interval = t > 800 ? 80 : 95;
  if (t % interval === 0) {
    const cx = rng.range(90, 390);
    const n = t > 800 ? 8 : 6;
    const ph = rng.range(0, TAU);
    for (let i = 0; i < n; i++) {
      spawnBullet({
        x: cx + (i - n / 2) * 26 + rng.range(-6, 6), y: -16 - i * 6,
        vx: 0, vy: 2.25, type: 'snake', r: 5.5,
        data: { swarm: true, ph, amp: 22 },
      });
    }
  }
  if (t % 24 === 11) {
    spawnBullet({ x: rng.range(30, W - 30), y: -14, vx: 0, vy: 1.15, type: 'haze', r: 6, data: { ph: rng.range(0, TAU) } });
  }
  if (t % 300 === 150) fan(boss.x, boss.y + 20, 7, 1.1, 3.0, 'orbo', 4.2);
}

// ---------------------------------------------------------------------------
// A6 · Spell "Eternal Kagerou Loop" — the finale. Four loops of the daze,
// each reusing a taught motif at manageable density, separated by motivated
// rewind breathers (the field literally rewinds and clears). Ends on a slow
// gapped great-ring: hard, but every safe lane is visible.
function loopPhase(t) {
  // returns {kind:'intro'|'loop'|'rewind'|'tail', n, local}
  if (t < 120) return { kind: 'intro', n: 0, local: t };
  let rest = t - 120;
  const LOOP = 420, REW = 60;
  for (let i = 0; i < 4; i++) {
    if (rest < LOOP) return { kind: 'loop', n: i, local: rest };
    rest -= LOOP;
    if (i < 3) { if (rest < REW) return { kind: 'rewind', n: i, local: rest }; rest -= REW; }
  }
  return { kind: 'tail', n: 3, local: rest };
}
function loopRewind(t) {
  const p = loopPhase(t);
  return p.kind === 'rewind' ? p : -1;
}
function fireA6() {
  const t = boss.atkT, st = boss.st;
  const p = loopPhase(t);

  if (p.kind === 'intro') {
    if (p.local % 12 === 0) ringFx(boss.x, boss.y, '#ff8fc2', 90 + p.local, 20); // loop shimmer telegraph
    return;
  }
  if (p.kind === 'rewind') {
    // the daze rewinds: every bullet dissolves into dusk-light exactly once
    if (p.local === 1) {
      for (const b of bullets) addFx({ type: 'p', x: b.x, y: b.y, vx: rng.range(-0.8, 0.8), vy: rng.range(-1.6, -0.4), color: '#bfe8ff', life: 22, size: 2 });
      bullets.length = 0;
      ringFx(boss.x, boss.y, '#bfe8ff', 240, 30);
      SFX.phase();
    }
    return;
  }
  if (p.kind === 'tail') {
    // final gesture: one slow great-ring with a wide honest gap, then silence
    if (p.local === 10) {
      const gap = angTo(boss.x, boss.y, player.x, player.y);
      const n = 28;
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n;
        let d = Math.abs(a - gap); if (d > Math.PI) d = TAU - d;
        if (d < 0.78) continue; // wide safe lane around the gap centre
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 1.7, vy: Math.sin(a) * 1.7, type: 'snake', r: 5.5 });
      }
      ringFx(boss.x, boss.y, '#ffd94a', 120, 30);
    }
    return;
  }

  // --- the four loops ---
  const n = p.n, local = p.local;
  if (n === 0) { // Loop I — taught motif: sun-snake spiral + aimed fans
    if (local % 5 === 0) {
      st.spin += 0.16;
      for (let arm = 0; arm < 2; arm++) {
        const a = st.spin + arm * Math.PI;
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, type: 'snake', r: 5.5 });
      }
    }
    if (local % 70 === 35) fan(boss.x, boss.y + 20, 5, 0.6, 2.9, 'orbo', 4.2);
  } else if (n === 1) { // Loop II — taught motifs: sweeping beams + homing gazes
    st.spin += 0.021;
    if (local % 4 === 0) {
      beamShot(boss.x, boss.y + 6, st.spin, 3.1);
      beamShot(boss.x, boss.y + 6, st.spin + Math.PI, 3.1);
    }
    if (local % 130 === 65) {
      for (let i = 0; i < 3; i++) {
        const v = aimVec(boss.x, boss.y + 10, player.x + rng.range(-40, 40), player.y, 2.5);
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: v.vx, vy: v.vy, type: 'gaze', r: 4.6, homing: 1, turn: 0.04 });
      }
    }
  } else if (n === 2) { // Loop III — taught motifs: snake wall with moving gap + gapped rings
    if (local % 90 === 20) {
      const gapX = 240 + Math.sin(local * 0.02) * 100;
      for (let x = 20; x < W - 10; x += 34) {
        if (Math.abs(x - gapX) < 48) continue;
        spawnBullet({ x, y: -14, vx: 0, vy: 2.1, type: 'snake', r: 5.5 });
      }
    }
    if (local % 64 === 32) {
      const gap = rng.range(0, TAU);
      const nn = 22;
      for (let i = 0; i < nn; i++) {
        const a = i * TAU / nn;
        let d = Math.abs(a - gap); if (d > Math.PI) d = TAU - d;
        if (d < 0.55) continue;
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, type: 'orbo', r: 4.2 });
      }
    }
  } else { // Loop IV — climax: everything at moderate density, nothing new
    st.spin += 0.1;
    if (local % 6 === 0) {
      for (let arm = 0; arm < 2; arm++) {
        const a = st.spin + arm * Math.PI;
        spawnBullet({ x: boss.x, y: boss.y + 10, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, type: arm === 0 ? 'snake' : 'star', r: 5 });
      }
    }
    if (local % 9 === 4) {
      spawnBullet({ x: rng.range(30, W - 30), y: -14, vx: 0, vy: 1.5, type: 'haze', r: 6, data: { ph: rng.range(0, TAU) } });
    }
    st.beamA += 0.014;
    if (local % 7 === 0) beamShot(boss.x, boss.y + 6, st.beamA, 2.9);
  }
}

// --- rendering -----------------------------------------------------------------
function renderBoss() {
  if (!boss.active || state !== ST.BOSS) return;
  const a = ATKS[boss.phase];
  // Heatstroke Eye glow (stronger during spells, pulsing)
  const pulse = 0.5 + 0.5 * Math.sin(stageTime * 0.12);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowDotCtx(boss.x + 8, boss.y - 14, 16 + pulse * 8 + (a.kind === 'S' ? 8 : 0), `rgba(255,110,60,${0.25 + pulse * 0.2})`);
  ctx.restore();
  // body: gentle hover bob + bow-pose during A4 bridge
  let sc = 1;
  if (boss.phase === 3 && feverSection(boss.atkT) === 3) sc = 1 + Math.sin(boss.atkT * 0.15) * 0.04;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.scale(sc, sc);
  if (boss.dying && bossDeadT % 6 < 3) ctx.globalAlpha = 0.5; // death flicker
  ctx.drawImage(SPR.boss, -34, -42);
  ctx.restore();
  // A3 sweep beam telegraph
  if (boss.phase === 2 && boss.st.sweepT >= 0) {
    const k = boss.st.sweepT / 80;
    const ang = lerp(boss.st.a0, boss.st.a1, k);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffca7a';
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(boss.x + Math.cos(ang - 0.05) * 760, boss.y + Math.sin(ang - 0.05) * 760);
    ctx.lineTo(boss.x + Math.cos(ang + 0.05) * 760, boss.y + Math.sin(ang + 0.05) * 760);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function renderCardBanner() {
  if (cardBannerT <= 0) return;
  const a = ATKS[boss.phase];
  const tIn = clamp((110 - cardBannerT) / 14, 0, 1);
  const tOut = clamp(cardBannerT / 20, 0, 1);
  const alpha = Math.min(tIn, tOut);
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = 210;
  // decorative rules
  ctx.strokeStyle = '#ff8fc2';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(40, y - 34); ctx.lineTo(W - 40, y - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, y + 40); ctx.lineTo(W - 40, y + 40); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('— SPELL CARD —', W / 2, y - 44);
  ctx.font = 'bold 21px "Courier New", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ff5fae'; ctx.shadowBlur = 14;
  ctx.fillText(a.name, W / 2, y + 4);
  ctx.shadowBlur = 0;
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = '#ff8fc2';
  ctx.fillText('MOMO KISARAGI', W / 2, y + 28);
  ctx.restore();
}