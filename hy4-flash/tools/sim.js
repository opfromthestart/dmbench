// Heuristic dodging bot: probes candidate moves, scores nearby bullet danger,
// and reports survival / lives lost per stage wave and per boss attack.
const { load } = require('./harness.js');

const g = load();
g.resetGame();
g.imagesReady = true;
g.press('z');
g.press('shift');

const waveLog = [], atkLog = [];
let lastWave = -1, lastAtk = -1, deaths = 0, lastLives = g.player.lives;
let maxBullets = 0, bombCount = 0;

for (let i = 0; i < 30000; i++) {
  // dialogue: advance quickly
  if (g.state === 'dialogue') g._advance();
  if (g.state === 'gameover' || g.state === 'clear') break;

  // --- danger scoring over candidate positions ---
  const bs = g.bullets;
  const danger = (x, y) => {
    let s = 0;
    for (let j = 0; j < bs.length; j++) {
      const b = bs[j];
      // closest approach over the next ~22 ticks (linear approximation)
      let best = 1e9;
      for (let h = 4; h <= 22; h += 3) {
        const dx = b.x + b.vx*h - x, dy = b.y + b.vy*h - y;
        const d2 = dx*dx + dy*dy;
        if (d2 < best) best = d2;
      }
      if (best < 900) s += (900 - best) / 900 * 2.2;
      const now = (b.x-x)**2 + (b.y-y)**2;
      if (now < 400) s += 8;
    }
    for (const e of g.entities) {
      const d2 = (e.x-x)**2 + (e.y-y)**2;
      if (d2 < 3600) s += 2.4;
    }
    for (const beam of g.beams) {
      if (beam.t < beam.warn || beam.t > beam.warn + beam.active) continue;
      if (beam.axis === 'v' && Math.abs(x - beam.x) < beam.width/2 + 20) s += 14;
    }
    s += Math.max(0, y - 580) * 0.02 + Math.max(0, 380 - y) * 0.008;
    s += Math.abs(x - 240) * 0.0012;
    s += Math.abs(y - 520) * 0.001;
    return s;
  };
  let best = null;
  const cands = [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  for (const [dx,dy] of cands) {
    const nx = Math.max(14, Math.min(466, g.player.x + dx*4.6));
    const ny = Math.max(150, Math.min(620, g.player.y + dy*4.6));
    const d = danger(nx, ny);
    if (!best || d < best.d) best = { x: nx, y: ny, d };
  }
  g.player.x = best.x; g.player.y = best.y;

  if (bs.length > 260 && g.player.bombs > 0 && (i % 120 === 0)) { g._bomb(); bombCount++; }

  g.update();

  maxBullets = Math.max(maxBullets, bs.length);
  if (g.player.lives < lastLives) { deaths++; lastLives = g.player.lives; }

  if (g.state === 'stage' && g.waveIndex !== lastWave) {
    if (lastWave >= 0) waveLog.push({ wave: lastWave + 1, endTick: g.stageTime, bullets: bs.length });
    lastWave = g.waveIndex;
  }
  if (g.state === 'boss' && g.boss.phase !== lastAtk) {
    if (lastAtk >= 0) atkLog.push({ atk: lastAtk + 1, endTick: g.stageTime, bullets: bs.length });
    lastAtk = g.boss.phase;
  }
}

console.log(JSON.stringify({
  finalState: g.state, stageTime: g.stageTime, deaths, bombsUsed: bombCount,
  maxBullets, waveLog, atkLog, lastWave: lastWave + 1, lastAtk: lastAtk + 1,
}, null, 2));
