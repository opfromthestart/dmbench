// ============================================================================
//  AUDIO: fully procedural Web Audio music + SFX (no samples, no network)
//  A tiny step sequencer schedules notes a fraction of a second ahead in the
//  AudioContext clock; game logic never reads the audio clock.
// ============================================================================
const AUDIO = { ready: false, master: null, music: null, sfxBus: null, delay: null, noiseBuf: null };

function setupAudioGraph() {
  if (!audioCtx) return;
  try {
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -15; comp.knee.value = 20; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.16;
    const master = audioCtx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    comp.connect(master); master.connect(audioCtx.destination);
    const music = audioCtx.createGain();
    music.gain.value = 0.72; music.connect(comp);
    const sfxBus = audioCtx.createGain();
    sfxBus.gain.value = 0.8; sfxBus.connect(comp);
    // tempo-synced-ish feedback delay for lead lines
    const delay = audioCtx.createDelay(2.0);
    delay.delayTime.value = 0.26;
    const fb = audioCtx.createGain(); fb.gain.value = 0.28;
    const wet = audioCtx.createGain(); wet.gain.value = 0.45;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(music);
    // deterministic white-noise buffer (fixed LCG seed)
    const nb = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    const nd = nb.getChannelData(0);
    let st = 2463534242;
    for (let i = 0; i < nd.length; i++) {
      st = (Math.imul(st, 1103515245) + 12345) | 0;
      nd[i] = (((st >>> 9) & 0xffff) / 32768) - 1;
    }
    AUDIO.ready = true;
    AUDIO.master = master; AUDIO.music = music; AUDIO.sfxBus = sfxBus;
    AUDIO.delay = delay; AUDIO.noiseBuf = nb;
  } catch (e) {
    AUDIO.ready = false;
  }
}
function setMuted(m) {
  muted = !!m;
  if (AUDIO.ready) AUDIO.master.gain.setTargetAtTime(muted ? 0 : 0.9, audioCtx.currentTime, 0.02);
}
function toggleMute() { setMuted(!muted); }

// ---------------------------------------------------------------------------
//  SYNTH PRIMITIVES
// ---------------------------------------------------------------------------
function tone(type, f, t, dur, vol, o) {
  if (!AUDIO.ready) return;
  o = o || {};
  const ac = audioCtx;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f), t);
  if (o.detune) osc.detune.value = o.detune;
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + Math.max(0.02, dur));
  if (o.vib) {
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 5.6; lg.gain.value = f * o.vib;
    lfo.connect(lg); lg.connect(osc.frequency);
    lfo.start(t); lfo.stop(t + dur + 0.3);
  }
  const a = o.a === undefined ? 0.004 : o.a;
  const d = o.d === undefined ? 0.06 : o.d;
  const s = o.s === undefined ? 0.6 : o.s;
  const r = o.r === undefined ? 0.08 : o.r;
  const hold = Math.max(t + a + d, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.linearRampToValueAtTime(vol * s, t + a + d);
  g.gain.setValueAtTime(vol * s, hold);
  g.gain.linearRampToValueAtTime(0, hold + r);
  osc.connect(g);
  let out = g;
  if (o.filter) {
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = o.filter; fl.Q.value = 0.7;
    g.connect(fl); out = fl;
  }
  out.connect(o.dest || AUDIO.music);
  if (o.send) { const sg = ac.createGain(); sg.gain.value = o.send; out.connect(sg); sg.connect(AUDIO.delay); }
  osc.start(t);
  osc.stop(hold + r + 0.03);
}
function noise(t, dur, vol, o) {
  if (!AUDIO.ready) return;
  o = o || {};
  const ac = audioCtx;
  const src = ac.createBufferSource();
  src.buffer = AUDIO.noiseBuf;
  src.loop = true;
  const g = ac.createGain();
  const fl = ac.createBiquadFilter();
  fl.type = o.type || 'highpass';
  fl.frequency.setValueAtTime(o.freq || 4000, t);
  if (o.f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + dur);
  fl.Q.value = o.q === undefined ? 0.8 : o.q;
  const a = o.a === undefined ? 0.002 : o.a;
  const r = o.r === undefined ? 0.04 : o.r;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0008, vol * (o.s || 0.05)), t + dur);
  g.gain.linearRampToValueAtTime(0, t + dur + r);
  src.connect(fl); fl.connect(g); g.connect(o.dest || AUDIO.music);
  src.start(t, (t * 7.13) % 0.8);
  src.stop(t + dur + r + 0.03);
}
function drum(name, t, v) {
  if (!AUDIO.ready) return;
  const bus = AUDIO.music;
  if (name === 'kick') {
    tone('sine', 150, t, 0.05, v * 0.9, { slide: 0.3, a: 0.002, d: 0.06, s: 0.15, r: 0.1, dest: bus });
    noise(t, 0.02, v * 0.18, { type: 'highpass', freq: 1600, a: 0.001, r: 0.02, dest: bus });
  } else if (name === 'snare') {
    noise(t, 0.11, v * 0.42, { type: 'bandpass', freq: 1700, q: 0.9, a: 0.001, r: 0.06, dest: bus });
    tone('triangle', 190, t, 0.04, v * 0.32, { a: 0.001, d: 0.03, s: 0.1, r: 0.04, dest: bus });
  } else if (name === 'clap') {
    noise(t, 0.05, v * 0.3, { type: 'bandpass', freq: 1400, q: 1.2, a: 0.001, r: 0.04, dest: bus });
    noise(t + 0.012, 0.06, v * 0.26, { type: 'bandpass', freq: 1600, q: 1.2, a: 0.001, r: 0.05, dest: bus });
  } else if (name === 'hat') {
    noise(t, 0.028, v * 0.2, { type: 'highpass', freq: 7500, a: 0.001, r: 0.02, dest: bus });
  } else if (name === 'ohat') {
    noise(t, 0.1, v * 0.16, { type: 'highpass', freq: 6500, a: 0.001, r: 0.05, dest: bus });
  } else if (name === 'crash') {
    noise(t, 0.45, v * 0.24, { type: 'highpass', freq: 4200, a: 0.002, r: 0.2, dest: bus });
  } else if (name === 'tom') {
    tone('sine', 190, t, 0.06, v * 0.5, { slide: 0.5, a: 0.002, d: 0.08, s: 0.15, r: 0.08, dest: bus });
  }
}

// ---------------------------------------------------------------------------
//  INSTRUMENTS
// ---------------------------------------------------------------------------
const INST = {
  lead(f, t, dur, vol) {
    tone('square', f, t, Math.max(0.05, dur * 0.9), vol, { a: 0.005, d: 0.06, s: 0.62, r: 0.06, vib: 0.005, filter: 4200, send: 0.3 });
    tone('triangle', f, t, Math.max(0.05, dur * 0.9), vol * 0.5, { a: 0.005, d: 0.05, s: 0.7, r: 0.05 });
  },
  lead2(f, t, dur, vol) {
    tone('sawtooth', f, t, Math.max(0.05, dur * 0.88), vol, { a: 0.004, d: 0.05, s: 0.55, r: 0.06, filter: 3200, send: 0.3, detune: 7 });
    tone('square', f * 2, t, Math.max(0.05, dur * 0.8), vol * 0.3, { a: 0.004, d: 0.04, s: 0.4, r: 0.04, filter: 5200 });
  },
  arp(f, t, dur, vol) {
    tone('square', f, t, Math.max(0.04, dur * 0.65), vol, { a: 0.002, d: 0.03, s: 0.3, r: 0.03, filter: 3000, send: 0.12 });
  },
  bass(f, t, dur, vol) {
    tone('triangle', f, t, Math.max(0.06, dur * 0.82), vol, { a: 0.003, d: 0.05, s: 0.75, r: 0.04, filter: 750 });
    tone('sine', f / 2, t, Math.max(0.06, dur * 0.8), vol * 0.7, { a: 0.004, d: 0.06, s: 0.6, r: 0.05 });
  },
  pad(f, t, dur, vol) {
    tone('sawtooth', f, t, Math.max(0.2, dur * 0.92), vol * 0.5, { a: 0.16, d: 0.2, s: 0.8, r: 0.28, filter: 900, detune: -8 });
    tone('sawtooth', f, t, Math.max(0.2, dur * 0.92), vol * 0.5, { a: 0.2, d: 0.2, s: 0.8, r: 0.28, filter: 1050, detune: 8 });
  },
  bell(f, t, dur, vol) {
    tone('triangle', f, t, Math.max(0.1, dur * 1.05), vol, { a: 0.002, d: 0.22, s: 0.12, r: 0.3, send: 0.5 });
    tone('sine', f * 2, t, Math.max(0.08, dur * 0.8), vol * 0.35, { a: 0.002, d: 0.15, s: 0.05, r: 0.22, send: 0.4 });
  },
  pluck(f, t, dur, vol) {
    tone('triangle', f, t, Math.max(0.05, dur * 0.6), vol, { a: 0.002, d: 0.08, s: 0.2, r: 0.08, filter: 2200, send: 0.22 });
  }
};

// ---------------------------------------------------------------------------
//  TRACK DATA
// ---------------------------------------------------------------------------
const NOTE_IDX = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
function nf(name) {
  const m = /^([a-g]#?)(-?\d)$/.exec(name);
  if (!m) return 440;
  const semi = NOTE_IDX[m[1]] + (parseInt(m[2], 10) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}
function arp16(tones, ord) {
  ord = ord || [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 1, 0, 2];
  return ord.map(i => tones[Math.min(i, tones.length - 1)] + ':1').join(' ');
}
function chordArp(tones, twice) {
  const s = tones.map(n => n + ':4').join(' ');
  return twice ? s + ' | ' + s : s;
}
function bass8(r, o, f) { return r + ':2 .:2 ' + r + ':2 .:2 ' + o + ':2 .:2 ' + f + ':2 .:2'; }
function bassDrive(r, o, f) { return r + ':2 ' + r + ':2 ' + o + ':2 ' + r + ':2 ' + r + ':2 ' + r + ':2 ' + f + ':2 ' + o + ':2'; }
function bassHold(r, f) { return r + ':8 ' + r + ':8 | ' + r + ':8 ' + f + ':8'; }
function rep(bars, n) { const a = bars.split('|'); const out = []; for (let i = 0; i < n; i++) for (const b of a) out.push(b); return out.join('|'); }

const CH = {
  Dm: { r: 'd2', o: 'd3', f: 'a2', tones: ['d4', 'f4', 'a4', 'd5'], pad: ['d3', 'a3', 'd4', 'f4'] },
  Bb: { r: 'bb2', o: 'bb3', f: 'f2', tones: ['bb3', 'd4', 'f4', 'bb4'], pad: ['bb2', 'f3', 'bb3', 'd4'] },
  C: { r: 'c3', o: 'g3', f: 'g2', tones: ['c4', 'e4', 'g4', 'c5'], pad: ['c3', 'g3', 'c4', 'e4'] },
  F: { r: 'f2', o: 'f3', f: 'c3', tones: ['f3', 'a3', 'c4', 'f4'], pad: ['f3', 'c4', 'f4', 'a4'] },
  A: { r: 'a2', o: 'a3', f: 'e3', tones: ['a3', 'c#4', 'e4', 'a4'], pad: ['a2', 'e3', 'a3', 'c#4'] },
  Gm: { r: 'g2', o: 'g3', f: 'd3', tones: ['g3', 'bb3', 'd4', 'g4'], pad: ['g2', 'd3', 'g3', 'bb3'] },
  Eb: { r: 'eb2', o: 'eb3', f: 'bb2', tones: ['eb4', 'g4', 'bb4', 'eb5'], pad: ['eb3', 'bb3', 'eb4', 'g4'] },
  Cm: { r: 'c3', o: 'g3', f: 'g2', tones: ['c4', 'eb4', 'g4', 'c5'], pad: ['c3', 'g3', 'c4', 'eb4'] },
  D: { r: 'd3', o: 'a3', f: 'a2', tones: ['d4', 'f#4', 'a4', 'd5'], pad: ['d3', 'a3', 'd4', 'f#4'] },
  G: { r: 'g2', o: 'g3', f: 'd3', tones: ['g4', 'b4', 'd5', 'g5'], pad: ['g2', 'd3', 'g3', 'b3'] },
  Bm: { r: 'b2', o: 'b3', f: 'f#3', tones: ['b4', 'd5', 'f#5', 'b5'], pad: ['b2', 'f#3', 'b3', 'd4'] },
  Am: { r: 'a2', o: 'a3', f: 'e3', tones: ['a4', 'c5', 'e5', 'a5'], pad: ['a2', 'e3', 'a3', 'c4'] }
};

function parseBars(s) {
  // "note:len .:len -:len | ..."  ->  {events:[{step,note,len}], steps}
  const bars = s.split('|');
  const events = [];
  let step = 0, last = null;
  for (let bi = 0; bi < bars.length; bi++) {
    const toks = bars[bi].trim().split(/\s+/);
    for (let ti = 0; ti < toks.length; ti++) {
      const tk = toks[ti];
      if (!tk) continue;
      const parts = tk.split(':');
      const dur = parseInt(parts[1] || '1', 10);
      const n = parts[0];
      if (n === '-') { if (last) last.len += dur; }
      else if (n === '.') last = null;
      else { const ev = { step: step, note: n, len: dur }; events.push(ev); last = ev; }
      step += dur;
    }
  }
  return { events: events, steps: step };
}
function parseDrums(s) {
  const bars = s.split('|');
  const hits = [];
  let step = 0;
  for (const bar of bars) {
    const str = bar.replace(/\s+/g, '');
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === 'x') hits.push({ step: step + i, v: 1 });
      else if (c === 'o') hits.push({ step: step + i, v: 0.55 });
    }
    step += str.length;
  }
  return { hits: hits, steps: step };
}

const TRACK_RAW = {};
function makeTrack(name, bpm, loop, parts) {
  const stepDur = 60 / bpm / 4;
  let steps = 0;
  const outParts = [];
  for (const p of parts) {
    if (p.drum) {
      const pr = parseDrums(p.pat);
      const at = new Array(pr.steps);
      for (const h of pr.hits) { (at[h.step] = at[h.step] || []).push(h.v); }
      outParts.push({ drum: p.drum, gain: p.gain, at: at, steps: pr.steps });
      steps = Math.max(steps, pr.steps);
    } else {
      const pr = parseBars(p.bars);
      const at = new Array(pr.steps);
      for (const e of pr.events) {
        (at[e.step] = at[e.step] || []).push({ f: nf(e.note), len: e.len, vol: p.vol === undefined ? 1 : p.vol });
      }
      outParts.push({ inst: p.inst, gain: p.gain, at: at, steps: pr.steps });
      steps = Math.max(steps, pr.steps);
    }
  }
  // pad short arrays so every part can be indexed up to `steps`
  for (const p of outParts) while (p.at.length < steps) p.at.push(null);
  TRACK_RAW[name] = { bpm: bpm, stepDur: stepDur, loop: loop, steps: steps, parts: outParts };
}

function composeMusic() {
  // ---------------------------------------------------------------- title
  {
    const chords = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'Bb', 'A'];
    const padLo = chords.map(c => chordArp(CH[c].pad, true)).join('|');
    const padHi = chords.map(c => { const t = CH[c].tones; return chordArp([t[1], t[2], t[3], t[2].replace(/\d/, ch => (+ch + 1))], true); }).join('|');
    const bass = chords.map(c => bassHold(CH[c].r, CH[c].f)).join('|');
    const bell =
      "d5:4 f5:4 a5:4 g5:4 | f5:6 e5:2 d5:8 | bb4:4 d5:4 f5:4 e5:4 | d5:6 c5:2 bb4:8 |" +
      "a4:4 c5:4 f5:4 e5:4 | d5:4 c5:4 a4:8 | g4:4 c5:4 e5:4 d5:4 | c5:8 .:8 |" +
      "a4:4 d5:4 f5:4 a5:4 | g5:6 f5:2 e5:8 | g4:4 bb4:4 d5:4 g5:4 | f5:6 d5:2 bb4:8 |" +
      "d5:4 f5:4 bb5:4 a5:4 | g5:6 f5:2 d5:8 | e5:4 a5:4 c#6:4 a5:4 | a5:8 .:8";
    makeTrack('title', 92, true, [
      { inst: 'pad', gain: 0.13, bars: padLo },
      { inst: 'pad', gain: 0.10, bars: padHi },
      { inst: 'bass', gain: 0.22, bars: bass },
      { inst: 'bell', gain: 0.2, bars: bell }
    ]);
  }
  // ---------------------------------------------------------------- stage
  {
    const seq = [
      'Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Bb', 'A',
      'F', 'C', 'Dm', 'Bb', 'F', 'C', 'Gm', 'A',
      'Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Bb', 'A',
      'Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'A'
    ];
    const bass = seq.map((c, i) => (i % 8 === 7 ? bass8(CH[c].r, CH[c].o, CH[c].f) : bassDrive(CH[c].r, CH[c].o, CH[c].f))).join('|');
    const arp = seq.map(c => arp16(CH[c].tones)).join('|');
    const pad = seq.map(c => chordArp(CH[c].pad, false)).join('|');
    const melA =
      "a4:3 d5:3 f5:2 e5:2 d5:2 c5:2 a4:2 | d5:4 -:2 a4:2 c5:2 d5:2 e5:2 f5:2 |" +
      "f5:3 d5:3 bb4:2 d5:2 f5:2 g5:2 f5:2 | e5:4 g5:2 e5:2 c5:2 e5:2 d5:2 c5:2 |" +
      "a4:3 d5:3 f5:2 a5:2 g5:2 f5:2 e5:2 | f5:4 c5:2 a4:2 c5:2 f5:2 e5:2 d5:2 |" +
      "bb4:3 d5:3 f5:2 e5:2 d5:2 c5:2 bb4:2 | a4:6 c5:2 e5:2 g5:2 e5:2 a4:2";
    const melB =
      "c5:3 f5:3 a5:2 g5:2 f5:2 e5:2 f5:2 | e5:4 g5:2 e5:2 c5:2 d5:2 e5:2 g5:2 |" +
      "f5:3 a5:3 d5:2 f5:2 e5:2 d5:2 c5:2 | d5:4 bb4:2 d5:2 f5:2 d5:2 c5:2 bb4:2 |" +
      "a4:2 c5:2 f5:4 -:2 e5:2 f5:2 g5:2 | g5:3 e5:3 c5:2 e5:2 g5:2 a5:2 g5:2 |" +
      "g5:3 d5:3 bb4:2 d5:2 g5:2 f5:2 d5:2 | e5:2 f5:2 e5:4 c#5:2 e5:2 a4:4";
    const melD =
      "f5:3 d5:1 bb4:2 d5:2 f5:2 g5:2 a5:2 f5:2 | e5:3 g5:1 c5:2 e5:2 g5:2 a5:2 g5:2 e5:2 |" +
      "d5:3 f5:1 a5:2 f5:2 d5:2 e5:2 f5:2 a5:2 | a5:4 f5:2 d5:2 c5:2 d5:2 e5:2 f5:2 |" +
      "bb4:3 d5:1 f5:2 bb5:2 a5:3 g5:2 f5:3 | g5:3 e5:1 c5:2 e5:2 g5:2 a5:2 g5:2 e5:2 |" +
      "a5:4 f5:2 c5:2 f5:2 g5:2 a5:2 c6:2 | c#6:4 a5:2 e5:2 c#5:2 e5:2 a5:2 e5:2";
    const mel = melA + '|' + melB + '|' + melA + '|' + melD;
    const kickP = "x...x...x...x...|x...x...x..x..x.|x...x...x...x...|x...x...x..x..x.|x...x...x...x...|x...x...x..x..x.|x...x...x...x...|x...x...x..x..x.";
    const kick = rep(kickP, 4);
    const snare = rep("....x.......x...|....x.......x...|....x.......x...|....x.....x.x...", 8);
    const hat = rep("x.o.x.o.x.o.x.o.", 32);
    const crash = rep("x...............|................|................|................|................|................|................|..............o.", 4);
    makeTrack('stage', 144, true, [
      { inst: 'lead', gain: 0.17, bars: mel },
      { inst: 'arp', gain: 0.075, bars: arp },
      { inst: 'bass', gain: 0.25, bars: bass },
      { inst: 'pad', gain: 0.09, bars: pad },
      { drum: 'kick', gain: 0.95, pat: kick },
      { drum: 'snare', gain: 0.8, pat: snare },
      { drum: 'hat', gain: 0.5, pat: hat },
      { drum: 'crash', gain: 0.7, pat: crash }
    ]);
  }
  // ---------------------------------------------------------------- dialogue
  {
    const chords = ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C', 'Dm', 'Dm', 'Gm', 'Gm', 'Bb', 'Bb', 'A', 'A'];
    const padLo = chords.map(c => chordArp(CH[c].pad, false)).join('|');
    const padHi = chords.map(c => { const t = CH[c].tones; return chordArp([t[1], t[2], t[3], t[2]], false); }).join('|');
    const bass = chords.map((c, i) => CH[c].r + ':8 ' + (i % 4 === 3 ? CH[c].f : CH[c].r) + ':8').join('|');
    const bell =
      "a5:4 -:4 f5:4 -:4 | d5:8 .:8 | f5:4 d5:4 bb4:4 d5:4 | f5:8 .:8 |" +
      "c6:4 a5:4 f5:4 a5:4 | g5:8 .:8 | e5:4 g5:4 c6:4 g5:4 | e5:8 .:8 |" +
      "d5:4 f5:4 a5:4 d6:4 | c6:8 a5:8 | bb5:4 g5:4 d5:4 g5:4 | bb5:8 .:8 |" +
      "d6:4 bb5:4 f5:4 bb5:4 | a5:8 f5:8 | e5:4 a5:4 c#6:4 a5:4 | a5:8 .:8";
    const arp = chords.map(c => arp16(CH[c].tones, [0, 2, 1, 2, 0, 2, 1, 3, 0, 2, 1, 2, 0, 2, 1, 2])).join('|');
    makeTrack('dialogue', 88, true, [
      { inst: 'pad', gain: 0.14, bars: padLo },
      { inst: 'pad', gain: 0.10, bars: padHi },
      { inst: 'bass', gain: 0.2, bars: bass },
      { inst: 'bell', gain: 0.19, bars: bell },
      { inst: 'arp', gain: 0.06, bars: arp }
    ]);
  }
  // ---------------------------------------------------------------- boss
  {
    const seqA = ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Bb', 'Cm', 'D'];
    const seqB = ['Bb', 'F', 'Gm', 'Eb', 'Bb', 'F', 'Cm', 'D'];
    const seq = seqA.concat(seqB, seqA, seqB);
    const bass = seq.map(c => bassDrive(CH[c].r, CH[c].o, CH[c].f)).join('|');
    const arp = seq.map(c => arp16(CH[c].tones)).join('|');
    const pad = seq.map(c => chordArp(CH[c].pad, false)).join('|');
    const melA =
      "g5:2 d5:2 g5:2 a5:2 bb5:3 a5:1 g5:2 f5:2 | g5:2 d5:2 f5:2 g5:2 a5:4 g5:2 d5:2 |" +
      "eb5:2 g5:2 bb5:2 g5:2 eb5:2 f5:2 g5:2 bb5:2 | a5:3 f5:1 c5:2 f5:2 a5:3 g5:2 f5:3 |" +
      "g5:2 d5:2 g5:2 a5:2 bb5:3 a5:1 g5:2 d5:2 | f5:2 bb5:2 d6:2 bb5:2 f5:2 g5:2 a5:2 bb5:2 |" +
      "c6:2 g5:2 eb5:2 g5:2 c6:2 bb5:2 g5:2 eb5:2 | d5:2 f#5:2 a5:2 d6:2 c6:2 a5:2 f#5:2 d5:2";
    const melB =
      "bb5:3 f5:1 d5:2 f5:2 bb5:3 a5:2 g5:3 | a5:3 f5:1 c5:2 f5:2 a5:3 c6:2 a5:3 |" +
      "g5:3 d5:1 bb4:2 d5:2 g5:3 a5:2 bb5:3 | g5:3 eb5:1 bb4:2 eb5:2 g5:3 bb5:2 g5:3 |" +
      "f5:2 bb5:2 d6:2 bb5:2 f5:2 bb5:2 c6:2 a5:2 | f5:2 a5:2 c6:2 a5:2 f5:2 a5:2 g5:2 f5:2 |" +
      "eb5:2 g5:2 c6:2 g5:2 eb5:2 g5:2 bb5:2 g5:2 | d5:2 f#5:2 a5:3 d6:3 c6:2 a5:2 f#5:2";
    const mel = melA + '|' + melB + '|' + melA + '|' + melB;
    const kick = rep("x..x..x.x..x..x.", 32);
    const snare = rep("....x.......x...|....x.......x...|....x.......x...|....x.....x.x...", 8);
    const hat = rep("x.x.x.x.x.x.x.x.", 32);
    const ohat = rep("..........x.....|..........x.....|..........x.....|..........x..o..", 8);
    const crash = rep("x...............|................|................|................|................|................|................|..............o.", 4);
    makeTrack('boss', 168, true, [
      { inst: 'lead', gain: 0.16, bars: mel },
      { inst: 'lead2', gain: 0.07, bars: mel },
      { inst: 'arp', gain: 0.07, bars: arp },
      { inst: 'bass', gain: 0.26, bars: bass },
      { inst: 'pad', gain: 0.08, bars: pad },
      { drum: 'kick', gain: 0.95, pat: kick },
      { drum: 'snare', gain: 0.8, pat: snare },
      { drum: 'hat', gain: 0.45, pat: hat },
      { drum: 'ohat', gain: 0.5, pat: ohat },
      { drum: 'crash', gain: 0.7, pat: crash }
    ]);
  }
  // ---------------------------------------------------------------- final spell
  {
    const seq = ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Gm', 'Cm', 'D', 'Gm', 'Gm', 'Eb', 'F', 'Gm', 'Bb', 'Cm', 'D'];
    const bass = seq.map(c => bassDrive(CH[c].r, CH[c].o, CH[c].f)).join('|');
    const arp = seq.map(c => arp16(CH[c].tones, [0, 1, 2, 3, 2, 3, 1, 2, 0, 1, 2, 3, 2, 1, 3, 2])).join('|');
    const pad = seq.map(c => chordArp(CH[c].pad, false)).join('|');
    const mel =
      "d5:1 g5:1 a5:1 bb5:1 a5:2 g5:2 d5:2 g5:2 f5:2 d5:2 | g5:1 bb5:1 c6:1 bb5:1 a5:1 g5:1 f5:1 g5:1 a5:2 bb5:2 a5:2 g5:2 |" +
      "eb5:1 g5:1 bb5:1 g5:1 eb5:2 g5:2 bb5:2 eb6:2 d6:2 bb5:2 | a5:2 f5:2 c5:2 f5:2 a5:2 c6:2 a5:2 f5:2 |" +
      "d5:1 g5:1 a5:1 bb5:1 a5:2 g5:2 d5:2 g5:2 bb5:2 a5:2 | g5:1 f5:1 g5:1 a5:1 bb5:1 a5:1 g5:1 d5:1 g5:2 a5:2 bb5:2 d6:2 |" +
      "c6:2 g5:2 eb5:2 g5:2 c6:2 bb5:2 g5:2 eb5:2 | d5:2 f#5:2 a5:3 d6:3 c6:2 a5:2 f#5:2 |" +
      "d5:1 g5:1 a5:1 bb5:1 a5:2 g5:2 d5:2 g5:2 f5:2 d5:2 | g5:1 bb5:1 c6:1 bb5:1 a5:1 g5:1 f5:1 g5:1 a5:2 bb5:2 a5:2 g5:2 |" +
      "eb5:1 g5:1 bb5:1 g5:1 eb5:2 g5:2 bb5:2 eb6:2 d6:2 bb5:2 | a5:2 f5:2 c5:2 f5:2 a5:2 c6:2 a5:2 f5:2 |" +
      "d5:1 g5:1 a5:1 bb5:1 a5:2 g5:2 d5:2 g5:2 bb5:2 a5:2 | g5:1 f5:1 g5:1 a5:1 bb5:1 a5:1 g5:1 d5:1 g5:2 a5:2 bb5:2 d6:2 |" +
      "bb5:2 d6:2 bb5:2 g5:2 f5:2 a5:2 c6:2 a5:2 | d5:2 f#5:2 a5:2 d6:2 c6:3 a5:1 f#5:2 d5:2";
    const kick = rep("x...x...x...x...", 16);
    const snare = rep("....x.......x...|....x.......x...|....x.......x...|....x.....x.x...", 4);
    const hat = rep("xoxoxoxoxoxoxoxo", 16);
    const crash = rep("x...............|................|................|................|................|................|................|..............o.", 2);
    makeTrack('boss2', 184, true, [
      { inst: 'lead2', gain: 0.16, bars: mel },
      { inst: 'lead', gain: 0.09, bars: mel },
      { inst: 'arp', gain: 0.085, bars: arp },
      { inst: 'bass', gain: 0.27, bars: bass },
      { inst: 'pad', gain: 0.08, bars: pad },
      { drum: 'kick', gain: 1.0, pat: kick },
      { drum: 'snare', gain: 0.85, pat: snare },
      { drum: 'hat', gain: 0.42, pat: hat },
      { drum: 'crash', gain: 0.7, pat: crash }
    ]);
  }
  // ---------------------------------------------------------------- stage clear
  {
    const seq = ['D', 'G', 'Bm', 'A', 'D', 'G', 'A', 'D'];
    const bass = seq.map(c => bassDrive(CH[c].r, CH[c].o, CH[c].f)).join('|');
    const arp = seq.map(c => arp16(CH[c].tones)).join('|');
    const mel =
      "d5:2 f#5:2 a5:2 d6:2 a5:2 f#5:2 a5:4 | b5:2 g5:2 d5:2 g5:2 b5:2 d6:2 b5:4 |" +
      "f#5:2 b5:2 d6:2 b5:2 f#5:2 a5:2 b5:4 | e5:2 a5:2 c#6:2 a5:2 e5:2 c#5:2 a4:4 |" +
      "d5:2 f#5:2 a5:2 d6:2 a5:2 f#5:2 a5:4 | b5:2 g5:2 d5:2 g5:2 b5:2 d6:2 b5:4 |" +
      "e5:2 a5:2 c#6:2 a5:2 e5:2 c#5:2 a4:4 | d5:2 a4:2 d5:2 f#5:2 a5:2 d6:2 a5:4";
    const kick = rep("x...x...x...x...", 8);
    const snare = rep("....x.......x...", 8);
    const hat = rep("x.o.x.o.x.o.x.o.", 8);
    makeTrack('clear', 142, false, [
      { inst: 'lead', gain: 0.2, bars: mel },
      { inst: 'arp', gain: 0.09, bars: arp },
      { inst: 'bass', gain: 0.26, bars: bass },
      { drum: 'kick', gain: 0.9, pat: kick },
      { drum: 'snare', gain: 0.8, pat: snare },
      { drum: 'hat', gain: 0.5, pat: hat }
    ]);
  }
  // ---------------------------------------------------------------- game over
  {
    const seq = ['Dm', 'Bb', 'Gm', 'A'];
    const pad = seq.map(c => chordArp(CH[c].pad, false)).join('|');
    const bass = seq.map(c => CH[c].r + ':8 ' + CH[c].f + ':8').join('|');
    const bell =
      "a5:4 g5:4 f5:4 e5:4 | d5:4 f5:4 bb4:4 d5:4 | g4:4 bb4:4 d5:2 c5:2 bb4:4 | a4:8 .:8";
    makeTrack('over', 84, false, [
      { inst: 'bell', gain: 0.22, bars: bell },
      { inst: 'pad', gain: 0.13, bars: pad },
      { inst: 'bass', gain: 0.2, bars: bass }
    ]);
  }
}

// ---------------------------------------------------------------------------
//  SEQUENCER
// ---------------------------------------------------------------------------
const MUS = { name: null, track: null, step: 0, nextTime: 0 };
function playTrack(name) {
  if (MUS.name === name && MUS.track) return;
  MUS.name = name;
  MUS.track = TRACK_RAW[name] || null;
  MUS.step = 0;
  if (audioCtx && MUS.track) MUS.nextTime = audioCtx.currentTime + 0.08;
}
function stopMusic() { MUS.name = null; MUS.track = null; }
function audioUpdate() {
  if (!AUDIO.ready || !MUS.track || !audioCtx) return;
  const tr = MUS.track;
  const now = audioCtx.currentTime;
  if (MUS.nextTime < now - 0.25) MUS.nextTime = now + 0.04;
  let guard = 0;
  while (MUS.nextTime < now + 0.18 && guard++ < 48) {
    scheduleStep(tr, MUS.step, MUS.nextTime);
    MUS.step++;
    if (MUS.step >= tr.steps) {
      if (tr.loop) MUS.step = 0;
      else { MUS.track = null; MUS.name = null; break; }
    }
    MUS.nextTime += tr.stepDur;
  }
}
function scheduleStep(tr, step, time) {
  const parts = tr.parts;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const evs = p.at[step];
    if (!evs) continue;
    if (p.drum) {
      for (let j = 0; j < evs.length; j++) drum(p.drum, time, evs[j] * p.gain);
    } else {
      const fn = INST[p.inst];
      for (let j = 0; j < evs.length; j++) {
        const e = evs[j];
        fn(e.f, time, e.len * tr.stepDur, e.vol * p.gain);
      }
    }
  }
}

// ---------------------------------------------------------------------------
//  SFX
// ---------------------------------------------------------------------------
let SFX_I = 0;
function sfx(name) {
  if (!AUDIO.ready || muted) return;
  const ac = audioCtx;
  const t = ac.currentTime + 0.002;
  const bus = AUDIO.sfxBus;
  SFX_I++;
  switch (name) {
    case 'shot':
      tone('square', 760 + (SFX_I % 3) * 110, t, 0.025, 0.03, { a: 0.001, d: 0.015, s: 0.1, r: 0.02, dest: bus, filter: 3600 });
      break;
    case 'hit':
      tone('square', 1300 + (SFX_I % 4) * 90, t, 0.02, 0.028, { a: 0.001, d: 0.012, s: 0.1, r: 0.02, dest: bus });
      break;
    case 'boom':
      noise(t, 0.2, 0.3, { type: 'lowpass', freq: 1600, f2: 140, a: 0.002, r: 0.08, dest: bus });
      tone('square', 260, t, 0.07, 0.1, { slide: 0.3, a: 0.002, d: 0.06, s: 0.2, r: 0.06, dest: bus });
      break;
    case 'bigboom':
      noise(t, 0.5, 0.42, { type: 'lowpass', freq: 2200, f2: 80, a: 0.002, r: 0.2, dest: bus });
      tone('square', 180, t, 0.18, 0.16, { slide: 0.25, a: 0.002, d: 0.12, s: 0.2, r: 0.12, dest: bus });
      break;
    case 'bosshit':
      tone('square', 340 + (SFX_I % 3) * 40, t, 0.03, 0.035, { a: 0.001, d: 0.02, s: 0.15, r: 0.03, dest: bus });
      break;
    case 'graze':
      tone('sine', 1500 + (SFX_I % 5) * 130, t, 0.02, 0.035, { a: 0.001, d: 0.012, s: 0.15, r: 0.03, dest: bus });
      break;
    case 'spell':
      for (let i = 0; i < 4; i++) {
        tone('sawtooth', [220, 330, 440, 660][i], t + i * 0.03, 0.5, 0.09, { slide: 1.5, a: 0.01, d: 0.3, s: 0.2, r: 0.3, dest: bus, filter: 2600, send: 0.25 });
      }
      noise(t, 0.5, 0.22, { type: 'bandpass', freq: 500, f2: 4200, q: 0.9, a: 0.05, r: 0.2, dest: bus });
      tone('triangle', 1320, t + 0.12, 0.5, 0.1, { a: 0.005, d: 0.3, s: 0.1, r: 0.3, dest: bus, send: 0.3 });
      break;
    case 'warn':
      tone('square', 560, t, 0.09, 0.07, { slide: 1.8, a: 0.004, d: 0.06, s: 0.4, r: 0.05, dest: bus });
      break;
    case 'pose':
      [880, 1108, 1318].forEach((f, i) => tone('triangle', f, t + i * 0.07, 0.25, 0.09, { a: 0.003, d: 0.15, s: 0.15, r: 0.25, dest: bus, send: 0.3 }));
      break;
    case 'break':
      noise(t, 0.3, 0.22, { type: 'highpass', freq: 3000, f2: 900, a: 0.002, r: 0.12, dest: bus });
      [1320, 990, 660].forEach((f, i) => tone('triangle', f, t + i * 0.05, 0.2, 0.1, { a: 0.003, d: 0.12, s: 0.15, r: 0.2, dest: bus, send: 0.25 }));
      break;
    case 'playerHit':
      tone('sawtooth', 620, t, 0.3, 0.24, { slide: 0.22, a: 0.004, d: 0.2, s: 0.3, r: 0.15, dest: bus, filter: 1800 });
      noise(t, 0.3, 0.3, { type: 'bandpass', freq: 900, f2: 200, q: 0.8, a: 0.004, r: 0.15, dest: bus });
      break;
    case 'death':
      tone('sawtooth', 440, t, 0.6, 0.22, { slide: 0.12, a: 0.004, d: 0.4, s: 0.3, r: 0.3, dest: bus, filter: 1400 });
      noise(t, 0.7, 0.32, { type: 'lowpass', freq: 1600, f2: 90, a: 0.004, r: 0.3, dest: bus });
      [660, 494, 392, 294].forEach((f, i) => tone('square', f, t + i * 0.11, 0.14, 0.09, { a: 0.003, d: 0.1, s: 0.3, r: 0.1, dest: bus }));
      break;
    case 'dialog':
      tone('square', 640 + (SFX_I % 4) * 60, t, 0.02, 0.035, { a: 0.001, d: 0.015, s: 0.2, r: 0.02, dest: bus });
      break;
    case 'select':
      tone('square', 660, t, 0.06, 0.08, { a: 0.002, d: 0.04, s: 0.4, r: 0.05, dest: bus });
      tone('square', 990, t + 0.07, 0.1, 0.08, { a: 0.002, d: 0.06, s: 0.4, r: 0.08, dest: bus });
      break;
    case 'fizz':
      noise(t, 0.32, 0.16, { type: 'bandpass', freq: 2400, f2: 6000, q: 1.2, a: 0.02, r: 0.12, dest: bus });
      break;
    case 'phase':
      [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, t + i * 0.06, 0.22, 0.1, { a: 0.003, d: 0.14, s: 0.2, r: 0.2, dest: bus, send: 0.25 }));
      break;
    case 'extend':
      [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, t + i * 0.05, 0.16, 0.08, { a: 0.002, d: 0.1, s: 0.3, r: 0.12, dest: bus }));
      break;
  }
}
