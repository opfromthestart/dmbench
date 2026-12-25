// Headless harness: runs index.html's <script> inside a node vm with stubbed
// DOM / canvas / audio so the whole game logic can be simulated deterministically.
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
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
    getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    measureText(s) { return { width: String(s).length * 7 }; },
  };
  return ctx;
}

function makeCanvas(w, h) {
  const cv = { width: w || 300, height: h || 150, style: {}, _ctx: null };
  cv.getContext = () => { if (!cv._ctx) cv._ctx = makeCtx(); cv._ctx.canvas = cv; return cv._ctx; };
  cv.addEventListener = () => {};
  return cv;
}

function load(file) {
  const html = fs.readFileSync(file || HTML, 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) throw new Error('no <script> block found');
  const code = m[1];
  const listeners = {};
  const gameCanvas = makeCanvas(480, 640);
  const sandbox = {
    document: {
      getElementById: (id) => (id === 'game' ? gameCanvas : null),
      createElement: (tag) => makeCanvas(0, 0),
      addEventListener: () => {},
      body: makeCanvas(0, 0),
    },
    window: {
      addEventListener: (k, fn) => { (listeners[k] = listeners[k] || []).push(fn); },
      AudioContext: undefined, webkitAudioContext: undefined,
    },
    requestAnimationFrame() { return 0; },
    performance: { now: () => 0 },
    console, Math, Object, Array, String, Number, JSON, Date, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite,
    Uint8ClampedArray, Float32Array, Int32Array,
  };
  sandbox.globalThis = sandbox;
  sandbox.window.__listeners = listeners;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(file || HTML) });
  const g = sandbox.window.__DMB;
  if (!g) throw new Error('window.__DMB debug hook missing');
  g._listeners = listeners;
  g._sandbox = sandbox;
  return g;
}

module.exports = { load, makeCtx, makeCanvas };
