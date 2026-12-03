
// ============================================================================
//  ENEMIES
// ============================================================================
const enemies = [];

function spawnEnemy(o) {
  const e = {
    x: o.x, y: o.y, r: o.r || 17, hp: o.hp || 40, maxHp: o.hp || 40,
    tex: o.tex, sc: o.sc || 0.62, t: 0, flash: 0,
    path: o.path, fire: o.fire, ttl: o.ttl || 0, leave: o.leave || null,
    leaving: false, fvx: 0, fvy: 0, rot: 0, spin: o.spin || 0,
  };
  enemies.push(e);
  return e;
}

function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.t++;
    if (e.flash > 0) e.flash--;
    if (e.ttl && e.t >= e.ttl && !e.leaving) {
      e.leaving = true;
      const lv = e.leave || { x: (e.x < W / 2 ? -1 : 1) * 3.0, y: -2.6 };
      e.fvx = lv.x; e.fvy = lv.y;
    }
    if (e.leaving) {
      e.x += e.fvx; e.y += e.fvy;
    } else {
      if (e.path) { const p = e.path(e.t); e.x = p.x; e.y = p.y; }
      if (e.fire) e.fire(e, e.t);
    }
    if (e.spin) e.rot += e.spin;
    if (e.hp <= 0) { killEnemy(e, i); continue; }
    if (e.x < -90 || e.x > W + 90 || e.y < -110 || e.y > H + 90) { enemies.splice(i, 1); continue; }
    const dx = e.x - player.x, dy = e.y - player.y;
    if (dx * dx + dy * dy < (e.r * 0.72 + player.hitbox) ** 2) playerHit();
  }
}

function killEnemy(e, idx) {
  petalsFx(e.x, e.y, 14, 3.6, e.tex === 'enemy_lantern' ? '#f0a86a' : PINK);
  shockwave(e.x, e.y, 6, 34, '#ffffff', 14);
  addShake(3);
  sfxPop();
  enemies.splice(idx, 1);
}

function hitEnemy(e, dmg, sx, sy) {
  e.hp -= dmg;
  e.flash = 3;
  if (rng.next() < 0.5) {
    fx.push({ x: sx, y: sy, vx: rng.range(-0.5, 0.5), vy: rng.range(-1.6, -0.4), col: '#ffe9b8', life: 8, max: 8, sz: 1.6, kind: 'dot' });
  }
}

// ============================================================================
//  STAGE WAVES
// ============================================================================
let waveIndex = -1;
let waveName = '';
const STAGE_END = 6900;

const ease = (t, dur, a, b) => a + (b - a) * easeOut(clamp(t / dur, 0, 1));

function aimed(e, off) { return angTo(e.x, e.y, player.x, player.y) + (off || 0); }

// --- 1 ---
function wLanternVigil(T) {
  if (T === 0) {
    for (let i = 0; i < 4; i++) {
      const bx = 96 + i * 96;
      spawnEnemy({
        x: bx, y: -46, hp: 46, tex: 'enemy_lantern', r: 17,
        leave: { x: 0, y: -3.4 }, ttl: 300,
        path: t => ({
          x: bx + Math.sin(t * 0.024 + i * 1.3) * 15,
          y: t < 92 ? ease(t, 92, -46, 88 + Math.sin(t * 0.03 + i) * 10)
                    : 88 + Math.sin(t * 0.03 + i) * 10,
        }),
        fire: (e, t) => {
          if (t > 66 && t < 296 && (t + i * 17) % 62 === 0)
            fan(e.x, e.y + 18, 3, aimed(e), 0.40, 1.95, 'petal');
          if (t > 120 && (t + i * 23) % 124 === 0) {
            ring(e.x, e.y, 8, t * 0.05, 1.35, 'coin');
          }
        },
      });
    }
  }
  if (T === 300) {
    for (let i = 0; i < 4; i++) {
      const bx = 46 + i * 129;
      spawnEnemy({
        x: bx, y: -46, hp: 46, tex: 'enemy_lantern', r: 17,
        leave: { x: 0, y: -3.2 }, ttl: 210,
        path: t => ({
          x: bx + Math.cos(t * 0.026 + i) * 20,
          y: ease(t, 84, -46, 152 + (i % 2) * 26),
        }),
        fire: (e, t) => {
          if (t > 58 && (t + i * 13) % 70 === 0)
            fan(e.x, e.y + 18, 5, aimed(e), 0.66, 1.85, 'petal');
        },
      });
    }
  }
}

// --- 2 ---
function wFoxfire(T) {
  const cross = (i, sx, dir, y0, start) => {
    if (T !== start) return;
    spawnEnemy({
      x: sx, y: y0, hp: 58, tex: 'enemy_kitsune', r: 18,
      path: t => ({ x: sx + dir * 2.4 * t, y: y0 + Math.sin(t * 0.02 + i) * 18 + 0.12 * t }),
      fire: (e, t) => {
        if (t % 62 === 0) fan(e.x, e.y + 12, 3, Math.PI / 2 + Math.sin(t * 0.01) * 0.5, 0.5, 2.15, 'petal');
        if (t % 124 === 62) ES(e.x, e.y + 12, aimed(e), 3.2, 'coin');
      },
    });
  };
  for (let i = 0; i < 4; i++) cross(i, -36, 1, 62 + i * 58, i * 24);
  for (let i = 0; i < 4; i++) cross(i + 4, 516, -1, 62 + i * 58, 150 + i * 24);
  for (let k = 0; k < 2; k++) {
    if (T === 404 + k * 62) {
      const cx = 170 + k * 140;
      spawnEnemy({
        x: cx, y: -50, hp: 150, tex: 'enemy_kitsune', r: 20, sc: 0.86,
        ttl: 210, leave: { x: (k ? 1 : -1) * 2.4, y: -2.2 },
        path: t => ({ x: cx + Math.sin(t * 0.02) * 26, y: ease(t, 110, -50, 168) }),
        fire: (e, t) => {
          if (t > 120 && (t - 120) % 66 === 0) ring(e.x, e.y, 12, t * 0.04 + k, 1.7, 'petal');
          if (t > 120 && (t - 140) % 66 === 0) ES(e.x, e.y, aimed(e), 3.4, 'shard');
        },
      });
    }
  }
}

// --- 3 ---
function wDove(T) {
  for (let i = 0; i < 5; i++) {
    const t0 = i * 26;
    if (T === t0) {
      spawnEnemy({
        x: -28, y: 52 + i * 22, hp: 40, tex: 'enemy_dove', r: 16, sc: 0.72,
        path: t => ({ x: -28 + 3.0 * t, y: 52 + i * 22 + Math.sin(t * 0.062 + i) * 44 + 0.3 * t }),
        fire: (e, t) => {
          if (t % 84 === 40) ring(e.x, e.y, 8, t * 0.03 + i, 1.5, 'petal');
          if (t % 180 === 20) ES(e.x, e.y, aimed(e), 2.4, 'blossom');
        },
      });
    }
  }
  if (T === 470) {
    for (let i = 0; i < 3; i++) {
      const sx = 130 + i * 110;
      spawnEnemy({
        x: sx, y: -34, hp: 42, tex: 'enemy_dove', r: 16, sc: 0.72,
        path: t => ({ x: sx + Math.sin(t * 0.052 + i * 2) * 66, y: -34 + 3.2 * t }),
        fire: (e, t) => { if (t % 66 === 30) ring(e.x, e.y, 8, -t * 0.03, 1.55, 'petal'); },
      });
    }
  }
  for (let i = 0; i < 5; i++) {
    const t0 = 90 + i * 26;
    if (T === t0) {
      spawnEnemy({
        x: 508, y: 180 - i * 22, hp: 40, tex: 'enemy_dove', r: 16, sc: 0.72,
        path: t => ({ x: 508 - 3.0 * t, y: 180 - i * 22 + Math.sin(t * 0.062 + i + 2) * 44 - 0.3 * t }),
        fire: (e, t) => {
          if (t % 84 === 40) ring(e.x, e.y, 8, -t * 0.03 + i, 1.5, 'petal');
          if (t % 180 === 20) ES(e.x, e.y, aimed(e), 2.4, 'blossom');
        },
      });
    }
  }
}

// --- 4 ---
function wScreen(T) {
  if (T === 0) {
    for (let i = 0; i < 3; i++) {
      const hx = 90 + i * 150;
      spawnEnemy({
        x: hx, y: -40, hp: 120, tex: 'enemy_lantern', r: 19, sc: 0.78,
        ttl: 660, leave: { x: 0, y: -3.2 },
        path: t => ({ x: hx + Math.sin(t * 0.017 + i * 2) * 8, y: ease(t, 100, -40, 58) }),
        fire: null,
      });
    }
  }
  if (T > 110 && T < 640 && T % 44 === 0) {
    const gp = 240 + 152 * Math.sin(T * 0.0165);
    for (const e of enemies) {
      if (e.tex !== 'enemy_lantern' || e.t < 100) continue;
      for (let k = 0; k < 9; k++) {
        const bx = e.x - 88 + k * 22;
        if (Math.abs(bx - gp) < 34) continue;
        ES(bx, e.y + 24, Math.PI / 2 + Math.sin(bx * 0.01) * 0.05, 2.45, 'petal', { spin: 0.03 });
      }
    }
  }
  for (let k = 0; k < 2; k++) {
    if (T === 210 + k * 210) {
      spawnEnemy({
        x: k ? 470 : 10, y: 340, hp: 60, tex: 'enemy_dove', r: 16, sc: 0.72,
        path: t => ({ x: (k ? 470 : 10) + (k ? -2.2 : 2.2) * t, y: 340 + Math.sin(t * 0.05) * 60 }),
        fire: (e, t) => { if (t % 100 === 30) ES(e.x, e.y, aimed(e), 2.1, 'blossom'); },
      });
    }
  }
}

// --- 5 ---
function wCoins(T) {
  if (T % 15 === 0 && T < 640) {
    const row = T / 15;
    const shift = (row % 3) * 36;
    const holes = [rng.int(0, 2), rng.int(4, 6)];
    for (let i = 0; i < 7; i++) {
      if (holes.includes(i)) continue;
      ES(24 + i * 72 + shift, -12, Math.PI / 2, 2.9, 'coin', { spin: 0.06 });
    }
  }
  const lance = (T0, sx, sy, dir) => {
    if (T !== T0) return;
    spawnEnemy({
      x: sx, y: sy, hp: 130, tex: 'enemy_kitsune', r: 19, sc: 0.8,
      ttl: 300, leave: { x: dir * 2.6, y: 0.4 },
      path: t => ({ x: sx + dir * 2.0 * Math.min(t, 90), y: ease(t, 100, sy, 128 + (dir > 0 ? 40 : -34)) }),
      fire: (e, t) => {
        if (t > 100 && (t - 100) % 88 === 0) fan(e.x, e.y, 3, aimed(e), 0.16, 4.6, 'shard');
        if (t > 100 && (t - 130) % 176 === 0) fan(e.x, e.y, 5, Math.PI * (dir > 0 ? 0 : 1), 0.7, 1.7, 'petal');
      },
    });
  };
  lance(40, -36, 150, 1);
  lance(120, -36, 240, 1);
  lance(210, 516, 150, -1);
  lance(290, 516, 240, -1);
}

// --- 6 ---
function wPinwheel(T) {
  if (T === 0) {
    for (let i = 0; i < 2; i++) {
      spawnEnemy({
        x: 240, y: 148, hp: 210, tex: 'enemy_lantern', r: 20, sc: 0.8,
        ttl: 620, leave: { x: i ? 0.6 : -0.6, y: -3.4 },
        path: t => {
          const a = t * 0.019 + i * Math.PI;
          return { x: 240 + Math.cos(a) * 104, y: 148 + Math.sin(a) * 46 };
        },
        fire: (e, t) => {
          if (t % 15 === 0) {
            const dir = i ? -1 : 1;
            const base = t * 0.045 * dir + i * 0.6;
            for (let k = 0; k < 3; k++) ES(e.x, e.y, base + k * TAU / 3, 1.5, 'petal', { spin: dir * 0.05 });
          }
        },
      });
    }
  }
}

// --- 7 ---
function wMarch(T) {
  if (T === 0) {
    for (let i = 0; i < 12; i++) {
      const sx = -26 - i * 36;
      spawnEnemy({
        x: sx, y: 74, hp: 34, tex: 'enemy_lantern', r: 16, sc: 0.6,
        path: t => ({ x: sx + 1.5 * t, y: 74 + Math.sin(t * 0.03 + i * 0.6) * 7 }),
        fire: (e, t) => {
          if (e.x < 10 || e.x > W - 10) return;
          if (t > 20 && (t - i * 7) % 54 === 0) fan(e.x, e.y + 16, 5, Math.PI / 2 + Math.sin(T * 0.01) * 0.35, 0.85, 2.05, 'petal');
          if (i === 6 && t % 168 === 0) ring(e.x, e.y, 12, T * 0.02, 1.6, 'coin');
        },
      });
    }
  }
  if (T === 556) {
    for (let i = 0; i < 5; i++) {
      const sx = 70 + i * 86;
      spawnEnemy({
        x: sx, y: -40, hp: 40, tex: 'enemy_lantern', r: 16, sc: 0.62,
        ttl: 96, leave: { x: 0, y: 4.6 },
        path: t => ({ x: sx + Math.sin(t * 0.03 + i) * 6, y: ease(t, 56, -40, 92 + (i % 2) * 26) }),
        fire: (e, t) => { if (t === 64) ring(e.x, e.y, 12, i * 0.32, 1.9, 'coin'); },
      });
    }
  }
  if (T === 260) {
    for (let i = 0; i < 6; i++) {
      const sx = 512 + i * 44;
      spawnEnemy({
        x: sx, y: 148, hp: 34, tex: 'enemy_lantern', r: 16, sc: 0.6,
        path: t => ({ x: sx - 2.0 * t, y: 148 + Math.sin(t * 0.028 + i) * 9 }),
        fire: (e, t) => {
          if (e.x < 10 || e.x > W - 10) return;
          if (t > 20 && (t + i * 9) % 60 === 0) fan(e.x, e.y + 16, 5, Math.PI / 2 - Math.sin(T * 0.009) * 0.35, 0.8, 2.0, 'petal');
        },
      });
    }
  }
}

// --- 8 ---
function wCrossfire(T) {
  const side = (T0, sy, sx, dir) => {
    if (T !== T0) return;
    spawnEnemy({
      x: sx, y: sy, hp: 150, tex: 'enemy_kitsune', r: 19, sc: 0.82,
      ttl: 560, leave: { x: dir * 3.0, y: 0 },
      path: t => ({ x: sx + dir * 1.35 * Math.min(t, 92), y: sy + Math.sin(t * 0.03) * 6 }),
      fire: (e, t) => {
        if (t > 100 && (t - 100) % 76 === 0) fan(e.x, e.y, 3, dir > 0 ? 0 : Math.PI, 0.15, 4.3, 'shard');
        if (t > 100 && (t - 130) % 152 === 0) ES(e.x, e.y, aimed(e), 2.5, 'coin');
      },
    });
  };
  side(0, 206, 20, 1);
  side(40, 330, 20, 1);
  side(110, 206, 460, -1);
  side(150, 330, 460, -1);
  if (T === 0) {
    for (let i = 0; i < 2; i++) {
      const hx = 170 + i * 140;
      spawnEnemy({
        x: hx, y: -40, hp: 130, tex: 'enemy_lantern', r: 19, sc: 0.76,
        ttl: 600, leave: { x: 0, y: -3.4 },
        path: t => ({ x: hx + Math.sin(t * 0.02 + i) * 10, y: ease(t, 90, -40, 50) }),
        fire: null,
      });
    }
  }
  if (T > 100 && T < 620 && T % 40 === 0) {
    const g1 = 120 + 100 * Math.sin(T * 0.019);
    const g2 = 480 - g1;
    for (const e of enemies) {
      if (e.tex !== 'enemy_lantern') continue;
      for (let k = 0; k < 9; k++) {
        const bx = e.x - 84 + k * 21;
        if (Math.abs(bx - g1) < 32 || Math.abs(bx - g2) < 32) continue;
        ES(bx, e.y + 22, Math.PI / 2 + Math.sin(bx * 0.012 + T * 0.01) * 0.06, 2.05, 'petal', { spin: 0.03 });
      }
    }
  }
}

// --- 9 ---
function wPentagon(T) {
  if (T === 0) {
    for (let i = 0; i < 5; i++) {
      spawnEnemy({
        x: 240, y: 180, hp: 150, tex: 'enemy_lantern', r: 19, sc: 0.76,
        ttl: 648, leave: { x: Math.cos(i * TAU / 5) * 1.6, y: -3.2 },
        path: t => {
          const a = i * TAU / 5 + t * 0.012 - Math.PI / 2;
          const rr = 116 + Math.sin(t * 0.02 + i) * 8;
          return { x: 240 + Math.cos(a) * rr, y: 186 + Math.sin(a) * rr * 0.62 };
        },
        fire: (e, t) => {
          if (t > 60 && (t + i * 11) % 58 === 0) {
            const base = t * 0.008 + i * 0.3;
            for (let k = 0; k < 5; k++) ES(e.x, e.y, base + k * TAU / 5, 1.65, 'petal', { spin: 0.04 });
          }
          if (t > 60 && (t + i * 23) % 174 === 0) {
            ring(e.x, e.y, 8, -t * 0.02, 2.35, 'coin');
          }
        },
      });
    }
  }
}

// --- 10 ---
function wFinale(T) {
  if (T <= 40 && T % 10 === 0) {
    const i = T / 10;
    const hx = 96 + i * 57.6;
    spawnEnemy({
      x: hx, y: -40, hp: 160, tex: 'enemy_lantern', r: 19, sc: 0.78,
      ttl: 520, leave: { x: (hx - 240) * 0.006, y: -3.4 },
      path: t => ({ x: hx + Math.sin(t * 0.022 + i) * 12, y: ease(t, 90, -40, 66 + Math.sin(i * 1.4) * 22) }),
      fire: (e, t) => {
        if (t > 90 && (t + i * 21) % 108 === 0) {
          const dir = (i % 2) ? -1 : 1;
          ring(e.x, e.y, 8, t * 0.014 * dir + i * 0.4, 2.25, 'blossom');
          flowerBloom(e.x, e.y, 40, '#f6b3c4');
        }
        if (t > 90 && (t + i * 31) % 132 === 0) fan(e.x, e.y, 3, aimed(e), 0.42, 2.6, 'petal');
      },
    });
  }
  for (let i = 0; i < 4; i++) {
    if (T === 150 + i * 26) {
      spawnEnemy({
        x: i < 2 ? -34 : 514, y: 120 + (i % 2) * 150, hp: 60, tex: 'enemy_kitsune', r: 18,
        path: t => ({ x: (i < 2 ? -34 : 514) + (i < 2 ? 2.3 : -2.3) * t, y: 120 + (i % 2) * 150 + Math.sin(t * 0.02) * 16 }),
        fire: (e, t) => { if (t % 70 === 0) fan(e.x, e.y + 10, 3, aimed(e), 0.45, 2.3, 'petal'); },
      });
    }
  }
  for (let i = 0; i < 4; i++) {
    if (T === 300 + i * 24) {
      spawnEnemy({
        x: i < 2 ? -28 : 508, y: 220 + i * 40, hp: 44, tex: 'enemy_dove', r: 16, sc: 0.7,
        path: t => ({ x: (i < 2 ? -28 : 508) + (i < 2 ? 2.8 : -2.8) * t, y: 220 + i * 40 + Math.sin(t * 0.06 + i) * 36 }),
        fire: (e, t) => { if (t % 124 === 60) ring(e.x, e.y, 6, t * 0.04, 1.7, 'petal'); },
      });
    }
  }
}

const WAVES = [
  { start: 0,     end: 600,  name: 'Lantern Vigil',     tick: wLanternVigil },
  { start: 600,   end: 1260, name: 'Foxfire Procession', tick: wFoxfire },
  { start: 1260,  end: 1920, name: 'Dove Sortie',       tick: wDove },
  { start: 1920,  end: 2640, name: 'Blossom Screen',    tick: wScreen },
  { start: 2640,  end: 3360, name: 'Coin Serenade',     tick: wCoins },
  { start: 3360,  end: 4080, name: 'Pinwheel Verse',    tick: wPinwheel },
  { start: 4080,  end: 4860, name: 'Festival March',    tick: wMarch },
  { start: 4860,  end: 5580, name: 'Crossfire',         tick: wCrossfire },
  { start: 5580,  end: 6300, name: 'Petal Pentagon',    tick: wPentagon },
  { start: 6300,  end: 6900, name: 'Thousand Blossoms', tick: wFinale },
];

function updateStage() {
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const T = stageTime - w.start - 1;
    if (T >= 0 && T < w.end - w.start) {
      if (waveIndex !== i) { waveIndex = i; waveName = w.name; bannerShow(w.name, i + 1, 10); }
      w.tick(T);
    }
  }
  if (stageTime >= STAGE_END) startDialogue();
}
