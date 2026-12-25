// Headless harness: runs qwen435B/index.html's <script> inside a vm with
// stubbed DOM/canvas/audio so the game logic can be simulated in Node.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML = path.resolve(__dirname, '..', 'index.html');

function makeCtx() {
  const grad = { addColorStop() {} };
  const ctx = {
    canvas: { width: 480, height: 640 },
    globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '10px sans',
    textAlign: 'left', textBaseline: 'alphabetic',
    shadowBlur: 0, shadowColor: '', lineJoin: 'miter', lineCap: 'butt',
    imageSmoothingEnabled: true,
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setTransform() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, fill() {}, stroke() {}, clip() {},
    drawImage() {}, fillText() {}, strokeText() {}, setLineDash() {}, getLineDash() { return []; },
    createRadialGradient() { return grad; }, createLinearGradient() { return grad; },
    createPattern() { return null; },
    measureText(s) { return { width: String(s).length * 7 }; },
  };
  return ctx;
}

function load(file) {
  const html = fs.readFileSync(file || HTML, 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) throw new Error('no <script> block found');
  const code = m[1];

  const listeners = {};
  const sandbox = {
    document: {
      getElementById: () => ({ getContext: () => makeCtx(), width: 480, height: 640 }),
      createElement: () => ({ width: 0, height: 0, getContext: () => makeCtx() }),
    },
    window: {
      addEventListener: (k, fn) => { (listeners[k] = listeners[k] || []).push(fn); },
    },
    requestAnimationFrame() { return 0; },
    performance: { now: () => 0 },
    console,
  };
  sandbox.window.AudioContext = undefined; // audio stays silent & guarded
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(file || HTML) });
  const g = sandbox.window.__DMB;
  if (!g) throw new Error('window.__DMB debug hook missing');
  return g;
}

module.exports = { load, makeCtx };