// ============================================================================
//  ENEMIES & TEN STAGE WAVES
// ============================================================================

function spawnEnemy(o) {
  const e = {
    x: o.x, y: o.y, r: o.r || 16, hp: o.hp || 60, maxHp: o.hp || 60,
    tex: o.tex || 'e_note', sc: o.sc || 1, t: 0, flash: 0, i: o.i || 0,
    path: o.path || null, fire: o.fire || null,
    ttl: o.ttl || 0, leave: o.leave || null, leaving: false, fvx: 0, fvy: 0,
    rot: 0, spin: o.spin || 0, immortal: !!o.immortal,
  };
  entities.push(e);
  return e;
}

function updateEnemies() {
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    e.t++;
    if (e.flash > 0) e.flash--;
    if (e.spin) e.rot += e.spin;
    if (e.ttl && e.t >= e.ttl && !e.leaving) {
      e.leaving = true;
      const lv = e.leave || { x: (e.x < W/2 ? -1 : 1) * 2.6, y: -2.6 };
      e.fvx = lv.x; e.fvy = lv.y;
    }
    if (e.leaving) {
      e.x += e.fvx; e.y += e.fvy;
    } else {
      if (e.path) { const p = e.path(e, e.t); if (p) { e.x = p.x; e.y = p.y; } }
      if (e.fire) e.fire(e, e.t);
    }
    if (!e.immortal && e.hp <= 0) { killEnemy(e, i); continue; }
    if (e.x < -110 || e.x > W + 110 || e.y < -130 || e.y > H + 100) { entities.splice(i, 1); continue; }
  }
}

function killEnemy(e, idx) {
  spark(e.x, e.y, e.tex === 'e_candy' ? '#ff8fc4' : '#8ff5e8', 14, 3.2, { sz: 2.4 });
  shockwave(e.x, e.y, 5, 30, '#ffffff', 13);
  addShake(2);
  sfxPop();
  entities.splice(idx, 1);
}

const easeTo = (t, dur, a, b) => a + (b - a) * easeOut(clamp(t / dur, 0, 1));

// --- 1 : gentle aimed notes -------------------------------------------------
function w1(T) {
  if (T === 0) {
    for (let i = 0; i < 3; i++) {
      const bx = 128 + i * 112;
      spawnEnemy({
        x: bx, y: -34, hp: 74, tex: 'e_note', r: 16, i, ttl: 320,
        leave: { x: 0, y: -3.0 },
        path: (e, t) => ({ x: bx + Math.sin(t * 0.019 + i) * 13,
                          y: easeTo(t, 80, -34, 104 + Math.sin(t * 0.025 + i) * 9) }),
        fire: (e, t) => {
          if (t > 60 && t % 66 === 0) aimed(e.x, e.y + 12, 1.65, 'b_note');
          if (t > 150 && t % 132 === 33) fan(e.x, e.y + 12, 3, aimedAng(e.x, e.y), 0.5, 1.55, 'b_note');
        },
      });
    }
  }
  if (T === 316) {
    for (let i = 0; i < 4; i++) {
      const bx = 72 + i * 112;
      spawnEnemy({
        x: bx, y: -34, hp: 74, tex: 'e_note', r: 16, i, ttl: 270,
        leave: { x: 0, y: -3.0 },
        path: (e, t) => ({ x: bx + Math.cos(t * 0.022 + i * 1.7) * 16,
                          y: easeTo(t, 74, -34, 138 + (i % 2) * 20) }),
        fire: (e, t) => {
          if (t > 54 && t % 72 === 0) fan(e.x, e.y + 12, 3, aimedAng(e.x, e.y), 0.62, 1.75, 'b_note');
        },
      });
    }
  }
}

// --- 2 : crossing candy drones ---------------------------------------------
function w2(T) {
  for (let k = 0; k < 3; k++) {
    if (T === k * 26) {
      const y0 = 78 + k * 56;
      spawnEnemy({
        x: -34, y: y0, hp: 84, tex: 'e_candy', r: 17, i: k, ttl: 260,
        leave: { x: 2.8, y: -1.6 },
        path: (e, t) => ({ x: -34 + 2.15 * t, y: y0 + Math.sin(t * 0.031 + k) * 24 }),
        fire: (e, t) => {
          if (t > 44 && t % 54 === 0) fan(e.x, e.y + 14, 3, Math.PI/2 + Math.sin(t*0.014)*0.22, 0.64, 1.85, 'b_candy');
          if (t > 120 && t % 108 === 54) aimed(e.x, e.y, 2.5, 'b_shard');
        },
      });
    }
  }
  for (let k = 0; k < 3; k++) {
    if (T === 186 + k * 26) {
      const y0 = 104 + k * 52;
      spawnEnemy({
        x: W + 34, y: y0, hp: 84, tex: 'e_candy', r: 17, i: k, ttl: 250,
        leave: { x: -2.8, y: -1.6 },
        path: (e, t) => ({ x: W + 34 - 2.2 * t, y: y0 + Math.sin(t * 0.029 + k + 2) * 24 }),
        fire: (e, t) => {
          if (t > 40 && t % 50 === 0) fan(e.x, e.y + 14, 3, Math.PI/2 + Math.sin(t*0.012)*0.2, 0.62, 1.9, 'b_candy');
          if (t > 110 && t % 100 === 50) aimed(e.x, e.y, 2.6, 'b_shard');
        },
      });
    }
  }
  if (T === 404) {
    for (let k = 0; k < 2; k++) {
      const bx = 160 + k * 160;
      spawnEnemy({
        x: bx, y: -40, hp: 180, tex: 'e_candy', r: 22, sc: 1.25, i: k, ttl: 210,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: bx + Math.sin(t * 0.02 + k) * 20, y: easeTo(t, 96, -40, 150) }),
        fire: (e, t) => {
          if (t > 104 && t % 96 === 0) ring(e.x, e.y, 10, t * 0.04 + k, 1.7, 'b_candy');
          if (t > 140 && t % 96 === 48) fan(e.x, e.y + 12, 3, aimedAng(e.x, e.y), 0.5, 2.4, 'b_shard');
        },
      });
    }
  }
}

// --- 3 : hypno eyes ---------------------------------------------------------
function w3(T) {
  const eye = (sx, dir, y0, start, k) => {
    if (T !== start) return;
    spawnEnemy({
      x: sx, y: y0, hp: 96, tex: 'e_eye', r: 17, i: k, ttl: 320,
      leave: { x: dir * 2.6, y: -2.0 },
      path: (e, t) => ({ x: sx + dir * Math.min(t * 2.0, 200), y: y0 + Math.sin(t * 0.023 + k) * 28 }),
      fire: (e, t) => {
        if (t > 34 && t % 52 === 0) fan(e.x, e.y, 3, aimedAng(e.x, e.y), 0.46, 2.05, 'b_eye');
        if (t > 90 && t % 156 === 52) ring(e.x, e.y, 12, t * 0.035 + k, 1.55, 'b_orb');
      },
    });
  };
  eye(-32, 1, 116, 0, 0);
  eye(W+32, -1, 176, 14, 1);
  eye(-32, 1, 208, 170, 2);
  eye(W+32, -1, 84, 184, 3);
  if (T === 330) {
    for (let k = 0; k < 3; k++) {
      const bx = 116 + k * 124;
      spawnEnemy({
        x: bx, y: -38, hp: 110, tex: 'e_eye', r: 18, i: k, ttl: 250,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: bx + Math.sin(t * 0.02 + k) * 18, y: easeTo(t, 84, -38, 112) }),
        fire: (e, t) => {
          if (t > 92 && t % 92 === 0) ring(e.x, e.y, 14, t * 0.03 + k * 0.6, 1.65, 'b_eye');
          if (t > 120 && t % 92 === 46) aimed(e.x, e.y, 2.8, 'b_shard');
        },
      });
    }
  }
}

// --- 4 : clockwork curtain with a moving gap --------------------------------
function w4(T) {
  if (T === 0) {
    for (let k = 0; k < 2; k++) {
      const wx = 128 + k * 224;
      spawnEnemy({
        x: wx, y: 72, hp: 260, tex: 'e_watch', r: 22, sc: 1.05, i: k, immortal: true,
        path: (e, t) => ({ x: wx + Math.sin(t * 0.018 + k * 2) * 16, y: 72 + Math.sin(t * 0.026) * 8 }),
        fire: (e, t) => {
          if (k === 0 && t > 46 && t % 62 === 0) {
            const gap = 240 + 148 * Math.sin(T * 0.013);
            curtainRow(e.y + 28, gap, 62, 'b_orb', 2.15);
          }
          if (t > 70 && t % 96 === 21) aimed(e.x, e.y + 20, 2.6, 'b_shard', null, 0);
          if (k === 1 && t > 110 && t % 96 === 60) ring(e.x, e.y, 8, t * 0.03, 1.55, 'b_ring');
        },
      });
    }
  }
  if (T === 276) {
    for (let k = 0; k < 3; k++) {
      const sx = 108 + k * 132;
      spawnEnemy({
        x: sx, y: -36, hp: 78, tex: 'e_star', r: 15, i: k, ttl: 190,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: sx + Math.sin(t * 0.03 + k) * 22, y: easeTo(t, 70, -36, 128) }),
        fire: (e, t) => { if (t > 82 && t % 56 === 0) fan(e.x, e.y + 10, 3, aimedAng(e.x, e.y), 0.42, 2.35, 'b_star'); },
      });
    }
  }
}

// --- 5 : march of the notes -------------------------------------------------
function w5(T) {
  const march = (start, fromLeft, baseY, count) => {
    if (T !== start) return;
    for (let k = 0; k < count; k++) {
      const dir = fromLeft ? 1 : -1;
      const x0 = fromLeft ? -30 - k * 62 : W + 30 + k * 62;
      const y0 = baseY + (k % 4) * 34;
      spawnEnemy({
        x: x0, y: y0, hp: 70, tex: 'e_note', r: 15, i: k, ttl: 300,
        leave: { x: dir * 2.8, y: -1.8 },
        path: (e, t) => ({ x: x0 + dir * 2.05 * t, y: y0 + Math.sin(t * 0.034 + k) * 11 }),
        fire: (e, t) => {
          if (t > 44 && t % 40 === (k % 3) * 10) B(e.x, e.y + 12, Math.PI/2, 2.05, 'b_note');
          if (t > 140 && t % 160 === 60) fan(e.x, e.y + 10, 3, Math.PI/2, 0.5, 2.2, 'b_orb');
        },
      });
    }
  };
  march(0, true, 66, 4);
  march(150, false, 76, 4);
  march(320, true, 108, 3);
}

// --- 6 : crossfire stage ----------------------------------------------------
function w6(T) {
  const side = (start, fromLeft, k) => {
    if (T !== start) return;
    const dir = fromLeft ? 1 : -1;
    const x0 = fromLeft ? -34 : W + 34;
    const y0 = 80 + k * 42;
    spawnEnemy({
      x: x0, y: y0, hp: 92, tex: fromLeft ? 'e_candy' : 'e_eye', r: 17, i: k, ttl: 280,
      leave: { x: dir * 3.0, y: -1.4 },
      path: (e, t) => ({ x: x0 + dir * Math.min(t * 2.35, 250), y: y0 + Math.sin(t * 0.026 + k) * 20 }),
      fire: (e, t) => {
        if (t > 40 && t % 52 === 0) fan(e.x, e.y + 8, 3, aimedAng(e.x, e.y), 0.48, 2.15, fromLeft ? 'b_candy' : 'b_eye');
        if (t > 110 && t % 150 === 44) aimed(e.x, e.y, 3.0, 'b_shard');
      },
    });
  };
  for (let k = 0; k < 4; k++) side(k * 20, true, k);
  for (let k = 0; k < 4; k++) side(130 + k * 20, false, k);
  if (T === 280) {
    spawnEnemy({
      x: 240, y: -40, hp: 220, tex: 'e_candy', r: 24, sc: 1.3, immortal: true,
      path: (e, t) => ({ x: 240 + Math.sin(t * 0.022) * 30, y: easeTo(t, 90, -40, 124) }),
      fire: (e, t) => {
        if (t > 100 && t % 72 === 0) ring(e.x, e.y, 14, t * 0.037, 1.8, 'b_candy');
        if (t > 130 && t % 72 === 36) fan(e.x, e.y + 14, 5, aimedAng(e.x, e.y), 0.7, 2.25, 'b_star');
      },
    });
  }
}

// --- 7 : spiral carousel ----------------------------------------------------
function w7(T) {
  let spinSign = 1, spd = 1.95;
  if (T === 0) {
    spawnEnemy({
      x: 240, y: 88, hp: 999, tex: 'e_watch', r: 24, sc: 1.2, immortal: true,
      path: (e, t) => ({ x: 240 + Math.sin(t * 0.017) * 22, y: 88 + Math.sin(t * 0.03) * 8 }),
      fire: (e, t) => {
        if (t > 34 && t % 11 === 0) {
          const a = spinSign * t * 0.052;
          for (let arm = 0; arm < 3; arm++) {
            B(e.x, e.y, a + arm * Math.PI*2/3, spd, arm % 2 ? 'b_orb' : 'b_star');
          }
        }
        if (t > 120 && t % 120 === 0) ring(e.x, e.y, 10, t * 0.02, 1.55, 'b_ring');
      },
    });
    for (let k = 0; k < 2; k++) {
      spawnEnemy({
        x: 240 + (k ? 1 : -1) * 96, y: 176, hp: 82, tex: 'e_star', r: 16, i: k, ttl: 340,
        leave: { x: (k ? 1 : -1) * 2.4, y: -2 },
        path: (e, t) => {
          const a = t * 0.021 + k * Math.PI;
          return { x: 240 + Math.cos(a) * 96, y: 148 + Math.sin(a) * 52 };
        },
        fire: (e, t) => { if (t > 60 && t % 40 === 0) aimed(e.x, e.y, 2.6, 'b_bolt'); },
      });
    }
  }
  if (T === 290) {
    // reverse the carousel for the second half of the wave
    for (const e of entities) if (e.immortal && e.tex === 'e_watch') {
      e.fire = (en, t) => {
        if (t > 34 && t % 10 === 0) {
          const a = -t * 0.058;
          for (let arm = 0; arm < 4; arm++) B(en.x, en.y, a + arm * Math.PI/2, 2.15, arm % 2 ? 'b_eye' : 'b_candy');
        }
        if (t % 110 === 0) ring(en.x, en.y, 12, -t * 0.03, 1.7, 'b_ring');
      };
    }
  }
}

// --- 8 : narrow spotlight ---------------------------------------------------
function w8(T) {
  if (T > 20 && T < 440 && (T - 20) % 86 === 0) {
    const bx = 240 + 182 * Math.sin(T * 0.0125);
    spawnBeam({ x: bx, y: 0, axis: 'v', width: 30, len: H,
                warn: 46, active: 42, fade: 22, col: '#6ff0e2',
                moving: t => ({ x: 240 + 182 * Math.sin((T + t) * 0.0125), y: 0 }) });
  }
  if (T === 60 || T === 250) {
    for (let k = 0; k < 2; k++) {
      const sx = 80 + k * 320;
      spawnEnemy({
        x: sx, y: -30, hp: 88, tex: 'e_note', r: 16, i: k, ttl: 240,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: sx + Math.sin(t*0.024 + k) * 24, y: easeTo(t, 70, -30, 118) }),
        fire: (e, t) => { if (t > 78 && t % 56 === 0) fan(e.x, e.y + 12, 3, aimedAng(e.x, e.y), 0.42, 2.2, 'b_note'); },
      });
    }
  }
  if (T === 300 || T === 400) {
    for (let k = 0; k < 2; k++) {
      spawnBeam({ x: 118 + k * 244, y: 0, axis: 'v', width: 26, len: H,
                  warn: 40, active: 40, fade: 18, col: '#ff8ac6' });
    }
  }
}

// --- 9 : candy storm --------------------------------------------------------
function w9(T) {
  if (T === 0) {
    for (let k = 0; k < 2; k++) {
      const sx = 80 + k * 320;
      spawnEnemy({
        x: sx, y: 64, hp: 240, tex: 'e_candy', r: 21, sc: 1.2, i: k, immortal: true,
        path: (e, t) => ({ x: sx + Math.sin(t * 0.023 + k) * 34, y: 64 + Math.sin(t * 0.031) * 12 }),
        fire: (e, t) => {
          if (t > 44 && t % 14 === 0) {
            const a = t * (k ? -0.05 : 0.05);
            B(e.x, e.y, a + k * Math.PI, 2.0, k ? 'b_candy' : 'b_orb');
          }
          if (t > 140 && t % 150 === 0) ring(e.x, e.y, 10, t * 0.03, 1.7, 'b_shard');
        },
      });
    }
  }
  if (T === 120) {
    for (let k = 0; k < 2; k++) {
      const sx = 150 + k * 180;
      spawnEnemy({
        x: sx, y: -36, hp: 104, tex: 'e_eye', r: 17, i: k, ttl: 300,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: sx + Math.sin(t * 0.02 + k*2) * 20, y: easeTo(t, 78, -36, 132) }),
        fire: (e, t) => {
          if (t > 90 && t % 80 === 0) fan(e.x, e.y, 5, aimedAng(e.x, e.y), 0.62, 2.2, 'b_eye');
        },
      });
    }
  }
  if (T === 260) {
    spawnEnemy({
      x: 240, y: 176, hp: 300, tex: 'e_watch', r: 22, sc: 1.1, immortal: true,
      path: (e, t) => ({ x: 240 + Math.sin(t * 0.019) * 28, y: 176 }),
      fire: (e, t) => {
        if (t > 40 && t % 90 === 0) {
          const gap = 240 + 140 * Math.sin(t * 0.016);
          curtainRow(e.y - 18, gap, 62, 'b_orb', 1.95);
        }
      },
    });
  }
}

// --- 10 : the Mesmerizer's prelude -----------------------------------------
function w10(T) {
  if (T === 0) {
    spawnEnemy({
      x: 240, y: 84, hp: 999, tex: 'e_watch', r: 26, sc: 1.35, immortal: true,
      path: (e, t) => ({ x: 240 + Math.sin(t * 0.02) * 34, y: 84 + Math.sin(t * 0.028) * 9 }),
      fire: (e, t) => {
        if (t > 34 && t % 15 === 0) {
          const a = t * 0.045;
          for (let arm = 0; arm < 4; arm++) B(e.x, e.y, a + arm * Math.PI/2, 2.1, arm % 2 ? 'b_candy' : 'b_star');
        }
        if (t > 80 && t % 150 === 0) ring(e.x, e.y, 14, t * 0.025, 1.85, 'b_orb');
        if (t > 140 && t % 200 === 0) {
          const gap = 240 + 150 * Math.sin(t * 0.014);
          curtainRow(e.y + 30, gap, 64, 'b_shard', 2.3);
        }
      },
    });
    for (let k = 0; k < 2; k++) {
      const sx = 60 + k * 360;
      spawnEnemy({
        x: sx, y: 170, hp: 130, tex: 'e_eye', r: 18, i: k, immortal: true,
        path: (e, t) => ({ x: sx + Math.sin(t * 0.024 + k*2) * 30, y: 170 + Math.sin(t * 0.035) * 14 }),
        fire: (e, t) => {
          if (t > 55 && t % 80 === 0) fan(e.x, e.y, 3, aimedAng(e.x, e.y), 0.4, 2.45, 'b_eye');
        },
      });
    }
  }
  if (T === 380) {
    for (let k = 0; k < 3; k++) {
      const sx = 100 + k * 140;
      spawnEnemy({
        x: sx, y: -38, hp: 96, tex: 'e_note', r: 16, i: k, ttl: 250,
        leave: { x: 0, y: -3 },
        path: (e, t) => ({ x: sx + Math.sin(t*0.03 + k) * 24, y: easeTo(t, 68, -38, 150) }),
        fire: (e, t) => { if (t > 74 && t % 68 === 0) fan(e.x, e.y + 10, 3, aimedAng(e.x, e.y), 0.5, 2.3, 'b_note'); },
      });
    }
  }
  if (T === 640) {
    // a final, clearly telegraphed closing curtain before the conversation
    const gap = 240 + 120 * Math.sin(stageTime * 0.02);
    curtainRow(30, gap, 70, 'b_orb', 1.8);
  }
}

const WAVES = [
  { start: 0,    end: 620,  name: 'Spotlight Warmup',      fn: w1 },
  { start: 620,  end: 1240, name: 'Candy Rain',            fn: w2 },
  { start: 1240, end: 1860, name: 'Eye Contact',           fn: w3 },
  { start: 1860, end: 2500, name: 'Clockwork Curtain',     fn: w4 },
  { start: 2500, end: 3120, name: 'March of the Notes',    fn: w5 },
  { start: 3120, end: 3740, name: 'Crossfire Stage',       fn: w6 },
  { start: 3740, end: 4360, name: 'Spiral Carousel',       fn: w7 },
  { start: 4360, end: 4980, name: 'Narrow Spotlight',      fn: w8 },
  { start: 4980, end: 5600, name: 'Candy Storm',           fn: w9 },
  { start: 5600, end: 7200, name: 'Mesmerizer Prelude',     fn: w10 },
];

function updateWaves() {
  let idx = -1;
  for (let i = 0; i < WAVES.length; i++) {
    if (stageTime >= WAVES[i].start && stageTime < WAVES[i].end) { idx = i; break; }
  }
  if (idx >= 0 && idx !== waveIndex) {
    waveIndex = idx;
    waveName = WAVES[idx].name;
    waveTimer = 0;
    // Each wave opens on a clean field so its dodge route is readable, and no
    // immortal emitter from an earlier wave keeps firing into the next one.
    bullets = [];
    beams = [];
    entities = [];
    if ((idx === 5 || idx === 8) && player.lives < 5) {
      player.lives++;
      bigText('EXTEND!', 'A life for the road ahead', 120);
    } else {
      bigText('WAVE ' + (idx + 1), waveName, 92);
    }
    sfxWave();
  }
  if (idx >= 0) {
    WAVES[idx].fn(waveTimer);
    waveTimer++;
  }
}
