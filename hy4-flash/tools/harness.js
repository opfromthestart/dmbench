const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ORDER = ['00_core.js', '10_util.js', '20_player.js', '30_waves.js', '40_boss.js',
  '50_dialogue.js', '60_render.js', '70_ui.js', '75_audio.js', '80_main.js'];

function makeCtx() {
  const grad = { addColorStop() {} };
  return {
    canvas: { width: 480, height: 640 },
    globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000', strokeStyle: '#000',
    lineWidth: 1, font: '10px monospace', textAlign: 'left', textBaseline: 'alphabetic',
    shadowBlur: 0, shadowColor: '', imageSmoothingEnabled: true,
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setTransform() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, clip() {}, drawImage() {}, fillText() {}, strokeText() {},
    createRadialGradient() { return grad; }, createLinearGradient() { return grad; },
    measureText(s) { return { width: String(s).length * 7 }; },
  };
}

function load() {
  const names = ['bg','player','boss','e_note','e_candy','e_eye','e_watch','e_star',
    'b_star','b_candy','b_eye','b_note','b_orb','b_shard','b_bolt','b_ring'];
  const stub = 'const ASSET_DATA = {' + names.map(n => `"${n}":"x"`).join(',') + '};';
  const code = ORDER.map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n')
    .replace('/*__ASSETS__*/', stub);
  const ctx = makeCtx();
  const listeners = {};
  const sandbox = {
    document: {
      getElementById: () => ({ getContext: () => ctx, width: 480, height: 640 }),
      createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }),
    },
    window: { addEventListener: (k, fn) => { (listeners[k] = listeners[k] || []).push(fn); } },
    Image: class { set src(v) { this.width = 100; this.height = 100; if (this.onload) this.onload(); } },
    requestAnimationFrame() {}, setInterval() { return 0; }, clearInterval() {},
    performance: { now: () => 0 }, console, Math, Date, JSON,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const tail = `
  ;globalThis.__dbg = {
    update, render, resetGame, keys,
    get bullets(){ return bullets; }, get entities(){ return entities; },
    get enemies(){ return entities; }, get shots(){ return shots; },
    get fx(){ return fx; }, get beams(){ return beams; },
    get player(){ return player; }, get boss(){ return boss; },
    ATKS, WAVES, DIALOGUE, startAttack, startBoss, startDialogue,
    get dialogueState(){ return dialogueState; },
    get state(){ return state; }, set state(v){ state = v; },
    get stageTime(){ return stageTime; }, set stageTime(v){ stageTime = v; },
    get currentTick(){ return currentTick; },
    get waveIndex(){ return waveIndex; }, get waveName(){ return waveName; },
    get waveTimer(){ return waveTimer; },
    get currentAttackName(){ return currentAttackName; },
    get currentAttackSub(){ return currentAttackSub; },
    get banner(){ return banner; }, get cardBanner(){ return cardBanner; },
    set banner(v){ banner = v; }, set cardBanner(v){ cardBanner = v; },
    get imagesReady(){ return imagesReady; }, set imagesReady(v){ imagesReady = v; },
    get rng(){ return rng; }, get shake(){ return shake; },
    get grazeCount(){ return grazeCount; },
    setKey(k, v){ keys[k] = v; },
    press(k){ keys[k] = true; }, release(k){ keys[k] = false; },
    _bomb(){ bombPressed = true; }, _restart(){ restartPressed = true; },
    _advance(){ advancePressed = true; },
    get bombPressed(){ return bombPressed; },
    get flashScreen(){ return flashScreen; },
  };`;
  vm.runInContext(code + tail, sandbox, { filename: 'mesmerizer.js' });
  return sandbox.__dbg;
}

module.exports = { load, makeCtx };
