// ===========================================================================
//  BULLETS, PLAYER SHOTS, SPARKS
//  Enemy bullets always start at the sprite that fired them and then move on
//  rails: no bullet is ever created on top of the player, and no bullet is
//  deleted mid-air except by a visible "split" flash, a graze-free death
//  shockwave, or leaving the screen.
// ===========================================================================
const BTYPE = {
  doll: { spr: 'bDoll', r: 5.0 },
  dollBig: { spr: 'bDollBig', r: 8.5 },
  rice: { spr: 'bRice', r: 2.8 },
  orb: { spr: 'bOrb', r: 4.0 },
  star: { spr: 'bStar', r: 5.0 },
  note: { spr: 'bNote', r: 4.6 },
  shard: { spr: 'bShard', r: 3.8 },
  ring: { spr: 'bRing', r: 6.6 },
  petal: { spr: 'bPetal', r: 3.6 },
};
// every bullet carries the same little data shape so the pool-free
// swap-pop array stays uniform
function mkBullet(type, x, y, vx, vy) {
  return {
    t: type, x: x, y: y, vx: vx, vy: vy, r: BTYPE[type].r,
    age: 0, life: 0, curve: 0, accel: 1, bounce: 0, hitWall: 0,
    split: null, grazed: false, hold: 0, alpha: 1, big: false,
  };
}
let bulletsSpawned = 0;
function pushBullet(b) {
  if (bullets.length > 2400) return b;   // never happens in practice; safety valve
  bullets.push(b);
  bulletsSpawned++;
  return b;
}
function fire(x, y, ang, speed, type, opt) {
  const b = mkBullet(type, x, y, Math.cos(ang) * speed, Math.sin(ang) * speed);
  if (opt) for (const k in opt) b[k] = opt[k];
  return pushBullet(b);
}
function fireRing(x, y, n, speed, type, opt) {
  const start = (opt && opt.start) || 0;
  for (let i = 0; i < n; i++) fire(x, y, start + i * TAU / n, speed, type, opt);
}
function fireFan(x, y, ang, n, spread, speed, type, opt) {
  for (let i = 0; i < n; i++) {
    const a = ang + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
    fire(x, y, a, speed, type, opt);
  }
}
function aimAt(x, y) { return Math.atan2(player.y - y, player.x - x); }
function fireAimedFan(x, y, n, spread, speed, type, opt) {
  fireFan(x, y, aimAt(x, y), n, spread, speed, type, opt);
}
// a horizontal wall of bullets that falls with a gap the player must reach
function fireCurtain(y, speed, type, gapX, gapW, spacing, opt) {
  for (let x = 16; x <= VIEW_W - 16; x += spacing) {
    if (Math.abs(x - gapX) < gapW / 2) continue;
    fire(x, y, PI / 2, speed, type, opt);
  }
}

function splitBullet(b) {
  const s = b.split;
  for (let i = 0; i < s.n; i++) {
    const a = (s.start || 0) + i * TAU / s.n;
    fire(b.x, b.y, a, s.speed, s.type, { life: s.life || 0 });
  }
  addRing(b.x, b.y, b.r, b.r + 26, 16, PAL.rim);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + 0.3;
    addSpark(b.x, b.y, Math.cos(a) * 1.6, Math.sin(a) * 1.6, PAL.goldL, 14);
  }
}

function removeBullet(i) {
  const last = bullets.length - 1;
  bullets[i] = bullets[last];
  bullets.pop();
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.age++;
    if (b.hold > 0) { b.hold--; continue; }
    if (b.curve) {
      const c = Math.cos(b.curve), s = Math.sin(b.curve);
      const vx = b.vx * c - b.vy * s, vy = b.vx * s + b.vy * c;
      b.vx = vx; b.vy = vy;
    }
    if (b.accel !== 1) { b.vx *= b.accel; b.vy *= b.accel; }
    b.x += b.vx; b.y += b.vy;
    if (b.bounce > 0) {
      const l = 8 + b.r, r2 = VIEW_W - 8 - b.r;
      if (b.x < l) { b.x = l; b.vx = Math.abs(b.vx); b.bounce--; b.hitWall = 8; }
      else if (b.x > r2) { b.x = r2; b.vx = -Math.abs(b.vx); b.bounce--; b.hitWall = 8; }
    }
    if (b.hitWall > 0) b.hitWall--;
    if (b.split && b.age === b.split.at) {
      splitBullet(b);
      removeBullet(i);
      continue;
    }
    if (b.life && b.age >= b.life) { removeBullet(i); continue; }
    if (b.x < -46 || b.x > VIEW_W + 46 || b.y < -60 || b.y > VIEW_H + 60) { removeBullet(i); continue; }
  }
}

function renderBullets(g) {
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    const spr = BTYPE[b.t].spr;
    const s = SPR[spr];
    if (!s) continue;
    g.drawImage(s, Math.round(b.x - s.width / 2), Math.round(b.y - s.height / 2));
    // a wall-bounce flash so bouncing bullets stay explainable
    if (b.hitWall > 0) {
      g.fillStyle = css(PAL.cream, b.hitWall / 16);
      g.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 8, 4, 16);
    }
  }
}

// ---- player shots --------------------------------------------------------
function fireShot(x, y, vx, vy, dmg, spr) {
  shots.push({ x: x, y: y, vx: vx, vy: vy, dmg: dmg, spr: spr, r: 5 });
}
function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.x += s.vx; s.y += s.vy;
    if (s.y < -24 || s.y > VIEW_H + 24 || s.x < -20 || s.x > VIEW_W + 20) {
      const last = shots.length - 1; shots[i] = shots[last]; shots.pop();
    }
  }
}
function renderShots(g) {
  for (let i = 0; i < shots.length; i++) drawSpr(g, shots[i].spr, shots[i].x, shots[i].y);
}

// ---- cosmetic particles --------------------------------------------------
function addSpark(x, y, vx, vy, col, life) {
  if (sparks.length > 700) return;
  sparks.push({ x: x, y: y, vx: vx, vy: vy, col: col, life: life, max: life });
}
function burst(x, y, col, n, spd, life) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + 0.37;
    const s = spd * (0.6 + dhash(i * 977 + Math.round(x) * 31 + Math.round(y) * 7) * 0.8);
    addSpark(x, y, Math.cos(a) * s, Math.sin(a) * s, col, life);
  }
}
function addRing(x, y, r0, r1, life, col) {
  if (rings.length > 60) return;
  rings.push({ x: x, y: y, r0: r0, r1: r1, life: life, max: life, col: col });
}
function updateEffects() {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; p.life--;
    if (p.life <= 0) { const l = sparks.length - 1; sparks[i] = sparks[l]; sparks.pop(); }
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life--;
    if (r.life <= 0) { const l = rings.length - 1; rings[i] = rings[l]; rings.pop(); }
  }
}
function renderEffects(g) {
  for (let i = 0; i < sparks.length; i++) {
    const p = sparks[i];
    const a = p.life / p.max;
    g.fillStyle = css(p.col, a * 0.9);
    const sz = a > 0.6 ? 2 : 1;
    g.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
  }
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const k = 1 - r.life / r.max;
    const rad = lerp(r.r0, r.r1, k);
    const n = Math.max(8, Math.round(rad * 0.5));
    g.fillStyle = css(r.col, (1 - k) * 0.75);
    for (let j = 0; j < n; j++) {
      const a = j * TAU / n;
      g.fillRect(Math.round(r.x + Math.cos(a) * rad), Math.round(r.y + Math.sin(a) * rad), 2, 2);
    }
  }
}
