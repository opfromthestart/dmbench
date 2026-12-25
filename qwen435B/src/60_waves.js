// ============================================================================
//  STAGE — enemy framework + 10 waves over 7,200 ticks (02:00).
//  Every spawn event is scheduled by the wave's local tick and jittered with
//  the seeded rng, so a run replays identically. Waves 5/7/8 restrict movement
//  (sweeping beams / pincer / moving gap) while staying dodgeable.
// ============================================================================
let announceText = '', announceT = 0;

function spawnEnemy(o) {
  const e = Object.assign({
    t: 0, flash: 0, dead: false, r: 12, hp: 10, maxHp: 10,
    score: 250, drop: 1, big: false, x: 0, y: -30, data: {},
  }, o);
  e.maxHp = e.hp;
  enemies.push(e);
  return e;
}
function damageEnemy(e, d) {
  if (e.dead) return;
  e.hp -= d; e.flash = 4;
  if (currentTick - lastHitSfx > 5) { lastHitSfx = currentTick; SFX.hit(); }
  if (e.hp <= 0) { e.dead = true; onEnemyDeath(e); }
}
function onEnemyDeath(e) {
  score += e.score;
  dropItems(e.x, e.y, e.drop, 100);
  // bottles burst into slow droplets: kill them at range or let them roll past
  if (e.type === 'bottle') ring(e.x, e.y, 6, 1.9, rng.range(0, TAU), 'drop', 4);
  burst(e.x, e.y, '#ffca7a', e.big ? 30 : 10, e.big ? 5 : 3.2, e.big ? 44 : 26);
  ringFx(e.x, e.y, '#ffe9b0', e.big ? 120 : 40, e.big ? 30 : 18);
  SFX.boom(e.big);
  if (e.big) shake = Math.max(shake, 6);
}

// --- enemy spawners -----------------------------------------------------------
function spawnCicada(side, ey, ph) { // side: -1 left, +1 right; ph = sine phase
  spawnEnemy({
    type: 'cicada', x: side < 0 ? -24 : W + 24, y: ey, r: 12, hp: 12, score: 300,
    data: { side, ey, ph, vx: side < 0 ? 1.9 : -1.9, amp: rng.range(26, 54), fireIn: rng.int(24, 48) },
  });
}
function spawnDiver(x0) {
  spawnEnemy({
    type: 'cicada', x: x0, y: -24, r: 12, hp: 12, score: 300,
    data: { mode: 'dive', ph: rng.range(0, TAU), vx: 0, vy: 2.1, fireIn: rng.int(20, 40) },
  });
}
function spawnBottle(dir, y0, delay) {
  spawnEnemy({
    type: 'bottle', x: dir > 0 ? -20 - delay * 56 : W + 20 + delay * 56, y: y0, r: 11, hp: 10, score: 250,
    data: { dir, y0, ph: rng.range(0, TAU), fireIn: rng.int(40, 80) },
  });
}
function spawnFan(fromX, tx, ty, volleys) {
  spawnEnemy({
    type: 'fan', x: fromX, y: -26, r: 13, hp: 14, score: 350, drop: rng.next() < 0.4 ? 2 : 1,
    data: { tx, ty, phase: 'enter', shots: 0, volleys, fireIn: 30 },
  });
}
function spawnSnake(x0, ph) {
  spawnEnemy({
    type: 'snake', x: x0, y: -26, r: 10, hp: 8, score: 200,
    data: { x0, ph, amp: rng.range(18, 34), fireIn: rng.int(30, 70) },
  });
}
function spawnLamp(tx, ty, sweepDir) {
  spawnEnemy({
    type: 'lamp', x: tx, y: -40, r: 15, hp: 30, score: 600, drop: 2,
    data: { tx, ty, phase: 'enter', nextSweep: rng.int(95, 135), sweepT: -1, sweepDir, a0: 0, a1: 0, life: 480 },
  });
}
function spawnEye(x0, y0) {
  spawnEnemy({
    type: 'eye', x: x0, y: y0, r: 11, hp: 12, score: 300,
    data: { phase: 'aim', aimT: rng.int(20, 44), burstLeft: 0, burstIn: 0, driftPh: rng.range(0, TAU), x0 },
  });
}
function spawnWisp(x0) {
  spawnEnemy({
    type: 'wisp', x: x0, y: -26, r: 11, hp: 9, score: 250,
    data: { ph: rng.range(0, TAU), fireIn: rng.int(40, 70) },
  });
}

// --- enemy simulation ----------------------------------------------------------
function updateEnemies() {
  let w = 0;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.dead) continue;
    e.t++;
    if (e.flash > 0) e.flash--;
    const d = e.data;
    switch (e.type) {
      case 'cicada': {
        if (d.mode === 'dive') {
          e.y += d.vy; e.x += Math.sin(e.t * 0.05 + d.ph) * 1.6;
        } else {
          e.x += d.vx; e.y = d.ey + Math.sin(e.t * 0.055 + d.ph) * d.amp;
        }
        if (--d.fireIn <= 0 && e.y > 20 && e.y < H - 120) {
          d.fireIn = rng.int(48, 72);
          if (d.mode === 'dive') fan(e.x, e.y, 3, 0.7, 2.6, 'note', 5);
          else fan(e.x, e.y, 1, 0, 2.8, 'note', 5);
        }
        if (e.x < -50 || e.x > W + 50 || e.y > H + 40 || e.t > 700) { continue; }
        break;
      }
      case 'bottle': {
        e.x += d.dir * 2.2;
        e.y = d.y0 + Math.abs(Math.sin(e.t * 0.07 + d.ph)) * -16; // bouncing hop
        if (--d.fireIn <= 0 && e.x > 10 && e.x < W - 10) {
          d.fireIn = rng.int(64, 92);
          const v = aimVec(e.x, e.y, player.x, player.y, 2.3);
          spawnBullet({ x: e.x, y: e.y, vx: v.vx, vy: v.vy, type: 'drop', r: 4 });
        }
        if (e.x < -50 || e.x > W + 50) { continue; }
        break;
      }
      case 'fan': {
        if (d.phase === 'enter') {
          e.x = lerp(e.x, d.tx, 0.06); e.y = lerp(e.y, d.ty, 0.06);
          if (Math.abs(e.y - d.ty) < 3) d.phase = 'hover';
        } else if (d.phase === 'hover') {
          e.x += Math.sin(e.t * 0.04) * 0.7;
          if (--d.fireIn <= 0) {
            d.fireIn = 56;
            d.shots++;
            fan(e.x, e.y + 8, d.shots % 2 ? 5 : 7, 1.1, 3.0, 'shard', 5);
            if (d.shots >= d.volleys) d.phase = 'leave';
          }
        } else { e.y -= 3.2; }
        if (e.y < -40 || e.t > 460) { continue; }
        break;
      }
      case 'snake': {
        e.y += 2.6;
        e.x = d.x0 + Math.sin(e.t * 0.065 + d.ph) * d.amp;
        if (--d.fireIn <= 0 && e.y > player.y - 160 && e.y < player.y - 40) {
          d.fireIn = rng.int(62, 100);
          const v = aimVec(e.x, e.y, player.x, player.y, 3.5);
          spawnBullet({ x: e.x, y: e.y, vx: v.vx, vy: v.vy, type: 'orbo', r: 3.4 });
        }
        if (e.y > H + 40 || e.t > 720) { continue; }
        break;
      }
      case 'lamp': {
        if (d.phase === 'enter') {
          e.x = lerp(e.x, d.tx, 0.08); e.y = lerp(e.y, d.ty, 0.08);
          if (Math.abs(e.y - d.ty) < 2) { d.phase = 'hold'; }
        } else if (d.phase === 'leave') {
          e.y -= 2.6; // burned out: drifts off the top of the screen
          if (e.y < -60) continue;
        } else {
          if (e.t > d.life) { d.phase = 'leave'; d.sweepT = -1; break; }
          if (d.sweepT >= 0) {
            d.sweepT++;
            const k = d.sweepT / 70;
            const a = lerp(d.a0, d.a1, k);
            if (d.sweepT % 6 === 0 && d.sweepT < 68) {
              spawnBullet({ x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 3.3, vy: Math.sin(a) * 3.3, type: 'spot', r: 4.4 });
            }
            if (d.sweepT > 70) { d.sweepT = -1; d.nextSweep = rng.int(130, 175); }
          } else if (--d.nextSweep <= 0) {
            d.sweepT = 0;
            const mid = angTo(e.x, e.y, player.x, player.y);
            const arc = 0.85;
            if (d.sweepDir > 0) { d.a0 = mid - arc; d.a1 = mid + arc; }
            else { d.a0 = mid + arc; d.a1 = mid - arc; }
            d.sweepDir *= -1;
          }
        }
        break;
      }
      case 'eye': {
        e.x = d.x0 + Math.sin(e.t * 0.02 + d.driftPh) * 46;
        e.y += Math.sin(e.t * 0.03 + d.driftPh) * 0.4;
        if (d.phase === 'aim') {
          if (--d.aimT <= 0) { d.phase = 'fire'; d.burstLeft = 2; d.burstIn = 0; }
        } else {
          if (d.burstLeft > 0) {
            if (--d.burstIn <= 0) {
              d.burstIn = 7; d.burstLeft--;
              const v = aimVec(e.x, e.y, player.x, player.y, 2.7);
              spawnBullet({ x: e.x, y: e.y, vx: v.vx, vy: v.vy, type: 'gaze', r: 4.6, homing: 1, turn: 0.042 });
            }
          } else { d.phase = 'aim'; d.aimT = rng.int(78, 112); }
        }
        if (e.t > 620) { continue; }
        break;
      }
      case 'wisp': {
        e.y += 1.2;
        e.x += Math.sin(e.t * 0.02 + d.ph) * 1.1;
        if (e.t > 480) { e.alpha = Math.max(0, 1 - (e.t - 480) / 40); if (e.t > 520) continue; }
        if (--d.fireIn <= 0 && e.y > 40 && e.t < 300) {
          d.fireIn = rng.int(66, 88);
          ring(e.x, e.y, 8, 2.3, rng.range(0, TAU), 'orbo', 4);
        }
        if (e.y > H + 40) { continue; }
        break;
      }
      case 'constrictor': {
        updateConstrictor(e);
        if (d.phase === 'leave') {
          e.x += 3.4;
          if (e.x > W + 80) { continue; }
        }
        break;
      }
    }
    // contact damage with the player
    if ((state === ST.STAGE) && player.invuln <= 0) {
      const rr = e.r * 0.8 + player.hitbox;
      if (dist2(e.x, e.y, player.x, player.y) < rr * rr) killPlayer();
    }
    enemies[w++] = e;
  }
  enemies.length = w;
}

function updateConstrictor(e) {
  const d = e.data;
  if (d.phase === 'enter') {
    e.x = lerp(e.x, 240, 0.045); e.y = lerp(e.y, 118, 0.045);
    if (Math.abs(e.x - 240) < 4) { d.phase = 'fight'; d.cycle = 0; d.cycleT = 0; d.fireIn = 20; }
    return;
  }
  if (d.phase === 'leave') return;
  // fight: slow serpentine hover
  e.x = 240 + Math.sin(e.t * 0.014) * 118;
  e.y = 118 + Math.sin(e.t * 0.031) * 16;
  d.cycleT++;
  if (--d.fireIn <= 0) {
    const c = d.cycle % 3;
    if (c === 0) { // rotating two-arm snake spiral
      d.fireIn = 7;
      d.spin = (d.spin || 0) + 0.42;
      for (let arm = 0; arm < 2; arm++) {
        const a = d.spin + arm * Math.PI;
        spawnBullet({ x: e.x, y: e.y + 10, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, type: 'snake', r: 5.5 });
      }
      if (d.cycleT > 130) { d.cycle++; d.cycleT = 0; d.fireIn = 40; }
    } else if (c === 1) { // aimed heavy fans
      d.fireIn = 26;
      fan(e.x, e.y + 12, 7, 1.25, 3.1, 'orbo', 4.4);
      if (d.cycleT > 90) { d.cycle++; d.cycleT = 0; d.fireIn = 40; }
    } else { // rings + escort snakes
      d.fireIn = 34;
      ring(e.x, e.y, 14, 2.4, d.cycleT * 0.1, 'orbo', 4.2);
      if (d.cycleT === 10) spawnSnake(clamp(e.x + rng.range(-80, 80), 40, W - 40), rng.range(0, TAU));
      if (d.cycleT > 110) { d.cycle++; d.cycleT = 0; d.fireIn = 50; }
    }
  }
  // failsafe: retreat before the stage clock runs out (no softlock)
  if (e.t > 470) d.phase = 'leave';
}

// --- enemy rendering -----------------------------------------------------------
function renderEnemies() {
  for (const e of enemies) {
    const d = e.data;
    if (e.type === 'constrictor') {
      // undulating body segments trailing the head (pure function of t)
      for (let s = 8; s >= 1; s--) {
        const sx = e.x - s * 13 * (d.phase === 'leave' ? 1 : 1);
        const sy = e.y + Math.sin(e.t * 0.05 - s * 0.65) * 9 + s * 1.5;
        const rr = 15 - s * 1.2;
        ctx.fillStyle = s % 2 ? '#2c7a42' : '#3fae5c';
        ctx.beginPath(); ctx.arc(sx, sy, rr, 0, TAU); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    // lamp beam telegraph + glow while sweeping
    if (e.type === 'lamp' && d.sweepT >= 0) {
      const k = d.sweepT / 70;
      const a = lerp(d.a0, d.a1, k);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#ffca7a';
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(a - 0.05) * 700, e.y + Math.sin(a - 0.05) * 700);
      ctx.lineTo(e.x + Math.cos(a + 0.05) * 700, e.y + Math.sin(a + 0.05) * 700);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // eye lock-on telegraph
    if (e.type === 'eye' && d.phase === 'aim' && d.aimT < 30) {
      ctx.save();
      ctx.globalAlpha = 0.4 * (1 - d.aimT / 30);
      ctx.strokeStyle = '#ff6ab8'; ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(player.x, player.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    const spr = SPR[e.type];
    if (spr) {
      if (e.alpha !== undefined) ctx.globalAlpha = e.alpha;
      let ox = 0;
      if (e.flash > 0) ox = (e.flash % 2 ? 1.5 : -1.5); // hit rattle
      ctx.drawImage(spr, e.x - spr.width / 2 + ox, e.y - spr.height / 2);
      if (e.flash > 0) { // white hit flash
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = e.flash / 8;
        glowDotCtx(e.x, e.y, e.r + 6, 'rgba(255,255,255,0.9)');
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // hp pip for tanky units
    if (e.maxHp >= 30 && !e.dead) {
      const wdt = 30;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(e.x - wdt / 2, e.y - spr_height(e) / 2 - 8, wdt, 3);
      ctx.fillStyle = '#ffca7a';
      ctx.fillRect(e.x - wdt / 2, e.y - spr_height(e) / 2 - 8, wdt * clamp(e.hp / e.maxHp, 0, 1), 3);
    }
  }
}
function spr_height(e) { const s = SPR[e.type]; return s ? s.height : 24; }

// --- wave table ------------------------------------------------------------------
// Each wave: name + length in ticks + per-tick director fn(tw).
const WAVES = [
  { // 1 · Cicada Chorus — gentle sine sweeps, loose notes
    name: 'Cicada Chorus', len: 700,
    fn(tw) {
      if (tw === 30) spawnCicada(-1, 150, rng.range(0, TAU));
      if (tw === 90) spawnCicada(1, 190, rng.range(0, TAU));
      if (tw === 170) { spawnCicada(-1, 240, rng.range(0, TAU)); spawnCicada(1, 130, rng.range(0, TAU)); }
      if (tw === 280) spawnDiver(rng.range(80, 400));
      if (tw === 360) { spawnCicada(-1, 180, rng.range(0, TAU)); spawnCicada(1, 220, rng.range(0, TAU)); }
      if (tw === 450) { spawnDiver(rng.range(60, 200)); spawnDiver(rng.range(280, 420)); }
      if (tw === 540) { spawnCicada(-1, 150, rng.range(0, TAU)); spawnCicada(1, 150, rng.range(0, TAU)); }
      if (tw === 620) spawnDiver(rng.range(120, 360));
    },
  },
  { // 2 · Bottle Roll — rolling lines that burst into droplets
    name: 'Bottle Roll', len: 700,
    fn(tw) {
      if (tw === 20) for (let i = 0; i < 4; i++) spawnBottle(1, 210 + i * 8, i);
      if (tw === 180) for (let i = 0; i < 4; i++) spawnBottle(-1, 330 - i * 8, i);
      if (tw === 330) { spawnBottle(1, 260, 0); spawnBottle(1, 300, 1); spawnBottle(-1, 260, 2); spawnBottle(-1, 300, 3); }
      if (tw === 470) for (let i = 0; i < 5; i++) spawnBottle(i % 2 ? 1 : -1, 180 + (i % 3) * 60, i);
      if (tw === 600) { spawnBottle(1, 380, 0); spawnBottle(-1, 380, 0); }
    },
  },
  { // 3 · Fan Serenade — hovering uchiwa fire readable spreads
    name: 'Fan Serenade', len: 700,
    fn(tw) {
      if (tw === 20) { spawnFan(-20, 110, 150, 3); spawnFan(W + 20, 370, 150, 3); }
      if (tw === 200) { spawnFan(-20, 240, 120, 4); spawnFan(W + 20, 90, 260, 3); }
      if (tw === 380) { spawnFan(-20, 390, 250, 3); spawnFan(W + 20, 240, 170, 4); }
      if (tw === 540) { spawnFan(-20, 150, 200, 4); spawnFan(W + 20, 330, 200, 4); }
    },
  },
  { // 4 · Serpent Column — sine columns to weave through, plus darters
    name: 'Serpent Column', len: 800,
    fn(tw) {
      if (tw === 20 || tw === 260 || tw === 500) {
        const cx = rng.range(120, 360);
        for (let i = 0; i < 5; i++) spawnSnake(cx + (i % 2 ? 34 : -34) + rng.range(-8, 8), rng.range(0, TAU) + i * 0.5);
      }
      if (tw === 140) spawnDiver(rng.range(80, 400));
      if (tw === 380) { spawnDiver(rng.range(60, 220)); spawnDiver(rng.range(260, 420)); }
      if (tw === 620) { spawnCicada(-1, 200, rng.range(0, TAU)); spawnCicada(1, 240, rng.range(0, TAU)); }
      if (tw === 700) { const cx = rng.range(160, 320); for (let i = 0; i < 4; i++) spawnSnake(cx + (i % 2 ? 22 : -22), rng.range(0, TAU)); }
    },
  },
  { // 5 · Streetlamp Vigil — sweeping beams restrict space; kill lamps to stop them
    name: 'Streetlamp Vigil', len: 800,
    fn(tw) {
      if (tw === 20) spawnLamp(110, 140, 1);
      if (tw === 340) spawnLamp(370, 140, -1);
      if (tw === 200) spawnEye(rng.range(140, 340), 90);
      if (tw === 420) spawnCicada(-1, 300, rng.range(0, TAU));
      if (tw === 560) { spawnEye(rng.range(140, 340), 80); }
    },
  },
  { // 6 · Eye of Heatstroke — telegraphed homing gazes; keep moving, cut the angle
    name: 'Eye of Heatstroke', len: 800,
    fn(tw) {
      if (tw === 20) { spawnEye(120, 100); spawnEye(360, 100); }
      if (tw === 220) spawnEye(240, 80);
      if (tw === 400) { spawnEye(90, 130); spawnDiver(rng.range(120, 360)); }
      if (tw === 540) { spawnEye(390, 130); spawnCicada(-1, 260, rng.range(0, TAU)); spawnCicada(1, 260, rng.range(0, TAU)); }
      if (tw === 700) spawnEye(240, 90);
    },
  },
  { // 7 · Pincer March — two-sided crossfire; the middle lane is the decision
    name: 'Pincer March', len: 800,
    fn(tw) {
      if (tw === 20) { for (let i = 0; i < 3; i++) { spawnCicada(-1, 140 + i * 70, rng.range(0, TAU)); spawnCicada(1, 160 + i * 70, rng.range(0, TAU)); } }
      if (tw === 200) { spawnFan(-20, 70, 180, 3); spawnFan(W + 20, W - 70, 180, 3); }
      if (tw === 330) { for (let i = 0; i < 4; i++) { spawnCicada(-1, 120 + i * 60, rng.range(0, TAU)); spawnCicada(1, 140 + i * 60, rng.range(0, TAU)); } }
      if (tw === 480) { spawnFan(-20, 150, 150, 4); spawnFan(W + 20, 330, 150, 4); spawnDiver(240); }
      if (tw === 620) { for (let i = 0; i < 3; i++) { spawnCicada(-1, 180 + i * 60, rng.range(0, TAU)); spawnCicada(1, 200 + i * 60, rng.range(0, TAU)); } spawnDiver(rng.range(140, 340)); }
    },
  },
  { // 8 · Snake Wall — a descending wall with one drifting gap; darts from the edges
    name: 'Snake Wall', len: 800,
    fn(tw) {
      if (tw === 20 || tw === 300 || tw === 560) {
        // wall of snakes with a sine-drifting gap; jab fire is sparse on purpose
        const gapX = 240 + Math.sin(tw * 0.01) * 90;
        for (let x = 26; x < W - 20; x += 36) {
          if (Math.abs(x - gapX) < 52) continue;
          spawnSnake(x, rng.range(0, TAU));
        }
      }
      if (tw === 180) { spawnCicada(-1, 220, rng.range(0, TAU)); spawnCicada(1, 260, rng.range(0, TAU)); }
      if (tw === 440) { spawnDiver(rng.range(100, 380)); spawnEye(rng.range(140, 340), 90); }
      if (tw === 680) { spawnCicada(-1, 180, rng.range(0, TAU)); spawnCicada(1, 200, rng.range(0, TAU)); }
    },
  },
  { // 9 · Heat Haze Storm — layered ring pressure from drifting wisps
    name: 'Heat Haze Storm', len: 600,
    fn(tw) {
      if (tw === 10) { for (let i = 0; i < 3; i++) spawnWisp(90 + i * 150 + rng.range(-20, 20)); }
      if (tw === 150) { spawnWisp(rng.range(60, 420)); spawnFan(-20, 240, 130, 3); }
      if (tw === 300) { for (let i = 0; i < 3; i++) spawnWisp(70 + i * 160 + rng.range(-18, 18)); }
      if (tw === 430) { spawnFan(W + 20, 240, 160, 4); }
      if (tw === 520) { spawnDiver(rng.range(120, 360)); spawnCicada(-1, 240, rng.range(0, TAU)); }
    },
  },
  { // 10 · Serpent Prelude — the Constrictor arrives with escorts
    name: 'Serpent Prelude', len: 500,
    fn(tw) {
      if (tw === 20) {
        spawnEnemy({
          type: 'constrictor', x: W + 90, y: 110, r: 26, hp: 230, score: 3000, drop: 6, big: true,
          data: { phase: 'enter' },
        });
        spawnCicada(-1, 240, rng.range(0, TAU));
        spawnCicada(1, 240, rng.range(0, TAU));
      }
      if (tw === 200) { spawnDiver(rng.range(100, 380)); spawnSnake(rng.range(80, 400), rng.range(0, TAU)); }
      if (tw === 360) { spawnCicada(-1, 300, rng.range(0, TAU)); spawnCicada(1, 300, rng.range(0, TAU)); }
    },
  },
];
// cumulative wave start times
const WAVE_START = [];
{ let acc = 0; for (const w of WAVES) { WAVE_START.push(acc); acc += w.len; } }

function updateStage() {
  // resolve current wave from stageTime
  let wi = -1;
  for (let i = 0; i < WAVES.length; i++) {
    if (stageTime >= WAVE_START[i] && stageTime < WAVE_START[i] + WAVES[i].len) { wi = i; break; }
  }
  if (wi !== waveIndex) {
    waveIndex = wi;
    if (wi >= 0) {
      announceText = `WAVE ${wi + 1} — ${WAVES[wi].name}`;
      announceT = 130;
      currentAttackName = WAVES[wi].name;
    }
  }
  if (waveIndex >= 0) {
    const tw = stageTime - WAVE_START[waveIndex];
    WAVES[waveIndex].fn(tw);
  }
  if (stageTime >= STAGE_TICKS) startDialogue();
}

function renderAnnounce() {
  if (announceT <= 0) return;
  const a = clamp(announceT / 40, 0, 1) * clamp((130 - announceT) / 12, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.shadowColor = '#ff8c3c'; ctx.shadowBlur = 8;
  ctx.fillText(announceText, W / 2, 96);
  ctx.restore();
}