const { load } = require('./harness.js');

function run() {
  const g = load();
  g.resetGame();
  g.imagesReady = true;
  const seen = new Set();
  for (let i = 0; i < 22000; i++) {
    g.player.lives = 9; g.player.invuln = 3;
    g.player.x = 240 + Math.sin(i * 0.03) * 60;
    g.player.y = 540;
    g.press('z');
    g.update();
    seen.add(g.state);
    if (g.state === 'clear') break;
  }
  let h = 2166136261;
  const mix = v => { h ^= v | 0; h = Math.imul(h, 16777619); };
  mix(g.stageTime); mix(g.bullets.length); mix(g.entities.length);
  mix(g.player.lives); mix(g.boss.phase); mix(Math.round(g.grazeCount));
  for (const b of g.bullets.slice(0, 60)) { mix(Math.round(b.x)); mix(Math.round(b.y)); }
  return { hash: h >>> 0, stageTime: g.stageTime, states: [...seen] };
}

const a = run(), b = run();
console.log(JSON.stringify({ same: a.hash === b.hash && a.stageTime === b.stageTime,
                             a, b }));
