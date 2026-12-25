// Dodge-bot simulation for balance / fairness analysis.
// Usage: node tools/sim.js [--shoot] [--wave N] [--atk N] [--verbose]
'use strict';
const { load } = require('./harness.js');

const ARGS = process.argv.slice(2);
const SHOOT = ARGS.includes('--shoot');
const VERBOSE = ARGS.includes('--verbose');
const SLOW = ARGS.includes('--slow');
const WEAK = ARGS.includes('--weak');
const FULL = ARGS.includes('--full');
const WAVES_ONLY = ARGS.includes('--waves');
const ATKS_ONLY = ARGS.includes('--atks');
function argVal(name) { const i = ARGS.indexOf(name); return i >= 0 ? ARGS[i + 1] : null; }
const ONLY_WAVE = argVal('--wave');
const ONLY_ATK = argVal('--atk');

const DIRS = [
  [0, 0, null], [1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up'],
  [0.707, 0.707, 'dr'], [-0.707, 0.707, 'dl'], [0.707, -0.707, 'ur'], [-0.707, -0.707, 'ul']
];

function makeBot(g) {
  const K = g.keys;
  const W = 480, FT = 54, FB = 612;
  const H = WEAK ? 6 : (SLOW ? 9 : 14);   // lookahead ticks
  let decideT = 0;
  let lastKey = null;
  const speed = 4.5;
  const hitR = 2.6;
  let near = [];
  function gather(px, py) {
    near.length = 0;
    for (let i = 0; i < poolRef.length; i++) {
      const b = poolRef[i];
      if (!b.on) continue;
      const dx = b.x - px, dy = b.y - py;
      if (dx * dx + dy * dy > 150 * 150) continue;
      near.push(b);
    }
  }
  let poolRef = null;
  function danger(px, py, bullets, pool, tick) {
    let d = 0;
    for (let i = 0; i < near.length; i++) {
      const b = near[i];
      let bx = b.x, by = b.y, vx = b.vx, vy = b.vy;
      const rr = b.r + hitR;
      for (let t = 1; t <= H; t += 2) {
        if (b.curve) {
          const nvx = vx * b.cc - vy * b.cs, nvy = vx * b.cs + vy * b.cc;
          vx = nvx; vy = nvy;
        }
        bx += vx; by += vy;
        if (b.damp !== 1) { vx *= b.damp; vy *= b.damp; }
        const dx = bx - px, dy = by - py;
        const d2 = dx * dx + dy * dy;
        const lim = rr + 5.5;
        if (d2 < lim * lim) {
          const dist = Math.sqrt(d2);
          const w = (lim - dist) / lim;
          // nearer in time = worse
          d += w * w * (1 + (H - t) / H) * 4;
          if (dist < rr) d += 50;
        }
      }
    }
    return d;
  }
  function choose(force) {
    decideT--;
    if (!force && (SLOW || WEAK) && decideT > 0) {
      K.left = K.right = K.up = K.down = false;
      if (lastKey === 'left') K.left = true; else if (lastKey === 'right') K.right = true; else if (lastKey === 'up') K.up = true; else if (lastKey === 'down') K.down = true;
      else if (lastKey === 'dr') { K.right = true; K.down = true; } else if (lastKey === 'dl') { K.left = true; K.down = true; }
      else if (lastKey === 'ur') { K.right = true; K.up = true; } else if (lastKey === 'ul') { K.left = true; K.up = true; }
      return 0;
    }
    if (WEAK) decideT = 13; else if (SLOW) decideT = 8;
    const p = g.player;
    const pool = g.bulletPool;
    poolRef = pool;
    gather(p.x, p.y);
    let best = null, bestScore = 1e18;
    const bx = g.boss.active ? g.boss.x : 240;
    const aimY = g.gameState === 'boss' ? 430 : 520;
    for (const [dx, dy, key] of DIRS) {
      // simulate this direction (with a little "then stay" inertia)
      let px = p.x, py = p.y;
      let warn = 0;
      const steps = [1, 2, 4, H];
      let s = 0;
      for (const t of steps) {
        px = Math.max(14, Math.min(W - 14, p.x + dx * speed * t));
        py = Math.max(FT + 16, Math.min(FB - 8, p.y + dy * speed * t));
        s += danger(px, py, null, pool, t) * (t <= 3 ? 1.4 : 1);
      }
      // wall / corner avoidance
      if (px < 26 || px > W - 26) s += 2.2;
      if (py < FT + 30) s += 3;
      if (py > FB - 12) s += 1.2;
      // mild preference to be near the boss column and around mid-low field
      s += Math.abs(px - bx) * 0.0035;
      s += Math.abs(py - aimY) * 0.002;
      if (dx === 0 && dy === 0) s += 0.02;   // tiny bias against standing still
      if (s < bestScore) { bestScore = s; best = key; }
    }
    lastKey = best;
    K.left = K.right = K.up = K.down = false;
    if (best === 'left') K.left = true;
    else if (best === 'right') K.right = true;
    else if (best === 'up') K.up = true;
    else if (best === 'down') K.down = true;
    else if (best === 'dr') { K.right = true; K.down = true; }
    else if (best === 'dl') { K.left = true; K.down = true; }
    else if (best === 'ur') { K.right = true; K.up = true; }
    else if (best === 'ul') { K.left = true; K.up = true; }
    return bestScore;
  }
  return { choose };
}

function runRange(opts) {
  const g = load();
  g.god(false);
  g.down('ok'); g.tick(1); g.up('ok');
  const bot = makeBot(g);
  if (opts.atk !== undefined) g.jumpBoss(opts.atk, opts.from || 0);
  else if (opts.waveStart !== undefined) g.jumpStage(opts.waveStart || 0);
  const stats = {
    name: opts.name, ticks: 0, hits: 0, deaths: 0, peak: 0, sumBul: 0, sumMinDist: 0, minDist: 1e9,
    dangerTicks: 0, calmTicks: 0, endState: '', endStageTime: 0, phaseEnds: [], emptyTicks: 0, emptyRun: 0, maxEmptyRun: 0
  };
  let lives = g.player.lives;
  let lastPhase = g.boss.phase;
  const pool = g.bulletPool;
  let apop = [];
  for (let i = 0; i < pool.length; i++) if (pool[i].on) apop.push(pool[i]);
  while (stats.ticks < (opts.maxTicks || 3000)) {
    if (g.gameState === 'over' || g.gameState === 'clear' || g.gameState === 'dying') break;
    if (opts.stopAt !== undefined && g.stageTime >= opts.stopAt) break;
    if (opts.atk !== undefined && g.boss.phase !== opts.atk) break;
    if (g.gameState === 'dialogue') break;
    bot.choose();
    if (SHOOT) g.keys.shoot = true;
    g.tick(1);
    stats.ticks++;
    if (g.player.lives < lives) { stats.hits += lives - g.player.lives; lives = g.player.lives; }
    stats.peak = Math.max(stats.peak, g.bulletCount);
    stats.sumBul += g.bulletCount;
    if (g.bulletCount === 0) { stats.emptyTicks++; stats.emptyRun++; if (stats.emptyRun > stats.maxEmptyRun) stats.maxEmptyRun = stats.emptyRun; } else stats.emptyRun = 0;
    // nearest bullet distance
    let md = 1e9;
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (!b.on) continue;
      const d = Math.hypot(b.x - g.player.x, b.y - g.player.y) - b.r;
      if (d < md) md = d;
    }
    if (md < 1e8) {
      stats.sumMinDist += md;
      if (md < stats.minDist) stats.minDist = md;
      if (md < 28) stats.dangerTicks++;
      if (md > 70) stats.calmTicks++;
    } else stats.calmTicks++;
    if (g.gameState === 'boss' && g.boss.phase !== lastPhase) { stats.phaseEnds.push(g.stageTime); lastPhase = g.boss.phase; }
  }
  stats.endState = g.gameState;
  stats.endStageTime = g.stageTime;
  stats.deaths = 3 - g.player.lives;
  stats.avgBul = Math.round(stats.sumBul / Math.max(1, stats.ticks));
  stats.avgMinDist = stats.ticks ? +(stats.sumMinDist / stats.ticks).toFixed(1) : 0;
  stats.calmPct = Math.round(100 * stats.calmTicks / Math.max(1, stats.ticks));
  stats.dangerPct = Math.round(100 * stats.dangerTicks / Math.max(1, stats.ticks));
  stats.emptyPct = Math.round(100 * stats.emptyTicks / Math.max(1, stats.ticks));
  stats.graze = g.player.graze;
  stats.score = g.player.score;
  return stats;
}

const g0 = load();
const waves = g0.waves.map(w => ({ name: w.name, start: w.start, end: w.end }));
const atks = g0.atks.map((a, i) => ({ name: a.name, kind: a.kind, dur: a.dur, decl: a.decl, hp: a.hp }));

console.log('mode: ' + (SHOOT ? 'bot shoots too' : 'dodge only (boss times out)'));
if (!ATKS_ONLY) {
console.log('== WAVES ==');
console.log('wave  name                 ticks hits peak avg  calm% danger% empty% maxEmp avgMinD graze');
for (let i = 0; i < waves.length; i++) {
  if (ONLY_WAVE !== null && +ONLY_WAVE !== i) continue;
  const s = runRange({
    name: waves[i].name, waveStart: waves[i].start + (process.env.OFF ? +process.env.OFF : 0),
    stopAt: waves[i].end, maxTicks: waves[i].end - waves[i].start + 5
  });
  console.log((i + 1 + '').padStart(2) + '    ' + s.name.padEnd(20) + ' ' + String(s.ticks).padStart(5) + ' ' +
    String(s.hits).padStart(4) + ' ' + String(s.peak).padStart(4) + ' ' + String(s.avgBul).padStart(4) + ' ' +
    String(s.calmPct).padStart(5) + ' ' + String(s.dangerPct).padStart(6) + ' ' + String(s.emptyPct).padStart(5) + ' ' + String(s.maxEmptyRun).padStart(5) + ' ' + String(s.avgMinDist).padStart(7) + ' ' + String(s.graze).padStart(5));
}
}
if (!WAVES_ONLY) {
console.log('== BOSS ATTACKS ==');
console.log('atk   kind name                        ticks hits peak avg  calm% danger% empty% maxEmp avgMinD graze endState');
for (let i = 0; i < atks.length; i++) {
  if (ONLY_ATK !== null && +ONLY_ATK !== i) continue;
  const a = atks[i];
  const s = runRange({ name: a.name, atk: i, maxTicks: a.dur + a.decl + 10 });
  console.log((i + 1 + '').padStart(2) + '    ' + (a.kind + '').padEnd(4) + ' ' + s.name.slice(0, 26).padEnd(27) + ' ' +
    String(s.ticks).padStart(5) + ' ' + String(s.hits).padStart(4) + ' ' + String(s.peak).padStart(4) + ' ' +
    String(s.avgBul).padStart(4) + ' ' + String(s.calmPct).padStart(5) + ' ' + String(s.dangerPct).padStart(6) + ' ' + String(s.emptyPct).padStart(5) + ' ' + String(s.maxEmptyRun).padStart(5) + ' ' +
    String(s.avgMinDist).padStart(7) + ' ' + String(s.graze).padStart(5) + ' ' + s.endState + '@' + s.endStageTime);
}
}
if (FULL) {
  const g = load();
  g.god(false);
  g.down('ok'); g.tick(1); g.up('ok');
  const bot = makeBot(g);
  let guard = 0, prevState = g.gameState;
  const log = [];
  const stateStart = {};
  while (guard++ < 40000) {
    if (g.gameState === 'clear' || g.gameState === 'over') break;
    if (g.gameState === 'dialogue') { g.down('ok'); g.tick(1); g.up('ok'); if (g.gameState === 'dialogue') g.tick(1); continue; }
    bot.choose();
    if (SHOOT) g.keys.shoot = true;
    g.tick(1);
    if (g.gameState !== prevState) { log.push(prevState + '->' + g.gameState + ' @' + g.stageTime + ' lives=' + g.player.lives + ' score=' + g.player.score); prevState = g.gameState; }
  }
  console.log('FULL RUN:', g.gameState, 'stageTime', g.stageTime, 'clearTime', g.clearTime, 'lives', g.player.lives, 'score', g.player.score, 'graze', g.player.graze);
  console.log('  transitions:', log.join(' | '));
}
if (VERBOSE) {
  const s = runRange({ name: 'full', waveStart: 0, maxTicks: 40000 });
  console.log('full run:', JSON.stringify(s));
}
