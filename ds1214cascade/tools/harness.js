// Headless harness: runs the <script> of ds1214cascade/index.html in a vm with
// tiny DOM/canvas/audio stubs so gameplay can be simulated in Node.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const HTML = path.resolve(__dirname, '..', 'index.html');

function makeCtx() {
  const grad = { addColorStop() {} };
  return {
    canvas: { width: 480, height: 640 },
    globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
    font: '10px sans', textAlign: 'left', textBaseline: 'alphabetic', shadowBlur: 0, shadowColor: '',
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setTransform() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, fill() {}, stroke() {}, clip() {},
    drawImage() {}, fillText() {}, strokeText() {}, setLineDash() {}, getLineDash() { return []; },
    createRadialGradient() { return grad; }, createLinearGradient() { return grad; },
    createPattern() { return null; },
    measureText(s) { return { width: String(s).length * 7.2 }; },
  };
}

function load() {
  const html = fs.readFileSync(HTML, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no <script> block in ' + HTML);
  const code = m[1];
  const listeners = {};
  const win = {
    addEventListener: (k, fn) => { (listeners[k] = listeners[k] || []).push(fn); },
    removeEventListener: () => {},
  };
  win.AudioContext = undefined;
  win.webkitAudioContext = undefined;
  const sandbox = {
    console: console,
    window: win,
    document: {
      getElementById: () => ({ getContext: () => makeCtx(), width: 480, height: 640 }),
      createElement: () => ({ width: 0, height: 0, getContext: () => makeCtx() }),
    },
    requestAnimationFrame() { return 0; },
    performance: { now: () => 0 },
    location: { reload() {} },
    setTimeout: (fn) => 0,
    clearTimeout: () => {},
  };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'index.html' });
  if (!win.__DMB) throw new Error('window.__DMB missing');
  return { dmb: win.__DMB, sandbox: sandbox, listeners: listeners, code: code, html: html };
}

module.exports = { load, makeCtx, HTML };
