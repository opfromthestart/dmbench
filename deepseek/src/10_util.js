
// ============================================================================
//  MATH / FX / BULLET SYSTEM
// ============================================================================
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angTo = (x, y, tx, ty) => Math.atan2(ty - y, tx - x);
const easeOut = t => 1 - (1 - t) * (1 - t);
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const bullets = [];
const shots = [];
const fx = [];
const decor = [];

const BT = {
  petal:   { r: 5.4,  spin: 0.055, rotMode: 'spin', img: 'b_petal' },
  blossom: { r: 9.6,  spin: 0.018, rotMode: 'spin', img: 'b_blossom' },
  coin:    { r: 6.6,  spin: 0.10,  rotMode: 'spin', img: 'b_coin' },
  shard:   { r: 3.6,  spin: 0,     rotMode: 'vel',  img: 'b_shard' },
  fan:     { r: 7.6,  spin: 0.03,  rotMode: 'spin', img: 'b_fan' },
  pearl:   { r: 5.6,  spin: 0,     rotMode: 'none', img: 'b_pearl' },
};

function ES(x, y, ang, spd, tex, o) {
  const t = BT[tex] || BT.petal;
  const b = {
    x, y,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    tex, r: t.r,
    rot: (t.rotMode === 'vel') ? ang : ang,
    spin: t.spin,
    t: 0, hold: 0, acc: 0, maxSpd: 12,
    upd: null, dead: false, glimmer: 0,
  };
  if (o) {
    if (o.r !== undefined) b.r = o.r;
    if (o.spin !== undefined) b.spin = o.spin;
    if (o.hold) b.hold = o.hold;
    if (o.acc) b.acc = o.acc;
    if (o.maxSpd) b.maxSpd = o.maxSpd;
    if (o.upd) b.upd = o.upd;
    if (o.r0) b.r0 = o.r0;
  }
  bullets.push(b);
  return b;
}

function ring(x, y, n, a0, spd, tex, o) {
  for (let i = 0; i < n; i++) ES(x, y, a0 + i * TAU / n, spd, tex, o);
}

function fan(x, y, n, center, spread, spd, tex, o) {
  if (n === 1) { ES(x, y, center, spd, tex, o); return; }
  const step = spread / (n - 1);
  for (let i = 0; i < n; i++) ES(x, y, center - spread / 2 + i * step, spd, tex, o);
}

// --- PARTICLES ---
function spark(x, y, n, col, spd, life) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, TAU), s = rng.range(spd * 0.3, spd);
    fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: life || 26, max: life || 26, sz: rng.range(1.2, 2.8), kind: 'dot' });
  }
}

function petalsFx(x, y, n, spd, col) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, TAU), s = rng.range(spd * 0.25, spd);
    fx.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      col: col || PINK, life: rng.int(24, 46), max: 46, sz: rng.range(2.6, 5.2),
      rot: rng.range(0, TAU), spin: rng.range(-0.16, 0.16), kind: 'petal',
    });
  }
}

function shockwave(x, y, r0, r1, col, life) {
  fx.push({ x, y, r0, r1, col, life: life || 24, max: life || 24, kind: 'wave' });
}

function flowerBloom(x, y, sz, col) {
  fx.push({ x, y, r0: sz * 0.2, r1: sz, col, life: 40, max: 40, kind: 'bloom' });
}

function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    p.life--;
    if (p.x !== undefined && p.kind !== 'wave' && p.kind !== 'bloom') {
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.94; p.vy *= 0.94;
      if (p.kind === 'petal') p.vy += 0.03;
      if (p.rot !== undefined) p.rot += p.spin;
    }
    if (p.life <= 0) fx.splice(i, 1);
  }
}

// --- DECOR: drifting petals behind everything ---
function initDecor() {
  decor.length = 0;
  for (let i = 0; i < 46; i++) {
    decor.push({
      x: rng.range(0, W), y: rng.range(0, H),
      vy: rng.range(0.28, 0.85), vx: rng.range(-0.24, 0.24),
      rot: rng.range(0, TAU), spin: rng.range(-0.02, 0.02),
      sz: rng.range(0.28, 0.6), a: rng.range(0.16, 0.42),
    });
  }
}

function updateDecor() {
  for (const d of decor) {
    d.y += d.vy;
    d.x += d.vx + Math.sin((d.y + d.x) * 0.01) * 0.28;
    d.rot += d.spin;
    if (d.y > H + 12) { d.y = -12; d.x = rng.range(0, W); }
    if (d.x < -12) d.x = W + 12;
    if (d.x > W + 12) d.x = -12;
  }
}

// --- BULLET INTEGRATION ---
function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.t++;
    if (b.hold > 0) { b.hold--; }
    else {
      if (b.acc) {
        const sp = Math.hypot(b.vx, b.vy) || 0.0001;
        const ns = Math.min(b.maxSpd, sp + b.acc);
        b.vx *= ns / sp; b.vy *= ns / sp;
      }
      if (b.upd) b.upd(b);
      b.x += b.vx; b.y += b.vy;
    }
    if (b.spin) b.rot += b.spin;
    if (BT[b.tex] && BT[b.tex].rotMode === 'vel') b.rot = Math.atan2(b.vy, b.vx);
    if (b.x < -46 || b.x > W + 46 || b.y < -70 || b.y > H + 70) { bullets.splice(i, 1); continue; }
    if (b.dead) bullets.splice(i, 1);
  }
}

function dissolveBullets() {
  for (const b of bullets) {
    if (rng.next() < 0.45) {
      fx.push({
        x: b.x, y: b.y, vx: b.vx * 0.12, vy: b.vy * 0.12 - 0.3,
        col: b.tex === 'coin' ? GOLD : b.tex === 'shard' ? '#cfeeff' : PINK,
        life: rng.int(18, 34), max: 34, sz: rng.range(2, 4), rot: rng.range(0, TAU),
        spin: rng.range(-0.14, 0.14), kind: 'petal',
      });
    }
  }
  bullets.length = 0;
}

// --- PLAYER SHOTS ---
function fireShot(x, y, vx, vy, dmg, big) {
  shots.push({ x, y, vx, vy, dmg, r: big ? 7 : 4.5, big: !!big, t: 0 });
}

function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.x += s.vx; s.y += s.vy; s.t++;
    if (s.y < -14 || s.x < -14 || s.x > W + 14) shots.splice(i, 1);
  }
}
