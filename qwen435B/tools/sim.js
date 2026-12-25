// Auto-play simulation: a danger-field dodge AI plays the whole stage and
// reports deaths, pacing, peak density and structure. Usage: node sim.js
'use strict';
const { load } = require('./harness.js');

const CELL = 12;
const GW = Math.floor(480 / CELL) + 1;
const GH = Math.floor(640 / CELL) + 1;
let plan = null, planAge = 0;

function dangerAt(g, cx, cy, horizon) {
  let cost = 0;
  for (const b of g.bullets) {
    const dx = b.x - cx, dy = b.y - cy;
    if (dx > 250 || dx < -250 || dy > 250 || dy < -250) continue;
    const vx = b.vx * 3.8, vy = b.vy * 3.8;
    const rx = cx - b.x, ry = cy - b.y;
    const a = vx * vx + vy * vy;
    let t = a > 1e-6 ? -(rx * vx + ry * vy) / a : 0;
    t = Math.max(0, Math.min(horizon, t));
    const d = Math.hypot(rx + vx * t, ry + vy * t);
    if (d < 38) cost += (38 - d) * (38 - d) * 1.4;
  }
  for (const e of g.enemies) {
    const d = Math.hypot(e.x - cx, e.y - cy);
    if (d < 64) cost += (64 - d) * 90;
  }
  if (g.boss.active && g.state === 3) {
    const d = Math.hypot(g.boss.x - cx, g.boss.y - cy);
    if (d < 60) cost += (60 - d) * 130;
  }
  if (cy > 600) cost += (cy - 600) * 26;
  if (cy < 48) cost += (48 - cy) * 26;
  if (cx < 26) cost += (26 - cx) * 26;
  if (cx > 454) cost += (cx - 454) * 26;
  if (cy < 320) cost += (320 - cy) * 0.05; // mild preference for the lower half
  return cost;
}

function escapeRoom(g, cx, cy) {
  // count threatening cells nearby: fewer = more room to breathe later
  let n = 0;
  for (const b of g.bullets) {
    if (Math.abs(b.x - cx) < 60 && Math.abs(b.y - cy) < 60) n++;
  }
  return n;
}

function makePlan(g) {
  const p = g.player;
  let best = null, bestScore = Infinity;
  for (let gy = 2; gy < GH - 1; gy++) {
    for (let gx = 1; gx < GW - 1; gx++) {
      const cx = gx * CELL, cy = gy * CELL;
      if (cy < 44 || cy > 618) continue;
      let cost = dangerAt(g, cx, cy, 30);
      cost += escapeRoom(g, cx, cy) * 2.2;
      cost += Math.hypot(cx - p.x, cy - p.y) * 0.55;
      if (cost < bestScore) { bestScore = cost; best = { x: cx, y: cy }; }
    }
  }
  return best || { x: 240, y: 440 };
}

function aiTick(g) {
  const p = g.player;
  planAge++;
  if (!plan || planAge > 6) { plan = makePlan(g); planAge = 0; }
  let mx = plan.x - p.x, my = plan.y - p.y;
  const dist = Math.hypot(mx, my);
  if (dist > 0.001) { mx /= dist; my /= dist; }

  // reactive layer: repel hard from bullets that will intersect us soon
  let rx = 0, ry = 0;
  for (const b of g.bullets) {
    const dx = p.x - b.x, dy = p.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 85 || d < 0.001) continue;
    // where will this bullet be in ~18 ticks vs where we are heading?
    const bx = b.x + b.vx * 18, by = b.y + b.vy * 18;
    const px = p.x + mx * 26, py = p.y + my * 26;
    const gap = Math.hypot(bx - px, by - py);
    let urgency = clamp01((85 - d) / 85) * clamp01((46 - gap) / 46 + 0.35);
    // closing bullets (incl. curving gazes) get extra weight
    const bl = Math.hypot(b.vx, b.vy);
    if (bl > 0.01 && (b.vx * dx + b.vy * dy) / (bl * d) > 0.45) urgency *= 1.7;
    if (urgency > 0) { rx += (dx / d) * urgency * 3.2; ry += (dy / d) * urgency * 3.2; }
  }
  // also shy away from enemy bodies
  for (const e of g.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 70 && d > 0.001) { rx += (dx / d) * ((70 - d) / 70) * 2.0; ry += (dy / d) * ((70 - d) / 70) * 2.0; }
  }

  let vx = mx + rx, vy = my + ry;
  const vl = Math.hypot(vx, vy);
  if (vl > 0.001) { vx /= vl; vy /= vl; }

  g.keys['shift'] = dist < 12 && Math.hypot(rx, ry) < 0.8; // focus only when calm & close
  g.keys['arrowleft'] = vx < -0.35;
  g.keys['arrowright'] = vx > 0.35;
  g.keys['arrowup'] = vy < -0.35;
  g.keys['arrowdown'] = vy > 0.35;

  // bombs like a human would: panic-clear when the field closes in
  let near = 0, nearest = 1e9;
  for (const b of g.bullets) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < 62) near++;
    if (d < nearest) nearest = d;
  }
  if (g.bombs < lastBombs) releaseTicks = 5; // fired: give the edge-latch a rest
  lastBombs = g.bombs;
  const threatened = g.bombs > 0 && releaseTicks <= 0 && p.invuln <= 0 &&
    (near >= 5 || (nearest < 13 && near >= 3));
  if (threatened) releaseTicks = 0; // hold x (fires once via edge latch)
  else if (releaseTicks > 0) releaseTicks--;
  g.keys['x'] = threatened;
}
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
let lastBombs = 3, releaseTicks = 0;

function run(opts = {}) {
  const g = load(opts.file);
  const maxTicks = opts.maxTicks || 24000;
  const trace = [];
  const log = { deaths: [], attacks: [], samples: [], peak: 0, peakAt: 0 };
  g.keys['shoot'] = true;
  let lastLives = g.player.lives;
  let lastPhase = -1, phaseStart = 0, phaseHp = 0, phaseKind = '';
  let lastWave = -1;

  for (let i = 0; i < maxTicks; i++) {
    if (g.state === 4 || g.state === 5) break; // CLEAR / OVER
    if (g.state === 1 && g.stageTime % 600 === 0) {
      log.samples.push({ t: g.stageTime, w: g.waveIndex + 1, nb: g.bullets.length, ne: g.enemies.length });
    }
    if (g.bullets.length > log.peak) { log.peak = g.bullets.length; log.peakAt = g.stageTime; }
    if (g.state === 3 && g.boss.phase !== lastPhase) {
      if (lastPhase >= 0) {
        log.attacks.push({
          phase: lastPhase + 1, kind: phaseKind, name: g.atks[lastPhase].name,
          ticks: g.stageTime - phaseStart, hpLeft: Math.round(g.boss.hp), maxHp: phaseHp,
          endedBy: g.boss.hp <= 0 ? 'hp' : 'timeout',
        });
      }
      lastPhase = g.boss.phase;
      phaseKind = g.atks[lastPhase].kind;
      phaseStart = g.stageTime;
      phaseHp = g.boss.maxHp;
    }
    if (g.waveIndex !== lastWave) {
      if (lastWave >= 0) log.samples.push({ waveEnd: lastWave + 1, at: g.stageTime });
      lastWave = g.waveIndex;
    }
    aiTick(g);
    // threat snapshot BEFORE the tick (death clears the field)
    let nearB = 1e9, nearE = 1e9;
    for (const b of g.bullets) nearB = Math.min(nearB, Math.hypot(b.x - g.player.x, b.y - g.player.y));
    for (const e of g.enemies) nearE = Math.min(nearE, Math.hypot(e.x - g.player.x, e.y - g.player.y));
    const wasAlive = g.player.invuln <= 0;
    g.tick(1);
    if (g.player.lives < lastLives && wasAlive) {
      log.deaths.push({
        at: g.stageTime,
        where: g.state === 3 ? `A${g.boss.phase + 1}` : `W${g.waveIndex + 1}`,
        nearBullet: Math.round(nearB), nearEnemy: Math.round(nearE),
        pos: [Math.round(g.player.x), Math.round(g.player.y)],
      });
      lastLives = g.player.lives;
    } else if (g.player.lives < lastLives) {
      lastLives = g.player.lives; // died while already invulnerable: should be impossible
      log.deaths.push({ at: g.stageTime, where: 'INVULN-DEATH(BUG)', nearBullet: Math.round(nearB), nearEnemy: Math.round(nearE) });
    }
    if (i % 300 === 0) {
      trace.push([g.stageTime, g.bullets.length, Math.round(g.player.x), Math.round(g.player.y), g.score].join(','));
    }
  }
  if (lastPhase >= 0 && (g.state === 4)) {
    log.attacks.push({
      phase: lastPhase + 1, kind: phaseKind, name: g.atks[lastPhase].name,
      ticks: g.stageTime - phaseStart, hpLeft: Math.round(Math.max(0, g.boss.hp)), maxHp: phaseHp,
      endedBy: g.boss.hp <= 0 ? 'hp' : 'timeout',
    });
  }
  log.final = { state: g.state, stageTime: g.stageTime, lives: g.player.lives, score: g.score };
  log.trace = trace;
  return log;
}

if (require.main === module) {
  const r = run({});
  console.log(JSON.stringify(r, null, 1));
}
module.exports = { run };