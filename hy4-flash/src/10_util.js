// ============================================================================
//  BULLETS, BEAMS, PARTICLES
// ============================================================================

// Enemy bullets are small-hitbox / large-sprite so dense patterns stay fair.
function spawnB(x, y, vx, vy, spr, o) {
  o = o || {};
  bullets.push({
    x, y, vx, vy, spr,
    r: o.r != null ? o.r : 3.1,
    ang: o.ang != null ? o.ang : Math.atan2(vy, vx) + Math.PI / 2,
    spin: o.spin || 0,
    t: 0, life: o.life || 0,
    ax: o.ax || 0, ay: o.ay || 0,
    curve: o.curve || 0,
    wave: o.wave || 0, waveAmp: o.waveAmp || 0,
    grazed: false, col: o.col || '#ffffff',
    fn: o.fn || null, layer: o.layer || 0,
    fade: o.fade || 0,
  });
}

function B(x, y, ang, spd, spr, o) {
  return spawnB(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, spr, o);
}

function ring(x, y, n, ang0, spd, spr, o) {
  for (let i = 0; i < n; i++) B(x, y, ang0 + i * Math.PI * 2 / n, spd, spr, o);
}

function fan(x, y, n, ang, spread, spd, spr, o) {
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? ang : ang - spread / 2 + spread * i / (n - 1);
    B(x, y, a, spd, spr, o);
  }
}

function aimedAng(x, y, off) {
  return angTo(x, y, player.x, player.y) + (off || 0);
}

function aimed(x, y, spd, spr, o, off) {
  return B(x, y, aimedAng(x, y, off), spd, spr, o);
}

// A curtain of bullets travelling downwards with a moving safe gap.
// gapX(t) returns the centre of the safe lane; gapW is its half-width.
function curtainRow(y, gapX, gapW, spr, spd, o) {
  const step = 26;
  for (let x = BX0; x <= BX1; x += step) {
    if (Math.abs(x - gapX) < gapW) continue;
    spawnB(x, y, 0, spd, spr, o);
  }
}

// Telegraphed beam. `x` / `y` are the pivot; axis 'v' or 'h'.
function spawnBeam(o) {
  beams.push({
    x: o.x, y: o.y, axis: o.axis || 'v',
    width: o.width || 26, len: o.len || H,
    angle: o.angle || 0,
    warn: o.warn != null ? o.warn : 46,
    active: o.active != null ? o.active : 70,
    fade: o.fade != null ? o.fade : 22,
    t: 0, col: o.col || '#ff5ca8', moving: o.moving || null,
  });
}

function updateBeams() {
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i];
    b.t++;
    if (b.moving) {
      const p = b.moving(b.t);
      if (p) { b.x = p.x; b.y = p.y; }
    }
    const total = b.warn + b.active + b.fade;
    if (b.t > total) beams.splice(i, 1);
  }
}

function beamHitsPlayer(b) {
  if (b.t < b.warn || b.t > b.warn + b.active) return false;
  if (b.axis === 'v') {
    const dx = Math.abs(player.x - b.x);
    return dx < b.width / 2 + player.hitbox && player.y > b.y - b.len && player.y < b.y + b.len;
  }
  const dy = Math.abs(player.y - b.y);
  return dy < b.width / 2 + player.hitbox && player.x > b.x - b.len && player.x < b.x + b.len;
}

// --- PARTICLES -------------------------------------------------------------
function spark(x, y, col, n, spd, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2);
    const s = rng.range(spd * 0.35, spd);
    fx.push({ x, y, vx: Math.cos(a)*s, vy: Math.sin(a)*s, col,
              life: o.life || rng.int(12, 24), max: o.life || 24,
              sz: o.sz || rng.range(1.4, 2.8), kind: o.kind || 'dot', rot: 0, spin: 0 });
  }
}

function shockwave(x, y, r0, r1, col, life) {
  fx.push({ x, y, r0, r1, col, life, max: life, kind: 'wave', vx: 0, vy: 0, sz: 0 });
}

function burst(x, y, col) {
  spark(x, y, col, 16, 3.4, { sz: 2.4 });
  shockwave(x, y, 6, 38, col, 16);
  addShake(3);
}

function addShake(n) { shake = Math.max(shake, n); }

function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    p.life--;
    if (p.life <= 0) { fx.splice(i, 1); continue; }
    if (p.kind === 'wave') continue;
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.96; p.vy *= 0.96;
    if (p.kind === 'star') p.rot += p.spin;
  }
}

function bigText(text, sub, ticks) { banner = { text, sub, t: ticks || 100 }; }
function cardText(text, sub, ticks) { cardBanner = { text, sub, t: ticks || 150 }; }
