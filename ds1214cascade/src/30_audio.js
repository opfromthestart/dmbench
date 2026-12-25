// ============================================================================
//  LAGTRAIN — procedural Web Audio score (stage / dialogue / boss / final)
//  All audio uses its own deterministic PRNG (audioRng) and audioCtx time only.
// ============================================================================
let A = null;
let audioMode = 'title';
let audioMuted = false;
const SFX_LAST = {};

function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// --- chords and roots (MIDI) ---
const CHORDS = {
  Am: [57, 60, 64], F: [57, 60, 65], C: [55, 60, 64], G: [55, 59, 62],
  Dm: [57, 62, 65], Em: [59, 64, 67], E: [56, 59, 64],
  Bb: [58, 62, 65], A: [57, 61, 64], Gm: [55, 58, 62],
  Fmaj7: [53, 57, 60, 64], Em7: [55, 59, 62, 64], Dm7: [53, 57, 60, 65], Cmaj7: [55, 59, 60, 64],
};
const ROOT = { Am: 45, F: 41, C: 36, G: 43, Dm: 38, Em: 40, E: 40, Bb: 46, A: 33, Gm: 43, Fmaj7: 41, Em7: 40, Dm7: 38, Cmaj7: 36 };

// --- generic track builder ---
function makeTrack(bpm, bars, builders) {
  const totalSteps = bars * 16;
  const events = [];
  const add = (bar, step, inst, midi, durSteps, gain) => {
    events.push({ step: (bar * 16 + step) % totalSteps, inst: inst, midi: midi, durSteps: durSteps, gain: gain });
  };
  builders(add, bars);
  const byStep = {};
  for (const e of events) { (byStep[e.step] = byStep[e.step] || []).push(e); }
  return { bpm: bpm, bars: bars, totalSteps: totalSteps, stepDur: 60 / bpm / 4, byStep: byStep };
}

// helper patterns
function evArp(add, bar, chord, pattern, inst, gain, octave) {
  const ch = CHORDS[chord]; if (!ch) return;
  const o = octave || 0;
  const tones = [ch[0] + 12 + o, ch[1] + 12 + o, ch[2] + 12 + o, ch[0] + 24 + o, ch[1] + 24 + o];
  for (let s = 0; s < 16; s++) {
    const idx = pattern[s];
    if (idx == null || idx < 0) continue;
    add(bar, s, inst, tones[idx % tones.length], 1, (s % 4 === 0 ? gain * 1.22 : gain));
  }
}
function evPad(add, bar, chord, inst, gain, dur) {
  const ch = CHORDS[chord]; if (!ch) return;
  for (const m of ch) add(bar, 0, inst, m, dur || 16, gain);
}
function evBass(add, bar, chord, pattern, gain, inst) {
  const r = ROOT[chord]; if (r === undefined) return;
  for (let s = 0; s < 16; s++) {
    const off = pattern[s]; if (off == null) continue;
    add(bar, s, inst || 'bass', r + off, 1.8, gain);
  }
}
function evBassNotes(add, bar, chord, notes, gain) {
  const r = ROOT[chord]; if (r === undefined) return;
  for (const [s, off, dur] of notes) add(bar, s, 'bass', r + off, dur, gain);
}
function evDrums(add, bar, cfg) {
  const k = cfg.kick || [], sn = cfg.snare || [], h = cfg.hat || [], oh = cfg.openhat || [], cr = cfg.crash || [];
  for (const s of k) add(bar, s, 'kick', 0, 1, cfg.kickGain || 0.24);
  for (const s of sn) add(bar, s, 'snare', 0, 1, cfg.snareGain || 0.13);
  for (const s of h) add(bar, s, 'hat', 0, 1, cfg.hatGain || 0.034);
  for (const s of oh) add(bar, s, 'openhat', 0, 1, cfg.hatGain || 0.04);
  for (const s of cr) add(bar, s, 'crash', 0, 1, 0.09);
}
function evMelody(add, notes, inst, gain) {
  for (const [b, s, m, d] of notes) add(b, s, inst, m, d, gain);
}

const P16 = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3];
const P16B = [0, 1, 2, 4, 3, 2, 1, 2, 0, 1, 2, 4, 3, 2, 3, 1];
const P8 = [-1, 0, -1, 1, -1, 2, -1, 1, -1, 0, -1, 2, -1, 3, -1, 2];
const P8W = [-1, 0, -1, -1, 1, -1, 2, -1, -1, 1, -1, 2, -1, 3, -1, -1];
const BASS8 = [0, 0, 12, 0, 7, 0, 12, 7, 0, 0, 12, 0, 7, 12, 7, 12];

// --- concrete tracks ---
const STAGE_CHORDS = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'Dm', 'Am', 'F', 'G'];
const STAGE_MELODY = [
  [0, 0, 76, 4], [0, 4, 74, 2], [0, 6, 72, 4], [0, 10, 71, 2], [0, 12, 72, 4],
  [1, 0, 69, 4], [1, 4, 72, 2], [1, 6, 76, 6], [1, 12, 74, 4],
  [2, 0, 76, 4], [2, 4, 79, 2], [2, 6, 76, 4], [2, 10, 74, 2], [2, 12, 72, 4],
  [3, 0, 74, 6], [3, 6, 71, 2], [3, 8, 67, 4], [3, 12, 71, 4],
  [4, 0, 72, 4], [4, 4, 76, 2], [4, 6, 79, 4], [4, 10, 76, 2], [4, 12, 74, 4],
  [5, 0, 72, 4], [5, 4, 69, 2], [5, 6, 72, 4], [5, 10, 76, 2], [5, 12, 74, 4],
  [6, 0, 76, 8], [6, 8, 79, 2], [6, 10, 76, 2], [6, 12, 74, 4],
  [7, 0, 74, 4], [7, 4, 71, 3], [7, 8, 67, 8],
  [8, 0, 81, 4], [8, 4, 79, 2], [8, 6, 76, 4], [8, 10, 74, 2], [8, 12, 72, 4],
  [9, 0, 72, 4], [9, 4, 74, 2], [9, 6, 77, 6], [9, 12, 76, 4],
  [10, 0, 76, 4], [10, 4, 79, 2], [10, 6, 84, 6], [10, 12, 79, 4],
  [11, 0, 79, 4], [11, 4, 74, 2], [11, 6, 71, 6], [11, 12, 74, 4],
  [12, 0, 77, 4], [12, 4, 74, 2], [12, 6, 77, 4], [12, 10, 81, 2], [12, 12, 79, 4],
  [13, 0, 76, 4], [13, 4, 72, 2], [13, 6, 69, 4], [13, 10, 72, 2], [13, 12, 76, 4],
  [14, 0, 77, 4], [14, 4, 76, 2], [14, 6, 72, 4], [14, 10, 69, 2], [14, 12, 72, 4],
  [15, 0, 74, 4], [15, 4, 71, 2], [15, 6, 67, 4], [15, 10, 71, 2], [15, 12, 74, 4],
];
const stageTrack = makeTrack(112, 16, (add, bars) => {
  for (let b = 0; b < bars; b++) {
    evPad(add, b, STAGE_CHORDS[b], 'pad', 0.032);
    evArp(add, b, STAGE_CHORDS[b], P16B, 'epiano', 0.05, 0);
    evBass(add, b, STAGE_CHORDS[b], BASS8, 0.13);
    evDrums(add, b, { kick: [0, 8, 11], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], crash: (b % 8 === 0) ? [0] : [] });
  }
  evMelody(add, STAGE_MELODY, 'lead', 0.07);
});

const BOSS_CHORDS = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'A', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'F', 'C'];
const BOSS_MELODY = [
  [0, 0, 74, 4], [0, 4, 77, 2], [0, 6, 81, 6], [0, 12, 79, 2], [0, 14, 77, 2],
  [1, 0, 77, 4], [1, 4, 74, 2], [1, 6, 70, 6], [1, 12, 74, 2], [1, 14, 77, 2],
  [2, 0, 72, 4], [2, 4, 76, 2], [2, 6, 79, 6], [2, 12, 77, 2], [2, 14, 76, 2],
  [3, 0, 76, 4], [3, 4, 74, 2], [3, 6, 72, 4], [3, 10, 74, 2], [3, 12, 76, 4],
  [4, 0, 74, 4], [4, 4, 77, 2], [4, 6, 81, 4], [4, 10, 84, 2], [4, 12, 81, 4],
  [5, 0, 79, 4], [5, 4, 77, 2], [5, 6, 74, 6], [5, 12, 70, 4],
  [6, 0, 72, 4], [6, 4, 76, 2], [6, 6, 79, 4], [6, 10, 81, 2], [6, 12, 79, 4],
  [7, 0, 76, 4], [7, 4, 73, 2], [7, 6, 69, 6], [7, 12, 73, 4],
  [8, 0, 86, 4], [8, 4, 84, 2], [8, 6, 81, 4], [8, 10, 77, 2], [8, 12, 74, 4],
  [9, 0, 74, 4], [9, 4, 77, 2], [9, 6, 82, 6], [9, 12, 81, 4],
  [10, 0, 79, 4], [10, 4, 82, 2], [10, 6, 86, 4], [10, 10, 82, 2], [10, 12, 79, 4],
  [11, 0, 81, 4], [11, 4, 76, 2], [11, 6, 73, 4], [11, 10, 76, 2], [11, 12, 81, 4],
  [12, 0, 74, 4], [12, 4, 77, 2], [12, 6, 81, 4], [12, 10, 84, 2], [12, 12, 86, 4],
  [13, 0, 84, 4], [13, 4, 82, 2], [13, 6, 77, 6], [13, 12, 74, 4],
  [14, 0, 72, 4], [14, 4, 76, 2], [14, 6, 79, 4], [14, 10, 84, 2], [14, 12, 81, 4],
  [15, 0, 79, 4], [15, 4, 76, 2], [15, 6, 74, 2], [15, 8, 72, 4], [15, 12, 76, 4],
];
const bossTrack = makeTrack(128, 16, (add, bars) => {
  for (let b = 0; b < bars; b++) {
    evPad(add, b, BOSS_CHORDS[b], 'pad', 0.03);
    evArp(add, b, BOSS_CHORDS[b], P16B, 'epiano', 0.045, 0);
    evBass(add, b, BOSS_CHORDS[b], BASS8, 0.145);
    evDrums(add, b, { kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openhat: [2, 10], crash: (b % 8 === 0) ? [0] : [] });
  }
  evMelody(add, BOSS_MELODY, 'lead', 0.072);
});

const FINAL_CHORDS = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'];
const FINAL_MELODY = [
  [0, 0, 81, 4], [0, 4, 84, 2], [0, 6, 86, 4], [0, 10, 84, 2], [0, 12, 81, 4],
  [1, 0, 82, 4], [1, 4, 81, 2], [1, 6, 77, 6], [1, 12, 74, 4],
  [2, 0, 81, 4], [2, 4, 84, 2], [2, 6, 88, 4], [2, 10, 86, 2], [2, 12, 84, 4],
  [3, 0, 84, 4], [3, 4, 79, 2], [3, 6, 76, 4], [3, 10, 79, 2], [3, 12, 81, 4],
  [4, 0, 86, 4], [4, 4, 84, 2], [4, 6, 81, 4], [4, 10, 77, 2], [4, 12, 74, 4],
  [5, 0, 77, 4], [5, 4, 81, 2], [5, 6, 82, 4], [5, 10, 84, 2], [5, 12, 82, 4],
  [6, 0, 79, 4], [6, 4, 82, 2], [6, 6, 86, 6], [6, 12, 82, 4],
  [7, 0, 81, 4], [7, 4, 84, 2], [7, 6, 85, 4], [7, 10, 81, 2], [7, 12, 76, 4],
  [8, 0, 81, 4], [8, 4, 84, 2], [8, 6, 86, 4], [8, 10, 89, 2], [8, 12, 86, 4],
  [9, 0, 86, 4], [9, 4, 84, 2], [9, 6, 82, 6], [9, 12, 77, 4],
  [10, 0, 84, 4], [10, 4, 88, 2], [10, 6, 84, 4], [10, 10, 81, 2], [10, 12, 77, 4],
  [11, 0, 79, 4], [11, 4, 76, 2], [11, 6, 72, 4], [11, 10, 76, 2], [11, 12, 79, 4],
  [12, 0, 86, 4], [12, 4, 84, 2], [12, 6, 81, 4], [12, 10, 84, 2], [12, 12, 86, 4],
  [13, 0, 82, 4], [13, 4, 81, 2], [13, 6, 77, 6], [13, 12, 82, 4],
  [14, 0, 79, 4], [14, 4, 82, 2], [14, 6, 86, 4], [14, 10, 84, 2], [14, 12, 82, 4],
  [15, 0, 81, 4], [15, 4, 84, 2], [15, 6, 85, 4], [15, 8, 84, 4], [15, 12, 81, 4],
];
const finalTrack = makeTrack(150, 16, (add, bars) => {
  for (let b = 0; b < bars; b++) {
    evPad(add, b, FINAL_CHORDS[b], 'choir', 0.028);
    evArp(add, b, FINAL_CHORDS[b], P16, 'epiano', 0.042, 0);
    evBass(add, b, FINAL_CHORDS[b], [0, 0, 12, 0, 7, 0, 12, 7, 0, 0, 12, 0, 7, 12, 7, 12], 0.14);
    evDrums(add, b, { kick: [0, 4, 8, 12, 14], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openhat: [2, 6, 10, 14], crash: (b % 8 === 0) ? [0] : [] });
  }
  evMelody(add, FINAL_MELODY, 'lead', 0.07);
  // bell accents on every downbeat of each 4-bar phrase
  for (let b = 0; b < bars; b += 4) add(b, 0, 'bell', 74, 4, 0.05);
});

const TITLE_CHORDS = ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Em7', 'Dm7', 'Cmaj7'];
const titleTrack = makeTrack(92, 8, (add, bars) => {
  for (let b = 0; b < bars; b++) {
    evPad(add, b, TITLE_CHORDS[b], 'pad', 0.036);
    evArp(add, b, TITLE_CHORDS[b], P8, 'musicbox', 0.06, 0);
    evBassNotes(add, b, TITLE_CHORDS[b], [[0, 0, 16]], 0.11);
  }
  evMelody(add, [
    [0, 0, 76, 6], [0, 8, 72, 4], [0, 12, 69, 4],
    [1, 0, 71, 6], [1, 8, 67, 4], [1, 12, 64, 4],
    [2, 0, 74, 6], [2, 8, 69, 4], [2, 12, 65, 4],
    [3, 0, 72, 8], [3, 8, 67, 4], [3, 12, 64, 4],
    [4, 0, 76, 4], [4, 4, 79, 2], [4, 6, 76, 4], [4, 10, 72, 2], [4, 12, 69, 4],
    [5, 0, 71, 4], [5, 4, 74, 2], [5, 6, 71, 4], [5, 10, 67, 2], [5, 12, 64, 4],
    [6, 0, 74, 4], [6, 4, 77, 2], [6, 6, 74, 4], [6, 10, 69, 2], [6, 12, 65, 4],
    [7, 0, 72, 8], [7, 8, 76, 4], [7, 12, 79, 4],
  ], 'lead', 0.06);
});

const dialogueTrack = makeTrack(84, 8, (add, bars) => {
  for (let b = 0; b < bars; b++) {
    evPad(add, b, TITLE_CHORDS[b], 'pad', 0.04);
    evArp(add, b, TITLE_CHORDS[b], P8W, 'musicbox', 0.062, 0);
    evBassNotes(add, b, TITLE_CHORDS[b], [[0, 0, 16]], 0.09);
  }
  evMelody(add, [
    [0, 0, 81, 4], [0, 8, 76, 4],
    [1, 0, 79, 4], [1, 8, 74, 4],
    [2, 0, 77, 4], [2, 8, 72, 4],
    [3, 0, 79, 4], [3, 8, 76, 4],
  ], 'lead', 0.045);
});

const clearTrack = makeTrack(100, 8, (add, bars) => {
  const chords = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'];
  for (let b = 0; b < bars; b++) {
    evPad(add, b, chords[b], 'pad', 0.038);
    evArp(add, b, chords[b], P8, 'musicbox', 0.065, 1);
    evBass(add, b, chords[b], BASS8, 0.12);
    evDrums(add, b, { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], crash: (b === 0) ? [0] : [] });
  }
  evMelody(add, [
    [0, 0, 76, 4], [0, 4, 79, 4], [0, 8, 84, 4], [0, 12, 79, 4],
    [1, 0, 74, 4], [1, 4, 79, 4], [1, 8, 83, 6], [1, 14, 79, 2],
    [2, 0, 76, 4], [2, 4, 72, 4], [2, 8, 69, 4], [2, 12, 72, 4],
    [3, 0, 77, 4], [3, 4, 81, 4], [3, 8, 84, 8],
    [4, 0, 84, 4], [4, 4, 79, 4], [4, 8, 76, 4], [4, 12, 79, 4],
    [5, 0, 83, 4], [5, 4, 79, 4], [5, 8, 74, 6], [5, 14, 79, 2],
    [6, 0, 81, 4], [6, 4, 77, 4], [6, 8, 84, 4], [6, 12, 81, 4],
    [7, 0, 79, 4], [7, 4, 76, 4], [7, 8, 72, 8],
  ], 'lead', 0.075);
});

const overTrack = makeTrack(66, 4, (add, bars) => {
  const chords = ['Am', 'F', 'Dm', 'E'];
  for (let b = 0; b < bars; b++) {
    evPad(add, b, chords[b], 'pad', 0.05);
    evBassNotes(add, b, chords[b], [[0, 0, 16]], 0.1);
  }
  evMelody(add, [
    [0, 0, 76, 6], [0, 8, 72, 6],
    [1, 0, 72, 6], [1, 8, 69, 6],
    [2, 0, 74, 6], [2, 8, 69, 6],
    [3, 0, 71, 6], [3, 8, 68, 6],
  ], 'musicbox', 0.075);
});

const AUDIO_TRACKS = {
  title: titleTrack, stage: stageTrack, dialogue: dialogueTrack,
  boss: bossTrack, final: finalTrack, clear: clearTrack, over: overTrack,
};

// --- synth voices ---
function playInst(inst, midi, t, durSec, gain) {
  if (!A) return;
  const c = A.ctx;
  const f = midiFreq(midi);
  const rev = A.revSend;
  function out(node, wet) {
    node.connect(A.musicBus);
    if (rev && wet > 0) { const g = c.createGain(); g.gain.value = wet; node.connect(g); g.connect(rev); }
  }
  try {
    if (inst === 'pad') {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.32);
      g.gain.setValueAtTime(gain, t + Math.max(0.34, durSec - 0.1));
      g.gain.linearRampToValueAtTime(0.0001, t + durSec + 0.6);
      const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 820; filt.Q.value = 0.5;
      for (const det of [-6, 6]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        o.connect(filt); o.start(t); o.stop(t + durSec + 0.7);
      }
      filt.connect(g); out(g, 0.5);
    } else if (inst === 'choir') {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.28);
      g.gain.setValueAtTime(gain, t + Math.max(0.3, durSec - 0.1));
      g.gain.linearRampToValueAtTime(0.0001, t + durSec + 0.5);
      const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 1250; filt.Q.value = 0.7;
      for (const det of [-9, 0, 9]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        o.connect(filt); o.start(t); o.stop(t + durSec + 0.6);
      }
      filt.connect(g); out(g, 0.6);
    } else if (inst === 'musicbox') {
      const g = c.createGain();
      const d = Math.max(0.5, durSec);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.005;
      const g2 = c.createGain(); g2.gain.value = 0.32;
      o1.connect(g); o2.connect(g2); g2.connect(g);
      o1.start(t); o1.stop(t + d + 0.05); o2.start(t); o2.stop(t + d + 0.05);
      out(g, 0.55);
    } else if (inst === 'epiano') {
      const g = c.createGain();
      const d = Math.max(0.22, durSec * 0.95);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
      const g2 = c.createGain(); g2.gain.value = 0.25;
      o1.connect(g); o2.connect(g2); g2.connect(g);
      o1.start(t); o1.stop(t + d + 0.05); o2.start(t); o2.stop(t + d + 0.05);
      out(g, 0.3);
    } else if (inst === 'bass') {
      const g = c.createGain();
      const d = Math.max(0.12, durSec * 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420; filt.Q.value = 0.8;
      const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f;
      const g2 = c.createGain(); g2.gain.value = 0.5;
      o1.connect(filt); o2.connect(g2); g2.connect(filt);
      filt.connect(g);
      o1.start(t); o1.stop(t + d + 0.06); o2.start(t); o2.stop(t + d + 0.06);
      out(g, 0.08);
    } else if (inst === 'lead') {
      const g = c.createGain();
      const d = Math.max(0.12, durSec * 0.92);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.025);
      g.gain.setValueAtTime(gain * 0.8, t + Math.min(d, 0.3));
      g.gain.linearRampToValueAtTime(0.0001, t + d + 0.08);
      const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 2500; filt.Q.value = 0.7;
      const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 5.4;
      const lfoG = c.createGain(); lfoG.gain.value = 5.5; lfo.connect(lfoG);
      for (const cfg of [['triangle', 1, 0.55], ['square', 1, 0.28], ['sawtooth', 0.5, 0.2]]) {
        const o = c.createOscillator(); o.type = cfg[0]; o.frequency.value = f * cfg[1];
        const og = c.createGain(); og.gain.value = cfg[2];
        lfoG.connect(o.detune);
        o.connect(og); og.connect(filt);
        o.start(t); o.stop(t + d + 0.15);
      }
      lfo.start(t); lfo.stop(t + d + 0.15);
      filt.connect(g); out(g, 0.4);
    } else if (inst === 'bell') {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      for (const [mult, vol] of [[1, 1], [2.4, 0.5], [3.7, 0.22], [5.1, 0.1]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * mult;
        const og = c.createGain(); og.gain.value = vol; o.connect(og); og.connect(g);
        o.start(t); o.stop(t + 1.7);
      }
      out(g, 0.8);
    } else if (inst === 'kick') {
      const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      o.connect(g); out(g, 0.05); o.start(t); o.stop(t + 0.2);
    } else if (inst === 'snare') {
      const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      const n = c.createBufferSource(); n.buffer = A.noise;
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1700; f1.Q.value = 0.8;
      n.connect(f1); f1.connect(g);
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 185;
      const og = c.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(g);
      out(g, 0.25); n.start(t); n.stop(t + 0.2); o.start(t); o.stop(t + 0.12);
    } else if (inst === 'hat' || inst === 'openhat') {
      const g = c.createGain();
      const d = inst === 'openhat' ? 0.16 : 0.045;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      const n = c.createBufferSource(); n.buffer = A.noise;
      const f1 = c.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = 7800;
      n.connect(f1); f1.connect(g); out(g, 0.1); n.start(t); n.stop(t + d + 0.02);
    } else if (inst === 'crash') {
      const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      const n = c.createBufferSource(); n.buffer = A.noise;
      const f1 = c.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = 4500;
      n.connect(f1); f1.connect(g); out(g, 0.4); n.start(t); n.stop(t + 1.15);
    }
  } catch (e) { /* audio failures must never break the game */ }
}

function scheduleStep(track, step, t) {
  const list = track.byStep[step];
  if (!list) return;
  const sd = track.stepDur;
  for (const e of list) {
    const dur = e.durSteps * sd;
    playInst(e.inst, e.midi, t, dur, e.gain);
  }
}

// --- graph creation ---
function buildAudioGraph(c) {
  const master = c.createGain(); master.gain.value = 0.95;
  const comp = c.createDynamicsCompressor ? c.createDynamicsCompressor() : null;
  const musicBus = c.createGain(); musicBus.gain.value = 0.85;
  const sfxBus = c.createGain(); sfxBus.gain.value = 0.8;
  const rev = c.createConvolver ? c.createConvolver() : null;
  const revOut = c.createGain(); revOut.gain.value = 0.55;
  const revSend = c.createGain(); revSend.gain.value = 1;
  if (rev) {
    const sr = c.sampleRate || 44100;
    const len = Math.floor(sr * 2.1);
    const imp = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const x = i / len;
        d[i] = (audioRng.next() * 2 - 1) * Math.pow(1 - x, 2.6) * (i < 400 ? i / 400 : 1);
      }
    }
    rev.buffer = imp;
    revSend.connect(rev); rev.connect(revOut); revOut.connect(musicBus);
  } else { revSend.gain.value = 0; }
  const noise = c.createBuffer(1, Math.floor((c.sampleRate || 44100) * 2.0), c.sampleRate || 44100);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = audioRng.next() * 2 - 1;
  // ambient rain bed
  let rain = null;
  if (c.createBufferSource) {
    rain = c.createBufferSource(); rain.buffer = noise; rain.loop = true;
    const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1500; rf.Q.value = 0.4;
    const rg = c.createGain(); rg.gain.value = 0.03;
    rain.connect(rf); rf.connect(rg); rg.connect(musicBus);
  }
  if (comp) {
    musicBus.connect(comp); sfxBus.connect(comp); comp.connect(master);
  } else {
    musicBus.connect(master); sfxBus.connect(master);
  }
  master.connect(c.destination);
  return { ctx: c, master: master, musicBus: musicBus, sfxBus: sfxBus, revSend: revSend, noise: noise, rain: rain };
}

function audioBoot() {
  if (A) return;
  try {
    if (!audioCtx) initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    A = buildAudioGraph(audioCtx);
    if (A.rain) { try { A.rain.start(0); } catch (e) {} }
    A.track = AUDIO_TRACKS[audioMode] || AUDIO_TRACKS.title;
    A.nextStep = 0;
    A.trackStart = A.ctx.currentTime + 0.12;
    A.lastPump = 0;
  } catch (e) { A = null; }
}
window.addEventListener('keydown', audioBoot, { once: true });

function audioSetMode(mode) {
  audioMode = mode;
  if (!A) return;
  A.track = AUDIO_TRACKS[mode] || AUDIO_TRACKS.title;
  A.nextStep = 0;
  A.trackStart = A.ctx.currentTime + 0.1;
}

function audioToggleMute() {
  audioMuted = !audioMuted;
  if (A) A.master.gain.value = audioMuted ? 0 : 0.95;
}

function audioPump() {
  if (!A || !A.ctx) return;
  try {
    const ctx = A.ctx;
    const now = ctx.currentTime;
    if (A.trackStart === undefined || A.trackStart < now - 1) {
      A.trackStart = now + 0.05;
    }
    let guard = 0;
    while (A.trackStart + A.nextStep * A.track.stepDur < now + 0.3 && guard++ < 64) {
      const t = A.trackStart + A.nextStep * A.track.stepDur;
      if (t >= now - 0.05) scheduleStep(A.track, A.nextStep % A.track.totalSteps, t);
      A.nextStep++;
      if (A.nextStep > 1000000) { A.trackStart = t + A.track.stepDur; A.nextStep = 0; }
    }
  } catch (e) { /* ignore */ }
}

// --- sound effects ---
function sfx(name) {
  if (!A || !A.ctx) return;
  try {
    const c = A.ctx, t = c.currentTime;
    const now = t;
    const minGap = { shot: 0.04, graze: 0.06, page: 0.1 }[name] || 0;
    if (minGap && SFX_LAST[name] && now - SFX_LAST[name] < minGap) return;
    SFX_LAST[name] = now;
    const out = A.sfxBus;
    function tone(type, f0, f1, dur, vol, delay) {
      const tt = t + (delay || 0);
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, tt);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), tt + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(vol, tt + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
      o.connect(g); g.connect(out); o.start(tt); o.stop(tt + dur + 0.03);
    }
    function noise(dur, vol, type, freq, q, delay) {
      const tt = t + (delay || 0);
      const n = c.createBufferSource(); n.buffer = A.noise;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8;
      const g = c.createGain(); g.gain.setValueAtTime(vol, tt);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
      n.connect(f); f.connect(g); g.connect(out);
      n.start(tt); n.stop(tt + dur + 0.03);
    }
    switch (name) {
      case 'shot': tone('triangle', 880, 620, 0.05, 0.035); break;
      case 'graze': tone('sine', 1900, 2100, 0.035, 0.03); break;
      case 'kill': noise(0.16, 0.14, 'bandpass', 1100, 0.7); tone('triangle', 520, 180, 0.16, 0.09); break;
      case 'death': tone('sawtooth', 420, 55, 0.55, 0.18); noise(0.4, 0.12, 'lowpass', 900, 0.5); break;
      case 'bomb': noise(0.7, 0.22, 'lowpass', 900, 0.5); tone('sine', 110, 42, 0.55, 0.24); tone('triangle', 320, 80, 0.4, 0.1); break;
      case 'spell': tone('sine', 1046, 1046, 1.3, 0.11); tone('sine', 1568, 1568, 1.1, 0.08, 0.06); tone('sine', 2093, 2093, 0.9, 0.06, 0.12); noise(0.5, 0.05, 'highpass', 5000, 0.6, 0.02); break;
      case 'nonspell': tone('triangle', 660, 660, 0.25, 0.09); tone('triangle', 880, 880, 0.25, 0.07, 0.1); break;
      case 'page': noise(0.07, 0.07, 'highpass', 3200, 0.6); break;
      case 'chime': tone('sine', 1318, 1318, 0.9, 0.09); tone('sine', 1760, 1760, 0.7, 0.05, 0.02); break;
      case 'splash': noise(0.18, 0.1, 'bandpass', 900, 0.6); break;
      case 'train': tone('sawtooth', 138, 128, 0.5, 0.1); tone('sawtooth', 207, 192, 0.5, 0.06); noise(0.5, 0.07, 'lowpass', 300, 0.6); break;
      case 'capture': tone('sine', 880, 880, 0.16, 0.1); tone('sine', 1108, 1108, 0.16, 0.1, 0.11); tone('sine', 1318, 1318, 0.16, 0.1, 0.22); tone('sine', 1760, 1760, 0.4, 0.11, 0.33); break;
      case 'timeout': tone('triangle', 440, 440, 0.2, 0.08); tone('triangle', 330, 330, 0.35, 0.08, 0.14); break;
      case 'select': tone('triangle', 660, 880, 0.14, 0.08); break;
      case 'clear': tone('sine', 523, 523, 0.18, 0.11); tone('sine', 659, 659, 0.18, 0.11, 0.12); tone('sine', 784, 784, 0.18, 0.11, 0.24); tone('sine', 1046, 1046, 0.5, 0.12, 0.36); break;
      case 'text': tone('sine', 1200, 1200, 0.02, 0.012); break;
    }
  } catch (e) { /* ignore */ }
}

// --- offline render helper (dev tool: renders a track with OfflineAudioContext) ---
function audioOfflineRender(mode, seconds) {
  return new Promise(function (resolve) {
    try {
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OC) { resolve({ error: 'no OfflineAudioContext' }); return; }
      const sr = 44100;
      const oc = new OC(2, Math.floor(sr * seconds), sr);
      const saved = A;
      const g = buildAudioGraph(oc);
      A = g;
      const track = AUDIO_TRACKS[mode] || AUDIO_TRACKS.title;
      const steps = Math.floor((seconds - 0.2) / track.stepDur);
      for (let s = 0; s < steps; s++) scheduleStep(track, s % track.totalSteps, 0.08 + s * track.stepDur);
      if (g.rain) { try { g.rain.start(0); } catch (e) {} }
      oc.startRendering().then(function (buf) {
        A = saved;
        const L = buf.getChannelData(0), R = buf.getChannelData(1);
        let peak = 0, sum = 0;
        const perSec = [];
        for (let sec = 0; sec < Math.floor(seconds); sec++) {
          let ss = 0, pk = 0;
          const a = sec * sr, b = Math.min(L.length, a + sr);
          for (let i = a; i < b; i++) {
            const v = (L[i] + R[i]) * 0.5;
            ss += v * v; if (Math.abs(v) > pk) pk = Math.abs(v);
          }
          perSec.push({ rms: +Math.sqrt(ss / Math.max(1, b - a)).toFixed(4), peak: +pk.toFixed(3) });
        }
        for (let i = 0; i < L.length; i++) { const al = Math.abs(L[i]), ar = Math.abs(R[i]); if (al > peak) peak = al; if (ar > peak) peak = ar; }
        for (let i = 0; i < L.length; i += 5) { const v = (L[i] + R[i]) * 0.5; sum += v * v; }
        let clip = 0;
        for (let i = 0; i < L.length; i++) { if (Math.abs(L[i]) > 1.0 || Math.abs(R[i]) > 1.0) clip++; }
        resolve({ ok: true, mode: mode, seconds: seconds, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / Math.ceil(L.length / 5)).toFixed(4), clipCount: clip, perSec: perSec });
      }).catch(function (e) { A = saved; resolve({ error: String(e) }); });
    } catch (e) { resolve({ error: String(e) }); }
  });
}
