// Structural + determinism verification for the deliverable.
// Run: node tools/verify.js
'use strict';
const fs = require('fs');
const path = require('path');
const { load } = require('./harness.js');

let fails = 0, passes = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (extra !== undefined ? '  [' + extra + ']' : ''));
  if (cond) passes++; else fails++;
}
const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');

// ---------------------------------------------------------------- static
console.log('== static ==');
check('no Math.random() anywhere', !/Math\.random/.test(html));
check('exactly one <script> block', (html.match(/<script/g) || []).length === 1);
check('no external resources', !/<(script|img|audio|link|iframe)[^>]+(src|href)\s*=/i.test(html));
check('header: Seed', /\/\/\s+Seed: 42/.test(html));
check('header: Controls', /\/\/\s+Controls:/.test(html));
check('header: Structure', /\/\/\s+Structure:/.test(html));
check('header: timeline map', /TIMELINE MAP/.test(html));
check('GAME OVER text', /GAME OVER/.test(html));
check('STAGE CLEARED text', /STAGE CLEARED/.test(html));
check('refresh instruction', /REFRESH \(F5\)/.test(html));
check('restart instruction', /PRESS R TO RESTART/.test(html));
check('semi-transparent dialogue box', /globalAlpha = 0\.86/.test(html));
check('speaker card names', /HATSUNE MIKU/.test(html) && /KASANE TETO/.test(html));

// ---------------------------------------------------------------- structure
console.log('== structure ==');
{
  const g = load();
  const waves = g.waves;
  check('10 waves', waves.length === 10, waves.length);
  check('wave timeline contiguous 0..7200',
    waves[0].start === 0 && waves[waves.length - 1].end === 7200 &&
    waves.every((w, i) => i === 0 || w.start === waves[i - 1].end),
    waves.map(w => w.start + '-' + w.end).join(','));
  check('wave names unique', new Set(waves.map(w => w.name)).size === 10);
  const atks = g.atks;
  check('6 boss attacks', atks.length === 6, atks.length);
  check('attack order NS,S,NS,S,NS,S', atks.map(a => a.kind).join(',') === 'NS,S,NS,S,NS,S', atks.map(a => a.kind).join(','));
  check('attack names unique', new Set(atks.map(a => a.name)).size === 6, atks.map(a => a.name).join(' | '));
  const total = atks.reduce((a, b) => a + b.dur, 0);
  check('boss pattern duration 10800 (3:00)', total === 10800, total);
  const full = 7200 + atks.reduce((a, b) => a + b.decl + b.dur, 0);
  check('stage+boss = 18350 ticks (5:06)', full === 18350, full);
  check('spell cards have sub-phases', atks.filter(a => a.kind === 'S').every(a => a.subs && a.subs.length >= 4));
  check('sub-phase banners unique within spell', atks.filter(a => a.kind === 'S').every(a => new Set(a.subs.map(s => s[1])).size === a.subs.length));
  check('dialogue 12 lines', g.dialogueLines.length === 12, g.dialogueLines.length);
  check('dialogue alternates speakers', g.dialogueLines.every((l, i) => l.who === (i % 2 === 0 ? 'miku' : 'teto')));
  const maxLine = Math.max(...g.dialogueLines.map(l => l.text.length));
  check('dialogue lines fit the box (<= 100 chars)', maxLine <= 100, maxLine);
  check('7 music tracks incl. boss2 (final) + clear/over', ['title', 'stage', 'dialogue', 'boss', 'boss2', 'clear', 'over'].every(n => g.tracks[n]));
  check('all tracks are whole bars', Object.values(g.tracks).every(t => t.steps % 16 === 0), Object.entries(g.tracks).map(([k, t]) => k + ':' + t.steps).join(' '));
  check('every track part spans the whole track', Object.values(g.tracks).every(t => t.parts.every(p => p.steps === t.steps)));
  check('sprites decoded', Object.keys(g.sprites).length === 42, Object.keys(g.sprites).length);
}

// ---------------------------------------------------------------- full god run
function godRun(opts) {
  opts = opts || {};
  const g = load();
  g.god(true);
  g.down('ok'); g.tick(1); g.up('ok');           // start from title
  const events = [];
  let prevState = g.gameState;
  let stageAtDialogue = -1, stageAfterDialogue = -1;
  const attackLog = [];
  const waveLog = [];
  let curPhase = -1, phaseStart = -1, phasePeak = 0;
  let curWave = -1, wavePeak = 0, waveTicks = 0, waveBulletsSum = 0;
  let bulletsAtDialogue = -1, entitiesAtDialogue = -1;
  let maxBullets = 0, maxEntities = 0;
  let bad = null;
  const sample = [];
  const spawnViol = [];
  let prevOn = [];
  let prevPos = [];
  let tick = 0;
  // roll a hash over gameplay state (never reads render output)
  let h = 2166136261;
  function mix(n) { const x = (n | 0); h = Math.imul(h ^ (x & 0xffff), 16777619); h = Math.imul(h ^ (x >>> 16), 16777619); }
  const inputScript = opts.inputScript || [];
  for (let i = 0; i < 40000; i++) {
    // scripted inputs
    for (const inp of inputScript) {
      if (inp.tick === i) { if (inp.down) g.down(inp.key); if (inp.up) g.up(inp.key); }
    }
    if (g.gameState === 'dialogue') {
      if (stageAtDialogue < 0) {
        stageAtDialogue = g.stageTime;
        bulletsAtDialogue = g.bulletCount;
        entitiesAtDialogue = g.entities.length;
      }
      // press ok to advance dialogue (twice: complete + next)
      g.down('ok'); g.tick(1); g.up('ok');
      if (g.gameState === 'dialogue') { g.tick(1); }
      if (stageAfterDialogue < 0 && g.gameState !== 'dialogue') stageAfterDialogue = g.stageTime;
      if (g.gameState === 'boss' && attackLog.length === 0) {
        // nothing special
      }
      tick++;
      continue;
    }
    if (g.gameState === 'clear' || g.gameState === 'over' || g.gameState === 'dying') break;
    const st = g.gameState;
    const stT = g.stageTime;
    const bs = g.entities.map(e => [e.x, e.y, e.hp]);
    // record new bullets for the emitter-locality check
    const pool = g.bulletPool;
    const nowOn = [], nowPos = [];
    for (let k = 0; k < pool.length; k++) {
      const b = pool[k];
      if (b.on) { nowOn.push(k); nowPos.push([b.x, b.y]); }
    }
    g.tick(1);
    // emitter locality: new bullets must be near an emitter, a wall row, or a parent
    if (opts.checkSpawns) {
      for (let k = 0; k < pool.length; k++) {
        const b = pool[k];
        if (!b.on) continue;
        if (prevOn.indexOf(k) >= 0) continue;
        // is it a wall (`spade` spawned in a row) or split child (candy)?
        let ok = b.y <= 270 && b.y >= 100 ? true : false;
        if (!ok) {
          let best = 1e9;
          for (const e of g.entities) best = Math.min(best, Math.hypot(b.x - e.x, b.y - e.y));
          if (g.boss.active) best = Math.min(best, Math.hypot(b.x - g.boss.x, b.y - g.boss.y));
          if (best < 80) ok = true;
        }
        if (!ok && b.kind === 'candy') {
          // split child: must be near where the lollipop was
          for (let q = 0; q < nowOn.length; q++) {
            if (Math.hypot(b.x - nowPos[q][0], b.y - nowPos[q][1]) < 60) { ok = true; break; }
          }
        }
                if (!ok) spawnViol.push({ tick: i, kind: b.kind, x: Math.round(b.x), y: Math.round(b.y), state: g.gameState });
      }
    }
    prevOn = nowOn.slice(); prevPos = nowPos;
    tick++;
    // state validity
    const p = g.player;
    if (!isFinite(p.x) || !isFinite(p.y)) bad = 'player NaN';
    if (g.bulletCount > maxBullets) maxBullets = g.bulletCount;
    if (g.entities.length > maxEntities) maxEntities = g.entities.length;
    if (g.gameState !== prevState) {
      events.push({ from: prevState, to: g.gameState, stageTime: g.stageTime });
      prevState = g.gameState;
    }
    // hash
    mix(g.stageTime); mix(Math.round(p.x * 4)); mix(Math.round(p.y * 4)); mix(p.lives); mix(p.graze); mix(Math.round(p.score)); mix(g.bulletCount); mix(Math.round(g.boss.hp));
    for (const e of g.entities) { mix(Math.round(e.x)); mix(Math.round(e.y)); mix(e.hp); }
    for (let k = 0; k < pool.length; k += 97) { const b = pool[k]; if (b.on) { mix(Math.round(b.x)); mix(Math.round(b.y)); } }
    if (opts.render && i % 3 === 0) g.render();
    // wave accounting
    if (g.gameState === 'stage') {
      if (g.waveIndex !== curWave) {
        if (curWave >= 0) waveLog.push({ wave: curWave, ticks: waveTicks, peak: wavePeak, avg: Math.round(waveBulletsSum / Math.max(1, waveTicks)) });
        curWave = g.waveIndex; wavePeak = 0; waveTicks = 0; waveBulletsSum = 0;
      }
      waveTicks++; wavePeak = Math.max(wavePeak, g.bulletCount); waveBulletsSum += g.bulletCount;
    } else if (g.gameState === 'boss') {
      if (curWave >= 0) { waveLog.push({ wave: curWave, ticks: waveTicks, peak: wavePeak, avg: Math.round(waveBulletsSum / Math.max(1, waveTicks)) }); curWave = -1; }
      if (g.boss.phase !== curPhase) {
        if (curPhase >= 0) attackLog.push({ phase: curPhase + 1, ticks: phaseStart < 0 ? 0 : stT - phaseStart, peak: phasePeak, name: g.atks[curPhase].name, kind: g.atks[curPhase].kind });
        curPhase = g.boss.phase; phaseStart = stT; phasePeak = 0;
      }
      phasePeak = Math.max(phasePeak, g.bulletCount);
      sample.push([g.stageTime, g.bulletCount]);
    }
  }
  if (curPhase >= 0) attackLog.push({ phase: curPhase + 1, ticks: g.stageTime - phaseStart, peak: phasePeak, name: g.atks[curPhase].name, kind: g.atks[curPhase].kind });
  return { g, events, attackLog, waveLog, stageAtDialogue, stageAfterDialogue, bulletsAtDialogue, entitiesAtDialogue, maxBullets, maxEntities, bad, hash: h >>> 0, spawnViol, sample };
}

console.log('== god run (no shooting, auto-dialogue) ==');
const run = godRun({ checkSpawns: true });
const g = run.g;
check('reaches STAGE CLEARED', g.gameState === 'clear', g.gameState);
check('final level time 18350 ticks (5:06)', g.stageTime === 18350, g.stageTime);
check('clearTime within 16000-20000', g.clearTime >= 16000 && g.clearTime <= 20000, g.clearTime);
check('events: stage->dialogue->boss->clear',
  run.events.map(e => e.to).join('>') === 'dialogue>boss>clear', run.events.map(e => e.from + '->' + e.to + '@' + e.stageTime).join(' '));
check('dialogue froze the level clock', run.stageAtDialogue === 7200 && run.stageAfterDialogue === 7200, run.stageAtDialogue + ' -> ' + run.stageAfterDialogue);
check('field clean when dialogue starts', run.bulletsAtDialogue === 0 && run.entitiesAtDialogue === 0, 'bullets=' + run.bulletsAtDialogue + ' entities=' + run.entitiesAtDialogue);
check('10 waves logged', run.waveLog.length === 10, run.waveLog.length);
check('every wave spawns bullets', run.waveLog.every(w => w.peak >= 8), run.waveLog.map(w => w.peak).join(','));
check('every wave lasts 600-780 ticks', run.waveLog.every(w => w.ticks >= 600 && w.ticks <= 780), run.waveLog.map(w => w.ticks).join(','));
check('6 attacks observed', run.attackLog.length === 6, run.attackLog.length);
check('attack order NS,S,NS,S,NS,S', run.attackLog.every((a, i) => a.kind === (i % 2 === 0 ? 'NS' : 'S')), run.attackLog.map(a => a.kind).join(','));
check('attack ticks = decl + 1200/2400 as designed', run.attackLog.every((a, i) => Math.abs(a.ticks - (g.atks[i].decl + g.atks[i].dur)) <= 2), run.attackLog.map(a => a.ticks).join(','));
check('each attack pressured (peak bullets >= 60)', run.attackLog.every(a => a.peak >= 60), run.attackLog.map(a => a.peak).join(','));
check('HUD attack name tracks the attack', g.currentAttackName === g.atks[5].name);
check('max bullets below pool capacity', run.maxBullets < 3200, run.maxBullets);
check('max entities sane', run.maxEntities < 40, run.maxEntities);
check('no NaN positions', run.bad === null, run.bad || 'ok');
check('bullets never appear from nowhere (emitter locality)', run.spawnViol.length === 0,
  run.spawnViol.length ? JSON.stringify(run.spawnViol.slice(0, 4)) : '0 violations');

// ---------------------------------------------------------------- dialogue behaviour
console.log('== dialogue ==');
{
  const g2 = load();
  g2.god(true);
  g2.down('ok'); g2.tick(1); g2.up('ok');
  g2.jumpDialogue();
  const d = g2.dialogue;
  const t0 = g2.stageTime;
  g2.tick(30);
  check('dialogue pauses the stage clock', g2.stageTime === t0, g2.stageTime);
  check('dialogue is active', g2.gameState === 'dialogue' && d.active);
  check('typewriter starts incomplete', d.reveal < d.lines[0].text.length, d.reveal);
  // first press completes the line (does not skip it)
  g2.down('ok'); g2.tick(1); g2.up('ok');
  check('first press completes the line', d.lineIndex === 0 && d.reveal === d.lines[0].text.length, d.reveal);
  // no input => never advances
  g2.tick(600);
  check('dialogue never auto-advances', d.lineIndex === 0, d.lineIndex);
  g2.down('ok'); g2.tick(1); g2.up('ok');
  check('second press advances to next line', d.lineIndex === 1, d.lineIndex);
  // advance through the rest
  let guard = 0;
  while (g2.gameState === 'dialogue' && guard++ < 100) {
    g2.down('ok'); g2.tick(1); g2.up('ok');
    g2.tick(2);
  }
  check('dialogue ends into the boss fight', g2.gameState === 'boss' && g2.boss.active, g2.gameState);
  check('stage clock resumes at 7200', g2.stageTime >= 7200, g2.stageTime);
  check('dialogue box is semi-transparent in render', /'rgba\(8,4,22,0\.5\)'/.test(html) || /globalAlpha = 0\.86/.test(html));
}

// ---------------------------------------------------------------- determinism
console.log('== determinism ==');
function scriptRun(script, render) {
  return godRun({ inputScript: script, render: render });
}
const scriptA = [
  { tick: 200, down: true, key: 'left' }, { tick: 320, down: false, key: 'left' },
  { tick: 400, down: true, key: 'right' }, { tick: 560, down: false, key: 'right' },
  { tick: 900, down: true, key: 'shoot' }, { tick: 1400, down: false, key: 'shoot' },
  { tick: 2000, down: true, key: 'up' }, { tick: 2100, down: false, key: 'up' },
  { tick: 2600, down: true, key: 'right' }, { tick: 2900, down: false, key: 'right' },
  { tick: 3400, down: true, key: 'left' }, { tick: 3700, down: false, key: 'left' }
];
const rA1 = scriptRun(scriptA, false);
const rA2 = scriptRun(scriptA, false);
const rA3 = scriptRun(scriptA, true);   // render interleaved
check('same seed + same inputs = identical hash (2 runs)', rA1.hash === rA2.hash, rA1.hash + ' vs ' + rA2.hash);
check('rendering never changes the simulation', rA1.hash === rA3.hash, rA1.hash + ' vs ' + rA3.hash);
const scriptB = scriptA.slice();
scriptB[0] = { tick: 200, down: true, key: 'right' };
scriptB[1] = { tick: 320, down: false, key: 'right' };
const rB = scriptRun(scriptB, false);
check('different inputs = different run', rA1.hash !== rB.hash, rA1.hash + ' vs ' + rB.hash);

// ---------------------------------------------------------------- hit / game over path
console.log('== damage & game over ==');
{
  const g3 = load();
  g3.down('ok'); g3.tick(1); g3.up('ok');
  g3.jumpStage(0);
  const lives0 = g3.player.lives;
  let sawHit = false, sawInvuln = false, over = false, guard = 0;
  while (guard++ < 9000 && g3.gameState === 'stage') {
    g3.player.x = 240; g3.player.y = 200; // park in the bullets, never move
    g3.tick(1);
    if (g3.player.lives < lives0) { sawHit = true; if (g3.player.invuln > 0) sawInvuln = true; }
  }
  check('player takes hits when standing in bullets', sawHit);
  check('hit grants invulnerability frames', sawInvuln);
  check('0 lives -> dying -> GAME OVER', g3.gameState === 'dying' || g3.gameState === 'over' || g3.gameState === 'clear', g3.gameState);
  let guard2 = 0;
  while (guard2++ < 400 && (g3.gameState === 'dying')) g3.tick(1);
  check('dying resolves to GAME OVER', g3.gameState === 'over', g3.gameState);
  // restart with R
  g3.down('restart'); g3.tick(1); g3.up('restart');
  check('R restarts from GAME OVER', g3.gameState === 'stage' && g3.stageTime === 0 && g3.player.lives === 3, g3.gameState + ' t=' + g3.stageTime);
}

// ---------------------------------------------------------------- shooting damages the boss
console.log('== shooting ==');
{
  const g4 = load();
  g4.god(true);
  g4.down('ok'); g4.tick(1); g4.up('ok');
  g4.jumpBoss(0, 60);
  const hp0 = g4.boss.hp;
  g4.player.x = g4.boss.x; g4.player.y = 420;
  g4.down('shoot');
  for (let i = 0; i < 120; i++) { g4.player.x = g4.boss.x; g4.tick(1); }
  g4.up('shoot');
  check('shots damage the boss', g4.boss.hp < hp0, hp0 + ' -> ' + g4.boss.hp);
  check('score increases when hitting', g4.player.score > 0, g4.player.score);
  // phase ends early when HP reaches 0
  g4.jumpBoss(0, 100);
  g4.player.x = g4.boss.x; g4.player.y = 420;
  g4.down('shoot');
  let guard = 0;
  while (guard++ < 1500 && g4.boss.phase === 0) { g4.player.x = g4.boss.x; g4.tick(1); }
  g4.up('shoot');
  check('depleting HP ends the attack early', g4.boss.phase === 1 && g4.boss.atkT < 1200, 'phase=' + g4.boss.phase + ' atkT=' + g4.boss.atkT);
  check('phase transition resets HP and timer', g4.boss.hp === g4.atks[1].hp && g4.boss.atkT < 120, g4.boss.hp + '/' + g4.boss.atkT);
}

// ---------------------------------------------------------------- pause
console.log('== pause ==');
{
  const g5 = load();
  g5.god(true);
  g5.down('ok'); g5.tick(1); g5.up('ok');
  g5.jumpStage(1500);
  g5.tick(30);
  const t0 = g5.stageTime;
  g5.down('pause'); g5.tick(1); g5.up('pause');
  g5.tick(120);
  check('pause freezes the level clock', g5.stageTime === t0, g5.stageTime);
  g5.down('pause'); g5.tick(1); g5.up('pause');
  g5.tick(30);
  check('unpause resumes', g5.stageTime === t0 + 31, g5.stageTime);
}

// ---------------------------------------------------------------- attack detail: breathers & variety
console.log('== attack detail ==');
{
  const r = godRun({});
  // breather check on spell cards: bullets alive during the 60 tick breath windows
  const g6 = load();
  g6.god(true);
  g6.down('ok'); g6.tick(1); g6.up('ok');
  const cards = [
    { ai: 1, wins: [[420, 480], [900, 960], [1380, 1440], [1860, 1920], [2280, 2400]] },
    { ai: 3, wins: [[360, 460], [800, 900], [1240, 1340], [1680, 1780], [2120, 2260]] },
    { ai: 5, wins: [[480, 540], [1020, 1080], [1560, 1620], [2100, 2160]] }
  ];
  for (const card of cards) {
    for (const w of card.wins) {
      const ai = card.ai;
      const off = g6.atks[ai].decl;   // windows are in pattern time; jumps use attack time
      g6.jumpBoss(ai, w[0] + off - 1);   // next tick lands exactly on pt = w[0]
      let spawned = 0;
      let before = g6.bulletCount;
      for (let k = w[0] + off; k < w[1] + off; k++) {
        g6.tick(1);
        if (g6.bulletCount > before) spawned += g6.bulletCount - before;
        before = g6.bulletCount;
      }
      // bullets may still be flying from before, but nothing NEW should be fired
      const A = g6.atks[ai];
      check('spell ' + (ai + 1) + ' breather ' + w[0] + '-' + w[1] + ' fires nothing new', spawned === 0, spawned);
    }
  }
}

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
