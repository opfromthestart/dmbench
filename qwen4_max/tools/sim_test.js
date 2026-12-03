// Headless simulation harness for qwen4_max/index.html
// Stubs DOM/canvas/WebAudio, runs the real game script in a vm, and checks:
//   A) structure: 10 waves, 10-line dialogue, NS/S/NS/S/NS/S, runtime budget
//   B) determinism: identical scripted inputs -> identical state hashes
//   C) fairness: gradient-dodger autopilot survives each section reasonably
// Usage: node sim_test.js [structure|determinism|fairness|all]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = HTML.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.error('no script tag found'); process.exit(1); }
let SCRIPT = m[1];
// test-only export of internals (not part of the shipped file)
SCRIPT += '\n;window.__TEST__ = { get bullets(){return bullets;}, get entities(){return entities;}, get pbullets(){return pbullets;}, get player(){return player;}, get boss(){return boss;}, get rng(){return rng;}, get gameState(){return gameState;}, get stageTime(){return stageTime;}, get totalTicks(){return totalTicks;}, get currentAttackName(){return currentAttackName;}, get bossAttackIndex(){return bossAttackIndex;}, get bossPhaseTimer(){return bossPhaseTimer;}, get dialogueState(){return dialogueState;}, get waveIndex(){return waveIndex;}, get graze(){return graze;}, get score(){return score;}, ATTACKS, WAVES };\n';

if (/Math\.random/.test(HTML)) { console.error('FAIL: Math.random found in source'); process.exit(1); }

function makeCtx() {
  const gradient = { addColorStop() {} };
  const target = {
    canvas: null,
    measureText: t => ({ width: String(t).length * 7 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => gradient,
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, w * h * 4)) }),
  };
  return new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'string') return function () {};
      return undefined;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
function makeCanvas() {
  const c = { width: 0, height: 0, style: {}, _ctx: null, getContext() { if (!this._ctx) this._ctx = makeCtx(); return this._ctx; }, addEventListener() {} };
  return c;
}
function audioParam(v) {
  return { value: v || 0, setValueAtTime() { return this; }, linearRampToValueAtTime() { return this; }, exponentialRampToValueAtTime() { return this; } };
}
function audioNode(extra) {
  return Object.assign({
    connect() { return this; }, disconnect() {}, start() {}, stop() {},
    type: '', frequency: audioParam(440), detune: audioParam(0), Q: audioParam(1), gain: audioParam(1), buffer: null,
  }, extra || {});
}
class FakeAudioContext {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  createGain() { return audioNode(); }
  createOscillator() { return audioNode(); }
  createBufferSource() { return audioNode(); }
  createBiquadFilter() { return audioNode(); }
  createBuffer(ch, len, rate) { return { numberOfChannels: ch, length: len, sampleRate: rate, getChannelData: () => new Float32Array(len) }; }
}

function makeSandbox() {
  const mainCanvas = makeCanvas();
  mainCanvas.width = 480; mainCanvas.height = 640;
  const listeners = {};
  const sandbox = {
    console,
    performance: { now: () => 0 },
    requestAnimationFrame(cb) { sandbox.__raf = cb; },
    location: { reload() { sandbox.__reloaded = true; } },
    document: {
      getElementById: () => mainCanvas,
      createElement: tag => (tag === 'canvas' ? makeCanvas() : { style: {} }),
      addEventListener() {},
    },
    AudioContext: FakeAudioContext,
    setTimeout, clearTimeout,
    __reloaded: false,
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  sandbox.__listeners = listeners;
  sandbox.__canvas = mainCanvas;
  return sandbox;
}
function boot() {
  const sandbox = makeSandbox();
  vm.createContext(sandbox);
  vm.runInContext(SCRIPT, sandbox, { filename: 'game.js' });
  // first keydown initializes audio (exercises the audio code paths)
  for (const fn of sandbox.__listeners['keydown'] || []) fn({ key: 'z', preventDefault() {} });
  for (const fn of sandbox.__listeners['keyup'] || []) fn({ key: 'z' });
  return sandbox;
}
const D = sb => sb.window.__DMB;
const T = sb => sb.window.__TEST__;

function scriptedKeys(snap, tick) {
  // deterministic movement script: sweep horizontally, occasional focus bursts
  const keys = {};
  keys['shoot'] = true;
  const phase = Math.floor(tick / 240) % 4;
  if (phase === 0) keys['arrowleft'] = true;
  else if (phase === 2) keys['arrowright'] = true;
  else if (phase === 1) keys['arrowup'] = true;
  else keys['arrowdown'] = true;
  if (Math.floor(tick / 90) % 3 === 0) keys['shift'] = true;
  return keys;
}

function runStructure() {
  console.log('=== A) STRUCTURE RUN (god mode, scripted inputs) ===');
  const sb = boot();
  D(sb).god(true);
  const events = [];
  let lastName = '', lastWave = -2, dialogueStart = -1, dialogueEnd = -1, clearTick = -1, dialogueLines = 0;
  const attackLog = [];
  let maxBullets = 0, maxEnemies = 0, nanSeen = false;
  let minBossHpFrac = 1;
  const t0 = Date.now();
  for (let tick = 0; tick < 24000; tick++) {
    D(sb).clearKeys();
    D(sb).setKeys(scriptedKeys(null, tick));
    D(sb).tick(1);
    const s = D(sb).snap();
    const tt = T(sb);
    maxBullets = Math.max(maxBullets, s.bullets);
    maxEnemies = Math.max(maxEnemies, s.enemies);
    if (!Number.isFinite(s.px) || !Number.isFinite(s.py)) nanSeen = true;
    if (s.wave !== lastWave) { lastWave = s.wave; events.push(`t=${s.totalTicks} wave ${s.wave + 1}: ${s.attackName}`); }
    if (s.dialogue && dialogueStart < 0) { dialogueStart = s.totalTicks; dialogueLines = T(sb).dialogueState.lines.length; events.push(`t=${s.totalTicks} DIALOGUE start (${dialogueLines} lines)`); }
    if (!s.dialogue && dialogueStart >= 0 && dialogueEnd < 0 && s.bossActive) { dialogueEnd = s.totalTicks; events.push(`t=${s.totalTicks} DIALOGUE end (${dialogueEnd - dialogueStart} ticks)`); }
    if (s.bossActive && s.bossTransition <= 0 && s.bossDying <= 0 && s.attackName !== lastName) {
      lastName = s.attackName;
      const a = tt.ATTACKS[s.attackIndex];
      attackLog.push({ i: s.attackIndex, kind: a.kind, name: a.name, startTick: s.totalTicks, minHpFrac: 1 });
      events.push(`t=${s.totalTicks} ATTACK ${s.attackIndex} [${a.kind}] ${a.name}`);
    }
    if (attackLog.length && s.bossActive && s.bossDying <= 0) {
      const cur = attackLog[attackLog.length - 1];
      const a = tt.ATTACKS[Math.min(s.attackIndex, 5)];
      if (a && s.bossHp > 0) cur.minHpFrac = Math.min(cur.minHpFrac, s.bossHp / a.hp);
    }
    if (tick % 60 === 0) D(sb).render();
    if (s.gameState === 'clear') { clearTick = s.totalTicks; events.push(`t=${s.totalTicks} STAGE CLEARED score=${s.score} graze=${s.graze}`); break; }
    if (s.gameState === 'over') { events.push(`t=${s.totalTicks} GAME OVER (unexpected in god mode)`); break; }
  }
  const wall = Date.now() - t0;
  console.log(events.join('\n'));
  console.log(`maxBullets=${maxBullets} maxEnemies=${maxEnemies} simWall=${wall}ms`);
  const kinds = attackLog.map(a => a.kind).join(',');
  const checks = [
    ['10 waves observed', lastWave === 9],
    ['dialogue ~910 ticks', dialogueEnd - dialogueStart >= 890 && dialogueEnd - dialogueStart <= 930],
    ['dialogue had 10 lines', dialogueLines === 10],
    ['6 attacks in NS,S,NS,S,NS,S order', kinds === 'NS,S,NS,S,NS,S'],
    ['runtime 16000-20000 ticks', clearTick >= 16000 && clearTick <= 20000],
    ['reached STAGE CLEARED', clearTick > 0],
    ['no NaN player pos', !nanSeen],
    ['bullet cap sane (<1400)', maxBullets < 1400],
    ['boss took HP damage (not all timeouts)', attackLog.some(a => a.minHpFrac < 0.98)],
  ];
  let ok = true;
  for (const [name, pass] of checks) { console.log((pass ? 'PASS' : 'FAIL') + '  ' + name); if (!pass) ok = false; }
  console.log('attack HP minima: ' + attackLog.map(a => `${a.i}:${a.minHpFrac.toFixed(2)}`).join(' '));
  return ok;
}

function runDeterminism() {
  console.log('\n=== B) DETERMINISM (two identical scripted runs) ===');
  function runOnce() {
    const sb = boot();
    D(sb).god(true);
    const hashes = [];
    for (let tick = 0; tick < 20000; tick++) {
      D(sb).clearKeys();
      D(sb).setKeys(scriptedKeys(null, tick));
      D(sb).tick(1);
      if (tick % 2500 === 0 || T(sb).gameState !== 'play') {
        const s = D(sb).snap();
        hashes.push(JSON.stringify(s));
        if (s.gameState !== 'play') break;
      }
    }
    return hashes;
  }
  const a = runOnce(), b = runOnce();
  const same = a.length === b.length && a.every((h, i) => h === b[i]);
  console.log((same ? 'PASS' : 'FAIL') + `  identical state at ${a.length} checkpoints (incl. rng state)`);
  if (!same) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { console.log('first diff at checkpoint', i, '\nA:', a[i], '\nB:', b[i]); break; }
  }
  return same;
}

// gradient dodger: repulsion from predicted bullet positions + walls + center bias
function dodgerKeys(sb, opts) {
  const tt = T(sb), p = tt.player;
  const o = Object.assign({ horizon: 10, radius: 95, wall: 34, bias: 0.16, speed: 'normal' }, opts || {});
  let fx = 0, fy = 0;
  for (const b of tt.bullets) {
    const bx = b.x + b.vx * o.horizon, by = b.y + b.vy * o.horizon;
    const dx = p.x - bx, dy = p.y - by;
    const d2 = dx * dx + dy * dy;
    if (d2 < o.radius * o.radius && d2 > 0.01) {
      const w = 1 / (d2 + 60);
      fx += dx * w * 900; fy += dy * w * 900;
    }
  }
  for (const e of tt.entities) {
    const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 < 70 * 70 && d2 > 0.01) { const w = 1 / (d2 + 80); fx += dx * w * 700; fy += dy * w * 700; }
  }
  if (p.x < o.wall) fx += (o.wall - p.x) * 0.05;
  if (p.x > 480 - o.wall) fx -= (p.x - (480 - o.wall)) * 0.05;
  if (p.y < 60) fy += (60 - p.y) * 0.05;
  if (p.y > 600) fy -= (p.y - 600) * 0.05;
  fx += (240 - p.x) * o.bias * 0.02;
  fy += (520 - p.y) * o.bias * 0.02;
  const keys = { shoot: true };
  const mag = Math.hypot(fx, fy);
  if (mag > 0.25) {
    if (Math.abs(fx) > Math.abs(fy) * 0.45) keys[fx > 0 ? 'arrowright' : 'arrowleft'] = true;
    if (Math.abs(fy) > Math.abs(fx) * 0.45) keys[fy > 0 ? 'arrowdown' : 'arrowup'] = true;
  }
  return keys;
}

function runFairness() {
  console.log('\n=== C) FAIRNESS AUTOPILOT (no god mode; crude dodger = lower bound) ===');
  const results = [];
  // full stage run
  {
    const sb = boot();
    let deaths = 0, lastLives = 3, waveDeaths = {};
    for (let tick = 0; tick < 24000; tick++) {
      D(sb).clearKeys();
      D(sb).setKeys(dodgerKeys(sb));
      D(sb).tick(1);
      const s = D(sb).snap();
      if (s.lives < lastLives) { deaths += lastLives - s.lives; const w = s.bossActive ? 'boss' + s.attackIndex : 'wave' + (s.wave + 1); waveDeaths[w] = (waveDeaths[w] || 0) + (lastLives - s.lives); lastLives = s.lives; }
      if (s.gameState !== 'play') break;
    }
    const s = D(sb).snap();
    results.push({ section: 'FULL RUN', end: s.gameState, ticks: s.totalTicks, deaths, waveDeaths });
  }
  // per boss attack, fresh lives, several dodger personalities
  for (let i = 0; i < 6; i++) {
    for (const pers of [{}, { horizon: 16, radius: 120 }, { horizon: 6, radius: 70, bias: 0.3 }]) {
      const sb = boot();
      D(sb).jumpBoss(i);
      T(sb).player.lives = 3;
      let deaths = 0, lastLives = 3, survived = 0;
      const dur = T(sb).ATTACKS[i].dur + 80;
      for (let tick = 0; tick < dur; tick++) {
        D(sb).clearKeys();
        D(sb).setKeys(dodgerKeys(sb, pers));
        D(sb).tick(1);
        const s = D(sb).snap();
        if (s.lives < lastLives) { deaths += lastLives - s.lives; lastLives = s.lives; }
        if (s.gameState !== 'play') break;
        survived = tick;
      }
      results.push({ section: `ATK${i} ${T(sb).ATTACKS[i].kind}`, pers: JSON.stringify(pers), deaths, survivedTicks: survived });
    }
  }
  for (const r of results) console.log(JSON.stringify(r));
  // heuristic pass: no attack should wipe all 3 lives in under 8s for every personality
  let ok = true;
  const atkRows = results.filter(r => r.section.startsWith('ATK'));
  const byAtk = {};
  for (const r of atkRows) { const k = r.section.split(' ')[0]; (byAtk[k] = byAtk[k] || []).push(r); }
  for (const k of Object.keys(byAtk)) {
    const worst = Math.max(...byAtk[k].map(r => r.deaths));
    const allDeadFast = byAtk[k].every(r => r.deaths >= 3 && r.survivedTicks < 480);
    console.log((allDeadFast ? 'FAIL' : 'PASS') + `  ${k}: worst deaths=${worst} (3 personalities)`);
    if (allDeadFast) ok = false;
  }
  return ok;
}

const mode = process.argv[2] || 'all';
let ok = true;
if (mode === 'structure' || mode === 'all') ok = runStructure() && ok;
if (mode === 'determinism' || mode === 'all') ok = runDeterminism() && ok;
if (mode === 'fairness' || mode === 'all') ok = runFairness() && ok;
console.log('\n' + (ok ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED'));
process.exit(ok ? 0 : 1);