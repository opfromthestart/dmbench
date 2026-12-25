// ============================================================================
//  AUDIO — fully procedural Web Audio. Nothing here touches gameplay state;
//  the scheduler only reads audioCtx.currentTime, so determinism is unaffected.
//  All notes are synthesized (oscillators + noise buffers). No samples, no
//  network. Mute toggles the master gain.
// ============================================================================

let audioCtx = null;
function initAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;                       // headless harness: stay silent
  if (!audioCtx) {
    audioCtx = new AC();
    masterGain = audioCtx.createGain(); masterGain.gain.value = 0.6;
    musicBus = audioCtx.createGain(); musicBus.gain.value = 0.42;
    sfxBus = audioCtx.createGain(); sfxBus.gain.value = 0.85;
    musicBus.connect(masterGain); sfxBus.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    noiseBuf = makeNoise();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
window.addEventListener('keydown', initAudio, { once: true });

let masterGain = null, musicBus = null, sfxBus = null, noiseBuf = null;

function makeNoise() {
  const len = audioCtx.sampleRate * 1.2;
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = rng.range(-1, 1); // seeded: same noise every run
  return buf;
}
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// --- primitives -------------------------------------------------------------
function tone(t, freq, dur, type, gain, bus, attack, detune) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (detune) o.detune.setValueAtTime(detune, t);
  const a = attack === undefined ? 0.004 : attack;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, dur, gain, bus, filterType, freq, q) {
  if (!audioCtx) return;
  const s = audioCtx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = audioCtx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 0.8;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t); s.stop(t + dur + 0.05);
}
function kick(t, gain) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  o.connect(g); g.connect(musicBus);
  o.start(t); o.stop(t + 0.16);
}
function snare(t, gain) { noise(t, 0.13, gain, musicBus, 'bandpass', 1900, 0.7); tone(t, 190, 0.06, 'triangle', gain * 0.5, musicBus); }
function hat(t, gain) { noise(t, 0.035, gain, musicBus, 'highpass', 7200, 1); }

// --- SFX ---------------------------------------------------------------------
const SFX = {
  shoot() { if (audioCtx && !muted) tone(audioCtx.currentTime, 1900, 0.03, 'square', 0.018, sfxBus); },
  hit() { if (audioCtx && !muted) noise(audioCtx.currentTime, 0.03, 0.05, sfxBus, 'highpass', 3200, 1); },
  boom(big) {
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    noise(t, big ? 0.5 : 0.22, big ? 0.5 : 0.28, sfxBus, 'lowpass', big ? 900 : 1400, 0.6);
    tone(t, big ? 90 : 140, big ? 0.4 : 0.18, 'sine', big ? 0.5 : 0.3, sfxBus);
  },
  item() { if (audioCtx && !muted) { const t = audioCtx.currentTime; tone(t, 1320, 0.07, 'sine', 0.1, sfxBus); tone(t + 0.05, 1760, 0.09, 'sine', 0.08, sfxBus); } },
  die() {
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    noise(t, 0.6, 0.5, sfxBus, 'lowpass', 1000, 0.5);
    tone(t, 300, 0.55, 'sawtooth', 0.25, sfxBus);
    tone(t, 300, 0.55, 'sawtooth', 0.0, sfxBus); // (silent slot kept for layout clarity)
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(); // pitch-fall sweep
    o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.5);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.6);
  },
  bomb() {
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    noise(t, 0.7, 0.4, sfxBus, 'bandpass', 500, 0.4);
    tone(t, 80, 0.6, 'sine', 0.5, sfxBus);
    tone(t + 0.05, 880, 0.5, 'triangle', 0.12, sfxBus);
    tone(t + 0.05, 1320, 0.5, 'triangle', 0.09, sfxBus);
  },
  declare() { // spell card sting: low swell + crash + shimmer
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    tone(t, 73.4, 0.9, 'sawtooth', 0.2, sfxBus, 0.25);
    tone(t, 110, 0.9, 'sawtooth', 0.16, sfxBus, 0.3);
    noise(t + 0.28, 0.8, 0.3, sfxBus, 'highpass', 5000, 0.8);
    tone(t + 0.3, 1467, 0.5, 'sine', 0.07, sfxBus);
    tone(t + 0.42, 1760, 0.5, 'sine', 0.06, sfxBus);
  },
  phase() { if (audioCtx && !muted) { const t = audioCtx.currentTime; snareAt(t); snareAt(t + 0.09); snareAt(t + 0.18); } },
  gameOver() {
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    const seq = [62, 60, 57, 53]; // D4 C4 A3 F3 descending
    seq.forEach((m, i) => tone(t + i * 0.42, mtof(m), 0.5, 'triangle', 0.22, sfxBus));
    noise(t, 1.6, 0.12, sfxBus, 'lowpass', 600, 0.5);
  },
  clear() {
    if (!audioCtx || muted) return; const t = audioCtx.currentTime;
    const seq = [62, 66, 69, 74, 78]; // D F# A D F# rising
    seq.forEach((m, i) => { tone(t + i * 0.13, mtof(m), 0.5, 'square', 0.1, sfxBus); tone(t + i * 0.13, mtof(m + 12), 0.5, 'triangle', 0.08, sfxBus); });
    noise(t + 0.6, 0.7, 0.2, sfxBus, 'highpass', 6000, 0.8);
  },
};
function snareAt(t) { noise(t, 0.1, 0.25, sfxBus, 'bandpass', 2000, 0.7); }

// --- MUSIC: step sequencer with lookahead scheduling -------------------------
// Chord tables (MIDI). Stage: Dm - Bb - F - C. Boss: Dm - Bb - A(harm.m.) - Dm.
const CHORDS_STAGE = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]];
const CHORDS_BOSS = [[50, 57, 62, 65], [46, 53, 58, 62], [45, 52, 57, 61], [50, 57, 62, 66]];
// Melodies: 32 eighth-steps (4 bars), 0 = rest. Written on chord tones with
// passing colour; motif A repeats with a variation for coherence.
const MEL_STAGE = [
  69, 0, 74, 0, 76, 0, 74, 72,
  70, 0, 74, 0, 77, 0, 74, 70,
  69, 0, 72, 74, 77, 0, 72, 69,
  67, 0, 64, 67, 69, 0, 72, 0,
];
const MEL_STAGE_B = [
  74, 0, 76, 0, 78, 0, 76, 74,
  70, 0, 74, 0, 77, 0, 81, 0,
  77, 76, 74, 72, 74, 0, 69, 0,
  72, 0, 71, 72, 74, 0, 0, 0,
];
const MEL_BOSS = [
  74, 74, 72, 74, 77, 0, 76, 74,
  70, 70, 74, 70, 77, 0, 79, 77,
  76, 76, 73, 76, 81, 0, 80, 78,
  76, 74, 72, 71, 72, 0, 74, 0,
];
const MEL_DIALOGUE = [
  69, 0, 0, 72, 0, 0, 74, 0,
  0, 69, 0, 0, 65, 0, 0, 0,
  67, 0, 0, 71, 0, 0, 74, 0,
  0, 72, 0, 0, 71, 0, 67, 0,
];

const TRACKS = {
  stage: { bpm: 138, steps: 32, chord: CHORDS_STAGE, mel: MEL_STAGE, melB: MEL_STAGE_B, lead: 'square', drive: 1 },
  boss: { bpm: 152, steps: 32, chord: CHORDS_BOSS, mel: MEL_BOSS, melB: MEL_BOSS, lead: 'sawtooth', drive: 1.4 },
  dialogue: { bpm: 76, steps: 32, chord: CHORDS_STAGE, mel: MEL_DIALOGUE, melB: MEL_DIALOGUE, lead: 'triangle', drive: 0 },
};

let seq = { track: null, step: 0, next: 0, playing: false };
function startTrack(name) {
  if (!audioCtx) return;
  seq.track = name; seq.step = 0; seq.playing = true;
  seq.next = audioCtx.currentTime + 0.08;
}
function stopTrack() { seq.playing = false; }

// Called once per gameplay tick: schedules any notes due in the next 180 ms.
function pumpAudio() {
  if (!audioCtx || !seq.playing || isPaused || muted) return;
  const tr = TRACKS[seq.track];
  const stepDur = 60 / tr.bpm / 2; // eighth notes
  const ahead = audioCtx.currentTime + 0.18;
  let guard = 0;
  while (seq.next < ahead && guard++ < 24) {
    scheduleStep(tr, seq.step % tr.steps, Math.floor(seq.step / tr.steps) % 2, seq.next, stepDur);
    seq.step++;
    seq.next += stepDur;
  }
}
function scheduleStep(tr, s, variation, t, sd) {
  const bar = Math.floor(s / 8), inBar = s % 8;
  const chord = tr.chord[bar];
  // bass: driving eighths on 'drive' tracks, whole notes otherwise
  if (tr.drive > 0) {
    const root = chord[0] - 12 + (inBar === 6 ? 7 : 0) + (inBar === 3 ? 12 : 0);
    tone(t, mtof(root), sd * 0.9, 'triangle', 0.3 * tr.drive, musicBus);
  } else {
    if (inBar === 0) chord.forEach(m => tone(t, mtof(m - 12), sd * 7.5, 'sine', 0.1, musicBus, 0.4));
  }
  // arpeggio sparkle on stage/boss
  if (tr.drive > 0 && inBar % 2 === 1) {
    tone(t, mtof(chord[1 + ((s >> 1) % 3)] + 12), sd * 0.8, 'square', 0.05, musicBus);
  }
  // melody
  const mel = (variation === 1 && tr.melB) ? tr.melB : tr.mel;
  const m = mel[s];
  if (m > 0) {
    tone(t, mtof(m), sd * (tr.drive > 0 ? 1.6 : 2.4), tr.lead, tr.drive > 0 ? 0.11 : 0.14, musicBus, 0.006);
    if (tr.drive > 1.2) tone(t, mtof(m - 12), sd * 1.4, 'sawtooth', 0.05, musicBus); // thickness
  }
  // drums
  if (tr.drive > 0) {
    if (inBar === 0 || inBar === 4) kick(t, 0.5);
    if (tr.drive > 1.2 && inBar === 6) kick(t, 0.35);
    if (inBar === 2 || inBar === 6) snare(t, 0.28);
    if (tr.drive > 1.2) hat(t, 0.1); else if (inBar % 2 === 0) hat(t, 0.07);
  }
}