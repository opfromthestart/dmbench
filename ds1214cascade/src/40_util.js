// ============================================================================
//  LAGTRAIN — shared constants, game meta-state, math, bullets, particles
// ============================================================================
const W = 480, H = 640;
const STAGE_LEN = 7200;     // 10 waves x 720 ticks
const WAVE_LEN = 720;
const BOSS_LEN = 10800;     // attack timeouts sum to exactly 10,800
const MAX_BULLETS = 640;

// Boss attack table: exact order Nonspell, Spell, Nonspell, Spell, Nonspell, Spell.
// HP is ~82% (final: 86%) of the damage perfect focused fire would deal over the
// timeout, so a strong player captures early while even an all-capture run keeps
// the level clock above 16,000 ticks; ordinary play ends on the spell-card
// countdown with the level clock reading exactly 18,000 ticks (5:00).
const ATTACKS = [
  { name: 'Platform 5:00',                             spell: false, timeout: 1200, hp: 1050, key: 'ns1' },
  { name: 'Eternity Sign 「Delayed Departure」',         spell: true,  timeout: 2100, hp: 1840, key: 's1'  },
  { name: 'Crossing Gate',                             spell: false, timeout: 1380, hp: 1210, key: 'ns2' },
  { name: 'Rain Sign 「Umbrella Downpour」',             spell: true,  timeout: 2100, hp: 1840, key: 's2'  },
  { name: 'Last Train Rush',                           spell: false, timeout: 1560, hp: 1365, key: 'ns3' },
  { name: 'Lag Sign 「The 5:00 That Never Comes」',      spell: true,  timeout: 2460, hp: 2255, key: 's3'  },
];

// Named palette (must match tools/gen_art.py letters a..z -> PALETTE index 1..26)
const COL = {
  ink: '#0b0e17', navy: '#141b2b', navy2: '#1d2a3f', slate: '#2a3d58', steel: '#3f5c7a',
  fog: '#61809c', mist: '#93a9b8', pale: '#c9d6da', cream: '#f2eee2', warm: '#ffd17a',
  amber: '#ff9f43', rust: '#c76b2c', brown: '#7a3f2b', brown2: '#4a2a22', red: '#d94f5c',
  darkred: '#8c2f3f', pink: '#ff7b8a', teal: '#39c5bb', teal2: '#1f8a8a', teal3: '#12555e',
  cyan: '#8ff2e6', rain: '#6fb7d9', blue: '#3a6ea5', skin: '#f6c9a8', skin2: '#b77b62',
  white: '#ffffff',
};

// Global game meta-state
const G = {
  mode: 'title',        // title | stage | dialogue | boss | clear | gameover
  uiT: 0,               // always-running UI animation clock (paused with P)
  wave: 0,
  waveT: 0,
  bossAtk: 0,
  bossT: 0,
  declareT: 0,
  declareTotal: 0,
  declareInfo: null,
  bossSurvived: false,  // last attack ended by timeout (spell broke) rather than capture
  attacksCleared: 0,
  attacksCaptured: 0,
  score: 0,
  graze: 0,
  deaths: 0,
  bombsUsed: 0,
  hitFlash: 0,
  bombFlash: 0,
  shake: 0,
  clearT: 0,
  overT: 0,
  titleT: 0,
  dialoguePopped: false,
  runTicks: 0,
  prevShoot: false,
  prevX: false,
  prevR: false,
  prevM: false,
  bossNameT: 0,
  attackTickShown: 0,
};

// --- math helpers ---
const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function damp(cur, target, rate) { return cur + (target - cur) * rate; }
function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function approachAngle(cur, target, maxStep) {
  let d = target - cur;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return cur + clamp(d, -maxStep, maxStep);
}
function rngRange(a, b) { return a + rng.next() * (b - a); }
// Aim angle from (x,y) at the player's hitbox, with small rng jitter.
function playerAngle(x, y, jitter) {
  const a = Math.atan2(player.y - y, player.x - x);
  return a + (jitter ? rng.range(-jitter, jitter) : 0);
}

// --- particles (decorative; uses fxRng only) ---
let particles = [];
let floaters = [];
function addParticle(x, y, vx, vy, life, color, size, grav, fade) {
  if (particles.length > 520) return;
  particles.push({ x, y, vx, vy, life, maxLife: life, color, size: size || 2, grav: grav || 0, fade: fade === undefined ? 1 : fade });
}
function addBurst(x, y, color, n, speed, size, life) {
  n = n || 10; speed = speed || 2.2; size = size || 2; life = life || 22;
  for (let i = 0; i < n; i++) {
    const a = fxRng.next() * TAU, s = fxRng.range(speed * 0.3, speed);
    addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, life * fxRng.range(0.6, 1.2), color, size, 0.04, 1);
  }
}
function addRing(x, y, color, n, speed, size, life) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + fxRng.next() * 0.15;
    addParticle(x, y, Math.cos(a) * speed, Math.sin(a) * speed, life || 20, color, size || 2, 0, 1);
  }
}
function addFloater(x, y, text, color, life) {
  floaters.push({ x, y, text, color: color || COL.cream, life: life || 40, maxLife: life || 40 });
}
function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= 0.985; p.vy *= 0.985; p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 0.45; f.life--;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}
function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    const s = p.life < 6 ? 1 : p.size;
    ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
  }
  ctx.globalAlpha = 1;
}

// --- bullets (enemy bullets + hazards) ---
// kind       hit radius  visual
//  drop        3.0      cyan raindrop
//  rain        2.5      fast blue raindrop streak
//  tick        3.0      amber clock dot
//  gear        5.0      amber gear
//  rail        4.0      silver rail segment
//  ticket      3.0      pink ticket
//  spark       2.2      orange spark
//  bubble      4.0      light-blue bubble
//  train       0 (rect) station train hazard (hw 30, hh 7)
const BULLET_DEF = {
  drop:   { r: 3.0 },
  rain:   { r: 2.5 },
  tick:   { r: 3.0 },
  gear:   { r: 5.0 },
  rail:   { r: 4.0 },
  ticket: { r: 3.0 },
  spark:  { r: 2.2 },
  bubble: { r: 4.0 },
  train:  { r: 0, shape: 'rect', hw: 30, hh: 7, margin: 100 },
};

let bulletSeq = 0;
function shootBullet(x, y, angle, speed, kind, opts) {
  if (bullets.length >= MAX_BULLETS) return null;
  opts = opts || {};
  const def = BULLET_DEF[kind] || BULLET_DEF.drop;
  const b = {
    id: ++bulletSeq,
    x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r: opts.r != null ? opts.r : def.r, kind: kind,
    shape: def.shape || 'circle', hw: def.hw || 0, hh: def.hh || 0,
    age: 0, ax: opts.ax || 0, ay: opts.ay || 0, angVel: opts.angVel || 0,
    grazed: false, cleared: false, fade: 0,
    rot: opts.rot || 0, spin: opts.spin || 0,
    margin: opts.margin || (def.margin || 36),
  };
  bullets.push(b);
  return b;
}
// fan of n bullets around `angle`, total spread in radians
function fanBullets(x, y, angle, n, spread, speed, kind, opts) {
  const step = n > 1 ? spread / (n - 1) : 0;
  for (let i = 0; i < n; i++) {
    shootBullet(x, y, angle - spread / 2 + step * i, speed, kind, opts);
  }
}
function ringBullets(x, y, n, speed, kind, offset, opts, skipEvery, skipLen) {
  // optional gap: skipLen consecutive bullets every skipEvery (for readable safe lanes)
  for (let i = 0; i < n; i++) {
    if (skipEvery && skipLen && (i % skipEvery) < skipLen) continue;
    shootBullet(x, y, (offset || 0) + (i / n) * TAU, speed, kind, opts);
  }
}
function clearBullets(byBomb, x, y) {
  for (const b of bullets) {
    if (b.cleared || b.kind === 'train') continue;
    b.cleared = true; b.fade = 0;
    if (byBomb && fxRng.next() < 0.35) {
      addParticle(b.x, b.y, fxRng.range(-1.2, 1.2), fxRng.range(-1.2, 1.2), 16, COL.warm, 2, 0, 1);
    }
  }
}

function bulletHitsPlayer(b) {
  if (b.shape === 'rect') {
    return Math.abs(b.x - player.x) < b.hw + player.hitbox && Math.abs(b.y - player.y) < b.hh + player.hitbox;
  }
  const dx = b.x - player.x, dy = b.y - player.y, rr = b.r + player.hitbox;
  return dx * dx + dy * dy < rr * rr;
}
function bulletGrazesPlayer(b) {
  if (b.shape === 'rect') {
    return Math.abs(b.x - player.x) < b.hw + 14 && Math.abs(b.y - player.y) < b.hh + 14;
  }
  const dx = b.x - player.x, dy = b.y - player.y, rr = b.r + 14;
  return dx * dx + dy * dy < rr * rr;
}

function updateBullets() {
  const vulnerable = (G.mode === 'stage' || G.mode === 'boss') && player.alive !== false;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.age++;
    if (b.cleared) {
      b.fade++;
      if (b.fade > 14) bullets.splice(i, 1);
      continue;
    }
    if (b.angVel) {
      const c = Math.cos(b.angVel), s = Math.sin(b.angVel);
      const nx = b.vx * c - b.vy * s, ny = b.vx * s + b.vy * c;
      b.vx = nx; b.vy = ny;
    }
    b.vx += b.ax; b.vy += b.ay;
    b.x += b.vx; b.y += b.vy;
    b.rot += b.spin;
    const m = b.margin;
    if (b.x < -m || b.x > W + m || b.y < -m || b.y > H + m) { bullets.splice(i, 1); continue; }
    if (vulnerable) {
      if (bulletHitsPlayer(b)) {
        if (player.invuln <= 0) { hitPlayer(); }
      } else if (b.kind !== 'train' && !b.grazed && bulletGrazesPlayer(b)) {
        b.grazed = true; G.graze++; G.score += 30;
        if (fxRng.next() < 0.5) addParticle(player.x + fxRng.range(-8, 8), player.y + fxRng.range(-8, 8), 0, -0.7, 18, COL.pale, 1, 0, 1);
        sfx('graze');
      }
    }
  }
}

// --- player shots ---
let pShots = [];
const PLAYER_SHOT_DMG = 0.8;
function shootPlayerShot(x, y, vx, vy) {
  pShots.push({ x: x, y: y, vx: vx, vy: vy, dmg: PLAYER_SHOT_DMG, age: 0 });
}
function updatePlayerShots() {
  for (let i = pShots.length - 1; i >= 0; i--) {
    const s = pShots[i];
    s.x += s.vx; s.y += s.vy; s.age++;
    if (s.y < -12 || s.x < -12 || s.x > W + 12) { pShots.splice(i, 1); continue; }
    let hit = false;
    // enemies
    for (let j = 0; j < entities.length; j++) {
      const e = entities[j];
      if (e.dead || e.noHit) continue;
      const rr = (e.hitR || 14) + 3;
      if (dist2(s.x, s.y, e.x, e.y) < rr * rr) {
        damageEnemy(e, s.dmg);
        addParticle(s.x, s.y + 4, fxRng.range(-0.5, 0.5), fxRng.range(-1.4, -0.4), 10, COL.pale, 2, 0, 1);
        hit = true; break;
      }
    }
    if (hit) { pShots.splice(i, 1); continue; }
    // boss
    if (G.mode === 'boss' && G.declareT <= 0 && boss.active && boss.invuln <= 0) {
      // body is a little taller than wide: ellipse-ish hit test
      const dx = (s.x - boss.x) / 24, dy = (s.y - (boss.y + 2)) / 28;
      if (dx * dx + dy * dy < 1) {
        damageBoss(s.dmg, s.x, s.y);
        hit = true;
      }
    }
    if (hit) { pShots.splice(i, 1); continue; }
  }
}

// --- floating score/combo text ---
function scoreAdd(n) { G.score += n; }
