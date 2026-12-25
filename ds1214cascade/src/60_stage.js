// ============================================================================
//  LAGTRAIN — stage enemies and the 10-wave platform script
// ============================================================================
let trainWarns = [];
let enemySeq = 0;

function spawnEnemy(kind, x, y, opts) {
  opts = opts || {};
  const e = {
    id: ++enemySeq,
    kind: kind, x: x, y: y, vx: 0, vy: 0, t: 0, anim: 0,
    hp: opts.hp || 20, maxHp: opts.hp || 20, hitR: opts.hitR || 14, r: opts.r || 12,
    score: opts.score || 150, dir: opts.dir || 1, state: 'enter', t2: 0,
    tx: opts.tx !== undefined ? opts.tx : x, ty: opts.ty !== undefined ? opts.ty : y,
    baseY: opts.baseY !== undefined ? opts.baseY : y,
    amp: opts.amp || 0, freq: opts.freq || 0.05, phase: opts.phase || 0,
    speed: opts.speed || 1.8, fireEvery: opts.fireEvery || 60, fireOffset: opts.fireOffset || 20,
    holdT: opts.holdT || 300, sweep: opts.sweep || 0, armBase: opts.armBase || Math.PI / 2,
    spinDir: opts.spinDir || 1, angle: opts.armBase || Math.PI / 2, ringIdx: 0, ringFlash: 0,
    colT: 0, theta: 0, omega: opts.omega || 0.026, endTheta: opts.endTheta || TAU,
    hitFlash: 0, dead: false, gone: false, invuln: false, smoke: false,
  };
  entities.push(e);
  return e;
}

function enemyFanAtPlayer(e, n, spread, speed, kind, yOff) {
  const a = playerAngle(e.x, e.y + (yOff || 0), 0.04);
  fanBullets(e.x, e.y + (yOff || 6), a, n, spread, speed, kind, {});
}

const ENEMY_UPDATES = {
  pigeon: function (e) {
    e.x += e.dir * e.speed;
    e.y = e.baseY + Math.sin(e.t * e.freq + e.phase) * e.amp;
    if (e.x > 16 && e.x < W - 16 && e.t > 26 && (e.t - e.fireOffset) % e.fireEvery === 0) {
      enemyFanAtPlayer(e, 3, 0.46, 2.35, 'drop', 6);
    }
    if (e.x < -46 || e.x > W + 46) e.gone = true;
  },

  passenger: function (e) {
    if (e.state === 'enter') {
      e.x += e.dir * 1.6;
      if (e.x > 12 && e.x < W - 12 && e.t % 42 === 26) {
        const a = playerAngle(e.x, e.y - 8);
        fanBullets(e.x, e.y - 12, a, 2, 0.22, 2.35, 'rain', {});
      }
      if (e.dir > 0 ? e.x >= e.tx : e.x <= e.tx) { e.x = e.tx; e.state = 'act'; e.t2 = 0; }
    } else if (e.state === 'act') {
      e.t2++;
      if (e.t2 >= 16 && (e.t2 - 16) % 56 === 0) {
        const a = playerAngle(e.x, e.y - 8);
        fanBullets(e.x, e.y - 14, a, 6, 0.8, 2.15, 'rain', {});
        fanBullets(e.x, e.y - 14, a, 2, 0.3, 2.95, 'spark', {});
      }
      if (e.t2 >= e.holdT) e.state = 'leave';
    } else {
      e.x += e.dir * 1.9;
      if (e.x < -46 || e.x > W + 46) e.gone = true;
    }
  },

  semaphore: function (e) {
    if (e.state === 'enter') {
      e.y += 2.2;
      if (e.y >= e.ty) { e.y = e.ty; e.state = 'act'; e.t2 = 0; e.angle = e.armBase; }
    } else if (e.state === 'act') {
      e.t2++;
      e.angle = e.armBase + Math.sin(e.t2 * 0.04) * e.sweep;
      if (e.t2 % 18 === 9) {
        fanBullets(e.x, e.y + 6, e.angle, 3, 0.42, 2.5, 'spark', {});
      }
      if (e.t2 % 32 === 22) {
        const a = playerAngle(e.x, e.y + 4);
        fanBullets(e.x, e.y + 6, a, 4, 0.4, 3.0, 'spark', {});
      }
      if (e.t2 % 48 === 32) {
        ringBullets(e.x, e.y, 16, 1.9, 'tick', e.t2 * 0.02, {}, 0, 0);
      }
      if (e.t2 >= e.holdT) e.state = 'leave';
    } else {
      e.y -= 2.3;
      if (e.y < -56) e.gone = true;
    }
  },

  clock: function (e) {
    if (e.state === 'enter') {
      e.y += 2.2;
      if (e.y >= e.ty) { e.y = e.ty; e.state = 'act'; e.t2 = 0; }
    } else if (e.state === 'act') {
      e.t2++;
      e.angle += e.spinDir * 0.056;
      if (e.t2 % 4 === 0) {
        shootBullet(e.x, e.y, e.angle, 2.05, 'tick', {});
        shootBullet(e.x, e.y, e.angle + Math.PI, 2.05, 'tick', {});
      }
      if (e.t2 % 64 === 40) {
        ringBullets(e.x, e.y, 16, 1.85, 'gear', e.t2 * 0.017, {}, 16, 2);
      }
      if (e.t2 % 40 === 20) {
        const a = playerAngle(e.x, e.y + 2);
        fanBullets(e.x, e.y + 2, a, 4, 0.32, 2.95, 'spark', {});
      }
      if (e.t2 >= e.holdT) e.state = 'leave';
    } else {
      e.y -= 2.2;
      if (e.y < -58) e.gone = true;
    }
  },

  luggage: function (e) {
    e.x += e.dir * 1.95;
    if (e.ringFlash > 0) e.ringFlash--;
    if (e.x > -20 && e.x < W + 20 && e.t > 24 && (e.t - 24) % 38 === 0) {
      const off = e.ringIdx * 0.52 + e.dir * 0.2;
      e.ringIdx++;
      ringBullets(e.x, e.y, 14, 2.3, 'bubble', off, {}, 14, 2); // 12 bullets, 60° safe gap
      e.ringFlash = 8;
    }
    if (e.x > -10 && e.x < W + 10 && e.t > 30 && (e.t - 30) % 68 === 0) {
      const a = playerAngle(e.x, e.y);
      fanBullets(e.x, e.y, a, 4, 0.36, 2.7, 'spark', {});
    }
    if (e.x < -64 || e.x > W + 64) e.gone = true;
  },

  gate: function (e) {
    if (e.state === 'enter') {
      e.y += 2.3;
      if (e.y >= e.ty) { e.y = e.ty; e.state = 'act'; e.t2 = 0; e.colT = 0; }
    } else if (e.state === 'act') {
      e.t2++; e.colT++;
      const cyc = e.colT % 86;
      if (cyc < 56 && cyc % 5 === 0) {
        shootBullet(e.x, e.y + 12, Math.PI / 2, 3.05, 'ticket', {});
      }
      if (e.t2 % 86 === 50) {
        fanBullets(e.x, e.y + 12, playerAngle(e.x, e.y + 8), 4, 0.46, 2.65, 'ticket', {});
      }
      if (e.t2 % 126 === 86) {
        ringBullets(e.x, e.y + 4, 14, 1.85, 'ticket', e.t2 * 0.01, {}, 14, 2);
      }
      if (e.t2 >= e.holdT) e.state = 'leave';
    } else {
      e.y -= 2.3;
      if (e.y < -56) e.gone = true;
    }
  },

  cloud: function (e) {
    e.x += e.dir * e.speed;
    if (e.x > -46 && e.x < W + 46) {
      if (e.t % 5 === 0) {
        const px = e.x + rng.range(-54, 54);
        shootBullet(px, e.y + 24, Math.PI / 2 + (rng.next() - 0.5) * 0.2, 2.45 + rng.next() * 0.6, 'rain', {});
      }
    }
    if (e.x < -74 || e.x > W + 74) e.gone = true;
  },

  crane: function (e) {
    e.theta += e.omega;
    e.x = 240 + 264 * Math.cos(e.theta);
    e.y = 262 + 105 * Math.sin(e.theta);
    e.vx = -264 * Math.sin(e.theta) * e.omega;
    e.vy = 105 * Math.cos(e.theta) * e.omega;
    if (e.t > 6 && (e.t - 6) % 8 === 0 && e.x > -12 && e.x < W + 12) {
      const dir = ((e.t / 12) | 0) % 2 === 0 ? 1 : -1;
      shootBullet(e.x, e.y, playerAngle(e.x, e.y), 2.35, 'spark', { angVel: 0.0095 * dir });
    }
    if (e.t > 20 && (e.t - 20) % 72 === 0 && e.x > -8 && e.x < W + 8) {
      ringBullets(e.x, e.y, 16, 1.95, 'drop', e.t * 0.01, {}, 16, 2);
    }
    if (e.theta >= e.endTheta) e.gone = true;
  },

  teto: function (e) {
    if (e.state === 'enter') {
      e.y += 2.0;
      if (e.y >= e.ty) { e.y = e.ty; e.state = 'act'; e.t2 = 0; e.angle = 0; }
    } else if (e.state === 'act') {
      e.t2++;
      let desiredX = 240;
      if (e.t2 >= 190 && e.t2 < 340) desiredX = 240 + Math.sin((e.t2 - 190) * 0.032) * 115;
      else if (e.t2 >= 340) desiredX = 240 + Math.sin((e.t2 - 340) * 0.021) * 65;
      e.x += clamp(desiredX - e.x, -2.3, 2.3);
      e.y = e.ty + Math.sin(e.t2 * 0.05) * 10;
      e.angle += 0.062;
      if (e.t2 < 190) {
        if (e.t2 % 2 === 0) {
          shootBullet(e.x, e.y, e.angle, 2.1, 'ticket', {});
          shootBullet(e.x, e.y, e.angle + Math.PI, 2.05, 'ticket', {});
        }
        if (e.t2 % 20 === 15) enemyFanAtPlayer(e, 4, 0.5, 2.8, 'spark', 8);
      } else if (e.t2 < 340) {
        if (e.t2 % 22 === 11) enemyFanAtPlayer(e, 7, 0.82, 2.5, 'ticket', 8);
        if (e.t2 % 44 === 38) ringBullets(e.x, e.y, 16, 1.95, 'tick', e.t2 * 0.02, {}, 16, 2);
      } else {
        if (e.t2 % 4 === 0) {
          shootBullet(e.x, e.y, e.angle, 2.2, 'ticket', {});
          shootBullet(e.x, e.y, e.angle + Math.PI, 2.15, 'ticket', {});
        }
        if (e.t2 % 16 === 6) enemyFanAtPlayer(e, 5, 0.62, 2.95, 'spark', 8);
      }
      if (e.t2 >= e.holdT) e.state = 'leave';
    } else {
      e.y -= 2.4;
      if (e.y < -66) e.gone = true;
    }
  },
};

function updateEnemies() {
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    if (e.dead) { entities.splice(i, 1); continue; }
    e.t++; e.anim++;
    if (e.hitFlash > 0) e.hitFlash--;
    const fn = ENEMY_UPDATES[e.kind];
    if (fn) fn(e);
    if (e.gone) { entities.splice(i, 1); continue; }
    if (e.hp <= 0) { killEnemy(e); entities.splice(i, 1); continue; }
  }
}

// --- enemy factory shorthands (each starts just beyond a screen edge) ---
function spawnPigeon(dir, baseY) {
  return spawnEnemy('pigeon', dir > 0 ? -36 : W + 36, baseY, {
    dir: dir, baseY: baseY, amp: rngRange(14, 34), freq: rngRange(0.035, 0.06),
    phase: rngRange(0, TAU), speed: 1.85, fireEvery: 58, fireOffset: 20,
    hp: 16, hitR: 13, score: 200, r: 12,
  });
}
function spawnPassenger(dir, ty, tx, holdT) {
  return spawnEnemy('passenger', dir > 0 ? -34 : W + 34, ty, {
    dir: dir, ty: ty, tx: tx, holdT: holdT || 240, speed: 1.6,
    hp: 36, hitR: 15, score: 300, r: 14, state: 'enter',
  });
}
function spawnSemaphore(tx, ty, armBase, sweep, holdT) {
  return spawnEnemy('semaphore', tx, -46, {
    ty: ty, tx: tx, armBase: armBase, sweep: sweep, holdT: holdT || 420,
    hp: 78, hitR: 18, score: 450, r: 14, state: 'enter',
  });
}
function spawnClock(tx, ty, spinDir, holdT) {
  return spawnEnemy('clock', tx, -46, {
    ty: ty, tx: tx, spinDir: spinDir, holdT: holdT || 380,
    hp: 92, hitR: 23, score: 520, r: 20, state: 'enter',
  });
}
function spawnLuggage(dir, ty) {
  return spawnEnemy('luggage', dir > 0 ? -40 : W + 40, ty, {
    dir: dir, ty: ty, hp: 62, hitR: 20, score: 380, r: 18, state: 'leave', ringIdx: 0,
  });
}
function spawnGate(tx, ty, holdT) {
  return spawnEnemy('gate', tx, -46, {
    ty: ty, tx: tx, holdT: holdT || 350, hp: 84, hitR: 19, score: 480, r: 16, state: 'enter',
  });
}
function spawnCloud(dir, ty) {
  return spawnEnemy('cloud', dir > 0 ? -56 : W + 56, ty, {
    dir: dir, ty: ty, speed: 0.95, hp: 88, hitR: 32, score: 460, r: 26, state: 'leave',
  });
}
function spawnCrane() {
  return spawnEnemy('crane', 504, 262, {
    theta: 0, omega: 0.026, endTheta: TAU, hp: 30, hitR: 14, score: 320, r: 11,
    state: 'leave',
  });
}
function spawnTeto(holdT, hp) {
  return spawnEnemy('teto', 240, -46, {
    ty: 150, tx: 240, holdT: holdT || 500, hp: hp || 420, hitR: 30, score: 3000, r: 24, state: 'enter',
  });
}

function warnTrain(y, dir, delay) {
  trainWarns.push({ y: y, dir: dir, t: delay || 36, maxT: delay || 36 });
}
function updateTrainWarnings() {
  for (let i = trainWarns.length - 1; i >= 0; i--) {
    const w = trainWarns[i];
    w.t--;
    if (w.t <= 0) {
      shootBullet(w.dir > 0 ? -66 : W + 66, w.y, w.dir > 0 ? 0 : Math.PI, 5.2, 'train', {});
      sfx('train');
      addBurst(w.dir > 0 ? 6 : W - 6, w.y, COL.warm, 8, 2.0, 2, 18);
      trainWarns.splice(i, 1);
    }
  }
}

// --- the 10 platform waves (each exactly 720 ticks = 12 s) ---
const WAVE_NAMES = [
  'Five O\'Clock Pigeons', 'Waiting Passengers', 'Semaphore Maintenance', 'Luggage Claim',
  'Ticket Gate Gauntlet', 'Clock Tower Pinwheel', 'Passing Rain Shower', 'Paper Crane Wish',
  'Rush Hour Crossing', 'Stationmaster\'s Aide',
];
const WAVES = [
  // 1 — gentle intro: pigeon flocks sweeping in from both sides with 3-drop fans
  { update: function (t) {
      if (t === 0) { spawnPigeon(1, 150); spawnPigeon(1, 230); spawnPigeon(-1, 200); spawnPigeon(-1, 290); }
      if (t === 130) { spawnPigeon(1, 190); spawnPigeon(-1, 160); spawnPigeon(-1, 320); }
      if (t === 260) { spawnPigeon(1, 260); spawnPigeon(1, 140); spawnPigeon(-1, 230); }
      if (t === 390) { spawnPigeon(1, 210); spawnPigeon(-1, 180); spawnPigeon(-1, 280); spawnPigeon(1, 300); }
    } },
  // 2 — passengers walk in, stop, fire aimed umbrellas, then walk off the far side
  { update: function (t) {
      if (t === 0) { spawnPassenger(1, 240, 140, 230); spawnPassenger(-1, 310, 340, 230); }
      if (t === 35) { spawnPassenger(1, 350, 170, 230); spawnPassenger(-1, 200, 310, 230); }
      if (t === 80) { spawnPassenger(1, 290, 130, 230); spawnPassenger(-1, 360, 350, 230); }
      if (t === 125) { spawnPassenger(1, 215, 155, 230); spawnPassenger(-1, 275, 325, 230); }
    } },
  // 3 — two signal semaphores swing armed fans; pigeons harass the edges
  { update: function (t) {
      if (t === 0) spawnSemaphore(110, 132, 1.45, 1.0, 350);
      if (t === 40) spawnSemaphore(240, 120, 1.57, 1.0, 350);
      if (t === 80) spawnSemaphore(370, 136, 1.75, 1.0, 350);
      if (t === 90) spawnPigeon(1, 180);
      if (t === 170) spawnPigeon(-1, 240);
      if (t === 250) spawnPigeon(1, 280);
      if (t === 330) spawnPigeon(-1, 200);
      if (t === 400) spawnPigeon(1, 230);
    } },
  // 4 — luggage carts roll across two lanes, each pulsing a ring with a safe gap
  { update: function (t) {
      if (t === 0) spawnLuggage(1, 370);
      if (t === 90) spawnLuggage(-1, 445);
      if (t === 180) spawnLuggage(1, 400);
      if (t === 275) spawnLuggage(-1, 360);
      if (t === 365) spawnLuggage(1, 450);
      if (t === 130) spawnPigeon(1, 180);
      if (t === 260) spawnPigeon(-1, 230);
      if (t === 390) spawnPigeon(1, 200);
    } },
  // 5 — three ticket gates stamp descending ticket columns with timed gaps
  { update: function (t) {
      if (t === 0) spawnGate(90, 86, 380);
      if (t === 50) spawnGate(240, 86, 380);
      if (t === 100) spawnGate(390, 86, 380);
      if (t === 250) spawnGate(165, 96, 320);
      if (t === 140) spawnPigeon(1, 170);
      if (t === 230) spawnPigeon(-1, 250);
      if (t === 330) spawnPigeon(1, 210);
      if (t === 400) spawnPigeon(-1, 170);
    } },
  // 6 — two pairs of station clocks spin counter-rotating 2-arm spirals
  { update: function (t) {
      if (t === 0) { spawnClock(150, 148, 1, 380); spawnClock(330, 148, -1, 380); }
      if (t === 160) { spawnClock(110, 118, 1, 380); spawnClock(370, 118, -1, 380); }
      if (t === 180) spawnPigeon(1, 190);
      if (t === 300) spawnPigeon(-1, 240);
      if (t === 380) spawnPigeon(1, 260);
    } },
  // 7 — rain clouds drift across dropping wide scatter; passengers add aimed shots
  { update: function (t) {
      if (t === 0) spawnCloud(1, 104);
      if (t === 20) spawnCloud(-1, 150);
      if (t === 70) spawnCloud(1, 128);
      if (t === 150) { spawnPassenger(1, 250, 150, 190); spawnPassenger(-1, 370, 330, 190); }
    } },
  // 8 — paper cranes orbit on a wide ellipse firing slowly curving wind sparks
  { update: function (t) {
      if (t === 0) spawnCrane();
      if (t === 55) spawnCrane();
      if (t === 120) spawnCrane();
      if (t === 185) spawnCrane();
      if (t === 255) spawnCrane();
      if (t === 330) spawnCrane();
      if (t === 395) spawnCrane();
      if (t === 425) spawnCrane();
      if (t === 80) spawnPigeon(1, 170);
      if (t === 180) spawnPigeon(-1, 210);
      if (t === 280) spawnPigeon(1, 240);
      if (t === 380) spawnPigeon(-1, 190);
      if (t === 400) spawnPigeon(1, 220);
      if (t === 60) { spawnPassenger(1, 250, 140, 160); spawnPassenger(-1, 370, 340, 160); }
      if (t === 220) { spawnPassenger(1, 280, 165, 150); spawnPassenger(-1, 350, 315, 150); }
    } },
  // 9 — Rush Hour: telegraphed trains sweep the lower lanes while lamps and a gate press
  { update: function (t) {
      if (t === 10) { warnTrain(470, 1, 36); warnTrain(555, -1, 36); }
      if (t === 185) { warnTrain(470, -1, 36); warnTrain(555, 1, 36); }
      if (t === 360) { warnTrain(485, 1, 36); warnTrain(560, -1, 36); }
      if (t === 500) { warnTrain(480, -1, 36); warnTrain(555, 1, 36); }
      if (t === 0) spawnSemaphore(96, 112, 1.4, 0.85, 390);
      if (t === 90) spawnSemaphore(384, 118, 1.75, 0.85, 350);
      if (t === 110) spawnGate(360, 88, 290);
      if (t === 250) spawnGate(110, 92, 260);
      if (t === 70) spawnPigeon(1, 180);
      if (t === 170) spawnPigeon(-1, 220);
      if (t === 280) spawnPigeon(1, 250);
      if (t === 380) spawnPigeon(-1, 190);
      if (t === 410) spawnPigeon(1, 220);
    } },
  // 10 — Stationmaster's Aide Kasane Teto: drill spiral, fan waltz, mixed finale
  { update: function (t) {
      if (t === 0) spawnTeto(520, 480);
      if (t === 60) { spawnPigeon(1, 170); spawnPigeon(-1, 210); }
      if (t === 150) { spawnPigeon(1, 250); spawnPigeon(-1, 180); }
      if (t === 240) { spawnPigeon(1, 200); spawnPigeon(-1, 280); }
      if (t === 330) { spawnPigeon(1, 230); spawnPigeon(-1, 170); }
      if (t === 410) { spawnPigeon(1, 190); spawnPigeon(-1, 240); }
    } },
];

function initStage() {
  enemySeq = 0;
  G.wave = 0;
  G.waveT = 0;
  trainWarns = [];
}
