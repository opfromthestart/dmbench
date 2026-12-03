const { load } = require('./harness.js');

function hashTick(g) {
  let h = 2166136261;
  const mix = v => { h ^= Math.round(v * 1000); h = Math.imul(h, 16777619); };
  mix(g.player.x); mix(g.player.y); mix(g.player.lives);
  mix(g.stageTime); mix(g.enemies.length); mix(g.bullets.length);
  for (const b of g.bullets) { mix(b.x); mix(b.y); mix(b.vx); mix(b.vy); }
  for (const e of g.enemies) { mix(e.x); mix(e.y); mix(e.hp); }
  mix(g.boss.x); mix(g.boss.y); mix(g.boss.hp);
  return h >>> 0;
}

function scriptedRun(ticks, withInput) {
  const g = load();
  g.imagesReady = true;
  g.resetGame();
  const hashes = [];
  for (let i = 0; i < ticks; i++) {
    if (withInput) {
      const k = g.keys;
      k['arrowleft'] = (i % 97) < 30;
      k['arrowright'] = (i % 97) >= 60;
      k['arrowup'] = (i % 53) < 12;
      k['arrowdown'] = (i % 53) >= 40;
      k['shift'] = (i % 211) < 80;
      k['shoot'] = true;
    }
    g.player.invuln = 6;
    g.player.lives = 5;
    g.update();
    if (i % 37 === 0) hashes.push(hashTick(g));
  }
  return { hashes, g };
}

function checkDeterminism() {
  const a = scriptedRun(6000, true);
  const b = scriptedRun(6000, true);
  let same = true;
  for (let i = 0; i < a.hashes.length; i++) if (a.hashes[i] !== b.hashes[i]) { same = false; break; }
  return { same, n: a.hashes.length, finals: [a.hashes[a.hashes.length - 1], b.hashes[b.hashes.length - 1]] };
}

if (require.main === module) {
  const r = checkDeterminism();
  console.log(JSON.stringify(r));
}
module.exports = { checkDeterminism };
