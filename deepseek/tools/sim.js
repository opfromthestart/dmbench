const path = require('path');
const { load } = require('./harness.js');

const g = load();
g.imagesReady = true;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const CELL = 16;
const GW = Math.floor(480 / CELL) + 1;
const GH = Math.floor(640 / CELL) + 1;
let plan = null;
let planAge = 0;

function dangerAt(cx, cy, horizon) {
  let cost = 0;
  for (const b of g.bullets) {
    const dx = b.x - cx, dy = b.y - cy;
    if (dx > 230 || dx < -230 || dy > 230 || dy < -230) continue;
    const vx = b.vx * 3.4, vy = b.vy * 3.4;
    const rx = cx - b.x, ry = cy - b.y;
    const a = vx * vx + vy * vy;
    let t = a > 1e-6 ? -(rx * vx + ry * vy) / a : 0;
    t = clamp(t, 0, horizon);
    const d = Math.hypot(rx + vx * t, ry + vy * t);
    if (d < 30) cost += (30 - d) * (30 - d);
  }
  for (const e of g.enemies) {
    const d = Math.hypot(e.x - cx, e.y - cy);
    if (d < 46) cost += (46 - d) * 60;
  }
  if (g.boss.active) {
    const d = Math.hypot(g.boss.x - cx, (g.boss.y + 6) - cy);
    if (d < 52) cost += (52 - d) * 90;
    cost += Math.abs(cx - g.boss.x) * 0.22;
  }
  if (cy > 600) cost += (cy - 600) * 12;
  if (cy < 40) cost += (40 - cy) * 12;
  if (cx < 16) cost += (16 - cx) * 12;
  if (cx > 464) cost += (cx - 464) * 12;
  return cost;
}

function makePlan() {
  const p = g.player;
  let best = null, bestScore = Infinity;
  for (let gy = 1; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      const cx = gx * CELL, cy = gy * CELL;
      if (cy < 34 || cy > 628) continue;
      let cost = dangerAt(cx, cy, 26);
      const dist = Math.hypot(cx - p.x, cy - p.y);
      cost += dist * 0.55;
      if (cost < bestScore) { bestScore = cost; best = { x: cx, y: cy }; }
    }
  }
  return best || { x: 240, y: 400 };
}

function aiTick() {
  const p = g.player;
  planAge++;
  if (!plan || planAge > 5) { plan = makePlan(); planAge = 0; }
  const dx = plan.x - p.x, dy = plan.y - p.y;
  const dist = Math.hypot(dx, dy);
  const foc = dist < 26;
  g.keys['shift'] = foc;
  const sp = foc ? 1.0 : 1.0;
  g.keys['arrowleft'] = dx < -3;
  g.keys['arrowright'] = dx > 3;
  g.keys['arrowup'] = dy < -3;
  g.keys['arrowdown'] = dy > 3;
}

function run(opts = {}) {
  const maxTicks = opts.maxTicks || 26000;
  g.resetGame();
  g.keys['shoot'] = true;
  g.keys['z'] = true;
  plan = null;

  const log = { deaths: [], attacks: [], peak: 0, peakAt: 0, samples: [] };
  let lastLives = g.player.lives;
  let lastPhase = -1, phaseStart = 0, phaseHp = 0;

  for (let i = 0; i < maxTicks; i++) {
    if (g.state === 'gameover' || g.state === 'clear') break;
    if (g.state === 'stage' && g.stageTime % 300 === 0) {
      log.samples.push({ t: g.stageTime, w: g.waveIndex + 1, nb: g.bullets.length, ne: g.enemies.length });
    }
    if (g.dialogueState.active) { g.update(); continue; }
    if (g.state === 'boss' && g.boss.phase !== lastPhase) {
      if (lastPhase >= 0) {
        log.attacks.push({
          phase: lastPhase + 1, name: g.ATKS[lastPhase].name,
          ticks: g.stageTime - phaseStart, hpLeft: Math.round(g.boss.hp),
          maxHp: phaseHp, timedOut: g.boss.hp > 0,
        });
      }
      lastPhase = g.boss.phase;
      phaseStart = g.stageTime;
      phaseHp = g.boss.maxHp;
    }
    let nearB = 1e9;
    for (const b of g.bullets) nearB = Math.min(nearB, Math.hypot(b.x - g.player.x, b.y - g.player.y));
    const nb = g.bullets.length;
    aiTick();
    g.update();
    if (g.player.lives < lastLives) {
      log.deaths.push({
        at: g.stageTime, where: g.state === 'boss' ? `A${g.boss.phase + 1}` : `W${g.waveIndex + 1}`,
        nb, nearB: Math.round(nearB), pos: [Math.round(g.player.x), Math.round(g.player.y)],
      });
      lastLives = g.player.lives;
    }
    if (g.bullets.length > log.peak) { log.peak = g.bullets.length; log.peakAt = g.stageTime; }
  }
  if (lastPhase >= 0) {
    log.attacks.push({
      phase: lastPhase + 1, name: g.ATKS[lastPhase].name,
      ticks: g.stageTime - phaseStart, hpLeft: Math.round(Math.max(0, g.boss.hp)),
      maxHp: phaseHp, timedOut: g.boss.hp > 0 && g.boss.phase === lastPhase,
    });
  }
  log.final = { state: g.state, stageTime: g.stageTime, lives: g.player.lives };
  return log;
}

if (require.main === module) {
  const r = run({});
  console.log(JSON.stringify(r, null, 1));
}
module.exports = { run };
