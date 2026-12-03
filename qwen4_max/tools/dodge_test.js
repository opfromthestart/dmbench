// Stronger fairness probe: model-predictive dodger (samples 9 moves, projects
// bullets 10 ticks ahead, maximizes worst-case clearance). Not a human, but a
// much better lower bound than a gradient dodger. Reports deaths per section.
// Usage: node dodge_test.js [stage|boss|all]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let SCRIPT = HTML.match(/<script>([\s\S]*)<\/script>/)[1];
SCRIPT += '\n;window.__TEST__ = { get bullets(){return bullets;}, get entities(){return entities;}, get player(){return player;}, get boss(){return boss;}, get gameState(){return gameState;}, get totalTicks(){return totalTicks;}, get stageTime(){return stageTime;}, get bossAttackIndex(){return bossAttackIndex;}, get bossPhaseTimer(){return bossPhaseTimer;}, get waveIndex(){return waveIndex;}, get graze(){return graze;}, get score(){return score;}, get dialogueState(){return dialogueState;}, ATTACKS };\n';

function makeCtx() {
  const gradient = { addColorStop() {} };
  const target = { measureText: t => ({ width: String(t).length * 7 }), createLinearGradient: () => gradient, createRadialGradient: () => gradient, createPattern: () => gradient, getImageData: () => ({ data: new Uint8ClampedArray(4) }) };
  return new Proxy(target, { get(t, k) { if (k in t) return t[k]; return typeof k === 'string' ? function () {} : undefined; }, set(t, k, v) { t[k] = v; return true; } });
}
function makeCanvas() { return { width: 0, height: 0, style: {}, _ctx: null, getContext() { if (!this._ctx) this._ctx = makeCtx(); return this._ctx; } }; }
function param(v) { return { value: v || 0, setValueAtTime() { return this; }, linearRampToValueAtTime() { return this; }, exponentialRampToValueAtTime() { return this; } }; }
function node() { return { connect() { return this; }, disconnect() {}, start() {}, stop() {}, type: '', frequency: param(440), detune: param(0), Q: param(1), gain: param(1), buffer: null }; }
class FakeAudio {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  createGain() { return node(); } createOscillator() { return node(); } createBufferSource() { return node(); } createBiquadFilter() { return node(); }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
}
function boot() {
  const mainCanvas = makeCanvas(); mainCanvas.width = 480; mainCanvas.height = 640;
  const listeners = {};
  const sandbox = {
    console, performance: { now: () => 0 }, requestAnimationFrame() {}, location: { reload() {} },
    document: { getElementById: () => mainCanvas, createElement: () => makeCanvas(), addEventListener() {} },
    AudioContext: FakeAudio, setTimeout, clearTimeout,
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  vm.createContext(sandbox);
  vm.runInContext(SCRIPT, sandbox, { filename: 'game.js' });
  return sandbox;
}
const D = sb => sb.window.__DMB, T = sb => sb.window.__TEST__;

const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
function mpcKeys(sb, cfg) {
  const tt = T(sb), p = tt.player;
  const margin = cfg.margin, horizon = cfg.horizon || 10, speed = 4.5;
  const near = [];
  for (const b of tt.bullets) {
    const dx = b.x - p.x, dy = b.y - p.y;
    if (dx * dx + dy * dy < 170 * 170) near.push(b);
  }
  const enear = [];
  for (const e of tt.entities) {
    const dx = e.x - p.x, dy = e.y - p.y;
    if (dx * dx + dy * dy < 130 * 130) enear.push(e);
  }
  let best = [0, 0], bestScore = -1e18;
  for (const [dx, dy] of DIRS) {
    let minClear = 1e9;
    for (let h = 1; h <= horizon; h++) {
      const px = Math.max(12, Math.min(468, p.x + dx * speed * h));
      const py = Math.max(20, Math.min(626, p.y + dy * speed * h));
      for (const b of near) {
        const grav = b.gravity ? 0.5 * b.gravity * h * h : 0;
        const bx = b.x + b.vx * h, by = b.y + b.vy * h + grav;
        const ddx = px - bx, ddy = py - by;
        const dist = Math.sqrt(ddx * ddx + ddy * ddy);
        const d = b.wave
          ? Math.abs(dist - Math.min(b.wave.maxR, b.r + b.wave.grow * h)) - 2.5 - margin
          : dist - b.r - 2.5 - margin;
        if (d < minClear) minClear = d;
      }
      for (const e of enear) {
        const ddx = px - e.x, ddy = py - e.y;
        const d = Math.sqrt(ddx * ddx + ddy * ddy) - e.r - 5;
        if (d < minClear) minClear = d;
      }
      if (minClear < -20) break;
    }
    const cx = p.x + dx * speed * horizon, cy = p.y + dy * speed * horizon;
    let score = Math.min(minClear, 55) * 2.2;
    score -= Math.abs(cx - 240) * cfg.centerBias * 0.02 + Math.abs(cy - 535) * cfg.centerBias * 0.035;
    if (minClear < 0) score -= 600 + minClear * 8;
    if (dx === 0 && dy === 0) score += 1.5; // prefer stillness when safe
    if (score > bestScore) { bestScore = score; best = [dx, dy]; }
  }
  const keys = { shoot: true };
  if (best[0] > 0.3) keys['arrowright'] = true; else if (best[0] < -0.3) keys['arrowleft'] = true;
  if (best[1] > 0.3) keys['arrowdown'] = true; else if (best[1] < -0.3) keys['arrowup'] = true;
  if (cfg.focus && bestScore > 40) keys['shift'] = true;
  return keys;
}

function runStage(cfg) {
  const sb = boot();
  let lastLives = 3;
  const deaths = {};
  let lastSection = '';
  for (let tick = 0; tick < 24000; tick++) {
    const s0 = D(sb).snap();
    const section = s0.bossActive ? (s0.bossDying > 0 ? 'bossDeath' : 'ATK' + s0.attackIndex) : (s0.dialogue ? 'dialogue' : 'W' + (s0.wave + 1));
    D(sb).clearKeys();
    D(sb).setKeys(mpcKeys(sb, cfg));
    D(sb).tick(1);
    const s = D(sb).snap();
    if (s.lives < lastLives) { deaths[section] = (deaths[section] || 0) + (lastLives - s.lives); lastLives = s.lives; }
    if (s.gameState !== 'play') {
      return { cfg, end: s.gameState, ticks: s.totalTicks, deaths, graze: s.graze, score: s.score };
    }
  }
  const s = D(sb).snap();
  return { cfg, end: 'timeout', ticks: s.totalTicks, deaths, graze: s.graze, score: s.score };
}
function runBossAtk(i, cfg) {
  const sb = boot();
  D(sb).jumpBoss(i);
  let lastLives = 3, deaths = 0;
  const dur = T(sb).ATTACKS[i].dur + 75;
  for (let tick = 0; tick < dur; tick++) {
    D(sb).clearKeys();
    D(sb).setKeys(mpcKeys(sb, cfg));
    D(sb).tick(1);
    const s = D(sb).snap();
    if (s.lives < lastLives) { deaths += lastLives - s.lives; lastLives = s.lives; }
    if (s.gameState !== 'play') break;
  }
  return { atk: i, kind: T(sb).ATTACKS[i].kind, cfg: cfg.name, deaths, graze: T(sb).graze };
}

const mode = process.argv[2] || 'all';
const cfgs = [
  { name: 'std', margin: 4, centerBias: 1 },
  { name: 'cautious', margin: 8, centerBias: 0.6 },
  { name: 'loose', margin: 2, centerBias: 1.6 },
];
if (mode === 'stage' || mode === 'all') {
  console.log('=== MPC dodger: full stage+boss runs ===');
  for (const cfg of cfgs) console.log(JSON.stringify(runStage(cfg)));
}
if (mode === 'boss' || mode === 'all') {
  console.log('=== MPC dodger: per boss attack ===');
  for (let i = 0; i < 6; i++) for (const cfg of cfgs) console.log(JSON.stringify(runBossAtk(i, cfg)));
}