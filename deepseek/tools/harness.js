const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ORDER = ['00_core.js', '10_util.js', '20_player.js', '30_waves.js', '40_boss.js',
  '50_dialogue.js', '60_render.js', '70_ui.js', '75_audio.js', '80_main.js'];

function makeCtx() {
  const grad = { addColorStop() {} };
  const ctx = {
    canvas: { width: 480, height: 640 },
    globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000', strokeStyle: '#000',
    lineWidth: 1, font: '10px sans', textAlign: 'left', shadowBlur: 0, shadowColor: '',
    imageSmoothingEnabled: true,
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setTransform() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {},
    fill() {}, stroke() {}, clip() {}, drawImage() {}, fillText() {}, strokeText() {},
    createRadialGradient() { return grad; }, createLinearGradient() { return grad; },
    measureText(s) { return { width: String(s).length * 7 }; },
  };
  return ctx;
}

function load() {
  const names = ['bg', 'bg_near', 'boss_miku', 'player_rin', 'enemy_lantern', 'enemy_kitsune',
    'enemy_dove', 'b_petal', 'b_blossom', 'b_coin', 'b_shard', 'b_fan', 'b_pearl'];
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
    requestAnimationFrame() {},
    setInterval() { return 0; },
    clearInterval() {},
    performance: { now: () => 0 },
    console,
    Math, Date, JSON,
    globalThis: null,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const exportTail = `
  ;globalThis.__dbg = {
    update, render, resetGame, keys, bullets, enemies, shots, fx, player, boss, ATKS, WAVES,
    startAttack, startBoss, startDialogue, updateDialogue, dialogueState, lineFullTime,
    get state(){ return state; }, set state(v){ state = v; },
    get stageTime(){ return stageTime; }, set stageTime(v){ stageTime = v; },
    get imagesReady(){ return imagesReady; }, set imagesReady(v){ imagesReady = v; },
    get currentTick(){ return currentTick; },
    get waveIndex(){ return waveIndex; }, get waveName(){ return waveName; },
    get currentAttackName(){ return currentAttackName; },
    get banner(){ return banner; }, get cardBanner(){ return cardBanner; },
    get birds(){ return birds; }, get rng(){ return rng; },
    get shake(){ return shake; },
    get dialog(){ return dialogueState; },
  };`;
  vm.runInContext(code + exportTail, sandbox, { filename: 'game.js' });
  return sandbox.__dbg;
}

module.exports = { load, makeCtx };
