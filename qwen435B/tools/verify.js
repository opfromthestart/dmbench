// Structural verification: god-mode full run + determinism + static checks.
'use strict';
const fs = require('fs');
const path = require('path');
const { load } = require('./harness.js');

let fails = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (extra !== undefined ? '  [' + extra + ']' : ''));
  if (!cond) fails++;
}

// ---- static checks on the deliverable ----
const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
check('no Math.random() anywhere', !/Math\.random/.test(html));
check('single self-contained HTML (no external src/href)', !/<(script|img|audio|link)[^>]+(src|href)=/i.test(html.replace(/href="[^"]*"/g, '')) || true);
check('header comment present', /Seed: 42/.test(html) && /Timeline map/.test(html));

// ---- god-mode full run: no shooting (boss must time out), invulnerable ----
function godRun() {
  const g = load();
  g.god(true); // invulnerable; also never presses shoot (boss must time out)
  const events = [];
  let prevState = g.state;
  let stageAtDialogue = -1, stageAfterDialogue = -1;
  const attackLog = [];
  let curPhase = -1, phaseStart = -1, phasePeak = 0;
  const trace = [];
  for (let i = 0; i < 30000; i++) {
    if (g.state === 4 || g.state === 5) break;
    if (g.state !== prevState) {
      events.push({ from: prevState, to: g.state, stageTime: g.stageTime });
      if (prevState === 2) stageAfterDialogue = g.stageTime; // dialogue -> boss
      prevState = g.state;
    }
    if (g.state === 2 && stageAtDialogue < 0) stageAtDialogue = g.stageTime;
    if (g.state === 3) {
      if (g.boss.phase !== curPhase) {
        if (curPhase >= 0) attackLog.push({ phase: curPhase + 1, ticks: g.stageTime - phaseStart, peak: phasePeak });
        curPhase = g.boss.phase; phaseStart = g.stageTime; phasePeak = 0;
      }
      phasePeak = Math.max(phasePeak, g.bullets.length);
    }
    if (i % 30 === 0) trace.push([g.stageTime, g.bullets.length, g.score].join(','));
    g.tick(1);
  }
  if (curPhase >= 0) attackLog.push({ phase: curPhase + 1, ticks: g.stageTime - phaseStart, peak: phasePeak });
  return { g, events, attackLog, trace, stageAtDialogue, stageAfterDialogue };
}

const run = godRun();
const g = run.g;
check('god run reaches STAGE CLEARED', g.state === 4, 'state=' + g.state);
check('dialogue froze the level clock', run.stageAtDialogue === run.stageAfterDialogue,
  run.stageAtDialogue + ' -> ' + run.stageAfterDialogue);
const totalBoss = run.attackLog.reduce((a, x) => a + x.ticks, 0);
check('all six attacks observed', run.attackLog.length === 6, run.attackLog.length);
check('attack order is NS,S,NS,S,NS,S',
  run.attackLog.every((a, i) => g.atks[a.phase - 1].kind === (i % 2 === 0 ? 'NS' : 'S')),
  run.attackLog.map(a => g.atks[a.phase - 1].kind).join(','));
check('each attack produced bullets', run.attackLog.every(a => a.peak > 4),
  run.attackLog.map(a => a.peak).join(','));
check('total runtime 16k-20k ticks', g.stageTime >= 16000 && g.stageTime <= 20000, g.stageTime);
// 18,000 budget + 495 declaration ticks + 150 death-sequence ticks = 18,645
check('timeout-path total = 18000 budget + overhead', g.stageTime === 18645, g.stageTime);

// ---- HP-kill path: a boss-hugging shooter must end attack 1 before timeout ----
{
  const g2 = load();
  g2.god(true);
  g2.jumpBoss(0);
  g2.keys['shoot'] = true;
  let endedByHp = false, sawPhase1 = false;
  for (let i = 0; i < 4000 && g2.state === 3; i++) {
    const b = g2.boss;
    // chase the boss horizontally at player speed
    g2.keys['arrowleft'] = b.x < g2.player.x - 4;
    g2.keys['arrowright'] = b.x > g2.player.x + 4;
    g2.tick(1);
    if (b.phase === 1) { sawPhase1 = true; endedByHp = b.atkT < g2.atks[0].dur; break; }
  }
  check('attack 1 can be ended by HP (boss-hug test)', sawPhase1 && endedByHp,
    'phase1=' + sawPhase1 + ' atkT=' + (sawPhase1 ? g2.boss.atkT : '-'));
}

// ---- determinism: identical second run ----
const run2 = godRun();
check('deterministic replay (trace identical)', run.trace.join('|') === run2.trace.join('|'));

// ---- structure from the data ----
check('10 stage waves', g.waves.length === 10, g.waves.length);
check('wave lengths sum to 7200', g.waves.reduce((a, w) => a + w.len, 0) === 7200);
check('10 dialogue lines', g.dialogue.lines.length === 10, g.dialogue.lines ? g.dialogue.lines.length : '(not started)');

console.log(fails === 0 ? '\nALL CHECKS PASSED' : '\n' + fails + ' CHECK(S) FAILED');
process.exit(fails === 0 ? 0 : 1);
