// ============================================================================
//  BULLETS, PLAYER SHOTS, PARTICLES (pooled — no per-tick allocation)
// ============================================================================
const MAX_BULLETS = 3200;
const MAX_SHOTS = 220;
const MAX_PARTS = 700;

const BULLET_TYPES = {
  orb: { spr: 'b_orb', r: 4.2, spin: 0 },
  orbBig: { spr: 'b_orb_big', r: 6.6, spin: 0.012 },
  candy: { spr: 'b_candy', r: 4.3, spin: 0.05 },
  star: { spr: 'b_star', r: 4.3, spin: 0.04 },
  card: { spr: 'b_card', r: 3.8, spin: 0.07 },
  note: { spr: 'b_note', r: 4.2, spin: 0 },
  rice: { spr: 'b_rice', r: 2.8, spin: 0, align: true },
  eye: { spr: 'b_eye', r: 5.4, spin: 0.02 },
  heart: { spr: 'b_heart', r: 4.2, spin: 0 },
  spade: { spr: 'b_spade', r: 4.2, spin: 0.03 },
  tv: { spr: 'b_tv', r: 4.4, spin: 0.04 },
  mic: { spr: 'b_mic', r: 4.4, spin: 0.02 },
  confetti: { spr: 'b_confetti', r: 2.2, spin: 0.12 },
  lolli: { spr: 'b_lolli', r: 4.4, spin: 0.03 }
};

let bulletCount = 0;
let bulletCursor = 0;
(function initBulletPool() {
  for (let i = 0; i < MAX_BULLETS; i++) {
    bullets.push({
      on: false, x: 0, y: 0, vx: 0, vy: 0, r: 4, kind: 'orb',
      ang: 0, spd: 0, curve: 0, cc: 1, cs: 0, accel: 0, damp: 1, ux: 0, uy: 0,
      ttl: 1200, age: 0, rot: 0, spin: 0, grazed: false,
      split: null, sprite: null, rotDraw: false
    });
  }
})();
const shots = [];
for (let i = 0; i < MAX_SHOTS; i++) {
  shots.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, dmg: 0, spr: 's_note', t: 0 });
}
const parts = [];
for (let i = 0; i < MAX_PARTS; i++) {
  parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff', type: 0, grav: 0, rot: 0, spin: 0 });
}
let partCursor = 0;

// ---------------------------------------------------------------------------
//  SPAWNERS
// ---------------------------------------------------------------------------
function spawnBullet(x, y, ang, spd, kind, o) {
  const T = BULLET_TYPES[kind] || BULLET_TYPES.orb;
  let b = null;
  for (let k = 0; k < MAX_BULLETS; k++) {
    bulletCursor++;
    if (bulletCursor >= MAX_BULLETS) bulletCursor = 0;
    if (!bullets[bulletCursor].on) { b = bullets[bulletCursor]; break; }
  }
  if (!b) return null;
  b.on = true;
  b.x = x; b.y = y;
  b.kind = kind;
  b.r = (o && o.r) || T.r;
  b.spd = spd;
  b.ang = ang;
  b.vx = Math.cos(ang) * spd;
  b.vy = Math.sin(ang) * spd;
  b.ux = Math.cos(ang); b.uy = Math.sin(ang);
  b.curve = (o && o.curve) || 0;
  b.cc = Math.cos(b.curve); b.cs = Math.sin(b.curve);
  b.accel = (o && o.accel) || 0;
  b.damp = (o && o.damp) || 1;
  b.ttl = (o && o.ttl) || 1500;
  b.age = 0;
  b.grazed = false;
  b.split = (o && o.split) || null;
  b.rot = T.align ? ang + Math.PI / 2 : ((o && o.rot) || 0);
  b.spin = (o && o.spin !== undefined) ? o.spin : T.spin;
  b.rotDraw = b.rot !== 0 || b.spin !== 0;
  bulletCount++;
  return b;
}
function aimAt(x, y) { return Math.atan2(player.y - y, player.x - x); }

function fireRing(x, y, n, spd, kind, o) {
  o = o || {};
  const a0 = o.a0 || 0;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * TAU / n;
    if (o.gaps) {
      let skip = false;
      for (let g = 0; g < o.gaps.length; g++) {
        if (Math.abs(normAngle(a - o.gaps[g][0])) < o.gaps[g][1]) { skip = true; break; }
      }
      if (skip) continue;
    }
    spawnBullet(x, y, a, spd, kind, o);
  }
}
function fireFan(x, y, aim, count, spread, spd, kind, o) {
  o = o || {};
  for (let i = 0; i < count; i++) {
    const a = count === 1 ? aim : aim - spread / 2 + spread * i / (count - 1);
    spawnBullet(x, y, a, spd, kind, o);
  }
}
function fireAimed(x, y, count, spread, spd, kind, o) {
  fireFan(x, y, aimAt(x, y), count, spread, spd, kind, o);
}
function fireString(x, y, aim, count, gap, spd, kind, o) {
  const cx = Math.cos(aim), cy = Math.sin(aim);
  for (let i = 0; i < count; i++) {
    spawnBullet(x + cx * gap * i, y + cy * gap * i, aim, spd, kind, o);
  }
}
function fireLine(x, y, ang, width, count, spd, kind, o) {
  // a horizontal wall: count bullets across [x-width/2, x+width/2] moving along ang
  for (let i = 0; i < count; i++) {
    const px = x - width / 2 + width * i / Math.max(1, count - 1);
    spawnBullet(px, y, ang, spd, kind, o);
  }
}
function spawnShot(x, y, ang, spd, dmg, spr) {
  for (let i = 0; i < MAX_SHOTS; i++) {
    const s = shots[i];
    if (!s.on) {
      s.on = true; s.x = x; s.y = y;
      s.vx = Math.cos(ang) * spd; s.vy = Math.sin(ang) * spd;
      s.dmg = dmg; s.spr = spr; s.t = 0;
      return s;
    }
  }
  return null;
}
let PART_I = 0;
function prand() { PART_I++; return hash(Math.imul(PART_I, 2654435761) + 7919); }
function spawnPart(x, y, vx, vy, life, size, color, type, grav) {
  for (let k = 0; k < MAX_PARTS; k++) {
    partCursor++;
    if (partCursor >= MAX_PARTS) partCursor = 0;
    const p = parts[partCursor];
    if (!p.on) {
      p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.life = life; p.max = life; p.size = size; p.color = color;
      p.type = type || 0; p.grav = grav || 0;
      p.rot = prand() * TAU; p.spin = (prand() - 0.5) * 0.3;
      return p;
    }
  }
  return null;
}
function sparkBurst(x, y, n, color, spd, life, size, grav) {
  for (let i = 0; i < n; i++) {
    const a = prand() * TAU, s = spd * (0.35 + prand() * 0.9);
    spawnPart(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.5 + prand() * 0.7), size || 2, color, 0, grav || 0);
  }
}
function ringBurst(x, y, color, r0, r1, life) {
  const p = spawnPart(x, y, 0, 0, life, r0, color, 2, 0);
  if (p) { p.size = r1; }
}
function confettiBurst(x, y, n) {
  const cols = ['#ffd24a', '#ff7ab8', '#2fd4c8', '#fff6ee', '#ff5a6e', '#9a7cff'];
  for (let i = 0; i < n; i++) {
    const a = prand() * TAU, s = 1 + prand() * 3;
    spawnPart(x, y, Math.cos(a) * s, Math.sin(a) * s - 1, 40 + prand() * 50, 2 + (prand() * 2 | 0), cols[(prand() * cols.length) | 0], 0, 0.05);
  }
}

// ---------------------------------------------------------------------------
//  UPDATE
// ---------------------------------------------------------------------------
function updateBullets() {
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i];
    if (!b.on) continue;
    b.age++;
    if (b.split && b.age === b.split.at) {
      const sp = b.split;
      const a0 = sp.aim ? aimAt(b.x, b.y) + (sp.a0 || 0) : sp.a0;
      for (let k = 0; k < sp.n; k++) {
        spawnBullet(b.x, b.y, a0 + k * TAU / sp.n, sp.spd, sp.kind, sp.o || null);
      }
      sparkBurst(b.x, b.y, 3, sp.color || '#ffb0d8', 1.6, 12, 2);
      b.on = false; bulletCount--;
      continue;
    }
    if (b.curve) {
      const vx = b.vx * b.cc - b.vy * b.cs;
      const vy = b.vx * b.cs + b.vy * b.cc;
      b.vx = vx; b.vy = vy;
      b.ang += b.curve;
    }
    if (b.accel) { b.vx += b.ux * b.accel; b.vy += b.uy * b.accel; }
    if (b.damp !== 1) { b.vx *= b.damp; b.vy *= b.damp; }
    b.x += b.vx; b.y += b.vy;
    if (b.spin) b.rot += b.spin;
    if (b.age > b.ttl || b.x < -48 || b.x > W + 48 || b.y < -76 || b.y > H + 64) {
      b.on = false; bulletCount--;
    }
  }
}
function clearBullets(cx, cy, rad) {
  const r2 = rad * rad;
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i];
    if (!b.on) continue;
    const dx = b.x - cx, dy = b.y - cy;
    if (dx * dx + dy * dy <= r2) {
      b.on = false; bulletCount--;
      if ((i & 3) === 0) spawnPart(b.x, b.y, 0, 0, 14, 2, '#7ff0e4', 1, 0);
    }
  }
}
function clearAllBullets() {
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i];
    if (!b.on) continue;
    b.on = false; bulletCount--;
    if ((i % 5) === 0) spawnPart(b.x, b.y, 0, -0.4, 22, 1.6 + prand() * 1.6, '#ffe89a', 1, 0);
  }
}
function updateShots() {
  for (let i = 0; i < MAX_SHOTS; i++) {
    const s = shots[i];
    if (!s.on) continue;
    s.t++;
    s.x += s.vx; s.y += s.vy;
    if (s.y < -20 || s.x < -10 || s.x > W + 10) { s.on = false; continue; }
    // boss
    if (boss.active && !boss.dead) {
      const dx = s.x - boss.x, dy = s.y - (boss.y + 6);
      if (dx * dx + dy * dy < (boss.r + 6) * (boss.r + 6)) {
        s.on = false;
        hurtBoss(s.dmg);
        spawnPart(s.x, s.y, (prand() - 0.5) * 2, -1 - prand(), 12, 2, '#ffe89a', 1, 0);
        continue;
      }
    }
    // enemies
    for (let j = 0; j < entities.length; j++) {
      const e = entities[j];
      if (e.dead) continue;
      const dx = s.x - e.x, dy = s.y - e.y;
      const rr = e.r + 5;
      if (dx * dx + dy * dy < rr * rr) {
        s.on = false;
        hurtEnemy(e, s.dmg);
        spawnPart(s.x, s.y, (prand() - 0.5) * 2, -1 - prand(), 10, 2, '#ffe89a', 1, 0);
        break;
      }
    }
  }
}
function updateParts() {
  for (let i = 0; i < MAX_PARTS; i++) {
    const p = parts[i];
    if (!p.on) continue;
    p.life--;
    if (p.life <= 0) { p.on = false; continue; }
    p.x += p.vx; p.y += p.vy;
    p.vy += p.grav;
    p.rot += p.spin;
  }
}

// ---------------------------------------------------------------------------
//  RENDER
// ---------------------------------------------------------------------------
function renderShots() {
  for (let i = 0; i < MAX_SHOTS; i++) {
    const s = shots[i];
    if (!s.on) continue;
    const sp = SPR[s.spr];
    if (!sp) continue;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(sp.cv, Math.round(s.x) - sp.ax, Math.round(s.y) - sp.ay);
    ctx.globalAlpha = 1;
  }
}
function renderBullets() {
  ctx.save();
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i];
    if (!b.on) continue;
    const T = BULLET_TYPES[b.kind];
    const sp = SPR[T.spr];
    if (!sp) continue;
    if (b.rotDraw) {
      ctx.save();
      ctx.translate(Math.round(b.x), Math.round(b.y));
      ctx.rotate(b.rot);
      ctx.drawImage(sp.cv, -sp.ax, -sp.ay);
      ctx.restore();
    } else {
      ctx.drawImage(sp.cv, Math.round(b.x) - sp.ax, Math.round(b.y) - sp.ay);
    }
    // pulsing telegraph for bullets that are about to split
    if (b.split && b.split.at - b.age < 18) {
      const ph = (b.age * 0.5) % 1;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(b.age * 0.9);
      ctx.strokeStyle = '#fff6ee';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.round(b.x), Math.round(b.y), sp.ax + 2 + ph * 3, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
function renderParts() {
  for (let i = 0; i < MAX_PARTS; i++) {
    const p = parts[i];
    if (!p.on) continue;
    const k = p.life / p.max;
    ctx.globalAlpha = Math.min(1, k * 1.4);
    if (p.type === 0) {
      ctx.fillStyle = p.color;
      const s = Math.max(1, Math.round(p.size * (0.4 + k * 0.6)));
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    } else if (p.type === 1) {
      drawSpr(ctx, 'sparkle', p.x, p.y, { a: Math.min(1, k * 1.5), s: k > 0.6 ? 1 : 0.5 });
    } else {
      // expanding ring
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = k * 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y), Math.round(p.size * (1 - k) + 4), 0, TAU);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
