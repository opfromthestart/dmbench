
// ============================================================================
//  AUDIO: procedural koto / taiko ensemble + sfx
// ============================================================================
let actx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let musicMode = 'stage', musicStep = 0, nextNoteTime = 0, schedId = 0, muted = false;
let audioOn = false;

const MUS = {};
const SCALE = [57, 58, 62, 64, 65, 69, 70, 74, 76, 77, 81, 82, 86];
const ROOTS = [57, 65, 62, 64];
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

function buildNoise() {
  const len = actx.sampleRate * 1.2;
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 1234567;
  for (let i = 0; i < len; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    d[i] = (s / 0x3fffffff) - 1;
  }
  return buf;
}

function initAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) { return; }
  master = actx.createGain();
  master.gain.value = 0.34;
  const comp = actx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 22;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;
  master.connect(comp);
  comp.connect(actx.destination);

  musicBus = actx.createGain();
  musicBus.gain.value = 0.85;
  musicBus.connect(master);
  sfxBus = actx.createGain();
  sfxBus.gain.value = 0.75;
  sfxBus.connect(master);

  noiseBuf = buildNoise();
  audioOn = true;
  nextNoteTime = actx.currentTime + 0.1;
  schedId = setInterval(scheduler, 26);
  musicSet(musicMode);
}

function musicSet(mode) {
  musicMode = mode;
  if (!audioOn) return;
  musicStep = 0;
  nextNoteTime = actx.currentTime + 0.06;
}

// --- voices ---------------------------------------------------------------
function koto(freq, t, dur, gain, bright) {
  const o1 = actx.createOscillator();
  const o2 = actx.createOscillator();
  const g = actx.createGain();
  const f = actx.createBiquadFilter();
  o1.type = 'triangle';
  o1.frequency.setValueAtTime(freq * 1.006, t);
  o1.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
  o2.type = 'sawtooth';
  o2.frequency.setValueAtTime(freq * 2.01, t);
  f.type = 'lowpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(bright ? 5200 : 2600, t);
  f.frequency.exponentialRampToValueAtTime(600, t + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o1.connect(f);
  o2.connect(f);
  f.connect(g);
  g.connect(musicBus);
  o1.start(t); o2.start(t);
  o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}

function taiko(t, gain, pitch) {
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(pitch || 110, t);
  o.frequency.exponentialRampToValueAtTime((pitch || 110) * 0.42, t + 0.18);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  o.connect(g); g.connect(musicBus);
  o.start(t); o.stop(t + 0.3);

  const n = actx.createBufferSource();
  n.buffer = noiseBuf;
  const nf = actx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 900;
  nf.Q.value = 0.7;
  const ng = actx.createGain();
  ng.gain.setValueAtTime(gain * 0.6, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  n.connect(nf); nf.connect(ng); ng.connect(musicBus);
  n.start(t); n.stop(t + 0.1);
}

function shaker(t, gain) {
  const n = actx.createBufferSource();
  n.buffer = noiseBuf;
  const f = actx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 6200;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  n.connect(f); f.connect(g); g.connect(musicBus);
  n.start(t); n.stop(t + 0.06);
}

function bell(freq, t, dur, gain) {
  const o = actx.createOscillator();
  const o2 = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  o2.type = 'sine'; o2.frequency.value = freq * 2.76;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(g);
  g.connect(musicBus);
  o.start(t); o2.start(t);
  o.stop(t + dur); o2.stop(t + dur);
}

function bassNote(freq, t, dur, gain) {
  const o = actx.createOscillator();
  const g = actx.createGain();
  const f = actx.createBiquadFilter();
  o.type = 'triangle';
  o.frequency.value = freq;
  f.type = 'lowpass';
  f.frequency.value = 420;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(musicBus);
  o.start(t); o.stop(t + dur + 0.02);
}

// --- sequencer ------------------------------------------------------------
const ARP = [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 4, 3, 2, 4, 5, 6];
const MEL = [7, 6, 5, 4, 5, 6, 7, 9, 7, 6, 5, 4, 2, 4, 5, 4];

function playStep(s, t) {
  const bar = Math.floor(s / 16) % 8;
  const st = s % 16;
  const root = ROOTS[bar % 4];
  const mode = musicMode;

  if (mode === 'dialogue') {
    if (st % 8 === 0) bell(mtof(root + 12), t, 1.6, 0.055);
    if (st === 0) koto(mtof(root), t, 1.2, 0.05, false);
    if (st === 6 && bar % 2 === 0) koto(mtof(root + 7), t, 1.0, 0.035, false);
    return;
  }

  if (mode === 'stage') {
    if (st % 2 === 0) {
      const idx = (s / 2 + bar * 3) % 16;
      const deg = ARP[Math.floor(idx)];
      koto(mtof(root + SCALE[deg] - 57 + 12), t, 0.5, st % 8 === 0 ? 0.075 : 0.05, false);
    }
    if (st === 0 || st === 6 || st === 8 || st === 14) taiko(t, 0.14, 104);
    if (st === 4 || st === 12) taiko(t, 0.08, 168);
    if (st === 2 || st === 10) shaker(t, 0.05);
    if (st === 0) bassNote(mtof(root - 12), t, 0.42, 0.16);
    if (st === 8) bassNote(mtof(root - 5), t, 0.34, 0.13);
    if (st === 12 && bar % 2 === 0) bell(mtof(root + 24), t, 1.5, 0.04);
    return;
  }

  if (mode === 'boss') {
    if (st % 1 === 0 && st % 2 === 0) {
      const idx = (s / 2 + bar * 5) % 16;
      koto(mtof(root + SCALE[ARP[Math.floor(idx)]] - 57 + 12), t, 0.34, st % 4 === 0 ? 0.07 : 0.045, true);
    }
    if (st === 0 || st === 3 || st === 8 || st === 11) taiko(t, 0.17, 96);
    if (st === 6 || st === 14) taiko(t, 0.09, 150);
    if (st % 4 === 2) shaker(t, 0.045);
    if (st === 0) bassNote(mtof(root - 12), t, 0.3, 0.18);
    if (st === 6) bassNote(mtof(root - 12), t, 0.18, 0.12);
    if (st === 10) bassNote(mtof(root - 5), t, 0.2, 0.12);
    if (st % 2 === 1) {
      const m = MEL[(Math.floor(s / 2) + bar * 2) % 16];
      koto(mtof(root + SCALE[m] - 57 + 12), t, 0.7, 0.055, true);
    }
    if (st === 0 && bar === 0) bell(mtof(root + 24), t, 2.2, 0.05);
  }
}

function scheduler() {
  if (!actx || muted) return;
  const bpm = musicMode === 'boss' ? 150 : musicMode === 'dialogue' ? 78 : 134;
  const dt = 60 / bpm / 4;
  while (nextNoteTime < actx.currentTime + 0.12) {
    playStep(musicStep, nextNoteTime);
    nextNoteTime += dt;
    musicStep++;
  }
}

// --- sfx ------------------------------------------------------------------
function sfxShoot() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(1250, t);
  o.frequency.exponentialRampToValueAtTime(720, t + 0.05);
  g.gain.setValueAtTime(0.016, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + 0.07);
}

function sfxPop() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  const n = actx.createBufferSource();
  n.buffer = noiseBuf;
  const f = actx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.9;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  n.connect(f); f.connect(g); g.connect(sfxBus);
  n.start(t); n.stop(t + 0.13);
}

function sfxBurst() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  const n = actx.createBufferSource();
  n.buffer = noiseBuf;
  const f = actx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(4200, t);
  f.frequency.exponentialRampToValueAtTime(400, t + 0.5);
  const g = actx.createGain();
  g.gain.setValueAtTime(0.16, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  n.connect(f); f.connect(g); g.connect(sfxBus);
  n.start(t); n.stop(t + 0.6);
  const o = actx.createOscillator();
  const og = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.4);
  og.gain.setValueAtTime(0.14, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(og); og.connect(sfxBus);
  o.start(t); o.stop(t + 0.5);
}

function sfxSpell() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  [0, 4, 7, 12, 19].forEach((semi, i) => {
    bell(mtof(69 + semi), t + i * 0.055, 1.5 - i * 0.15, 0.075);
  });
  sfxBurst();
}

function sfxDeath() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.6);
  g.gain.setValueAtTime(0.11, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
  const f = actx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900;
  o.connect(f); f.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + 0.7);
}

window.addEventListener('keydown', initAudio, { once: true });
window.addEventListener('pointerdown', initAudio, { once: true });
window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'm' && actx) {
    muted = !muted;
    master.gain.value = muted ? 0 : 0.34;
  }
});
