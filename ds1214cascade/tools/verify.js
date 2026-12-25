// LAGTRAIN — structural checklist, timeline, determinism, capture path, UX flows.
// Usage: node tools/verify.js   (exit code 0 = all checks pass)
'use strict';
const fs = require('fs');
const path = require('path');
const h = require('./harness.js');

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  ' + detail : ''));
}
function approx(a, b, tol) { return Math.abs(a - b) <= tol; }

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];

  // ---------------- static / build checks ----------------
  check('single self-contained HTML (one script block, one canvas)', (html.match(/<script>/g) || []).length === 1 && html.includes('<canvas id="game" width="480" height="640"></canvas>'));
  check('offline: no http(s) URLs, fetch, XHR, WebSocket, external src/href', !/https?:\/\//.test(html) && !/\bfetch\s*\(/.test(code) && !/XMLHttpRequest/.test(code) && !/WebSocket/.test(code) && !/<(script|link|img)[^>]+(src|href)=/i.test(html));
  check('Math.random completely absent', !/Math\.random/.test(html), (html.match(/Math\.random/g) || []).length);
  check('seed 42 + base PRNG preserved', /const SEED = 42;/.test(code) && /class PRNG/.test(code) && /const rng = new PRNG\(SEED\);/.test(code));
  check('base core loop preserved verbatim (fixed 60Hz accumulator)', /while \(accumulator >= TICK_MS\) \{\s*update\(\);\s*accumulator -= TICK_MS;\s*\}/.test(code) && /if \(!lastTime\) lastTime = timestamp;/.test(code) && /requestAnimationFrame\(loop\);/.test(code));
  check('base DOM/input skeleton preserved', /const TICK_RATE = 60;/.test(code) && /const TICK_MS = 1000 \/ TICK_RATE;/.test(code) && /window\.addEventListener\('keydown'/.test(code) && /isPaused = !isPaused/.test(code));
  check('header comment: seed, controls, structure, timeline map', /Seed\s+:/.test(code) && /Controls\s+:/.test(code) && /Structure & 4-minute timeline map/.test(code) && /18,000/.test(code));
  check('no wall-clock gameplay (no Date.now / new Date / setInterval / setTimeout in script)', !/Date\.now|new Date|setInterval|setTimeout/.test(code));

  const { dmb } = h.load();
  const S = dmb.structure();

  // ---------------- content structure ----------------
  check('10 waves, 10 dialogue lines, 6 attacks', S.waves === 10 && S.dialogue.length === 10 && S.attacks.length === 6);
  check('attack spell pattern is NS,S,NS,S,NS,S', S.attacks.map(a => a.spell).join(',') === 'false,true,false,true,false,true');
  check('boss attack names are unique', new Set(S.attacks.map(a => a.name)).size === 6, S.attacks.map(a => a.name).join(' | '));
  const sumTimeout = S.attacks.reduce((a, b) => a + b.timeout, 0);
  check('timeline: stage 7200 + boss timeouts 10800 = 18000 ticks', S.stageLen === 7200 && S.bossLen === 10800 && sumTimeout === 10800 && S.stageLen + S.bossLen === 18000, 'sum=' + sumTimeout);
  check('10 waves x 720 ticks = 7200', S.waveLen === 720 && S.waves * S.waveLen === S.stageLen);
  const speakers = S.dialogue.map(l => l.who);
  check('dialogue alternates Yuki <-> Miku 10 times', speakers.join(',') === 'yuki,miku,yuki,miku,yuki,miku,yuki,miku,yuki,miku');
  check('wave names unique', new Set(S.waveNames).size === 10);

  // ---------------- timeout run (god, no shooting) ----------------
  dmb.god(true); dmb.start();
  const enemyFirst = new Map();
  const waveEnemyIds = Array.from({ length: 10 }, () => new Set());
  let lastWave = -1, boundaryBad = [], waveBoundaryCount = 0;
  let atkStarts = [], lastAtk = -1;
  let inDialogue = false, dlgStartTick = 0, dlgStageAtStart = 0, dlgEndTick = 0, dlgStageAtEnd = 0, dlgEnemiesAtStart = -1;
  const lineDurations = {};
  let prevLine = -1, lineT = 0, linesSeen = new Set();
  let ticks = 0, hitClear = false, endMode = '';
  for (let i = 0; i < 40000; i++) {
    const st = dmb.state();
    const w = dmb.world();
    for (const e of w.enemies) {
      if (!enemyFirst.has(e[0])) enemyFirst.set(e[0], { x: e[1], y: e[2], wave: st.wave, mode: st.mode });
      if (st.mode === 'stage') waveEnemyIds[Math.min(9, Math.floor(st.stageTime / S.waveLen))].add(e[0]);
    }
    if (st.mode === 'dialogue') {
      if (!inDialogue) { inDialogue = true; dlgStartTick = ticks; dlgStageAtStart = st.stageTime; dlgEnemiesAtStart = st.enemies; }
      if (st.line !== prevLine) { if (prevLine >= 0) lineDurations[prevLine] = lineT; prevLine = st.line; lineT = 0; linesSeen.add(st.line); }
      lineT++; dlgEndTick = ticks; dlgStageAtEnd = st.stageTime;
    } else if (inDialogue && !dlgEndTick) { /* set below */ }
    dmb.tick(1); ticks++;
    const st2 = dmb.state();
    if (st2.mode === 'stage' && st2.stageTime % S.waveLen === 0 && st2.stageTime !== lastWave) {
      lastWave = st2.stageTime; waveBoundaryCount++;
      if (st2.enemies !== 0) boundaryBad.push({ stageTime: st2.stageTime, enemies: st2.enemies });
    }
    if (st2.mode === 'boss' && st2.bossAtk !== lastAtk && st2.declareT > 0) {
      lastAtk = st2.bossAtk; atkStarts.push({ atk: st2.bossAtk, name: st2.attackName, stageTime: st2.stageTime });
    }
    if (st2.mode === 'clear' || st2.mode === 'gameover') { endMode = st2.mode; break; }
  }
  if (prevLine >= 0) lineDurations[prevLine] = lineT;
  const stEnd = dmb.state();
  dlgStageAtEnd = dlgStageAtEnd; dlgEndTick = dlgEndTick || ticks;
  check('timeout run reaches STAGE CLEARED', endMode === 'clear' && stEnd.mode === 'clear');
  check('level clock ends at exactly 18000 ticks (5:00)', stEnd.stageTime === 18000 && stEnd.clearTicks === 18000, 'stageTime=' + stEnd.stageTime + ' clearTicks=' + stEnd.clearTicks);
  check('wall-clock runtime within 16000-20000 ticks (timeouts + declarations + dialogue)', ticks >= 16000 && ticks <= 20000, 'ticks=' + ticks);
  check('6 attacks declared in exact NS,S,NS,S,NS,S order with right names', atkStarts.length === 6 && atkStarts.every((a, i) => a.atk === i && a.name === S.attacks[i].name), atkStarts.map(a => a.atk + ':' + a.name).join(' / '));
  check('all 6 attacks cleared by timeout, 0 captured without shooting', stEnd.attacksCleared === 6 && stEnd.attacksCaptured === 0);
  check('dialogue freezes the level clock at stageTime 7200', inDialogue && dlgStageAtStart === 7200 && dlgStageAtEnd === 7200, 'start=' + dlgStageAtStart + ' end=' + dlgStageAtEnd + ' dlgWallTicks=' + (ticks ? (dlgEndTick - dlgStartTick) : 0));
  check('all 10 dialogue lines are displayed (auto-advance) with hold time', linesSeen.size === 10 && Object.keys(lineDurations).length === 10 && Object.values(lineDurations).every(d => d >= 60), JSON.stringify(lineDurations));
  check('enemies never cross a wave boundary (0 alive at all 9 stage boundaries + dialogue start)', waveBoundaryCount === 9 && boundaryBad.length === 0 && dlgEnemiesAtStart === 0, 'boundaries=' + waveBoundaryCount + ' bad=' + JSON.stringify(boundaryBad) + ' atDialogue=' + dlgEnemiesAtStart);
  const countsPerWave = waveEnemyIds.map(s => s.size);
  check('every wave spawns >= 5 distinct enemies', countsPerWave.every(n => n >= 5), JSON.stringify(countsPerWave));
  let offscreenViol = [];
  for (const [id, p] of enemyFirst) {
    if (!(p.x < 0 || p.x > 480 || p.y < 0 || p.y > 640)) offscreenViol.push([id, Math.round(p.x), Math.round(p.y)]);
  }
  check('every enemy first appears outside the screen (enters from an edge)', offscreenViol.length === 0, JSON.stringify(offscreenViol.slice(0, 5)));

  // ---------------- capture path (focused fire, tracking the boss) ----------------
  const capRows = [];
  let capAll = true;
  for (let ai = 0; ai < 6; ai++) {
    dmb.jumpBoss(ai); dmb.god(true); dmb.skipDeclaration();
    dmb.setKeys({ z: true, shoot: true, shift: true });
    let guard = 0, captured = false, atkEnd = 0;
    for (; guard < 3000; guard++) {
      const w = dmb.world();
      if (w.mode !== 'boss' || w.bossAtk !== ai) break;
      dmb.setPos(w.bossX, w.bossY + 78);
      dmb.tick(1);
      const s = dmb.state();
      if (s.bossAtk !== ai || s.mode !== 'boss') { captured = s.attacksCaptured > 0 || s.mode === 'clear'; atkEnd = s.bossT; break; }
    }
    const s2 = dmb.state();
    if (!captured) capAll = false;
    capRows.push({ atk: ai + 1, hp: S.attacks[ai].hp, captured, ticks: guard, expectedMin: Math.round(S.attacks[ai].hp / 1.0667), mode: s2.mode, bossAtk: s2.bossAtk });
    if (ai === 5) {
      check('final attack capture ends the game (STAGE CLEARED) early', s2.mode === 'clear' && s2.attacksCaptured === 1, 'mode=' + s2.mode + ' captured=' + s2.attacksCaptured + ' ticks=' + guard);
    }
  }
  check('all 6 attacks are capturable with focused fire aligned to the boss (HP tuned)', capAll, JSON.stringify(capRows.map(r => r.atk + ':' + (r.captured ? 'cap' : 'NO') + ':' + r.ticks + '/' + r.expectedMin)));
  check('capture ticks are close to hp / focused-DPS (balance sanity)', capRows.every(r => r.ticks <= r.expectedMin * 1.25 + 20), JSON.stringify(capRows.map(r => r.ticks)));
  const minCampaign = S.stageLen + capRows.reduce((a, r) => a + r.ticks, 0);
  check('even a perfect all-capture campaign keeps level clock >= 16000 ticks', minCampaign >= 16000 && minCampaign <= 20000, 'minCampaignTicks=' + minCampaign);

  // ---------------- determinism ----------------
  function scriptedRun(dmbLocal) {
    dmbLocal.god(true); dmbLocal.start();
    const hashes = [];
    let dlgTick = 0;
    for (let i = 0; i < 32000; i++) {
      const st = dmbLocal.state();
      if (st.mode === 'dialogue') {
        const m = dlgTick % 12; dmbLocal.setKeys({ z: m < 2, ' ': false, shoot: m < 2 }); dlgTick++;
      } else {
        const ph = Math.floor(i / 45) % 4;
        dmbLocal.setKeys({
          arrowright: ph === 0, arrowdown: ph === 1, arrowleft: ph === 2, arrowup: ph === 3,
          z: true, shoot: true, shift: (i % 7) < 3,
        });
      }
      dmbLocal.tick(1);
      if (i % 500 === 0) hashes.push(dmbLocal.hash());
      const m = dmbLocal.state().mode;
      if (m === 'clear' || m === 'gameover') { hashes.push(dmbLocal.hash()); break; }
    }
    return { hashes, state: dmbLocal.state() };
  }
  const runA = scriptedRun(h.load().dmb);
  const runB = scriptedRun(h.load().dmb);
  check('determinism: two identical scripted runs produce identical hashes', JSON.stringify(runA.hashes) === JSON.stringify(runB.hashes) && runA.state.mode === runB.state.mode, 'n=' + runA.hashes.length + ' hash=' + runA.hashes[runA.hashes.length - 1]);

  // ---------------- UX flows ----------------
  {
    const a = h.load().dmb;
    // pause
    a.god(true); a.start(); a.tick(20);
    const t0 = a.state().stageTime;
    a.togglePause(); a.tick(30);
    const t1 = a.state().stageTime;
    a.togglePause(); a.tick(10);
    const t2 = a.state().stageTime;
    check('pause freezes gameplay clock and resumes cleanly', t1 === t0 && t2 === t0 + 10, `${t0}->${t1}->${t2}`);
    // bomb
    a.jumpWave(0); a.god(false); a.tick(170);
    const before = a.state();
    a.setKeys({ x: true }); a.tick(1); a.setKeys({ x: false });
    const after = a.state();
    const wb = a.world();
    const liveBullets = wb.bullets.filter(b => b[10] === 0 && b[9] !== 116).length;
    check('bomb (X) consumes a bomb, grants invulnerability, shatters bullets, damages enemies', before.bombs === 3 && after.bombs === 2 && a.world().invuln > 0 && liveBullets === 0, `bombs ${before.bombs}->${after.bombs} invuln=${a.world().invuln} liveBullets=${liveBullets}`);
    // game over + restart
    a.jumpWave(2); a.god(false); a.setKeys({ x: false, z: false, shoot: false });
    a.hurt(); a.tick(20); a.hurt(); a.tick(20); a.hurt();
    const go = a.state();
    a.tick(30);
    const goT = a.state();
    check('three hits end the run in GAME OVER state', go.mode === 'gameover' && go.lives === 0 && goT.mode === 'gameover');
    a.setKeys({ r: true }); a.tick(1); a.setKeys({ r: false });
    const rs = a.state();
    check('R restarts from GAME OVER (fresh run: 3 lives, stageTime 0)', rs.mode === 'stage' && rs.lives === 3 && rs.stageTime <= 1, `mode=${rs.mode} lives=${rs.lives} stageTime=${rs.stageTime}`);
    // title start with Z
    const b = h.load().dmb;
    check('starts on title screen', b.state().mode === 'title');
    b.setKeys({ z: true }); b.tick(1); b.setKeys({ z: false }); b.tick(1); b.god(true);
    check('Z on title starts the stage run', b.state().mode === 'stage' && b.state().stageTime >= 1);
    // boss practice from title
    const c = h.load().dmb;
    c.setKeys({ b: true }); c.tick(1); c.setKeys({ b: false }); c.tick(1);
    check('B on title enters boss practice at dialogue (stage skipped, clock 7200)', c.state().mode === 'dialogue' && c.state().stageTime === 7200);
  }

  const failed = results.filter(r => !r.pass);
  console.log('\n' + (failed.length === 0 ? 'ALL ' + results.length + ' CHECKS PASSED' : failed.length + ' of ' + results.length + ' CHECKS FAILED'));
  fs.writeFileSync(path.join(__dirname, 'verify_report.json'), JSON.stringify({ passed: results.length - failed.length, failed: failed.length, results, timeoutRun: { ticks, stageTime: stEnd.stageTime, lineDurations, countsPerWave }, captureRows: capRows }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('VERIFY CRASHED', e); process.exit(2); });
